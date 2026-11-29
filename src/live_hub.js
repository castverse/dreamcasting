/* ===== 탭 개편(11/28): 광장(허브), 작품(투표 카드와 작품 찾기), 배우(팬 페이지), VS 한판(내 픽), 촉(예측), 랭킹, 나 =====
   광장은 다른 탭의 지금 하이라이트를 모아 보여 주고 각 탭으로 이어 줌. 투표 카드는 작품 탭의 '캐스팅 투표'로 옮김 */
const HIC={star:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
 chok:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg>',
 film:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>'};
let WMODE='cast';try{WMODE=localStorage.getItem('wMode')||'cast'}catch(e){}
navItems=function(){const v=curView(),me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me',myPage=v==='page'&&PAGE&&((PAGE.kind==='u'&&PROF&&PAGE.nick===PROF.nickname)||PAGE.kind==='me');
 const unread=(typeof NOTICES!=='undefined'&&NOTICES?NOTICES.filter(x=>!x.read).length:0),aPage=v==='page'&&PAGE&&PAGE.kind==='a';
 return [['#','광장',IC.home,v==='hub'],['#'+(WMODE==='explore'?'explore':'cast'),'작품',HIC.film,v==='deck'||v==='explore'||v==='topic'],['#actors','배우',HIC.star,v==='actors'||aPage],['#vs','VS 한판',IC.vs,v==='vs'],['#pm','촉',HIC.chok,v==='pm'],['#rank','랭킹',IC.trophy,v==='rank'],[me,USER?(PROF?'나':'닉네임'):'로그인',IC.user,myPage,unread]]};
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
 d.parentNode.insertBefore(s,d);const h=document.createElement('section');h.id='hub';h.className='hub';h.setAttribute('aria-label','광장 하이라이트');s.parentNode.insertBefore(h,s);
 const a=document.createElement('section');a.id='acHub';a.className='achub';a.setAttribute('aria-label','배우 팬 페이지');s.parentNode.insertBefore(a,s)})();
/* VS 한판 탭에는 내 픽만. 촉 탭 머리말 */
vsTabsHTML=function(){return VSMODE==='pm'?`<div class="chok-hd"><h2>촉</h2><p>광장의 선택과 화제의 결과를 먼저 맞히면 포인트를 받아요</p></div>`:''};

/* ---------- 광장(허브) ---------- */
const HUB={at:0,pm:null,vs:null,fb:null,busy:false};
const hubOpen=t=>!t.closed_at&&(!t.opens_at||new Date(t.opens_at)<=Date.now());
const hubPoster=t=>(t.work&&t.work.poster)||t.poster||'';
async function hubLoad(){if(HUB.busy||Date.now()-HUB.at<60000)return false;HUB.busy=true;
 try{const [pm,fb,vs]=await Promise.all([rpc('pm_feed',{lim:4}).catch(()=>[]),rpc('fan_board',{lim:6}).catch(()=>[]),rpc('vs_pair',{s:SID||'',prefer:null,avoid:[]}).catch(()=>null)]);
  HUB.pm=pm||[];HUB.fb=fb||[];HUB.vs=vs&&vs.a&&vs.b?vs:null;
  if(!FEED.length||!LEAD.length)await loadSide().catch(()=>{});
  await loadNames([...HUB.fb.map(x=>x.name),...(HUB.vs?[HUB.vs.a.name,HUB.vs.b.name]:[])]).catch(()=>{});HUB.at=Date.now()}finally{HUB.busy=false}return true}
