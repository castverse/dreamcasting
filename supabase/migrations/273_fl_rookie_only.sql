-- 273 신인 발굴 카드는 원석(섭외 비용 8) 배우만 점수 2배(12/11 David: 급 이름은 원석만 남기고 스타, 주연급, 중견, 라이징 표기를 뺌)
-- 서버에서 읽은 fl_extra 정의에서 k.cost <= 12만 k.cost <= 8로 바꿈
CREATE OR REPLACE FUNCTION public.fl_extra(p_uid uuid, r integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with cfg as (select _fl_on() on_, _fl_since() since),
  k as (select k.person_id, k.cost, greatest(k.added_at, fl_starts(r), (select since from cfg)) t0,
               least(coalesce(k.dropped_at, now()), fl_starts(r + 1), now()) t1
        from fl_pick k where k.round = r and k.user_id = p_uid),
  wk as (select s.season, s.spotlight, season_starts(s.season) a, season_starts(s.season + 1) b from fl_week s where s.round = r),
  sp as (select coalesce(sum(fl_pp(k.person_id, greatest(k.t0, wk.a), least(k.t1, wk.b))), 0)::int pts
         from k join wk on wk.spotlight = k.person_id where greatest(k.t0, wk.a) < least(k.t1, wk.b)),
  rk as (select coalesce(sum(fl_pp(k.person_id, greatest(k.t0, season_starts(c.season), c.used_at), least(k.t1, season_starts(c.season + 1)))), 0)::int pts
         from k join fl_card c on c.round = r and c.user_id = p_uid and c.kind = 'rookie'
         where k.cost <= 8 and greatest(k.t0, season_starts(c.season), c.used_at) < least(k.t1, season_starts(c.season + 1))
           and not exists (select 1 from fl_week s where s.season = c.season and s.spotlight = k.person_id)),
  nw as (select coalesce(sum(n.pts), 0)::int pts from fl_news_pts n
         where n.round = r and n.user_id = p_uid and n.created_at >= (select since from cfg)
           and not exists (select 1 from cast_signal s where s.id = n.signal_id and s.status = 'rejected'))
  select case when (select on_ from cfg)
    then jsonb_build_object('spot', sp.pts, 'rookie', rk.pts, 'news', nw.pts, 'total', sp.pts + rk.pts + nw.pts)
    else jsonb_build_object('spot', 0, 'rookie', 0, 'news', 0, 'total', 0) end
  from sp, rk, nw
$function$;
