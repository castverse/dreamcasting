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
 const posters=`<div class="sn-pt">${s.topics.map(t=>{const u=snPoster(t)||(typeof c2GenPoster==='function'?c2GenPoster(TOPICS.find(x=>x.id===t.id)||t):''),n=(t.roles||[]).length,m=(t.roles||[]).filter(r=>r.mine).length;
  return `<a href="#${esc(t.id)}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc((t.title||'?')[0])}</span><b>${esc(t.title)}</b><small>${open?(m>=n?'다 골랐어요':`${m}/${n} 배역`):`${n}개 배역`}</small></a>`}).join('')}</div>`;
 if(open){const nx=snFirstOpen(s),prev=s.prev&&s.prev.me&&s.prev.me.picked>0?s.prev:null;
  return `<section class="sn-card" id="hbSeason" aria-label="이번 주 캐스팅 시즌"><header><div><small>주간 캐스팅 시즌</small><h3>시즌 ${+s.no}</h3></div><div class="sn-clock"><small>목요일 밤 12시 마감</small><b data-snleft="${esc(s.closes)}">${snLeft(s.closes)}</b></div></header>
  ${posters}<div class="sn-prog"><span><i style="width:${pct}%"></i></span><small>${rl}개 배역 중 <b>${pk}</b>개 골랐어요</small></div>
  ${nx?`<button class="b buy sn-go" data-act="s1go" data-tid="${esc(nx.tid)}" data-rid="${+nx.rid}" data-from="season">${pk?'이어서 고르기':'시즌 판 시작하기'}</button>`:`<a class="b sn-go" href="#season">다 골랐어요. 금요일 발표 전에 내 픽 보기</a>`}
  ${prev?`<a class="sn-prev" href="#season/${+prev.no}">지난 시즌 ${+prev.no}: ${+prev.me.picked}개 중 <b>${+(prev.me.hits||0)}개 적중</b></a>`:''}</section>`}
 const top=(s.board||[]).slice(0,3);
 return `<section class="sn-card done" id="hbSeason" aria-label="시즌 결과"><header><div><small>시즌 ${+s.no} 결과 발표</small><h3>${pk?`${pk}개 중 <em>${+(me.hits||0)}개</em> 적중`:'이번 시즌 결과가 나왔어요'}</h3></div><div class="sn-clock"><small>다음 시즌</small><b>월요일 0시</b></div></header>
 ${posters}${top.length?`<ol class="sn-top">${top.map((x,i)=>`<li><b class="num">${i+1}</b><a${x.priv?'':` href="#u/${encodeURIComponent(x.nickname)}"`}>${esc(x.nickname)}</a><small>${+x.hits}개 적중</small></li>`).join('')}</ol>`:''}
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
/* 12/1 배역 카드를 큰 인물 카드로(투표 카드처럼): 사진 3:4, 아래쪽 그라데이션 위에 배역과 내 픽 */
function snRole(r,shown,open){const nm=chS(r.ch||''),mine=r.mine,win=r.win,hit=shown&&mine&&win&&mine.cid===win.cid;
 const nmOf=n=>esc(dnS(n)),ph=n=>{const u=IMG['p:'+n];return u?(typeof hiRes==='function'?hiRes(u):u):''};
 const u=mine?ph(mine.name):'',badge=shown?(win?(hit?'<em class="sn-bd hit">적중</em>':mine?'<em class="sn-bd miss">빗나감</em>':''):''):'<em class="sn-bd">금요일 발표</em>';
 return `<li class="sn-r sn-card${hit?' hit':shown&&mine?' miss':''}${mine?'':' empty'}">
 <div class="sn-ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<span class="sn-in">${mine?esc((dispName(mine.name)||'?')[0]):'?'}</span>`}
  <span class="sn-ch">${esc(nm)} 역</span>${badge}
  <div class="sn-nm"><small>내 픽</small><b>${mine?nmOf(mine.name):(open?'아직 안 골랐어요':'고르지 않았어요')}</b></div></div>
 ${shown?(win?`<div class="sn-win">${vsFace(win.name)}<span><small>전체 1위 ${+win.share||0}%</small><b>${nmOf(win.name)}</b></span></div>`:'<div class="sn-win"><small>표가 없어요</small></div>'):''}</li>`}
async function snRender(n){const box=$('#snView');if(!box)return;box.innerHTML='<p class="hb-e">시즌을 불러오는 중</p>';
 let s;try{const cur=await seasonLoad(true);s=!n||(cur&&n===cur.no)?cur:await snPast(n)}catch(e){s=null}
 if(curView()!=='season')return;if(!s){box.innerHTML='<p class="hb-e">시즌 정보를 불러오지 못했어요</p>';return}
 const open=s.phase==='open',shown=!open,me=s.me||{},no=+s.no;
 box.innerHTML=`<div class="ac-hd"><h2>시즌 ${no}${open?'':' 결과'}</h2><p>${open?`목요일 밤 12시에 마감하고 금요일에 1위를 발표해요. 남은 시간 <b data-snleft="${esc(s.closes)}">${snLeft(s.closes)}</b>`:`전체 1위와 내 픽이 같으면 적중이에요`}</p></div>
 <div class="sn-sum"><div><b>${+me.picked||0}<small>/${+me.roles||0}</small></b><span>고른 배역</span></div><div><b>${shown?(+me.hits||0):'?'}</b><span>적중</span></div><div><b>${shown&&me.picked?Math.round((+me.hits||0)/me.picked*100)+'%':'?'}</b><span>적중률</span></div></div>
 ${(s.topics||[]).map(t=>{const u=snPoster(t);return `<article class="sn-t"><a class="sn-th" href="#${esc(t.id)}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc((t.title||'?')[0])}</span><span><b>${esc(t.title)}</b><small>${esc(verLabel(t.cat)||'')}</small></span></a>
  <ul>${(t.roles||[]).map(r=>snRole(r,shown,open)).join('')}</ul>${open&&(t.roles||[]).some(r=>!r.mine)?`<button class="b sm buy" data-act="s1go" data-tid="${esc(t.id)}" data-rid="${+((t.roles||[]).find(r=>!r.mine)||{}).id||''}" data-from="season">이 판 고르기</button>`:''}</article>`}).join('')||'<p class="hb-e">이 시즌에는 판이 없어요</p>'}
 ${shown&&(s.board||[]).length?`<section class="hb-sec"><header><div><h3>시즌 ${no} 안목 순위</h3><p>적중 수, 같으면 많이 고른 순</p></div></header><ol class="hb-lead">${s.board.map((x,i)=>`<li><b class="num">${i+1}</b><a${x.priv?'':` href="#u/${encodeURIComponent(x.nickname)}"`}>${esc(x.nickname)}</a><small>${+x.picked}개 중 ${+x.hits}개 적중</small></li>`).join('')}</ol></section>`:''}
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
 return `<section class="me-c"><header><h3>최애 배우 로스터</h3><small>팬이 된 배우가 지금 어느 판에 올라 있는지 모아 봐요</small></header>
 ${as.length?`<div class="me-sum"><div><b>${as.length}</b><span>최애 배우</span></div><div><b>${tot}</b><span>후보로 오른 배역</span></div><div><b>${lead}</b><span>지금 1위</span></div></div>
 <ul class="me-ros">${as.map(a=>{const nm=dnS(a.name),b=a.best;return `<li><a class="nm" href="#a/${encodeURIComponent(a.name)}~${+a.pid}">${vsFace(a.name)}<span><b>${esc(nm)}</b><small>${a.rank?`화력 ${+a.rank}위`:'화력 순위 밖'}, 후보 ${+a.races}곳${+a.leading?`, 1위 ${+a.leading}곳`:''}</small></span></a>
  ${b?`<button class="b sm" data-act="s1go" data-tid="${esc(b.tid)}" data-rid="${+b.rid}" data-from="roster">《${esc(b.title)}》 ${esc(chS(b.ch||''))} 역</button>`:'<small class="me-e">지금 후보로 오른 판이 없어요</small>'}</li>`}).join('')}</ul>`
 :`<p class="me-e">아직 팬인 배우가 없어요. 배우 페이지에서 팬 되기를 눌러 보세요</p><a class="b" href="#actors">배우 둘러보기</a>`}</section>`}
