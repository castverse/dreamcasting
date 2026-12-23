/* ================= 12/20 David 승인 시안 20-1, 20-2: 나 탭 한 화면 + 네 칸 =================
   첫 화면(home): 명함(.c2me) + 새로 온 것 한 줄(#meNew) + 2x2 네 칸(#m3Grid). 스크롤 없음
   칸을 누르면 그 칸 화면(cast, fav, ad, game, ai): 위 섬(얼굴, 닉네임, 누르면 첫 화면) + 네 칸 전환 줄(#m3Top) + 그 칸의 기존 카드만
   설정은 톱니 시트 하나로(12/23, live_set1.js). 예전 설정 칸(set)은 열지 않음
   기존 칸은 옮기지 않음(다른 타이머가 자리를 맞추므로). data-m3 꼬리표와 CSS로만 보이고 숨김. live_me2(12/15 서브 탭)는 이 모드에서 쉼
   되돌리기 ME3_ON=false 또는 ?me3=0 */
const ME3_ON=(()=>{try{const q=new URLSearchParams(location.search).get('me3');if(q==='0')localStorage.setItem('dc_me3off','1');if(q==='1')localStorage.removeItem('dc_me3off');return localStorage.getItem('dc_me3off')!=='1'}catch(e){return true}})();
const M3={k:'home',hash:'',at:0};
const M3_AI=['ai','AI','연결, 취향, 브리핑'];
const M3_T=[['cast','내 캐스팅','취향, 기록, 이어서 고르기'],['fav','내 최애','배우, 작품, 팬 캘린더'],['ad','내 광고판','최애에게 거는 하루 광고'],['game','촉과 리그','적중률과 내 팀'],...(AIMENU_ON?[M3_AI]:[])];
/* 12/22 David: AI 칸 숨김(live_agent.js AIMENU_ON). 이미 AI를 연결한 사람은 설정 칸의 "연결된 AI 관리"로 예전 AI 칸을 열어 연결을 끊거나 취향을 확인함(약관: 언제든 연결을 끊을 수 있음) */
const m3HasAi=()=>typeof AG!=='undefined'&&Array.isArray(AG.list)&&AG.list.some(a=>a.provider!=='house')/* 오래 쉰 AI도 다시 이어질 수 있어 connected는 보지 않음. 끊은 AI는 my_agents가 뺌 */;
function m3AiMg(pg){let b=pg.querySelector('#m3AiMg');const on=!AIMENU_ON&&m3HasAi();if(!on){if(b)b.remove();return}
 if(!b)pg.insertAdjacentHTML('beforeend','<button id="m3AiMg" class="ds-btn sec wide" data-act="m3go" data-k="ai" data-m3="set">연결된 AI 관리</button>')}
if(ME3_ON&&typeof M2!=='undefined')M2.on=false;
function m3Own(pg){if(pg&&pg.classList.contains('melogin'))return true;return typeof M2own==='function'?M2own(pg):!!(pg&&pg.querySelector('.c2me'))}
function m3Pg(){return document.querySelector('.pg.user')||document.querySelector('.pg.melogin')}
const m3Guest=pg=>!!(pg&&pg.classList.contains('melogin'));
/* 칸 나누기: 아이디와 클래스로 정함. 모르는 칸은 내 캐스팅으로 */
function m3Sec(el){const id=el.id||'',c=el.classList;
 if(id==='svCard')return 'fix';if(c.contains('ml-hero')||c.contains('ml-ics'))return 'none';
 if(c.contains('c2me')||id==='ntLine'||id==='meNew'||id==='m3Grid'||id==='m3Top'||id==='m3Ai')return 'fix';
 if(c.contains('b')&&el.tagName==='BUTTON')return 'fix';
 if(id==='meFav'||id==='m3FavE'||id==='meMgr'||c.contains('me-cal'))return 'fav';
 if(id==='m4Ad')return 'ad';
 if(id==='meCk'||id==='m4Lg'||id==='s3Lg'||id==='s3Eyes')return 'game';
 if(id==='meDuo'||id==='m2Ai'||id==='meAgent'||id==='meTasteImp')return 'ai';
 if(id==='m3AiMg'||id==='svMine'||id==='invBox'||c.contains('acct-out')||c.contains('sv-card'))return 'set';
 if(id==='meId'||id==='meDir')return 'wrap';
 return 'cast'}
function m3Tag(pg){const t=(el,s)=>{if(el.dataset.m3!==s)el.dataset.m3=s};
 for(const el of [...pg.children])t(el,m3Sec(el));
 const id=pg.querySelector('#meId');if(id)for(const el of [...id.children]){if(el.classList.contains('me-sw')){t(el,'none');continue}t(el,m3Sec(el));if(el.id==='meDir')for(const g of [...el.children])t(g,m3Sec(g))}}
