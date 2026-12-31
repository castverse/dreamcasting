-- 510 공식 계정 팔로우와 반응(12/31 David: 시안 68번 A안, 한 장씩). 규칙 docs/rules/2026-12-31-sns-react.md
-- 팔로우, 댓글, 리포스트는 사람이 앱에서 직접 누름. 서버는 할 일과 문장만 만들고 아무 데도 올리지 않음

create table public.sns_acct (
  id bigint generated always as identity primary key,
  name text not null, net text not null check (net in ('ig','x','threads')), handle text not null check (handle ~ '^[A-Za-z0-9._]{1,40}$'),
  grp text not null check (grp in ('ott','tv','film','actor')), keys text[] not null default '{}', person_id bigint,
  ord int, followed_at timestamptz, off boolean not null default false, created_at timestamptz not null default now());
create unique index sns_acct_u on public.sns_acct (net, lower(handle));
comment on table public.sns_acct is '우리가 팔로우하고 반응할 공식 계정. ord가 있으면 팔로우 목록에 나옴, keys는 소식에서 이 계정을 찾는 말';

create table public.sns_react (
  id bigint generated always as identity primary key,
  acct_id bigint not null references public.sns_acct(id), news_id bigint not null unique, topic_id text, role_id bigint,
  work text, headline text not null, news_url text, pub timestamptz, img text, act text not null default 'comment' check (act in ('comment','repost','own')),
  drafts jsonb not null, status text not null default 'todo' check (status in ('todo','done','skip')),
  did text, body text, url text, own_post bigint, at timestamptz, created_at timestamptz not null default now());
create index sns_react_s on public.sns_react (status, created_at desc);
create index sns_react_a on public.sns_react (acct_id, at desc);
comment on table public.sns_react is '공식 계정에 반응할 일. drafts {comment:[문장], quote, own}. 48시간 지난 todo는 화면과 셈에서 빠짐';

alter table public.sns_acct enable row level security;
alter table public.sns_react enable row level security;
revoke all on public.sns_acct, public.sns_react from public, anon, authenticated;
grant select, insert, update on public.sns_acct, public.sns_react to service_role;

