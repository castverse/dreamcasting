-- 12/6: 연기 결 근거. 분류한 출연작 전부(all)와 1위 동률 여부(tie)를 함께 돌려줌. 화면은 표본이 적거나 동률이면 "가장 많이 한 유형"을 단정하지 않음
create or replace function public.actor_types(pid bigint)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  with f as (select * from film_type where person_id = pid and code is not null),
  c as (select code, count(*) n from f group by code),
  t as (select code from c order by n desc, code limit 1)
  select jsonb_build_object(
    'n', (select count(*) from f),
    'run', (select jsonb_build_object('at', r.at, 'note', r.note) from film_type_run r where r.person_id = pid),
    'by', coalesce((select jsonb_object_agg(code, n) from c), '{}'::jsonb),
    'top', (select code from t),
    'tie', (select count(*) > 1 from c where n = (select max(n) from c)),
    'axes', jsonb_build_array(
      (select round(100.0 * count(*) filter (where substr(code,1,1) = 'W') / nullif(count(*),0)) from f),
      (select round(100.0 * count(*) filter (where substr(code,2,1) = 'L') / nullif(count(*),0)) from f),
      (select round(100.0 * count(*) filter (where substr(code,3,1) = 'M') / nullif(count(*),0)) from f),
      (select round(100.0 * count(*) filter (where substr(code,4,1) = 'G') / nullif(count(*),0)) from f)),
    'roles', coalesce((select jsonb_agg(jsonb_build_object('title', title, 'year', year, 'ch', ch, 'poster', poster, 'code', code) order by year desc nulls last)
      from f where code = (select code from t)), '[]'::jsonb),
    'all', coalesce((select jsonb_agg(jsonb_build_object('title', title, 'year', year, 'ch', ch, 'code', code) order by year desc nulls last) from f), '[]'::jsonb))
$function$;
