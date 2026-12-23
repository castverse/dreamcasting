-- 표 권한은 431 직전 상태로 되돌림. 431 뒤에 다른 마이그레이션이 거둔 표 권한이 있으면 이어서 다시 실행할 것
do $$
declare r record;
begin
  for r in select relname, rolname, string_agg(priv, ', ') as privs from backup.acl_rel_431 group by 1, 2 loop
    if to_regclass(format('public.%I', r.relname)) is not null then
      execute format('grant %s on public.%I to %I', r.privs, r.relname, r.rolname);
    end if;
  end loop;
  for r in select table_name, column_name, grantee, privilege_type from backup.acl_col_431 where privilege_type = 'SELECT' loop
    execute format('grant select (%I) on public.%I to %I', r.column_name, r.table_name, r.grantee);
  end loop;
  for r in select b.sig, b.rolname from backup.acl_fn_431 b join pg_proc p on p.oid = to_regprocedure(b.sig)
    where p.proname = any(array[
    '_ai_rebalance','_rolecard_wake','_poster_trg','ip_watch_rescore','rolecard_todo','rolecard_put','pv_target_qids','_role_sig','_ad_slot_ok','_ad_on',
    '_name_amb','award_match','role_keepable','role_open','topic_open','orig_pid_of','sheet_ckey','text_mask','is_abusive','is_agent_member','cf_tg_ok',
    'birthdays_today','hot_peek','actor_suggest','fl_reports','ai_seen_cutoff','_person_profile_trivia','_title_ambiguous','role_gender','_debate_bad']) loop
    if to_regprocedure(r.sig) is not null then
      execute format('grant execute on function %s to %I', r.sig, r.rolname);
    end if;
  end loop;
end $$;
alter policy "public read" on public.app_config using (true);
alter default privileges in schema public grant all on tables to anon, authenticated;
create or replace function public.ad_hit(p_run bigint, p_tap boolean default false)
 returns void
 language sql
 security definer
 set search_path to 'public'
as $function$
  update ad_run set imp = imp + case when p_tap then 0 else 1 end, tap = tap + case when p_tap then 1 else 0 end
  where id = p_run and day = public._kst_today() $function$;
create or replace function public.log_impressions(tid text, ps text[], sp boolean[] default null::boolean[])
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare i int;
begin
  if tid is null or ps is null or cardinality(ps) > 12 or not exists(select 1 from topics where id = tid) then return; end if;
  for i in 1..cardinality(ps) loop
    if exists(select 1 from partners where id = ps[i]) then
      insert into impressions_daily(topic_id, partner_id, sponsored, n) values (tid, ps[i], coalesce(sp[i], false), 1)
      on conflict (day, topic_id, partner_id, sponsored) do update set n = impressions_daily.n + 1;
    end if;
  end loop;
end $function$;
notify pgrst, 'reload schema';
