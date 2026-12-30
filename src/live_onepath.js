/* ===== 12/20 David 결정: 첫 리포트까지 한 길 (시안 18, 캔버스 "캐스트버스 화면 개편 시안" 18번 묶음) =====
   1) 처음 온 게스트(첫 화면 fstOpen을 본 기기)는 첫 리포트가 나올 때까지 길이 하나: 하나 고르기, 배역 카드 6표, 표마다 결과 시트, 리포트 4장, 모두 열림
   2) 그동안 다른 버튼(아래 탭, 위 칸 VS 촉 리그, 판 이름, 원작 칩, 배우 페이지 보기, 결과 시트의 다른 배역, 이 판 이야기, 공유, 자동 링크, 뒤로 칩)은
      모양 그대로 보이고 눌리지만 이동하지 않고 안내 한 줄만(opToast). 되는 것: 후보 카드, 다른 배우 찾기(12/25), 캐스팅 버튼, 이 배역 건너뛰기, 다음 판, 리포트, 약관
   3) 리포트 전에는 덱 위 판 링 줄과 VS, 마감 배너를 숨김(12/20 David). 쉬어 가기 VS, 촉과 중간 저장 권유는 없앰
   4) 리포트가 나오면 이 기기에 열림 기록(dc_unlocked), 다시 잠기지 않음. 로그인한 사람도 처음이면 같은 길, 이미 쓰던 회원은 잠기지 않음(12/25 live_fsame.js)
   5) 리포트 끝 "이제 어디로" 네 갈래를 모두 열림 화면 한 장으로(다음 한 걸음 4칸, 저장 칸 한 번, 캐스팅 계속하기)
   6) 로그인, 저장은 두 곳에서만 물음(모두 열림 화면, 나 탭). 촉 첫 적중, 리그 완성, 리포트 뒤, 표 10개, 화제 판 끝, 7일 뒤 돌아옴 권유는 없앰
   7) 리포트 장마다 버튼까지 한 화면(dnsFit: 넘치면 가운데 내용만 줄임)
   되돌리기 OP_ON=false */
const OP_ON=true;
function opLocked(){if(!OP_ON)return false;try{if(localStorage.getItem('dc_unlocked'))return false;if(!localStorage.getItem('dc_lock'))return false}catch(e){return false}
 /* 12/25 David: 로그인한 사람도 처음이면 같은 길(live_fsame.js). 이미 쓰던 회원과 확인 전에는 잠그지 않음 */if(typeof USER!=='undefined'&&USER&&!USER.is_anonymous)return faNew();return true}
function opUnlock(why){try{if(localStorage.getItem('dc_unlocked'))return;localStorage.setItem('dc_unlocked','1');localStorage.removeItem('dc_lock')}catch(e){}
 document.body.classList.remove('op-lock');track&&track('op_unlock',{m:{why:why||''}})}
function opSync(){/* 이미 쓰던 회원은 잠기지 않음: 남은 잠금 기록도 지움(12/21, 12/25) */try{if(typeof USER!=='undefined'&&USER&&!USER.is_anonymous&&(!FA_ON||faSt()==='old')&&localStorage.getItem('dc_lock'))opUnlock('account')}catch(e){}
 const L=opLocked();document.body.classList.toggle('op-lock',L);return L}
