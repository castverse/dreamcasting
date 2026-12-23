-- 화면이 직접 읽는 표만 읽기 권한을 남기고 나머지는 서버 함수로만 읽게 함. 내부용 함수의 실행 권한 정리. 광고, 노출 집계에 하루 상한
-- 되돌리기: down/431_read_grants.down.sql (원래 권한은 backup.acl_rel_431, acl_col_431, acl_fn_431)
create table if not exists backup.acl_rel_431 as
  select c.relname, a.grantee::regrole::text as rolname, a.privilege_type as priv from pg_class c, aclexplode(c.relacl) a
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p','v','m') and a.grantee in ('anon'::regrole, 'authenticated'::regrole);
create table if not exists backup.acl_col_431 as
  select c.relname as table_name, t.attname as column_name, a.grantee::regrole::text as grantee, a.privilege_type
  from pg_class c join pg_attribute t on t.attrelid = c.oid, aclexplode(t.attacl) a
  where c.relnamespace = 'public'::regnamespace and a.grantee in ('anon'::regrole, 'authenticated'::regrole);
create table if not exists backup.acl_fn_431 as
  select p.oid::regprocedure::text as sig, r.rolname from pg_proc p cross join (values ('anon'),('authenticated')) r(rolname)
  where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.rolname, p.oid, 'execute');

do $$
declare r record;
  keep text[] := array['notices','votes','sync_votes','sync_daily','topic_wants','thread_votes','sheet_likes','roles','profiles','profile_private',
    'person_affil','feed','fan_follows','app_config','v_leaders','v_thread','v_sheets','v_dpicks','v_chem_notes','v_fan_posts'];
begin
  for r in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r','p','v','m') loop
    execute format('revoke all on public.%I from anon, authenticated', r.relname);
    -- 화면이 직접 읽는 표는 읽기만 다시 줌(줄 단위 정책은 그대로)
    if r.relname = any(keep) then execute format('grant select on public.%I to anon, authenticated', r.relname); end if;
  end loop;
end $$;
-- 칸 단위로 준 권한은 표 권한을 거둬도 함께 사라지므로 필요한 칸만 다시 줌
grant select (id, name, name_en, tmdb_id, region, pop, credits_at, gender, merged_into) on public.people to anon, authenticated;
grant select (id, role_id, name, person_id, in_set) on public.candidates to anon, authenticated;
grant select (name, disp, photo, face, credit, ok) on public.actor_meta to anon, authenticated;
-- 화면이 받는 칸(live_body.html TCOLS)과 같게
grant select (id, cat, title, info, fact, user_made, created_by, sort, closes_at, closed_at, created_at, tags, work, work_at, links, src_medium, dst_medium, wants, buzz, buzz_at, opens_at, season, settled_at) on public.topics to anon, authenticated;

-- 설정 표는 관리자만 읽음(화면은 필요한 값을 함수로 받음)
alter policy "public read" on public.app_config using (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.is_admin));

-- 새 표는 처음에 닫힌 채로: 화면이 직접 읽어야 하면 마이그레이션에서 grant select를 따로 줄 것
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- 서버 안에서만 쓰는 함수
do $$
declare r record;
begin
  for r in select p.oid::regprocedure::text as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = any(array[
    '_ai_rebalance','_rolecard_wake','_poster_trg','ip_watch_rescore','rolecard_todo','rolecard_put','pv_target_qids','_role_sig','_ad_slot_ok','_ad_on',
    '_name_amb','award_match','role_keepable','role_open','topic_open','orig_pid_of','sheet_ckey','text_mask','is_abusive','is_agent_member','cf_tg_ok',
    'birthdays_today','hot_peek','actor_suggest','fl_reports','ai_seen_cutoff','_person_profile_trivia','_title_ambiguous','role_gender','_debate_bad'])
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
  end loop;
end $$;

create or replace function public.ad_hit(p_run bigint, p_tap boolean default false)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  perform api_quota_hit('ad_hit', 300, 1500);
  update ad_run set imp = imp + case when p_tap then 0 else 1 end, tap = tap + case when p_tap then 1 else 0 end
  where id = p_run and day = public._kst_today();
end $function$;

create or replace function public.log_impressions(tid text, ps text[], sp boolean[] default null::boolean[])
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare i int;
begin
  if tid is null or ps is null or cardinality(ps) > 12 or not exists(select 1 from topics where id = tid) then return; end if;
  perform api_quota_hit('log_impressions', 600, 3000);
  for i in 1..cardinality(ps) loop
    if exists(select 1 from partners where id = ps[i]) then
      insert into impressions_daily(topic_id, partner_id, sponsored, n) values (tid, ps[i], coalesce(sp[i], false), 1)
      on conflict (day, topic_id, partner_id, sponsored) do update set n = impressions_daily.n + 1;
    end if;
  end loop;
end $function$;
notify pgrst, 'reload schema';
