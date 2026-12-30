import { rateDeny } from "../_shared/rate.ts";
// 배우 공식 X 계정 찾기 Edge Function (12/5)
// 요청: POST { names: ["배우 이름", ...] } (최대 4명). Wikidata P2002(X username)를 TMDB 인물 id(P4985) 또는 Wikidata id로 찾음
// 찾은 결과는 people.xh에 30일 저장. 공개 정보(공식 계정 이름)만 다룸
// 12/5: quote:true면 배우 본인이 올린 최근 원글 20건 중 사진이 있는 글(답글과 재게시 제외, 사진 글이 없으면 인용하지 않음) 주소를 q로 돌려줌. X API(비밀값 X_BEARER, 없으면 생략)로 찾아 people.xq에 3일 캐시
// 우리는 사진을 받거나 저장하지 않음. X가 인용 카드로 배우 프로필 사진과 글을 직접 보여 줌
// 12/6 비용 계측(187): 이 함수가 부르는 바깥 API(AI, 유튜브, X, fal)를 api_usage에 하루 단위로 기록. 관리자 화면 "비용" 탭에서 봄
const __FN = "xh", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean; n?: number } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true }
  : /googleapis\.com\/youtube\/v3\/search/.test(u) ? { s: "youtube", n: 100 } : /googleapis\.com\/youtube\//.test(u) ? { s: "youtube", n: 1 } : /api\.(x|twitter)\.com/.test(u) ? { s: "x", n: 1 } : /fal\.run|queue\.fal\.run/.test(u) ? { s: "fal", n: 1 } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (m.ai && r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, r.ok, m.n || 1, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ORIGINS = [/^https:\/\/(www\.)?castverse\.app$/, /^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://castverse.app", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", Vary: "Origin" });
const XH = /^[A-Za-z0-9_]{1,15}$/;
const XB = Deno.env.get("X_BEARER") || "";
Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const lim = await rateDeny(req, "xh", h); if (lim) return lim;
  const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  let names: string[] = [], quote = false;
  try { const b = await req.json(); quote = !!b.quote; names = [...new Set((Array.isArray(b.names) ? b.names : []).filter((x: unknown) => typeof x === "string" && x.trim() && x.length <= 40).map((x: string) => x.trim()))].slice(0, 4) as string[]; } catch { return j({ error: "json" }, 400); }
  if (!names.length) return j({ x: {} });
  const q = names.map((n) => `"${n.replace(/"/g, "")}"`).join(",");
  const r = await fetch(`${SB}/rest/v1/people?select=id,name,tmdb_id,qid,xh,xh_at,xid,xq,xq_at&name=in.(${encodeURIComponent(q)})`, { headers: H });
  const P: { id: number; name: string; tmdb_id: number | null; qid: string | null; xh: string | null; xh_at: string | null; xid: string | null; xq: string | null; xq_at: string | null }[] = r.ok ? await r.json() : [];
  const out: Record<string, string> = {};
  const todo = P.filter((p) => { if (p.xh_at && Date.now() - Date.parse(p.xh_at) < 30 * 864e5) { if (p.xh) out[p.name] = p.xh; return false; } return true; });
  if (todo.length) {
    const tids = todo.filter((p) => p.tmdb_id).map((p) => `"${p.tmdb_id}"`).join(" "), qids = todo.filter((p) => p.qid && /^Q\d+$/.test(p.qid)).map((p) => `wd:${p.qid}`).join(" ");
    const byT = new Map<string, string>(), byQ = new Map<string, string>();
    let ok = true;
    const sp = async (s: string) => { const x = await fetch("https://query.wikidata.org/sparql", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/sparql-results+json", "User-Agent": "dreamcasting/1.0 (https://pdavid97.github.io/dreamcasting/)" }, body: "query=" + encodeURIComponent(s) }); if (!x.ok) { ok = false; return []; } return (await x.json()).results.bindings as Record<string, { value: string }>[]; };
    try {
      if (tids) for (const b of await sp(`SELECT ?tid ?x WHERE { VALUES ?tid { ${tids} } ?item wdt:P4985 ?tid ; wdt:P2002 ?x . }`)) if (XH.test(b.x.value) && !byT.has(b.tid.value)) byT.set(b.tid.value, b.x.value);
      if (qids) for (const b of await sp(`SELECT ?item ?x WHERE { VALUES ?item { ${qids} } ?item wdt:P2002 ?x . }`)) { const k = b.item.value.split("/").pop()!; if (XH.test(b.x.value) && !byQ.has(k)) byQ.set(k, b.x.value); }
    } catch { ok = false; /* 못 찾으면 언급 없이 */ }
    for (const p of todo) {
      const x = (p.tmdb_id && byT.get(String(p.tmdb_id))) || (p.qid && byQ.get(p.qid)) || null;
      if (x) out[p.name] = x;
      if (x) p.xh = x;
      if (ok) await fetch(`${SB}/rest/v1/people?id=eq.${p.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ xh: x, xh_at: new Date().toISOString() }) });
    }
  }
  const qs: Record<string, string> = {};
  if (quote) {
    for (const p of P) {
      const hd = out[p.name];
      if (!hd) continue;
      if (p.xq_at && Date.now() - Date.parse(p.xq_at) < 3 * 864e5) { if (p.xq) qs[p.name] = p.xq; continue; }
      if (!XB) continue;
      try {
        const XA = { Authorization: `Bearer ${XB}` };
        let xid = p.xid;
        if (!xid) { const u = await fetch(`https://api.x.com/2/users/by/username/${hd}`, { headers: XA }); if (u.ok) xid = ((await u.json()).data || {}).id || null; }
        let url: string | null = null;
        if (xid) {
          // 사진이 있는 글만 인용(사진 없는 글은 인용 카드에 작은 프로필 사진만 나와 의미가 없음). 최근 원글 20건에서 고름
          const t = await fetch(`https://api.x.com/2/users/${xid}/tweets?max_results=20&exclude=retweets,replies&expansions=attachments.media_keys&media.fields=type`, { headers: XA });
          if (t.ok) { const jj = await t.json(); const photo = new Set(((jj.includes || {}).media || []).filter((m: { type: string }) => m.type === "photo").map((m: { media_key: string }) => m.media_key)); const ts: { id: string; attachments?: { media_keys?: string[] } }[] = jj.data || []; const pick = ts.find((x) => (x.attachments?.media_keys || []).some((k) => photo.has(k))); if (pick) url = `https://x.com/${hd}/status/${pick.id}`; }
          else if (t.status === 429 || t.status >= 500 || t.status === 402) continue;
        }
        if (url) qs[p.name] = url;
        await fetch(`${SB}/rest/v1/people?id=eq.${p.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ xid, xq: url, xq_at: new Date().toISOString() }) });
      } catch { /* 인용 없이 언급만 */ }
    }
  }
  return j({ x: out, q: qs });
});
