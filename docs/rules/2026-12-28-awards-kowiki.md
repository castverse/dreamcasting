# 배우 수상 기록은 한국어 위키백과에서 (12/28 David: 이순재 배우 수상 기록이 비어 있었음)

- 예전에는 Wikidata(P166)와 수상 보도만 봤는데, Wikidata에는 한국 배우의 상이 거의 없음(확인한 126명 중 114명이 0건)
- 이제 Edge Function awards가 한국어 위키백과 "수상" 절과 "수상 및 후보 목록" 문서를 읽어 award_hist(src 'kowiki')에 넣고, honors가 합쳐서 돌려줌. 화면은 honors만 부름
- 규칙으로만 읽고 AI를 쓰지 않음. 후보 지명, 음악 방송 1위, 시상식 이름이 없는 줄은 넣지 않음(supabase/functions/awards/parse.ts)
- 문서는 Wikidata의 TMDB 번호로 잇고, 없으면 이름, 태어난 해, 배우 분류가 모두 맞을 때만(동명이인 방지)
- 한국 배우(people.region kr)만. 외국 배우는 Wikidata가 충분함. 같은 해 같은 시상식이 겹치면 위키백과 줄을 남김(honors의 mergeKo)
- 갱신: dc-m-pageviews 20:37 UTC에 200명씩, 25일 지난 사람만. 한 명 바로 다시 읽기 `select _cron_call('awards','{"ids":[사람 번호]}'::jsonb)`, 저장 없이 보기는 "dry":true
- 위키백과는 짧은 시간에 여러 번 부르면 429로 막음. 한 번에 500명까지, 앞 묶음이 끝난 뒤에
- 두 함수 모두 저장소 고정 커밋을 불러오는 작은 index.ts로 배포(honors는 verify_jwt 켬, awards는 끄고 opsDeny)
- 화면: 세상을 떠난 배우와 넓은 화면의 배우 페이지에서 발자취("알고 계셨나요") 칸은 옆으로 흐르지 않고 위에서 아래로(src/live_mem.css 맨 아래)
- 되돌리기: honors에서 kowiki()가 빈 목록을 돌려주게 하면 예전과 같음. 예약은 down/487
