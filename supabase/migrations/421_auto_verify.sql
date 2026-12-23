-- 12/23 David: "사건 예측도 명백하게 발표된 내용을 검색하면 되잖아. 내가 검수할 시간이 없는데?"
--              "캐스팅 발표도 마찬가지로 웹 크롤링을 해서 복수의 소스를 통해 검증하고 반영하면 되잖아."
-- Edge Function verify가 기사를 찾아 읽고, 여기서 확정, 환불, 되돌리기를 처리함. 규칙: docs/rules/2026-12-23-auto-verify.md
-- 스위치: app_config auto_verify {"ev":bool,"cast":bool}. 끄면 확인만 하고 아무것도 확정하지 않음
insert into app_config(k, v) values ('auto_verify', '{"ev":false,"cast":false}') on conflict (k) do nothing;

create table if not exists verify_case (
  key text primary key, kind text not null check (kind in ('ev','cast')), mid bigint, topic_id text, role_id bigint, name text,
  state text not null default 'watch' check (state in ('watch','done','hold')), verdict text, why text, at timestamptz, doubt boolean default false,
  runs int not null default 0, last_at timestamptz, last_ok_at timestamptz, last_wide_at timestamptz, late_ok int not null default 0, err text,
  act text, res jsonb, decided_at timestamptz, undone_at timestamptz, created_at timestamptz not null default now());
create table if not exists verify_src (
  key text not null, k text not null, url text, outlet text, tier text, title text, pub timestamptz, verdict text, quote text, official boolean, by_who text, role_id bigint, full_text boolean, grp text, why text,
  at timestamptz not null default now(), primary key (key, k));
create table if not exists verify_log (id bigint generated always as identity primary key, key text, act text, d jsonb, by_user uuid, at timestamptz not null default now());
alter table verify_case enable row level security; alter table verify_src enable row level security; alter table verify_log enable row level security;
revoke all on verify_case, verify_src, verify_log from anon, authenticated;

create or replace function _verify_on(k text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select (v->>$1)::boolean from app_config where app_config.k = 'auto_verify'), false) $$;

