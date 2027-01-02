# 옛 화면이 먼저 보이지 않게 (12/31 David)

David 신고: 사이트를 열면 과거 디자인이 잠깐 보였다가 새 디자인으로 바뀜. 성능이 떨어지고 계산을 더 쓰는 것 같음.

## 원인
- 새 화면 대부분은 옛 본문을 그린 뒤 0.3~0.9초마다 도는 타이머가 그 위에 덮는 구조. 타이머가 돌 때까지 옛 화면이 보이고, 두 번 그림
- 덮개(#bootCv)는 옛 카드 모양이었고, 걷는 조건이 옛 덱의 요소를 기다려 새 화면이 다 된 뒤에도 7초 상한까지 남아 있었음
- 가만히 있을 때도 타이머들이 같은 값을 계속 다시 써서 문서 전체 감시자(MutationObserver) 30여 개가 함께 깨어남

## 규칙
- 옛 본문 위에 새 층을 얹는 화면을 만들면 타이머만 믿지 말고 src/live_noflash.js처럼 본문이 붙는 순간(MutationObserver, 그리는 함수 감싸기) 바로 얹음. 타이머는 늦게 온 내용을 맞추는 일만
- 덮개는 src/head_boot.html(글자 없는 사선 두 면). 앱 스타일보다 먼저 보이게 index.html의 body 맨 앞에 두고, 글꼴과 앱 스타일 링크는 그 뒤(tools/build.py). 걷는 조건은 bootOk 한 곳. 새 첫 화면을 만들면 bootOk가 그 화면을 알아보는지 확인
- 코드로 넣는 style은 document.head가 아니라 document.body 끝에 붙임. 앱 스타일이 body에 있어 head에 붙이면 같은 세기의 규칙에서 앱 스타일이 이김(구글 로그인 버튼 글자가 어두워졌던 문제)
- 타이머 안에서 글자, class, style은 값이 달라졌을 때만 씀. class는 live_noflash.js가 바뀌지 않는 쓰기를 걸러 주지만 textContent, innerHTML, style은 직접 비교
- 같은 자리를 두 함수가 번갈아 쓰지 않음. 뒤로 칩(#cvBack)의 글자와 보임은 rtCrumb(live_root.js) 한 곳, 이야기 탭의 foTick은 tk2Tick 한 곳
- HashChangeEvent를 직접 만들 때는 oldURL, newURL을 넣음(빈 값이면 다른 처리에서 Invalid URL)

## 확인하는 법
- 화면 녹화로 첫 장면들을 봄: 처음 온 게스트, 다시 온 게스트, 배우, 판, 작품, 나, 내 최애를 휴대폰과 데스크탑에서
