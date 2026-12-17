// 12/16 David: 첫 화면 최애 작품 추천의 "방영 중, 곧 공개" 칸. 하루 한 번 TMDB에서
//   한국 드라마: 최근 7일과 앞으로 7일 사이 방영 회차가 있는 작품(airing), 앞으로 90일 안에 첫 방영(soon)
//   영화: 한국 상영 중(playing), 한국 개봉 예정(soon, 앞으로 60일)
// 를 모아 now_titles_put으로 저장. 실사 드라마와 영화만(아래 SKIP). verify_jwt 끔, service role 또는 x-buddy-key만
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TMDB = (Deno.env.get("TMDB_TOKEN") || "").trim();
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(fn + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r.json();
}
async function g(path: string, q: Record<string, string>): Promise<any[]> {
  const u = new URL("https://api.themoviedb.org/3" + path);
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" };
  if (TMDB.length > 60) h.Authorization = "Bearer " + TMDB; else u.searchParams.set("api_key", TMDB);
  try { const r = await fetch(u, { headers: h }); if (!r.ok) return []; const d = await r.json(); return d.results || []; } catch { return []; }
}
const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
// 실사 드라마, 영화만: 토크쇼, 뉴스, 연속극, 리얼리티, 애니, 키즈, 다큐, 음악(공연) 뺌
const SKIP = [10767, 10763, 10766, 10764, 16, 10762, 99, 10402];
// 드라마 장르가 하나는 있어야 함(예능, 브이로그, 공연 실황이 장르 없이 섞여 들어옴)
const DRAMA = [18, 80, 9648, 35, 10765, 10759, 10768];
const P = (p: string | null) => p ? "https://image.tmdb.org/t/p/w342" + p : null;

Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const ok = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true);
  if (!ok) return j({ error: "forbidden" }, 403);
  if (!TMDB) return j({ error: "no TMDB_TOKEN" }, 500);
  const base = { language: "ko-KR", with_origin_country: "KR", without_genres: SKIP.join("|"), sort_by: "popularity.desc" };
  const pages = (path: string, q: Record<string, string>, n: number) => Promise.all(Array.from({ length: n }, (_, i) => g(path, { ...q, page: String(i + 1) }))).then((a) => a.flat());
  const [air, soonTv, play, soonMv] = await Promise.all([
    pages("/discover/tv", { ...base, "air_date.gte": day(-7), "air_date.lte": day(7) }, 2),
    pages("/discover/tv", { ...base, "first_air_date.gte": day(1), "first_air_date.lte": day(90) }, 1),
    pages("/movie/now_playing", { language: "ko-KR", region: "KR" }, 2),
    pages("/movie/upcoming", { language: "ko-KR", region: "KR" }, 2),
  ]);
  const rows: any[] = [], seen = new Set<string>();
  const add = (x: any, kind: string, status: string, d: string | null) => {
    const k = kind + ":" + x.id; if (seen.has(k)) return; seen.add(k);
    const title = String(x.name || x.title || "").trim(); if (!title || !x.poster_path) return;
    if ((x.genre_ids || []).some((n: number) => SKIP.includes(n))) return;
    if (kind === "tv" && !(x.genre_ids || []).some((n: number) => DRAMA.includes(n))) return;
    rows.push({ key: k, kind, title, poster: P(x.poster_path), status, day: d || "", pop: x.popularity || 0, origin: (x.origin_country || [])[0] || (x.original_language === "ko" ? "KR" : "") });
  };
  for (const x of soonTv) add(x, "tv", "soon", x.first_air_date);
  for (const x of air) add(x, "tv", "airing", x.first_air_date);
  const t0 = day(-45), t1 = day(0), t2 = day(60);
  for (const x of soonMv) if (x.release_date > t1 && x.release_date <= t2) add(x, "movie", "soon", x.release_date);
  for (const x of play) if (x.release_date >= t0 && x.release_date <= t1) add(x, "movie", "playing", x.release_date);
  const n = rows.length ? await rpc("now_titles_put", { p: rows }) : 0;
  const by = rows.reduce((o: Record<string, number>, r) => (o[r.status] = (o[r.status] || 0) + 1, o), {});
  return j({ ok: true, put: n, by });
});
