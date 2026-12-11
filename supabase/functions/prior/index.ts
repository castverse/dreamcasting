// 12/6: 이미 실사화된 적 있는 IP(게임, 만화, 애니 원작 판)는 그 배역을 실사로 연기한 배우를 후보에 꼭 넣음
// 예: 게임 스파이더맨 판의 Spider-Man 역에 토비 맥과이어, 앤드루 가필드, 톰 홀랜드. 울버린 역에 휴 잭맨
// POST { tid, alias? } : 한 판. alias는 한글 배역명의 영어 이름(예: {"몽키 D. 루피": "Monkey D. Luffy"}). POST { all: true } : aug(게임), aua(만화, 애니) 판 전부
// 찾는 법: TMDB에서 판 제목과 배역명으로 영화, 드라마를 찾고(애니메이션 장르 제외), 출연진 배역명에 이 배역 이름이 들어 있고 목소리 출연이 아닌 배우
// recommend가 다시 돌아도 지우지 않게 pick은 seed. 후보 표시: pick_src.prior = { t: 작품명, y: 연도, ch: 그 작품 배역명 }, pick_why는 "《작품》(연도)에서 이 배역을 연기"
// 12/11 #48 최근 실사판 찾기(work.live): 게임, 애니, 만화, 소설, 웹툰 원작 판의 같은 작품 실사 영화, 드라마를 TMDB에서 찾아
//   { live: true, titles: [...] }          : DB에 쓰지 않고 찾기만(ipgen이 판을 저장하기 전에 불러 work.live를 넣음, 트리거가 바로 숨김)
//   { live: true, tid }                    : 한 판. 찾으면 work.live를 채우고 열린 판이면 topic_recent_hide로 숨김(dry: true면 쓰지 않음)
//   { live: true, all: true, dry? }        : 원작이 영화, 드라마가 아닌 판 전부(열린 판과 대기 초안)
//   같은 작품 판정: 제목(또는 원제)이 판 제목과 정확히 같고, 애니메이션 장르가 아니고, TMDB 키워드에 원작 표시(based on, live action)가 있어야 함
//   날짜: 영화는 개봉일, 드라마는 다음 방영일이나 마지막 방영일. 아직 공개 전(In Production, Planned, Post Production)이고 날짜가 없거나 지났으면 오늘
//   한국 웹툰, 웹소설 원작은 우리 기사(cast_signal 확정 보도)에 같은 작품의 드라마화 확정이 있으면 오늘 날짜로 봄(그 판 자체가 제작 중 작품 판이면 제외)
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const TOKEN = (Deno.env.get("TMDB_TOKEN") || "").trim();
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
async function tm(path: string, q: Record<string, string> = {}) {
  const u = new URL("https://api.themoviedb.org/3" + path);
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" };
  if (TOKEN.length > 60) h.Authorization = "Bearer " + TOKEN; else u.searchParams.set("api_key", TOKEN);
  for (let i = 0; i < 3; i++) { const r = await fetch(u, { headers: h }); if (r.status === 429) { await new Promise((x) => setTimeout(x, 800 * (i + 1))); continue; } return r.ok ? await r.json() : null; }
  return null;
}
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9가-힣\s]/g, " ").replace(/\s+/g, " ").trim();
// 배역 이름 조각: "Peter Parker / Spider-Man" -> ["peter parker", "spider man"]. 성만 같은 경우를 막으려고 두 단어 이상이거나 6자 이상인 조각만
const parts = (s: string) => s.split(/\/|\(|\)|,| aka | as /i).map(norm).filter((x) => x && (x.includes(" ") || x.length >= 6));
const VOICE = /\(voice\)|voice|목소리|narrat/i;

