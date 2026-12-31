-- 캐스팅 화제 찾기 1주 시험(12/31 David "응. 시험도해줘."). 운영자만 읽는 목록. 판, 소식, SNS 글은 만들지 않음
create table if not exists public.cast_buzz (
  id bigint generated always as identity primary key,
  key text not null, work text not null, role text not null default '', actor text not null default '',
  color text not null check (color in ('green','yellow','red')), sum text not null default '',
  arts jsonb not null default '[]', first_seen timestamptz not null default now(), last_seen timestamptz not null default now());
create index if not exists cast_buzz_last on public.cast_buzz(last_seen desc);
alter table public.cast_buzz enable row level security;
revoke all on public.cast_buzz from public, anon, authenticated;
grant all on public.cast_buzz to service_role;

-- 같은 작품(제목이 같거나 한쪽이 다른 쪽을 포함, 네 글자 이상)에 같은 배역이나 같은 배우면 한 줄로. 색은 더 조심스러운 쪽
create or replace function public.cast_buzz_add(rows jsonb) returns int language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; k text; rl text; ac text; x cast_buzz; art jsonb; n int := 0;
begin
  for r in select value from jsonb_array_elements(rows) loop
    k := cs_norm(r->>'work'); rl := cs_norm(r->>'role'); ac := cs_norm(r->>'actor');
    continue when k = '' or coalesce(r->>'url','') = '' or (rl = '' and ac = '');
    art := jsonb_build_object('t', r->>'title', 'u', r->>'url', 's', r->>'source', 'p', r->>'pub');
    select * into x from cast_buzz c where last_seen > now() - interval '30 days'
      and (c.key = k or (least(length(c.key), length(k)) >= 4 and (strpos(c.key, k) > 0 or strpos(k, c.key) > 0)))
      and ((rl <> '' and cs_norm(c.role) <> '' and (strpos(cs_norm(c.role), rl) > 0 or strpos(rl, cs_norm(c.role)) > 0)) or (ac <> '' and cs_norm(c.actor) = ac))
      order by last_seen desc limit 1;
    if not found then
      insert into cast_buzz(key, work, role, actor, color, sum, arts)
        values (k, r->>'work', coalesce(r->>'role',''), coalesce(r->>'actor',''), r->>'color', coalesce(r->>'sum',''), jsonb_build_array(art));
      n := n + 1;
    elsif not exists (select 1 from jsonb_array_elements(x.arts) a where a->>'u' = r->>'url') then
      update cast_buzz set last_seen = now(), arts = arts || art,
        role = case when role = '' then coalesce(r->>'role','') else role end, actor = case when actor = '' then coalesce(r->>'actor','') else actor end,
        color = case when 'red' in (color, r->>'color') then 'red' when 'yellow' in (color, r->>'color') then 'yellow' else 'green' end,
        sum = case when 'red' in (color, r->>'color') then '' when sum = '' then coalesce(r->>'sum','') else sum end
        where id = x.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- 지난 p_hours시간에 새 기사가 붙은 화제. outs48 = 가장 붐빈 48시간 안의 서로 다른 매체 수, hot = 세 곳 이상
create or replace function public.cast_buzz_list(p_hours int default 26) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with a as (select c.id, coalesce((e->>'p')::timestamptz, c.first_seen) p, lower(e->>'s') s from cast_buzz c, jsonb_array_elements(c.arts) e),
  o as (select x.id, max((select count(distinct y.s) from a y where y.id = x.id and y.p between x.p and x.p + interval '48 hours')) n from a x group by x.id)
  select coalesce(jsonb_agg(to_jsonb(t) order by t.hot desc, t.outs48 desc, t.arts_n desc), '[]') from (
    select c.id, c.work, c.role, c.actor, c.color, c.sum, coalesce(o.n,0) outs48, coalesce(o.n,0) >= 3 hot, jsonb_array_length(c.arts) arts_n,
      (select jsonb_agg(e) from (select e from jsonb_array_elements(c.arts) e order by e->>'p' desc nulls last limit 3) q) arts,
      (select jsonb_agg(jsonb_build_object('id', tp.id, 'title', tp.title)) from topics tp where tp.closed_at is null and tp.closes_at > now() and topic_open(tp.id)
        and (cs_norm(tp.title) = c.key or (length(c.key) >= 4 and strpos(cs_norm(tp.title), c.key) > 0))) pans, c.first_seen, c.last_seen
    from cast_buzz c left join o on o.id = c.id where c.last_seen > now() - make_interval(hours => p_hours)) t $$;
revoke all on function public.cast_buzz_add(jsonb), public.cast_buzz_list(int) from public, anon, authenticated;
grant execute on function public.cast_buzz_add(jsonb), public.cast_buzz_list(int) to service_role;

-- 2027-01-07 08:00 UTC(1/7 0시 PT)에 저절로 멈춤. 계속하려면 until을 늘림
insert into app_config(k, v) values ('cast_buzz', '{"on":true,"until":"2027-01-07T08:00:00Z"}') on conflict (k) do nothing;
-- 새 예약 없이 지금 도는 dc-scout가 함께 부름(따로 보내는 요청이라 실패해도 출연 보도 수집은 그대로)
select cron.alter_job((select jobid from cron.job where jobname = 'dc-scout'),
  command := $c$select public._cron_call('scout'), public._cron_call('scout', '{"buzz":true}')$c$);
