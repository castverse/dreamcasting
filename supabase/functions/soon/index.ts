// 공개 예정작 도감(12/23 David): 편성이 끝났거나 개봉을 알린 작품을 ip_work, ip_cast, arc_soon에 채움. 규칙은 docs/rules/2026-12-23-upcoming-works.md
// POST { run: true, dry: true }  : 오늘부터 내년 말까지의 작품을 TMDB에서 찾고, arc_soon에 이미 있는 작품은 날짜, 포스터, 출연진을 새로 받음. dry면 저장 없이 목록만
// POST { find: [["tv", "제목", 2027], ...] } : 제목으로 TMDB 번호 찾기(손으로 넣을 때, 저장 없음)
// verify_jwt 끔, service role 또는 x-buddy-key만
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TK = (Deno.env.get("TMDB_TOKEN") || "").trim();
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
  if (!r.ok) throw new Error(path.split("?")[0] + " " + r.status + " " + (await r.text()).slice(0, 200));
  const x = await r.text(); return x ? JSON.parse(x) : null;
}
const rpc = (f: string, b: unknown) => db("rpc/" + f, { method: "POST", body: JSON.stringify(b) });
async function t(path: string, q: Record<string, string> = {}) {
  const u = new URL("https://api.themoviedb.org/3/" + path);
  for (const [k, v] of Object.entries({ language: "ko-KR", ...q })) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" };
  if (TK.length > 60) h.Authorization = "Bearer " + TK; else u.searchParams.set("api_key", TK);
  for (let n = 0; ; n++) {
    const r = await fetch(u, { headers: h });
    if (r.ok) return await r.json();
    if (n >= 3 || (r.status !== 429 && r.status < 500)) throw new Error("tmdb " + r.status);
    await new Promise((f) => setTimeout(f, 800 * (n + 1)));
  }
}
async function pool<T>(xs: T[], n: number, f: (x: T) => Promise<void>) {
  let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) await f(xs[i++]); }));
}
// 토크, 뉴스, 리얼리티, 키즈, 다큐, 공연, TV 영화 뺌. 애니메이션은 자동으로 넣지 않고 손으로만(한국 어린이 극장판이 많음). 영미권 극장 애니메이션은 넣음
const NOTV = [10767, 10763, 10764, 16, 10762, 99], NOMV = [99, 10402, 10770], NOTY = ["Reality", "Talk Show", "News", "Documentary", "Video"];
const ADKW = /softcore|pinku|erotic movie|pornograph/i, ANTH = /베스트\s?극장|드라마\s?(스페셜|스테이지|페스타|시티)|단막/;
const NET: Record<string, string> = { "Disney+": "디즈니+", Netflix: "넷플릭스", TVING: "티빙", "Apple TV": "애플TV", "Apple TV+": "애플TV", "Prime Video": "프라임 비디오", "TV Chosun": "TV조선", "TV CHOSUN": "TV조선", "Channel A": "채널A", "Coupang Play": "쿠팡플레이", wavve: "웨이브", Wavve: "웨이브", KBS2: "KBS", KBS1: "KBS" };
const CAST = 12;
const kst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const day = (x: unknown) => { const s = String(x || "").slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ""; };
// 1월 1일과 12월 31일은 "그해 안"이라는 뜻으로 적힌 날짜가 대부분이라 날짜로 쓰지 않음
const firm = (s: string) => s && !/-(01-01|12-31)$/.test(s) ? s : "";

