import { rateDeny } from "../_shared/rate.ts";
import { posterPicks, swapPoster } from "../_shared/poster.ts";
import { ANT_KEY, callAi, GEM_KEY } from "./ai.ts";
import { soundsOk } from "../koname/match.ts";
// 메타 정보 Edge Function (TMDB + Wikidata)
// 요청 (POST, 하나만):
//   { person: 12 }                 people.id 배우 페이지용 프로필. 필모(TMDB)와 수상(Wikidata P166)을 people.profile에 7일 캐시
//   { work: "작품명", cat: "k2" }   새 주제 제안용 원작 출연진(배역명, 배우, 생년) 상위 8명
//   { ages: ["배우1", ...] }        배우 생년(최대 40명). 캐스팅 보드에서 나이 표시용
//   { topic: "작품 id" }            작품 상세(TMDB: 줄거리, 방송사, 장르, 감독/작가, 공식 사이트, 국내 시청처)를 topics.work에 7일 캐시
//   { ensure: "배우 이름" }          TMDB에서 인물을 찾아 people에 등록하고 id를 돌려줌(배우 페이지 진입용)
// 수상 정보는 Wikidata에 기록된 것만 보여주고, 없는 정보는 만들지 않음
// 12/6 비용 계측(187): 이 함수가 부르는 바깥 API(AI, 유튜브, X, fal)를 api_usage에 하루 단위로 기록. 관리자 화면 "비용" 탭에서 봄
const __FN = "meta", __of = globalThis.fetch.bind(globalThis), __SBU = Deno.env.get("SUPABASE_URL")!, __SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const __svc = (u: string): { s: string; ai?: boolean; n?: number } | null => /generativelanguage\.googleapis\.com/.test(u) ? { s: "gemini", ai: true } : /api\.anthropic\.com/.test(u) ? { s: "anthropic", ai: true }
  : /googleapis\.com\/youtube\/v3\/search/.test(u) ? { s: "youtube", n: 100 } : /googleapis\.com\/youtube\//.test(u) ? { s: "youtube", n: 1 } : /api\.(x|twitter)\.com/.test(u) ? { s: "x", n: 1 } : /fal\.run|queue\.fal\.run/.test(u) ? { s: "fal", n: 1 } : null;
