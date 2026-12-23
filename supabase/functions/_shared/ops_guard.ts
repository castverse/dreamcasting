// 운영용 함수의 입장 확인. 화면이 직접 부르지 않는 함수(수집, 채우기, 판 만들기)는 첫 줄에서 opsDeny를 부름
//   const deny = await opsDeny(req); if (deny) return deny;
// 통과: 예약 작업(x-buddy-key 헤더), 함수끼리의 호출(service role), 로그인한 관리자
// 이 파일은 순수 확인만 하고 기록을 남기지 않음
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
export const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };

export const bearer = (req: Request) => (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();

/** 로그인한 사람의 id(손님 계정 포함). 공개 키나 잘못된 토큰이면 null */
export async function userId(req: Request): Promise<string | null> {
  const t = bearer(req);
  if (t.split(".").length !== 3 || t === SR) return null;
  try {
    const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SR, Authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const id = (await r.json())?.id;
    return typeof id === "string" && /^[0-9a-f-]{36}$/.test(id) ? id : null;
  } catch (_) { return null; }
}

export async function opsOk(req: Request): Promise<boolean> {
  if (bearer(req) === SR) return true;
  const k = req.headers.get("x-buddy-key") || "";
  if (k) {
    try {
      const r = await fetch(`${SB}/rest/v1/rpc/buddy_key_ok`, { method: "POST", headers: H, body: JSON.stringify({ p_k: k }), signal: AbortSignal.timeout(8000) });
      if (r.ok && (await r.json()) === true) return true;
    } catch (_) { /* 아래에서 거절 */ }
    return false;
  }
  const id = await userId(req);
  if (!id) return false;
  try {
    const r = await fetch(`${SB}/rest/v1/profiles?id=eq.${id}&is_admin=is.true&select=id`, { headers: H, signal: AbortSignal.timeout(8000) });
    return r.ok && ((await r.json()) as unknown[]).length === 1;
  } catch (_) { return false; }
}

export const denied = () => new Response(JSON.stringify({ error: "forbidden" }), { status: 403, headers: { ...CORS, "Content-Type": "application/json" } });

export async function opsDeny(req: Request): Promise<Response | null> {
  // 사전 요청(OPTIONS)은 여기서 끝냄. 그냥 넘기면 본문 없는 실행으로 이어지는 함수가 있음
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  return (await opsOk(req)) ? null : denied();
}
