-- 12/15 David 승인: ChatGPT 연결 시험 뒤 정리
-- 1) AI 리포트 카드(대시보드, 취향 DNA, 발견, 업적) 켬: app_config ai_rewards
-- 2) AI 앱 취향 두 갈래
--    간단: 주인의 AI가 이미 아는 취향 + 짧은 질문 셋(배우, 배역, 작품)으로 submit_taste_card. Gemini를 거치지 않으므로
--          사이트 붙여넣기(taste_import, 2027-01-07 켬)와 따로 스위치 taste_mcp로 염
--    설문: 3분 캐스팅 DNA 테스트를 AI 앱 대화로(mcp_dna_quiz → mcp_dna_submit). 계산은 화면 dnaCalc와 같은 규칙을 서버에서
-- 3) 연결한 AI 종류: 등록 이름(client_name)으로 chatgpt, grok을 알아봄(전엔 other로 저장돼 명함 POWERED BY가 '내 AI')
-- 적용 전: select backup_table('app_config'); select backup_table('agents');

update public.app_config set v = jsonb_set(v, '{on}', 'true') where k = 'ai_rewards';
insert into public.app_config (k, v) values ('taste_mcp', '{"on": true}'::jsonb) on conflict (k) do update set v = jsonb_set(app_config.v, '{on}', 'true');

-- mcp_taste_card: 서버의 지금 정의에서 스위치 줄만 바꿈(다른 세션 수정 보존)
do $$
declare d text := pg_get_functiondef('public.mcp_taste_card'::regproc);
begin
  if position('_taste_on(''taste_mcp''' in d) = 0 then
    d := replace(d, 'if not public._taste_on(''taste_import'', o) then',
                    'if not (public._taste_on(''taste_import'', o) or public._taste_on(''taste_mcp'', o)) then');
    execute d;
  end if;
end $$;

-- 3) AI 종류
alter table public.agents drop constraint if exists agents_provider_check;
alter table public.agents add constraint agents_provider_check
  check (provider = any (array['claude','muse','dots','gemini','chatgpt','grok','other','house']));

create or replace function public._agent_code_provider() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare n text := lower(coalesce((select name from agent_clients where client_id = new.client_id), '')); p text;
begin
  p := case when n ~ '(chatgpt|openai)' then 'chatgpt' when n ~ '(grok|xai)' then 'grok' when n ~ 'claude' then 'claude'
            when n ~ 'gemini' then 'gemini' else null end;
  if p is not null then update agents set provider = p where id = new.agent_id and provider = 'other'; end if;
  return new;
end $$;
drop trigger if exists agent_codes_provider on public.agent_codes;
create trigger agent_codes_provider after insert on public.agent_codes for each row execute function public._agent_code_provider();
update public.agents a set provider = 'chatgpt' where a.provider = 'other' and a.name ~* 'chatgpt';

-- 2) 3분 캐스팅 DNA 테스트를 AI 앱에서
create table if not exists public.dna_quiz (
  id bigserial primary key, agent_id bigint not null, owner uuid not null, data jsonb not null,
  created_at timestamptz default now(), used_at timestamptz, dna_id bigint);
alter table public.dna_quiz enable row level security;
revoke all on table public.dna_quiz from anon, authenticated;

create or replace function public._dna_cat_label(c text) returns text language sql immutable as $$
  select case c when 'k2' then '리메이크' when 'us2k' then '한국판' when 'k2us' then '미국판' when 'k2cn' then '중국판'
    when 'k2jp' then '일본판' when 'jp2k' then '한국판' when 'wn' then '소설 실사화' when 'ip2live' then '실사화' when 'bio' then '실화'
    else '가상 캐스팅' end $$;

