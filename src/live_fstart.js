/* ===== 12/14 David: 팬이 주인공, 캐스팅은 놀이. 두 갈래 시작 =====
   좋아하는 배우로: 배우를 고르면 그 배우가 후보로 오른 열린 배역(fan_roles 326, 판마다 하나, 최대 5)을 덱에 올리고
   가운데 카드를 그 배우로 맞춤. 표는 평소 덱과 같은 길(게스트 체험 표, 로그인 표, 결과 시트).
   좋아하는 작품으로: 판을 고르면 goDeck으로 그 판부터 평소 덱.
   입구: 로그인 전 첫 화면의 "분석 없이 둘러보기", 배우 페이지 "물망 중" 시트 맨 위 버튼, 주소 #start */
const FS={on:false,pid:0,name:'',n:0,keep:null,sug:null,q:'',res:null,busy:false,k:'home'};
function fsEl(){let ov=document.getElementById('fstart');if(!ov){ov=document.createElement('div');ov.id='fstart';ov.className='fs-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','캐스팅 시작');document.body.appendChild(ov)}return ov}
function fsOpen(step){fsEl();document.documentElement.classList.add('fs-lock');FS.q='';FS.res=null;fsPaint(step||'home');try{track('fs_open',{m:{step:step||'home'}})}catch(e){}}
function fsClose(){const ov=document.getElementById('fstart');if(ov)ov.remove();document.documentElement.classList.remove('fs-lock')}
function fsToDeck(){try{if(typeof curView==='function'&&curView()==='deck'&&DECKV){renderDeck();return}hashGo('cast')}catch(e){}}
function fsJo(n,a,b){try{if(a==='으로'){const c=(n||'').trim().slice(-1).charCodeAt(0),f=c>=0xac00&&c<=0xd7a3?(c-0xac00)%28:0;return n+(f&&f!==8?'으로':'로')}return typeof jj==='function'?jj(n,a,b):n+a}catch(e){return n+a}}
function fsHot(){const h=t=>{try{return typeof c2Heat==='function'?c2Heat(t):(+t.votes||0)}catch(e){return 0}};
 return (TOPICS||[]).filter(t=>(typeof isOpen!=='function'||isOpen(t))&&(!t.opens_at||new Date(t.opens_at)<=new Date())).sort((a,b)=>h(b)-h(a))}
