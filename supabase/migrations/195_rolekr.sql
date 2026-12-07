-- 12/6 전수 검사(D1 언어 표기): 열린 판 배역 이름이 영어나 로마자만 있으면 한국어 읽기를 괄호로 붙이는 일회성 정리용(Edge Function rolekr). 서비스 키만
create or replace function public.rolekr_todo(lim int default 80) returns table(id bigint, ch text, title text)
language sql stable security definer set search_path to 'public' as $$
  select r.id, r.ch, t.title from roles r join topics t on t.id = r.topic_id
  where t.closed_at is null and r.ch ~ '^[A-Za-z .''-]+$' order by r.id limit lim
$$;
create or replace function public.rolekr_set(p jsonb) returns int
language plpgsql security definer set search_path to 'public' as $$
declare x jsonb; k int := 0;
begin
  for x in select * from jsonb_array_elements(p) loop
    update roles set ch = x->>'ch' where id = (x->>'id')::bigint and ch ~ '^[A-Za-z .''-]+$' and (x->>'ch') ~ '\([가-힣]';
    if found then k := k + 1; end if;
  end loop;
  return k;
end $$;
revoke all on function public.rolekr_todo(int) from public, anon, authenticated;
revoke all on function public.rolekr_set(jsonb) from public, anon, authenticated;
