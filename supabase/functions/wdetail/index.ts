import { rateDeny } from "../_shared/rate.ts";
// 작품 상세 Edge Function: 필모그래피 카드를 누르면 줄거리, 주요 출연진, 광장 안 연결(투표 주제, 배우 페이지)을 돌려줌
// 요청: { media: "movie" | "tv", id: TMDB id }. 결과는 tmdb_cache에 7일 캐시
import { posterPicks, swapPoster } from "../_shared/poster.ts";
import { ANT_KEY, callAi, GEM_KEY } from "../_shared/ai.ts";
import { soundsOk } from "../koname/match.ts";
const ORIGINS = [/^https:\/\/(www\.)?castverse\.app$/, /^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/, /^null$/];
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TTL = 7 * 864e5;
const TOKEN = Deno.env.get("TMDB_TOKEN") || "";
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://castverse.app",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Vary": "Origin",
});
const j = (o: unknown, s: number, h: Record<string, string>) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
async function tm(path: string, q: Record<string, string> = {}) {
  const u = new URL("https://api.themoviedb.org/3" + path);
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" };
  if (TOKEN.length > 60) h.Authorization = "Bearer " + TOKEN; else u.searchParams.set("api_key", TOKEN);
  const r = await fetch(u, { headers: h });
  return r.ok ? await r.json() : null;
}
const IMG = (p: string | null | undefined, s = "w342") => (p ? `https://image.tmdb.org/t/p/${s}${p}` : "");

type Prov = { provider_name?: string; name?: string; logo_path?: string };
type Vid = { site?: string; key?: string; type?: string; official?: boolean; iso_639_1?: string; name?: string };
// 유튜브 예고편 하나: 예고편 먼저, 그다음 티저. 한국어, 원어, 영어 순. TMDB에 없으면 null(찾아서 채우지 않음)
function trailer(a: Vid[] | undefined, ol: string) {
  const sc = (v: Vid) => (v.type === "Trailer" ? 100 : 0) + (v.iso_639_1 === "ko" ? 30 : v.iso_639_1 === ol ? 20 : v.iso_639_1 === "en" ? 10 : 0) + (v.official ? 5 : 0);
  const v = (a || []).filter((x) => x.site === "YouTube" && /^[\w-]{11}$/.test(x.key || "") && /^(Trailer|Teaser)$/.test(x.type || "")).sort((x, y) => sc(y) - sc(x))[0];
  return v ? { key: v.key, name: String(v.name || "").slice(0, 80), type: v.type } : null;
}

