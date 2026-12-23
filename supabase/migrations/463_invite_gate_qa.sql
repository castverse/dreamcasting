-- 12/23 David: QA 기기에서만 입구 로고로 다시 입장. note가 'QA 입장'인 초대 코드면 qa를 돌려줌(기간이 끝나면 다시 통과도 막음)
CREATE OR REPLACE FUNCTION public.invite_gate(c text, sid text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare ic invite_code; n int; s text := left(coalesce(sid, ''), 64); q jsonb := '{}'::jsonb;
begin
  if length(s) < 6 then return jsonb_build_object('ok', false, 'why', 'sid'); end if;
  select * into ic from invite_code where code = upper(trim(c)) for update;
  if ic.code is null then return jsonb_build_object('ok', false, 'why', 'none'); end if;
  if ic.note = 'QA 입장' then
    if ic.expires_at is not null and ic.expires_at <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
    q := jsonb_build_object('qa', true);
  end if;
  if exists(select 1 from invite_gate_use g where g.code = ic.code and g.sid = s) then
    return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스'), 'again', true) || q;
  end if;
  if ic.expires_at is not null and ic.expires_at <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  select count(*) into n from invite_gate_use g where g.code = ic.code;
  if greatest(n, ic.uses) >= ic.max_uses then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  insert into invite_gate_use(code, sid) values (ic.code, s);
  return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스')) || q;
end $function$;
