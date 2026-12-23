import { opsDeny } from "../_shared/ops_guard.ts";
// 12/6: 이미 실사화된 적 있는 IP(게임, 만화, 애니 원작 판)는 그 배역을 실사로 연기한 배우를 후보에 꼭 넣음
// 예: 게임 스파이더맨 판의 Spider-Man 역에 토비 맥과이어, 앤드루 가필드, 톰 홀랜드. 울버린 역에 휴 잭맨
// POST { tid, alias? } : 한 판. alias는 한글 배역명의 영어 이름(예: {"몽키 D. 루피": "Monkey D. Luffy"}). POST { all: true } : aug(게임), aua(만화, 애니) 판 전부
// 찾는 법: TMDB에서 판 제목과 배역명으로 영화, 드라마를 찾고(애니메이션 장르 제외), 출연진 배역명에 이 배역 이름이 들어 있고 목소리 출연이 아닌 배우
// recommend가 다시 돌아도 지우지 않게 pick은 seed. 후보 표시: pick_src.prior = { t: 작품명, y: 연도, ch: 그 작품 배역명 }, pick_why는 "《작품》(연도)에서 이 배역을 연기"
// 12/11 #48 최근 실사판 찾기(work.live): 게임, 애니, 만화, 소설, 웹툰 원작 판의 같은 작품 실사 영화, 드라마를 TMDB에서 찾아
//   { live: true, titles: [...] }          : DB에 쓰지 않고 찾기만(ipgen이 판을 저장하기 전에 불러 work.live를 넣음, 트리거가 바로 숨김)
//   { live: true, tid }                    : 한 판. 찾으면 work.live를 채우고 열린 판이면 topic_recent_hide로 숨김(dry: true면 쓰지 않음)
//   { live: true, all: true, dry?, after?, limit? } : 원작이 영상이 아닌 열린 판과 대기 초안(이미 숨김, 반려 제외). 시간 예산을 넘기면 next
//   live 모드에서 판에 쓰는 호출은 service role만(titles, dry 찾기는 anon 키도 됨). 캐스팅을 따라가는 판(연결된 보도, 소문 시각, 발표된 배역)은 건드리지 않음
//   같은 작품 판정: TMDB 제목(또는 원제)이 판 제목(부제 뗀 것 포함)과 정확히 같고, 애니메이션 장르가 아니고, 취소된 작품이 아니고,
//     TMDB 키워드에 매체 원작 표시(based on manga, video game, novel, webtoon 등, live action)가 있어야 함. 근거는 work.live.matched에
//   날짜: 영화는 개봉일, 드라마는 다음 방영일이나 마지막 방영일. 공개 전(In Production, Planned, Post Production)이고 날짜가 없거나 지났으면 오늘
//   한국 웹소설, 웹툰 원작(wn)은 우리 기사(cast_signal 확정 보도)에 같은 작품의 드라마화 확정이 있으면 오늘 날짜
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
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9가-힣\s]/g, " ").replace(/\s+/g, " ").trim();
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
const PRE = /^(In Production|Planned|Post Production)$/i; // 공개 전(캐스팅이 끝난 작품). Rumored, Canceled는 근거로 쓰지 않음
// 원작 표시 키워드: 매체 원작이거나 실사화. "based on true story" 같은 실화 원작은 제외
const SRCKW = /based on (manga|anime|video ?game|comic|graphic novel|novel|book|light novel|web ?novel|web ?comic|webtoon|manhwa|manhua|short story|children's book)|live action (remake|adaptation)|live action/i;
const stripSub = (x: string) => x.replace(/\s*[:(\uff1a].*$/, "").trim();
// 제목이 너무 짧으면 다른 작품과 겹치기 쉬움: 한글은 2자 이상, 그 밖은 4자 이상
const okLen = (n: string) => (/[가-힣]/.test(n) ? n.replace(/\s/g, "").length >= 2 : n.replace(/\s/g, "").length >= 4);
type Live = { title: string; date: string; tmdb: string; src: string; status?: string; matched?: Record<string, unknown>; at: string };
async function findLive(titles: string[]): Promise<Live | null> {
  const want = new Set<string>();
  for (const x of titles.filter(Boolean)) { for (const v of [norm(x), norm(stripSub(x))]) if (okLen(v)) want.add(v); }
  if (!want.size) return null;
  const qs = [...new Set(titles.filter(Boolean).flatMap((x) => [x, stripSub(x)]).filter((x) => okLen(norm(x))))].slice(0, 4);
  const seen = new Set<string>(); const hits: Live[] = [];
  for (const q of qs) for (const m of ["movie", "tv"]) {
    const r = await tm(`/search/${m}`, { query: q, language: "ko-KR" });
    for (const x of (r?.results || []).slice(0, 10)) {
      const key = m + x.id; if (seen.has(key)) continue; seen.add(key);
      if ((x.genre_ids || []).includes(16)) continue; // 애니메이션 제외
      // TMDB 쪽 제목은 부제를 떼지 않음(같은 시리즈의 다른 작품 날짜를 가져오지 않게). 판 쪽 제목만 부제를 뗀 것도 비교
      const names = [x.title, x.name, x.original_title, x.original_name].filter(Boolean) as string[];
      const hit = names.find((n) => want.has(norm(n)));
      if (!hit) continue;
      const d = await tm(`/${m}/${x.id}`, { language: "ko-KR", append_to_response: "keywords" });
      if (!d || (d.genres || []).some((g: { id: number }) => g.id === 16)) continue;
      if (/Canceled|Cancelled/i.test(d.status || "")) continue;
      const kws = (d.keywords?.keywords || d.keywords?.results || []).map((k: { name: string }) => k.name || "");
      const kw = kws.find((k: string) => SRCKW.test(k) && !/true stor/i.test(k));
      if (!kw) continue;
      const pre = PRE.test(d.status || "");
      let date = m === "movie" ? (d.release_date || "") : (d.next_episode_to_air?.air_date || d.last_air_date || d.first_air_date || "");
      if (pre && (!date || date < today())) date = today();
      if (!/^\d{4}-\d{2}-\d{2}/.test(date)) continue;
      hits.push({ title: `${d.title || d.name}${m === "tv" ? " (실사 드라마)" : " (실사 영화)"}`, date: date.slice(0, 10), tmdb: `${m}/${x.id}`, src: "tmdb", status: d.status || "",
        matched: { name: hit, kw, q }, at: new Date().toISOString() });
    }
  }
  hits.sort((a, b) => (a.date < b.date ? 1 : -1));
  return hits[0] || null;
}
// 한국 웹툰, 웹소설 원작: 우리 기사에 같은 작품 드라마화 확정 보도가 있으면 오늘 날짜(판이 그 캐스팅을 따라가는 중이면 앞에서 이미 건너뜀)
async function newsLive(title: string): Promise<Live | null> {
  const key = title.replace(/[*,()%]/g, " ").trim(); if (!okLen(norm(key))) return null;
  const rows = await (await rest(`cast_signal?select=work,pub,created_at&stage=eq.confirmed&status=neq.rejected&limit=200&work=ilike.${encodeURIComponent("*" + key + "*")}`)).json().catch(() => []) as { work: string; pub: string | null; created_at: string }[];
  const ok = (Array.isArray(rows) ? rows : []).filter((x) => norm(x.work || "") === norm(title));
  if (!ok.length) return null;
  return { title: `${ok[0].work} (드라마화 확정 보도)`, date: today(), tmdb: "", src: "news", matched: { work: ok[0].work, n: ok.length }, at: new Date().toISOString() };
}
// 원작이 영상이 아닌 판: 카테고리(wn 소설, ip2live 애니와 만화)와 판 id(aug 게임, aua 애니), 또는 작품 종류. wn 판은 work.kind가 "드라마"로 저장돼 있어 종류만으로는 못 거름
const isIpTopic = (t: { id: string; cat?: string | null; work?: { kind?: string } | null }) =>
  ["wn", "ip2live"].includes(t.cat || "") || /^au[ag]/.test(t.id) || ["애니메이션", "만화", "게임", "웹툰", "소설", "웹소설"].includes(t.work?.kind || "");
// 캐스팅을 따라가는 판(연결된 보도, 소문 시각, 발표된 배역)은 건드리지 않음(207, 208 적중 흐름 보호)
async function tracking(tid: string) {
  const id = encodeURIComponent(tid);
  const cs = await (await rest(`cast_signal?select=id&topic_id=eq.${id}&status=neq.rejected&limit=1`)).json().catch(() => []);
  if (Array.isArray(cs) && cs.length) return true;
  const rs = await (await rest(`roles?select=id&topic_id=eq.${id}&or=(rumor_at.not.is.null,stage.eq.cast)&limit=1`)).json().catch(() => []);
  return Array.isArray(rs) && rs.length > 0;
}
async function liveTopic(tid: string, dry: boolean) {
  const [t] = await (await rest(`topics?select=id,title,cat,work,auto,closed_at,settled_at&id=eq.${encodeURIComponent(tid)}`)).json();
  if (!t) return { tid, err: "no topic" };
  if (!isIpTopic(t)) return { tid, skip: "원작이 영상" };
  if (await tracking(tid)) return { tid, title: t.title, skip: "캐스팅 추적 중", tracking: true };
  const w = t.work || {};
  let lv = await findLive([t.title, w.title, w.original]);
  if (!lv && t.cat === "wn") lv = await newsLive(t.title);
  if (!lv) return { tid, title: t.title, live: null };
  const old = w.live as Live | undefined;
  if (old?.date && old.date >= lv.date) return { tid, title: t.title, live: old, kept: true };
  if (dry) return { tid, title: t.title, live: lv, dry: true };
  const hr = await rest("rpc/topic_recent_hide", { method: "POST", body: JSON.stringify({ p_id: tid, p_live: lv }) });
  return { tid, title: t.title, live: lv, hidden: hr.ok ? await hr.json() : await hr.text() };
}
// 쓰는 모드는 service role 호출만(공개 anon 키로 판을 숨기거나 TMDB를 부르지 못하게)
// 주의: JWT 서명 확인은 게이트웨이(verify_jwt)가 함. prior는 verify_jwt를 켠 채 배포해야 함(끄면 role 위조 가능)
function isService(req: Request) {
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return false;
  if (tok === SR) return true;
  try { const p = JSON.parse(atob(tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return p.role === "service_role"; } catch (_) { return false; }
}

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as { tid?: string; all?: boolean; alias?: Record<string, string>; live?: boolean; titles?: string[]; dry?: boolean; after?: string; limit?: number };
  try {
    if (b.live) {
      // 찾기만 하는 호출(titles, dry)은 anon 키로도 됨(cron과 운영 SQL은 anon 키를 씀). 판에 쓰는 호출은 service role만
      if (!isService(req) && !b.titles && !b.dry) return j({ err: "service role only" }, 403);
      if (b.titles) return j({ live: await findLive(b.titles.slice(0, 4)) });
      if (b.tid) return j(await liveTopic(b.tid, !!b.dry));
      if (b.all) {
        // 열린 판과 대기 초안 중 이미 숨기거나 반려한 것 빼고. id 순서로 after(마지막 처리 id) 다음부터 limit개, 시간 예산(110초)을 넘기면 next
        // (숫자 위치 대신 id 커서: 앞 쪽에서 숨긴 판이 목록에서 빠져도 건너뛰는 판이 없게)
        const lim = Math.min(isService(req) ? 60 : 10, Math.max(1, b.limit || 30)), t0 = Date.now(); // anon 키 dry 호출은 한 번에 10판까지
        const af = b.after ? `&id=gt.${encodeURIComponent(b.after)}` : "";
        const ts = (await (await rest(`topics?select=id,cat,work,auto&closed_at=is.null&settled_at=is.null&order=id&limit=1000${af}`)).json() as { id: string; cat: string | null; work: { kind?: string } | null; auto: { status?: string } | null }[])
          .filter((x) => isIpTopic(x) && !["excluded", "rejected"].includes(x.auto?.status || ""));
        const res = []; let i = 0, last: string | null = null;
        for (; i < Math.min(ts.length, lim); i++) { if (Date.now() - t0 > 110000) break; res.push(await liveTopic(ts[i].id, !!b.dry)); last = ts[i].id; }
        return j({ left: ts.length - i, done: res, next: i < ts.length ? last : null });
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
