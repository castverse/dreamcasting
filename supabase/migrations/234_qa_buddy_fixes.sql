-- 234 (12/8 독립 검토와 전수 QA). 서버에는 execute_sql로 같은 내용을 반영함(삭제, 갱신이 든 마이그레이션은 확인 창이 자동 취소돼서 나눠 실행)
-- 1) 후보 추가 새 후보 풀: kr, intl 권역은 한글 이름이 있는 배우만(태국 문자, 영문 그대로 이름이 섞이던 것), 그 밖 권역은 한글, 영문, 한자, 가나 이름만
do $$ declare d text;
  o1 text := $o$and (p.region = reg or reg = any(coalesce(p.regions, '{}')))$o$;
  n1 text := $n$and (p.region = reg or reg = any(coalesce(p.regions, '{}')))
        and (case when reg in ('kr','intl') then p.name ~ '[가-힣]' else p.name ~ '^[가-힣A-Za-z0-9 .''-]+$' or p.name ~ '[一-鿿ぁ-ヿ]' end)$n$;
begin
  d := pg_get_functiondef('public.buddy_addcands_src'::regproc);
  if position(o1 in d) = 0 then raise exception 'buddy_addcands_src 정의가 예상과 달라요'; end if;
  execute replace(d, o1, n1);
end $$;

-- 2) 덱 미리 고르기 기록(buddy_prefer): 짝꿍이 그 배역을 고르면 목록에서 뺌(buddy_ctx가 꺼낼 때 at을 epoch로 바꿔 이미 "쓴 것"으로 표시하므로 보조 정리)
do $$ declare d text;
  o text := $o$  insert into buddy_log(owner, agent_id, kind, model, ms) values (o, p_aid, 'pick', p_model, p_ms);$o$;
  n text := $n$  insert into buddy_log(owner, agent_id, kind, model, ms) values (o, p_aid, 'pick', p_model, p_ms);
  update buddy_prefer set rids = array_remove(rids, p_rid) where owner = o and p_rid = any(rids);$n$;
begin
  d := pg_get_functiondef('public.buddy_pick_put'::regproc);
  if position(o in d) = 0 then raise exception 'buddy_pick_put 정의가 예상과 달라요'; end if;
  execute replace(d, o, n);
end $$;

-- 3) 테스트 계정(qa) 데이터만: 새 규칙 전에 저장된 짝꿍 이유의 "100%", 다음 후보 이유의 TMDB 문장 정리, 태국 문자 이름이 섞인 새 후보 캐시 만료(at = epoch)
--    David 계정 데이터는 건드리지 않음. 실제 실행은 execute_sql로 한 줄씩(문장 다듬기 포함)
