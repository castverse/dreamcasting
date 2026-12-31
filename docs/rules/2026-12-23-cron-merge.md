# 예약 작업 통폐합 (12/23, David 승인 "추천안대로 모두 진행")

서버에서 켜진 예약 작업을 99개에서 38개로 줄임(묶음 16개, 따로 두는 것 22개). 마이그레이션 438(공통 호출과 묶음), 440(옛 작업 끄기), 443(리뷰에서 고친 것, 서버 기록 이름은 442_cron_isolate).

## 새 예약 작업을 만들 때
- Edge Function은 `select public._cron_call('함수', '{"본문":1}'::jsonb, 시간제한ms)`로만 부름. 접속 값은 이 함수가 ops_secret에서 읽음. **다른 작업의 command에서 접속 값을 꺼내지 말 것**(그 작업을 지우면 조용히 멈춤)
- 먼저 아래 묶음에 조각으로 넣을 수 있는지 볼 것. 같은 일을 여러 번 나눠 부르는 작업을 jobname에 번호를 붙여 늘리지 말고, `_job_slot(시작 시, 분, 간격)`으로 몇 번째 조각인지 정함
- SQL만 도는 단계를 묶을 때는 `_job_try('이름', 'sql')`. 실패해도 다음 단계가 돌고, health_log의 `job:이름`으로 남아 매일 서버 점검 알림에 나옴
- 매시 23분은 촉 정산, 25분(3시간마다)은 자동 확정이 씀. 무거운 작업은 그 분을 피함
- recommend는 동시에 2개까지. YouTube 검색은 하루 100번(watch, scout, offvid와 나눠 씀)

## 묶음 16개 (UTC)
| 작업 | 때 | 대신한 옛 작업 |
|---|---|---|
| dc-m-monthly | 매월 2일 17~20시 | ipsync 6개, igdb 2개, arc-kr 3개, arc-sort 2개 |
| dc-m-cands | 일 17~18시, 19:06에 후보 점검 | recommend-w0~w18, qa-gate-weekly |
| dc-m-buzz | 매일 18시 | buzz-collect 6개, buzz-score |
| dc-m-blurb | 매시 14, 34, 54분, 할 일이 있을 때만 15명씩 | blurb-daily 7개 |
| dc-m-fill | 10분마다, 할 일이 있을 때만 | rolecard, roletype, parody, ad-review, rtype-open |
| dc-m-drafts | 수 04시 | autogen, autogen-bio, ipgen, ipgen-trend, ott10-draft |
| dc-m-cleanup | 매일 20:03 | purge-daily, waitlist-purge, saved-purge, purge-draft-cands (12/31부터 10년 지난 실화 판을 승인 대기로 옮기는 bio_release도) |
| dc-m-onair | 매일 20시 | nowtitles, charts-tvmaze, ipsync-buzz |
| dc-m-netflix | 수목금 03시 | charts-netflix, ott10 |
| dc-m-signals | 하루 4번(01, 07, 13, 19시) | ingest-signals-hourly, ingest-signals-daily |
| dc-m-yt | 매일 19:10, 19:30 | yt-daily 2개 |
| dc-m-pool | 일 16시 | pool-weekly, pool-names-weekly |
| dc-m-fame | 매일 20:23, 20:28 | fl-fame-fetch, fl-fame-collect |
| dc-m-pageviews | 매일 20시 | pageviews 2개 (12/28부터 배우 수상 기록 awards도 20:37에) |
| dc-m-scores | 매일 19:43 | pop-cut-daily, vs-rate |
| dc-m-health | 매일 15:47 | qa-daily, qa-gate, health-daily, 사망일 갱신 |

멈춘 것: ingest-remakes-weekly, books-daily, debate-settle(변론 대결을 다시 켜면 함께 켤 것), taste-vec, fl-spot. CLAUDE.md와 옛 규칙에 나오는 cron 이름은 이 표로 읽음.

## 동작이 달라진 것
- **후보 추천은 투표 중인 후보를 갈지 않음.** 매주 열린 판을 모두 보되 후보가 5명 아래인 배역만 6명까지 채움(recommend `fill:true`, 숨긴 후보는 다시 넣지 않음). 후보를 통째로 다시 뽑으려면 예전처럼 fill 없이 직접 부름
- autogen은 아직 안 나온 작품과 10년 안 실화를 만들기 전에 거름(예전에는 만든 뒤 숨김. 최근 작품은 12/25부터 만듦, 2026-12-25-recent-recast.md)
- charts의 '새 주인지'는 나라별(KR) 기준. metrics는 새 판이면 지난 넷플릭스 기록까지 제목으로 읽음
- 유튜브 촉은 정산 하루 전 뒤에 두 작품의 조회수를 다시 잼(yt_targets가 맨 앞에 둠). 화제성 신호 대상은 signal_targets() 하나가 정함
- 넷플릭스 톱10 파일은 charts만 받고 metrics와 ott10은 nf_top10에서 읽음

## 서버 밖
- Claude 예약: 초안 손질은 주 1회(목 아침 KST), 밤 에이전트는 끔, 사진 얼굴 위치는 그대로
- 서버 응답 감시는 GitHub Actions(.github/workflows/uptime.yml, 15분마다 요청(GitHub가 자주 건너뜀), 실패하면 메일)
- 결정함 브리핑 이슈의 매일 댓글은 멈춤. 그 작업이 함께 하던 risk A/B 이슈의 48시간 뒤 기본안 자동 적용도 멈춤(답이 없으면 기다림). decide.yml의 댓글 명령은 그대로

## 되돌리기
지운 작업은 없음(active=false). 옛 상태는 backup.cron_job_20261223. 모두 되돌리려면 down/440 다음 down/438, 하나만이면 `select cron.alter_job(번호, active := true)`.
