/* ===== 1단계 기준선(12/1, 플랫폼 설계 리뷰) =====
   1) 도감 탭(작품, 배우, 배역)은 탐색만. 표는 VS 한판의 '배역 투표'에서만 받음. 도감에서 후보를 누르면 그 배역 카드로 이동
   2) 하단 7칸: 홈, 작품, 배우, 배역, VS 한판, 촉, 나. VS 한판 안에 배역 투표(공식 결과)와 1:1 대결
   3) 배역 탭: 캐릭터 유형 16, 서사 10, 세계 10 태그로 지금 열린 배역 둘러보기
   4) 포인트(촉에 거는 화폐), 명성(등급 점수), 안목(촉 적중률) 한 화면 설명 */
const S1IC={mask:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5c3 1.3 5.7 1.3 8 0 2.3 1.3 5 1.3 8 0v6c0 4.4-3.6 8-8 8s-8-3.6-8-8z"/><path d="M8.5 10.5h1.5M14 10.5h1.5M9 14.5c1.8 1.4 4.2 1.4 6 0"/></svg>'};
WMODE='explore';try{localStorage.setItem('wMode','explore')}catch(e){}
navItems=function(){const v=curView(),me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me',myPage=v==='page'&&PAGE&&((PAGE.kind==='u'&&PROF&&PAGE.nick===PROF.nickname)||PAGE.kind==='me');
 const unread=(typeof NOTICES!=='undefined'&&NOTICES?NOTICES.filter(x=>!x.read).length:0),aPage=v==='page'&&PAGE&&PAGE.kind==='a';
 return [['#','홈',IC.home,v==='hub'||v==='rank'],['#explore','작품',HIC.film,v==='explore'||v==='topic'],['#actors','배우',HIC.star,v==='actors'||aPage],['#types','배역',S1IC.mask,v==='types'],['#vs','VS 한판',IC.vs,v==='vs'||v==='deck'],['#pm','촉',HIC.chok,v==='pm'],[me,USER?(PROF?'나':'닉네임'):'로그인',IC.user,myPage,unread]]};

/* VS 한판 안의 두 모드 */
(function(){const d=$('#deck');if(!d)return;const s=document.createElement('nav');s.id='vsSeg';s.className='vsseg';s.setAttribute('aria-label','VS 한판 모드');
 s.innerHTML=`<a href="#cast" data-m="deck"><b>배역 투표</b><small>공식 결과와 내 팀에 반영</small></a><a href="#vs" data-m="vs"><b>1:1 대결</b><small>둘 중 내 취향 찾기</small></a>`;
 d.parentNode.insertBefore(s,d);const r=document.createElement('section');r.id='rcHub';r.className='rchub';r.setAttribute('aria-label','배역 도감');d.parentNode.insertBefore(r,s)})();
(function(){const f=renderTabbar;renderTabbar=function(){f.apply(this,arguments);const v=curView();document.querySelectorAll('#vsSeg a').forEach(a=>{const on=a.dataset.m===v;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}})();
(function(){const f=navSpecial;navSpecial=function(h){
 if(h==='types'){VIEWX=null;showDeck(false);showHome(false);VIEWX='types';renderTabbar();scrollTo({top:0});rcRender();track('types_view');return}
 if(h==='explore'||h==='search'){f(h);setW('explore');return}
 f(h);if(h==='cast')setW('explore')}})();

/* ---------- 도감에서 VS 한판 배역 카드로 ---------- */
let DECK_PRE=null,S1_BUSY=false;
const s1Open=t=>t&&!t.closed_at&&(!t.opens_at||new Date(t.opens_at)<=Date.now())&&(!t.closes_at||new Date(t.closes_at)>Date.now());
const s1Deckable=r=>r&&!isSync(r)&&!isOpt(r)&&r.slot&&(r.stage==='dream'||r.stage==='rumor');
async function goDeck(tid,rid,cid,from){if(S1_BUSY||!tid)return;S1_BUSY=true;
 try{const empty=!DECK.length;
  const t=((await rpc('vote_deck',{lim:1,want:tid}))||[])[0];
  if(!t||t.id!==tid){toast('이 작품은 지금 투표를 받지 않아요');return}
  if(!t.poster&&!t.vposter&&typeof c2GenPoster==='function'){const tt=(TOPICS||[]).find(x=>x.id===t.id)||t;t.vposter=t.poster=c2GenPoster(tt)}
  const i=DECK.findIndex(d=>d.id===tid);if(i>=0)DECK[i]=t;else DECK.unshift(t);DI=DECK.findIndex(d=>d.id===tid);
  const ri=rid?t.roles.findIndex(x=>x.id===rid):-1;DR=ri>=0?ri:firstOpenRole(t);if(DR>=t.roles.length)DR=0;
  const rr=t.roles[DR];DECK_PRE=rid&&cid?{rid,cid}:null;
  if(DECK_PRE&&rr&&rr.id===rid&&!hcCands(rr).some(c=>c.id===cid)){DECK_PRE=null;setTimeout(()=>toast('그 후보는 이번 투표 세트에 없어서 지금 후보들로 열었어요'),400)}
  track('deck_go',{t:tid,r:rid||null,m:{from:from||''}});
  if(location.hash==='#cast'){navSpecial('cast');renderTabbar()}else hashGo('cast');
  loadNames(t.roles.flatMap(r=>[...(r.orig?[r.orig]:[]),...r.cands.map(c=>c.name)])).then(()=>{if(DECKV)renderDeck()}).catch(()=>{});
  /* 덱이 비어 있었으면 나머지 판은 뒤에서 채우고, 고른 판과 배역 위치는 유지 */
  if(empty){const keepR=DR;loadDeck().then(()=>{let j=DECK.findIndex(d=>d.id===tid);if(j<0){DECK.unshift(t);j=0}DI=j;DR=keepR;if(DECKV)renderDeck()}).catch(()=>{})}}
 catch(e){toast('카드를 여는 중에 문제가 생겼어요')}finally{S1_BUSY=false;if(!DECK.length&&!(typeof FS!=='undefined'&&FS.on))loadDeck()}}
(function(){const f=renderDeckC;renderDeckC=function(box,t,r){if(DECK_PRE&&r&&r.id===DECK_PRE.rid){const i=hcCands(r).findIndex(c=>c.id===DECK_PRE.cid);if(i>=0){HC.key=t.id+'|'+r.id;HC.sel=i;HC.confirm=false;HC.voted=false}DECK_PRE=null}return f.apply(this,arguments)}})();
/* 작품 상세와 배우 페이지의 투표 버튼을 가로챔(window 단계라 기존 처리보다 먼저) */
window.addEventListener('click',e=>{const b=e.target.closest('[data-act="c2pick"],[data-act="avote"],[data-act="s1go"]');if(!b)return;const a=b.dataset.act;
 if(a==='s1go'){e.preventDefault();e.stopPropagation();goDeck(b.dataset.tid,+b.dataset.rid||null,+b.dataset.cid||null,b.dataset.from||'');return}
 if(a==='c2pick'){const rid=+b.dataset.rid,r=D&&D.roles.find(x=>x.id===rid);if(!s1Deckable(r)||!s1Open(topic()))return;e.preventDefault();e.stopPropagation();goDeck(SEL,rid,+b.dataset.cid,'topic');return}
 if(a==='avote'){const l=b.closest('.race')&&b.closest('.race').querySelector('a[href^="#"]'),tid=l?decodeURIComponent(l.getAttribute('href').slice(1)):'';if(!tid)return;e.preventDefault();e.stopPropagation();goDeck(tid,+b.dataset.rid,+b.dataset.cid,'actor')}},true);
/* 작품 상세: 배역 보드 위에 안내와 '이 작품으로 한판' */
(function(){const f=renderRoles;renderRoles=function(){f.apply(this,arguments);const box=$('#roles'),t=topic();if(!box||!D||!t)return;
 const ok=s1Open(t)&&D.roles.some(s1Deckable);if(!ok)return;const r=D.roles[SROLE],rid=s1Deckable(r)?r.id:'';
 const el=document.createElement('div');el.className='s1cta';el.innerHTML=`<p><b>표는 VS 한판에서 모아 받아요</b><span>후보를 누르면 그 배역 카드로 바로 가요</span></p><button class="b sm buy" data-act="s1go" data-tid="${esc(t.id)}" data-rid="${rid}" data-from="topic">이 작품으로 한판</button>`;box.insertBefore(el,box.firstChild)}})();
/* 배우 페이지: 버튼 이름을 'VS 한판에서 한 표'로 */
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);document.querySelectorAll('#page [data-act="avote"]').forEach(b=>{b.textContent='VS 한판에서 한 표'});return r}})();

