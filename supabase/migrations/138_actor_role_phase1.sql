-- 12/1 배우에서 배역으로 1단계: 팬 토론 대댓글과 배역 붙이기, 맞춤 추천 "어울리는 이유"
-- 설계: 프로젝트 문서 dreamcasting/actor-to-role-board-design.md

-- 1) 팬 토론: 대댓글(1단계만)과 배역 붙이기
alter table public.fan_posts add column if not exists parent_id bigint references public.fan_posts(id) on delete cascade;
alter table public.fan_posts add column if not exists role_id bigint references public.roles(id) on delete set null;
create index if not exists fan_posts_parent_idx on public.fan_posts(parent_id) where parent_id is not null;

create or replace view public.v_fan_posts as
 select f.id, f.person_id, f.body, f.likes, f.created_at, p.nickname,
   exists(select 1 from fan_follows ff where ff.user_id = f.user_id and ff.person_id = f.person_id) as is_fan,
   f.parent_id, f.role_id, ro.ch as role_ch, ro.topic_id as role_tid, t.title as role_title
 from fan_posts f join profiles p on p.id = f.user_id
 left join roles ro on ro.id = f.role_id left join topics t on t.id = ro.topic_id
 where not f.hidden;

drop function if exists public.post_fan(bigint, text);
create or replace function public.post_fan(pid bigint, txt text, parent bigint default null, rid bigint default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); n int; nid bigint; nm text; root bigint;
begin
  if u is null or not exists(select 1 from profiles where id = u and nickname is not null) then raise exception '로그인 후 닉네임을 정해 주세요'; end if;
  txt := btrim(coalesce(txt, ''));
  if char_length(txt) not between 1 and 280 then raise exception '1~280자로 적어 주세요'; end if;
  select count(*) into n from fan_posts where user_id = u and created_at > now() - interval '1 day';
  if n >= 30 then raise exception '오늘은 글을 충분히 썼어요. 내일 다시 와 주세요'; end if;
  select name into nm from people where id = pid;
  if nm is null then raise exception '배우를 찾을 수 없어요'; end if;
  if parent is not null then
    select coalesce(parent_id, id) into root from fan_posts where id = parent and person_id = pid and not hidden;
    if root is null then raise exception '답글을 달 글을 찾을 수 없어요'; end if;
    rid := null; -- 배역은 원글에만 붙임
  end if;
  if rid is not null and not exists(select 1 from roles where id = rid) then raise exception '배역을 찾을 수 없어요'; end if;
  insert into fan_posts(person_id, user_id, body, parent_id, role_id) values (pid, u, txt, root, rid) returning id into nid;
  if n < 3 then perform award(u, 5, nm || ' 팬 채널 글', 'fanpost:' || nid); end if;
  return nid;
end $$;
revoke all on function public.post_fan(bigint, text, bigint, bigint) from public, anon;
grant execute on function public.post_fan(bigint, text, bigint, bigint) to authenticated;

