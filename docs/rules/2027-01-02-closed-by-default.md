# 새 함수는 닫힌 채로 시작 (2027-01-01 PT David 승인, 532)

- postgres가 새로 만드는 함수는 이제 **아무에게도 열려 있지 않음**(service_role만 부를 수 있음). 이미 있던 함수는 그대로
- 화면이 부르는 함수는 같은 마이그레이션에 `grant execute on function public.이름(인자) to anon, authenticated;`. 로그인한 사람만이면 authenticated만. 서버 안에서만 쓰면 `revoke execute on function ... from public, anon, authenticated;`를 적어 뜻을 남김
- `create or replace`는 권한이 그대로 남음. **drop 뒤 다시 만들거나 인자를 바꾸면** 새 함수라 닫힘. grant를 다시 적을 것
- RLS 정책, security invoker 함수, 보기(view)가 부르는 도우미 함수도 부르는 사람에게 권한이 있어야 함. 트리거 함수는 필요 없음
- 화면에서 "permission denied for function"(42501)이 보이면 grant를 빠뜨린 것
- 새 시퀀스도 같음. 확장(extension)을 새로 설치하면 그 함수의 권한도 볼 것
- 검사: `python3 tools/grant_check.py`(pr_check 8번은 실패, deploy.sh는 알림만)

## 사진 도구 함수
- tools/face_batch.py, color_photo.py, poster_face.py, poster_pick.py가 부르는 함수는 `_face_ok(tok)`로 확인. 열쇠(ops_secret face_tok)는 매일 정리(dc-m-cleanup, 20:03 UTC)에서 바뀌고 바로 전 것까지 받음. 쓸 때마다 새로 읽고 어디에도 적어 두지 않음
- 바로 바꾸려면 `delete from ops_secret where k = 'face_tok_at'; select _face_tok_roll();`을 두 번 이어서 실행(바로 전 것까지 막힘)

## 바깥 링크 클릭
- Edge Function go는 `click_log`로 적음. 상한은 edge_limit의 go 줄. 넘으면 적지 않을 뿐 이동은 그대로
- out_clicks.odd: bot(자동 프로그램), dup(같은 사람이 10분 안에 같은 링크), many(한 사람이 하루 60번 넘게). **클릭을 세는 곳은 `odd is null and test_tag is null`로 거를 것**(admin_traffic, ops_bi, mart.watch_intent)
- 되돌리기: supabase/migrations/down/532_closed_by_default.down.sql