if(OP_ON){
 /* 첫 화면을 여는 순간 잠금 시작 */
 if(typeof fstOpen==='function'){const fo=fstOpen;fstOpen=async function(){try{if(!localStorage.getItem('dc_unlocked'))localStorage.setItem('dc_lock','1')}catch(e){}opSync();return fo.apply(this,arguments)}}
 setInterval(()=>{if(document.hidden)return;opSync();
  /* 리포트가 화면에 나오면 열림 */
  try{if(document.querySelector('#dna .dns-c.on')&&typeof DNA!=='undefined'&&DNA.mode==='votes')opUnlock('report')}catch(e){}},600);
 /* 잠긴 채 새로 고침하면 고르던 길을 이어 감(12/21): 입구가 떠 있으면 지날 때까지 기다리고, 로그인 세션이 있으면 확인할 때까지 기다림 */
 {const t0=Date.now(),iv=setInterval(()=>{const el=Date.now()-t0;if(document.hidden||document.querySelector('#gate,#shLand'))return;
  if(el<30000&&opTokWait())return;if(el<4000&&!(typeof DECK!=='undefined'&&DECK.length))return;
  clearInterval(iv);opResume()},200)}
 /* 잠긴 동안에는 화제 판 덮개를 열지 않고 고르던 길로(덮개 안 버튼은 잠금에 막힘) */
 if(typeof hotOpen==='function'){const h0=hotOpen;hotOpen=function(){if(opLocked()){opResume();return}return h0.apply(this,arguments)}}
 /* 쉬어 가기와 중간 저장 권유 없앰 */
 try{FST.br={vs:1,pm:1};fstBreak=function(){}}catch(e){}
 try{svMoment=function(){}}catch(e){}
 try{const ga=gaAsk;gaAsk=function(k){if(k!=='open')return;return ga.apply(this,arguments)}}catch(e){}
}
/* 고르던 길 이어 가기(12/21): 표가 없으면 최애 고르기, 있으면 남겨 둔 길(dc_fst)의 덱, 6표가 찼으면 리포트로. 공유 주소로 연 화면은 그대로 둠 */
function opTokWait(){return faWait()||typeof enHasTok==='function'&&enHasTok()&&!(typeof USER!=='undefined'&&USER)}
function opResume(){if(!opSync()||opTokWait()||typeof FST==='undefined'||FST.on||FST.busy||document.querySelector('#gate,#fstov,#dna,#shLand'))return;
 if(typeof enAtHome==='function'&&!enAtHome())return;
 const n=fstVotes();if(!n){fstOpen();return}
 if(n>=FST_N){FST.on=true;document.body.classList.add('fst-play');fstHud();dn9Check();return}
 fstGo(fstSaved()||{k:'h'},true)}
/* 안내 한 줄 */
function opLeft(){try{return Math.max(0,FST_N-fstVotes())}catch(e){return 0}}
function opToast(nm){let t=document.getElementById('opToast');if(!t){t=document.createElement('div');t.id='opToast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.appendChild(t)}
 const left=opLeft(),n=String(nm||'').replace(/\s+/g,' ').trim();
 t.innerHTML=`<span class="op-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span><span class="op-tx"><b>${n&&n.length<=14?esc(n)+', ':''}첫 리포트가 나오면 열려요</b><small>${left?'지금은 이 배역부터 골라 볼까요?':'리포트를 준비하고 있어요'}</small></span>`;
 t.classList.remove('on');void t.offsetWidth;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2800)}
const OP_OK='.card[data-hc],[data-act="hc-add"],.ld2-b,[data-act="ld4-o"],[data-act="ld4-more"],[data-act="hc-go"],[data-act="ld-more"],[data-act="dk-skip"],[data-act="dk-nexttopic"],[data-act="d4-pick"],[data-act="peek-x"],[data-act="pk2"],[data-act="tnx"],a[href$=".html"],[data-act="cvreset"],[data-act="dk-retry"],[data-act^="fst-"]';
/* #cvHap: 아이폰 손끝 진동용 숨은 버튼(live_ui2.js). 빠져 있어 아이폰에서 카드를 누를 때마다 잠금 안내가 떴음(12/25) */
const OP_ROOT='#dtM,#cvHap,#nickModal,#loginModal,#shLand,#shSheet,#fstov,#fbSh,#dna,#gate,#gaSheet,#svSh,#opToast,#bootCv,.ga-ask';
window.addEventListener('click',e=>{if(!opLocked())return;if(e.target.closest(OP_ROOT))return;
 const el=e.target.closest('a,button,[data-act],[role="button"],input,select');if(!el)return;if(el.id==='dkPeek'||el.matches(OP_OK))return;
 e.preventDefault();e.stopImmediatePropagation();
 /* 공유 주소 등 덱 밖에 있을 때 캐스팅 탭은 고르던 길로 돌아가는 문(12/21) */
 if(typeof enAtHome==='function'&&!enAtHome()&&el.closest('.tabbar a[href="#"],.tabbar a[href="#cast"]')){hashGo('cast');setTimeout(()=>{if(FST.on)fsToDeck();else opResume()},250);return}
 const nm=(el.getAttribute('aria-label')||el.textContent||'').trim().split('\n')[0];opToast(nm.length>14?'':nm);
 try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}track&&track('op_lock_tap',{m:{a:el.getAttribute('data-act')||el.tagName,h:(location.hash||'').slice(0,20)}})},true);
