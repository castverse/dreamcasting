-- 145 금요일 시즌 결과 알림(12/1 David 승인): 그 시즌에 픽을 건 사람에게 "내 픽 N개 중 M개 적중" 알림, 누르면 시즌 결과 화면으로
alter table public.notices add column if not exists link text;

create or replace function public.season_announce(n int default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s int := coalesce(n, season_no(now())); k int;
begin
  if now() < season_starts(s) + interval '4 days' then return jsonb_build_object('skip', 'not yet', 'season', s); end if;
  with sv as (select * from season_votes(s)),
  tally as (select role_id, candidate_id, sum(weight) w from sv group by 1, 2),
  win as (select distinct on (role_id) role_id, candidate_id from tally order by role_id, w desc, candidate_id),
  mine as (select user_id, role_id, candidate_id from sv where user_id is not null),
  per as (select m.user_id, count(*) picked, count(w.role_id) hits from mine m left join win w on w.role_id = m.role_id and w.candidate_id = m.candidate_id group by 1)
  insert into notices(user_id, kind, body, link)
  select p.user_id, 'season', '시즌 ' || s || ' 결과가 나왔어요. 내 픽 ' || p.picked || '개 중 ' || p.hits || '개 적중', '#season/' || s
  from per p join profiles pr on pr.id = p.user_id
  where not exists (select 1 from notices x where x.user_id = p.user_id and x.kind = 'season' and x.link = '#season/' || s);
  get diagnostics k = row_count;
  return jsonb_build_object('season', s, 'sent', k);
end $$;
revoke execute on function public.season_announce(int) from public, anon, authenticated;

select cron.schedule('dc-season-announce', '7 0 * * 5', $c$select public.season_announce()$c$);
