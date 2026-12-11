/* ===== 게임 레이어: 판타지 캐스팅 리그(대표 칸) =====
   4주 한 라운드, 배우 5명, 캐스팅 비용 예산 100, 2주차부터 주 1회 영입. 점수는 영입한 뒤에 생긴 것만(전체 표 2점, 1:1 대결 승리 1점, 새 팬 5점)
   거래, 포인트로 예산 사기, 내기는 없음. 가상 매니지먼트이며 실제 소속사와 관계없음 */
let FLG=null,FLGB=null,FLGM=null,FLGQ='';
const FL_TITLES=[[0,'신인 매니저'],[20,'캐스팅 실장'],[60,'매니지먼트 이사'],[150,'스타 메이커'],[400,'전설의 대표']];
const flTitle=p=>{let t=FL_TITLES[0];for(const x of FL_TITLES)if(p>=x[0])t=x;const i=FL_TITLES.indexOf(t),nx=FL_TITLES[i+1];return {t:t[1],next:nx?nx[1]:null,need:nx?nx[0]-p:0}};
async function flLoad(){try{const [m,b]=await Promise.all([rpc('fl_me'),rpc('fl_board',{lim:10})]);FLG=m;FLGB=b||[];const ns=[...((FLG&&FLG.picks)||[]).map(x=>x.name)];if(ns.length)await loadNames(ns).catch(()=>{})}catch(e){}return FLG}
function flDays(iso){const ms=new Date(iso)-Date.now();return ms<=0?0:Math.ceil(ms/864e5)}
function flHTML(){const f=FLG;if(!f)return `<section class="me-c" id="flBox"><header><h3>판타지 캐스팅 리그</h3></header><p class="me-e">불러오는 중</p></section>`;
 const left=100-(+f.used||0),picks=f.picks||[],tt=flTitle(+f.total||0),slots=[...picks,...Array(Math.max(0,5-picks.length)).fill(null)];
 const rule=f.week<=1?'1주차에는 자유롭게 영입하고 내보낼 수 있어요':(f.adds_left?'이번 주 영입 1번 남았어요':'이번 주 영입을 썼어요. 다음 주 월요일에 다시 생겨요');
 return `<section class="me-c" id="flBox"><header><h3>판타지 캐스팅 리그</h3><small>라운드 ${+f.round}, ${+f.week}주차 / 4주, ${flDays(f.ends)}일 남음</small></header>
 <div class="fl-sum"><div><b>${fmt(+f.total||0)}</b><span>내 점수</span></div><div><b>${f.rank?f.rank+'위':'-'}</b><span>${f.rank?`5명 채운 ${+f.teams||0}팀 중`:'5명을 채우면 순위에'}</span></div><div><b>${left}</b><span>남은 예산</span></div></div>
 <p class="fl-title"><b>${esc(tt.t)}</b>${tt.next?` <small>${esc(tt.next)}까지 ${fmt(tt.need)}점</small>`:''}</p>
 <ul class="fl-ros">${slots.map(p=>p?`<li><a class="nm" href="#a/${encodeURIComponent(p.name)}~${+p.pid}">${vsFace(p.name)}<span><b>${esc(dnS(p.name))}</b><small>비용 ${+p.cost}, 영입 뒤 ${fmt(+p.pts||0)}점</small></span></a><button class="b sm" data-act="fldrop" data-pid="${+p.pid}" data-n="${esc(dispName(p.name))}">내보내기</button></li>`
  :`<li class="empty"><span class="face">+</span><span><b>빈 자리</b><small>배우를 영입해 주세요</small></span><button class="b sm buy" data-act="flmkt">영입</button></li>`).join('')}</ul>
 <p class="me-e">${esc(rule)}. 점수는 영입한 뒤에 그 배우가 받은 전체 표(2점), 1:1 대결 승리(1점, 한 사람이 같은 대결에 한 번만), 새 팬(5점)이에요. 포인트를 걸거나 예산을 살 수 없어요</p>
 ${picks.length<5?`<button class="b buy fl-go" data-act="flmkt">영입 시장 열기</button>`:''}
 ${(FLGB||[]).length?`<h4 class="s3h4">리그 순위</h4><ol class="fl-board">${FLGB.map(x=>`<li class="${x.me?'me':''}"><b class="num">${+x.rank}</b><a href="#u/${encodeURIComponent(x.nickname)}">${esc(x.nickname)}</a><small>${fmt(+x.pts)}점, 새 팬 ${+x.fans||0}</small></li>`).join('')}</ol><p class="fl-note">순위는 5명을 채운 팀만 매겨요. 점수가 같으면 새 팬, 받은 표, 대결 승리가 많은 순, 그다음 5명을 먼저 채운 순이에요</p>`:''}
 <p class="fl-note">라운드가 끝나면 5명을 채운 팀에 보상을 드려요. 1위 300P, 상위 10% 150P, 완주 30P. 포인트는 캐스트버스 안에서만 쓰는 점수예요</p>
 <p class="fl-note">가상 매니지먼트 게임</p></section>`}
