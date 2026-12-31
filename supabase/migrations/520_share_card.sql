-- 520 내 캐스팅 공유 카드(12/30 PT David "버튼 4개로 함께 넣기"): 공유할 때마다 고른 배우가 담긴 링크 미리보기
-- 누가 만들었는지는 남기지 않음. 글자는 모두 서버에 있는 작품, 배역, 배우 이름에서만 가져옴
create table if not exists public.share_card(
  code text primary key check (code ~ '^[0-9a-f]{16}$'),
  tid text not null,
  rid bigint,
  title text not null,
  descr text not null,
  img text not null,
  created_at timestamptz not null default now());
alter table public.share_card enable row level security;
revoke all on public.share_card from public, anon, authenticated;

-- 화면이 보낸 배역과 배우가 실제로 있는지 보고 그림에 쓸 글자를 돌려줌. 하나라도 맞지 않으면 null
create or replace function public.share_card_src(p_tid text, p_rows jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare t record; x record; r record; nm text; o jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) not between 1 and 20 then return null; end if;
  select id, title, cat into t from topics where id = p_tid and opens_at <= now(); -- 아직 열지 않은 초안 제목이 새지 않게
  if not found then return null; end if;
  for x in select * from jsonb_to_recordset(p_rows) as j(rid bigint, name text, keep boolean) loop
    select id, ch into r from roles where id = x.rid and topic_id = t.id;
    if not found then return null; end if;
    if coalesce(x.keep, false) then nm := null;
    else
      if exists (select 1 from people where name = x.name and blocked) then return null; end if;
      select c.name into nm from candidates c where c.role_id = r.id and c.name = x.name limit 1;
      if nm is null then select p.name into nm from people p where p.name = x.name and p.merged_into is null limit 1; end if;
      if nm is null then return null; end if;
    end if;
    o := o || jsonb_build_object('rid', r.id, 'ch', r.ch, 'name', nm);
  end loop;
  return jsonb_build_object('tid', t.id, 'title', t.title, 'cat', t.cat, 'rows', o);
end $function$;
revoke all on function public.share_card_src(text, jsonb) from public, anon, authenticated;
grant execute on function public.share_card_src(text, jsonb) to service_role;

-- 미리보기를 읽는 SNS에게 화면 Worker가 돌려줄 값(공개 글자뿐)
create or replace function public.share_card_get(p_code text)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$ select jsonb_build_object('tid', tid, 'rid', rid, 'title', title, 'descr', descr, 'img', img) from share_card where code = p_code $function$;
revoke all on function public.share_card_get(text) from public;
grant execute on function public.share_card_get(text) to anon, authenticated, service_role;

insert into public.edge_limit(fn, per_ip, total) values ('sharecard', 80, 5000) on conflict (fn) do nothing;