async function detail(media: string, id: number) {
  const ck = `wd:${media}:${id}`;
  const since = new Date(Date.now() - TTL).toISOString();
  const c = await (await rest(`tmdb_cache?select=url&k=eq.${encodeURIComponent(ck)}&updated_at=gte.${since}`)).json();
  let base: Record<string, unknown>;
  const hit0 = Array.isArray(c) && c[0] ? JSON.parse(c[0].url) : null;
  if (hit0 && Array.isArray(hit0.buy)) base = hit0; // 12/23: 대여와 구매(buy), 예고편(trailer)이 없던 예전 캐시는 다시 받음
  else {
    const d = await tm(`/${media}/${id}`, { language: "ko-KR", append_to_response: (media === "tv" ? "aggregate_credits" : "credits") + ",watch/providers,videos", include_video_language: "ko,en,ja,zh,null" });
    if (!d?.id && hit0) return { ...hit0, topics: [], races: [], remakes: [], origins: [] };
    if (!d?.id) return null;
    const cr = (media === "tv" ? d.aggregate_credits?.cast : d.credits?.cast) || [];
    const kr = d["watch/providers"]?.results?.KR || {};
    const provs = (a: Prov[] | undefined, skip: Prov[] = []) => { const seen = new Set(skip.map((p) => p.name)); return (a || []).filter((p) => p.provider_name && !/with Ads/i.test(p.provider_name)).map((p) => ({ name: p.provider_name as string, logo: IMG(p.logo_path, "w92") })).filter((p) => !seen.has(p.name) && !!seen.add(p.name)).slice(0, 8); };
    const watch = provs(kr.flatrate);
    base = {
      media, id, title: d.title || d.name, original: d.original_title || d.original_name || "", ol: d.original_language || "",
      year: String(d.release_date || d.first_air_date || "").slice(0, 4), overview: d.overview || "",
      genres: (d.genres || []).map((g: { name: string }) => g.name), rating: Math.round((d.vote_average || 0) * 10) / 10, votes: d.vote_count || 0,
      // 국내 시청처(JustWatch 제공, TMDB watch/providers). watch 스트리밍, buy 대여와 구매. 광고 요금제 중복은 뺌
      watch, buy: provs([...(kr.rent || []), ...(kr.buy || [])], watch), watch_link: kr.link || "", trailer: trailer(d.videos?.results, d.original_language || ""),
      poster: IMG(d.poster_path), backdrop: IMG(d.backdrop_path, "w780"),
      cast: cr.slice(0, 10).map((m: { id: number; name: string; character?: string; roles?: { character: string }[]; profile_path?: string }) => ({
        tmdb_id: m.id, name: m.name, ch: String(m.character || m.roles?.[0]?.character || "").replace(/\s*\(.*$/, "").slice(0, 30), photo: IMG(m.profile_path, "w185"),
      })),
    };
    await rest("tmdb_cache?on_conflict=k", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify([{ k: ck, url: JSON.stringify(base), updated_at: new Date().toISOString() }]) });
  }
  // 12/22 David: 성우는 사이트에서 뺌. 애니메이션은 출연진을 내지 않고, 다른 작품에서는 성우로 판정된 사람(389 voice_stat)만 뺌
  const cast0 = (base.cast || []) as { tmdb_id: number }[];
  if ((base.genres as string[] || []).includes("애니메이션")) base = { ...base, cast: [] };
  else if (cast0.length) {
    const vr = await rest(`voice_stat?select=tmdb_id&st=eq.voice&tmdb_id=in.(${cast0.map((m) => m.tmdb_id).join(",")})`);
    const vs = new Set(((vr.ok ? await vr.json() : []) as { tmdb_id: number }[]).map((x) => x.tmdb_id));
    if (vs.size) base = { ...base, cast: cast0.filter((m) => !vs.has(m.tmdb_id)) };
  }
  // 12/6 David: 한국 작품인데 TMDB 배역 이름이 로마자(Cha Eun-kyung)면 한글 이름으로(meta와 같은 chko 캐시를 함께 씀)
  try { if ((base.ol || (/[가-힣]/.test(String(base.original || "")) ? "ko" : "")) === "ko") await koCast(media, id, String(base.title || ""), base.cast as { ch: string; che?: string }[]); else await koCast(media, id, String(base.title || ""), base.cast as { ch: string; che?: string; chk?: string }[], true); } catch (_) { /* 그대로 */ }
  // 12/23: TMDB에 한국어 제목이 없어 영어로 오는 작품은 우리 작품 목록(ip_work)의 한글 제목으로
  if (!/[가-힣]/.test(String(base.title || ""))) {
    const tr = await rest(`ip_work?select=title&key=eq.${media}:${id}`), t0 = String(((tr.ok ? await tr.json() : []) as { title: string }[])[0]?.title || "");
    if (/[가-힣]/.test(t0)) base = { ...base, title: t0 };
  }
  // 광장 안 연결: 이 작품을 다루는 투표 주제, 출연 배우의 광장 페이지(people id)와 지금 후보로 오른 가상 캐스팅
  const cast = base.cast as { tmdb_id: number; name: string }[];
  const ids = cast.map((m) => m.tmdb_id).join(",");
  const [topics, ppl] = await Promise.all([
    (await rest(`topics?select=id,title,cat&closed_at=is.null&work->>tmdb_id=eq.${id}`)).json(),
    ids ? (await rest(`people?select=id,tmdb_id,name&tmdb_id=in.(${ids})`)).json() : [],
  ]);
  const pid = new Map<number, { id: number; name: string }>((Array.isArray(ppl) ? ppl : []).map((p: { id: number; tmdb_id: number; name: string }) => [p.tmdb_id, p]));
  const names = [...pid.values()].map((p) => p.name);
  const races = names.length ? await (await rest(`candidates?select=name,roles!candidates_role_id_fkey!inner(ch,topic_id,topics!inner(title,closed_at))&in_set=is.true&roles.topics.closed_at=is.null&name=in.(${names.map((n) => `"${n.replace(/"/g, "")}"`).join(",")})&limit=30`)).json() : [];
  const adapt = await (await rest(`work?select=id,adaptation!adaptation_src_work_id_fkey(direction,status,dst:work!adaptation_dst_work_id_fkey(title,year,media,tmdb_id)),orig:adaptation!adaptation_dst_work_id_fkey(direction,src:work!adaptation_src_work_id_fkey(title,year,media,tmdb_id))&media=eq.${media}&tmdb_id=eq.${id}`)).json();
  const pk = (await posterPicks([`${media}:${id}`])).get(`${media}:${id}`);
  return {
    ...base, poster: swapPoster(String(base.poster || ""), pk),
    cast: (base.cast as { tmdb_id: number }[]).map((m) => ({ ...m, pid: pid.get(m.tmdb_id)?.id || null })),
    topics: Array.isArray(topics) ? topics : [],
    races: (Array.isArray(races) ? races : []).map((r: { name: string; roles: { ch: string; topic_id: string; topics: { title: string } } }) => ({ name: r.name, ch: r.roles.ch, tid: r.roles.topic_id, title: r.roles.topics.title })),
    remakes: Array.isArray(adapt) && adapt[0] ? adapt[0].adaptation || [] : [],
    origins: Array.isArray(adapt) && adapt[0] ? adapt[0].orig || [] : [],
  };
}

