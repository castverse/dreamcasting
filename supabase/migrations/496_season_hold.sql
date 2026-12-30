-- 496: 첫 방문 유명작 다섯 편의 투표를 2027-01-31까지(2026-12-30 David). 주간 시즌이 마감을 다시 당기지 않게 붙들어 둠
select backup_table('topics', $q$id in ('rhh','aum1170608','aum1003596','aut256726','aut119769')$q$);
insert into app_config(k, v) values ('season_hold', '{"ids":["rhh","aum1170608","aum1003596","aut256726","aut119769"],"until":"2027-01-31T15:00:00Z"}')
on conflict (k) do update set v = excluded.v;
do $m$
declare d text := pg_get_functiondef('public.season_ensure'::regproc);
  a text := 'and not exists (select 1 from season_pick sp where sp.topic_id = tp.id and sp.round = tp.season)';
begin
  if strpos(d, 'season_hold') > 0 then return; end if;
  if strpos(d, a) = 0 then raise exception '496: season_ensure 정의가 달라졌음'; end if;
  execute replace(d, a, a || E'\n      and not exists (select 1 from app_config h where h.k = ''season_hold'' and h.v->''ids'' ? tp.id and now() < (h.v->>''until'')::timestamptz)');
end $m$;
update topics set closes_at = '2027-01-31 15:00:00+00' where id in ('rhh','aum1170608','aum1003596','aut256726','aut119769') and closed_at is null and closes_at < '2027-01-31 15:00:00+00';
