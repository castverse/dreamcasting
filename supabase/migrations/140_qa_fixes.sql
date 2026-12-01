-- 12/1 QA 수정(서버에 직접 적용함)
-- 토론 댓글 삭제: admin_check()는 uuid를 돌려주고 운영자가 아니면 예외라 OR 조건에 쓸 수 없어 모든 삭제가 실패했음
create or replace function public.delete_thread(cid bigint) returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  update thread_comments set deleted = true where id = cid and (user_id = auth.uid() or coalesce((select is_admin from profiles where id = auth.uid()), false));
  if not found then raise exception '내 글이나 운영자만 지울 수 있어요'; end if;
end $function$;
-- cron 변경(참고): dc-ingest-signals-hourly는 {"action":"signals","limit":130,"offset":0~520} 5회, dc-ingest-signals-daily는 {"daily":true,"news":false,"limit":300,"offset":0~900} 4회 호출
