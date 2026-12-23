-- 회원 정보를 밖에서 목록으로 읽지 못하게 (12/23)
-- profiles를 포함한 회원 활동 표 12개는 본인 줄만 직접 읽음. 남에게 보여 줄 것은 보기(v_*)와 RPC로만.
-- 보기에서 user_id(v_leaders는 id)는 본인 줄에만 채우고 남의 줄은 비움. 화면은 "내 것인지" 비교에만 써서 그대로 동작.
-- 되돌리기: down/413_member_lock.down.sql. 데이터는 바꾸지 않음.

set local lock_timeout = '3s';

-- 1. 보기: 본인만 읽는 표 위에서도 남의 글과 이름이 보이게 만든 사람 권한으로 읽음(가리는 조건은 보기 안에)
create or replace view public.v_sheets with (security_invoker = false, security_barrier = true) as
 select s.id, s.topic_id, s.picks, s.likes, s.updated_at, p.nickname,
    case when s.user_id = (select auth.uid()) then s.user_id end as user_id,
    s.reason,
    case when s.poster_hidden then null::text else s.poster_url end as poster_url,
    s.poster_kind
   from sheets s join profiles p on p.id = s.user_id
  where s.user_id = (select auth.uid()) or can_see(s.topic_id);

create or replace view public.v_comments with (security_invoker = false) as
 select c.id, c.role_id, c.pick, c.body, c.likes, c.created_at, p.nickname,
    case when c.user_id = (select auth.uid()) then c.user_id end as user_id
   from comments c join profiles p on p.id = c.user_id;

create or replace view public.v_dpicks with (security_invoker = false) as
 select d.role_id, d.candidate_id, p.nickname,
    case when d.user_id = (select auth.uid()) then d.user_id end as user_id
   from director_picks d join profiles p on p.id = d.user_id;

create or replace view public.v_chem_notes with (security_invoker = false) as
 select c.id, c.a, c.b, c.body, c.url, c.likes, c.created_at, p.nickname,
    case when c.user_id = (select auth.uid()) then c.user_id end as user_id
   from chem_notes c join profiles p on p.id = c.user_id;

-- 비공개 회원은 이름만 보이는 것이 규칙(user_page)이라 포인트가 나오는 순위에서 뺌(본인에게는 보임)
create or replace view public.v_leaders as
 select case when id = (select auth.uid()) then id end as id, nickname, points, fame
   from profiles
  where not coalesce(private, false) or id = (select auth.uid())
  order by fame desc, points desc
  limit 20;

-- 2. 표: 본인 줄만
do $$
declare x record;
begin
  for x in select * from (values
    ('profiles','public read','id'), ('sheets','public read','user_id'), ('comments','public read','user_id'),
    ('comment_likes','public read','user_id'), ('chem_notes','public read','user_id'), ('director_picks','public read','user_id'),
    ('sheet_likes','public read','user_id'), ('collection','public read','user_id'), ('fan_posts','public read','user_id'),
    ('metric_reports','public read','user_id'), ('fl_honor','public read','user_id'), ('thread_comments','members read','user_id')
  ) v(t, pol, col) loop
    execute format('alter policy %I on public.%I using (%I = (select auth.uid()))', x.pol, x.t, x.col);
    execute format('alter policy %I on public.%I rename to %I', x.pol, x.t, 'own read');
  end loop;
end $$;

-- 3. 보기로는 읽기만. 지금은 조인과 limit 때문에 쓸 수 없지만, 정의가 바뀌어도 만든 사람 권한으로 쓰이지 않게
revoke insert, update, delete, truncate on public.v_sheets, public.v_comments, public.v_dpicks, public.v_chem_notes, public.v_leaders, public.v_thread, public.v_fan_posts from anon, authenticated;