/* 리포트 장마다 버튼까지 한 화면에 꽉 차게(12/22 David: 기기마다 빈 공간 없이). 넘치면 가운데 내용을 줄이고,
   남으면 최대 DNS_UP배까지 키운 뒤 그래도 남는 높이는 칸 사이에 고르게 나눔. 장이 몇 개든, 장 안에 무엇이 있든 같은 규칙.
   장 안의 한 칸이 스스로 늘어나면(flex:1, 예 성향 지도) 남는 높이가 없으므로 그대로 둠 */
const DNS_UP=1.25;
function dnsFit(){const c=document.querySelector('#dna:not(.f6h) .dns-c.on');if(!c)return;if(!c.classList.contains('fit1'))c.classList.add('fit1');
 const nav=c.querySelector(':scope>.dns-nav'),kids=[...c.children].filter(x=>!x.matches('.dns-bar,.dns-k,.dns-nav,.dns-mk'));
 kids.forEach(k=>{k.style.zoom='';k.style.marginTop=''});
 /* 배율을 건 칸의 좌표는 브라우저마다 달라서, 배율 없는 빈 표시를 버튼 바로 앞에 두고 그 자리를 잼 */
 let mk=c.querySelector(':scope>.dns-mk');if(nav&&!mk){mk=document.createElement('i');mk.className='dns-mk';c.insertBefore(mk,nav)}
 const see=kids.filter(k=>k.getBoundingClientRect().height>0);if(!see.length)return;
 const over=()=>c.scrollHeight-c.clientHeight,set=f=>kids.forEach(k=>k.style.zoom=String(f)),
  slack=()=>nav?nav.getBoundingClientRect().top-mk.getBoundingClientRect().top:0;
 const o0=over(),s0=slack();if(o0<=1&&s0<24)return;
 /* 버튼에 닿지 않는 가장 큰 배율을 반씩 좁혀 찾음(줄 바꿈이 달라져 비율로 바로 계산할 수 없음) */
 let lo=o0>1?.6:1,hi=o0>1?1:DNS_UP;set(hi);
 if(over()<=1&&slack()>=0)lo=hi;else for(let i=0;i<6;i++){const f=Math.round((lo+hi)*500)/1000;set(f);if(over()<=1&&slack()>=0)lo=f;else hi=f}
 set(lo);if(over()>1)return;
 const s=slack()-8;if(s<16)return;const gap=Math.min(s/(see.length+1),64);
 see.forEach(k=>{const m=parseFloat(getComputedStyle(k).marginTop)||0;k.style.marginTop=(m+gap/lo)+'px'});
 if(over()>1)see.forEach(k=>k.style.marginTop='')}
if(OP_ON){try{document.fonts.ready.then(()=>dnsFit())}catch(e){}
 new MutationObserver(()=>{const c=document.querySelector('#dna .dns-c.on');if(c&&!c.classList.contains('fit1'))dnsFit();clearTimeout(dnsFit._t);dnsFit._t=setTimeout(dnsFit,60)}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});addEventListener('resize',()=>setTimeout(dnsFit,80))}
