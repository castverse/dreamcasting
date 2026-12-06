-- 12/5: 작품 제안판 공감 버튼 오류(column reference "on_" is ambiguous) 수정. 변수 이름을 v_on으로
CREATE OR REPLACE FUNCTION public.prop_like(pid bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); v_on boolean;
begin
  if u is null then raise exception '로그인하고 공감해 주세요'; end if;
  insert into proposal_like as pl (user_id, proposal_id, on_) values (u, pid, true)
  on conflict (user_id, proposal_id) do update set on_ = not pl.on_, created_at = now()
  returning pl.on_ into v_on;
  update proposal set likes = (select count(*) from proposal_like l where l.proposal_id = pid and l.on_) where id = pid;
  return jsonb_build_object('liked', v_on, 'likes', (select likes from proposal where id = pid));
end $function$;