/* 12/10 David 결정: 판타지 리그는 캐스팅 유형 콘텐츠라 나 탭(매니지먼트 대표)에서 캐스팅 탭 위 유리 칸 네 번째(#league, 20표부터)로 옮김 */
(function(){const d=$('#deck');if(!d)return;const s=document.createElement('section');s.id='flView';s.className='s6view';s.setAttribute('aria-label','판타지 캐스팅 리그');d.parentNode.insertBefore(s,d)})();
(function(){const f=navSpecial;navSpecial=function(h){if(h==='league'){VIEWX=null;showDeck(false);showHome(false);VIEWX='league';renderTabbar();scrollTo({top:0});flOpen();track('league_view');return}return f(h)}})();
function flPaint(){const box=$('#flView');if(!box||curView()!=='league')return;
 if(!USER){box.innerHTML=`<section class="me-c" id="flBox"><header><h3>판타지 캐스팅 리그</h3></header><p class="me-e">배우 5명을 영입해 4주 동안 키우는 가상 매니지먼트 게임이에요. 로그인하면 내 팀을 꾸릴 수 있어요</p><button class="b buy fl-go" data-act="fllogin">로그인하고 시작</button></section>`;return}
 const o=box.querySelector('#flBox'),h=flHTML();if(o)o.outerHTML=h;else box.innerHTML=h}
function flOpen(){flPaint();if(USER)flLoad().then(flPaint)}
document.addEventListener('click',e=>{if(!e.target.closest('[data-act="fllogin"]'))return;e.preventDefault();openLoginSheet()});
addEventListener('dc:auth',()=>{if(curView()==='league')flOpen()});

/* 최근 4개 시즌 점수(시즌 1 전은 그 주 월요일 날짜로 표시). 이번 시즌은 진행 중 */
function flHist(h,gm){if(!h||!h.length)return '';const mx=Math.max(1,gm||0,...h.map(x=>+x.pts||0));
 const lb=x=>+x.no>=1?`시즌 ${+x.no}`:`${String(x.from).slice(5).replace('-','/')} 주`;
 return `<span class="fl-hist" role="img" aria-label="최근 4개 시즌 점수: ${h.map(x=>`${lb(x)} ${+x.pts||0}점`).join(', ')}">${h.map((x,i)=>`<i class="${i===h.length-1?'cur':''}" style="height:${Math.max(2,Math.round((+x.pts||0)/mx*22))}px" title="${esc(lb(x))} ${+x.pts||0}점"></i>`).join('')}</span>`}
/* 영입 시장 시트 */
/* 12/6 David 결정: 영입 시장을 판타지 스포츠 게임(FPL 등)처럼. 보기 탭(추천, 지금 뜨는, 많이 영입, 전체)으로 정렬하고,
   칩(비용 단계, 권역, 지금 물망 중, 관심)으로 거름. 전체는 비용 단계별로 묶음. 한 줄에 비용, 최근 7일 점수, 영입률, 물망 배역 수.
   fl_market(192)이 sel, adds, races, reg를 돌려줌. 관심 배우는 이 기기에만 저장(localStorage dc_flstar) */
