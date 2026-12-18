-- 359 (pending 350에서 번호 바꿈, 12/18 David 승인으로 스위치 끈 채 반영. 반영 전 함수 정의는 backup.fndefs_20261218)
-- 12/16 밤 David 결정(데이터 해자 남은 일): 화면이 쓰는 트렌딩, 상관관계 함수는 로그인한 사람만 + 계정당 하루 상한
-- 스위치 app_config moat_login(on false면 예전 그대로). 켜면 비로그인은 login_required 오류(화면은 맛보기 안내), 로그인은 함수마다 하루 상한(api_quota_hit)
-- 게임에 붙은 cf_board(상상 CF 판, VS 작품 광고)와 topic_tally(판 후보 목록)는 비로그인도 그대로(막으면 게스트가 판과 VS를 못 함), 상한만
-- tally_daily(배역 득표 일별 흐름)는 켜면 비로그인에게 빈 목록
insert into app_config(k, v) values ('moat_login', '{"on":false}') on conflict (k) do nothing;
create or replace function public._moat_on() returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select (v->>'on')::boolean from app_config where k = 'moat_login'), false) $$;
create or replace function public._moat_gate(p_fn text, p_lim int default 300) returns void
 language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or not _moat_on() then return; end if;
  if auth.uid() is null then raise exception 'login_required' using hint = 'moat', errcode = '28000'; end if;
  perform api_quota_hit('moat:' || p_fn, p_lim, p_lim);
end $$;
revoke all on function public._moat_gate(text, int) from public, anon, authenticated;
grant execute on function public._moat_on() to anon, authenticated;
-- 함수 본문 첫 begin 바로 뒤에 관문을 넣음(서버에 지금 있는 정의 기준)
do $m$ declare f record; d text; nd text; lim int;
begin
  for f in select * from (values ('fire_board',300),('fire_race',300),('fire_detail',300),('fire_signals',300),('hype_get',800),('buzz_people',200),('transform_board',200),('outside_trend',200),('media_matrix',100),('actor_year_index',100),('fandom_week',300),('cf_banner',300),('buzz_cards',300)) x(fn, lim) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = f.fn;
    if d is null or position('_moat_gate(' in d) > 0 then continue; end if;
    nd := regexp_replace(d, '(\$function\$.*?\mbegin\M)', E'\\1\n  perform _moat_gate(''' || f.fn || ''', ' || f.lim || ');', 'i');
    if nd = d then raise exception 'begin 못 찾음: %', f.fn; end if;
    execute nd;
  end loop;
end $m$;
-- cf_board: 비로그인도 쓰되 하루 상한
do $m$ declare d text; nd text; begin
  d := pg_get_functiondef('public.cf_board'::regproc);
  if position('api_quota_hit(''cf_board''' in d) = 0 then
    nd := regexp_replace(d, '(\$function\$.*?\mbegin\M)', E'\\1\n  perform api_quota_hit(''cf_board'', 1500, 1500);', 'i');
    if nd = d then raise exception 'cf_board begin 못 찾음'; end if;
    execute nd;
  end if;
end $m$;

alter policy "public read" on public.tally_daily using (
  (auth.uid() is not null or not _moat_on())
  and exists (select 1 from roles r where r.id = tally_daily.role_id and (can_see(r.topic_id) or r.stage = any (array['cast','airing']))));