function fsPo(t){try{return (typeof shPoster==='function'&&shPoster(t))||''}catch(e){return ''}}
async function fsSug(){if(FS.sug)return FS.sug;const L=await rpc('fan_actor_suggest',{p_lim:12}).catch(()=>null)||[];try{await loadNames(L.map(x=>x.name))}catch(e){}FS.sug=L;return L}
const fsPh=n=>{const u=IMG['p:'+n];return u?` style="background-image:url('${esc(u)}')"`:''};
const fsBg=u=>u?` style="background-image:url('${esc(u)}')"`:'';
function fsTop(back,title){return `<header class="fs-top">${back?`<button class="fs-bk" data-act="fs-go" data-k="home" aria-label="이전으로">‹</button>`:'<span class="fs-brand">CASTVERSE</span>'}${title?`<b>${esc(title)}</b>`:''}<button class="fs-x" data-act="fs-x" aria-label="닫기">✕</button></header>`}
function fsPaint(k){const ov=document.getElementById('fstart');if(!ov)return;FS.k=k||FS.k;
 if(FS.k==='home'){const sg=FS.sug||[],hot=fsHot().filter(t=>fsPo(t)).slice(0,3);
  ov.innerHTML=`<div class="fs-in">${fsTop(false)}
  <h1>오늘은 어디서<br>시작할까요?</h1><p class="fs-sub">좋아하는 마음 하나면 충분해요.</p>
  <button class="fs-way" data-act="fs-go" data-k="actor"><span class="fs-ph3">${[0,1,2].map(i=>`<i${sg[i]?fsPh(sg[i].name):''}></i>`).join('')}</span><b>좋아하는 배우로</b><small>내 배우가 빛날 배역을 찾아 드려요</small><em aria-hidden="true">›</em></button>
  <button class="fs-way" data-act="fs-go" data-k="work"><span class="fs-ph3 po">${[0,1,2].map(i=>`<i${hot[i]?fsBg(fsPo(hot[i])):''}></i>`).join('')}</span><b>좋아하는 작품으로</b><small>인생 작품에 새 얼굴을 앉혀 봐요</small><em aria-hidden="true">›</em></button>
  <div class="fs-sp"></div><button class="fs-browse" data-act="fs-x">아직 모르겠어요, 오늘의 배역 구경할게요</button></div>`;
  if(!FS.sug)fsSug().then(()=>{if(FS.k==='home'&&document.getElementById('fstart'))fsPaint('home')});return}
 if(FS.k==='actor'){const L=FS.res||FS.sug;
  ov.innerHTML=`<div class="fs-in">${fsTop(true,'좋아하는 배우로')}
  <form class="fs-q" data-k="actor" role="search"><input type="search" name="q" placeholder="배우 이름" enterkeyhint="search" autocomplete="off" value="${esc(FS.q)}" aria-label="배우 이름"><button class="b">찾기</button></form>
  <p class="fs-lab">${FS.res?(FS.res.length?'찾은 배우':'찾는 배우가 없어요. 다른 표기로도 찾아 보세요'):'오늘 많이 고르는 배우'}</p>
  <div class="fs-grid">${L?L.map(x=>`<button class="fs-ac" data-act="fs-actor" data-pid="${+(x.pid||x.id)}" data-n="${esc(x.name)}"><span${fsPh(x.name)}></span><b>${esc(typeof dnS==='function'?dnS(x.name):x.name)}</b>${x.n?`<small>후보로 오른 배역 ${+x.n}개</small>`:''}</button>`).join(''):'<p class="fs-wait">배우를 불러오는 중이에요</p>'}</div></div>`;
  if(!L)fsSug().then(()=>{if(FS.k==='actor')fsPaint('actor')});return}
 /* 12/17 David: 한 화면에 9개, "다른 작품 보기"로 겹치지 않는 다음 9개. 이미 고른 판(이 기기 체험 표, 방금 끝낸 화제 판)은 뺌 */
 if(FS.k==='work'){const key=FS.res?'r:'+FS.q:'hot';if(FS.wkey!==key){FS.wkey=key;FS.wp=0}
  const done=new Set();try{(typeof pend==='function'?pend():[]).forEach(p=>done.add(p.tid));if(typeof HOT!=='undefined'&&HOT.L&&HOT.L[HOT.i]&&HOT.picks&&HOT.picks.length)done.add(HOT.L[HOT.i].id)}catch(e){}
  const ALL=(FS.res||fsHot()).filter(t=>!done.has(t.id)),pg=Math.min(FS.wp||0,Math.max(1,Math.ceil(ALL.length/9))-1),L=ALL.slice(pg*9,pg*9+9),more=ALL.length>9;
  ov.innerHTML=`<div class="fs-in">${fsTop(true,'좋아하는 작품으로')}
  <form class="fs-q" data-k="work" role="search"><input type="search" name="q" placeholder="작품 제목" enterkeyhint="search" autocomplete="off" value="${esc(FS.q)}" aria-label="작품 제목"><button class="b">찾기</button></form>
  <p class="fs-lab">${FS.res?(FS.res.length?'찾은 작품':'지금 캐스팅 중인 판에 없는 작품이에요'):'지금 캐스팅 중인 작품'}</p>
  <div class="fs-grid po">${L.map(t=>{const u=fsPo(t);return `<button class="fs-wk" data-act="fs-work" data-id="${esc(t.id)}"><span${fsBg(u)}>${u?'':`<i>${esc(t.title)}</i>`}</span><b>${esc(t.title)}</b></button>`}).join('')}</div>
  ${more?`<button class="fs-browse fs-wmore" data-act="fs-wmore">${(pg+1)*9<ALL.length?'다른 작품 보기':'처음 작품부터 다시 보기'}</button>`:''}</div>`;return}
 if(FS.k==='wait'){ov.innerHTML=`<div class="fs-in fs-c">${fsTop(true)}<div class="fs-load"><span class="fs-big"${fsPh(FS.name)}></span><p><b>${esc(fsJo(dnS(FS.name),'에게','에게'))}</b> 어울릴 배역을 대본 더미에서 찾는 중이에요</p></div></div>`;return}
 if(FS.k==='none'){ov.innerHTML=`<div class="fs-in fs-c">${fsTop(true)}<div class="fs-load"><span class="fs-big"${fsPh(FS.name)}></span><p><b>${esc(fsJo(dnS(FS.name),'이','가'))}</b> 후보로 오른 열린 배역이 지금은 없어요.<br>새 판이 열리면 캐스티가 먼저 챙겨 둘게요.</p>
  <button class="b buy big" data-act="fs-go" data-k="actor">다른 배우 고르기</button><button class="fs-browse" data-act="fs-page">${esc(dnS(FS.name))} 페이지 보기</button></div></div>`;return}}
