-- 369 조용한 게스트 계정(12/18 David): 계정이 필요한 행동(촉, 리그, 글쓰기, 배합표 등)을 처음 하면 로그인 창 없이
-- 이메일 없는 계정을 자동으로 만듦(화면 src/live_gacct.js, 서버는 기존 save_member_start 그대로, member_kind saved, 테스트 표시 없음).
-- 계정을 여러 개 만들어 순위를 올리는 것을 막으려고, 저장(저장 코드, 구글, 카카오, Apple, 내 AI 연결)하지 않은 게스트 계정은 촉 순위와 리그 순위에서 뺌.
-- 본인 순위(me)는 그대로 보여 주되 saved false를 함께 돌려줘 화면이 "저장하면 순위에 올라가요"를 안내함.

create or replace function public._acct_saved(u uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (select not coalesce(au.is_anonymous, false) from auth.users au where au.id = u), false)
    or exists (select 1 from guest_save g where g.user_id = u)
    or exists (select 1 from agents a where a.owner = u and a.provider <> 'house' and a.revoked_at is null)
$$;
revoke execute on function public._acct_saved(uuid) from public, anon, authenticated;

create or replace function public.pm_rank(days integer default 7)
returns jsonb language sql stable security definer set search_path = public as $$
  with s as (
    select b.user_id, count(*) filter (where b.result = 'win') hit, count(*) done, coalesce(sum(b.payout) filter (where b.result = 'win'), 0) won
    from pm_bet b join pm_market m on m.id = b.market_id
    where b.result in ('win','lose') and m.resolve_at > now() - make_interval(days => greatest(1, least(days, 90)))
    group by b.user_id),
  r as (select s.*, rank() over (order by hit desc, (hit::numeric / done) desc, won desc) rk from s where done >= 2 and public._acct_saved(s.user_id)),
  me as (select s.* from s where s.user_id = auth.uid())
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object('rk', r.rk, 'nick', p.nickname, 'hit', r.hit, 'done', r.done) order by r.rk)
      from (select * from r order by rk limit 10) r join profiles p on p.id = r.user_id), '[]'::jsonb),
    'me', coalesce((select jsonb_build_object('rk', r.rk, 'hit', r.hit, 'done', r.done, 'saved', true) from r where r.user_id = auth.uid()),
                   (select jsonb_build_object('rk', null, 'hit', me.hit, 'done', me.done, 'saved', false) from me where not public._acct_saved(me.user_id))),
    'n', (select count(*) from r))
$$;

create or replace function public.fl_board(lim integer default 20)
returns jsonb language sql stable security definer set search_path = public as $$
  with b as (
    select x.*, rank() over (order by x.rk) rk2 from fl_rank(fl_round()) x where public._acct_saved(x.user_id))
  select coalesce(jsonb_agg(jsonb_build_object('rank', b.rk2, 'nickname', p.nickname, 'pts', b.pts, 'fans', b.fans, 'me', b.user_id = auth.uid()) order by b.rk2, p.nickname), '[]'::jsonb)
  from (select * from b order by rk2 limit least(greatest(lim, 1), 50)) b join profiles p on p.id = b.user_id
$$;

-- 화면용: 내 계정이 저장됐는지(저장 코드, 구글, 카카오, Apple, 내 AI)와 저장 코드가 있는지
create or replace function public.my_acct()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'saved', public._acct_saved(auth.uid()),
    'code', exists (select 1 from guest_save g where g.user_id = auth.uid()),
    'anon', coalesce((select au.is_anonymous from auth.users au where au.id = auth.uid()), false),
    'kind', (select p.member_kind from profiles p where p.id = auth.uid())) end
$$;
grant execute on function public.my_acct() to authenticated;
