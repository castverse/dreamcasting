/* ================= 12/2 상상 CF 4단계: CF 캐스팅 대결 (VS 한판 세 번째 모드, #cf) =================
   "이 광고, 누가 더 어울려?" 광고 종류 하나와 배우 두 명(그 광고와 결이 맞는 배우 중에서, 서버 159_cf_duel).
   고르면 그 대결 비율과 광고 종류별 CF 캐스팅 순위. 공식 투표, 화력, 리그 점수에는 들어가지 않음 */
const CFDU={q:[],cur:null,res:null,busy:false,n:0};
const CFD_BRIEF={
 '먹거리':['한 입 먹고 "음" 하는 순간이 15초 동안 이어져요','촬영장 간식이 이 제품뿐이래요','먹방 아니고 광고예요. 표정 연기가 전부예요'],
 '뷰티':['클로즈업 10초를 버텨야 해요','조명 하나로 끝내는 광고예요','거울 보고 웃는 장면만 세 번 찍어요'],
 '패션':['걸어오기만 해도 되는 광고예요','대사 없이 뒤돌아보는 장면 하나','바람 부는 옥상에서 찍어요'],
 '생활':['"믿고 맡기세요" 한마디가 어울려야 해요','가족들 앞에서 제품을 자랑하는 장면이 있어요','마지막에 카메라를 보며 윙크해야 해요']};
/* 12/12 David: 브리프를 광고 종류별로. 2026 광고 흐름(진지하게 망가지는 B급 코미디, 명대사 패러디, 모델 서사와 캐릭터,
   끝까지 보게 만드는 웹예능형 긴 광고, 세로 숏폼 첫 3초, 크리에이터 느낌, AI와 사람, 연말 시즌)을 반영해 위트 있게. 실제 상표, 배우 이름 없음 */