-- 2) 맞춤 추천: 배우의 결(후보로 표를 받은 배역과 실제 연기한 배역의 태그)과 겹치는 태그를 "어울리는 이유"로
create or replace function public.actor_fan(pid bigint)
returns jsonb language plpgsql stable security definer set search_path = public as $function$
declare me uuid:=auth.uid(); d date:=(now() at time zone 'Asia/Seoul')::date; p people; r jsonb; st int:=0; k int:=0; prof jsonb;
begin
 select * into p from people where id=pid; if not found then return null; end if;
 if me is not null then
  if not exists(select 1 from fan_cheer where user_id=me and person_id=pid and day=d) then k:=1; end if;
  loop exit when k>365 or not exists(select 1 from fan_cheer where user_id=me and person_id=pid and day=d-k); st:=st+1; k:=k+1; end loop;
 end if;
 -- 배우의 결: 태그별 무게. 후보로 오른 배역은 1 + 받은 표, 실제 연기한 배역은 3
 select coalesce(jsonb_object_agg(tag_id, w),'{}') into prof from (
   select rt.tag_id, sum(x.w)::int w from (
     select c.role_id, 1 + (select count(*) from votes v where v.candidate_id = c.id) w from candidates c where c.person_id = pid
     union all select ro.id, 3 from roles ro where ro.orig_pid = pid
   ) x join role_tag rt on rt.role_id = x.role_id and rt.status = 'live' group by rt.tag_id) y;
 select jsonb_build_object(
  'today',(select count(*) from fan_cheer where person_id=pid and day=d),
  'week',(select count(*) from fan_cheer where person_id=pid and day>d-7),
  'rank',(select r2 from (select person_id, rank() over(order by count(*) desc) r2 from fan_cheer where day>d-7 group by person_id) x where person_id=pid),
  'ranked',(select count(distinct person_id) from fan_cheer where day>d-7),
  'mine',me is not null and exists(select 1 from fan_cheer where user_id=me and person_id=pid and day=d),
  'streak',st,
  'best',coalesce((select jsonb_agg(b order by (b->>'n')::int desc) from (select jsonb_build_object('tmdb_id',tmdb_id,'media',max(media),'title',max(title),'poster',max(poster),'n',count(*)) b from best_work where person_id=pid group by tmdb_id order by count(*) desc limit 5) z),'[]'),
  'best_total',(select count(*) from best_work where person_id=pid),
  'my_best',(select tmdb_id from best_work where person_id=pid and user_id=me),
  'fans',coalesce((select jsonb_agg(jsonb_build_object('nick',pr.nickname,'n',x.n) order by x.n desc) from (select user_id,count(*) n from fan_cheer where person_id=pid and day>d-30 group by user_id order by count(*) desc limit 5) x join profiles pr on pr.id=x.user_id),'[]'),
  'ptags',coalesce((select jsonb_agg(jsonb_build_object('id',k2,'l',df.label) order by (prof->>k2)::int desc) from (select k2 from jsonb_object_keys(prof) k2 order by (prof->>k2)::int desc limit 4) q join role_tag_def df on df.id=q.k2),'[]'),
  'dream',coalesce((select jsonb_agg(z order by (z->>'score')::int desc, z->>'closes') from (
   select jsonb_build_object('rid',ro.id,'ch',ro.ch,'orig',ro.orig,'tid',t.id,'title',t.title,'poster',t.work->>'poster','descr',ro.descr,'closes',t.closes_at,
     'cands',(select count(*) from candidates c2 where c2.role_id=ro.id and c2.in_set),
     'why',coalesce((select jsonb_agg(jsonb_build_object('id',df.id,'l',df.label) order by (prof->>rt.tag_id)::int desc) from role_tag rt join role_tag_def df on df.id=rt.tag_id where rt.role_id=ro.id and rt.status='live' and prof ? rt.tag_id),'[]'),
     'score',coalesce((select sum((prof->>rt.tag_id)::int) from role_tag rt where rt.role_id=ro.id and rt.status='live' and prof ? rt.tag_id),0)) z
   from roles ro join topics t on t.id=ro.topic_id
   where t.closed_at is null and t.closes_at>now() and coalesce(t.opens_at,now())<=now() and coalesce(ro.kind,'cast')<>'opt'
     and coalesce(t.auto->>'status','')<>'pending'
     and dc_cat_region(t.cat)=coalesce(p.region,'kr')
     and p.gender in (1,2) and role_gender(ro.id)=p.gender
     and coalesce(ro.orig,'')<>p.name
     and not coalesce(p.blocked,false) and p.died is null
     and not exists(select 1 from candidates c where c.role_id=ro.id and (c.person_id=pid or c.name=p.name))
   order by t.closes_at, ro.pos limit 40) q),'[]')
 ) into r;
 return r;
end $function$;
