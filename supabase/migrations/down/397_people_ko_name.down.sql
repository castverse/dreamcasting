-- 이름을 영문으로 되돌림. 합친 아이유, 엄유신 줄은 merged_into로 남아 있고 바꾸기 직전 백업은 backup.people_20261222_225708
drop trigger if exists people_ko_name on public.people;
drop function if exists public._people_ko_name();
-- _ko_surname_ok은 지우지 않음(401의 arc_ppl_put이 부름. 지우면 매달 새 배우 넣기가 멈춤)
update ip_cast c set name = f.old_name from people_ko_fix f join people p on p.id = f.person_id where c.tmdb_person = p.tmdb_id and c.name = f.new_name;
update cast_pool c set name = f.old_name from people_ko_fix f join people p on p.id = f.person_id where c.tmdb_id = p.tmdb_id and c.name = f.new_name;
update roles r set orig = f.old_name from people_ko_fix f where r.orig_pid = f.person_id and r.orig = f.new_name;
update people p set name = f.old_name, aliases = array_append(array_remove(p.aliases, f.old_name), f.new_name) from people_ko_fix f where p.id = f.person_id and p.name = f.new_name;
do $$
declare s text := pg_get_functiondef('public.arc_ppl_put'::regproc);
begin
  execute replace(s, 'nm := btrim(normalize(coalesce(r.name, ''''), nfc))', 'nm := btrim(coalesce(r.name, ''''))');
end $$;