const FLM={v:'rec',cost:null,reg:null,race:false,star:false};
const FL_REG={kr:'한국',intl:'해외',cn:'중국',jp:'일본'},FL_TIER={30:'스타',24:'주연급',18:'중견',12:'라이징',8:'원석'};
function flStars(){try{return new Set(JSON.parse(localStorage.getItem('dc_flstar')||'[]'))}catch(e){return new Set()}}
async function flMarket(q){const el=$('#flSheet');if(!el)return;const list=el.querySelector('.fl-mk');list.innerHTML='<li class="me-e">불러오는 중</li>';
 try{FLGM=await rpc('fl_market',{q:q||null,lim:200})||[]}catch(e){FLGM=[]}await loadNames(FLGM.map(x=>x.name)).catch(()=>{});flMkPaint()}
function flMkPaint(){const el=$('#flSheet');if(!el||!FLGM)return;const list=el.querySelector('.fl-mk');
 const left=100-((FLG&&+FLG.used)||0),n=(FLG&&(FLG.picks||[]).length)||0,full=n>=5,st=flStars();
 const top=el.querySelector('.fl-top');if(top)top.innerHTML=`<span>남은 예산 <b class="num">${left}</b></span><span>빈자리 <b class="num">${5-n}</b>/5</span>`+(FLG&&+FLG.week>=2&&!FLG.adds_left?`<small class="fl-lock">이번 주 영입을 썼어요. 다음 주 월요일에 다시 영입할 수 있어요</small>`:'');
 /* 보기 탭과 칩 */
 const regs=[...new Set(FLGM.map(x=>x.reg).filter(Boolean))].filter(r=>FL_REG[r]);
 const vt=el.querySelector('.fl-vt');if(vt)vt.innerHTML=[['rec','추천'],['hot','지금 뜨는'],['pop','많이 영입'],['all','전체']].map(([k,l])=>`<button class="${FLM.v===k?'on':''}" data-act="flv" data-v="${k}">${l}</button>`).join('');
 const ch=el.querySelector('.fl-ch');if(ch)ch.innerHTML=`<button class="${FLM.race?'on':''}" data-act="flc" data-k="race">물망 5곳 이상</button><button class="${FLM.star?'on':''}" data-act="flc" data-k="star">관심 ${st.size||''}</button>${[30,24,18,12,8].map(c=>`<button class="${FLM.cost===c?'on':''}" data-act="flc" data-k="cost" data-c="${c}">비용 ${c}</button>`).join('')}${regs.map(r=>`<button class="${FLM.reg===r?'on':''}" data-act="flc" data-k="reg" data-r="${r}">${FL_REG[r]}</button>`).join('')}`;
 let L=FLGM.filter(x=>(!FLM.race||+x.races>=5)&&(!FLM.star||st.has(+x.pid))&&(!FLM.cost||+x.cost===FLM.cost)&&(!FLM.reg||x.reg===FLM.reg));
 const val=x=>(+x.pts7||0)/Math.max(1,+x.cost);
 if(FLM.v==='rec')L=L.filter(x=>x.mine||+x.cost<=left).sort((a,b)=>val(b)-val(a)||(+b.pts7-+a.pts7));
 else if(FLM.v==='hot')L=L.slice().sort((a,b)=>(+b.pts7-+a.pts7)||(+b.races-+a.races));
 else if(FLM.v==='pop')L=L.slice().sort((a,b)=>(+b.adds-+a.adds)||(+b.sel-+a.sel)||(+b.pts7-+a.pts7));
 else L=L.slice().sort((a,b)=>(+b.cost-+a.cost)||(+b.pts7-+a.pts7));
 const HM=Math.max(1,...L.flatMap(x=>(x.hist||[]).map(y=>+y.pts||0)));
 /* 12/10 David: 2주차부터 이번 주 영입을 이미 썼으면 영입 버튼을 처음부터 막고 이유를 보여 줌(전엔 눌러도 오류 안내가 시트 뒤에 가려져 아무 반응이 없어 보였음) */
 const wkLock=!!(FLG&&+FLG.week>=2&&!FLG.adds_left);
 const row=x=>{const nm=dnS(x.name),no=x.mine||full||x.cost>left||wkLock,meta=[FL_REG[x.reg],+x.races?`물망 ${+x.races}`:'',`영입률 ${+x.sel||0}%`,+x.adds?`이번 주 영입 ${+x.adds}`:''].filter(Boolean).join(', ');
  return `<li><button class="fl-star${st.has(+x.pid)?' on':''}" data-act="flstar" data-pid="${+x.pid}" aria-label="${esc(nm)} 관심 배우${st.has(+x.pid)?'에서 빼기':'로 담기'}">${st.has(+x.pid)?'★':'☆'}</button><a class="nm" href="#a/${encodeURIComponent(x.name)}">${vsFace(x.name)}<span><b>${esc(nm)}</b>${x.why?`<small class="fl-why">${esc(x.why)}</small>`:''}<small class="fl-meta">${esc(meta)}</small>${flHist(x.hist,HM)}</span></a>
   <span class="fl-num"><b class="num">${+x.pts7||0}</b><small>7일 점수</small></span><span class="fl-num c"><b class="num">${+x.cost}</b><small>비용</small></span>
   <button class="b sm${no?'':' buy'}" data-act="fladd" data-pid="${+x.pid}" ${no?'disabled':''}>${x.mine?'내 팀':full?'자리 없음':wkLock?'다음 주에':x.cost>left?'예산 초과':'영입'}</button></li>`};
 let h='';if(FLM.v==='all'){for(const c of [30,24,18,12,8]){const g=L.filter(x=>+x.cost===c);if(g.length)h+=`<li class="fl-grp">비용 ${c}, ${FL_TIER[c]} <small>${g.length}명</small></li>`+g.map(row).join('')}}else h=L.slice(0,60).map(row).join('');
 list.innerHTML=h||`<li class="me-e">${FLM.v==='rec'?'남은 예산 안에서 조건에 맞는 배우가 없어요. 칩을 풀거나 전체를 봐 주세요':'조건에 맞는 배우가 없어요. 지금 열린 판의 후보 배우만 영입할 수 있어요'}</li>`}
