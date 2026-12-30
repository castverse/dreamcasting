import { rateDeny } from "../_shared/rate.ts";
// 12/12 리그 좌석 시트: 배우의 다가오는 일정과 방영 중인 작품(TMDB). POST { name } -> { upcoming: [...], airing: [...], at }
// people.tmdb_id로 TMDB combined_credits를 읽고, 영화는 개봉일이 오늘 전후 30일 안이거나 앞으로인 것, 드라마는 방영 중이거나 첫 방송이 앞으로인 것만.
// 토크쇼, 뉴스, 예능, 본인 출연은 뺌. 결과는 tmdb_cache 'sc:<이름>'에 7일 저장(fl_seat가 읽음)
const TOKEN = (Deno.env.get("TMDB_TOKEN") || "").trim();
const SB = Deno.env.get("SUPABASE_URL")!, SK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGINS = ["https://castverse.app", "https://www.castverse.app", "https://pdavid97.github.io"];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" });
const H = { Authorization: `Bearer ${TOKEN}`, accept: "application/json" };
const SH = { apikey: SK, Authorization: `Bearer ${SK}`, "Content-Type": "application/json" };
const SKIP_GENRE = new Set([10763, 10764, 10767]); // 뉴스, 리얼리티, 토크
const SELF = /^(self|himself|herself|narrator|host|guest|본인|진행)/i;
async function tm(p: string) { const r = await fetch(`https://api.themoviedb.org/3${p}${p.includes("?") ? "&" : "?"}language=ko-KR`, { headers: H }); return r.ok ? await r.json() : null; }

Deno.serve(async (req) => {
  const o = req.headers.get("origin"); const c = cors(o);
  if (req.method === "OPTIONS") return new Response("ok", { headers: c });
  const lim = await rateDeny(req, "sched", c); if (lim) return lim;
  try {
    const { name } = await req.json();
    const nm = String(name || "").trim().slice(0, 60);
    if (!nm) return new Response(JSON.stringify({ error: "name" }), { status: 400, headers: c });
    const key = "sc:" + nm;
    const hit = await fetch(`${SB}/rest/v1/tmdb_cache?k=eq.${encodeURIComponent(key)}&updated_at=gt.${new Date(Date.now() - 7 * 864e5).toISOString()}&select=url`, { headers: SH }).then((r) => r.json()).catch(() => []);
    if (hit?.[0]?.url) return new Response(hit[0].url, { headers: c });
    const pr = await fetch(`${SB}/rest/v1/people?name=eq.${encodeURIComponent(nm)}&merged_into=is.null&select=tmdb_id&tmdb_id=not.is.null&limit=1`, { headers: SH }).then((r) => r.json()).catch(() => []);
    const tid = pr?.[0]?.tmdb_id;
    const out: { upcoming: unknown[]; airing: unknown[]; at: string } = { upcoming: [], airing: [], at: new Date().toISOString() };
    if (tid) {
      const cc = await tm(`/person/${tid}/combined_credits`);
      const now = Date.now(), d30 = 30 * 864e5;
      const cast = ((cc?.cast || []) as Record<string, any>[]).filter((x) => !SELF.test(String(x.character || "")) && !(x.genre_ids || []).some((g: number) => SKIP_GENRE.has(g)));
      for (const x of cast.filter((x) => x.media_type === "movie" && x.release_date)) {
        const t = Date.parse(x.release_date);
        if (t > now - d30) out.upcoming.push({ kind: "movie", t: x.title, date: x.release_date, role: x.character || "", tk: `movie:${x.id}`, past: t <= now });
      }
      const tv = cast.filter((x) => x.media_type === "tv").sort((a, b) => String(b.first_air_date || "9999").localeCompare(String(a.first_air_date || "9999"))).slice(0, 6);
      for (const x of tv) {
        const d = await tm(`/tv/${x.id}`); if (!d) continue;
        const last = d.last_air_date ? Date.parse(d.last_air_date) : 0;
        const next = d.next_episode_to_air?.air_date || null;
        const first = d.first_air_date ? Date.parse(d.first_air_date) : 0;
        if (next && Date.parse(next) > now && (!first || first > now)) out.upcoming.push({ kind: "tv", t: d.name, date: d.first_air_date || next, role: x.character || "", tk: `tv:${x.id}` });
        else if (next || (last && last > now - 14 * 864e5 && d.in_production)) out.airing.push({ kind: "tv", t: d.name, ep: d.last_episode_to_air?.episode_number || null, next, role: x.character || "", tk: `tv:${x.id}`, net: d.networks?.[0]?.name || "" });
        else if (!first && d.in_production) out.upcoming.push({ kind: "tv", t: d.name, date: null, role: x.character || "", tk: `tv:${x.id}` });
      }
      out.upcoming = (out.upcoming as { date: string | null }[]).sort((a, b) => String(a.date || "9999").localeCompare(String(b.date || "9999"))).slice(0, 5);
      out.airing = out.airing.slice(0, 3);
    }
    const body = JSON.stringify(out);
    await fetch(`${SB}/rest/v1/tmdb_cache?on_conflict=k`, { method: "POST", headers: { ...SH, Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ k: key, url: body, updated_at: new Date().toISOString() }) }).catch(() => {});
    return new Response(body, { headers: c });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: c });
  }
});