(function(){const f=renderUser;renderUser=function(d){f.apply(this,arguments);try{if(!d||!d.me)return;const pg=document.querySelector('.pg.user');if(!pg||pg.querySelector('#meId'))return;
 const top=pg.querySelector('.c2me');if(!top)return;
 /* 기존 블록 분류: 내 취향과 내 팀은 감독, 나머지는 기록 */
 meClassify(pg);new MutationObserver(()=>meClassify(pg)).observe(pg,{childList:true});
 const box=document.createElement('div');box.id='meId';
 box.innerHTML=`<nav class="me-sw" role="tablist" aria-label="나의 두 얼굴"><button role="tab" data-act="metab" data-t="dir"><b>캐스팅 감독</b><small>안목과 적중</small></button><button role="tab" data-act="metab" data-t="mgr"><b>매니지먼트 대표</b><small>최애 배우와 수주</small></button><button role="tab" data-act="metab" data-t="rec"><b>기록</b><small>업적과 메뉴</small></button></nav>
 <div id="meDir" data-mt="dir"></div><div id="meMgr" data-mt="mgr"></div>`;
 top.after(box);meApply();meIdLoad(true).then(x=>{const a=$('#meDir'),b=$('#meMgr');if(a)a.innerHTML=meDirHTML(x);if(b)b.innerHTML=meMgrHTML(x)});
 const a=$('#meDir'),b=$('#meMgr');if(a)a.innerHTML=meDirHTML(MEID);if(b)b.innerHTML=meMgrHTML(MEID)}catch(e){console.error(e)}}})();
function meClassify(pg){const top=pg.querySelector('.c2me');let cur='rec';for(const el of [...pg.children]){if(el===top||el.id==='meId'||el.classList.contains('b')||el.classList.contains('acct-bottom')||el.id==='meNew'||el.id==='meDuo')continue;/* 로그아웃 칸은 어느 탭에서나 보임 */
 if(el.classList.contains('c2sh'))cur=/내 취향|내 캐스팅 팀/.test(el.textContent)?'dir':'rec';
 if(el.classList.contains('c2merel')){el.dataset.mt='dir';continue}if(el.classList.contains('dindex')||el.classList.contains('diary')||el.id==='invBox'){el.dataset.mt='rec';continue}
 if(!el.dataset.mt)el.dataset.mt=(el.id==='c2taste'||el.id==='c2fl')?'dir':cur}}
