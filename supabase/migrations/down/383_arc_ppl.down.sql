-- 되돌리기: 새로 만든 사람은 지우지 않고 검색과 도감에서 숨김(blocked). 번호를 이은 사람은 apply 때 백업한 people에서 그 줄만 되돌림
-- select public.backup_table('people') 결과 표 이름을 아래 people_ts에 넣고 실행
begin;
update people set blocked = true where srcs @> array['kr_arc'];
-- update people p set tmdb_id = null, name_en = b.name_en, gender = b.gender, pop = b.pop, died = b.died, acted = b.acted, srcs = b.srcs from backup.people_ts b where b.id = p.id and b.tmdb_id is null and p.tmdb_id is not null;
update ip_work set genres = array_remove(genres, '도감 숨김') where genres @> array['도감 숨김'];
create or replace function public._arc_skip(g text[]) returns boolean language sql immutable set search_path to 'public' as $$
  select coalesce(g && array['Talk','News','Reality','Kids'], false) $$;
drop function if exists public.arc_ppl_put(jsonb, boolean), public.arc_ppl_todo(int, int, int[]);
drop table if exists public.arc_ppl_seen;
select public.arc_meta_refresh();
commit;
