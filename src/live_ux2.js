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
(function(){const f=renderDoneC;renderDoneC=async function(box,t){const r=await f.apply(this,arguments);/* 12/5: 원작 vs 내 픽 비교 손잡이는 숨김(전달 가치 재검토 중). 다시 켜려면 cmpMount(box,t) 호출을 되살림 */return r}})();
function cmpMount(box,t){const hc=box.querySelector('.hc');if(!hc||hc.querySelector('.cmp'))return;const S=t.roles.map(hcRoleStat).filter(Boolean).filter(s=>s.r.orig&&s.mine&&s.mine.name);if(!S.length)return;
 const s=S[0],o=String(s.r.orig),m=s.mine.name,io=hcImg(o),im=hcImg(m);
 if(!io||!im){if(typeof loadNames==='function'&&!cmpMount.tried){cmpMount.tried=1;loadNames([o,m]).then(()=>{cmpMount.tried=0;cmpMount(box,t)}).catch(()=>{})}return}
 const at=hc.querySelector('.ia-next')||hc.querySelector('.mp-tt');if(!at)return;
 at.insertAdjacentHTML('beforebegin',`<section class="cmp" style="--p:50"><small>${esc(chS(s.r.ch))} 역, 손잡이를 밀어 비교해 봐요</small>
 <div class="cmp-box"><span class="cmp-b" style="background-image:url('${esc(im)}')"></span><span class="cmp-a" style="background-image:url('${esc(io)}')"></span><span class="cmp-line"></span><span class="cmp-h" aria-hidden="true">‹ ›</span>
 <em class="cmp-la">원작 ${esc(dnS(o))}</em><em class="cmp-lb">내 픽 ${esc(dnS(m))}${s.tot&&s.rank===1?', 전체 1위':''}</em>
 <input type="range" min="0" max="100" value="50" aria-label="원작 배우와 내 픽 비교 손잡이"></div></section>`)}
document.addEventListener('input',e=>{const r=e.target.closest('.cmp input[type=range]');if(!r)return;r.closest('.cmp').style.setProperty('--p',r.value)});
/* ---- 4) 이야기 맨 위: 오늘 생일, 다가오는 날, 팬아트 벽 ---- */
async function fdGet(){if(!USER)return null;if(UX2.fd&&Date.now()-UX2.fdAt<300e3)return UX2.fd;try{UX2.fd=await rpc('fan_days',{days:30});UX2.fdAt=Date.now()}catch(e){}return UX2.fd}
const FDK={birthday:'생일',memorial:'기억하는 날',fan:'팬 된 지',fanyear:'팬 된 지'};
const fdLab=d=>d.kind==='fan'?`팬 된 지 ${d.n}일`:d.kind==='fanyear'?`팬 된 지 ${d.n}년`:FDK[d.kind];
const fdDD=d=>+d.dd===0?'오늘':`D-${+d.dd}`;
async function bdayMount(){const box=document.getElementById('hub');if(!box||!document.body.classList.contains('ia-talk'))return;
 const fd=await fdGet();let L=(fd&&fd.days)||[];const today=L.filter(d=>+d.dd===0&&(d.kind==='birthday'||d.kind==='memorial'));
 /* 12/3: 오늘 생일은 내가 팬인 배우만. 전체 생일 목록은 보여 주지 않음 */
 UX2.bd=[];
 const glob=(UX2.bd||[]).filter(x=>!today.some(d=>d.pid===x.pid));
 const names=[...today.map(d=>d.name),...glob.map(x=>x.name),...L.map(d=>d.name)];if(names.length&&typeof loadNames==='function')await loadNames(names).catch(()=>{});
 const hero=today[0]||(glob[0]?{pid:glob[0].pid,name:glob[0].name,kind:'birthday',dd:0,glob:1}:null);
 const ph=n=>typeof ckPhoto==='function'?ckPhoto(n,'h632'):'',nm=n=>esc(dnS(n));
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
 <section class="me-cal"><div class="ml-hd"><b>팬 캘린더</b><small>최애 배우의 생일과 기념일</small></div>${L.length?`<div class="mc-row">${L.map(x=>`<a href="#a/${encodeURIComponent(x.name)}~${+x.pid}" class="mc-c"><em class="${x.kind==='birthday'||x.kind==='memorial'?'g':''}">${fdDD(x)}</em><b>${esc(dnS(x.name))}</b><small>${fdLab(x)}</small></a>`).join('')}</div>`:'<p class="mc-e">최애 배우의 팬이 되면 생일과 기념일이 여기 모여요</p>'}
 <label class="mc-sw"><span><b>기념일 알림</b><small>하루 전과 당일, 사이트를 열면 알려 드려요</small></span><input type="checkbox" data-act="fdsw"${on?' checked':''}><i aria-hidden="true"></i></label></section>`;
 const mi=pg.querySelector('#meId');if(mi){mi.insertAdjacentHTML('afterbegin',h);return}const top=pg.querySelector('.c2me')||pg.querySelector('h1');if(top)top.insertAdjacentHTML('afterend',h);else pg.insertAdjacentHTML('afterbegin',h)}
document.addEventListener('change',e=>{const c=e.target.closest('[data-act="fdsw"]');if(!c)return;try{localStorage.setItem('dc_fdnotice',c.checked?'1':'0')}catch(x){}track&&track('fd_notice',{m:{on:c.checked}});toast(c.checked?'기념일 알림을 켰어요':'기념일 알림을 껐어요')});
/* 기념일 하루 전과 당일 알림(사이트 안 알림, 하루 한 번) */
setTimeout(async()=>{try{if(!USER||localStorage.getItem('dc_fdnotice')==='0')return;const k='dc_fdn_'+new Date().toISOString().slice(0,10);if(localStorage.getItem(k))return;
 const fd=await fdGet();const L=((fd&&fd.days)||[]).filter(d=>+d.dd<=1);if(!L.length)return;localStorage.setItem(k,'1');const d=L[0];
 toast(`${+d.dd===0?'오늘':'내일'}은 ${dnS(d.name)} ${fdLab(d)}${d.kind==='birthday'?'이에요. 이야기 탭에서 축하해요':'이에요'}`)}catch(e){}},5000);
/* ---- 12/3 케미 대결: 커플끼리 위아래로 맞붙고, 한 커플의 두 사람은 나란히(둥근 사진 카드, 살짝 기울어 마주 봄) ---- */
(function(){const f=vsRenderSpecial;vsRenderSpecial=function(box){const r=f.apply(this,arguments);try{const d=DUEL;if(d&&d.kind==='chem')chemFight(box,d)}catch(e){console.error(e)}return r}})();
function chemFight(box,d){const fight=box.querySelector('.vsf.chem .fight');if(!fight)return;const R=d.res,h=d.hi2,[L,Rt]=vsSides();
 const cls=s=>R?(R.bad?'lose':R.pick===s.key?'win':'lose'):h?(h===s.key?'hi':'dim'):'idle';
 const pct=s=>R&&R.tot?Math.round((R.pick===s.key?R.same:R.tot-R.same)/R.tot*100):null;
 const ph=n=>{const a=AMF[n],u=hiRes(a&&a.p?'https://image.tmdb.org/t/p/w500'+a.p:IMG['p:'+n]);return `<span class="ch-ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<i>${esc(dispName(n)[0]||'')}</i>`}</span>`};
 const nm=n=>esc(dnS(n));
 const card=s=>`<button class="ch-card ${cls(s)}" data-act="c2sp" data-v="${s.key}" aria-label="${jj(nm(s.m.name),'과','와')} ${nm(s.f.name)} 커플 고르기">
  <span class="ch-pair">${ph(s.m.name)}<em class="ch-x" aria-hidden="true">♥</em>${ph(s.f.name)}</span>
  <span class="ch-nm"><b>${nm(s.m.name)}</b><i>×</i><b>${nm(s.f.name)}</b>${R&&!R.bad&&pct(s)!=null?`<span class="pct">${R.tot<LOWN?(R.pick===s.key?R.same:R.tot-R.same)+'표':pct(s)+'%'}</span>`:''}</span>
  ${h===s.key&&!R?'<span class="ch-ask">한 번 더 탭하면 확정</span>':''}${R&&R.pick===s.key?'<span class="ch-pick">PICK!</span>':''}</button>`;
 fight.className='fight chem2';fight.style.height='';fight.innerHTML=`${card(L)}<span class="ch-vs">VS</span>${card(Rt)}`}
/* 12/3: 촉에 걸린 대결이면 머리에 "촉 걸린 대결" 표시. 누르면 그 촉으로 */
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const d=DUEL,hd=document.querySelector('#duel .vsf-hd');
 if(d&&d.vsf&&d.pm&&hd&&!hd.querySelector('.vs-pmc'))hd.insertAdjacentHTML('afterbegin',`<a class="vs-pmc" href="#pm/${+d.pm}">촉 걸린 대결<small>${d.res?'예측하러 가기':'전체 투표 결과로 정산돼요'}</small></a>`)}catch(e){}return r}})();
/* ===== 12/3 VS 한판 로테이션: "특별 대결" 개념을 없애고 배역 대결, 커플 대결, CF 캐스팅, 작품 광고를 한 판씩 돌려요 =====
   CF 캐스팅은 cf_duel_next, cf_duel_vote(159), 작품 광고는 상상 CF 보기 둘을 맞붙이고 고른 쪽을 cf_vote_set으로 작품 표에 더함 */
const VSROT=['role','chem','cf','ad'],VSROT_L={role:'배역 대결',chem:'커플 대결',cf:'CF 캐스팅',ad:'작품 광고'};
let VSAD_DONE=(()=>{try{return JSON.parse(localStorage.getItem('vsAdDone')||'[]')}catch(e){return[]}})();
vsTrySpecial=async function(first){if(first)return false;VS_N++;const k=VSROT[VS_N%VSROT.length];if(k==='role')return false;
 try{if(k==='chem'){const s=await rpc('vs_special',{k:'chem',prefer:SEL||null,skip:VS_SKIP}).catch(()=>null);
   if(s&&s.kind){const nn=[s.a.m.name,s.a.f.name,s.b.m.name,s.b.f.name];await duelImgs(nn);if(nn.some(n=>!hcImg(n)))return false;DUEL={...s,flip:Math.random()<.5,res:null,t0:performance.now()};track&&track('vs_special',{t:s.tid,r:s.rid||null,m:{k:'chem'}});return true}}
  if(k==='cf'){if(CFDU.q.length<2)await cfdFill();let d=null;for(let k=0;k<6&&CFDU.q.length;k++){const x=CFDU.q.shift();try{await loadNames([x.a.name,x.b.name])}catch(_){}if(cfdPh(x.a.name)&&cfdPh(x.b.name)){d=x;break}}if(CFDU.q.length<2)cfdFill();if(d){DUEL={kind:'cf',pk:'cf:'+d.cat+':'+d.a.id+':'+d.b.id,cf:d,res:null,hi2:null,t0:performance.now()};track&&track('vs_special',{m:{k:'cf',cat:d.cat}});return true}}
  if(k==='ad'){const ws=(TOPICS||[]).filter(t=>t.work&&t.work.tmdb_id&&hubOpen(t)).map(t=>({t,tg:`w:${t.work.media||(t.work.kind==='영화'?'movie':'tv')}:${+t.work.tmdb_id}`})).filter(x=>!VSAD_DONE.includes(x.tg));
   for(let i=0;i<4&&ws.length;i++){const x=ws.splice(Math.floor(Math.random()*ws.length),1)[0];const b=await rpc('cf_board',{tg:x.tg,dev:CFD}).catch(()=>null);
    if(!b||b.ok===false||b.mine){VSAD_DONE.push(x.tg);continue}const os=(b.opts||[]).filter(o=>!o.sponsor);if(os.length<2)continue;
    const o1=os.splice(Math.floor(Math.random()*os.length),1)[0],o2=os[Math.floor(Math.random()*os.length)];
    const cp=await rpc('cf_parody_get',{tg:x.tg}).catch(()=>({}))||{};DUEL={kind:'ad',pk:'ad:'+x.tg,t:x.t,tg:x.tg,a:o1,b:o2,cp,res:null,hi2:null,t0:performance.now()};track&&track('vs_special',{t:x.t.id,m:{k:'ad'}});return true}}}catch(e){console.error(e)}
 return false};
(function(){const f=vsStreakHTML;vsStreakHTML=function(){const nx=VSROT_L[VSROT[(VS_N+1)%VSROT.length]];
 return f.apply(this,arguments).replace(/<div class="vstk-s">[\s\S]*?<\/div>/,`<div class="vstk-s nx"><small>다음 판</small><span>${nx}</span></div>`)}})();
