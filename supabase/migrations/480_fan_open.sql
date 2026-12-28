-- 12/28 David: 내 최애 다섯 칸을 모두에게 엶. 배역 목록을 매일 채우고, 팬의 답을 데이터 상품에 등록
-- 바뀐 줄만 고침(매일 4만 줄을 다시 쓰지 않게)
do $x$
declare d text := pg_get_functiondef('public.fan_role_fill'::regproc);
begin
  if d not like '%is distinct from%' then
    if d not like '%lang = excluded.lang, region = excluded.region;%' then raise exception 'fan_role_fill 끝부분이 예상과 다름'; end if;
    execute replace(d, 'lang = excluded.lang, region = excluded.region;', 'lang = excluded.lang, region = excluded.region
    where (fan_role.pid, fan_role.name, fan_role.ch, fan_role.ord, fan_role.gender, fan_role.age, fan_role.votes, fan_role.title, fan_role.year, fan_role.poster, fan_role.lang, fan_role.region)
      is distinct from (excluded.pid, excluded.name, excluded.ch, excluded.ord, excluded.gender, excluded.age, excluded.votes, excluded.title, excluded.year, excluded.poster, excluded.lang, excluded.region);');
  end if;
end $x$;

select cron.alter_job((select jobid from cron.job where jobname = 'dc-m-scores'),
  command := $c$select public._job_try('pop_cut', 'select public._taste_pop_cut_refresh()'); select public._job_try('vs_rate', 'select public.dc_vs_rate()'); select public._job_try('fan_role', 'select public.fan_role_fill()')$c$);

create or replace view mart.fan_role_pref as
select f.key, f.rp, r.title, r.year, r.ch role_name, r.name orig_actor, f.pid person_id, p.name, f.m,
       count(*) filter (where f.ok) picked, count(*) filter (where not f.ok) passed, count(distinct coalesce(f.user_id::text, f.sid)) users
  from public.fan_cast f left join public.fan_role r on r.key = f.key and r.rp = f.rp left join public.people p on p.id = f.pid
  left join public.profiles pr on pr.id = f.user_id
 where coalesce(f.sid, '') not like 'qa\_%' and pr.test_tag is null
 group by 1, 2, 3, 4, 5, 6, 7, 8, 9;

create or replace view mart.fan_role_love as
select l.key, l.rp, r.title, r.year, r.ch role_name, r.pid person_id, r.name, l.v, count(*) n, count(distinct coalesce(l.user_id::text, l.sid)) users
  from public.fan_like l left join public.fan_role r on r.key = l.key and r.rp = l.rp
  left join public.profiles pr on pr.id = l.user_id
 where coalesce(l.sid, '') not like 'qa\_%' and pr.test_tag is null
 group by 1, 2, 3, 4, 5, 6, 7, 8;

revoke all on mart.fan_role_pref, mart.fan_role_love from public, anon, authenticated;

insert into mart.catalog(name, title, grain, measures, k_col, note) values
 ('fan_role_pref', '팬이 상상한 캐스팅', '작품 배역 x 배우', 'picked, passed, users', 'users',
  '내 최애 화면의 상상 칸(fan_cast). m a는 배우 팬이 자기 배우를 배역에 어울린다(ok) 아니다로 답한 것, w는 작품 팬이 배역에 고른 배우. 판이 없는 작품도 포함. 사람 표만'),
 ('fan_role_love', '팬이 사랑한 이유', '작품 배역 x 이유', 'n, users', 'users',
  '내 최애 화면의 깊이 칸(fan_like). v ch 인물, act 연기, duo 호흡')
on conflict (name) do update set title = excluded.title, grain = excluded.grain, measures = excluded.measures, k_col = excluded.k_col, note = excluded.note;
