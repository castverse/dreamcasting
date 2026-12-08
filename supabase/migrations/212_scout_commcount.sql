-- 212 (12/8): 커뮤니티 언급 수(kind commcount)는 더하지 않고 그날 센 값으로 바꿈(매일 쌓여 부풀지 않게), 근거 줄에도 넣지 않음
create or replace function scout_add(rows jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; wid bigint; isnew boolean; k text; st text; ord text[] := array['popular','rights','planning','casting','confirmed']; nw int := 0; ns int := 0; sig jsonb := '[]';
begin
  if coalesce(auth.role(),'') <> 'service_role' then perform admin_check(); end if;
  for r in select * from jsonb_array_elements(rows) loop
    k := cs_norm(r->>'work');
    if k = '' or length(k) < 2 then continue; end if;
    st := case when r->>'stage' in ('rumor') then 'casting' when r->>'stage' in ('confirmed') then 'confirmed'
               when r->>'stage' in ('popular','rights','planning','casting','confirmed') then r->>'stage' else 'popular' end;
    insert into ip_watch(key, title, src_medium, src_title, platform, stage)
    values (k, left(r->>'work',120), nullif(r->>'src_medium',''), nullif(left(r->>'src_title',120),''), nullif(left(r->>'platform',40),''), st)
    on conflict (key) do update set
      src_medium = coalesce(case when ip_watch.src_medium in ('모름') then null else ip_watch.src_medium end, excluded.src_medium, ip_watch.src_medium),
      src_title = coalesce(ip_watch.src_title, excluded.src_title),
      platform = coalesce(ip_watch.platform, excluded.platform),
      stage = case when array_position(ord, excluded.stage) > array_position(ord, ip_watch.stage) then excluded.stage else ip_watch.stage end,
      last_seen = now()
    returning id, (xmax = 0) into wid, isnew;
    if isnew then nw := nw + 1; end if;
    update ip_watch set
      n_news = n_news + case when coalesce(r->>'kind','news') = 'news' then 1 else 0 end,
      n_comm = case when r->>'kind' = 'commcount' then coalesce((r->>'comm')::int, n_comm) else n_comm + coalesce((r->>'comm')::int, 0) end,
      n_rumor = n_rumor + case when r->>'stage' = 'rumor' then 1 else 0 end,
      n_confirmed = n_confirmed + case when r->>'stage' = 'confirmed' then 1 else 0 end,
      actors = case when coalesce(r->>'name','') <> '' and not (r->>'name' = any(actors)) then (actors || (r->>'name'))[1:12] else actors end,
      notes = case when r->>'kind' = 'commcount' then notes else (jsonb_build_array(jsonb_build_object('d', coalesce(r->>'pub', now()::text), 't', left(r->>'title',140), 'u', r->>'url', 's', st, 'n', r->>'name', 'c', r->>'ch')) || notes) - 10 end
    where id = wid;
    perform ip_watch_rescore(wid);
    if coalesce(r->>'name','') <> '' and r->>'stage' in ('rumor','confirmed','declined') then
      sig := sig || jsonb_build_array(jsonb_build_object('news_id', r->>'news_id', 'work', r->>'work', 'ch', r->>'ch', 'name', r->>'name', 'stage', r->>'stage', 'pub', r->>'pub'));
    end if;
  end loop;
  if jsonb_array_length(sig) > 0 then ns := cast_signal_add(sig); end if;
  return jsonb_build_object('new_works', nw, 'signals', ns);
end $$;

-- 뉴스와 커뮤니티 감시: 하루 4번(KST 9시, 13시, 18시, 22시 무렵)
select cron.schedule('dc-scout', '11 0,4,9,13 * * *', $c$select net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/scout', headers:=jsonb_build_object('Content-Type','application/json','Authorization',(select substring(command from 'Bearer [A-Za-z0-9._-]+') from cron.job where jobname='dc-recommend-w0')), body:='{}'::jsonb, timeout_milliseconds:=150000)$c$);
