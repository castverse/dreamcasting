-- 바깥 링크(12/23 David): 모은 링크는 '검사 대기(unchecked)'로 들어오고, 새 기준을 통과한 것만 검수 대기(pending)로.
-- 거절함에는 이유가 남고 운영 화면에서 되살릴 수 있음. 지우는 줄은 없음
alter table public.ext_cand add column if not exists ctx text;
alter table public.ext_cand drop constraint if exists ext_cand_status_check;
alter table public.ext_cand add constraint ext_cand_status_check check (status = any (array['unchecked','pending','approved','rejected']));

create or replace function public.watch_put(rows jsonb, tids text[])
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare r jsonb; s jsonb; n_up int := 0; t text;
begin
  for r in select * from jsonb_array_elements(coalesce(rows, '[]'::jsonb)) loop
    s := sns_url(r->>'url'); if s is null and r->>'site' in ('reddit','web') then s := jsonb_build_object('site', r->>'site', 'url', r->>'url'); end if;
    if s is null then continue; end if;
    insert into ext_cand(url, site, title, author, thumb, published_at, views, likes, score, topic_id, q, src, ai_guess, kind, status, ctx)
    values (s->>'url', s->>'site', left(coalesce(r->>'title', ''), 200), left(coalesce(r->>'author', ''), 80), nullif(r->>'thumb', ''),
      nullif(r->>'at', '')::timestamptz, nullif(r->>'views', '')::bigint, nullif(r->>'likes', '')::bigint, coalesce((r->>'score')::numeric, 0),
      nullif(r->>'tid', ''), left(coalesce(r->>'q', ''), 120), coalesce(r->>'src', ''), coalesce((r->>'ai')::boolean, false), coalesce(r->>'kind', ''),
      'unchecked', nullif(left(coalesce(r->>'ctx', ''), 1000), ''))
    on conflict (url) do update set views = coalesce(excluded.views, ext_cand.views), likes = coalesce(excluded.likes, ext_cand.likes),
      score = greatest(ext_cand.score, excluded.score), seen_at = now(), thumb = coalesce(ext_cand.thumb, excluded.thumb), ctx = coalesce(excluded.ctx, ext_cand.ctx);
    n_up := n_up + 1;
  end loop;
  foreach t in array coalesce(tids, '{}') loop
    insert into watch_state(topic_id) values (t) on conflict (topic_id) do update set last_at = now(), runs = watch_state.runs + 1;
  end loop;
  return jsonb_build_object('rows', n_up, 'pending', (select count(*) from ext_cand where status = 'pending'));
end $function$;

-- 판정 반영: 아직 사람이 정하지 않은 줄(unchecked, pending)만. 남긴 줄에도 이유를 적음
create or replace function public.watch_apply(rows jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare r jsonb; n_rej int := 0; n_up int := 0;
begin
  for r in select * from jsonb_array_elements(coalesce(rows, '[]'::jsonb)) loop
    if r->>'keep' = 'false' then
      update ext_cand set status = 'rejected', why = left(coalesce(r->>'why', ''), 120), decided_at = now() where id = (r->>'id')::bigint and status in ('unchecked', 'pending');
      if found then n_rej := n_rej + 1; end if;
    elsif r->>'keep' = 'true' then
      update ext_cand set status = 'pending', kind = coalesce(r->>'kind', kind), topic_id = coalesce(nullif(r->>'tid', ''), topic_id), why = left(coalesce(r->>'why', ''), 120) where id = (r->>'id')::bigint and status in ('unchecked', 'pending');
      if found then n_up := n_up + 1; end if;
    end if;
  end loop;
  return jsonb_build_object('rejected', n_rej, 'kept', n_up, 'pending', (select count(*) from ext_cand where status = 'pending'), 'unchecked', (select count(*) from ext_cand where status = 'unchecked'));
end $function$;

-- watch 함수가 열쇠를 직접 확인하므로 매일 실행도 x-buddy-key로 부름
select cron.alter_job(jobid, command := $c$select net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/watch', headers:=jsonb_build_object('Content-Type','application/json','x-buddy-key',(select v from ops_secret where k='buddy_wake')), body:='{"n":12,"yq":8}'::jsonb, timeout_milliseconds:=150000)$c$)
from cron.job where jobname = 'dc-watch-daily';
