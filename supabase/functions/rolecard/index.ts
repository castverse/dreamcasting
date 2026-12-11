import { callAi } from "./ai.ts";
// 12/9 이슈 15 1번: 배역 분석 카드(role_card, 240). 열린 배역마다 후보 묶음이 바뀔 때만 다시 만듦
// cron dc-rolecard(10분마다 _rolecard_wake)가 깨우고, 한 번에 최대 30배역을 5개씩 묶어 3묶음 병렬. verify_jwt 끔, service role 또는 x-buddy-key만
// 재료는 우리 데이터만(배역, 작품 장르, 원작 배우, 후보가 실제로 맡은 배역 이력 ip_cast). 지어내지 않음. 외모, 나이 숫자, 사생활 언급 금지
// 비용 계측: 바깥 AI 호출을 api_usage(fn rolecard)에 기록
const __FN = "rolecard", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const sv = /generativelanguage\.googleapis\.com/.test(url) ? "gemini" : /api\.anthropic\.com/.test(url) ? "anthropic" : null; if (sv) { if (r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(sv, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(sv, true, 0, 0)); else __rec(sv, false, 0, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;

const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function rpc(f: string, args: Record<string, unknown>) {
  const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(args) });
  const t = await r.text(); let d: any = null; try { d = JSON.parse(t); } catch (_) { d = t; }
  if (!r.ok) throw new Error(typeof d === "object" && d?.message ? d.message : String(t).slice(0, 200));
  return d;
}
// 12/11 #46: 주 모델 Claude Haiku 5.5(생각 끔, effort low. 시험에서 후보 누락 없고 가장 저렴), 402, 429, 5xx, 시간 초과면 Gemini(생각 low)로
// 공통 ai.ts가 Claude 동시 호출을 3개로 묶음. 카드에는 실제로 답한 모델을 기록. 주 모델은 환경 변수 ROLECARD_PRIMARY(gemini)로 되돌릴 수 있음
const PRIMARY = (Deno.env.get("ROLECARD_PRIMARY") || "claude").trim() === "gemini" ? "gemini" : "claude";
async function gen(prompt: string, deadline: number) { return await callAi(prompt, { feature: "rolecard", primary: PRIMARY, json: true, temperature: 0.2, timeoutMs: 70000, maxTokens: 12000, deadline }); }
// 12/11 #46 후처리: summary에 인물 관계어가 있는데 배역 설명(descr)이나 배역명에 같은 말이 없으면 summary를 비움(시험에서 대부 소니를 마이클의 장남으로 씀)
const REL = /장남|차남|삼남|막내아들|막내딸|장녀|차녀|외아들|외동딸|양아들|양녀|의붓|아들|(?<![가-힣])딸(?![기린려])|아내|남편|동생|오빠|누나|언니|(?<![가-힣])형(?=[이과을가의은도]|\s|$)|아버지|어머니|할머니|할아버지|손자(?!병)|손녀|조카|삼촌|(?<![가-힣])이모(?![티저])|고모|사촌|약혼자|전처|전남편|시어머니|장모|사위|며느리/g;
// descr가 비었거나 한글이 없으면(외국 작품 영어 설명) 대조할 수 없어 검사를 건너뜀
function relBad(summary: string, it: any) {
  if (!/[가-힣]/.test(String(it.descr || ""))) return false;
  const ref = String(it.descr || "") + " " + String(it.role || "");
  return [...new Set(summary.match(REL) || [])].some((w) => !ref.includes(w));
}
const parse = (t: string) => { const s = t.indexOf("{"), e = t.lastIndexOf("}"); return JSON.parse(s >= 0 && e > s ? t.slice(s, e + 1) : t); };
const BAD = /TMDB|tmdb|\d+\s*%|\d+\s*위|\d+\s*살|외모|얼굴|잘생|예쁘|몸매|키가/;
const cl = (t: unknown, n: number) => String(t || "").replace(/[—·]/g, ", ").replace(/\s{2,}/g, " ").trim().slice(0, n);
const okt = (t: string) => t.length >= 2 && !BAD.test(t);
const GAP = new Set(["가까움", "보통", "새 해석"]);

const mkPrompt = (items: any[]) => `당신은 캐스팅 팬 서비스의 캐스팅 분석가예요. 아래 배역마다 "배역 분석 카드"를 만들어 주세요. 이 카드는 유저마다 다른 AI 추천의 공통 재료로 쓰여요.
배역마다:
- summary: 배역 한 줄 요약(50자 안, 어떤 인물인지)
- tags: 배역 결 태그 2~4개(각 8자 안, 예: "냉철한 전략가", "상처 있는 순정", "거친 생존자")
- cands: 후보마다
  - tags: 이 배우가 실제로 맡아 온 배역의 결 태그 1~3개(credits에 있는 배역 이력에서만 판단, 없으면 빈 배열)
  - similar: credits 중 이 배역과 가장 닮은 배역 하나 {"work":작품,"ch":배역명}. 닮은 게 없으면 null. ch가 로마자(Kim Man-seok)면 한국 작품은 한글 이름(김만석)으로, 외국 작품은 원래 이름 그대로
  - orig_gap: 원작 배우(orig_actor)가 만든 이미지와의 거리 "가까움" | "보통" | "새 해석" 중 하나(배역 이력의 결로만 판단)
  - line: 이 배역에 맞는 근거 한 줄(40자 안, 맡았던 배역이나 장르 경험 같은 사실로)
지킬 것: 자료에 있는 사실만, 지어내지 말 것. 외모, 나이 숫자, 사생활, 사건 사고 언급 금지. 배우를 깎아내리지 말 것. em dash와 가운뎃점 금지. 한국어 해요체 아닌 짧은 명사형도 괜찮음.
cands에는 자료에 있는 후보를 한 명도 빠뜨리지 말고 모두 넣으세요.
출력 형식: {"roles":[{"role_id":숫자,"summary":"...","tags":["..."],"cands":[{"id":숫자,"tags":["..."],"similar":{"work":"...","ch":"..."}|null,"orig_gap":"...","line":"..."}]}]}
자료: ${JSON.stringify(items).slice(0, 24000)}`;

async function doChunk(items: any[], deadline: number): Promise<any> {
  const t0 = Date.now();
  const g = await gen(mkPrompt(items), deadline);
  let o: any;
  try { o = parse(g.text); } catch (e) {
    // 출력이 잘려 JSON이 깨지면 묶음을 반으로 나눠 한 번 더(한 배역 묶음이면 포기하고 다음 회차)
    if (items.length < 2 || deadline - Date.now() < 50000) throw e;
    const h = Math.ceil(items.length / 2), a = await doChunk(items.slice(0, h), deadline), b = await doChunk(items.slice(h), deadline);
    return { n: a.n + b.n, ms: Date.now() - t0, model: a.model, missing: a.missing + b.missing, retried: a.retried + b.retried, relCleared: a.relCleared + b.relCleared, split: true };
  }
  const outs: any[] = (o.roles || []).filter((x: any) => items.some((y) => +y.role_id === +x.role_id));
  // 12/11 #46: 빠진 후보(또는 빠진 배역)만 한 번 더 요청해 합침
  const miss: any[] = [];
  for (const it of items) {
    const x = outs.find((y) => +y.role_id === +it.role_id), got = new Set(((x && x.cands) || []).map((c: any) => +c.id));
    const lack = (it.candidates || []).filter((c: any) => !got.has(+c.id));
    if (lack.length) miss.push({ ...it, candidates: lack, _whole: !x });
  }
  let retried = 0;
  if (miss.length && deadline - Date.now() > 40000) {
    try {
      const o2 = parse((await gen(mkPrompt(miss.map(({ _whole, ...m }) => m)), deadline)).text);
      for (const x2 of o2.roles || []) {
        const m = miss.find((y) => +y.role_id === +x2.role_id); if (!m) continue;
        const x = outs.find((y) => +y.role_id === +x2.role_id);
        if (!x) outs.push(x2); else x.cands = [...(x.cands || []), ...(x2.cands || [])];
        retried++;
      }
    } catch (_) { /* 다음 회차에 다시(서명이 같으면 카드가 이미 있어 넘어가므로 빠진 후보는 tags 없이 남음) */ }
  }
  let n = 0, relCleared = 0;
  for (const x of outs) {
    const it = items.find((y) => +y.role_id === +x.role_id); if (!it) continue;
    const ids = new Set((it.candidates || []).map((c: any) => +c.id));
    const cands = (x.cands || []).filter((c: any, i: number, arr: any[]) => ids.has(+c.id) && arr.findIndex((d: any) => +d.id === +c.id) === i).map((c: any) => {
      const line = cl(c.line, 80), sim = c.similar && c.similar.work ? { work: cl(c.similar.work, 60), ch: cl(c.similar.ch, 40) } : null;
      return { id: +c.id, tags: (c.tags || []).map((g: unknown) => cl(g, 12)).filter(okt).slice(0, 3), similar: sim, orig_gap: GAP.has(String(c.orig_gap)) ? String(c.orig_gap) : null, line: okt(line) ? line : null };
    });
    const card = { summary: cl(x.summary, 100), tags: (x.tags || []).map((g: unknown) => cl(g, 12)).filter(okt).slice(0, 4), cands, v: 2 };
    if (!okt(card.summary)) card.summary = "";
    else if (relBad(card.summary, it)) { card.summary = ""; relCleared++; }
    await rpc("rolecard_put", { p_rid: +it.role_id, p_sig: it.sig, p_card: card, p_model: g.model });
    n++;
  }
  return { n, ms: Date.now() - t0, model: g.model, missing: miss.reduce((a, m) => a + m.candidates.length, 0), retried, relCleared };
}

Deno.serve(async (req) => {
  const DL = Date.now() + 140000;
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const okKey = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true);
  if (!okKey) return j({ error: "forbidden" }, 403);
  const body = await req.json().catch(() => ({}));
  const lim = Math.min(40, Math.max(1, +body.lim || 30));
  const todo: any[] = await rpc("rolecard_todo", { lim });
  const chunks: any[][] = []; for (let i = 0; i < todo.length; i += 5) chunks.push(todo.slice(i, i + 5));
  const out: any[] = [];
  // 3묶음씩 병렬(함수 제한 150초 안)
  for (let i = 0; i < chunks.length; i += 3) {
    if (Date.now() > DL - 40000) break; // 함수 제한 150초 안
    const rs = await Promise.all(chunks.slice(i, i + 3).map((c) => doChunk(c, DL).catch((e) => ({ n: 0, error: String(e).slice(0, 160) }))));
    out.push(...rs);
  }
  return j({ ok: true, roles: todo.length, made: out.reduce((a, x: any) => a + (x.n || 0), 0), out });
});