const CFD_BRIEF_CAT={
 buffet:['연말 예약 전쟁 시즌, 접시 다섯 개 들고도 우아해야 해요','"딱 한 접시만"이라는 거짓말을 3분 동안 연기해요','디저트 코너 앞 5초 침묵이 이 광고의 하이라이트예요'],
 cancoffee:['출근길 지하철 세로 화면, 첫 3초 안에 눈을 떠야 해요','야근 장면이지만 절대 불쌍해 보이면 안 돼요','캔 따는 소리 하나로 ASMR 숏폼까지 노려요'],
 chicken:['치킨 앞에서 다이어트 결심이 무너지는 과정을 진지한 다큐처럼','한 마리를 혼자 다 먹을 자격을 증명해야 해요','명대사 패러디 한 줄로 밈이 되면 성공이에요'],
 coffee:['연말 한정 컵을 들고 겨울 거리를 걷기만 하면 돼요','첫 모금 표정 하나로 30초를 끌고 가야 해요','카페 창가 브이로그처럼, 광고 같지 않게'],
 delivery:['초인종 소리에 반응하는 속도로 승부해요','배달 기다리는 10분을 스릴러처럼 찍어요','"오늘 뭐 먹지"에 0.5초 만에 답하는 캐릭터예요'],
 energy:['밤샘 마감 장면, 망가질수록 좋다는 감독의 주문','한 캔 마시고 갑자기 웹예능 MC가 되는 설정','세로 숏폼 첫 장면부터 텐션 최고치로'],
 icecream:['한겨울에 아이스크림을 팔아야 하는 무리한 미션','녹기 전에 대사를 끝내야 하는 원테이크 광고','반으로 나눠 먹는 장면, 누구에게 큰 쪽을 줄지가 관전 포인트'],
 ionic:['땀 한 방울도 CG 없이, 진짜 운동하고 찍어요','"갈증"이라는 단어를 표정만으로 설명해야 해요','새해 운동 결심 시즌, 1월 1일 공개 예정이에요'],
 ramen:['면 끓는 4분 30초를 단편 영화로 만들어요','야식 앞 망설임 연기가 이 광고의 전부예요','국물 한 입에 명대사 패러디 한 줄, 진지하게'],
 snack:['봉지 뜯는 소리로 시작하는 ASMR 숏폼이에요','과자 하나를 두고 벌이는 사극 톤 쟁탈전','"한 개만"을 열 번 말하는 롱테이크'],
 vitamin:['월요일 아침 좀비에서 사람으로 돌아오는 15초','연말 회식 다음 날의 진지한 회복 드라마','"괜찮아요" 한마디로 신뢰를 줘야 해요'],
 water:['물 한 모금으로 장면 전환, 대사는 없어요','등산 정상에서 마시는 장면, 숨 고르기까지 연기예요','"그냥 물"을 특별하게 만드는 담백함이 필요해요'],
 cosmetic:['자연광 클로즈업 10초, 보정 없이 갑니다','겨울 건조함과 싸우는 히어로물 콘셉트','후기 영상처럼 솔직하게, 그런데 예뻐야 해요'],
 perfume:['향은 화면에 안 보이니 눈빛으로 맡게 해야 해요','연말 선물 시즌, 포장 리본 푸는 손이 주인공','스쳐 지나간 뒤 뒤돌아보는 3초에 다 걸어요'],
 shampoo:['머릿결 휘날리는 장면, 선풍기 없이 자연 바람으로','욕실 거울 앞 혼잣말 연기가 웹예능처럼 이어져요','"오늘 머리 잘 됐다"는 날의 기분을 15초에'],
 sunscreen:['겨울에도 바르는 이유를 설득해야 하는 브리프','스키장 고글 자국 없는 얼굴로 등장해요','바르는 장면보다 바른 뒤 하루를 보여 줘요'],
 airline:['연말 귀성길, 창가 자리 하나로 서사를 만들어요','기내식 앞에서 고르는 1초의 고민을 진지하게','도착 게이트에서 누군가를 찾는 눈빛이 엔딩이에요'],
 apartment:['우리 집 거실이 갤러리처럼 보여야 해요','층간소음 없는 조용함을 소리 없이 연기해요','이사 온 첫날 밤, 불 끄고 창밖 보는 장면'],
 appliance:['살림의 달인처럼 보여야 하지만 실제로는 버튼 하나','AI 가전이랑 대화하는 장면, 어색하면 안 돼요','새벽에 혼자 돌아가는 가전에게 고맙다고 말해요'],
 bank:['숫자 앞에서도 웃을 수 있는 여유가 필요해요','송금 한 번에 벌어지는 B급 오해 코미디','연말정산 시즌, 진지한 얼굴로 절세 비법을 말해요'],
 bed:['눕자마자 잠드는 연기, 이게 생각보다 어려워요','알람 다섯 번 끄는 장면을 웃기게','"5분만 더"의 간절함을 15초에 담아요'],
 car:['비 오는 밤 운전 장면, 와이퍼 소리만 있어요','주차 한 번에 성공하는 자신감 연기가 필요해요','긴 로드무비형 광고라 끝까지 보게 만들어야 해요'],
 doorlock:['비밀번호 누르는 손끝 4초가 이 광고의 하이라이트예요','늦은 밤 귀가, 문이 열리는 순간 표정 하나로 안심을 전해야 해요','택배 기사님과 문 사이 어색한 3초를 코미디로'],
 ev:['충전 기다리는 20분을 웹예능처럼 채워요','엔진 소리 없는 고요함을 표정으로 연기해요','친환경 메시지를 잔소리 없이 전해야 해요'],
 fitness:['새해 결심 시즌, 1월 첫 주 등록 장면부터','거울 셀카 찍는 회원 연기, 과하지 않게','운동보다 운동 후 성취감 표정이 핵심이에요'],
 insurance:['무서운 장면 없이 안심을 주는 게 미션이에요','가족 식탁 장면, "괜찮아"라는 말에 무게를 실어요','보험 약관을 랩으로 읽는 B급 설정도 검토 중'],
 mgame:['게임 속 캐릭터와 현실을 오가는 세계관 광고','"한 판만"이 새벽 3시가 되는 과정을 진지하게','신규 시즌 출시 영상, 망토 휘날리는 장면 있어요'],
 museum:['작품 앞에서 진짜로 감동하는 표정이 필요해요','도슨트처럼 속삭이는 내레이션 한 줄','연말 데이트 코스로 소개되는 30초'],
 pet:['주인공은 강아지, 사람은 조연이라는 걸 받아들여야 해요','밥그릇 소리에 달려오는 장면, 테이크는 강아지 마음대로','고양이에게 무시당하는 연기도 해야 해요'],
 phone:['신제품 카메라로 찍은 장면을 그대로 광고에','세로 화면 숏폼, 손가락 한 번으로 이야기가 넘어가요','AI 기능이랑 대화하는 장면, 사람 냄새 나게'],
 sanitizer:['손 씻는 장면을 뮤지컬처럼 30초','깨끗함을 잔소리 아니라 리듬으로 전해요','연말 모임 시즌, 악수하기 전 1초가 포인트'],
 security:['아무 일도 안 일어나는 게 이 광고의 반전이에요','현관 CCTV 앞에서 혼자 춤추다 들키는 B급 엔딩','밤길을 지켜 주는 든든함을 눈빛으로'],
 study:['책상 앞 집중하는 아이 옆 보호자 역할이에요','공부 브이로그처럼 차분하게, 그런데 웃기게','틀린 문제 앞에서 같이 웃어 주는 장면이 핵심'],
 telco:['데이터 무제한으로 연말 영상 통화 릴레이','엘리베이터 안에서도 끊기지 않는 대화를 연기해요','가족 요금제 광고, 할머니와 랩 배틀 장면 있어요'],
 travel:['연말 즉흥 여행, 짐 싸는 30초가 클라이맥스','공항 출국장에서 설렘을 표정 하나로','숙소 문 열자마자 탄성 지르는 원테이크'],
 glasses:['안경 벗고 쓰는 순간 캐릭터가 바뀌어야 해요','김 서린 안경을 닦는 겨울 장면 하나','"잘 보인다"는 기쁨을 진지하게, 그런데 웃기게'],
 outdoor:['한겨울 산 정상, 바람 맞는 장면은 진짜로 찍어요','캠핑 의자에 앉아 불멍만 하면 되는 광고','패딩 지퍼 올리는 소리로 시작하는 숏폼'],
 sneakers:['걸음 하나로 성격을 보여 줘야 해요','새 신발 신고 물웅덩이 피하는 필사적인 15초','러닝 크루와 함께 뛰는 크리에이터 느낌 광고'],
 suit:['넥타이 매는 5초에 첫 출근의 떨림을','연말 시상식 레드카펫 같은 걸음걸이가 필요해요','정장 입고 진지하게 망가지는 B급 반전 엔딩'],
 watch:['손목만 나오는 광고라 손 연기가 전부예요','초침 소리에 맞춰 숨 고르는 장면','새해 카운트다운 0초에 시계를 보는 엔딩']};