insert into public.sns_acct (ord, name, net, handle, grp, keys) values
  (1,'넷플릭스 코리아','ig','netflixkr','ott','{"넷플릭스"}'),
  (2,'디즈니+ 코리아','ig','disneypluskr','ott','{"디즈니+","디즈니플러스"}'),
  (3,'티빙','ig','tving.official','ott','{"티빙"}'),
  (4,'쿠팡플레이','ig','coupangplay','ott','{"쿠팡플레이"}'),
  (5,'웨이브','ig','wavve.official','ott','{"웨이브"}'),
  (6,'tvN 드라마','ig','tvndrama.official','tv','{"tvN"}'),
  (7,'JTBC 드라마','ig','jtbcdrama','tv','{"JTBC"}'),
  (8,'SBS 드라마','ig','sbsdrama.official','tv','{"SBS"}'),
  (9,'KBS 드라마','ig','kbsdrama','tv','{"KBS"}'),
  (10,'MBC 드라마','ig','mbcdrama_now','tv','{"MBC"}'),
  (11,'ENA 드라마','ig','ena_drama','tv','{"ENA"}'),
  (12,'CJ ENM 영화','ig','cjenmmovie','film','{"CJ ENM","CJENM"}'),
  (13,'쇼박스','ig','showbox.movie','film','{"쇼박스"}'),
  (14,'롯데엔터테인먼트','ig','lotteent.movie','film','{"롯데엔터테인먼트"}'),
  (15,'워너브러더스 코리아','ig','warnerbros.korea','film','{"워너브러더스","워너브라더스"}'),
  (16,'유니버설 픽쳐스','ig','universalpictureskr','film','{"유니버설 픽쳐스","유니버설 픽처스","유니버설픽쳐스","유니버설픽처스"}'),
  (17,'소니 픽쳐스','ig','sonypictureskr_official','film','{"소니 픽쳐스","소니 픽처스","소니픽쳐스","소니픽처스"}'),
  (18,'마블 코리아','ig','marvelkorea','film','{"마블"}'),
  (19,'넷플릭스 코리아','x','NetflixKR','ott','{"넷플릭스"}'),
  (20,'디즈니+ 코리아','x','DisneyPlusKR','ott','{"디즈니+","디즈니플러스"}'),
  (21,'티빙','x','tvingdotcom','ott','{"티빙"}'),
  (22,'수지','ig','skuukzky','actor','{}'),
  (23,'강한나','ig','k_hanna_','actor','{}'),
  (24,'김혜윤','ig','hye_yoon1110','actor','{}'),
  (25,'박보검','ig','bogummy','actor','{}'),
  (26,'송혜교','ig','kyo1122','actor','{}'),
  (27,'박은빈','ig','eunbining0904','actor','{}'),
  (28,'이진욱','ig','jinuk0916','actor','{}'),
  (29,'허남준','ig','namjun0609','actor','{}'),
  (30,'김무열','ig','m00ut','actor','{}'),
  (31,'김우빈','ig','____kimwoobin','actor','{}'),
  (32,'이도현','ig','ldh_sky','actor','{}'),
  (33,'허성태','ig','heosungtae','actor','{}'),
  (34,'박희순','ig','park_hee_soon','actor','{}'),
  (35,'전여빈','ig','jeon.yeobeen','actor','{}'),
  (36,'김설현','ig','s2seolhyuns2','actor','{}'),
  (37,'김재원','ig','rlawodnjs_','actor','{}'),
  (38,'채수빈','ig','soobinms','actor','{}'),
  (39,'이주빈','ig','hellobeen','actor','{}'),
  (40,'이상이','ig','leesangyi_','actor','{}'),
  (41,'김지원','ig','geewonii','actor','{}'),
  (42,'추영우','ig','cu.young','actor','{}'),
  (43,'남지현','ig','hyuniiiiiii_95917','actor','{}'),
  (44,'한효주','ig','hanhyojoo222','actor','{}'),
  (45,'최현욱','ig','_choiiii__','actor','{}'),
  (46,'임지연','ig','limjjy2','actor','{}'),
  (47,'고윤정','ig','goyounjung','actor','{}'),
  (48,'변우석','ig','byeonwooseok','actor','{}'),
  (49,'안보현','ig','bohyunahn','actor','{}'),
  (50,'안은진','ig','eunjin___a','actor','{}'),
  (51,'공명','ig','0myoung_0526','actor','{}'),
  (52,'공유','ig','gongyoo_official','actor','{}'),
  (53,'김혜수','ig','hs_kim_95','actor','{}'),
  (54,'문소리','ig','pigduck_moon','actor','{}'),
  (55,'신승호','ig','seungho__shin','actor','{}'),
  (56,'오의식','ig','oh_euisik','actor','{}'),
  (57,'손석구','ig','sonsukku','actor','{}'),
  (58,'이제훈','ig','leejehoon_official','actor','{}'),
  (59,'윤경호','ig','guard.yoon','actor','{}'),
  (60,'임시완','ig','yim_siwang','actor','{}'),
  (61,'한소희','ig','xeesoxee','actor','{}'),
  (62,'박보검','x','BOGUMMY','actor','{}'),
  (63,'임시완','x','Siwan_ZEA','actor','{}'),
  (64,'안보현','x','ABHyun2','actor','{}'),
  (65,'이도현','x','ldh_official','actor','{}'),
  (66,'강한나','x','fantagiohanna','actor','{}'),
  (67,'박은빈','x','parkeunbinstaff','actor','{}'),
  (68,'수지','x','Suzy','actor','{}'),
  (69,'톰 홀랜드','x','TomHolland1996','actor','{}'),
  (70,'티모시 샬라메','x','RealChalamet','actor','{}'),
  (71,'크리스 에반스','x','ChrisEvans','actor','{}'),
  (72,'티빙','threads','tving.official','ott','{"티빙"}'),
  (73,'유니버설 픽쳐스','threads','universalpictureskr','film','{"유니버설 픽쳐스","유니버설 픽처스","유니버설픽쳐스","유니버설픽처스"}'),
  (74,'웨이브','threads','wavve.official','ott','{"웨이브"}'),
  (75,'넷플릭스 코리아','threads','netflixkr','ott','{"넷플릭스"}'),
  (76,'최귀화','threads','guyhwachoi','actor','{}'),
  (77,'최리','threads','choicherry_','actor','{}'),
  (78,'허성태','threads','heosungtae','actor','{}'),
  (79,'이유미','threads','leeyoum262','actor','{}'),
  (80,'임시완','threads','yim_siwang','actor','{}'),
  (81,'고민시','threads','gominsi','actor','{}');
