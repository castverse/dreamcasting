-- 386 되돌리기: 297의 vs_undo로
-- 297 (12/12 David): VS 한판 한 번 탭 확정 + 되돌리기. 되돌리기는 내가 방금 낸 표만 지우고 같은 대결로 돌아감
create or replace function public.vs_undo(kind text, pk text default null, rid bigint default null, x bigint default null, y bigint default null, cat text default null, tg text default null, dev text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := auth.uid(); me text; n int := 0; c int;
begin
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  if me is null then raise exception '잠시 후 다시 눌러 주세요'; end if;
  if kind in ('role','chem','orig','legacy') then
    if u is null or pk is null then raise exception '되돌릴 표가 없어요'; end if;
    delete from vs_log v where v.user_id = u and v.pkey = pk and v.at > now() - interval '10 minutes';
    get diagnostics c = row_count; n := n + c;
    if kind = 'role' and rid is not null and x is not null and y is not null then
      delete from duel_votes d where d.user_id = u and d.role_id = rid and d.a = least(x, y) and d.b = greatest(x, y) and d.created_at > now() - interval '10 minutes';
      get diagnostics c = row_count; n := n + c;
    end if;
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
