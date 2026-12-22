// 한국 작품 도감 보강(12/22 David): TMDB에서 한국 드라마와 영화를 찾아 ip_work, ip_cast에 더함. 규칙은 docs/rules/2026-12-22-kr-archive.md
// POST { sync: "tv" | "movie", from, to, lv: "wide" | "core", dry: true } : 기준에 맞고 아직 없는 작품을 한 번에 최대 80편. 기본은 dry(저장 없음)
//   실제로 넣으려면 dry:false와 app_config arc_kr {"on":true}가 모두 필요. 이미 있는 작품은 건드리지 않음. 새 줄은 grp {kr_arc}
//   돌려준 skip을 다음 호출에 그대로 넘기고, left가 0이고 fail이 비면 끝
// POST { people: 60, lead: 2, dry: true } : 새 작품의 주요 배우 중 people에 없는 사람을 잇거나 만듦(arc_ppl_put). dry:false는 arc_kr이 켜져 있어야 함
// 아래 둘은 조사용(저장 없음)
// POST { m: "tv" | "movie", from: 2017, to: 2020, votes: 3 } : 연도별 discover 결과(짧은 칸 이름)
// POST { keys: ["tv:123", ...] } (최대 250) : 출연진 수, 방송사, 회차, 상영 시간처럼 거르기에 쓰는 상세
// verify_jwt 끔, service role 또는 x-buddy-key만
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TK = (Deno.env.get("TMDB_TOKEN") || "").trim();
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function keyOk(k: string) {
  const r = await fetch(`${SB}/rest/v1/rpc/buddy_key_ok`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_k: k }) });
  return r.ok && await r.json() === true;
}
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
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
  if (!r.ok) throw new Error(path.split("?")[0] + " " + r.status + " " + (await r.text()).slice(0, 200));
  const x = await r.text(); return x ? JSON.parse(x) : null;
}
// 시기별 TMDB 평가 수 하한. 옛 작품과 드라마는 유명해도 평가가 적어(모래시계 5~9개) 낮게 둠
const MINV: Record<string, Record<string, (y: number) => number>> = {
  wide: { tv: (y) => y < 2000 ? 1 : y < 2010 ? 2 : y < 2020 ? 5 : 15, movie: (y) => y < 2000 ? 5 : 15 },
  core: { tv: (y) => y < 2000 ? 1 : y < 2010 ? 4 : y < 2020 ? 15 : 30, movie: (y) => y < 2000 ? 15 : y < 2017 ? 50 : 80 },
};
// 토크, 뉴스, 리얼리티, 애니, 키즈, 다큐 뺌. 드라마는 극 장르가 하나는 있어야 함(일일극 10766 포함)
const NO = [10767, 10763, 10764, 16, 10762, 99], DR = [18, 80, 9648, 35, 10765, 10759, 10768, 10766];
const NOTY = ["Reality", "Talk Show", "News", "Documentary", "Video"];
const ADKW = /softcore|pinku|erotic movie|pornograph/i;
// 여러 단막극을 한 제목으로 묶은 프로그램은 배역이 회차마다 달라 넣지 않음(전설의 고향은 이름난 연작이라 그대로)
const ANTH = /베스트\s?극장|드라마\s?(스페셜|스테이지|페스타|시티)|단막/;
// 표시나 제목에 걸리지만 사람이 확인한 일반 작품: 음란서생, 야한(夜限) 사진관
const OKKEY = new Set(["movie:133336", "tv:223890"]);
const CAST = 12, BATCH = 80;
async function sync(b: any) {
  const m = b.sync === "movie" ? "movie" : "tv", from = +b.from, to = +b.to, lv = MINV[b.lv] ? String(b.lv) : "wide", dry = b.dry !== false;
  if (!(from >= 1900 && to >= from && to - from <= 60)) return j({ error: "years" }, 400);
  if (!dry && (await db("app_config?k=eq.arc_kr&select=v"))?.[0]?.v?.on !== true) return j({ error: "arc_kr off" }, 409);
  const rx = new RegExp(await db("rpc/_adult_rx", { method: "POST", body: "{}" }), "i");
  const dk = m === "tv" ? "first_air_date" : "primary_release_date", keys = new Set<string>(), fail: string[] = [], bad: string[] = [], short: string[] = [];
  await pool(Array.from({ length: to - from + 1 }, (_, i) => from + i), 5, async (y) => {
    const raw = new Set<number>();
    for (let p = 1; ; p++) {
      try {
        const d = await t(`discover/${m}`, { with_origin_country: "KR", with_original_language: "ko", include_adult: "false", sort_by: "vote_count.desc", "vote_count.gte": String(MINV[lv][m](y)), [dk + ".gte"]: `${y}-01-01`, [dk + ".lte"]: `${y}-12-31`, page: String(p) });
        for (const x of d.results || []) {
          const g: number[] = x.genre_ids || []; raw.add(x.id);
          if (x.poster_path && !g.some((n) => NO.includes(n)) && (m === "movie" || g.some((n) => DR.includes(n)))) keys.add(`${m}:${x.id}`);
        }
        // 평가 수가 같은 작품은 쪽 사이에서 자리가 바뀌어 빠질 수 있음. 모자란 수를 알림
        if (p >= (d.total_pages || 0)) { if (raw.size < (d.total_results || 0)) short.push(`${y} ${raw.size}/${d.total_results}`); break; }
      } catch (e) { fail.push(`${y}/${p} ${e}`); break; }
    }
  });
  const skip: string[] = Array.isArray(b.skip) ? b.skip.map(String) : [];
  const all = [...keys].filter((k) => !skip.includes(k)), have = new Set<string>();
  for (let i = 0; i < all.length; i += 150) for (const r of await db(`ip_work?select=key&key=in.(${encodeURIComponent(all.slice(i, i + 150).map((k) => `"${k}"`).join(","))})`)) have.add(r.key);
  const todo = all.filter((k) => !have.has(k)), works: any[] = [], cast: any[] = [], hold: string[][] = [], drop: string[][] = [];
  await pool(todo.slice(0, BATCH), 8, async (key) => {
    try {
      const id = key.split(":")[1], d = await t(`${m}/${id}`, { append_to_response: m === "tv" ? "aggregate_credits,keywords" : "credits,keywords" });
      const title = String(d.title || d.name || "").trim(), c: any[] = (m === "tv" ? d.aggregate_credits : d.credits)?.cast || [], n = c.length;
      const kw = (d.keywords?.results || d.keywords?.keywords || []).map((x: any) => String(x.name)).join("|");
      const year = +String(d.release_date || d.first_air_date || "").slice(0, 4) || null;
      if (!OKKEY.has(key) && (d.adult || rx.test(title) || ADKW.test(kw))) { hold.push([key, title]); return; }
      let why = !title || !year || !/[가-힣0-9A-Za-z]/.test(title) || /[\u4e00-\u9fff\u0e00-\u0e7f]/.test(title.replace(/\(.*?\)/g, "")) ? "title"
        : m === "tv" && NOTY.includes(d.type) ? "type" : n < 4 || c.slice(0, 10).filter((x) => x.profile_path).length < 2 ? "cast"
        // 회차가 1~2로 적힌 것은 단막극. 출연진이 많으면 회차 기록이 덜 된 연속극
        : m === "tv" && (d.number_of_episodes || 0) <= 2 && n < 12 ? "single" : m === "movie" && d.runtime > 0 && d.runtime < 60 ? "short" : "";
      if (!why && m === "tv" && ANTH.test(title)) why = "단막극 묶음";
      if (why) { drop.push([key, title, why]); return; }
      works.push({ key, grp: ["kr_arc"], title, title_en: d.original_title || d.original_name, year, lang: d.original_language || null, countries: d.origin_country || [], genres: (d.genres || []).map((x: any) => x.name), pop: d.popularity || null, poster: d.poster_path || null, updated_at: new Date().toISOString() });
      const rows = c.slice(0, CAST).map((x: any, o: number) => ({ key, tmdb_person: x.id, name: x.name, character: (m === "tv" ? x.roles?.[0]?.character : x.character) || "", ord: m === "tv" ? o : x.order ?? o, gender: x.gender ?? null, profile: x.profile_path || null }));
      cast.push(...new Map(rows.map((x) => [x.tmdb_person + "|" + x.character, x])).values());
    } catch (e) { bad.push(key); fail.push(key + " " + e); }
  });
  let put: any = null;
  if (!dry && works.length) {
    // 작품과 출연진을 한 트랜잭션으로(중간에 멈춰도 출연진 없는 작품이 남지 않음). 이미 있는 작품은 그대로
    put = await db("rpc/arc_kr_put", { method: "POST", body: JSON.stringify({ p_works: works, p_cast: cast }) });
  }
  return j({ m, lv, dry, list: all.length, have: have.size, add: works.length, cast: cast.length, put, left: Math.max(0, todo.length - BATCH) + bad.length, hold, drop, fail, short,
    skip: [...skip, ...(dry ? todo.slice(0, BATCH).filter((k) => !bad.includes(k)) : [...hold, ...drop].map((x) => x[0]))], titles: works.map((w) => w.title) });
}
// 작품에 나온 배우를 people에 이음. 같은 이름과 성인물 위주 출연자는 DB 함수가 걸러 이유만 남김
async function people(b: any) {
  const dry = b.dry !== false, lim = Math.min(Math.max(+b.people || 60, 1), 80), skip: number[] = Array.isArray(b.skip) ? b.skip.map(Number).filter(Number.isInteger) : [];
  if (!dry && (await db("app_config?k=eq.arc_kr&select=v"))?.[0]?.v?.on !== true) return j({ error: "arc_kr off" }, 409);
  const rx = new RegExp(await db("rpc/_adult_rx", { method: "POST", body: "{}" }), "i");
  const q = await db("rpc/arc_ppl_todo", { method: "POST", body: JSON.stringify({ p_lim: lim, p_lead: Math.max(1, +(b.lead ?? 2)), p_skip: skip }) });
  const rows: any[] = [], fail: string[] = [], bad: number[] = [], day = (x: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || "")) ? x : null;
  await pool(q.ids as number[], 8, async (id) => {
    try {
      const d = await t(`person/${id}`, { append_to_response: "combined_credits" }), c: any[] = (d.combined_credits?.cast || []).filter((x: any) => !(x.genre_ids || []).some((g: number) => [10767, 10763, 10764, 99, 10402].includes(g)) && !/^(self|himself|herself|본인)/i.test(x.character || ""));
      const ko = [...new Set((d.also_known_as || []).map((x: string) => x.trim()).filter((x: string) => /^[가-힣]{2,5}$/.test(x)))] as string[];
      const name = /[가-힣]/.test(d.name || "") ? d.name : ko.length === 1 ? ko[0] : d.name || "";
      const en = [d.name, ...(d.also_known_as || [])].find((x: string) => /^[A-Za-z][A-Za-z .'-]+$/.test(x || "")) || null;
      const seen = new Map<string, any>(c.map((x) => [`${x.media_type}:${x.id}`, x]));
      rows.push({ t: id, name, bday: day(d.birthday), dday: day(d.deathday), gender: d.gender || null, en, pop: d.popularity ?? null, pob: d.place_of_birth || "", dep: d.known_for_department || null, adult: !!d.adult,
        n: seen.size, x: [...seen.values()].filter((x) => x.adult || (rx.test(x.title || x.name || "") && (x.vote_count || 0) < 200)).length });
    } catch (e) { fail.push(id + " " + e); bad.push(id); }
  });
  const res = rows.length ? await db("rpc/arc_ppl_put", { method: "POST", body: JSON.stringify({ p: rows, p_dry: dry }) }) : [];
  return j({ dry, todo: q.left, res, fail, skip: [...skip, ...bad, ...(dry ? rows.map((x) => x.t) : [])] });
}
Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!(auth === SR || (key && await keyOk(key)))) return j({ error: "forbidden" }, 403);
  const b = await req.json().catch(() => ({}));
  if (b.sync) { try { return TK ? await sync(b) : j({ error: "TMDB_TOKEN 없음" }, 500); } catch (e) { return j({ error: String(e) }, 502); } }
  if (b.people) { try { return TK ? await people(b) : j({ error: "TMDB_TOKEN 없음" }, 500); } catch (e) { return j({ error: String(e) }, 502); } }
  if (Array.isArray(b.keys)) {
    const out: any[] = [], fail: string[] = [];
    await pool(b.keys.filter((k: unknown) => /^(tv|movie):\d+$/.test(String(k))).slice(0, 250), 10, async (k: string) => {
      const [m, id] = k.split(":");
      try {
        const d = await t(`${m}/${id}`, { append_to_response: m === "tv" ? "aggregate_credits,keywords" : "credits,keywords" });
        const c = (m === "tv" ? d.aggregate_credits : d.credits)?.cast || [];
        out.push({ k, cn: c.length, cp: c.slice(0, 10).filter((x: any) => x.profile_path).length, ch: c.slice(0, 10).filter((x: any) => x.character || x.roles?.[0]?.character).length,
          top: c.slice(0, 4).map((x: any) => [x.id, x.name]), net: (d.networks || []).map((x: any) => x.name).slice(0, 3), ep: d.number_of_episodes ?? null, rt: d.runtime ?? null, ty: d.type || null, st: d.status || null,
          g: (d.genres || []).map((x: any) => x.name), oc: d.origin_country || [], ov: String(d.overview || "").slice(0, 120), kw: (d.keywords?.results || d.keywords?.keywords || []).map((x: any) => x.name).slice(0, 12) });
      } catch { fail.push(k); }
    });
    return j({ out, fail });
  }
  const m = b.m === "movie" ? "movie" : "tv", from = +b.from, to = +b.to, votes = String(Math.max(0, +(b.votes ?? 1)));
  if (!(from >= 1900 && to >= from && to - from <= 60)) return j({ error: "years" }, 400);
  const dk = m === "tv" ? "first_air_date" : "primary_release_date", out: any[] = [], fail: string[] = [];
  // 연도마다 따로 불러 쪽 수 상한(500)에 걸리지 않게
  await pool(Array.from({ length: to - from + 1 }, (_, i) => from + i), 5, async (y) => {
    for (let p = 1; ; p++) {
      try {
        const d = await t(`discover/${m}`, { with_origin_country: "KR", include_adult: "false", sort_by: "vote_count.desc", "vote_count.gte": votes, [dk + ".gte"]: `${y}-01-01`, [dk + ".lte"]: `${y}-12-31`, page: String(p) });
        for (const x of d.results || []) out.push([x.id, x.name || x.title, String(x.first_air_date || x.release_date || "").slice(0, 10), x.vote_count, x.vote_average, Math.round((x.popularity || 0) * 10) / 10, x.genre_ids || [], x.poster_path ? 1 : 0, x.original_language, x.overview ? 1 : 0]);
        if (p >= (d.total_pages || 0)) break;
      } catch (e) { fail.push(`${y}/${p} ${e}`); break; }
    }
  });
  return j({ m, n: out.length, out, fail });
});
