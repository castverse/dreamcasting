-- 249 (12/9, 이슈 #34 안전장치 2): C 기술 변경을 적용하기 직전 영향 받는 표를 backup 스키마로 복사
-- 사용: select public.backup_table('candidates');  -> backup.candidates_20261210_0512 (만든 표 이름을 돌려줌)
-- 일부만: select public.backup_table('candidates', 'role_id in (select id from roles where topic_id = ''x'')');
-- 서비스 롤(밤 작업, 관리자 SQL)만 실행. 화면(anon, authenticated)에서는 부를 수 없음
-- 백업 표는 30일 보관 뒤 정리(실제 삭제라 C 사업: 지울 목록을 결정 요청으로 올림)
create schema if not exists backup;
revoke all on schema backup from public, anon, authenticated;

create table if not exists backup._log (
  id bigserial primary key,
  src text not null,
  dst text not null,
  n bigint not null,
  cond text,
  at timestamptz not null default now()
);
revoke all on backup._log from public, anon, authenticated;

create or replace function public.backup_table(tbl text, cond text default null)
returns text
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  dst text := left(tbl, 40) || '_' || to_char(now() at time zone 'UTC', 'YYYYMMDD_HH24MISS');
  n bigint;
begin
  if tbl !~ '^[a-z_][a-z0-9_]*$' then raise exception 'backup_table: 표 이름이 올바르지 않음 %', tbl; end if;
  if to_regclass('public.' || tbl) is null then raise exception 'backup_table: public.% 없음', tbl; end if;
  -- 조건은 한 문장의 where 절만(여러 문장, 주석 금지)
  if cond is not null and cond ~ '(;|--|/\*|\*/)' then raise exception 'backup_table: 조건에 ; 나 주석을 쓸 수 없음'; end if;
  execute format('create table backup.%I as select * from public.%I %s', dst, tbl, case when cond is null then '' else 'where (' || cond || ')' end);
  get diagnostics n = row_count;
  execute format('revoke all on backup.%I from public, anon, authenticated', dst);
  insert into backup._log(src, dst, n, cond) values (tbl, 'backup.' || dst, n, cond);
  return 'backup.' || dst || ' (' || n || '행)';
end;
$function$;
revoke all on function public.backup_table(text, text) from public, anon, authenticated;
