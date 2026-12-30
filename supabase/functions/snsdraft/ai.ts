// AI 호출 공통(12/11 이슈 #44, #45, #46). 근거: 프로젝트 문서 dreamcasting/model-routing-2026-12-10.md
// 정본은 supabase/functions/_shared/ai.ts. 함수마다 같은 내용을 ai.ts로 복사해 둠(배포를 함수 폴더 하나로 끝내려고). 고치면 tools/sync_ai.sh로 복사
// - Gemini: thinkingConfig.thinkingLevel "low"(3.8 Flash는 minimal 미지원, low가 최저). 모델이 이 설정을 모르면 설정 없이 한 번 더
// - Claude(Haiku 5.5): temperature를 보내지 않음(400 deprecated), thinking disabled, effort low, max_tokens 4000 이상
// - Claude 동시 호출은 함수 인스턴스마다 3개까지(Anthropic 새 조직 동시 요청 한도)
// - 예비 경로: 주 모델이 402, 429, 5xx, 시간 초과, 연결 실패일 때만 다른 모델로. 그때 health_log에 장애 기록(10분에 한 번, fn ai:<기능>:<서비스>)
// - 기능별 모델: 환경 변수 GEMINI_MODEL_<기능>(없으면 GEMINI_MODEL, 그다음 gemini-3.8-flash), CLAUDE_MODEL_<기능>(없으면 claude-haiku-5-5)
//   생각 수준도 GEMINI_THINKING_<기능>(low, medium, high, off)로 바꿀 수 있음. 기본값은 지금 동작 그대로(모델) + low(생각)
// 호출 계측(api_usage)은 각 함수의 globalThis.fetch 감싸기가 그대로 맡음(여기서는 fetch를 부를 때마다 전역 fetch를 씀)

export type Svc = "gemini" | "claude";
export type AiOpt = {
  feature: string; // 기능 이름(환경 변수 접미사와 장애 기록에 씀): buddy, rolecard, scout, prodgen, meta, rtype
  json?: boolean; // JSON 응답(Gemini responseMimeType, Claude는 지시 한 줄 덧붙임)
  maxTokens?: number; // Claude max_tokens(4000 미만이면 4000)
  timeoutMs?: number;
  temperature?: number; // Gemini에만 보냄
  fallback?: boolean; // 예비 경로 사용(기본 true)
  extraModelEnv?: string[]; // GEMINI_MODEL_<기능> 다음, GEMINI_MODEL 전에 볼 환경 변수(meta의 GEMINI_MODEL_LITE 등)
  image?: { mt: string; data: string }; // 그림 한 장(base64). 글 앞에 붙여 보냄(vision)
  deadline?: number; // 이 시각(ms)까지 끝내야 함. 없으면 callAi 시작 + 140초(함수 제한 150초). 예비 호출과 Claude 자리 기다리기가 이 안에서만
};
export class AiError extends Error {
  status: number; svc: Svc;
  constructor(svc: Svc, status: number, msg: string) { super(`${svc} ${status} ${msg}`); this.svc = svc; this.status = status; }
}

const env = (k: string) => (Deno.env.get(k) || "").trim();
const up = (f: string) => f.toUpperCase().replace(/[^A-Z0-9]/g, "_");
export const GEM_KEY = env("GEMINI_API_KEY"), ANT_KEY = env("ANTHROPIC_API_KEY");
export function gemModel(feature: string, extra: string[] = []) {
  for (const k of [`GEMINI_MODEL_${up(feature)}`, ...extra, "GEMINI_MODEL"]) { const v = env(k); if (v) return v; }
  return "gemini-3.8-flash";
}
export const claudeModel = (feature: string) => env(`CLAUDE_MODEL_${up(feature)}`) || "claude-haiku-5-5";
const gemThinking = (feature: string) => (env(`GEMINI_THINKING_${up(feature)}`) || "low").toLowerCase();

