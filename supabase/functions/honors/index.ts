import { rateDeny } from "../_shared/rate.ts";
// 수상 크레딧 Edge Function (Wikidata P166, 수상만, 후보 지명은 넣지 않음)
// 요청: { person: TMDB 인물 id, works: [["movie", 155], ["tv", 1399], ...] (최대 120) }
// 응답: { p: [{ n: 상 이름, y: 연도, m, id }] 배우 본인 수상(어느 작품으로 받았는지 TMDB id로),
//         w: { "movie:155": [{ n, y }] } 작품이 받은 작품상, 대상 같은 작품 단위 상 }
// 결과는 tmdb_cache에 7일 캐시. 기록이 없으면 비워 두고 지어내지 않음
const ORIGINS = [/^https:\/\/(www\.)?castverse\.app$/, /^https:\/\/pdavid97\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/, /^null$/];
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TTL = 7 * 864e5;
const H = { apikey: SR, Authorization: `Bearer ${SR}` };
const UA = { accept: "application/sparql-results+json", "User-Agent": "dreamcasting/1.0 (https://pdavid97.github.io/dreamcasting/)" };
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && ORIGINS.some((r) => r.test(o)) ? o : "https://castverse.app",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Vary": "Origin",
});
// 작품 단위로 작품성을 인정받은 상만 남김(개인 연기상, 기술상은 제외)
const WORK_HONOR = /작품상|대상|최우수\s?작품|최우수\s?드라마|황금종려|황금사자|황금곰|심사위원\s?대상|Best Picture|Best Film|Best Motion Picture|Best Feature|Best Drama Series|Best Comedy Series|Outstanding (Drama|Comedy|Limited) Series|Palme d|Golden Lion|Golden Bear|Grand Prix|Grand Jury Prize|Daesang|Grand Prize/i;
const PERSONAL = /남우|여우|연기|배우|Actor|Actress|Performance|Supporting|Lead/i;

async function cget(k: string) {
  const since = new Date(Date.now() - TTL).toISOString();
  const r = await fetch(`${SB}/rest/v1/tmdb_cache?select=url&k=eq.${encodeURIComponent(k)}&updated_at=gte.${since}`, { headers: H });
  const d = r.ok ? await r.json() : [];
  return d.length ? d[0].url as string : undefined;
}
async function cput(k: string, v: string) {
  await fetch(`${SB}/rest/v1/tmdb_cache?on_conflict=k`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" }, body: JSON.stringify([{ k, url: v, updated_at: new Date().toISOString() }]) });
}
async function sparql(q: string) {
  const r = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), { headers: UA });
  if (!r.ok) return null;
  return ((await r.json()).results?.bindings || []) as Record<string, { value: string }>[];
}
const yr = (b: Record<string, { value: string }>) => (b.t?.value ? b.t.value.slice(0, 4) : "");
const lab = (b: Record<string, { value: string }>) => b.awLabel?.value || "";

