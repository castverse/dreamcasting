-- 숨기기만 함(행은 남김)
update topics set opens_at='2099-01-01', closes_at='2099-01-15', auto=auto||'{"status":"rejected"}' where id='hgm';
update sns_post set status='held' where campaign='hgm' and status='draft';
create or replace function public._ad_slot_ok(k text, key text)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select case k
    when 'actor' then key ~ '^[0-9]{1,12}$' and exists(select 1 from people p where p.id = key::bigint and p.merged_into is null and p.died is null)
    when 'topic' then exists(select 1 from topics t where t.id = key)
    when 'result' then key in (select distinct cat from topics where cat is not null)
    else false end $function$;