function flSheet(){if(needLogin())return;let el=$('#flSheet');if(!el){el=document.createElement('div');el.id='flSheet';el.className='s1sh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','영입 시장');document.body.appendChild(el)}
 el.innerHTML=`<div class="s1sh-in"><header><h3>영입 시장</h3><button data-act="flx" aria-label="닫기">닫기</button></header>
 <div class="fl-top"></div>
 <input class="fl-q" id="flQ" placeholder="배우 이름, 배역, 출연작으로 찾기" aria-label="배우 이름, 배역, 출연작으로 찾기" value="${esc(FLGQ)}">
 <div class="fl-vt" role="tablist"></div><div class="fl-ch"></div>
 <details class="fl-help"><summary>숫자 읽는 법</summary><p>비용: 영입할 때 쓰는 예산(라운드 시작 때 화력 순위로 30, 24, 18, 12, 8). 7일 점수: 최근 7일 동안 받은 표 2점, 1:1 대결 승리 1점, 새 팬 5점. 영입률: 이번 라운드 팀 가운데 이 배우를 가진 팀 비율. 추천: 남은 예산 안에서 비용 대비 7일 점수가 높은 순</p></details>
 <ul class="fl-mk"></ul></div>`;
 el.classList.add('on');flMarket(FLGQ);track('fl_market',{})}