async function personAwards(tp: number) {
  const k = "honor:p:" + tp, c = await cget(k);
  if (c !== undefined) return JSON.parse(c);
  const b = await sparql(`SELECT ?aw ?awLabel ?t ?tm ?tv WHERE { ?p wdt:P4985 "${tp}". ?p p:P166 ?s. ?s ps:P166 ?aw. OPTIONAL { ?s pq:P585 ?t } OPTIONAL { ?s pq:P1686 ?for. OPTIONAL { ?for wdt:P4947 ?tm } OPTIONAL { ?for wdt:P4983 ?tv } } SERVICE wikibase:label { bd:serviceParam wikibase:language "ko,en". } } LIMIT 120`);
  if (!b) return null;
  const seen = new Set<string>(), out: { n: string; y: string; m?: string; id?: number }[] = [];
  for (const x of b) {
    const n = lab(x); if (!n || /^Q\d+$/.test(n)) continue;
    const m = x.tm ? "movie" : x.tv ? "tv" : undefined, id = x.tm ? +x.tm.value : x.tv ? +x.tv.value : undefined;
    const key = n + yr(x) + (id || ""); if (seen.has(key)) continue; seen.add(key);
    out.push({ n, y: yr(x), ...(m ? { m, id } : {}) });
  }
  await cput(k, JSON.stringify(out));
  return out;
}
// 12/28: 한국 배우는 Wikidata에 상이 거의 없어 한국어 위키백과에서 읽어 둔 기록(award_hist, 함수 awards)을 기본으로 하고, 겹치는 Wikidata 기록과 기사는 뺌
type HA = { n: string; y: string; m?: string; id?: number; wk?: string; src?: string };
async function kowiki(tp: number): Promise<HA[]> {
  const r = await fetch(`${SB}/rest/v1/people?select=id&tmdb_id=eq.${tp}&merged_into=is.null&order=id&limit=1`, { headers: H }), d = r.ok ? await r.json() as { id: number }[] : [];
  if (!d.length) return [];
  const q = await fetch(`${SB}/rest/v1/award_hist?select=label_ko,year,work&src=eq.kowiki&person_id=eq.${d[0].id}&order=year.desc,label_ko&limit=300`, { headers: H });
  return (q.ok ? await q.json() as { label_ko: string; year: number; work: string | null }[] : []).map((x) => ({ n: x.label_ko, y: x.year ? String(x.year) : "", ...(x.work ? { wk: x.work.replace(/ \/ /g, "》, 《") } : {}), src: "kowiki" }));
}
const CER: [RegExp, string][] = [[/백상|Baeksang/i, "백상"], [/청룡|Blue Dragon/i, "청룡"], [/대종상|Grand Bell/i, "대종"], [/부일|Buil/i, "부일"], [/춘사|Chunsa/i, "춘사"], [/황금촬영/, "황금촬영"], [/영화평론가|영평/, "영평"], [/(KBS|MBC|SBS).*(연기|Drama)/i, "$방송연기"], [/(KBS|MBC|SBS).*연예/i, "$방송연예"], [/문화훈장|훈장|Order of/i, "훈장"], [/칸|Cannes/i, "칸"], [/베네치아|베니스|Venice/i, "베니스"], [/에미|Emmy/i, "에미"], [/배우 ?조합|Screen Actors/i, "조합"], [/골든 ?글로브|Golden Globe/i, "골든글로브"], [/아카데미|Academy Award/i, "아카데미"], [/아시안? 필름|Asian Film/i, "아시안필름"], [/아시아 태평양|Asia Pacific/i, "아태"]];
/** 시상식을 한 낱말로. 못 알아보면 이름 첫 낱말(제 N회는 뺌) */
const cer = (n: string) => { for (const [re, k] of CER) { const m = re.exec(n); if (m) return k[0] === "$" ? m[1].toUpperCase() + k : k; }
  const c = critic(n); if (c) return c;
  return n.replace(/^(제\s*\d+회|20\d\d)\s*/, "").split(/\s+/)[0]; };