-- 인스타그램과 X의 배우 계정은 확인된 계정(people_social)에서 사람 번호를 이음
update public.sns_acct a set person_id = s.person_id from public.people_social s
 where a.grp = 'actor' and s.status = 'ok' and s.net = a.net and lower(s.handle) = lower(a.handle);

-- 꺼진 채 넣고, 함수(snsdraft)를 새로 배포한 뒤 켬
insert into public.app_config (k, v) values ('sns_react', '{"on": false, "max": 5, "rest_days": 14}') on conflict (k) do nothing;

create or replace function public._sns_react_live(r public.sns_react) returns boolean
 language sql stable set search_path to 'public' as $$ select r.status = 'todo' and r.created_at > now() - interval '48 hours' $$;

/* 오늘(태평양 시간) 이미 한 것 + 아직 남은 것이 상한보다 적을 때만 새로 채움 */
create or replace function public.sns_react_src() returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $$
declare c jsonb := coalesce((select v from app_config where k = 'sns_react'), '{}'); room int; rest interval;
begin
  if coalesce(c->>'on', 'false') <> 'true' then return jsonb_build_object('on', false); end if;
  rest := make_interval(days => coalesce((c->>'rest_days')::int, 14));
  room := coalesce((c->>'max')::int, 5) - (select count(*) from sns_react r where _sns_react_live(r)
    or r.status = 'done' and (r.at at time zone 'America/Los_Angeles')::date = (now() at time zone 'America/Los_Angeles')::date);
  return jsonb_build_object('on', true, 'room', greatest(room, 0),
    'recent', (select coalesce(jsonb_agg(distinct work), '[]') from sns_react where work is not null and created_at > now() - interval '7 days'),
    'news', (with a as (
        select x.* from sns_acct x where not x.off and not exists (select 1 from sns_react r where r.acct_id = x.id and (_sns_react_live(r) or r.status = 'done' and r.did <> 'own' and r.at > now() - rest))
      ), n as (
        select i.id, i.kind, i.title, left(coalesce(i.summary, ''), 300) summary, i.url, i.pub, i.names, i.tids, i.title || ' ' || coalesce(i.summary, '') txt
        from news_item i where i.created_at > now() - interval '40 hours' and coalesce(i.pub, i.created_at) > now() - interval '60 hours' and not coalesce(i.hidden, false) and i.kind <> 'incident'
          and not exists (select 1 from sns_react r where r.news_id = i.id)
      ), w as (
        select n.id, jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'net', a.net, 'grp', a.grp) order by a.id) l
        from n join a on a.grp <> 'actor' and exists (select 1 from unnest(a.keys) k where case when k ~ '^[A-Z]+$' then n.txt ~ ('(^|[^A-Za-z])' || k || '($|[^A-Za-z])') else position(k in n.txt) > 0 end)
        group by n.id
      ), p as (
        -- 배우는 축하할 소식(수상, 출연 확정)만, 이름이 한 사람뿐이고 확인된 계정이 있을 때만. 세상을 떠난 배우와 요청으로 내린 배우는 뺌
        select n.id, jsonb_agg(jsonb_build_object('pid', q.id, 'name', q.name, 'net', s.net, 'handle', s.handle, 'grp', 'actor') order by q.id, s.net) l
        from n cross join lateral unnest(n.names) nm join people q on q.name = nm and q.merged_into is null and not coalesce(q.blocked, false) and q.died is null
          join people_social s on s.person_id = q.id and s.status = 'ok' and s.net in ('ig','x')
        where n.kind in ('award','cast') and cardinality(n.names) <= 3
          and (select count(*) from people z where z.name = nm and z.merged_into is null) = 1
          and not exists (select 1 from cast_pool cp where cp.person_id = q.id and cp.died is not null)
          and not exists (select 1 from likeness_optout o where o.name = nm)
          and not exists (select 1 from sns_acct y where y.person_id = q.id and (y.off or exists (select 1 from sns_react r where r.acct_id = y.id and (_sns_react_live(r) or r.status = 'done' and r.did <> 'own' and r.at > now() - rest))))
        group by n.id)
      select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'title', n.title, 'summary', n.summary, 'url', n.url, 'pub', n.pub, 'names', n.names,
          'accts', coalesce(w.l, '[]') || coalesce(p.l, '[]'),
          'topic', (select jsonb_build_object('id', t.id, 'title', t.title, 'cat', t.cat, 'poster', t.work->>'poster',
              'roles', (select jsonb_agg(jsonb_build_object('id', r.id, 'ch', r.ch) order by r.pos) from roles r where r.topic_id = t.id and coalesce(r.stage, '') not in ('cast','actor')))
            from topics t where t.id = any(n.tids) and topic_open(t.id) and t.closes_at > now() + interval '48 hours' limit 1)) order by n.pub desc nulls last), '[]')
      from (select n.* from n where exists (select 1 from w where w.id = n.id) or exists (select 1 from p where p.id = n.id) order by n.pub desc nulls last limit 40) n left join w on w.id = n.id left join p on p.id = n.id));