// Claude 동시 3개 제한(인스턴스 안 세마포어). 자리가 나면 기다리던 호출에 바로 넘김(그 사이 새 호출이 끼어들지 못함)
// 기다리는 시간에 상한(마감 15초 전, 마감이 없으면 30초). 넘으면 429로 실패
const CLAUDE_MAX = 3;
let active = 0; const waiters: { go: () => void; done: boolean }[] = [];
async function slot<T>(fn: () => Promise<T>, waitUntil: number): Promise<T> {
  if (active < CLAUDE_MAX) active++;
  else {
    const w = { go: () => {}, done: false };
    const got = await new Promise<boolean>((res) => {
      let tm = 0;
      w.go = () => { if (w.done) return; w.done = true; clearTimeout(tm); res(true); };
      waiters.push(w);
      tm = setTimeout(() => { if (w.done) return; w.done = true; const i = waiters.indexOf(w); if (i >= 0) waiters.splice(i, 1); res(false); }, Math.max(0, waitUntil - Date.now()));
    });
    if (!got) throw new AiError("claude", 429, "local queue timeout");
  }
  try { return await fn(); } finally {
    let w; while ((w = waiters.shift()) && w.done) { /* 이미 시간 초과로 떠난 대기자 */ }
    if (w) w.go(); else active--;
  }
}

export async function callGemini(prompt: string, opt: AiOpt): Promise<string> {
  if (!GEM_KEY) throw new AiError("gemini", 0, "no GEMINI_API_KEY");
  const model = gemModel(opt.feature, opt.extraModelEnv), lvl = gemThinking(opt.feature);
  const gc = (thinking: boolean) => ({
    ...(opt.json !== false ? { responseMimeType: "application/json" } : {}),
    ...(opt.temperature != null ? { temperature: opt.temperature } : {}),
    ...(thinking && lvl !== "off" ? { thinkingConfig: { thinkingLevel: lvl } } : {}),
  });
  // 키는 주소가 아니라 헤더로(연결 실패 오류 메시지에 주소가 그대로 들어가도 키가 남지 않게)
  const call = (thinking: boolean) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": GEM_KEY }, signal: AbortSignal.timeout(Math.max(1000, Math.min(opt.timeoutMs || 60000, opt.deadline ? opt.deadline - Date.now() - 5000 : 1e9))),
    body: JSON.stringify({ contents: [{ parts: [...(opt.image ? [{ inline_data: { mime_type: opt.image.mt, data: opt.image.data } }] : []), { text: prompt }] }], generationConfig: gc(thinking) }),
  });
  let r = await call(true); let o: any = await r.json().catch(() => ({}));
  if (!r.ok && r.status === 400 && /thinking/i.test(JSON.stringify(o))) { r = await call(false); o = await r.json().catch(() => ({})); }
  if (!r.ok) throw new AiError("gemini", r.status, JSON.stringify(o).slice(0, 200));
  const t = o.candidates?.[0]?.content?.parts?.filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text || "").join("") || "";
  if (!t.trim()) throw new AiError("gemini", 502, "empty " + String(o.candidates?.[0]?.finishReason || ""));
  return t;
}

export async function callClaude(prompt: string, opt: AiOpt): Promise<string> {
  if (!ANT_KEY) throw new AiError("claude", 0, "no ANTHROPIC_API_KEY");
  const waitUntil = opt.deadline ? opt.deadline - 20000 : Date.now() + 30000;
  const text = opt.json !== false ? prompt + "\n\nJSON만 출력하세요." : prompt;
  return await slot(async () => {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      // 호출 시간 제한은 자리를 얻은 뒤 마감까지 남은 시간 안으로
      method: "POST", signal: AbortSignal.timeout(Math.max(1000, Math.min(opt.timeoutMs || 60000, opt.deadline ? opt.deadline - Date.now() - 5000 : 1e9))),
      headers: { "x-api-key": ANT_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: claudeModel(opt.feature), max_tokens: Math.max(opt.maxTokens || 4000, 4000),
        thinking: { type: "disabled" }, output_config: { effort: "low" },
        messages: [{ role: "user", content: opt.image ? [{ type: "image", source: { type: "base64", media_type: opt.image.mt, data: opt.image.data } }, { type: "text", text }] : text }],
      }),
    });
    const o: any = await r.json().catch(() => ({}));
    if (!r.ok) throw new AiError("claude", r.status, JSON.stringify(o).slice(0, 200));
    const t = (o.content || []).filter((c: { type?: string }) => !c.type || c.type === "text").map((c: { text?: string }) => c.text || "").join("");
    if (!t.trim()) throw new AiError("claude", 502, "empty " + String(o.stop_reason || ""));
    return t;
  }, waitUntil);
}

