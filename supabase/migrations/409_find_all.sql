-- 전체 검색(12/22 David): 열린 투표 배역과 판, 촉, VS, 팬 이야기, 소식을 이름과 글로 찾음. 작품, 배우, 배역은 예전 그대로 arc_find
-- 득표, 확률, 순위는 돌려주지 않음(데이터 해자). 숨긴 판과 초안, 후보에서 내린 배우, 내린 글, 사건 사고 기사는 나오지 않음
-- 팬 라운지 글은 그 배우의 팬에게만
-- 닉네임 검색 허용(12/22 David: 스스로 켠 회원만). 처음에는 모두 꺼짐
-- 게스트로 시작해 구글, 카카오를 이은 사람(saved)도 켤 수 있음. 이 계정은 비공개가 기본이라 프로필에는 닉네임과 그림만 보임
alter table public.profiles add column if not exists findable boolean not null default false;
create or replace function public._can_findable(u uuid) returns boolean
 language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from profiles p join auth.users a on a.id = p.id
    where p.id = u and p.nickname is not null and p.test_tag is null and not coalesce(a.is_anonymous, false)
      and (p.member_kind = 'human' and not coalesce(p.private, false) or p.member_kind = 'saved')
      and exists (select 1 from auth.identities i where i.user_id = u and i.provider in ('google', 'kakao', 'apple'))) $f$;
revoke all on function public._can_findable(uuid) from public, anon, authenticated;
create or replace function public.findable_get() returns jsonb
 language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('can', coalesce(_can_findable(auth.uid()), false), 'on', coalesce((select findable from profiles where id = auth.uid()), false)) $f$;
create or replace function public.findable_set(p_on boolean) returns boolean
 language plpgsql security definer set search_path to 'public' as $f$
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  if coalesce(p_on, false) and not _can_findable(auth.uid()) then raise exception '구글이나 카카오로 로그인한 회원만 켤 수 있어요'; end if;
  update profiles set findable = coalesce(p_on, false) where id = auth.uid();
  return coalesce(p_on, false);
end $f$;
revoke all on function public.findable_get() from public, anon;
revoke all on function public.findable_set(boolean) from public, anon;
grant execute on function public.findable_get() to authenticated;
grant execute on function public.findable_set(boolean) to authenticated;

create or replace function public.find_more(q text)
 returns jsonb
 language plpgsql
 volatile security definer
 set search_path to 'public'
as $function$
declare
  s text := left(btrim(coalesce(q,'')), 40); n text := dc_norm(left(btrim(coalesce(q,'')), 40));
  tk text[]; u uuid := auth.uid(); who bigint; v_vote jsonb; v_chok jsonb; v_talk jsonb; v_news jsonb; v_vs jsonb; al jsonb; v_user jsonb;
