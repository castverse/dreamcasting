-- 화면이 작품, 출연 기록, 득표 흐름을 필요한 만큼만 받아 가는 읽기 함수
-- 되돌리기: down/430_read_fns.down.sql
create or replace function public.work_look(p_titles text[] default null, p_ids bigint[] default null)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v jsonb;
begin
  if coalesce(cardinality(p_titles),0) > 30 or coalesce(cardinality(p_ids),0) > 60 then raise exception 'too_many'; end if;
  perform api_quota_hit('work_look', 600, 3000);
  select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'tmdb_id',x.tmdb_id,'media',x.media,'year',x.year)),'[]'::jsonb) into v
  from (
    (select w.id,w.title,w.tmdb_id,w.media,w.year from work w where w.title = any(p_titles) limit 200)
    union
    (select w.id,w.title,w.tmdb_id,w.media,w.year from work w where w.id = any(p_ids) limit 60)
  ) x;
  return v;
end $function$;

create or replace function public.credit_of(p_pid bigint)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v jsonb;
begin
  if p_pid is null then return '[]'::jsonb; end if;
  perform api_quota_hit('credit_of', 600, 3000);
  select coalesce(jsonb_agg(jsonb_build_object('character',x.character,'anthology',x.anthology,
    'work',jsonb_build_object('id',x.id,'title',x.title,'year',x.year,'tmdb_id',x.tmdb_id,'media',x.media))),'[]'::jsonb) into v
  from (select c.character,c.anthology,w.id,w.title,w.year,w.tmdb_id,w.media
        from credit c join work w on w.id = c.work_id
        where c.person_id = p_pid and c.anthology = false limit 400) x;
  return v;
end $function$;

create or replace function public.tally_days(p_rids bigint[])
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v jsonb;
begin
  if coalesce(cardinality(p_rids),0) = 0 then return '[]'::jsonb; end if;
  if cardinality(p_rids) > 40 then raise exception 'too_many'; end if;
  if auth.uid() is null and _moat_on() then return '[]'::jsonb; end if;
  perform api_quota_hit('tally_days', 1500, 5000);
  select coalesce(jsonb_agg(jsonb_build_object('role_id',d.role_id,'day',d.day,'candidate_id',d.candidate_id,'votes',d.votes) order by d.day),'[]'::jsonb) into v
  from tally_daily d join roles r on r.id = d.role_id
  where d.role_id = any(p_rids) and (can_see(r.topic_id) or r.stage = any(array['cast','airing']));
  return v;
end $function$;

revoke all on function public.work_look(text[],bigint[]), public.credit_of(bigint), public.tally_days(bigint[]) from public;
grant execute on function public.work_look(text[],bigint[]), public.credit_of(bigint), public.tally_days(bigint[]) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
