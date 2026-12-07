// QA 전용(공개 전 삭제, 만든 계정과 기록은 purge_test_data()로 일괄 삭제): 더미 계정(dummyNN@dummy.dreamcasting.test) 로그인 세션 발급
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
    // 12/7: 계정이 없으면 만들고(이메일 확인 처리), 프로필(닉네임)을 넣음. .test 도메인이라 프로필에 자동으로 test_tag qa가 붙어 출시 전 purge_test_data()로 지워짐
    await fetch(`${SB}/auth/v1/admin/users`, { method: "POST", headers: H, body: JSON.stringify({ email, email_confirm: true }) }).catch(() => null);
    const g = await (await fetch(`${SB}/auth/v1/admin/generate_link`, { method: "POST", headers: H, body: JSON.stringify({ type: "magiclink", email }) })).json();
    const th = g.hashed_token || g.properties?.hashed_token;
    if (!th) return j({ error: "link", detail: g.msg || g.error || null }, 500);
    const v = await (await fetch(`${SB}/auth/v1/verify`, { method: "POST", headers: { apikey: AN, "Content-Type": "application/json" }, body: JSON.stringify({ type: "magiclink", token_hash: th }) })).json();
    if (!v.access_token) return j({ error: "verify", detail: v.msg || v.error_description || v.error || null }, 500);
    const uid = v.user?.id;
    if (uid) await fetch(`${SB}/rest/v1/profiles?on_conflict=id`, { method: "POST", headers: { ...H, Prefer: "resolution=ignore-duplicates" }, body: JSON.stringify([{ id: uid, nickname: `QA 더미 ${String(n).padStart(2, "0")}` }]) }).catch(() => null);
    return j({ email, session: v });
  } catch (e) { return j({ error: String(e) }, 500); }
});
