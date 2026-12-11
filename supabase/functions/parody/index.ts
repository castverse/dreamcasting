import { callAi } from "./ai.ts";
// 12/11 David: 작품 광고(상상 CF) 대결의 패러디 광고 카피. 아직 카피가 없는 열린 판 작품을 한 번에 8편씩 골라(cf_parody_todo)
// 작품과 광고 종류마다 한 줄을 만들어 cf_parody에 저장(cf_parody_put). 화면은 cf_parody_get으로 읽기만. verify_jwt 끔, service role 또는 x-buddy-key만
// 비용 계측: 바깥 AI 호출을 api_usage(fn parody)에 기록
const __FN = "parody", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini" } : /api\.anthropic\.com/.test(u) ? { s: "anthropic" } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, false, 0, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;

const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function rpc(f: string, args: Record<string, unknown>) {
  const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(args) });
  const t = await r.text(); let d: any = null; try { d = JSON.parse(t); } catch (_) { d = t; }
  if (!r.ok) throw new Error(typeof d === "object" && d?.message ? d.message : String(t).slice(0, 200));
  return d;
}
const parse = (t: string) => { const s = t.indexOf("{"), e = t.lastIndexOf("}"); return JSON.parse(s >= 0 && e > s ? t.slice(s, e + 1) : t); };
const BAD = /[—·]|TMDB|\d+\s*%/;
const clean = (t: string) => String(t || "").replace(/[—·]/g, ", ").replace(/\s{2,}/g, " ").replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();

Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const okKey = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true);
  if (!okKey) return j({ error: "forbidden" }, 403);
  const body = await req.json().catch(() => ({}));
  const n = Math.max(1, Math.min(12, +body.n || 8));
  const todo: any[] = await rpc("cf_parody_todo", { n });
  if (!todo.length) return j({ ok: true, done: true, put: 0 });
  const prompt = `당신은 재치 있는 광고 카피라이터예요. 아래 작품마다, 주어진 광고 종류(opts) 하나하나에 그 작품을 패러디한 광고 카피를 한 줄씩 쓰세요.
지킬 것:
- 한 줄 24자 안팎(최대 30자), 한국어. 그 작품을 본 사람이 "아, 그 장면"하고 웃을 만한 설정, 상황, 유명한 소재를 비틀어 그 광고 종류의 장점과 엮기. 예: 타이타닉 + 구명조끼가 아니라 생수면 "바다는 넓어도 목마를 땐 한 병".
- 실제 대사를 길게 따오지 말고(다섯 단어 넘게 그대로 쓰지 않기), 배우 이름, 실제 상표 이름, 실존 인물은 쓰지 않음.
- 폭력, 사고, 죽음, 재난을 농담거리로 쓰지 않음. 작품이 무거우면 따뜻하거나 재치 있는 쪽으로.
- 작품을 잘 모르면 장르와 분위기로 쓰되 지어낸 줄거리를 사실처럼 쓰지 않음.
- 문장에 em dash(—)와 가운뎃점(·)을 쓰지 않음, 퍼센트 숫자 쓰지 않음.
출력 형식(JSON만): {"items":[{"tg":"...","copies":{"<opt id>":"카피"}}]}
작품: ${JSON.stringify(todo).slice(0, 12000)}`;
  let r: { text: string; svc: string };
  try { r = await callAi(prompt, { feature: "parody", json: true, temperature: 0.8, timeoutMs: 90000, maxTokens: 6000 }); } catch (e) { return j({ ok: false, error: String(e).slice(0, 200) }, 200); }
  const want = new Map<string, Set<string>>(todo.map((t: any) => [t.tg, new Set((t.opts || []).map((o: any) => o.id))]));
  const items: any[] = [];
  try {
    for (const it of parse(r.text).items || []) {
      const ok = want.get(it.tg); if (!ok) continue;
      for (const [cat, txt0] of Object.entries(it.copies || {})) { const txt = clean(String(txt0)); if (!ok.has(cat) || txt.length < 4 || txt.length > 40 || BAD.test(txt)) continue; items.push({ tg: it.tg, cat, txt }); }
    }
  } catch (e) { return j({ ok: false, error: "parse " + String(e).slice(0, 120) }, 200); }
  const put = items.length ? await rpc("cf_parody_put", { items, p_model: r.svc }) : 0;
  return j({ ok: true, works: todo.length, put, sample: items.slice(0, 3) });
});
