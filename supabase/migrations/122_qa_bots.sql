-- 122 QA 봇(공개 전 정리 대상). 더미 계정 40개(dummy_users)가 실제 RPC 경로로 활동하게 해 화면과 기능을 점검
-- qa_bot_tick: 투표, VS, 촉, 배우 팔로우, 댓글을 지정 개수만큼 만듦(서버 전용, 예약 작업 없음, 손으로 실행)
-- qa_purge: 더미 계정이 만든 모든 기록을 지움. 기본은 미리보기(개수만), confirm := 'PURGE'일 때만 실제 삭제
create or replace function public.qa_as(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.jwt.claim.sub', coalesce(u::text, ''), true);
$$;
revoke execute on function public.qa_as(uuid) from public, anon, authenticated;

create or replace function public.qa_bot_tick(votes int default 60, vs int default 80, bets int default 10, follows int default 10, comments int default 12)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid; r record; c record; a record; b record; m record; i int;
  ok jsonb := jsonb_build_object('votes', 0, 'vs', 0, 'bets', 0, 'follows', 0, 'comments', 0, 'errors', 0);
  lines text[] := array['이 배역은 이 사람밖에 없어요','눈빛이 딱 그 캐릭터예요','목소리 톤까지 떠올라요','의외인데 은근 어울릴 것 같아요',
    '원작 팬으로서 인정합니다','상대역과 케미 생각하면 이 조합이 최고예요','이번엔 연기 변신 한번 보고 싶어요','분위기가 너무 잘 맞아요','첫 장면부터 상상돼요'];
begin
  for i in 1..greatest(votes, 0) loop
    begin
      select d.id into u from dummy_users d order by random() limit 1;
      select ro.id, ro.topic_id into r from roles ro join topics t on t.id = ro.topic_id
        where t.closed_at is null and t.opens_at <= now() and t.closes_at > now() and coalesce(t.auto->>'status','') <> 'pending'
          and ro.slot is not null and ro.stage in ('dream','rumor')
          and not exists (select 1 from votes v where v.role_id = ro.id and v.user_id = u)
        order by random() limit 1;
      continue when r.id is null;
      select ca.id into c from candidates ca where ca.role_id = r.id and ca.in_set
        order by -ln(greatest(random(), 1e-9)) / (1 + 0.6 * (select count(*) from votes v where v.candidate_id = ca.id)) limit 1;
      continue when c.id is null;
      perform qa_as(u); perform cast_vote(r.id, c.id);
      ok := jsonb_set(ok, '{votes}', to_jsonb((ok->>'votes')::int + 1));
    exception when others then ok := jsonb_set(ok, '{errors}', to_jsonb((ok->>'errors')::int + 1));
    end;
  end loop;
  for i in 1..greatest(vs, 0) loop
    begin
      select d.id into u from dummy_users d order by random() limit 1;
      select ro.id, ro.topic_id into r from roles ro join topics t on t.id = ro.topic_id
        where t.closed_at is null and t.closes_at > now() and ro.slot is not null and ro.stage in ('dream','rumor')
          and (select count(*) from candidates ca where ca.role_id = ro.id and ca.in_set) >= 2
        order by random() limit 1;
      continue when r.id is null;
      select ca.id, (select count(*) from votes v where v.candidate_id = ca.id) vv into a from candidates ca where ca.role_id = r.id and ca.in_set order by random() limit 1;
      select ca.id, (select count(*) from votes v where v.candidate_id = ca.id) vv into b from candidates ca where ca.role_id = r.id and ca.in_set and ca.id <> a.id order by random() limit 1;
      perform qa_as(u);
      if random() * (a.vv + b.vv + 2) < a.vv + 1 then
        perform vs_log_add('role', r.topic_id, r.id, a.id, b.id, false, 2500 + (random() * 6000)::int, null, least(a.id, b.id) || ':' || greatest(a.id, b.id), null);
      else
        perform vs_log_add('role', r.topic_id, r.id, b.id, a.id, false, 2500 + (random() * 6000)::int, null, least(a.id, b.id) || ':' || greatest(a.id, b.id), null);
      end if;
      ok := jsonb_set(ok, '{vs}', to_jsonb((ok->>'vs')::int + 1));
    exception when others then ok := jsonb_set(ok, '{errors}', to_jsonb((ok->>'errors')::int + 1));
    end;
  end loop;
  for i in 1..greatest(bets, 0) loop
    begin
      select d.id into u from dummy_users d order by random() limit 1;
      select pm.id into m from pm_market pm where pm.status = 'open' and pm.closes_at > now()
        and not exists (select 1 from pm_bet x where x.market_id = pm.id and x.user_id = u) order by random() limit 1;
      continue when m.id is null;
      perform qa_as(u); perform pm_bet_place(m.id, case when random() < 0.5 then 'a' else 'b' end, (array[10,30,50])[1 + floor(random() * 3)::int]);
      ok := jsonb_set(ok, '{bets}', to_jsonb((ok->>'bets')::int + 1));
    exception when others then ok := jsonb_set(ok, '{errors}', to_jsonb((ok->>'errors')::int + 1));
    end;
  end loop;
  for i in 1..greatest(follows, 0) loop
    begin
      select d.id into u from dummy_users d order by random() limit 1;
      select ca.person_id pid into c from candidates ca join roles ro on ro.id = ca.role_id join topics t on t.id = ro.topic_id
        where ca.person_id is not null and ca.in_set and t.closed_at is null order by random() limit 1;
      continue when c.pid is null;
      perform qa_as(u); perform follow_person(c.pid);
      ok := jsonb_set(ok, '{follows}', to_jsonb((ok->>'follows')::int + 1));
    exception when others then ok := jsonb_set(ok, '{errors}', to_jsonb((ok->>'errors')::int + 1));
    end;
  end loop;
  for i in 1..greatest(comments, 0) loop
    begin
      select v.user_id, v.role_id, v.candidate_id into c from votes v join dummy_users d on d.id = v.user_id
        join roles ro on ro.id = v.role_id join topics t on t.id = ro.topic_id where t.closed_at is null order by random() limit 1;
      continue when c.user_id is null;
      perform qa_as(c.user_id); perform post_comment(c.role_id, c.candidate_id, lines[1 + floor(random() * array_length(lines, 1))::int]);
      ok := jsonb_set(ok, '{comments}', to_jsonb((ok->>'comments')::int + 1));
    exception when others then ok := jsonb_set(ok, '{errors}', to_jsonb((ok->>'errors')::int + 1));
    end;
  end loop;
  perform qa_as(null);
  return ok;
end $$;
revoke execute on function public.qa_bot_tick(int, int, int, int, int) from public, anon, authenticated;

-- 더미 계정을 가리키는 모든 외래키 열을 찾아 그 기록을 세거나 지움
create or replace function public.qa_purge(confirm text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare f record; n bigint; res jsonb := '{}'::jsonb; real boolean := confirm = 'PURGE';
begin
  for f in
    select distinct cl.relname tbl, att.attname col
    from pg_constraint con
    join pg_class cl on cl.oid = con.conrelid join pg_namespace ns on ns.oid = cl.relnamespace
    join pg_attribute att on att.attrelid = con.conrelid and att.attnum = any (con.conkey)
    where con.contype = 'f' and ns.nspname = 'public' and con.confrelid in ('public.profiles'::regclass, 'auth.users'::regclass)
      and cl.relname not in ('profiles', 'dummy_users')
  loop
    if real then execute format('delete from public.%I where %I in (select id from public.dummy_users)', f.tbl, f.col);
      get diagnostics n = row_count;
    else execute format('select count(*) from public.%I where %I in (select id from public.dummy_users)', f.tbl, f.col) into n;
    end if;
    if n > 0 then res := res || jsonb_build_object(f.tbl || '.' || f.col, n); end if;
  end loop;
  if real then
    delete from public.profiles where id in (select id from public.dummy_users);
    delete from auth.users where id in (select id from public.dummy_users);
    delete from public.dummy_users;
    delete from public.qa_secret;
  end if;
  return jsonb_build_object('mode', case when real then 'deleted' else 'preview' end, 'rows', res);
end $$;
revoke execute on function public.qa_purge(text) from public, anon, authenticated;
