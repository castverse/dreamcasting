-- 인스타그램 글은 본문에 주소가 없어(프로필 링크로 안내) 공개 전 투표의 글도 승인되던 것을 막음
create or replace function public._sns_approve(p_id bigint, p_by uuid, p_body text)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare s sns_post; b text; a boolean;
begin
  select * into s from sns_post where id = p_id for update;
  if not found then raise exception '글을 찾지 못했어요'; end if;
  if s.status <> 'draft' then raise exception '승인 전 글이 아니에요. 새로 고쳐 주세요'; end if;
  if s.expires_at is not null and s.expires_at < now() then raise exception '하루가 지난 초안이라 올리지 않아요'; end if;
  if not _sns_ready(s.need) then raise exception '먼저 준비되어야 할 것이 있어 아직 승인할 수 없어요'; end if;
  b := coalesce(nullif(btrim(p_body), ''), s.body);
  if s.topic_id is not null and b ~ '(castverse\.app|프로필 링크)' and not topic_open(s.topic_id) then
    raise exception '%', case when exists (select 1 from topics where id = s.topic_id and closes_at > now() + interval '10 years') then '이 작품 투표가 아직 공개 전이에요. 투표를 먼저 승인해 주세요' else '이어지는 투표가 끝났어요. 링크를 빼거나 넘겨 주세요' end;
  end if;
  a := _sns_can_post(s.channel, s.kind);
  if a and s.channel = 'x' and _sns_x_spent() + _sns_x_cost(b) > coalesce((_sns_cfg('x_month_usd'))::text::numeric, 0) then
    raise exception '이번 달 X 비용 한도를 넘어요';
  end if;
  update sns_post set body = b, status = 'approved', auto = a, err = null, approved_at = now(), approved_by = p_by, updated_at = now() where id = p_id;
  if a then perform _cron_call('snspost', jsonb_build_object('id', p_id), 140000); end if;
  return a;
end $function$;