const __rec = (s: string, ok: boolean, i: number, o: number) => { const p = __of(`${__SBU}/rest/v1/rpc/api_use`, { method: "POST", headers: { apikey: __SRK, Authorization: `Bearer ${__SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_svc: s, p_fn: __FN, p_calls: 1, p_in: i, p_out: o, p_err: ok ? 0 : 1 }) }).catch(() => {}); try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* */ } return p; };
globalThis.fetch = (async (input: any, init?: any) => { const url = String(input?.url || input); const r = await __of(input, init); try { const m = __svc(url); if (m) { if (m.ai && r.ok) r.clone().json().then((j: any) => { const g = j.usageMetadata || {}, a = j.usage || {}; __rec(m.s, true, g.promptTokenCount || a.input_tokens || 0, (g.candidatesTokenCount || 0) + (g.thoughtsTokenCount || 0) || a.output_tokens || 0); }).catch(() => __rec(m.s, true, 0, 0)); else __rec(m.s, r.ok, m.n || 1, 0); } } catch (_) { /* */ } return r; }) as typeof fetch;
const ORIGINS = [/^https:\/\/(www\.)?castverse\.app$/, /^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/, /^null$/];
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TTL = 30 * 864e5, PTTL = 7 * 864e5;
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://castverse.app",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Vary": "Origin",
});
const j = (o: unknown, s: number, h: Record<string, string>) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
const H = { apikey: SR, Authorization: `Bearer ${SR}` };

async function cget(k: string, ttl = TTL): Promise<string | undefined> {
  const since = new Date(Date.now() - ttl).toISOString();
  const r = await fetch(`${SB}/rest/v1/tmdb_cache?select=url&k=eq.${encodeURIComponent(k)}&updated_at=gte.${since}`, { headers: H });
  const d = r.ok ? await r.json() : [];
  return d.length ? d[0].url : undefined;
}
async function cput(k: string, v: string) {
  await fetch(`${SB}/rest/v1/tmdb_cache?on_conflict=k`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" }, body: JSON.stringify([{ k, url: v, updated_at: new Date().toISOString() }]) });
}
async function tm(path: string, params: Record<string, string>, token: string) {
  const u = new URL("https://api.themoviedb.org/3" + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" };
  if (token.length > 60) h.Authorization = "Bearer " + token; else u.searchParams.set("api_key", token);
  const r = await fetch(u, { headers: h });
  if (r.status === 401) throw new Error("TMDB 401");
  return r.ok ? await r.json() : null;
}
async function personId(name: string, token: string): Promise<number | null> {
  const c = await cget("pid:" + name);
  if (c !== undefined) return c ? +c : null;
  const d = await tm("/search/person", { query: name, language: "ko-KR" }, token);
  const x = d && (d.results || []).find((r: { known_for_department?: string }) => r.known_for_department === "Acting") || (d && d.results && d.results[0]);
  await cput("pid:" + name, x ? String(x.id) : "");
  return x ? x.id : null;
}
async function birth(pid: number, token: string): Promise<string> {
  const c = await cget("bd:" + pid);
  if (c !== undefined) return c;
  const d = await tm(`/person/${pid}`, {}, token);
  const v = d && d.birthday ? String(d.birthday) : "";
  await cput("bd:" + pid, v);
  return v;
}
const SKIP = [10767, 10763, 10764];
// 12/8: 연기가 아닌 출연 종류. music 공연(TMDB 음악 장르 10402, 콘서트, 팬미팅, 시상식 무대 제목), doc 다큐(99), self 본인 역
const SELF = /^(self|himself|herself|themselves|본인)\b|\b(self|himself|herself)\b|narrator|내레이/i;
const LIVE = /concert|콘서트|fan ?meeting|fan ?con|팬미팅|팬 ?콘서트|live (at|in)|world tour|\btour\b|투어|performance|showcase|쇼케이스|music bank|뮤직뱅크|인기가요|음악중심|엠카운트다운|가요대(전|제전|축제)|\bMMA\b|\bMAMA\b|golden disc|골든디스크|lollapalooza|coachella|bunnies camp/i;
function nfKind(x: Record<string, unknown>): string {
  const g = (x.genre_ids as number[]) || [], t = String(x.title || x.name || ""), ch = String(x.character || "");
  if (g.includes(10402) || LIVE.test(t)) return "music";
  if (g.includes(99)) return "doc";
  if (SELF.test(ch)) return "self";
  return "";
}

// Wikidata 수상 기록: TMDB 인물 id(P4985)로 찾음
async function awards(tmdbId: number, qid: string) {
  const who = /^Q\d+$/.test(qid) ? `BIND(wd:${qid} AS ?p)` : `?p wdt:P4985 "${tmdbId}".`;
  const q = `SELECT ?aw ?awLabel ?t ?forLabel WHERE { ${who} ?p p:P166 ?s. ?s ps:P166 ?aw. OPTIONAL { ?s pq:P585 ?t } OPTIONAL { ?s pq:P1686 ?for } SERVICE wikibase:label { bd:serviceParam wikibase:language "ko,en". } } LIMIT 80`;
  try {
    const r = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), { headers: { accept: "application/sparql-results+json", "User-Agent": "dreamcasting/1.0 (https://pdavid97.github.io/dreamcasting/)" } });
    if (!r.ok) return null;
    const d = await r.json();
    const seen = new Set<string>();
    const list = (d.results?.bindings || []).map((b: Record<string, { value: string }>) => ({
      name: b.awLabel?.value || "", year: b.t?.value ? b.t.value.slice(0, 4) : "", work: b.forLabel?.value || "", src: b.aw?.value || "",
    })).filter((x: { name: string; year: string; work: string }) => {
      const k = x.name + x.year + x.work; if (seen.has(k) || /^Q\d+$/.test(x.name)) return false; seen.add(k); return true;
    });
    list.sort((a: { year: string }, b: { year: string }) => (b.year || "0").localeCompare(a.year || "0"));
    return list;
  } catch { return null; }
}

async function person(id: number, token: string) {
  const r = await fetch(`${SB}/rest/v1/people?select=id,name,tmdb_id,profile,profile_at&id=eq.${id}`, { headers: H });
  const row = r.ok ? (await r.json())[0] : null;
  if (!row) return { error: "not found", status: 404 };
  // 12/16: 한글 배역명 AI가 실패해 로마자로 남은 필모(kmiss)는 7일이 아니라 하루 뒤 다시 받음
  // 12/29 David(필모 전체 보기): 80편 넘는 필모가 잘려 있거나 소개가 영어로 남아 있으면 새로 받음(소개 옮기기에 실패한 bmiss는 하루 뒤)
  const p0 = row.profile, old = p0 && ((!p0.more && (p0.works || []).length >= 60) || (p0.bio && enOnly(p0.bio) && p0.bmiss !== 2) || (p0.bio_tr && p0.bio_tr < 3));
  if (row.profile && !old && row.profile.v === 6 && row.profile_at && Date.now() - Date.parse(row.profile_at) < (row.profile.kmiss || row.profile.bmiss ? 864e5 : PTTL)) return { profile: row.profile };
  const d = await tm(`/person/${row.tmdb_id}`, { language: "ko-KR", append_to_response: "combined_credits,external_ids" }, token);
  if (!d) return { error: "tmdb", status: 502 };
  let bio = d.biography || "";
  if (!bio) { const e = await tm(`/person/${row.tmdb_id}`, { language: "en-US" }, token); bio = e?.biography || ""; }
  const bioEn = bio && enOnly(bio) ? bio.replace(/\u00a0/g, " ").slice(0, 3000) : "";
  const seen = new Set<string>();
  const all = (d.combined_credits?.cast || [])
    .filter((x: Record<string, unknown>) => !((x.genre_ids as number[]) || []).some((g) => SKIP.includes(g)))
    .filter((x: Record<string, unknown>) => { const k = x.media_type + ":" + x.id; if (seen.has(k)) return false; seen.add(k); return true; })
    .map((x: Record<string, string | number>) => ({
      id: x.id, type: x.media_type === "movie" ? "영화" : "드라마", title: String(x.title || x.name || ""),
      year: String(x.release_date || x.first_air_date || "").slice(0, 4), ch: String(x.character || ""),
      rating: Math.round((+x.vote_average || 0) * 10) / 10, votes: +x.vote_count || 0,
      poster: x.poster_path ? "https://image.tmdb.org/t/p/w185" + x.poster_path : "", ol: String(x.original_language || ""),
      // 12/5: 단역 구분용. 드라마는 출연 회차 수, 영화는 크레딧 순서
      ...(x.media_type === "tv" ? { ep: +x.episode_count || 0 } : { ord: x.order == null ? null : +x.order }),
      // 12/8 David: 공연 실황, 팬미팅, 시상식 무대, 다큐, 본인 출연은 필모(연기 출연작)가 아니라 기타 출연(nf)
      ...(nfKind(x) ? { nf: nfKind(x) } : {}),
    }));
  // 최근 작품만 자르면 대표작과 수상작(예전 작품)이 빠지므로, 최근 45편과 많이 본 작품 35편을 합침
  type Wk = { id: number; type: string; year: string; votes: number; ch: string };
  const byYear = (a: Wk, b: Wk) => (b.year || "9999").localeCompare(a.year || "9999");
  const allW = (all as Wk[]).slice().sort(byYear);
  const pick = new Map<string, Wk>();
  for (const w of allW.slice(0, 45)) pick.set(w.type + w.id, w);
  for (const w of allW.slice().sort((a, b) => b.votes - a.votes).slice(0, 35)) pick.set(w.type + w.id, w);
  const works = [...pick.values()].sort(byYear);
  // 12/29 David: 나머지 출연작도 모두 저장(필모 전체 보기). works는 다른 화면과 서버 함수가 많이 쓰므로 그대로 두고 more에 따로 둠
  const more = allW.filter((w) => !pick.has(w.type + w.id));
  let kmiss = 0;
  const bioP = bioEn ? bioKo(bioEn, row, allW, token) : Promise.resolve("");
  try { const [k1] = await Promise.all([works, more].flatMap((L) => [koChars(L as unknown as KW[]), koChars(L as unknown as KW[], true)])).then(([a, , b]) => [(a || 0) + (b || 0)]); kmiss = k1 || 0; } catch (_) { kmiss = 1; /* 이름은 그대로 */ }
  const real = allW.filter((w) => !(w as unknown as { nf?: string }).nf && !/self|narrator|himself|herself|\(voice\)|본인|내레이/i.test(w.ch || ""));
  const yrs = real.map((w) => +w.year).filter((y) => y > 1900);
  const nWorks = real.length, firstYear = yrs.length ? Math.min(...yrs) : null;
  const bko = await bioP;
  const aw = await awards(row.tmdb_id, d.external_ids?.wikidata_id || "");
  const profile = {
    birthday: d.birthday || "", place: d.place_of_birth || "", bio: bko || bio.slice(0, 1200), ...(bko ? { bio_tr: 3, bio_n: bioEn.length } : bioEn ? { bmiss: 2 } : {}),
    photo: d.profile_path ? "https://image.tmdb.org/t/p/h632" + d.profile_path : "",
    tmdb: `https://www.themoviedb.org/person/${row.tmdb_id}`,
    wikidata: d.external_ids?.wikidata_id ? `https://www.wikidata.org/wiki/${d.external_ids.wikidata_id}` : "",
    instagram: d.external_ids?.instagram_id || "",
    works, more, n_works: nWorks, first_year: firstYear, v: 6, ...(kmiss ? { kmiss } : {}), awards: aw || row.profile?.awards || [], awards_ok: aw !== null,
  };
  await fetch(`${SB}/rest/v1/people?id=eq.${id}`, { method: "PATCH", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ profile, profile_at: new Date().toISOString() }) });
  if (d.birthday) await cput("bd:" + row.tmdb_id, d.birthday);
  return { profile };
}

