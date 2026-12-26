-- 478 재혼 황후를 다시 캐스팅하는 투표로 엶(12/25 David) + 넷플릭스 톱10의 최근 작품도 초안으로(477)
create or replace function public.ott_draft_todo()
 returns text[] language sql stable security definer set search_path to 'public'
as $function$
  with wk as (select max(week) w from ott_top10 where platform = 'netflix' and country = 'KR')
  select coalesce(array_agg(distinct w.title), '{}') from ott_top10 o join wk on o.week = wk.w join ip_work w on w.key = o.tkey
  where o.platform = 'netflix' and o.country = 'KR' and o.tkey is not null and coalesce(w.year, 9999) <= extract(year from current_date)::int
    and not exists (select 1 from unnest(coalesce(w.genres, '{}'::text[])) g where g ~* '(리얼리티|토크|뉴스|다큐|애니|reality|talk|news|documentary|animation)')
    and not exists (select 1 from topics t where (t.work->>'tmdb_id') = split_part(o.tkey, ':', 2) or topic_tmdb_key(t.work) = o.tkey or t.auto->>'key' = o.tkey)
$function$;

-- 후보 손질: 드라마에 실제로 나온 사람, 기사에 배역 이름만 걸린 사람, David이 뺀 사람, 배역과 거리가 먼 사람을 숨김(지우지 않음)
update public.candidates c set in_set = false from public.roles r
 where r.id = c.role_id and r.topic_id = 'rhh' and c.name in ('이이경', '신기준', '김정현', '임성재', '정영주', '김종민');
insert into public.candidates(role_id, name, person_id, pool_id, kind, pick, pick_why, in_set)
select r.id, x.name, x.pid, x.pool, 'actor', 'classic', x.why, true
from (values ('하인리', '변우석', 20, 360, ''), ('하인리', '서강준', 3792, 1923, ''), ('하인리', '박형식', 513, 3230, ''), ('하인리', '이수혁', 2598, 2002, ''),
  ('나비에', '전지현', 1457, 497, ''), ('소비에슈', '현빈', 4, 449, '')) x(ch, name, pid, pool, why)
join public.roles r on r.topic_id = 'rhh' and r.ch = x.ch
where not exists (select 1 from public.candidates c where c.role_id = r.id and c.name = x.name);
update public.candidates c set pick = 'classic', pick_src = null, pick_why = x.why, blurb_at = null
from (values
  ('하인리', '곽시양', '《홍천기》에서 왕좌를 노리던 주향대군. 왕자 옷이 낯설지 않아요.'),
  ('하인리', '이준', '《붉은 단심》에서 왕 이태를 연기했어요. 궁중 로맨스의 결을 이미 보여 줬죠.'),
  ('하인리', '변우석', '《선재 업고 튀어》의 류선재처럼, 한 사람만 바라보는 직진이 하인리와 닿아 있어요.'),
  ('하인리', '서강준', '《너도 인간이니?》에서 인간과 로봇 1인 2역. 속내를 감춘 왕자의 두 얼굴도 궁금해요.'),
  ('하인리', '박형식', '《청춘월담》의 왕세자 이환. 왕관의 무게와 로맨스를 함께 연기해 봤어요.'),
  ('하인리', '이수혁', '《밤을 걷는 선비》에서 궁에 사는 뱀파이어 귀. 판타지 의상이 잘 어울리는 얼굴이에요.'),
  ('나비에', '한지민', '《역린》의 정순왕후. 흔들리지 않는 궁중의 눈빛을 이미 보여 줬어요.'),
  ('나비에', '한효주', '《광해, 왕이 된 남자》의 중전. 말수 적은 품위가 나비에와 이어져요.'),
  ('나비에', '이윤지', '《대왕 세종》의 소헌왕후. 왕비의 자리를 긴 호흡으로 그려 봤어요.'),
  ('나비에', '이다희', '《뷰티 인사이드》의 강사라처럼, 일도 사랑도 스스로 정하는 사람을 잘 그려요.'),
  ('나비에', '서지혜', '《사랑의 불시착》의 서단. 차가운 겉모습 뒤의 외로움을 섬세하게 보여 줬어요.'),
  ('나비에', '전지현', '《킹덤: 아신전》의 아신. 말없이도 화면을 붙드는 힘이 황후의 자리와 어울려요.'),
  ('소비에슈', '이규형', '《비밀의 숲》의 윤세원 과장. 온화한 얼굴 뒤의 속마음을 감추는 연기가 떠올라요.'),
  ('소비에슈', '이진욱', '《스위트홈》의 편상욱. 날이 선 분위기로 황제의 고집을 그린다면 어떨까요?'),
  ('소비에슈', '장승조', '《남자친구》의 정우석. 떠난 사람을 놓지 못하는 전남편을 이미 연기해 봤어요.'),
  ('소비에슈', '김우빈', '《다 이루어질지니》의 지니. 제멋대로인데 밉지 않은 존재감이 황제와 만난다면?'),
  ('소비에슈', '손석구', '《나의 해방일지》의 구씨. 말보다 표정으로 후회를 보여 주는 장면이 그려져요.'),
  ('소비에슈', '현빈', '《역린》의 정조. 곤룡포를 입어 본 배우가 이번엔 제국의 황제라면?'),
  ('라스타', '표예진', '《모범택시》의 안고은. 여린 모습과 단단한 모습을 오가는 힘이 있어요.'),
  ('라스타', '안은진', '《연인》의 유길채. 욕심도 눈물도 숨기지 않는 인물을 끝까지 이해시켰어요.'),
  ('라스타', '아이유', '《달의 연인 - 보보경심 려》의 해수. 낯선 궁에서 살아남는 이야기를 연기해 봤어요.'),
  ('라스타', '박소담', '《기생충》의 기정. 남의 집에 자연스럽게 스며드는 영리함이 라스타와 닿아요.'),
  ('라스타', '이유미', '《오징어 게임》의 지영. 짧은 장면으로도 사연을 믿게 만드는 배우예요.'),
  ('라스타', '박은빈', '《연모》의 이휘. 비밀을 품고 궁에서 버티는 인물을 긴 호흡으로 그렸어요.')
) x(ch, name, why) join public.roles r on r.topic_id = 'rhh' and r.ch = x.ch
where c.role_id = r.id and c.name = x.name;

update public.topics set opens_at = now(), closes_at = now() + interval '14 days',
  auto = auto || jsonb_build_object('status', 'approved', 'decided_at', now())
 where id = 'rhh' and auto->>'status' = 'pending';
