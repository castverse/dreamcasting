# 드림캐스팅 광장 작업 규칙

- 공개 주소: https://pdavid97.github.io/dreamcasting/ (GitHub Pages, main 브랜치 루트)
- 배포: `bash tools/deploy.sh "메시지"` 로 커밋, 푸시, 공개 주소 반영까지 확인
- 사이트는 index.html 한 파일(supabase-js만 CDN으로 로드). 원본 조각은 src/(live_body.html, live_ext.js, live_extra.css, live_ext.css)이고 index.html은 이 조각을 합쳐 만든 결과물
- 백엔드: Supabase 테이블과 RPC는 supabase/migrations, Edge Function은 supabase/functions(tmdb, chem, meta, poster, go, metrics). 쓰기는 모두 RPC로만
- 바깥 링크는 반드시 Edge Function go를 거쳐 클릭을 기록(광고 상품 근거 데이터)
- 비밀값: TMDB_TOKEN(필수), FAL_KEY(AI 포스터, 선택). 키를 채팅에 받지 않음
- 이미지: Supabase 프로젝트 dreamcasting(dnzcvbidppzaogtmwamc)의 Edge Function tmdb가 TMDB를 중계. 키는 비밀값 TMDB_TOKEN에만 있음. 결과는 tmdb_cache 테이블에 30일 캐시. 페이지 하단의 TMDB 출처 문구는 지우지 말 것
- 실존 배우 얼굴을 합성한 이미지는 만들지 않음. 포스터는 실루엣과 크레딧 방식 유지
- 팬 콘텐츠(11/30 결정): 우리가 실존 배우 얼굴 이미지를 생성하지 않음. 유저가 직접 만든 팬아트 업로드와 SNS 글 링크 붙이기는 허용하되, "실제 캐스팅 아님" 표시, AI 표시, 신고 숨김(AI 2건, 그 외 3건), 배우 측 요청 시 일괄 숨김(likeness_optout_set)을 유지. SNS 링크 미리보기(글쓴이, 글 요약, 썸네일)는 Edge Function linkmeta가 공개 og 태그에서 읽고, 썸네일은 우리 서버에 저장하지 않고 원래 SNS 주소에서 바로 불러옴
- 화면 문구와 문서에 em dash와 가운뎃점을 쓰지 않음
- 배우와 작품 이미지는 항상 크고 고화질로(12/1 결정). 작은 원형 썸네일로 배우를 목록 속 한 줄로 만들지 말고, 사진 카드(세로 3:4, 1위나 대표는 더 크게)와 큰 포스터로 애착이 생기게 보여줌. TMDB 이미지는 화면 크기에 맞춰 h632/w500/w342 이상(w92, w154 금지). 외부 공유 카드(캔버스 1080x1350)는 지금처럼 사진 없는 글자 카드 원칙 유지
- 사진 연출(12/2 결정, 시안 "드림캐스팅 사진과 포스터 연출 시안"): src/live_photo.js가 모든 TMDB 사진을 맡음. 배우 사진은 img_face(얼굴 위치)로 눈높이 40%에 맞춰 자르고 이목구비 전체가 칸 안에, 동그란 사람 사진 칸은 3:4로, 표시 크기 x 기기 배율보다 작은 TMDB 크기는 쓰지 않음, 사진 아래색을 --tc로 넘겨 카드 바탕(.pf-card)에 이어 칠함. 칸 비율로 얼굴 위치를 바꾸려면 CSS 변수 --fx, --fy(앵커), --fs(얼굴 크기 비율). 포스터 없는 판은 c2GenPoster 글자 포스터. 새 배우 사진 얼굴 위치는 tools/face_batch.py로 검출해 face_put으로 넣음(토큰은 ops_secret에만)
- 디자인은 모바일이 기본. 데스크탑도 가운데 앱 폭(src/live_app.css의 --appw)으로 같은 화면을 보여줌. tools/build.py가 480px 이상 max-width 규칙은 항상 적용하고 min-width(데스크탑 전용) 규칙은 빼므로, 새 CSS는 모바일 기준으로만 작성

## 여러 작업 세션이 함께 작업할 때 (12/1 결정)
- 배포는 항상 `bash tools/deploy.sh`로만. 스크립트가 원격 최신 코드를 받아 내 커밋을 그 위로 얹고, index.html을 src 조각으로 다시 빌드하고, 문법 검사를 통과해야 푸시함. "충돌"로 멈추면 그 원본 파일을 최신 원격과 손으로 합친 뒤 다시 배포
- index.html은 직접 고치지 않음(결과물이라 다시 빌드하면 덮어씀). 고칠 것은 src 조각에서
- 작업 시작 전 `git fetch origin main` 후 `git log HEAD..FETCH_HEAD`로 다른 세션이 올린 것을 먼저 확인하고 받아 둠
- 기존 서버 함수를 고칠 때는 저장소 파일이 아니라 서버에 지금 들어 있는 정의(`select pg_get_functiondef('public.함수이름'::regproc)`)를 읽어 그것을 기준으로 고침. 서버는 마지막에 반영한 쪽만 남기므로, 옛 파일 기준으로 고치면 다른 세션의 수정이 조용히 사라짐
- 마이그레이션 번호는 반영 직전에 `git fetch` 후 저장소의 마지막 번호 다음으로 정함. 서버에 반영한 마이그레이션은 같은 커밋에 파일로도 남김
- 색 역할(12/3 결정, 시안 "누르는 색과 보는 색"): 라임 --cta는 누를 수 있는 것만(주 버튼 바탕, 고른 탭, 내 선택, 진행 중 막대), 크림 --info는 핵심 정보(큰 숫자, 순위, 결과 막대, 제목 강조), 핑크 --up은 변화(오름, 마감 임박), 골드 --tier는 등급과 수상. 정보에 라임 글자를 쓰지 않음
- 배우 사진 보정(12/3): live_photo.js가 화면에서만 노출, 채도, 얼굴 중심 비네트를 맞춤(포스터와 팬 이미지는 제외, localStorage dc_nograde로 끔)
- 배우 탭(12/3): 머리와 검색, 내 최애, 화력 모듈(레이스, 이번 주, 시세 10위), 발견 줄, 오늘의 배우 분석 카드 순서(src/live_acx.js). 한 배우의 배역 유형 분석은 배우 페이지 "연기 결" 칸
- 촉 목록(12/3): 카드 한 장씩 넘기기(다음 촉 버튼, 옆으로 밀기), "목록으로 보기"로 예전 목록
