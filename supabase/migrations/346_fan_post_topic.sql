-- 12/16 밤 David: 팬 토론을 주제별로(연기 결 rt, 팬이 뽑은 대표작 best, 덕심 배합표 dks, 배역 role, 자유 free).
-- 답글은 원글 주제를 따름. 배역은 주제가 role일 때만 붙임. 예전 글은 배역이 있으면 role, 없으면 free
alter table public.fan_posts add column if not exists topic text;
update public.fan_posts f set topic = case when coalesce(r.role_id, f.role_id) is not null then 'role' else 'free' end
  from public.fan_posts r where r.id = coalesce(f.parent_id, f.id) and f.topic is null;
alter table public.fan_posts drop constraint if exists fan_posts_topic_chk;
alter table public.fan_posts add constraint fan_posts_topic_chk check (topic in ('rt','best','dks','role','free'));
alter table public.fan_posts alter column topic set default 'free';

drop function if exists public.post_fan(bigint, text, bigint, bigint);
create or replace function public.post_fan(pid bigint, txt text, parent bigint, rid bigint, tp text default null)
 returns bigint language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); n int; nid bigint; nm text; root bigint; rtp text;
begin
  if u is null or not exists(select 1 from profiles where id = u and nickname is not null) then raise exception '로그인 후 닉네임을 정해 주세요'; end if;
  txt := btrim(coalesce(txt, ''));
  if char_length(txt) not between 1 and 280 then raise exception '1~280자로 적어 주세요'; end if;
  select count(*) into n from fan_posts where user_id = u and created_at > now() - interval '1 day';
  if n >= 30 then raise exception '오늘은 글을 충분히 썼어요. 내일 다시 와 주세요'; end if;
  select name into nm from people where id = pid;
  if nm is null then raise exception '배우를 찾을 수 없어요'; end if;
  if parent is not null then
    select coalesce(parent_id, id), topic into root, rtp from fan_posts where id = parent and person_id = pid and not hidden;
    if root is null then raise exception '답글을 달 글을 찾을 수 없어요'; end if;
    rid := null; tp := coalesce(rtp, 'free');
  else
    tp := coalesce(nullif(tp, ''), case when rid is not null then 'role' else 'free' end);
    if tp not in ('rt','best','dks','role','free') then raise exception '이야기 주제를 골라 주세요'; end if;
    if tp <> 'role' then rid := null; end if;
  end if;
  if rid is not null and not exists(select 1 from roles where id = rid) then raise exception '배역을 찾을 수 없어요'; end if;
  insert into fan_posts(person_id, user_id, body, parent_id, role_id, topic) values (pid, u, txt, root, rid, tp) returning id into nid;
  if n < 3 then perform award(u, 5, nm || ' 팬 채널 글', 'fanpost:' || nid); end if;
  return nid;
end $function$;
grant execute on function public.post_fan(bigint, text, bigint, bigint, text) to authenticated;
revoke execute on function public.post_fan(bigint, text, bigint, bigint, text) from anon, public;

create or replace view public.v_fan_posts as
 SELECT f.id, f.person_id, f.body, f.likes, f.created_at, p.nickname,
    (EXISTS (SELECT 1 FROM fan_follows ff WHERE ff.user_id = f.user_id AND ff.person_id = f.person_id)) AS is_fan,
    f.parent_id, f.role_id, ro.ch AS role_ch, ro.topic_id AS role_tid, t.title AS role_title, f.topic
   FROM fan_posts f JOIN profiles p ON p.id = f.user_id
     LEFT JOIN roles ro ON ro.id = f.role_id LEFT JOIN topics t ON t.id = ro.topic_id
  WHERE NOT f.hidden;