// 12/6 David 요청: 한국 작품의 배역 이름은 한국어로. TMDB는 배역 이름을 로마자로 적은 경우가 많아(예: Kim Sook-hee)
// 원어가 한국어(ol=ko)인 작품의 로마자 배역명을 AI로 한글 이름으로 바꾸고, 영어는 che에 남김. 결과는 tmdb_cache(chko:)에 영구 저장해 한 번만 부름
type KW = { id: number; type: string; title: string; ch: string; che?: string; chk?: string; ol?: string };
// 12/29: TMDB에 한국어 소개가 없는 배우의 영어 소개를 한국어로 옮김. 원문이 그대로면(글자 수) 다시 옮기지 않음. 실패하면 빈 문자열(하루 뒤 다시)
// 한글이 이름 정도만 섞인 영어 글도 영어로 봄
const enOnly = (t: string) => (t.match(/[가-힣]/g) || []).length < (t.match(/[A-Za-z가-힣]/g) || []).length * .25;
async function bioKo(en: string, row: { name: string; tmdb_id: number; profile?: { bio?: string; bio_tr?: number; bio_n?: number } }, ws: { id: number; type: string; title: string; votes: number }[], token: string) {
  const p = row.profile; if (p?.bio_tr === 3 && p.bio && p.bio_n === en.length) return p.bio;
  if (!GEM_KEY && !ANT_KEY) return "";
  // 영어 제목과 한국어 제목을 짝지어 줌(다른 작품 이름을 갖다 붙이지 않게)
  const ce = await tm(`/person/${row.tmdb_id}/combined_credits`, { language: "en-US" }, token), et = new Map<string, string>();
  for (const x of (ce?.cast || []) as Record<string, string | number>[]) et.set((x.media_type === "movie" ? "영화" : "드라마") + x.id, String(x.title || x.name || ""));
  const nz = (x: string) => x.replace(/[^가-힣A-Za-z0-9]/g, "").toLowerCase(), pair = new Map<string, string>();
  for (const w of ws) { const e = et.get(w.type + w.id); if (e) pair.set(nz(e), w.title); }
  const titles = ws.slice().sort((a, b) => b.votes - a.votes).slice(0, 120).map((w) => `${et.get(w.type + w.id) || ""} = ${w.title}`).join("\n");
  const prompt = `아래 영어 글은 배우 ${row.name}의 소개야. 한국어로 옮겨 줘.
- 원문에 있는 사실만 써. 새 사실, 평가, 추측을 더하지 마.
- 중요한 내용부터 3~6문장, 400자 안쪽. "~했어요", "~이에요" 말투.
- 세상을 떠난 내용은 "별세했어요"로 적어. 원인이나 사생활, 논란은 옮기지 마.
- 배우 이름은 "${row.name}"으로. 작품명은 아래 출연작 목록(영어 제목 = 한국어 제목)에 있으면 그 한국어 제목으로, 《 》로 묶어. 목록에 없거나 확실하지 않은 이름과 작품명은 원문 영어 그대로 둬.
- 한자, 가운뎃점, 긴 줄표는 쓰지 마.
출연작:
${titles}
JSON으로만: {"k":"옮긴 글","t":[["원문 영어 작품명이나 방송명","옮긴 글에 쓴 이름"]]}
원문:
${en}`;
  try {
    const t = (await callAi(prompt, { feature: "meta", primary: GEM_KEY ? "gemini" : "claude", extraModelEnv: ["GEMINI_MODEL_LITE"], json: true, temperature: 0, timeoutMs: 40000, deadline: Date.now() + 60000 })).text;
    const o = JSON.parse(t.replace(/^```json|```$/g, "").trim()) as { k?: string; t?: [string, string][] };
    const nen = nz(en);
    let k0 = String(o.k || "").replace(/役/g, "역").replace(/\u00a0/g, " ");
    // 한글 작품명은 영어 제목의 짝이 맞을 때만. 아니면 원문 이름으로 되돌리고, 되돌릴 짝이 없으면 그 문장만 뺌
    const cut = (bad: (x: string) => boolean) => { k0 = k0.split(/(?<=[.!?])\s+(?=[^\s])/).filter((x) => !bad(x)).join(" "); };
    for (const m of new Set([...k0.matchAll(/《([^》]+)》/g)].map((x) => x[1]))) {
      if (!/[가-힣]/.test(m) || [...pair].some(([e, t]) => nz(t) === nz(m) && e && nen.includes(e))) continue;
      const e = (o.t || []).find((x) => Array.isArray(x) && nz(String(x[1])) === nz(m) && nz(String(x[0])) && nen.includes(nz(String(x[0]))));
      if (!e) { cut((x) => x.includes(`《${m}》`)); continue; }
      const ko = pair.get(nz(String(e[0]))), to = ko || String(e[0]);
      if (nz(to) !== nz(m)) k0 = k0.split(`《${m}》`).join(`《${to}》`);
    }
    if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(k0) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(en)) cut((x) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(x));
    // 12/29: 옮기지 말라고 해도 섞여 나오는 사생활 문장(교제, 결혼, 이혼, 종교, 가족의 병)은 뺌. 작품 제목과 배역 설명은 그대로
    cut((x) => { const y = x.replace(/《[^》]*》/g, ""); return /교제|열애|연인 사이|결혼했|결혼해|결혼을|결혼 후|이혼|재혼|약혼|임신|백혈병|투병|기독교인|신자|이 아들은|이 딸은/.test(y) && !/역(을|으로)|연기해|동성애자 /.test(y); });
    const k = k0.replace(/\s*[·ㆍ]\s*/g, ", ").replace(/\s*[—–]\s*/g, ", ").trim();
    return k.length >= 10 && k.length <= 1200 && (k.match(/[가-힣]/g) || []).length > k.length * .3 ? k : "";
  } catch (_) { return ""; }
}
async function koChars(ws: KW[], read = false) {
  const need = ws.filter((w) => (read ? w.ol !== "ko" : w.ol === "ko") && w.ch && !/[가-힣]/.test(w.ch) && /[A-Za-z]/.test(w.ch) && !/self|narrator|himself|herself|voice/i.test(w.ch));
  if (!need.length) return 0;
  const key = (w: KW) => `${read ? "chrd" : "chko"}:${w.type}:${w.id}:${w.ch.slice(0, 60)}`;
  const keys = [...new Set(need.map(key))], hit: Record<string, string> = {};
  for (let i = 0; i < keys.length; i += 60) {
    const r = await fetch(`${SB}/rest/v1/tmdb_cache?select=k,url&k=in.(${encodeURIComponent(keys.slice(i, i + 60).map((k) => `"${k.replace(/["\\]/g, "")}"`).join(","))})`, { headers: H });
    for (const x of (r.ok ? await r.json() : []) as { k: string; url: string }[]) hit[x.k] = x.url;
  }
  const miss = need.filter((w) => hit[key(w)] === undefined);
  // 12/6: 출연작이 많은 배우(53편 등)는 한 번에 보내면 시간 초과로 하나도 안 바뀌어서 15개씩 나눠 보냄
  const one = async (part: KW[]) => {
    const head = read ? `아래는 영화와 드라마의 배역 이름이야(작품명 함께). 한국에서 흔히 쓰는 한국어 읽기(한글)를 적어 줘.
- 사람 이름은 외래어 표기법에 맞게(예: Paul Atreides는 폴 아트레이드). 일본 이름은 성 이름 순서로.
- 한국 개봉판, 한국어 자막에서 자리 잡은 표기가 있으면 그것(예: James Bond는 제임스 본드). 확실하지 않으면 소리대로.` : `아래는 한국 드라마와 영화의 배역 이름을 로마자로 적은 거야. 작품 속 원래 한국어 이름(한글)으로 바꿔 줘.
- 사람 이름이면 한국어 이름으로(성 다음 이름, 예: Kim Sook-hee는 김숙희).
- 직함이나 호칭이 붙은 이름은 작품 속 한국어 표현으로(예: Lady Jeong은 정씨 부인처럼). 작품 속 표현을 확실히 모르면 빈 문자열.
- 별명, 영어 단어 그대로인 이름(예: Bobby)은 소리대로 한글로.
- 이름이 여러 개면 / 로 이어서(예: Geom / Yong은 검 / 용), 번호 붙은 단역은 한국어 말과 번호(예: Henchman 2는 부하 2, Citizen 1은 시민 1), (Cameo)는 (특별출연).`;
    const prompt = `${head}
JSON 배열로만: [{"i":번호,"k":"한글 이름"}]
${part.map((w, i) => `${i}. 《${w.title}》 ${w.ch}`).join("\n")}`;
    try {
      // 12/11 #45: 공통 ai.ts(생각 low, 기능별 모델 GEMINI_MODEL_META, 없으면 GEMINI_MODEL_LITE, GEMINI_MODEL). 12/23: Gemini가 실패하면 Claude로, 둘 다 실패하면 다음에 다시
      const t = (await callAi(prompt, { feature: "meta", primary: GEM_KEY ? "gemini" : "claude", extraModelEnv: ["GEMINI_MODEL_LITE"], json: true, temperature: 0, timeoutMs: 40000, deadline: Date.now() + 60000 })).text;
      const a = JSON.parse(t.replace(/^```json|```$/g, "").trim()) as { i: number; k: string }[];
      const rows: { k: string; url: string; updated_at: string }[] = [];
      for (const x of a) { const w = part[+x.i]; if (!w) continue; const v = String(x.k || "").trim(); const ok = (read ? /^[가-힣A-Z][가-힣A-Z\s().,]{0,30}$/.test(v) && /[가-힣]/.test(v) : /^[가-힣][가-힣0-9\s()/,.]{0,30}$/.test(v) && soundsOk(w.ch, v)) ? v : ""; // 12/23: 로마자와 소리가 맞지 않는 이름은 지어낸 것으로 보고 영어 그대로
        hit[key(w)] = ok; rows.push({ k: key(w), url: ok, updated_at: new Date().toISOString() }); }
      if (rows.length) await fetch(`${SB}/rest/v1/tmdb_cache?on_conflict=k`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(rows) });
    } catch (_) { /* 다음에 다시 */ }
  };
  if (miss.length && (GEM_KEY || ANT_KEY)) { const parts: KW[][] = []; for (let i = 0; i < miss.length; i += 15) parts.push(miss.slice(i, i + 15)); await Promise.all(parts.map(one)); }
  // 12/16: AI 실패로 결과가 아예 없는 이름 수(빈 결과는 AI가 모른다고 답한 것이라 세지 않음). 이름을 바꾸기 전에 셈(바꾼 뒤엔 열쇠가 달라짐)
  const failed = need.filter((w) => hit[key(w)] === undefined).length;
  for (const w of need) { const v = hit[key(w)]; if (v) { if (read) w.chk = v; else { w.che = w.ch; w.ch = v; } } }
  return failed;
}

