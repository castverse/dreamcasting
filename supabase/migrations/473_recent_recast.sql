-- 473 최근 작품도 다시 캐스팅 (12/25 David 결정: "최근작도 다시 캐스팅하게 하자"). 250, 262, 308의 최근 원작 제외를 스위치로 끔
-- app_config recent_origin: block2y(2년 안에 나온 작품 막기), block_k2(리메이크는 15년 넘은 원작만), block_bio(실화는 15년 넘은 원작만, 그대로 켬)
insert into public.app_config(k, v) values ('recent_origin', '{"block2y":false,"block_k2":false,"block_bio":true}'::jsonb)
on conflict (k) do update set v = excluded.v;

create or replace function public.topic_too_recent(p_work jsonb, p_auto jsonb default null::jsonb)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select coalesce((select (v->>'block2y')::boolean from app_config where k = 'recent_origin'), false)
    and coalesce(
    coalesce(p_auto->>'src', '') not in ('prod', 'cast_signal', 'scout')
    and coalesce((p_auto->>'recent_ok')::boolean, false) = false
    and (
      (p_work->>'kind' in ('영화', '드라마')
        and case
          when coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date', '') ~ '^\d{4}-\d{2}-\d{2}'
            then left(coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date'), 10)::date > (now() - interval '24 months')::date
          when coalesce(p_work->>'year', '') ~ '^\d{4}'
            then left(p_work->>'year', 4)::int >= extract(year from now())::int - 1
          else false
        end)
      or (coalesce(p_work->'live'->>'date', '') ~ '^\d{4}-\d{2}-\d{2}'
        and left(p_work->'live'->>'date', 10)::date > (now() - interval '24 months')::date)
    ), false)
$function$;

create or replace function public.topic_remake_recent(p_cat text, p_work jsonb, p_auto jsonb default null::jsonb)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select coalesce((select case p_cat when 'bio' then coalesce((v->>'block_bio')::boolean, true) when 'k2' then coalesce((v->>'block_k2')::boolean, false) end
      from app_config where k = 'recent_origin'), p_cat = 'bio', false)
    and coalesce(p_cat in ('bio', 'k2')
    and coalesce(p_auto->>'src', '') not in ('prod', 'cast_signal', 'scout')
    and coalesce((p_auto->>'recent_ok')::boolean, false) = false
    and coalesce(p_work->>'year', '') ~ '^\d{4}'
    and left(p_work->>'year', 4)::int > extract(year from now())::int - 15, false)
$function$;

-- 이미 나온 작품은 원래 배우의 출연 기사가 계속 나옴. 그 배역을 연기한 배우(roles.orig)의 보도로 다시 캐스팅 투표가 마감되지 않게 함
create or replace function public.cs_match(sid bigint)
 returns text language plpgsql security definer set search_path to 'public'
as $function$
declare s cast_signal; tid text; rid bigint; wid bigint; pid bigint; n int; nm text; first boolean;
begin
  select * into s from cast_signal where id = sid; if s.id is null or s.status not in ('new','nomatch') then return s.status; end if;
  nm := cs_norm(s.name);
  select id into pid from people where cs_norm(name) = nm order by fans desc nulls last limit 1;
  if pid is null then select id into pid from people where public.cs_norm_arr(aliases) @> array[nm] order by fans desc nulls last limit 1; end if;
  select id into wid from work where cs_norm(title) = cs_norm(s.work) order by (year is null) desc, year desc nulls last limit 1;
  select t.id into tid from topics t
   where (cs_norm(t.title) = cs_norm(s.work) or cs_norm(t.work->>'title') = cs_norm(s.work)) and coalesce(t.auto->>'status','') <> 'pending'
   order by (t.closed_at is null) desc, t.season desc nulls last, t.created_at desc limit 1;
  if tid is not null and exists (select 1 from roles r where r.topic_id = tid and r.orig is not null
      and (cs_norm(r.orig) = nm or (pid is not null and r.orig_pid = pid))) then
    update cast_signal set topic_id = tid, role_id = null, work_id = coalesce(wid, work_id), person_id = coalesce(pid, person_id),
      status = 'applied', note = '원작 출연 배우' where id = sid;
    return 'applied';
  end if;
  if tid is not null then
    rid := s.role_id;
    if rid is not null and not exists(select 1 from roles where id = rid and topic_id = tid) then rid := null; end if;
    if rid is null and coalesce(s.ch,'') <> '' then
      select id into rid from roles where topic_id = tid and (cs_norm(ch) = cs_norm(s.ch) or cs_norm(orig) = cs_norm(s.ch) or cs_norm(ch) like '%' || cs_norm(s.ch) || '%') order by pos limit 1;
    end if;
    if rid is null then
      select count(distinct c.role_id), min(c.role_id) into n, rid from candidates c join roles r on r.id = c.role_id where r.topic_id = tid and cs_norm(c.name) = nm;
      if n <> 1 then rid := null; end if;
    end if;
  end if;
  update cast_signal set topic_id = tid, role_id = rid, work_id = coalesce(wid, work_id), person_id = coalesce(pid, person_id),
    status = case when tid is null then 'nomatch' when rid is null then 'new' when stage = 'confirmed' then 'new' else 'applied' end
   where id = sid;
  if rid is not null and s.stage in ('rumor','declined') then
    first := not exists(select 1 from cast_signal x where x.role_id = rid and cs_norm(x.name) = nm and x.stage = s.stage and x.id <> sid and x.status = 'applied');
    if s.stage = 'rumor' then update roles set rumor_at = least(coalesce(rumor_at, s.pub), s.pub) where id = rid and stage in ('dream','rumor'); end if;
    if first then
      update roles set events = coalesce(events,'[]'::jsonb) || jsonb_build_array(jsonb_build_object('d', to_char(s.pub at time zone 'Asia/Seoul','YYYY-MM-DD'), 't', s.name || case when s.stage = 'rumor' then ' 출연 검토 보도' else ' 출연 고사 보도' end, 'news', s.news_id)) where id = rid;
    end if;
  end if;
  if rid is not null and s.stage = 'confirmed' then perform cs_close(sid); end if;
  return (select status from cast_signal where id = sid);
end $function$;

-- 사람이 후보를 다시 보기 전에는 저절로 열리지 않게(예전에 자동으로 열렸다 닫힌 최근작)
update public.app_config set v = jsonb_set(v, '{skip}', (select jsonb_agg(distinct x) from jsonb_array_elements(coalesce(v->'skip', '[]'::jsonb)
  || '["aut293610","aum608067","aut289517","aum1551025","aum1083381","aum1543469"]'::jsonb) x)) where k = 'round_fill';

-- 숨겨 둔 최근작과 리메이크는 승인 대기로. 재혼 황후는 따로 엶, 실화는 그대로 숨김
update public.topics set auto = (auto - 'hide') || jsonb_build_object('status', 'pending', 'unhid', auto->'hide')
 where auto->>'status' = 'excluded' and cat <> 'bio' and id <> 'rhh' and auto->'hide'->>'reason' in ('too_recent', 'remake_recent');

-- 재혼 황후: 공개된 드라마의 배역 넷을 다시 캐스팅하는 판으로(원작 배우를 orig로)
update public.roles set stage = 'dream', orig = actor, actor = null,
  events = (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(events) e where e->>'t' in ('캐스팅 라인업 공개', '디즈니+ 공개'))
 where topic_id = 'rhh' and stage = 'airing';
update public.topics set cat = 'k2', info = '2026년 한국 드라마', src_medium = '드라마',
  work = work || jsonb_build_object('region', 'kr', 'cast', '[{"ch":"나비에","name":"신민아"},{"ch":"소비에슈","name":"주지훈"},{"ch":"하인리","name":"이종석"},{"ch":"라스타","name":"이세영"}]'::jsonb),
  auto = (auto - 'hide') || jsonb_build_object('status', 'pending', 'src', 'pick', 'at', now(), 'unhid', auto->'hide')
 where id = 'rhh';
