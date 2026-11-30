-- 118 배역 도감에 stage를 넣음: dream/rumor는 VS 한판 카드 투표, cast/airing은 작품 상세의 싱크로율로 보냄. 초안 판(auto pending)은 확실히 제외
do $$ declare d text := pg_get_functiondef('public.role_catalog(text)'::regprocedure); n text;
begin
  n := replace(d, 'select ro.id, ro.ch, ro.descr, ro.slot,', 'select ro.id, ro.ch, ro.descr, ro.slot, ro.stage,');
  n := replace(n, 'where coalesce(t.opens_at, now()) <= now() and t.closed_at is null and coalesce(ro.kind,''cast'') <> ''opt''', 'where coalesce(t.opens_at, now()) <= now() and t.closed_at is null and coalesce(t.auto->>''status'','''') <> ''pending'' and coalesce(ro.kind,''cast'') <> ''opt''');
  n := replace(n, 'where rt.status = ''live'' and coalesce(t.opens_at, now()) <= now() and t.closed_at is null group by 1', 'where rt.status = ''live'' and coalesce(t.opens_at, now()) <= now() and t.closed_at is null and coalesce(t.auto->>''status'','''') <> ''pending'' group by 1');
  if n = d or position('ro.stage' in n) = 0 or (length(n) - length(replace(n, '''pending''', ''))) / 9 <> 2 then raise exception 'role_catalog 패치 위치를 못 찾음'; end if;
  execute n;
end $$;