type Hit = { key: string; why: string };
async function discover(from: string, to: string, fail: string[]): Promise<Map<string, Hit>> {
  const out = new Map<string, Hit>();
  const go = async (m: "tv" | "movie", why: string, q: Record<string, string>, pages: number, ok: (x: any) => boolean) => {
    const dk = m === "tv" ? "first_air_date" : "primary_release_date";
    for (let p = 1; p <= pages; p++) {
      try {
        const d = await t(`discover/${m}`, { include_adult: "false", sort_by: "popularity.desc", [dk + ".gte"]: from, [dk + ".lte"]: to, ...q, page: String(p) });
        for (const x of d.results || []) if (ok(x)) out.set(`${m}:${x.id}`, { key: `${m}:${x.id}`, why });
        if (p >= (d.total_pages || 0)) break;
      } catch (e) { fail.push(`${why}/${p} ${e}`); break; }
    }
  };
  const g = (x: any, no: number[]) => !(x.genre_ids || []).some((n: number) => no.includes(n));
  await Promise.all([
    go("tv", "kr-tv", { with_origin_country: "KR", with_original_language: "ko" }, 6, (x) => g(x, NOTV) && (x.genre_ids || []).length > 0),
    go("movie", "kr-movie", { with_origin_country: "KR", with_original_language: "ko" }, 6, (x) => g(x, [...NOMV, 16]) && !!x.poster_path),
    go("movie", "en-movie", { with_original_language: "en", with_release_type: "3" }, 8, (x) => g(x, NOMV) && !!x.poster_path && (x.popularity || 0) >= 2),
    go("movie", "jp-movie", { with_original_language: "ja", with_origin_country: "JP", with_release_type: "3" }, 3, (x) => g(x, [...NOMV, 16]) && !!x.poster_path && /[가-힣]/.test(x.title || "")),
    go("tv", "en-tv", { with_original_language: "en", with_networks: "213|2739|2552|49|1024|453|3186" }, 4, (x) => g(x, NOTV) && !!x.poster_path),
  ]);
  return out;
}
async function run(b: any) {
  const dry = b.dry !== false, today = kst(), to = `${+today.slice(0, 4) + 1}-12-31`, fail: string[] = [], drop: string[][] = [], hold: string[][] = [];
  const old: any[] = await db("arc_soon?select=key,hand,hide,day,y&order=key&limit=2000") || [], om = new Map(old.map((x) => [x.key, x]));
  const found = await discover(today, to, fail);
  // 이미 공개되고 한 달이 지난 작품은 더 받지 않음(그 뒤는 도감의 다른 갱신이 맡음)
  const late = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const keys = [...new Set([...old.filter((x) => !x.hide && !(x.day && x.day < late)).map((x) => x.key), ...found.keys()])].filter((k) => !om.get(k)?.hide);
  const rx = new RegExp(await rpc("_adult_rx", {}), "i"), works: any[] = [], cast: any[] = [];
  await pool(keys, 10, async (key) => {
    const [m, id] = key.split(":"), hand = !!om.get(key)?.hand, known = om.has(key);
    try {
      const d = await t(`${m}/${id}`, { append_to_response: m === "tv" ? "aggregate_credits,keywords" : "credits,keywords,release_dates" });
      const title = String(d.title || d.name || "").trim(), c: any[] = ((m === "tv" ? d.aggregate_credits : d.credits)?.cast || []).filter((x: any) => x.id && x.name);
      const kw = (d.keywords?.results || d.keywords?.keywords || []).map((x: any) => String(x.name)).join("|"), ko = d.original_language === "ko";
      if (d.adult || rx.test(title) || ADKW.test(kw)) { hold.push([key, title]); return; }
      const R: any[] = d.release_dates?.results || [], at = (cc: string) => (R.find((x) => x.iso_3166_1 === cc)?.release_dates || []).filter((x: any) => [2, 3, 4].includes(x.type)).map((x: any) => day(x.release_date)).filter(Boolean).sort()[0] || "";
      const main = day(m === "tv" ? d.first_air_date : d.release_date), kr = m === "movie" ? firm(at("KR")) : "", dt = kr || firm(main);
      // 한국 개봉일이 아직 없는 외국 영화는 어느 나라 날짜인지 함께 적음
      const land = m === "movie" && !ko && !kr && dt ? (d.origin_country?.[0] === "JP" ? "일본" : (d.origin_country || []).includes("US") ? "북미" : "현지") : null;
      if (!hand && !known) {
        const why = !title || (ko ? !/[가-힣0-9A-Za-z]/.test(title) : /[\u3040-\u30ff\u4e00-\u9fff\u0e00-\u0e7f]/.test(title)) ? "제목" : /Canceled/.test(d.status || "") ? "취소" : m === "tv" && NOTY.includes(d.type) ? "종류" : ANTH.test(title) ? "단막극 묶음"
          : !dt ? "날짜 없음" : c.length < (m === "tv" ? 2 : 3) ? "출연진" : m === "movie" && d.runtime > 0 && d.runtime < 60 ? "단편" : "";
        if (why) { drop.push([key, title, why]); return; }
      }
      const net = (d.networks || []).map((x: any) => String(x.name))[0] || "";
      works.push({ key, why: found.get(key)?.why || "", title, title_en: d.original_title || d.original_name || null, day: dt || null, y: +(dt || main).slice(0, 4) || null, land, plat: m === "tv" ? NET[net] || net || null : null,
        lang: d.original_language || null, countries: d.origin_country || [], genres: (d.genres || []).map((x: any) => x.name), pop: d.popularity || null, poster: d.poster_path || null, st: d.status || null, lead: c.slice(0, 2).map((x) => x.name), cn: c.length });
      const rows = c.slice(0, CAST).map((x: any, o: number) => ({ key, tmdb_person: x.id, name: x.name, character: (m === "tv" ? x.roles?.[0]?.character : x.character) || "", ord: m === "tv" ? o : x.order ?? o, gender: x.gender ?? null, profile: x.profile_path || null }));
      cast.push(...new Map(rows.map((x) => [x.tmdb_person, x])).values());
    } catch (e) { fail.push(key + " " + e); }
  });
  let put: unknown = null;
  if (!dry && works.length) put = await rpc("arc_soon_put", { p_works: works, p_cast: cast });
  return j({ dry, n: works.length, cast: cast.length, put, hold, drop, fail, list: works.map((w) => [w.key, w.title, w.day || w.y, w.land, w.plat, w.poster ? 1 : 0, w.cn, Math.round((w.pop || 0) * 10) / 10, w.why, w.lead.join("/")]) });
}
Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!(auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }) === true))) return j({ error: "forbidden" }, 403);
  if (!TK) return j({ error: "TMDB_TOKEN 없음" }, 500);
  const b = await req.json().catch(() => ({}));
  try {
    if (b.run) return await run(b);
    if (Array.isArray(b.find)) {
      const out: any[] = [];
      await pool(b.find.slice(0, 120), 10, async ([m, q]: [string, string]) => {
        const d = await t(`search/${m === "movie" ? "movie" : "tv"}`, { query: q, include_adult: "false" });
        out.push([q, (d.results || []).slice(0, 5).map((x: any) => [x.id, x.title || x.name, x.original_title || x.original_name, x.release_date || x.first_air_date || "", x.original_language, x.poster_path ? 1 : 0])]);
      });
      return j({ out });
    }
  } catch (e) { return j({ error: String(e) }, 502); }
  return j({ error: "mode" }, 400);
});
