# 게스트 표는 말없이 사라지지 않게, 리그는 그래프를 기다리지 않게 (2026-12-23 David 승인)

6개월 봇 시험에서 찾은 두 가지. 화면은 src/live_keep.js, src/live_keep.css(flushPending과 flLoad를 덮어씀), 서버는 445.

- 게스트 표를 계정으로 옮길 때(flushPending)는 한 표씩 서버 답을 보고 기기 기록(dcPending1)에서 지움. 먼저 비우지 않음
  - 투표가 끝나 못 넣은 표: 탭바 위 안내 카드(#kpNote)에 작품, 배역, 내 픽과 이유. 닫을 때까지 둠
  - 이미 고른 배역: 먼저 고른 표를 그대로 두고 지움
  - 연결 문제나 하루 상한: 기기에 남겨 다음에 다시
- 서버가 이유를 적어 거절하면 오류 코드가 P0001. 문구에 "이미 투표", "하루", "로그인"이 있는지로 나누므로 cast_vote, add_candidate의 오류 문구를 바꾸면 kpWhy도 함께 볼 것
- 오류를 빈 catch로 삼키는 곳에서 유저의 선택을 잃지 않는지 볼 것
- 리그 첫 화면은 fl_me, fl_board, fl_pod_me만 기다림. 점수 흐름(fl_trend)은 도착하면 별 가운데 칸(.fl-mid)만 바꿈
- fl_trend는 라운드 기록을 한 번에 모아 셈. 점수 기준(표 2, 대결 1, 새 팬 5)을 바꾸면 fl_pp, fl_scores, fl_trend 셋을 함께 고칠 것
- 그래프의 전체 평균과 teams는 순위에 드는 팀(지금 배우 5명을 채운 팀, 테스트 제외)만으로 계산. 내 팀은 5명이 안 돼도 내 선은 나옴. fl_rank의 순위 기준을 바꾸면 함께 고칠 것
- 되돌리기: live_keep.js와 live_keep.css 첫 줄을 @load off로, 서버는 supabase/migrations/down/445_fl_trend_fast.down.sql
