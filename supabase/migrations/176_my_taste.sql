-- 12/5: 나 탭 "내 캐스팅 성향" 카드. 내 표에서 성향 숫자를 뽑고, 아직 안 고른 열린 판 중 나에게 맞는 판을 이유와 함께 추천
create or replace function public.my_taste(lim int default 3)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with me as (select auth.uid() u),
  mv as (
    select v.role_id, c.name pick, r.slot, r.orig, r.ch, t.id tid, t.title, t.cat, coalesce(t.work->'genres','[]'::jsonb) g
    from votes v join me on v.user_id = me.u join candidates c on c.id = v.candidate_id join roles r on r.id = v.role_id join topics t on t.id = r.topic_id
  ),
  fav as (select pick, count(*) n from mv group by pick order by n desc, pick limit 5),
  cats as (select cat, count(distinct tid) n from mv group by cat order by n desc),
  gen as (select x g, count(*) n from mv, jsonb_array_elements_text(mv.g) x where x <> '드라마' group by x order by n desc limit 5),
  -- 1위와 일치: 내가 고른 후보가 그 배역 1위인 비율
  top1 as (
    select mv.role_id, (select c2.name from candidates c2 left join votes v2 on v2.candidate_id = c2.id where c2.role_id = mv.role_id group by c2.id, c2.name order by count(v2.*) desc, c2.id limit 1) = mv.pick hit
    from mv
  ),
  done as (select distinct tid from mv),
  cand as (
    select t.id tid, t.title, t.cat, t.work,
      (select string_agg(distinct c.name, ', ') from roles r join candidates c on c.role_id = r.id where r.topic_id = t.id and c.in_set and c.name in (select pick from fav)) favs,
      (select count(*) from jsonb_array_elements_text(coalesce(t.work->'genres','[]'::jsonb)) x where x in (select g from gen)) gn,
      (t.cat = (select cat from cats limit 1)) samecat,
      t.closes_at
    from topics t
    where t.closed_at is null and t.opens_at <= now() and coalesce(t.closes_at, now() + interval '1 day') > now()
      and t.id not in (select tid from done)
      and exists(select 1 from roles r where r.topic_id = t.id and r.stage in ('dream','rumor'))
  ),
  rec as (
    select tid, title, cat, work->>'poster' poster, favs, gn, samecat,
      (case when favs is not null then 3 else 0 end) + gn * 0.8 + (case when samecat then 1 else 0 end)
      + (case when closes_at is not null and closes_at < now() + interval '3 days' then 0.5 else 0 end) + random() * 0.3 s
    from cand
  )
  select case when (select u from me) is null then null else jsonb_build_object(
    'votes', (select count(*) from mv),
    'works', (select count(distinct tid) from mv),
    'actors', (select count(distinct pick) from mv),
    'fav', (select coalesce(jsonb_agg(jsonb_build_object('name', pick, 'n', n)), '[]') from fav),
    'cats', (select coalesce(jsonb_agg(jsonb_build_object('cat', cat, 'n', n)), '[]') from cats),
    'genres', (select coalesce(jsonb_agg(jsonb_build_object('g', g, 'n', n)), '[]') from gen),
    'lead', (select count(*) from mv where slot in ('male_lead','female_lead','lead')),
    'sub', (select count(*) from mv where slot in ('male_sub','female_sub','support')),
    'orig_n', (select count(*) from mv where orig is not null and orig <> ''),
    'orig_same', (select count(*) from mv where orig is not null and orig = pick),
    'top1', (select count(*) filter (where hit) from top1),
    'next', (select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'title', title, 'cat', cat, 'poster', poster, 'favs', favs, 'gn', gn, 'samecat', samecat) order by s desc), '[]') from (select * from rec order by s desc limit greatest(1, least(lim, 6))) z)
  ) end
$$;
grant execute on function public.my_taste(int) to anon, authenticated;