/** 해외 비평가협회는 띄어쓰기와 LA, 로스앤젤레스 표기가 제각각이라 "지역 + 비평가"로 맞춤 */
function critic(n: string) { const m = /^(?:제\d+회)?(.+?)(?:영화)?비평가협회/.exec(n.replace(/\s+/g, "")); return m ? m[1].replace(/^LA$/i, "로스앤젤레스") + "비평가" : ""; }
/** 부문. 같은 시상식, 같은 해, 같은 부문이면 표기만 다른 같은 상 */
const cat = (n: string) => (/주연|조연|신인|인기|최우수 ?연기|우수 ?연기|공로|대상(?!.*상)/.exec(n) || [n])[0].replace(/ /g, "");
function mergeKo(ko: HA[], etc: HA[]): HA[] {
  const one = new Set<string>();
  etc = etc.filter((x) => { if (x.src !== "news") return true; const k = [x.y, cer(x.n), cat(x.n)].join("|"); if (one.has(k)) return false; one.add(k); return true; });
  if (!ko.length) return etc;
  // 비평가협회상은 12월에 발표하고 이듬해 1월에 시상해 기사와 위키백과의 연도가 한 해 어긋남
  const nextY = (x: HA) => !!critic(x.n) && !!x.y && at.has(+x.y + 1 + "|" + cer(x.n));
  const at = new Set(ko.map((x) => x.y + "|" + cer(x.n))), any = new Set(ko.map((x) => cer(x.n)));
  return [...etc.filter((x) => !nextY(x) && (x.y ? !at.has(x.y + "|" + cer(x.n)) : !any.has(cer(x.n)))), ...ko].sort((a, b) => (+b.y || 0) - (+a.y || 0));
}
async function workHonors(works: [string, number][]) {
  const res: Record<string, { n: string; y: string }[]> = {}, need: [string, number][] = [];
  const keys = works.map(([m, id]) => `honor:w:${m}:${id}`), since = new Date(Date.now() - TTL).toISOString(), hit: Record<string, string> = {};
  if (keys.length) {
    const r = await fetch(`${SB}/rest/v1/tmdb_cache?select=k,url&updated_at=gte.${since}&k=in.(${keys.map((k) => `"${k}"`).join(",")})`, { headers: H });
    for (const x of (r.ok ? await r.json() : []) as { k: string; url: string }[]) hit[x.k] = x.url;
  }
  for (const [m, id] of works) { const c = hit[`honor:w:${m}:${id}`]; if (c !== undefined) { const v = JSON.parse(c); if (v.length) res[`${m}:${id}`] = v; } else need.push([m, id]); }
  for (const med of ["movie", "tv"]) {
    const ids = need.filter((x) => x[0] === med).map((x) => x[1]);
    for (let i = 0; i < ids.length; i += 60) {
      const part = ids.slice(i, i + 60), prop = med === "movie" ? "P4947" : "P4983";
      const b = await sparql(`SELECT ?tm ?aw ?awLabel ?t WHERE { VALUES ?tm { ${part.map((x) => `"${x}"`).join(" ")} } ?f wdt:${prop} ?tm. ?f p:P166 ?s. ?s ps:P166 ?aw. OPTIONAL { ?s pq:P585 ?t } SERVICE wikibase:label { bd:serviceParam wikibase:language "ko,en". } }`);
      if (!b) continue;
      const got: Record<string, { n: string; y: string }[]> = {};
      for (const x of b) {
        const n = lab(x); if (!n || /^Q\d+$/.test(n) || !WORK_HONOR.test(n) || PERSONAL.test(n)) continue;
        const k = `${med}:${x.tm.value}`; (got[k] = got[k] || []);
        if (!got[k].some((y) => y.n === n)) got[k].push({ n, y: yr(x) });
      }
      const rows = part.map((id) => { const k = `${med}:${id}`, v = got[k] || []; if (v.length) res[k] = v; return { k: `honor:w:${k}`, url: JSON.stringify(v), updated_at: new Date().toISOString() }; });
      await fetch(`${SB}/rest/v1/tmdb_cache?on_conflict=k`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(rows) });
    }
  }
  return res;
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const lim = await rateDeny(req, "honors", h); if (lim) return lim;
  const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  let b: { person?: unknown; works?: unknown; name?: unknown };
  try { b = await req.json(); } catch { return out({ error: "bad json" }, 400); }
  const tp = Number(b.person);
  const works = (Array.isArray(b.works) ? b.works : []).filter((x): x is [string, number] => Array.isArray(x) && (x[0] === "movie" || x[0] === "tv") && Number.isInteger(+x[1]) && +x[1] > 0).map((x) => [x[0], +x[1]] as [string, number]).slice(0, 120);
  try {
    const has = Number.isInteger(tp) && tp > 0;
    const [p, w, ko] = await Promise.all([has ? personAwards(tp) : Promise.resolve([]), workHonors(works), has ? kowiki(tp).catch(() => []) : Promise.resolve([])]);
    // 12/6: 지금 소식이 모은 수상 기사(award_news, 189)를 Wikidata 기록 앞에 합침. 시상 직후 Wikidata에 아직 없는 상을 바로 보여 주려는 것
    const nm = typeof b.name === "string" ? b.name.replace(/\s*\(.*\)$/, "").trim().slice(0, 40) : "";
    let pn: { n: string; y: string; wk?: string; src: string }[] = [];
    if (nm) {
      const r = await fetch(`${SB}/rest/v1/award_news?select=award,year,work&ok=is.true&name=eq.${encodeURIComponent(nm)}&order=year.desc&limit=20`, { headers: H });
      const d = r.ok ? await r.json() as { award: string; year: number | null; work: string | null }[] : [];
      const have = new Set((p || []).map((x: { y: string; n: string }) => x.y + "|" + x.n));
      pn = d.filter((x) => !have.has((x.year || "") + "|" + x.award)).map((x) => ({ n: x.award, y: x.year ? String(x.year) : "", ...(x.work ? { wk: x.work } : {}), src: "news" }));
    }
    const pp = mergeKo(ko, [...pn, ...(p || [])]);
    return out({ p: pp, w, p_ok: p !== null || pp.length > 0 });
  } catch (e) { return out({ error: String(e) }, 500); }
});
