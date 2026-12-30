// 화면이 직접 부르는 함수의 하루 호출 상한. OPTIONS 처리 바로 다음 줄에서 부름
//   const lim = await rateDeny(req, "meta", h); if (lim) return lim;
// 서비스 키와 예약 작업(x-buddy-key)은 세지 않음. 셈에 실패하면 막지 않음(화면이 먼저)
// 주소(IP)는 서버 함수 edge_hit 안에서 날마다 바뀌는 해시로만 남음
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
export async function rateDeny(req: Request, fn: string, cors: Record<string, string>): Promise<Response | null> {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (t === SR) return null;
  const ip = (req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || "").trim();
  try {
    const r = await fetch(`${SB}/rest/v1/rpc/edge_hit`, { method: "POST", signal: AbortSignal.timeout(3000), headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_fn: fn, p_ip: ip.slice(0, 60), p_key: req.headers.get("x-buddy-key") || "" }) });
    if (!r.ok || (await r.json()) !== false) return null;
  } catch (_) { return null; }
  return new Response(JSON.stringify({ error: "rate_limited" }), { status: 429, headers: { ...cors, "Content-Type": "application/json" } });
}
