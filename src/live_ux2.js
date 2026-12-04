/* ================= 12/3 구조 개편 뒤 UX/UI (시안 "구조 개편 뒤 UX/UI") =================
   1) 노치 탭바(CSS)  2) 한 표 버튼: 누른 자리에서 라임 알갱이와 짧은 진동  3) 결과: 원작 배우와 내 픽 겹쳐 보기(손잡이, 얼굴을 섞지 않고 나란히 자르기만)
   4) 이야기 맨 위: 오늘 생일(내 최애 우선, 없으면 오늘 생일인 배우), 다가오는 내 배우의 날, 팬아트 벽
   5) 나: 단계 막대(관객에서 쇼러너), 팬 캘린더, 기념일 알림 스위치  6) 작품 머리 사진이 천천히 다가옴(켄 번스, CSS) */
/* ---- 2) 한 표 알갱이 ---- */
const UX2={x:innerWidth/2,y:innerHeight/2,fd:null,fdAt:0,bd:null};
addEventListener('pointerdown',e=>{UX2.x=e.clientX;UX2.y=e.clientY},{passive:true,capture:true});
function voteBurst(x,y){if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;const n=14;
 for(let i=0;i<n;i++){const s=document.createElement('i');s.className='vburst';const a=-Math.PI/2+(Math.random()-.5)*Math.PI*1.3,d=40+Math.random()*60;
  s.style.cssText=`left:${x}px;top:${y}px;--dx:${(Math.cos(a)*d).toFixed(0)}px;--dy:${(Math.sin(a)*d).toFixed(0)}px;--s:${(4+Math.random()*5).toFixed(1)}px;animation-delay:${(Math.random()*60)|0}ms`;document.body.appendChild(s);setTimeout(()=>s.remove(),900)}
 try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}}
(function(){const f=deckPick;deckPick=async function(rid,cid){voteBurst(UX2.x,UX2.y);return f.apply(this,arguments)}})();
/* ---- 3) 결과: 원작 배우 vs 내 픽 ---- */
(function(){const f=renderDoneC;renderDoneC=async function(box,t){const r=await f.apply(this,arguments);try{cmpMount(box,t)}catch(e){}return r}})();
function cmpMount(box,t){const hc=box.querySelector('.hc');if(!hc||hc.querySelector('.cmp'))return;const S=t.roles.map(hcRoleStat).filter(Boolean).filter(s=>s.r.orig&&s.mine&&s.mine.name);if(!S.length)return;
 const s=S[0],o=String(s.r.orig),m=s.mine.name,io=hcImg(o),im=hcImg(m);
 if(!io||!im){if(typeof loadNames==='function'&&!cmpMount.tried){cmpMount.tried=1;loadNames([o,m]).then(()=>{cmpMount.tried=0;cmpMount(box,t)}).catch(()=>{})}return}
 const at=hc.querySelector('.ia-next')||hc.querySelector('.mp-tt');if(!at)return;
 at.insertAdjacentHTML('beforebegin',`<section class="cmp" style="--p:50"><small>${esc(String(s.r.ch).replace(/\s*\(.*\)$/,''))} 역, 손잡이를 밀어 비교해 봐요</small>
 <div class="cmp-box"><span class="cmp-b" style="background-image:url('${esc(im)}')"></span><span class="cmp-a" style="background-image:url('${esc(io)}')"></span><span class="cmp-line"></span><span class="cmp-h" aria-hidden="true">‹ ›</span>
 <em class="cmp-la">원작 ${esc(dispName(o).replace(/\s*\(.*\)$/,''))}</em><em class="cmp-lb">내 픽 ${esc(dispName(m).replace(/\s*\(.*\)$/,''))}${s.tot&&s.rank===1?', 광장 1위':''}</em>
 <input type="range" min="0" max="100" value="50" aria-label="원작 배우와 내 픽 비교 손잡이"></div></section>`)}
