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
