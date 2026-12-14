-- 12/13 David: DNA 분석 판타지 리그 다섯 자리. 자리마다 역할과 다른 후보 6명(대비 설계: 칸마다 속성 조합이 하나씩)
-- 같은 후보를 다섯 번 보여 주면 선호 순서만 남으므로, 자리마다 권역, 인기 단계, 나이대, 성별을 엇갈려 짜서 한 번 고를 때 여러 속성의 선호가 따로 드러나게 함
create or replace function public._onb_pick(p_reg text, p_tier text, p_g int, p_age text, p_used bigint[])
returns jsonb language sql volatile security definer set search_path to 'public' as $$
  select jsonb_build_object('name', pe.name, 'pid', pe.id, 'cost', fp.cost, 'g', pe.gender,
    'reg', case when pe.region = 'kr' then 'kr' when pe.region in ('cn','hk','jp') then 'asia' else 'intl' end,
    'age', case when pe.birth is null then null else extract(year from age(pe.birth))::int end,
    'tier', case when fp.cost >= 24 then 'star' when fp.cost >= 12 then 'mid' else 'gem' end,
    'pop', pe.pop) || coalesce(public._onb_actor(pe.id), '{}'::jsonb)
  from fl_price fp join people pe on pe.id = fp.person_id
  where fp.round = (select max(round) from fl_price) and pe.merged_into is null and pe.region is not null
    and _has_photo(pe.name) and not _name_amb(pe.name) and not (pe.id = any(p_used))
    and (p_reg is null or (p_reg = 'kr' and pe.region = 'kr') or (p_reg = 'nonkr' and pe.region <> 'kr')
         or (p_reg = 'intl' and pe.region = 'intl') or (p_reg = 'asia' and pe.region in ('cn','hk','jp')))
    and (p_tier is null or (p_tier = 'star' and fp.cost >= 24) or (p_tier = 'mid' and fp.cost between 12 and 23) or (p_tier = 'gem' and fp.cost <= 11))
    and (p_g is null or pe.gender = p_g)
    and (p_age is null or (pe.birth is not null and case p_age when 'y' then age(pe.birth) < interval '30 years'
         when 'm' then age(pe.birth) >= interval '30 years' and age(pe.birth) < interval '45 years' else age(pe.birth) >= interval '45 years' end))
  order by random() limit 1
$$;
revoke all on function public._onb_pick(text,text,int,text,bigint[]) from public, anon, authenticated;

create or replace function public.onb_seats()
returns jsonb language plpgsql volatile security definer set search_path to 'public' as $$
declare used bigint[] := '{}'; seats jsonb := '[]'; cs jsonb; c jsonb; spec jsonb; cell jsonb; k int; alt jsonb;
  /* 칸: reg, tier, g, age. 자리 2(상대역)는 성별별 묶음 m, f를 따로 줌(화면이 주인공 성별의 반대쪽을 고름) */
  specs jsonb := '[
    {"k":"lead","t":"주인공","s":"이야기를 끌고 갈 얼굴","cells":[{"reg":"kr","tier":"star"},{"reg":"kr","tier":"mid"},{"reg":"kr","tier":"gem"},{"reg":"nonkr","tier":"star"},{"reg":"nonkr","tier":"mid"},{"reg":"nonkr","tier":"gem"}]},
    {"k":"pair","t":"상대역","s":"주인공과 호흡을 맞출 사람","cells":[{"reg":"kr","tier":"star"},{"reg":"kr","tier":"mid"},{"reg":"kr","tier":"gem"},{"reg":"nonkr","tier":"star"},{"reg":"nonkr","tier":"mid"},{"reg":"nonkr","tier":"gem"}]},
    {"k":"rival","t":"라이벌","s":"주인공을 가장 괴롭힐 사람","cells":[{"reg":"kr","age":"y"},{"reg":"kr","age":"m"},{"reg":"kr","age":"o"},{"reg":"nonkr","age":"y"},{"reg":"nonkr","age":"m"},{"reg":"nonkr","age":"o"}]},
    {"k":"scene","t":"신스틸러","s":"짧게 나와도 기억에 남을 사람","cells":[{"g":2,"tier":"star"},{"g":2,"tier":"mid"},{"g":2,"tier":"gem"},{"g":1,"tier":"star"},{"g":1,"tier":"mid"},{"g":1,"tier":"gem"}]},
    {"k":"rookie","t":"내가 띄울 신인","s":"아직 덜 알려진 원석","cells":[{"reg":"kr","tier":"gem","g":2},{"reg":"kr","tier":"gem","g":1},{"reg":"intl","tier":"gem","g":2},{"reg":"intl","tier":"gem","g":1},{"reg":"asia","tier":"gem","g":2},{"reg":"asia","tier":"gem","g":1}]}
  ]';
begin
  for k in 0..jsonb_array_length(specs)-1 loop
    spec := specs->k;
    if spec->>'k' = 'pair' then
      alt := '{}';
      for c in select * from jsonb_array_elements('[1,2]'::jsonb) loop
        cs := '[]';
        for cell in select * from jsonb_array_elements(spec->'cells') loop
          declare r jsonb; begin
            r := public._onb_pick(cell->>'reg', cell->>'tier', c::text::int, cell->>'age', used);
            if r is null then r := public._onb_pick(cell->>'reg', null, c::text::int, null, used); end if;
            if r is not null then cs := cs || jsonb_build_array(r || jsonb_build_object('cell', cell)); used := used || (r->>'pid')::bigint; end if;
          end;
        end loop;
        alt := alt || jsonb_build_object(case when c::text = '1' then 'f' else 'm' end, cs);
      end loop;
      seats := seats || jsonb_build_array(spec - 'cells' || jsonb_build_object('cands', alt->'f', 'by_g', alt));
    else
      cs := '[]';
      for cell in select * from jsonb_array_elements(spec->'cells') loop
        declare r jsonb; begin
          r := public._onb_pick(cell->>'reg', cell->>'tier', (cell->>'g')::int, cell->>'age', used);
          if r is null then r := public._onb_pick(cell->>'reg', null, (cell->>'g')::int, null, used); end if;
          if r is not null then cs := cs || jsonb_build_array(r || jsonb_build_object('cell', cell)); used := used || (r->>'pid')::bigint; end if;
        end;
      end loop;
      seats := seats || jsonb_build_array(spec - 'cells' || jsonb_build_object('cands', cs));
    end if;
  end loop;
  return seats;
end $$;
grant execute on function public.onb_seats() to anon, authenticated;
