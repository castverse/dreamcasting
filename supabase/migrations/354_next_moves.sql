-- 354 (12/17 밤 David): 캐스팅 결과 화면 "다음엔" 네 칸(2x2) 중 고르기 세 칸의 갈 곳.
-- 내가 고른 배우가 후보인 다른 배역(actor), 이 판 배역과 같은 결(rtype)의 다른 판 배역(role), 장르나 종류가 비슷한 다른 판(work).
-- 세 칸은 서로 다른 판. 공개 정보와 내 표(로그인이면 이미 고른 배역 제외)만 씀. 게스트 체험 표 판은 p_skip으로 받음.
create or replace function public.next_moves(p_tid text, p_pids int[] default '{}', p_skip text[] default '{}')
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare cur topics; g text[]; rts text[]; a jsonb; r jsonb; w jsonb; used text[]; tw text[];
begin
  perform api_quota_hit('next_moves', 600, 1500);
  select * into cur from topics where id = p_tid;
  if cur.id is null then return '{}'::jsonb; end if;
  select array(select jsonb_array_elements_text(coalesce(cur.work->'genres', '[]'::jsonb))) into g;
  select array_agg(distinct rtype) into rts from roles where topic_id = p_tid and rtype is not null;
  used := array_append(coalesce(p_skip, '{}'), p_tid);
  create temp table if not exists _nm_o (rid bigint, tid text, rtype text, pos int, ch text, heat int) on commit drop;
  truncate _nm_o;
  insert into _nm_o
    select o.id, o.topic_id, o.rtype, o.pos, o.ch, coalesce((select count(*) from votes v where v.role_id = o.id), 0)::int
    from roles o
    where o.slot is not null and o.stage in ('dream','rumor') and role_open(o.id)
      and not (o.topic_id = any(used))
      and (auth.uid() is null or not exists(select 1 from votes v where v.role_id = o.id and v.user_id = auth.uid()));
  -- 1) 내가 고른 배우로 계속: p_pids 순서대로 그 배우가 후보인 열린 배역
  select jsonb_build_object('tid', o.tid, 'rid', o.rid, 'ch', o.ch, 'pid', c.person_id, 'name', c.name)
    into a
    from _nm_o o join candidates c on c.role_id = o.rid and c.in_set and c.person_id = any(coalesce(p_pids, '{}'))
    order by array_position(p_pids, c.person_id), o.heat + abs(hashtext(o.tid || current_date::text)) % 20 desc
    limit 1;
  if a is not null then used := array_append(used, a->>'tid'); end if;
  -- 2) 닮은 배역 더: 이 판 배역과 같은 결
  select jsonb_build_object('tid', o.tid, 'rid', o.rid, 'ch', o.ch, 'rtype', o.rtype,
           'like', (select x.ch from roles x where x.topic_id = p_tid and x.rtype = o.rtype order by x.pos nulls last, x.id limit 1))
    into r
    from _nm_o o
    where o.rtype = any(coalesce(rts, '{}')) and not (o.tid = any(used))
    order by o.heat + abs(hashtext(o.tid || o.rid::text || current_date::text)) % 40 desc
    limit 1;
  -- 2-1) 배역 유형(rtype)이 없는 배역이 많아(12/17 열린 배역 988개 중 61개만 분류) 배역 분석 카드 결 태그의 낱말이 겹치는 배역으로 대신
  if r is null then
    select array_agg(distinct wd) into tw
      from roles x join role_card rc on rc.role_id = x.id,
           jsonb_array_elements_text(coalesce(rc.card->'tags', '[]'::jsonb)) tg, regexp_split_to_table(tg, '\s+') wd
     where x.topic_id = p_tid and char_length(wd) >= 2;
    select jsonb_build_object('tid', z.tid, 'rid', z.rid, 'ch', z.ch, 'tag', z.wd,
             'like', (select x.ch from roles x join role_card rc on rc.role_id = x.id where x.topic_id = p_tid and (rc.card->>'tags') like '%' || z.wd || '%' order by x.pos nulls last, x.id limit 1))
      into r
      from (
        select o.tid, o.rid, o.ch, min(wd) wd, count(distinct wd) n, o.heat
          from _nm_o o join role_card rc on rc.role_id = o.rid,
               jsonb_array_elements_text(coalesce(rc.card->'tags', '[]'::jsonb)) tg, regexp_split_to_table(tg, '\s+') wd
         where wd = any(coalesce(tw, '{}')) and not (o.tid = any(used))
         group by o.tid, o.rid, o.ch, o.heat
      ) z
     order by z.n desc, z.heat + abs(hashtext(z.tid || z.rid::text || current_date::text)) % 40 desc
     limit 1;
  end if;
  if r is not null then used := array_append(used, r->>'tid'); end if;
  -- 3) 비슷한 작품 판: 장르가 겹치거나 같은 종류, 그 판의 첫 배역
  select jsonb_build_object('tid', z.tid, 'rid', z.rid, 'ch', z.ch, 'gen', z.gen, 'same_cat', z.sc)
    into w
    from (
      select distinct on (o.tid) o.tid, o.rid, o.ch,
             (select string_agg(x, ', ') from (select jsonb_array_elements_text(coalesce(t.work->'genres', '[]'::jsonb)) x) q where x = any(coalesce(g, '{}'))) gen,
             (t.cat = cur.cat) sc,
             (select count(*) from jsonb_array_elements_text(coalesce(t.work->'genres', '[]'::jsonb)) x where x = any(coalesce(g, '{}'))) * 10
               + case when t.cat = cur.cat then 6 else 0 end
               + abs(hashtext(o.tid || current_date::text)) % 8 + least(o.heat, 20) s
      from _nm_o o join topics t on t.id = o.tid
      where not (o.tid = any(used))
      order by o.tid, o.pos nulls last, o.rid
    ) z
    where z.gen is not null or z.sc
    order by z.s desc
    limit 1;
  return jsonb_build_object('actor', a, 'role', r, 'work', w);
end $$;
revoke all on function public.next_moves(text, int[], text[]) from public;
grant execute on function public.next_moves(text, int[], text[]) to anon, authenticated;
