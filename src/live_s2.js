/* ===== 2단계: 주간 캐스팅 시즌(플랫폼 설계 리뷰) =====
   월 00:00 개막, 목 밤 12시 마감, 금 발표. 시즌 판 3~5개. 광장 맨 위 시즌 카드와 시즌 화면(#season, #season/N) */
let SEASON=null,SEASON_AT=0,SEASON_BUSY=false;const SEASON_PAST={};
async function seasonLoad(force){if(SEASON_BUSY)return SEASON;if(SEASON&&!force&&Date.now()-SEASON_AT<60000)return SEASON;SEASON_BUSY=true;
 try{SEASON=await rpc('season_now');SEASON_AT=Date.now();const names=[];for(const t of (SEASON.topics||[]))for(const r of t.roles||[]){if(r.mine)names.push(r.mine.name);if(r.win)names.push(r.win.name)}
  if(names.length)await loadNames(names).catch(()=>{})}catch(e){SEASON=SEASON||null}SEASON_BUSY=false;return SEASON}
function snLeft(iso){const ms=new Date(iso)-Date.now();if(ms<=0)return '마감';const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return d>0?`${d}일 ${h}시간`:h>0?`${h}시간 ${m}분`:`${m}분`}
function snPoster(t){return t.poster?(String(t.poster).startsWith('http')?t.poster:'https://image.tmdb.org/t/p/w342'+t.poster):''}
function snFirstOpen(s){for(const t of (s.topics||[]))for(const r of t.roles||[])if(!r.mine)return {tid:t.id,rid:r.id};return null}
function snCard(s){if(!s||!(s.topics||[]).length)return '';const me=s.me||{},open=s.phase==='open',rl=+me.roles||0,pk=+me.picked||0,pct=rl?Math.round(pk/rl*100):0;
 const posters=`<div class="sn-pt">${s.topics.map(t=>{const u=snPoster(t),n=(t.roles||[]).length,m=(t.roles||[]).filter(r=>r.mine).length;
  return `<a href="#${esc(t.id)}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc((t.title||'?')[0])}</span><b>${esc(t.title)}</b><small>${open?(m>=n?'다 골랐어요':`${m}/${n} 배역`):`${n}개 배역`}</small></a>`}).join('')}</div>`;
 if(open){const nx=snFirstOpen(s),prev=s.prev&&s.prev.me&&s.prev.me.picked>0?s.prev:null;
  return `<section class="sn-card" id="hbSeason" aria-label="이번 주 캐스팅 시즌"><header><div><small>주간 캐스팅 시즌</small><h3>시즌 ${+s.no}</h3></div><div class="sn-clock"><small>목요일 밤 12시 마감</small><b data-snleft="${esc(s.closes)}">${snLeft(s.closes)}</b></div></header>
  ${posters}<div class="sn-prog"><span><i style="width:${pct}%"></i></span><small>${rl}개 배역 중 <b>${pk}</b>개 골랐어요</small></div>
  ${nx?`<button class="b buy sn-go" data-act="s1go" data-tid="${esc(nx.tid)}" data-rid="${+nx.rid}" data-from="season">${pk?'이어서 고르기':'시즌 판 시작하기'}</button>`:`<a class="b sn-go" href="#season">다 골랐어요. 금요일 발표 전에 내 픽 보기</a>`}
  ${prev?`<a class="sn-prev" href="#season/${+prev.no}">지난 시즌 ${+prev.no}: ${+prev.me.picked}개 중 <b>${+(prev.me.hits||0)}개 적중</b></a>`:''}</section>`}
 const top=(s.board||[]).slice(0,3);
 return `<section class="sn-card done" id="hbSeason" aria-label="시즌 결과"><header><div><small>시즌 ${+s.no} 결과 발표</small><h3>${pk?`${pk}개 중 <em>${+(me.hits||0)}개</em> 적중`:'이번 시즌 결과가 나왔어요'}</h3></div><div class="sn-clock"><small>다음 시즌</small><b>월요일 0시</b></div></header>
 ${posters}${top.length?`<ol class="sn-top">${top.map((x,i)=>`<li><b class="num">${i+1}</b><a href="#u/${encodeURIComponent(x.nickname)}">${esc(x.nickname)}</a><small>${+x.hits}개 적중</small></li>`).join('')}</ol>`:''}
 <a class="b buy sn-go" href="#season">결과 전체 보기</a></section>`}
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);if(curView()!=='hub')return;const box=$('#hub');if(!box)return;
 const put=()=>{const old=$('#hbSeason');if(old)old.remove();const h=snCard(SEASON);if(!h)return;const tmp=document.createElement('div');tmp.innerHTML=h;const el=tmp.firstElementChild,hero=box.querySelector('.hb-hero');
  if(hero&&hero.nextSibling)box.insertBefore(el,hero.nextSibling);else box.insertBefore(el,box.firstChild)};
 put();seasonLoad().then(()=>{if(curView()==='hub')put()})}})();