/* ---------- 배역 탭 ---------- */
const RTAG={A:['캐릭터 유형',[['genius','천재형'],['fatal','치명적 매력'],['sweet','다정한 순정파'],['cold','차가운 완벽주의자'],['warrior','강철 멘탈 전사'],['prank','능청스러운 장난꾼'],['charisma','냉혹한 카리스마'],['pure','순수 무해형'],['wounded','상처 입은 영혼'],['ambition','야망가'],['villain','섬뜩한 악역'],['noble','기품 있는 상류층'],['quirky','엉뚱 발랄'],['loner','고독한 이방인'],['underdog','밑바닥에서 정상으로'],['helper','헌신적인 조력자']]],
 B:['서사',[['revenge','복수극 주인공'],['reborn','회귀 환생 빙의'],['awaken','버림받은 뒤 각성'],['contract','계약 관계'],['triangle','삼각관계의 축'],['firstlove','첫사랑'],['secret','숨겨진 정체'],['rival','라이벌'],['mentor','멘토'],['mastermind','흑막']]],
 C:['세계',[['chaebol','재벌'],['royal','왕실과 귀족'],['fantasy','무협 판타지 헌터'],['medical','의료'],['law','법조'],['police','형사와 수사'],['idol','아이돌과 연예계'],['school','학교와 청춘'],['military','군인'],['office','직장']]]};
