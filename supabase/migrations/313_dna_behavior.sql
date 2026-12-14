-- 313: DNA 분석 고르는 방식(행동) 기록. 결정 시간, 살펴본 후보 수, 마음 바꾼 횟수를 bh에, 요약 점수를 explore(-1~1)에
alter table dna_result add column if not exists bh jsonb, add column if not exists explore real;
CREATE OR REPLACE FUNCTION public.dna_save(p_sid text, p_res jsonb)
 RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare n int; rid bigint;
begin
  if p_sid is null or char_length(p_sid) not between 8 and 40 or jsonb_typeof(p_res) <> 'object' or length(p_res::text) > 8000 then return null; end if;
  select count(*) into n from dna_result where sid = p_sid and created_at > now() - interval '1 day';
  if n >= 20 then return null; end if;
  insert into device_link(sid, user_id, linked_at, via) values (p_sid, auth.uid(), case when auth.uid() is not null then now() end, case when auth.uid() is not null then 'dna' end)
    on conflict (sid) do update set last_at = now(), user_id = coalesce(device_link.user_id, excluded.user_id), linked_at = coalesce(device_link.linked_at, excluded.linked_at);
  insert into dna_result(sid, user_id, code, v, orig, star, picks, team, bh, explore)
  values (p_sid, auth.uid(), left(p_res->>'code', 4), case when jsonb_typeof(p_res->'v') = 'array' then p_res->'v' end,
    nullif(p_res->>'orig', '')::real, nullif(p_res->>'star', '')::real,
    case when jsonb_typeof(p_res->'picks') = 'object' then p_res->'picks' end, case when jsonb_typeof(p_res->'team') = 'array' then p_res->'team' end,
    case when jsonb_typeof(p_res->'bh') = 'object' then p_res->'bh' end,
    greatest(-1, least(1, nullif(p_res->>'explore', '')::real)))
  returning id into rid;
  return rid;
end $function$;
