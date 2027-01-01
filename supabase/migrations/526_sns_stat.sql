-- SNS 글 성과 기록과 A/B 시험(12/30 PT David "sns 마케팅 성과도 트랙해서 운영툴에 반영해줘", "a/b 테스트를 통해서 효율과 효과를 올리는 방법을 계속 찾아야해")
-- 규칙: docs/rules/2027-01-01-sns-stats.md
create table public.sns_stat(
  post_id bigint not null references public.sns_post(id) on delete cascade, day date not null, at timestamptz not null default now(), src_at timestamptz,
  views int, likes int, replies int, shares int, saves int, clicks int, follows int, primary key(post_id, day));
create table public.sns_acct_day(channel text not null, day date not null, followers int, primary key(channel, day));
create table public.sns_exp(
  id bigint generated always as identity primary key, channel text not null check (channel in ('threads','instagram','x')), title text not null, a text not null, b text not null,
  metric text not null check (metric in ('react','visit','vote')), per int not null default 10 check (per between 4 and 50),
  status text not null default 'on' check (status in ('on','done','stop')), started_at timestamptz not null default now(), ended_at timestamptz, note text);
create unique index sns_exp_one_on on public.sns_exp(channel) where status = 'on';
alter table public.sns_stat enable row level security; alter table public.sns_acct_day enable row level security; alter table public.sns_exp enable row level security;
revoke all on public.sns_stat, public.sns_acct_day, public.sns_exp from public, anon, authenticated;

-- snspost {stats:true}가 부름. 채널마다 다른 이름을 한 이름으로(Threads likes, Buffer reactions 등)
create function public.sns_stat_put(p_rows jsonb, p_acct jsonb default '[]') returns int language plpgsql security definer set search_path to 'public' as $f$
declare d date := (now() at time zone 'America/Los_Angeles')::date; n int;
begin
  insert into sns_stat(post_id, day, src_at, views, likes, replies, shares, saves, clicks, follows)
  select s.id, d, (r->>'upd')::timestamptz, coalesce(m->>'views', m->>'impressions')::numeric::int, coalesce(m->>'likes', m->>'reactions')::numeric::int, coalesce(m->>'replies', m->>'comments')::numeric::int,
    case when coalesce(m->>'reposts', m->>'quotes', m->>'shares') is not null then (coalesce((m->>'reposts')::numeric, 0) + coalesce((m->>'quotes')::numeric, 0) + coalesce((m->>'shares')::numeric, 0))::int end,
    (m->>'saves')::numeric::int, (m->>'clicks')::numeric::int, (m->>'follows')::numeric::int
  from jsonb_array_elements(coalesce(p_rows, '[]')) r cross join lateral (select r->'m' m) q join sns_post s on s.id = (r->>'id')::bigint
  on conflict (post_id, day) do update set at = now(), src_at = excluded.src_at, views = excluded.views, likes = excluded.likes, replies = excluded.replies, shares = excluded.shares, saves = excluded.saves, clicks = excluded.clicks, follows = excluded.follows;
  get diagnostics n = row_count;
  insert into sns_acct_day(channel, day, followers) select a->>'ch', d, (a->>'followers')::int from jsonb_array_elements(coalesce(p_acct, '[]')) a where a->>'followers' is not null
  on conflict (channel, day) do update set followers = excluded.followers;
  return n;
end $f$;

-- 판정. 글 하나를 한 묶음으로 봄(같은 글의 조회끼리는 서로 비슷하므로 조회 수만 세면 너무 쉽게 결론이 남)
-- p: [{arm, x, n}], x는 반응이나 온 사람, n은 조회나 온 사람. none 아직 모름, lean 기울어짐, done 결론 남(정한 글 수를 채운 뒤에만)
create function public._ab_judge(p jsonb, p_per int) returns jsonb language sql immutable set search_path to 'public' as $f$
  with r as (select e->>'arm' arm, (e->>'x')::numeric x, (e->>'n')::numeric n from jsonb_array_elements(coalesce(p, '[]')) e where (e->>'n')::numeric > 0),
  t as (select arm, count(*) k, sum(x) x, sum(n) n, sum(x) / sum(n) q from r group by arm),
  v as (select t.arm, t.k, t.x, t.n, t.q, case when t.k > 1 then t.k::numeric / (t.k - 1) * sum((r.x - t.q * r.n) ^ 2) / t.n ^ 2 end va from t join r using (arm) group by 1, 2, 3, 4, 5),
  w as (select a.k ak, a.x ax, a.n an, a.q aq, b.k bk, b.x bx, b.n bn, b.q bq, case when a.va + b.va > 0 then (b.q - a.q) / sqrt(a.va + b.va) end z
    from (select 1) o left join v a on a.arm = 'A' left join v b on b.arm = 'B')
  select jsonb_build_object('a', jsonb_build_object('k', coalesce(ak, 0), 'x', coalesce(ax, 0), 'n', coalesce(an, 0)), 'b', jsonb_build_object('k', coalesce(bk, 0), 'x', coalesce(bx, 0), 'n', coalesce(bn, 0)),
    'full', coalesce(ak >= p_per and bk >= p_per, false), 'win', case when z > 0 then 'B' when z < 0 then 'A' end,
    'state', case when z is null or least(ak, bk) < 3 or least(an, bn) < 80 or ax + bx < 10 then 'none' when ak >= p_per and bk >= p_per and abs(z) >= 2.1 then 'done' when abs(z) >= 1.3 then 'lean' else 'none' end) from w
