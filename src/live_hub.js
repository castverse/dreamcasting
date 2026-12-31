/* ===== 탭 개편(11/28): 광장(허브), 작품(투표 카드와 작품 찾기), 배우(팬 페이지), VS 한판(내 픽), 촉(예측), 랭킹, 나 =====
   광장은 다른 탭의 지금 하이라이트를 모아 보여 주고 각 탭으로 이어 줌. 투표 카드는 12/1부터 VS 한판의 '배역 투표'로 옮김(live_s1.js) */
const HIC={star:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
 chok:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg>',
 film:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>'};
let WMODE='cast';try{WMODE=localStorage.getItem('wMode')||'cast'}catch(e){}
navItems=function(){const v=curView(),me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me',myPage=v==='page'&&PAGE&&((PAGE.kind==='u'&&PROF&&PAGE.nick===PROF.nickname)||PAGE.kind==='me');
 const unread=(typeof NOTICES!=='undefined'&&NOTICES?NOTICES.filter(x=>!x.read).length:0),aPage=v==='page'&&PAGE&&PAGE.kind==='a';
 return [['#','홈',IC.home,v==='hub'||v==='rank'],['#'+(WMODE==='explore'?'explore':'cast'),'작품',HIC.film,v==='deck'||v==='explore'||v==='topic'],['#actors','배우',HIC.star,v==='actors'||aPage],['#vs','VS 한판',IC.vs,v==='vs'],['#pm','촉',HIC.chok,v==='pm'],[me,USER?(PROF?'나':'닉네임'):'로그인',IC.user,myPage,unread]]};
(function(){const f=navSpecial;navSpecial=function(h){
 if(!h||h==='home'){VIEWX='hub';showDeck(false);showHome(false);renderTabbar();scrollTo({top:0});hubRender();track('hub_view');return}
 if(h==='cast'){f('home');setW('cast');return}
 if(h==='actors'){VIEWX=null;showDeck(false);showHome(false);VIEWX='actors';renderTabbar();scrollTo({top:0});acRender();track('actors_view');return}
 if(h==='pm'){VIEWX=null;showDeck(false);showHome(false);VSMODE='pm';PM.done=null;PM.side=null;VIEWX='pm';renderTabbar();renderDuel();scrollTo({top:0});track('pm_view');return}
 if(h==='vs'){VSMODE='mine'}
 f(h);if(h==='explore'||h==='search')setW('explore')}})();
function setW(m){WMODE=m;try{localStorage.setItem('wMode',m)}catch(e){}renderTabbar();const s=$('#wseg');if(s)s.querySelectorAll('a').forEach(a=>a.classList.toggle('on',a.dataset.m===m))}
/* 작품 탭 위의 전환 막대: 캐스팅 투표(카드) / 작품 찾기(목록, 검색) */
(function(){const d=$('#deck');if(!d)return;const s=document.createElement('nav');s.id='wseg';s.className='wseg';s.setAttribute('aria-label','작품 탭 보기');
 s.innerHTML=`<a href="#cast" data-m="cast" class="${WMODE==='cast'?'on':''}"><b>캐스팅 투표</b><small>카드로 한 배역씩</small></a><a href="#explore" data-m="explore" class="${WMODE==='explore'?'on':''}"><b>작품 찾기</b><small>전체 판과 검색</small></a>`;
 d.parentNode.insertBefore(s,d);const h=document.createElement('section');h.id='hub';h.className='hub';h.setAttribute('aria-label','하이라이트');s.parentNode.insertBefore(h,s);
 const a=document.createElement('section');a.id='acHub';a.className='achub';a.setAttribute('aria-label','배우 페이지');s.parentNode.insertBefore(a,s)})();
/* VS 한판 탭에는 내 픽만. 촉 탭 머리말 */
vsTabsHTML=function(){return VSMODE==='pm'?`<div class="chok-hd"><h2>촉</h2><p>모두의 선택과 화제의 결과를 먼저 맞히면 포인트를 받아요</p></div>`:''};

/* ---------- 광장(허브) ---------- */
const HUB={at:0,pm:null,vs:null,fb:null,busy:false};
const hubOpen=t=>!t.closed_at&&(!t.opens_at||new Date(t.opens_at)<=Date.now());
const hubPoster=t=>(t.work&&t.work.poster)||t.poster||(typeof tPoster==='function'&&tPoster(t))||'';
async function hubLoad(){if(HUB.busy||Date.now()-HUB.at<60000)return false;HUB.busy=true;
 try{const [pm,fb,vs,dk]=await Promise.all([rpc('pm_feed',{lim:8}).catch(()=>[]),rpc('fan_board',{lim:6}).catch(()=>[]),rpc('vs_pair',{s:SID||'',prefer:null,avoid:[]}).catch(()=>null),rpc('vote_deck',{lim:40}).catch(()=>[])]);HUB.dk=dk||[];
  HUB.pm=pm||[];HUB.fb=fb||[];HUB.vs=vs&&vs.a&&vs.b?vs:null;
  if(!FEED.length||!LEAD.length)await loadSide().catch(()=>{});
  await loadNames([...HUB.fb.map(x=>x.name),...(HUB.vs?[HUB.vs.a.name,HUB.vs.b.name]:[])]).catch(()=>{});HUB.at=Date.now()}finally{HUB.busy=false}return true}
function hubSec(cls,title,sub,href,more,body){return `<section class="hb-sec ${cls}"><header><div><h3>${title}</h3>${sub?`<p>${sub}</p>`:''}</div><a class="hb-more" href="${href}">${more}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a></header>${body}</section>`}
function hubRender(){const box=$('#hub');if(!box||curView()!=='hub')return;
 const open=TOPICS.filter(hubOpen),fresh=open.slice().sort((a,b)=>new Date(b.opens_at||b.created_at||0)-new Date(a.opens_at||a.created_at||0)).slice(0,8);
 const soon=open.filter(t=>t.closes_at).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at))[0];
 const days=t=>{const d=Math.ceil((new Date(t)-Date.now())/864e5);return d<=0?'오늘 마감':`D-${d}`};
 const hero=hubUrgent();
 const works=hubSec('hb-works','새로 열린 캐스팅','VS 한판에서 배역마다 한 표씩','#cast','투표하러 가기',
  `<div class="hb-posters">${fresh.map(t=>{const u=hubPoster(t)||(typeof c2GenPoster==='function'?c2GenPoster(t):'');return `<a href="#${esc(t.id)}" class="hb-pt pf-card"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc((t.title||'?')[0])}</span><b>${esc(t.title)}</b><small>${esc(verLabel(t.cat)||t.info||'')}</small></a>`}).join('')||'<p class="hb-e">곧 새 판이 열려요</p>'}</div>${soon?`<a class="hb-line" href="#${esc(soon.id)}"><em>${days(soon.closes_at)}</em>《${esc(soon.title)}》 투표가 곧 닫혀요</a>`:''}`);
 const v=HUB.vs,vs=hubSec('hb-vs','VS 한판','둘 중 한 명, 내 취향대로','#vs','대결하러 가기',v?`<a class="hb-duel" href="#vs" data-act="hubvs"><span>${vsFace(v.a.name)}<b>${dispHTML(v.a.name)}</b></span><i>VS</i><span>${vsFace(v.b.name)}<b>${dispHTML(v.b.name)}</b></span><small>${esc(v.title||'')}${v.ch?` ${esc(chS(v.ch))} 역`:''}</small></a>`:`<p class="hb-e">${HUB.at?'지금 열린 대결이 없어요':'대결을 불러오는 중'}</p>`);
 const pmRow=m=>{const sa=+m.sa||0,sb=+m.sb||0,t=sa+sb,pa=t?Math.round(sa/t*100):50,q=m.kind==='role'||m.kind==='vs'?`《${m.title}》 ${chS(m.ch||'')} 역, ${dnS(m.a.name)} 대 ${dnS(m.b.name)}`:m.q;
  return `<a class="hb-pm" href="#pm" data-act="hubpm" data-id="${+m.id}"><span class="q">${esc(q)}</span><span class="bar"><i style="width:${pa}%"></i></span><span class="meta"><b>${pa}% 대 ${100-pa}%</b><small>${m.n?`${m.n}명 예측, `:''}${pmLeft(m.closes_at)}</small></span></a>`};
 const pm=hubSec('hb-pm-s','촉','맞히면 포인트, 지금 열린 예측','#pm','예측하러 가기',(HUB.pm||[]).slice(0,3).map(pmRow).join('')||`<p class="hb-e">${HUB.at?'열린 촉이 없어요':'촉을 불러오는 중'}</p>`);
 const ac=hubSec('hb-ac','배우 화력','팬이 많이 모인 배우','#actors','배우 더 보기',`<div class="hb-faces">${(HUB.fb||[]).map((r,i)=>`<a href="#a/${encodeURIComponent(r.name)}~${+r.id}"><span class="rkn">${i+1}</span>${vsFace(r.name)}<b>${esc(dnS(r.name))}</b><small>팬 ${fmt(r.fans)}</small></a>`).join('')||'<p class="hb-e">배우를 불러오는 중</p>'}</div>`);
 const rk=hubSec('hb-rk','랭킹','일주일 순위 레이스','#rank','랭킹 전체',`<nav class="hb-rkt">${RK_SUBS.filter(x=>x[0]!=='news'&&x[0]!=='perks').map(([k,l])=>`<a href="#rank" data-act="hubrk" data-k="${k}"${k==='fire'?' class="on"':''}>${l}</a>`).join('')}</nav><div id="hbRace" class="hb-race">${raceHTML()}</div>`);
 box.innerHTML=hero+works+vs+pm+ac+rk;hubTick();
 hubLoad().then(ch=>{if(ch&&curView()==='hub')hubRender()})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="hubvs"],[data-act="hubpm"]');if(!b)return;
 if(b.dataset.act==='hubvs'&&HUB.vs){DUEL=Object.assign({vsf:true,hi:null,res:null,t0:performance.now()},HUB.vs);VSF_ROLE=HUB.vs.rid;VSF_RUN=1;HUB.vs=null;HUB.at=0;track&&track('hub_go',{m:{to:'vs'}})}
 if(b.dataset.act==='hubpm'){PM.want=+b.dataset.id;PM.list=null;track&&track('hub_go',{m:{to:'pm'}})}});
