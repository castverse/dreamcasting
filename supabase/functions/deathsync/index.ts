import { opsDeny } from "../_shared/ops_guard.ts";
// 후보 풀 사망일 동기화: 위키데이터에서 사망일(P570)을 찾아 cast_pool.died, people.died 에 기록
// 찾는 방법 두 가지: 위키데이터 ID(qid)가 있으면 그대로, 없으면 TMDB 인물 ID(P4985)로 연결
// 사망 원인은 받지도 저장하지도 않음. 작고한 배우는 후보에서 제외하는 용도로만 씀
// POST { tmdb_from?: number } : tmdb ID 배치는 한 번에 최대 3000명(시간 제한), 이어서 하려면 다음 offset을 넘김
// 12/9 (#3 결정 선택지 1): tmdb_from 없이 부르면 서버에 저장한 위치(app_config deathsync_cursor)에서 이어 받고,
// 끝나면 다음 위치를 저장함. 끝까지 돌면 0으로 돌아가 처음부터 다시 돎. tmdb_from을 직접 주면 저장 위치는 건드리지 않음
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const rest = (p: string, i: RequestInit = {}) => fetch(`${SB}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers || {}) } });
const UA = { "User-Agent": "dreamcasting/1.0 (https://pdavid97.github.io/dreamcasting/)", Accept: "application/sparql-results+json" };
async function sparql(q: string) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch("https://query.wikidata.org/sparql?query=" + encodeURIComponent(q), { headers: UA });
    if (r.ok) return (await r.json()).results.bindings as Record<string, { value: string }>[];
    await new Promise((s) => setTimeout(s, 1500 * (i + 1)));
  }
  return null;
}
// 12/23 David: 추천 풀 안팎의 모든 배우를 대조함(살아 있는 배우가 위키데이터 한 곳의 잘못된 값으로 별세로 적힌 일이 있었음).
// 고인 페이지로 바뀌는 일이라 두 출처(위키데이터와 TMDB)의 날짜가 같을 때만 people.died에 적고, 다르거나 한쪽에만 있으면 died_check에 확인 대기로 둠
const TT = (Deno.env.get("TMDB_TOKEN") || "").trim(), V4 = TT.length > 60; // 짧은 v3 키면 주소에, 긴 v4 토큰이면 헤더에
async function tmdbDeath(id: number): Promise<string | null | undefined> { // undefined: 못 물어봄, null: TMDB에는 별세일이 없음
  for (let i = 0; i < 3; i++) {
    const r = await fetch(`https://api.themoviedb.org/3/person/${id}${V4 ? "" : `?api_key=${TT}`}`, { headers: { Accept: "application/json", ...(V4 ? { Authorization: `Bearer ${TT}` } : {}) } }).catch(() => null);
    if (r?.status === 401) return undefined;
    if (r?.ok) return (await r.json()).deathday || null;
    if (r?.status === 404) return null;
    await new Promise((s) => setTimeout(s, 700 * (i + 1)));
  }
  return undefined;
}
async function each<T>(L: T[], n: number, f: (x: T) => Promise<void>) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < L.length) await f(L[i++]); })); }
async function people(q: string) {
  const out: { id: number; tmdb_id: number; died: string | null }[] = [];
  for (let off = 0; ; off += 1000) {
    const r = await (await rest(`people?select=id,tmdb_id,died&merged_into=is.null&tmdb_id=not.is.null&${q}&order=id&offset=${off}&limit=1000`)).json();
    if (!Array.isArray(r) || !r.length) break; out.push(...r); if (r.length < 1000) break;
  }
  return out;
}
const wait = (person_id: number, wd: string | null, tmdb: string | null, status: string) => rest("died_check", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ person_id, wd, tmdb, status, at: new Date().toISOString() }) });
// 사람이 이미 정한 줄(set 날짜 확인, no 별세 아님)은 다시 적지 않음
async function settled() { const r = await (await rest("died_check?select=person_id&status=in.(set,no)")).json(); return new Set((Array.isArray(r) ? r : []).map((x: { person_id: number }) => x.person_id)); }
async function check() {
  const S = await settled(), L = (await people("died=is.null")).filter((x) => !S.has(x.id)); let set = 0, held = 0, fails = 0;
  for (let i = 0; i < L.length; i += 300) {
    const part = L.slice(i, i + 300), m = new Map(part.map((x) => [String(x.tmdb_id), x]));
    const rows = await sparql(`SELECT ?t ?d WHERE { VALUES ?t { ${part.map((x) => `"${x.tmdb_id}"`).join(" ")} } ?p wdt:P4985 ?t ; wdt:P570 ?d . }`);
    if (!rows) { fails++; continue; }
    const seen = new Map<number, string>();
    for (const r of rows) { const x = m.get(r.t.value); if (x) seen.set(x.id, r.d.value.slice(0, 10)); }
    await each([...seen], 6, async ([id, wd]) => {
      const t = await tmdbDeath(part.find((x) => x.id === id)!.tmdb_id);
      if (t === undefined) { fails++; return; }
      if (t === wd) { await rest(`people?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ died: wd }) }); await wait(id, wd, t, "ok"); set++; }
      else { await wait(id, wd, t, "wait"); held++; }
    });
  }
  return { checked: L.length, set, held, fails };
}
// { verify: true }: 이미 적힌 별세일을 TMDB와 견주어 다른 것만 확인 대기로(값은 바꾸지 않음)
async function verifyAll() {
  const S = await settled(), L = (await people("died=not.is.null")).filter((x) => !S.has(x.id)); let same = 0, diff = 0, none = 0, fails = 0;
  await each(L, 8, async (x) => {
    const t = await tmdbDeath(x.tmdb_id);
    if (t === undefined) { fails++; return; }
    if (t === x.died) { same++; await wait(x.id, x.died, t, "ok"); return; }
    t ? diff++ : none++; await wait(x.id, x.died, t, "wait");
  });
  return { checked: L.length, same, diff, none, fails };
}
Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as { tmdb_from?: number; verify?: boolean };
  if (b.verify) return new Response(JSON.stringify(await verifyAll()), { headers: { "Content-Type": "application/json" } });
  let retry = 0;
  const auto = typeof b.tmdb_from !== "number";
  if (auto) {
    const c = await (await rest("app_config?select=v&k=eq.deathsync_cursor")).json().catch(() => null);
    const at = Array.isArray(c) && c[0]?.v?.from;
    b.tmdb_from = typeof at === "number" && at >= 0 ? at : 0;
    retry = Array.isArray(c) && typeof c[0]?.v?.retry === "number" ? c[0].v.retry : 0;
  }
  const all: { id: number; qid: string | null; tmdb_id: number | null }[] = [];
  for (let off = 0; ; off += 1000) {
    const r = await (await rest(`cast_pool?select=id,qid,tmdb_id&order=id&offset=${off}&limit=1000`)).json();
    if (!Array.isArray(r) || !r.length) break; all.push(...r); if (r.length < 1000) break;
  }
  const died = new Map<number, string>(); let fails = 0, tFails = 0;
  const byQ = all.filter((x) => x.qid && /^Q\d+$/.test(x.qid));
  for (let i = 0; i < byQ.length; i += 300) {
    const part = byQ.slice(i, i + 300), m = new Map(part.map((x) => [x.qid!, x.id]));
    const rows = await sparql(`SELECT ?p ?d WHERE { VALUES ?p { ${part.map((x) => "wd:" + x.qid).join(" ")} } ?p wdt:P570 ?d . }`);
    if (!rows) { fails++; continue; }
    for (const r of rows) { const q = r.p.value.split("/").pop()!, id = m.get(q); if (id) died.set(id, r.d.value.slice(0, 10)); }
  }
  const byT = all.filter((x) => !x.qid && x.tmdb_id).slice(b.tmdb_from || 0, (b.tmdb_from || 0) + 3000);
  for (let i = 0; i < byT.length; i += 300) {
    const part = byT.slice(i, i + 300), m = new Map(part.map((x) => [String(x.tmdb_id), x.id]));
    const rows = await sparql(`SELECT ?t ?d WHERE { VALUES ?t { ${part.map((x) => `"${x.tmdb_id}"`).join(" ")} } ?p wdt:P4985 ?t ; wdt:P570 ?d . }`);
    if (!rows) { fails++; tFails++; continue; }
    for (const r of rows) { const id = m.get(r.t.value); if (id) died.set(id, r.d.value.slice(0, 10)); }
  }
  for (const [id, d] of died) await rest(`cast_pool?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ died: d, died_at: new Date().toISOString() }) });
  await fetch(`${SB}/rest/v1/rpc/pool_died_sync`, { method: "POST", headers: H, body: "{}" });
  const off = await check().catch((e) => ({ error: String(e) }));
  const restN = all.filter((x) => !x.qid && x.tmdb_id).length;
  const next = (b.tmdb_from || 0) + 3000 < restN ? (b.tmdb_from || 0) + 3000 : null;
  // TMDB 묶음이 실패하면 같은 자리를 다음에 다시 돎. 같은 자리에서 3번 연속 실패하면 멈추지 않게 다음 위치로 넘어감
  const stay = tFails > 0 && retry < 2;
  const saved = stay ? (b.tmdb_from || 0) : (next ?? 0);
  let savedOk: boolean | null = null;
  if (auto) savedOk = (await rest("app_config", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ k: "deathsync_cursor", v: { from: saved, retry: stay ? retry + 1 : 0, at: new Date().toISOString(), total: restN } }) })).ok;
  return new Response(JSON.stringify({ pool: all.length, byQid: byQ.length, byTmdb: byT.length, died: died.size, fails, tFails, from: b.tmdb_from || 0, auto, next, saved, savedOk, off }), { status: savedOk === false ? 500 : 200, headers: { "Content-Type": "application/json" } });
});
