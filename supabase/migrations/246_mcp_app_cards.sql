-- 12/9 David: 외부 AI 앱 안 승인 카드(MCP Apps). 승인과 넘기기는 사람이 카드 버튼으로만.
-- 버튼은 앱 전용 도구(model은 못 부름) + 일회용 표(ticket, 결과 _meta로만 화면에 전달, 모델 맥락에 안 들어감)로 이중 확인
create table if not exists public.agent_ui_tickets(
  ticket text primary key, owner uuid not null, agent_id bigint not null, role_id bigint not null,
  expires_at timestamptz not null, used_at timestamptz);
alter table public.agent_ui_tickets enable row level security;
create index if not exists agent_ui_tickets_exp on public.agent_ui_tickets(expires_at);

create or replace function public.mcp_app_cards(aid bigint, lim int default 6) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid; out jsonb;
begin
  select owner into o from agents where id = aid and revoked_at is null;
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  delete from agent_ui_tickets where expires_at < now() - interval '1 day';
  with pk as (
    select distinct on (p.role_id) p.role_id, p.agent_id, p.candidate_id, p.why, a.name agent, a.provider
    from agent_picks p join agents a on a.id = p.agent_id and a.revoked_at is null
    join roles r on r.id = p.role_id
    where p.owner = o and r.stage in ('dream','rumor') and role_open(r.id)
      and not exists(select 1 from votes v where v.role_id = p.role_id and v.user_id = o)
      and not exists(select 1 from agent_decisions d where d.owner = o and d.kind = 'pick' and d.ref_id = p.role_id)
    order by p.role_id, (p.agent_id = aid) desc, (a.provider = 'house'), p.created_at desc),
  sel as (select pk.*, t.id tid, t.title, t.closes_at, r.ch, c.name pick, pe.profile->>'photo' photo, f.fx, f.fy, f.fw, f.fh,
            encode(extensions.gen_random_bytes(18), 'hex') tk
          from pk join roles r on r.id = pk.role_id join topics t on t.id = r.topic_id join candidates c on c.id = pk.candidate_id
          left join people pe on pe.id = c.person_id
          left join img_face f on f.path = regexp_replace(coalesce(pe.profile->>'photo',''), '^.*/', '')
          order by t.closes_at asc nulls last, pk.role_id limit least(greatest(coalesce(lim,6),1),8)),
  ins as (insert into agent_ui_tickets(ticket, owner, agent_id, role_id, expires_at)
          select tk, o, agent_id, role_id, now() + interval '2 days' from sel returning 1)
  select jsonb_build_object(
    'cards', coalesce((select jsonb_agg(jsonb_build_object('role_id', role_id, 'work', title, 'role', ch, 'pick', pick, 'why', why, 'agent', agent,
        'photo', photo, 'face', case when fx is not null then jsonb_build_object('x', fx, 'y', fy, 'w', fw, 'h', fh) end,
        'closes_at', closes_at, 'url', 'https://castverse.app/#' || tid) order by closes_at asc nulls last, role_id) from sel), '[]'),
    'tickets', coalesce((select jsonb_object_agg(role_id::text, tk) from sel), '{}'),
    'n', (select count(*) from ins)) into out;
  return out;
end $$;
revoke all on function public.mcp_app_cards(bigint, int) from public, anon, authenticated;

create or replace function public.mcp_app_decide(aid bigint, p_ticket text, p_decision text, p_reason text default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare t agent_ui_tickets; o uuid; r jsonb;
begin
  select owner into o from agents where id = aid and revoked_at is null;
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  select * into t from agent_ui_tickets where ticket = p_ticket for update;
  if t.ticket is null or t.owner <> o then raise exception '카드가 만료됐어요. 브리핑을 다시 열어 주세요'; end if;
  if t.used_at is not null then raise exception '이미 처리한 카드예요'; end if;
  if t.expires_at < now() then raise exception '카드가 만료됐어요. 브리핑을 다시 열어 주세요'; end if;
  if p_decision not in ('accepted','rejected') then raise exception '잘못된 요청이에요'; end if;
  perform _as_owner(o);
  r := agent_decide_aid(t.agent_id, 'pick', t.role_id, p_decision, null, null, case when p_decision = 'rejected' then coalesce(p_reason, '그냥 넘길래') end);
  update agent_ui_tickets set used_at = now() where ticket = p_ticket;
  insert into events(kind, user_id, role_id, meta) values ('agent_app_decide', o, t.role_id, jsonb_build_object('aid', aid, 'decision', p_decision));
  return r || jsonb_build_object('role_id', t.role_id);
end $$;
revoke all on function public.mcp_app_decide(bigint, text, text, text) from public, anon, authenticated;
