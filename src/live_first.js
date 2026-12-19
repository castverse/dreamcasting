/* ===== 12/18 David: 첫 세션 동선 (368, 프로젝트 문서 first-session-flow-2026-12-18.md, 시안 "캐스트버스 최애 고르기 화면 시안" B안, R3) =====
   1) 처음 온 게스트(공유 주소 아님)의 시작 화면은 "누구부터 캐스팅해 볼까요?": 배우 2, 작품 2, 배역 2 사진 카드(pick3_suggest)와 돋보기 검색, "아무거나"(화제 판)
   2) 카드를 누르면 first_deck(입구 종류, 키)로 경로 판 + 탐색 판 2개(4번째, 7번째) 덱. 판마다 후보 4명은 서버가 축을 돌아가며 양 끝 둘씩 고른 대비 묶음
   3) 위 진행 막대 "리포트까지 N / 6"(이 기기의 배역 표 dc_vlog). 6표가 모이면 팝업 없이 바로 분석 연출과 리포트(live_dna9.js DNA9_N)
   4) 리포트 끝은 "이제 어디로 갈까요?" 네 갈래(결이 가장 맞는 배우 페이지, 가장 많이 고른 작품, 내 유형의 배역 지도, 내 취향 덱 계속), 도착 뒤 저장 권유 한 번(gaAsk)
   5) 프로필(여섯 축 평균과 근거 수, 입구 종류)은 first_prof_put으로 방문 번호마다 저장(데이터 세트 mart.first_profile)
   되돌리기 FIRST_ON=false */