/* 내 최애 수: 내 최애에 담은 것과 팬 되기를 누른 배우를 함께(같은 배우는 한 번) */
(function(){const f=renderUser;renderUser=function(d){if(d&&d.me)M3.fo=(d.follows||[]).map(x=>x.name);return f.apply(this,arguments)}})();
function m3FavN(){const L=favAll();return new Set([...L.map(x=>x.k==='a'?x.label:x.k+x.ref),...(M3.fo||[])]).size}
function m3Num(re,el){const m=el&&el.textContent.match(re);return m?m[1]:''}
function m3Tile(k,pg){
 if(k==='cast'){const code=m3Num(/\b([WC][DL][MP][AU])\b/,pg.querySelector('#meDna'))||m3Num(/\b([WC][DL][MP][AU])\b/,pg.querySelector('#meTaste'));
  const v=(()=>{const s=[...pg.querySelectorAll('.c2me .sts .st,#svCard .sv-st span')].find(x=>/던진 표|배역 표/.test(x.textContent));return s?s.querySelector('b').textContent.trim():''})();
  return code?`<span class="m3-big m3-code">${esc(code)}</span>`:`<span class="m3-big">${esc(v||'0')}<small>표</small></span>`}
 if(k==='fav'){const f=pg.querySelector('#meFav');const ims=f?[...f.querySelectorAll('img,[style*="background-image"]')].slice(0,3):[];
  if(!ims.length){const n=m3FavN();return n?`<span class="m3-big">${n}<small>명</small></span>`:'<span class="m3-big m3-e">아직 없어요</span>'}
  return '<span class="m3-ph">'+ims.map(i=>{const u=i.tagName==='IMG'?i.currentSrc||i.src:(i.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)||[])[1]||'';return `<i style="background-image:url('${String(u).replace(/'/g,'%27')}')"></i>`}).join('')+'</span>'}
 if(k==='game'&&m3Guest(pg))return '<span class="m4-tl">촉, 리그 해 보기</span>';
 if(k==='ai'&&m3Guest(pg))return '<span class="m3-big m3-e">내 AI 연결</span>';
 if(k==='ad')return m4AdTile(pg);if(k==='game')return m4GameTile(pg);
 if(k==='ai'){let st='none';try{st=m2AiState().st}catch(e){}const L={none:'연결 전',taste:'취향 받기',pend:'확인할 취향',done:'브리핑'};return `<span class="m3-big${st==='none'?' m3-e':''}">${L[st]||'연결됨'}</span>`}
 return ''}