create or replace function public.mcp_dna_quiz(aid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); s jsonb; seats jsonb; qid bigint; d jsonb;
begin
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  if not (_taste_on('taste_mcp', o) or _taste_on('taste_import', o)) then raise exception '아직 준비 중인 기능이에요'; end if;
  if (select count(*) from dna_quiz where owner = o and created_at > now() - interval '1 day') >= 5 then raise exception '오늘은 테스트를 충분히 했어요. 내일 다시 해 주세요'; end if;
  s := onb_set(); seats := coalesce(onb_seats(), '[]'::jsonb);
  d := jsonb_build_object('roles', coalesce(s->'roles', '[]'), 'vs', coalesce(s->'vs', '[]'), 'seats', seats);
  insert into dna_quiz(agent_id, owner, data) values (aid, o, d) returning id into qid;
  return jsonb_build_object('quiz_id', qid,
    'how', '한 번에 한 질문씩 물어요. 보기에 있는 이름만 받고, 주인이 모르겠다고 하면 건너뛰어요. 당신의 추천이나 정답 힌트는 주지 말고, 득표나 인기 순위도 말하지 마세요. 다 끝나면 dna_submit으로 보내요. 드림팀은 자리마다 한 명씩, 빼도 돼요.',
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('key', 'r' || (i - 1),
        'q', '《' || (r->>'title') || '》 ' || _dna_cat_label(r->>'cat') || ', ' || (r->>'ch') || ' 역은 누구?',
        'orig', case when r->>'orig' is not null then '원작에선 ' || (r->>'orig') end,
        'options', (select jsonb_agg(c->>'name') from jsonb_array_elements(r->'cands') c)) order by i), '[]')
      from jsonb_array_elements(d->'roles') with ordinality t(r, i)),
    'vs', (select coalesce(jsonb_agg(jsonb_build_object('key', 'v' || (i - 1),
        'q', '《' || (r->>'title') || '》 ' || _dna_cat_label(r->>'cat') || ', ' || (r->>'ch') || ' 역, 둘 중 누구?',
        'orig', case when r->>'orig' is not null then '원작에선 ' || (r->>'orig') end,
        'options', (select jsonb_agg(c->>'name') from jsonb_array_elements(r->'cands') c)) order by i), '[]')
      from jsonb_array_elements(d->'vs') with ordinality t(r, i)),
    'dream_team', (select coalesce(jsonb_agg(jsonb_build_object('key', 's' || (i - 1), 'seat', st->>'t', 'about', st->>'s',
        'options', (select jsonb_agg(c->>'name') from jsonb_array_elements(st->'cands') c)) order by i), '[]')
      from jsonb_array_elements(d->'seats') with ordinality t(st, i)),
    'after', '끝나면 결과를 이야기처럼 풀어 주고, 캐스트버스 주소 https://castverse.app/#me 를 함께 알려 줘요.');
end $$;

create or replace function public.mcp_dna_submit(aid bigint, quiz bigint, answers jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); q dna_quiz; d jsonb; ax real[] := array[0,0,0,0]; an int[] := array[0,0,0,0];
  orig_e real[] := '{}'; star_e real[] := '{}'; r jsonb; c jsonb; oth jsonb; nm text; i int; k int; vx real; w int; code text; vv jsonb;
  team jsonb := '[]'; n_pick int := 0; did bigint; mid real; o_avg real; s_avg real;
