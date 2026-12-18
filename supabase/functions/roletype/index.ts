import { callAi } from "./ai.ts";
// 배역 유형 채우기(355). 비용 계측: 바깥 AI 호출을 api_usage(fn roletype)에 기록
const __FN = "roletype", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini" } : /api\.anthropic\.com/.test(u) ? { s: "anthropic" } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || a.total_input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, false, 0, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;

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

// 12/18부터 기본은 Decision 2(decideAll), body.mode "gen"이거나 Decision 2가 실패하면 Gemini 생성. 12/17 밤 David 승인: 열린 배역의 배역 유형(rtype, 16결 4글자)을 채움. roletype_todo(배역 분석 카드 요약과 결 태그, 배역 설명)를
// Gemini에 넘겨 4축으로 나누고 roletype_put으로 저장(이미 있는 값은 덮지 않음, 판단이 어려우면 "?"). verify_jwt 끔, service role 또는 x-buddy-key만
const RT16: Record<string, string> = {WLMG:"햇살 천재",WLMA:"능글 책사",WLPG:"직진 수호자",WLPA:"열혈 주인공",WDMG:"상처 품은 치유자",WDMA:"미소 뒤 복수자",WDPG:"희생하는 방패",WDPA:"벼랑 끝 생존자",CLMG:"츤데레 천재",CLMA:"차가운 승부사",CLPG:"무뚝뚝 보디가드",CLPA:"오만한 챔피언",CDMG:"외로운 감시자",CDMA:"냉혹한 흑막",CDPG:"고독한 늑대",CDPA:"폭주하는 악역"};
const GEM = (Deno.env.get("GEMINI_API_KEY") || "").trim();
const DEC_MIN = 0.6;
const AXQ = {
  temp: { type: "choice", instructions: "이 인물의 온도는?", criteria: { W: "다정: 사람에게 따뜻하고 감정을 드러냄", C: "냉정: 차갑거나 무뚝뚝, 거리를 둠" } },
  light: { type: "choice", instructions: "이 인물의 빛은?", criteria: { L: "밝음: 유쾌하고 희망적, 큰 상처가 중심이 아님", D: "그늘: 상처, 비밀, 어둠, 고독이 인물의 중심" } },
  arm: { type: "choice", instructions: "이 인물의 무기는?", criteria: { M: "머리: 지략, 말, 계산, 전문 지식으로 푼다", P: "몸: 몸, 행동, 힘, 직진하는 감정으로 부딪친다" } },
  aim: { type: "choice", instructions: "이 인물이 향하는 곳은?", criteria: { G: "지킨다: 사람, 가족, 정의, 일상을 지키는 쪽", A: "차지한다: 성공, 권력, 복수, 승리, 사랑을 손에 넣는 쪽" } },
};
async function decideOne(t: any): Promise<{ id: number; code: string } | null> {
  const input = `작품: 《${t.title || ""}》\n배역: ${t.ch || ""}\n원작 배우: ${t.orig || ""}\n설명: ${String(t.descr || "").slice(0, 300)}\n요약: ${t.summary || ""}\n태그: ${JSON.stringify(t.tags || [])}`;
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/decisions", { method: "POST", signal: AbortSignal.timeout(20000),
    headers: { "x-goog-api-key": GEM, "Content-Type": "application/json" }, body: JSON.stringify({ model: "gemini-decision-2", input, questions: AXQ }) });
  if (!r.ok) throw new Error("dec2 " + r.status);
  const a = (await r.json()).answers || {};
  const ks = ["temp", "light", "arm", "aim"], code = ks.map((k) => String(a[k]?.choice || "")).join("");
  if (!/^[WC][LD][MP][GA]$/.test(code)) return null;
  // 12/18 David 승인: 네 축 중 하나라도 확신도가 DEC_MIN 아래면 "?"(유형을 붙이지 않고 7일 뒤 다시). 틀린 유형이 배역 지도와 취향 분석에 섞이는 것보다 빠지는 편이 나음
  const low = ks.some((k) => +(a[k]?.confidence ?? 0) < DEC_MIN);
  return { id: +t.id, code: low ? "?" : code };
}
async function decideAll(todo: any[]) {
  if (!GEM) return null;
  const out: { id: number; code: string }[] = []; let i = 0, fail = 0;
  await Promise.all(Array.from({ length: Math.min(4, todo.length) }, async () => {
    while (i < todo.length) { const t = todo[i++]; try { const x = await decideOne(t); if (x) out.push(x); } catch (_) { fail++; } }
  }));
  if (fail > todo.length / 2) return null;
  return out;
}
Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const okKey = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true);
  if (!okKey) return j({ error: "forbidden" }, 403);
  const body = await req.json().catch(() => ({}));
  const n = Math.max(1, Math.min(60, +body.n || 40));
  const todo: any[] = await rpc("roletype_todo", { n });
  if (!todo.length) return j({ ok: true, done: true, put: 0 });
  // 12/18 David 승인: Gemini Decision 2(판정 전용, 출력 요금 없음)로 4축을 판정. 12/18 시험에서 3.8 Flash low와 같은 품질(정답 129배역 4글자 일치 44% 대 42%), 비용 약 16분의 1. 실패하면 아래 Gemini 생성 경로로
  if (body.mode !== "gen") {
    const dec = await decideAll(todo).catch(() => null);
    if (dec && dec.length) { const put = await rpc("roletype_put", { items: dec, p_model: "dec2" }); return j({ ok: true, model: "dec2", roles: todo.length, got: dec.length, put, sample: dec.slice(0, 5) }); }
  }
  const prompt = `드라마, 영화, 원작 작품의 등장인물(배역)을 네 축으로 나눠 4글자 코드로 답하세요.
축 1 온도: W 다정(사람에게 따뜻하고 감정을 드러냄) / C 냉정(차갑거나 무뚝뚝, 거리를 둠)
축 2 빛: L 밝음(유쾌하고 희망적, 큰 상처가 중심이 아님) / D 그늘(상처, 비밀, 어둠, 고독이 인물의 중심)
축 3 무기: M 머리(지략, 말, 계산, 전문 지식으로 푼다) / P 몸(몸, 행동, 힘, 직진하는 감정으로 부딪친다)
축 4 향하는 곳: G 지킨다(사람, 가족, 정의, 일상을 지키는 쪽) / A 차지한다(성공, 권력, 복수, 승리, 사랑을 손에 넣는 쪽)
코드 순서는 온도, 빛, 무기, 향하는 곳(예: WLPA). 16유형 이름 참고: ${Object.entries(RT16).map(([k,v])=>k+" "+v).join(", ")}.
배역 요약, 결 태그, 설명과 작품에 대해 널리 알려진 사실로만 판단하고, 누구인지 모르거나 정보가 모자라면 "?"로 답하세요(지어내지 않음).
출력 형식(JSON만): {"items":[{"id":배역번호,"code":"WLPA"}]}
배역: ${JSON.stringify(todo).slice(0, 14000)}`;
  let r: { text: string; svc: string };
  try { r = await callAi(prompt, { feature: "roletype", json: true, temperature: 0.2, timeoutMs: 100000, maxTokens: 4000 }); } catch (e) { return j({ ok: false, error: String(e).slice(0, 200) }, 200); }
  const ids = new Set(todo.map((t: any) => +t.id)); const items: any[] = [];
  try { for (const it of parse(r.text).items || []) { const id = +it.id, c = String(it.code || "").toUpperCase().trim(); if (!ids.has(id)) continue; items.push({ id, code: /^[WC][LD][MP][GA]$/.test(c) ? c : "?" }); } }
  catch (e) { return j({ ok: false, error: "parse " + String(e).slice(0, 120) }, 200); }
  const put = items.length ? await rpc("roletype_put", { items, p_model: r.svc }) : 0;
  return j({ ok: true, roles: todo.length, got: items.length, put, sample: items.slice(0, 5) });
});