async function forTopic(tid: string, alias: Record<string, string> = {}) {
  const [t] = await (await rest(`topics?select=id,title,work&id=eq.${encodeURIComponent(tid)}`)).json();
  if (!t) return { tid, err: "no topic" };
  const roles = await (await rest(`roles?select=id,ch,orig&topic_id=eq.${encodeURIComponent(tid)}`)).json() as { id: number; ch: string; orig: string | null }[];
  const titles = [...new Set([t.title, t.work?.original, t.work?.title].filter(Boolean).map((x: string) => x.replace(/\s*[:(].*$/, "").trim()))];
  // 작품 찾기: 판 제목과 배역명으로 영화, 드라마 검색
  const works = new Map<string, { m: string; id: number; title: string; year: string; pop: number }>();
  const qs = [...titles, ...roles.map((r) => (alias[r.ch] || r.ch || "").replace(/\s*\(.*\)$/, "").trim()).filter((x) => x.length >= 3)];
  for (const q of qs.slice(0, 6)) {
    for (const m of ["movie", "tv"]) {
      const r = await tm(`/search/${m}`, { query: q, language: "ko-KR" });
      for (const x of (r?.results || []).slice(0, 8)) {
        if ((x.genre_ids || []).includes(16)) continue; // 애니메이션 제외
        if ((x.vote_count || 0) < 30) continue;
        works.set(m + x.id, { m, id: x.id, title: x.title || x.name, year: String(x.release_date || x.first_air_date || "").slice(0, 4), pop: x.popularity || 0 });
      }
    }
  }
  const W = [...works.values()].sort((a, b) => b.pop - a.pop).slice(0, 18);
  const credits: { w: typeof W[0]; cast: { id: number; name: string; character: string; order: number }[] }[] = [];
  for (const w of W) {
    const c = w.m === "movie" ? await tm(`/movie/${w.id}/credits`) : await tm(`/tv/${w.id}/aggregate_credits`);
    const cast = (c?.cast || []).map((x: any) => ({ id: x.id, name: x.name, character: x.character || (x.roles || []).map((r: any) => r.character).join(" / "), order: x.order ?? 99 }));
    credits.push({ w, cast });
  }
  const out: unknown[] = [];
  for (const r of roles) {
    const want = [...parts(r.ch || ""), ...parts(alias[r.ch] || "")]; if (!want.length) continue;
    const found = new Map<number, { name: string; w: typeof W[0]; ch: string }>();
    for (const { w, cast } of credits) for (const c of cast) {
      if (!c.character || VOICE.test(c.character) || c.order > 15) continue;
      const have = parts(c.character);
      if (!have.some((h) => want.some((x) => h === x || h.includes(x) || x.includes(h) && h.length >= 6))) continue;
      const prev = found.get(c.id); if (!prev || (w.year && prev.w.year && w.year < prev.w.year)) found.set(c.id, { name: c.name, w, ch: c.character });
    }
    if (!found.size) continue;
    const cur = await (await rest(`candidates?select=id,name,person_id&role_id=eq.${r.id}`)).json() as { id: number; name: string; person_id: number | null }[];
    for (const [pid, f] of [...found.entries()].slice(0, 6)) {
      const [pp] = await (await rest(`people?select=id,name&tmdb_id=eq.${pid}`)).json() as { id: number; name: string }[];
      let name = pp?.name;
      if (!name) { const d = await tm(`/person/${pid}`, { language: "ko-KR" }); const ko = (d?.also_known_as || []).find((a: string) => /^[가-힣\s]+$/.test(a)); name = (d?.name && /[가-힣]/.test(d.name) ? d.name : ko) || f.name; }
      const why = `${f.w.title ? `《${f.w.title}》` : "실사판"}${f.w.year ? `(${f.w.year})` : ""}에서 이 배역을 연기`;
      const src = { prior: { t: f.w.title, y: f.w.year, ch: f.ch, tmdb: pid } };
      const ex = cur.find((c) => (pp && c.person_id === pp.id) || c.name === name);
      if (ex) { await rest(`candidates?id=eq.${ex.id}`, { method: "PATCH", body: JSON.stringify({ in_set: true, pick: "seed", pick_why: why, pick_src: src }) }); out.push({ role: r.ch, keep: name, why }); continue; }
      const ins = await rest("candidates", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ role_id: r.id, name, person_id: pp?.id || null, kind: "actor", in_set: true, pick: "seed", pick_why: why, pick_src: src }) });
      out.push({ role: r.ch, add: name, why, ok: ins.ok });
    }
  }
  return { tid, works: W.length, out };
}