-- 확인할 것 목록. 사건 예측은 6시간마다, 캐스팅은 12시간마다(2주 지난 것은 3일마다)
create or replace function verify_todo(p_keys text[] default null, p_n int default 6) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare out jsonb;
begin
  -- 이미 발표가 끝난 배역의 보도는 확인할 것이 없음
  update cast_signal s set status = 'applied', note = '이미 발표된 배역'
   where s.status = 'new' and s.stage = 'confirmed' and s.topic_id is not null
     and exists (select 1 from roles r where r.topic_id = s.topic_id and cs_norm(r.actor) = cs_norm(s.name)
       and (r.stage = 'airing' or (r.stage = 'cast' and (r.close_sid is null or exists (select 1 from cast_reveal c where c.role_id = r.id)))));
  with c as (
    select 'ev:' || m.id as key, 'ev' as kind, m.id as mid, null::text as topic_id, null::bigint as role_id, null::text as name, m.resolve_at as ord, interval '6 hours' as gap,
      jsonb_build_object('from', m.created_at, 'to', m.resolve_at, 'q', m.q, 'nq', m.ref->>'nq', 'rule', m.ref->>'res') as d
     from pm_market m where m.kind = 'ev' and m.status = 'open'
    union all
    select 'cast:' || coalesce(s.rid::text, s.topic_id) || ':' || s.nm, 'cast', null, s.topic_id, s.rid, s.name, s.first_pub, case when s.last_new > now() - interval '14 days' then interval '12 hours' else interval '3 days' end,
      jsonb_build_object('from', s.first_pub - interval '60 days', 'work', coalesce(t.work->>'title', t.title), 'ch', coalesce(r.ch, s.ch), 'name', s.name, 'role_id', s.rid,
        'board', concat_ws(', ', t.work->>'kind', (select string_agg(x, ' ') from jsonb_array_elements_text(case when jsonb_typeof(t.work->'networks') = 'array' then t.work->'networks' else '[]' end) x), nullif(t.work->>'year',''), left(t.work->>'overview', 200)),
        'facts', (select concat_ws(', ', left(p.birth::text, 4) || '년생', case p.gender when 1 then '여성' when 2 then '남성' end, '배우',
            '출연작 ' || (select string_agg(w->>'title', ', ') from (select w from jsonb_array_elements(case when jsonb_typeof(p.profile->'works') = 'array' then p.profile->'works' else '[]' end) w where w->>'title' <> coalesce(t.work->>'title', t.title) order by (w->>'votes')::numeric desc nulls last limit 5) q)) from people p where p.id = s.pid),
        'roles', (select jsonb_agg(jsonb_build_object('id', rr.id, 'ch', rr.ch) order by rr.pos) from roles rr where rr.topic_id = s.topic_id))
     from (select topic_id, cs_norm(name) nm, max(role_id) rid, max(ch) ch, max(name) name, max(person_id) pid, min(pub) first_pub, max(created_at) last_new
             from cast_signal where status = 'new' and stage = 'confirmed' and topic_id is not null group by topic_id, cs_norm(name)) s
     join topics t on t.id = s.topic_id left join roles r on r.id = s.rid),
  pick as (
    select c.* from c left join verify_case v on v.key = c.key
     where coalesce(v.state, 'watch') <> 'hold'
       and case when p_keys is not null then c.key = any(p_keys) else v.last_at is null or v.last_at < now() - c.gap end
     order by (c.kind = 'ev' and c.ord < now()) desc, v.last_at nulls first, c.ord limit greatest(1, least(p_n, 8))),
  up as (insert into verify_case as v (key, kind, mid, topic_id, role_id, name) select key, kind, mid, topic_id, role_id, name from pick
     on conflict (key) do update set state = 'watch' where v.state = 'done' returning 1)
  select coalesce(jsonb_agg(jsonb_build_object('key', p.key, 'kind', p.kind) || p.d || jsonb_build_object(
      -- 본문까지 읽어 판정이 끝난 기사만 다시 읽지 않음
      'seen', coalesce((select jsonb_agg(x.k) from verify_src x where x.key = p.key and x.full_text and coalesce(x.why,'') = ''), '[]'),
      'prev', coalesce((select jsonb_agg(jsonb_build_object('url', x.url, 'outlet', x.outlet, 'tier', x.tier, 'title', x.title, 'pub', x.pub, 'verdict', x.verdict, 'quote', x.quote, 'official', x.official, 'by', x.by_who, 'role_id', x.role_id, 'full', x.full_text, 'grp', x.grp)) from verify_src x where x.key = p.key and x.full_text and coalesce(x.why,'') = '' and x.verdict <> 'none'), '[]'))), '[]')
    into out from pick p;
  return out;
end $$;

-- 확정 보도를 취소하고 투표를 다시 열기(admin_cast_skip과 같은 처리)
create or replace function _cast_reopen(rid bigint, nm text) returns void language plpgsql security definer set search_path to 'public' as $$
declare r roles;
begin
  select * into r from roles where id = rid and stage = 'cast' and close_sid is not null and cs_norm(actor) = cs_norm(nm);
  if r.id is null or exists (select 1 from cast_reveal where role_id = rid) then return; end if;
  delete from candidates c where c.role_id = r.id and c.pick_why = '공식 발표 배우' and cs_norm(c.name) = cs_norm(nm) and not exists (select 1 from votes v where v.candidate_id = c.id);
  update roles set stage = coalesce(pre_stage, 'dream'), actor = null, announced_at = null, close_sid = null, pre_stage = null,
    events = coalesce((select jsonb_agg(e) from jsonb_array_elements(events) e where coalesce(e->>'sig','') <> r.close_sid::text), '[]'::jsonb) where id = rid;
end $$;