const RC={tag:null,data:{},busy:false};
async function rcLoad(tag){const k=tag||'';if(RC.data[k]||RC.busy)return;RC.busy=true;
 try{const d=await rpc('role_catalog',{tag:tag||null})||{roles:[],counts:{}};RC.data[k]=d;await loadNames((d.roles||[]).map(r=>r.top&&r.top.name).filter(Boolean)).catch(()=>{})}catch(e){RC.data[k]={roles:[],counts:{},err:1}}
 RC.busy=false;if(curView()==='types')rcRender()}
function rcLeft(t){if(!t)return '';const d=Math.ceil((new Date(t)-Date.now())/864e5);return d<=0?'오늘 마감':`D-${d}`}
function rcCard(r){const u=r.poster||'',nm=chS(r.ch||''),top=r.top&&r.top.name&&+r.top.v>=LOWN?r.top:null,dk=r.stage==='dream'||r.stage==='rumor';
 return `<article class="rc-c"><a class="rc-p" href="#${esc(r.tid)}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc((r.title||'?')[0])}</span></a>
 <div class="rc-b"><a class="rc-t" href="#${esc(r.tid)}"><small>${esc(r.title)}</small><b>${esc(nm)} 역</b></a>${r.descr?`<p>${esc(r.descr)}</p>`:''}
 ${(r.tags||[]).length?`<div class="rc-tg">${r.tags.map(g=>`<button data-act="rctag" data-t="${esc(g.id)}" class="${RC.tag===g.id?'on':''}">${esc(g.l)}</button>`).join('')}</div>`:''}
 <div class="rc-m">${top?`<span class="rc-top">${vsFace(top.name)}<span><small>지금 1위</small><b>${esc(dnS(top.name))}</b></span></span>`:(dk?`<span class="rc-top z"><span><small>후보 ${fmt(r.cands||0)}명</small><b>${r.top&&r.top.name?'표가 모이는 중':'첫 캐스팅을 남겨 보세요'}</b></span></span>`:`<span class="rc-top z"><span><small>캐스팅 확정</small><b>실제 배우와 얼마나 맞나</b></span></span>`)}
 ${dk?`<button class="b sm buy" data-act="s1go" data-tid="${esc(r.tid)}" data-rid="${+r.id}" data-from="types">${r.mine?'내 표 보기':'이 배역으로 한판'}</button>`:`<a class="b sm" href="#${esc(r.tid)}">싱크로율 매기기</a>`}</div>
 <small class="rc-d">${r.closes_at?rcLeft(r.closes_at):''}${dk?`${r.closes_at?', ':''}후보 ${fmt(r.cands||0)}명`:''}</small></div></article>`}