async function work(title: string, token: string) {
  const ck = "wk:" + title;
  const c = await cget(ck);
  if (c) return JSON.parse(c);
  const s = await tm("/search/multi", { query: title, language: "ko-KR" }, token);
  const hits = (s?.results || []).filter((x: { media_type: string }) => x.media_type === "tv" || x.media_type === "movie").slice(0, 5);
  if (!hits.length) return { hits: [] };
  const x = hits[0];
  const cr = x.media_type === "tv" ? await tm(`/tv/${x.id}/aggregate_credits`, { language: "ko-KR" }, token) : await tm(`/movie/${x.id}/credits`, { language: "ko-KR" }, token);
  const cast = (cr?.cast || []).slice(0, 8).map((m: Record<string, unknown>) => ({
    id: m.id as number, name: String(m.name || ""),
    ch: String(x.media_type === "tv" ? ((m.roles as { character: string }[]) || [])[0]?.character || "" : m.character || "").replace(/\s*\(.*$/, "").slice(0, 20),
  }));
  await Promise.all(cast.map(async (m: { id: number; name: string; birthday?: string }) => { m.birthday = await birth(m.id, token); await cput("pid:" + m.name, String(m.id)); }));
  const out = {
    pick: { id: x.id, type: x.media_type === "movie" ? "영화" : "드라마", title: x.title || x.name, year: String(x.release_date || x.first_air_date || "").slice(0, 4), poster: x.poster_path ? "https://image.tmdb.org/t/p/w342" + x.poster_path : "" },
    others: hits.slice(1).map((h: Record<string, string>) => ({ title: h.title || h.name, year: String(h.release_date || h.first_air_date || "").slice(0, 4) })),
    cast,
  };
  await cput(ck, JSON.stringify(out));
  return out;
}

// Wikidata에 등록된 스트리밍 작품 id로 플랫폼 작품 페이지 직링크를 만듦(없으면 화면에서 플랫폼 검색으로 연결)
async function directLinks(qid: string) {
  if (!/^Q\d+$/.test(qid)) return {};
  const q = `SELECT ?p ?v WHERE { VALUES ?p { wdt:P1874 wdt:P7595 wdt:P7596 wdt:P8055 wdt:P9586 } wd:${qid} ?p ?v }`;
  try {
    const r = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), { headers: { accept: "application/sparql-results+json", "User-Agent": "dreamcasting/1.0 (https://pdavid97.github.io/dreamcasting/)" } });
    if (!r.ok) return {};
    const d = await r.json(), out: Record<string, string> = {};
    for (const b of d.results?.bindings || []) {
      const p = String(b.p.value).split("/").pop(), v = encodeURIComponent(String(b.v.value));
      if (p === "P1874") out.netflix = `https://www.netflix.com/title/${v}`;
      if (p === "P7595") out.disney = `https://www.disneyplus.com/movies/${v}`;
      if (p === "P7596") out.disney = `https://www.disneyplus.com/series/${v}`;
      if (p === "P8055") out.prime = `https://www.primevideo.com/detail/${v}`;
      if (p === "P9586") out.appletv = `https://tv.apple.com/show/${v}`;
    }
    return out;
  } catch { return {}; }
}