async function koCast(media: string, id: number, title: string, cast: { ch: string; che?: string; chk?: string }[], read = false) {
  const type = media === "tv" ? "드라마" : "영화";
  const need = cast.filter((c) => c.ch && !/[가-힣]/.test(c.ch) && /[A-Za-z]/.test(c.ch) && !/self|narrator|himself|herself|voice/i.test(c.ch));
  if (!need.length) return;
  const key = (c: { ch: string }) => `${read ? "chrd" : "chko"}:${type}:${id}:${c.ch.slice(0, 60)}`;
  const hit: Record<string, string> = {};
  const r = await rest(`tmdb_cache?select=k,url&k=in.(${encodeURIComponent([...new Set(need.map(key))].map((k) => `"${k.replace(/["\\]/g, "")}"`).join(","))})`);
  for (const x of (r.ok ? await r.json() : []) as { k: string; url: string }[]) hit[x.k] = x.url;
  const miss = need.filter((c) => hit[key(c)] === undefined);
  if (miss.length && (GEM_KEY || ANT_KEY)) {
    const head = read ? `아래는 ${type} 《${title}》의 배역 이름이야. 한국에서 흔히 쓰는 한국어 읽기(한글)를 적어 줘.
- 사람 이름은 외래어 표기법에 맞게(예: Paul Atreides는 폴 아트레이드). 일본 이름은 성 이름 순서로.
- 한국 개봉판, 한국어 자막에서 자리 잡은 표기가 있으면 그것. 확실하지 않으면 소리대로.` : `아래는 한국 ${type} 《${title}》의 배역 이름을 로마자로 적은 거야. 작품 속 원래 한국어 이름(한글)으로 바꿔 줘.
- 사람 이름이면 한국어 이름으로(성 다음 이름, 예: Kim Sook-hee는 김숙희).
- 직함이나 호칭이 붙은 이름은 작품 속 한국어 표현으로. 확실히 모르면 빈 문자열.
- 별명, 영어 단어 그대로인 이름은 소리대로 한글로.
- 이름이 여러 개면 / 로 이어서. 번호 붙은 단역은 한국어 말과 번호(예: Maid 1은 하녀 1).`;
    const prompt = `${head}
JSON 배열로만: [{"i":번호,"k":"한글 이름"}]
${miss.map((c, i) => `${i}. ${c.ch}`).join("\n")}`;
    try {
      // 12/23: 공통 callAi로. Gemini만 부르던 때는 크레딧이 떨어지면(402) 배역명이 영어로 남았음
      const t = (await callAi(prompt, { feature: "wdetail", primary: GEM_KEY ? "gemini" : "claude", json: true, temperature: 0, timeoutMs: 20000, deadline: Date.now() + 40000 })).text;
      const a = JSON.parse(t.replace(/^```json|```$/g, "").trim()) as { i: number; k: string }[];
      const rows: { k: string; url: string; updated_at: string }[] = [];
      for (const x of a) { const c = miss[+x.i]; if (!c) continue; const v = String(x.k || "").trim(); const ok = /^[가-힣A-Z][가-힣A-Z0-9\s()/.,]{0,30}$/.test(v) && /[가-힣]/.test(v) && (read || soundsOk(c.ch, v)) ? v : ""; hit[key(c)] = ok; rows.push({ k: key(c), url: ok, updated_at: new Date().toISOString() }); }
      if (rows.length) await rest("tmdb_cache?on_conflict=k", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(rows) });
    } catch (_) { /* 다음에 다시 */ }
  }
  for (const c of need) { const v = hit[key(c)]; if (v) { if (read) c.chk = v; else { c.che = c.ch; c.ch = v; } } }
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const lim = await rateDeny(req, "wdetail", h); if (lim) return lim;
  try {
    const b = await req.json().catch(() => ({}));
    const media = b.media === "tv" ? "tv" : "movie", id = Number(b.id);
    if (!Number.isInteger(id) || id <= 0) return j({ error: "bad id" }, 400, h);
    const d = await detail(media, id);
    return d ? j(d, 200, h) : j({ error: "not found" }, 404, h);
  } catch (e) { return j({ error: String((e as Error)?.message || e) }, 502, h); }
});
