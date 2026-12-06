// 배우 공식 X 계정 찾기 Edge Function (12/5)
// 요청: POST { names: ["배우 이름", ...] } (최대 4명). Wikidata P2002(X username)를 TMDB 인물 id(P4985) 또는 Wikidata id로 찾음
// 찾은 결과는 people.xh에 30일 저장. 공개 정보(공식 계정 이름)만 다룸
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ORIGINS = [/^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://pdavid97.github.io", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", Vary: "Origin" });
const XH = /^[A-Za-z0-9_]{1,15}$/;
Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  let names: string[] = [];
  try { const b = await req.json(); names = [...new Set((Array.isArray(b.names) ? b.names : []).filter((x: unknown) => typeof x === "string" && x.trim() && x.length <= 40).map((x: string) => x.trim()))].slice(0, 4) as string[]; } catch { return j({ error: "json" }, 400); }
  if (!names.length) return j({ x: {} });
  const q = names.map((n) => `"${n.replace(/"/g, "")}"`).join(",");
  const r = await fetch(`${SB}/rest/v1/people?select=id,name,tmdb_id,qid,xh,xh_at&name=in.(${encodeURIComponent(q)})`, { headers: H });
  const P: { id: number; name: string; tmdb_id: number | null; qid: string | null; xh: string | null; xh_at: string | null }[] = r.ok ? await r.json() : [];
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
      if (ok) await fetch(`${SB}/rest/v1/people?id=eq.${p.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ xh: x, xh_at: new Date().toISOString() }) });
    }
  }
  return j({ x: out });
});
