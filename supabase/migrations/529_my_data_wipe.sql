-- 529: 설정의 "개인 데이터 지우기"(2027-01-01 PT David 요청). 규칙 docs/rules/2027-01-02-data-wipe.md
-- 1) my_data_wipe: 계정(로그인, 닉네임, 초대)은 두고 내 기록만 지움
-- 2) _wipe_ai: AI 연결 기록을 순서대로 지움. agent_decisions 등이 agents를 붙잡아, AI 추천을 승인한 적 있는 계정은 계정 삭제가 실패할 수 있던 것도 고침
-- 3) guest_forget: 게스트 응원, VS 기록, 첫 방문 기록도 함께 지움
create schema if not exists backup;
create table if not exists backup.fndefs_20270102_wipe as
  select p.proname, pg_get_functiondef(p.oid) def, now() at from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname in ('account_delete', '_account_purge', 'guest_forget');
alter table backup.fndefs_20270102_wipe enable row level security;

insert into app_config(k, v) values ('data_wipe', '{"on":true}') on conflict (k) do nothing;
create index if not exists ux_events_user on public.ux_events(user_id) where user_id is not null;

create or replace function public._wipe_ai(uid uuid) returns void
 language plpgsql security definer set search_path to 'public' as $function$
declare ids bigint[];
begin
  select coalesce(array_agg(id), '{}') into ids from agents where owner = uid;
  delete from debates where a_owner = uid or b_owner = uid or a_agent = any(ids) or b_agent = any(ids);
  delete from debate_queue where agent_id = any(ids);
  delete from agent_decisions where owner = uid or agent_id = any(ids);
  delete from agent_rumors where owner = uid or agent_id = any(ids);
  delete from agent_ui_tickets where owner = uid;
  delete from dna_quiz where owner = uid;
  delete from buddy_alerted where owner = uid;
  delete from buddy_log where owner = uid;
  delete from agents where owner = uid;
end $function$;
revoke all on function public._wipe_ai(uuid) from public, anon, authenticated;