setInterval(()=>{document.querySelectorAll('[data-snleft]').forEach(el=>{el.textContent=snLeft(el.dataset.snleft)})},30000);
/* 투표하면 시즌 진행도가 바로 바뀌게 */
(function(){if(typeof castPick!=='function')return;const f=castPick;castPick=async function(){const r=await f.apply(this,arguments);SEASON_AT=0;return r}})();

/* ---------- 시즌 화면 ---------- */
(function(){const d=$('#deck');if(!d)return;const s=document.createElement('section');s.id='snView';s.className='snview';s.setAttribute('aria-label','캐스팅 시즌');d.parentNode.insertBefore(s,d)})();
(function(){const f=navSpecial;navSpecial=function(h){const m=/^season(?:\/(\d+))?$/.exec(h||'');
 if(m){VIEWX=null;showDeck(false);showHome(false);VIEWX='season';renderTabbar();scrollTo({top:0});snRender(m[1]?+m[1]:null);track('season_view',{m:{no:m[1]||''}});return}f(h)}})();
(function(){const f=navItems;navItems=function(){const a=f.apply(this,arguments);if(curView()==='season'&&a[0])a[0][3]=true;return a}})();
async function snPast(n){if(SEASON_PAST[n])return SEASON_PAST[n];const [topics,me,board]=await Promise.all([rpc('season_topics',{n}),rpc('season_me',{n}),rpc('season_board',{n,lim:10})]);
 const names=[];for(const t of topics||[])for(const r of t.roles||[]){if(r.mine)names.push(r.mine.name);if(r.win)names.push(r.win.name)}await loadNames(names).catch(()=>{});
 const s={no:n,phase:'result',topics:topics||[],me:me||{},board:board||[]};SEASON_PAST[n]=s;return s}
function snRole(r,shown,open){const nm=String(r.ch||'').replace(/\s*\(.*\)$/,''),mine=r.mine,win=r.win,hit=shown&&mine&&win&&mine.cid===win.cid;
 return `<li class="sn-r${hit?' hit':shown&&mine?' miss':''}"><b class="ch">${esc(nm)} 역</b>
 <span class="who">${mine?`${vsFace(mine.name)}<span><small>내 픽</small><b>${esc(dispName(mine.name).replace(/\s*\(.*\)$/,''))}</b></span>`:`<span><small>내 픽</small><b class="z">${open?'아직 안 골랐어요':'고르지 않았어요'}</b></span>`}</span>
 ${shown?(win?`<span class="who"><span class="mk" aria-label="${hit?'적중':'빗나감'}">${hit?'적중':mine?'빗나감':''}</span>${vsFace(win.name)}<span><small>광장 1위 ${+win.share||0}%</small><b>${esc(dispName(win.name).replace(/\s*\(.*\)$/,''))}</b></span></span>`:'<span class="who"><small>표가 없어요</small></span>'):`<span class="who"><small>금요일 발표</small></span>`}</li>`}