function hubSec(cls,title,sub,href,more,body){return `<section class="hb-sec ${cls}"><header><div><h3>${title}</h3>${sub?`<p>${sub}</p>`:''}</div><a class="hb-more" href="${href}">${more}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a></header>${body}</section>`}
function hubRender(){const box=$('#hub');if(!box||curView()!=='hub')return;
 const open=TOPICS.filter(hubOpen),fresh=open.slice().sort((a,b)=>new Date(b.opens_at||b.created_at||0)-new Date(a.opens_at||a.created_at||0)).slice(0,8);
 const soon=open.filter(t=>t.closes_at).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at))[0];
 const days=t=>{const d=Math.ceil((new Date(t)-Date.now())/864e5);return d<=0?'오늘 마감':`D-${d}`};
 const hi=PROF?`<b>${esc(PROF.nickname)}</b>님, 오늘의 광장이에요`:'오늘의 광장이에요';
 const hero=`<div class="hb-hero"><p class="hb-k">DREAM CASTING</p><h1>${hi}</h1><div class="hb-stat"><span><b class="num">${open.length}</b>열린 판</span>${soon?`<span><b class="num">${days(soon.closes_at)}</b>가장 먼저 마감</span>`:''}${PROF?`<span><b class="num">${fmt(PROF.points)}</b>내 포인트</span>`:''}</div></div>`;
 const works=hubSec('hb-works','새로 열린 캐스팅','작품 탭에서 배역마다 한 표씩','#cast','투표하러 가기',
  `<div class="hb-posters">${fresh.map(t=>{const u=hubPoster(t);return `<a href="#${esc(t.id)}" class="hb-pt"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc((t.title||'?')[0])}</span><b>${esc(t.title)}</b><small>${esc(verLabel(t.cat)||t.info||'')}</small></a>`}).join('')||'<p class="hb-e">곧 새 판이 열려요</p>'}</div>${soon?`<a class="hb-line" href="#${esc(soon.id)}"><em>${days(soon.closes_at)}</em>《${esc(soon.title)}》 투표가 곧 닫혀요</a>`:''}`);
 const v=HUB.vs,vs=hubSec('hb-vs','VS 한판','둘 중 한 명, 내 취향대로','#vs','대결하러 가기',v?`<a class="hb-duel" href="#vs" data-act="hubvs"><span>${vsFace(v.a.name)}<b>${dispHTML(v.a.name)}</b></span><i>VS</i><span>${vsFace(v.b.name)}<b>${dispHTML(v.b.name)}</b></span><small>${esc(v.title||'')}${v.ch?` ${esc(String(v.ch).replace(/\s*\(.*\)$/,''))} 역`:''}</small></a>`:`<p class="hb-e">${HUB.at?'지금 열린 대결이 없어요':'대결을 불러오는 중'}</p>`);
 const pmRow=m=>{const sa=+m.sa||0,sb=+m.sb||0,t=sa+sb,pa=t?Math.round(sa/t*100):50,q=m.kind==='role'||m.kind==='vs'?`《${m.title}》 ${String(m.ch||'').replace(/\s*\(.*\)$/,'')} 역, ${dispName(m.a.name).replace(/\s*\(.*\)$/,'')} 대 ${dispName(m.b.name).replace(/\s*\(.*\)$/,'')}`:m.q;
  return `<a class="hb-pm" href="#pm" data-act="hubpm" data-id="${+m.id}"><span class="q">${esc(q)}</span><span class="bar"><i style="width:${pa}%"></i></span><span class="meta"><b>${pa}% 대 ${100-pa}%</b><small>${m.n?`${m.n}명 예측`:'첫 예측을 남겨 보세요'}, ${pmLeft(m.closes_at)}</small></span></a>`};
 const pm=hubSec('hb-pm-s','촉','맞히면 포인트, 지금 열린 예측','#pm','예측하러 가기',(HUB.pm||[]).slice(0,3).map(pmRow).join('')||`<p class="hb-e">${HUB.at?'열린 예측이 없어요':'예측을 불러오는 중'}</p>`);
 const ac=hubSec('hb-ac','배우 화력','팬이 많이 모인 배우의 팬 페이지','#actors','배우 더 보기',`<div class="hb-faces">${(HUB.fb||[]).map((r,i)=>`<a href="#a/${encodeURIComponent(r.name)}~${+r.id}"><span class="rkn">${i+1}</span>${vsFace(r.name)}<b>${esc(dispName(r.name).replace(/\s*\(.*\)$/,''))}</b><small>팬 ${fmt(r.fans)}</small></a>`).join('')||'<p class="hb-e">배우를 불러오는 중</p>'}</div>`);
 const rk=hubSec('hb-rk','안목 랭킹','광장을 가장 잘 읽는 사람들','#rank','랭킹 전체',`<ol class="hb-lead">${LEAD.slice(0,3).map((l,i)=>`<li><b class="num">${i+1}</b><a href="#u/${encodeURIComponent(l.nickname)}">${esc(l.nickname)}</a><small>명성 ${fmt(l.fame)}</small></li>`).join('')||'<li class="hb-e">아직 집계 전이에요</li>'}</ol>`);
 const me=PROF?hubSec('hb-me','나','내 캐스팅 팀과 기록',`#u/${encodeURIComponent(PROF.nickname)}`,'내 페이지','<p class="hb-mel">내가 고른 팀, 업적, 초대 코드를 내 페이지에서 볼 수 있어요</p>')
  :hubSec('hb-me','나','초대 코드로 들어온 사람만 투표할 수 있어요','#me','로그인',`<button class="hb-cta" data-act="google">구글로 시작하기</button>`);
 const news=FEED.length?hubSec('hb-news','광장 소식','','#rank','소식 더 보기',`<ul class="hb-feed">${FEED.slice(0,4).map(f=>`<li>${workLinks(esc(f.body))}</li>`).join('')}</ul>`):'';
 box.innerHTML=hero+works+vs+pm+ac+rk+me+news;
 hubLoad().then(ch=>{if(ch&&curView()==='hub')hubRender()})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="hubvs"],[data-act="hubpm"]');if(!b)return;
 if(b.dataset.act==='hubvs'&&HUB.vs){DUEL=Object.assign({vsf:true,hi:null,res:null,t0:performance.now()},HUB.vs);VSF_ROLE=HUB.vs.rid;VSF_RUN=1;HUB.vs=null;HUB.at=0;track&&track('hub_go',{m:{to:'vs'}})}
 if(b.dataset.act==='hubpm'){PM.want=+b.dataset.id;PM.list=null;track&&track('hub_go',{m:{to:'pm'}})}});
