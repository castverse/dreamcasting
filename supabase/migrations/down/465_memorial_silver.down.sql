-- 465 되돌리기
do $do$
begin
  execute replace(pg_get_functiondef('public.add_candidate'::regproc), $b$  if exists(select 1 from people where id = p_id and died is not null) then raise exception '새 배역의 후보로 올리지 않는 배우예요'; end if;
$b$, '');
  execute replace(pg_get_functiondef('public.amap_path'::regproc), $b$where not n.died and n.person_id$b$, $a$where n.person_id$a$);
  execute replace(pg_get_functiondef('public.vs_special'::regproc), 'and not exists (select 1 from people q where q.id = r.orig_pid and q.died is not null) ', '');
  execute replace(pg_get_functiondef('public.vs_legacy'::regproc), ' and not exists (select 1 from people q where q.tmdb_id in (x.tmdb_person, y.tmdb_person) and q.died is not null)', '');
end $do$;
drop trigger if exists zz_cand_died on candidates;
drop function if exists trg_cand_died();
drop function if exists memorial_list();
drop table if exists died_check;