async function fsSearch(k,q){FS.q=q;if(!q){FS.res=null;fsPaint(k);return}
 try{if(k==='actor'){const L=(await rpc('people_search',{q})||[]).slice(0,12).map(x=>({pid:x.id,name:x.name}));try{await loadNames(L.map(x=>x.name))}catch(e){}FS.res=L}
  else{const r=await rpc('work_search',{q});const ids=new Set(((r&&r.topics)||[]).map(x=>x.id));FS.res=fsHot().filter(t=>ids.has(t.id)).slice(0,27)}}catch(e){FS.res=[]}
 try{track('fs_search',{m:{k,n:(FS.res||[]).length}})}catch(e){}fsPaint(k)}
async function fsActor(pid,name){if(FS.busy)return;FS.busy=true;FS.pid=+pid;FS.name=name;fsPaint('wait');const t0=Date.now();
 try{const rows=(await rpc('fan_roles',{p_pid:+pid,p_lim:5}).catch(()=>null)||[]).filter(x=>!(typeof pend==='function'&&pend().some(p=>+p.rid===+x.rid)));
  const L=await Promise.all(rows.map(x=>rpc('vote_deck',{lim:1,want:x.tid}).then(d=>(d||[]).find(t=>t.id===x.tid)).catch(()=>null)));
  const deck=L.map((t,i)=>{if(!t)return null;const rr=(t.roles||[]).filter(r=>+r.id===+rows[i].rid&&!r.mine);if(!rr.length||!(rr[0].cands||[]).some(c=>+c.id===+rows[i].cid))return null;
   if(!t.poster&&!t.vposter&&typeof c2GenPoster==='function'){const tt=(TOPICS||[]).find(x=>x.id===t.id)||t;t.vposter=t.poster=c2GenPoster(tt)}
   return Object.assign({},t,{roles:rr,_fs:1,_rid:+rows[i].rid,_cid:+rows[i].cid})}).filter(Boolean);
  try{track('fs_actor',{m:{pid:+pid,n:deck.length}})}catch(e){}
  const wait=Math.max(0,1400-(Date.now()-t0));await new Promise(o=>setTimeout(o,wait));
  if(!deck.length){fsPaint('none');return}
  try{await loadNames(deck.flatMap(t=>t.roles.flatMap(r=>[...(r.orig?[r.orig]:[]),...(r.cands||[]).map(c=>c.name)])))}catch(e){}
  if(!FS.on)FS.keep={deck:DECK,di:DI,dr:DR};FS.on=true;FS.n=deck.length;DECK=deck;DI=0;DR=0;if(typeof HC!=='undefined'){HC.key='';HC.voted=false;HC.confirm=false}
  fsClose();document.body.classList.add('fs-play');fsHud();fsToDeck();setTimeout(()=>{try{if(DECKV)renderDeck()}catch(e){}},60)}
 finally{FS.busy=false}}
