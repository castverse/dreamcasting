import { opsDeny } from "../_shared/ops_guard.ts";
// 해외 배우 DB 보강(12/1). 비밀값 TMDB_TOKEN
//  {action:"en", limit:400}   영문 이름이 비었거나 한글로 들어간 배우의 영문 이름을 TMDB(en-US)에서 채움(people, cast_pool)
//  {action:"intl", from, to}  TMDB 인기 인물 페이지에서 해외 배우를 후보 풀(cast_pool)에 추가. 한국어 이름과 영문 이름을 함께 저장
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const TOKEN = Deno.env.get("TMDB_TOKEN") || "";
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function tm(path: string, q: Record<string, string> = {}) {
  const u = new URL("https://api.themoviedb.org/3" + path);
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const h: Record<string, string> = { accept: "application/json" };
  if (TOKEN.length > 60) h.Authorization = "Bearer " + TOKEN; else u.searchParams.set("api_key", TOKEN);
  for (let i = 0; i < 3; i++) { const r = await fetch(u, { headers: h }); if (r.status === 429) { await sleep(800 * (i + 1)); continue; } return r.ok ? await r.json() : null; }
  return null;
}
const latin = (s: string) => /^[A-Za-z][A-Za-z .'\-]+$/.test(s || "");
async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>) { const out: R[] = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const x = items[i++]; out.push(await fn(x)); } })); return out; }

async function en(limit: number) {
  const rows = await (await fetch(`${SB}/rest/v1/rpc/people_en_todo`, { method: "POST", headers: H, body: JSON.stringify({ lim: limit }) })).json() as { id: number; tmdb_id: number }[];
  const got = (await pool(rows, 8, async (p) => { const d = await tm(`/person/${p.tmdb_id}`, { language: "en-US" }); const n = String(d?.name || "").trim();
    return { id: p.id, tmdb_id: p.tmdb_id, en: latin(n) ? n : "", aka: (d?.also_known_as || []).filter(latin).slice(0, 6) }; }));
  const r = await (await fetch(`${SB}/rest/v1/rpc/people_en_set`, { method: "POST", headers: H, body: JSON.stringify({ rows: got }) })).json();
  return { asked: rows.length, set: r };
}
async function intl(from: number, to: number) {
  const rows: Record<string, unknown>[] = [];
  for (let page = from; page <= to; page++) {
    const [e, k] = await Promise.all([tm("/person/popular", { page: String(page), language: "en-US" }), tm("/person/popular", { page: String(page), language: "ko-KR" })]);
    const ko = new Map<number, string>((k?.results || []).map((p: { id: number; name: string }) => [p.id, p.name]));
    for (const p of e?.results || []) {
      if (p.known_for_department !== "Acting" || p.adult) continue;
      const langs = (p.known_for || []).slice(0, 3).map((x: { original_language?: string }) => x.original_language);
      const region = langs.includes("ko") ? "kr" : langs.some((l: string) => ["zh", "cn"].includes(l)) ? "cn" : "intl";
      const kn = ko.get(p.id) || p.name;
      rows.push({ tmdb_id: p.id, name: kn, name_en: latin(p.name) ? p.name : null, gender: p.gender ?? 0, pop: p.popularity || 0, region, kind: "actor", acted: true, src: "tmdb_popular", updated_at: new Date().toISOString() });
    }
  }
  if (rows.length) {
    const r = await fetch(`${SB}/rest/v1/cast_pool?on_conflict=tmdb_id`, { method: "POST", headers: { ...H, Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows) });
    if (!r.ok) return { error: await r.text() };
  }
  return { pages: [from, to], rows: rows.length };
}
Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  try {
    const b = await req.json().catch(() => ({})) as { action?: string; limit?: number; from?: number; to?: number };
    if (b.action === "intl") return j(await intl(b.from || 70, Math.min((b.from || 70) + 20, b.to || 90)));
    return j(await en(Math.min(600, b.limit || 400)));
  } catch (e) { return j({ error: String((e as Error)?.message || e) }, 500); }
});
