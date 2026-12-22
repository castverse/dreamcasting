# 직전 배포 파일 남기기 (2026-12-22)

- index.html은 브라우저와 CDN에 최대 10분 캐시됨. 옛 index.html이 부르는 assets/app 파일을 배포 때 바로 지우면 그동안 들어온 사람은 스타일 없이 글자만 보임
- tools/build.py가 최근 index.html 12개 버전(KEEP_OLD)이 부르는 파일을 남기고, 지워졌으면 git 기록에서 되살림. 그보다 오래된 것은 지움
- assets/app에 파일이 여러 벌 있는 것이 정상. 손으로 지우지 말 것. 지금 쓰는 파일은 index.html이 부르는 것
- 원격 main과 합치는 중에 빌드해도 main 쪽 파일이 남도록 HEAD, MERGE_HEAD, origin/main 기록을 모두 봄(같은 날, 합치기 뒤 직전 파일 4개가 빠진 일)
