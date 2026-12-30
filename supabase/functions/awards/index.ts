import { opsDeny } from "../_shared/ops_guard.ts";
import { announced, isActor, parseAwards, subPages } from "./parse.ts";
// 배우 본인 수상 기록을 한국어 위키백과에서 받아 award_hist(src 'kowiki')에 넣음(12/28 David: 이순재 배우 수상 기록이 비어 있었음)
// 위키데이터(P166)에는 한국 배우의 상이 거의 없어서(확인한 126명 중 114명이 0건) 두 번째 출처로 씀. 화면은 honors가 합쳐서 돌려줌
// 문서 찾기: 위키데이터의 TMDB 번호(P4985)로 이어진 문서, 없으면 이름이 같고 태어난 해와 배우 분류가 맞는 문서만
// POST {} 오래된 순 200명, { n: 400 }, { ids: [9866], dry: true } 저장 없이 결과만. 확인한 때는 tmdb_cache k = awko:<사람 번호>에 남김
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const UA = { "User-Agent": "castverse/1.0 (https://castverse.app)" };
type P = { id: number; name: string; tmdb_id: number; birth: string | null };
async function get(url: string, h: Record<string, string> = {}) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: { ...UA, ...h }, signal: AbortSignal.timeout(40000) }).catch(() => null);
    if (r?.ok) return await r.json().catch(() => null);
    await new Promise((s) => setTimeout(s, 1500 * (i + 1)));
  }
  return null;
}
/** 문서 이름 여러 개의 원문(한 번에 50개까지). null이면 못 받음 */
async function pages(titles: string[]): Promise<Map<string, string> | null> {
  const out = new Map<string, string>(), T = [...new Set(titles)];
  for (let i = 0; i < T.length; i += 20) {
    const part = T.slice(i, i + 20), j = await get("https://ko.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=revisions&rvprop=content&rvslots=main&redirects=1&maxlag=5&titles=" + encodeURIComponent(part.join("|")));
    if (!j?.query) return null;
    const at = new Map<string, string>(); for (const p of j.query.pages || []) { const c = p.revisions?.[0]?.slots?.main?.content; if (c) at.set(p.title, c); }
    const hop = new Map<string, string>([...(j.query.normalized || []), ...(j.query.redirects || [])].map((x: { from: string; to: string }) => [x.from, x.to]));
    for (const t of part) { let k = t; for (let n = 0; n < 4 && hop.has(k); n++) k = hop.get(k)!; const c = at.get(k); if (c) out.set(t, c); }
  }
  return out;
}
const hash = (s: string) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0; return h.toString(36); };
async function all<T>(q: string): Promise<T[]> { const o: T[] = []; for (let f = 0; ; f += 1000) { const r = await (await rest(`${q}&offset=${f}&limit=1000`)).json(); if (!Array.isArray(r)) throw new Error("read " + q.slice(0, 40)); o.push(...r); if (r.length < 1000) return o; } }

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as { n?: number; ids?: number[]; dry?: boolean };
  const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
  try {
    const F = "people?select=id,name,tmdb_id,birth&merged_into=is.null&tmdb_id=not.is.null&region=eq.kr&blocked=not.is.true&order=id";
    let L = b.ids?.length ? await all<P>(`${F}&id=in.(${b.ids.map(Number).join(",")})`) : await all<P>(F);
    if (!b.ids?.length) {
      const seen = new Map((await all<{ k: string; updated_at: string }>("tmdb_cache?select=k,updated_at&k=like.awko:*&order=k")).map((x) => [x.k.slice(5), x.updated_at]));
      const old = new Date(Date.now() - 25 * 864e5).toISOString();
      L = L.filter((x) => (seen.get(String(x.id)) || "") < old).sort((x, y) => (seen.get(String(x.id)) || "").localeCompare(seen.get(String(y.id)) || "")).slice(0, Math.min(600, b.n || 200));
    }
    if (!L.length) return J({ todo: 0 });
    const title = new Map<number, string>(), wd = new Set<number>();
    for (let i = 0; i < L.length; i += 200) {
      const part = L.slice(i, i + 200), j = await get("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(`SELECT ?t ?n WHERE { VALUES ?t { ${part.map((x) => `"${x.tmdb_id}"`).join(" ")} } ?p wdt:P4985 ?t . ?a schema:about ?p ; schema:isPartOf <https://ko.wikipedia.org/> ; schema:name ?n . }`), { Accept: "application/sparql-results+json" });
      if (!j) return J({ error: "wikidata" }, 502);
      const m = new Map(part.map((x) => [String(x.tmdb_id), x.id]));
      for (const r of j.results.bindings) { const id = m.get(r.t.value); if (id) { title.set(id, r.n.value); wd.add(id); } }
    }
    const by = (x: P) => +(String(x.birth || "").slice(0, 4)) || 0, bare = (x: P) => x.name.replace(/\s*\(.*\)$/, "").trim();
    const cand = (x: P) => (wd.has(x.id) ? [title.get(x.id)!] : by(x) ? [bare(x), `${bare(x)} (배우)`, `${bare(x)} (${by(x)}년)`] : []);
    const src = await pages(L.flatMap(cand)); if (!src) return J({ error: "wikipedia" }, 502);
    const doc = new Map<number, string>();
    for (const x of L) for (const t of cand(x)) { const c = src.get(t); if (c && (wd.has(x.id) || isActor(c, by(x)))) { doc.set(x.id, c); title.set(x.id, t); break; } }
    const subs = await pages(L.flatMap((x) => subPages(doc.get(x.id) || "", bare(x)))); if (!subs) return J({ error: "wikipedia sub" }, 502);
    const res = L.map((x) => { const c = doc.get(x.id); if (!c) return { x, a: null }; let a = parseAwards(c); for (const s of subPages(c, bare(x))) { const d = subs.get(s), z = d ? parseAwards(d, true) : []; if (z.length > a.length) a = z; } return { x, a: a.map(announced) }; });
    const sum = { people: L.length, wikidata: wd.size, doc: doc.size, with: res.filter((r) => r.a?.length).length, awards: res.reduce((s, r) => s + (r.a?.length || 0), 0) };
    if (b.dry) return J({ ...sum, res: res.map((r) => ({ id: r.x.id, name: r.x.name, t: title.get(r.x.id), sec: /\n=+[^=\n]*수상/.test(doc.get(r.x.id) || ""), a: r.a })) });
    // 새 줄을 넣고, 문서에서 사라진 옛 kowiki 줄만 지움. 한 건도 못 읽었으면 예전 기록을 그대로 둠
    const at = new Date().toISOString(), rows = res.flatMap((r) => { const m = new Map((r.a || []).map((a) => [hash(a.n + "|" + a.w) + a.y, { person_id: r.x.id, award_qid: "ko:" + hash(a.n + "|" + a.w), label_ko: a.n, year: a.y, work: a.w || null, src: "kowiki" }])); return [...m.values()]; });
    for (let i = 0; i < rows.length; i += 500) { const r = await rest("award_hist?on_conflict=person_id,award_qid,year", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows.slice(i, i + 500)) }); if (!r.ok) return J({ error: "save " + (await r.text()).slice(0, 200) }, 500); }
    let gone = 0;
    const keep = new Set(rows.map((r) => `${r.person_id}|${r.award_qid}|${r.year}`)), got = [...new Set(rows.map((r) => r.person_id))];
    for (let i = 0; i < got.length; i += 100) for (const o of await all<{ person_id: number; award_qid: string; year: number }>(`award_hist?select=person_id,award_qid,year&src=eq.kowiki&person_id=in.(${got.slice(i, i + 100).join(",")})&order=person_id,award_qid,year`)) if (!keep.has(`${o.person_id}|${o.award_qid}|${o.year}`)) { await rest(`award_hist?src=eq.kowiki&person_id=eq.${o.person_id}&award_qid=eq.${encodeURIComponent(o.award_qid)}&year=eq.${o.year}`, { method: "DELETE" }); gone++; }
    const mk = L.map((x) => ({ k: "awko:" + x.id, url: String(res.find((r) => r.x.id === x.id)?.a?.length ?? "-"), updated_at: at }));
    await rest("tmdb_cache?on_conflict=k", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(mk) });
    return J({ ...sum, saved: rows.length, gone });
  } catch (e) { return J({ error: String(e).slice(0, 300) }, 500); }
});
