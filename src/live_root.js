/* ===== 12/20 시안 21: 모든 첫 화면을 배우 페이지 문법으로 + 길 잃지 않는 규칙 (David 승인) =====
   1) 캐스팅 탭, 탐색 탭 첫 화면(#rtRoot): 큰 그림 + 이름 + 지금 한 줄 + 네 칸. 하단 탭(캐스팅, 탐색)을 누르면 언제나 이 화면.
      칸을 누르면 그 화면(덱, VS, 촉, 리그 / 작품, 배우, 배역, 찾기). 처음 온 사람의 첫 리포트 한 길(op-lock, fst-play) 동안은 쓰지 않음
   2) 판 페이지: 첫 화면은 포스터 머리 + 지금 한 줄 + 네 칸(배역 투표, 결과, 이야기, 작품 정보). 칸을 누르면 머리는 접히고 탭 줄
   3) 작품 상세 시트: 첫 화면은 머리 + 네 칸(출연진, 평점, 소개, 이 작품 판). 칸을 누르면 그 칸만, 위 탭 줄
   4) 경로 칩(#cvBack): "‹ 탐색 › 도깨비"처럼 지나온 길(최대 3칸). 어느 칸이든 누르면 그 단계로. 쌓인 길이 없으면 그 탭 첫 화면으로
   되돌리기: RT_ON=false */
