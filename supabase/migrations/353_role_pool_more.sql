-- 353 (12/17 David): 화제 판 "다른 후보 보기"에 판 밖 새 후보(B안).
-- 후보 풀에서 배역에 맞는 배우를 고르기만 하고 후보로 만들지는 않음. 유저가 고르면 그때 add_candidate(로그인) 또는 기기에 보관(게스트).
-- 공개 정보만 씀(권역, 성별, 장르 경험, 원작 배우 당시 나이, 인기). 유저 데이터 없음. 계정당 하루 300, IP당 600.
create or replace function public.role_pool_more(p_rid bigint, p_skip text[] default '{}', p_lim int default 8)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r roles; t topics; reg text; wy int; ob int; tb int; g text[]; gd smallint; sk text[];
begin
  perform api_quota_hit('role_pool_more', 300, 600);
  select * into r from roles where id = p_rid;
  if r.id is null or not role_open(r.id) then return '[]'::jsonb; end if;
  select * into t from topics where id = r.topic_id;
  reg := coalesce(('{"k2us":"intl","k2cn":"cn","k2tw":"tw","k2hk":"hk","k2jp":"jp","us2k":"kr","jp2k":"kr"}'::jsonb) ->> t.cat, t.work->>'region', 'kr');
  wy := nullif(substring(coalesce(t.work->>'year','') from '^\d{4}'), '')::int;
  select extract(year from pe.birth)::int into ob from people pe where pe.id = r.orig_pid;
  if wy is not null and ob is not null then tb := extract(year from now())::int - (wy - ob); end if;
  -- 원작 배우가 없으면(애니, 게임 원작) 지금 판 후보들의 평균 출생 연도를 기준으로(블리치 쿠로사키 이치고에 40, 50대가 나오던 것)
  if tb is null then
    select round(avg(extract(year from pe.birth)))::int into tb from candidates c join people pe on pe.id = c.person_id where c.role_id = r.id and c.in_set and pe.birth is not null;
  end if;
  select array(select jsonb_array_elements_text(coalesce(t.work->'genres', '[]'::jsonb))) into g;
  gd := coalesce(r.gender, role_gender(r.id));
  select array_agg(cs_norm(x)) into sk from unnest(coalesce(p_skip, '{}')) x;
  return (select coalesce(jsonb_agg(jsonb_build_object('pid', z.person_id, 'name', z.name) order by z.sc desc), '[]'::jsonb) from (select * from (
    select p.person_id, p.name,
      least(coalesce(p.pop, 0), 100) * 0.3 + least(gh, 4) * 10
      + case when tb is not null and p.b0 is not null then greatest(0, 30 - 3 * abs(p.b0 - tb)) else 0 end
      + (abs(hashtext(r.id::text || ':' || p.person_id::text)) % 15) sc
    from (select p.*, extract(year from coalesce(p.birth, pe0.birth))::int b0
            from cast_pool p left join people pe0 on pe0.id = p.person_id
           where p.kind = 'actor' and not coalesce(p.blocked, false) and p.died is null and p.person_id is not null and not coalesce(pe0.blocked, false)
             and pe0.merged_into is null
             and (p.region = reg or reg = any(coalesce(p.regions, '{}')))
             and (case when reg in ('kr','intl') then p.name ~ '[가-힣]' else p.name ~ '^[가-힣A-Za-z0-9 .''-]+$' or p.name ~ '[一-鿿ぁ-ヿ]' end)
             and (gd is null or p.gender = gd)
             -- 한국판은 본무대가 한국인 배우만(cast_pool.region이 kr로 잘못 남은 외국 배우가 아이언맨 한국판에 나왔음). 한국어 출연작이 더 많아야 함
             and (reg <> 'kr' or (coalesce(pe0.region, p.region) = 'kr' and (p.tmdb_id is null or coalesce((select sum(case when w.lang = 'ko' then 1 else -1 end) from ip_cast ic join ip_work w on w.key = ic.key where ic.tmdb_person = p.tmdb_id), 0) >= 0)))
             -- 원작 배우 당시 나이를 알면 15살 넘게 차이 나는 배우는 뺌(최택 역에 성룡이 나오던 것)
             and (tb is null or coalesce(p.birth, pe0.birth) is null or abs(extract(year from coalesce(p.birth, pe0.birth))::int - tb) <= 15)
             and not (cs_norm(p.name) = any(coalesce(sk, '{}')))
             and not exists(select 1 from candidates c3 where c3.role_id = r.id and (c3.person_id = p.person_id or cs_norm(c3.name) = cs_norm(p.name)))
           order by coalesce(p.pop, 0) desc limit 150) p
    cross join lateral (select count(distinct w.key)::int gh from ip_cast ic join ip_work w on w.key = ic.key
                         where p.tmdb_id is not null and ic.tmdb_person = p.tmdb_id and ic.ord <= 5 and coalesce(array_length(g, 1), 0) > 0 and w.genres && g) gg
    -- 이름이 같은 다른 사람이 있으면 사진이 이름으로 묶여 있어 다른 얼굴이 나올 수 있어 뺌(293과 같은 규칙)
    order by sc desc limit 40) y
    where not _name_amb(y.name) order by y.sc desc limit greatest(1, least(coalesce(p_lim, 8), 12))) z);
end $$;
revoke all on function public.role_pool_more(bigint, text[], int) from public;
grant execute on function public.role_pool_more(bigint, text[], int) to anon, authenticated;