document.addEventListener('click',e=>{const b=e.target.closest('#hub .hb-more,#hub .hb-pt,#hub .hb-line,#hub .hb-faces a');if(b)track&&track('hub_go',{m:{to:b.getAttribute('href')}})});

/* ---------- 배우 탭: 내 최애 배우, 찾기, 화력 순위. 배우마다 "투표할 배역(이미 후보), 추천할 배역(아직 후보 아님)" 수를 보여 주고 바로 그 목록으로 ---------- */
const AC={fb:null,q:'',res:null,mine:null,loop:{},busy:false};
async function acLoop(list){const ids=(list||[]).map(x=>+x.id).filter(x=>x&&!(x in AC.loop));if(!ids.length)return;try{Object.assign(AC.loop,await rpc('actor_loop',{pids:ids})||{})}catch(e){}}
async function acLoad(){if(AC.fb||AC.busy)return;AC.busy=true;
 try{const [fb,mine]=await Promise.all([rpc('fan_board',{lim:24}).catch(()=>[]),USER&&PROF?rpc('my_fan_actors',{}).catch(()=>[]):Promise.resolve([])]);AC.fb=fb||[];AC.mine=mine||[];
  await Promise.all([acLoop([...AC.fb,...AC.mine]),loadNames([...AC.fb,...AC.mine].map(x=>x.name)).catch(()=>{})])}catch(e){AC.fb=AC.fb||[]}
 AC.busy=false;if(curView()==='actors')acRender()}
