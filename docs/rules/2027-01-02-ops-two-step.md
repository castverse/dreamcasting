# 운영 함수와 인증 앱 확인 (2027-01-01 PT David 승인, 531)

- 운영용 RPC는 본문 첫 줄에 `perform admin_check();` 또는 `op_check()`를 두고, 같은 마이그레이션에서 `revoke execute ... from public, anon; grant execute ... to authenticated, service_role`
- 운영자가 인증 앱을 등록하면 admin_check, op_check는 앱 확인을 마친 로그인(aal2)만 통과시킴. 등록 전에는 예전 그대로. profiles.is_admin만 직접 보는 새 운영 함수는 만들지 않음
- 등록과 확인은 admin.html 맨 위 줄. 로그인할 때마다 기기에서 한 번. 앱 안의 운영 단추는 누를 때 숫자를 물음(live_ops.js opsCode)
- 나 탭 "운영" 단추의 숫자는 ops_badge()(개수만)
- 휴대폰을 잃어버렸을 때: David 본인 확인 뒤 `delete from auth.mfa_factors where user_id = (운영자)`로 등록을 지우고 다시 등록. 잠깐 끄기는 app_config ops_two_step {"on":false}
