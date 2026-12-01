-- 135 4단계(플랫폼 설계 리뷰): 제안판, 주간 광장 리포트, 배우 변신 지수

-- ---------- 제안판: "이 작품도 판으로 열어 주세요" ----------
create table if not exists public.proposal (
  id bigserial primary key, user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 40), kind text not null default 'remake' check (kind in ('remake','ip','hot','etc')),
  note text not null default '' check (char_length(note) <= 140),
  likes int not null default 0, reports int not null default 0,
  status text not null default 'open' check (status in ('open','accepted','rejected','hidden')),
  topic_id text references public.topics(id) on delete set null, created_at timestamptz not null default now()
);
create unique index if not exists proposal_title_open on public.proposal (lower(regexp_replace(title, '\s+', '', 'g'))) where status in ('open','accepted');
create table if not exists public.proposal_like (user_id uuid not null references public.profiles(id) on delete cascade, proposal_id bigint not null references public.proposal(id) on delete cascade,
  on_ boolean not null default true, created_at timestamptz not null default now(), primary key (user_id, proposal_id));
create table if not exists public.proposal_report (user_id uuid not null references public.profiles(id) on delete cascade, proposal_id bigint not null references public.proposal(id) on delete cascade,
  reason text not null default '', created_at timestamptz not null default now(), primary key (user_id, proposal_id));
alter table public.proposal enable row level security;
alter table public.proposal_like enable row level security;
alter table public.proposal_report enable row level security;

create or replace function public.prop_add(t text, k text default 'remake', n text default '') returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); id_ bigint; ex record;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 제안해 주세요'; end if;
  t := btrim(coalesce(t, '')); n := btrim(coalesce(n, ''));
  if char_length(t) < 1 or char_length(t) > 40 then raise exception '작품 이름은 40자까지 적어 주세요'; end if;
  if char_length(n) > 140 then raise exception '한마디는 140자까지예요'; end if;
  if text_bad(t || ' ' || n) is not null then raise exception '쓸 수 없는 말이 있어요'; end if;
  if k not in ('remake','ip','hot','etc') then k := 'etc'; end if;
  if (select count(*) from proposal where user_id = u and created_at > now() - interval '1 day') >= 3 then raise exception '제안은 하루 3개까지 할 수 있어요'; end if;
  select id, title, status into ex from proposal where lower(regexp_replace(title, '\s+', '', 'g')) = lower(regexp_replace(t, '\s+', '', 'g')) and status in ('open','accepted') limit 1;
  if ex.id is not null then
    insert into proposal_like(user_id, proposal_id) values (u, ex.id) on conflict (user_id, proposal_id) do update set on_ = true;
    update proposal set likes = (select count(*) from proposal_like where proposal_id = ex.id and on_) where id = ex.id;
    return jsonb_build_object('id', ex.id, 'dup', true, 'title', ex.title);
  end if;
  if exists (select 1 from topics where lower(regexp_replace(title, '\s+', '', 'g')) = lower(regexp_replace(t, '\s+', '', 'g')) and opens_at <= now()) then raise exception '이미 광장에 열린 판이에요. 작품 탭에서 찾아보세요'; end if;
  insert into proposal(user_id, title, kind, note) values (u, t, k, n) returning id into id_;
  insert into proposal_like(user_id, proposal_id) values (u, id_);
  update proposal set likes = 1 where id = id_;
  return jsonb_build_object('id', id_);
end $$;
grant execute on function public.prop_add(text, text, text) to authenticated;

create or replace function public.prop_like(pid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); on_ boolean;
begin
  if u is null then raise exception '로그인하고 공감해 주세요'; end if;
  insert into proposal_like(user_id, proposal_id, on_) values (u, pid, true)
  on conflict (user_id, proposal_id) do update set on_ = not proposal_like.on_, created_at = now()
  returning proposal_like.on_ into on_;
  update proposal set likes = (select count(*) from proposal_like where proposal_id = pid and on_) where id = pid;
  return jsonb_build_object('liked', on_, 'likes', (select likes from proposal where id = pid));
end $$;
grant execute on function public.prop_like(bigint) to authenticated;

