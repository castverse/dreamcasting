// 배우 보물지도 자리 채우기(예약 작업 dc-amap-kick이 부름). 아직 안 만든 배우를 몇 명씩 가운데에 두고 자리를 계산해 actor_map에 저장
import { opsDeny } from "../_shared/ops_guard.ts";
import { graph, layout } from "./layout.ts";
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(40000) });
  if (!r.ok) throw new Error(`${fn} ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
Deno.serve(async (req) => {
  const deny = await opsDeny(req);
  if (deny) return deny;
  const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
  try {
    const b = await req.json().catch(() => ({}));
    const d = await rpc("amap_src", { p_lim: Math.min(+b.n || 8, 12), p_skip: +b.skip || 0 });
    if (!d.todo.length) return J({ done: true });
    const g = graph(d.ids.length, d.e || []), out: { c: number; ids: number[] }[] = [], t = performance.now();
    for (const c of d.todo as number[]) {
      out.push({ c: d.ids[c], ids: layout(g, c).map((i) => i < 0 ? 0 : d.ids[i]) });
      if (performance.now() - t > 1300) break; // 한 번에 쓸 수 있는 계산 시간 안에서 멈추고 나머지는 다음 차례에
    }
    return J({ put: await rpc("amap_put", { p: out }), ms: Math.round(performance.now() - t) });
  } catch (e) {
    return J({ error: String(e).slice(0, 200) }, 500);
  }
});
