-- 517 운영팀 축하 광고(12/30 PT David "축하 광고를 1월말까지 걸자"): 연말 시상식 수상자와 수상작에게 2027-01-31(KST)까지
-- 팬 입찰(ad_run)과 따로. 닉네임, 등급, 포인트 없음. 그날 팬 광고가 있으면 팬 광고가 먼저
create table if not exists public.ad_house(
  id bigint generated always as identity primary key,
  slot_kind text not null check (slot_kind in ('actor', 'topic')),
  slot_key text not null,
  tag text not null check (char_length(tag) <= 24),
  txt text not null check (char_length(txt) <= 40),
  poster_tid text references public.topics(id) on delete set null,
  news_id bigint references public.news_item(id) on delete set null,
  bg smallint not null default 4 check (bg between 0 and 5),
  from_day date not null default public._kst_today(),
  until_day date not null default '2027-01-31',
  hidden boolean not null default false,
  created_at timestamptz not null default now());
create unique index if not exists ad_house_slot on public.ad_house(slot_kind, slot_key) where not hidden;
alter table public.ad_house enable row level security;
revoke all on public.ad_house from public, anon, authenticated;

create or replace function public.ad_serve(p_kind text, p_key text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare r ad_run; cr ad_creative; nick text; burned int; v_tg text; cat record; cp record; nm text; t topics; h ad_house;
begin
  if not public._ad_on() or not public._ad_slot_ok(p_kind, p_key) then return null; end if;
  if p_kind = 'actor' then select name into nm from people where id = p_key::bigint;
    if exists(select 1 from likeness_optout o where o.name = nm) then return null; end if; end if;
  select * into r from ad_run where slot_kind = p_kind and slot_key = p_key and day = public._kst_today() and not hidden;
  if r.id is not null then
    select * into cr from ad_creative where id = r.creative_id and status = 'approved';
    if cr.id is not null then
      select nickname into nick from profiles where id = r.user_id;
      burned := public._ad_burned(r.user_id);
      return jsonb_build_object('t', 'fan', 'run', r.id, 'kind', cr.kind, 'txt', cr.txt, 'occasion', cr.occasion, 'brand', cr.brand, 'bg', cr.bg,
        'img_kind', cr.img_kind, 'img', case when cr.img_kind = 'poster' then (select replace(work->>'poster', '/w342/', '/w500/') from topics where id = cr.img_ref) else cr.img_ref end,
        'link_kind', cr.link_kind, 'link_ref', cr.link_ref,
        'link_name', case cr.link_kind when 'actor' then (select name from people where id::text = cr.link_ref) when 'topic' then (select title from topics where id = cr.link_ref) else null end,
        'actor', (select name from people where id = cr.person_id), 'nick', coalesce(nick, '캐스팅 팬'), 'tier', public._ad_tier(burned));
    end if;
  end if;
  /* 운영팀 축하 광고: 그날 팬 광고가 없을 때만. 공개 전 투표의 작품이면 공개될 때까지 보이지 않음 */
  select * into h from ad_house where slot_kind = p_kind and slot_key = p_key and not hidden and public._kst_today() between from_day and until_day
    and (p_kind <> 'topic' or exists(select 1 from topics x where x.id = p_key and x.opens_at <= now())) order by id desc limit 1;
  if h.id is not null then
    return jsonb_build_object('t', 'house', 'id', h.id, 'tag', h.tag, 'txt', h.txt, 'bg', h.bg,
      'img', (select replace(work->>'poster', '/w342/', '/w500/') from topics where id = h.poster_tid),
      /* news_feed와 같은 모양. 30일이 지난 소식도 광고가 걸린 동안은 열림 */
      'news', (select jsonb_build_object('id', n.id, 'url', n.url, 'kind', n.kind, 'title', n.title, 'source', n.source, 'pub', n.pub, 'media', n.media, 'thumb', n.thumb, 'summary', n.summary, 'names', n.names,
          'pic', coalesce(n.names_ck->'main', '[]'::jsonb), 'topics', '[]'::jsonb, 'lc', jsonb_build_object('works', '[]'::jsonb, 'medium', null))
        from news_item n where n.id = h.news_id and not n.hidden));
  end if;
  if p_kind = 'actor' then v_tg := 'p:' || p_key;
  elsif p_kind = 'topic' then select * into t from topics where id = p_key;
    if t.work ? 'tmdb_id' then v_tg := 'w:' || case when t.work->>'tmdb' like '%/tv/%' then 'tv' else 'movie' end || ':' || (t.work->>'tmdb_id'); nm := t.title; end if;
  end if;
  if v_tg is not null then
    select v.cat_id, c.label, count(*) n into cat from cf_vote v join cf_cat c on c.id = v.cat_id and not c.banned where v.tg = v_tg group by 1, 2 order by 3 desc, 1 limit 1;
    if cat.cat_id is not null then
      select txt, product into cp from cf_copy cc where cc.tg = v_tg and cc.cat_id = cat.cat_id and not hidden and reports < 3 order by up desc, id limit 1;
      return jsonb_build_object('t', 'cf', 'tg', v_tg, 'name', nm, 'cat', cat.label, 'votes', cat.n, 'copy', cp.txt);
    end if;
  end if;
  return jsonb_build_object('t', 'empty', 'floor', public._ad_floor(p_kind));
end $function$;

insert into public.ad_house(slot_kind,slot_key,tag,txt,poster_tid,news_id,bg) values
('actor','7746','MBC 연기대상 대상','10년 전으로 가서 다시 심사해도 대상','aut282810',1134,4),
('actor','1574','MBC 베스트 액터상','강신진 판사님, 이번엔 이의 없습니다','aut282810',null,2),
('actor','9538','MBC 우수연기상','해날로펌 막내딸, 올해 최고의 승소','aut282810',null,2),
('actor','1410','MBC 조연상','송나연 기자님, 이건 단독이죠','aut282810',null,2),
('actor','599','MBC 최우수연기상','유보나 부장님, 오늘 외근은 시상식','aut294095',null,2),
('actor','3915','MBC 우수연기상','태성 씨, 오늘 하원은 트로피 들고 가요','aut294095',null,2),
('actor','361','MBC 신인상','유도 금메달 옆에 신인상 놓으세요','aut294095',1059,3),
('actor','664','MBC 올해의 배우상','오십프로라더니 백 프로 다 쓰셨네요','aut297712',null,2),
('actor','1340','MBC 올해의 배우상','봉제순 씨, 상 받은 건 잊지 마세요','aut297712',null,2),
('actor','1320','MBC 올해의 배우상','사장님, 편의점 앞에 화환 놓을게요','aut297712',null,2),
('actor','1628','MBC 조연상','공복 씨까지 상 받으면 편의점은 누가','aut297712',null,2),
('actor','1886','MBC 최우수연기상','저희는 안 놀랐어요, 받으실 줄 알아서',null,null,2),
('actor','1371','MBC 최우수연기상','트로피 들고 찍은 사진 기다립니다',null,null,2),
('actor','8741','MBC 최우수연기상','가족관계증명서 말고 상장이 왔어요',null,null,2),
('actor','1332','MBC, 에이판 최우수연기상','상이 두 개라 박수도 두 번 칩니다',null,null,2),
('actor','583','MBC 최우수연기상','첫 번째 남자가 최우수까지 받았네요',null,null,2),
('actor','8730','MBC 우수연기상','한겨울에 이렇게 찬란하기 있나요',null,null,2),
('actor','6414','MBC 우수연기상','이 자리 꽃은 운영팀이 놓고 갑니다',null,null,2),
('actor','9061','MBC 우수연기상','박수는 여기 두고 갈게요, 챙겨 가세요',null,null,2),
('actor','8678','MBC 신인상','신인상은 한 번, 자랑은 한 달 내내',null,1059,3),
('actor','1326','에이판 대상','부장님, 안경 벗고 트로피 들어 주세요','aut296206',null,4),
('actor','1288','에이판 우수연기상','관장님, 도장에 트로피 자리 만드세요','aut296206',null,2),
('actor','1328','에이판 우수연기상','이 축하는 부장님 결재 필요 없어요','aut296206',null,2),
('actor','51','에이판 신인상','신인상 트로피 자리, 넓게 비워 두세요','aut296206',null,3),
('actor','505','에이판 최우수연기상','상 이름이 최우수라 보탤 말이 없네요',null,null,2),
('actor','1186','에이판 최우수연기상','박수 소리, 거기까지 들렸나요',null,null,2),
('actor','1858','에이판 최우수연기상','오늘 처방은 박수 세 번, 식후 바로',null,null,2),
('actor','9676','에이판 신인상','신인상 받은 날 잠은 주무셨나요',null,null,3),
('actor','9117','에이판 신인상','이름 저장해 두세요, 자주 부를 거라서',null,null,3),
('actor','435','에이판 인기상','투표하신 분들, 이제 푹 주무세요',null,null,2),
('actor','20','에이판 글로벌 스타상','글로벌이라 축하도 시차 두고 도착',null,814,2),
('actor','381','에이판 올라운드 아이콘상','올라운드니까 축하도 전 종목으로',null,null,2),
('actor','1467','청룡 남우주연상','청룡만 네 번째, 이제 단골이세요','aum1483525',null,2),
('actor','1514','청룡, 카프리 여우주연상','미옥 씨, 연말에 집에 계신 날 있나요','aum1483525',1077,2),
('actor','1479','청룡 여우조연상','예지 감독님, 이번엔 카메라 앞이네요','aum1483525',null,2),
('actor','1458','청룡 남우조연상','이 기쁨은 널리 퍼져도 괜찮습니다','aum1375646',null,2),
('actor','1215','청룡 신인남우상','한 달 늦은 축하, 아직 안 식었어요',null,null,3),
('actor','9836','청룡 신인여우상','축하가 늦어서 대신 오래 걸어 둡니다',null,null,3),
('actor','1436','춘사 남우주연상','호포항에 현수막 걸렸죠? 저희도 걸어요','aum1058424',1052,2),
('actor','656','춘사 여우주연상','여전히 찬란하게, 제목 그대로세요',null,1056,2),
('actor','8747','춘사 심사위원 특별상','눈 둘 데가 없을 땐 트로피를 봅니다',null,null,2),
('actor','1223','펀덱스 출연자 대상','출연자 대상이면 출석도 만점이죠',null,556,4),
('actor','1209','펀덱스 화제성 주연','어딜 가나 이 이름이 들리던 한 해',null,556,2),
('actor','1227','펀덱스 화제성 조연','중대장님, 오늘 메뉴는 트로피 정식','aut295509',440,2),
('actor','1337','AAA 대상','AAA 대상 소식에 저희도 아아아',null,306,4),
('actor','1174','AAA 대상','100일은 거짓말이어도 대상은 진짜','aut293607',24,4),
('actor','1764','AAA 신인상','신인상 화환은 이 자리에 둡니다',null,13,3),
('topic','aum1058424','청룡, 춘사 수상','소장님, 호랑이 말고 트로피 나왔어요',null,null,4),
('topic','aut293607','에이판 2관왕','작품상에 작가상까지, 이건 진짜예요',null,null,4),
('topic','aut282810','MBC 4관왕','재심 청구해도 4관왕은 그대로입니다',null,1134,4),
('topic','aut294095','MBC 3관왕','외근 한 번에 상 세 개 들고 퇴근',null,null,4),
('topic','aut297712','MBC 연기대상','셋이 같이 받으니 합이 백오십프로',null,null,4),
('topic','aut296206','에이판 5관왕','5관왕이면 회식은 부장님이 쏘시죠',null,null,4),
('topic','aum1483525','LA비평가협회 3관왕','부부 동반 여행, LA에서 상 받고 왔어요',null,26,4),
('topic','aum1375646','청룡 남우조연상','이번엔 축하가 떼로 몰려옵니다',null,null,4),
('topic','aut295509','펀덱스 조연','전설의 레시피에 트로피 한 스푼',null,null,4)
on conflict do nothing;
