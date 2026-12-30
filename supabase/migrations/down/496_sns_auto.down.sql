-- 496 되돌리기. 표에 더한 칸과 글은 지우지 않고, 함수와 예약만 454 때로. 멈추기만 하려면 update app_config set v=v||'{"on":false}' where k='sns_auto'
do $do$ declare d text := pg_get_functiondef('public._job_fill(integer)'::regprocedure); begin
  execute regexp_replace(d, '\s*perform _job_try\(''sns''[^\n]*', '');
end $do$;
-- 454에 없는 상태는 보류로
update public.sns_post set status = 'held' where status in ('posting','failed','expired');
drop function if exists public._job_sns(int,int), public.sns_sweep(), public.sns_claim(bigint), public.sns_done(bigint,boolean,text,text,text), public.sns_approve(bigint[]),
  public.sns_auto_put(jsonb), public.sns_seen(text[],text[]), public.sns_news_cands(), public.sns_open_roles(), public.sns_names_in(text,text),
  public.admin_sns_conn(boolean), public.admin_sns_switch(boolean);
create or replace function public.admin_sns_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return (select coalesce(jsonb_agg(to_jsonb(s) - 'approved_by' || jsonb_build_object('ready', _sns_ready(s.need)) order by s.seq, s.id), '[]'::jsonb)
    from (select * from sns_post order by created_at desc, id desc limit 200) s);
end $$;

-- p_act: approve(글을 고쳐 넣으면 그 글로 승인), back(승인 거두기, 보류 풀기), hold, posted(올린 뒤 기록)
create or replace function public.admin_sns_set(p_id bigint, p_act text, p_body text default null, p_url text default null) returns void language plpgsql security definer set search_path to 'public' as $$
declare u uuid; s sns_post; t text := nullif(btrim(coalesce(p_url, '')), '');
begin
  u := admin_check();
  select * into s from sns_post where id = p_id for update;
  if not found then raise exception '글을 찾지 못했어요'; end if;
  if p_act = 'approve' then
    if s.status <> 'draft' then raise exception '승인 전 글이 아니에요. 새로 고쳐 주세요'; end if;
    if not _sns_ready(s.need) then raise exception '먼저 준비되어야 할 것이 있어 아직 승인할 수 없어요'; end if;
    update sns_post set body = coalesce(nullif(btrim(p_body), ''), body), status = 'approved', approved_at = now(), approved_by = u, updated_at = now() where id = p_id;
  elsif p_act = 'back' then
    if s.status not in ('approved', 'held') then raise exception '되돌릴 수 없는 글이에요'; end if;
    update sns_post set status = 'draft', approved_at = null, approved_by = null, updated_at = now() where id = p_id;
  elsif p_act = 'hold' then
    if s.status <> 'draft' then raise exception '승인 전 글만 보류할 수 있어요'; end if;
    update sns_post set status = 'held', updated_at = now() where id = p_id;
  elsif p_act = 'posted' then
    if s.status <> 'approved' then raise exception '승인한 글만 기록할 수 있어요'; end if;
    if t is not null and t !~ '^https://(www\.)?(threads\.(com|net)|x\.com|twitter\.com|instagram\.com)/' then raise exception 'Threads, X, 인스타그램 게시물 주소를 넣어 주세요'; end if;
    update sns_post set status = 'posted', posted_at = now(), url = t, updated_at = now() where id = p_id;
  else raise exception '알 수 없는 동작이에요'; end if;
end $$;

revoke execute on function public._sns_ready(text), public.sns_draft_put(text, text, int, text, text, jsonb, text, text) from public, anon, authenticated;
revoke execute on function public.admin_sns_list(), public.admin_sns_set(bigint, text, text, text) from public, anon;
grant execute on function public.admin_sns_list(), public.admin_sns_set(bigint, text, text, text) to authenticated;
drop function if exists public._sns_approve(bigint,uuid,text), public._sns_can_post(text,text), public._sns_x_spent(), public._sns_x_cost(text), public._sns_cfg(text),
  public.sns_tok(text), public.sns_tok_put(text,text), public.sns_conn_put(text,jsonb);
