// QA 전용(공개 전 삭제): 더미 계정(dummyNN@dummy.dreamcasting.test) 로그인 세션 발급
// 헤더 x-qa-key가 qa_secret의 qa_key와 같아야 함. 더미 도메인 밖의 계정은 만들 수 없음
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, AN = Deno.env.get("SUPABASE_ANON_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  try {
    const b = await req.json().catch(() => ({}));
    const key = req.headers.get("x-qa-key") || "";
    const k = await (await fetch(`${SB}/rest/v1/qa_secret?k=eq.qa_key&select=v`, { headers: H })).json();
    if (!key || !Array.isArray(k) || !k[0] || k[0].v !== key) return j({ error: "forbidden" }, 403);
    const n = Math.max(1, Math.min(40, Math.floor(+b.n || 1)));
    const email = `dummy${String(n).padStart(2, "0")}@dummy.dreamcasting.test`;
    const g = await (await fetch(`${SB}/auth/v1/admin/generate_link`, { method: "POST", headers: H, body: JSON.stringify({ type: "magiclink", email }) })).json();
    const th = g.hashed_token || g.properties?.hashed_token;
    if (!th) return j({ error: "link", detail: g.msg || g.error || null }, 500);
    const v = await (await fetch(`${SB}/auth/v1/verify`, { method: "POST", headers: { apikey: AN, "Content-Type": "application/json" }, body: JSON.stringify({ type: "magiclink", token_hash: th }) })).json();
    if (!v.access_token) return j({ error: "verify", detail: v.msg || v.error_description || v.error || null }, 500);
    return j({ email, session: v });
  } catch (e) { return j({ error: String(e) }, 500); }
});
