// 12/6: 이미 실사화된 적 있는 IP(게임, 만화, 애니 원작 판)는 그 배역을 실사로 연기한 배우를 후보에 꼭 넣음
// 예: 게임 스파이더맨 판의 Spider-Man 역에 토비 맥과이어, 앤드루 가필드, 톰 홀랜드. 울버린 역에 휴 잭맨
// POST { tid, alias? } : 한 판. alias는 한글 배역명의 영어 이름(예: {"몽키 D. 루피": "Monkey D. Luffy"}). POST { all: true } : aug(게임), aua(만화, 애니) 판 전부
// 찾는 법: TMDB에서 판 제목과 배역명으로 영화, 드라마를 찾고(애니메이션 장르 제외), 출연진 배역명에 이 배역 이름이 들어 있고 목소리 출연이 아닌 배우
// recommend가 다시 돌아도 지우지 않게 pick은 seed. 후보 표시: pick_src.prior = { t: 작품명, y: 연도, ch: 그 작품 배역명 }, pick_why는 "《작품》(연도)에서 이 배역을 연기"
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

Deno.serve(async (req) => {
  const b = await req.json().catch(() => ({})) as { tid?: string; all?: boolean; alias?: Record<string, string> };
  try {
    if (b.tid) return j(await forTopic(b.tid, b.alias || {}));
    if (b.all) {
      const ts = await (await rest("topics?select=id&or=(id.like.aug*,id.like.aua*)&limit=200")).json() as { id: string }[];
      const res = []; for (const t of ts) res.push(await forTopic(t.id));
      return j(res);
    }
    return j({ err: "tid or all" }, 400);
  } catch (e) { return j({ error: String(e) }, 502); }
});