$f$;

-- 글마다 가장 최근 숫자와, 올린 지 사흘 뒤 첫 숫자(시험은 이것으로만 견줌). p_in은 ops_inflow의 rows
create function public._sns_perf(p_in jsonb) returns jsonb language sql stable set search_path to 'public' as $f$
  with s as (select p.id, p.channel, p.posted_at, p.src->'ab' ab, p.src->>'form' form, p.src->>'tag' tag, 'sns-' || case p.channel when 'threads' then 'th' when 'instagram' then 'ig' else 'x' end || '-' || p.id k from sns_post p where p.status = 'posted' and p.kind = 'post'),
  l as (select distinct on (post_id) * from sns_stat order by post_id, day desc),
  d3 as (select distinct on (t.post_id) t.* from sns_stat t join s on s.id = t.post_id where t.at >= s.posted_at + interval '72 hours' order by t.post_id, t.day),
  i as (select r->>'src' k, (r->>'n')::int n, (r->>'vote')::int vote from jsonb_array_elements(coalesce(p_in, '[]')) r),
  e as (select x.*, _ab_judge((select jsonb_agg(jsonb_build_object('arm', s.ab->>'arm',
        'x', case x.metric when 'react' then coalesce(d3.likes, 0) + coalesce(d3.replies, 0) + coalesce(d3.shares, 0) + coalesce(d3.saves, 0) when 'visit' then i.n else i.vote end,
        'n', case x.metric when 'vote' then i.n else d3.views end)) from s join d3 on d3.post_id = s.id left join i on i.k = s.k where (s.ab->>'e')::bigint = x.id and (x.metric = 'react' or i.k is not null)), x.per) j from sns_exp x)
  select jsonb_build_object(
    'posts', (select coalesce(jsonb_object_agg(s.k, jsonb_build_object('at', l.at, 'src_at', l.src_at, 'views', l.views, 'likes', l.likes, 'replies', l.replies, 'shares', l.shares, 'saves', l.saves, 'clicks', l.clicks, 'follows', l.follows, 'v3', d3.views, 'form', s.form, 'tag', s.tag, 'ab', s.ab)), '{}') from s left join l on l.post_id = s.id left join d3 on d3.post_id = s.id where s.posted_at > now() - interval '90 days'),
    'exps', (select coalesce(jsonb_agg(to_jsonb(e) order by e.status = 'on' desc, e.id desc), '[]') from e),
    'acct', (select coalesce(jsonb_object_agg(channel, followers), '{}') from (select distinct on (channel) channel, followers from sns_acct_day order by channel, day desc) q),
    'comments', (select count(*) from sns_react where status = 'done' and did = 'comment'))
$f$;

-- 유입 집계 본체를 나눔: 화면은 예전처럼 운영자만(ops_inflow), 본체는 서버 안에서만
do $do$ declare d text; n text; begin
  d := pg_get_functiondef('public.ops_inflow(integer)'::regprocedure);
  n := replace(replace(d, 'FUNCTION public.ops_inflow(', 'FUNCTION public._ops_inflow('), E'  perform op_check();\n', '');
  if n = d or n like '%op_check%' or n not like '%FUNCTION public._ops_inflow(%' then raise exception 'ops_inflow 정의가 달라요'; end if;
  execute n;
end $do$;
create or replace function public.ops_inflow(p_days integer default 14) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin perform op_check(); return _ops_inflow(p_days); end $f$;

create function public.admin_sns_perf() returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin perform op_check(); return _sns_perf(_ops_inflow(90)->'rows'); end $f$;

