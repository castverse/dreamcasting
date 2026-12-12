-- 291 (12/12 David): 초대 코드는 게스트에도 유지. 가까운 지인(F&F)용 운영자 코드 20장(note 'F&F', 1회용, 만료 없음)
-- F&F 코드로 들어온 사람은 my_invites가 만들어 주는 내 초대 코드를 5장 대신 10장
do $d$ declare d text; begin
  d := pg_get_functiondef('public.my_invites()'::regprocedure);
  d := replace(d, 'begin
  if not exists(select 1 from invite_code where owner = u) then', 'begin
  if exists (select 1 from invite_use iu join invite_code ic on ic.code = iu.code where iu.user_id = u and ic.note = ''F&F'') then k := 10; end if;
  if not exists(select 1 from invite_code where owner = u) then');
  execute d;
end; $d$;
insert into invite_code(code, owner, max_uses, note) select invite_new_code(), null, 1, 'F&F' from generate_series(1, 20);
