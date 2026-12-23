// 작품 성과 모으기(배우 지도 amap_build의 원천, 12/23 David "흥행 성과나 수상 실적도 반영")
// POST { do: "tmdb", n }   : TMDB 작품 상세에서 평점, 평가 수, 극장 매출, 영어 제목(넷플릭스 톱10과 제목으로 잇는 데 씀)
// POST { do: "award", n }  : Wikidata에서 작품이 받은 상(P166). 후보 지명은 넣지 않음
// POST { do: "person", n } : Wikidata에서 배우가 "그 작품으로" 받은 상(P166 + P1686). 어느 작품인지 적히지 않은 상은 잇지 않음
// POST { do: "box", weeks }: 영화진흥위원회 주간 박스오피스에서 영화마다 가장 큰 누적 관객(2003년 11월부터 이어서). 다 채운 뒤에는 매일 받는 kobis_box가 이어받음
// 할 일은 서버가 고름(feat_todo). 배우 이름이나 회원 정보는 바깥으로 보내지 않음
import { opsDeny } from "../_shared/ops_guard.ts";
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TM = (Deno.env.get("TMDB_TOKEN") || "").trim(), KB = (Deno.env.get("KOBIS_KEY") || "").trim().replace(/^["']|["']$/g, "");
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const T0 = () => performance.now();
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${fn} ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
type Todo = { id: number; m: string; t: number };

async function tmdb(n: number) {
  const todo = await rpc("feat_todo", { p_do: "tmdb", p_n: Math.min(n, 2500) }) as Todo[], t = T0();
  let i = 0, bad = 0, put = 0, buf: unknown[] = []; const again: Todo[] = [];
  const flush = async () => { const b = buf; buf = []; if (b.length) put += await rpc("feat_tmdb_put", { p: b }); };
  const work = async () => {
    while ((again.length || i < todo.length) && T0() - t < 100000 && bad < 60) {
      const x = again.pop() || todo[i++], u = new URL(`https://api.themoviedb.org/3/${x.m}/${x.t}`), h: Record<string, string> = { accept: "application/json" };
      u.searchParams.set("language", "en-US");
      if (TM.length > 60) h.Authorization = "Bearer " + TM; else u.searchParams.set("api_key", TM);
      try {
        const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(10000) });
        if (r.status === 429) { bad++; again.push(x); await r.body?.cancel(); await new Promise((s) => setTimeout(s, 1500)); continue; }
        if (r.status === 404) { await r.body?.cancel(); buf.push({ id: x.id }); continue; } // 없어진 작품은 본 것으로만 적음
        if (!r.ok) { await r.body?.cancel(); bad++; continue; }
        const d = await r.json();
        buf.push({ id: x.id, en: d.title || d.name || null, votes: d.vote_count || 0, rating: d.vote_average || 0, revenue: d.revenue || 0 });
        if (buf.length >= 300) await flush();
      } catch { bad++; }
    }
  };
  await Promise.all(Array.from({ length: 24 }, work)); await flush();
  return { todo: todo.length, put, bad, ms: Math.round(T0() - t) };
}

type Bind = Record<string, { value: string }>;
async function sparql(q: string): Promise<Bind[] | null> {
  const r = await fetch("https://query.wikidata.org/sparql", { method: "POST", headers: { accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "castverse/1.0 (https://castverse.app/)" }, body: "format=json&query=" + encodeURIComponent(q), signal: AbortSignal.timeout(65000) }).catch(() => null);
  if (!r) return null;
  if (!r.ok) { await r.body?.cancel(); return null; }
  return (await r.json()).results?.bindings || [];
}
const qid = (u?: string) => (u || "").split("/").pop() || "", num = (a: number[]) => a.map((x) => `"${x}"`).join(" ");
const LB = `SERVICE wikibase:label { bd:serviceParam wikibase:language "ko,en". }`;
const one = (b: Bind) => ({ q: qid(b.aw?.value), l: /^Q\d+$/.test(b.awLabel?.value || "Q0") ? null : b.awLabel.value.slice(0, 120), y: b.t ? +b.t.value.slice(0, 4) || 0 : 0 });