function rcRender(){const box=$('#rcHub');if(!box)return;const all=RC.data['']||null,cur=RC.data[RC.tag||'']||null,cnt=(all&&all.counts)||{};
 const chips=['A','B','C'].map(g=>{const [lab,list]=RTAG[g],l=list.filter(([id])=>cnt[id]>0);if(!l.length)return '';
  return `<div class="rc-row"><b>${lab}</b><div>${l.map(([id,nm])=>`<button data-act="rctag" data-t="${id}" class="${RC.tag===id?'on':''}" aria-pressed="${RC.tag===id}">${nm}<small>${cnt[id]}</small></button>`).join('')}</div></div>`}).join('');
 const lab=RC.tag?(Object.values(RTAG).flatMap(x=>x[1]).find(x=>x[0]===RC.tag)||[])[1]:'';
 box.innerHTML=`<div class="ac-hd"><h2>배역</h2><p>지금 투표가 열린 배역을 유형으로 둘러봐요. 마음에 드는 배역은 <b>이 배역으로 한판</b>에서 바로 고를 수 있어요</p></div>
 <div class="rc-f">${chips||(all?'':'<p class="hb-e">유형을 불러오는 중</p>')}</div>
 ${RC.tag?`<div class="rc-on"><span>${esc(lab||'')} 배역</span><button data-act="rctag" data-t="">전체 보기</button></div>`:''}
 <div class="rc-list">${cur?((cur.roles||[]).map(rcCard).join('')||'<p class="hb-e">이 유형으로 열린 배역이 지금은 없어요</p>'):'<p class="hb-e">배역을 불러오는 중</p>'}</div>`;
 if(!all)rcLoad(null);if(RC.tag&&!cur)rcLoad(RC.tag)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rctag"]');if(!b)return;e.preventDefault();const t=b.dataset.t||null;RC.tag=RC.tag===t?null:t;track('types_tag',{m:{t:RC.tag||''}});
 if(curView()!=='types'){hashGo('types');return}rcRender();const f=$('#rcHub .rc-on')||$('#rcHub .rc-list');if(f&&RC.tag)f.scrollIntoView({behavior:'smooth',block:'start'})});

/* ---------- 포인트, 명성, 안목 ---------- */
let EYE=null,EYE_LD=false;
// 12/12: 불러오는 중에 다시 부르면 같은 약속을 기다림(예전엔 null을 바로 돌려줘 renderRank2가 마이크로태스크로 끝없이 돌며 화면이 멈췄음)
let EYE_P=null;async function eyeLoad(force){if(EYE_P)return EYE_P;if(EYE&&!force)return EYE;EYE_LD=true;EYE_P=(async()=>{try{EYE=await rpc('eye_board',{lim:20})||{board:[]}}catch(e){EYE=EYE||{board:[]}}EYE_LD=false;EYE_P=null;return EYE})();return EYE_P}
renderRank=function(){const b=$('#rank');if(!b)return;if(!EYE){b.innerHTML='<p class="empty3">불러오는 중</p>';if(fqOn()){fqRun('rank',()=>renderRank());return}eyeLoad().then(()=>renderRank());return}
 const L=EYE.board||[];
 b.innerHTML=(L.length?`<div class="c2rk">${L.map(r=>`<a class="c2rr${!r.priv&&PROF&&r.nickname===PROF.nickname?' me':''}"${r.priv?'':` href="#u/${encodeURIComponent(r.nickname)}"`}><span class="n">${r.rank}</span><span class="av ini">${esc(String(r.nickname).slice(0,1))}</span><span class="nm"><b>${esc(r.nickname)}</b><small>촉 ${fmt(r.n)}개 중 ${fmt(r.hits)}개 적중</small></span><span class="v">${r.rate}<small>%</small></span></a>`).join('')}</div>`:'<p class="empty3">촉 예측이 정산되면 적중률 순위가 생겨요.</p>')
  +`<button class="s1q" data-act="s1pts">포인트, 명성, 안목은 어떻게 달라요?</button>`};
