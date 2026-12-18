-- 355 (12/17 밤 David 승인): 열린 배역의 배역 유형(rtype, 16결) 채우기. 12/17 열린 배역 988개 중 61개만 분류돼 있어
-- 결과 화면 "닮은 배역 더"와 배역 탭 지도가 빈약했음. Edge Function roletype이 배역 분석 카드(요약, 결 태그)와 배역 설명으로 Gemini에 물어 채움.
-- 이미 있는 rtype은 덮지 않음(사람이 넣은 값 보호). 판단이 어려운 배역은 "?"로 두고 7일 뒤 다시.
create table if not exists public.role_type_try (role_id bigint primary key, at timestamptz not null default now(), code text, model text);
alter table public.role_type_try enable row level security;

create or replace function public.roletype_todo(n int default 40)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select r.id, r.ch, t.title, t.cat, left(coalesce(r.descr, ''), 160) descr, r.orig,
           rc.card->>'summary' summary, rc.card->'tags' tags
      from roles r join topics t on t.id = r.topic_id
      left join role_card rc on rc.role_id = r.id
      left join role_type_try tt on tt.role_id = r.id
     where r.rtype is null and r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id)
       and (tt.role_id is null or tt.at < now() - interval '7 days')
     order by (rc.role_id is null), r.id
     limit greatest(1, least(coalesce(n, 40), 60))) x;
$$;

create or replace function public.roletype_put(items jsonb, p_model text default null)
returns int language plpgsql security definer set search_path to 'public' as $$
declare k int := 0; it jsonb;
begin
  for it in select * from jsonb_array_elements(coalesce(items, '[]'::jsonb)) loop
    insert into role_type_try(role_id, at, code, model) values ((it->>'id')::bigint, now(), it->>'code', p_model)
      on conflict (role_id) do update set at = now(), code = excluded.code, model = excluded.model;
    if (it->>'code') ~ '^[WC][LD][MP][GA]$' then
      update roles set rtype = it->>'code' where id = (it->>'id')::bigint and rtype is null;
      if found then k := k + 1; end if;
    end if;
  end loop;
  return k;
end $$;

revoke all on function public.roletype_todo(int) from public, anon, authenticated;
revoke all on function public.roletype_put(jsonb, text) from public, anon, authenticated;
