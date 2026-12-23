// 12/16 David: OTT 주간 톱10(한국). 넷플릭스 공식 국가별 주간 톱10(charts가 받아 nf_top10에 둔 것)에서 한국 최신 주를 ott_top10에 저장.
// 디즈니플러스, 애플TV+, 훌루는 공식 국가별 자료가 없어 아직 안 함. verify_jwt 끔, service role 또는 x-buddy-key만
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TMDB = (Deno.env.get("TMDB_TOKEN") || "").trim();
// 12/16 David: 영어 제목을 TMDB로 찾아 한국어 제목, 포스터, tkey(tv:123, movie:456)를 붙임. 한국 넷플릭스 순위라 한국어 원작과 최근 작품을 앞에 둠
async function tmGet(path: string, q: Record<string, string>): Promise<any> {
  if (!TMDB) return null;
  const u = new URL("https://api.themoviedb.org/3" + path); for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" }; if (TMDB.length > 60) h.Authorization = "Bearer " + TMDB; else u.searchParams.set("api_key", TMDB);
  try { const r = await fetch(u, { headers: h }); return r.ok ? await r.json() : null; } catch { return null; }
}
const tm = async (path: string, q: Record<string, string>): Promise<any[]> => ((await tmGet(path, q)) || {}).results || [];
const norm = (t: string) => t.toLowerCase().normalize("NFKC").replace(/[^a-z0-9가-힣]/g, "");
async function resolve(row: any) {
  const kind = row.kind === "film" ? "movie" : "tv";
  const L = await tm("/search/" + kind, { query: row.title, language: "en-US", include_adult: "false" });
  if (!L.length) return;
  const now = new Date().getFullYear();
  const sc = (x: any) => { const t = norm(x.name || x.title || ""), o = norm(x.original_name || x.original_title || ""), q = norm(row.title);
    const y = +String(x.first_air_date || x.release_date || "0").slice(0, 4) || 0;
    return (t === q || o === q ? 50 : 0) + (x.original_language === "ko" ? 30 : 0) + (y >= now - 1 ? 25 : y >= now - 4 ? 8 : 0) + Math.min(20, Math.log10(1 + (x.popularity || 0)) * 8); };
  const b = L.slice(0, 10).sort((a: any, c: any) => sc(c) - sc(a))[0];
  const ex = (x: any) => [x.name, x.title, x.original_name, x.original_title].some((t) => t && norm(t) === norm(row.title));
  if (!b || !ex(b)) return; // 제목이 정확히 같은 것만(다른 작품을 잘못 잇지 않게)
  const ko = (await tmGet(`/${kind}/${b.id}`, { language: "ko-KR" })) || {};
  row.tkey = kind + ":" + b.id; row.title_ko = ko.name || ko.title || b.name || b.title || ""; const pp = ko.poster_path || b.poster_path; row.poster = pp ? "https://image.tmdb.org/t/p/w342" + pp : "";
}
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(fn + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r.json();
}
Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const ok = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true);
  if (!ok) return j({ error: "forbidden" }, 403);
  // 12/23: 같은 파일을 두 번 받지 않게 charts가 받아 둔 nf_top10에서 한국 최신 주를 읽음
  const g = async (q: string) => { const r = await fetch(`${SB}/rest/v1/nf_top10?${q}`, { headers: { apikey: SR, Authorization: `Bearer ${SR}` } }); if (!r.ok) throw new Error("nf_top10 " + r.status); return await r.json() as any[]; };
  const best = (await g("select=week&scope=eq.KR&order=week.desc&limit=1"))[0]?.week || "";
  if (!best) return j({ error: "nf_top10 비어 있음" }, 502);
  const src = await g(`select=category,rank,title,season,weeks&scope=eq.KR&week=eq.${best}&order=category,rank`);
  const rows: any[] = src.map((o) => ({ platform: "netflix", country: "KR", kind: /film/i.test(o.category) ? "film" : "tv", week: best, rank: o.rank, title: o.title, season: o.season || "", weeks: o.weeks == null ? "" : String(o.weeks) }));
  for (let i = 0; i < rows.length; i += 5) await Promise.all(rows.slice(i, i + 5).map((x) => resolve(x).catch(() => null)));
  const n = rows.length ? await rpc("ott_top10_put", { p: rows }) : 0;
  return j({ ok: true, week: best, put: n, found: rows.filter((x) => x.tkey).length });
});