begin
  if n = '' then return '{}'::jsonb; end if;
  perform api_quota_hit('find_more', 1500, 4000);
  select array_agg(x) into tk from (select dc_norm(w) x from regexp_split_to_table(s, '\s+') w) z where x <> '';
  select p.id into who from people p where (p.name = s or s = any(p.aliases)) and p.merged_into is null and not coalesce(p.blocked, false)
    and not exists (select 1 from person_screen ps where ps.person_id = p.id and ps.status = 'hidden')
    order by (p.name = s) desc, p.pop desc nulls last limit 1;

  -- 열린 투표: 작품 제목이 맞으면 판 하나, 배역이나 후보 이름이 맞으면 그 배역
  with t as materialized (
    select id, title, cat, work, closes_at, dc_norm(title || ' ' || coalesce(work->>'original','')) h from topics
    where closed_at is null and opens_at <= now() and now() < closes_at
      and coalesce(auto->>'status','approved') = 'approved' and not coalesce(auto ? 'hide', false)),
  tt as (select t.*, case when dc_norm(title) = n then 0 else 1 end o from t
    where case when char_length(n) < 2 then dc_norm(title) = n else (select bool_and(strpos(t.h, x) > 0) from unnest(tk) x) end),
  rr as (select t.*, r.id rid, r.ch, r.pos, c.cid, c.cname from t join roles r on r.topic_id = t.id and r.slot is not null and r.stage in ('dream','rumor')
    left join lateral (select c.id cid, c.name cname from candidates c left join people p on p.id = c.person_id
      where c.role_id = r.id and c.in_set and not coalesce(p.blocked, false)
        and not exists (select 1 from person_screen ps where ps.person_id = c.person_id and ps.status = 'hidden')
        and (c.person_id = who or (select bool_and(strpos(dc_norm(c.name), x) > 0) from unnest(tk) x)) order by (c.person_id = who) desc nulls last limit 1) c on true
    where char_length(n) >= 2 and t.id not in (select id from tt)
      and (c.cid is not null or (select bool_and(strpos(dc_norm(r.ch) || t.h, x) > 0) from unnest(tk) x))),
  one as (select distinct on (id) * from rr order by id, (cid is not null) desc, pos)
  select jsonb_agg(jsonb_build_object('tid', id, 't', title, 'cat', cat, 'p', work->>'poster', 'rid', rid, 'ch', ch, 'cid', cid, 'c', cname) order by o, closes_at) into v_vote
    from (select id, title, cat, work, closes_at, null::bigint rid, null::text ch, null::bigint cid, null::text cname, o from tt
      union all select id, title, cat, work, closes_at, rid, ch, cid, cname, 2 from one order by 10, 5 limit 9) z;
  if char_length(n) < 2 then return jsonb_build_object('vote', coalesce(v_vote, '[]')); end if;

  -- 열린 촉
  select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'q', mq, 't', title, 'ch', ch, 'a', na, 'b', nb) order by closes_at) into v_chok from (
    select m.id, m.kind, m.q mq, t.title, r.ch, coalesce(ca.name, m.la) na, coalesce(cb.name, m.lb) nb, m.closes_at
    from pm_market m left join topics t on t.id = m.topic_id left join roles r on r.id = m.role_id
      left join candidates ca on ca.id = m.a left join candidates cb on cb.id = m.b
    where m.status = 'open' and m.closes_at > now()
      and (m.topic_id is null or (t.closed_at is null and t.opens_at <= now() and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false)))
      and coalesce(ca.in_set, true) and coalesce(cb.in_set, true)
      and (u is null or not exists (select 1 from pm_bet b where b.market_id = m.id and b.user_id = u))
      and (select bool_and(strpos(dc_norm(concat_ws(' ', m.q, t.title, r.ch, ca.name, cb.name, m.la, m.lb)), x) > 0) from unnest(tk) x)
    order by m.closes_at limit 6) z;

  -- VS: 이름이 똑같은 배우가 걸린 대결 하나
  if who is not null then al := actor_links(who); v_vs := al->'vs'; end if;

  -- 팬 이야기
  select jsonb_agg(jsonb_build_object('k', k, 'id', id, 'tid', tid, 'pid', pid, 't', title, 'ch', ch, 'c', cand, 'body', body, 'nick', nick, 'at', at) order by at desc) into v_talk from (
    select * from (
      select 'topic' k, c.id, c.topic_id tid, null::bigint pid, t.title, r.ch, case when ca.in_set then ca.name end cand, left(c.body, 200) body, p.nickname nick, c.created_at at
      from thread_comments c join topics t on t.id = c.topic_id left join profiles p on p.id = c.user_id
        left join roles r on r.id = c.role_id left join candidates ca on ca.id = c.cand_id
      where c.parent_id is null and not c.deleted and not c.hidden and c.ckey = '00000000000000000000000000000000'
        and coalesce(t.opens_at, now()) <= now() and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false)
        and (c.cand_id is null or ca.in_set)
        and (select bool_and(strpos(dc_norm(concat_ws(' ', c.body, t.title, r.ch, ca.name)), x) > 0) from unnest(tk) x)
      union all
      select 'fan', f.id, null, f.person_id, pe.name, null, null, left(f.body, 200), p.nickname, f.created_at
      from fan_posts f join people pe on pe.id = f.person_id left join profiles p on p.id = f.user_id
      where u is not null and exists (select 1 from fan_follows ff where ff.user_id = u and ff.person_id = f.person_id)
        and f.parent_id is null and not f.hidden and not coalesce(pe.blocked, false)
        and not exists (select 1 from person_screen ps where ps.person_id = pe.id and ps.status = 'hidden')
        and (select bool_and(strpos(dc_norm(concat_ws(' ', f.body, pe.name)), x) > 0) from unnest(tk) x)) a
    order by at desc limit 6) z;

  -- 소식(30일, 사건 사고 제외). 모양은 news_feed와 같게 해서 소식 창을 그대로 씀
  select jsonb_agg(to_jsonb(z) - 'o' order by z.o, z.pub desc nulls last) into v_news from (
    select n1.id, n1.url, n1.kind, n1.title, n1.source, n1.pub, n1.media, n1.thumb, n1.summary, n1.tids, n1.names,
      (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'cat', t.cat, 'wk', coalesce(t.work->>'tmdb', t.work->>'title', t.title), 'y', t.work->>'year',
          'open', t.closed_at is null and (t.closes_at is null or t.closes_at > now()))), '[]'::jsonb)
        from topics t where t.id = any(n1.tids) and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false)) topics,
      case when n1.link_check is null then null else jsonb_build_object('works', n1.link_check->'works', 'medium', n1.link_check->'medium') end lc,
      case when (select bool_and(strpos(dc_norm(concat_ws(' ', n1.title, array_to_string(n1.names, ' '))), x) > 0) from unnest(tk) x) then 0 else 1 end o
    from news_item n1
    where not n1.hidden and n1.pub > now() - interval '30 days' and n1.kind is distinct from 'incident'
      and (select bool_and(strpos(dc_norm(concat_ws(' ', n1.title, array_to_string(n1.names, ' '), n1.summary)), x) > 0) from unnest(tk) x)
    order by o, n1.pub desc nulls last limit 6) z;

  -- 회원: 스스로 켠 사람만(profiles.findable), 닉네임과 프로필 그림만. 게스트, 저장 코드 계정, 시험 계정, AI 계정, 비공개 회원은 제외
  select jsonb_agg(jsonb_build_object('n', nickname, 'av', avatar) order by o, char_length(nickname), nickname) into v_user from (
    select p.nickname, p.avatar, case when dc_norm(p.nickname) = n then 0 else 1 end o from profiles p
    where p.findable and _can_findable(p.id) and strpos(dc_norm(p.nickname), n) > 0 order by 3, char_length(p.nickname), 1 limit 6) z;

  return jsonb_build_object('user', coalesce(v_user,'[]'), 'vote', coalesce(v_vote,'[]'), 'chok', coalesce(v_chok,'[]'), 'vs', v_vs, 'talk', coalesce(v_talk,'[]'), 'news', coalesce(v_news,'[]'));
