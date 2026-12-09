# Castverse 코드 리뷰 기준 (Gemini Code Assist)

리뷰 댓글은 한국어로 씁니다. 저장소 전체 규칙은 CLAUDE.md, 요약은 AGENTS.md에 있습니다. 아래 항목 위반은 High 이상으로 표시해 주세요.

## 구조
- index.html은 tools/build.py가 src/ 조각을 합쳐 만드는 결과물. index.html만 고치고 src/를 고치지 않은 PR은 High
- 데이터 쓰기는 모두 Supabase RPC로만. 클라이언트에서 테이블에 직접 insert, update, delete 하면 High
- 바깥 링크는 Edge Function go를 거쳐야 함(클릭 기록). 직접 외부 주소로 가는 a 태그나 window.open은 Medium
- 새 Edge Function은 ORIGINS에 castverse.app 포함
- 마이그레이션 번호는 저장소 마지막 번호 다음. 서버에 반영한 마이그레이션은 파일로도 남아 있어야 함
- 기존 서버 함수를 고친 마이그레이션은 서버 현재 정의를 기준으로 했는지 PR 설명에 적혀 있어야 함

## 데이터와 안전
- 비밀값(키, 토큰)이 코드, 로그, 화면에 나오면 Critical
- 무인 작업(cron, 예약 작업)에서 행을 실제로 지우는 delete는 High. 숨김(in_set=false 등)으로 처리하고 삭제는 승인받은 정리 함수로만
- 테스트 계정(test_tag 'qa', 'anon')이 판매용 집계(schema mart)에 섞이면 High
- AI가 한 행동은 항상 사람 행동과 구분(src 'ai', agent_id)되고 주인 유저가 기록되어야 함

## 배우와 콘텐츠 원칙
- 유저에게 배우 나이나 출생연도를 보여 주면 High
- 실존 배우 얼굴을 합성하거나 생성하는 이미지 기능은 Critical
- 외부 공유 카드에 두 배우 비교, 득표 경쟁, 대결 예측이 들어가면 High
- TMDB 이미지 크기 w92, w154 사용은 Medium. 하단 TMDB 출처 문구 삭제는 High
- 작고한 배우, blocked 배우가 후보로 들어가는 경로는 High

## 화면 문구
- em dash(—)와 가운뎃점(·) 사용은 Medium
- "광장"이라는 말 사용은 Medium. 앱 이름은 캐스트버스(CASTVERSE)
- 이름 표기: 한국 작품 "도민준 (Do Min-joon)", 영어 작품 "Rachel Green (레이철)", 중화권 "刘昊然 (류하오란)"
- 새 CSS는 모바일 기준. min-width(데스크탑 전용) 규칙은 빌드에서 빠짐

## 리뷰하지 않아도 되는 것
- index.html 안의 변경(빌드 결과물). src/ 쪽 변경만 보면 됨
- docs/ 문서의 문체
