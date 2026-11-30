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
- 디자인은 모바일이 기본. 데스크탑도 가운데 앱 폭(src/live_app.css의 --appw)으로 같은 화면을 보여줌. tools/build.py가 480px 이상 max-width 규칙은 항상 적용하고 min-width(데스크탑 전용) 규칙은 빼므로, 새 CSS는 모바일 기준으로만 작성
