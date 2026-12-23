# 리그 순위 미리 계산해 두기 (2026-12-23 David 승인, 448)

팀이 많아져도 리그 화면이 바로 열리게. 점수 규칙은 그대로.

- 순위를 화면에 보여 줄 때는 `_fl_rank_get(라운드)`. 지금 배우 5명을 채운 팀이 60개(app_config fl_snap.min) 이상이면 10분마다(예약 작업 dc-fl-snap. 시간 초과가 나면 묶음 전체가 취소되므로 dc-m-fill에 넣지 않음) 저장한 값(표 fl_snap)을, 아니면 바로 계산한 `fl_rank`를 돌려줌. 저장값이 30분 넘게 낡으면 스스로 바로 계산으로 돌아감
- **정산과 보상(fl_settle)은 항상 `fl_rank`.** 저장값으로 상을 주지 말 것
- 내 점수, 내 배우 점수, 내 점수 선은 언제나 바로 계산. 순위표에서도 내 줄은 지금 점수로 바꿔 넣고 자리를 비운 팀은 뺌. 저장값에서 오는 것은 다른 팀의 점수, 순위, 팀 수, 평균선이라 최대 10분 늦을 수 있음
- 배우 여럿의 점수를 셀 때 fl_pp를 줄마다 부르지 말고 `_fl_pts_many`로 한 번에
- 가산점 규칙(주목 카드, 장기 보유, 원석, 소식)을 바꾸면 `fl_extra`와 `_fl_extras`를 함께 고칠 것. 점수 기준은 fl_parts, fl_scores, `_fl_pts_many`, `_fl_trend` 넷
- 끄기: `update app_config set v = v || '{"on":false}' where k = 'fl_snap'`. 전부 되돌리기: supabase/migrations/down/448_fl_snapshot.down.sql