const today = () => new Date().toISOString().slice(0, 10);
const LIVE_SKIP = new Set(["영화", "드라마"]); // 원작 자체가 영상이면 250 판정(work.date, year)이 맡음
const stripSub = (x: string) => x.replace(/\s*[:(\uff1a].*$/, "").trim();
type Live = { title: string; date: string; tmdb: string; src: string; status?: string; at: string };
async function findLive(titles: string[]): Promise<Live | null> {
  const want = new Set<string>();
  for (const x of titles.filter(Boolean)) { const a = norm(x), b = norm(stripSub(x)); if (a.length >= 2) want.add(a); if (b.length >= 2) want.add(b); }
  if (!want.size) return null;
  const qs = [...new Set(titles.filter(Boolean).flatMap((x) => [x, stripSub(x)]).filter((x) => x.length >= 2))].slice(0, 4);
  const seen = new Set<string>(); const hits: Live[] = [];
  for (const q of qs) for (const m of ["movie", "tv"]) {
    const r = await tm(`/search/${m}`, { query: q, language: "ko-KR" });
    for (const x of (r?.results || []).slice(0, 10)) {
      const key = m + x.id; if (seen.has(key)) continue; seen.add(key);
      if ((x.genre_ids || []).includes(16)) continue; // 애니메이션 제외
      const names = [x.title, x.name, x.original_title, x.original_name].filter(Boolean).map((n: string) => norm(n));
      const names2 = [x.title, x.name, x.original_title, x.original_name].filter(Boolean).map((n: string) => norm(stripSub(n)));
      if (![...names, ...names2].some((n) => want.has(n))) continue;
      const d = await tm(`/${m}/${x.id}`, { language: "ko-KR", append_to_response: "keywords" });
      if (!d || (d.genres || []).some((g: { id: number }) => g.id === 16)) continue;
      const kws = (d.keywords?.keywords || d.keywords?.results || []).map((k: { name: string }) => k.name || "");
      if (!kws.some((k: string) => /based on|live action|adaptation/i.test(k))) continue;
      const pre = /In Production|Planned|Post Production|Rumored/i.test(d.status || "");
      let date = m === "movie" ? (d.release_date || "") : (d.next_episode_to_air?.air_date || d.last_air_date || d.first_air_date || "");
      if (pre && (!date || date < today())) date = today();
      if (!/^\d{4}-\d{2}-\d{2}/.test(date)) continue;
      hits.push({ title: `${d.title || d.name}${m === "tv" ? " (실사 드라마)" : " (실사 영화)"}`, date: date.slice(0, 10), tmdb: `${m}/${x.id}`, src: "tmdb", status: d.status || "", at: new Date().toISOString() });
    }
  }
  hits.sort((a, b) => (a.date < b.date ? 1 : -1));
  return hits[0] || null;
}
// 한국 웹툰, 웹소설 원작: 우리 기사에 같은 작품 드라마화 확정 보도가 있으면(그 판이 제작 중 작품 판 자체가 아니면) 오늘 날짜
async function newsLive(tid: string, title: string): Promise<Live | null> {
  const key = title.replace(/[*,()%]/g, " ").trim(); if (key.length < 2) return null;
  const rows = await (await rest(`cast_signal?select=work,topic_id&stage=eq.confirmed&status=neq.rejected&limit=200&work=ilike.${encodeURIComponent("*" + key + "*")}`)).json().catch(() => []) as { work: string; topic_id: string | null }[];
  const ok = (Array.isArray(rows) ? rows : []).filter((x) => x.topic_id !== tid && norm(x.work || "") === norm(title));
  if (!ok.length) return null;
  return { title: `${ok[0].work} (드라마화 확정 보도)`, date: today(), tmdb: "", src: "news", at: new Date().toISOString() };
}
async function liveTopic(tid: string, dry: boolean) {
  const [t] = await (await rest(`topics?select=id,title,work,auto,closed_at,settled_at&id=eq.${encodeURIComponent(tid)}`)).json();
  if (!t) return { tid, err: "no topic" };
  const w = t.work || {};
  if (LIVE_SKIP.has(w.kind)) return { tid, skip: "원작이 영상" };
  let lv = await findLive([t.title, w.title, w.original]);
  if (!lv && (!w.kind || /웹툰|소설/.test(w.kind))) lv = await newsLive(tid, t.title);
  if (!lv) return { tid, title: t.title, live: null };
  const old = w.live as Live | undefined;
  if (old?.date && old.date >= lv.date) return { tid, title: t.title, live: old, kept: true };
  if (dry) return { tid, title: t.title, live: lv, dry: true };
  const pr = await rest(`topics?id=eq.${encodeURIComponent(tid)}`, { method: "PATCH", body: JSON.stringify({ work: { ...w, live: lv } }) });
  if (!pr.ok) return { tid, title: t.title, live: lv, err: await pr.text() };
  // 대기(pending) 초안은 입력 트리거가 숨김. 이미 승인된 판은 함수로 같은 방식으로 숨김(24개월 안일 때만)
  const hr = await rest("rpc/topic_recent_hide", { method: "POST", body: JSON.stringify({ p_id: tid }) });
  return { tid, title: t.title, live: lv, hidden: hr.ok ? await hr.json() : await hr.text() };
}

Deno.serve(async (req) => {
  const b = await req.json().catch(() => ({})) as { tid?: string; all?: boolean; alias?: Record<string, string>; live?: boolean; titles?: string[]; dry?: boolean };
  try {
    if (b.live) {
      if (b.titles) return j({ live: await findLive(b.titles.slice(0, 4)) });
      if (b.tid) return j(await liveTopic(b.tid, !!b.dry));
      if (b.all) {
        const ts = await (await rest("topics?select=id&closed_at=is.null&settled_at=is.null&limit=500")).json() as { id: string }[];
        const all = await (await rest(`topics?select=id,work&id=in.(${ts.map((x) => encodeURIComponent(x.id)).join(",")})`)).json() as { id: string; work: { kind?: string } | null }[];
        const res = []; for (const t of all.filter((x) => !LIVE_SKIP.has(x.work?.kind || ""))) res.push(await liveTopic(t.id, !!b.dry));
        return j(res);
      }
      return j({ err: "titles, tid or all" }, 400);
    }
    if (b.tid) return j(await forTopic(b.tid, b.alias || {}));
    if (b.all) {
      const ts = await (await rest("topics?select=id&or=(id.like.aug*,id.like.aua*)&limit=200")).json() as { id: string }[];
      const res = []; for (const t of ts) res.push(await forTopic(t.id));
      return j(res);
    }
    return j({ err: "tid or all" }, 400);
  } catch (e) { return j({ error: String(e) }, 502); }
});