document.addEventListener('click',e=>{const b=e.target.closest('#hub .hb-more,#hub .hb-pt,#hub .hb-line,#hub .hb-faces a');if(b)track&&track('hub_go',{m:{to:b.getAttribute('href')}})});

/* ---------- 배우 탭: 내 팬 배우, 찾기, 화력 순위. 배우마다 "투표할 배역(이미 후보), 추천할 배역(아직 후보 아님)" 수를 보여 주고 바로 그 목록으로 ---------- */
const AC={fb:null,q:'',res:null,mine:null,loop:{},busy:false};
async function acLoop(list){const ids=(list||[]).map(x=>+x.id).filter(x=>x&&!(x in AC.loop));if(!ids.length)return;try{Object.assign(AC.loop,await rpc('actor_loop',{pids:ids})||{})}catch(e){}}
async function acLoad(){if(AC.fb||AC.busy)return;AC.busy=true;
 try{const [fb,mine]=await Promise.all([rpc('fan_board',{lim:24}).catch(()=>[]),USER&&PROF?rpc('my_fan_actors',{}).catch(()=>[]):Promise.resolve([])]);AC.fb=fb||[];AC.mine=mine||[];
  await Promise.all([acLoop([...AC.fb,...AC.mine]),loadNames([...AC.fb,...AC.mine].map(x=>x.name)).catch(()=>{})])}catch(e){AC.fb=AC.fb||[]}
 AC.busy=false;if(curView()==='actors')acRender()}
function acHref(r){return `#a/${encodeURIComponent(r.name)}${r.id?'~'+(+r.id):''}`}
function acCard(r,i){const nm=dispName(r.name).replace(/\s*\(.*\)$/,''),L=AC.loop[r.id],h=acHref(r);
 return `<div class="ac-c"><a class="ac-p" href="${h}">${i!=null?`<span class="rkn">${i+1}</span>`:''}${vsFace(r.name)}<b>${esc(nm)}</b>${r.fans!=null?`<small>팬 ${fmt(r.fans)}</small>`:''}</a>${L?`<span class="ac-l"><a href="${h}" data-act="acjump" data-to="races" class="${L.vote?'':'z'}">투표 <b>${L.vote}</b></a><a href="${h}" data-act="acjump" data-to="dream" class="${L.rec?'':'z'}">추천 <b>${L.rec}</b></a></span>`:''}</div>`}