function fsHud(){let h=document.getElementById('fsHud');if(!FS.on){if(h)h.remove();document.body.classList.remove('fs-play');return}
 if(!h){h=document.createElement('div');h.id='fsHud';document.body.appendChild(h)}
 const i=Math.min(DI+1,FS.n);h.innerHTML=`<span class="fs-me" data-act="fs-hud"><span class="fs-mp"${fsPh(FS.name)}></span>내 배우 <b>${esc(dnS(FS.name))}</b></span><span class="fs-cnt">${i} / ${FS.n}</span><button data-act="fs-end" aria-label="배우로 고르기 끝내기">✕</button>`}
function fsEnd(restore){if(!FS.on)return;fqNow('names');FS.on=false;fsHud();const k=FS.keep;FS.keep=null;
 if(restore!==false){if(k&&k.deck&&k.deck.length){DECK=k.deck;DI=k.di;DR=k.dr}else{DECK=[];DI=0;DR=0;try{loadDeck()}catch(e){}}}
 if(typeof HC!=='undefined')HC.key='';try{if(DECKV)renderDeck()}catch(e){}}
function fsDone(box){const nm=dnS(FS.name);try{track('fs_done',{m:{pid:FS.pid,n:FS.n}})}catch(e){}
 box.innerHTML=`<div class="fs-done"><span class="fs-big"${fsPh(FS.name)}></span><small>오늘 분량 끝</small><h2>${esc(fsJo(nm,'이','가'))} 설 자리,<br>${FS.n}곳을 둘러봤어요</h2>
 <p>고른 배역이 실제로 발표되면, 먼저 알아본 팬으로 기록돼요.</p>
 <button class="b buy big" data-act="fs-more">다른 배우로도 해 볼래요</button><button class="fs-browse" data-act="fs-back">오늘의 배역 계속 보기</button></div>`}