(function(){const f=vsRenderSpecial;vsRenderSpecial=function(box){const d=DUEL;if(d&&(d.kind==='cf'||d.kind==='ad'))return xkRender(box,d);return f.apply(this,arguments)}})();
function xkRender(box,d){const R=d.res,h=d.hi2,cls=k=>R?(R.pick===k?'win':'lose'):h?(h===k?'hi':'dim'):'idle';
 const pct=k=>R&&R.pa!=null?(k==='a'?R.pa:100-R.pa):null;
 const tag=k=>`${R&&pct(k)!=null?`<span class="xk-pc num">${R.n!=null&&R.n<LOWN?Math.round(pct(k)/100*R.n)+'표':pct(k)+'%'}</span>`:''}${!R&&d.kind==='ad'?'<span class="xk-pc num" aria-hidden="true" style="visibility:hidden">0%</span>':''}${!R&&h===k?'<span class="ch-ask">한 번 더 탭하면 확정</span>':''}${R&&R.pick===k?'<span class="ch-pick">PICK!</span>':''}`;
 let hd,body;
 if(d.kind==='cf'){const c=d.cf,card=(k,p)=>{const u=cfdPh(p.name);return `<button class="xk-c ${cls(k)}" data-act="xkp" data-v="${k}" aria-label="${esc(cfdNm(p.name))} 고르기"><span class="xk-ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<i>${esc(cfdNm(p.name)[0]||'')}</i>`}</span><b class="xk-nm">${esc(cfdNm(p.name))}</b>${tag(k)}</button>`};
  hd=`<a>CF 캐스팅</a><b>${esc(c.cat_label)} 광고, 누가 더 찰떡?</b>`;
  body=`<div class="xk-brief"><small>광고주 브리프</small><p>${esc(cfdBrief(c))}</p></div><div class="xk-pair">${card('a',c.a)}<span class="xk-vs">VS</span>${card('b',c.b)}</div>`}
 else{const t=d.t,po=(()=>{const u=(typeof hubPoster==='function'&&hubPoster(t))||'';return u?(/image\.tmdb\.org/.test(u)?ckSz(u,'w780'):u):c2GenPoster(t)})(),card=(k,o)=>{const cp=(d.cp||{})[o.id]||'';return `<button class="xk-o ${cls(k)}${cp?' has-cp':''}" data-act="xkp" data-v="${k}"><small>${esc(o.label)} 광고</small>${cp?`<q class="xk-cp">${esc(cp)}</q>`:`<b>${esc(o.label)}</b>`}${tag(k)}</button>`};
  hd=`<a href="#${esc(t.id)}">《${esc(t.title)}》</a><b>가장 어울리는 광고는?</b>`;
  body=`<div class="xk-po" style="--po:url('${esc(po)}')"><i role="img" aria-label="《${esc(t.title)}》 포스터"></i></div><div class="xk-ops">${card('a',d.a)}<span class="xk-vs">VS</span>${card('b',d.b)}</div>`}
 const res=R?(d.kind==='cf'?`<p class="xk-res">${R.n<=1?'첫 표를 던졌어요. 다음 사람을 기다려요':R.n<LOWN?`지금까지 ${R.n}명이 골랐어요. 표가 더 모이면 흐름이 보여요`:`${fmt(R.n)}명 중 ${Math.max(R.pa,100-R.pa)}%가 ${esc(cfdNm((R.pa>=50?d.cf.a:d.cf.b).name))}`}</p>`:`<p class="xk-res">${R.top&&R.nt>=LOWN?`이 작품 광고 1위는 ${esc(R.top.label)} ${R.top.pct}%`:R.nt>1?`지금까지 ${R.nt}표가 모였어요. 표가 더 모이면 흐름이 보여요`:'첫 표를 던졌어요'} <a href="#${esc(d.t.id)}">상상 CF 전체 보기</a></p>`):'';
 box.innerHTML=`<div class="vsf xk xk-${d.kind}"><div class="vsf-hd">${hd}</div>${body}${res}${vsStreakHTML()}
 <div class="hc-bar vsf-bar${R?' one':''}">${R?'<button class="hb main" data-act="vsNext">다음 대결<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>':'<button class="hb" data-act="xkBad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14V4M7 14l4 6c1.1 0 2-.9 2-2v-3h5.3a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.1 4H7M7 14H4V4h3"/></svg>둘 다 별로</button><button class="hb main" data-act="vsNext">다른 대결<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'}</div></div>`}
document.addEventListener('click',async e=>{const d=DUEL;if(!d||(d.kind!=='cf'&&d.kind!=='ad'))return;const b=e.target.closest('[data-act="xkp"]');
 if(!b){if(d.hi2&&!d.res&&e.target.closest('#duel')&&!e.target.closest('[data-act]')){d.hi2=null;renderDuel()}return}
 e.preventDefault();if(d.res||d.busy)return;const k=b.dataset.v;if(d.hi2!==k){d.hi2=k;try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}typeof vsMorph==='function'?vsMorph(renderDuel):renderDuel();return}/* 12/13 David: 두 번 탭으로 확정 */
 d.busy=true;try{if(d.kind==='cf'){const c=d.cf,pick=(k==='a'?c.a:c.b).id;const r=await rpc('cf_duel_vote',{cat:c.cat,a:c.a.id,b:c.b.id,pick,dev:CFD});
   d.res={pick:k,pa:r&&r.n?+r.a_pct:(k==="a"?100:0),n:r?+r.n||0:0};track&&track('cf_duel_vote',{m:{cat:c.cat,pick,via:'vs'}})}
  else{const o=k==='a'?d.a:d.b,bd=await rpc('cf_vote_set',{tg:d.tg,cat:o.id,dev:CFD});const os=(bd&&bd.opts)||[],pa=+((os.find(x=>x.id===d.a.id)||{}).pct||0),pb=+((os.find(x=>x.id===d.b.id)||{}).pct||0);
   const na=+((os.find(x=>x.id===d.a.id)||{}).n||0),nb=+((os.find(x=>x.id===d.b.id)||{}).n||0),nt=os.reduce((s,x)=>s+(+x.n||0),0);
   d.res={pick:k,n:na+nb,nt,pa:pa+pb?Math.round(pa/(pa+pb)*100):(k==='a'?100:0),top:os[0]||null};VSAD_DONE.push(d.tg);VSAD_DONE=VSAD_DONE.slice(-200);try{localStorage.setItem('vsAdDone',JSON.stringify(VSAD_DONE))}catch(x){}
   if(typeof CF!=='undefined'&&CF.b)CF.b[d.tg]=bd;track&&track('cf_vote',{m:{tg:d.tg,cat:o.id,via:'vs'}})}
  STREAK++;try{navigator.vibrate&&navigator.vibrate([12,40,24])}catch(x){}renderDuel()}catch(x){toast(errMsg(x))}finally{d.busy=false}});
/* 결과를 본 뒤 1.5초(VSF_AUTO)면 다음 판으로(배역 대결과 같은 방식). 결과 화면이나 공유 버튼을 누르면 멈추고, 공유 시트가 열려 있으면 넘기지 않음(12/7) */
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const d=DUEL;if(d&&d.kind&&d.res&&!d.res.bad&&!d.stay){
  if(!d._at){d._at=performance.now();d._t=setTimeout(()=>{if(DUEL===d&&!d.stay&&curView()==='vs'&&!document.hidden&&!document.querySelector('#shSheet.on')){DUEL=null;newDuel(false).then(()=>renderDuel())}},VSF_AUTO)}}}catch(e){}return r}})();
document.addEventListener('click',e=>{const d=DUEL;if(!d||!d.kind||!d.res||!d._t||d.stay)return;if(!e.target.closest('#duel,#shSheet,[data-act="vsshare"]')||e.target.closest('[data-act="vsNext"]'))return;
 /* 12/12: 고른 뒤 사진을 한 번 더 누르는 일이 흔해 자동 넘김이 멈췄음(커플 대결). 사진, 카드 칸을 누른 것은 멈춤으로 보지 않음 */
 if(e.target.closest('.fight,.xk-pair,.cfd-pair,[data-act="c2sp"],[data-cfd="pick"]'))return;d.stay=true;clearTimeout(d._t)},true);
/* ===== 12/5 나 탭 "내 캐스팅 성향": 내 표로 성향을 글로 풀어 주고, 아직 안 고른 판 중 나에게 맞는 판을 이유와 함께 추천(my_taste 176) ===== */
(function(){const f=renderUser;renderUser=function(d){f.apply(this,arguments);try{if(d&&d.me)tasteMount()}catch(e){console.error(e)}}})();
const TCAT=id=>((typeof CATS!=='undefined'&&CATS.find(c=>c.id===id))||{}).name||'';
async function tasteMount(){const pg=document.querySelector('.pg.user');if(!pg||pg.querySelector('#meTaste'))return;
 const box=document.createElement('section');box.id='meTaste';box.className='me-taste';box.innerHTML='<p class="mt-ld">내 표를 읽는 중이에요</p>';
 const lad=pg.querySelector('#meLad');(lad&&lad.parentNode?lad.parentNode.insertBefore(box,lad.nextSibling):(pg.querySelector('#meId')||pg).prepend(box));
 let T=null;try{T=await rpc('my_taste',{lim:3})}catch(e){}
 if(!T||!(+T.votes)){box.innerHTML=`<div class="mt-hd"><small>내 캐스팅 성향</small><b>아직 읽을 표가 없어요</b></div><p class="mt-p">배역 투표를 3번만 해도 내가 어떤 캐스팅을 좋아하는지 여기서 풀어 드려요.</p><a class="mt-go" href="#cast">배역 투표하러 가기</a>`;return}
 const n=+T.votes,fav=T.fav||[],gen=(T.genres||[]).map(x=>x.g).filter(g=>!/&/.test(g)),cats=T.cats||[];
 const subP=Math.round(+T.sub/Math.max(1,+T.lead+ +T.sub)*100),top1P=Math.round(+T.top1/n*100),explore=Math.round(+T.actors/n*100);
 const origP=+T.orig_n?Math.round(+T.orig_same/+T.orig_n*100):null;
 /* 성향 이름: 민심 일치와 탐험 정도 두 축 */
 const type=top1P>=60?(explore>=80?['민심 사냥꾼','모두가 고를 배우를 먼저 알아보면서도 매번 새 얼굴을 찾아요']:['민심 저격수','전체 1위와 내 픽이 자주 겹쳐요. 촉에서 강할 타입']):top1P<=30?(explore>=80?['소신 탐험가','1위와 상관없이 매 판 새로운 배우를 밀어요']:['원픽 소신파','남들이 뭐라든 믿는 배우를 끝까지 밀어요']):(explore>=80?['균형 큐레이터','민심과 소신 사이에서 작품마다 다른 얼굴을 골라요']:['단골 캐스팅 감독','믿는 배우를 여러 작품에 다시 불러요']);
 const lines=[];
 if(fav.length&&+fav[0].n>=2)lines.push(`가장 많이 부른 배우는 <a class="tst-a" href="#a/${encodeURIComponent(fav[0].name)}"><b>${esc(dnS(fav[0].name))}</b></a>, ${+fav[0].n}개 배역에 이 배우를 골랐어요.`);
 lines.push(`던진 표 ${n}개 중 <b>${top1P}%</b>가 지금 전체 1위와 같아요.`);
 if(gen.length)lines.push(`<b>${esc(gen.slice(0,2).join(', '))}</b> 작품에 표가 가장 많아요.`);
 if(cats.length&&TCAT(cats[0].cat)){const c=TCAT(cats[0].cat),cc=c.charCodeAt(c.length-1),jg=cc>=0xac00&&cc<=0xd7a3&&(cc-0xac00)%28?'을':'를';lines.push(`판 종류로는 <b>${esc(c)}</b>${jg} 제일 즐겨요.`)}
 lines.push(subP>=45?`서브 배역에도 표의 <b>${subP}%</b>를 줘요. 서브병이 살짝 있는 편.`:`표의 <b>${100-subP}%</b>가 주연에 몰려요. 주인공에 진심인 편.`);
 if(origP!=null&&+T.orig_n>=3)lines.push(origP>=30?`원작 배우를 다시 고른 비율이 ${origP}%, 원작 존중파예요.`:`원작 배우 대신 새 얼굴을 고른 게 ${100-origP}%, 재해석을 즐겨요.`);
 const often=nm=>fav.some(f=>f.name===nm&&+f.n>=2);const why=x=>x.favs?`내가 ${String(x.favs).split(', ').some(often)?'자주 ':''}고른 ${esc(String(x.favs).split(', ').slice(0,2).map(s=>dnS(s)).join(', '))} 후보가 있어요`:x.gn>0?`내가 좋아하는 ${esc(gen.slice(0,2).join(', ')||'장르')} 작품이에요`:x.samecat?`즐겨 하는 ${esc(TCAT(x.cat)||'판')}이에요`:'아직 안 해 본 새 판이에요';
 const nx=(T.next||[]).map(x=>`<a class="mt-nx" href="#${esc(x.tid)}"><span class="mt-po"${x.poster?` style="background-image:url('${esc(String(x.poster).replace(/\/t\/p\/w\d+\//,'/t/p/w342/'))}')"`:''}>${x.poster?'':esc(x.title.slice(0,6))}</span><b>${esc(x.title)}</b><small>${why(x)}</small></a>`).join('');
 box.innerHTML=`<div class="mt-hd"><small>내 캐스팅 성향</small><b>${type[0]}</b><span>${type[1]}</span></div>
 <div class="mt-st"><div><b>${top1P}%</b><small>전체 1위와 일치</small></div><div><b>${explore}%</b><small>매번 다른 배우</small></div><div><b>${subP}%</b><small>서브 배역 표</small></div></div>
 <ul class="mt-ls">${lines.map(l=>`<li>${l}</li>`).join('')}</ul>
 ${nx?`<div class="mt-sub">나에게 맞는 다음 판</div><div class="mt-row">${nx}</div>`:''}
 <button class="mt-more" data-act="upg" data-k="report">자세한 리포트 보기</button>`;
 try{track('me_taste',{m:{n}})}catch(e){}}
/* ================= 12/6 David 결정: 나 탭 개편 =================
   나 탭에 들어올 이유 순서대로: 1) 명함(작게, 단계 한 줄, 톱니에 설정, 초대, 로그아웃) 2) 새로 온 것 줄(지난 방문 뒤 생긴 것만)
   3) 세 탭(캐스팅 감독, 매니지먼트 대표, 기록)을 바로 아래에, 스크롤해도 위에 붙음. 처음엔 마지막으로 본 탭
   캐스팅 감독: 내 캐스팅 성향, 감독 등급과 퀘스트, 이어서 고르기, 내 캐스팅 팀 / 매니지먼트 대표: 판타지 리그, 최애 배우 로스터, 팬 캘린더 / 기록: 주간 결산, 업적, 메뉴 */
const MEN={seen:null,html:null,pg:null};
function meLayout(){const pg=document.querySelector('.pg.user');if(!pg)return;const card=pg.querySelector('.c2me'),id=pg.querySelector('#meId');if(!card||!id)return;
 /* 1) 명함: 톱니, 단계 막대는 명함 안으로 */
 const top=card.querySelector('.top');if(top&&!top.querySelector('.me-gear'))top.insertAdjacentHTML('beforeend','<button class="me-gear" data-act="megear" aria-label="설정, 친구 초대, 로그아웃"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>');
 const lad=pg.querySelector('#meLad');if(lad&&lad.parentNode!==card){lad.classList.add('in-card');card.appendChild(lad)}
 /* 2) 새로 온 것 줄 */
 let nw=pg.querySelector('#meNew');if(!nw){nw=document.createElement('section');nw.id='meNew';delete nw.dataset.mt;nw.className='me-new';card.after(nw);if(MEN.pg===pg&&MEN.html)nw.innerHTML=MEN.html;else{MEN.pg=pg;meNewLoad(nw)}}
 if(nw.dataset.mt)delete nw.dataset.mt;{let du=nw;for(const k of ['meDna','meDuo']){const x=du.nextElementSibling;if(x&&x.id===k)du=x}if(du.nextElementSibling!==id)du.after(id)}/* 12/14: 새로 온 것 → DNA 명함 → 우리 팀 → 탭 순서 */
 /* 3) 세 탭을 맨 위로, 성향 카드는 캐스팅 감독, 팬 캘린더는 매니지먼트 대표 */
 const sw=id.querySelector('.me-sw');if(sw&&id.firstElementChild!==sw)id.prepend(sw);
 const tst=id.querySelector('#meTaste');if(tst){tst.dataset.mt='dir';if(sw&&sw.nextElementSibling!==tst)sw.after(tst)}
 const cal=id.querySelector('.me-cal'),mgr=id.querySelector('#meMgr');if(cal){cal.dataset.mt='mgr';if(mgr&&mgr.nextElementSibling!==cal)mgr.after(cal)}}
async function meNewLoad(box){let seen=0;try{seen=+localStorage.getItem('dc_me_seen')||0}catch(e){}if(!seen)seen=Date.now()-7*864e5;
 try{localStorage.setItem('dc_me_seen',String(Date.now()))}catch(e){}
 const chips=[],un=(typeof NOTICES!=='undefined'&&NOTICES?NOTICES.filter(x=>!x.read).length:0);
 try{const m=await rpc('pm_mine',{});if(typeof PM!=='undefined')PM.mine=m;const n=((m&&m.bets)||[]).filter(b=>b.settled_at&&new Date(b.settled_at)>seen).length;if(n)chips.push(['ck',`정산된 촉 ${n}`,'결과 보기'])}catch(e){}
 try{const fav=((await rpc('my_fan_actors',{}))||[]).map(x=>x.name);if(fav.length){const L=await rpc('news_feed',{lim:20,who:fav})||[];const n=L.filter(x=>x.pub&&new Date(x.pub)>seen).length;if(n)chips.push(['nw',`내 배우 소식 ${n}`,'지금 소식'])}}catch(e){}
 try{const D=(typeof DECK!=='undefined'&&DECK)||[],now=Date.now(),sn=(TOPICS||[]).filter(t=>isOpen(t)&&new Date(t.closes_at)>now&&new Date(t.closes_at)-now<864e5&&((D.find(d=>d.id===t.id)||{roles:[]}).roles||[]).some(r=>r.mine)).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at));MEN.soon=sn.map(t=>t.id);if(sn.length)chips.push(['soon',sn.length>1?`내가 고른 판 ${sn.length}개 결과가 내일`:`《${sn[0].title}》 결과가 내일`,(D.find(d=>d.id===sn[0].id)||{roles:[]}).roles.some(r=>!r.mine)?'남은 배역 마저 고르기':'판 보기'])}catch(e){}
 if(un)chips.push(['bell',`새 알림 ${un}`,'알림 보기']);
 const h=chips.length?`<b class="mn-h">지난 방문 뒤 새로 온 것</b><div class="mn-row">${chips.map(([k,t,s])=>`<button class="mn-c" data-act="menew" data-k="${k}"><b>${esc(t)}</b><small>${s} ›</small></button>`).join('')}</div>`:`<p class="mn-e">지난 방문 뒤 새로 온 소식은 없어요</p>`;
 MEN.html=h;if(box.isConnected)box.innerHTML=h}
function meGoTab(t){try{localStorage.setItem('meTab',t)}catch(e){}if(typeof meApply==='function')meApply()}
document.addEventListener('click',e=>{const g=e.target.closest('[data-act="megear"]');if(g){e.preventDefault();
  dSheet('설정',`<div class="me-set"><button class="b" data-act="nickOpen">닉네임 변경</button><button class="b" data-act="avPick">아바타 바꾸기</button><button class="b" data-act="meset" data-k="taste">취향과 한 줄 소개 수정</button><button class="b" data-act="meset" data-k="inv">친구 초대</button><button class="b" data-act="logout">로그아웃</button><small>${esc(cvRealMail(USER&&USER.email))}</small></div>`);return}
 const s=e.target.closest('[data-act="meset"]');if(s){e.preventDefault();dSheetClose();meGoTab('rec');if(s.dataset.k==='taste'){showUpg('taste');setTimeout(()=>{const x=document.querySelector('.dpg[data-pg="taste"]');if(x)x.scrollIntoView({behavior:'smooth',block:'start'})},60)}else{setTimeout(()=>{const x=document.getElementById('invBox');if(x)x.scrollIntoView({behavior:'smooth',block:'start'})},60)}return}
 if(e.target.closest('#dSheet [data-act="nickOpen"],#dSheet [data-act="logout"],#dSheet a[href="#welcome"]'))setTimeout(()=>{try{dSheetClose()}catch(x){}},30);
 const c=e.target.closest('[data-act="menew"]');if(!c)return;e.preventDefault();const k=c.dataset.k;try{track('me_new',{m:{k}})}catch(x){}
 if(k==='soon'){const id=(MEN.soon||[])[0];if(id)hashGo(id);return}/* 12/12: 내가 표를 낸 판이 하루 안에 마감 */
 if(k==='ck'){if(typeof CK!=='undefined'){CK.v='mine';CK.auto=0;CK.mineAt=Date.now()}hashGo('pm');return}
 if(k==='nw'){if(typeof NW!=='undefined'){NW.f='fav';NW.fav=null}hashGo('talk');return}
 if(k==='bell'){meGoTab('rec');showUpg('bell');setTimeout(()=>{const x=document.querySelector('.dpg[data-pg="bell"]');if(x)x.scrollIntoView({behavior:'smooth',block:'start'})},60)}});
setInterval(()=>{if(typeof PAGE!=='undefined'&&PAGE&&PAGE.kind==='u')meLayout()},500);
/* 12/6 David: 하단 탭을 옮길 때 라임 원이 예전 탭 자리에서 새 탭으로 미끄러져 이동(탭 막대는 다시 그려지므로 원은 따로 두고 위치만 옮김) */
const TBI={x:null};
function tbIndicator(){const bar=document.getElementById('tabbar');if(!bar)return;const a=bar.querySelector('a.on');let ind=bar.querySelector('.tb-ind');
 if(!ind){ind=document.createElement('i');ind.className='tb-ind';ind.setAttribute('aria-hidden','true');bar.prepend(ind);if(TBI.x!=null){ind.style.transition='none';ind.style.setProperty('--x',TBI.x+'px');ind.style.opacity='1'}}
 if(!a){ind.style.opacity='0';return}
 /* 탭바가 연달아 다시 그려지면 앞선 예약이 떨어져 나간 요소(좌표 0)를 재서 원이 맨 왼쪽에서 출발했음. 실행 때 지금 붙어 있는 요소를 다시 찾고, 예약은 하나만 */
 if(TBI.raf)cancelAnimationFrame(TBI.raf);
 const go=()=>{TBI.raf=0;const a=bar.querySelector('a.on'),ind=bar.querySelector('.tb-ind');if(!a||!ind||!a.isConnected)return;const br=bar.getBoundingClientRect(),ar=a.getBoundingClientRect();if(!ar.width)return;const x=ar.left-br.left+ar.width/2;
  if(TBI.x==null||matchMedia('(prefers-reduced-motion: reduce)').matches){ind.style.transition='none';ind.style.setProperty('--x',x+'px');ind.style.opacity='1';TBI.x=x;return}
  ind.style.transition='none';ind.style.setProperty('--x',TBI.x+'px');ind.style.opacity='1';void ind.offsetWidth;
  ind.style.transition='';ind.style.setProperty('--x',x+'px');ind.style.setProperty('--tbr',Math.round(x*.9)+'deg');TBI.x=x;
  a.classList.add('tb-rise');requestAnimationFrame(()=>requestAnimationFrame(()=>a.classList.remove('tb-rise')))};
 TBI.raf=requestAnimationFrame(go)}
(function(){const f=renderTabbar;renderTabbar=function(){const r=f.apply(this,arguments);try{tbIndicator()}catch(e){}return r}})();
addEventListener('resize',()=>{TBI.x=null;try{tbIndicator()}catch(e){}});
/* 닉네임 창이 열리면 지금 로그인한 계정 이메일을 보여 줌(다른 계정으로 바꾸려는 사람이 확인하게) */
new MutationObserver(()=>{const m=document.getElementById('nickModal'),w=document.getElementById('nickWho');if(m&&w&&m.classList.contains('on')){const t=USER&&cvRealMail(USER.email)?cvRealMail(USER.email)+'로 로그인 중':'';if(w.textContent!==t)w.textContent=t}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
/* 12/6 David 결정: 첫 로그인 뒤에는 닉네임과 필수 동의를 마쳐야 넘어감("나중에" 없음). 빠져나가는 길은 "로그아웃하고 다른 계정으로"뿐.
   로그인했는데 프로필이 없으면 어느 화면에서든 닉네임 창을 다시 띄움 */
const NKW={n:0};setInterval(()=>{if(typeof USER==='undefined'||typeof PROF==='undefined')return;const m=document.getElementById('nickModal');if(!m)return;/* 12/12: 프로필 조회가 끝나기 전(느린 접속)에는 띄우지 않음. 조회 실패면 다시 시도하고 창을 띄우지 않음 */const must0=!!(window.__profOk&&USER&&!PROF&&!USER.is_anonymous);/* 12/8 익명 계정(AI 짝꿍과 시작)은 자동 닉네임이라 강제 창을 띄우지 않음 *//* 12/7: 프로필을 불러오는 중에 창이 떠서 닫히지 않던 문제. 두 번 연속(1.6초) 비어 있을 때만 띄우고, 프로필이 오면 우리가 띄운 창은 닫음 */
 NKW.n=must0?NKW.n+1:0;const must=NKW.n>=2;if(!must0&&m.classList.contains('must-on')){m.classList.remove('on','must-on','must')}
 m.classList.toggle('must',must);if(must&&!m.classList.contains('on')){m.classList.add('must-on');try{if(typeof fillConsent==='function')fillConsent()}catch(e){}m.classList.add('on');const i=document.getElementById('nickIn');if(i&&!i.value)i.focus()}
 if(must&&!m.querySelector('.nick-must')){const h=m.querySelector('#nickH');if(h)h.insertAdjacentHTML('afterend','<p class="nick-must">처음 오셨네요. 닉네임과 필수 동의를 마치면 투표, VS 한판, 촉을 모두 할 수 있어요</p>')}},800);

/* 12/6 David: 캐스팅 첫 화면(스크롤 없이)에서 다음 배역, 후보 추가, 다음 작품 버튼이 하단 탭바에 가리지 않게.
   그린 뒤 버튼 줄 아래끝이 탭바 위보다 내려가면 그만큼 카드 높이(--ch)를 줄임(최소 180px) */
function hcFit(){const hc=document.querySelector('.hc'),bar=hc&&hc.querySelector('.hc-bar');if(!bar)return;
 const tb=document.getElementById('tabbar'),tr=tb&&tb.getClientRects().length?tb.getBoundingClientRect():null,ind=document.querySelector('.tb-ind'),ir=ind&&ind.getClientRects().length?ind.getBoundingClientRect():null,lim=Math.min(tr&&tr.top>innerHeight*.5?tr.top:innerHeight,ir&&ir.top>innerHeight*.5?ir.top:innerHeight)-8;/* 12/11 점검: 솟은 탭 원 위까지(전엔 탭바 위까지라 375x667에서 원이 다음 배역 버튼을 가렸음) */
 if(!hc.dataset.ch0)hc.dataset.ch0=parseFloat(hc.style.getPropertyValue('--ch'))||300;
 const setCh=n=>{hc.style.setProperty('--ch',n+'px');hc.style.setProperty('--cw',Math.round(Math.min(n*.66,(hc.clientWidth||innerWidth)*.6))+'px')};
 hc.classList.remove('tight');setCh(+hc.dataset.ch0);
 const fit=min=>{hc.style.minHeight=Math.max(300,Math.round(lim-(hc.getBoundingClientRect().top+scrollY)))+'px';
  for(let k=0;k<3;k++){const over=bar.getBoundingClientRect().bottom+scrollY-lim;if(over<=2)return true;
   const ch=parseFloat(hc.style.getPropertyValue('--ch'));if(ch<=min)return false;setCh(Math.max(min,Math.round(ch-over-2)))}
  return bar.getBoundingClientRect().bottom+scrollY-lim<=2};
 /* 낮은 화면: 카드가 너무 작아지기 전에 실시간 줄과 안내 한 줄을 접고 위 동그라미 줄을 줄임 */
 if(!fit(230)){hc.classList.add('tight');setCh(+hc.dataset.ch0);fit(160)}}
(function(){if(typeof renderDeckC!=='function')return;const f=renderDeckC;renderDeckC=function(){const r=f.apply(this,arguments);try{hcFit();requestAnimationFrame(hcFit);setTimeout(hcFit,400);setTimeout(hcFit,1600);setTimeout(hcFit,3500)}catch(e){}return r}})();
/* 12/11 점검: 캐스티 추천 칸처럼 늦게 붙는 칸이 생기면 다시 맞춤 */
(function(){let t=0;new MutationObserver(ms=>{if(!ms.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&n.closest&&n.closest('.hc')&&!n.closest('.hc-bar'))))return;clearTimeout(t);t=setTimeout(()=>{try{hcFit()}catch(e){}},120)}).observe(document.body,{childList:true,subtree:true})})();
addEventListener('resize',()=>{try{hcFit()}catch(e){}});
/* 12/6 David: 탐색 > 작품 "어떤 작품을 캐스팅할까요" 칩 줄. 고른 칩 자리에서 멈추고(다시 그려도 가로 위치 유지),
   오른쪽으로 계속 밀면 다시 "전체"가 이어서 나오게(칩 묶음을 한 번 더 붙여 끝없이 돌게) */
const C2CH={x:0};
function c2chLoop(){document.querySelectorAll('.c2chips:not([data-loop])').forEach(el=>{el.dataset.loop='1';
 if(!el.parentNode.classList.contains('c2cw')){const w=document.createElement('div');w.className='c2cw';el.replaceWith(w);w.appendChild(el);
  w.insertAdjacentHTML('beforeend','<button type="button" class="c2c-nx" aria-label="다른 작품 종류 더 보기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>');
  w.querySelector('.c2c-nx').addEventListener('click',()=>{el.style.scrollBehavior='smooth';el.scrollLeft+=Math.round(el.clientWidth*.6);setTimeout(()=>el.style.scrollBehavior='auto',500)})}
 if(!C2CH.nudged&&!C2CH.x){C2CH.nudged=1;setTimeout(()=>{el.style.scrollBehavior='smooth';el.scrollLeft=56;setTimeout(()=>{el.scrollLeft=0;setTimeout(()=>el.style.scrollBehavior='auto',500)},650)},900)}
 const orig=[...el.children];if(orig.length<3)return;
 orig.forEach(c=>{const k=c.cloneNode(true);k.setAttribute('aria-hidden','true');k.tabIndex=-1;k.classList.add('c2-dup');el.appendChild(k)});
 const span=()=>{const d=el.querySelector('.c2-dup');return d?d.offsetLeft-orig[0].offsetLeft:0};
 el.style.scrollBehavior='auto';el.scrollLeft=C2CH.x;
 el.addEventListener('scroll',()=>{const w=span();if(w>0&&el.scrollLeft>=w)el.scrollLeft-=w;C2CH.x=el.scrollLeft},{passive:true});
 el.addEventListener('click',()=>{C2CH.x=el.scrollLeft},true)})}
new MutationObserver(()=>{if(document.querySelector('.c2chips:not([data-loop])'))c2chLoop()}).observe(document.body,{childList:true,subtree:true});
/* 12/6 David: 작품 제안 입구를 하나로. 탐색의 "보고 싶은 작품 제안하기"와 아래 "새 주제 제안하기" 폼을 없애고
   "보고 싶은 작품이 없나요?"(작품 제안판 #props) 하나만 남김. 바로 판을 여는 폼(propose_topic3, 300P 이상)은 제안판 안 아래로 옮김 */
(function(){if(typeof ppRender!=='function')return;const f=ppRender;ppRender=function(){const pb=document.getElementById('propBox'),bx=document.getElementById('ppView');if(pb&&bx&&bx.contains(pb))document.body.appendChild(pb);const r=f.apply(this,arguments);try{ppDirect()}catch(e){}return r}})();
function ppDirect(){const box=document.getElementById('ppView'),pb=document.getElementById('propBox');if(!box||!pb||curView()!=='props')return;
 const ok=!!(typeof PROF!=='undefined'&&PROF&&(PROF.fame||0)>=300);let w=box.querySelector('.pp-direct');
 if(!ok){if(w)w.remove();return}
 if(!w){box.insertAdjacentHTML('beforeend','<div class="pp-direct"><p class="pp-dh"><b>캐스팅 덕후 이상은 바로 판을 열 수 있어요</b>공감을 기다리지 않고 작품과 배역을 직접 올려요</p></div>');w=box.querySelector('.pp-direct')}
 if(pb.parentNode!==w)w.appendChild(pb);
 pb.querySelector('summary').textContent='바로 판 열기'}
(function(){const f=navSpecial;navSpecial=function(h){if(h==='make'){location.replace('#props');setTimeout(()=>{const pb=document.querySelector('#ppView #propBox');if(pb){pb.open=true;pb.scrollIntoView({behavior:'smooth'})}},600);return}return f.apply(this,arguments)}})();
/* 12/6 알림 "내 페이지에서 취향 고치기": 이미 내 페이지면 주소가 그대로라 아무 일도 없었음. 내 페이지로 간 뒤 취향 칸을 열고 그 자리로 */
document.addEventListener('click',e=>{const a=e.target.closest('[data-act="tasteGo"]');if(!a)return;e.preventDefault();
 const bell=a.closest('details');if(bell)bell.open=false;const h=a.getAttribute('href');if(location.hash!==h)hashGo(h);
 let n=0;const go=()=>{const pg=document.querySelector('.pg.user');if(pg&&typeof meGoTab==='function'){try{meGoTab('rec')}catch(x){}if(typeof showUpg==='function')showUpg('taste');setTimeout(()=>{const x=document.querySelector('.dpg[data-pg="taste"]');if(x)x.scrollIntoView({behavior:'smooth',block:'start'})},80)}else if(n++<20)setTimeout(go,200)};setTimeout(go,150)},true);
/* 12/6 David: 명함에 한 줄 소개(닉네임 바로 아래)와 원형 링 안 아바타(프리셋 12개 또는 직접 올린 사진). profiles.avatar, set_avatar(193) */
/* 프리셋 아바타 12종: 캐스팅 세계의 역할 캐릭터(직접 그린 원본, 실존 인물 아님). [이름, 배경, 피부, 머리색, 옷, 머리 모양, 소품] */
const AV_HAIR={short:'<path d="M32 44C30 24 70 24 68 44C64 34 56 31 50 31S36 34 32 44Z"/>',bob:'<path d="M30 48C27 22 73 22 70 48V58C66 52 66 42 62 37C54 41 44 39 36 36C34 43 34 52 30 58Z"/>',
 long:'<path d="M31 46C29 21 71 21 69 46L72 74C65 70 66 52 64 40C55 38 45 38 36 40C34 54 35 70 28 74Z"/>',bun:'<circle cx="50" cy="22" r="8"/><path d="M32 44C30 25 70 25 68 44C64 35 56 32 50 32S36 35 32 44Z"/>',
 curly:'<circle cx="36" cy="34" r="8"/><circle cx="45" cy="28" r="8"/><circle cx="55" cy="28" r="8"/><circle cx="64" cy="34" r="8"/><circle cx="33" cy="43" r="5"/><circle cx="67" cy="43" r="5"/>',
 slick:'<path d="M32 42C31 25 69 23 69 40C61 30 46 28 36 34C34 36 33 39 32 42Z"/>',none:''};
const AV_ACC={
 beret:'<path d="M29 36C31 22 65 18 72 31C62 30 42 31 29 36Z" fill="#C0392B"/><circle cx="58" cy="21" r="2.5" fill="#C0392B"/><path d="M70 74l14-6v14z" fill="#F5F5F5"/><path d="M70 74l14-6" stroke="#0A0A0A" stroke-width="1.2" fill="none"/>',
 shades:'<rect x="35" y="40" width="13" height="8" rx="3.5" fill="#111"/><rect x="52" y="40" width="13" height="8" rx="3.5" fill="#111"/><path d="M48 43h4" stroke="#111" stroke-width="2"/><path d="M71 22l2 4 4 .6-3 2.8.8 4.2-3.8-2-3.8 2 .8-4.2-3-2.8 4-.6z" fill="#FFE36E"/>',
 glasses:'<circle cx="43" cy="45" r="5.5" fill="none" stroke="#111" stroke-width="2"/><circle cx="57" cy="45" r="5.5" fill="none" stroke="#111" stroke-width="2"/><path d="M48.5 45h3" stroke="#111" stroke-width="2"/><path d="M60 84l14-14 3 3-14 14z" fill="#F2C14E"/>',
 phones:'<path d="M30 46C30 22 70 22 70 46" fill="none" stroke="#222" stroke-width="4"/><rect x="25" y="42" width="8" height="13" rx="4" fill="#222"/><rect x="67" y="42" width="8" height="13" rx="4" fill="#222"/>',
 cap:'<path d="M31 38C31 24 69 24 69 38Z" fill="#2E86DE"/><path d="M31 38H20C22 34 26 33 31 34Z" fill="#1B5FA6"/><path d="M40 60l4 3M60 60l-4 3" stroke="#B33" stroke-width="1.6"/>',
 cam:'<path d="M31 38C31 24 69 24 69 38Z" fill="#333"/><rect x="62" y="72" width="22" height="15" rx="3" fill="#2b2b2b"/><circle cx="73" cy="79.5" r="5" fill="#5DADE2"/><rect x="66" y="68" width="8" height="5" rx="1" fill="#2b2b2b"/>',
 light:'<rect x="77" y="58" width="4" height="30" rx="2" fill="#333"/><circle cx="79" cy="54" r="8" fill="#FF5C8A"/><circle cx="79" cy="54" r="12" fill="#FF5C8A" opacity=".25"/><path d="M35 54l2 1M63 54l-2 1" stroke="#E87" stroke-width="2"/>',
 crown:'<path d="M35 30l4-12 6 8 5-11 5 11 6-8 4 12z" fill="#F2C14E" stroke="#B8860B" stroke-width="1"/><circle cx="50" cy="16" r="2" fill="#E74C3C"/>',
 pencil:'<path d="M66 30l8-14 3 2-8 14z" fill="#F2C14E"/><path d="M74 16l3 2 1-4z" fill="#333"/><rect x="40" y="78" width="20" height="12" rx="1" fill="#fff" opacity=".9"/><path d="M43 82h14M43 86h10" stroke="#999" stroke-width="1.2"/>',
 sprout:'<path d="M50 31V20" stroke="#3B8F3B" stroke-width="2.5"/><path d="M50 22C44 22 40 18 40 13 46 13 50 16 50 22Z" fill="#6CC04A"/><path d="M50 20C56 20 60 16 60 11 54 11 50 14 50 20Z" fill="#8FDB5E"/><circle cx="41" cy="52" r="1.2" fill="#C97"/><circle cx="59" cy="52" r="1.2" fill="#C97"/>',
 headset:'<path d="M31 46C31 24 69 24 69 46" fill="none" stroke="#222" stroke-width="3"/><rect x="27" y="43" width="7" height="10" rx="3.5" fill="#222"/><path d="M31 52C33 60 40 62 46 60" fill="none" stroke="#222" stroke-width="2"/><circle cx="47" cy="60" r="2.4" fill="#222"/><rect x="58" y="78" width="14" height="10" rx="2" fill="#F5F5F5"/>',
 tie:'<path d="M50 70l-4 4 4 20 4-20z" fill="#C0392B"/><path d="M42 68l8 6 8-6" fill="none" stroke="#fff" stroke-width="2"/><rect x="62" y="80" width="18" height="10" rx="2" fill="#7A5B2E"/>'};
const AV_P=[['감독','#FF7A1A','#F1C9A5','#2b1d14','#1E1E1E','short','beret'],['스타','#FF5C8A','#E8B48F','#111','#2C2C54','slick','shades'],['평론가','#F5E6C8','#F6D2B8','#7a5230','#5D4037','bob','glasses'],
 ['음향감독','#7FD6FF','#C68E6A','#1a1a1a','#34495E','curly','phones'],['스턴트','#FF8A4A','#D9A07A','#3a2515','#1F1F1F','none','cap'],['촬영감독','#9BFFC8','#F0C5A0','#222','#2F3E46','none','cam'],
 ['팬','#C9A7FF','#F6D2B8','#5b3a8a','#FF5C8A','bun','light'],['레전드','#FFE36E','#E0AC85','#BDBDBD','#6A1B9A','short','crown'],['각본가','#FFB3C7','#F3CBAF','#3d2b1f','#455A64','long','pencil'],
 ['신인','#B8F0A0','#F8D9C2','#6b4423','#F5F5F5','bob','sprout'],['매니저','#B8C2CC','#BF8A66','#141414','#263238','short','headset'],['프로듀서','#E8C25A','#EBC0A0','#2a2a2a','#1C2833','slick','tie']];
function avSvg(i){const p=AV_P[i%AV_P.length],[n,bg,sk,hc,sh,hr,ac]=p;
 return `<svg viewBox="10 12 80 80" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/><path d="M16 104C18 78 33 69 50 69S82 78 84 104Z" fill="${sh}"/><rect x="45" y="58" width="10" height="13" rx="4" fill="${sk}"/><circle cx="50" cy="46" r="17" fill="${sk}"/><g fill="${hc}">${AV_HAIR[hr]}</g><circle cx="44" cy="47" r="1.9" fill="#1a1a1a"/><circle cx="56" cy="47" r="1.9" fill="#1a1a1a"/><path d="M45 53Q50 57 55 53" fill="none" stroke="#1a1a1a" stroke-width="1.8" stroke-linecap="round"/>${AV_ACC[ac]}</svg>`}
function avHTML(a,cls){cls=cls||'uav';if(a&&/^p:\d+$/.test(a))return `<span class="${cls} pre">${avSvg(+a.slice(2)-1)}</span>`;
 if(a)return `<span class="${cls} img" style="background-image:url('${SB_URL}/storage/v1/object/public/avatars/${encodeURI(a)}')"></span>`;return ''}
let AVD=null;
(function(){const f=renderUser;renderUser=function(d){f.apply(this,arguments);AVD=d;try{avMount(d)}catch(e){console.error(e)}}})();
function avMount(d){const top=document.querySelector('.pg.user .c2me .top');if(!top||!d||!d.profile)return;const p=d.profile,me=!!d.me;
 const rg=top.querySelector('.rg');if(rg&&!top.querySelector('.c2av')){const w=document.createElement(me?'button':'span');w.className='c2av';if(me){w.type='button';w.dataset.act='avPick';w.setAttribute('aria-label','아바타 바꾸기')}rg.replaceWith(w);w.appendChild(rg)}
 const w=top.querySelector('.c2av');if(w){w.querySelectorAll('.uav,.av-add').forEach(x=>x.remove());w.insertAdjacentHTML('beforeend',avHTML(p.avatar)||(me?'<span class="av-add"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><small>아바타</small></span>':''))}
 const h1=top.querySelector('.id h1');if(h1){const old=top.querySelector('.c2bio');if(old)old.remove();
  if(p.bio)h1.insertAdjacentHTML('afterend',`<p class="c2bio">${esc(p.bio)}</p>`);
  else if(me)h1.insertAdjacentHTML('afterend',`<a class="c2bio add" data-act="tasteGo" href="#u/${encodeURIComponent(p.nickname)}">+ 한 줄 소개 쓰기</a>`)}
 document.querySelectorAll('.pg.user p.bio').forEach(x=>{if(!x.closest('.c2me'))x.hidden=true})}
function avSheet(){const cur=AVD&&AVD.profile&&AVD.profile.avatar;
 dSheet('아바타 고르기',`<div class="av-sheet"><p class="av-note">명함 링 안에 보여요. 캐스트버스 캐릭터를 고르거나 내 사진을 올려 주세요. 배우나 다른 사람 사진은 올리지 말아 주세요</p>
 <label class="b av-up">사진 올리기<input type="file" accept="image/*" id="avFile" hidden></label>
 <div class="av-grid">${AV_P.map((x,i)=>`<button type="button" data-act="avSet" data-a="p:${i+1}" class="${cur==='p:'+(i+1)?'on':''}" aria-label="${x[0]}">${avHTML('p:'+(i+1))}<small>${x[0]}</small></button>`).join('')}</div>
 ${cur?'<button type="button" class="b sm av-clear" data-act="avSet" data-a="">아바타 지우기</button>':''}</div>`)}
async function avSave(a){try{await rpc('set_avatar',{a});if(AVD&&AVD.profile)AVD.profile.avatar=a||null;if(PROF)PROF.avatar=a||null;dSheetClose();avMount(AVD);toast(a?'아바타를 바꿨어요':'아바타를 지웠어요')}catch(e){toast(errMsg(e))}}
async function avUpload(file){if(!file||!USER)return;if(!/^image\//.test(file.type))return toast('사진 파일을 골라 주세요');
 try{const bmp=await createImageBitmap(file);const s=Math.min(bmp.width,bmp.height),c=document.createElement('canvas');c.width=c.height=320;
  c.getContext('2d').drawImage(bmp,(bmp.width-s)/2,(bmp.height-s)/2,s,s,0,0,320,320);
  const blob=await new Promise(r=>c.toBlob(r,'image/webp',.86))||await new Promise(r=>c.toBlob(r,'image/jpeg',.86));
  const ext=blob.type==='image/webp'?'webp':'jpg',path=`${USER.id}/a${Date.now().toString(36)}.${ext}`;
  toast('올리는 중이에요');const {error}=await sb.storage.from('avatars').upload(path,blob,{contentType:blob.type,upsert:false});if(error)throw error;
  const old=AVD&&AVD.profile&&AVD.profile.avatar;await avSave(path);if(old&&!/^p:/.test(old))sb.storage.from('avatars').remove([old]).catch(()=>{})}catch(e){toast('사진을 올리지 못했어요')}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="avPick"],[data-act="avSet"]');if(!b)return;e.preventDefault();
 if(b.dataset.act==='avPick')avSheet();else avSave(b.dataset.a)});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='avFile')avUpload(e.target.files[0])});
/* 12/6 David: 내 캐스팅 리포트 아래 점(몇 번째 카드인지)이 눌러도 반응이 없었음. 누르면 그 카드로 넘어가게 */
document.addEventListener('click',e=>{const d=e.target.closest('#igDots i');if(!d)return;const box=document.getElementById('insight');if(!box)return;
 const c=box.querySelectorAll('.ig')[+d.dataset.i];if(c)c.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})});
/* 12/6 David: 배우 찾기 결과는 배우 탭 본문(내 최애, 지금 뜨는 배우)과 섞지 않고 같은 화면 시트로 띄움. 사진을 누르면 그 배우 페이지로 */
(function(){if(typeof acRender!=='function')return;const f=acRender;let shown=null;acRender=function(){const r=f.apply(this,arguments);try{
 const sec=[...document.querySelectorAll('#acHub .ac-sec, .ac-sec')].find(s=>{const h=s.querySelector('h3');return h&&h.textContent==='찾은 배우'});if(sec)sec.remove();
 if(AC.res&&AC.res!==shown){shown=AC.res;const L=AC.res;
  dSheet(`"${esc(AC.q||'')}" 찾은 배우`,L.length?`<div class="ac-grid acs-grid">${L.map(x=>acCard(x)).join('')}</div><p class="acs-note">사진을 누르면 배우 페이지로 가요</p>`:'<p class="hb-e">이름이 맞는 배우가 없어요. 이름 일부만 넣어 보세요</p>')}
 }catch(e){console.error(e)}return r}})();
addEventListener('hashchange',()=>{try{const s=document.getElementById('dSheet');if(s&&!s.hidden&&s.querySelector('.acs-grid'))dSheetClose()}catch(e){}});
/* 12/6 David: 다른 화면으로 옮기면 작품 찾기 결과 칸(#gsRes)과 검색어를 비움(배우 페이지로 가도 듄: 파트 3 결과가 남아 있던 문제) */
addEventListener('hashchange',()=>{try{const b=document.getElementById('gsRes');if(b&&b.innerHTML){b.innerHTML='';if(typeof WS!=='undefined'){WS.r=null;WS.q='';WS.seq++}const q=document.getElementById('gq');if(q)q.value=''}}catch(e){}});
/* 12/6 David: 작품 찾기도 배우 찾기와 같게. 입력하는 동안 본문 아래 목록을 띄우지 않고, 찾기(엔터)를 누르면 결과를 같은 화면 시트로. 누르면 바로 판이나 작품 페이지 */
(function(){if(typeof wsRun!=='function'||typeof wsRender!=='function')return;
 const fr=wsRun;wsRun=function(q,go){WS.go=!!go;return fr.apply(this,arguments)};
 const fw=wsRender;wsRender=function(){const r=fw.apply(this,arguments);try{const box=document.getElementById('gsRes');if(!box)return r;const html=box.innerHTML;box.innerHTML='';
  if(WS.go&&WS.r&&html){WS.go=false;dSheet(`"${esc(WS.q)}" 찾은 작품`,`<div class="wss">${html}</div>`);const g=document.getElementById('gq');if(g)g.blur()}}catch(e){console.error(e)}return r}})();
document.addEventListener('click',e=>{const it=e.target.closest('#dSheet .wss .gs-it,#dSheet .wss [data-act="gsactor"]');if(!it)return;setTimeout(()=>{try{dSheetClose()}catch(x){}},0)});
/* 12/6 David: 인스타그램 공유를 스토리 카드로. 링크를 누를 수 있는 곳은 스토리 링크 스티커뿐이라
   휴대폰: 스토리 크기(1080x1920) 카드 + 주소 자동 복사 + 공유 목록, 유저는 링크 스티커에 붙여넣기만.
   PC: 인스타그램 웹은 스토리 올리기가 없어 휴대폰으로 이 페이지를 여는 QR과 스토리 카드 저장 */
const SHX={};
(function(){if(typeof shOpen!=='function')return;const f=shOpen;shOpen=async function(kind,d){SHX.kind=kind;SHX.d=d;return f.apply(this,arguments)}})();
function shStoryCanvas(img){const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;const c=cv.getContext('2d');
 if((img.naturalHeight||img.height)===1920){c.drawImage(img,0,0);return cv}/* 12/10 #50: 공유 시트 카드가 이미 스토리 규격이면 그대로 */
 c.fillStyle='#0b0b0b';c.fillRect(0,0,1080,1920);c.fillStyle='#FF7A1A';c.fillRect(0,0,1080,14);
 const w=1000,h=Math.round(img.height*w/img.width);c.drawImage(img,40,150,w,h);
 igFoot(c,Math.min(1920-300,150+h+70));return cv}

/* 12/11 David: 인스타그램은 버튼 하나로. 링크를 미리 넣어 보낼 방법은 인스타그램이 열어 두지 않아서(스토리 링크 스티커는 직접 붙여야 하고 피드는 링크 불가)
   카드 아래에 공식 계정 @castverse.app을 크게 넣어 스티커 없이도 찾아오게 하고, 주소는 복사해 두어 원하면 링크 스티커에 붙이게 함.
   휴대폰: 처음 한 번만 그림 3컷 안내 + "인스타그램으로 보내기"(공유 목록), 다음부터는 바로 공유 목록. PC와 파일 공유가 안 되는 곳: QR 없이 이미지 저장과 문구 복사, 인스타그램 웹 열기 */
const IG_HANDLE='castverse.app';
function igFoot(c,y){const F=typeof SH_F!=='undefined'?SH_F:'sans-serif';c.save();c.textAlign='center';
 c.fillStyle='rgba(255,255,255,.08)';const x0=150,x1=930,r=40;c.beginPath();c.moveTo(x0+r,y);c.arcTo(x1,y,x1,y+190,r);c.arcTo(x1,y+190,x0,y+190,r);c.arcTo(x0,y+190,x0,y,r);c.arcTo(x0,y,x1,y,r);c.closePath();c.fill();
 c.fillStyle='rgba(255,255,255,.7)';c.font=`600 32px ${F}`;c.fillText('인스타그램에서 같이 골라요',540,y+66);
 c.fillStyle='#FF7A1A';c.font=`800 64px ${F}`;c.fillText('@'+IG_HANDLE,540,y+148);c.restore()}
function igCaption(text){const t=String(text||'').replace(/\s*초대 코드 \S+/,'');return `${t}\n\n같이 골라 보고 싶다면 @${IG_HANDLE} 프로필 링크에서\n#캐스트버스 #가상캐스팅`}
const IG_STEPS=`<div class="igs"><div class="igs-c"><i><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></svg></i><b>1</b><span>공유 목록에서 <em>인스타그램</em>, <em>스토리</em></span></div>
 <div class="igs-c"><i><svg viewBox="0 0 24 24"><path d="M6 4h9l5 5v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M15 4v5h5"/></svg></i><b>2</b><span>위쪽 <em>스티커</em> 버튼에서 <em>링크</em></span></div>
 <div class="igs-c"><i><svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg></i><b>3</b><span><em>붙여넣기</em>, 주소는 복사해 뒀어요</span></div></div>
 <p class="igs-n">링크 스티커를 건너뛰어도 괜찮아요. 카드 아래 @${IG_HANDLE}로 찾아올 수 있어요</p>`;
async function igSend(cv,url,text,from){const blob=await new Promise(r=>cv.toBlob(r,'image/png')),f=new File([blob],`castverse-story.png`,{type:'image/png'});
 try{await navigator.clipboard.writeText(url)}catch(x){}
 const mob=matchMedia('(pointer:coarse)').matches,canF=!!(mob&&navigator.canShare&&navigator.canShare({files:[f]}));
 const dl=(bl,name)=>{const u=URL.createObjectURL(bl),l=document.createElement('a');l.href=u;l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(u),3000)};
 try{track('share_card',{m:{k:SHX.kind||from,via:'ig'}})}catch(x){}
 if(canF){let seen=false;try{seen=localStorage.getItem('dc_ig_seen')==='1'}catch(x){}
  const go=async()=>{try{localStorage.setItem('dc_ig_seen','1')}catch(x){}try{await navigator.share({files:[f]});toast('주소를 복사해 두었어요. 링크 스티커에 붙여 넣으면 돼요')}catch(x){}};
  if(seen)return go();
  dSheet('인스타그램 스토리로 올리기',`${IG_STEPS}<button class="b buy big" data-act="iggo">인스타그램으로 보내기</button>`);
  const bt=document.querySelector('#dSheet [data-act="iggo"]');if(bt)bt.onclick=ev=>{ev.preventDefault();go();setTimeout(()=>{try{dSheetClose()}catch(x){}},400)};return}
 /* PC 또는 파일 공유가 안 되는 곳: 인스타그램 웹은 피드 올리기만 됨. 피드용 이미지 저장 + 문구 복사 + 인스타그램 열기 */
 const cap=igCaption(text);try{await navigator.clipboard.writeText(cap+'\n'+url)}catch(x){}
 dl(blob,'castverse-story.png');
 dSheet('인스타그램에 올리기',`<ol class="igp"><li>카드 이미지를 저장했어요</li><li>올릴 문구와 주소를 복사해 두었어요(@${IG_HANDLE} 포함)</li><li>인스타그램에서 <b>만들기(+)</b>를 누르고 이미지를 끌어 놓은 뒤 문구 칸에 붙여넣기</li></ol>
  <p class="igs-n">스토리 링크 스티커는 휴대폰 인스타그램 앱에서만 붙일 수 있어요. 휴대폰으로 캐스트버스에 들어와 공유하면 바로 이어져요</p>
  <a class="b buy big" href="${SB_URL}/functions/v1/go?p=instagram&k=share_ig&u=${encodeURIComponent('https://www.instagram.com/')}&s=${encodeURIComponent(SID)}" target="_blank" rel="noopener">인스타그램 열기</a>`)}
document.addEventListener('click',async e=>{const b=e.target.closest('#shSheet [data-act="shto"][data-k="ig"]');if(!b)return;e.stopPropagation();e.preventDefault();
 const el=document.getElementById('shSheet');let url=location.href,text='';try{const o=shText(SHX.kind,SHX.d,typeof INV_CODE!=='undefined'?INV_CODE:'');url=o.url||url;text=o.text||''}catch(x){}
 const img=new Image();img.src=el.querySelector('.sh-img').src;await img.decode().catch(()=>{});const cv=shStoryCanvas(img);
 el.classList.remove('on');igSend(cv,url,text,'sheet')},true);

/* ===== 12/7 David: 커뮤니티 규칙과 페이지마다 오류 신고(myCast 참고) =====
   규칙은 글 쓰는 칸마다 한 줄과 시트, 오류 신고는 화면 주소를 붙여 report_bug(201)로. 관리자 화면 "신고와 점검" 탭에서 봄 */
const RULES=[['혐오 표현 금지','국적, 인종, 성별, 장애, 종교, 성적 지향 등으로 사람을 깎아내리는 글'],['성적 콘텐츠 금지','배우와 인물을 성적으로 표현하는 글, 이미지, 링크'],['욕설과 인신공격 금지','배우, 다른 팬, 제작진을 향한 욕설과 조롱'],['사생활과 루머 금지','열애, 가족, 건강 같은 사생활 추측과 확인되지 않은 소문'],['실제 캐스팅처럼 속이지 않기','가상 캐스팅을 공식 발표처럼 올리거나 AI 이미지를 실제처럼 올리는 것. AI로 만든 이미지는 AI 표시'],['남의 저작물은 출처와 함께','남이 만든 팬아트, 글을 올릴 때는 원래 주소를 붙이기']];
function rulesSheet(){dSheet('커뮤니티 규칙',`<div class="rl-sh"><p class="rl-in">캐스트버스는 배우와 작품을 아끼는 팬들의 가상 캐스팅 모두가에요. 아래 글은 보이는 즉시 숨기고, 반복하면 이용을 막아요.</p><ol>${RULES.map(([h,d])=>`<li><b>${esc(h)}</b><span>${esc(d)}</span></li>`).join('')}</ol><p class="rl-in">신고가 쌓인 글과 팬아트는 자동으로 숨겨지고, 배우 측 요청이 오면 바로 내려요. 잘못된 정보나 고장은 <a href="#" data-act="bugOpen">오류 신고</a>로 알려 주세요.</p></div>`)}
function bugSheet(){const pg=location.hash||'#';dSheet('오류 신고',`<div class="bug-sh"><p class="rl-in">지금 보고 있는 화면 주소가 함께 전달돼요: <code>${esc(decodeURIComponent(pg).slice(0,80))}</code></p>
<div class="bug-k" role="radiogroup" aria-label="종류">${[['bug','화면이 이상해요'],['data','정보가 틀려요'],['content','부적절한 내용'],['other','기타']].map(([k,l],i)=>`<label><input type="radio" name="bugK" value="${k}"${i?'':' checked'}><span>${l}</span></label>`).join('')}</div>
<textarea id="bugMsg" maxlength="1000" rows="4" placeholder="무엇이 어떻게 이상한지 적어 주세요. 예: 배역 이름이 틀려요, 버튼을 눌러도 반응이 없어요"></textarea>
<button class="b buy" data-act="bugSend">보내기</button></div>`)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="rulesOpen"],[data-act="bugOpen"],[data-act="bugSend"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='rulesOpen'){rulesSheet();return}if(a==='bugOpen'){bugSheet();setTimeout(()=>{const t=document.getElementById('bugMsg');if(t)t.focus()},300);return}
 const m=(document.getElementById('bugMsg')||{}).value||'',k=(document.querySelector('input[name="bugK"]:checked')||{}).value||'bug';if(m.trim().length<2){toast('내용을 적어 주세요');return}
 b.disabled=true;try{await rpc('report_bug',{p:location.hash||'#',m,k,ua:navigator.userAgent.slice(0,300)});dSheetClose();toast('알려 주셔서 고마워요. 확인하고 고칠게요')}catch(x){toast(errMsg(x));b.disabled=false}});
