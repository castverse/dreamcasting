-- 310 (12/13 David): 기기 정보와 대략 지역(시간대, 언어로 추정). IP, 기기 고유번호, 정밀 위치는 받지 않음.
-- 개인정보처리방침 개정(2027-01-14안) 시행 전까지 스위치 app_config device_meta 꺼 둠(켜져 있을 때만 저장)
alter table public.device_link add column if not exists dev jsonb;
insert into app_config(k, v) values ('device_meta', '{"on":false}') on conflict (k) do nothing;
create or replace function public.device_meta_put(p_sid text, p_meta jsonb)
returns void language plpgsql security definer set search_path to 'public' as $$
declare m jsonb;
begin
  if coalesce((select (v->>'on')::boolean from app_config where k = 'device_meta'), false) = false then return; end if;
  if p_sid is null or char_length(p_sid) not between 8 and 40 or jsonb_typeof(p_meta) <> 'object' or length(p_meta::text) > 600 then return; end if;
  -- 정해진 칸만 남김
  select jsonb_object_agg(key, value) into m from jsonb_each(p_meta)
   where key in ('dev', 'os', 'osv', 'br', 'app', 'appv', 'scr', 'lang', 'tz', 'cc', 'pwa');
  insert into device_link(sid, user_id, dev) values (p_sid, auth.uid(), m)
    on conflict (sid) do update set dev = m, last_at = now(), user_id = coalesce(device_link.user_id, excluded.user_id);
end $$;
revoke all on function public.device_meta_put(text, jsonb) from public;
grant execute on function public.device_meta_put(text, jsonb) to anon, authenticated;