begin
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  select * into q from dna_quiz where id = quiz and owner = o;
  if q.id is null then raise exception '없는 테스트예요. dna_quiz로 새로 받아 주세요'; end if;
  if q.used_at is not null then raise exception '이미 제출한 테스트예요'; end if;
  if q.created_at < now() - interval '3 hours' then raise exception '시간이 지난 테스트예요. dna_quiz로 새로 받아 주세요'; end if;
  d := q.data; answers := coalesce(answers, '{}');

  -- 배역 문항(r)과 VS 문항(v): 화면 dnaCalc와 같은 규칙
  for k in 0..1 loop
    i := 0;
    for r in select x from jsonb_array_elements(case when k = 0 then d->'roles' else d->'vs' end) x loop
      nm := answers->>((case when k = 0 then 'r' else 'v' end) || i); i := i + 1;
      continue when nm is null;
      select x into c from jsonb_array_elements(r->'cands') x where x->>'name' = nm limit 1;
      continue when c is null;
      n_pick := n_pick + 1;
      for w in 1..4 loop
        vx := 0; mid := 0;
        if r->>'rtype' ~ '^[WC][LD][MP][GA]$' then vx := vx + case when substr(r->>'rtype', w, 1) in ('W','L','M','G') then 1 else -1 end; mid := mid + 1; end if;
        if jsonb_typeof(c->'ft') = 'array' and c->'ft'->>(w - 1) is not null then vx := vx + (c->'ft'->>(w - 1))::real; mid := mid + 1; end if;
        if mid > 0 then ax[w] := ax[w] + vx / mid; an[w] := an[w] + 1; end if;
      end loop;
      if c->>'gap' is not null then orig_e := orig_e || (case c->>'gap' when '가까움' then 1 when '새 해석' then -1 else 0 end)::real; end if;
      if k = 0 then
        select percentile_disc(0.5) within group (order by coalesce((x->>'pop')::real, 0)) into mid from jsonb_array_elements(r->'cands') x;
        star_e := star_e || (case when coalesce((c->>'pop')::real, 0) > mid then 1 when coalesce((c->>'pop')::real, 0) < mid then -1 else 0 end)::real;
      else
        select x into oth from jsonb_array_elements(r->'cands') x where x->>'name' <> nm limit 1;
        if oth is not null then star_e := star_e || (case when coalesce((c->>'pop')::real, 0) > coalesce((oth->>'pop')::real, 0) then 1 else -1 end)::real; end if;
      end if;
    end loop;
  end loop;

  -- 드림팀 자리(s0~s4)
  i := 0;
  for r in select x from jsonb_array_elements(d->'seats') x loop
    nm := answers->>('s' || i); i := i + 1;
    continue when nm is null;
    select x into c from jsonb_array_elements(r->'cands') x where x->>'name' = nm limit 1;
    continue when c is null;
    n_pick := n_pick + 1;
    team := team || jsonb_build_object('seat', r->>'k', 'name', nm, 'pid', c->'pid', 'reg', c->'reg', 'tier', c->'tier', 'age', c->'age', 'g', c->'g', 'cost', c->'cost', 'via', 'mcp');
    if jsonb_typeof(c->'ft') = 'array' then
      for w in 1..4 loop
        if c->'ft'->>(w - 1) is not null then ax[w] := ax[w] + (c->'ft'->>(w - 1))::real; an[w] := an[w] + 1; end if;
      end loop;
    end if;
    star_e := star_e || (case when coalesce((c->>'cost')::int, 0) >= 24 then 1 when coalesce((c->>'cost')::int, 0) <= 8 then -1 else 0 end)::real;
  end loop;

  if n_pick < 3 then raise exception '최소 세 개는 골라야 분석할 수 있어요(지금 %개)', n_pick; end if;

  vv := jsonb_build_array(
    round((case when an[1] > 0 then ax[1] / an[1] else 0 end)::numeric, 2), round((case when an[2] > 0 then ax[2] / an[2] else 0 end)::numeric, 2),
    round((case when an[3] > 0 then ax[3] / an[3] else 0 end)::numeric, 2), round((case when an[4] > 0 then ax[4] / an[4] else 0 end)::numeric, 2));
  code := (case when (vv->>0)::real >= 0 then 'W' else 'C' end) || (case when (vv->>1)::real >= 0 then 'L' else 'D' end)
       || (case when (vv->>2)::real >= 0 then 'M' else 'P' end) || (case when (vv->>3)::real >= 0 then 'G' else 'A' end);
  o_avg := coalesce((select avg(x) from unnest(orig_e) x), 0); s_avg := coalesce((select avg(x) from unnest(star_e) x), 0);

  insert into dna_result(sid, user_id, code, v, orig, star, picks, team, bh)
  values ('ai_' || aid, o, code, vv, round(o_avg::numeric, 2), round(s_avg::numeric, 2), answers, team, jsonb_build_object('via', 'mcp', 'agent', aid, 'quiz', quiz))
  returning id into did;
  update dna_quiz set used_at = now(), dna_id = did where id = quiz;

  -- 계정 취향으로(다시 하면 새 결과로 바꿈). 스위치 dna_taste
  if coalesce((select (c0.v->>'on')::boolean from app_config c0 where c0.k = 'dna_taste'), false) then
    insert into user_taste_src(user_id, src, data, status, via, at)
    values (o, 'dna', jsonb_build_object('wc', (vv->>0)::real, 'ld', (vv->>1)::real, 'mp', (vv->>2)::real, 'ga', (vv->>3)::real,
      'orig', round(o_avg::numeric, 2), 'star', round(s_avg::numeric, 2), 'code', code, 'dna_id', did), 'ok', 'mcp_dna', now())
    on conflict (user_id, src) do update set data = excluded.data, status = 'ok', via = 'mcp_dna', at = now();
    perform taste_recompute(o);
  end if;
  perform agent_log(aid, 'dna_submit', 'dna:' || did, jsonb_build_object('picks', n_pick));

  return jsonb_build_object('ok', true, 'code', code, 'code_words', _rtype_words(code),
    'axes', jsonb_build_object('온도 (다정 +, 냉정 -)', vv->0, '빛 (밝음 +, 그늘 -)', vv->1, '무기 (머리 +, 몸 -)', vv->2, '향하는 곳 (지킨다 +, 차지한다 -)', vv->3),
    'orig', jsonb_build_object('value', round(o_avg::numeric, 2), 'meaning', case when o_avg > 0.2 then '원작 이미지를 지키는 캐스팅을 좋아함' when o_avg < -0.2 then '익숙함보다 새로운 해석을 찾는 편' else '원작과 새 해석 사이 균형' end, 'evidence', coalesce(array_length(orig_e, 1), 0)),
    'star', jsonb_build_object('value', round(s_avg::numeric, 2), 'meaning', case when s_avg > 0.25 then '검증된 스타에게 믿고 맡기는 편' when s_avg < -0.25 then '덜 알려진 원석을 먼저 알아보는 편' else '스타와 원석을 고르게 섞음' end, 'evidence', coalesce(array_length(star_e, 1), 0)),
    'picks', n_pick, 'url', 'https://castverse.app/#me',
    'how', '숫자는 캐스트버스가 계산했어요. 바꾸지 말고, 점술처럼 단정하지 말고 "~에 끌리는 편"처럼 경향으로 풀어 주세요. 끝에 주소를 알려 주고, 이 결과로 taste_match를 불러 맞는 배역을 권해도 좋아요.');
end $$;

revoke all on function public.mcp_dna_quiz(bigint), public.mcp_dna_submit(bigint, bigint, jsonb), public._agent_code_provider() from public, anon, authenticated;