// 예비 경로로 넘길 오류: 402(잔액), 408, 429(한도), 5xx, 시간 초과나 연결 실패, 키 없음(status 0). 400 같은 요청 오류는 넘기지 않음
export function canFallback(e: unknown) {
  if (e instanceof AiError) return e.status === 0 || e.status === 402 || e.status === 408 || e.status === 429 || e.status >= 500;
  return true; // 시간 초과(AbortError), 연결 실패
}

// 장애 기록: api_usage와 따로 health_log에(10분에 한 번, 기능과 서비스마다)
const lastNote: Record<string, number> = {};
function noteOutage(feature: string, svc: Svc, e: unknown, to: Svc) {
  const k = feature + ":" + svc, now = Date.now();
  if (lastNote[k] && now - lastNote[k] < 600000) return; lastNote[k] = now;
  const SB = env("SUPABASE_URL"), SR = env("SUPABASE_SERVICE_ROLE_KEY"); if (!SB || !SR) return;
  const st = e instanceof AiError ? e.status : 0, kind = e instanceof AiError && st === 0 ? "nokey" : st || "net";
  const msg0 = (e instanceof Error ? e.message : String(e)).replace(/key=[^&\s)]+/gi, "key=***").replace(/AIza[0-9A-Za-z_-]{10,}/g, "***").replace(/sk-ant-[0-9A-Za-z_-]+/g, "***");
  const msg = /local queue/.test(msg0) ? "우리 쪽 대기열 시간 초과 " + msg0 : msg0;
  const p = fetch(`${SB}/rest/v1/health_log`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ fn: `ai:${feature}:${svc}`, err: `${kind} 예비 ${to}로 전환: ${msg.slice(0, 160)}` }) }).catch(() => {});
  try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ }
}

// 주 모델로 부르고, 넘길 수 있는 오류면 예비 모델로. 실제로 답한 모델을 돌려줌
// 마감(deadline)까지 15초 넘게 남았을 때만 예비로 넘기고, 예비 호출 시간 제한은 남은 시간 - 5초 안으로 줄임
export async function callAi(prompt: string, opt0: AiOpt & { primary?: Svc }): Promise<{ text: string; svc: Svc; model: string; ms: number }> {
  const opt = { ...opt0, deadline: opt0.deadline || Date.now() + 140000 };
  // 12/29: Gemini 잔액이 없어 부를 때마다 402로 실패한 뒤 Claude로 넘어가던 것을, 처음부터 Claude로. 다시 채우면 환경 변수 GEMINI_FIRST=1
  const want: Svc = opt.primary || "gemini", first: Svc = want === "gemini" && ANT_KEY && env("GEMINI_FIRST") !== "1" ? "claude" : want, second: Svc = first === "gemini" ? "claude" : "gemini";
  const run = (s: Svc, o: AiOpt) => s === "gemini" ? callGemini(prompt, o) : callClaude(prompt, o);
  const name = (s: Svc) => s === "gemini" ? gemModel(opt.feature, opt.extraModelEnv) : claudeModel(opt.feature);
  let t0 = Date.now();
  try { return { text: await run(first, opt), svc: first, model: name(first), ms: Date.now() - t0 }; } catch (e) {
    if (opt.fallback === false || !canFallback(e)) throw e;
    if (!(second === "gemini" ? GEM_KEY : ANT_KEY)) throw e;
    const left = opt.deadline - Date.now();
    if (left < 15000) throw e;
    noteOutage(opt.feature, first, e, second);
    t0 = Date.now();
    return { text: await run(second, { ...opt, timeoutMs: Math.min(opt.timeoutMs || 60000, left - 5000) }), svc: second, model: name(second), ms: Date.now() - t0 };
  }
}