async function snRender(n){const box=$('#snView');if(!box)return;box.innerHTML='<p class="hb-e">시즌을 불러오는 중</p>';
 let s;try{const cur=await seasonLoad(true);s=!n||(cur&&n===cur.no)?cur:await snPast(n)}catch(e){s=null}
 if(curView()!=='season')return;if(!s){box.innerHTML='<p class="hb-e">시즌 정보를 불러오지 못했어요</p>';return}
 const open=s.phase==='open',shown=!open,me=s.me||{},no=+s.no;
 box.innerHTML=`<div class="ac-hd"><h2>시즌 ${no}${open?'':' 결과'}</h2><p>${open?`목요일 밤 12시에 마감하고 금요일에 1위를 발표해요. 남은 시간 <b data-snleft="${esc(s.closes)}">${snLeft(s.closes)}</b>`:`광장 1위와 내 픽이 같으면 적중이에요`}</p></div>
 <div class="sn-sum"><div><b>${+me.picked||0}<small>/${+me.roles||0}</small></b><span>고른 배역</span></div><div><b>${shown?(+me.hits||0):'?'}</b><span>적중</span></div><div><b>${shown&&me.picked?Math.round((+me.hits||0)/me.picked*100)+'%':'?'}</b><span>적중률</span></div></div>
 ${(s.topics||[]).map(t=>{const u=snPoster(t);return `<article class="sn-t"><a class="sn-th" href="#${esc(t.id)}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc((t.title||'?')[0])}</span><span><b>${esc(t.title)}</b><small>${esc(verLabel(t.cat)||'')}</small></span></a>
  <ul>${(t.roles||[]).map(r=>snRole(r,shown,open)).join('')}</ul>${open&&(t.roles||[]).some(r=>!r.mine)?`<button class="b sm buy" data-act="s1go" data-tid="${esc(t.id)}" data-rid="${+((t.roles||[]).find(r=>!r.mine)||{}).id||''}" data-from="season">이 판 고르기</button>`:''}</article>`}).join('')||'<p class="hb-e">이 시즌에는 판이 없어요</p>'}
 ${shown&&(s.board||[]).length?`<section class="hb-sec"><header><div><h3>시즌 ${no} 안목 순위</h3><p>적중 수, 같으면 많이 고른 순</p></div></header><ol class="hb-lead">${s.board.map((x,i)=>`<li><b class="num">${i+1}</b><a href="#u/${encodeURIComponent(x.nickname)}">${esc(x.nickname)}</a><small>${+x.picked}개 중 ${+x.hits}개 적중</small></li>`).join('')}</ol></section>`:''}
 ${no>1?`<a class="hb-line" href="#season/${no-1}">지난 시즌 ${no-1} 결과 보기</a>`:''}`}

/* ===== 2단계: 나 탭 두 정체성(캐스팅 감독, 매니지먼트 대표)과 기록 =====
   내 페이지 위에 세 칸 전환. 감독: 캐스팅 DNA, 적중 기록, 내 취향, 내 팀. 대표: 내 배우 로스터와 수주. 기록: 업적, 메뉴, 초대 */
let MEID=null,MEID_AT=0;
async function meIdLoad(force){if(MEID&&!force&&Date.now()-MEID_AT<30000)return MEID;try{MEID=await rpc('me_identity');MEID_AT=Date.now();
 const ns=((MEID&&MEID.manager&&MEID.manager.actors)||[]).map(a=>a.name);if(ns.length)await loadNames(ns).catch(()=>{})}catch(e){}return MEID}
function meTab(){try{return localStorage.getItem('meTab')||'dir'}catch(e){return 'dir'}}
function meDirHTML(x){if(!x)return '<p class="hb-e">불러오는 중</p>';const d=x.director||{},v=+d.votes||0,tags=d.tags||[],pc=n=>v?Math.round(n/v*100):0;
 const pick=g=>tags.filter(t=>t.g===g).slice(0,g==='A'?2:1);const top=[...pick('A'),...pick('B'),...pick('C')];
 const lead=+d.lead||0,sub=+d.sub||0,ls=lead+sub,cats=(d.cats||[]).slice(0,2),eye=d.eye||{};
 const dna=v<5?`<p class="me-e">표를 5개 이상 던지면 캐스팅 DNA가 선명해져요. 지금 ${v}개</p>`:`<div class="me-dna">${top.map(t=>`<span class="g${esc(t.g)}"><b>${esc(t.l)}</b><small>${pc(t.n)}%</small></span>`).join('')}</div>
  <div class="me-bar"><span style="width:${ls?Math.round(lead/ls*100):50}%"></span></div><p class="me-bl"><span>주연 ${lead}</span><span>조연 ${sub}</span></p>
  <p class="me-l">${cats.length?`자주 고르는 판: ${cats.map(c=>esc(verLabel(c.cat)||c.cat)).join(', ')}. `:''}${d.keeps?`원작 그대로를 ${+d.keeps}번 골랐어요.`:'원작 배우보다 새 얼굴을 고르는 편이에요.'}</p>`;
 const ss=(d.seasons||[]).filter(s=>+s.picked>0||s.hits!=null).slice(0,4);
 return `<section class="me-c"><header><h3>캐스팅 DNA</h3><small>내가 고른 ${v}개 배역 기준</small></header>${dna}</section>
 <section class="me-c"><header><h3>적중 기록</h3><a href="#season">이번 시즌</a></header>
 <ul class="me-hit">${ss.map(s=>`<li><a href="#season/${+s.no}"><b>시즌 ${+s.no}</b><span>${+s.picked}/${+s.roles} 골랐어요</span><em>${s.hits==null?'발표 전':`${+s.hits}개 적중`}</em></a></li>`).join('')||'<li class="me-e">이번 시즌 판을 고르면 금요일에 적중이 기록돼요</li>'}
 <li><a href="#pm"><b>촉 안목</b><span>${eye.n?`${+eye.n}개 중 ${+eye.hits}개 적중`:'정산된 촉이 아직 없어요'}</span><em>${eye.n?`${+eye.rate}%${eye.rank?`, ${+eye.rank}위`:''}`:''}</em></a></li></ul></section>`}
