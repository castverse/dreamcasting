// 서버 응답 감시: 10분마다 세 곳을 열어 보고, 30초 뒤 다시 봐도 안 되면 메일을 보냄
import { DurableObject } from "cloudflare:workers";

const REMIND_MS = 3 * 3600e3; // 계속 멈춰 있으면 3시간마다 다시 알림

// 마지막 확인 결과를 기억해 같은 고장으로 10분마다 메일이 가지 않게 함
export class WatchState extends DurableObject {
  async read() { return (await this.ctx.storage.get("s")) || null; }
  async write(s) { await this.ctx.storage.put("s", s); }
}
const store = (env) => env.STATE.get(env.STATE.idFromName("main"));

async function get(url, init = {}) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20000) });
  const body = await r.text();
  if (r.status !== 200) throw new Error(`응답 ${r.status}`);
  return body;
}

const CHECKS = [
  ["사이트 화면", async (env) => {
    const html = await get(`${env.SITE}/`);
    const js = html.match(/assets\/app\/app\.[0-9a-f]+\.js/g); // 첫 파일과 나중에 받는 파일(1/2) 모두 확인
    if (!js) throw new Error("첫 화면 내용이 비정상");
    for (const f of new Set(js)) await get(`${env.SITE}/${f}`);
  }],
  ["데이터 서버", (env) => get(`${env.API}/rest/v1/rpc/dna_dist`, {
    method: "POST", body: "{}",
    headers: { apikey: env.PUBLIC_KEY, authorization: `Bearer ${env.PUBLIC_KEY}`, "content-type": "application/json" },
  })],
  ["AI 연결 서버", (env) => get(`${env.API}/functions/v1/mcp/.well-known/oauth-authorization-server`)],
];

async function check([name, fn], env) {
  let why = "";
  for (let i = 0; i < 2; i++) {
    if (i) await new Promise((r) => setTimeout(r, Number(env.RETRY_MS)));
    try { await fn(env); return null; }
    catch (e) { why = e.name === "TimeoutError" ? "20초 동안 답이 없음" : e.message; }
  }
  return { name, why };
}

const pt = (t) => new Date(t).toLocaleString("ko-KR", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });

// 지난 상태와 이번 결과로 보낼 메일을 정함(없으면 null)
function decide(prev, bad, now) {
  const names = bad.map((b) => b.name).join(", ");
  const was = prev?.bad || [];
  if (bad.length) {
    const fresh = bad.some((b) => !was.includes(b.name));
    if (!fresh && now - prev.mailedAt < REMIND_MS) return null;
    const since = was.length ? prev.since : now;
    return {
      subject: `[캐스트버스] ${names} ${fresh ? "멈춤" : "아직 멈춰 있음"}`,
      text: `${bad.map((b) => `${b.name}: ${b.why}`).join("\n")}\n\n처음 확인한 시각: ${pt(since)} (미국 서부)\n10분마다 다시 확인하고, 살아나면 메일을 보냅니다.\n\n사이트 화면이 문제면 Cloudflare, 데이터 서버나 AI 연결 서버가 문제면 https://status.supabase.com 을 먼저 보세요.`,
    };
  }
  if (was.length) return {
    subject: `[캐스트버스] ${was.join(", ")} 다시 정상`,
    text: `${pt(prev.since)}에 멈춘 것을 확인했고, ${pt(now)}에 다시 정상인 것을 확인했습니다. (미국 서부 시각)`,
  };
  if (!prev?.started) return {
    subject: "[캐스트버스] 서버 감시를 시작했습니다",
    text: "10분마다 사이트 화면, 데이터 서버, AI 연결 서버를 확인합니다. 지금은 모두 정상입니다.\n멈추거나 다시 살아날 때만 메일을 보냅니다.",
  };
  return null;
}

async function run(env) {
  const bad = (await Promise.all(CHECKS.map((c) => check(c, env)))).filter(Boolean);
  const now = Date.now();
  const st = store(env);
  const prev = await st.read();
  const mail = decide(prev, bad, now);
  let sent = false, mailOk = prev?.mailOk ?? null;
  if (mail) {
    try {
      await env.MAIL.send({ from: env.MAIL_FROM, to: env.MAIL_TO, ...mail });
      sent = mailOk = true;
    } catch (e) { mailOk = false; console.error("메일 실패", e.code || "", e.message); }
  }
  console.log(JSON.stringify({ bad, mail: mail?.subject || null, sent }));
  // 메일이 실패하면 알린 것으로 치지 않아 다음 번에 다시 보냄
  if (mail && !sent) return st.write({ ...(prev || { bad: [] }), at: now, ok: !bad.length, mailOk });
  await st.write({
    at: now, ok: !bad.length, mailOk, started: true,
    bad: bad.map((b) => b.name),
    since: bad.length ? (prev?.bad?.length ? prev.since : now) : null,
    mailedAt: sent ? now : prev?.mailedAt || 0,
  });
}

export default {
  scheduled: (_e, env) => run(env),
  // 감시 자체가 멈췄는지 GitHub(uptime.yml)가 볼 수 있게 마지막 확인 시각만 보여 줌
  async fetch(_req, env) {
    const s = await store(env).read();
    return Response.json({ at: s ? new Date(s.at).toISOString() : null, ok: s?.ok ?? null, mail: s?.mailOk ?? null }, { headers: { "cache-control": "no-store" } });
  },
};