create or replace function public.prop_report(pid bigint, why text) returns void language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception '로그인하고 신고해 주세요'; end if;
  insert into proposal_report(user_id, proposal_id, reason) values (u, pid, left(coalesce(why, ''), 200)) on conflict do nothing;
  update proposal set reports = (select count(*) from proposal_report where proposal_id = pid),
    status = case when status = 'open' and (select count(*) from proposal_report where proposal_id = pid) >= 3 then 'hidden' else status end where id = pid;
end $$;
grant execute on function public.prop_report(bigint, text) to authenticated;

create or replace function public.prop_feed(srt text default 'hot', lim int default 30) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('id', p.id, 'title', p.title, 'kind', p.kind, 'note', p.note, 'likes', p.likes, 'status', p.status, 'tid', p.topic_id, 'at', p.created_at,
      'nick', coalesce(pr.nickname, '익명'), 'mine', p.user_id = auth.uid(),
      'liked', exists (select 1 from proposal_like l where l.proposal_id = p.id and l.user_id = auth.uid() and l.on_)) x
    from proposal p left join profiles pr on pr.id = p.user_id
    where p.status in ('open','accepted')
    order by p.status = 'accepted' and p.created_at > now() - interval '14 days' desc, case when srt = 'new' then 0 else p.likes end desc, p.created_at desc
    limit least(greatest(lim, 1), 60)) z
$$;
grant execute on function public.prop_feed(text, int) to anon, authenticated;

-- 운영자: 제안을 판으로 연결(accepted)하거나 반려
create or replace function public.prop_set(pid bigint, st text, tid text default null) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform op_check();
  if st not in ('open','accepted','rejected','hidden') then raise exception '상태 값이 올바르지 않아요'; end if;
  update proposal set status = st, topic_id = coalesce(tid, topic_id) where id = pid;
end $$;
revoke execute on function public.prop_set(bigint, text, text) from public, anon;

-- ---------- 주간 광장 리포트 ----------
create or replace function public.season_report(n int) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with s as (select season_starts(n) t0, season_starts(n + 1) t1),
  sv as (select * from season_votes(n)),
  tally as (select role_id, candidate_id, sum(weight) w from sv group by 1, 2),
  rt as (select role_id, sum(w) tot, count(*) nc from tally group by 1),
  ranked as (select t.role_id, t.candidate_id, t.w, rt.tot, row_number() over (partition by t.role_id order by t.w desc, t.candidate_id) rn from tally t join rt using (role_id)),
  top2 as (select a.role_id, a.candidate_id c1, a.w w1, b.candidate_id c2, coalesce(b.w, 0) w2, a.tot from ranked a left join ranked b on b.role_id = a.role_id and b.rn = 2 where a.rn = 1),
  rinfo as (select t2.*, ro.ch, tp.id tid, tp.title, c1.name n1, c2.name n2 from top2 t2 join roles ro on ro.id = t2.role_id join topics tp on tp.id = ro.topic_id
            join candidates c1 on c1.id = t2.c1 left join candidates c2 on c2.id = t2.c2)
  select jsonb_build_object('no', n, 'from', (select t0 from s), 'to', (select t1 from s), 'phase', case when now() >= season_starts(n) + interval '4 days' then 'result' else 'open' end,
    'votes', (select count(*) from sv), 'voters', (select count(distinct user_id) from sv),
    'duels', (select count(*) from vs_log where user_id is not null and at >= (select t0 from s) and at < (select t1 from s)),
    'new_fans', (select count(*) from fan_follows where created_at >= (select t0 from s) and created_at < (select t1 from s)),
    'landslide', (select jsonb_build_object('tid', tid, 'title', title, 'ch', ch, 'name', n1, 'share', round(100.0 * w1 / nullif(tot, 0))) from rinfo where tot >= 3 order by w1::numeric / nullif(tot, 0) desc, tot desc limit 1),
    'close', (select jsonb_build_object('tid', tid, 'title', title, 'ch', ch, 'a', n1, 'b', n2, 'gap', round(100.0 * (w1 - w2) / nullif(tot, 0))) from rinfo where tot >= 3 and n2 is not null order by (w1 - w2)::numeric / nullif(tot, 0), tot desc limit 1),
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'title', title, 'ch', ch, 'name', n1, 'share', round(100.0 * w1 / nullif(tot, 0)), 'tot', tot) order by tot desc), '[]'::jsonb) from (select * from rinfo order by tot desc limit 8) q),
    'board', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select x from jsonb_array_elements(season_board(n, 3)) x) y))
