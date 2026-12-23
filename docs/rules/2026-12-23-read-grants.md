# 표 읽기 권한과 운영용 함수 (12/23 David 승인)

- **새 표와 보기는 닫힌 채로 시작함.** 화면이 직접 읽어야 하면 그 마이그레이션에서 필요한 칸만 `grant select (칸) on public.표 to anon, authenticated`. 가능하면 직접 읽기 대신 필요한 만큼만 돌려주는 security definer 함수를 만들고 `api_quota_hit('이름', 계정 하루, IP 하루)`를 첫 줄에 둠.
- 화면이 직접 읽는 표는 431 마이그레이션의 keep 목록과 people, candidates, actor_meta(칸 단위)뿐임. topics도 칸 단위. 이 표들에서 새 칸을 화면이 읽게 되면 칸 권한을 추가할 것. `select('*')`는 이 표들에서 쓰지 않음.
- 작품은 `work_look(p_titles, p_ids)`, 배우의 출연 기록은 `credit_of(p_pid)`, 득표 흐름은 `tally_days(p_rids)`로 받음.
- app_config는 관리자만 읽음. 화면에 스위치 값이 필요하면 그 값을 돌려주는 함수로.
- 보기를 drop 뒤 다시 만들면 권한이 사라져 화면이 조용히 비게 됨. `create or replace view`를 쓰거나 grant select를 다시 줄 것. topics에 화면용 새 칸을 만들면 TCOLS와 함께 칸 권한도 줄 것.
- **새 함수**는 만들 때 공개 실행이 기본이므로, 서버 안에서만 쓰는 함수는 `revoke execute on function ... from public, anon, authenticated`를 같은 마이그레이션에 넣을 것.
- **운영용 Edge Function**(예약 작업과 관리자만 부르는 것)은 첫 줄에 `const deny = await opsDeny(req); if (deny) return deny;`(`supabase/functions/_shared/ops_guard.ts`). 부르는 예약 작업은 헤더에 `x-buddy-key`를 넣음(429와 같은 방식). OPTIONS 요청이 본문을 실행하지 않는지도 볼 것.
- 되돌리기: 화면은 그대로 두고 `supabase/migrations/down/431_read_grants.down.sql`, 그다음 필요하면 430, 429.
- AI를 부르는 함수는 공통 `ai.ts`의 callAi로(Gemini가 안 되면 Claude로 넘어감). newsfeed, vision, meta도 12/23부터 이 방식.
