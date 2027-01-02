import { rateDeny } from "../_shared/rate.ts";
// 외국 배우 원어 이름과 사진. 요청 { names: string[] (한국어 표기, 최대 60) } -> { 이름: { o: 원어 이름, p: 사진 주소, id: tmdb id } }
// 한국 배우(원어가 한글)는 o를 비움. 결과는 tmdb_cache(k = 'orig:' + 이름)에 30일 캐시
// 12/11: 권역, 영문 이름, TMDB 번호가 바뀌면 트리거(284)가 이 캐시를 지움. 일본 배우는 일본어 이름 먼저, 없으면 위키데이터
// 원어 기준: 중국어권은 한자 이름(people.name_en에 한자가 있으면 그것, 없으면 TMDB also_known_as의 한자, 그래도 없으면 위키데이터), 그 밖은 TMDB 영어 이름
// 12/23: 후보에 적힌 한글 철자가 배우 사전과 달라도(아놀드 슈왈츠제네거) people.aliases로 같은 사람을 찾음. 나라가 확인된 외국 배우는 한국에서 태어났어도 원어로. arc_en_name src hand는 사람이 정한 영문 이름이라 가장 먼저.
//        아무도 못 찾은 이름(o, id 모두 없음)은 30일이 아니라 3일 뒤 다시 찾음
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
const CTXID: Record<string, number> = {};
async function loadCtx(ctx: { media: string; id: number }[]) {
  await Promise.all(ctx.slice(0, 6).map(async (w) => {
    const d = await tm(`/${w.media}/${w.id}/${w.media === "tv" ? "aggregate_credits" : "credits"}`, { language: "ko-KR" });
    const cast = (d?.cast || []).slice(0, 40) as { id: number; name: string; character?: string; roles?: { character: string }[] }[];
    for (const c of cast) if (c.name && !CTXID[c.name]) CTXID[c.name] = c.id;
    await Promise.all(cast.slice(0, 12).map(async (c) => {
      const tr = await tm(`/person/${c.id}/translations`);
      const ko = ((tr?.translations || []) as { iso_639_1: string; data?: { name?: string } }[]).find((t) => t.iso_639_1 === "ko")?.data?.name;
      if (ko && !CTXID[ko]) CTXID[ko] = c.id;
    }));
    const tp = await (await rest(`topics?select=work&work->>tmdb_id=eq.${w.id}&limit=1`)).json();
    for (const x of ((Array.isArray(tp) && tp[0]?.work?.cast) || []) as { ch: string; name: string }[]) {
      const ch = (x.ch || "").toLowerCase();
      const hit = ch && cast.find((c) => [c.character, ...(c.roles || []).map((r) => r.character)].some((y) => (y || "").toLowerCase() === ch));
      if (hit && x.name && !CTXID[x.name]) CTXID[x.name] = hit.id;
    }
  }));
}
const JA = /[぀-ヿ]/;
const UA = { "User-Agent": "CastverseBot/1.0 (https://castverse.app; castverse.app@gmail.com)" };
async function wdNative(id: number, lang: "zh" | "ja" | "ko"): Promise<string | null> {
  try {
    const s = await (await fetch(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P4985=${id}&srlimit=2&format=json`, { headers: UA })).json();
    const hits = (s?.query?.search || []) as { title: string }[];
    if (hits.length !== 1) return null;
    const q = hits[0].title, ls = lang === "zh" ? "zh-hant|zh-hk|zh-tw|zh|zh-hans|zh-cn" : lang;
    const e = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${q}&props=labels&languages=${ls}&format=json`, { headers: UA })).json();
    const L = e?.entities?.[q]?.labels || {};
    for (const k of ls.split("|")) { const v = String(L[k]?.value || "").trim(); if (lang === "ko") { if (HANGUL.test(v)) return v; continue; } if (v && !HANGUL.test(v) && (HAN.test(v) || JA.test(v))) return v; }
  } catch { /* 없음 */ }
  return null;
}
type Person = { id: number; tmdb_id: number | null; name_en: string | null; region: string | null; hand?: string; kr?: boolean };
async function resolve(n: string, pp: Person | undefined): Promise<Out> {
  let id = pp?.tmdb_id || CTXID[n] || null;
  // 영문 이름이 확인된 사람(441)은 한글 검색의 첫 사람을 쓰지 않음: 넬리가 Nelly Furtado로 잡히던 문제. 정확히 같은 영문 이름이 없으면 번호와 사진 없이 이름만
  const known = !id && !!pp?.name_en && pp.region !== "kr" && !!pp.region && !HANGUL.test(pp.name_en);
  if (!id && !known) {
    const s = await tm("/search/person", { query: n, language: "ko-KR" });
    const hit = (s?.results || []).find((x: { known_for_department?: string }) => x.known_for_department === "Acting") || (s?.results || [])[0];
    id = hit?.id || null;
  }
  if (!id && pp?.name_en && !HANGUL.test(pp.name_en)) {
    const s2 = await tm("/search/person", { query: pp.name_en });
    const L = (s2?.results || []) as { id: number; name: string; known_for_department?: string }[];
    const hit = L.find((x) => x.name.toLowerCase() === pp.name_en!.toLowerCase() && x.known_for_department === "Acting") || L.find((x) => x.name.toLowerCase() === pp.name_en!.toLowerCase());
    id = hit?.id || null;
  }
  const latin = pp?.hand || (pp?.region && pp.region !== "kr" && pp.name_en && !HANGUL.test(pp.name_en) ? pp.name_en : null);
  if (!id) return { o: latin, p: null, id: null };
  const d = await tm(`/person/${id}`, { language: "en-US" });
  const p = d?.profile_path ? "https://image.tmdb.org/t/p/w185" + d.profile_path : null;
  const sinic = ["cn", "tw", "hk"].includes(pp?.region || "") || /China|Taiwan|Hong Kong/i.test(d?.place_of_birth || "");
  const ja = pp?.region === "jp" || /Japan/i.test(d?.place_of_birth || "");
  let o: string | null = null;
  // 12/16: TMDB 다른 이름에는 히라가나 읽기(はしもと かんな)나 별명이 먼저 오는 일이 많아, 위키데이터 일본어 이름표(한자 표기)를 먼저, 없으면 한자 이름, 가타카나, 가나 순
  if (ja && !sinic) {
    const aka = ((d?.also_known_as || []) as string[]).filter((x) => !HANGUL.test(x));
    // 12/23: 사전이나 후보 풀에 일본어 이름이 있으면 그것 먼저(요코하마 류세이가 Ryusei Yokohama로 나오던 것)
    o = (pp?.name_en && !HANGUL.test(pp.name_en) && (HAN.test(pp.name_en) || JA.test(pp.name_en)) ? pp.name_en : null) || (id ? await wdNative(id, "ja") : null) || aka.find((x) => HAN.test(x)) || aka.find((x) => /[\u30a0-\u30ff]/.test(x)) || aka.find((x) => JA.test(x)) || (d?.name && !HANGUL.test(d.name) ? d.name : null);
  }
  else if (sinic) o = (pp?.name_en && HAN.test(pp.name_en) ? pp.name_en : ((d?.also_known_as || []) as string[]).find((x) => HAN.test(x) && !HANGUL.test(x))) || d?.name || null;
  else if (d?.name && !HANGUL.test(d.name)) o = d.name;
  if ((ja || sinic) && id && (!o || !(HAN.test(o) || JA.test(o)))) o = (await wdNative(id, sinic ? "zh" : "ja")) || o;
  if (o) o = o.replace(/\s+/g, " ").trim();
  if (o && (HANGUL.test(o) || pp?.region === "kr" || pp?.kr || (!pp?.region && /Korea/i.test(d?.place_of_birth || "") && !sinic))) o = null;
  if (pp?.hand && !sinic && !ja) o = pp.hand;
  return { o: o || (pp?.kr ? null : latin), p, id };
}
// 12/28 David: 한자나 가나만 있는 배우 이름의 한글 읽기(작품 페이지). 같은 글자 이름이 많아 누구인지 하나로 정해질 때만 찾고, 지어내지 않음
// 사람 정하기: 작품 출연진 표(ip_cast), 없으면 TMDB 검색에서 원어 이름이 똑같은 배우가 한 명일 때. 읽기: 배우 사전, TMDB 한국어 이름, 위키데이터, TMDB 별칭 순서
const CJK = /^[々぀-ヿ一-鿿]/;
const koClean = (x: unknown) => { const t = String(x || "").replace(/\s*[(（].*$/, "").replace(/\s+/g, " ").trim(); return /^[가-힣][가-힣 ]*$/.test(t) && t.length > 1 ? t : null; };
async function koRead(n: string): Promise<string | null> {
  const c = await (await rest(`ip_cast?select=tmdb_person&name=eq.${encodeURIComponent(n)}&limit=200`)).json();
  let ids = [...new Set((Array.isArray(c) ? c : []).map((x: { tmdb_person: number }) => x.tmdb_person))] as number[];
  if (!ids.length) {
    const s = await tm("/search/person", { query: n });
    const L = ((s?.results || []) as { id: number; name: string; original_name?: string; known_for_department?: string }[]).filter((x) => x.name === n || x.original_name === n);
    const act = L.filter((x) => x.known_for_department === "Acting");
    ids = (act.length ? act : L).map((x) => x.id);
  }
  if (ids.length !== 1) return null;
  const id = ids[0];
  const pp = await (await rest(`people?select=name&tmdb_id=eq.${id}&merged_into=is.null&limit=1`)).json();
  const a = koClean(Array.isArray(pp) ? pp[0]?.name : null);
  if (a) return a;
  const d = await tm(`/person/${id}`, { append_to_response: "translations" });
  const b = koClean(((d?.translations?.translations || []) as { iso_639_1: string; data?: { name?: string } }[]).find((t) => t.iso_639_1 === "ko")?.data?.name);
  if (b) return b;
  const w = koClean(await wdNative(id, "ko"));
  if (w) return w;
  const k = [...new Set(((d?.also_known_as || []) as string[]).map(koClean).filter(Boolean))];
  return k[0] || null;
}
async function koOf(en: string): Promise<string | null> {
  const s = await tm("/search/person", { query: en });
  const L = (s?.results || []) as { id: number; name: string; known_for_department?: string }[];
  const hit = L.find((x) => x.name.toLowerCase() === en.toLowerCase() && x.known_for_department === "Acting") || L.find((x) => x.name.toLowerCase() === en.toLowerCase());
  if (!hit) return null;
  const tr = await tm(`/person/${hit.id}/translations`);
  let ko = ((tr?.translations || []) as { iso_639_1: string; data?: { name?: string } }[]).find((t) => t.iso_639_1 === "ko")?.data?.name || null;
  if (!ko) {
    try {
      const w = await (await fetch(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P4985=${hit.id}&srlimit=2&format=json`, { headers: UA })).json();
      const hs = (w?.query?.search || []) as { title: string }[];
      if (hs.length === 1) { const e = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${hs[0].title}&props=labels&languages=ko&format=json`, { headers: UA })).json(); ko = e?.entities?.[hs[0].title]?.labels?.ko?.value || null; }
    } catch { /* 없음 */ }
  }
  return ko && HANGUL.test(ko) ? ko.trim() : null;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const lim = await rateDeny(req, "orig", CORS); if (lim) return lim;
  try {
    const b = await req.json().catch(() => ({}));
    if (Array.isArray(b.ko)) {
      const ens: string[] = [...new Set((b.ko as unknown[]).filter((x) => typeof x === "string" && x.length > 1 && x.length <= 60 && !HANGUL.test(x as string)))].slice(0, 40) as string[];
      const res: Record<string, string | null> = {};
      if (!ens.length) return new Response("{}", { headers: { ...CORS, "Content-Type": "application/json" } });
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const c = await (await rest(`tmdb_cache?select=k,url&updated_at=gte.${since}&k=in.(${encodeURIComponent(ens.map((k) => `"ko:${k.replace(/["\\]/g, "")}"`).join(","))})`)).json();
      for (const x of Array.isArray(c) ? c : []) res[x.k.slice(3)] = x.url || null;
      const need = ens.filter((e) => !(e in res)), rows: { k: string; url: string; updated_at: string }[] = [];
      for (let i = 0; i < need.length; i += 6) await Promise.all(need.slice(i, i + 6).map(async (e) => { const k = await (CJK.test(e) ? koRead(e) : koOf(e)); res[e] = k; rows.push({ k: "ko:" + e, url: k || "", updated_at: new Date().toISOString() }); }));
      if (rows.length) await rest("tmdb_cache?on_conflict=k", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(rows) });
      return new Response(JSON.stringify(res), { headers: { ...CORS, "Content-Type": "application/json" } });
    }
    const names: string[] = [...new Set((Array.isArray(b.names) ? b.names : []).filter((x: unknown) => typeof x === "string" && x.length > 0 && x.length <= 40))].slice(0, 60) as string[];
    const out: Record<string, Out> = {};
    if (!names.length) return new Response("{}", { headers: { ...CORS, "Content-Type": "application/json" } });
    const keys = names.map((n) => "orig:" + n);
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const c = await (await rest(`tmdb_cache?select=k,url,updated_at&updated_at=gte.${since}&k=in.(${encodeURIComponent(keys.map((k) => `"${k.replace(/["\\]/g, "")}"`).join(","))})`)).json();
    for (const x of Array.isArray(c) ? c : []) { try { const v = JSON.parse(x.url) as Out; if (v.o || v.id || Date.now() - Date.parse(x.updated_at) < 3 * 864e5) out[x.k.slice(5)] = v; } catch { /* 다시 받기 */ } }
    const need = names.filter((n) => !out[n] || (!out[n].id && !out[n].o && Array.isArray(b.ctx) && b.ctx.length));
    if (need.length) {
      if (Array.isArray(b.ctx)) await loadCtx(b.ctx.filter((w: { media: string; id: number }) => w && (w.media === "tv" || w.media === "movie") && Number.isFinite(+w.id)));
      type Row = Person & { name: string; aliases: string[] | null };
      const ask = async (f: string) => { const x = await (await rest(`people?select=id,name,aliases,tmdb_id,name_en,region&merged_into=is.null&${f}&order=tmdb_id.asc.nullslast,pop.desc.nullslast`)).json(); return (Array.isArray(x) ? x : []) as Row[]; };
      const q = (a: string[]) => encodeURIComponent(a.map((n) => `"${n.replace(/["\\]/g, "")}"`).join(","));
      const P: Record<string, Person> = {};
      for (const p of (await ask(`name=in.(${q(need)})`)).sort((x, y) => Number(!!y.tmdb_id) - Number(!!x.tmdb_id))) if (!P[p.name]) P[p.name] = p;
      // 배우 사전에 없으면 후보 풀(논 = のん처럼 번호와 원어가 확인된 사람), 그다음 외국 배우의 별칭. 한 사람으로 정해질 때만
      const one = (n: string, L: Row[]) => { if (L.length && L.every((x) => x.tmdb_id === L[0].tmdb_id)) P[n] = L[0]; };
      const r1 = need.filter((n) => !P[n]);
      if (r1.length) {
        const x = await (await rest(`cast_pool?select=id,name,tmdb_id,name_en,region&tmdb_id=not.is.null&name=in.(${q(r1)})`)).json();
        for (const n of r1) one(n, ((Array.isArray(x) ? x : []) as Row[]).filter((p) => p.name === n).map((p) => ({ ...p, id: 0 })));
      }
      const r2 = r1.filter((n) => !P[n]);
      if (r2.length) {
        const L = await ask(`or=(region.is.null,region.neq.kr)&aliases=ov.{${q(r2)}}`);
        for (const n of r2) { const m = L.filter((p) => (p.aliases || []).includes(n)); if (m.length === 1) P[n] = m[0]; }
      }
      const ids = [...new Set(Object.values(P).map((p) => p.id).filter((x) => x))];
      if (ids.length) {
        const hs = await (await rest(`arc_en_name?select=person_id,en&src=eq.hand&person_id=in.(${ids.join(",")})`)).json();
        for (const h of Array.isArray(hs) ? hs : []) for (const p of Object.values(P)) if (p.id === h.person_id) p.hand = h.en;
      }
      // 나라가 비어 있지만 배우 도감의 ㄱ~ㅎ에 있는 사람(김재범, 추수현)은 한국 배우로 보고 한글 그대로
      const nr = [...new Set(Object.values(P).filter((p) => p.id && !p.region && !p.hand).map((p) => p.id))];
      if (nr.length) {
        const xs = await (await rest(`arc_ppl_x?select=person_id,ini&person_id=in.(${nr.join(",")})`)).json();
        for (const x of Array.isArray(xs) ? xs : []) if (/[ㄱ-ㅎ]/.test(x.ini || "")) for (const p of Object.values(P)) if (p.id === x.person_id) p.kr = true;
      }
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

