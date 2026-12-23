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
  for r in select sig, rolname from backup.acl_fn_431 loop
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