async function topicWork(tid: string, token: string) {
  const r = await fetch(`${SB}/rest/v1/topics?select=id,title,cat,work,work_at,tags&id=eq.${encodeURIComponent(tid)}`, { headers: H });
  const t = r.ok ? (await r.json())[0] : null;
  if (!t) return { error: "not found", status: 404 };
  if (t.work_at && Date.now() - Date.parse(t.work_at) < PTTL) return { work: t.work };
  const s = await tm("/search/multi", { query: t.title, language: "ko-KR" }, token);
  const norm = (v: string) => String(v || "").replace(/[\s:,.!?'"]/g, "").toLowerCase();
  // 제목이 정확히 같은 작품만 연결(동명 다른 작품을 잘못 붙이지 않도록)
  const x = (s?.results || []).find((y: Record<string, string>) => (y.media_type === "tv" || y.media_type === "movie") && [y.name, y.title, y.original_name, y.original_title].some((v) => v && norm(v) === norm(t.title)));
  let work: Record<string, unknown> | null = null;
  if (x) {
    const kind = x.media_type;
    const d = await tm(`/${kind}/${x.id}`, { language: "ko-KR", append_to_response: "credits,watch/providers,external_ids,videos", include_video_language: "ko,en,null" }, token);
    if (d) {
      const makers = kind === "tv"
        ? (d.created_by || []).map((c: { name: string }) => c.name)
        : (d.credits?.crew || []).filter((c: { job: string }) => c.job === "Director" || c.job === "Screenplay" || c.job === "Writer").map((c: { name: string }) => c.name);
      const kr = d["watch/providers"]?.results?.KR || null;
      const prov = kr ? [...(kr.flatrate || []), ...(kr.free || []), ...(kr.ads || [])].map((p: { provider_name: string; logo_path: string }) => ({ name: p.provider_name, logo: p.logo_path ? "https://image.tmdb.org/t/p/w92" + p.logo_path : "" })) : [];
      work = {
        tmdb_id: d.id, kind: kind === "tv" ? "드라마" : "영화", title: d.name || d.title, original: d.original_name || d.original_title || "",
        year: String(d.first_air_date || d.release_date || "").slice(0, 4), overview: String(d.overview || "").slice(0, 900),
        genres: (d.genres || []).map((g: { name: string }) => g.name), makers: [...new Set(makers)].slice(0, 6),
        networks: (d.networks || d.production_companies || []).slice(0, 3).map((n: { name: string }) => n.name),
        episodes: d.number_of_episodes || null, runtime: d.runtime || null, rating: Math.round((d.vote_average || 0) * 10) / 10, votes: d.vote_count || 0,
        homepage: /^https?:\/\//.test(d.homepage || "") ? d.homepage : "", tmdb: `https://www.themoviedb.org/${kind}/${d.id}`,
        imdb: d.external_ids?.imdb_id ? `https://www.imdb.com/title/${d.external_ids.imdb_id}/` : "",
        poster: d.poster_path ? "https://image.tmdb.org/t/p/w342" + d.poster_path : "", backdrop: d.backdrop_path ? "https://image.tmdb.org/t/p/w780" + d.backdrop_path : "",
        watch: prov.slice(0, 6), watch_link: kr?.link || "", direct: await directLinks(d.external_ids?.wikidata_id || ""),
        videos: (d.videos?.results || []).filter((v: { site: string }) => v.site === "YouTube")
          .sort((a: { type: string; iso_639_1: string }, b: { type: string; iso_639_1: string }) => (+(b.type === "Trailer") - +(a.type === "Trailer")) || (+(b.iso_639_1 === "ko") - +(a.iso_639_1 === "ko")))
          .slice(0, 4).map((v: { key: string; name: string; type: string }) => ({ key: v.key, name: String(v.name || "").slice(0, 60), type: v.type })),
        cast: (d.credits?.cast || []).slice(0, 8).map((c: { name: string; character: string }) => ({ name: c.name, ch: String(c.character || "").replace(/\s*\(.*$/, "").slice(0, 20) })),
      };
    }
  }
  const tags = [...new Set([...(t.tags || []), ...((work?.genres as string[]) || []), ...((work?.makers as string[]) || [])])].slice(0, 12);
  await fetch(`${SB}/rest/v1/topics?id=eq.${encodeURIComponent(tid)}`, { method: "PATCH", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ work, work_at: new Date().toISOString(), tags }) });
  return { work };
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const lim = await rateDeny(req, "meta", h); if (lim) return lim;
  if (req.method !== "POST") return j({ error: "method" }, 405, h);
  const token = Deno.env.get("TMDB_TOKEN") || "";
  if (!token) return j({ error: "no TMDB_TOKEN" }, 503, h);
  let b: { person?: unknown; work?: unknown; ages?: unknown; ensure?: unknown; topic?: unknown };
  try { b = await req.json(); } catch { return j({ error: "json" }, 400, h); }
  try {
    if (typeof b.person === "number") {
      const r = await person(b.person, token) as { error?: string; status?: number; profile?: Record<"works" | "more", { id: number; type: string; poster?: string }[] | undefined> };
      const ws = [...(r.profile?.works || []), ...(r.profile?.more || [])], pkey = (w: { id: number; type: string }) => `${w.type === "영화" ? "movie" : "tv"}:${w.id}`;
      if (ws?.length) { const pk = await posterPicks(ws.map(pkey)); for (const w of ws) w.poster = swapPoster(w.poster || "", pk.get(pkey(w))); }
      return j(r, r.status || 200, h);
    }
    if (typeof b.topic === "string" && b.topic.length <= 40) {
      const r = await topicWork(b.topic, token) as { error?: string; status?: number };
      return j(r, r.status || 200, h);
    }
    if (typeof b.work === "string" && b.work.trim() && b.work.length <= 40) return j(await work(b.work.trim(), token), 200, h);
    if (typeof b.ensure === "string" && b.ensure.trim() && b.ensure.length <= 20) {
      const n = b.ensure.trim(), pid = await personId(n, token);
      if (!pid) return j({ id: null }, 200, h);
      const r = await fetch(`${SB}/rest/v1/rpc/resolve_person`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ nm: n }) });
      const id = r.ok ? await r.json() : null;
      if (id) await fetch(`${SB}/rest/v1/candidates?name=eq.${encodeURIComponent(n)}&person_id=is.null`, { method: "PATCH", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ person_id: id }) });
      return j({ id }, 200, h);
    }
    if (Array.isArray(b.ages)) {
      const names = [...new Set(b.ages.filter((x) => typeof x === "string" && x.trim() && x.length <= 20).map((x) => (x as string).trim()))].slice(0, 40);
      const out: Record<string, string> = {};
      await Promise.all(names.map(async (n) => { const pid = await personId(n, token); out[n] = pid ? await birth(pid, token) : ""; }));
      return j({ ages: out }, 200, h);
    }
    return j({ error: "bad request" }, 400, h);
  } catch (e) {
    return j({ error: String((e as Error).message || e) }, 502, h);
  }
});