/* 모두 열림 화면 (시안 18-5) */
if(OP_ON&&typeof fstAnchor==='function'){fstAnchor=function(){opUnlock('anchor');const ov=fstEl();const B=fstBest();const nm=B.actor?(typeof dnS==='function'?dnS(B.actor):B.actor):'';
 const wImg=B.work?(FST.post[B.work.tid]||((TOPICS||[]).find(t=>t.id===B.work.tid)||{}).poster||''):'';
 const T=[];if(nm)T.push(`<button class="op-t" data-act="fst-go" data-k="a" data-v="${esc(B.actor)}"><span class="op-ph"${fstBg(IMG['p:'+B.actor]||'')}></span><span class="op-tb"><small>결이 가장 맞는 배우</small><b>${esc(nm)}</b></span></button>`);
 if(B.work)T.push(`<button class="op-t" data-act="fst-go" data-k="w" data-v="${esc(B.work.tid)}"><span class="op-ph po"${fstBg(wImg||'')}></span><span class="op-tb"><small>${B.work.n>1?'가장 많이 고른 작품':'처음 캐스팅한 작품'}</small><b>《${esc(B.work.title)}》</b></span></button>`);
 T.push(`<button class="op-t op-ic2" data-act="op-go" data-v="vs"><span class="op-ph vs"><i>VS</i></span><span class="op-tb"><small>VS 한판</small><b>둘 중 한 명만</b></span></button>`);
 T.push(`<button class="op-t op-ic2" data-act="op-go" data-v="pm"><span class="op-ph pm"><i>촉</i></span><span class="op-tb"><small>촉</small><b>결과를 먼저 맞혀요</b></span></button>`);
 if(T.length<4)T.push(`<button class="op-t op-ic2" data-act="op-go" data-v="league"><span class="op-ph lg"><i>★</i></span><span class="op-tb"><small>리그</small><b>배우 5명으로 내 팀</b></span></button>`);
 const saved=(typeof BUD_SAVED!=='undefined'&&BUD_SAVED===true)||(typeof USER!=='undefined'&&USER&&!USER.is_anonymous);
 ov.innerHTML=`<div class="fs-in op-open"><div class="op-top"><span class="ds-chip on op-chip">모두 열림</span><small>아카이브, 이야기, VS, 촉, 리그</small></div>
  <h1 class="op-h">리포트 완성!<br>이제 모든 메뉴가 열렸어요</h1><p class="op-s">리포트로 고른 다음 한 걸음이에요. 어디로 가도 괜찮아요</p>
  <div class="op-g">${T.slice(0,4).join('')}</div>
  ${saved?'':`<div class="op-save" id="opSave"><b>기록을 계정에 담아 둘까요?</b><p>지금은 이 기기에만 있어요. 게스트 계정, 구글, 카카오${AIMENU_ON?', 내 AI':''} 중 편한 걸로</p><div><button class="ds-btn sec sm" data-act="op-save">계정 받기</button><button class="ds-link" data-act="op-later">나중에</button></div></div>`}
  <div class="op-row"><button class="ds-btn round sec" data-act="op-go" data-v="explore" aria-label="아카이브로"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M15 9l-2 4-4 2 2-4z"/></svg></button><button class="ds-btn wide" data-act="fst-go" data-k="d">캐스팅 계속하기</button></div></div>`;
 track('fst_anchor_view',{m:{a:!!nm,w:!!B.work,open:1}})};
 document.addEventListener('click',e=>{const b=e.target.closest('#fstov [data-act^="op-"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const a=b.dataset.act;
  if(a==='op-later'){const s=document.getElementById('opSave');if(s)s.remove();track('op_save',{m:{k:'later'}});return}
  if(a==='op-save'){track('op_save',{m:{k:'open'}});try{gaAccount('open')}catch(x){}return}
  if(a==='op-go'){const v=b.dataset.v;track('fst_anchor',{m:{k:v}});fstClose();try{FS.on&&fsEnd(false)}catch(x){}hashGo(v);return}},true)}
