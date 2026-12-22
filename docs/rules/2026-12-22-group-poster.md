# 작품 사진은 출연자가 많이 나오는 공식 포스터 먼저 (2026-12-22 David)

배우와 배역 사진은 한 사람 사진이므로, 작품 사진은 가급적 출연자가 모두 나오는 공식 포스터로 보여 주어 대비를 줌.

- 고르는 순서: 출연자가 가장 많은 포스터, 두 명 이상 나온 포스터, 없으면 지금 포스터(TMDB 기본) 그대로. 사람 수가 같으면 한국어 제목 > 원작 언어 > 영어 > 글자 없는 것. 애니메이션은 건너뜀. 외국 작품은 지금 포스터가 대개 한국어 제목이라 두 명(이미 두 명 이상이면 세 명) 넘게 늘 때만 바꿈
- 고르는 도구: `tools/poster_pick.py`. 얼굴 수만 셈(누구인지는 알아보지 않음). 그림체 포스터, 다음 시즌 포스터처럼 기계가 못 거르는 것은 사람이 보고 `poster_pick.src = 'manual'`로 고정. manual 줄은 자동으로 덮지 않음
- 값은 표 `poster_pick`(key `tv:123`, path, cur = 처음 포스터). 스위치 `app_config poster_pick`(껐다 켠 뒤에는 `_poster_apply`로 다시 맞춤). 바꾸기 전 값은 `poster_pick_old`. topics.work, ip_work, now_titles, ott_top10, film_type, tmdb_cache(`k:`)에 새 포스터가 들어오면 트리거 `poster_pick_t`가 고른 포스터로 바꾸므로, 작품을 넣는 쪽은 따로 할 일이 없음
- 포스터를 응답에 싣는 Edge Function(tmdb, wdetail, wsearch, meta)은 `_shared/poster.ts`의 posterPicks로 같은 값을 씀. 새 함수가 TMDB poster_path를 화면에 보내면 이것을 쓸 것. DB 함수는 `poster_paths(keys)`
- 고른 작품은 여러 포스터 전환(live_pdeck.js)에서 뺌. 한 사람 포스터로 넘어가면 대비가 사라지기 때문
- 새 작품은 예약 작업 "Castverse 배우 사진 얼굴 위치 채우기"가 날마다 이어서 고름
- 한 작품만 바꾸기: `insert into poster_pick(key,path,cur,src) values (...,'manual') on conflict (key) do update set path=excluded.path, src='manual'; select _poster_apply(array['tv:123'])`. 원래대로는 path에 cur 값을 넣음
- 되돌리기: supabase/migrations/down/384_poster_pick.down.sql
- 12/22 첫 반영: 6,058편을 보고 1,527편을 바꿈. 바뀐 것은 모두 눈으로 확인했고, 다음 시즌 포스터나 그림 포스터라 뺀 작품은 manual로 고정(278편)
