import { rateDeny } from "../_shared/rate.ts";
// 12/11 배우 사진 후보(컬러 사진 고르기, 고화질 바꾸기): POST { ids: [TMDB 인물 id, 최대 20] }
// -> { "<id>": [{ p: "/path.jpg", w, h, v }] } 세로 사진만, 큰 순과 평점 순. 결과를 저장하지 않음(고르기는 예약 작업이 흑백 판별 후 actor_meta에)
// 12/11 David: TMDB에 흑백 사진뿐이면 다른 출처에서. POST { commons: [TMDB 인물 id, 최대 10] }
// commons 항목은 { id, ko: 한글 이름 }도 됨. 위키데이터에 TMDB 번호가 없으면 파일명에 한글 이름이 그대로 든 사진을 찾음(src "name")
// -> { "<id>": [{ u: 500px 주소, t: 작은 미리보기 base64, w, h, lic, by, page, src: "p18"|"cat"|"name" }] }
// 위키데이터에서 TMDB 인물 id(P4985)로 사람을 찾고, 대표 사진(P18)과 위키미디어 공용 분류(P373)의 세로 사진 중 이름이 파일명에 든 것만.
// 자유 라이선스(CC BY, CC BY-SA, CC0, 퍼블릭 도메인)만. 출처 표시(작성자, 라이선스, 원본 주소)를 함께 돌려줌
const TOKEN = (Deno.env.get("TMDB_TOKEN") || "").trim();
const ORIGINS = ["https://castverse.app", "https://www.castverse.app", "https://pdavid97.github.io"];
const UA = { "User-Agent": "CastverseBot/1.0 (https://castverse.app; castverse.app@gmail.com)" };
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" });
const okLic = (s: string) => /^(cc[ -]?by(-sa)?([ -]\d(\.\d)?)?|cc0|public domain|pd)/i.test(s.trim());
const strip = (s: unknown) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
async function wj(u: string) { const r = await fetch(u, { headers: UA }); return r.ok ? await r.json() : null; }

async function byName(ko: string) {
  // 위키데이터에 TMDB 번호가 없을 때: 공용 파일 검색에서 파일명에 한글 이름이 그대로 든 것만(동명이인 위험이 있어 src "name"으로 표시)
  const m = await wj(`https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srsearch=${encodeURIComponent('"' + ko + '"')}&srlimit=20&format=json`);
  const files = new Map<string, string>();
  for (const x of (m?.query?.search || []) as { title: string }[]) {
    if (!/\.(jpe?g|png)$/i.test(x.title) || !x.title.includes(ko)) continue;
    if (/cast|팀|단체|group|meeting/i.test(x.title)) continue;
    files.set(x.title, "name"); if (files.size >= 10) break;
  }
  return files;
}

async function commons(id: number, ko = "") {
  const s = await wj(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P4985=${id}&srlimit=2&format=json`);
  const hits = (s?.query?.search || []) as { title: string }[];
  if (hits.length !== 1) { // 없거나 둘 이상이면 이름 검색(한글 이름이 있을 때만)
    if (hits.length || !ko || ko.length < 2) return [];
    return await infos(await byName(ko));
  }
  const q = hits[0].title;
  const e = await wj(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${q}&props=claims|labels&languages=en|ko&format=json`);
  const ent = e?.entities?.[q]; if (!ent) return [];
  const cl = ent.claims || {};
  const p18 = ((cl.P18 || []) as Record<string, any>[]).map((c) => c.mainsnak?.datavalue?.value).filter(Boolean) as string[];
  const cat = ((cl.P373 || []) as Record<string, any>[]).map((c) => c.mainsnak?.datavalue?.value).filter(Boolean)[0] as string | undefined;
  const en = String(ent.labels?.en?.value || ""), toks = en.toLowerCase().split(/\s+/).filter((t) => t.length >= 2);
  const files = new Map<string, string>(); p18.forEach((f) => files.set("File:" + f, "p18"));
  if (cat && toks.length) {
    const m = await wj(`https://commons.wikimedia.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent("Category:" + cat)}&cmtype=file&cmlimit=40&format=json`);
    for (const x of (m?.query?.categorymembers || []) as { title: string }[]) {
      const tl = x.title.toLowerCase();
      if (!/\.(jpe?g|png)$/i.test(tl)) continue;
      if (!toks.every((t) => tl.includes(t))) continue; // 파일명에 영어 이름이 모두 있어야(단체 사진, 다른 배우 사진 줄이기)
      if (!files.has(x.title)) files.set(x.title, "cat");
      if (files.size >= 14) break;
    }
  }
  // 대표 사진이 가로, 흑백, 라이선스 문제로 빠질 수 있어 후보가 적으면 이름 검색 결과를 뒤에 덧붙임(컬러 판별은 호출하는 쪽)
  const got = await infos(files);
  if (got.length < 3 && ko && ko.length >= 2) { const seen = new Set(got.map((x) => x.u)); for (const x of await infos(await byName(ko))) if (!seen.has(x.u)) got.push(x); }
  return got.slice(0, 8);
}