create or replace function public.my_data_wipe(p_confirm text, p_sid text default null) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare uid uuid := auth.uid(); t text; sids text[]; nv int;
begin
  if uid is null then raise exception '로그인이 필요해요'; end if;
  if coalesce(p_confirm, '') <> '지우기' then raise exception '확인 글자가 맞지 않아요'; end if;
  if not coalesce((select (v->>'on')::boolean from app_config where k = 'data_wipe'), false) then raise exception '지금은 잠시 쓸 수 없어요'; end if;
  perform pg_advisory_xact_lock(hashtext('my_data_wipe'), hashtext(uid::text));
  select count(*) into nv from votes where user_id = uid;
  -- 이 계정에 이어진 기기와, 지금 기기(다른 계정에 이어지지 않았을 때만)
  select coalesce(array_agg(s), '{}') into sids from (
    select sid s from device_link where user_id = uid
    union select p_sid where char_length(p_sid) between 8 and 64 and not exists (select 1 from device_link d where d.sid = p_sid and d.user_id <> uid)) x;

  perform _wipe_ai(uid);
  -- 다른 사람의 답글이 달린 글은 내용만 비우고, 나머지는 지움
  update thread_comments c set body = '지운 글이에요', title = null, deleted = true
   where c.user_id = uid and exists (select 1 from thread_comments r where r.parent_id = c.id and r.user_id <> uid);
  delete from forum_att where user_id = uid;
  delete from thread_comments c where c.user_id = uid and not exists (select 1 from thread_comments r where r.parent_id = c.id and r.user_id <> uid);
  -- 이미 게재된 팬 광고와 그 소재는 명예의 광고판에 남음
  delete from ad_bid b where b.user_id = uid and not exists (select 1 from ad_run r where r.bid_id = b.id);
  delete from ad_creative c where c.user_id = uid and not exists (select 1 from ad_run r where r.creative_id = c.id) and not exists (select 1 from ad_bid b where b.creative_id = c.id);
  -- 다른 사람이 함께 있는 조는 남기고 나만 나감
  delete from league l where l.owner = uid and not exists (select 1 from league_member m where m.league_id = l.id and m.user_id <> uid);

  foreach t in array array['votes','votes_archive','vote_recheck','duel_votes','vs_log','sync_votes','ai_seen','role_keep','director_picks','collection','sheets','sheet_likes',
    'cf_vote','cf_duel_vote','cf_copy','cf_copy_up','chem_notes','comments','comment_likes','thread_votes','talk_hide','topic_link','topic_wants','work_want','watch_want','proposal','proposal_like',
    'actor_take','actor_take_like','fan_art','fan_art_like','fan_cast','fan_like','fan_cheer','fan_follows','fan_posts_old','fan_post_likes','team_likes','best_work','perf_scores','work_scores',
    'pm_bet','point_log','positions','trades','deep_unlock','fl_pick','fl_card','fl_boost','fl_honor','fl_news_pts','fl_pod_member','fl_pod_msg','league_member',
    'user_fav','user_shelf','user_shelf_order','user_taste','user_taste_src','taste_portrait','taste_import_log','c2_hide','rec_event','notices','poster_gen_log','x_polls','events','dna_result','first_prof','taste_depth','ux_events'] loop
    execute format('delete from public.%I where user_id = $1', t) using uid;
  end loop;
  foreach t in array array['buddy_addcands','buddy_notes','buddy_prefer','buddy_queue'] loop
    execute format('delete from public.%I where owner = $1', t) using uid;
  end loop;
  delete from user_follow where follower = uid;
  foreach t in array array['vs_log','events','dna_result','first_prof','taste_depth','ux_events','watch_want','fan_cast','fan_like'] loop
    execute format('delete from public.%I where sid = any($1) and user_id is null', t) using sids;
  end loop;
  delete from guest_cheer where sid = any(sids);
  delete from ux_device where user_id = uid or (sid = any(sids) and user_id is null);
  delete from device_link where user_id = uid or (sid = any(sids) and user_id is null);

  -- 함께 쓰는 판, 배역, 후보는 남기고 누가 만들었는지만 지움
  update topics set created_by = null where created_by = uid;
  update roles set credit = null where credit = uid;
  update candidates set proposed_by = null where proposed_by = uid;
  update profiles set points = 0, fame = 0, bio = null, tastes = '{}'::jsonb where id = uid;
  return jsonb_build_object('ok', true, 'votes', nv);
end $function$;
revoke all on function public.my_data_wipe(text, text) from public, anon;
grant execute on function public.my_data_wipe(text, text) to authenticated;

-- 계정 삭제 두 함수: 계정을 지우기 전에 AI 연결 기록부터
do $$
declare p text; d text; n text;
begin
  foreach p in array array['account_delete', '_account_purge'] loop
    select pg_get_functiondef(oid) into d from pg_proc where pronamespace = 'public'::regnamespace and proname = p;
    if position('_wipe_ai' in d) > 0 then continue; end if;
    n := replace(d, '  delete from auth.users where id = uid;', E'  perform _wipe_ai(uid);\n  delete from auth.users where id = uid;');
    if n = d then raise exception '% 정의가 예상과 달라요', p; end if;
    execute n;
  end loop;
end $$;

create or replace function public.guest_forget(p_sid text) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare n1 int; n2 int;
begin
  if p_sid is null or char_length(p_sid) not between 8 and 40 then return null; end if;
  delete from dna_result where sid = p_sid and user_id is null; get diagnostics n1 = row_count;
  delete from ux_events where sid = p_sid and user_id is null; get diagnostics n2 = row_count;
  delete from device_link where sid = p_sid and user_id is null;
  delete from watch_want where sid = p_sid and user_id is null;
  delete from fan_cast where sid = p_sid and user_id is null;
  delete from fan_like where sid = p_sid and user_id is null;
  delete from vs_log where sid = p_sid and user_id is null;
  delete from events where sid = p_sid and user_id is null;
  delete from first_prof where sid = p_sid and user_id is null;
  delete from taste_depth where sid = p_sid and user_id is null;
  delete from ux_device where sid = p_sid and user_id is null;
  delete from guest_cheer where sid = p_sid;
  return jsonb_build_object('dna', n1, 'events', n2);
end $function$;
