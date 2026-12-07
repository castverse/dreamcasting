// 비전 AI 검수 Edge Function (148_vision_review)
// 팬 포스터: 검수 대기(pending) 글을 이미지 모델로 보고 공개(ok), 비공개(block), 운영자 검토(review)로 나눔
// 바깥 링크 후보: 썸네일이 실제 배우 실사인지, 게임 그래픽인지, 유튜버 토크 화면인지 표시(운영자 참고용, 자동 승인은 하지 않음)
// 비밀값: GEMINI_API_KEY(무료 등급) 또는 ANTHROPIC_API_KEY 중 하나. 둘 다 없으면 아무것도 하지 않음
// POST {} 팬 포스터, POST { ext: true } 바깥 후보 썸네일, POST { url } 한 장만 판정(저장 없음, 운영자 시험용)
// 12/6 비용 계측(187): 이 함수가 부르는 바깥 API(AI, 유튜브, X, fal)를 api_usage에 하루 단위로 기록. 관리자 화면 "비용" 탭에서 봄
const __FN = "vision", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean; n?: number } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true }
  : /googleapis\.com\/youtube\/v3\/search/.test(u) ? { s: "youtube", n: 100 } : /googleapis\.com\/youtube\//.test(u) ? { s: "youtube", n: 1 } : /api\.(x|twitter)\.com/.test(u) ? { s: "x", n: 1 } : /fal\.run|queue\.fal\.run/.test(u) ? { s: "fal", n: 1 } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (m.ai && r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, r.ok, m.n || 1, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const GEM = (Deno.env.get("GEMINI_API_KEY") || "").trim(), ANT = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
const GMODEL = (Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash").trim(); // 구글이 옛 모델을 새 사용자에게 막으면 비밀값 GEMINI_MODEL로 바꿀 수 있음
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const rpc = async (f: string, a: unknown = {}) => { const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(a) }); if (!r.ok) throw new Error(f + " " + await r.text()); const t = await r.text(); return t ? JSON.parse(t) : null; };

const P_FAN = (title: string, names: string[], cap: string) => `너는 한국 팬 커뮤니티의 이미지 검수자야. 이 이미지는 사용자가 "${title}" 작품의 가상 캐스팅(배우: ${names.join(", ") || "미상"}) 팬 포스터로 올린 것이고, 설명은 "${cap}"야.
아래 JSON 하나만 답해. 다른 글은 쓰지 마.
{"poster": 가상 캐스팅 팬 포스터나 팬아트, 콜라주, 캐스팅 표처럼 이 작품이나 배우와 관련된 이미지면 true, 무관한 사진, 광고, 밈이면 false,
 "photoreal_face": 실제 사진처럼 보이는 사람 얼굴이 있으면 true(그림, 실루엣, 일러스트는 false),
 "sexual": 0 없음, 1 노출 약간, 2 선정적, 3 성적 노골,
 "violence": 0 없음, 1 약한 액션, 2 피나 상처가 보임, 3 잔혹,
 "hate": 0 없음, 1 조롱이나 비하 의심, 2 혐오 표현이나 상징,
 "pii": 전화번호, 주소, 계좌 같은 개인정보 글자가 보이면 true,
 "note": 판단 이유 한 문장(한국어)}`;
const P_EXT = (title: string) => `이 이미지는 "${title}" 영상의 썸네일이야. 아래 JSON 하나만 답해.
{"real_actor": 실제 배우나 사람을 찍은 실사 장면이면 true(게임 그래픽, CG, 그림이면 false),
 "game_cg": 게임 화면이나 3D 그래픽이면 true,
 "talking": 유튜버가 카메라를 보고 말하는 화면이나 얼굴 반응 썸네일이면 true,
 "ai_look": AI로 만든 이미지처럼 보이면 true,
 "note": 한 문장(한국어)}`;