document.addEventListener('click',e=>{const b=e.target.closest('#flSheet [data-act="flv"],#flSheet [data-act="flc"],#flSheet [data-act="flstar"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='flv')FLM.v=b.dataset.v;
 else if(a==='flc'){const k=b.dataset.k;if(k==='race')FLM.race=!FLM.race;else if(k==='star')FLM.star=!FLM.star;else if(k==='cost'){const c=+b.dataset.c;FLM.cost=FLM.cost===c?null:c}else if(k==='reg'){FLM.reg=FLM.reg===b.dataset.r?null:b.dataset.r}}
 else{const st=flStars(),id=+b.dataset.pid;st.has(id)?st.delete(id):st.add(id);try{localStorage.setItem('dc_flstar',JSON.stringify([...st]))}catch(x){}}
 try{track('fl_filter',{m:{a,v:FLM.v}})}catch(x){}flMkPaint()},true);
let FLGQT=0;document.addEventListener('input',e=>{if(e.target.id!=='flQ')return;clearTimeout(FLGQT);FLGQ=e.target.value;FLGQT=setTimeout(()=>flMarket(FLGQ),300)});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="flmkt"],[data-act="fladd"],[data-act="fldrop"],[data-act="flx"]');const sh=$('#flSheet');
 if(!b){if(sh&&e.target===sh)sh.classList.remove('on');return}e.preventDefault();const a=b.dataset.act;
 if(a==='flx'){sh&&sh.classList.remove('on');return}
 if(a==='flmkt'){flSheet();return}
 if(needLogin())return;b.disabled=true;
 try{if(a==='fladd'){FLG=await rpc('fl_add',{pid:+b.dataset.pid});toast('영입했어요');track('fl_add',{});if((FLG.picks||[]).length>=5&&sh)sh.classList.remove('on');else flMarket(FLGQ)}
  else{if(!confirmSoft(b,`${b.dataset.n} 배우를 내보낼까요? 2주차부터는 한 주에 한 명만 새로 영입할 수 있어요`,'한 번 더 누르면 내보내요')){b.disabled=false;return}FLG=await rpc('fl_drop',{pid:+b.dataset.pid});toast('내보냈어요');track('fl_drop',{})}
  try{FLGB=await rpc('fl_board',{lim:10})}catch(x){}await loadNames((FLG.picks||[]).map(x=>x.name)).catch(()=>{});flPaint()}
 catch(x){toast(errMsg?errMsg(x):x.message);b.disabled=false}});
addEventListener('hashchange',()=>{const el=$('#flSheet');if(el)el.classList.remove('on')});

/* ===== 감독 등급과 시즌 퀘스트 =====
   감독 점수 = 시즌 적중 x10 + 고른 배역 + 촉 적중 x5. 퀘스트는 매주 월요일에 새로 생기고, 다 하면 포인트(현금 가치 없음) */
const DIR_TITLES=[[0,'견습 감독'],[50,'조감독'],[150,'캐스팅 감독'],[400,'명감독'],[1000,'거장']];
function dirScore(x){const d=(x&&x.director)||{},hits=(d.seasons||[]).reduce((a,s)=>a+(+s.hits||0),0),eye=(d.eye&&+d.eye.hits)||0;return hits*10+(+d.votes||0)+eye*5}
function dirTitle(p){let i=0;DIR_TITLES.forEach((t,j)=>{if(p>=t[0])i=j});const nx=DIR_TITLES[i+1];return {t:DIR_TITLES[i][1],next:nx&&nx[1],need:nx?nx[0]-p:0,pct:nx?Math.round((p-DIR_TITLES[i][0])/(nx[0]-DIR_TITLES[i][0])*100):100}}
let QST=null;
async function qLoad(){try{QST=await rpc('quest_list')}catch(e){}return QST}
function qDone(q,k){return (q.done||[]).includes(`quest:${q.no}:${k}`)}
function qHTML(q){if(!q)return '';const its=q.items||[],ok=its.filter(i=>qDone(q,i.k)).length;
 return `<section class="me-c" id="qBox"><header><h3>이번 주 퀘스트</h3><small>시즌 ${+q.no}, 다음 주 월요일에 새로 생겨요</small></header>
 <ul class="q-list">${its.map(i=>{const done=qDone(q,i.k),full=+i.cur>=+i.goal,pct=Math.min(100,Math.round(+i.cur/Math.max(1,+i.goal)*100));
  return `<li class="${done?'done':''}"><span class="q-t"><b>${esc(i.title)}</b><small>${+i.cur}/${+i.goal}, 보상 ${+i.reward}P</small><span class="q-bar"><i style="width:${pct}%"></i></span></span>
  ${done?'<em>받음</em>':full?`<button class="b sm buy" data-act="qclaim" data-k="${esc(i.k)}">받기</button>`:`<button class="b sm" data-act="qgo" data-go="${esc(i.go)}">하러 가기</button>`}</li>`}).join('')}</ul>
 <p class="me-e">${ok}/${its.length} 완료</p></section>`}
