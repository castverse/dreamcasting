// 12/13 David: 다른 기기에서 열기(DB 317). POST { token, sid } → 한 번 쓰는 표를 확인해 주인 계정의 magiclink token_hash를 돌려줌.
// 클라이언트는 sb.auth.verifyOtp({ token_hash, type: "magiclink" })로 같은 계정에 로그인. 메일은 보내지 않음(generate_link).
// 이메일이 없는 게스트 + AI 연결 계정은 받을 수 없는 내부 주소(<uid>@device.castverse.app)를 붙여 링크를 만듦. 화면에서는 이 주소를 보여 주지 않음
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ORIGINS = ["https://castverse.app", "https://www.castverse.app", "http://localhost:8765"];
const cors = (o: string | null) => ({ "Access-Control-Allow-Origin": o && ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" });
Deno.serve(async (req) => {
  const C = cors(req.headers.get("origin"));
  const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...C, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: C });
  if (req.method !== "POST") return j({ error: "POST만" }, 405);
  let b: any = {}; try { b = await req.json(); } catch (_) { /* */ }
  const tok = String(b.token || ""); if (!/^[0-9a-f]{48}$/.test(tok)) return j({ error: "링크가 올바르지 않아요" }, 400);
  const r = await fetch(`${SB}/rest/v1/rpc/device_ticket_take`, { method: "POST", headers: H, body: JSON.stringify({ tok, p_sid: String(b.sid || "").slice(0, 64) }) });
  const uid = r.ok ? await r.json() : null;
  if (!uid) return j({ error: "링크가 만료됐거나 이미 쓰였어요. AI 앱에 다시 부탁해 주세요" }, 410);
  const ur = await fetch(`${SB}/auth/v1/admin/users/${uid}`, { headers: H }); if (!ur.ok) return j({ error: "계정을 찾지 못했어요" }, 404);
  const u = await ur.json(); let email = u.email as string;
  if (!email) {
    email = `${uid}@device.castverse.app`;
    const up = await fetch(`${SB}/auth/v1/admin/users/${uid}`, { method: "PUT", headers: H, body: JSON.stringify({ email, email_confirm: true }) });
    if (!up.ok) return j({ error: "로그인 준비에 실패했어요", d: (await up.text()).slice(0, 200) }, 500);
  }
  const g = await fetch(`${SB}/auth/v1/admin/generate_link`, { method: "POST", headers: H, body: JSON.stringify({ type: "magiclink", email }) });
  if (!g.ok) return j({ error: "로그인 링크를 만들지 못했어요", d: (await g.text()).slice(0, 200) }, 500);
  const gl = await g.json(); const th = gl.hashed_token || gl.properties?.hashed_token;
  if (!th) return j({ error: "로그인 링크를 만들지 못했어요" }, 500);
  return j({ token_hash: th });
});
