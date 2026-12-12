-- 287: 화면용 집계 함수 보호(12/12 David). 크롤링으로 상업적 가치 있는 데이터를 통째로 못 가져가게
-- 1) 원래 함수는 _<이름>_raw로 옮기고 공개 실행 권한 회수
-- 2) 같은 이름의 감싼 함수가 호출 상한(_api_tick)을 세고, 개수와 기간을 화면용으로 줄여 원래 함수를 부름
create table if not exists public.api_tick(k text not null, fn text not null, day date not null, n int not null default 0, primary key(k, fn, day));
alter table public.api_tick enable row level security;
create or replace function public._api_client() returns text language sql stable as $c$
  select coalesce(auth.uid()::text, 'ip:' || coalesce(
    nullif(current_setting('request.headers', true), '')::json->>'cf-connecting-ip',
    split_part(nullif(current_setting('request.headers', true), '')::json->>'x-forwarded-for', ',', 1),
    nullif(current_setting('request.headers', true), '')::json->>'x-real-ip', 'srv'))
$c$;
-- 주의: 함수 이름을 _api_tick으로 하면 표 api_tick의 배열 형 이름(_api_tick)과 겹쳐 형 변환으로 해석됨. 그래서 api_quota_hit
create or replace function public.api_quota_hit(p_fn text, p_user int default 600, p_ip int default 1500) returns void
language plpgsql security definer set search_path to 'public' as $t$
declare
  v_key text := _api_client();
  v_cnt int;
  v_max int;
begin
  if v_key = 'ip:srv' or coalesce(auth.role(), '') = 'service_role' then
    return;
  end if;
  v_max := p_user;
  if left(v_key, 3) = 'ip:' then
    v_max := p_ip;
  end if;
  insert into api_tick as a (k, fn, day, n) values (v_key, p_fn, (now() at time zone 'Asia/Seoul')::date, 1)
    on conflict on constraint api_tick_pkey do update set n = a.n + 1
    returning a.n into v_cnt;
  if v_cnt > v_max then
    raise exception 'rate_limited' using hint = 'daily limit';
  end if;
end;
$t$;
revoke all on function public.api_quota_hit(text, int, int) from public, anon, authenticated;
revoke all on function public._api_client() from public, anon, authenticated;

alter function public.fire_board(lim integer) rename to _fire_board_raw;
revoke all on function public._fire_board_raw(lim integer) from public, anon, authenticated;
alter function public.fire_race(days integer, n integer) rename to _fire_race_raw;
revoke all on function public._fire_race_raw(days integer, n integer) from public, anon, authenticated;
alter function public.fire_detail(pid bigint) rename to _fire_detail_raw;
revoke all on function public._fire_detail_raw(pid bigint) from public, anon, authenticated;
alter function public.fire_signals(lim integer) rename to _fire_signals_raw;
revoke all on function public._fire_signals_raw(lim integer) from public, anon, authenticated;
alter function public.hype_get(names text[], keys text[]) rename to _hype_get_raw;
revoke all on function public._hype_get_raw(names text[], keys text[]) from public, anon, authenticated;
alter function public.buzz_people(lim integer) rename to _buzz_people_raw;
revoke all on function public._buzz_people_raw(lim integer) from public, anon, authenticated;
alter function public.transform_board(lim integer) rename to _transform_board_raw;
revoke all on function public._transform_board_raw(lim integer) from public, anon, authenticated;
alter function public.outside_trend(n integer) rename to _outside_trend_raw;
revoke all on function public._outside_trend_raw(n integer) from public, anon, authenticated;
alter function public.actor_year_index(yr integer, lim integer) rename to _actor_year_index_raw;
revoke all on function public._actor_year_index_raw(yr integer, lim integer) from public, anon, authenticated;
alter function public.fandom_week(lim integer) rename to _fandom_week_raw;
revoke all on function public._fandom_week_raw(lim integer) from public, anon, authenticated;
alter function public.cf_banner(lim integer, minv integer) rename to _cf_banner_raw;
revoke all on function public._cf_banner_raw(lim integer, minv integer) from public, anon, authenticated;
alter function public.cf_board(tg text, dev text) rename to _cf_board_raw;
revoke all on function public._cf_board_raw(tg text, dev text) from public, anon, authenticated;
alter function public.buzz_cards(n integer) rename to _buzz_cards_raw;
revoke all on function public._buzz_cards_raw(n integer) from public, anon, authenticated;
alter function public.topic_tally(tid text) rename to _topic_tally_raw;
revoke all on function public._topic_tally_raw(tid text) from public, anon, authenticated;
alter function public.media_matrix() rename to _media_matrix_raw;
revoke all on function public._media_matrix_raw() from public, anon, authenticated;
do $d$ declare d text; begin
  d := pg_get_functiondef('public._fire_board_raw'::regproc); d := replace(d, 'z.day > d - 14', 'z.day > d - 7'); execute d;
  d := pg_get_functiondef('public._fire_detail_raw'::regproc); d := replace(d, '::date - 30', '::date - 7'); d := replace(d, 'limit 40', 'limit 10'); execute d;
  d := pg_get_functiondef('public._buzz_people_raw'::regproc); d := replace(d, 'from jsonb_array_elements(buzz_cards(', 'from jsonb_array_elements(_buzz_cards_raw('); execute d;
  d := pg_get_functiondef('public._outside_trend_raw'::regproc); d := replace(d, 'from jsonb_array_elements(buzz_cards(', 'from jsonb_array_elements(_buzz_cards_raw('); execute d;