/* 덱 이음: 배우로 시작한 동안은 판마다 배역 하나만, 다 돌면 끝 화면 */
(function(){
 const nr=nextRole;nextRole=function(){if(FS.on){if(typeof cardLeave==='function')cardLeave();DI++;DR=0;renderDeck();return}return nr.apply(this,arguments)};
 const nt=nextTopic;nextTopic=function(){if(FS.on){if(typeof cardLeave==='function')cardLeave();DI++;DR=0;renderDeck();return}return nt.apply(this,arguments)};
 const rd=renderDeck;renderDeck=function(){if(FS.on){const box=$('#deck');if(box&&DECKV){const t=curTopic();if(t&&t._fs&&t._rid){const k=t.roles.findIndex(r=>+r.id===t._rid);if(k>=0){t.roles=[t.roles[k]];DR=0}}
   if(!t){fsHud();fsDone(box);return}}}const r=rd.apply(this,arguments);if(FS.on)fsHud();return r};
 const hc=hcCands;hcCands=function(r){const a=hc.apply(this,arguments);if(!FS.on||!r)return a;const t=curTopic();if(!t||!t._fs||+r.id!==t._rid)return a;
  if(a.some(c=>+c.id===t._cid))return a;const me=(r.cands||[]).find(c=>+c.id===t._cid);if(!me)return a;const b=a.slice();let j=-1;for(let i=b.length-1;i>=0;i--){if(!b[i].keep){j=i;break}}if(j<0)b.push(me);else b[j]=me;return b};
 const rc=renderDeckC;renderDeckC=function(box,t,r){if(FS.on&&t&&t._fs&&r&&typeof HC!=='undefined'){const key=t.id+'|'+r.id;if(HC.key!==key){const picked=r.mine||((typeof pend==='function'&&pend().find(p=>p.rid===r.id))||{}).cid;
   if(!picked){const i=hcCands(r).findIndex(c=>+c.id===t._cid);if(i>=0){HC.key=key;HC.sel=i;HC.confirm=false;HC.voted=false}}}}return rc.apply(this,arguments)};
 if(typeof kqStart==='function'){const kq=kqStart;kqStart=function(){if(FS.on)return false;return kq.apply(this,arguments)}}
})();
document.addEventListener('submit',e=>{const f=e.target.closest('#fstart .fs-q');if(!f)return;e.preventDefault();const q=(f.q.value||'').trim();fsSearch(f.dataset.k,q);const i=f.q;if(i)i.blur()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="fs-"]');if(!b)return;const a=b.dataset.act;
 if(a==='fs-wmore'){e.preventDefault();const ALLn=b.textContent.indexOf('처음')>=0;FS.wp=ALLn?0:(FS.wp||0)+1;try{track('fs_wmore',{m:{p:FS.wp}})}catch(x){}fsPaint('work');const ov=document.getElementById('fstart');if(ov){const i=ov.querySelector('.fs-in');if(i)i.scrollTop=0;ov.scrollTop=0}return}
 if(a==='fs-x'){e.preventDefault();fsClose();if(!FS.on)fsToDeck();try{track('fs_skip',{m:{k:FS.k}})}catch(x){}return}
 if(a==='fs-go'){e.preventDefault();FS.q='';FS.res=null;fsPaint(b.dataset.k);if(b.dataset.k!=='home')setTimeout(()=>{const i=document.querySelector('#fstart .fs-q input');if(i&&matchMedia('(hover:hover)').matches)i.focus()},50);return}
 if(a==='fs-actor'){e.preventDefault();fsActor(+b.dataset.pid,b.dataset.n);return}
 if(a==='fs-work'){e.preventDefault();const id=b.dataset.id;fsClose();if(FS.on)fsEnd(false);try{track('fs_work',{t:id})}catch(x){}if(typeof goDeck==='function')goDeck(id,null,null,'fstart');else hashGo(id);return}
 if(a==='fs-page'){e.preventDefault();const n=FS.name;fsClose();hashGo('a/'+encodeURIComponent(n));return}
 if(a==='fs-end'){e.preventDefault();fsEnd();return}
 if(a==='fs-more'){e.preventDefault();fsEnd();fsOpen('actor');return}
 if(a==='fs-back'){e.preventDefault();fsEnd();return}
 if(a==='fs-start'){e.preventDefault();const n=b.dataset.n,p=+b.dataset.pid;try{dSheetClose()}catch(x){}fsOpen('actor');if(p&&n)fsActor(p,n);return}});
/* 덱 밖으로 나가면(다른 탭) 배우로 시작을 끝내고 평소 덱으로 */
addEventListener('hashchange',()=>{if(FS.on&&location.hash&&location.hash!=='#cast')fsEnd()});
/* 로그인 전 첫 화면의 "분석 없이 둘러보기"는 두 갈래 시작으로 */
document.addEventListener('click',e=>{const b=e.target.closest('#onb .oh-guest');if(!b||(typeof USER!=='undefined'&&USER))return;e.preventDefault();e.stopPropagation();try{closeOnb(true)}catch(x){}fsOpen('home')},true);
/* 배우 페이지 "물망 중" 시트 맨 위에 이 배우로 하나씩 고르기 */
document.addEventListener('click',e=>{const b=e.target.closest('.pg.actor .as-go[data-go="races"]');if(!b)return;setTimeout(()=>{const s=document.querySelector('#dSheet .dsh-b');if(!s||s.querySelector('.fs-sheetgo')||!PAGE||!PAGE.pid||!(PAGE.open||[]).length)return;
 s.insertAdjacentHTML('afterbegin',`<button class="b buy big fs-sheetgo" data-act="fs-start" data-pid="${+PAGE.pid}" data-n="${esc(PAGE.name||'')}">${esc(fsJo(dnS(PAGE.name||''),'으로','로'))} 한 배역씩 캐스팅하기</button>`)},0)});
/* 주소 #start로 두 갈래 시작 열기 */
(function(){const go=()=>{if(location.hash==='#start'){try{hashGo('cast')}catch(e){}setTimeout(()=>fsOpen('home'),80)}};addEventListener('hashchange',go);if(document.readyState==='complete')setTimeout(go,600);else addEventListener('load',()=>setTimeout(go,600))})();
