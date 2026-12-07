-- 12/7 서버 점검(198)에서 발견: admin_check()는 uuid를 돌려주는데(운영자가 아니면 오류) 9개 함수가 "if not admin_check()"로 불러
-- "argument of NOT must be type boolean" 오류로 항상 실패. 관리자 화면 트래픽, 퍼널, 광고 자리, 지표 검토, 판 태그와 링크가 동작하지 않았음.
-- 서버에 지금 들어 있는 정의를 기준으로 그 줄만 perform admin_check();로 바꿈.
do $$ declare f record; d text; begin
  for f in select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.prosrc ~* 'not\s+admin_check\(\)' loop
    d := pg_get_functiondef(f.oid);
    d := regexp_replace(d, 'if\s+not\s+admin_check\(\)\s+then\s+raise\s+exception\s+''[^'']*''\s*;\s*end\s+if\s*;', 'perform admin_check();', 'gi');
    execute d;
  end loop;
end $$;
-- set_topic_links, set_topic_tags: "주제를 연 사람이거나 운영자" 조건이라 오류 대신 참/거짓이 필요. 운영자 여부를 직접 확인
do $$ declare f record; d text; begin
  for f in select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.prosrc ~* 'not\s+admin_check\(\)' loop
    d := pg_get_functiondef(f.oid);
    d := regexp_replace(d, 'not\s+admin_check\(\)', 'not coalesce((select is_admin from profiles where id = auth.uid()), false)', 'gi');
    execute d;
  end loop;
end $$;
