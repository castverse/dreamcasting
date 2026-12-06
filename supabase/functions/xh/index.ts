// 배우 공식 X 계정 찾기 Edge Function (12/5)
// 요청: POST { names: ["배우 이름", ...] } (최대 4명). Wikidata P2002(X username)를 TMDB 인물 id(P4985) 또는 Wikidata id로 찾음
// 찾은 결과는 people.xh에 30일 저장. 공개 정보(공식 계정 이름)만 다룸
// 12/5: quote:true면 배우 본인이 올린 최근 원글 20건 중 사진이 있는 글(답글과 재게시 제외, 사진 글이 없으면 인용하지 않음) 주소를 q로 돌려줌. X API(비밀값 X_BEARER, 없으면 생략)로 찾아 people.xq에 3일 캐시
// 우리는 사진을 받거나 저장하지 않음. X가 인용 카드로 배우 프로필 사진과 글을 직접 보여 줌
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ORIGINS = [/^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://pdavid97.github.io", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", Vary: "Origin" });
const XH = /^[A-Za-z0-9_]{1,15}$/;
const XB = Deno.env.get("X_BEARER") || "";
Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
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