function meApply(){const pg=document.querySelector('.pg.user');if(!pg)return;const t=meTab();pg.dataset.metab=t;
 document.querySelectorAll('#meId .me-sw button').forEach(b=>{const on=b.dataset.t===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="metab"]');if(!b)return;e.preventDefault();try{localStorage.setItem('meTab',b.dataset.t)}catch(x){}meApply();track('me_tab',{m:{t:b.dataset.t}})});

/* ===== 2단계: 공유 카드 3종(드림팀, 시즌, 내 배우)과 초대 연결 =====
   배우와 작품 사진은 쓰지 않는 글자 카드(공식 SNS 원칙과 같음). 예외: VS 카드는 12/5 결정으로 두 배우 TMDB 사진을 넣음(shVsPhotos). 안 쓴 초대 코드를 붙여 보내고, 받은 사람은 그 코드로 가입 */
let INV_CODE=null;
async function shInvite(){return ''/* 12/14 David: SNS 공유 카드에는 초대 코드를 싣지 않음. 초대는 나 탭 친구 초대(한 번 쓰면 폐기되는 링크)로만 */;if(INV_CODE!==null)return INV_CODE;try{const d=await rpc('my_invites',{});INV_CODE=((d.codes||[]).find(x=>!x.used)||{}).code||''}catch(e){INV_CODE=''}return INV_CODE}
const SH_W=1080,SH_H=1350,SH_F="'Pretendard','Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif";
function shWrap(c,t,x,y,w,lh,max){const ws=String(t).split(/(\s+)/);let line='',n=0;for(const w0 of ws){const tt=line+w0;if(c.measureText(tt).width>w&&line.trim()){c.fillText(line.trim(),x,y);y+=lh;n++;line=w0.trimStart();if(max&&n>=max)return y}else line=tt}if(line.trim()){c.fillText(line.trim(),x,y);y+=lh}return y}
function shFit(c,t,w,size,weight){let s=size;c.font=`${weight||800} ${s}px ${SH_F}`;while(c.measureText(t).width>w&&s>28){s-=4;c.font=`${weight||800} ${s}px ${SH_F}`}return s}
const shNm=n=>dnS(n||'');
function shDraw(kind,d,code){const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d');
 c.fillStyle='#0b0b0b';c.fillRect(0,0,SH_W,SH_H);c.fillStyle='#FF7A1A';c.fillRect(0,0,SH_W,14);
 c.textBaseline='alphabetic';c.fillStyle='#FF7A1A';c.font=`800 34px ${SH_F}`;c.fillText('CASTVERSE',72,110);
 const X=72,W=SH_W-144;let y=210;
 const eyebrow=t=>{c.fillStyle='#a8a8a8';c.font=`600 38px ${SH_F}`;c.fillText(t,X,y);y+=78};
 if(kind==='team'){eyebrow('내 캐스팅 팀');c.fillStyle='#ffffff';const s=shFit(c,`《${d.title}》`,W,84);y+=s*.55;y=shWrap(c,`《${d.title}》`,X,y,W,s+16,2)+50;
  for(const r of (d.rows||[]).slice(0,6)){c.fillStyle='#8f8f8f';c.font=`600 34px ${SH_F}`;c.fillText(`${r.ch} 역`,X,y);y+=60;c.fillStyle='#ffffff';shFit(c,r.name,W,62);c.fillText(r.name,X,y);y+=92}}
 else if(kind==='season'){eyebrow(`주간 캐스팅 시즌 ${d.no}`);c.fillStyle='#FF7A1A';
  if(d.hits!=null){c.font=`900 200px ${SH_F}`;c.fillText(`${d.hits}`,X,y+150);const w0=c.measureText(`${d.hits}`).width;c.fillStyle='#ffffff';c.font=`800 72px ${SH_F}`;c.fillText(`/ ${d.picked} 적중`,X+w0+24,y+150);y+=240;
   if(d.picked){c.fillStyle='#cfcfcf';c.font=`600 40px ${SH_F}`;c.fillText(`적중률 ${Math.round(d.hits/d.picked*100)}%`,X,y);y+=90}}
  else{c.font=`900 160px ${SH_F}`;c.fillText(`${d.picked}`,X,y+130);const w0=c.measureText(`${d.picked}`).width;c.fillStyle='#ffffff';c.font=`800 64px ${SH_F}`;c.fillText(`/ ${d.roles} 배역 골랐어요`,X+w0+24,y+130);y+=210;
   c.fillStyle='#cfcfcf';c.font=`600 40px ${SH_F}`;c.fillText('금요일에 전체 1위와 맞춰 봐요',X,y);y+=90}
  for(const t of (d.topics||[]).slice(0,5)){c.fillStyle='#ffffff';shFit(c,`《${t.title}》`,W-220,46,700);c.fillText(`《${t.title}》`,X,y);c.fillStyle='#FF7A1A';c.font=`800 42px ${SH_F}`;const v=t.v;c.fillText(v,SH_W-X-c.measureText(v).width,y);y+=74}}
 else if(kind==='actor'){eyebrow('최애 배우 화력 카드');c.fillStyle='#ffffff';const s=shFit(c,d.name,W,120,900);c.fillText(d.name,X,y+s*.4);y+=s+90;
  const st=[[d.rank?`${d.rank}위`:'순위 밖','화력'],[`${d.races}곳`,'후보로 오른 배역'],[`${d.leading}곳`,'지금 1위']];const cw=W/3;
  st.forEach(([a,b],i)=>{c.fillStyle='#FF7A1A';c.font=`900 76px ${SH_F}`;c.fillText(a,X+i*cw,y);c.fillStyle='#a8a8a8';c.font=`600 30px ${SH_F}`;c.fillText(b,X+i*cw,y+50)});y+=150;
  if(d.best){c.fillStyle='#ffffff';c.font=`700 46px ${SH_F}`;y=shWrap(c,`《${d.best.title}》 ${chS(d.best.ch||'')} 역에 한 표 보태 주세요`,X,y,W,64,3)+20}
  c.fillStyle='#8f8f8f';c.font=`500 28px ${SH_F}`;c.fillText('캐스트버스 팬 투표 순위',X,SH_H-250)}
 else if(kind==='pm'){eyebrow(`촉, ${d.tag}`);c.fillStyle='#ffffff';c.font=`800 56px ${SH_F}`;y+=6;y=shWrap(c,d.q,X,y,W,74,3)+56;
  [['a',d.pa,'#FF7A1A'],['b',100-d.pa,'#ffffff']].forEach(([k,p,col])=>{c.fillStyle=col;const nm=d[k];shFit(c,nm,W-200,48,800);c.fillText(nm,X,y);
   c.font=`900 54px ${SH_F}`;const t=`${p}%`;c.fillText(t,SH_W-X-c.measureText(t).width,y);y+=26;c.fillStyle='#242424';c.fillRect(X,y,W,14);c.fillStyle=col;c.fillRect(X,y,Math.max(8,W*p/100),14);y+=80});
  c.fillStyle='#a8a8a8';c.font=`600 30px ${SH_F}`;c.fillText(`건 포인트 비율, ${d.n?`${d.n}명 예측`:'첫 예측을 기다려요'}${d.close?`, ${d.close} 마감`:''}`,X,y);y+=40;
  const by=Math.min(y,SH_H-410);c.fillStyle='#FF7A1A';c.fillRect(X,by,W,120);c.fillStyle='#0b0b0b';const mt=d.my?`나는 ${d.my} 쪽에 걸었어요`:'당신의 촉은 어느 쪽?';shFit(c,mt,W-80,48,800);c.fillText(mt,X+40,by+76);
  c.fillStyle='#8f8f8f';c.font=`500 26px ${SH_F}`;c.fillText('캐스트버스 촉, 맞히면 포인트',X,SH_H-230)}
 else if(kind==='recap'){eyebrow(`${d.nick} 감독의 ${d.year}`);c.fillStyle='#FF7A1A';c.font=`900 120px ${SH_F}`;y+=60;c.fillText(String(d.year),SH_W-X-c.measureText(String(d.year)).width,140);
  c.fillStyle='#ffffff';shFit(c,d.type,W,104,900);c.fillText(d.type,X,y);y+=118;c.font=`900 104px ${SH_F}`;c.fillText('감독',X,y);y+=90;
  const st=[[d.rate!=null?`${d.rate}%`:'-','적중률'],[`${d.picks}`,'투표'],[d.pct!=null?`${d.pct}%`:'-','안목 상위']];const cw=(W-40)/3;
  st.forEach(([v,l],i)=>{const bx=X+i*(cw+20);c.strokeStyle='#2a2a2a';c.lineWidth=2;c.strokeRect(bx,y,cw,170);c.fillStyle=i?'#ffffff':'#FF7A1A';c.font=`900 72px ${SH_F}`;c.fillText(v,bx+28,y+96);c.fillStyle='#a8a8a8';c.font=`600 30px ${SH_F}`;c.fillText(l,bx+28,y+144)});y+=230;
  c.fillStyle='#2a2a2a';c.fillRect(X,y,W,2);y+=70;
  for(const [l,v] of [['가장 빨랐던 촉',d.fast],['가장 많이 고른 배우',d.fav],['올해의 배우(팬 투표)',d.top]]){if(!v)continue;c.fillStyle='#a8a8a8';c.font=`600 36px ${SH_F}`;c.fillText(l,X,y);c.fillStyle='#ffffff';shFit(c,v,W*.55,40,800);c.fillText(v,SH_W-X-c.measureText(v).width,y);y+=72}
  c.fillStyle='#8f8f8f';c.font=`500 28px ${SH_F}`;c.fillText('캐스트버스 가상 캐스팅 결산',X,SH_H-230)}
 else if(kind==='cast'){/* 12/6: 배우 재발견 카드. 비교 상대, 득표 없음 */eyebrow(`새로 캐스팅한다면${d.ver?`, ${d.ver}`:''}`);c.fillStyle='#ffffff';const tt=`《${d.title}》 ${d.ch} 역`;shFit(c,tt,W,64,800);y=shWrap(c,tt,X,y+6,W,78,2)+70;
  c.fillStyle='#FF7A1A';c.fillRect(X,y,10,180);c.fillStyle='#ffffff';const s=shFit(c,d.name,W-50,150,900);c.fillText(d.name,X+44,y+s*.9);y+=290;
  c.fillStyle='#cfcfcf';c.font=`600 44px ${SH_F}`;y=shWrap(c,`이 배역, ${d.name}${(()=>{const ch=d.name.charCodeAt(d.name.length-1);return ch>=0xAC00&&ch<=0xD7A3&&(ch-0xAC00)%28?'이':'가'})()} 맡으면 어떨까요?`,X,y,W,60,2)+40;
  c.fillStyle='#8a8a8a';c.font=`500 34px ${SH_F}`;shWrap(c,'당신이 다시 캐스팅하고 싶은 배우도 골라 주세요',X,y,W,46,2)}
 else if(kind==='vs'&&(d.pha||d.phb)){/* 12/5 결정: VS 공유 카드에 두 배우 TMDB 사진(얼굴 위치로 자름, 사진 출처 표기) */
  eyebrow(`1:1 대결${d.ver?`, ${d.ver}`:''}`);c.fillStyle='#ffffff';const tt=`《${d.title}》 ${d.ch} 역, 누가 어울려?`;shFit(c,tt,W,56,800);y=shWrap(c,tt,X,y+4,W,68,2)+14;
  const G=24,Ws=(W-G)/2,Hs=Math.min(620,SH_H-190-30-96-(d.pa!=null?110:40)-y);
  [[d.pha,d.a,'#FF7A1A',d.pa],[d.phb,d.b,'#FF4F7B',d.pa!=null?100-d.pa:null]].forEach(([im,nm,col,p],i)=>{const x0=X+i*(Ws+G);c.save();c.beginPath();c.roundRect?c.roundRect(x0,y,Ws,Hs,18):c.rect(x0,y,Ws,Hs);c.clip();c.fillStyle='#1a1a1a';c.fillRect(x0,y,Ws,Hs);
    if(im){const iw=im.naturalWidth,ih=im.naturalHeight,f=im._f;let sc=Math.max(Ws/iw,Hs/ih),cx=iw/2,cy=ih*.3,ay=.3;
     if(f&&f[8]>0&&f[5]>0){sc=Math.max(sc,.42*Hs/(f[5]*ih));cx=(f[6]||f[2]+f[4]/2)*iw;cy=(f[7]||f[3]+f[5]*.45)*ih;ay=.4}
     let dx=x0+Ws/2-cx*sc,dy=y+Hs*ay-cy*sc;dx=Math.min(x0,Math.max(x0+Ws-iw*sc,dx));dy=Math.min(y,Math.max(y+Hs-ih*sc,dy));c.drawImage(im,dx,dy,iw*sc,ih*sc)}
    const g=c.createLinearGradient(0,y+Hs*.6,0,y+Hs);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');c.fillStyle=g;c.fillRect(x0,y,Ws,Hs);c.restore();
    c.fillStyle=col;c.fillRect(x0,y+Hs-10,Ws,10);c.fillStyle='#ffffff';shFit(c,nm,Ws-40,50,900);c.fillText(nm,x0+22,y+Hs-34);
    if(p!=null){c.font=`900 64px ${SH_F}`;c.fillStyle=col;const t=`${p}%`;c.fillText(t,x0+Ws-22-c.measureText(t).width,y+Hs+80)}});
  c.fillStyle='#0b0b0b';c.beginPath();c.arc(SH_W/2,y+Hs/2,58,0,7);c.fill();c.fillStyle='#FF7A1A';c.font=`italic 900 54px ${SH_F}`;const vs='VS';c.fillText(vs,SH_W/2-c.measureText(vs).width/2,y+Hs/2+19);
  y+=Hs+(d.pa!=null?110:40);
  const mt=d.my?`나는 ${d.my}. 당신의 선택은?`:'당신의 선택은?';const by=Math.min(y,SH_H-320);c.fillStyle='#FF7A1A';c.fillRect(X,by,W,96);c.fillStyle='#0b0b0b';shFit(c,mt,W-80,44,800);c.fillText(mt,X+40,by+62);
  c.fillStyle='#6f6f6f';c.font=`500 22px ${SH_F}`;const cr='사진 TMDB';c.fillText(cr,SH_W-X-c.measureText(cr).width,SH_H-30)}
 else if(kind==='vs'){eyebrow(`1:1 대결${d.ver?`, ${d.ver}`:''}`);c.fillStyle='#ffffff';const tt=`《${d.title}》 ${d.ch} 역`;shFit(c,tt,W,60,800);y=shWrap(c,tt,X,y+10,W,74,2)+10;
  c.fillStyle='#a8a8a8';c.font=`700 44px ${SH_F}`;c.fillText('둘 중 누가 어울려?',X,y);y+=110;
  const bx=(nm,top,col,p)=>{c.fillStyle='#151515';c.fillRect(X,top,W,150);c.fillStyle=col;c.fillRect(X,top,12,150);c.fillStyle='#ffffff';shFit(c,nm,W-(p!=null?260:80),76,900);c.fillText(nm,X+44,top+100);
   if(p!=null){c.fillStyle=col;c.font=`900 80px ${SH_F}`;const t=`${p}%`;c.fillText(t,SH_W-X-36-c.measureText(t).width,top+104)}};
  bx(d.a,y,'#FF7A1A',d.pa);c.fillStyle='#FF7A1A';c.font=`900 64px ${SH_F}`;const vs='VS';c.fillText(vs,SH_W/2-c.measureText(vs).width/2,y+218);bx(d.b,y+250,'#FF4F7B',d.pa!=null?100-d.pa:null);y+=440;
  const mt=d.my?`나는 ${d.my}. 당신의 선택은?`:'당신의 선택은?';c.fillStyle='#FF7A1A';c.fillRect(X,Math.min(y,SH_H-420),W,110);c.fillStyle='#0b0b0b';shFit(c,mt,W-80,46,800);c.fillText(mt,X+40,Math.min(y,SH_H-420)+70);
  c.fillStyle='#8f8f8f';c.font=`500 28px ${SH_F}`;c.fillText(d.pa!=null?`${fmt(d.n)}명이 고른 가상 캐스팅`:'캐스트버스 가상 캐스팅',X,SH_H-230)}
 c.fillStyle='#1d1d1d';c.fillRect(X,SH_H-190,W,120);c.fillStyle='#ffffff';c.font=`700 38px ${SH_F}`;
 c.fillText(code?`초대 코드 ${code}`:'지금 캐스트버스에서 같이 골라요',X+36,SH_H-118);c.fillStyle='#a8a8a8';c.font=`500 28px ${SH_F}`;const host=location.host+location.pathname.replace(/index\.html$/,'');c.fillText(host,SH_W-X-36-c.measureText(host).width,SH_H-118);
 return cv}
function shText(kind,d,code){const base=location.origin+location.pathname.replace(/index\.html$/,''),url=code?`${base}?invite=${code}`:base;
 const jg=n=>{const ch=String(n).charCodeAt(String(n).length-1);return ch>=0xAC00&&ch<=0xD7A3&&(ch-0xAC00)%28?'이':'가'};const t=kind==='cast'?`《${d.title}》 ${d.ver?d.ver+' ':''}${d.ch} 역을 ${d.name}${jg(d.name)} 새로 맡는다면? 당신이 다시 캐스팅하고 싶은 배우도 골라 주세요`:kind==='vs'?`《${d.title}》 ${d.ch} 역, ${d.a} 대 ${d.b}. ${d.my?`나는 ${d.my}. `:''}당신의 선택은?`:kind==='recap'?`캐스트버스 ${d.year} 결산: 나는 ${d.type} 감독${d.rate!=null?`, 적중률 ${d.rate}%`:''}. 당신의 결산은?`:kind==='pm'?(d.my?`촉: ${d.q} 나는 ${d.my} 쪽에 걸었어요. 당신의 촉은?`:`촉: ${d.q} 당신의 촉은 어느 쪽?`):kind==='poster'?`《${d.title}》 내가 만든 가상 캐스팅 포스터, 당신의 픽은?`:kind==='team'?`《${d.title}》 내 캐스팅 팀이에요. 당신의 픽은?`:kind==='season'?(d.hits!=null?`캐스팅 시즌 ${d.no}, ${d.picked}개 중 ${d.hits}개 적중했어요.`:`캐스팅 시즌 ${d.no}, 내 픽 ${d.picked}개 걸었어요. 금요일 발표 전에 같이 골라요.`):`최애 배우 ${d.name}, 지금 화력 ${d.rank?d.rank+'위':'순위 밖'}, 후보 ${d.races}곳.`;
 return {text:code?`${t} 초대 코드 ${code}`:t,url:kind==='pm'&&d.id?`${url}#pm/${+d.id}`:kind==='recap'?`${url}#recap/${+d.year}`:(kind==='vs'||kind==='cast'||kind==='team'||kind==='poster')&&d.tid?`${url}#${d.tid}`:kind==='actor'&&d.raw?`${url}#a/${encodeURIComponent(d.raw)}`:d.hash?`${url}${d.hash}`:url}}
const SH_GUEST={team:1,cast:1,poster:1};/* 12/11 David: 게스트도 내가 고른 캐스팅 카드는 공유(초대 코드 없이 기본 주소) */
async function shOpen(kind,d){const guest=typeof USER==='undefined'||!USER;if(guest&&!SH_GUEST[kind]){if(needLogin())return}const h0=location.hash,code=guest?'':await shInvite();if(location.hash!==h0)return;/* 12/7: 초대 코드를 받는 사이 다른 화면으로 옮겼으면 열지 않음 */const feed=d&&d.canvas?d.canvas:shDraw(kind,d,code),cv=typeof shStory==='function'?shStory(feed):feed;let {text,url}=shText(kind,d,code);if(typeof shShort==='function')shShort(kind,feed,url,text).then(u=>{if(u)url=u}).catch(()=>{});/* 12/10 #50 6번: 카드마다 다른 링크 미리보기(짧은 주소) *//* 12/10 #50: 스토리 규격(1080x1920)이 기본, 피드용(1080x1350)은 같은 그림의 위아래 여백만 자른 feed. X는 feed */
 let el=$('#shSheet');if(!el){el=document.createElement('div');el.id='shSheet';el.className='s1sh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','공유 카드');document.body.appendChild(el)}
 const src=cv.toDataURL('image/png');
 el.innerHTML=`<div class="s1sh-in"><header><h3>공유 카드</h3><button data-act="shx" aria-label="닫기">닫기</button></header><img class="sh-img" src="${src}" alt="${esc(text)}">
 ${guest?'':`<p class="sh-cap">${code?`카드와 링크에 내 초대 코드 <b>${esc(code)}</b>가 들어가요. 친구가 이 코드로 가입하면 초대 기록에 남아요`:'남은 초대 코드가 없어 사이트 주소만 넣었어요'}</p>`}
 <div class="sh-to">${[['ig','인스타그램','<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/></svg>'],['x','X','<b>X</b>'],['kk','카카오톡','<svg viewBox="0 0 24 24"><path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 5.9L6.4 20l3.6-2.3c.6.1 1.3.2 2 .2 5 0 9-3.1 9-7s-4-7-9-7Z"/></svg>'],['more','더보기','<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg>']].map(([k,l,ic])=>`<button class="sh-t t-${k}" data-act="shto" data-k="${k}"><i>${ic}</i><span>${l}</span></button>`).join('')}</div>
 <div class="sh-btns two"><a class="b" download="castverse-${kind}-story.png" href="${src}" data-act="shsave">이미지 저장</a><button class="b" data-act="shcopy">링크 복사</button></div>${cv!==feed?'<button class="lk sh-feed" data-act="shfeed">피드용(4:5) 이미지 저장</button>':''}`;
 el.classList.add('on');track('share_card_open',{m:{k:kind}});
 el.onclick=async e=>{const a=e.target.closest('[data-act]');if(e.target===el){el.classList.remove('on');return}if(!a)return;const act=a.dataset.act;
  if(act==='shx'){el.classList.remove('on');return}
  if(act==='shsave'){track('share_card',{m:{k:kind,via:'save'}});return}
  if(act==='shfeed'){feed.toBlob(bl=>{if(!bl)return;const u=URL.createObjectURL(bl),l=document.createElement('a');l.href=u;l.download=`castverse-${kind}.png`;l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)},'image/png');track('share_card',{m:{k:kind,via:'save_feed'}});return}
  if(act==='shcopy'){try{await navigator.clipboard.writeText(`${text} ${url}`);toast('링크를 복사했어요');track('share_card',{m:{k:kind,via:'copy'}})}catch(x){toast('복사하지 못했어요')}return}
  if(act==='shto'){const k=a.dataset.k,all=`${text} ${url}`;track('share_card',{m:{k:kind,via:k}});
   const blob=await new Promise(r=>(k==='x'?feed:cv).toBlob(r,'image/png')),f=new File([blob],`castverse-${kind}.png`,{type:'image/png'}),canF=!!(navigator.canShare&&navigator.canShare({files:[f]}));
   const dl=()=>{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
   try{if(k==='x'&&kind==='cast'&&typeof xQuotes==='function'){/* 12/6: 고른 배우 한 명. 그 배우 본인의 사진 글을 인용해 X가 배우 사진을 크게 보여 줌 */
     const mb=canF&&matchMedia('(pointer:coarse)').matches;let clp=false;if(!mb&&navigator.clipboard&&window.ClipboardItem){try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);clp=true}catch(x){}}
     const qs=await xQuotes([d.raw||d.name]).catch(()=>['']);const q=qs[0]||'';const xt=`${text}\n#캐스트버스 #가상캐스팅${d.title?' #'+String(d.title).replace(/\s+/g,''):''} @castverse_app\n${url}${q?'\n'+q:''}`;
     if(mb){toast('공유 목록에서 X를 골라 주세요');await navigator.share({files:[f],text:xt});return}
     if(clp)toast('카드 이미지를 복사했어요. X 글쓰기 창에서 붙여넣기(⌘V) 하면 이미지가 붙어요');
     window.open(`${SB_URL}/functions/v1/go?p=xcom&k=share_cast${q?'_q':''}&u=${encodeURIComponent('https://x.com/intent/post?text='+encodeURIComponent(xt))}&s=${encodeURIComponent(SID)}`,'_blank','noopener');return}
    if(k==='x'){let clip=false;if(!(canF&&matchMedia('(pointer:coarse)').matches)&&navigator.clipboard&&window.ClipboardItem){try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);clip=true}catch(x){}}/* 12/5: X 투표 단계 없이 글+사이트 링크로 유입. VS는 두 배우 공식 계정 @언급, 휴대폰은 카드 이미지까지 붙여 공유 목록으로 */
     let xt=text;if(kind==='vs'&&typeof xHandles==='function'){const D=typeof DUEL!=='undefined'&&DUEL&&DUEL.tid===d.tid?DUEL:null;const h=await xHandles(D?[D.a.name,D.b.name]:[d.a,d.b]).catch(()=>[]);const at=h.filter(Boolean).map(x=>'@'+x).join(' ');if(at)xt+=`\n${at}`}
     xt+=`\n#캐스트버스 #가상캐스팅${d&&d.title?' #'+String(d.title).replace(/\s+/g,''):''} @castverse_app`;
     if(canF&&matchMedia('(pointer:coarse)').matches){toast('공유 목록에서 X를 골라 주세요');await navigator.share({files:[f],text:`${xt}\n${url}`});return}
     if(clip)toast('카드 이미지를 복사했어요. X 글쓰기 창에서 붙여넣기(Ctrl+V, ⌘V) 하면 이미지가 붙어요');window.open(`${SB_URL}/functions/v1/go?p=xcom&k=share_${kind}&u=${encodeURIComponent('https://x.com/intent/post?text='+encodeURIComponent(xt)+'&url='+encodeURIComponent(url))}&s=${encodeURIComponent(SID)}`,'_blank','noopener');return}
    const mob=matchMedia('(pointer:coarse)').matches;
    /* 12/5: PC의 시스템 공유 창(맥 공유 메뉴)에는 인스타그램, 카카오톡이 없음. PC는 이미지 저장+링크 복사 후 인스타그램 웹을 열거나 카카오톡 PC에 붙여넣기 안내 */
    /* 12/6: 인스타그램과 카카오톡은 X처럼 글을 미리 채운 초안을 웹에서 열 수 있는 주소가 없음(인스타는 공개 API 없음, 카카오는 SDK 키 필요). 토스트 대신 시트 안에 단계 안내를 크게 보여 줌 */
    const guide=(h,steps,btn)=>{el.querySelector('.sh-guide')?.remove();el.querySelector('.sh-to').insertAdjacentHTML('afterend',`<div class="sh-guide"><b>${h}</b><ol>${steps.map(x=>`<li>${x}</li>`).join('')}</ol>${btn||''}</div>`);el.querySelector('.sh-guide').scrollIntoView({block:'nearest',behavior:'smooth'})};
    if(k==='ig'&&!mob){dl();let cp=true;try{await navigator.clipboard.writeText(all)}catch(x){cp=false}
     guide('인스타그램에 올리는 방법',['카드 이미지를 다운로드 폴더에 저장했어요',cp?'글과 링크를 복사해 두었어요':'아래 "링크 복사"로 글과 링크를 복사해 주세요','인스타그램에서 왼쪽 메뉴의 <b>만들기(+)</b>를 누르고 저장한 이미지를 끌어 놓아요','문구 칸에 붙여넣기(⌘V, Ctrl+V)하면 끝이에요. 휴대폰에서 공유하면 인스타그램 앱으로 바로 넘어가요'],`<a class="b" href="${SB_URL}/functions/v1/go?p=instagram&k=share_${kind}&u=${encodeURIComponent('https://www.instagram.com/')}&s=${encodeURIComponent(SID)}" target="_blank" rel="noopener">인스타그램 열기</a>`);return}
    if(k==='kk'&&!mob){let cp=true;try{await navigator.clipboard.writeText(all)}catch(x){cp=false}
     guide('카카오톡으로 보내는 방법',[cp?'글과 링크를 복사해 두었어요':'아래 "링크 복사"로 글과 링크를 복사해 주세요','PC 카카오톡에서 보낼 대화창을 열어요','붙여넣기(⌘V, Ctrl+V)하고 보내면 링크 미리보기 카드가 함께 붙어요','카드 이미지도 보내려면 "이미지 저장" 후 대화창에 끌어 놓아요']);return}
    if(k==='ig'){try{await navigator.clipboard.writeText(all)}catch(x){}if(canF){toast('글은 복사해 두었어요. 인스타그램을 골라 올린 뒤 문구 칸에 붙여넣어 주세요');await navigator.share({files:[f]})}else{dl();try{await navigator.clipboard.writeText(all)}catch(x){}toast('카드 이미지를 저장하고 링크를 복사했어요. 인스타그램 스토리에 올려 주세요')}return}
    if(k==='kk'){if(navigator.share){toast('공유 목록에서 카카오톡을 골라 주세요');if(canF)await navigator.share({files:[f],text:all});else await navigator.share({text,url})}else{await navigator.clipboard.writeText(all);toast('링크를 복사했어요. 카카오톡 대화창에 붙여 넣어 주세요')}return}
    if(canF)await navigator.share({files:[f],text:all});else if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(all);toast('링크를 복사했어요. 이미지는 저장해서 올려 주세요')}}catch(x){}return}
  if(act==='shgo'){try{const blob=await new Promise(r=>cv.toBlob(r,'image/png'));const f=new File([blob],`dreamcasting-${kind}.png`,{type:'image/png'});
   if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],text:`${text} ${url}`});else if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(`${text} ${url}`);toast('링크를 복사했어요. 이미지는 저장해서 올려 주세요')}
   track('share_card',{m:{k:kind,via:'share'}})}catch(x){}}}}