function acHref(r){return `#a/${encodeURIComponent(r.name)}${r.id?'~'+(+r.id):''}`}
function acCard(r,i){const nm=dnS(r.name),L=AC.loop[r.id],h=acHref(r);
 return `<div class="ac-c"><a class="ac-p" href="${h}">${i!=null?`<span class="rkn">${i+1}</span>`:''}${vsFace(r.name)}<b>${esc(nm)}</b>${r.fans!=null?`<small>팬 ${fmt(r.fans)}</small>`:''}</a>${L?`<span class="ac-l"><a href="${h}" data-act="acjump" data-to="races" class="${L.vote?'':'z'}">투표 <b>${L.vote}</b></a><a href="${h}" data-act="acjump" data-to="dream" class="${L.rec?'':'z'}">추천 <b>${L.rec}</b></a></span>`:''}</div>`}
function acRender(){const box=$('#acHub');if(!box)return;
 box.innerHTML=`<div class="ac-hd"><h2>배우</h2><p><b>투표</b>는 후보로 올라 있는 배역, <b>추천</b>은 새로 올려 볼 만한 배역이에요</p></div>
 <form class="ac-q" data-act="acq"><input type="search" id="acQ" maxlength="20" placeholder="배우 이름으로 찾기" value="${esc(AC.q)}" aria-label="배우 이름"><button class="b sm">찾기</button></form>
 ${AC.res?`<section class="ac-sec"><h3>찾은 배우</h3><div class="ac-grid">${AC.res.length?AC.res.map(r=>acCard(r)).join(''):'<p class="hb-e">이름이 맞는 배우가 없어요</p>'}</div></section>`:''}
 ${AC.mine&&AC.mine.length?`<section class="ac-sec ac-mine"><h3>내 최애 배우</h3><p class="ac-s">새 배역 후보에 오르면 바로 알려 드려요</p><div class="ac-grid ac-rail">${AC.mine.map(r=>acCard(r)).join('')}</div></section>`:(USER&&PROF&&AC.mine?'<section class="ac-sec ac-mine"><h3>내 최애 배우</h3><p class="ac-s">배우 페이지에서 팬 되기를 누르면 여기에 모여요</p></section>':'')}
 <section class="ac-sec"><h3>배우 화력 순위</h3><p class="ac-s">팬 수와 받은 표로 매겨요</p><div class="ac-grid">${AC.fb?AC.fb.map((r,i)=>acCard(r,i)).join('')||'<p class="hb-e">후보가 올라오면 화력이 집계돼요</p>':'<p class="hb-e">불러오는 중</p>'}</div></section>`;
 acLoad()}
document.addEventListener('submit',async e=>{const f=e.target.closest('[data-act="acq"]');if(!f)return;e.preventDefault();const q=($('#acQ').value||'').trim();AC.q=q;if(!q){AC.res=null;acRender();return}
 try{AC.res=(await rpc('people_search',{q})||[]).slice(0,12);await Promise.all([acLoop(AC.res),loadNames(AC.res.map(x=>x.name)).catch(()=>{})])}catch(err){AC.res=[]}track&&track('actor_search',{m:{q}});acRender()});
