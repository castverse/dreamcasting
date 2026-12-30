# 대기 명단 승인과 초대 코드 발급 (2026-12-29 PT David)

"입장 방식은 초대 코드가 필요하게 유지하고 대신 waiting list에 신청하면 내가 승인해서 초대 코드 발급하게 하는 기능 다시 추가해줘." 서버 502.

- 신청: 입구의 "대기 명단 신청하기"(live_gate.js gateWait, 데스크탑은 live_f64.js). 이메일과 동의만. 같은 이메일은 한 번, 기기당 하루 3번, 접속 주소당 하루 100번
- 승인: 운영툴 초대제 탭(admin.html#invite) 맨 위 "대기 명단". 승인하면 그 사람만 쓰는 코드 하나(메모 '대기 명단', 60일)가 만들어짐
- 메일: 자동으로 보내지 않음. "메일 쓰기"가 castverse.app@gmail.com의 Gmail 쓰기 창을 글이 채워진 채로 열고, 보내기는 David이 누른 뒤 "보냈어요". 글은 admin.html wlBody 한 곳
- 신청한 기기로 다시 오면 메일이 없어도 승인된 코드로 바로 통과(waitlist_mine, localStorage dc_wait)
- 상태: 기다림 approved_at, hid_at 둘 다 null / 승인 approved_at / 넘김 hid_at / 메일 보냄 notified_at
- 메일을 보낸 줄은 하루 뒤 지워짐(개인정보처리방침). 글별 유입은 invite_code.src('글 표시/배역 번호')로 셈. 이메일이나 방문 번호를 코드 쪽에 옮겨 적지 말 것
- 대기 명단으로 들어온 사람은 초대장을 받지 않음(app_config invite_only wait 0). David이 승인한 사람만 들어오게 하려는 것이고, 주려면 값을 올림
- 되돌리기: supabase/migrations/down/502_waitlist_approve.down.sql