end $$;

/* 할 일 하나 넣기. 배우 계정은 처음 나올 때 목록(ord 없음)에 만들어 둠 */
create or replace function public.sns_react_put(p jsonb) returns bigint
 language plpgsql security definer set search_path to 'public' as $$
declare a bigint := (p->>'acct')::bigint; r bigint;
begin
  if a is null then
    select id into a from sns_acct where net = p->>'net' and lower(handle) = lower(p->>'handle');
    if a is null then insert into sns_acct (name, net, handle, grp, person_id) values (p->>'name', p->>'net', p->>'handle', 'actor', (p->>'pid')::bigint) returning id into a; end if;
  end if;
  insert into sns_react (acct_id, news_id, topic_id, role_id, work, headline, news_url, pub, img, act, drafts)
  values (a, (p->>'news')::bigint, p->>'topic', (p->>'role')::bigint, nullif(p->>'work', ''), left(p->>'headline', 80), p->>'url', (p->>'pub')::timestamptz, nullif(p->>'img', ''), coalesce(p->>'act', 'comment'), p->'drafts')
  on conflict (news_id) do nothing returning id into r;
  return r;
end $$;

create or replace function public.admin_react_list() returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $$
declare c jsonb := coalesce((select v from app_config where k = 'sns_react'), '{}');
begin
  perform admin_check();
  return jsonb_build_object('on', coalesce((c->>'on')::boolean, false), 'rest', coalesce((c->>'rest_days')::int, 14),
    'items', (select coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object('live', _sns_react_live(r), 'name', a.name, 'net', a.net, 'handle', a.handle, 'grp', a.grp, 'followed', a.followed_at is not null,
        'own_state', (select status from sns_post where id = r.own_post)) order by r.created_at, r.id), '[]')
      from (select * from sns_react where _sns_react_live(sns_react) or status <> 'todo' and at > now() - interval '30 days' order by id desc limit 200) r0
      join sns_react r on r.id = r0.id join sns_acct a on a.id = r.acct_id),
    'accts', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'net', net, 'handle', handle, 'grp', grp, 'at', followed_at, 'off', off) order by ord), '[]') from sns_acct where ord is not null));
end $$;

/* p_act: done(p_did comment|repost|own, p_body, p_url), skip, back, own(p_body: 우리 계정 초안으로 게시 승인에 넣기) */
create or replace function public.admin_react_set(p_id bigint, p_act text, p_did text default null, p_body text default null, p_url text default null) returns jsonb
 language plpgsql security definer set search_path to 'public' as $$
