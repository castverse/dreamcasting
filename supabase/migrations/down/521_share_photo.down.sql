-- 521 되돌리기: 카드는 다시 이름만. 표 share_photo, 버킷, 새 칸은 남겨 둠(지우는 것은 David 확인 뒤). sharecard와 화면은 앞 커밋으로
drop trigger if exists share_photo_down on public.share_photo;
drop trigger if exists share_optout_down on public.likeness_optout;
do $do$ begin execute regexp_replace((select pg_get_functiondef(oid) from pg_proc where proname = '_job_fill' and pronamespace = 'public'::regnamespace), E'  perform _job_try\\(''cardredo''[^\\n]*\\n', ''); end $do$;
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

