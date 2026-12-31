# 상상 캐스팅 판 (12/30 PT David 요청, 첫 판 허간민)

제작된 적 없는 드라마를 상상하는 판. 등장인물이 실존 인물이라 아래를 지킴.

- topics.tags에 '상상 캐스팅'. cat은 ip2live, src_medium은 비움. 실화(bio)가 아니라서 "실화 10년" 기준을 적용하지 않음(우리 해석, David이 바꿀 수 있음)
- 설명 한 줄(info)과 fact에 제작 소식이 아니고 본인들이 참여하지 않았다고 적음
- 투표 화면과 공유 주소 첫 화면에도 "상상 캐스팅, 본인 참여 없음"을 적음. 새 상상 캐스팅 판은 live_hub.js TP_IMAG에 판 id도 더할 것
- 본인 사진과 영상 화면은 쓰지 않음. 포스터는 글자 그림(brand/hgm-poster.jpg)
- 후보 이유는 배우가 했던 배역으로만. 외모를 닮았다는 말은 쓰지 않음
- work.tmdb_id를 두지 않음(작품 광고 대결과 패러디 카피에 실존 인물이 들어가지 않게)
- 화면에서 팬 광고 자리와 상상 CF 링크를 뺌(src/live_hub.js tpImag, src/live_adbid.js adMountTopic). 서버도 이 태그의 판에는 광고 자리 입찰을 받지 않음(518 _ad_slot_ok)
- 허간민 판은 12/30 PT David 결정으로 실명 공개(마감 1월 15일 0시 KST). 홍보 글 게시는 David이 글마다 승인. 홍보 글에는 그룹 이름만 쓰고 세 사람 이름은 쓰지 않음
- work.vq_at을 2099로 두어 유튜브 영상이 저절로 붙지 않게 함
- 되돌리기 supabase/migrations/down/518_hgm_draft.down.sql