declare r sns_react; g text; b text := nullif(btrim(coalesce(p_body, '')), ''); u text := nullif(btrim(coalesce(p_url, '')), ''); n bigint;
begin
  perform admin_check();
  select * into r from sns_react where id = p_id for update;
  if not found then raise exception '할 일을 찾지 못했어요'; end if;
  select grp into g from sns_acct where id = r.acct_id;
  if p_act = 'done' then
    if p_did is null or p_did not in ('comment','repost') then raise exception '무엇을 했는지 골라 주세요'; end if;
    if u is not null and u !~ '^https://(www\.)?(threads\.(com|net)|x\.com|twitter\.com|instagram\.com)/' then u := null; end if;
    update sns_react set status = 'done', did = p_did, body = left(b, 1000), url = u, at = now() where id = p_id;
  elsif p_act = 'skip' then update sns_react set status = 'skip', at = now() where id = p_id;
  elsif p_act = 'back' then
    if r.status = 'done' and r.did = 'own' then raise exception '게시 승인에 넣은 글이에요. 게시 승인에서 넘겨 주세요'; end if;
    update sns_react set status = 'todo', did = null, at = null, created_at = greatest(created_at, now() - interval '24 hours') where id = p_id;
  elsif p_act = 'own' then
    if g = 'actor' or r.topic_id is null or r.role_id is null then raise exception '열린 투표가 있는 작품만 쓸 수 있어요'; end if;
    if r.own_post is not null then raise exception '이미 게시 승인에 넣었어요'; end if;
    if b is null or b ~ 'https?:' or length(b) > 400 then raise exception '링크 없이 400자 안으로 적어 주세요'; end if;
    n := sns_auto_put(jsonb_build_object('campaign', 'react-' || to_char(now(), 'YYYY-MM-DD'), 'seq', r.id, 'channel', 'threads', 'title', coalesce(r.work, '') || ', 공식 계정 소식', 'topic_id', r.topic_id,
      'body', b || E'\n\nhttps://castverse.app/?s=sns-th-{n}&ro=' || r.role_id || '#' || r.topic_id, 'src', jsonb_build_object('news', r.news_id, 'role', r.role_id, 'url', r.news_url, 'title', r.headline, 'pub', r.pub)));
    if n is null then raise exception '같은 초안이 이미 있어요'; end if;
    update sns_react set own_post = n, status = 'done', did = 'own', body = b, at = now() where id = p_id;
  else raise exception '알 수 없는 동작이에요'; end if;
  return (select to_jsonb(x) from sns_react x where id = p_id);
end $$;

create or replace function public.admin_react_acct(p_id bigint, p_act text) returns void
 language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  if p_act not in ('follow','undo','off') then raise exception '알 수 없는 동작이에요'; end if;
  update sns_acct set followed_at = case p_act when 'follow' then now() when 'undo' then null else followed_at end, off = (p_act = 'off') where id = p_id;
  if not found then raise exception '계정을 찾지 못했어요'; end if;
end $$;

/* 지금 새로 찾기(운영자 버튼). 상한이 차 있으면 함수가 AI를 부르지 않고 끝남 */
create or replace function public.admin_react_run() returns void
 language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check(); perform _cron_call('snsdraft', '{"mode":"react"}'::jsonb, 145000); end $$;

/* 저녁 소식 초안 10분 뒤에 반응 할 일을 채움(17:40쯤 PT, 여름에는 18:40) */
do $do$
declare d text := pg_get_functiondef('public._job_sns(integer,integer)'::regprocedure); t text := pg_get_functiondef('public.ops_today()'::regprocedure);
begin
  if d !~ '"react"' then
    d := replace(d, '  if coalesce(c->>''on'', ''false'') <> ''true'' then return did; end if;', E'  if p_h = 1 and p_m / 10 = 4 and exists (select 1 from app_config where k = ''sns_react'' and v->>''on'' = ''true'') then did := did || ''react ''; perform _cron_call(''snsdraft'', ''{"mode":"react"}''::jsonb, 145000); end if;\n  if coalesce(c->>''on'', ''false'') <> ''true'' then return did; end if;');
    if d !~ '"react"' then raise exception '_job_sns에 끼우지 못함'; end if;
    execute d;
  end if;
  if t !~ 'sns_react' then
    t := replace(t, '    ''auto'', (select', E'    ''react'', (select jsonb_build_object(''n'', count(*), ''old'', min(created_at)) from sns_react r where _sns_react_live(r)),\n    ''auto'', (select');
    if t !~ 'sns_react' then raise exception 'ops_today에 끼우지 못함'; end if;
    execute t;
  end if;
end $do$;

revoke all on function public._sns_react_live(public.sns_react), public.sns_react_src(), public.sns_react_put(jsonb), public.admin_react_list(), public.admin_react_set(bigint,text,text,text,text), public.admin_react_acct(bigint,text), public.admin_react_run() from public, anon, authenticated;
grant execute on function public._sns_react_live(public.sns_react), public.sns_react_src(), public.sns_react_put(jsonb) to service_role;
grant execute on function public.admin_react_list(), public.admin_react_set(bigint,text,text,text,text), public.admin_react_acct(bigint,text), public.admin_react_run() to authenticated;
