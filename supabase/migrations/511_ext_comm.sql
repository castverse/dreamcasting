-- 511 바깥 링크: 붙일 수 없는 커뮤니티 글을 승인 대기에서 따로 뺌(12/30 David). 규칙 docs/watch-rules.md
-- 저장된 줄은 바꾸지 않음. 읽을 때만 나눔. 서버에 있는 정의에서 해당 문장만 바꾸고, 못 찾으면 멈춤
create or replace function public._ext_comm(site text) returns boolean language sql immutable as $$ select site in ('web', 'reddit') $$;
revoke all on function public._ext_comm(text) from public, anon, authenticated;

do $do$
declare x record; d text; n text;
begin
  for x in select * from (values
    ('public.ext_admin(text,integer)', $a$from (select status, count(*) n from ext_cand group by 1) z$a$,
      $b$from (select case when status = 'pending' and _ext_comm(site) then 'comm' else status end status, count(*) n from ext_cand group by 1) z$b$),
    ('public.ext_admin(text,integer)', $a$from ext_cand where status = st order by$a$,
      $b$from ext_cand where case st when 'pending' then status = 'pending' and not _ext_comm(site) when 'comm' then status = 'pending' and _ext_comm(site) else status = st end order by$b$),
    ('public.ext_admin_pick(bigint,text,text,boolean,text,text)', $a$판에는 Threads, 인스타그램, X, 유튜브, 틱톡 원 게시물만 붙일 수 있어요. 커뮤니티 글이면 원 게시물 주소를 넣어 주세요$a$,
      $b$붙이지 못했어요. 유튜브, X, 인스타그램, 틱톡, Threads에 있는 글 주소만 붙일 수 있어요. 그런 주소가 없으면 거절을 눌러 주세요$b$),
    ('public.ops_today()', $a$from ext_cand where status = 'pending')$a$, $b$from ext_cand where status = 'pending' and not _ext_comm(site))$b$),
    ('public.ops_bi(integer)', $a$from ext_cand where status='pending')$a$, $b$from ext_cand where status='pending' and not _ext_comm(site))$b$)
  ) v(fn, a, b) loop
    d := pg_get_functiondef(x.fn::regprocedure); n := replace(d, x.a, x.b);
    if n = d then raise exception '바꿀 문장을 찾지 못함: %', x.fn; end if;
    execute n;
  end loop;
end $do$;
