-- 101 리메이크 판의 "대체 불가"(원작 배우 그대로) 선택지
-- 후보 표(votes)와 따로 role_keep에 담아, 배우 순위, VS, 예측, 팀 집계 등 후보 기반 기능에 섞이지 않게 함
-- 한 배역에서는 후보 한 표 또는 대체 불가 중 하나만. 포인트(5)와 되돌리기(15초)는 일반 투표와 같음
-- vote_deck은 대체 불가를 후보 목록 끝에 id = -배역id, keep = true인 항목으로 붙여 기존 화면이 그대로 그리게 함
create table if not exists role_keep (
  user_id uuid not null references profiles(id) on delete cascade,
  role_id bigint not null references roles(id) on delete cascade,
  weight int not null default 1,
  created_at timestamptz not null default now(),
  primary key (user_id, role_id)
);
alter table role_keep enable row level security;
create index if not exists role_keep_role on role_keep(role_id);

create or replace function public.role_keepable(rid bigint) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from roles r join topics t on t.id = r.topic_id where r.id = rid and r.orig is not null and length(trim(r.orig)) > 0
    and t.cat in ('k2','us2k','k2us','k2cn','k2jp','k2tw','k2hk'))
$$;

create or replace function public.cast_keep(rid bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); w int; st text; tid text;
begin
  select stage, topic_id into st, tid from roles where id = rid;
  if st is null or st not in ('dream','rumor') then raise exception '지금은 투표할 수 없는 배역이에요'; end if;
  if not role_open(rid) then raise exception '투표가 마감됐어요'; end if;
  if not role_keepable(rid) then raise exception '이 배역은 대체 불가를 고를 수 없어요'; end if;
  if exists(select 1 from votes where user_id = u and role_id = rid) or exists(select 1 from role_keep where user_id = u and role_id = rid) then
    raise exception '이 배역에는 이미 투표했어요. 투표는 한 번만 할 수 있어요'; end if;
  select case when fame >= 1000 then 2 else 1 end into w from profiles where id = u;
  insert into role_keep(user_id, role_id, weight) values (u, rid, w);
  perform award(u, 5, '배역 투표', 'vote:' || rid);
  insert into events(kind, user_id, topic_id, role_id) values ('vote_keep', u, tid, rid);
end $$;
grant execute on function public.cast_keep(bigint) to authenticated;

-- 후보 투표: 대체 불가를 이미 골랐으면 막음
do $$ declare d text; n text;
begin
  d := pg_get_functiondef('public.cast_vote'::regproc);
  n := replace(d, 'if exists(select 1 from votes where user_id = u and role_id = rid) then',
    'if exists(select 1 from votes where user_id = u and role_id = rid) or exists(select 1 from role_keep where user_id = u and role_id = rid) then');
  if n = d then raise exception 'cast_vote 패턴 없음'; end if;
  execute n;
  -- 되돌리기: 후보 표가 없으면 대체 불가를 되돌림
  d := pg_get_functiondef('public.undo_vote'::regproc);
  n := replace(d, $q$  if not found then raise exception '되돌릴 표가 없어요'; end if;$q$,
$q$  if not found then
    if exists(select 1 from role_keep where user_id = u and role_id = rid and created_at >= now() - interval '15 seconds') then
      delete from role_keep where user_id = u and role_id = rid;
      with d as (delete from point_log where user_id=u and ref='vote:'||rid returning amount) update profiles set points = points - coalesce((select sum(amount) from d),0), fame = greatest(0, fame - coalesce((select sum(amount) from d),0)) where id=u;
      insert into events(kind,user_id,topic_id,role_id) select 'vote_undo', u, r.topic_id, rid from roles r where r.id = rid;
      return;
    end if;
    raise exception '되돌릴 표가 없어요';
  end if;$q$);
  if n = d then raise exception 'undo_vote 패턴 없음'; end if;
  execute n;
  -- 투표 카드: 내 선택, 완료 여부, 대체 불가 항목
  d := pg_get_functiondef('public.vote_deck'::regproc);
  n := replace(d, $q$(select count(*) from votes v join roles r on r.id = v.role_id where r.topic_id = t.id and r.slot is not null and v.user_id = auth.uid()) as mine$q$,
    $q$((select count(*) from votes v join roles r on r.id = v.role_id where r.topic_id = t.id and r.slot is not null and v.user_id = auth.uid())
       + (select count(*) from role_keep k join roles r on r.id = k.role_id where r.topic_id = t.id and r.slot is not null and k.user_id = auth.uid())) as mine$q$);
  n := replace(n, $q$'mine', (select candidate_id from votes v where v.role_id = r.id and v.user_id = auth.uid()),$q$,
    $q$'mine', coalesce((select candidate_id from votes v where v.role_id = r.id and v.user_id = auth.uid()), (select -r.id from role_keep k where k.role_id = r.id and k.user_id = auth.uid())),
          'keepable', role_keepable(r.id),$q$);
  n := replace(n, $q$order by array_position(array['classic','buzz','chem','wild','user','seed'], c.pick), c.id), '[]')$q$,
    $q$order by array_position(array['classic','buzz','chem','wild','user','seed'], c.pick), c.id), '[]')
             || case when role_keepable(r.id) then jsonb_build_array(jsonb_build_object('id', -r.id, 'name', r.orig, 'keep', true, 'pick', 'keep',
                  'votes', case when can_see(t.id) then (select coalesce(sum(weight),0) from role_keep k where k.role_id = r.id) end)) else '[]'::jsonb end$q$);
  if n not like '%''keepable'', role_keepable%' or n not like '%from role_keep k join roles r%' or n not like '%''keep'', true%' then raise exception 'vote_deck 패턴 없음'; end if;
  execute n;
end $$;