$$;
grant execute on function public.season_report(int) to anon, authenticated;

-- ---------- 배우 변신 지수 ----------
-- 출연작 장르(credit -> work.genres)로 그 배우의 주력 장르 2개를 잡고, 광장에서 그 배우가 받은 표 중 주력 장르가 아닌 판에서 받은 비율
create or replace function public.genre_grp(g text) returns text language sql immutable as $$
  select case
    when g in ('액션','모험','Action & Adventure') then '액션'
    when g in ('SF','판타지','Sci-Fi & Fantasy') then 'SF와 판타지'
    when g in ('로맨스') then '로맨스'
    when g in ('코미디','가족') then '코미디'
    when g in ('스릴러','미스터리','범죄','공포') then '스릴러'
    when g in ('역사','전쟁','War & Politics','서부') then '사극과 시대극'
    when g in ('음악') then '음악' end
$$;

create or replace function public.actor_transform(pid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with past as (select genre_grp(g) grp, count(*) n from credit c join work w on w.id = c.work_id, unnest(w.genres) g where c.person_id = pid group by 1 having genre_grp(g) is not null),
  main as (select grp from past order by n desc limit 2),
  vv as (select v.candidate_id, ro.topic_id from votes v join candidates c on c.id = v.candidate_id join roles ro on ro.id = v.role_id where c.person_id = pid
         union all select v.candidate_id, ro.topic_id from votes_archive v join candidates c on c.id = v.candidate_id join roles ro on ro.id = v.role_id where c.person_id = pid),
  tg as (select vv.topic_id, array_remove(array_agg(distinct genre_grp(g)), null) grps from vv join topics t on t.id = vv.topic_id, jsonb_array_elements_text(coalesce(t.work->'genres', '[]'::jsonb)) g group by vv.topic_id),
  per as (select vv.topic_id, coalesce(tg.grps, '{}') grps from vv left join tg on tg.topic_id = vv.topic_id),
  ev as (select grps, (cardinality(grps) > 0 and not (grps && array(select grp from main))) tr from per)
  select case when (select count(*) from ev) < 3 or not exists (select 1 from main) then jsonb_build_object('n', (select count(*) from ev)) else jsonb_build_object(
    'n', (select count(*) from ev), 'index', round(100.0 * (select count(*) from ev where tr) / (select count(*) from ev)),
    'main', (select jsonb_agg(grp) from main),
    'want', (select g from (select unnest(grps) g from ev where tr) q group by g order by count(*) desc limit 1)) end
$$;
grant execute on function public.actor_transform(bigint) to anon, authenticated;

-- 변신 기대 배우 순위(최근 4주 표 5개 이상인 배우)
create or replace function public.transform_board(lim int default 10) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with c as (select c.person_id pid, count(*) n from votes v join candidates c on c.id = v.candidate_id where v.created_at > now() - interval '28 days' and c.person_id is not null group by 1 having count(*) >= 5),
  t as (select c.pid, actor_transform(c.pid) x from c join people p on p.id = c.pid and not coalesce(p.blocked, false) and p.died is null)
  select coalesce(jsonb_agg(jsonb_build_object('pid', t.pid, 'name', p.name, 'index', (x->>'index')::int, 'want', x->>'want', 'main', x->'main', 'n', (x->>'n')::int) order by (x->>'index')::int desc, (x->>'n')::int desc), '[]'::jsonb)
  from (select * from t where x ? 'index' order by (x->>'index')::int desc, (x->>'n')::int desc limit least(greatest(lim, 1), 30)) t join people p on p.id = t.pid
$$;
grant execute on function public.transform_board(int) to anon, authenticated;
