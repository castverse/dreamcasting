-- SNS 하루 한 편(2027-01-01 PT David). 요일별 종류를 없애고, 편성 줄이 없는 날은 timely(가장 시의성 있는 것)
alter table sns_plan drop constraint sns_plan_kind_check;
alter table sns_plan add constraint sns_plan_kind_check check (kind in ('tagline','data','trend','play','day','news','rest','award','release','timely'));
do $$ declare d text := pg_get_functiondef('public.sns_plan_today'::regproc); a text := '(array[''rest'',''tagline'',''data'',''trend'',''tagline'',''data'',''play''])[extract(dow from d)::int + 1]';
begin
  if position(a in d) = 0 then raise exception 'sns_plan_today가 달라졌어요'; end if;
  execute replace(d, a, '''timely''');
end $$;
update app_config set v = v || '{"max_posts":1}' where k = 'sns_auto';
