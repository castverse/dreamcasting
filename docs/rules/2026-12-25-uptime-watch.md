# 서버 응답 감시는 Cloudflare Worker castverse-watch (2026-12-25 David 결정)

- 왜: GitHub Actions(uptime.yml)는 15분마다 돌라고 해도 하루 네 번, 길면 7시간 넘게 비었음
- 코드와 설정: tools/watch/(worker.js, wrangler.jsonc). 10분마다 사이트 화면(첫 화면과 스크립트 파일), 데이터 서버, AI 연결 서버를 열어 보고 30초 뒤 다시 봐도 안 되면 castverse.app@gmail.com으로 메일. 계속 멈춰 있으면 3시간마다, 살아나면 한 번. 메일이 실패하면 다음 확인 때 다시 보냄
- 화면 Worker "castverse"와 따로 돎. main에 푸시하면 Cloudflare가 이 폴더만 다시 올림(Root directory `tools/watch`)
- 요금: Workers 무료 범위(예약 5개까지, 확인된 주소로 보내는 메일 무료)
- 받는 주소를 바꾸려면 Cloudflare Email Routing의 Destination addresses에서 먼저 확인받은 뒤 wrangler.jsonc 두 곳(destination_address, MAIL_TO)을 고침
- 잠깐 끄기: Cloudflare → Workers → castverse-watch → Settings → Trigger Events에서 Cron 삭제(다음 배포 때 다시 켜짐). 아주 끄려면 wrangler.jsonc의 crons를 빈 목록으로
- uptime.yml은 예비로 두고, GitHub Pages 예비 사본이 공개 화면과 같은지 보는 일을 계속 맡음
- 시험: 이 폴더를 임시 폴더로 복사해 `npx wrangler dev --test-scheduled --var SITE:... --var API:... --var RETRY_MS:200`으로 가짜 서버를 멈췄다 살려 봄(메일은 실제로 나가지 않고 파일로 남음)