document.addEventListener('input',e=>{const r=e.target.closest('.cmp input[type=range]');if(!r)return;r.closest('.cmp').style.setProperty('--p',r.value)});
/* ---- 4) 이야기 맨 위: 오늘 생일, 다가오는 날, 팬아트 벽 ---- */
async function fdGet(){if(!USER)return null;if(UX2.fd&&Date.now()-UX2.fdAt<300e3)return UX2.fd;try{UX2.fd=await rpc('fan_days',{days:30});UX2.fdAt=Date.now()}catch(e){}return UX2.fd}
const FDK={birthday:'생일',memorial:'기억하는 날',fan:'팬 된 지',fanyear:'팬 된 지'};
const fdLab=d=>d.kind==='fan'?`팬 된 지 ${d.n}일`:d.kind==='fanyear'?`팬 된 지 ${d.n}년`:FDK[d.kind];
const fdDD=d=>+d.dd===0?'오늘':`D-${+d.dd}`;
async function bdayMount(){const box=document.getElementById('hub');if(!box||!document.body.classList.contains('ia-talk'))return;
 const fd=await fdGet();let L=(fd&&fd.days)||[];const today=L.filter(d=>+d.dd===0&&(d.kind==='birthday'||d.kind==='memorial'));
 if(!UX2.bd){try{UX2.bd=await rpc('birthdays_today',{lim:6})||[]}catch(e){UX2.bd=[]}}
 const glob=(UX2.bd||[]).filter(x=>!today.some(d=>d.pid===x.pid));
 const names=[...today.map(d=>d.name),...glob.map(x=>x.name),...L.map(d=>d.name)];if(names.length&&typeof loadNames==='function')await loadNames(names).catch(()=>{});
 const hero=today[0]||(glob[0]?{pid:glob[0].pid,name:glob[0].name,kind:'birthday',dd:0,glob:1}:null);
 const ph=n=>typeof ckPhoto==='function'?ckPhoto(n,'h632'):'',nm=n=>esc(dispName(n).replace(/\s*\(.*\)$/,''));
 const href=d=>`#a/${encodeURIComponent(d.name)}~${+d.pid}`;
 let h='';
 if(hero){const u=ph(hero.name),mem=hero.kind==='memorial';h+=`<a class="bd-hero pf-card${mem?' mem':''}" href="${href(hero)}"><span class="bd-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><span class="bd-tx"><em>${mem?'기억하는 날':'오늘 생일'}</em><b>${nm(hero.name)}</b><small>${hero.glob?'오늘 생일인 배우예요':mem?'함께 기억해요':'내 최애의 생일이에요'}</small><i>${mem?'배우 페이지 보기 ›':'축하 응원 보내기 ›'}</i></span></a>`;
  const more=glob.filter(x=>!hero.glob||x.pid!==hero.pid).slice(0,5);if(more.length)h+=`<div class="bd-more"><small>오늘 생일인 배우</small>${more.map(x=>`<a href="${href(x)}">${nm(x.name)}</a>`).join('')}</div>`}
 const up=L.filter(d=>!(+d.dd===0&&hero&&d.pid===hero.pid&&(d.kind==='birthday'||d.kind==='memorial'))).slice(0,6);
 if(up.length)h+=`<div class="bd-up"><small>다가오는 내 배우의 날</small><div class="bd-row">${up.map(d=>{const u=ph(d.name);return `<a class="bd-c" href="${href(d)}"><span class="bd-cp"${u?` style="background-image:url('${esc(u)}')"`:''}><em class="${+d.dd<=3?'soon':''}">${fdDD(d)}</em></span><b>${nm(d.name)}</b><small>${fdLab(d)}</small></a>`}).join('')}</div></div>`;
 /* 팬아트 벽 */
 let fa=[];try{fa=await rpc('fanart_feed',{tid:null,srt:'hot',lim:12,off:0})||[]}catch(e){}
 if(Array.isArray(fa)&&fa.length)h+=`<div class="fa-wall"><small>팬아트 벽</small><div class="faw">${fa.map(x=>{const u=x.path?faUrl(x.path):'';return u?`<button class="faw-it" data-act="fawopen" data-u="${esc(u)}" data-c="${esc(x.cap||'')}" data-ai="${x.ai?1:0}"><img src="${esc(u)}" alt="${esc(x.cap||'팬아트')}" loading="lazy">${x.ai?'<em>AI</em>':''}</button>`:''}).join('')}</div><p class="faw-n">실제 캐스팅이 아니에요. 팬이 직접 만든 그림이에요</p></div>`;
 const sec=`<section class="bd-sec" id="bdSec">${h}</section>`;const o=box.querySelector('#bdSec');
 if(!h){if(o)o.remove();return}if(o)o.outerHTML=sec;else{const tk=box.querySelector('#tkFeed');if(tk)tk.insertAdjacentHTML('beforebegin',sec);else box.insertAdjacentHTML('afterbegin',sec)}}
