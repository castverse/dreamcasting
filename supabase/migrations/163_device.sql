-- 12/2 기기 정보: 기기 종류(모바일, 태블릿, 데스크탑), OS, 브라우저, 화면 크기, 홈 화면 앱(PWA) 여부, 언어, 시간대
-- 원본 User-Agent 문자열은 저장하지 않고 브라우저에서 나눈 범주만. 방문 기기(sid, localStorage dcSid)당 한 줄, 마지막 방문 시각 갱신
create table if not exists public.ux_device(
  sid text primary key,
  user_id uuid references public.profiles(id) on delete set null,
  dev text check (dev in ('mobile','tablet','desktop')),
  os text, browser text, w int, h int, dpr numeric(3,1), pwa boolean, lang text, tz text,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  visits int not null default 1
);
create index if not exists ux_device_last_idx on public.ux_device(last_at);
alter table public.ux_device enable row level security;

create or replace function public.log_device(sid text, d jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if sid is null or char_length(sid) not between 8 and 40 or jsonb_typeof(d) <> 'object' then return; end if;
  insert into ux_device(sid, user_id, dev, os, browser, w, h, dpr, pwa, lang, tz)
  values (log_device.sid, u,
    case when d->>'dev' in ('mobile','tablet','desktop') then d->>'dev' end,
    left(d->>'os', 20), left(d->>'br', 20),
    case when d->>'w' ~ '^[0-9]{1,5}$' then least((d->>'w')::int, 10000) end, case when d->>'h' ~ '^[0-9]{1,5}$' then least((d->>'h')::int, 10000) end,
    case when d->>'dpr' ~ '^[0-9.]{1,4}$' then least((d->>'dpr')::numeric, 9.9) end,
    case when d->>'pwa' in ('true','false') then (d->>'pwa')::boolean end, left(d->>'lang', 12), left(d->>'tz', 40))
  on conflict on constraint ux_device_pkey do update set user_id = coalesce(u, ux_device.user_id), dev = excluded.dev, os = excluded.os, browser = excluded.browser,
    w = excluded.w, h = excluded.h, dpr = excluded.dpr, pwa = excluded.pwa, lang = excluded.lang, tz = excluded.tz,
    visits = ux_device.visits + case when ux_device.last_at < now() - interval '30 minutes' then 1 else 0 end, last_at = now();
end $$;