function meMgrHTML(x){if(!x)return '<p class="hb-e">불러오는 중</p>';const as=(x.manager&&x.manager.actors)||[];
 const tot=as.reduce((a,b)=>a+(+b.races||0),0),lead=as.reduce((a,b)=>a+(+b.leading||0),0);
 return `<section class="me-c"><header><h3>내 배우 로스터</h3><small>가상 매니지먼트예요. 실제 소속사와 관계없어요</small></header>
 ${as.length?`<div class="me-sum"><div><b>${as.length}</b><span>내 배우</span></div><div><b>${tot}</b><span>후보로 오른 배역</span></div><div><b>${lead}</b><span>지금 1위</span></div></div>
 <ul class="me-ros">${as.map(a=>{const nm=dispName(a.name).replace(/\s*\(.*\)$/,''),b=a.best;return `<li><a class="nm" href="#a/${encodeURIComponent(a.name)}~${+a.pid}">${vsFace(a.name)}<span><b>${esc(nm)}</b><small>${a.rank?`화력 ${+a.rank}위`:'화력 순위 밖'}, 후보 ${+a.races}곳${+a.leading?`, 1위 ${+a.leading}곳`:''}</small></span></a>
  ${b?`<button class="b sm" data-act="s1go" data-tid="${esc(b.tid)}" data-rid="${+b.rid}" data-from="roster">《${esc(b.title)}》 ${esc(String(b.ch||'').replace(/\s*\(.*\)$/,''))} 역</button>`:'<small class="me-e">지금 후보로 오른 판이 없어요</small>'}</li>`}).join('')}</ul>`
 :`<p class="me-e">팔로우한 배우가 없어요. 배우 탭에서 내 배우를 모아 보세요</p><a class="b" href="#actors">배우 둘러보기</a>`}</section>`}
(function(){const f=renderUser;renderUser=function(d){f.apply(this,arguments);try{if(!d||!d.me)return;const pg=document.querySelector('.pg.user');if(!pg||pg.querySelector('#meId'))return;
 const top=pg.querySelector('.c2me');if(!top)return;
 /* 기존 블록 분류: 내 취향과 내 팀은 감독, 나머지는 기록 */
 meClassify(pg);new MutationObserver(()=>meClassify(pg)).observe(pg,{childList:true});
 const box=document.createElement('div');box.id='meId';
 box.innerHTML=`<nav class="me-sw" role="tablist" aria-label="나의 두 얼굴"><button role="tab" data-act="metab" data-t="dir"><b>캐스팅 감독</b><small>안목과 적중</small></button><button role="tab" data-act="metab" data-t="mgr"><b>매니지먼트 대표</b><small>내 배우와 수주</small></button><button role="tab" data-act="metab" data-t="rec"><b>기록</b><small>업적과 메뉴</small></button></nav>
 <div id="meDir" data-mt="dir"></div><div id="meMgr" data-mt="mgr"></div>`;
 top.after(box);meApply();meIdLoad(true).then(x=>{const a=$('#meDir'),b=$('#meMgr');if(a)a.innerHTML=meDirHTML(x);if(b)b.innerHTML=meMgrHTML(x)});
 const a=$('#meDir'),b=$('#meMgr');if(a)a.innerHTML=meDirHTML(MEID);if(b)b.innerHTML=meMgrHTML(MEID)}catch(e){console.error(e)}}})();
function meClassify(pg){const top=pg.querySelector('.c2me');let cur='rec';for(const el of [...pg.children]){if(el===top||el.id==='meId'||el.classList.contains('b'))continue;
 if(el.classList.contains('c2sh'))cur=/내 취향|내 캐스팅 팀/.test(el.textContent)?'dir':'rec';
 if(el.classList.contains('dindex')||el.classList.contains('diary')||el.id==='invBox'||el.classList.contains('c2merel')){el.dataset.mt='rec';continue}
 if(!el.dataset.mt)el.dataset.mt=(el.id==='c2taste'||el.id==='c2fl')?'dir':cur}}
function meApply(){const pg=document.querySelector('.pg.user');if(!pg)return;const t=meTab();pg.dataset.metab=t;
 document.querySelectorAll('#meId .me-sw button').forEach(b=>{const on=b.dataset.t===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="metab"]');if(!b)return;e.preventDefault();try{localStorage.setItem('meTab',b.dataset.t)}catch(x){}meApply();track('me_tab',{m:{t:b.dataset.t}})});