const M3_IC={ad:'<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="11" rx="2"/><path d="M8 15v5M16 15v5M7 9.5h10"/></svg>',game:'<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.3 9.2l6.1-.6z"/></svg>',ai:'<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 15h5"/></svg>'};
function m3Bg(k,pg){
 if(k==='fav'){const f=pg.querySelector('#meFav');const i=f&&[...f.querySelectorAll('img,[style*="background-image"]')][0];if(!i){const n=(M3.fo||[]).find(x=>ckPhoto(x));return n?ckPhoto(n):''}return i.tagName==='IMG'?(i.currentSrc||i.src):((i.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)||[])[1]||'')}
 if(k==='cast'){try{const L=(typeof TOPICS!=='undefined'&&TOPICS||[]).filter(t=>typeof hubPoster==='function'&&hubPoster(t));if(!L.length)return '';const d=new Date().getDate();const t=[...L].sort((a,b)=>c2Heat(b)-c2Heat(a))[d%Math.min(5,L.length)];return String(hubPoster(t)).replace(/\/w(92|154|185)\//,'/w342/')}catch(e){return ''}}
 return ''}
function m3Grid(pg){let g=pg.querySelector('#m3Grid');
 const html=M3_T.map(([k,l,s],i)=>{const bg=m3Bg(k,pg),sc=bg?'':m4Scene(k,pg);return `<button class="m3-t ds-card${bg||sc?' m3-has':''}${M3_T.length%2&&i===M3_T.length-1?' m3-w':''}" data-act="m3go" data-k="${k}">${bg?`<i class="m3-bg" style="background-image:url('${String(bg).replace(/'/g,'%27')}')"></i>`:sc?`<span class="m4-sc" aria-hidden="true">${sc}</span>`:''}${M3_IC[k]&&!sc?`<i class="m3-ic">${M3_IC[k]}</i>`:''}<b>${l}</b>${k==='fav'&&bg?'':m3Tile(k,pg)}<small>${m4Sub(k,pg,s)}</small></button>`}).join('')+(GATE_RST_LINK&&m3Guest(pg)?'<button class="m3-rst" data-act="cvreset">이 기기 기록 지우기 (QA용, 처음 온 게스트로 다시)</button>':'');
 if(!g){pg.insertAdjacentHTML('beforeend',`<nav id="m3Grid" class="m3-grid" aria-label="나 탭 칸">${html}</nav>`);return}
 if(g._h!==html){g.innerHTML=html;g._h=html}}
function m3Top(pg){let t=pg.querySelector('#m3Top');const av=pg.querySelector('.c2me .c2av');const nm=(pg.querySelector('.c2me h1')||{}).textContent||(m3Guest(pg)?'게스트':'');
 const avs=av?(av.querySelector('img')?`<i style="background-image:url('${av.querySelector('img').src}')"></i>`:(av.style.backgroundImage?`<i style="background-image:${av.style.backgroundImage.replace(/"/g,"'")}"></i>`:'<i></i>')):'<i></i>';
 const segs=[...M3_T,...(!AIMENU_ON&&M3.k==='ai'?[M3_AI]:[]),['set','설정']].filter(x=>x[0]!=='set'||M3.k==='set');
 const html=`<button class="m3-isl" data-act="m3go" data-k="home" aria-label="나 탭 첫 화면으로">${avs}<b>${esc(nm)}</b></button><div class="m3-seg ds-well" role="tablist">${segs.map(([k,l])=>`<button role="tab" data-act="m3go" data-k="${k}" class="${k===M3.k?'on':''}" aria-selected="${k===M3.k}">${l}</button>`).join('')}</div>`;
 if(!t){pg.insertAdjacentHTML('beforeend',`<header id="m3Top" class="m3-top">${html}</header>`);return}
 if(t._h!==html){t.innerHTML=html;t._h=html}}
function m3Ai(pg){if(M3.k!=='ai')return;let b=pg.querySelector('#m3Ai');if(!b){pg.insertAdjacentHTML('beforeend','<section id="m3Ai"></section>');b=pg.querySelector('#m3Ai')}
 let h='';try{h=m2AiHTML()}catch(e){}if(b._h!==h){b.innerHTML=h;b._h=h}}
function m3Fit(pg){if(M3.k!=='home'){pg.style.height='';return}
 const top=pg.getBoundingClientRect().top+scrollY,tb=document.getElementById('tabbar');const bot=tb?Math.max(84,innerHeight-tb.getBoundingClientRect().top+8):92;
 const h=Math.max(420,innerHeight-top-bot);if(pg.style.height!==h+'px')pg.style.height=h+'px'}
function m3Go(k){const was=M3.k;M3.k=k;try{sessionStorage.setItem('dc_me3k',k)}catch(e){}
 const pg=m3Pg();if(pg){pg.dataset.m3k=k;m3Top(pg);m3Ai(pg);m3Fit(pg);pg.classList.remove('m3-in','m3-all');void pg.offsetWidth;if(k!=='home'&&was==='home')pg.classList.add('m3-in')}
 document.documentElement.classList.toggle('me3home',k==='home');scrollTo(0,0);if(k==='fav')m3Tick();
 if((k==='ai'||k==='set'&&!AIMENU_ON)&&typeof m2Load==='function')m2Load().then(()=>{const p=document.querySelector('.pg.user');if(p){p.querySelector('#m3Ai')&&(p.querySelector('#m3Ai')._h='');m3Ai(p)}});
 try{track('me3_go',{m:{k,from:was}})}catch(e){}}
/* 12/23: 최애가 하나도 없으면 빈 화면 대신 고르는 칸. 고르면 내 최애(#meFav)가 대신함 */
function m3FavE(pg){let b=pg.querySelector('#m3FavE');const need=M3.k==='fav'&&!pg.querySelector('#meFav')&&!m3FavN();if(!need){if(b)b.remove();return}
 if(!b){pg.insertAdjacentHTML('beforeend','<section id="m3FavE" class="ds-card"></section>');b=pg.querySelector('#m3FavE');if(!FS.sug)fsSug().then(()=>{const p=m3Pg();p&&m3FavE(p)})}
 const L=(FS.sug||[]).filter(x=>IMG['p:'+x.name]).slice(0,3);
 const h=`<h3>첫 최애를 정해 볼까요?</h3><p>소식과 새 배역을 여기로 모아 드려요</p><div class="m3-fr">${L.length?L.map(x=>`<button data-act="m3fav" data-k="a" data-ref="${+(x.pid||x.id)}" data-l="${esc(x.name)}"><i${fsPh(x.name)}></i><b>${esc(dnS(x.name))}</b></button>`).join(''):'<span><i></i></span>'.repeat(3)}</div><button class="ds-btn wide" data-act="m3favq" data-k="a">배우 찾기</button><button class="m3-fw" data-act="m3favq" data-k="w">작품으로 고를게요 ›</button>`;
 if(b._h!==h){b.innerHTML=h;b._h=h}}
function m3FavQ(k){const a=k==='a';fbOpen({k:'me_fav_'+k,t:a?'최애 배우 찾기':'최애 작품 찾기',ph:'배우, 배역, 작품 이름',hint:a?'':'<p class="fb-e">지금 투표가 열린 작품이 나와요</p>',
 run:async q=>{const L=await fbFind(q,a?'a':'t');return L.length?fbGrid(L,x=>fbCard(x,`data-act="m3fav" data-k="${k}" data-ref="${esc(x.id)}" data-l="${esc(x.n)}"`,a?0:1)):''}})}
function m3Tick(){if(!ME3_ON)return;const pg=m3Pg();const H=document.documentElement;
 if(!pg||!m3Own(pg)){H.classList.remove('me3on','me3home');return}
 if(location.hash!==M3.hash){M3.hash=location.hash;M3.k='home'}/* 다른 화면에서 들어오면 첫 화면부터 */
 H.classList.remove('me2on');H.classList.add('me3on');H.classList.toggle('me3home',M3.k==='home');
 pg.classList.add('m3pg');delete pg.dataset.m2t;pg.removeAttribute('data-metab');pg.dataset.m3k=M3.k;
 if(!AIMENU_ON&&M3.k==='ai'&&!m3HasAi()){m3Go('home');return}/* 연결을 끊으면 AI 권유 대신 첫 화면으로 */
 m3AiMg(pg);m3FavE(pg);m3Tag(pg);m3Grid(pg);m3Top(pg);m3Ai(pg);m3Fit(pg);m3Cut(pg)}
if(ME3_ON){setInterval(m3Tick,400);addEventListener('resize',()=>{const pg=m3Pg();pg&&m3Fit(pg)})}
/* 칸 화면은 보이는 카드 앞 세 장만(설정과 AI 칸은 모두). 나머지는 '전체 보기'로 펼침 */
function m3Cut(pg){const k=M3.k;let n=0,more=0;const lim=(k==='set'||k==='ai'||k==='home')?99:3;
 const cand=[...pg.querySelectorAll('[data-m3]')].filter(el=>el.dataset.m3===k&&!el.querySelector('[data-m3="'+k+'"]'));
 for(const el of cand){if(el.dataset.m3x)el.removeAttribute('data-m3x');}
 for(const el of cand){if(!el.offsetHeight&&!el.dataset.m3x)continue;n++;if(n>lim){el.dataset.m3x='1';more++}}
 let b=pg.querySelector('#m3More');if(!b){pg.insertAdjacentHTML('beforeend','<button id="m3More" class="ds-btn sec wide" data-act="m3more" data-m3="fix"></button>');b=pg.querySelector('#m3More')}
 const t=more?`전체 보기 (${more}개 더)`:'';if(b.textContent!==t)b.textContent=t;b.hidden=!more}
/* 클릭: 칸 열기, 나 탭 다시 누르기 */
addEventListener('click',e=>{if(!ME3_ON||!document.documentElement.classList.contains('me3on'))return;
 const mo=e.target.closest('[data-act="m3more"]');if(mo){e.preventDefault();const pg=m3Pg();pg&&pg.classList.add('m3-all');try{track('me3_more',{m:{k:M3.k}})}catch(x){}return}
 const fv=e.target.closest('[data-act="m3fav"]');if(fv){e.preventDefault();e.stopPropagation();fbClose();favAdd(fv.dataset.k,fv.dataset.ref,fv.dataset.l);toast('내 최애에 담았어요');try{track('me3_fav',{m:{k:fv.dataset.k}})}catch(x){}ancHub();m3Tick();return}
 const fq=e.target.closest('[data-act="m3favq"]');if(fq){e.preventDefault();e.stopPropagation();m3FavQ(fq.dataset.k);return}
 /* 12/23: 칸 안에서 나 탭을 다시 누르면 나 탭 첫 화면으로(캐스팅, 아카이브 탭과 같게) */
 const tb=e.target.closest('#tabbar a');if(tb&&M3.k!=='home'&&m3Pg()&&tb===[...document.querySelectorAll('#tabbar a')].pop()){e.preventDefault();e.stopPropagation();m3Go('home');return}
 const g=e.target.closest('[data-act="m3go"]');if(g){e.preventDefault();e.stopPropagation();const k=g.dataset.k;if(m3Guest(m3Pg())&&(k==='ad'||k==='game'||k==='ai')){try{track('me3_go',{m:{k,guest:1}})}catch(x){}if(k==='ad')m4Guest();else hashGo(k==='game'?'pm':'agent');return}m3Go(k);return}},true);