-- 예약 작업용: SNS 앱의 숫자만. 온 사람과 첫 투표는 넣지 않음(12/30 23:29 PT David 카드 "1월 17일에 한 번만 읽기")
create function public.sns_perf_src() returns jsonb language sql stable security definer set search_path to 'public' as $f$ select _sns_perf('[]') $f$;
-- 글별 온 사람과 첫 투표. David이 정한 날(태평양 시간)에 한 번만 열림
insert into app_config(k, v) values ('sns_inflow_once', '{"day":"2027-01-17"}') on conflict (k) do nothing;
create function public.sns_inflow_once() returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare c jsonb; begin
  select v into c from app_config where k = 'sns_inflow_once' for update;
  if c->>'day' is distinct from to_char(now() at time zone 'America/Los_Angeles', 'YYYY-MM-DD') or c ? 'used' then raise exception 'David이 정한 날에 한 번만 읽을 수 있어요(docs/rules/2027-01-01-sns-stats.md)'; end if;
  update app_config set v = c || jsonb_build_object('used', now()) where k = 'sns_inflow_once';
  return jsonb_build_object('rows', (select jsonb_agg(jsonb_build_object('src', r->>'src', 'title', r->>'title', 'at', r->>'at', 'n', r->'n', 'vote', r->'vote')) from jsonb_array_elements(_ops_inflow(18)->'rows') r where r->>'src' ~ '^sns-'), 'perf', _sns_perf(_ops_inflow(90)->'rows'));
end $f$;

-- 시험 만들기, 글에 표시하기, 끝내기(일요일 편성 작업이 씀)
create function public.sns_ab_new(p_channel text, p_title text, p_a text, p_b text, p_metric text, p_per int default 10) returns bigint language sql security definer set search_path to 'public' as $f$
  insert into sns_exp(channel, title, a, b, metric, per) values (p_channel, p_title, p_a, p_b, p_metric, p_per) returning id $f$;
create function public.sns_ab_tag(p_post bigint, p_exp bigint, p_arm text) returns boolean language plpgsql security definer set search_path to 'public' as $f$
begin
  if p_arm not in ('A','B') then raise exception 'A나 B만'; end if;
  update sns_post s set src = coalesce(s.src, '{}') || jsonb_build_object('ab', jsonb_build_object('e', p_exp, 'arm', p_arm)), updated_at = now()
  where s.id = p_post and s.kind = 'post' and s.status in ('draft','held') and exists (select 1 from sns_exp x where x.id = p_exp and x.status = 'on' and x.channel = s.channel);
  return found;
end $f$;
create function public.sns_ab_end(p_exp bigint, p_status text, p_note text) returns boolean language plpgsql security definer set search_path to 'public' as $f$
begin update sns_exp set status = p_status, note = p_note, ended_at = now() where id = p_exp and status = 'on' and p_status in ('done','stop'); return found; end $f$;

-- 날마다 19:40대(PT): 글이 18:30에 올라가므로 사흘째 숫자가 올린 지 73시간쯤
do $do$ declare d text; n text; begin
  d := pg_get_functiondef('public._job_sns(integer,integer)'::regprocedure);
  n := replace(d, $q$  if coalesce(c->>'on', 'false') <> 'true' then return did; end if;$q$, $q$  if lh = 19 and p_m / 10 = 4 and c->>'stat' is distinct from 'false' then did := did || 'stat '; perform _cron_call('snspost', '{"stats":true}'::jsonb, 90000); end if;
  if coalesce(c->>'on', 'false') <> 'true' then return did; end if;$q$);
  if n = d then raise exception '_job_sns 정의가 달라요'; end if;
  execute n;
end $do$;

revoke all on function public.sns_stat_put(jsonb, jsonb), public._ab_judge(jsonb, int), public._sns_perf(jsonb), public._ops_inflow(integer), public.admin_sns_perf(), public.sns_perf_src(), public.sns_inflow_once(),
  public.sns_ab_new(text, text, text, text, text, int), public.sns_ab_tag(bigint, bigint, text), public.sns_ab_end(bigint, text, text) from public, anon, authenticated;
grant execute on function public.sns_stat_put(jsonb, jsonb), public.sns_perf_src(), public.sns_inflow_once(), public.sns_ab_new(text, text, text, text, text, int), public.sns_ab_tag(bigint, bigint, text), public.sns_ab_end(bigint, text, text) to service_role;
grant execute on function public.admin_sns_perf() to authenticated;
