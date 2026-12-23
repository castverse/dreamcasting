# 회원 정보는 본인 줄만 직접 읽음 (12/23, 전체 진행을 맡은 채팅의 판단, Supabase 수정은 David 12/22 허용)

- 공개 키로 `profiles`를 열면 모든 회원의 닉네임, 포인트, 취향, 운영자 여부가 목록으로 나오던 것을 막음(마이그레이션 413).
- 본인 줄만 읽는 표 12개: profiles, sheets, comments, comment_likes, chem_notes, director_picks, sheet_likes, collection, fan_posts, metric_reports, fl_honor, thread_comments. 정책 이름은 모두 `own read`.
- 남에게 보여 줄 것은 표가 아니라 보기(v_sheets, v_thread, v_fan_posts, v_comments, v_dpicks, v_chem_notes, v_leaders)와 RPC로만. 보기의 `user_id`(v_leaders는 `id`)는 본인 줄에만 값이 있고 남의 줄은 비어 있음. "내 것인지" 비교에만 쓸 것.
- 보기는 만든 사람 권한으로 읽으므로(security_invoker = false) 가리는 조건을 보기 안에 직접 적음. v_sheets는 본인 것이거나 can_see(판)일 때만.
- v_leaders에는 비공개 회원(profiles.private)이 나오지 않음(본인에게는 보임). 비공개 회원은 이름만 보인다는 user_page 규칙과 같게.
- 비공개 회원의 캐스팅표는 본인에게만 보임(414). v_sheets에서 빠지고 topic_combos 닉네임 명단에서도 빠짐. 조합 인원, 순위, 득표 집계에는 그대로 셈. 직접 공유한 링크(?r=, share_land)는 열리지만 공유한 사람이 고른 배우는 보이지 않음. 되돌리기 down/414_private_sheets.down.sql
- 비슷한 회원(my_insights twin, my_eyes similar)에서도 비공개 회원은 뺌(415).
- 비공개 회원은 팔로우할 수 없고, 닉네임으로 부르는 함수(user_follow_stats, fl_honors, av_room)는 남에게 빈 값을 줌(417). 전에 따르던 줄은 지우지 않고 따르는 목록에서만 숨김. 친구 리그는 스스로 들어간 사람끼리라 그대로 보임. 닉네임을 받아 남의 기록을 주는 함수를 새로 만들면 `(not private or id = auth.uid())`를 넣을 것.
- 촉별 최근 참여, 촉 순위, 시즌 순위(pm_recent, pm_rank, eye_board, season_board)는 비공개 회원의 줄과 순위를 남기고 이름만 "비공개 회원"으로, priv true를 함께 줌(418). 화면은 priv면 프로필 링크와 팔로우 버튼을 붙이지 않음. 본인에게는 자기 이름. 보는 사람마다 답이 달라서 eye_board는 기기 캐시(SWR_FN)에 넣지 않음. 판타지 리그 순위와 내 조, 조 대화(fl_board, fl_pod_me), 응원 왕(actor_fan)도 같음(419). 새 순위나 명단을 만들 때도 이 방식으로.
- 비공개(profiles.private)의 기본값은 회원은 공개, 자동으로 만들어지는 게스트 계정(save_member_start)과 AI 연결 게스트(agent_member_start)는 비공개. 게스트가 구글이나 카카오를 이으면 한 번 묻고(David 12/23, src/live_vis.js, profile_vis_set 422, profiles.vis_at), 닫으면 비공개로 둠. 나 탭 설정의 "내 프로필 공개"로 언제든 바꿈. 닫아 둔 손님 시작(anon_profile)만 공개로 만들어지므로, 다시 열 때 비공개로 맞출 것.
- 새 표에 회원 번호(user_id)가 있으면 `using (true)` 정책을 만들지 말 것. 새 화면에서 남의 정보가 필요하면 필요한 칸만 돌려주는 RPC로.
- 남은 것: topics.created_by, candidates.proposed_by는 아직 회원 번호가 보임(이름과는 이어지지 않음).
- 되돌리기: supabase/migrations/down/413_member_lock.down.sql. 데이터는 바꾸지 않았음.
