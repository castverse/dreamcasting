-- 518 《허간민》 상상 캐스팅 초안(12/30 PT David 요청). 승인 대기로만 넣음. 공개는 David 승인(판 승인 탭)
-- 실존 인물이지만 원작 영상물을 다시 만드는 판이 아니라 제작된 적 없는 드라마를 상상하는 판이라 bio가 아닌 ip2live
-- tmdb_id를 두지 않음: 작품 광고 대결과 패러디 카피에 실존 인물이 쓰이지 않게. work_at 2099는 meta가 엉뚱한 작품으로 채우지 않게
-- src_medium은 비움(허용 목록에 유튜브가 없음). 화면은 비어 있으면 '원작'으로만 적음
do $do$
declare n int;
begin
  insert into topics(id,cat,title,info,fact,sort,tags,src_medium,dst_medium,work,work_at,links,opens_at,closes_at,auto) values
   ('hgm','ip2live','허간민','팬들의 상상 캐스팅, 본인 참여 없음','제작 소식이 아니라 팬들의 상상이에요. 본인들은 참여하지 않았어요',100,array['상상 캐스팅'],null,'드라마',
    jsonb_build_object('kind','드라마','title','허간민','original','허간민','year','','poster','https://castverse.app/brand/hgm-poster.jpg','genres',jsonb_build_array('코미디'),'cast','[]'::jsonb,'videos','[]'::jsonb,
      'overview','힙합 프로듀서, 드러머, 출판사 편집자가 한 테이블에 앉으면 벌어지는 일. 실제로 만들어진 적 없는 드라마를 상상해 보는 캐스팅이에요. 허간민 본인들과 제작진은 참여하지 않았어요.'),
    '2099-01-01','[]'::jsonb,'2099-01-01','2099-01-15',
    jsonb_build_object('src','manual','by','claude-1231','status','pending','at',now(),'note','실존 인물 상상 캐스팅. 공개 방식은 David 결정 뒤'));
  insert into roles(topic_id,pos,ch,gender,descr,slot) values
   ('hgm',0,'허키 시바세키',2,'힙합 음악을 만드는 프로듀서','lead'),
   ('hgm',1,'김간지',2,'밴드 술탄 오브 더 디스코의 드러머','lead'),
   ('hgm',2,'편집자 김민경',1,'민음사에서 해외문학을 만드는 편집자','lead');
  insert into candidates(role_id,name,person_id,pool_id,pick,pick_why,in_set)
   select r.id,u.nm,p.person_id,p.id,'classic',u.why,true from (values
    (0,0,'박정민','《변산》 래퍼 학수 역'),
    (0,1,'손석구','《나의 해방일지》 구씨 역'),
    (0,2,'구교환','《D.P.》 한호열 역'),
    (0,3,'이동휘','《카지노》 양정팔 역'),
    (0,4,'류승범','《품행제로》 박중필 역'),
    (0,5,'이학주','《마이 네임》 정태주 역'),
    (1,0,'안재홍','《멜로가 체질》 손범수 역'),
    (1,1,'조정석','《슬기로운 의사생활》 이익준 역'),
    (1,2,'김대명','《슬기로운 의사생활》 양석형 역'),
    (1,3,'이광수','《괜찮아, 사랑이야》 박수광 역'),
    (1,4,'김성균','《응답하라 1994》 삼천포 역'),
    (1,5,'현봉식','《D.P.》 천용덕 역'),
    (2,0,'정유진','《로맨스는 별책부록》 편집자 송해린 역'),
    (2,1,'천우희','《멜로가 체질》 임진주 역'),
    (2,2,'전여빈','《빈센조》 홍차영 역'),
    (2,3,'이솜','《삼진그룹 영어토익반》 정유나 역'),
    (2,4,'고아성','《삼진그룹 영어토익반》 이자영 역'),
    (2,5,'주현영','《이상한 변호사 우영우》 동그라미 역')) u(pos,k,nm,why)
    join roles r on r.topic_id='hgm' and r.pos=u.pos
    join cast_pool p on p.name=u.nm and p.kind='actor' and p.region='kr' and not p.blocked
   order by u.pos,u.k;
  select count(*) into n from candidates c join roles r on r.id=c.role_id where r.topic_id='hgm' and c.in_set;
  if n <> 18 then raise exception '후보 수가 다름: %', n; end if;
end $do$;

-- 홍보 글 초안 셋(게시하지 않음). 판이 열려야 승인할 수 있음. 운영에는 id 54~56으로 들어가 있음
insert into sns_post(campaign,seq,channel,title,topic_id,status,images,expires_at,hint,src,body)
 select 'hgm',1,u.ch,'허간민','hgm','draft',array['https://dnzcvbidppzaogtmwamc.supabase.co/storage/v1/object/public/share/sns/hgm-myb21tbu.jpg'],'2027-01-21','허간민 투표를 먼저 공개해야 올릴 수 있어요.',
  jsonb_build_object('form','혼잣말','title','허간민 상상 캐스팅'),u.b
 from (values
 ('threads',E'원작이 이미 실사인데 실사화를 하겠대요\n누가요\n저희가요\n\n허간민이 드라마가 된다면 프로듀서, 드러머, 편집자는 누가 어울려요?\n본인 캐스팅은 반칙이에요.\n\n제작 소식 아니고 그냥 저희끼리 하는 상상이에요.\n\nhttps://castverse.app/?s=sns-th-54#hgm'),
 ('x',E'원작이 이미 실사인데 실사화를 하겠대요\n누가요\n저희가요\n\n허간민이 드라마가 된다면 셋 다 누구예요? 본인 캐스팅은 반칙\n(제작 소식 아니고 저희 상상이에요)\n\nhttps://castverse.app/?s=sns-x-55#hgm'),
 ('instagram',E'원작이 이미 실사인데 실사화를 하겠대요\n누가요\n저희가요\n\n허간민이 드라마가 된다면 프로듀서, 드러머, 편집자는 누가 어울려요?\n마이크 세 개는 벌써 대본을 외웠어요. 앞에 앉을 배우 셋만 있으면 됩니다.\n본인 캐스팅은 반칙이에요.\n\n제작 소식 아니고 그냥 저희끼리 하는 상상이에요. 투표는 프로필 링크에 있어요.\n\n#허간민 #가상캐스팅 #상상캐스팅')) u(ch,b)
 where not exists(select 1 from sns_post where campaign='hgm');

-- 상상 캐스팅 판은 팬 광고 자리 입찰을 받지 않음(실존 인물 이름 옆에 광고를 두지 않게)
create or replace function public._ad_slot_ok(k text, key text)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select case k
    when 'actor' then key ~ '^[0-9]{1,12}$' and exists(select 1 from people p where p.id = key::bigint and p.merged_into is null and p.died is null)
    when 'topic' then exists(select 1 from topics t where t.id = key and not ('상상 캐스팅' = any(coalesce(t.tags, '{}'))))
    when 'result' then key in (select distinct cat from topics where cat is not null)
    else false end $function$;

-- 공개(12/30 PT David 결정: 실명으로 바로 공개). 마감 2027-01-15 0시 KST. vq_at 2099는 유튜브 공식 영상 자동 붙이기를 막음
update topics set opens_at=now(), closes_at='2027-01-14 15:00+00', work=work||'{"vq_at":"2099-01-01T00:00:00Z"}'::jsonb,
  auto=auto||jsonb_build_object('status','approved','decided_at',now()) where id='hgm' and auto->>'status'='pending';
update sns_post set expires_at='2027-01-14 15:00+00', hint=null where campaign='hgm' and status='draft';