const cfdBrief=d=>{const a=CFD_BRIEF_CAT[d.cat]||CFD_BRIEF[d.grp]||CFD_BRIEF['생활'];let h=Math.floor(Date.now()/864e5);for(const ch of d.cat+d.a.id+d.b.id)h=(h*31+ch.charCodeAt(0))|0;return a[Math.abs(h)%a.length]};
const cfdPh=n=>String((typeof c2Ph==='function'?c2Ph(n):'')||IMG['p:'+n]||'').replace(/\/t\/p\/(?:w\d+|h\d+|original)\//,'/t/p/h632/');
const cfdNm=n=>String(typeof dispName==='function'?dispName(n):n).replace(/\s*\(.*\)$/,'');
async function cfdFill(){if(CFDU.busy)return;CFDU.busy=true;try{const xs=await rpc('cf_duel_next',{dev:CFD,n:8})||[];
  const seen=new Set(CFDU.q.map(d=>d.cat+d.a.id+d.b.id));for(const d of xs){const k=d.cat+d.a.id+d.b.id;if(!seen.has(k)){CFDU.q.push(d);seen.add(k)}}
  try{await loadNames(CFDU.q.slice(0,6).flatMap(d=>[d.a.name,d.b.name]))}catch(e){}}catch(e){}finally{CFDU.busy=false}}
function cfdCard(side,p,d,r){const u=cfdPh(p.name),pct=r?(side==='a'?r.a_pct:r.b_pct):null,mine=r&&r.pick===p.id;
 return `<button class="cfd-c${mine?' on':''}${r?' res':''}" data-cfd="pick" data-id="${+p.id}" aria-pressed="${!!mine}" aria-label="${esc(cfdNm(p.name))} 고르기">
  <span class="cfd-ph">${u?`<img src="${esc(u)}" alt="" decoding="async">`:`<em>${esc((p.name||'?')[0])}</em>`}${r?`<span class="cfd-pc"><b class="num">${pct}%</b>${mine?'<small>내 선택</small>':''}</span>`:''}</span>
  <b class="cfd-nm">${esc(cfdNm(p.name))}</b></button>`}
function cfdHTML(){const d=CFDU.cur;
 const head=`${CF_TAPE}<div class="cfd-hd"><h2>CF 캐스팅</h2><p>이 광고 모델, 누가 더 찰떡일까요?</p></div>`;
 if(!d)return head+`<p class="dl cfd-e">${CFDU.busy?'다음 광고를 준비하는 중이에요':'지금 준비된 광고가 없어요. 잠시 후 다시 와 주세요'}</p>`;
 const r=CFDU.res;
 const rank=r?((r.rank||[]).length?`<div class="cfd-rk"><h4>${esc(d.cat_label)} CF 캐스팅 순위</h4><ol>${r.rank.map((x,i)=>`<li><span class="num">${i+1}</span>${cfdPh(x.name)?`<img class="cfd-rkph" src="${esc(cfdPh(x.name).replace('/h632/','/w342/'))}" alt="">`:''}<a href="#a/${encodeURIComponent(x.name)}~${+x.id}">${esc(cfdNm(x.name))}</a><b class="num">${x.pct}%</b><small>${fmt(x.n)}번 대결</small></li>`).join('')}</ol></div>`:`<p class="cfd-rk0">${esc(d.cat_label)} 순위는 대결이 조금 더 쌓이면 보여요</p>`):'';
 const win=r?(r.a_pct===r.b_pct?'반반으로 갈렸어요':`${fmt(r.n)}명 중 ${Math.max(r.a_pct,r.b_pct)}%가 ${esc(cfdNm((r.a_pct>r.b_pct?d.a:d.b).name))}`):'';
 return `${head}<article class="cfd">
  <div class="cfd-brief"><small>광고주 브리프 ${CFDU.n+1}</small><h3>${esc(d.cat_label)} 광고</h3><p>${esc(cfdBrief(d))}</p></div>
  <div class="cfd-pair">${cfdCard('a',d.a,d,r)}<i class="cfd-vs" aria-hidden="true">VS</i>${cfdCard('b',d.b,d,r)}</div>
  ${r?`<p class="cfd-win">${win}</p>${rank}
   <div class="cfd-btn"><a class="b sm" data-cf-jump="p:${+r.pick}" href="${esc(cfHref('p:'+(+r.pick),(r.pick===d.a.id?d.a:d.b).name))}">${esc(cfdNm((r.pick===d.a.id?d.a:d.b).name))} 상상 CF 보기</a><button class="b sm buy" data-cfd="next">다음 광고</button></div>`
   :`<button class="cfd-skip" data-cfd="next">둘 다 별로, 다음 광고</button>`}</article>`}
function cfdPaint(){const box=$('#cfDuel');if(box)box.innerHTML=cfdHTML()}
async function cfdNext(){CFDU.res=null;CFDU.cur=CFDU.q.shift()||null;if(CFDU.q.length<3)cfdFill().then(()=>{if(!CFDU.cur){CFDU.cur=CFDU.q.shift()||null;cfdPaint()}});cfdPaint()}
async function cfdOpen(){if(!CFDU.cur){if(!CFDU.q.length){cfdPaint();await cfdFill()}await cfdNext()}else cfdPaint()}
/* VS 한판 세 번째 모드: 탭과 화면 */
(function(){const s=$('#vsSeg');if(s&&!s.querySelector('[data-m="cf"]'))s.insertAdjacentHTML('beforeend','<a href="#cf" data-m="cf"><b>CF 캐스팅</b><small>광고 모델 누가 찰떡</small></a>');
 if(s&&!$('#cfDuel')){const b=document.createElement('section');b.id='cfDuel';b.className='cfdu';b.setAttribute('aria-label','CF 캐스팅 대결');s.parentNode.insertBefore(b,s.nextSibling)}})();
(function(){const f=navSpecial;navSpecial=function(h){if(h==='cf'){VIEWX=null;showDeck(false);showHome(false);VIEWX='cf';renderTabbar();scrollTo({top:0});cfdOpen();track('cf_duel_view');return}return f(h)}})();
(function(){const f=navItems;navItems=function(){const r=f.apply(this,arguments);if(curView()==='cf'){const v=r.find(x=>x[0]==='#vs');if(v)v[3]=true}return r}})();
document.addEventListener('click',async e=>{const t=e.target.closest('[data-cfd]');if(!t||!t.closest('#cfDuel'))return;e.preventDefault();const d=CFDU.cur;
 if(t.dataset.cfd==='next'){CFDU.n++;track('cf_duel_next',{m:{voted:!!CFDU.res}});cfdNext();scrollTo({top:0,behavior:'smooth'});return}
 if(t.dataset.cfd==='pick'&&d){if(CFDU.vbusy)return;CFDU.vbusy=true;const pick=+t.dataset.id;
  try{const r=await rpc('cf_duel_vote',{cat:d.cat,a:d.a.id,b:d.b.id,pick,dev:CFD});if(CFDU.cur!==d)return;CFDU.res={...r,pick};track('cf_duel_vote',{m:{cat:d.cat,pick}});cfdPaint()}catch(x){toast(errMsg(x))}finally{CFDU.vbusy=false}}});
