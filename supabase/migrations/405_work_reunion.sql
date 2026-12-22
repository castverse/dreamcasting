-- 작품 페이지 "다시 만난 작품"(12/22 David, 시안 26 A안): 이 작품 출연진 두 명 이상이 함께 나온 다른 작품. 공개 사실만
create or replace function public.work_reunion(p_key text, p_lim int default 12) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  with me as (select key, title, title_en from ip_work where key = p_key),
  c as (
    select ic.tmdb_person tp, min(ic.ord) o, max(coalesce(pe.name, ic.name)) nm
      from ip_cast ic
      left join lateral (select p.name, p.blocked from people p where p.tmdb_id = ic.tmdb_person and p.merged_into is null order by p.id limit 1) pe on true
     where ic.key = p_key and ic.tmdb_person is not null and not coalesce(pe.blocked, false)
       and not exists (select 1 from voice_stat v where v.tmdb_id = ic.tmdb_person and v.st = 'voice')
     group by ic.tmdb_person order by 2 limit 14),
  o as (
    select y.key, count(*) n, sum(c.o + y.o) s, jsonb_agg(c.nm order by c.o + y.o, c.nm) nms
      from c cross join lateral (select x.key, min(x.ord) o from ip_cast x where x.tmdb_person = c.tp and x.ord < 15 and x.key <> p_key group by x.key) y
     group by y.key having count(*) >= 2),
  r as (
    select w.key, w.title, w.year, w.poster, o.nms, o.n, o.s
      from o join ip_work w on w.key = o.key cross join me
     where w.poster is not null and not _arc_skip(w.genres) and not same_franchise(w.title, w.title_en, me.title, me.title_en)
       -- 해리 포터처럼 부제가 붙어 위 함수가 못 잡는 시리즈: 앞 두 낱말이 같고 띄어쓰기를 뺀 길이가 5자 이상
       and not (split_part(w.title, ' ', 1) || split_part(w.title, ' ', 2) = split_part(me.title, ' ', 1) || split_part(me.title, ' ', 2)
                and split_part(w.title, ' ', 2) <> '' and length(split_part(w.title, ' ', 1) || split_part(w.title, ' ', 2)) >= 5)
     order by o.n desc, o.s, w.key limit least(greatest(coalesce(p_lim, 12), 1), 24))
  select coalesce(jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster, 'n', nms) order by n desc, s, key), '[]'::jsonb) from r
$function$;
revoke all on function public.work_reunion(text, int) from public;
grant execute on function public.work_reunion(text, int) to anon, authenticated;
