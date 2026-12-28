# 데스크탑 결과 화면 광고, 보인 광고만 노출로 세기 (12/28 David "추천안대로")

- 데스크탑에서는 배역을 다 고른 작품 화면(live_desk.js dtWork, `#dtM.v-work`)이 휴대폰 결과 화면을 덮어 결과 광고가 나오지 않았음. 이제 그 화면 왼쪽 글 묶음(`.dt-wt`) 맨 아래에 붙임(src/live_adbid.js adMountDesk, `.adslot.dt-ad`)
- 붙는 때는 "다음 작품 고르기"(`[data-dt="wnext"]`)가 있을 때, 곧 다 골랐을 때만. 고르는 중인 화면에는 없음. 내 광고판에서 광고를 눌러 보러 왔을 때(AD.pv)만 덜 고른 작품에도 보여 줌
- 노출 수(ad_hit)와 ad_view는 띠가 반 넘게 화면에 들어오고 다른 화면에 덮이지 않았을 때 한 번(adWatch, adSeen). 전에는 광고를 받기만 해도 세어서, 작품 페이지를 열지 않은 사람도 노출로 들어갔음
- `.dt-wt`나 `wnext`를 바꾸면 adMountDesk도, 광고 자리를 옮기면 adSee도 함께 고칠 것