const FIRST_ON=true,FST_N=6;
const FST={post:{},on:false,kind:'',key:'',name:'',rec:{},q:'',res:null,busy:false,done:[]};
function fstSeen(){try{return !!localStorage.getItem('dc_first_seen')}catch(e){return true}}
function fstVotes(){try{return (typeof dn9Log==='function'?dn9Log():[]).length}catch(e){return 0}}
function fstEl(){let ov=document.getElementById('fstov');if(!ov){ov=document.createElement('div');ov.id='fstov';ov.className='fs-ov fst-ov no-xl';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','누구부터 캐스팅해 볼까요');document.body.appendChild(ov)}document.documentElement.classList.add('fs-lock');return ov}
function fstClose(){const ov=document.getElementById('fstov');if(ov)ov.remove();document.documentElement.classList.remove('fs-lock')}
const fstBg=u=>u?` style="background-image:url('${esc(u)}')"`:'';
function fstBar(n){const v=Math.min(n,FST_N);return `<div class="fst-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${FST_N}" aria-valuenow="${v}" aria-label="리포트까지 ${v} / ${FST_N}"><span><i style="width:${Math.max(4,v/FST_N*100)}%"></i></span><b>리포트까지 ${v} / ${FST_N}</b></div>`}
async function fstRec(kind){if(FST.rec[kind])return FST.rec[kind];let L=[];try{L=(kind==='actor'?await rpc('first_actors',{p_lim:8}):await rpc('pick3_suggest',{p_kind:kind,p_lim:kind==='work'?12:6}))||[]}catch(e){}
 if(kind==='actor'){try{await loadNames(L.map(x=>x.name))}catch(e){}L=L.filter(x=>x.img||IMG['p:'+x.name])}
 if(kind==='work')L=L.filter(x=>x.tid);if(kind==='role')L=L.filter(x=>x.rid&&x.tid);
 FST.rec[kind]=L.slice(0,2);return FST.rec[kind]}
function fstCard(kind,x){let img='',nm='',sub='',d='';
 if(kind==='actor'){img=x.img||IMG['p:'+x.name]||'';nm=typeof dnS==='function'?dnS(x.name):x.name;sub=x.chip||'';d=`data-act="fst-pick" data-k="a" data-key="${+x.pid}" data-n="${esc(x.name)}"`}
 else if(kind==='work'){img=x.img||'';nm=x.title;sub=x.chip||'';d=`data-act="fst-pick" data-k="w" data-key="${esc(x.tid||'')}" data-n="${esc(x.title)}"`}
 else{img=x.img||'';nm=(typeof chS==='function'?chS(x.ch):x.ch)+' 역';sub='《'+x.title+'》';d=`data-act="fst-pick" data-k="r" data-key="${esc(x.rt||'')}" data-rid="${+x.rid}" data-tid="${esc(x.tid||'')}" data-n="${esc(nm)}"`}
 return `<button class="fst-c" ${d} aria-label="${esc(nm)}로 시작"><span class="fst-ph"${fstBg(img)}></span><span class="fst-bd"><b>${esc(nm)}</b>${sub?`<small class="${esc(x.cc||'')}">${esc(sub)}</small>`:''}</span></button>`}
function fstPaint(){const ov=fstEl();const row=(k,lab)=>{const L=FST.rec[k];return `<div class="fst-row"><span class="fst-lb">${lab}</span><div class="fst-g">${L?L.map(x=>fstCard(k,x)).join(''):'<span class="fst-wait"></span><span class="fst-wait"></span>'}</div></div>`};
 ov.innerHTML=`<div class="fs-in fst-in">${fstBar(fstVotes())}
 <div class="fst-h"><h1>누구부터 캐스팅해 볼까요?</h1><button class="fst-sb" data-act="fst-search" aria-label="배우, 작품, 배역 찾기"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></button></div>
 ${FST.q!==null&&FST.sOpen?`<form class="fst-q" role="search"><input type="search" name="q" placeholder="배우, 작품, 배역 찾기" enterkeyhint="search" autocomplete="off" value="${esc(FST.q||'')}" aria-label="배우, 작품, 배역 찾기"></form>`:''}
 ${FST.res?`<div class="fst-res">${FST.res.length?FST.res.map(x=>fstCard(x._k,x)).join(''):'<p class="fs-wait">찾는 게 없어요. 다른 표기로도 찾아 보세요</p>'}</div>`:row('actor','배우')+row('work','작품')+row('role','배역')}
 <button class="fst-any" data-act="fst-any">잘 모르겠어요, 아무거나 보여 주세요 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>`;
 if(FST.sOpen){const i=ov.querySelector('.fst-q input');if(i&&document.activeElement!==i)setTimeout(()=>i.focus(),30)}}
async function fstOpen(){if(!FIRST_ON)return false;try{localStorage.setItem('dc_first_seen','1')}catch(e){}FST.res=null;FST.q='';FST.sOpen=false;fstPaint();track('fst_open',{});
 await Promise.all(['actor','work','role'].map(fstRec));if(document.getElementById('fstov')&&!FST.res)fstPaint()}
async function fstSearch(q){FST.q=q;if(!q){FST.res=null;fstPaint();return}
 const [a,w,r]=await Promise.all([rpc('people_search',{q}).catch(()=>[]),rpc('pick3_work_search',{q}).catch(()=>[]),rpc('pick3_role_search',{q}).catch(()=>[])]);
 const A=(a||[]).slice(0,8).map(x=>({pid:x.id,name:x.name,_k:'actor'}));try{await loadNames(A.map(x=>x.name))}catch(e){}
 FST.res=[...A.filter(x=>IMG['p:'+x.name]).slice(0,4),...(w||[]).slice(0,3).map(x=>({...x,_k:'work'})),...(r||[]).slice(0,3).map(x=>({...x,_k:'role'}))];
 track('fst_search',{m:{n:FST.res.length}});fstPaint()}
/* 덱 만들기: first_deck 줄마다 그 판을 받아 배역 하나와 후보 4명만 남김 */
async function fstDeck(kind,key,first){const done=(typeof dn9Log==='function'?dn9Log().map(x=>+x.r):[]).concat(FST.done);
 let rows=[];try{rows=await rpc('first_deck',{p_kind:kind,p_key:key?String(key):null,p_done:done,p_prof:null,p_lim:8})||[]}catch(e){rows=[]}
 if(first&&first.rid)rows=[{tid:first.tid,rid:first.rid,why:'p',cands:null}].concat(rows.filter(x=>+x.rid!==+first.rid));
 const L=await Promise.all(rows.map(x=>rpc('vote_deck',{lim:1,want:x.tid}).then(d=>(d||[]).find(t=>t.id===x.tid)).catch(()=>null)));
 const deck=L.map((t,i)=>{const x=rows[i];if(!t)return null;const rr=(t.roles||[]).filter(r=>+r.id===+x.rid&&!r.mine).map(r=>{if(!x.cands||!x.cands.length)return r;
   const by=new Map((r.cands||[]).map(c=>[+c.id,c]));const C=x.cands.map(id=>by.get(+id)).filter(Boolean);return C.length>=2?Object.assign({},r,{cands:C,_fst:1}):r});
  if(!rr.length)return null;if(!t.poster&&!t.vposter&&typeof c2GenPoster==='function'){const tt=(TOPICS||[]).find(y=>y.id===t.id)||t;t.vposter=t.poster=c2GenPoster(tt)}
  return Object.assign({},t,{roles:rr,_fs:1,_fst:x.why,_rid:+x.rid,_cid:x.why==='a'&&x.cands&&x.cands.length?+x.cands[0]:null})}).filter(Boolean);
 FST.done=FST.done.concat(deck.map(t=>t._rid));deck.forEach(t=>{const u=t.vposter||t.poster;if(u&&typeof u==='string')FST.post[t.id]=u});
 try{await loadNames(deck.flatMap(t=>t.roles.flatMap(r=>[...(r.orig?[r.orig]:[]),...(r.cands||[]).map(c=>c.name)])))}catch(e){}
 return deck}
async function fstStart(b){if(FST.busy)return;FST.busy=true;const k=b.dataset.k,key=b.dataset.key,nm=b.dataset.n||'';
 FST.kind=k;FST.key=key;FST.name=nm;track('fst_pick',{m:{k,key:String(key).slice(0,20)}});
 const ov=fstEl();ov.innerHTML=`<div class="fs-in fs-c"><div class="fs-load"><p>${esc(nm)}${k==='a'?'의 자리':k==='w'?'의 빈자리':' 같은 결 배역'}를 고르는 중이에요</p></div></div>`;
 try{if(k==='a'&&typeof favAdd==='function')favAdd('a',+key,nm);if(k==='w'&&typeof favAdd==='function')favAdd('w',key,nm)}catch(e){}
 const deck=await fstDeck(k,key,k==='r'?{rid:+b.dataset.rid,tid:b.dataset.tid}:null);FST.busy=false;
 if(!deck.length){fstClose();toast('지금 열린 판에서 딱 맞는 자리를 찾지 못했어요. 화제 판으로 시작할게요');fstAny();return}
 if(!FS.on)FS.keep={deck:DECK,di:DI,dr:DR};FS.on=true;FS.seed=false;FS.pid=k==='a'?+key:0;FS.name=k==='a'?nm:'';FS.n=deck.length;
 DECK=deck;DI=0;DR=0;if(typeof HC!=='undefined'){HC.key='';HC.voted=false;HC.confirm=false}FST.on=true;
 try{if(k==='a'&&typeof ancSet==='function')ancSet('a',+key,nm);else if(k==='w'&&typeof ancSet==='function')ancSet('w',key,nm)}catch(e){}
 fstClose();document.body.classList.add('fs-play','fst-play');fstHud();fsToDeck();setTimeout(()=>{try{if(DECKV)renderDeck()}catch(e){}},60)}
function fstAny(){FST.kind='h';fstClose();track('fst_any',{});try{if(typeof hotOpen==='function'){hotOpen();return}}catch(e){}fsToDeck()}
/* 위 진행 막대: 첫 세션 덱에서만 */
function fstHud(){let h=document.getElementById('fstHud');const n=fstVotes();
 if(!FST.on||(n>=FST_N&&!document.getElementById('dna'))){if(h&&!FST.on)h.remove()}
 if(!FST.on){document.body.classList.remove('fst-play');return}
 if(!h){h=document.createElement('div');h.id='fstHud';document.body.appendChild(h)}const html=fstBar(n);if(h.dataset.h!==html){h.dataset.h=html;h.innerHTML=html}}
setInterval(()=>{if(!document.hidden&&FST.on)fstHud()},800);
/* 덱을 다 돌았는데 6표가 안 되면 더 받아 이어 감 */
(function(){if(typeof fsDone!=='function')return;const fd=fsDone;fsDone=function(box){if(FST.on&&fstVotes()<FST_N&&!FST.more){FST.more=true;
  box.innerHTML='<div class="fs-load"><p>다음 판을 고르는 중이에요</p></div>';
  fstDeck(FST.kind==='h'?'h':FST.kind,FST.key,null).then(d=>{FST.more=false;if(!d.length){fd.call(this,box);return}DECK=d;DI=0;DR=0;FS.n=d.length;renderDeck()});return}
 return fd.apply(this,arguments)}})();
(function(){if(typeof fsEnd!=='function')return;const fe=fsEnd;fsEnd=function(){FST.on=false;fstHud();return fe.apply(this,arguments)}})();
/* 시작 화면: 처음 온 게스트는 화제 판 대신 최애 고르기 */
(function(){if(!FIRST_ON||typeof fsOpen!=='function')return;const F=fsOpen;fsOpen=function(step){const s=step||'home';
 if(s==='home'&&document.getElementById('fstov'))return;
 if(s==='home'&&!(typeof USER!=='undefined'&&USER)&&!fstSeen()){fstOpen();return}
 return F.apply(this,arguments)}})();
/* 화제 판이 따로 불려도 최애 고르기 화면이 떠 있으면 열지 않음("아무거나"는 화면을 닫은 뒤 부름) */
(function(){if(!FIRST_ON||typeof hotOpen!=='function')return;const H=hotOpen;hotOpen=function(){if(document.getElementById('fstov'))return;return H.apply(this,arguments)}})();
/* ---- 리포트 끝: 이제 어디로 갈까요 ---- */
function fstBest(){const R=typeof DNA!=='undefined'&&DNA.res,d=typeof DNA!=='undefined'&&DNA.d;if(!R||!d)return {};
 let best=null,bd=1e9;const cnt={},tc={};
 (d.roles||[]).forEach((r,i)=>{const n=DNA.pick['r'+i];if(!n)return;cnt[n]=(cnt[n]||0)+1;tc[r.tid]=tc[r.tid]||{n:0,title:r.title,tid:r.tid};tc[r.tid].n++;
  const c=(r.cands||[]).find(x=>x.name===n);if(!c||!c.ft)return;let s=0;for(let k=0;k<4;k++)s+=Math.pow((+c.ft[k]||0)-(+R.v[k]||0),2);s-=cnt[n]*0.3;if(s<bd){bd=s;best=n}});
 if(!best){best=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]||''}
 const hit=(d.roles||[]).filter((r,i)=>{const c=(r.cands||[]).find(x=>x.name===DNA.pick['r'+i]),me=(r.cands||[]).find(x=>x.name===best);if(!c||!c.ft||!me||!me.ft)return DNA.pick['r'+i]===best;let s=0;for(let k=0;k<4;k++)s+=Math.sign(+c.ft[k]||0)===Math.sign(+me.ft[k]||0)?1:0;return s>=3}).length;
 const w=Object.values(tc).sort((a,b)=>b.n-a.n)[0]||null;return {actor:best,hit,n:(d.roles||[]).length,work:w,code:R.code}}
function fstAnchor(){const ov=fstEl();const B=fstBest();const rep=(typeof RTREP!=='undefined'&&RTREP[B.code])||[];const nm=B.actor?(typeof dnS==='function'?dnS(B.actor):B.actor):'';
 const wImg=B.work?(FST.post[B.work.tid]||((TOPICS||[]).find(t=>t.id===B.work.tid)||{}).poster||''):'';
 ov.innerHTML=`<div class="fs-in fst-in fst-anc"><small class="fst-k">리포트를 다 봤어요</small><h1>이제 어디로 갈까요?</h1><p class="fs-sub">한 곳을 정해 두면 다음에도 거기서 시작해요</p>
 ${nm?`<button class="fst-a" data-act="fst-go" data-k="a" data-v="${esc(B.actor)}"><span class="fst-aph"${fstBg(IMG['p:'+B.actor]||'')}></span><span class="fst-at"><small>결이 가장 맞는 배우</small><b>${esc(nm)}</b><em>${B.hit>=2?`고른 ${B.n}표 중 ${B.hit}표가 이 배우의 연기 결과 같았어요`:'내가 고른 배우 중 내 캐스팅 결과 가장 가까운 배우예요'}</em><i>배우 페이지로 ›</i></span></button>`:''}
 ${B.work?`<button class="fst-a" data-act="fst-go" data-k="w" data-v="${esc(B.work.tid)}"><span class="fst-aph po"${fstBg(wImg||'')}></span><span class="fst-at"><small>가장 많이 고른 작품</small><b>《${esc(B.work.title)}》</b><em>${B.work.n}개 배역을 골랐어요</em><i>작품으로 ›</i></span></button>`:''}
 ${B.code?`<button class="fst-a fst-rt" data-act="fst-go" data-k="r" data-v="${esc(B.code)}"><span class="fst-code">${esc(B.code)}</span><span class="fst-at"><small>내 유형의 배역들</small><b>배역 지도에서 보기</b>${rep.length?`<em>${esc(rep[1]||'')}${rep[1]?' 같은 결':''}</em>`:''}</span></button>`:''}
 <button class="fst-cont" data-act="fst-go" data-k="d"><span><b>내 취향 덱 계속</b><small>고를수록 명함이 정확해져요</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>`;
 track('fst_anchor_view',{m:{a:!!nm,w:!!B.work,r:!!B.code}})}
function fstProfPut(){try{const R=typeof DNA!=='undefined'&&DNA.res;if(!R)return;const sid=typeof SID!=='undefined'?SID:(localStorage.getItem('dcSid')||'');
 const m=[...R.v.map(x=>Math.round(x*100)/100),Math.round((R.orig||0)*100)/100,Math.round((R.star||0)*100)/100],nn=[...(R.an||[0,0,0,0]),R.on||0,R.sn||0];
 rpc('first_prof_put',{p_sid:sid,p_entry:FST.kind||'h',p_prof:{m,nn,code:R.code},p_n:fstVotes()}).catch(()=>{})}catch(e){}}
if(FIRST_ON){
 /* 리포트 마지막 버튼: 캐스팅 계속하기 대신 이제 어디로 갈까요 */
 new MutationObserver(()=>{if(typeof DNA==='undefined'||DNA.mode!=='votes')return;const b=document.querySelector('#dna .dn-fnx');if(b&&b.dataset.act!=='fst-anchor'){b.dataset.act='fst-anchor';b.textContent='이제 어디로 갈까요 ›'}}).observe(document.documentElement,{childList:true,subtree:true});
}
document.addEventListener('submit',e=>{const f=e.target.closest('#fstov .fst-q');if(!f)return;e.preventDefault();const q=(f.q.value||'').trim();fstSearch(q);f.q.blur()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="fst-"]');if(!b)return;const a=b.dataset.act;e.preventDefault();e.stopImmediatePropagation();
 if(a==='fst-search'){FST.sOpen=!FST.sOpen;if(!FST.sOpen){FST.res=null;FST.q=''}fstPaint();return}
 if(a==='fst-pick'){fstStart(b);return}
 if(a==='fst-any'){fstAny();return}
 if(a==='fst-anchor'){fstProfPut();const o=document.getElementById('dna');if(o)o.remove();document.documentElement.classList.remove('dn-on');FS.on&&fsEnd(false);FST.on=false;fstAnchor();return}
 if(a==='fst-go'){const k=b.dataset.k,v=b.dataset.v||'';track('fst_anchor',{m:{k}});fstClose();
  if(k==='a'){hashGo('a/'+encodeURIComponent(v))}
  else if(k==='w'){hashGo(v)}
  else if(k==='r'){hashGo('types');setTimeout(()=>{try{rtOpen(v)}catch(x){}},600)}
  else{try{DECK=[];loadDeck()}catch(x){}hashGo('cast')}
  setTimeout(()=>{if(typeof gaAsk==='function')gaAsk('report','이 리포트와 명함, 저장해 둘까요?','지금은 이 기기에만 있어요. 저장 코드를 받아 두면 다른 기기에서도 이어서 해요')},1800);return}},true);
