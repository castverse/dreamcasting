-- 379 되돌리기: 스위치를 끄고 숨긴 사람을 원래대로(확인 대기로) 돌린 뒤 장치를 뗌. 여러 번 돌려도 됨. 기록 표(person_screen)는 남겨 둠
begin;
select cron.unschedule(jobid) from cron.job where jobname = 'dc-adult-screen';
update app_config set v = '{"on":false}' where k = 'adult_screen';
drop trigger if exists z_cand_screen on public.candidates;
do $$ begin
  if to_regclass('public.person_screen') is not null and to_regprocedure('public.adult_unhide(bigint,text)') is not null then
    perform public.adult_unhide(person_id, 'pending') from public.person_screen where status = 'hidden';
  end if; end $$;
CREATE OR REPLACE FUNCTION public.people_search(q text)
 RETURNS TABLE(id bigint, name text, fans integer, cands integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
  with k as (select btrim(q) q, lower(btrim(q)) l, public.ko_jamo(btrim(q)) j)
  select p.id, p.name, p.fans, (select count(*)::int from candidates c where c.person_id = p.id)
  from people p, k
  where char_length(k.q) >= 1 and p.merged_into is null
    and (p.name ilike '%' || k.q || '%'
      or exists(select 1 from unnest(p.aliases) a where a ilike '%' || k.q || '%')
      or (char_length(k.q) >= 3 and lower(coalesce(p.name_en, '')) like '%' || k.l || '%')
      or (char_length(k.q) >= 3 and k.q ~ '[가-힣]' and p.name_j is not null
          and extensions.levenshtein(left(p.name_j, 60), left(k.j, 60)) <= greatest(1, char_length(k.j) / 4)))
  order by (p.name = k.q or k.q = any(p.aliases)) desc, (p.name ilike '%' || k.q || '%') desc, (p.tmdb_id is not null) desc, 4 desc, 3 desc, p.pop desc nulls last limit 20 $function$;
grant select on public.people to anon, authenticated;
drop function if exists public.trg_cand_screen(), public.adult_tick(), public.adult_unhide(bigint, text), public.adult_hide(bigint[], boolean), public.adult_scan(), public._adult_works(), public._adult_rx();
commit;