/* 글 쓰는 칸 아래 규칙 한 줄 */
(function(){let q=0;const SEL='.tf-form,.lk-form,.fa-in.up,.pp-f';const add=()=>{q=0;document.querySelectorAll(SEL).forEach(f=>{if(f.querySelector('.rule-ln'))return;f.insertAdjacentHTML('beforeend','<p class="rule-ln">혐오 표현, 성적 콘텐츠, 욕설, 사생활 루머는 올릴 수 없어요. <a href="#" data-act="rulesOpen">커뮤니티 규칙</a></p>')})};
 new MutationObserver(()=>{if(!q)q=requestAnimationFrame(add)}).observe(document.body,{childList:true,subtree:true});add()})();
/* 설정 시트에 규칙과 오류 신고 */
(function(){const f=dSheet;dSheet=function(t,h){if(t==='설정'&&typeof h==='string'&&!h.includes('bugOpen'))h=h.replace('<button class="b" data-act="logout">','<button class="b" data-act="rulesOpen">커뮤니티 규칙</button><button class="b" data-act="bugOpen">오류 신고</button><button class="b" data-act="logout">');return f.call(this,t,h)}})();
/* 12/7 David: 탐색 > 작품. 칩 줄이 스스로 한 칸씩 돌고(전체 → 소설 실사화 → ...), 바로 아래 "지금 화제작" 포스터 줄은 그 종류의 판으로 바뀜.
   칩은 6초마다 한 칸(지금 종류 칩이 전체 칩처럼 흰색), 포스터 줄은 계속 천천히 흐름(서로 다른 속도). 종류가 바뀔 때 포스터는 흐림과 크기 변화로 녹아 나가고 녹아 들어오며,
   뒤 배경 빛도 첫 포스터 색으로 바뀜. 칩을 직접 누르면 그 종류에 고정(돌지 않음). 손으로 밀거나 누르는 동안은 잠시 멈춤. 동작 줄이기 설정이면 자동 이동 없음 */
