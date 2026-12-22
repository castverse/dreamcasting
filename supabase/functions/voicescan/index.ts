// 성우 가려내기(389, 12/22 David: 성우는 사이트 전체에서 제외). 아직 안 본 배우의 TMDB 출연 기록에서
//   n 연기 출연작 수, a 목소리 출연(애니메이션 장르이거나 배역에 voice), l 실사 출연(배역 이름이 있고 본인 출연이 아닌 것)
// 을 세어 voice_put으로 넣음. 판정(voice_rule)과 숨기기(voice_apply)는 DB에서 함.
// POST {n: 한 번에 볼 사람 수(기본 300)}. verify_jwt 끔, service role 또는 x-buddy-key만
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TMDB = (Deno.env.get("TMDB_TOKEN") || "").trim();
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(fn + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r.json();
}
type C = { id: number; media_type: string; genre_ids?: number[]; character?: string };
// 없는 인물(404)은 빈 목록, 연결 실패는 null(다음에 다시)
async function credits(id: number): Promise<C[] | null> {
  const u = new URL(`https://api.themoviedb.org/3/person/${id}/combined_credits`);
  const h: Record<string, string> = { accept: "application/json" };
  if (TMDB.length > 60) h.Authorization = "Bearer " + TMDB; else u.searchParams.set("api_key", TMDB);
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(12000) });
      if (r.status === 404) return [];
      if (r.ok) return ((await r.json()).cast || []) as C[];
    } catch { /* 다시 */ }
    await sleep(800 * (i + 1));
  }
  return null;
}
// 토크쇼, 뉴스, 리얼리티, 다큐, 음악 공연과 본인 출연은 연기가 아니므로 세지 않음
const SKIP = [10767, 10763, 10764, 99, 10402], SELF = /\b(self|himself|herself|themselves|narrator)\b|본인|내레이/i, VOICE = /\bvoice\b|목소리/i;
function count(cs: C[]) {
  const seen = new Map<string, "a" | "l" | "">();
  for (const c of cs) {
    const g = c.genre_ids || [], ch = c.character || "", ani = g.includes(16);
    if (!ani && (g.some((x) => SKIP.includes(x)) || SELF.test(ch))) continue;
    const k = c.media_type + c.id, v = ani || VOICE.test(ch) ? "a" : ch && g.length ? "l" : "";
    if (!seen.get(k)) seen.set(k, v);
  }
  const vs = [...seen.values()];
  return { n: vs.length, a: vs.filter((x) => x === "a").length, l: vs.filter((x) => x === "l").length };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const key = req.headers.get("x-buddy-key") || "", auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const ok = auth === SR || (key && await rpc("buddy_key_ok", { p_k: key }).catch(() => false) === true);
  if (!ok) return j({ error: "forbidden" }, 403);
  try {
    const b = await req.json().catch(() => ({})) as { n?: number };
    const ids = await rpc("voice_todo", { lim: Math.min(600, Math.max(1, b.n || 300)) }) as number[];
    const rows: { id: number; n: number; a: number; l: number }[] = [];
    let i = 0;
    await Promise.all(Array.from({ length: 12 }, async () => { while (i < ids.length) { const id = ids[i++], cs = await credits(id); if (cs) rows.push({ id, ...count(cs) }); } }));
    const r = await rpc("voice_put", { rows });
    return j({ asked: ids.length, got: rows.length, r });
  } catch (e) { return j({ error: String((e as Error)?.message || e) }, 500); }
});
