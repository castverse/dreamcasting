// 서버 상태 기록: 데이터 서버의 CPU와 메모리 값을 읽어 ops_load 마지막 줄에 채움(10분마다 _job_fill → ops_load_sample이 부름)
import { opsDeny } from "../_shared/ops_guard.ts";
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const deny = await opsDeny(req); if (deny) return deny;
  const r = await fetch(`${SB}/customer/v1/privileged/metrics`, { headers: { Authorization: "Basic " + btoa(`service_role:${SR}`) }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) return out({ ok: false, status: r.status }, 502);
  const txt = await r.text();
  let cpu_total = 0, cpu_idle = 0, mem_total = 0, mem_avail = 0;
  for (const l of txt.split("\n")) {
    if (!l || l[0] === "#") continue;
    const v = Number(l.slice(l.lastIndexOf(" ") + 1));
    if (!Number.isFinite(v)) continue;
    if (l.startsWith("node_cpu_seconds_total{")) { cpu_total += v; if (/mode="(idle|iowait)"/.test(l)) cpu_idle += v; }
    else if (l.startsWith("node_memory_MemTotal_bytes")) mem_total = v;
    else if (l.startsWith("node_memory_MemAvailable_bytes")) mem_avail = v;
  }
  if (!cpu_total) return out({ ok: false, why: "no cpu" }, 502);
  const w = await fetch(`${SB}/rest/v1/rpc/ops_load_sys`, { method: "POST", headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify({ p: { cpu_total, cpu_idle, mem_total, mem_avail } }), signal: AbortSignal.timeout(8000) });
  return out({ ok: w.ok, cpu_total, cpu_idle, mem_total, mem_avail }, w.ok ? 200 : 502);
});