/* 숫자를 누르면 배우 페이지의 해당 목록(지금 물망에 오른 작품 / 이 배역은 어때요?)으로 바로 내려감 */
let AC_JUMP=null;
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="acjump"]');if(!b)return;AC_JUMP=b.dataset.to;track&&track('actor_jump',{m:{to:AC_JUMP}})});
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);if(AC_JUMP){const to=AC_JUMP;AC_JUMP=null;setTimeout(()=>{const el=to==='dream'?$('#dream'):(document.querySelector('#page .races')||{}).parentElement;if(el)el.scrollIntoView({behavior:'smooth',block:'start'});else if(to==='dream')toast('지금 새로 추천할 수 있는 배역이 없어요')},120)}return r}})();
/* 카드 투표: 지금 보고 있는 후보의 팬 페이지로 가는 길 */
(function(){const f=hcHint;hcHint=function(r,cs){const b=f(r,cs),c=cs&&cs[HC.sel];const l=c&&!c.keep&&c.name?`<a class="hc-fan" href="#a/${encodeURIComponent(c.name)}${c.person_id?'~'+(+c.person_id):''}">${esc(dnS(c.name))} 배우 페이지 보기</a>`:'';return b?`${b}<br>${l}`:l}})();
/* 작품 정보 시트: 판이 열려 있으면 바로 가기, 없으면 "판 열어 주세요" 요청 */
(function(){const f=renderWorkSheet;renderWorkSheet=function(){const r=f.apply(this,arguments);const d=WK,box=$('#wkBox');if(!d||!box)return r;
 const key=(d.media==='movie'?'movie':'tv')+':'+d.id,t=(d.topics&&d.topics[0])||TOPICS.find(x=>x.work&&+x.work.tmdb_id===+d.id&&(x.work.kind==='영화')===(d.media==='movie')&&!x.closed_at&&(!x.opens_at||new Date(x.opens_at)<=Date.now()));
 const acts=box.querySelector('.wk-acts');if(!acts||box.querySelector('.wk-want'))return r;
 const el=document.createElement('div');el.className='wk-want';
 if(t){el.innerHTML=`<a class="b buy" href="#${esc(t.id)}" data-act="wk-go">이 작품 판 보기</a>`}
 else{el.innerHTML=`<button class="b buy" data-act="wkwant" data-k="${key}">이 작품 판 열어 주세요</button><small>요청이 많은 작품부터 판을 열어요</small>`;
  rpc('work_want_get',{wk:key}).then(w=>{const b=el.querySelector('button');if(!b||!w)return;b.classList.toggle('on',!!w.on);b.textContent=w.on?`요청했어요 (${w.n}명)`:`이 작품 판 열어 주세요${w.n?` (${w.n}명)`:''}`}).catch(()=>{})}
 acts.parentNode.appendChild(el);return r}})();
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="wkwant"]');if(!b)return;e.preventDefault();if(needLogin())return;b.disabled=true;
 try{const w=await rpc('work_want_toggle',{wk:b.dataset.k});b.classList.toggle('on',w.on);b.textContent=w.on?`요청했어요 (${w.n}명)`:`이 작품 판 열어 주세요${w.n?` (${w.n}명)`:''}`;toast(w.on?'요청을 남겼어요. 요청이 많은 작품부터 판을 열어요':'요청을 취소했어요');track&&track('work_want',{m:{k:b.dataset.k,on:w.on}})}catch(err){toast(errMsg(err))}b.disabled=false});

/* 광장 맨 위: 오늘 놓치면 안 되는 것(마감 임박 순). 누르면 그 콘텐츠로 바로 */
function hubUrgent(){const now=Date.now(),H=36e5,it=[];
 (HUB.dk||[]).forEach(d=>{if(!d.closes_at)return;const left=new Date(d.closes_at)-now;if(left<=0||left>72*H)return;const rs=d.roles||[],m=rs.filter(r=>r.mine).length;if(rs.length&&m>=rs.length)return;
  it.push({at:d.closes_at,tag:'투표 마감',href:'#'+d.id,t:`《${d.title}》`,s:m?`배역 ${rs.length-m}개 남았어요. 내 팀을 완성해요`:`배역 ${rs.length}개, 아직 한 표도 안 했어요`,img:d.vposter||d.poster||''})});
 (HUB.pm||[]).forEach(m=>{const left=new Date(m.closes_at)-now;if(left<=0||left>24*H||m.my)return;
  it.push({at:m.closes_at,tag:'촉 마감',href:'#pm',act:`data-act="hubpm" data-id="${+m.id}"`,t:m.kind==='role'||m.kind==='vs'?`《${m.title}》 ${chS(m.ch||'')} 역`:m.q,s:m.n?`${m.n}명이 예측했어요. 맞히면 포인트`:'맞히면 포인트'})});
 TOPICS.filter(t=>t.closed_at&&now-new Date(t.closed_at)<48*H).forEach(t=>it.push({at:null,res:1,tag:'결과 발표',href:'#'+t.id,t:`《${t.title}》`,s:'모두가 고른 캐스팅이 나왔어요. 내 픽과 비교해요',img:hubPoster(t)}));
 TOPICS.filter(t=>hubOpen(t)&&t.opens_at&&now-new Date(t.opens_at)<24*H).forEach(t=>it.push({at:null,tag:'오늘 열림',href:'#'+t.id,t:`《${t.title}》`,s:'새로 열린 판이에요. 첫 캐스팅을 남겨 보세요',img:hubPoster(t)}));
 it.sort((a,b)=>(a.at?new Date(a.at):9e15)-(b.at?new Date(b.at):9e15)||(b.res||0)-(a.res||0));
 const top=it.slice(0,5),hi=PROF?`<b>${esc(PROF.nickname)}</b>님, 오늘 놓치면 안 돼요`:'오늘 놓치면 안 돼요';
 const cd=x=>x?`<span class="ug-cd" data-cd="${esc(x)}"></span>`:'';
 const first=top[0],rest=top.slice(1);
 return `<section class="hb-ug"><header><h1>${hi}</h1>${PROF?`<a class="ug-pt" href="#u/${encodeURIComponent(PROF.nickname)}"><b class="num">${fmt(PROF.points)}</b>P</a>`:''}</header>
 ${first?`<a class="ug-hero" href="${first.href}" ${first.act||''}${first.img?` style="--bg:url('${esc(first.img)}')"`:''}><span class="ug-tag">${esc(first.tag)}</span>${cd(first.at)}<b>${esc(first.t)}</b><small>${esc(first.s)}</small><em>바로 가기</em></a>`
  :`<a class="ug-hero" href="#cast"><span class="ug-tag">오늘의 캐스팅</span><b>급한 마감은 없어요</b><small>여유 있게 배역 하나씩 골라 봐요</small><em>투표하러 가기</em></a>`}
 ${rest.length?`<ul class="ug-list">${rest.map(x=>`<li><a href="${x.href}" ${x.act||''}><span class="ug-tag">${esc(x.tag)}</span><span class="ug-tx"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.at?cd(x.at):'<span class="ug-cd n">NEW</span>'}</a></li>`).join('')}</ul>`:''}</section>`}