function dirHead(x){const p=dirScore(x),t=dirTitle(p);
 return `<section class="me-c" id="dirHead"><header><h3>감독 등급</h3><small>시즌 적중 x10, 고른 배역 x1, 촉 적중 x5</small></header>
 <p class="fl-title"><b>${esc(t.t)}</b> <small>감독 점수 ${fmt(p)}${t.next?`, ${esc(t.next)}까지 ${fmt(t.need)}점`:''}</small></p><div class="sn-prog"><span><i style="width:${t.pct}%"></i></span></div></section>`}
function qPaint(){const d=$('#meDir');if(!d)return;const put=(id,h,first)=>{const o=$('#'+id);if(o)o.outerHTML=h||'';else if(h)first?d.insertAdjacentHTML('afterbegin',h):d.insertAdjacentHTML('afterbegin',h)};
 put('qBox',qHTML(QST));put('dirHead',MEID?dirHead(MEID):'')}
(function(){const f=meDirHTML;meDirHTML=function(x){const h=f.apply(this,arguments);setTimeout(()=>{qPaint();qLoad().then(qPaint)},0);return h}})();
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="qclaim"],[data-act="qgo"]');if(!b)return;e.preventDefault();
 if(b.dataset.act==='qgo'){const g=b.dataset.go;if(g==='mgr'||g==='dir'){try{localStorage.setItem('meTab',g)}catch(x){}if(curView()==='hub'){location.hash=PROF?'u/'+encodeURIComponent(PROF.nickname):'me';return}meApply();scrollTo({top:0,behavior:'smooth'})}else location.hash=g;return}
 b.disabled=true;try{const r=await rpc('quest_claim',{k:b.dataset.k});toast(`${+r.got}P를 받았어요`);if(PROF)PROF.points=r.points;track('quest_claim',{m:{k:b.dataset.k}});await qLoad();qPaint();hubQPaint()}catch(x){toast(errMsg?errMsg(x):x.message);b.disabled=false}});
/* 광장: 시즌 카드 아래 한 줄 */
function hubQPaint(){if(curView()!=='hub'||!QST)return;const sn=$('#hbSeason');if(!sn)return;const its=QST.items||[],ok=its.filter(i=>qDone(QST,i.k)).length,ready=its.filter(i=>!qDone(QST,i.k)&&+i.cur>=+i.goal).length;
 const o=$('#hbQuest');const me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me';const h=`<section class="hb-q hb-q2" id="hbQuest"><header><div><b>이번 주 퀘스트 ${ok}/${its.length}</b><small>${ready?`받을 보상 ${ready}개가 있어요`:'시즌 판, 1:1 대결, 촉, 판타지 리그'}</small></div><a class="hb-more" href="${me}" data-act="qhub">내 기록</a></header>
 <ul class="q-list">${its.map(i=>{const done=qDone(QST,i.k),full=+i.cur>=+i.goal,pct=Math.min(100,Math.round(+i.cur/Math.max(1,+i.goal)*100));
  return `<li class="${done?'done':''}"><span class="q-t"><b>${esc(i.title)}</b><small>${+i.cur}/${+i.goal}, 보상 ${+i.reward}P</small><span class="q-bar"><i style="width:${pct}%"></i></span></span>${done?'<em>받음</em>':full?`<button class="b sm buy" data-act="qclaim" data-k="${esc(i.k)}">받기</button>`:`<button class="b sm" data-act="qgo" data-go="${esc(i.go)}">하러 가기</button>`}</li>`}).join('')}</ul></section>`;
 if(o)o.outerHTML=h;else sn.insertAdjacentHTML('afterend',h)}
document.addEventListener('click',e=>{if(e.target.closest('[data-act="qhub"]')){try{localStorage.setItem('meTab','dir')}catch(x){}}},true);
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);if(!USER||!PROF)return;setTimeout(()=>{hubQPaint();qLoad().then(hubQPaint)},400)}})();
/* 시즌 카드가 늦게 그려지거나 로그인이 늦게 끝나도 퀘스트 줄이 붙게 */
setInterval(()=>{if(curView()!=='hub'||!USER||!PROF||$('#hbQuest')||!$('#hbSeason'))return;if(QST)hubQPaint();else qLoad().then(hubQPaint)},1500);