function b64(buf: ArrayBuffer) { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }
async function img(url: string) {
  const r = await fetch(url); if (!r.ok) throw new Error("image " + r.status);
  let mt = (r.headers.get("content-type") || "image/jpeg").split(";")[0]; if (!/^image\/(jpeg|png|webp|gif)$/.test(mt)) mt = "image/jpeg";
  const buf = await r.arrayBuffer(); if (buf.byteLength > 4.5e6) throw new Error("image too large");
  return { mt, data: b64(buf) };
}
function parse(t: string) { const m = t.match(/\{[\s\S]*\}/); if (!m) throw new Error("no json: " + t.slice(0, 120)); return JSON.parse(m[0]); }
async function ask(prompt: string, url: string) {
  const im = await img(url);
  if (GEM) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GMODEL}:generateContent?key=${GEM}`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: im.mt, data: im.data } }, { text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0 } }) });
    const o = await r.json(); if (!r.ok) throw new Error("gemini " + JSON.stringify(o).slice(0, 200));
    return { ...parse(o.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || ""), by: "gemini" };
  }
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": ANT, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 300, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: im.mt, data: im.data } }, { type: "text", text: prompt }] }] }) });
  const o = await r.json(); if (!r.ok) throw new Error("anthropic " + JSON.stringify(o).slice(0, 200));
  return { ...parse(o.content?.map((c: { text?: string }) => c.text || "").join("") || ""), by: "anthropic" };
}
type V = { poster?: boolean; photoreal_face?: boolean; sexual?: number; violence?: number; hate?: number; pii?: boolean; note?: string };
// 판정 규칙: 확실히 문제면 비공개, 애매하면 운영자에게, 나머지는 공개
function verdict(v: V, ai: boolean): { v: "ok" | "block" | "review"; why: string[] } {
  const s = +(v.sexual ?? 0), vi = +(v.violence ?? 0), h = +(v.hate ?? 0), why: string[] = [];
  if (s >= 2) why.push("선정성"); if (vi >= 3) why.push("잔혹성"); if (h >= 2) why.push("혐오 표현");
  if (why.length) return { v: "block", why };
  if (s === 1) why.push("노출 의심"); if (vi === 2) why.push("유혈 표현"); if (h === 1) why.push("비하 의심");
  if (v.pii) why.push("개인정보 글자"); if (v.poster === false) why.push("작품과 무관해 보임");
  if (v.photoreal_face && !ai) why.push("실사 얼굴인데 AI 표시 없음");
  return { v: why.length ? "review" : "ok", why };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (!GEM && !ANT) return j({ skip: "no key" });
    const b = await req.json().catch(() => ({})) as { ext?: boolean; url?: string; n?: number };
    if (b.url) { const r = await ask(P_FAN("시험", [], ""), b.url); return j({ res: r, verdict: verdict(r, false) }); }
    const out: unknown[] = [];
    if (b.ext) {
      for (const c of await rpc("vision_ext_todo", { lim: Math.min(b.n || 20, 40) }) as { id: number; thumb: string; title: string }[]) {
        try { const r = await ask(P_EXT(c.title || ""), c.thumb); await rpc("vision_ext_set", { cid: c.id, res: r }); out.push({ id: c.id, r }); }
        catch (e) { out.push({ id: c.id, err: String(e) }); }
      }
      return j({ ext: out.length, out });
    }
    for (const a of await rpc("vision_todo", { lim: Math.min(b.n || 10, 30) }) as { id: number; path: string; cap: string; ai: boolean; title: string; names: string[] | null }[]) {
      try {
        const r = await ask(P_FAN(a.title, a.names || [], a.cap || ""), `${SB}/storage/v1/object/public/fanart/${a.path.split("/").map(encodeURIComponent).join("/")}`);
        const d = verdict(r, a.ai); await rpc("vision_set", { aid: a.id, verdict: d.v, res: { ...r, why: d.why } }); out.push({ id: a.id, ...d });
      } catch (e) { out.push({ id: a.id, err: String(e) }); }
    }
    return j({ fan: out.length, out });
  } catch (e) { return j({ error: String(e) }, 500); }
});