end $function$;
revoke all on function public.find_more(text) from public;
grant execute on function public.find_more(text) to anon, authenticated, service_role;

-- 촉 하나(검색, 공유 주소, 배우 페이지에서 연 촉이 목록 상한 밖이면 화면에 못 나오던 것). 모양은 pm_feed 한 줄과 같음
create or replace function public.pm_one(p_id bigint)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select jsonb_build_object('id', m.id, 'kind', m.kind, 'q', m.q, 'role_id', m.role_id, 'topic_id', m.topic_id, 'title', t.title, 'cat', t.cat, 'ch', ro.ch, 'closes_at', m.closes_at, 'resolve_at', m.resolve_at,
      'a', jsonb_build_object('id', ca.id, 'name', coalesce(ca.name, m.la), 'img', m.ia), 'b', jsonb_build_object('id', cb.id, 'name', coalesce(cb.name, m.lb), 'img', m.ib),
      'now', m.ref->'now', 'res', m.ref->>'res',
      'sa', (select coalesce(sum(stake),0) from pm_bet where market_id = m.id and side = 'a'),
      'sb', (select coalesce(sum(stake),0) from pm_bet where market_id = m.id and side = 'b'),
      'n', (select count(*) from pm_bet where market_id = m.id),
      'hist', (select coalesce(jsonb_agg(jsonb_build_array(extract(epoch from at)::bigint, round(pa,3)) order by at), '[]'::jsonb) from (select * from pm_tick where market_id = m.id order by at desc limit 40) h),
      'ord', 0, 'pri', 0)
  from pm_market m left join topics t on t.id = m.topic_id left join roles ro on ro.id = m.role_id
    left join candidates ca on ca.id = m.a left join candidates cb on cb.id = m.b
  where m.id = p_id and m.status = 'open' and m.closes_at > now() and (m.kind <> 'role' or t.closed_at is null)
    and coalesce(ca.in_set, true) and coalesce(cb.in_set, true) and not coalesce(t.auto ? 'hide', false)
    and (auth.uid() is null or not exists (select 1 from pm_bet where market_id = m.id and user_id = auth.uid()))
$function$;
revoke all on function public.pm_one(bigint) from public;
grant execute on function public.pm_one(bigint) to anon, authenticated, service_role;
