-- 416 되돌리기. 검사 대기 줄은 거절함으로(지우지 않음). 거르기 전 상태는 backup.ext_cand_20261223_* 에 있음
update public.ext_cand set status = 'rejected', why = '검사 전(416 되돌림)' where status = 'unchecked';
alter table public.ext_cand drop constraint if exists ext_cand_status_check;
alter table public.ext_cand add constraint ext_cand_status_check check (status = any (array['pending','approved','rejected']));
create or replace function public.watch_apply(rows jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare r jsonb; n_rej int := 0; n_up int := 0;
begin
  for r in select * from jsonb_array_elements(coalesce(rows, '[]'::jsonb)) loop
    if r->>'keep' = 'false' then
      update ext_cand set status = 'rejected', why = left(coalesce(r->>'why', ''), 120), decided_at = now() where id = (r->>'id')::bigint and status = 'pending';
      if found then n_rej := n_rej + 1; end if;
    else
      update ext_cand set kind = coalesce(r->>'kind', kind), topic_id = coalesce(nullif(r->>'tid', ''), topic_id), why = '' where id = (r->>'id')::bigint and status = 'pending';
      if found then n_up := n_up + 1; end if;
    end if;
  end loop;
  return jsonb_build_object('rejected', n_rej, 'kept', n_up, 'pending', (select count(*) from ext_cand where status = 'pending'));
end $function$;
create or replace function public.watch_put(rows jsonb, tids text[])
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare r jsonb; s jsonb; n_up int := 0; t text;
begin
  for r in select * from jsonb_array_elements(coalesce(rows, '[]'::jsonb)) loop
    s := sns_url(r->>'url'); if s is null and r->>'site' in ('reddit','web') then s := jsonb_build_object('site', r->>'site', 'url', r->>'url'); end if;
    if s is null then continue; end if;
    insert into ext_cand(url, site, title, author, thumb, published_at, views, likes, score, topic_id, q, src, ai_guess, kind)
    values (s->>'url', s->>'site', left(coalesce(r->>'title', ''), 200), left(coalesce(r->>'author', ''), 80), nullif(r->>'thumb', ''),
      nullif(r->>'at', '')::timestamptz, nullif(r->>'views', '')::bigint, nullif(r->>'likes', '')::bigint, coalesce((r->>'score')::numeric, 0),
      nullif(r->>'tid', ''), left(coalesce(r->>'q', ''), 120), coalesce(r->>'src', ''), coalesce((r->>'ai')::boolean, false), coalesce(r->>'kind', ''))
    on conflict (url) do update set views = coalesce(excluded.views, ext_cand.views), likes = coalesce(excluded.likes, ext_cand.likes),
      score = greatest(ext_cand.score, excluded.score), seen_at = now(), thumb = coalesce(ext_cand.thumb, excluded.thumb);
    n_up := n_up + 1;
  end loop;
  foreach t in array coalesce(tids, '{}') loop
    insert into watch_state(topic_id) values (t) on conflict (topic_id) do update set last_at = now(), runs = watch_state.runs + 1;
  end loop;
  return jsonb_build_object('rows', n_up, 'pending', (select count(*) from ext_cand where status = 'pending'));
end $function$;