let HUB_T=null;
function hubTick(){clearInterval(HUB_T);const f=()=>{if(curView()!=='hub'){clearInterval(HUB_T);return}document.querySelectorAll('#hub [data-cd]').forEach(el=>{const ms=new Date(el.dataset.cd)-Date.now();if(ms<=0){el.textContent='마감';return}
 const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4),sec=Math.floor(ms%6e4/1e3);el.textContent=h>=24?`D-${Math.ceil(ms/864e5)}`:`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;el.classList.toggle('hot',h<6)})};f();HUB_T=setInterval(f,1000)}
/* ---------- 작품 찾기: 제목으로 열린 판, 판이 없는 작품을 찾음(오타도 비슷한 제목 추천). 배우 이름이면 배우 탭으로 안내 ---------- */
const WS={q:'',r:null,t:null,seq:0};
(function(){const f=$('#gs');if(!f)return;const i=$('#gq');if(i){i.placeholder='작품 이름으로 찾기';i.maxLength=40;const l=f.querySelector('label span');if(l)l.textContent='작품 이름으로 찾기'}
 const box=document.createElement('div');box.id='gsRes';box.className='gsres';f.insertAdjacentElement('afterend',box)})();
async function wsRun(q,go){q=(q||'').trim();WS.q=q;const n=++WS.seq,box=$('#gsRes');if(!box)return;if(q.length<2){WS.r=null;box.innerHTML='';return}
 const tq=fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q})}).then(x=>x.ok?x.json():[]).catch(()=>[]);
 let r=null;try{r=await rpc('work_search',{q})}catch(e){r={topics:[],works:[],actor:null}}
 /* 12/6: 우리 작품 목록에 아직 없는 작품(개봉 예정 신작 등)도 TMDB 검색으로 함께 보여 줌. 예: 듄: 파트 3 */
 try{const tm=await tq;if(Array.isArray(tm)&&tm.length){r.works=r.works||[];const have=new Set(r.works.map(w=>String(w.key)));const nz=v=>String(v||'').toLowerCase().replace(/[\s:\-'".,!?]/g,''),qq=nz(q);
  tm.forEach(x=>{const k=(x.m==='movie'?'movie':'tv')+':'+x.id;if(have.has(k))return;const ex=nz(x.title)===qq||nz(x.orig)===qq;r.works.push({key:k,title:x.title,year:x.year,poster:x.poster,sc:ex?2:.65})});
  r.works.forEach(w=>{if(nz(w.title)===qq)w.sc=Math.max(w.sc||0,2)});r.works.sort((a,b)=>(b.sc||0)-(a.sc||0))}}catch(e){}
 if(n!==WS.seq)return;WS.r=r;
 if(go){const ex=(r.topics||[]).find(t=>t.sc>=1&&!t.closed);if(ex&&(r.topics||[]).filter(t=>t.sc>=1).length===1){hashGo(ex.id);box.innerHTML='';$('#gq').value='';return}track&&track('work_search',{m:{q,t:(r.topics||[]).length,w:(r.works||[]).length}})}
 wsRender()}
function wsRender(){const box=$('#gsRes'),r=WS.r;if(!box||!r){if(box)box.innerHTML='';return}const T=r.topics||[],strong=T.some(t=>t.sc>=.6),W=(r.works||[]).filter(w=>!strong||w.sc>=.6);
 const ph=u=>u?(/^https?:/.test(u)?u:'https://image.tmdb.org/t/p/w342'+u):'';
 const item=(href,act,p,t,sub,tag)=>`<${href?'a href="'+href+'"':'button'} class="gs-it" ${act}><span class="ph"${p?` style="background-image:url('${esc(p)}')"`:''}></span><span class="gs-tx"><b>${esc(t)}</b><small>${esc(sub)}</small></span><span class="gs-tag ${tag[1]}">${tag[0]}</span></${href?'a':'button'}>`;
 const exact=T.concat(W).some(x=>x.sc>=1);
 box.innerHTML=`<div class="gs-in">${!T.length&&!W.length?`<p class="hb-e">"${esc(WS.q)}"와 비슷한 작품을 찾지 못했어요. 제목 일부만 넣어 보세요</p>`:''}
 ${!exact&&(T.length||W.length)?`<p class="gs-hint">혹시 이 작품을 찾으세요?</p>`:''}
 ${T.length?`<div class="gs-g"><small>열린 판</small>${T.map(t=>item('#'+t.id,'data-act="gsgo"',ph(t.poster),t.title,(CATS.find(c=>c.id===t.cat)||{}).name||'',t.closed?['결과 보기','x']:['투표하기','on'])).join('')}</div>`:''}
 ${W.length?`<div class="gs-g"><small>아직 판이 없는 작품</small>${W.map(w=>{const k=String(w.key).split(':');return item('',`data-act="wk-open" data-m="${k[0]==='movie'?'movie':'tv'}" data-id="${+k[1]}"`,ph(w.poster),w.title,`${k[0]==='movie'?'영화':'드라마'} ${w.year||''}`,['작품 정보, 판 요청','w'])}).join('')}</div>`:''}
 ${r.actor?`<a class="gs-actor" href="#actors" data-act="gsactor" data-q="${esc(r.actor.name)}">배우 <b>${esc(r.actor.name)}</b> 님은 배우 탭에서 찾아요 <span>배우 탭으로</span></a>`:''}
 <button class="gs-x" data-act="gsclose">닫기</button></div>`}
document.addEventListener('submit',e=>{if(e.target.id!=='gs')return;e.preventDefault();e.stopImmediatePropagation();wsRun($('#gq').value,true)},true);
document.addEventListener('input',e=>{if(e.target.id!=='gq')return;clearTimeout(WS.t);const v=e.target.value;WS.t=setTimeout(()=>wsRun(v,false),280)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="gsgo"],[data-act="gsclose"],[data-act="gsactor"],#gsRes [data-act="wk-open"]');if(!b)return;const a=b.dataset.act;
 if(a==='gsactor'){AC.q=b.dataset.q;AC.res=null;setTimeout(()=>{const f=document.querySelector('#acHub [data-act="acq"]');if(f){$('#acQ').value=AC.q;f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true}))}},400)}
 if(a!=='wk-open'){WS.r=null;WS.seq++;const box=$('#gsRes');if(box)box.innerHTML='';$('#gq').value=''}if(a==='gsclose')e.preventDefault()});
/* 작품 정보 시트가 공개 전 초안 판을 "팬 투표 중"으로 보여 주지 않게 */
(function(){const f=renderWorkSheet;renderWorkSheet=function(){if(WK&&Array.isArray(WK.topics))WK.topics=WK.topics.filter(t=>{const x=TOPICS.find(y=>y.id===t.id);return x&&hubOpen(x)});return f.apply(this,arguments)}})();

/* 랭킹은 캐스트버스의 하위 화면: 위에 캐스트버스로 돌아가는 줄 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="hubrk"]');if(!b)return;try{setRk(b.dataset.k)}catch(x){}track&&track('hub_go',{m:{to:'rank:'+b.dataset.k}})});
(function(){const side=document.querySelector('.side');if(!side)return;const a=document.createElement('a');a.className='rk-back';a.href='#';a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>홈';side.insertBefore(a,side.firstChild)})();

/* 12/3 광장 랭킹 카드 시안 B: 일주일 순위 레이스(배우 화력 상위 5명의 7일 순위, fire_race) */
let RACE=null,RACE_AT=0;
function raceY(r){return r&&r<=5?18+(r-1)*40:204}
function raceHTML(){const d=RACE;if(!d||!d.rows||!d.rows.length){if(!RACE_AT||Date.now()-RACE_AT>6e5){RACE_AT=Date.now();rpc('fire_race',{days:7,n:5}).then(r=>{RACE=r;document.querySelectorAll('.hb-race').forEach(el=>el.innerHTML=raceHTML())}).catch(()=>{})}return '<p class="hb-e">순위를 불러오는 중이에요</p>'}
 const n=d.days.length,X=i=>8+i*(244/(n-1));const rows=d.rows.map(r=>{const rk=r.ranks.map(x=>x==null?99:+x);return {...r,rk,up:rk[0]-rk[n-1]}});
 const top=rows.slice().sort((a,b)=>b.up-a.up)[0],hot=top&&top.up>0?top.pid:null;const grey=['#9a9a9a','#7a7a7a','#5e5e5e','#474747','#3a3a3a'];
 const lines=rows.map((r,i)=>{const pts=r.rk.map((x,j)=>`${X(j).toFixed(1)},${raceY(x)}`).join(' ');const on=r.pid===hot;return `<polyline points="${pts}" fill="none" stroke="${on?'#FF7A1A':grey[i]}" stroke-width="${on?3.5:2}" stroke-linejoin="round" stroke-linecap="round"/>`+(on?r.rk.map((x,j)=>`<circle cx="${X(j).toFixed(1)}" cy="${raceY(x)}" r="3.2" fill="#FF7A1A"/>`).join(''):'')});
 const hot1=rows.find(r=>r.pid===hot);const ord=rows.slice().sort((a,b)=>(b.pid===hot)-(a.pid===hot));
 const caps=rows.map(r=>{const y=raceY(r.rk[n-1]);const u=r.img?String(r.img).replace(/\/t\/p\/w\d+\//,'/t/p/h632/'):'';const nm=dnS(r.name);
  return `<a class="rc-cap${r.pid===hot?' on':''}" href="#a/${encodeURIComponent(r.name)}~${+r.pid}" style="top:${(y/222*100).toFixed(2)}%"><span class="rc-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><span><b>${r.rk[n-1]}위</b><small>${esc(nm)}</small></span></a>`}).join('');
 const newIn=rows.filter(r=>r.rk[0]>5).length;
 return `<div class="rc-chart"><svg viewBox="0 0 260 222" preserveAspectRatio="none" aria-hidden="true">${[1,2,3,4,5].map(r=>`<line x1="0" x2="260" y1="${raceY(r)}" y2="${raceY(r)}" stroke="#1f1f1f"/>`).join('')}<line x1="0" x2="260" y1="204" y2="204" stroke="#1f1f1f" stroke-dasharray="3 4"/>${ord.map(r=>lines[rows.indexOf(r)]).join('')}</svg>${caps}<span class="rc-out">6위 밖</span></div>
 <div class="rc-days">${d.days.map((x,i)=>`<span>${i===n-1?'오늘':x.slice(3).replace(/^0/,'')+'일'}</span>`).join('')}</div>
 <div class="rc-tags">${hot1?`<span class="on">이번 주 최대 상승 ${esc(dnS(hot1.name))} +${Math.min(hot1.up,99)}계단</span>`:''}${newIn?`<span>새로 5위 안에 ${newIn}명</span>`:''}<span>1위 화력 ${fmt(+rows[0].score||0)}</span></div>`}
/* 12/3 이탈 점검: 작품 페이지에서 이 작품의 촉, 상상 CF, 비슷한 판으로 */
(function(){if(typeof topicHero!=='function')return;const f=topicHero;topicHero=function(){f.apply(this,arguments);try{tpMore()}catch(e){}}})();
/* 12/31: 태그가 상상 캐스팅인 판(실존 인물, 제작된 적 없는 작품)에는 광고 자리와 상상 CF를 두지 않음 */
const TP_IMAG=['hgm'];/* 작품 목록 없이 여는 공유 화면용 판 id */
function tpImag(t){return !!(t&&((t.tags||[]).includes('상상 캐스팅')||TP_IMAG.includes(t.id)))}
const IMAG_VER='상상 캐스팅, 본인 참여 없음';
function tpMore(){const t=typeof topic==='function'&&topic();const th=document.querySelector('#topicView .th');if(!t||!th)return;
 const old=document.getElementById('tpMore');if(old)old.remove();
 const pm=((PM&&PM.list)||[]).filter(m=>m.topic_id===t.id&&m.status!=='settled');
 const sim=(TOPICS||[]).filter(x=>x.id!==t.id&&!x.closed&&((t.src_medium&&x.src_medium===t.src_medium)||(x.cat===t.cat))).slice(0,3);
 const L=[];if(pm.length)L.push(`<a href="#pm" data-act="tpPm" data-id="${+pm[0].id}"><b>촉 ${pm.length}</b><span>이 작품 예측</span></a>`);
 /* 12/6: 상상 CF는 캐스팅 탭의 상상 CF 판으로(예전 #w/판 주소는 없는 주소라 작품 탭 첫 화면이 열렸음) */
 {const w=(typeof WORK!=='undefined'&&WORK[t.id])||t.work||null,m=w&&w.tmdb_id?(w.kind==='영화'?'movie':'tv'):null;
  if(!tpImag(t))L.push(m?`<a href="${esc(cfHref('w:'+m+':'+(+w.tmdb_id),w.title||t.title))}"><b>상상 CF</b><span>어울리는 광고</span></a>`:`<a href="#" data-act="tp-cf" data-t="${esc(t.title)}"><b>상상 CF</b><span>어울리는 광고</span></a>`)}
 sim.forEach(x=>L.push(`<a href="#${esc(x.id)}"><b>${esc(String(x.title).slice(0,10))}</b><span>비슷한 판</span></a>`));
 /* 12/9 David: 이 작품을 먼저 다 보고 나서 인접 작품으로. 작품 머리 아래가 아니라 작품 페이지 맨 아래에 */
 const tv=document.getElementById('topicView');tv.insertAdjacentHTML('beforeend',`<section id="tpMore" class="tp-more-w" aria-label="이 작품과 이어진 곳"><h3>이 작품 다음으로</h3><nav class="tp-more">${L.join('')}</nav></section>`)}
/* 늦게 붙는 칸(탭 내용, 토론, 팬 콘텐츠)이 뒤에 생겨도 항상 맨 아래에 */
setInterval(()=>{if(document.hidden)return;const m=document.getElementById('tpMore'),tv=m&&m.parentElement;if(tv&&tv.lastElementChild!==m)tv.appendChild(m)},800);
document.addEventListener('click',e=>{const a=e.target.closest('[data-act="tpPm"]');if(!a)return;try{CK.v='det';CK.cur=+a.dataset.id}catch(x){}},true);

/* 12/3 외딴 화면 정리: 배우 탭 맨 위에 순위 레이스와 랭킹 전체, 작품 탭 끝에 작품 제안판 */
function acRaceMount(){const hub=document.getElementById('acHub');if(!hub||curView()!=='actors'||document.getElementById('acRace'))return;
 hub.insertAdjacentHTML('afterbegin',`<section id="acRace" class="hb-sec hb-rk ac-race"><header><div><h3>배우 화력 순위 레이스</h3><p>일주일 동안 누가 오르고 내렸나</p></div><a class="hb-more" href="#rank">랭킹 전체<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a></header><div class="hb-race">${raceHTML()}</div></section>`)}
function exPropsMount(){if(curView()!=='explore'||document.getElementById('exProps'))return;const gs=document.querySelectorAll('.c2g'),g=gs[gs.length-1];if(!g||!g.offsetParent)return;
 g.insertAdjacentHTML('afterend',`<a id="exProps" class="ex-props" href="#props"><b>보고 싶은 작품이 없나요?</b><span>작품 제안판에 올리면 표가 모인 작품부터 판이 열려요</span></a>`)}
setInterval(()=>{if(document.hidden)return;try{acRaceMount();exPropsMount()}catch(e){}},700);
/* 12/3 작품 페이지 아일랜드: 내려 읽어도 무슨 작품인지 화면 위에 계속(배우 페이지와 같은 방식) */
const TISL={io:null,on:false,open:false,tid:null};
function tislKill(){const el=document.getElementById('tisl');if(el)el.remove();if(TISL.io){TISL.io.disconnect();TISL.io=null}TISL.on=false;TISL.open=false;TISL.tid=null}
function tislSec(){const el=document.getElementById('tisl');if(!el)return;if(curView()!=='topic'){tislKill();return}const s=el.querySelector('.isl-sec');if(!s)return;
 const tab=document.querySelector('#topicView [data-act="ttab"].on'),role=document.querySelector('#topicView .rtabs .on,#topicView [data-act="rchip"].on');
 const txt=(role&&role.textContent.trim()?role.textContent.trim().replace(/\s+/g,' ').slice(0,14)+' 역':'')||(tab?tab.textContent.trim():'')||'작품 페이지';
 if(s.textContent!==txt){s.textContent=txt;s.classList.remove('flip');void s.offsetWidth;s.classList.add('flip')}}
function tislMount(){const t=typeof topic==='function'&&topic(),th=document.querySelector('#topicView .th');if(!t||!th){tislKill();return}if(TISL.tid===t.id&&document.getElementById('tisl'))return;tislKill();TISL.tid=t.id;
 const p=(typeof tPoster==='function'&&tPoster(t))||'',src=p?String(p).replace(/\/t\/p\/w\d+\//,'/t/p/w342/'):'',ver=(typeof verLabel==='function'&&verLabel(t.cat))||'';
 const info=[t.src_medium?t.src_medium+' 원작':'',ver,(t.work&&t.work.year)||''].filter(Boolean).join(', '),ov=(t.work&&(t.work.overview||t.work.desc))||t.info||'';
 const el=document.createElement('div');el.id='tisl';el.setAttribute('role','navigation');el.setAttribute('aria-label',t.title+' 작품 페이지 바로가기');
 el.innerHTML=`<button class="isl-pill" aria-expanded="false">${src?`<img src="${esc(src)}" alt="">`:`<span class="isl-ph">${esc(String(t.title)[0]||'')}</span>`}<span class="isl-tx"><b>${esc(t.title)}</b><small class="isl-sec">${esc(info||'작품 페이지')}</small></span></button>
 <div class="isl-card" hidden>${src?`<img class="isl-big" src="${esc(src)}" alt="${esc(t.title)}">`:''}<div class="isl-in"><span class="sub">${esc(info||'지금 보는 작품')}</span><b class="isl-nm">${esc(t.title)}</b>${ov?`<p class="isl-info">${esc(String(ov).slice(0,140))}</p>`:''}
 <div class="isl-act"><button class="b sm" data-tisl="top">맨 위로</button><a class="b sm buy" href="#vs" data-act="vsHere">이 작품 VS</a>${(()=>{const w=(typeof WORK!=='undefined'&&WORK[t.id])||t.work||null;return w&&w.tmdb_id?`<button class="b sm" data-act="wk-open" data-m="${w.kind==='영화'?'movie':'tv'}" data-id="${+w.tmdb_id}">작품 정보</button>`:`<button class="b sm" data-act="tp-wk" data-t="${esc(t.title)}">작품 정보</button>`})()}</div></div></div>`;
 document.body.appendChild(el);const pill=el.querySelector('.isl-pill'),card=el.querySelector('.isl-card');
 const set=o=>{TISL.open=o;el.classList.toggle('open',o);card.hidden=!o;pill.setAttribute('aria-expanded',o)};
 pill.addEventListener('click',()=>set(!TISL.open));
 el.addEventListener('click',e=>{const b=e.target.closest('[data-tisl]');if(b&&b.dataset.tisl==='top')scrollTo({top:0,behavior:'smooth'});if(e.target.closest('a,[data-tisl]'))set(false)});
 TISL.io=new IntersectionObserver(es=>{for(const e of es){TISL.on=!e.isIntersecting&&e.boundingClientRect.top<0;el.classList.toggle('show',TISL.on);if(!TISL.on)set(false);else tislSec()}},{threshold:0});TISL.io.observe(th)}
(function(){if(typeof topicHero!=='function')return;const f=topicHero;topicHero=function(){f.apply(this,arguments);try{tislMount()}catch(e){}}})();
addEventListener('scroll',()=>{if(document.getElementById('tisl'))requestAnimationFrame(tislSec)},{passive:true});
addEventListener('hashchange',()=>setTimeout(()=>{if(curView()!=='topic')tislKill();else tislMount()},50));
document.addEventListener('click',e=>{if(TISL.open&&!e.target.closest('#tisl')){const el=document.getElementById('tisl');if(el){el.classList.remove('open');el.querySelector('.isl-card').hidden=true;TISL.open=false}}});

/* 작품 정보를 아직 못 불러온 판: 제목으로 TMDB에서 같은 작품을 찾아 상상 CF 판으로 */
document.addEventListener('click',async e=>{const a=e.target.closest('[data-act="tp-cf"],[data-act="tp-wk"]');if(!a)return;const wk=a.dataset.act==='tp-wk';e.preventDefault();const q=a.dataset.t||'',nt=v=>String(v||'').toLowerCase().replace(/[\s:\-'".,!?~]/g,'');
 try{const L=await fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q})}).then(r=>r.ok?r.json():[]);
  const w=(Array.isArray(L)?L:[]).find(x=>nt(x.title)===nt(q)||nt(x.orig)===nt(q))||(Array.isArray(L)?L[0]:null);
  if(w){if(wk){openWork(w.m,+w.id);return}hashGo(cfHref('w:'+w.m+':'+(+w.id),w.title).slice(1));return}toast&&toast(wk?'작품 정보를 아직 찾지 못했어요':'이 작품의 상상 CF를 아직 열 수 없어요')}catch(x){}});
