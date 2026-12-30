import { rateDeny } from "../_shared/rate.ts";
// 12/6: 작품 이름 찾기(작품 제안판 미리보기). TMDB 다국어 검색(search/multi, ko-KR)은 한국판 제목, 원제, 다른 나라 제목을 함께 찾음
// POST { q } -> [{ m, id, title, orig, year, poster, kind, pop }] 최대 5개(인물 제외). 결과는 tmdb_cache에 넣지 않음(가벼운 검색)
import { posterPicks, swapPoster } from "../_shared/poster.ts";
const TOKEN = (Deno.env.get("TMDB_TOKEN") || "").trim();
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
async function tm(path: string, q: Record<string, string>) {
  const u = new URL("https://api.themoviedb.org/3" + path); for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" }; if (TOKEN.length > 60) h.Authorization = "Bearer " + TOKEN; else u.searchParams.set("api_key", TOKEN);
  const r = await fetch(u, { headers: h }); return r.ok ? await r.json() : null;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const lim = await rateDeny(req, "wsearch", CORS); if (lim) return lim;
  const b = await req.json().catch(() => ({})) as { q?: string };
  const q = String(b.q || "").trim().slice(0, 60); if (q.length < 2) return j([]);
  try {
    const [ko, en] = await Promise.all([tm("/search/multi", { query: q, language: "ko-KR", include_adult: "false" }), tm("/search/multi", { query: q, language: "en-US", include_adult: "false" })]);
    const seen = new Map<string, any>();
    for (const x of [...(ko?.results || []), ...(en?.results || [])]) {
      if (x.media_type !== "tv" && x.media_type !== "movie") continue;
      const k = x.media_type + x.id; if (seen.has(k)) continue; seen.set(k, x);
    }
    const nz = (v: unknown) => String(v || "").toLowerCase().replace(/[\s:\-'".,!?·]/g, ""), qq = nz(q);
    const koT = new Map((ko?.results || []).map((x: any) => [x.media_type + x.id, x.title || x.name]));
    const out = [...seen.values()].map((x) => {
      const title = koT.get(x.media_type + x.id) || x.title || x.name, orig = x.original_title || x.original_name || "";
      const exact = [title, orig, x.title, x.name].some((t) => nz(t) === qq) ? 1 : 0;
      return { m: x.media_type, id: x.id, title, orig, year: String(x.release_date || x.first_air_date || "").slice(0, 4), poster: x.poster_path ? "https://image.tmdb.org/t/p/w342" + x.poster_path : "", kind: x.media_type === "tv" ? "드라마" : "영화", pop: Math.round(x.popularity || 0), sc: exact * 80 + Math.log10(1 + (x.vote_count || 0)) * 60 + Math.min(100, x.popularity || 0) };
    }).sort((a, z) => z.sc - a.sc).slice(0, 5);
    const pk = await posterPicks(out.map((x) => `${x.m}:${x.id}`));
    return j(out.map((x) => ({ ...x, poster: swapPoster(x.poster, pk.get(`${x.m}:${x.id}`)) })));
  } catch (e) { return j({ error: String(e) }, 502); }
});
