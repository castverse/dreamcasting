-- 운영 대시보드(admin.html 개요 탭)용 지표 묶음. 운영자만(op_check). 읽기 전용
-- 기준 시간대: 한국(KST). 더미 유저(dummy_users)는 유저 지표에서 뺌
create or replace function public.ops_bi(days int default 14)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare
  d int := greatest(7, least(coalesce(days,14), 60));
  t0 timestamptz := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
  wk timestamptz := now() - interval '7 day';
  r jsonb := '{}'::jsonb;
begin
  perform op_check();

  -- 핵심 숫자
  r := r || jsonb_build_object('kpi', jsonb_build_object(
    'users', (select count(*) from profiles p where not exists(select 1 from dummy_users u where u.id=p.id)),
    'users_7d', (select count(*) from profiles p where p.created_at>=wk and not exists(select 1 from dummy_users u where u.id=p.id)),
    'users_1d', (select count(*) from profiles p where p.created_at>=t0 and not exists(select 1 from dummy_users u where u.id=p.id)),
    'visits_1d', (select count(distinct sid) from ux_events where created_at>=t0),
    'visits_7d', (select count(distinct sid) from ux_events where created_at>=wk),
    'members_7d', (select count(distinct user_id) from ux_events e where created_at>=wk and user_id is not null and not exists(select 1 from dummy_users u where u.id=e.user_id)),
    'devices', (select count(*) from ux_device),
    'ret_w1', (select case when count(*)=0 then null else round(100.0*count(*) filter (where last_at>=first_at+interval '1 day')/count(*)) end
               from ux_device where first_at between now()-interval '14 day' and now()-interval '7 day')
  ));

  -- 날짜별 방문(세션), 로그인 유저, 신규 가입
  r := r || jsonb_build_object('daily', (select coalesce(jsonb_agg(x order by x->>'d'),'[]') from (
    select jsonb_build_object('d', to_char(g,'MM-DD'),
      'v', (select count(distinct sid) from ux_events where created_at>=g at time zone 'Asia/Seoul' and created_at<(g+interval '1 day') at time zone 'Asia/Seoul'),
      'm', (select count(distinct user_id) from ux_events e where user_id is not null and created_at>=g at time zone 'Asia/Seoul' and created_at<(g+interval '1 day') at time zone 'Asia/Seoul'
              and not exists(select 1 from dummy_users u where u.id=e.user_id)),
      'n', (select count(*) from profiles p where created_at>=g at time zone 'Asia/Seoul' and created_at<(g+interval '1 day') at time zone 'Asia/Seoul'
              and not exists(select 1 from dummy_users u where u.id=p.id)),
      'a', (select count(*) from vs_log where at>=g at time zone 'Asia/Seoul' and at<(g+interval '1 day') at time zone 'Asia/Seoul')) x
    from generate_series((now() at time zone 'Asia/Seoul')::date - (d-1), (now() at time zone 'Asia/Seoul')::date, interval '1 day') g) s));

  -- 기기
  r := r || jsonb_build_object('device', jsonb_build_object(
    'dev', (select coalesce(jsonb_object_agg(k,c),'{}') from (select coalesce(dev,'?') k, count(*) c from ux_device group by 1) x),
    'os', (select coalesce(jsonb_object_agg(k,c),'{}') from (select coalesce(os,'?') k, count(*) c from ux_device group by 1) x),
    'browser', (select coalesce(jsonb_object_agg(k,c),'{}') from (select coalesce(browser,'?') k, count(*) c from ux_device group by 1) x),
    'width', (select coalesce(jsonb_object_agg(k,c),'{}') from (select case when w is null then '?' when w<400 then '~399' when w<480 then '400~479'
                when w<768 then '480~767' when w<1200 then '768~1199' else '1200~' end k, count(*) c from ux_device group by 1) x),
    'pwa', (select count(*) from ux_device where pwa),
    'lang', (select coalesce(jsonb_object_agg(k,c),'{}') from (select coalesce(split_part(lang,'-',1),'?') k, count(*) c from ux_device group by 1 order by 2 desc limit 6) x)
  ));

  -- 7일 참여(행동별 건수)
  r := r || jsonb_build_object('act', jsonb_build_object(
    'vs', (select count(*) from vs_log where at>=wk),
    'vote', (select count(*) from votes where created_at>=wk),
    'duel', (select count(*) from duel_votes where created_at>=wk),
    'cf_vote', (select count(*) from cf_vote where at>=wk),
    'cf_copy', (select count(*) from cf_copy where created_at>=wk),
    'bet', (select count(*) from pm_bet where created_at>=wk),
    'bet_pt', (select coalesce(sum(stake),0) from pm_bet where created_at>=wk),
    'comment', (select count(*) from thread_comments where created_at>=wk and not deleted),
    'fanart', (select count(*) from fan_art where created_at>=wk),
    'click', (select count(*) from out_clicks where created_at>=wk)
  ));

  -- 화면 이동 상위(7일)
  r := r || jsonb_build_object('ux', (select coalesce(jsonb_agg(jsonb_build_object('k',kind,'c',c,'s',s) order by c desc),'[]') from (
    select kind, count(*) c, count(distinct sid) s from ux_events where created_at>=wk group by 1 order by 2 desc limit 14) x));

  -- 바깥 링크 클릭(7일): 종류별, 작품별
  r := r || jsonb_build_object('clicks', jsonb_build_object(
    'kind', (select coalesce(jsonb_object_agg(k,c),'{}') from (select coalesce(kind,'?') k, count(*) c from out_clicks where created_at>=wk group by 1) x),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('id',o.topic_id,'t',coalesce(t.title,o.topic_id),'c',o.c) order by o.c desc),'[]') from (
       select topic_id, count(*) c from out_clicks where created_at>=wk and topic_id is not null group by 1 order by 2 desc limit 8) o left join topics t on t.id=o.topic_id)
  ));

  -- 화제성 지수 상승 폭 상위(배우, 작품)
  r := r || jsonb_build_object('hype', (select coalesce(jsonb_agg(jsonb_build_object('k',kind,'ref',ref,'idx',idx,'dx',dx) order by kind, dx desc),'[]') from (
    select * from (
      select a.kind, a.ref, round(a.idx::numeric,1) idx, round((a.idx-b.idx)::numeric,1) dx,
        row_number() over (partition by a.kind order by a.idx-b.idx desc) rn
      from hype_day a join hype_day b on b.kind=a.kind and b.ref=a.ref and b.day=a.day-1
      where a.day=(select max(day) from hype_day)) y where rn<=5) z));

  -- 검수 대기 건수
  r := r || jsonb_build_object('queue', jsonb_build_object(
    'auto', (select count(*) from topics where auto->>'status'='pending'),
    'ext', (select count(*) from ext_cand where status='pending'),
    'fanart_rep', (select count(*) from fan_art where status='live' and reports>0),
    'cf_rep', (select count(*) from cf_copy where not hidden and reports>0),
    'comment_rep', (select count(*) from thread_comments where not hidden and not deleted and down>=3)
  ));

  -- 자동 작업 상태(48시간)
  r := r || jsonb_build_object('jobs', (select coalesce(jsonb_agg(x order by (x->>'bad')::int desc, x->>'job'),'[]') from (
    select jsonb_build_object('job', job,
      'ok', count(*) filter (where status='ok'),
      'fail', count(*) filter (where status='failed'),
      'stuck', count(*) filter (where status='running' and started_at<now()-interval '1 hour'),
      'last_ok', max(finished_at) filter (where status='ok'),
      'err', (select left(error,160) from job_run j2 where j2.job=j.job and j2.status='failed' order by started_at desc limit 1),
      'bad', case when count(*) filter (where status='failed')>0 then 1 else 0 end) x
    from job_run j where started_at>now()-interval '48 hour' group by job) s));

  r := r || jsonb_build_object('at', now());
  return r;
end $$;

revoke all on function public.ops_bi(int) from public, anon;
grant execute on function public.ops_bi(int) to authenticated;