const C2SH={i:0,tm:0,raf:0,hold:0,last:0,cid:null,bgA:1};
const c2shRM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
function c2shOpen(){return (TOPICS||[]).filter(t=>isOpen(t)&&(!t.opens_at||new Date(t.opens_at)<=new Date()))}
function c2shCats(){const o=c2shOpen();return [{id:'',name:'전체'}].concat(CATS.filter(c=>o.some(t=>t.cat===c.id)).map(c=>({id:c.id,name:c.name})))}
function c2shHeat(t){const d=c2Deck(t.id);return d?d.roles.reduce((n,r)=>n+(r.cands||[]).reduce((m,c)=>m+(c.votes||0),0),0):0}
function c2shItems(cid){if(cid==='_all')cid='';
 if(!cid&&C2BZ&&C2BZ.length)return C2BZ.slice().sort((a,b)=>(b.tid?1:0)-(a.tid?1:0)).slice(0,10).map(x=>{const km=String(x.key||'').split(':');return {p:x.poster?'https://image.tmdb.org/t/p/w342'+x.poster:'',tg:c2BzTag(x),ti:x.title,sm:x.tid?'판 열림':'판 준비 중',href:x.tid?'#'+x.tid:'',m:km[1]?(km[0]==='movie'?'movie':'tv'):'',id:+km[1]||0,on:!!x.tid}});
 const L=c2shOpen().filter(t=>!cid||t.cat===cid).map(t=>[t,c2shHeat(t)]).sort((a,b)=>b[1]-a[1]).slice(0,10);
 return L.map(([t],k)=>({p:String(shPoster(t)||'').replace(/\/t\/p\/w(92|154|185)\//,'/t/p/w342/'),tg:`${cid?'':verLabel(t.cat)+' '}${k+1}위`,ti:t.title,sm:c2Dd(t),href:'#'+t.id,on:true}))}
function c2shCard(x,k,dup){const ph=`<span class="ph"${x.p?` style="background-image:url('${esc(x.p)}')"`:''}>${x.p?'':`<i>${esc(x.ti)}</i>`}</span><span class="tg">${esc(x.tg)}</span><b>${esc(x.ti)}</b><small>${esc(x.sm)}</small>`,st=` style="--k:${k}"`,ah=dup?' aria-hidden="true" tabindex="-1"':'';
 return x.href?`<a class="bz on${dup?' dup':''}" href="${esc(x.href)}"${st}${ah}>${ph}</a>`:x.m?`<button class="bz${dup?' dup':''}" data-act="wk-open" data-m="${x.m}" data-id="${x.id}"${st}${ah}${dup?'':` aria-label="${esc(x.ti)} 자세히"`}>${ph}</button>`:`<span class="bz${dup?' dup':''}"${st}${ah}>${ph}</span>`}
function c2shTrack(items){const a=items.map((x,k)=>c2shCard(x,k)).join('');return items.length>=4?a+items.map((x,k)=>c2shCard(x,k,1)).join(''):a}
function c2shBg(sec,url){const ls=sec.querySelectorAll('.c2sh-bg i');if(ls.length<2)return;C2SH.bgA=1-C2SH.bgA;const on=ls[C2SH.bgA],off=ls[1-C2SH.bgA];if(url)on.style.backgroundImage=`url('${url}')`;on.classList.add('on');off.classList.remove('on')}
function c2shChip(cid){return;/* 12/12 David: 칩은 유저가 고른 것만 표시(화제작 줄이 칩 불빛을 옮기면 '전체'가 안 눌리는 것처럼 보였음) */const box=document.querySelector('.c2w .c2chips');if(!box)return;if(!EXCAT)box.querySelectorAll('button').forEach(b=>b.classList.toggle('on',(b.dataset.c||'')===cid));
 if(EXCAT||c2shRM())return;const b=[...box.querySelectorAll('button:not(.c2-dup)')].find(x=>(x.dataset.c||'')===cid);if(!b)return;
 const tgt=Math.max(0,b.offsetLeft-box.firstElementChild.offsetLeft-(cid?24:0));box.style.scrollBehavior='smooth';box.scrollLeft=tgt;setTimeout(()=>{box.style.scrollBehavior='auto';if(typeof C2CH!=='undefined')C2CH.x=box.scrollLeft},700)}
function c2shShow(cat,anim){const sec=document.querySelector('.c2sh');if(!sec)return;const tr=sec.querySelector('.c2sh-tr'),vw=sec.querySelector('.c2sh-v'),lb=sec.querySelector('.c2sh-k'),items=c2shItems(cat.id);C2SH.cid=cat.id;
 const put=()=>{tr.innerHTML=c2shTrack(items)||'<p class="c2sh-e">이 종류에는 아직 열린 판이 없어요</p>';vw.scrollLeft=0;C2SH.pos=0;lb.textContent=cat.name;c2shBg(sec,items[0]&&items[0].p)};c2shHot(cat.id,anim);
 c2shChip(cat.id);
 if(!anim||c2shRM()){put();return}
 sec.classList.add('sw-out');clearTimeout(C2SH.sw);C2SH.sw=setTimeout(()=>{put();sec.classList.remove('sw-out');sec.classList.add('sw-in');void sec.offsetWidth;sec.classList.remove('sw-in')},430)}
function c2shLoop(ts){C2SH.raf=0;const sec=document.querySelector('.c2sh');if(!sec)return;const vw=sec.querySelector('.c2sh-v');
 const dt=C2SH.last?Math.min(64,ts-C2SH.last):16;C2SH.last=ts;
 if(!c2shRM()&&!C2SH.hold&&document.visibilityState==='visible'&&!sec.classList.contains('sw-out')){const d=vw.querySelector('.bz.dup');const span=d?d.offsetLeft-vw.querySelector('.bz').offsetLeft:0;
  if(span>0){C2SH.pos=(C2SH.pos||vw.scrollLeft)+dt*0.024;if(C2SH.pos>=span)C2SH.pos-=span;vw.scrollLeft=C2SH.pos}}
 C2SH.raf=requestAnimationFrame(c2shLoop)}
function c2shTick(){clearTimeout(C2SH.tm);const sec=document.querySelector('.c2sh');if(!sec)return;
 C2SH.tm=setTimeout(()=>{if(!document.querySelector('.c2sh'))return;if(!EXCAT&&!C2SH.hold&&!c2shRM()&&document.visibilityState==='visible'){const cs=c2shCats();if(cs.length>1){C2SH.i=(C2SH.i+1)%cs.length;c2shShow(cs[C2SH.i],true)}}c2shTick()},6000)}
function c2shMount(){const w=document.querySelector('#home .c2w');if(!w||w.querySelector('.c2sh')||w.classList.contains('one'))return;/* 12/12 플립 판에는 흐르는 화제작 줄을 두지 않음 */
 /* 원래 "지금 화제작" 줄(전체일 때만 나오던 것)은 이 모듈로 대신함 */
 const old=w.querySelector('.c2bz');if(old){const h=old.previousElementSibling;if(h&&h.classList.contains('c2h'))h.remove();old.remove()}
 const ch=w.querySelector('.c2cw')||w.querySelector('.c2chips');if(!ch)return;
 ch.insertAdjacentHTML('afterend',`<section class="c2sh" aria-label="지금 화제작"><div class="c2sh-bg" aria-hidden="true"><i></i><i></i></div><div class="c2h c2sh-h"><b>지금 화제작</b><span class="c2sh-k"></span></div><div class="c2sh-v"><div class="c2sh-tr c2bz"></div></div></section>`);
 const sec=w.querySelector('.c2sh'),vw=sec.querySelector('.c2sh-v');vw.dataset.drift='1';
 const hold=ms=>{C2SH.hold=1;clearTimeout(C2SH.hr);C2SH.hr=setTimeout(()=>{C2SH.hold=0;C2SH.pos=vw.scrollLeft},ms)};
 ['pointerdown','touchstart','wheel'].forEach(ev=>vw.addEventListener(ev,()=>hold(3500),{passive:true}));
 vw.addEventListener('scroll',()=>{if(!C2SH.hold)return;const d=vw.querySelector('.bz.dup');const span=d?d.offsetLeft-vw.querySelector('.bz').offsetLeft:0;if(span>0&&vw.scrollLeft>=span)vw.scrollLeft-=span;C2SH.pos=vw.scrollLeft},{passive:true});
 const cw=w.querySelector('.c2cw')||w.querySelector('.c2chips');cw.addEventListener('pointerdown',()=>hold(8000),{passive:true});
 const cs=c2shCats();if(EXCAT){const k=cs.findIndex(c=>c.id===EXCAT);if(k>=0)C2SH.i=k}else if(C2SH.i>=cs.length)C2SH.i=0;
 const cur=EXCAT?(cs.find(c=>c.id===EXCAT)||{id:EXCAT,name:(CATS.find(c=>c.id===EXCAT)||{}).name||''}):cs[C2SH.i];
 const changed=C2SH.cid!==null&&C2SH.cid!==cur.id;c2shShow(cur,changed);setTimeout(()=>c2shChip(cur.id),60);
 cancelAnimationFrame(C2SH.raf);C2SH.last=0;C2SH.raf=requestAnimationFrame(c2shLoop);c2shTick()}
/* 12/7 David: 종류가 돌면 마감 임박 줄도 그 종류의 판만(3일 안에 마감하는 판, 없으면 마감이 가까운 순으로 "곧 마감"). 같은 흐림 전환 */
function c2shHot(cid,anim){if(EXCAT)return;const w=document.querySelector('#home .c2w');if(!w||w.classList.contains('one'))return;/* 한 화면 모드에는 마감 임박 줄을 따로 두지 않음 */let row=w.querySelector('.c2hot:not(.sm)'),h=row&&row.previousElementSibling;
 const L=c2shOpen().filter(t=>!cid||t.cat===cid).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at)),soon=L.filter(t=>new Date(t.closes_at)-Date.now()<3*864e5).slice(0,6),list=soon.length?soon:L.slice(0,6);
 if(!row){const sec=w.querySelector('.c2sh');if(!sec)return;sec.insertAdjacentHTML('afterend','<div class="c2h"><b>마감 임박</b></div><div class="c2hot"></div>');h=sec.nextElementSibling;row=h.nextElementSibling}
 const fill=()=>{DRIFT.delete(row);delete row.dataset.drift;row.innerHTML=list.map(t=>c2Card(t,1)).join('')||'<p class="c2sh-e">이 종류에는 아직 열린 판이 없어요</p>';row.scrollLeft=0;row._pos=0;row.style.scrollSnapType='';
  const b=h&&h.querySelector('b');if(b)b.textContent=soon.length?'마감 임박':'곧 마감';c2Drift(row,0.013);if(typeof pdScan==='function')try{pdScan()}catch(e){}};
 if(!anim||c2shRM()){fill();return}row.classList.add('sw-out');clearTimeout(row._sw);row._sw=setTimeout(()=>{fill();row.classList.remove('sw-out');row.classList.add('sw-in');void row.offsetWidth;row.classList.remove('sw-in')},430)}
/* 12/7 David: 마감 임박 큰 카드 줄도 스스로 천천히 흐름(화제작 줄보다 느리게). 카드 묶음을 한 번 더 붙여 끝없이, 손을 대면 잠시 멈춤 */
const DRIFT=new Set();let DRIFT_RAF=0,DRIFT_LAST=0;
function c2Drift(el,sp){if(!el||el.dataset.drift||c2shRM())return;const kids=[...el.children];if(kids.length<3)return;el.dataset.drift=String(sp);
 kids.forEach(k=>{const d=k.cloneNode(true);d.classList.add('dup');d.classList.remove('pd-on');d.removeAttribute('data-pdk');d.querySelectorAll('.pd-dots').forEach(x=>x.remove());d.setAttribute('aria-hidden','true');d.tabIndex=-1;el.appendChild(d)});
 el.style.scrollSnapType='none';el._pos=el.scrollLeft;el._hold=0;
 if(!el._dl){el._dl=1;const hold=ms=>{el._hold=1;clearTimeout(el._hr);el._hr=setTimeout(()=>{el._hold=0;el._pos=el.scrollLeft},ms)};
 ['pointerdown','touchstart','wheel'].forEach(ev=>el.addEventListener(ev,()=>hold(3500),{passive:true}));
 el.addEventListener('scroll',()=>{if(!el._hold)return;const w=c2DriftSpan(el);if(w>0&&el.scrollLeft>=w)el.scrollLeft-=w;el._pos=el.scrollLeft},{passive:true})}
 DRIFT.add(el);if(!DRIFT_RAF)DRIFT_RAF=requestAnimationFrame(c2DriftLoop)}
function c2DriftSpan(el){const d=el.querySelector(':scope>.dup');return d?d.offsetLeft-el.firstElementChild.offsetLeft:0}
function c2DriftLoop(ts){DRIFT_RAF=0;const dt=DRIFT_LAST?Math.min(64,ts-DRIFT_LAST):16;DRIFT_LAST=ts;
 DRIFT.forEach(el=>{if(!el.isConnected){DRIFT.delete(el);return}if(el._hold||document.visibilityState!=='visible')return;const w=c2DriftSpan(el);if(w<=0)return;el._pos=(el._pos||0)+dt*(+el.dataset.drift||0.015);if(el._pos>=w)el._pos-=w;el.scrollLeft=el._pos});
 if(DRIFT.size)DRIFT_RAF=requestAnimationFrame(c2DriftLoop);else DRIFT_LAST=0}
(function(){const f=renderShelves;renderShelves=function(){const r=f.apply(this,arguments);try{c2shMount()}catch(e){}try{c2Drift(document.querySelector('#home .c2w .c2hot:not(.sm)'),0.013)}catch(e){}return r}})();
/* 12/7 David: 배우 탭 "새로 눈여겨볼 배우" 사진 줄도 스스로 천천히 흐름(작품 줄들과 다른 속도). 탭을 바꿔 다시 그려지면 새 줄에 다시 붙음 */
(function(){let q=0;const run=()=>{q=0;document.querySelectorAll('#acDisc .am-body .bz-row,#acDisc .am-body .s3fd ol').forEach(r=>{if(r.dataset.drift||r.children.length<3)return;const cs=getComputedStyle(r);if(!/(auto|scroll)/.test(cs.overflowX)||r.scrollWidth<=r.clientWidth+20)return;c2Drift(r,0.018)})};
 new MutationObserver(()=>{if(!q)q=setTimeout(run,300)}).observe(document.body,{childList:true,subtree:true})})();
/* 12/11 David: 커플 대결 한 화면 맞춤(카드 높이 --chh). 버튼 줄 아래가 탭바(솟은 원 포함) 위에 오도록 */
function chemFit(){const fg=document.querySelector('#duel .vsf.chem .fight.chem2')||document.querySelector('#duel .vsf.xk-cf .xk-pair');if(!fg||!fg.offsetParent||!fg.getClientRects().length)return;const isX=fg.classList.contains('xk-pair'),V=isX?'--xkh':'--chh',H0=isX?520:230;/* 12/22: 고른 뒤에는 고르기 전에 맞춘 크기 그대로(다시 재면 사진이 커졌음) */if(fg.querySelector('.hi,.win')&&fg.style.getPropertyValue(V))return;const vsf=document.getElementById('duel')||fg.closest('.vsf');
 const tb=document.getElementById('tabbar'),tr=tb&&tb.getClientRects().length?tb.getBoundingClientRect():null,ind=document.querySelector('#tabbar .tb-ind'),it=ind&&ind.getClientRects().length?ind.getBoundingClientRect().top:1e9,vh=(window.visualViewport&&visualViewport.height)||innerHeight,t0=Math.min(tr?tr.top:vh,it),lim=(t0>vh*.5?t0:vh)-8;
 const bar=vsf.querySelector('.vsf-bar'),bt=bar&&getComputedStyle(bar).position==='fixed'?bar.getBoundingClientRect().top-8:null;const last=()=>{let b=0;for(const el of vsf.querySelectorAll('.vsf>*:not(.vsf-bar)')){const r=el.getBoundingClientRect();if(r.height&&r.bottom>b)b=r.bottom}return b};
 fg.style.setProperty(V,H0+'px');for(let k=0;k<3;k++){const over=last()-(bt!=null?bt:lim);if(over<=1)break;const cur=parseFloat(fg.style.getPropertyValue(V));const nx=Math.max(isX?220:130,Math.round(cur-(isX?over:over/2)-1));if(nx===cur)break;fg.style.setProperty(V,nx+'px')}
}
(function(){const f=chemFight;chemFight=function(){const r=f.apply(this,arguments);try{requestAnimationFrame(chemFit)}catch(e){}return r}})();
(function(){const f=xkRender;xkRender=function(){const r=f.apply(this,arguments);try{requestAnimationFrame(chemFit)}catch(e){}return r}})();
addEventListener('resize',()=>{try{chemFit()}catch(e){}});
/* 12/11 David: 배역 대결 머리에서 작품과 배역이 생소한 사람을 위해 작품명은 작품 정보로, 배역은 원작 배우가 그 배역으로 나온 작은 사진과 함께 배역 안내 시트로 */
function vhRole(d){let t=null,r=null;try{t=(typeof TOPICS!=='undefined'&&TOPICS||[]).find(x=>x.id===d.tid)||null;r=t&&(t.roles||[]).find(x=>(d.rid&&+x.id===+d.rid)||x.ch===d.ch)||null}catch(e){}
 t=t||{id:d.tid,title:d.title,work:null};r=Object.assign({ch:d.ch,orig:d.orig},r||{});if(!r.orig)r.orig=d.orig;return {t,r}}
function vhMedia(t){const w=t&&t.work||{};return w.tmdb_id?{m:w.media||(w.kind==='영화'?'movie':'tv'),id:+w.tmdb_id}:null}
function vhDeco(box){const d=DUEL;if(!d||d.vsf===false)return;const hd=box.querySelector('.vsf-hd');if(!hd||hd.dataset.vh)return;const x=vhRole(d);if(!x||!x.r)return;hd.dataset.vh='1';
 const md=vhMedia(x.t),a=hd.querySelector(':scope>a:not(.vs-pmc)');if(a&&md){a.outerHTML=`<button class="vh-w" data-act="wk-open" data-m="${md.m}" data-id="${md.id}">${a.innerHTML}<i aria-hidden="true">›</i></button>`}
 const b=hd.querySelector(':scope>b');const o=x.r.orig||'',u=o?hcImg(o):'';
 if(b)b.outerHTML=`<button class="vh-r" data-act="vhrole"><span class="vh-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(chS(d.ch))} 역</b><em>, 둘 중 누구?</em></button>`;
 if(o&&!u&&typeof loadNames==='function')loadNames([o]).then(()=>{const p=hd.querySelector('.vh-ph'),v=hcImg(o);if(p&&v)p.style.backgroundImage=`url('${v}')`}).catch(()=>{})}
(function(){const f=vsfRender;vsfRender=function(box){const r=f.apply(this,arguments);try{vhDeco(box)}catch(e){}return r}})();
document.addEventListener('click',e=>{if(!e.target.closest('[data-act="vhrole"]'))return;e.preventDefault();const d=DUEL,x=d&&vhRole(d);if(!x||!x.r)return;const t=x.t,r=x.r,o=r.orig||'',u=o?hcImg(o):'',md=vhMedia(t);
 dSheet(`${chS(r.ch)} 역`,`<div class="vh-sh">${u?`<span class="vh-big" style="background-image:url('${esc(u)}')"></span>`:''}<div><p class="vh-src">《${esc(t.title)}》${t.work&&t.work.year?` (${esc(t.work.year)})`:''}${o?`<br>원작에서 <b>${esc(dnS(o))}</b>${typeof jj==='function'?esc(jj(dnS(o),'이','가').slice(dnS(o).length)):'이'} 연기`:''}</p>${r.descr?`<p class="vh-d">${esc(r.descr)}</p>`:''}</div></div>
 <div class="vh-bt">${md?`<button class="hb" data-act="wk-open" data-m="${md.m}" data-id="${md.id}">작품 정보</button>`:''}<a class="hb main" href="#${esc(t.id)}">이 판의 다른 배역</a></div>`);track&&track('vs_role_info',{t:t.id})});

/* 12/11 David: CF 캐스팅, 작품 광고에도 "둘 다 별로". 기록만 남기고(지표) 다음 대결로. 작품 광고는 그 작품을 다시 내지 않음 */
document.addEventListener('click',e=>{if(!e.target.closest('[data-act="xkBad"]'))return;e.preventDefault();e.stopPropagation();const d=DUEL;if(!d)return;
 track&&track('vs_bad',{t:d.t?d.t.id:null,m:{k:d.kind,pk:d.pk||'',a:(d.kind==='cf'?d.cf.a.name:d.a&&d.a.id)||'',b:(d.kind==='cf'?d.cf.b.name:d.b&&d.b.id)||''}});
 if(d.kind==='ad'&&d.tg&&!VSAD_DONE.includes(d.tg)){VSAD_DONE.push(d.tg);try{localStorage.setItem('vsAdDone',JSON.stringify(VSAD_DONE.slice(-300)))}catch(_){}}
 toast&&toast('둘 다 별로, 기록했어요');const nx=document.querySelector('#duel [data-act="vsNext"]');if(nx)nx.click()},true);
/* 12/11 David: 미국 등 해외 배우는 영어 이름 먼저(dnS 그대로). 칸에 넘치면 이름 첫 낱말(first name)만. 배역명(한국어 읽기)도 넘치면 첫 낱말만 */
const nmFirst=t=>{t=String(t||'').trim();const w=t.split(/\s+/);return w.length>1?w[0]:t};
function nmOver(el){if(!el||!el.clientWidth)return false;if(el.scrollWidth>el.clientWidth+1)return true;const lh=parseFloat(getComputedStyle(el).lineHeight)||el.offsetHeight;const bs=el.querySelectorAll('b');if(bs.length>1&&Math.abs(bs[0].offsetTop-bs[bs.length-1].offsetTop)>4)return true;return el.offsetHeight>lh*1.6&&!bs.length}
/* 12/22: 배역 이름과 ", 둘 중 누구?"를 함께 줄여 이름이 잘리지 않게(최소 14px). 그래도 길면 물음만 짧게 */
/* 글자 폭을 소수점까지 재서 1px도 안 되게 넘쳐 말줄임이 생기는 것까지 잡음 */
function txOver(b){const g=document.createRange();g.selectNodeContents(b);return g.getBoundingClientRect().width>b.getBoundingClientRect().width+.2}
function vhFit(box){const r=box&&box.querySelector('.vsf-hd .vh-r'),b=r&&r.querySelector('b'),e=r&&r.querySelector('em');if(!b||!e||!r.clientWidth)return;e.textContent=', 둘 중 누구?';let f=23;const put=()=>{b.style.fontSize=e.style.fontSize=f+'px'},ov=()=>txOver(b);put();while(ov()&&f>14){f--;put()}if(ov()){e.textContent=', 누구?';f=20;put();while(ov()&&f>14){f--;put()}}}
function nmFitAll(){const box=document.getElementById('duel');if(!box)return;
 /* 12/11 점검: 머리 제목이 넘치면 글자를 줄여 한 줄에(최소 15px) */
 box.querySelectorAll('.vsf-hd b, .vsf-hd h2').forEach(b=>{b.style.fontSize='';let f=parseFloat(getComputedStyle(b).fontSize)||20,k=0;while((b.scrollWidth>b.clientWidth+1||txOver(b))&&f>15&&k<12){f-=1;b.style.fontSize=f+'px';k++}});
 vhFit(box);
 const hb=box.querySelector('.vsf.chem .vsf-hd>b');if(hb&&nmOver(hb)){const m=/^(.+?) × (.+?), (.*)$/.exec(hb.textContent);if(m)hb.textContent=`${nmFirst(m[1])} × ${nmFirst(m[2])}, ${m[3]}`}
 box.querySelectorAll('.ch-nm').forEach(el=>{if(nmOver(el))el.querySelectorAll('b').forEach(b=>{b.title=b.textContent;b.textContent=nmFirst(b.textContent)})});
 box.querySelectorAll('.xk-nm,.vsf .fight .nm>b').forEach(el=>{if(nmOver(el)){el.title=el.textContent;el.textContent=nmFirst(el.textContent)}})}
const nmLater=()=>{try{requestAnimationFrame(()=>requestAnimationFrame(nmFitAll))}catch(e){}};
(function(){const f=chemFight;chemFight=function(){const r=f.apply(this,arguments);nmLater();return r}})();
(function(){const f=xkRender;xkRender=function(){const r=f.apply(this,arguments);nmLater();return r}})();
(function(){const f=vsfRender;vsfRender=function(){const r=f.apply(this,arguments);nmLater();return r}})();
/* 12/11 David: VS 한판 버튼 줄은 솟은 탭 원 바로 위에 고정(--vbb, 실제 위치를 재서), 그 위 내용은 줄을 침범하지 않게 사진 칸 높이를 줄임(배역 .fight, 커플 --chh, CF --xkh) */
function vsBarFit(){const box=document.getElementById('duel'),vsf=box&&box.querySelector('.vsf'),bar=vsf&&vsf.querySelector('.vsf-bar');if(!bar||!box.offsetParent||!vsf.getClientRects().length||curView()!=='vs'&&!document.querySelector('#duel:not([hidden])'))return;
 const vh=(window.visualViewport&&visualViewport.height)||innerHeight,tb=document.getElementById('tabbar'),tr=tb&&tb.getClientRects().length?tb.getBoundingClientRect().top:vh,ind=document.querySelector('#tabbar .tb-ind'),it=ind&&ind.getClientRects().length?ind.getBoundingClientRect().top:vh,top=Math.min(tr,it);
 document.documentElement.style.setProperty('--vbb',Math.max(70,Math.round(vh-top+8))+'px');
 const bt=bar.getBoundingClientRect().top-8,last=()=>{let b=0;for(const el of vsf.querySelectorAll(':scope>*:not(.vsf-bar)')){const q=el.getBoundingClientRect();if(q.height&&q.bottom>b)b=q.bottom}return b};
 for(let k=0;k<3;k++){const over=last()-bt;if(over<=1)break;
  const fg=vsf.querySelector('.fight.chem2'),xp=vsf.querySelector('.xk-pair'),xo=vsf.querySelector('.xk-po'),f=vsf.querySelector('.fight:not(.chem2)');
  if(fg){const c=parseFloat(getComputedStyle(fg).getPropertyValue('--chh'))||230;fg.style.setProperty('--chh',Math.max(120,Math.round(c-over/2-1))+'px')}
  else if(xp){const c=xp.getBoundingClientRect().height;xp.style.setProperty('--xkh',Math.max(200,Math.round(c-over-1))+'px')}
  else if(xo){const c=xo.getBoundingClientRect().height;xo.style.height=Math.max(160,Math.round(c-over-1))+'px'}
  else if(f){const c=f.getBoundingClientRect().height;f.style.setProperty('height',Math.max(240,Math.round(c-over-1))+'px','important')}
  else break}
}
const vsBarLater=()=>{try{requestAnimationFrame(()=>requestAnimationFrame(vsBarFit))}catch(e){}};
(function(){const f=chemFight;chemFight=function(){const r=f.apply(this,arguments);vsBarLater();return r}})();
(function(){const f=xkRender;xkRender=function(){const r=f.apply(this,arguments);vsBarLater();return r}})();
(function(){const f=vsfRender;vsfRender=function(){const r=f.apply(this,arguments);vsBarLater();return r}})();
addEventListener('resize',vsBarLater);try{visualViewport.addEventListener('resize',vsBarLater)}catch(e){}

/* 12/11 David 로딩 개선: 화면이 조립되는 모습(빈 탭, 늦게 붙는 칸으로 밀리는 레이아웃)을 보이지 않게, 첫 화면이 자리를 잡을 때까지 같은 모양의 빈 틀(#bootCv)을 덮어 두었다가 걷음 */
(function(){const cv=document.getElementById('bootCv');if(!cv)return;let done=false,ok=0;const t0=Date.now();
 const off=()=>{if(done)return;done=true;clearInterval(iv);cv.classList.add('off');setTimeout(()=>cv.remove(),500)};window.bootDone=off;
 const ready=()=>{if(document.querySelector('#onb'))return 'now';if(BOOT_HOME){const c=document.querySelector('.hc .card.on'),b=document.querySelector('.hc .hc-bar');if(!c||!b)return false;if(!ready.at)ready.at=Date.now();const im=c.querySelector('img');if(im&&!im.complete)return false;/* 늦게 붙는 AI 추천 줄까지 자리 잡은 뒤(최대 1.8초) */return !!document.querySelector('.hc .aih')||Date.now()-ready.at>1800}
  return TOPICS.length>0&&document.readyState==='complete'&&Date.now()-t0>900};
 const iv=setInterval(()=>{const r=ready();if(r==='now')return off();if(r){ok+=150;if(ok>=600)off()}else ok=0;if(Date.now()-t0>7000)off()},150)})();
/* 12/11 David: 나 탭(캐스팅 감독)에 촉 핵심만 한 장(적중률, 정산 기다리는 촉, 이번 주 촉 순위). 자세한 건 촉 화면의 내 촉, 촉 순위 탭 */
const MECK={at:0,d:null};
function meCkHTML(d){const m=d.m||{},r=d.r||{},me=r.me||null,bets=m.bets||[];const wait=bets.filter(b=>!b.result&&b.status!=='void').length;
 const rate=+m.done?Math.round(100*(+m.hit||0)/+m.done):null;
 return `<header><h3>내 촉</h3><small>최근 7일 순위 기준</small></header><div class="mck-n"><button data-act="meck" data-v="mine"><b class="num">${rate==null?'-':rate+'%'}</b><small>${+m.done?`적중 ${+m.hit||0}/${+m.done}`:'아직 정산된 촉이 없어요'}</small></button><button data-act="meck" data-v="mine"><b class="num">${wait}</b><small>정산 기다리는 촉</small></button><button data-act="meck" data-v="rank"><b class="num">${me&&me.rk?me.rk+'위':'-'}</b><small>${me&&me.rk?`${fmt(+r.n||0)}명 중`:'이번 주 순위 전'}</small></button></div>
 ${bets.length?'':'<p class="me-e">촉에서 결과를 먼저 맞혀 보세요</p>'}<button class="b mck-go" data-act="meck" data-v="list">${bets.length?'열린 촉 보기':'촉 시작하기'}</button>`}
async function meCkMount(sec){if(!USER)return;if(MECK.d&&Date.now()-MECK.at<60000){sec.innerHTML=meCkHTML(MECK.d);return}
 sec.innerHTML='<header><h3>내 촉</h3></header><p class="me-e">불러오는 중</p>';
 try{const [m,r]=await Promise.all([rpc('pm_mine',{}).catch(()=>null),rpc('pm_rank',{days:7}).catch(()=>null)]);MECK.d={m:m||{},r:r||{}};MECK.at=Date.now();if(typeof PM!=='undefined'&&m)PM.mine=m;sec.innerHTML=meCkHTML(MECK.d)}catch(e){sec.remove()}}
(function(){const f=meLayout;meLayout=function(){f.apply(this,arguments);try{const pg=document.querySelector('.pg.user'),id=pg&&pg.querySelector('#meId');if(!id||!USER||!PROF)return;
 if(!pg.querySelector('.c2me'))return;let s=id.querySelector('#meCk');if(s)return;s=document.createElement('section');s.id='meCk';s.className='me-c mck';s.dataset.mt='dir';
 const t=id.querySelector('#meTaste')||id.querySelector('.me-sw');if(t)t.after(s);else id.prepend(s);meCkMount(s)}catch(e){}}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="meck"]');if(!b)return;e.preventDefault();try{if(typeof CK!=='undefined'){CK.v=b.dataset.v==='list'?'list':b.dataset.v;if(b.dataset.v==='list')CK.auto=false}}catch(x){}hashGo('#pm')});
