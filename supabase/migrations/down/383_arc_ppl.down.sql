-- 되돌리기. 새로 만든 사람은 지우지 않고 merged_into를 자기 자신으로 두어 검색과 도감에서 숨김
-- 번호를 이은 사람은 arc_ppl_seen에 적어 둔 예전 값으로 그 줄만 되돌림. 기록 표는 남김
-- 다시 보이게: update people p set merged_into = null from arc_ppl_seen s where s.why = 'new' and s.person_id = p.id and p.merged_into = p.id;
begin;
update app_config set v = '{"on":false}' where k = 'arc_kr';
update people p set merged_into = p.id from arc_ppl_seen s where s.why = 'new' and s.person_id = p.id and p.merged_into is null;
update people p set tmdb_id = null, name_en = s.prev->>'name_en', gender = (s.prev->>'gender')::smallint, pop = (s.prev->>'pop')::numeric, died = (s.prev->>'died')::date,
    acted = (s.prev->>'acted')::boolean, srcs = array(select jsonb_array_elements_text(s.prev->'srcs'))
  from arc_ppl_seen s where s.why = 'link' and s.person_id = p.id and p.tmdb_id = s.tmdb_id;
update ip_work set genres = array_remove(genres, '도감 숨김') where genres @> array['도감 숨김'];
create or replace function public._arc_skip(g text[]) returns boolean language sql immutable set search_path to 'public' as $$
  select coalesce(g && array['Talk','News','Reality','Kids'], false) $$;
drop function if exists public.arc_ppl_put(jsonb, boolean), public.arc_ppl_todo(int, int, int[]);
select public.arc_meta_refresh();
commit;