function acRender(){const box=$('#acHub');if(!box)return;
 box.innerHTML=`<div class="ac-hd"><h2>배우</h2><p>배우마다 <b>투표</b>는 이미 후보에 오른 배역, <b>추천</b>은 아직 후보가 아니라 새로 올릴 수 있는 배역 수예요. 숫자를 누르면 그 목록으로 가요</p></div>
 <form class="ac-q" data-act="acq"><input type="search" id="acQ" maxlength="20" placeholder="배우 이름으로 팬 페이지 찾기" value="${esc(AC.q)}" aria-label="배우 이름"><button class="b sm">찾기</button></form>
 ${AC.res?`<section class="ac-sec"><h3>찾은 배우</h3><div class="ac-grid">${AC.res.length?AC.res.map(r=>acCard(r)).join(''):'<p class="hb-e">이름이 맞는 배우가 없어요</p>'}</div></section>`:''}
 ${AC.mine&&AC.mine.length?`<section class="ac-sec"><h3>내 팬 배우</h3><p class="ac-s">팬 채널에 들어간 배우예요. 새 배역 후보에 오르면 알려 드려요</p><div class="ac-grid">${AC.mine.map(r=>acCard(r)).join('')}</div></section>`:(USER&&PROF&&AC.mine?'<section class="ac-sec"><h3>내 팬 배우</h3><p class="ac-s">배우 팬 페이지에서 팬 채널에 들어가면 여기에 모여요</p></section>':'')}
 <section class="ac-sec"><h3>배우 화력 순위</h3><p class="ac-s">팬 수와 받은 표로 매겨요</p><div class="ac-grid">${AC.fb?AC.fb.map((r,i)=>acCard(r,i)).join('')||'<p class="hb-e">후보가 올라오면 화력이 집계돼요</p>':'<p class="hb-e">불러오는 중</p>'}</div></section>`;
 acLoad()}
document.addEventListener('submit',async e=>{const f=e.target.closest('[data-act="acq"]');if(!f)return;e.preventDefault();const q=($('#acQ').value||'').trim();AC.q=q;if(!q){AC.res=null;acRender();return}
 try{AC.res=(await rpc('people_search',{q})||[]).slice(0,12);await Promise.all([acLoop(AC.res),loadNames(AC.res.map(x=>x.name)).catch(()=>{})])}catch(err){AC.res=[]}track&&track('actor_search',{m:{q}});acRender()});
/* 숫자를 누르면 배우 페이지의 해당 목록(지금 물망에 오른 작품 / 이 배역은 어때요?)으로 바로 내려감 */
let AC_JUMP=null;
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="acjump"]');if(!b)return;AC_JUMP=b.dataset.to;track&&track('actor_jump',{m:{to:AC_JUMP}})});
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);if(AC_JUMP){const to=AC_JUMP;AC_JUMP=null;setTimeout(()=>{const el=to==='dream'?$('#dream'):(document.querySelector('#page .races')||{}).parentElement;if(el)el.scrollIntoView({behavior:'smooth',block:'start'});else if(to==='dream')toast('지금 새로 추천할 수 있는 배역이 없어요')},120)}return r}})();
/* 카드 투표: 지금 보고 있는 후보의 팬 페이지로 가는 길 */
(function(){const f=hcHint;hcHint=function(r,cs){const b=f(r,cs),c=cs&&cs[HC.sel];const l=c&&!c.keep&&c.name?`<a class="hc-fan" href="#a/${encodeURIComponent(c.name)}${c.person_id?'~'+(+c.person_id):''}">${esc(dispName(c.name).replace(/\s*\(.*\)$/,''))} 팬 페이지 보기</a>`:'';return b?`${b}<br>${l}`:l}})();