async function awards(n: number) {
  const todo = await rpc("feat_todo", { p_do: "award", p_n: Math.min(n, 3000) }) as Todo[], t = T0();
  let put = 0, bad = 0, seen = 0;
  for (const m of ["movie", "tv"]) {
    const l = todo.filter((x) => x.m === m);
    for (let i = 0; i < l.length && T0() - t < 80000 && bad < 3; i += 200) {
      const part = l.slice(i, i + 200), by = new Map(part.map((x) => [String(x.t), x.id]));
      const b = await sparql(`SELECT ?tm ?aw ?awLabel ?t WHERE { VALUES ?tm { ${num(part.map((x) => x.t))} } ?f wdt:${m === "movie" ? "P4947" : "P4983"} ?tm. ?f p:P166 ?s. ?s ps:P166 ?aw. OPTIONAL { ?s pq:P585 ?t } ${LB} }`);
      if (!b) { bad++; await new Promise((s) => setTimeout(s, 2000)); continue; }
      put += await rpc("feat_award_put", { p_seen: part.map((x) => x.id), p_person: false, p: b.map((x) => ({ w: by.get(x.tm.value), ...one(x), p: 0 })) }); seen += part.length;
    }
  }
  return { todo: todo.length, seen, put, bad, ms: Math.round(T0() - t) };
}
async function people(n: number) {
  const todo = await rpc("feat_todo", { p_do: "person", p_n: Math.min(n, 3000) }) as Todo[], t = T0();
  let put = 0, bad = 0, seen = 0;
  for (let i = 0; i < todo.length && T0() - t < 80000 && bad < 3; i += 150) {
    const part = todo.slice(i, i + 150), by = new Map(part.map((x) => [String(x.t), x.id]));
    const b = await sparql(`SELECT ?tp ?aw ?awLabel ?t ?tm ?tv WHERE { VALUES ?tp { ${num(part.map((x) => x.t))} } ?p wdt:P4985 ?tp. ?p p:P166 ?s. ?s ps:P166 ?aw. ?s pq:P1686 ?for. OPTIONAL { ?s pq:P585 ?t } OPTIONAL { ?for wdt:P4947 ?tm } OPTIONAL { ?for wdt:P4983 ?tv } ${LB} }`);
    if (!b) { bad++; await new Promise((s) => setTimeout(s, 2000)); continue; }
    put += await rpc("feat_award_put", { p_seen: part.map((x) => x.id), p_person: true, p: b.filter((x) => x.tm || x.tv).map((x) => ({ m: x.tm ? "movie" : "tv", t: +(x.tm || x.tv).value, ...one(x), p: by.get(x.tp.value) })) }); seen += part.length;
  }
  return { todo: todo.length, seen, put, bad, ms: Math.round(T0() - t) };
}

async function box(weeks: number) {
  const t = T0(), days = await rpc("feat_box_next", { p_n: Math.min(weeks, 400) }) as string[];
  let i = 0, ok = 0, bad = 0;
  const work = async () => {
    while (i < days.length && T0() - t < 100000 && bad < 5) {
      const d = days[i++];
      try {
        const r = await fetch("https://www.kobis.or.kr/kobisopenapi/webservice/rest/boxoffice/searchWeeklyBoxOfficeList.json?" + new URLSearchParams({ key: KB, targetDt: d.replace(/-/g, ""), weekGb: "0", itemPerPage: "10" }), { signal: AbortSignal.timeout(15000) });
        const l = (await r.json())?.boxOfficeResult?.weeklyBoxOfficeList as Record<string, string>[] | undefined;
        if (!l) { bad++; continue; }
        if (!l.length) continue; // 빈 주는 받은 것으로 적지 않고 다음에 다시
        await rpc("feat_box_put", { p_day: d, p: l.map((x) => ({ c: x.movieCd, n: x.movieNm, o: /^\d{4}-\d\d-\d\d$/.test(x.openDt || "") ? x.openDt : null, a: +x.audiAcc || 0 })) }); ok++;
      } catch { bad++; }
    }
  };
  await Promise.all(Array.from({ length: 5 }, work));
  return { todo: days.length, ok, bad, ms: Math.round(T0() - t) };
}

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as { do?: string; n?: number; weeks?: number };
  try {
    if (b.do === "tmdb") return J(await tmdb(+(b.n || 0) || 2000));
    if (b.do === "award") return J(await awards(+(b.n || 0) || 2000));
    if (b.do === "person") return J(await people(+(b.n || 0) || 1500));
    if (b.do === "box") return J(await box(+(b.weeks || 0) || 200));
    return J({ error: "do" }, 400);
  } catch (e) { return J({ error: String(e).slice(0, 200) }, 500); }
});