(function(){const f=talkMount;talkMount=async function(){const r=await f.apply(this,arguments);bdayMount().catch(()=>{});return r}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="fawopen"]');if(!b)return;e.preventDefault();
 dSheet('팬아트',`<img class="faw-big" src="${esc(b.dataset.u)}" alt=""><p class="faw-n">${b.dataset.ai==='1'?'AI로 만든 그림이에요. ':''}실제 캐스팅이 아니에요${b.dataset.c?`<br>${esc(b.dataset.c)}`:''}</p>`)});
/* ---- 5) 나: 단계 막대, 팬 캘린더, 기념일 알림 ---- */
const LADDER=[['관객',0],['캐스터',3],['감독',10],['프로듀서','첫 적중'],['쇼러너','적중 10']];
function ladderIdx(v,h){return h>=10?4:h>=1&&v>=10?3:v>=10?2:v>=3?1:0}
(function(){const f=renderUser;renderUser=function(d){f.apply(this,arguments);try{if(d&&d.me)meUx2(d)}catch(e){console.error(e)}}})();
async function meUx2(d){const fd=await fdGet();const pg=document.querySelector('.pg.user');if(!pg||pg.querySelector('#meLad'))return;
 const v=(fd&&+fd.votes)||0,hts=(d.stats&&+d.stats.hits)||0,i=ladderIdx(v,hts),nx=LADDER[i+1];
 const nxt=!nx?'가장 높은 단계예요':i===0?`${3-v}표 더 하면 캐스터`:i===1?`${10-v}표 더 하면 감독`:i===2?'판 결과나 촉이 처음 맞으면 프로듀서':`적중 ${10-hts}번 더 하면 쇼러너`;
 const L=((fd&&fd.days)||[]).slice(0,3);if(L.length&&typeof loadNames==='function')await loadNames(L.map(x=>x.name)).catch(()=>{});
 const on=(()=>{try{return localStorage.getItem('dc_fdnotice')!=='0'}catch(e){return true}})();
 const h=`<section class="me-lad" id="meLad"><div class="ml-hd"><b>${LADDER[i][0]}</b><small>${nxt}</small></div><div class="ml-bar">${LADDER.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div><div class="ml-lb">${LADDER.map(x=>`<span>${x[0]}</span>`).join('')}</div></section>
 <section class="me-cal"><div class="ml-hd"><b>팬 캘린더</b><small>최애 배우의 생일과 기념일</small></div>${L.length?`<div class="mc-row">${L.map(x=>`<a href="#a/${encodeURIComponent(x.name)}~${+x.pid}" class="mc-c"><em class="${x.kind==='birthday'||x.kind==='memorial'?'g':''}">${fdDD(x)}</em><b>${esc(dispName(x.name).replace(/\s*\(.*\)$/,''))}</b><small>${fdLab(x)}</small></a>`).join('')}</div>`:'<p class="mc-e">최애 배우의 팬이 되면 생일과 기념일이 여기 모여요</p>'}
 <label class="mc-sw"><span><b>기념일 알림</b><small>하루 전과 당일, 사이트를 열면 알려 드려요</small></span><input type="checkbox" data-act="fdsw"${on?' checked':''}><i aria-hidden="true"></i></label></section>`;
 const mi=pg.querySelector('#meId');if(mi){mi.insertAdjacentHTML('afterbegin',h);return}const top=pg.querySelector('.c2me')||pg.querySelector('h1');if(top)top.insertAdjacentHTML('afterend',h);else pg.insertAdjacentHTML('afterbegin',h)}
document.addEventListener('change',e=>{const c=e.target.closest('[data-act="fdsw"]');if(!c)return;try{localStorage.setItem('dc_fdnotice',c.checked?'1':'0')}catch(x){}track&&track('fd_notice',{m:{on:c.checked}});toast(c.checked?'기념일 알림을 켰어요':'기념일 알림을 껐어요')});
/* 기념일 하루 전과 당일 알림(사이트 안 알림, 하루 한 번) */
setTimeout(async()=>{try{if(!USER||localStorage.getItem('dc_fdnotice')==='0')return;const k='dc_fdn_'+new Date().toISOString().slice(0,10);if(localStorage.getItem(k))return;
 const fd=await fdGet();const L=((fd&&fd.days)||[]).filter(d=>+d.dd<=1);if(!L.length)return;localStorage.setItem(k,'1');const d=L[0];
 toast(`${+d.dd===0?'오늘':'내일'}은 ${dispName(d.name).replace(/\s*\(.*\)$/,'')} ${fdLab(d)}${d.kind==='birthday'?'이에요. 이야기 탭에서 축하해요':'이에요'}`)}catch(e){}},5000);
