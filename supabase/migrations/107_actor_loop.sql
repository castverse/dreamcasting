-- 배우 팬 루프(11/28): 배우 탭에서 "투표할 배역, 추천할 배역" 수를 보여 주고, 후보를 추천한 사람에게 결과를 돌려줌
-- 1) actor_loop(pids): 배우마다 지금 후보인 열린 배역 수(vote)와, 후보가 아니지만 올릴 수 있는 열린 배역 수(rec). rec 조건은 actor_fan의 dream과 같음
-- 2) my_fan_actors(): 내가 팬 채널에 들어간 배우
-- 3) 추천 보상: 내가 올린 후보가 다른 사람 표 5개, 10개를 넘으면 알림. 그 배역 1위로 마감되면 알림과 50P(rec_event로 한 번만)

create or replace function public.actor_loop(pids bigint[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(p.id, jsonb_build_object(
    'vote', (select count(distinct c.role_id) from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
             where (c.person_id = p.id or c.name = p.name) and t.closed_at is null and t.closes_at > now() and coalesce(ro.kind,'cast') <> 'opt'),
    'rec', (select count(*) from roles ro join topics t on t.id = ro.topic_id
            where t.closed_at is null and t.closes_at > now() and coalesce(ro.kind,'cast') <> 'opt'
              and coalesce(t.opens_at, now()) <= now()
              and dc_cat_region(t.cat) = coalesce(p.region,'kr') and p.gender in (1,2) and role_gender(ro.id) = p.gender
              and coalesce(ro.orig,'') <> p.name
              and not exists (select 1 from candidates c where c.role_id = ro.id and (c.person_id = p.id or c.name = p.name))))), '{}'::jsonb)
  from people p where p.id = any(pids[1:60]) $$;
grant execute on function public.actor_loop(bigint[]) to anon, authenticated;

create or replace function public.my_fan_actors() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'fans', (select count(*) from fan_follows f2 where f2.person_id = p.id)) order by f.created_at desc), '[]')
  from fan_follows f join people p on p.id = f.person_id where f.user_id = auth.uid() $$;
grant execute on function public.my_fan_actors() to authenticated;

create table if not exists public.rec_event(
  cand_id bigint not null, kind text not null check (kind in ('v5','v10','win')), user_id uuid not null, at timestamptz not null default now(),
  primary key (cand_id, kind));
alter table public.rec_event enable row level security;
create index if not exists rec_event_user on public.rec_event(user_id);

-- 표가 들어올 때: 추천한 사람 말고 다른 사람 표가 5, 10개를 넘으면 한 번씩 알림. 어떤 오류도 투표를 막지 않음
create or replace function public.rec_vote_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record; n int; k text; tl text; tid text;
begin
  select ca.id, ca.name, ca.proposed_by, ca.person_id, ro.ch, ro.topic_id into c from candidates ca join roles ro on ro.id = ca.role_id where ca.id = new.candidate_id;
  if c.proposed_by is null or c.proposed_by = new.user_id then return null; end if;
  select count(*) into n from votes where candidate_id = c.id and user_id <> c.proposed_by;
  k := case when n >= 10 then 'v10' when n >= 5 then 'v5' end;
  if k is null then return null; end if;
  insert into rec_event(cand_id, kind, user_id) values (c.id, k, c.proposed_by) on conflict do nothing;
  if found then
    select title into tl from topics where id = c.topic_id;
    insert into notices(user_id, kind, topic_id, person_id, body)
    values (c.proposed_by, 'rec', c.topic_id, c.person_id, format('내가 추천한 %s 님이 《%s》 %s 역에서 표 %s개를 넘었어요', c.name, tl, c.ch, case when k = 'v10' then 10 else 5 end));
  end if;
  return null;
exception when others then return null;
end $$;
drop trigger if exists rec_vote_check on public.votes;
create trigger rec_vote_check after insert or update of candidate_id on public.votes for each row execute function public.rec_vote_check();

-- 결과 발표(round_results)가 기록될 때: 배역 1위 후보를 추천한 사람에게 알림과 50P
create or replace function public.rec_win_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare x jsonb; w bigint; c record; tl text;
begin
  select title into tl from topics where id = new.topic_id;
  for x in select * from jsonb_array_elements(coalesce(new.result->'roles','[]')) loop
    w := nullif(x->'top'->0->>'id','')::bigint;
    if w is null or coalesce((x->'top'->0->>'v')::int, 0) <= 0 then continue; end if;
    select ca.id, ca.name, ca.proposed_by, ca.person_id into c from candidates ca where ca.id = w;
    if c.proposed_by is null then continue; end if;
    insert into rec_event(cand_id, kind, user_id) values (c.id, 'win', c.proposed_by) on conflict do nothing;
    if found then
      perform award(c.proposed_by, 50, '추천한 후보 1위', 'rec_win:' || c.id);
      insert into notices(user_id, kind, topic_id, person_id, body)
      values (c.proposed_by, 'rec', new.topic_id, c.person_id, format('내가 추천한 %s 님이 《%s》 %s 역 1위로 마감됐어요. 원석을 알아본 보상 +50P', c.name, tl, x->>'ch'));
    end if;
  end loop;
  return null;
exception when others then return null;
end $$;
drop trigger if exists rec_win_check on public.round_results;
create trigger rec_win_check after insert or update of result on public.round_results for each row execute function public.rec_win_check();

-- 나 페이지 업적용: 내가 추천한 후보가 1위로 마감된 횟수
do $$ declare d text := pg_get_functiondef('public.user_page(text)'::regprocedure); n text;
begin
  n := replace(d, $q$'proposal_hits', (select count(*) from pr where hit),$q$,
    $q$'proposal_hits', (select count(*) from pr where hit), 'proposal_wins', (select count(*) from rec_event where user_id = u and kind = 'win'),$q$);
  if n = d then raise exception 'user_page 패치 위치를 못 찾음'; end if;
  execute n;
end $$;

-- 배우 페이지 "이 배역은 어때요?": 무작위 6개 대신 마감 가까운 순으로 모두(최대 40) 보여 줘서 배우 탭의 추천 수와 맞춤. 공개 전 초안 판은 뺌
do $$ declare d text := pg_get_functiondef('public.actor_fan(bigint)'::regprocedure); n text;
begin
  n := replace(d, 'order by random() limit 6) q', 'order by t.closes_at, ro.pos limit 40) q');
  n := replace(n, 'where t.closed_at is null and t.closes_at>now() and coalesce(ro.kind,''cast'')<>''opt''', 'where t.closed_at is null and t.closes_at>now() and coalesce(t.opens_at,now())<=now() and coalesce(ro.kind,''cast'')<>''opt''');
  if n = d then raise exception 'actor_fan 패치 위치를 못 찾음'; end if;
  execute n;
end $$;
