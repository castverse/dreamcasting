import { opsDeny } from "../_shared/ops_guard.ts";
// 배우 공식 SNS(인스타그램, X) 찾기 Edge Function (12/30 다시 씀, docs/rules/2026-12-30-actor-sns.md)
// 서로 다른 공개 기록 세 곳을 대조함: 위키데이터(P2003, P2002), TMDB 인물 외부 계정, 위키백과(한국어, 영어) 바깥 링크
//   ok   = 두 곳 이상이 같은 계정을 가리키거나, 위키데이터에 인증 배지가 적혀 있고 다른 기록과 어긋나지 않음 -> 화면에 나옴
//   hold = 한 곳에만 있거나 서로 어긋남 -> 저장만 하고 화면에는 나오지 않음
//   none = 어디에도 없음
// SNS 사이트 자체는 열지 않음. 요청: POST { n?: 100, ids?: [사람 id], dry?: true }
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const TT = (Deno.env.get("TMDB_TOKEN") || "").trim(), V4 = TT.length > 60;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const UA = "castverse/1.0 (https://castverse.app)";
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
type Net = "ig" | "x";
type P = { id: number; tmdb_id: number | null; qid: string | null };
const RX: Record<Net, RegExp> = { ig: /^[a-z0-9._]{1,30}$/i, x: /^[a-z0-9_]{1,15}$/i };
const NOT = new Set(["p", "reel", "reels", "tv", "explore", "stories", "accounts", "intent", "share", "hashtag", "search", "home", "i", "web"]);
/** 아이디, @아이디, 주소 어느 모양이든 아이디만. 게시물 주소나 이상한 값은 null */
const clean = (net: Net, v: unknown): string | null => {
  let s = String(v || "").trim();
  const m = s.match(/^(?:https?:)?\/\/(?:www\.|m\.|mobile\.)?(?:instagram\.com|twitter\.com|x\.com)\/(.*)$/i);
  if (m) { const seg = m[1].replace(/[?#].*$/, "").replace(/^#!\//, "").split("/").filter(Boolean); if (seg.length !== 1) return null; s = seg[0]; }
  s = s.replace(/^@/, "").replace(/\/+$/, "");
  return RX[net].test(s) && !NOT.has(s.toLowerCase()) ? s : null;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string, init: RequestInit = {}, tries = 3): Promise<any> {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(25000) }).catch(() => null);
    if (r && r.ok) return await r.json();
    if (r && r.status === 404) { await r.body?.cancel(); return null; }
    await r?.body?.cancel();
    if (i + 1 >= tries) throw new Error(`${new URL(url).hostname} ${r ? r.status : "timeout"}`);
    await sleep(1500 * (i + 1));
  }
}
const sparql = async (q: string) => (await get("https://query.wikidata.org/sparql", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/sparql-results+json", "User-Agent": UA }, body: "query=" + encodeURIComponent(q) })).results.bindings as Record<string, { value: string }>[];
const chunk = <T>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  if (req.method !== "POST") return j({ error: "method" }, 405);
  let n = 100, dry = false, ids: number[] = [];
  try { const b = await req.json(); n = Math.max(1, Math.min(200, Number(b.n) || 100)); dry = !!b.dry; ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter((x: number) => x > 0).slice(0, 200); } catch { /* 기본값 */ }
  const t0 = Date.now(), ms: Record<string, number> = {}, lap = (k: string) => { ms[k] = Date.now() - t0; };
  try {
    const people: P[] = await get(`${SB}/rest/v1/rpc/people_social_todo`, { method: "POST", headers: H, body: JSON.stringify({ n, p_ids: ids.length ? ids : null }) });
    if (!people.length) return j({ done: true, n: 0 });

    // 1) TMDB
    const tm = new Map<number, { ig: string | null; x: string | null; qid: string | null }>();
    for (const c of chunk(people.filter((p) => p.tmdb_id), 15)) await Promise.all(c.map(async (p) => {
      const d = await get(`https://api.themoviedb.org/3/person/${p.tmdb_id}/external_ids${V4 ? "" : `?api_key=${TT}`}`, V4 ? { headers: { Authorization: `Bearer ${TT}` } } : {});
      if (d) tm.set(p.id, { ig: clean("ig", d.instagram_id), x: clean("x", d.twitter_id), qid: /^Q\d+$/.test(d.wikidata_id || "") ? d.wikidata_id : null });
    }));

    lap("tmdb");
    // 2) 위키데이터에서 같은 사람 항목 찾기: 우리 qid, TMDB 번호(P4985), TMDB가 적은 위키데이터 번호. 셋이 어긋나면 그 사람은 위키 기록을 쓰지 않음
    const byT = new Map<string, Set<string>>();
    const tids = people.filter((p) => p.tmdb_id).map((p) => `"${p.tmdb_id}"`);
    if (tids.length) for (const b of await sparql(`SELECT ?t ?i WHERE { VALUES ?t { ${tids.join(" ")} } ?i wdt:P4985 ?t . ?i wdt:P31 wd:Q5 . }`)) { const s = byT.get(b.t.value) || new Set(); s.add(b.i.value.split("/").pop()!); byT.set(b.t.value, s); }
    lap("p4985");
    const q = new Map<number, string>(), clash = new Set<number>();
    for (const p of people) {
      const s = new Set<string>([...(p.tmdb_id ? byT.get(String(p.tmdb_id)) || [] : [])]);
      if (p.qid && /^Q\d+$/.test(p.qid)) s.add(p.qid);
      const t = tm.get(p.id)?.qid; if (t) s.add(t);
      if (s.size === 1) q.set(p.id, [...s][0]); else if (s.size > 1) clash.add(p.id);
    }
    const qs = [...new Set(q.values())];
    const wd = new Map<string, { net: Net; h: string; badge: boolean }[]>(), site = new Map<string, { w: string; t: string }[]>();
    if (qs.length) {
      // 끝난 날짜(P582)가 있거나 낮은 순위(deprecated)인 계정은 뺌. SPARQL보다 빠른 항목 API로 읽음
      for (const c of chunk(qs, 40)) {
        const d = await get("https://www.wikidata.org/w/api.php", { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ action: "wbgetentities", format: "json", ids: c.join("|"), props: "claims|sitelinks", sitefilter: "kowiki|enwiki" }) });
        for (const k of c) {
          const e = d?.entities?.[k]; if (!e) continue;
          for (const [net, pr] of [["ig", "P2003"], ["x", "P2002"]] as [Net, string][]) for (const s of e.claims?.[pr] || []) {
            if (s.rank === "deprecated" || s.qualifiers?.P582) continue;
            const h = clean(net, s.mainsnak?.datavalue?.value); if (!h) continue;
            const badge = (s.qualifiers?.P1552 || []).some((x: any) => x.datavalue?.value?.id === "Q28378282");
            const a = wd.get(k) || []; a.push({ net, h, badge }); wd.set(k, a);
          }
          for (const [sk, w] of [["kowiki", "https://ko.wikipedia.org/"], ["enwiki", "https://en.wikipedia.org/"]]) { const t = e.sitelinks?.[sk]?.title; if (t) { const a = site.get(k) || []; a.push({ w, t }); site.set(k, a); } }
        }
      }
    }

    lap("entity");
    // 3) 위키백과 문서의 바깥 링크 가운데 계정 주소(게시물 주소는 제외)
    const wk = new Map<string, Record<Net, Set<string>>>();
    for (const w of ["https://ko.wikipedia.org/", "https://en.wikipedia.org/"]) {
      const T = new Map<string, string>(); for (const [k, a] of site) for (const s of a) if (s.w === w) T.set(s.t, k);
      for (const c of chunk([...T.keys()], 50)) for (const [net, dom] of [["ig", "www.instagram.com"], ["x", "twitter.com"], ["x", "x.com"]] as [Net, string][]) {
        let cont: Record<string, string> = {};
        for (let i = 0; i < 6; i++) {
          const d = await get(w + "w/api.php", { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ action: "query", format: "json", formatversion: "2", prop: "extlinks", titles: c.join("|"), elquery: dom, ellimit: "500", ...cont }) });
          for (const pg of d?.query?.pages || []) { const k = T.get(pg.title); if (!k) continue; for (const e of pg.extlinks || []) { const h = clean(net, e.url || e["*"]); if (!h) continue; const o = wk.get(k) || { ig: new Set(), x: new Set() }; o[net].add(h.toLowerCase()); wk.set(k, o); } }
          if (!d?.continue) break; cont = d.continue;
        }
      }
    }

    lap("wiki");
    // 4) 대조
    const rows: { person_id: number; net: Net; handle: string | null; src: string[]; status: string; why: string | null }[] = [];
    for (const p of people) for (const net of ["ig", "x"] as Net[]) {
      const k = q.get(p.id), c = new Map<string, { h: string; src: Set<string>; badge: boolean }>();
      const add = (h: string, s: string, badge = false) => { const e = c.get(h.toLowerCase()) || { h, src: new Set<string>(), badge: false }; e.src.add(s); e.badge ||= badge; c.set(h.toLowerCase(), e); };
      if (k) for (const e of wd.get(k) || []) if (e.net === net) add(e.h, "wikidata", e.badge);
      const t = tm.get(p.id)?.[net]; if (t) add(t, "tmdb");
      // 위키백과 링크는 다른 사람 계정일 수도 있으므로 이미 나온 계정을 받쳐 주는 데만 씀
      if (k) for (const h of wk.get(k)?.[net] || []) if (c.has(h)) add(h, "wikipedia");
      const a = [...c.values()].sort((m, o) => o.src.size - m.src.size || Number(o.badge) - Number(m.badge));
      const b = a[0], tie = a.length > 1 && a[1].src.size === b.src.size && a[1].badge === b.badge;
      if (!b) { rows.push({ person_id: p.id, net, handle: null, src: [], status: "none", why: clash.has(p.id) ? "identity" : null }); continue; }
      // X는 오래 쓰지 않다 해킹된 계정이 있어(12/30 이준혁) 더 엄격하게: TMDB나 인증 배지가 함께 받쳐 줄 때만. 위키백과는 위키데이터를 그대로 옮겨 적는 일이 있음
      const weak = net === "x" && !b.src.has("tmdb") && !b.badge;
      const ok = !tie && !weak && (b.src.size >= 2 || (b.badge && a.length === 1));
      rows.push({ person_id: p.id, net, handle: b.h, src: [...b.src, ...(b.badge ? ["badge"] : [])], status: ok ? "ok" : "hold", why: ok ? null : a.length > 1 ? "conflict:" + a.slice(1, 4).map((e) => e.h).join(",") : b.src.size > 1 ? "weak" : "single" });
    }
    const cnt: Record<string, number> = {}; for (const r of rows) { const k = r.net + "_" + r.status; cnt[k] = (cnt[k] || 0) + 1; }
    if (dry) return j({ n: people.length, clash: clash.size, ms, cnt, rows });
    await get(`${SB}/rest/v1/rpc/people_social_put`, { method: "POST", headers: H, body: JSON.stringify({ rows }) }, 1);
    return j({ n: people.length, clash: clash.size, ms, cnt });
  } catch (e) { return j({ error: String((e as Error).message || e).slice(0, 200), ms }, 502); }
});
