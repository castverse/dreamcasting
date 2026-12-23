# 공개 예정작을 작품 도감에 (2026-12-23 David)

"2027년 편성이 완료되었거나 개봉을 예고한 작품도 반영해줘." 작품 도감(아카이브 > 작품)의 연도가 내년까지 이어지고, 아직 공개 전인 작품은 공개일을 함께 보여 준다.

- 넣는 기준: 방송사, OTT, 배급사가 시기를 발표한 작품. 편성이 취소되거나 미정으로 바뀐 작품(12/23 기준 승산 있습니다, 연애의 재발견)과 추측 날짜는 넣지 않음. 새 시즌은 넣지 않음(시리즈는 첫 방영 연도에 이미 있음). 예능, 공연, 다큐, 키즈, 성인물 제외
- 표 arc_soon: day, plat0, land는 Edge Function soon이 TMDB에서 채우고, hday(날짜), htxt("상반기", "2월"), hplat(방송사), htitle(제목)은 사람이 발표를 보고 적는 값(hand true, src에 근거). 날짜는 TMDB의 확정 날짜가 먼저. 1월 1일과 12월 31일은 "그해 안"으로 보고 날짜로 쓰지 않음
- 도감에 나오는 조건은 뷰 _arc_work_v 하나(arc_works, arc_year_counts, _arc_meta_calc가 함께 씀). 올해까지는 포스터가 있는 작품, 내년은 arc_soon에 있는 작품만. 빼려면 arc_soon.hide = true(지우지 않음), 찾기에서도 빼려면 ip_work.poster를 비움. 이미 넣은 작품이 취소되거나 미뤄지면 자동으로 빠지지 않으니 hide로. 12월 31일이나 1월 1일에 정말 공개되는 작품은 hday를 적을 것
- 순서: 공개된 작품이 전과 같이 먼저, 그 뒤에 공개 예정작이 날짜순. 처음 열 때는 내년이 아니라 올해
- 포스터가 없는 작품은 제목과 주연을 적은 글자 표지(live_wcover.js wcNp). 포스터가 TMDB에 올라오면 자동으로 바뀜
- 공개 전에는 별점을 받지 않음(화면 wpSoon, 서버 rate_work). 해가 바뀌어도 공개일로 판단. 배우 도감의 "최근 작품"과 대표작에도 공개 전 작품은 쓰지 않음
- 매주 목요일 05:11 UTC에 dc-arc-soon이 새 작품을 찾고 날짜, 포스터, 출연진을 새로 받음. 공개된 한국 작품은 grp에 kr_arc가 붙어 배우 잇기 대상이 됨
- 손으로 더하기: soon {find:[["tv","제목"]]}로 TMDB 번호를 찾고 arc_soon에 hand 줄을 넣은 뒤 soon {run:true, dry:false}, select arc_meta_refresh()
- 되돌리기 supabase/migrations/down/439_arc_soon.down.sql
