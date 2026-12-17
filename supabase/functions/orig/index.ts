// 외국 배우 원어 이름과 사진. 요청 { names: string[] (한국어 표기, 최대 60) } -> { 이름: { o: 원어 이름, p: 사진 주소, id: tmdb id } }
// 한국 배우(원어가 한글)는 o를 비움. 결과는 tmdb_cache(k = 'orig:' + 이름)에 30일 캐시
// 12/11: 권역, 영문 이름, TMDB 번호가 바뀌면 트리거(284)가 이 캐시를 지움. 일본 배우는 일본어 이름 먼저
// 원어 기준: 중국어권은 한자 이름(people.name_en에 한자가 있으면 그것, 없으면 TMDB also_known_as의 한자), 그 밖은 TMDB 영어 이름
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const TOKEN = Deno.env.get("TMDB_TOKEN") || "";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const HAN = /[一-鿿]/, HANGUL = /[가-힣]/;
async function tm(path: string, q: Record<string, string> = {}) {
  const u = new URL("https://api.themoviedb.org/3" + path);
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" };
  if (TOKEN.length > 60) h.Authorization = "Bearer " + TOKEN; else u.searchParams.set("api_key", TOKEN);
  const r = await fetch(u, { headers: h });
  return r.ok ? await r.json() : null;
}
type Out = { o: string | null; p: string | null; id: number | null };
// 원작 출연진처럼 이름 검색으로 안 잡히는 경우: 요청에 실린 작품(ctx)의 한국어 출연진 목록에서 이름으로 id를 찾음
const CTXID: Record<string, number> = {};
async function loadCtx(ctx: { media: string; id: number }[]) {
  await Promise.all(ctx.slice(0, 6).map(async (w) => {
    const d = await tm(`/${w.media}/${w.id}/${w.media === "tv" ? "aggregate_credits" : "credits"}`, { language: "ko-KR" });
    const cast = (d?.cast || []).slice(0, 40) as { id: number; name: string; character?: string; roles?: { character: string }[] }[];
    for (const c of cast) if (c.name && !CTXID[c.name]) CTXID[c.name] = c.id;
    // 상위 출연진은 TMDB 번역 데이터에서 한국어 이름을 받아 맞춤(원작 출연진 대부분이 여기서 잡힘)
    await Promise.all(cast.slice(0, 12).map(async (c) => {
      const tr = await tm(`/person/${c.id}/translations`);
      const ko = ((tr?.translations || []) as { iso_639_1: string; data?: { name?: string } }[]).find((t) => t.iso_639_1 === "ko")?.data?.name;
      if (ko && !CTXID[ko]) CTXID[ko] = c.id;
    }));
    // 우리 작품 정보(work.cast)는 한국어 이름과 영어 배역명 쌍이라, 배역명으로 TMDB 출연진과 맞춤
    const tp = await (await rest(`topics?select=work&work->>tmdb_id=eq.${w.id}&limit=1`)).json();
    for (const x of ((Array.isArray(tp) && tp[0]?.work?.cast) || []) as { ch: string; name: string }[]) {
      const ch = (x.ch || "").toLowerCase();
      const hit = ch && cast.find((c) => [c.character, ...(c.roles || []).map((r) => r.character)].some((y) => (y || "").toLowerCase() === ch));
      if (hit && x.name && !CTXID[x.name]) CTXID[x.name] = hit.id;
    }
  }));
}
const JA = /[\u3040-\u30ff]/;
// 12/11 TMDB 다른 이름에 한자, 가나가 없을 때(판빙빙, 히노 사토시): 위키데이터에서 TMDB 번호(P4985)로 사람을 찾아 중국어, 일본어 이름표를 씀
async function wdNative(id: number, lang: "zh" | "ja"): Promise<string | null> {
  try {
    const UA = { "User-Agent": "CastverseBot/1.0 (https://castverse.app; castverse.app@gmail.com)" };
    const s = await (await fetch(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P4985=${id}&srlimit=2&format=json`, { headers: UA })).json();
    const hits = (s?.query?.search || []) as { title: string }[];
    if (hits.length !== 1) return null;
    const q = hits[0].title, ls = lang === "zh" ? "zh-hant|zh-hk|zh-tw|zh|zh-hans|zh-cn" : "ja";
    const e = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${q}&props=labels&languages=${ls}&format=json`, { headers: UA })).json();
    const L = e?.entities?.[q]?.labels || {};
    for (const k of ls.split("|")) { const v = String(L[k]?.value || "").trim(); if (v && !HANGUL.test(v) && (HAN.test(v) || JA.test(v))) return v; }
  } catch { /* 없음 */ }
  return null;
}
async function resolve(n: string, pp: { tmdb_id: number | null; name_en: string | null; region: string | null } | undefined): Promise<Out> {
  let id = pp?.tmdb_id || CTXID[n] || null;
  if (!id) {
    const s = await tm("/search/person", { query: n, language: "ko-KR" });
    const hit = (s?.results || []).find((x: { known_for_department?: string }) => x.known_for_department === "Acting") || (s?.results || [])[0];
    id = hit?.id || null;
  }
  // 12/11 한글 표기가 TMDB와 달라 못 찾으면(러네이 젤위거 / 르네 젤위거) 영문 이름으로 한 번 더
  if (!id && pp?.name_en && !HANGUL.test(pp.name_en)) {
    const s2 = await tm("/search/person", { query: pp.name_en });
    const L = (s2?.results || []) as { id: number; name: string; known_for_department?: string }[];
    const hit = L.find((x) => x.name.toLowerCase() === pp.name_en!.toLowerCase() && x.known_for_department === "Acting") || L.find((x) => x.name.toLowerCase() === pp.name_en!.toLowerCase());
    id = hit?.id || null;
  }
  if (!id) return { o: null, p: null, id: null };
  const d = await tm(`/person/${id}`, { language: "en-US" });
  const p = d?.profile_path ? "https://image.tmdb.org/t/p/w185" + d.profile_path : null;
  const sinic = ["cn", "tw", "hk"].includes(pp?.region || "") || /China|Taiwan|Hong Kong/i.test(d?.place_of_birth || "");
  // 12/11 일본 배우는 일본어 이름(가나나 한자) 먼저, 그 밖은 TMDB 영어 이름
  const ja = pp?.region === "jp" || /Japan/i.test(d?.place_of_birth || "");
  let o: string | null = null;
  // 12/16: TMDB 다른 이름에는 히라가나 읽기(はしもと かんな)나 별명(つぐつぐ)이 먼저 오는 일이 많아, 위키데이터 일본어 이름표(한자 표기)를 먼저 쓰고, 없으면 한자가 든 이름, 그다음 가나
  if (ja && !sinic) {
    const aka = ((d?.also_known_as || []) as string[]).filter((x) => !HANGUL.test(x));
    o = (id ? await wdNative(id, "ja") : null) || aka.find((x) => HAN.test(x)) || aka.find((x) => /[\u30a0-\u30ff]/.test(x)) || aka.find((x) => JA.test(x)) || (d?.name && !HANGUL.test(d.name) ? d.name : null);
  }
  else if (sinic) o = (pp?.name_en && HAN.test(pp.name_en) ? pp.name_en : ((d?.also_known_as || []) as string[]).find((x) => HAN.test(x) && !HANGUL.test(x))) || d?.name || null;
  else if (d?.name && !HANGUL.test(d.name)) o = d.name;
  if ((ja || sinic) && id && (!o || !(HAN.test(o) || JA.test(o)))) o = (await wdNative(id, sinic ? "zh" : "ja")) || o;
  if (o) o = o.replace(/\s+/g, " ").trim();
  // 한국 배우는 원어를 붙이지 않음
  if (o && (HANGUL.test(o) || pp?.region === "kr" || (/Korea/i.test(d?.place_of_birth || "") && !sinic))) o = null;
  return { o, p, id };
}
// 12/11 반대 방향: 영문만 있는 원작 배우(roles.orig "Matthew McConaughey")의 한글 표기. { ko: [영문 이름, 최대 40] } -> { 영문: 한글 | null }
// TMDB 인물 검색(이름 정확히 같은 연기자) 뒤 한국어 번역 이름, 없으면 위키데이터 한국어 이름표. tmdb_cache(k = 'ko:' + 영문)에 30일
async function koOf(en: string): Promise<string | null> {
  const s = await tm("/search/person", { query: en });
  const L = (s?.results || []) as { id: number; name: string; known_for_department?: string }[];
  const hit = L.find((x) => x.name.toLowerCase() === en.toLowerCase() && x.known_for_department === "Acting") || L.find((x) => x.name.toLowerCase() === en.toLowerCase());
  if (!hit) return null;
  const tr = await tm(`/person/${hit.id}/translations`);
  let ko = ((tr?.translations || []) as { iso_639_1: string; data?: { name?: string } }[]).find((t) => t.iso_639_1 === "ko")?.data?.name || null;
  if (!ko) {
    try {
      const UA = { "User-Agent": "CastverseBot/1.0 (https://castverse.app; castverse.app@gmail.com)" };
      const w = await (await fetch(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P4985=${hit.id}&srlimit=2&format=json`, { headers: UA })).json();
      const hs = (w?.query?.search || []) as { title: string }[];
      if (hs.length === 1) { const e = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${hs[0].title}&props=labels&languages=ko&format=json`, { headers: UA })).json(); ko = e?.entities?.[hs[0].title]?.labels?.ko?.value || null; }
    } catch { /* 없음 */ }
  }
  return ko && HANGUL.test(ko) ? ko.trim() : null;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    if (Array.isArray(b.ko)) {
      const ens: string[] = [...new Set((b.ko as unknown[]).filter((x) => typeof x === "string" && x.length > 1 && x.length <= 60 && !HANGUL.test(x as string)))].slice(0, 40) as string[];
      const res: Record<string, string | null> = {};
      if (!ens.length) return new Response("{}", { headers: { ...CORS, "Content-Type": "application/json" } });
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const c = await (await rest(`tmdb_cache?select=k,url&updated_at=gte.${since}&k=in.(${ens.map((k) => `"ko:${k.replace(/"/g, "")}"`).join(",")})`)).json();
      for (const x of Array.isArray(c) ? c : []) res[x.k.slice(3)] = x.url || null;
      const need = ens.filter((e) => !(e in res)), rows: { k: string; url: string; updated_at: string }[] = [];
      for (let i = 0; i < need.length; i += 6) await Promise.all(need.slice(i, i + 6).map(async (e) => { const k = await koOf(e); res[e] = k; rows.push({ k: "ko:" + e, url: k || "", updated_at: new Date().toISOString() }); }));
      if (rows.length) await rest("tmdb_cache?on_conflict=k", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(rows) });
      return new Response(JSON.stringify(res), { headers: { ...CORS, "Content-Type": "application/json" } });
    }
    const names: string[] = [...new Set((Array.isArray(b.names) ? b.names : []).filter((x: unknown) => typeof x === "string" && x.length > 0 && x.length <= 40))].slice(0, 60) as string[];
    const out: Record<string, Out> = {};
    if (!names.length) return new Response("{}", { headers: { ...CORS, "Content-Type": "application/json" } });
    const keys = names.map((n) => "orig:" + n);
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const c = await (await rest(`tmdb_cache?select=k,url&updated_at=gte.${since}&k=in.(${keys.map((k) => `"${k.replace(/"/g, "")}"`).join(",")})`)).json();
    for (const x of Array.isArray(c) ? c : []) { try { out[x.k.slice(5)] = JSON.parse(x.url); } catch { /* 다시 받기 */ } }
    const need = names.filter((n) => !out[n] || (!out[n].id && Array.isArray(b.ctx) && b.ctx.length));
    if (need.length) {
      if (Array.isArray(b.ctx)) await loadCtx(b.ctx.filter((w: { media: string; id: number }) => w && (w.media === "tv" || w.media === "movie") && Number.isFinite(+w.id)));
      const ppl = await (await rest(`people?select=name,tmdb_id,name_en,region,pop&name=in.(${need.map((n) => `"${n.replace(/"/g, "")}"`).join(",")})&order=pop.desc.nullslast`)).json();
      const P: Record<string, { tmdb_id: number | null; name_en: string | null; region: string | null }> = {};
      for (const p of Array.isArray(ppl) ? ppl : []) if (!P[p.name]) P[p.name] = p;
      const rows: { k: string; url: string; updated_at: string }[] = [];
      for (let i = 0; i < need.length; i += 6) {
        await Promise.all(need.slice(i, i + 6).map(async (n) => { const r = await resolve(n, P[n]); out[n] = r; rows.push({ k: "orig:" + n, url: JSON.stringify(r), updated_at: new Date().toISOString() }); }));
      }
      if (rows.length) await rest("tmdb_cache?on_conflict=k", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(rows) });
    }
    return new Response(JSON.stringify(out), { headers: { ...CORS, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error)?.message || e) }), { status: 500, headers: { ...CORS, "Content-Type": "application/json" } });
  }
});
