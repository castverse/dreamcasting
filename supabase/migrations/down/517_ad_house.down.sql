-- 517 되돌리기: ad_serve를 예전 정의로. ad_house 표는 남겨 둠(아무도 읽지 않음). 광고만 끄려면 update ad_house set hidden = true
create or replace function public.ad_serve(p_kind text, p_key text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare r ad_run; cr ad_creative; nick text; burned int; v_tg text; cat record; cp record; nm text; t topics;
begin
  if not public._ad_on() or not public._ad_slot_ok(p_kind, p_key) then return null; end if;
  if p_kind = 'actor' then select name into nm from people where id = p_key::bigint;
    if exists(select 1 from likeness_optout o where o.name = nm) then return null; end if; end if;
  select * into r from ad_run where slot_kind = p_kind and slot_key = p_key and day = public._kst_today() and not hidden;
  if r.id is not null then
    select * into cr from ad_creative where id = r.creative_id and status = 'approved';
    if cr.id is not null then
      select nickname into nick from profiles where id = r.user_id;
      burned := public._ad_burned(r.user_id);
      return jsonb_build_object('t', 'fan', 'run', r.id, 'kind', cr.kind, 'txt', cr.txt, 'occasion', cr.occasion, 'brand', cr.brand, 'bg', cr.bg,
        'img_kind', cr.img_kind, 'img', case when cr.img_kind = 'poster' then (select replace(work->>'poster', '/w342/', '/w500/') from topics where id = cr.img_ref) else cr.img_ref end,
        'link_kind', cr.link_kind, 'link_ref', cr.link_ref,
        'link_name', case cr.link_kind when 'actor' then (select name from people where id::text = cr.link_ref) when 'topic' then (select title from topics where id = cr.link_ref) else null end,
        'actor', (select name from people where id = cr.person_id), 'nick', coalesce(nick, '캐스팅 팬'), 'tier', public._ad_tier(burned));
    end if;
  end if;
  if p_kind = 'actor' then v_tg := 'p:' || p_key;
  elsif p_kind = 'topic' then select * into t from topics where id = p_key;
    if t.work ? 'tmdb_id' then v_tg := 'w:' || case when t.work->>'tmdb' like '%/tv/%' then 'tv' else 'movie' end || ':' || (t.work->>'tmdb_id'); nm := t.title; end if;
  end if;
  if v_tg is not null then
    select v.cat_id, c.label, count(*) n into cat from cf_vote v join cf_cat c on c.id = v.cat_id and not c.banned where v.tg = v_tg group by 1, 2 order by 3 desc, 1 limit 1;
    if cat.cat_id is not null then
      select txt, product into cp from cf_copy cc where cc.tg = v_tg and cc.cat_id = cat.cat_id and not hidden and reports < 3 order by up desc, id limit 1;
      return jsonb_build_object('t', 'cf', 'tg', v_tg, 'name', nm, 'cat', cat.label, 'votes', cat.n, 'copy', cp.txt);
    end if;
  end if;
  return jsonb_build_object('t', 'empty', 'floor', public._ad_floor(p_kind));
end $function$;