addEventListener('hashchange',()=>{const el=$('#shSheet');if(el)el.classList.remove('on')});
/* 카드 데이터 만들기 */
function shSeasonData(s){const me=s.me||{};return {no:+s.no,picked:+me.picked||0,roles:+me.roles||0,hits:s.phase==='result'?(+me.hits||0):null,
 topics:(s.topics||[]).map(t=>{const rs=t.roles||[],m=rs.filter(r=>r.mine).length,h=rs.filter(r=>r.mine&&r.win&&r.mine.cid===r.win.cid).length;return {title:t.title,v:s.phase==='result'?`${h}/${m} 적중`:`${m}/${rs.length}`}})}}
function shTeamData(t){return {tid:t.id||t.tid||t.topic_id,title:t.title,rows:(t.roles||[]).filter(r=>r.mine).map(r=>({ch:chS(r.ch||''),name:shNm(r.mine.name)}))}}
let SN_CUR=null;
(function(){const f=snRender;snRender=async function(n){await f.apply(this,arguments);try{const box=$('#snView');if(!box)return;const cur=SEASON&&(!n||n===SEASON.no)?SEASON:SEASON_PAST[n];if(!cur)return;SN_CUR=cur;
 const hd=box.querySelector('.ac-hd');if(hd&&+((cur.me||{}).picked)>0)hd.insertAdjacentHTML('beforeend',`<button class="b sm buy sh-btn" data-act="shseason">내 시즌 카드 공유</button>`);
 box.querySelectorAll('.sn-t').forEach((el,i)=>{const t=(cur.topics||[])[i];if(t&&(t.roles||[]).some(r=>r.mine))el.insertAdjacentHTML('beforeend',`<button class="b sm sh-btn" data-act="shteam" data-i="${i}">캐스팅 팀 카드</button>`)})}catch(e){console.error(e)}}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="shseason"],[data-act="shteam"],[data-act="shactor"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='shseason'&&SN_CUR)shOpen('season',shSeasonData(SN_CUR));
 else if(a==='shteam'&&SN_CUR){const t=(SN_CUR.topics||[])[+b.dataset.i];if(t)shOpen('team',shTeamData(t))}
 else if(a==='shactor'&&MEID){const x=((MEID.manager||{}).actors||[]).find(z=>+z.pid===+b.dataset.pid);if(x)shOpen('actor',{raw:x.name,name:shNm(x.name),rank:x.rank,races:+x.races||0,leading:+x.leading||0,best:x.best})}});