/* ---- 12/3 케미 대결: 커플끼리 위아래로 맞붙고, 한 커플의 두 사람은 나란히(둥근 사진 카드, 살짝 기울어 마주 봄) ---- */
(function(){const f=vsRenderSpecial;vsRenderSpecial=function(box){const r=f.apply(this,arguments);try{const d=DUEL;if(d&&d.kind==='chem')chemFight(box,d)}catch(e){console.error(e)}return r}})();
function chemFight(box,d){const fight=box.querySelector('.vsf.chem .fight');if(!fight)return;const R=d.res,h=d.hi2,[L,Rt]=vsSides();
 const cls=s=>R?(R.bad?'lose':R.pick===s.key?'win':'lose'):h?(h===s.key?'hi':'dim'):'idle';
 const pct=s=>R&&R.tot?Math.round((R.pick===s.key?R.same:R.tot-R.same)/R.tot*100):null;
 const ph=n=>{const a=AMF[n],u=hiRes(a&&a.p?'https://image.tmdb.org/t/p/w500'+a.p:IMG['p:'+n]);return `<span class="ch-ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<i>${esc(dispName(n)[0]||'')}</i>`}</span>`};
 const nm=n=>esc(dispName(n).replace(/\s*\(.*\)$/,''));
 const card=s=>`<button class="ch-card ${cls(s)}" data-act="c2sp" data-v="${s.key}" aria-label="${nm(s.m.name)}와 ${nm(s.f.name)} 커플 고르기">
  <span class="ch-pair">${ph(s.m.name)}<em class="ch-x" aria-hidden="true">♥</em>${ph(s.f.name)}</span>
  <span class="ch-nm"><b>${nm(s.m.name)}</b><i>×</i><b>${nm(s.f.name)}</b>${R&&!R.bad&&pct(s)!=null?`<span class="pct">${pct(s)}%</span>`:''}</span>
  ${h===s.key&&!R?'<span class="ch-ask">한 번 더 탭하면 확정</span>':''}${R&&R.pick===s.key?'<span class="ch-pick">PICK!</span>':''}</button>`;
 fight.className='fight chem2';fight.style.height='';fight.innerHTML=`${card(L)}<span class="ch-vs">VS</span>${card(Rt)}`}
/* 12/3: 연속 5, 10, 20판을 채웠거나 다음 판이 특별 대결이면 "다음 대결"을 누르지 않아도 결과를 잠깐 보여 준 뒤 바로 특별 대결로 */
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{vsAutoSp()}catch(e){console.error(e)}return r}})();
function vsAutoSp(){const d=DUEL;if(!d||!d.res||d.res.bad||d._auto||d.kind)return;
 if(typeof VSM!=='undefined'&&VSM.includes(STREAK)&&(VS_N+1)%3!==0)VS_N+=2-(VS_N%3);
 if((VS_N+1)%3!==0)return;d._auto=1;
 const go=document.querySelector('#duel [data-act="vsfGo"],#duel [data-act="vsNext"]');
 if(go){go.classList.add('sp-auto');go.innerHTML='<i class="sp-bar"></i>특별 대결로 넘어가요'}
 setTimeout(()=>{if(DUEL===d&&curView==='vs'&&!document.hidden){DUEL=null;newDuel(false).then(()=>renderDuel())}},2400)}
/* 12/3: 촉에 걸린 대결이면 머리에 "촉 걸린 대결" 표시. 누르면 그 촉으로 */
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const d=DUEL,hd=document.querySelector('#duel .vsf-hd');
 if(d&&d.vsf&&d.pm&&hd&&!hd.querySelector('.vs-pmc'))hd.insertAdjacentHTML('afterbegin',`<a class="vs-pmc" href="#pm/${+d.pm}">촉 걸린 대결<small>${d.res?'예측하러 가기':'광장 선택으로 정산돼요'}</small></a>`)}catch(e){}return r}})();
