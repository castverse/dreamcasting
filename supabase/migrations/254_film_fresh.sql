-- 254 (12/10 David): 배우 필모를 항상 최신, 공식, 정확하게
-- 문제: 필모(people.profile)는 배우 페이지를 열 때만 TMDB에서 받았고, 화면은 profile.v가 6이면 다시 받지 않아 오래된 필모가 그대로 남았음.
--       출연 확정 기사(cast_signal confirmed)는 소식으로만 남고 필모에는 들어가지 않았음.
-- 1) person_upcoming(pid): 공식 출연 확정 보도(오보로 거른 것 제외)를 "출연 확정, 공개 전" 줄로. 필모에 같은 제목이 이미 있으면 빼서 TMDB 정보로 자연스럽게 넘어감
--    검토 단계 소문(rumor)은 필모에 넣지 않음(소식에만)
-- 2) film_refresh_kick(n): 7일 넘은 필모를 meta로 다시 받음. 후보로 올라 있거나 팬이 있거나 최근 확정 보도가 있는 배우 먼저.
--    확정 보도가 필모 저장 시각보다 새로운 배우를 먼저(그사이 화면에는 1의 확정 줄이 보임)
-- 3) cron dc-film-refresh: 2시간마다 10명(하루 최대 120명). TMDB 호출 위주이고 AI는 한국 작품 배역명 한글화(영구 캐시)에만 씀

create or replace function public.person_upcoming(pid bigint)
returns jsonb language sql stable security definer set search_path = public as $$
  with p as (select id, name, profile from people where id = pid),
  have as (
    select cs_norm(w->>'title') t from p, jsonb_array_elements(coalesce(p.profile->'works', '[]'::jsonb)) w
  ),
  -- 같은 이름 배우가 여럿이면 이름만으로는 잇지 않음(person_id로 이어진 보도만)
  solo as (select count(*) = 1 ok from people q, p where q.name = p.name),
  raw as (
    select coalesce(t.title, s.work) title, coalesce(s.topic_id, cs_norm(s.work)) k, s.ch, coalesce(s.pub, s.created_at) at,
      n.url, n.source, n.title nt
    from cast_signal s cross join p cross join solo
    left join topics t on t.id = s.topic_id
    left join news_item n on n.id = s.news_id
    where s.stage = 'confirmed' and coalesce(s.status, '') <> 'rejected'
      and (s.person_id = p.id or (s.person_id is null and s.name = p.name and solo.ok))
      and coalesce(s.pub, s.created_at) > now() - interval '2 years'
      and coalesce(n.hidden, false) = false
  ),
  one as (  -- 작품마다 한 줄: 배역명이 있는 보도, 그다음 최신 보도
    select distinct on (k) title, k, ch, at, url, source, nt from raw
    order by k, (ch is not null and ch <> '') desc, at desc
  ),
  -- 줄임말, 부제 차이는 긴 제목 하나로: "찐한 고백"과 "찐한 고백: 183Hz"(앞부분 같음), "궁개꽃"과 "궁에는 개꽃이 산다"(5글자 이하 줄임말의 글자가 순서대로 들어 있음)
  titles as (select title t from one union all select h.t from have h where h.t is not null),
  keep as (
    select o.* from one o
    where not exists (select 1 from titles x where char_length(cs_norm(x.t)) > char_length(cs_norm(o.title))
                      and (position(cs_norm(o.title) in cs_norm(x.t)) = 1
                        or (char_length(cs_norm(o.title)) between 2 and 5 and cs_norm(x.t) ~ ('^' || regexp_replace(cs_norm(o.title), '(.)', '\1.*', 'g')))))
  )
  select coalesce(jsonb_agg(jsonb_build_object('title', title, 'ch', nullif(ch, ''), 'at', at,
      'src', coalesce(source, case when url is null then 'TMDB 제작 정보' end), 'url', url, 'nt', nt) order by at desc), '[]'::jsonb)
  from keep where cs_norm(title) not in (select t from have where t is not null)
$$;
grant execute on function public.person_upcoming(bigint) to anon, authenticated;

create or replace function public.film_refresh_kick(n int default 10)
returns int language plpgsql security definer set search_path = public as $$
declare auth text; k int := 0; r record;
begin
  select substring(command from 'Bearer [^"'']+') into auth from cron.job where jobname = 'dc-kobis-daily';
  if auth is null then return 0; end if;
  for r in
    with pool as (
      select p.id, p.profile_at,
        (select max(coalesce(s.pub, s.created_at)) from cast_signal s where s.stage = 'confirmed' and coalesce(s.status, '') <> 'rejected' and (s.person_id = p.id or (s.person_id is null and s.name = p.name))) cs_at,
        exists (select 1 from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
                where c.person_id = p.id and c.in_set and t.closed_at is null) live,
        coalesce(p.fans, 0) fans
      from people p
      where p.died is null and p.tmdb_id is not null
    )
    select id from pool
    where (live or fans > 0 or cs_at > now() - interval '60 days')
      and (profile_at is null or profile_at < now() - interval '7 days')
    order by (cs_at is not null and (profile_at is null or cs_at > profile_at)) desc, live desc, fans desc, profile_at nulls first
    limit greatest(1, least(n, 30))
  loop
    perform net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/meta',
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', auth),
      body := jsonb_build_object('person', r.id), timeout_milliseconds := 60000);
    k := k + 1;
  end loop;
  return k;
end $$;
revoke all on function public.film_refresh_kick(int) from public, anon, authenticated;

select cron.schedule('dc-film-refresh', '23 */2 * * *', 'select public.film_refresh_kick(10)');