const RT_ON=true;
const RT={k:null,keepAt:0,tk:0,tkI:0,tp:{tid:null,panel:false},wk:{panel:null}};
const RT_IC={vote:'<path d="M4 7h16v12H4z"/><path d="M8 7V4h8v3M9 13l2 2 4-4"/>',vs:'<path d="M4 4l7 16M20 4l-7 16M8 12h8"/>',pm:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
 lg:'<path d="M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.3 9.2l6.1-.6z"/>',work:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6"/>',actor:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
 role:'<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
 find:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',res:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',talk:'<path d="M4 5h16v11H9l-5 4z"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
 cast:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.6-3.5 3-5.5 6-5.5s5.4 2 6 5.5M15 14.5c2.6 0 4.6 1.8 5 5"/>',star:'<path d="M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.3 9.2l6.1-.6z"/>',about:'<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>'};
const rtIc=k=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RT_IC[k]||''}</svg>`;
function rtTiles(T){return `<div class="rt-tiles">${T.map(x=>`<button type="button" class="rt-t${x.on?' on':''}" data-act="${x.act}" data-k="${esc(x.k)}"><span class="rt-tt">${rtIc(x.ic)}<b>${esc(x.t)}</b></span><span class="rt-tl"><span>${esc(x.a||'')}</span><small>${esc(x.b||'')}</small></span></button>`).join('')}</div>`}
function rtLocked(){const b=document.body;return b.classList.contains('op-lock')||b.classList.contains('fst-play')||!!document.querySelector('#gate,#onb,#fstov,#dna,#fstBr')}
/* 12/22 David "너무 저품질": 큰 사진은 화면이 실제로 쓰는 픽셀만큼 큰 것을 받음. 휴대폰은 w780(배율은 2까지만 셈), 확대된 PC와 태블릿은 w1280 */
function rtBig(){const w=Math.min(innerWidth,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--appw'))||393);return w*(+document.documentElement.dataset.k||1)*Math.min(2,window.devicePixelRatio||1)>900?'w1280':'w780'}
function rtImg(u,w){u=String(u||'');return u.replace(/\/t\/p\/(?:w(?:92|154|185|342|500|780)|original)\//,'/t/p/'+(w||rtBig())+'/')}
function rtTop(){return (typeof TOPICS!=='undefined'&&TOPICS||[]).filter(t=>typeof hubOpen==='function'?hubOpen(t):true)}
function rtTopicOf(id){return (typeof TOPICS!=='undefined'&&TOPICS||[]).find(t=>t.id===id)}
/* ---------- 캐스팅 탭, 탐색 탭 첫 화면 ---------- */
function rtCastData(){const dk=typeof DECK!=='undefined'&&DECK||[];let t=(typeof curTopic==='function'&&curTopic())||dk[0];const T=t&&rtTopicOf(t.id)||t;
 const roles=t&&t.roles||[],left=roles.filter(r=>!r.mine).length,ver=T&&typeof verLabel==='function'?verLabel(T.cat):'';
 const bg=T?rtImg((typeof hubPoster==='function'&&hubPoster(T))||(typeof tBack==='function'&&tBack(T))):''/* 12/21 David: 가로 배경을 세로 칸에 넣으면 사람이 잘려서 세로 포스터 먼저 */;
 const lines=[];if(t){lines.push(`《${T.title}》 ${ver}, 배역 ${roles.length}개 중 ${left}개 남음`)}
 const soon=rtTop().filter(x=>x.closes_at&&new Date(x.closes_at)-Date.now()<3*864e5&&new Date(x.closes_at)>Date.now()).slice(0,2);soon.forEach(x=>lines.push(`《${x.title}》 마감까지 ${Math.max(1,Math.ceil((new Date(x.closes_at)-Date.now())/864e5))}일`));
 (RT.news||[]).slice(0,3).forEach(n=>lines.push(n.title));
 const dl=dk.reduce((a,x)=>a+(x.roles||[]).filter(r=>!r.mine).length,0);
 return {small:'오늘의 판',name:T?T.title:'캐스팅',sub:T?[ver,left?`배역 ${left}개 남음`:'모두 골랐어요'].filter(Boolean).join(', '):'열린 판을 불러오는 중',bg,lines,
  tiles:[{k:'cast',t:'배역 투표',ic:'vote',act:'rt-go',a:dl?`이어서 ${dl}배역 남음`:'배역 카드 고르기',b:'한 배역씩 캐스팅',on:true},{k:'vs',t:'VS 한판',ic:'vs',act:'rt-go',a:'둘 중 한 명',b:'배역, 커플, CF 대결'},
   {k:'pm',t:'촉',ic:'pm',act:'rt-go',a:RT.pmN?`열린 촉 ${RT.pmN}개`:'결과 예측',b:'맞히면 포인트'},{k:'league',t:'리그',ic:'lg',act:'rt-go',a:'다섯 배우 모시기',b:'우리 팀 점수와 순위'}]}}
/* 12/21 David 승인(시안 24-1): 오늘의 도감(배역, 배우, 작품이 날마다 번갈아)과 네 칸. 투표, 마감, 순위는 적지 않음 */
function rtExpData(){const M=ARC.meta,d=ARC.today,m=ARC.mine,lines=[];let o={small:'오늘의 도감',name:'아카이브',sub:'배우, 작품, 배역을 펼쳐 보는 곳',bg:'',tid:''};
 if(d&&d.kind==='role'){const og=(d.o||'').trim();o={small:'오늘의 도감, 배역',name:chS(d.ch),sub:[d.sum,`《${d.t}》`].filter(Boolean).join('. '),bg:rtImg((og&&arcFace(og,d.img))||arcPo(d.po)),tid:'role/'+d.id,tags:d.tags}}
 if(d&&d.kind==='actor')o={small:d.bd?'오늘의 도감, 오늘 생일인 배우':'오늘의 도감, 배우',name:dnS(d.n),sub:(d.w||[]).map(x=>`《${x}》`).join(', '),bg:rtImg(arcFace(d.n,d.p)),tid:`a/${d.n}~${d.id}`};
 if(d&&d.kind==='work')o={small:'오늘의 도감, 작품',name:d.t,sub:[d.y?d.y+'년':'',...(d.g||[]).filter(x=>!/[A-Za-z&]/.test(x))].filter(Boolean).join(', '),bg:rtImg(arcPo(d.p)),wk:d.k};
 (RT.ott||[]).slice(0,3).forEach(x=>lines.push(`넷플릭스 이번 주 ${x.rank}위 《${x.title_ko||x.title}》`));if(!lines.length)lines.push('연도, 첫 글자, 배역의 결로 찾아보세요');
 return {...o,lines,tiles:[{k:'explore',t:'작품 도감',ic:'work',act:'rt-go',a:M?`${fmt(M.works)}편`:'작품 찾기',b:'연도와 장르로 펼쳐 보기'},{k:'actors',t:typeof adxOn!=='undefined'&&adxOn?'배우 지도':'배우 도감',ic:'actor',act:'rt-go',a:M?`${fmt(M.people)}명`:'배우 찾기',b:typeof adxOn!=='undefined'&&adxOn?'함께한 작품으로 잇기':'이름과 대표작'},
  {k:'types',t:'배역 도감',ic:'role',act:'rt-go',a:M?`${fmt(M.roles)}개`:'배역 찾기',b:'16가지 결로 나눠 보기'},{k:'mydex',t:'내 도감',ic:'about',act:'rt-go',a:m&&(m.pn||m.wn)?`배우 ${m.pn}명, 작품 ${m.wn}편`:m?'아직 비어 있어요':'내 기록 보기',b:'내가 만난 배우와 작품'}]}}
function rtRootHTML(D,k){return `${k==='exp'?arcSearch():''}<div class="rt-bg"${D.bg?` style="background-image:url('${String(D.bg).replace(/'/g,'%27')}')"`:''}></div><i class="rt-fade" aria-hidden="true"></i>
 <div class="rt-in"><div class="rt-hd"${k==='exp'&&(D.tid||D.wk)?` data-act="rt-open" data-tid="${esc(D.tid||'')}" data-wk="${esc(D.wk||'')}"`:k==='cast'?' data-act="rt-go" data-k="cast"':''}><small>${esc(D.small)}</small><h2>${esc(D.name)}</h2><p>${esc(D.sub)}</p>${D.tags&&D.tags.length?`<div class="arc-tg">${D.tags.slice(0,3).map(t=>`<em>${esc(t)}</em>`).join('')}</div>`:''}</div>
 <div class="rt-tk" aria-live="off"><em>지금</em><span class="rt-tki">${esc(D.lines[0]||'')}</span></div>${rtTiles(D.tiles)}</div>`}
function rtShow(k,why){if(!RT_ON||rtLocked())return false;if(k==='cast'&&typeof c4Show==='function'&&C4_ON)return c4Show(why);let el=document.getElementById('rtRoot');if(!el){document.body.insertAdjacentHTML('beforeend','<section id="rtRoot" aria-label="첫 화면"></section>');el=document.getElementById('rtRoot')}
 if(k==='exp'&&typeof arcHide==='function')arcHide();el.className='';el.setAttribute('aria-label',k==='exp'?'아카이브 첫 화면':'캐스팅 첫 화면');const D=k==='exp'?rtExpData():rtCastData();el.innerHTML=rtRootHTML(D,k);el.dataset.k=k;el._lines=D.lines;RT.k=k;RT.tkI=0;document.documentElement.classList.add('rt-on');document.body.classList.add('rt-on');
 clearInterval(RT.tk);RT.tk=setInterval(rtTick,3600);try{track('root_view',{m:{k,why:why||''}})}catch(e){}rtFill(k);return true}
function rtHide(){if(!RT.k)return;RT.k=null;clearInterval(RT.tk);const el=document.getElementById('rtRoot');if(el)el.remove();document.documentElement.classList.remove('rt-on');document.body.classList.remove('rt-on')}
function rtTick(){const el=document.getElementById('rtRoot');if(!el||document.hidden)return;const L=el._lines||[];if(L.length<2)return;RT.tkI=(RT.tkI+1)%L.length;const s=el.querySelector('.rt-tki');if(!s)return;s.classList.add('out');setTimeout(()=>{s.textContent=L[RT.tkI];s.classList.remove('out')},260)}
async function rtFill(k){try{if(k==='cast'&&!RT.newsAt){RT.newsAt=1;const [n,pm]=await Promise.all([rpc('news_feed',{lim:6}).catch(()=>[]),rpc('pm_feed',{lim:30}).catch(()=>[])]);RT.news=(n||[]).slice(0,4);RT.pmN=(pm||[]).length;if(RT.k==='cast')rtRefresh()}
 if(k==='exp'){const re=()=>{if(RT.k==='exp')rtRepaint()};if(ARC.today===undefined)arcToday().then(re).catch(()=>{});if(!ARC.meta)arcMeta().then(()=>{if(RT.k==='exp')rtRefresh()}).catch(()=>{});arcMine().then(()=>{if(RT.k==='exp')rtRefresh()}).catch(()=>{})}
 if(k==='exp'&&!RT.ottAt){RT.ottAt=1;const o=await rpc('ott_top10_get',{platform:'netflix',country:'KR'}).catch(()=>[]);RT.ott=(o||[]).filter(x=>x.rank<=3).sort((a,b)=>(a.kind===b.kind?a.rank-b.rank:a.kind==='tv'?-1:1)).slice(0,3);if(RT.k==='exp')rtRefresh()}}catch(e){}}
function rtRepaint(){const el=document.getElementById('rtRoot');if(!el||RT.k!=='exp')return;const D=rtExpData();el.innerHTML=rtRootHTML(D,'exp');el._lines=D.lines}
function rtRefresh(){const el=document.getElementById('rtRoot');if(!el||!RT.k)return;const D=RT.k==='exp'?rtExpData():rtCastData();el._lines=D.lines;const tk=el.querySelector('.rt-tki');if(tk&&!tk.textContent&&D.lines[0])tk.textContent=D.lines[0];const tl=el.querySelector('.rt-tiles');if(tl)tl.outerHTML=rtTiles(D.tiles)}
const RT_GO={cast:'cast',vs:'vs',pm:'pm',league:'league',explore:'explore',actors:'actors',types:'types',mydex:'mydex'};
/* 이미 그 주소면 hashGo가 아무 일도 하지 않아 덮개 뒤 화면이 드러남: 그 화면을 다시 엶 */
function rtOpenHash(h){rtHide();if(decodeURIComponent(location.hash.slice(1))!==h){hashGo(h);return}if(/^[au]\//.test(h))openRoute();else navSpecial(h);renderTabbar()}
document.addEventListener('click',e=>{if(e.target.closest('#rtRoot .arc-q')){e.preventDefault();e.stopPropagation();rtOpenHash('find');return}const b=e.target.closest('#rtRoot [data-act]')||(()=>{const h=e.target.closest('#rtRoot')&&document.querySelector('#rtRoot .rt-hd[data-act]');return h&&e.clientY<h.getBoundingClientRect().bottom?h:null})();/* 12/21: 큰 포스터를 눌러도 제목과 같은 곳으로 */if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act,k=b.dataset.k;
 try{track('root_tile',{m:{root:RT.k,k:k||a}})}catch(x){}
 if(a==='rt-open'){const wk=b.dataset.wk;if(wk){openWork(wk.split(':')[0],+wk.split(':')[1]);return}rtOpenHash(b.dataset.tid);return}
 const to=RT_GO[k];rtHide();if(!to)return;const h=decodeURIComponent(location.hash.slice(1));if((h===to||(to==='cast'&&h===''))&&typeof navSpecial==='function'){try{navSpecial(to);renderTabbar()}catch(x){hashGo(to)}}else hashGo(to);scrollTo({top:0})},true);
/* 하단 탭: 캐스팅, 탐색은 언제나 첫 화면 */
document.addEventListener('click',e=>{if(!RT_ON)return;const a=e.target.closest('#tabbar a');if(!a||rtLocked())return;const h=a.getAttribute('href')||'',k=h==='#'||h==='#cast'?'cast':h==='#explore'?'exp':null;
 if(!k){rtHide();return}e.preventDefault();e.stopPropagation();const cur=decodeURIComponent(location.hash.slice(1)),grp=typeof curView==='function'?curView():'';
 const inGrp=k==='cast'?['deck','vs','pm','league','cf'].includes(grp):['arc','explore','actors','types','rank'].includes(grp);
 if(!inGrp){RT.keepAt=Date.now();hashGo(k==='cast'?'cast':'explore')}setTimeout(()=>rtShow(k,'tab'),inGrp?0:120)},true);
addEventListener('hashchange',()=>{if(Date.now()-RT.keepAt<900)return;rtHide()});
/* 앱을 열 때 캐스팅 첫 화면(세션마다 한 번, 공유 주소와 첫 리포트 한 길은 제외) */
(function(){const h=decodeURIComponent(location.hash.slice(1));if(h!==''&&h!=='cast')return;let done=false;try{done=sessionStorage.getItem('dc_rt_boot')==='1'}catch(e){}if(done)return;
 let n=0;(function wait(){if(++n>40)return;if(document.querySelector('#gate'))return setTimeout(wait,500);if(typeof DECK==='undefined'||!DECK||!DECK.length)return setTimeout(wait,250);
  const hh=decodeURIComponent(location.hash.slice(1));if(hh!==''&&hh!=='cast')return;if(rtLocked())return;try{sessionStorage.setItem('dc_rt_boot','1')}catch(e){}rtShow('cast','boot')})()})();
setInterval(()=>{if(RT.k&&rtLocked())rtHide()},1000);

/* ---------- 경로 칩 ---------- */
function rtTabRoot(){const v=typeof curView==='function'?curView():'';if(PAGE&&PAGE.kind==='a')return {h:'explore',n:'아카이브'};if(v==='topic')return {h:'cast',n:'캐스팅'};/* 12/21: 판은 투표하는 곳이라 캐스팅 소속 */if(['arc','explore','actors','types','rank'].includes(v))return {h:'explore',n:'아카이브'};
 if(['hub','props','report','season','recap'].includes(v))return {h:'talk',n:'이야기'};if(PAGE&&PAGE.kind==='u')return {h:'me',n:'나'};return {h:'cast',n:'캐스팅'}}
function rtCut(s,n){s=String(s||'');return s.length>n?s.slice(0,n)+'…':s}
if(RT_ON&&typeof ui2Paint==='function'){const up=ui2Paint;ui2Paint=function(){up.apply(this,arguments);/* 위 함수가 첫 칸 글자를 바꾸므로 항상 다시 그림 */const cb=document.getElementById('cvBack');if(cb)cb._rt=null;try{rtCrumb()}catch(e){}}}
function rtCrumb(){const b=document.getElementById('cvBack');if(!b)return;const h=ui2Hash(),other=document.querySelector('.abk:not([hidden]),.anc-back'),
  block=document.querySelector('#gate,#onb,#fstov,#dna,#fstBr')||document.body.classList.contains('fst-play')||RT.k||(typeof ARC!=='undefined'&&ARC.v&&ARC.v!=='role');
 const show=!UI2_ROOT.test(h)&&!other&&!block&&(typeof curView!=='function'||!['deck','vs','pm','league','explore','actors','types','hub'].includes(curView())||UI2.st.length);
 document.body.classList.toggle('cvbk',!!show);if(!show)return;
 const st=UI2.st.slice(-2),root=rtTabRoot(),C=[];if(!st.length||!UI2_ROOT.test(UI2.st[0].h)&&UI2.st.length<=2)C.push({h:root.h,n:root.n,i:-1});
 st.forEach((s,j)=>C.push({h:s.h,n:s.n,i:UI2.st.length-st.length+j}));
 const html=`<i>‹</i>${C.map((c,j)=>`<span class="rt-cr" data-i="${c.i}" data-h="${esc(c.h)}">${esc(rtCut(c.n,j===C.length-1?10:6))}</span>`).join('<em>›</em>')}`;
 if(b._rt!==html){b.innerHTML=html;b._rt=html;b.setAttribute('aria-label',C[C.length-1].n+'(으)로 돌아가기')}}
document.addEventListener('click',e=>{const cb=e.target.closest('#cvBack');if(!cb)return;const L=cb.querySelectorAll('.rt-cr'),c=e.target.closest('.rt-cr')||L[L.length-1];if(!c)return;e.preventDefault();e.stopPropagation();const i=+c.dataset.i,h=c.dataset.h;
 const s=document.getElementById('dSheet');if(s&&s.classList.contains('in')&&typeof dSheetClose==='function')dSheetClose();
 try{track('crumb',{m:{i,to:h.split('/')[0]}})}catch(x){}
 if(i<0){UI2.st=[];ui2Save();RT.keepAt=Date.now();hashGo(h);const k=h==='cast'||h===''?'cast':h==='explore'?'exp':null;if(k)setTimeout(()=>rtShow(k,'crumb'),150);return}
 UI2.st=UI2.st.slice(0,i);ui2Save();UI2.busy=true;try{hashGo(h)}finally{UI2.busy=false}setTimeout(ui2Paint,80)},true);

/* ---------- 판 페이지 첫 화면 ---------- */
function rtTpOn(){return RT_ON&&typeof curView==='function'&&curView()==='topic'&&!rtLocked()&&!!document.getElementById('tTabs')}
function rtTpTiles(){const t=typeof topic==='function'&&topic(),dk=(typeof DECK!=='undefined'&&DECK||[]).find(x=>x.id===(t&&t.id));const R=(dk&&dk.roles)||[];
 const ended=!!t&&typeof isOpen==='function'&&!isOpen(t);const mine=R.filter(r=>r.mine).length,talkN=(typeof TALK!=='undefined'&&TALK&&(TALK.posts||TALK.list||[]).length)||0;
 const L=[{k:'vote',t:ended?'배역과 후보':'배역 투표',ic:'vote',act:'rt-tp',a:ended?'투표가 끝났어요':R.length?`${R.length}배역 중 ${mine}개 고름`:'배역마다 한 표',b:ended?'후보와 득표':mine<R.length||!R.length?'남은 배역 고르기':'모두 골랐어요',on:!ended&&(!R.length||mine<R.length)},
  {k:'team',t:'결과',ic:'res',act:'rt-tp',a:'팀 순위',b:'내 캐스팅과 비교',on:ended},{k:'talk',t:'이 판 이야기',ic:'talk',act:'rt-tp',a:talkN?`글 ${talkN}개`:'이야기 보고 남기기',b:'배역, 팀 이야기'},
  {k:'info',t:'작품 정보',ic:'info',act:'rt-tp',a:'원작, 출연진, 영상',b:'볼 수 있는 곳'}];if(ended){const x=L.splice(1,1)[0];L.unshift(x)}return L}
function rtTpLines(){const tx=id=>{const e=document.getElementById(id);return e?e.textContent.trim():''};const L=[];
 const ck=[tx('tClockL'),tx('tClock')].filter(Boolean).join(' '),vt=tx('tVotes');if(ck||vt)L.push([ck,vt].filter(Boolean).join(', '));const f=tx('tFact');if(f)L.push(f);const ie=document.getElementById('tInfo');if(ie){const c=ie.cloneNode(true);c.querySelectorAll('button,[data-act]').forEach(x=>x.remove());const i=c.textContent.replace(/\s+/g,' ').replace(/[,\s]+$/,'').trim();if(i)L.push(i)}return L.length?L:['배역마다 한 표, 다른 팬들의 선택은 고른 뒤에']}
/* 12/22: 판 머리(.th) 바로 아래 칸들의 순서는 여기 한 곳에서만 정함. 칸마다 "머리 바로 다음"을 차지하려 하면 타이머끼리 자리를 뺏어 위아래가 계속 바뀜 */
function tpHeadOrder(){const tv=document.getElementById('topicView'),th=tv&&tv.querySelector('.th');if(!th)return;let at=th;
 for(const e of [tv.querySelector('.adslot.as-t'),document.getElementById('tpRoot'),document.getElementById('tpIsl'),document.getElementById('ancW')]){if(!e)continue;if(at.nextElementSibling!==e)at.after(e);at=e}}
function rtTpPaint(){const tv=document.getElementById('topicView');if(!tv)return;const on=rtTpOn(),id=typeof SEL!=='undefined'?SEL:null;
 if(id!==RT.tp.tid){RT.tp.tid=id;RT.tp.panel=false}
 const root=on&&!RT.tp.panel;document.body.classList.toggle('tp-root',root);document.documentElement.classList.toggle('tp-root',root);document.body.classList.toggle('tp-pn',on&&RT.tp.panel);if(!on)return;
 const th=tv.querySelector('.th');if(!th)return;
 let g=document.getElementById('tpRoot');if(!g){th.insertAdjacentHTML('afterend','<div id="tpRoot" class="tp-root-w"><div class="rt-tk tp-tk"><em>지금</em><span class="rt-tki"></span></div><div class="tp-tl"></div></div>');g=document.getElementById('tpRoot')}
 const html=rtTiles(rtTpTiles());const tl=g.querySelector('.tp-tl');if(tl._h!==html){tl.innerHTML=html;tl._h=html}
 const L=rtTpLines();g._lines=L;const s=g.querySelector('.rt-tki');if(!s.textContent||!L.includes(s.textContent))s.textContent=L[0];
 let isl=document.getElementById('tpIsl');const nav=document.getElementById('tTabs');
 if(!isl&&nav){g.insertAdjacentHTML('afterend','<button type="button" id="tpIsl" class="tp-isl" data-act="tp-root"></button>');isl=document.getElementById('tpIsl')}
 tpHeadOrder();
 if(isl){const t=typeof topic==='function'&&topic(),p=t&&typeof tPoster==='function'?tPoster(t):'';
  const ih=`<i style="${p?`background-image:url('${String(p).replace(/'/g,'%27')}')`:''}"></i><span><b>${esc(t?t.title:'')}</b><small>${esc(t&&verLabel(t.cat)||'')}, 첫 화면으로</small></span><em>↑</em>`;if(isl._h!==ih){isl.innerHTML=ih;isl._h=ih}}}
if(RT_ON&&typeof setTTab==='function'){const st0=setTTab;setTTab=function(k){const r=st0.apply(this,arguments);if(k&&k!=='vote'){RT.tp.panel=true;RT.tp.tid=typeof SEL!=='undefined'?SEL:null;setTimeout(rtTpPaint,0)}return r}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rt-tp"],[data-act="tp-root"]');if(!b)return;e.preventDefault();e.stopPropagation();
 if(b.dataset.act==='tp-root'){RT.tp.panel=false;rtTpPaint();scrollTo({top:0});try{track('tp_root',{t:SEL})}catch(x){}return}
 const k=b.dataset.k;RT.tp.panel=true;setTTab(k);RT.tp.panel=true;rtTpPaint();scrollTo({top:0});try{track('tp_tile',{t:SEL,m:{k}})}catch(x){}},true);
setInterval(()=>{if(document.hidden)return;try{rtTpPaint();const g=document.getElementById('tpRoot');if(g&&document.body.classList.contains('tp-root')){const L=g._lines||[];if(L.length>1){g._i=((g._i||0)+1)%L.length;if(Date.now()-(g._at||0)>3500){g._at=Date.now();const s=g.querySelector('.rt-tki');s.textContent=L[g._i]}}}}catch(e){}},500);
addEventListener('hashchange',()=>setTimeout(rtTpPaint,60));

/* ---------- 작품 상세 첫 화면 ---------- */
const RT_WK=[['cast','출연진과 배역','cast'],['rate','평점','star'],['watch','볼 수 있는 곳','find'],['about','소개','about'],['tv','알고 계셨나요','info']];/* 12/21 시안 24-3: 이 작품 판은 칸이 아니라 아래 '캐스팅하기' 버튼으로 */
function rtWkSec(el){if(el.classList.contains('wk-rate')||el.matches('[class*="wk-perf"],[class*="wkp"]'))return 'rate';if(el.classList.contains('wk-ov'))return 'about';if(el.classList.contains('wk-tv')||el.classList.contains('tv'))return 'tv';if(el.classList.contains('wk-watch'))return 'watch';
 if(el.classList.contains('wk-sec')){const t=(el.querySelector('b')||{}).textContent||'';if(/출연진|목소리/.test(t))return 'cast';if(/리메이크/.test(t))return 'about';return 'topics'}return null}
function rtWkPaint(){const box=document.getElementById('wkBox'),m=document.getElementById('wkModal');if(!RT_ON||!box||!m||!m.classList.contains('on')||!box.querySelector('.wk-top'))return;
 const S={};let past=false;[...box.children].forEach(el=>{if(el.classList.contains('wk-top')){past=true;return}if(!past||el.matches('.rtw-tiles,.rtw-seg,.rtw-bt,p.dl'))return;const k=rtWkSec(el)||'about';if(k){el.dataset.rtw=k;S[k]=(S[k]||0)+1}});if(S.watch&&S.tv&&S.about){box.querySelectorAll('[data-rtw="about"]').forEach(x=>{x.dataset.rtw='tv'});delete S.about}/* 칸은 네 개까지(시안 24-3): 볼 수 있는 곳이 있으면 소개와 뒷이야기를 한 칸으로 */const has=RT_WK.filter(x=>S[x[0]]).map(x=>x[0]==='tv'&&S.watch?['tv','알고 계셨나요','info']:x);if(has.length<2){box.classList.remove('rtw-root','rtw-pn');return}
 if(box._rtd!==WK){box._rtd=WK;RT.wk.panel=null}
 box.classList.toggle('rtw-root',!RT.wk.panel);box.classList.toggle('rtw-pn',!!RT.wk.panel);if(RT.wk.panel)box.dataset.rtk=RT.wk.panel;
 const d=WK||{},cast=box.querySelectorAll('[data-rtw="cast"] .wk-cr').length;
 const sub={cast:[cast?`주요 출연 ${cast}명`:'출연진','배역과 배우 페이지'],rate:['작품 평점',d.votes>=20?`TMDB ${d.rating}`:'별로 남기기'],about:['줄거리, 리메이크 계보',[d.year,(d.genres||[])[0]].filter(Boolean).join(', ')],watch:[((d.watch||[]).slice(0,2).map(x=>x.name).join(', '))||'스트리밍',(d.watch||[]).length>2?`모두 ${d.watch.length}곳`:'국내 기준'],tv:[S.watch?'줄거리와 뒷이야기':'뒷이야기','같은 배우, 같은 제작진']};
 const T=has.map(([k,t,ic])=>({k,t,ic,act:'rt-wk',a:sub[k][0],b:sub[k][1]}));
 let g=box.querySelector('.rtw-tiles');const top=box.querySelector('.wk-top');if(!g){top.insertAdjacentHTML('afterend','<div class="rtw-tiles"></div>');g=box.querySelector('.rtw-tiles')}
 const html=rtTiles(T);if(g._h!==html){g.innerHTML=html;g._h=html}
 let seg=box.querySelector('.rtw-seg');if(!seg){g.insertAdjacentHTML('afterend','<nav class="rtw-seg ds-seg" aria-label="작품 정보 칸"></nav>');seg=box.querySelector('.rtw-seg')}
 const sh=`<button type="button" data-act="rt-wk" data-k="root">‹ 첫 화면</button>`+has.map(([k,t])=>`<button type="button" data-act="rt-wk" data-k="${k}" class="${RT.wk.panel===k?'on':''}">${t}</button>`).join('');if(seg._h!==sh){seg.innerHTML=sh;seg._h=sh}
 const wk=(d.media==='movie'?'movie':'tv')+':'+(+d.id);if(!(d.topics||[]).length&&!d._wantQ){d._wantQ=1;rpc('work_want_get',{wk}).then(w=>{d._want=w;if(WK===d)rtWkPaint()}).catch(()=>{})}
 const tps=(d.topics||[]).filter(t=>typeof hubOpen!=='function'||hubOpen(rtTopicOf(t.id)||t)),any=tps[0]||rtTop0(d);let bt=box.querySelector('.rtw-bt');if(!bt){seg.insertAdjacentHTML('afterend','<div class="rtw-bt arc-bt"></div>');bt=box.querySelector('.rtw-bt')}
 const bh=(tps.length?'<button type="button" class="ds-btn" data-act="rtw-cast">캐스팅하기</button>':`<button type="button" class="ds-btn${d._want&&d._want.on?' on':''}" data-act="wkwant" data-k="${wk}">${d._want&&d._want.on?`요청했어요 (${+d._want.n}명)`:'이 작품 판 제안하기'}</button>`)+(any?`<button type="button" class="ds-btn sec" data-act="rtw-talk" data-t="${esc(any.id)}">소식과 이야기</button>`:'');if(bt._h!==bh){bt.innerHTML=bh;bt._h=bh}bt.classList.toggle('one',!any)}
function rtTop0(d){return (typeof TOPICS!=='undefined'&&TOPICS||[]).find(x=>x.work&&+x.work.tmdb_id===+d.id&&(x.work.kind==='영화')===(d.media==='movie')&&(!x.opens_at||new Date(x.opens_at)<=Date.now()))||null}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rtw-cast"],[data-act="rtw-talk"],[data-act="rtw-pick"]');if(!b)return;e.preventDefault();e.stopPropagation();const leave=()=>{WK_NAV=null;hideWork();if(typeof dSheetClose==='function')dSheetClose()};
 if(b.dataset.act==='rtw-talk'){leave();hashGo(b.dataset.t+'/talk');return}
 if(b.dataset.act==='rtw-pick'){leave();goDeck(b.dataset.t,null,null,'work');return}
 const L=((WK&&WK.topics)||[]).filter(t=>typeof hubOpen!=='function'||hubOpen(rtTopicOf(t.id)||t));if(L.length>1){dSheet('어느 판으로 캐스팅할까요',`<div class="arc-ch">${L.map(t=>`<button type="button" class="ds-chip" data-act="rtw-pick" data-t="${esc(t.id)}">${esc(t.title)} ${esc(verLabel(t.cat)||'')}</button>`).join('')}</div>`);return}
 if(L[0]){const id=L[0].id;leave();goDeck(id,null,null,'work')}},true);
document.addEventListener('click',e=>{const b=e.target.closest('#wkBox [data-act="rt-wk"]');if(!b)return;e.preventDefault();e.stopPropagation();const k=b.dataset.k;RT.wk.panel=k==='root'?null:k;rtWkPaint();const box=document.getElementById('wkBox');if(box)box.scrollTop=0;try{track('wk_tile',{m:{k}})}catch(x){}},true);
if(RT_ON&&typeof renderWorkSheet==='function'){const rw=renderWorkSheet;renderWorkSheet=function(){const r=rw.apply(this,arguments);setTimeout(rtWkPaint,0);return r}}
setInterval(()=>{if(!document.hidden)try{rtWkPaint()}catch(e){}},700);
