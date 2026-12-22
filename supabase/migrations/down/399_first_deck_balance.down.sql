-- 399 되돌리기. 덱만 되돌리려면: update app_config set v = '{"on": false}' where k = 'deck_bal';
select cron.unschedule('dc-rtype-open');
do $do$
declare d text := pg_get_functiondef('public.first_deck'::regproc);
begin
  execute regexp_replace(d, E'\n  if coalesce[^\n]*_first_deck_bal[^\n]*', '');
end $do$;
drop function if exists public._first_deck_bal(text, text, bigint[], int);
create or replace function public.rtype_targets(n integer default 5) returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('pid', p.id, 'name', p.name, 'tmdb', p.tmdb_id)), '[]'::jsonb) from (
    select p.id, p.name, p.tmdb_id, count(f.user_id) fans from people p join fan_follows f on f.person_id = p.id
    left join film_type_run r on r.person_id = p.id
    where p.tmdb_id is not null and (r.at is null or r.at < now() - interval '30 days')
    group by p.id order by fans desc limit greatest(1, least($1, 20))) p
$function$;
drop function if exists public._rtype_open_todo(int);
create or replace function public.dna_dist() returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with r as (
    select d.orig, d.star from dna_result d
    where d.created_at > now() - interval '180 days' and d.orig is not null and d.star is not null
  ), b as (
    select round(greatest(-1, least(1, orig)) * 5) / 5 as x, round(greatest(-1, least(1, star)) * 5) / 5 as y, count(*) c from r group by 1, 2
  )
  select jsonb_build_object('n', (select count(*) from r), 'ax', (select avg(orig) from r), 'ay', (select avg(star) from r),
    'sx', (select coalesce(stddev_samp(orig), 0) from r), 'sy', (select coalesce(stddev_samp(star), 0) from r),
    'bins', coalesce((select jsonb_agg(jsonb_build_array(x, y, c)) from b), '[]'::jsonb))
$function$;
