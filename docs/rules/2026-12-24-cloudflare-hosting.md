# 화면은 Cloudflare, GitHub Pages는 예비 (2026-12-24 David: "혹시 모르니까 cloudflare로 옮기자. 이슈 생기면 바로 롤백")

- **상태: 12/24 03:41 UTC(12/23 저녁 PT)에 castverse.app을 Cloudflare로 바꿈**
- 배포 방법은 그대로 `bash tools/deploy.sh`. main에 푸시하면 Cloudflare Worker "castverse"(정적 파일만, 코드 실행 없음)와 GitHub Pages가 각자 같은 커밋을 올림. 유저는 Cloudflare 것을 보고, GitHub Pages는 늘 같은 버전으로 대기
- 연결: castverse.app의 DNS는 예전처럼 GitHub Pages 주소를 가리킨 채 프록시(주황 구름)만 켜고, Worker route `castverse.app/*`가 요청을 먼저 받음. route를 지우면 그 순간 Cloudflare가 GitHub Pages 사본을 대신 보여 줌
- **되돌리기**: Cloudflare 대시보드 → castverse.app → Workers Routes → `castverse.app/*` 줄의 ⋯ → 삭제. DNS를 바꾸지 않으므로 기다릴 것이 없음. Cloudflare 자체가 문제면 DNS → Records에서 A 네 줄을 DNS only로(몇 분 걸림). 다시 켜려면 같은 자리에서 Add route(`castverse.app/*`, Worker castverse). Workers 화면의 파란 Add Domain은 쓰지 말 것(DNS를 바꿔 되돌리기가 어려워짐)
- route를 wrangler.jsonc에 적지 말 것. 적으면 되돌린 뒤에도 다음 배포가 다시 연결함
- 저장소를 비공개로 바꾸거나 CNAME 파일, GitHub Pages 설정을 지우면 되돌릴 곳이 없어짐. 먼저 David에게 물을 것
- 올리지 않는 폴더는 .assetsignore(docs, design, src, supabase, tools, md 파일). 화면이 불러오는 파일을 이 폴더에 두면 GitHub에서는 열리고 Cloudflare에서는 404
- `/privacy.html` 같은 주소는 `/privacy`로 한 번 넘어간 뒤 열림(?와 # 뒤는 유지). 캐시와 머리말은 _headers: assets/app의 해시 파일만 1년, index.html은 열 때마다 확인
- SSL/TLS 모드는 Full. Full (strict)로 올리지 말 것: 프록시 뒤에서는 GitHub 쪽 인증서 갱신이 막힐 수 있어, 만료되면 되돌렸을 때 화면이 안 열림
- www.castverse.app도 프록시를 켜고 Redirect Rule "Redirect from WWW to root"가 castverse.app으로 보냄(? 뒤도 유지)
- docs, supabase, tools, design, .github, .claude, .gemini, *.md만 바뀐 푸시는 Cloudflare가 빌드하지 않음(Settings > Builds > Build watch paths, 무료 월 3,000분). 화면이 부르는 새 파일은 이 폴더 밖에 둘 것
- 매시 감시(uptime.yml)가 공개 화면과 GitHub 사본이 같은지도 봄
- 옮기기 직전 버전은 커밋 280f2a8(브랜치 claude/project-thread-dzio2i)와 프로젝트 파일 site-backup의 zip. 준비 파일을 넣기 전 버전은 ad1a94f zip
