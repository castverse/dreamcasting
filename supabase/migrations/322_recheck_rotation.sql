-- 12/14 David: (1) 같은 질문 다시 묻기(k-질문, 일관성 검사) (2) 이번 주 시즌 판은 세트에 남기되 첫자리는 돌아가며
-- (1) 덱에서 이미 고른 배역을 몇 장 뒤에 후보 순서를 바꿔 한 번 더 물음. 다시 고른 답은 표를 바꾸지 않고 vote_recheck에만 남김
create table if not exists public.vote_recheck (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  role_id bigint not null,
  first_cid bigint,
  re_cid bigint not null,
  same boolean,
  first_pos int,
  re_pos int,
  gap_s int,
  created_at timestamptz not null default now()
);
create index if not exists vote_recheck_user on public.vote_recheck (user_id, created_at desc);
alter table public.vote_recheck enable row level security;

create or replace function public.recheck_log(p_rid bigint, p_cid bigint, p_pos int default null, p_first_pos int default null, p_gap int default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); f bigint; s boolean;
begin
  if u is null then return jsonb_build_object('ok', false); end if;
  if (select count(*) from vote_recheck where user_id = u and created_at > now() - interval '1 day') >= 30 then return jsonb_build_object('ok', false, 'why', 'limit'); end if;
  select candidate_id into f from votes where role_id = p_rid and user_id = u;
  if f is null and exists(select 1 from role_keep where role_id = p_rid and user_id = u) then f := -p_rid; end if;
  if f is null then return jsonb_build_object('ok', false, 'why', 'novote'); end if;
  s := (f = p_cid);
  insert into vote_recheck(user_id, role_id, first_cid, re_cid, same, first_pos, re_pos, gap_s) values (u, p_rid, f, p_cid, s, p_first_pos, p_pos, p_gap);
  return jsonb_build_object('ok', true, 'same', s);
end $$;
revoke all on function public.recheck_log(bigint, bigint, int, int, int) from public;
grant execute on function public.recheck_log(bigint, bigint, int, int, int) to authenticated;

-- 사람마다 같은 답 비율. 3번 이상 다시 물은 사람만 신뢰 판정(reliable: 2/3 이상 같음). 데이터 상품은 이 값으로 가려 쓸 수 있음
create or replace view mart.user_reliability as
  select r.user_id, count(*) as n, count(*) filter (where r.same) as same_n,
    round(avg(case when r.same then 1 else 0 end)::numeric, 3) as same_rate,
    case when count(*) >= 3 then avg(case when r.same then 1 else 0 end) >= 0.66 end as reliable,
    max(r.created_at) as last_at
  from public.vote_recheck r join public.profiles p on p.id = r.user_id
  where p.test_tag is null
  group by r.user_id;

-- (2) 시즌 판 가산점 400은 그대로(세트에 남김), 시즌 판끼리는 사람과 날마다 0~59점 흔들어 첫자리를 돌림
do $$
declare d text;
begin
  d := pg_get_functiondef('public.vote_deck(integer,text)'::regprocedure);
  if position('then 400 else 0 end' in d) = 0 then raise exception 'vote_deck 정의가 예상과 다름'; end if;
  d := replace(d, 'then 400 else 0 end', 'then 400 + (abs(hashtext(b.id || ''sp'' || (now() at time zone ''Asia/Seoul'')::date::text || coalesce(auth.uid()::text, ''''))) % 60) else 0 end');
  execute d;
end $$;
