-- VS 한판 투표는 로그인(프로필 있는 계정)만. 초대제와 같은 기준이고, 같은 대결 중복 투표는 vs_log 유일 제약(user_id, pkey)이 막음
do $$ declare d text := pg_get_functiondef('public.vs_log_add(text,text,bigint,bigint,bigint,boolean,integer,text,text,jsonb)'::regprocedure); n text;
begin
  n := replace(d, $q$if u is null and coalesce(length(s), 0) < 8 then raise exception '세션 정보가 없어요'; end if;$q$,
    $q$if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 투표해 주세요'; end if;$q$);
  if n = d then raise exception 'vs_log_add 패치 위치를 못 찾음'; end if;
  execute n;
end $$;
