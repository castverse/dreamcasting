-- 운영용 서버 함수를 부르는 예약 작업에 운영 열쇠 헤더를 더함(Authorization은 다른 작업이 꺼내 쓰므로 그대로)
-- 되돌리기: down/429_ops_key.down.sql (원래 명령은 backup.cron_job_429)
create table if not exists backup.cron_job_429 as select jobid, jobname, schedule, command, active, now() as saved_at from cron.job;

do $$
declare r record; c text; k text := $k$(select v from public.ops_secret where k='buddy_wake')$k$;
begin
  for r in select jobid, command from cron.job
    where command ~ 'functions/v1/(actors|autogen|blurb|books|buzz|charts|deathsync|igdb|ingest|ipgen|ipsync|kobis|metrics|newsfeed|pageviews|pool|prior|prodgen|recommend|scout|socials|wordsync|yt|ytmeta|vision)\M'
      and command not like '%x-buddy-key%'
  loop
    c := regexp_replace(r.command, '(headers\s*:=\s*jsonb_build_object\()', '\1''x-buddy-key'',' || k || ',', 'g');
    c := regexp_replace(c, '(headers\s*:=\s*''\{[^'']*\}''::jsonb)', '\1||jsonb_build_object(''x-buddy-key'',' || k || ')', 'g');
    if (select count(*) from regexp_matches(c, 'x-buddy-key', 'g')) <> (select count(*) from regexp_matches(c, 'functions/v1/', 'g')) then
      raise exception '열쇠를 넣지 못한 예약 작업: %', r.jobid;
    end if;
    perform cron.alter_job(r.jobid, command := c);
  end loop;
end $$;

create or replace function public.ott_draft_kick()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare tl text[] := ott_draft_todo(); auth text;
begin
  if coalesce(array_length(tl,1),0) = 0 then return jsonb_build_object('titles', 0); end if;
  select substring(command from 'Bearer ([A-Za-z0-9._-]+)') into auth from cron.job where jobname = 'dc-autogen-weekly';
  perform net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/autogen',
    headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||auth,'x-buddy-key',(select v from ops_secret where k='buddy_wake')),
    body:=jsonb_build_object('titles', to_jsonb(tl), 'src', 'netflix', 'n', 5), timeout_milliseconds:=140000);
  return jsonb_build_object('titles', array_length(tl,1), 'list', to_jsonb(tl));
end $function$;
