-- 383 한국 작품 도감의 배우 잇기(12/22 David 승인 4단계). Edge Function krlist {people}가 TMDB 인물 정보를 받아 넘기면 people에 잇거나 새로 만듦
-- 헷갈리는 사람(같은 이름, 성인물 위주 등)은 만들지 않고 arc_ppl_seen에 이유만 남김. 잇거나 만든 줄도 여기 적어 되돌릴 때 씀. 스위치는 arc_kr과 함께 씀
create table if not exists public.arc_ppl_seen(tmdb_id int primary key, why text not null, person_id bigint, prev jsonb, at timestamptz not null default now());
alter table public.arc_ppl_seen enable row level security;
revoke all on public.arc_ppl_seen from public, anon, authenticated;

-- 할 일: 새로 넣은 한국 작품에서 주요 배역(앞 5명)으로 p_lead편 이상 나온, 사진 있는 사람 중 people에 없는 사람. 판단한 사람은 180일 쉼
create or replace function public.arc_ppl_todo(p_lim int default 60, p_lead int default 2, p_skip int[] default '{}') returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with c as (select c.tmdb_person t, count(distinct c.key) n from ip_cast c join ip_work w on w.key = c.key
      where w.grp @> array['kr_arc'] and w.lang = 'ko' and c.tmdb_person is not null and c.ord <= 4 and not _arc_skip(w.genres)
      group by 1 having count(distinct c.key) >= greatest(p_lead, 1) and bool_or(c.profile is not null)),
  z as (select c.* from c where not exists (select 1 from people p where p.tmdb_id = c.t)
      and not exists (select 1 from arc_ppl_seen s where s.tmdb_id = c.t and s.at > now() - interval '180 days') and not (c.t = any(coalesce(p_skip, '{}'))))
  select jsonb_build_object('left', (select count(*) from z), 'ids', coalesce((select jsonb_agg(t order by n desc, t) from (select * from z order by n desc, t limit least(greatest(p_lim, 1), 80)) y), '[]')) $$;

-- p: [{t, name, bday, dday, gender, en, pop, pob, dep, n(출연작 수), x(성인물로 보이는 수), adult}]
-- link: 이름과 생일이 같고 TMDB 번호가 비어 있던 사람에 번호를 채움. new: 같은 이름이 없는 새 사람. 그 밖은 이유만
create or replace function public.arc_ppl_put(p jsonb, p_dry boolean default true) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r record; q bigint; cnt int; same_b int; w text; pv jsonb; res jsonb := '[]'; g smallint; nm text;
begin
  if not p_dry and coalesce((select v->'on' = 'true'::jsonb from app_config ac where ac.k = 'arc_kr'), false) is not true then raise exception 'arc_kr off'; end if;
  for r in select * from jsonb_to_recordset(p) as x(t int, name text, bday date, dday date, gender smallint, en text, pop numeric, pob text, dep text, n int, x int, adult boolean) loop
    q := null; w := null; pv := null; nm := btrim(coalesce(r.name, '')); g := nullif(r.gender, 0);
    -- 이름은 띄어쓰기와 기호를 뺀 것(cs_norm)이나 별칭까지 같은 사람으로 봄. 잇는 것은 이름이 정확히 같고 생일이 같은 사람이 하나뿐일 때만
    select count(*), count(*) filter (where birth = r.bday), min(id) filter (where name = nm and tmdb_id is null and birth = r.bday and (g is null or coalesce(gender, 0) in (0, g)))
      into cnt, same_b, q from people where merged_into is null and (cs_norm(name) = cs_norm(nm) or aliases @> array[nm]);
    if exists (select 1 from people where tmdb_id = r.t) then w := 'have';
    elsif coalesce(r.adult, false) or (coalesce(r.x, 0) >= 2 and r.x * 5 >= coalesce(r.n, 0)) then w := 'screen';
    elsif exists (select 1 from cast_pool cp where cp.tmdb_id = r.t and cp.blocked) or exists (select 1 from likeness_optout l where cs_norm(l.name) = cs_norm(nm)) then w := 'block';
    elsif nm !~ '^[가-힣]+( [가-힣]+)*$' then w := 'name';
    elsif coalesce(r.dep, 'Acting') <> 'Acting' then w := 'dep';
    elsif exists (select 1 from cast_pool cp where cp.tmdb_id = r.t and cp.person_id is not null and cp.person_id is distinct from q) then w := 'pool';
    elsif q is not null and same_b = 1 then w := 'link';
    elsif cnt > 0 or exists (select 1 from jsonb_array_elements(p) e where cs_norm(e->>'name') = cs_norm(nm) and (e->>'t')::int <> r.t)
      or exists (select 1 from arc_ppl_seen s where s.why = 'same' and s.prev->>'name' = nm and s.tmdb_id <> r.t)
      or exists (select 1 from cast_pool cp where cp.person_id is null and cp.name = nm and cp.tmdb_id is distinct from r.t)
      or exists (select 1 from candidates c where c.person_id is null and c.name = nm) then w := 'same';
    else w := 'new'; end if;
    if not p_dry then
      if w = 'link' then
        select jsonb_build_object('name_en', name_en, 'gender', gender, 'pop', pop, 'died', died, 'acted', acted, 'srcs', srcs) into pv from people where id = q;
        update people set tmdb_id = r.t, name_en = coalesce(name_en, r.en), gender = coalesce(nullif(gender, 0), g), pop = r.pop, died = coalesce(died, r.dday),
          acted = true, srcs = (select array_agg(distinct s) from unnest(srcs || array['tmdb']) s), updated_at = now() where id = q;
      elsif w = 'new' then
        insert into people(tmdb_id, name, name_en, gender, pop, region, acted, kinds, birth, died, pob, srcs)
          values (r.t, nm, r.en, g, r.pop, case when r.pob ~* 'korea|한국|대한민국' or (coalesce(r.pob, '') = '' and nm ~ '^[가-힣]{2,4}$') then 'kr' end,
            true, array['actor'], r.bday, r.dday, nullif(r.pob, ''), array['tmdb', 'kr_arc']) returning id into q;
      else pv := jsonb_build_object('name', nm); end if;
      if w <> 'have' then
        insert into arc_ppl_seen(tmdb_id, why, person_id, prev) values (r.t, w, case when w in ('link', 'new') then q end, pv)
          on conflict (tmdb_id) do update set why = excluded.why, person_id = excluded.person_id, prev = excluded.prev, at = now();
      end if;
    end if;
    res := res || jsonb_build_object('t', r.t, 'w', w, 'id', q, 'n', nm);
  end loop;
  return res;
end $$;
revoke all on function public.arc_ppl_todo(int, int, int[]), public.arc_ppl_put(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.arc_ppl_todo(int, int, int[]), public.arc_ppl_put(jsonb, boolean) to service_role;

-- 도감에서 숨김: 장르에 '도감 숨김'이 있으면 도감 목록과 숫자에서 뺌(지우지 않음). 단막극 묶음 두 편
create or replace function public._arc_skip(g text[]) returns boolean language sql immutable set search_path to 'public' as $$
  select coalesce(g && array['Talk','News','Reality','Kids','도감 숨김'], false) $$;
update ip_work set genres = genres || array['도감 숨김'] where key in ('tv:134864', 'tv:83893') and not genres @> array['도감 숨김'];