-- 확인 결과를 적고, 규칙을 통과하면 반영
create or replace function verify_put(p jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare c verify_case; m pm_market; ck text := p->>'key'; vd text := p->>'verdict'; good boolean := coalesce((p->>'ok')::boolean, false); wide boolean := coalesce((p->>'wide')::boolean, false);
  w text := p->>'why'; ac text; rs jsonb; rid bigint; nid bigint;
begin
  select * into c from verify_case where key = ck for update; if c.key is null or c.state <> 'watch' then return jsonb_build_object('skip', true); end if;
  insert into verify_src(key, k, url, outlet, tier, title, pub, verdict, quote, official, by_who, role_id, full_text, grp, why)
   select distinct on (s->>'k') c.key, s->>'k', s->>'url', s->>'outlet', s->>'tier', s->>'title', (s->>'pub')::timestamptz, s->>'verdict', s->>'quote', (s->>'official')::boolean, s->>'by', (s->>'role_id')::bigint, (s->>'full')::boolean, s->>'grp', s->>'why'
     from jsonb_array_elements(coalesce(p->'src', '[]')) s where s->>'k' is not null
   on conflict (key, k) do update set url = excluded.url, verdict = excluded.verdict, quote = excluded.quote, official = excluded.official, by_who = excluded.by_who, role_id = excluded.role_id, full_text = excluded.full_text, grp = excluded.grp, why = excluded.why, at = now();
  update verify_case set runs = runs + 1, last_at = now(), last_ok_at = case when good then now() else last_ok_at end, last_wide_at = case when good and wide then now() else last_wide_at end,
    err = nullif(p->>'err', ''), verdict = vd, why = w, at = (p->>'at')::timestamptz, doubt = coalesce((p->>'doubt')::boolean, false),
    late_ok = late_ok + case when good and kind = 'ev' and exists (select 1 from pm_market x where x.id = verify_case.mid and x.resolve_at < now()) then 1 else 0 end where key = ck returning * into c;
  if not _verify_on(c.kind) then return jsonb_build_object('off', true); end if;
  begin
    if c.kind = 'ev' then
      select * into m from pm_market where id = c.mid and kind = 'ev' and status = 'open'; if m.id is null then return jsonb_build_object('skip', true); end if;
      if vd in ('yes', 'no') then
        update pm_market set ref = ref || jsonb_build_object('win', case vd when 'yes' then 'a' else 'b' end, 'known_at', c.at, 'by', 'auto', 'at', now()) where id = m.id;
        ac := vd;
      elsif now() >= m.resolve_at + interval '6 hours' and good and not c.doubt and (wide or (c.late_ok >= 4 and now() >= m.resolve_at + interval '2 days'))
        and not exists (select 1 from verify_src x where x.key = ck and x.verdict = 'maybe' and x.pub > m.resolve_at - interval '14 days') then
        -- 정산일이 지났고, 기간을 정해 찾는 검색까지 됐거나 이틀 넘게 네 번 이상 찾았는데도 소식이 없을 때만
        if m.ref->>'noev' = 'void' then update pm_market set ref = ref || '{"void":true,"by":"auto"}' where id = m.id; ac := 'void'; w := '정산일까지 발표가 없어 돌려줌';
        else update pm_market set ref = ref || jsonb_build_object('win', 'b', 'by', 'auto', 'at', now()) where id = m.id; ac := 'none'; w := '정산일까지 보도가 없음'; end if;
      end if;
      if ac is not null then perform pm_settle(); rs := (select jsonb_build_object('status', status, 'win', win) from pm_market where id = m.id); end if;
    else
      rid := (p->>'role_id')::bigint;
      if vd = 'yes' and _name_amb(c.name) then w := '이름이 같은 배우가 있어 확인 필요';
      elsif vd = 'yes' and rid = -1 then
        if c.role_id is not null then w := '지금 연결된 배역과 기사 속 배역이 다름';
        else update cast_signal set status = 'applied', note = '우리 판에 없는 배역' where topic_id = c.topic_id and cs_norm(name) = cs_norm(c.name) and status = 'new' and stage = 'confirmed'; ac := 'other'; end if;
      elsif vd = 'yes' and rid is not null and exists (select 1 from roles where id = rid and topic_id = c.topic_id) then
        select news_id into nid from cast_signal where topic_id = c.topic_id and cs_norm(name) = cs_norm(c.name) and stage = 'confirmed' and status = 'new' order by pub limit 1;
        rs := cast_reveal_run(rid, c.name, c.at, nid);
        update cast_signal set status = 'applied', role_id = coalesce(role_id, rid) where topic_id = c.topic_id and cs_norm(name) = cs_norm(c.name) and stage = 'confirmed' and status = 'new';
        c.role_id := rid; ac := 'reveal';
      elsif vd = 'no' then
        update cast_signal set status = 'rejected', note = left('자동 확인: ' || w, 200) where topic_id = c.topic_id and cs_norm(name) = cs_norm(c.name) and stage = 'confirmed' and status = 'new';
        if c.role_id is not null then perform _cast_reopen(c.role_id, c.name); end if; ac := 'reject';
      elsif vd = 'wait' and good and c.runs >= 3 and exists (select 1 from verify_src x where x.key = ck and x.verdict = 'maybe' and x.full_text and coalesce(x.why,'') = '')
        and not exists (select 1 from verify_src x where x.key = ck and x.verdict in ('yes','no'))
        and (select min(created_at) from cast_signal where topic_id = c.topic_id and cs_norm(name) = cs_norm(c.name) and stage = 'confirmed' and status = 'new') < now() - interval '2 days' then
        -- 세 번 찾아도 검토, 논의 보도뿐이면 확정이 아니라 검토 보도로 고치고 투표를 다시 엶
        if c.role_id is not null then perform _cast_reopen(c.role_id, c.name);
          update roles set rumor_at = least(coalesce(rumor_at, 'infinity'), (select min(pub) from cast_signal where topic_id = c.topic_id and cs_norm(name) = cs_norm(c.name) and status = 'new')) where id = c.role_id and stage in ('dream','rumor'); end if;
        update cast_signal set stage = 'rumor', status = case when c.role_id is null then 'rejected' else 'applied' end, note = '자동 확인: 아직 검토 단계' where topic_id = c.topic_id and cs_norm(name) = cs_norm(c.name) and stage = 'confirmed' and status = 'new';
        ac := 'rumor'; w := '확정 보도 없이 검토나 논의 보도뿐';
      end if;
    end if;
  exception when others then
    update verify_case set why = '반영하지 못함: ' || left(sqlerrm, 200), doubt = true where key = ck; return jsonb_build_object('error', sqlerrm);
  end;
  update verify_case set why = w, doubt = doubt or (ac is null and w is distinct from p->>'why'), role_id = c.role_id, act = coalesce(ac, act), res = coalesce(rs, res),
    state = case when ac is null then state else 'done' end, decided_at = case when ac is null then decided_at else now() end where key = ck;
  if ac is not null then insert into verify_log(key, act, d) values (ck, ac, jsonb_build_object('why', w, 'at', c.at, 'res', rs)); end if;
  return jsonb_build_object('act', ac, 'why', w);
end $$;

-- 지급한 포인트 거두기: 예전 기록은 남기고 이름만 바꿔(다시 정산할 수 있게) 반대 줄을 더함. 이미 쓴 포인트 아래로는 내려가지 않음
create or replace function _award_undo(p_ref text, p_why text) returns int language plpgsql security definer set search_path to 'public' as $$
declare l point_log; take int; n int := 0;
begin
  for l in select * from point_log where ref = p_ref for update loop
    select greatest(0, least(l.amount, points)) into take from profiles where id = l.user_id for update;
    update point_log set ref = p_ref || ':undo:' || l.id where id = l.id;
    insert into point_log(user_id, amount, reason, ref) values (l.user_id, -take, p_why, 'undo:' || l.id);
    update profiles set points = points - take, fame = greatest(0, fame - case when l.amount > 0 and l.reason not like '민심 픽%' and l.reason not like '포인트 사용%' and l.reason not like '%돌려받음' then l.amount else 0 end) where id = l.user_id;
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function pm_ev_undo(mid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare m pm_market; n int;
begin
  perform op_check();
  select * into m from pm_market where id = mid and kind = 'ev' for update;
  if m.id is null or m.status <> 'settled' then raise exception '정산한 사건 예측만 되돌릴 수 있어요'; end if;
  insert into verify_log(key, act, d, by_user) values ('ev:' || mid, 'undo', jsonb_build_object('market', to_jsonb(m), 'bets', (select jsonb_agg(to_jsonb(b)) from pm_bet b where b.market_id = mid)), auth.uid());
  n := _award_undo('pmw:' || mid, '사건 예측 결과 정정') + _award_undo('pmv:' || mid, '사건 예측 결과 정정');
  update pm_bet set result = null, odds = null, payout = null where market_id = mid;
  update pm_market set status = 'open', settled_at = null, win = null, va = null, vb = null, ref = (ref - 'win' - 'void' - 'known_at' - 'by' - 'at') || '{"hold":true}' where id = mid;
  insert into verify_case(key, kind, mid, state, undone_at) values ('ev:' || mid, 'ev', mid, 'hold', now()) on conflict (key) do update set state = 'hold', act = null, undone_at = now();
  return jsonb_build_object('ok', true, 'n', n);
end $$;

create or replace function admin_reveal_undo(rid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r roles; c cast_reveal; t text; n int; fid bigint;
begin
  perform admin_check();
  select * into c from cast_reveal where role_id = rid; select * into r from roles where id = rid for update;
  if c.role_id is null then raise exception '발표한 배역이 아니에요'; end if;
  select title into t from topics where id = r.topic_id;
  insert into verify_log(key, act, d, by_user) values ('cast:' || rid || ':' || cs_norm(c.name), 'undo', jsonb_build_object('reveal', to_jsonb(c), 'role', to_jsonb(r)), auth.uid());
  n := _award_undo('hit-v:' || rid, '캐스팅 발표 정정') + _award_undo('hit-p:' || rid, '캐스팅 발표 정정');
  update notices set body = '발표 정정: 《' || t || '》 ' || r.ch || ' 역은 아직 확정 전이라 다시 투표해요', link = '#' || r.topic_id, read = false where kind = 'hit' and link = '#hit/' || rid;
  select id into fid from feed where kind = 'hot' and body = left(c.post, 200) order by id desc limit 1; delete from feed where id = fid;
  delete from cast_reveal where role_id = rid;
  delete from candidates x where x.role_id = rid and x.pick_why = '공식 발표 배우' and cs_norm(x.name) = cs_norm(c.name) and not exists (select 1 from votes v where v.candidate_id = x.id);
  update roles set stage = coalesce(pre_stage, 'dream'), actor = null, final_share = null, announced_at = null, close_sid = null, pre_stage = null,
    events = coalesce((select jsonb_agg(e) from jsonb_array_elements(events) e where e->>'t' is distinct from '캐스팅 공식 발표: ' || c.name), '[]'::jsonb) where id = rid;
  update cast_signal set status = 'rejected', note = '발표 되돌림' where role_id = rid and cs_norm(name) = cs_norm(c.name) and stage = 'confirmed' and status in ('new','applied');
  update verify_case set state = 'hold', act = null, undone_at = now() where kind = 'cast' and role_id = rid and cs_norm(name) = cs_norm(c.name);
  return jsonb_build_object('ok', true, 'n', n);
end $$;

-- 운영 화면: 확인이 필요한 것(ask), 확인 중(watch), 최근 결과(done)와 근거 기사
create or replace function admin_verify(p_kind text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  perform op_check();
  return jsonb_build_object('on', _verify_on(p_kind), 'last', (select max(last_at) from verify_case where kind = p_kind),
   'cases', coalesce((select jsonb_agg(x order by x->>'grp', x->>'t' desc) from (
     select jsonb_build_object('key', c.key, 'mid', c.mid, 'role_id', c.role_id, 'name', c.name, 'title', t.title, 'ch', r.ch, 'state', c.state, 'verdict', c.verdict, 'why', c.why, 'act', c.act, 'runs', c.runs, 'last', c.last_at, 'err', c.err,
       't', coalesce(c.decided_at, c.last_at),
       'grp', case when c.state = 'done' or m.status = 'settled' then 'done'
         when c.state = 'hold' then 'ask'
         when c.kind = 'ev' then case when m.resolve_at < now() - interval '2 days' then 'ask' else 'watch' end
         when c.runs >= 3 and (c.doubt or c.created_at < now() - interval '14 days') then 'ask' else 'watch' end,
       'sid', (select max(s.id) from cast_signal s where s.topic_id = c.topic_id and cs_norm(s.name) = cs_norm(c.name) and s.status = 'new'),
       'src', coalesce((select jsonb_agg(jsonb_build_object('u', s.url, 'o', s.outlet, 't', s.title, 'd', s.pub, 'v', s.verdict, 'q', s.quote) order by array_position(array['yes','no','maybe'], s.verdict), s.pub) from verify_src s where s.key = c.key and s.verdict <> 'none'), '[]')) x
      from verify_case c left join topics t on t.id = c.topic_id left join roles r on r.id = c.role_id left join pm_market m on m.id = c.mid
      where c.kind = p_kind and (c.kind = 'ev' and (m.status = 'open' or m.settled_at > now() - interval '30 days')
        or c.kind = 'cast' and (c.state = 'done' and c.decided_at > now() - interval '30 days'
          or c.state <> 'done' and exists (select 1 from cast_signal s where s.topic_id = c.topic_id and cs_norm(s.name) = cs_norm(c.name) and s.status = 'new' and s.stage = 'confirmed')))) q), '[]'));
end $$;

create or replace function _verify_kick() returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not (_verify_on('ev') or _verify_on('cast')) or jsonb_array_length(verify_todo(null, 1)) = 0 then return; end if;
  perform net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/verify', headers := jsonb_build_object('Content-Type', 'application/json', 'x-buddy-key', (select v from ops_secret where k = 'buddy_wake')), body := '{}'::jsonb, timeout_milliseconds := 145000);
end $$;

revoke all on function _verify_on(text), verify_todo(text[], int), _cast_reopen(bigint, text), verify_put(jsonb), _award_undo(text, text), _verify_kick() from public, anon, authenticated;
grant execute on function verify_todo(text[], int), verify_put(jsonb) to service_role;
revoke all on function pm_ev_undo(bigint), admin_reveal_undo(bigint), admin_verify(text) from public, anon;
grant execute on function pm_ev_undo(bigint), admin_reveal_undo(bigint), admin_verify(text) to authenticated;

-- 유튜브 결산 두 건: 화면에 적힌 약속("발표가 없으면 전부 돌려줌")대로. 검색어도 넣음
update pm_market set ref = ref || '{"noev":"void","nq":"유튜브 2026 연말 결산 한국 인기 주제"}' where kind = 'ev' and status = 'open' and ref->>'res' like '%발표가 없으면 전부 돌려줌%';

-- pm_settle: 사건 예측은 확정(win)이나 환불(void) 표시가 있을 때만 정산. 근거가 없다는 이유만으로 아니오가 되지 않고, 열흘 넘게 못 가리면 전부 돌려줌
-- 결과가 알려진 뒤(known_at)에 건 예측은 무효로 돌려줌. 서버에 있는 정의를 읽어 그 자리만 바꿈
do $do$
declare d text := pg_get_functiondef('public.pm_settle()'::regprocedure); o text; x text[][] := array[
  [$a$(pm.kind = 'ev' and (pm.ref ? 'win' or pm.resolve_at <= now()))$a$, $a$(pm.kind = 'ev' and (pm.ref ? 'win' or pm.ref ? 'void' or (pm.resolve_at <= now() - interval '10 days' and not pm.ref ? 'hold')))$a$],
  [$a$elsif m.hit is not null then
          if m.resolve_at < now() - interval '10 days' then xa := 0; xb := 0; else continue; end if;
        else xa := 0; xb := 1; end if;$a$, $a$else xa := 0; xb := 0; end if;$a$],
  [$a$select coalesce(sum(stake),0) into pool from pm_bet where market_id = m.id;$a$, $a$late := case when m.kind = 'ev' then (m.ref->>'known_at')::timestamptz end;
    select coalesce(sum(stake),0) into pool from pm_bet where market_id = m.id and (late is null or created_at <= late);$a$],
  [$a$if (mn > 0 and tot - mt < mn) or (xa - ma) = (xb - mb) then$a$, $a$if (mn > 0 and tot - mt < mn) or (xa - ma) = (xb - mb) or b.created_at > late then$a$],
  [$a$into side_pool from pm_bet where market_id = m.id and side = b.side;$a$, $a$into side_pool from pm_bet where market_id = m.id and side = b.side and (late is null or created_at <= late);$a$],
  [$a$ok boolean; mn int;$a$, $a$ok boolean; mn int; late timestamptz;$a$]];
begin
  if d like '%late timestamptz%' then return; end if;
  for i in 1..array_length(x, 1) loop
    if position(x[i][1] in d) = 0 then raise exception 'pm_settle 정의가 예상과 다름: %', left(x[i][1], 60); end if;
    d := replace(d, x[i][1], x[i][2]);
  end loop;
  execute d;
  -- 자료 점검: 사건 예측은 열흘까지 확인하므로 그때까지는 밀린 것으로 보지 않음
  d := pg_get_functiondef('public._feed_stale()'::regprocedure); o := $a$resolve_at < now() - interval '2 days'$a$;
  if position(o in d) = 0 then raise exception '_feed_stale 정의가 예상과 다름'; end if;
  execute replace(d, o, $a$resolve_at < now() - case when kind = 'ev' then interval '11 days' else interval '2 days' end and not coalesce(ref ? 'hold', false)$a$);
end $do$;

-- 3시간마다 할 일이 있을 때만 확인(할 일이 없으면 AI 호출 없음)
select cron.schedule('dc-verify', '25 */3 * * *', 'select public._verify_kick()');
