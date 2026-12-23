-- 12/23 David 승인(UI/UX 리뷰 "먼저 고칠 것" 1번): 미성년 배우를 성인 배역 후보로 올리지 않음
-- 후보 등록이 어느 길로 오든(추천, 유저, 짝꿍, 예전 후보 되살리기) 트리거가 숨김. 지우지 않고 in_set만 끔
-- 예외: 원작 배우가 그 작품 때 16살이 안 됐던 아역 배역, 공식 발표 배우
create or replace function public._role_child(rid bigint) returns boolean
 language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select nullif(substring(coalesce(t.work->>'year','') from '^\d{4}'), '')::int - extract(year from p.birth)::int < 16
    from roles r join topics t on t.id = r.topic_id join people p on p.id = r.orig_pid where r.id = rid), false)
$f$;
create or replace function public._cand_minor(rid bigint, pid bigint, poolid bigint default null) returns boolean
 language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select p.birth from people p where p.id = pid),
                  (select coalesce(cp.birth, p.birth) from cast_pool cp left join people p on p.id = cp.person_id where cp.id = poolid))
         > current_date - interval '19 years' and not _role_child(rid)
$f$;
create or replace function public.trg_cand_minor() returns trigger
 language plpgsql security definer set search_path to 'public' as $f$
begin
  if not coalesce(new.in_set, true) or coalesce(new.pick_why, '') like '%공식 발표%' then return new; end if;
  if _cand_minor(new.role_id, new.person_id, new.pool_id) then new.in_set := false; end if;
  return new;
end $f$;
revoke all on function public._role_child(bigint) from public, anon, authenticated;
revoke all on function public._cand_minor(bigint, bigint, bigint) from public, anon, authenticated;
revoke all on function public.trg_cand_minor() from public, anon, authenticated;
create or replace trigger z_cand_minor before insert or update of in_set, person_id, pool_id on public.candidates
  for each row execute function trg_cand_minor();

-- 추천 풀 두 곳과 유저가 올리는 길: 서버에 지금 들어 있는 정의에서 필요한 줄만 바꿈
do $$
declare x record; d text; n int;
begin
  for x in select * from (values
    ('public.role_pool_more(bigint,text[],integer)', 'and p.person_id is not null and not coalesce(pe0.blocked, false)',
     $a$and p.person_id is not null and not coalesce(pe0.blocked, false) and (coalesce(p.birth, pe0.birth) is null or coalesce(p.birth, pe0.birth) <= current_date - interval '19 years' or _role_child(r.id))$a$),
    ('public.buddy_addcands_src(uuid,bigint)', 'and p.person_id is not null and not coalesce(pe0.blocked, false)',
     $a$and p.person_id is not null and not coalesce(pe0.blocked, false) and (coalesce(p.birth, pe0.birth) is null or coalesce(p.birth, pe0.birth) <= current_date - interval '19 years' or _role_child(r.id))$a$),
    ('public.add_candidate(bigint,text,text,bigint)', $a$if bl then raise exception '이 후보는 올릴 수 없어요'; end if;$a$,
     $a$if bl then raise exception '이 후보는 올릴 수 없어요'; end if;
  if _cand_minor(rid, p_id) then raise exception '이 배역에는 올릴 수 없는 배우예요. 다른 배우를 골라 주세요'; end if;$a$)
  ) v(fn, a, b) loop
    d := pg_get_functiondef(x.fn::regprocedure);
    if position(x.b in d) > 0 then continue; end if;
    n := (length(d) - length(replace(d, x.a, ''))) / length(x.a);
    if n <> 1 then raise exception '% 바꿀 줄이 %곳', x.fn, n; end if;
    execute replace(d, x.a, x.b);
  end loop;
end $$;

-- 이미 올라와 있던 후보 숨김(표 받은 후보 없음). 되돌릴 때는 backup.candidates_* 의 in_set
select backup_table('candidates', 'in_set');
update candidates c set in_set = false
 where c.in_set and coalesce(c.pick_why, '') not like '%공식 발표%' and _cand_minor(c.role_id, c.person_id, c.pool_id);