end;
$d$;
create function public.fire_board(lim integer DEFAULT 30) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('fire_board');
  return _fire_board_raw(least(greatest(coalesce(lim,20),1),20));
end;
$fn$;
grant execute on function public.fire_board(lim integer) to anon, authenticated;
create or replace function public.fire_race(days integer DEFAULT 7, n integer DEFAULT 5) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('fire_race');
  return _fire_race_raw(least(coalesce(days,7),7), least(coalesce(n,5),5));
end;
$fn$;
grant execute on function public.fire_race(days integer, n integer) to anon, authenticated;
create or replace function public.fire_detail(pid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('fire_detail');
  return _fire_detail_raw(pid);
end;
$fn$;
grant execute on function public.fire_detail(pid bigint) to anon, authenticated;
create or replace function public.fire_signals(lim integer DEFAULT 8) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('fire_signals');
  return _fire_signals_raw(least(coalesce(lim,8),10));
end;
$fn$;
grant execute on function public.fire_signals(lim integer) to anon, authenticated;
create or replace function public.hype_get(names text[] DEFAULT '{}'::text[], keys text[] DEFAULT '{}'::text[]) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('hype_get');
  return _hype_get_raw(coalesce(names,'{}')[1:40], coalesce(keys,'{}')[1:20]);
end;
$fn$;
grant execute on function public.hype_get(names text[], keys text[]) to anon, authenticated;
create or replace function public.buzz_people(lim integer DEFAULT 40) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('buzz_people');
  return _buzz_people_raw(least(coalesce(lim,20),20));
end;
$fn$;
grant execute on function public.buzz_people(lim integer) to anon, authenticated;
create or replace function public.transform_board(lim integer DEFAULT 10) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('transform_board');
  return _transform_board_raw(least(coalesce(lim,10),10));
end;
$fn$;
grant execute on function public.transform_board(lim integer) to anon, authenticated;
create or replace function public.outside_trend(n integer) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('outside_trend');
  return _outside_trend_raw(n);
end;
$fn$;
grant execute on function public.outside_trend(n integer) to anon, authenticated;
create or replace function public.actor_year_index(yr integer, lim integer DEFAULT 30) returns TABLE(person_id bigint, name text, acting numeric, ratings bigint, perfs bigint, buzz numeric, meta numeric) language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('actor_year_index');
  return query select * from _actor_year_index_raw(yr, least(coalesce(lim,10),10));
end;
$fn$;
grant execute on function public.actor_year_index(yr integer, lim integer) to anon, authenticated;
create or replace function public.fandom_week(lim integer DEFAULT 10) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('fandom_week');
  return _fandom_week_raw(least(coalesce(lim,10),10));
end;
$fn$;
grant execute on function public.fandom_week(lim integer) to anon, authenticated;
create or replace function public.cf_banner(lim integer DEFAULT 6, minv integer DEFAULT 10) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('cf_banner');
  return _cf_banner_raw(least(coalesce(lim,6),6), greatest(coalesce(minv,10),10));
end;
$fn$;
grant execute on function public.cf_banner(lim integer, minv integer) to anon, authenticated;
create or replace function public.cf_board(tg text, dev text DEFAULT NULL::text) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('cf_board');
  return _cf_board_raw(tg, dev);
end;
$fn$;
grant execute on function public.cf_board(tg text, dev text) to anon, authenticated;
create or replace function public.buzz_cards(n integer DEFAULT 12) returns jsonb language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('buzz_cards');
  return _buzz_cards_raw(least(coalesce(n,12),12));
end;
$fn$;
grant execute on function public.buzz_cards(n integer) to anon, authenticated;
create or replace function public.topic_tally(tid text) returns TABLE(candidate_id bigint, role_id bigint, name text, proposer text, votes integer) language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('topic_tally');
  return query select * from _topic_tally_raw(tid);
end;
$fn$;
grant execute on function public.topic_tally(tid text) to anon, authenticated;
create or replace function public.media_matrix() returns TABLE(src text, dst text, topics bigint, votes bigint, wants bigint, sheets bigint) language plpgsql security definer set search_path to 'public' as $fn$
begin
  perform api_quota_hit('media_matrix');
  return query select * from _media_matrix_raw();
end;
$fn$;
grant execute on function public.media_matrix() to anon, authenticated;
