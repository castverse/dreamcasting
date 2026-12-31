-- 519 SNS 주간 편성표, 유행어 목록, 기념일, 근거 두 곳 검사 (2026-12-30 PT David 승인, docs/rules/2026-12-31-sns-plan.md)
create table if not exists public.sns_plan(
  day date primary key,            -- 태평양 시간 저녁 기준 날짜
  kind text not null check (kind in ('tagline','data','trend','play','day','news','rest')),
  title text not null default '', posts bigint[] not null default '{}', topic_id text, why text, status text not null default 'planned' check (status in ('planned','released','skipped')),
  updated_at timestamptz not null default now());
create table if not exists public.sns_meme(id bigint generated always as identity primary key, t text not null unique, how text not null, until date not null, url text, off boolean not null default false, created_at timestamptz not null default now());
create table if not exists public.sns_day(
  id bigint generated always as identity primary key, kind text not null check (kind in ('role','work','award','release','actor')),
  md text not null check (md ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$'), y int, title text not null, tmdb text, pid bigint, note text, sources jsonb not null default '[]', once boolean not null default false, off boolean not null default false,
  created_at timestamptz not null default now(), unique (kind, title, md));
alter table public.sns_plan enable row level security; alter table public.sns_meme enable row level security; alter table public.sns_day enable row level security;
revoke all on public.sns_plan, public.sns_meme, public.sns_day from public, anon, authenticated;
grant all on public.sns_plan, public.sns_meme, public.sns_day to service_role;

insert into public.sns_meme(t, how, until) values
 ('난 여기서? 이런 선택을 해버려', '배역의 황당한 선택을 한 줄로. 예: 영어는 어깨너머로 배웠고 본업은 소매치기 / 난 여기서? 통역생이 되어버려', '2027-01-15'),
 ('OOO을 좋아하세요...', '작품 속 불편하거나 이상한 상황을 넣고 말끝을 흐리기. 예: 부부 동반 여행을 좋아하세요...', '2027-01-31'),
 ('역시 난 비주류야 킥킥', '모두가 고를 답을 나만 안 고르는 상황에', '2027-01-31'),
 ('어차피 오늘 울려고 했음', '슬픈 결말이나 종영 소식에', '2027-01-15') on conflict (t) do nothing;

/* 서로 다른 사이트 수 */
create or replace function public._sns_src_n(p jsonb) returns int language sql immutable set search_path to 'public' as $$
  select count(distinct regexp_replace(lower((regexp_match(u, '^https?://([^/?#]+)'))[1]), '^(www|m|news|n|entertain|en|ko)\.', ''))::int
  from jsonb_array_elements_text(case when jsonb_typeof(p->'sources') = 'array' then p->'sources' else '[]' end) u $$;
/* 수상, 필모, 기념일을 말하는 글인지 */
create or replace function public._sns_fact(p_body text, p_src jsonb) returns boolean language sql immutable set search_path to 'public' as $$
  select coalesce(p_src->>'fact' = 'true', false) or coalesce(p_src->>'form', '') in ('데이터', '기념일')
    or p_body ~ '(최우수상|우수상|신인상|조연상|주연상|연기상|작품상|감독상|각본상|수상|관왕|트로피|연기대상|영화제|시상식)' $$;
/* 근거가 두 곳 미만이면 새 글은 승인 화면 대신 held에, 이미 있는 글은 승인으로 넘어가지 못함. 이 규칙 전에 만든 글은 그대로 */
create or replace function public._sns_gate() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.kind <> 'post' or new.created_at < timestamptz '2026-12-31 04:30:00+00' or new.status not in ('draft', 'approved') then return new; end if;
  if tg_op = 'UPDATE' and old.status = new.status then return new; end if;
  if not _sns_fact(new.body, new.src) or _sns_src_n(new.src) >= 2 then return new; end if;
  if tg_op = 'INSERT' then new.status := 'held'; new.skip_why := '근거 두 곳 확인 전'; new.src := new.src || '{"wait":true}'; return new; end if;
  raise exception '수상, 필모, 기념일 글은 서로 다른 매체 두 곳의 근거가 있어야 해요';
end $$;
drop trigger if exists sns_gate on public.sns_post;
create trigger sns_gate before insert or update of status on public.sns_post for each row execute function public._sns_gate();

/* 초안 넣기: days(1~14, 기본 1일), hold(편성일까지 숨김)를 더함 */
create or replace function public.sns_auto_put(p jsonb) returns bigint language plpgsql security definer set search_path to 'public' as $function$
declare r bigint; h boolean := coalesce(p->>'hold' = 'true', false);
begin
  insert into sns_post(campaign, channel, seq, title, body, images, hint, kind, src, topic_id, reply_to, expires_at, status, skip_why)
  values (p->>'campaign', p->>'channel', (p->>'seq')::int, left(coalesce(p->>'title', ''), 120), p->>'body', coalesce(p->'images', '[]'), p->>'hint',
    coalesce(p->>'kind', 'post'), coalesce(p->'src', '{}'), p->>'topic_id', p->>'reply_to',
    now() + make_interval(days => least(greatest(coalesce((p->>'days')::int, 1), 1), 14)), case when h then 'held' else 'draft' end, case when h then '편성한 날에 나와요' end)
  on conflict do nothing returning id into r;
  if r is not null then update sns_post set body = replace(body, '{n}', r::text) where id = r; end if;
  return r;
end $function$;

/* 두 매체 확인을 마친 글을 승인 화면으로. 편성일이 아직이면 근거만 적어 둠 */
create or replace function public.sns_checked(p_id bigint, p_sources jsonb) returns text language plpgsql security definer set search_path to 'public' as $$
declare s sns_post;
begin
  update sns_post set src = src || jsonb_build_object('sources', p_sources), updated_at = now() where id = p_id returning * into s;
  if not found then raise exception '글을 찾지 못했어요'; end if;
  if _sns_src_n(s.src) < 2 then raise exception '서로 다른 매체 두 곳이 필요해요'; end if;
  if s.status = 'held' and s.src->>'wait' = 'true' then
    update sns_post set status = 'draft', skip_why = null, src = src - 'wait', expires_at = greatest(expires_at, now() + interval '24 hours') where id = p_id; return 'draft';
  end if;
  return s.status;
end $$;

/* 오늘 편성. p_go면 편성한 글을 승인 화면으로 꺼냄(7일 동안). 게시는 하지 않음 */
create or replace function public.sns_plan_today(p_go boolean default false, p_day date default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare d date := coalesce(p_day, (now() at time zone 'America/Los_Angeles')::date); q sns_plan; i bigint; n int := 0; log jsonb := '[]';
begin
  select * into q from sns_plan where day = d;
  if not found then
    return jsonb_build_object('day', d, 'kind', (array['rest','tagline','data','trend','tagline','data','play'])[extract(dow from d)::int + 1], 'ready', 0, 'log', log);
  end if;
  if q.status = 'skipped' then return jsonb_build_object('day', d, 'kind', 'rest', 'ready', 0, 'log', log); end if;
  if p_go and q.status = 'planned' then
    foreach i in array q.posts loop
      begin
        update sns_post set status = 'draft', skip_why = null, expires_at = now() + interval '7 days', src = src || jsonb_build_object('slot', q.kind, 'plan', d), updated_at = now()
          where id = i and status in ('held', 'draft') and _sns_ready(need) and (topic_id is null or topic_open(topic_id));
        if not found then log := log || to_jsonb(i || ': 꺼낼 수 없음(이미 올렸거나 투표가 닫힘)'); end if;
      exception when others then log := log || to_jsonb(i || ': ' || sqlerrm); end;
    end loop;
    update sns_plan set status = 'released', updated_at = now() where day = d;
  end if;
  select count(*) into n from sns_post where id = any(q.posts) and (status = 'draft' or not p_go and status = 'held');
  return jsonb_build_object('day', d, 'kind', q.kind, 'title', q.title, 'topic', q.topic_id, 'ready', n, 'log', log);
end $$;

/* 앞으로 n일의 기념일(한국 날짜). post는 글을 올릴 태평양 저녁 날짜(한국 날짜의 하루 전). 세상을 떠난 배우의 생일은 넣지 않음 */
create or replace function public.sns_days(p_n int default 21) returns table(day date, post date, kind text, title text, y int, ref text, note text, sources jsonb) language sql stable security definer set search_path to 'public' as $$
  with g as (select x::date d from generate_series((now() at time zone 'Asia/Seoul')::date, (now() at time zone 'Asia/Seoul')::date + least(greatest(p_n, 1), 120), interval '1 day') x),
  b as (select g.d, p.id, p.name, extract(year from p.birth)::int y, row_number() over (partition by g.d order by coalesce(p.fans, 0) desc, coalesce(p.pop, 0) desc) rn
    from g join people p on to_char(p.birth, 'MM-DD') = to_char(g.d, 'MM-DD')
    where p.died is null and p.tmdb_id is not null and p.merged_into is null and not coalesce(p.blocked, false) and p.acted is not false
      and exists (select 1 from candidates c join roles r on r.id = c.role_id where c.name = p.name and coalesce(c.in_set, true) and topic_open(r.topic_id))
      and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
      and not exists (select 1 from likeness_optout o where o.name = p.name))
  select d, d - 1, 'actor', name, y, 'people:' || id, '배우 생일(우리 자료, 올리기 전 두 곳 확인)', '[]'::jsonb from b where rn <= 4
  union all
  select g.d, g.d - 1, s.kind, s.title, s.y, coalesce(s.tmdb, s.pid::text), s.note, s.sources from g join sns_day s on s.md = to_char(g.d, 'MM-DD') and not s.off and (not s.once or s.y = extract(year from g.d))
  order by 1, 3 $$;

create or replace function public.sns_sweep() returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  update sns_post set status = 'expired', src = src - 'text' - 'user', updated_at = now() where (status = 'draft' or status = 'held' and src->>'wait' = 'true') and expires_at < now();
  update sns_post set status = 'failed', err = '올리는 중에 끊겼어요. 올라갔는지 그 앱에서 먼저 확인해 주세요', updated_at = now() where status = 'posting' and posting_at < now() - interval '10 minutes';
  if exists (select 1 from sns_post where status = 'approved' and auto and approved_at < now() - interval '2 minutes') then perform _cron_call('snspost', '{}'::jsonb, 140000); end if;
end $function$;

/* 저녁 초안 시각을 태평양 시간 17시로 고정(여름 시간에도 저녁 확인 작업보다 먼저 끝나게) */
do $do$ declare d text := pg_get_functiondef('public._job_sns'::regproc); begin
  if position('p_h = 1 and' in d) = 0 then return; end if;
  d := replace(d, 'p_h = 1 and', 'lh = 17 and');
  d := replace(d, 'declare did text', 'declare lh int := extract(hour from ((((now() at time zone ''UTC'')::date + make_interval(hours => p_h)) at time zone ''UTC'') at time zone ''America/Los_Angeles''))::int; did text');
  execute d;
end $do$;

revoke all on function public._sns_src_n(jsonb), public._sns_fact(text, jsonb), public._sns_gate(), public.sns_auto_put(jsonb), public.sns_checked(bigint, jsonb), public.sns_plan_today(boolean, date), public.sns_days(int), public.sns_sweep() from public, anon, authenticated;
grant execute on function public._sns_src_n(jsonb), public._sns_fact(text, jsonb), public.sns_auto_put(jsonb), public.sns_checked(bigint, jsonb), public.sns_plan_today(boolean, date), public.sns_days(int), public.sns_sweep() to service_role;
