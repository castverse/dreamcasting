-- 391 (12/22 David VS 되돌리기): 배역, 커플 대결의 게스트 표는 vs_log에 방문 번호(sid)로 남는데 vs_undo는 로그인한 사람 것만 지워 게스트는 늘 실패했음. 화면이 보내는 방문 번호(dev)로 그 기기의 비로그인 표만 지움
create or replace function public.vs_undo(kind text, pk text default null, rid bigint default null, x bigint default null, y bigint default null, cat text default null, tg text default null, dev text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := auth.uid(); me text; n int := 0; c int; g text := nullif(left(btrim(coalesce(dev, '')), 64), '');
begin
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  if length(g) < 8 then g := null; end if;
  if me is null and g is null then raise exception '잠시 후 다시 눌러 주세요'; end if;
  if kind in ('role','chem','orig','legacy') then
    if pk is null or (u is null and g is null) then raise exception '되돌릴 표가 없어요'; end if;
    delete from vs_log v where v.pkey = pk and v.at > now() - interval '10 minutes'
      and ((u is not null and v.user_id = u) or (g is not null and v.user_id is null and v.sid = g));
    get diagnostics c = row_count; n := n + c;
    if u is not null and kind = 'role' and rid is not null and x is not null and y is not null then
      delete from duel_votes d where d.user_id = u and d.role_id = rid and d.a = least(x, y) and d.b = greatest(x, y) and d.created_at > now() - interval '10 minutes';
      get diagnostics c = row_count; n := n + c;
    end if;
  elsif me is null then raise exception '잠시 후 다시 눌러 주세요';
  elsif kind = 'cf' then
    delete from cf_duel_vote v where v.voter = me and v.cat_id = cat and v.pa = least(x, y) and v.pb = greatest(x, y) and v.at > now() - interval '10 minutes';
    get diagnostics c = row_count; n := n + c;
  elsif kind = 'ad' then
    delete from cf_vote v where v.voter = me and v.tg = vs_undo.tg and v.at > now() - interval '10 minutes';
    get diagnostics c = row_count; n := n + c;
  else raise exception '되돌릴 수 없는 대결이에요';
  end if;
  return jsonb_build_object('n', n);
end $f$;
revoke all on function public.vs_undo(text,text,bigint,bigint,bigint,text,text,text) from public;
grant execute on function public.vs_undo(text,text,bigint,bigint,bigint,text,text,text) to anon, authenticated;