/* 대표 로스터 줄마다 내 배우 카드 */
(function(){const f=meMgrHTML;meMgrHTML=function(x){let h=f.apply(this,arguments);if(!x)return h;return h.replace(/<li><a class="nm" href="#a\/[^"]*~(\d+)">/g,(m,pid)=>m).replace(/<\/li>/g,'</li>').replace(/(<li><a class="nm" href="#a\/[^"]*~(\d+)">[\s\S]*?<\/a>)/g,(m,a,pid)=>`${a}<button class="sh-mini" data-act="shactor" data-pid="${pid}" aria-label="최애 배우 카드 만들기">카드</button>`)}})();

/* 12/5: VS 공유 카드용 배우 사진 불러오기(CORS 허용 TMDB, 얼굴 위치 face_get) */
async function shVsPhotos(names){const ld=u=>new Promise(ok=>{if(!u)return ok(null);const im=new Image();im.crossOrigin='anonymous';im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=u.replace(/\/t\/p\/[a-z0-9]+\//,'/t/p/w780/')});
 const us=names.map(n=>{try{return c2Ph(n)}catch(e){return ''}}),ps=us.map(u=>{const m=/\/([A-Za-z0-9_-]+\.(?:jpg|png))/.exec(u||'');return m&&m[1]});
 let F={};const need=ps.filter(p=>p&&!(typeof PF!=='undefined'&&PF.f[p]));if(need.length){try{F=await rpc('face_get',{paths:need})||{}}catch(e){}}
 const ims=await Promise.all(us.map(ld));ims.forEach((im,i)=>{if(im&&ps[i])im._f=F[ps[i]]||(typeof PF!=='undefined'&&PF.f[ps[i]])||null});return ims}
