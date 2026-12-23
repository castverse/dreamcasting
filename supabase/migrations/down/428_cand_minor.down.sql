-- 428 되돌리기. 숨긴 후보를 되살리려면 트리거를 뗀 뒤 backup.candidates_<적용 시각>(backup._log에서 확인)의 in_set으로 맞춤
drop trigger if exists z_cand_minor on public.candidates;
do $$
declare x record;
begin
  for x in select * from (values
    ('public.role_pool_more(bigint,text[],integer)', $a$ and (coalesce(p.birth, pe0.birth) is null or coalesce(p.birth, pe0.birth) <= current_date - interval '19 years' or _role_child(r.id))$a$),
    ('public.buddy_addcands_src(uuid,bigint)', $a$ and (coalesce(p.birth, pe0.birth) is null or coalesce(p.birth, pe0.birth) <= current_date - interval '19 years' or _role_child(r.id))$a$),
    ('public.add_candidate(bigint,text,text,bigint)', $a$
  if _cand_minor(rid, p_id) then raise exception '이 배역에는 올릴 수 없는 배우예요. 다른 배우를 골라 주세요'; end if;$a$)
  ) v(fn, a) loop
    execute replace(pg_get_functiondef(x.fn::regprocedure), x.a, '');
  end loop;
end $$;
drop function if exists public.trg_cand_minor();
drop function if exists public._cand_minor(bigint, bigint, bigint);
drop function if exists public._role_child(bigint);
