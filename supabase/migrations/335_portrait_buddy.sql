-- 12/15 David 승인(C, 스위치 켠 채): 유저가 저장한 'AI가 본 내 취향' 글을 캐스티(짝꿍) 추천 근거에 참고
-- _buddy_learn(p_owner).notes 끝에 '유저의 AI 앱이 본 취향(유저가 맞다고 저장, 참고): ...' 한 줄(800자)을 붙임. buddy 함수는 notes를 이미 추천, 새 후보, 취향 문장 프롬프트에 씀
-- 스위치 app_config taste_portrait_buddy. 서버 반영은 지금 정의에서 해당 줄만 바꾸는 방식(본문은 pg_get_functiondef('public._buddy_learn'::regproc))
insert into app_config(k, v) values ('taste_portrait_buddy', '{"on": true}') on conflict (k) do update set v = jsonb_set(app_config.v, '{on}', 'true');