const PTS_INFO=[['포인트','촉에 거는 화폐','투표, VS 연속 보너스, 이야기, 받은 공감, 촉 적중으로 쌓여요. 촉 예측, 심화 분석, AI 포스터에 써요. 충전하거나 현금, 상품으로 바꿀 수 없어요.'],
 ['명성','회원 등급을 올리는 기여 점수','캐스트버스에 기여한 만큼만 쌓이고 줄지 않아요. 촉에서 딴 포인트는 명성에 들어가지 않아요. 등급이 오르면 두 표, 판 제안, 후보 한도 같은 권한이 열려요.'],
 ['안목','촉을 맞히는 실력','정산된 촉 예측 중 맞힌 비율로 안목 랭킹을 매겨요. 예측이 적을 때 한두 번의 적중으로 1위가 되지 않게 보정해요. 포인트를 많이 모아도 안목 순위는 살 수 없어요.']];
function s1Pts(){let el=$('#s1Sheet');if(!el){el=document.createElement('div');el.id='s1Sheet';el.className='s1sh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','포인트, 명성, 안목');document.body.appendChild(el)}
 const me=EYE&&EYE.me,p=PROF;
 el.innerHTML=`<div class="s1sh-in"><header><h3>포인트, 명성, 안목</h3><button data-act="s1x" aria-label="닫기">닫기</button></header>
 ${PTS_INFO.map(([k,s,b],i)=>`<section><div><b>${k}</b><small>${s}</small></div>${p?`<span class="v">${i===0?fmt(p.points)+'P':i===1?fmt(fm(p)):(me&&me.n?me.rate+'%':'기록 없음')}</span>`:''}<p>${b}</p></section>`).join('')}
 <a class="b" href="#pm" data-act="s1x">촉으로 안목 쌓기</a></div>`;
 el.classList.add('on');track('pts_info');if(p&&!EYE)eyeLoad().then(()=>{if(el.classList.contains('on'))s1Pts()})}
function s1PtsClose(){const el=$('#s1Sheet');if(el)el.classList.remove('on')}
document.addEventListener('click',e=>{if(e.target.closest('[data-act="s1pts"]')){e.preventDefault();s1Pts();return}if(e.target.closest('[data-act="s1x"]')||e.target.id==='s1Sheet')s1PtsClose()});
addEventListener('hashchange',s1PtsClose);addEventListener('keydown',e=>{if(e.key==='Escape')s1PtsClose()});
/* 촉 머리말에 설명 링크 */
vsTabsHTML=function(){return VSMODE==='pm'?`<div class="chok-hd"><h2>촉</h2><p>모두의 선택과 화제의 결과를 먼저 맞히면 포인트를 받고, 맞힌 비율이 안목이 돼요</p><button class="s1q" data-act="s1pts">포인트, 명성, 안목은 어떻게 달라요?</button></div>`:''};
/* 나 페이지: 명성 막대 아래에 안목 한 줄, 배역 결과 적중 타일 이름 구분 */
(function(){const f=renderUser;renderUser=function(d){f.apply(this,arguments);try{const pg=document.querySelector('.pg.user');if(!pg)return;
 pg.querySelectorAll('.c2me .st small').forEach(s=>{if(s.textContent==='적중률')s.textContent='발표 적중'});
 const pts=pg.querySelector('.c2me .pts');if(!pts||!d||!d.me)return;const put=()=>{if(pts.querySelector('.s1eye'))pts.querySelector('.s1eye').remove();const m=EYE&&EYE.me;const el=document.createElement('div');el.className='s1eye';
  el.innerHTML=`<span><b>안목</b> ${m&&m.n?`촉 ${fmt(m.n)}개 중 ${fmt(m.hits)}개 적중, ${m.rate}%${m.rank?`, ${fmt(m.rank)}위`:''}`:'정산된 촉이 아직 없어요'}</span><button class="s1q" data-act="s1pts">점수 설명</button>`;pts.appendChild(el)};
 put();eyeLoad(true).then(put)}catch(e){console.error(e)}}})();