async function infos(files: Map<string, string>) {
  if (!files.size) return [] as Record<string, unknown>[];
  const ii = await wj(`https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=500&titles=${encodeURIComponent([...files.keys()].join("|"))}&format=json`);
  const pages = Object.values(ii?.query?.pages || {}) as Record<string, any>[];
  const out: Record<string, unknown>[] = [];
  for (const pg of pages) {
    const i = pg.imageinfo?.[0]; if (!i || !i.thumburl) continue;
    const md = i.extmetadata || {}, lic = strip(md.LicenseShortName?.value);
    if (!okLic(lic)) continue;
    if (!(i.height > i.width * 1.05) || i.width < 400) continue; // 세로 사진, 너무 작은 것 제외
    let t = "";
    try {
      const small = String(i.thumburl).replace(/\/(\d+)px-/, "/120px-");
      const r = await fetch(small, { headers: UA });
      if (r.ok) { const b = new Uint8Array(await r.arrayBuffer()); let s2 = ""; for (const c of b) s2 += String.fromCharCode(c); t = btoa(s2); }
    } catch { /* 미리보기 없음 */ }
    out.push({ u: i.thumburl, t, w: i.width, h: i.height, lic, by: strip(md.Artist?.value) || "Wikimedia Commons", page: i.descriptionurl, src: files.get(pg.title) || "cat" });
  }
  const rk = (x: Record<string, unknown>) => x.src === "p18" ? 0 : x.src === "cat" ? 1 : 2;
  out.sort((a, z) => rk(a) - rk(z) || Number(z.w) - Number(a.w));
  return out.slice(0, 8);
}

Deno.serve(async (req) => {
  const H = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  const lim = await rateDeny(req, "pimg", H); if (lim) return lim;
  const b = await req.json().catch(() => ({})) as { ids?: unknown; commons?: unknown };
  const nums = (a: unknown, n: number) => [...new Set((Array.isArray(a) ? a : []).map((x) => +String(x)).filter((x) => Number.isInteger(x) && x > 0 && x < 1e9))].slice(0, n);
  const out: Record<string, unknown> = {};
  if (Array.isArray(b.commons)) {
    // [id, ...] 또는 [{ id, ko }, ...]
    const L = (b.commons as unknown[]).map((x) => typeof x === "object" && x ? { id: +String((x as Record<string, unknown>).id), ko: String((x as Record<string, unknown>).ko || "").slice(0, 20) } : { id: +String(x), ko: "" })
      .filter((x) => Number.isInteger(x.id) && x.id > 0 && x.id < 1e9).slice(0, 10);
    for (const x of L) { try { out[x.id] = await commons(x.id, x.ko); } catch { out[x.id] = []; } }
    return new Response(JSON.stringify(out), { headers: H });
  }
  const ids = nums(b.ids, 20);
  await Promise.all(ids.map(async (id) => {
    const u = new URL(`https://api.themoviedb.org/3/person/${id}/images`);
    const h: Record<string, string> = { accept: "application/json" }; if (TOKEN.length > 60) h.Authorization = "Bearer " + TOKEN; else u.searchParams.set("api_key", TOKEN);
    try {
      const r = await fetch(u, { headers: h }); if (!r.ok) { out[id] = []; return; }
      const d = await r.json();
      out[id] = ((d.profiles || []) as Record<string, unknown>[]).filter((x) => Number(x.height) > Number(x.width))
        .sort((a, z) => Number(z.width) - Number(a.width) || Number(z.vote_average || 0) - Number(a.vote_average || 0)).slice(0, 12)
        .map((x) => ({ p: x.file_path, w: x.width, h: x.height, v: x.vote_average }));
    } catch { out[id] = []; }
  }));
  return new Response(JSON.stringify(out), { headers: H });
});
