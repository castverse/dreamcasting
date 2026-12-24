# 화면은 Cloudflare, GitHub Pages는 예비 (2026-12-24 David: "혹시 모르니까 cloudflare로 옮기자. 이슈 생기면 바로 롤백")

- **상태(12/24): 준비만 됨. 아직 유저는 GitHub Pages를 봄.** 연결을 바꾸면 이 줄을 지움
- 배포 방법은 그대로 `bash tools/deploy.sh`. main에 푸시하면 Cloudflare Worker "castverse"(정적 파일만, 코드 실행 없음)와 GitHub Pages가 각자 같은 커밋을 올림. 유저는 Cloudflare 것을 보고, GitHub Pages는 늘 같은 버전으로 대기
- 연결: castverse.app의 DNS는 예전처럼 GitHub Pages 주소를 가리킨 채 프록시(주황 구름)만 켜고, Worker route `castverse.app/*`가 요청을 먼저 받음. route를 지우면 그 순간 Cloudflare가 GitHub Pages 사본을 대신 보여 줌
- **되돌리기**: Cloudflare 대시보드 → Workers & Pages → castverse → Settings → Domains & Routes → `castverse.app/*` 삭제. DNS를 바꾸지 않으므로 기다릴 것이 없음. 다시 켜려면 같은 자리에서 route 추가(zone castverse.app, `castverse.app/*`)
- route를 wrangler.jsonc에 적지 말 것. 적으면 되돌린 뒤에도 다음 배포가 다시 연결함
- 저장소를 비공개로 바꾸거나 CNAME 파일, GitHub Pages 설정을 지우면 되돌릴 곳이 없어짐. 먼저 David에게 물을 것
- 올리지 않는 폴더는 .assetsignore(docs, design, src, supabase, tools, md 파일). 화면이 불러오는 파일을 이 폴더에 두면 GitHub에서는 열리고 Cloudflare에서는 404
- `/privacy.html` 같은 주소는 `/privacy`로 한 번 넘어간 뒤 열림(?와 # 뒤는 유지). 캐시와 머리말은 _headers: assets/app의 해시 파일만 1년, index.html은 열 때마다 확인
- 매시 감시(uptime.yml)가 공개 화면과 GitHub 사본이 같은지도 봄
- 옮기기 직전 버전은 커밋 ad1a94f(브랜치 claude/project-thread-dzio2i)와 프로젝트 파일 site-backup의 zip
