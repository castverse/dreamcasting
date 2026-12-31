/* ===== 12/19 공통 부품 1단계 (David 승인: 공통 부품 먼저, 그다음 덱과 결과 시트) =====
   1) 누를 때 손끝 반응: 안드로이드 짧은 진동, 아이폰 Safari 17.4+는 숨은 스위치 입력으로 탭틱(진동 API가 없음). localStorage dc_nohap=1이면 끔
   2) 뒤로 칩 #cvBack: hashGo 이동마다 온 곳을 쌓아 두고 왼쪽 위에 '‹ 온 곳 이름'. 탭 첫 화면(캐스팅, VS, 촉, 리그, 탐색, 이야기, 나)으로 가면 비움.
      브라우저 뒤로 가기(가장자리 밀기)도 같은 동작. 시트가 열려 있으면 시트부터 닫음. 이미 배우 섬(.abk)이나 앵커 줄(.anc-back)이 있으면 숨김
   3) 덱 버튼 줄(live_home.js hc-bar v2)의 주 버튼 처리 hc-go
   되돌리기: UI2_ON=false */
const UI2_ON=true;
const UI2={st:[],busy:false,hapAt:0};
const UI2_ROOT=/^(|cast|vs|pm|league|explore|actors|types|mydex|find|talk|me|start)$/;
function ui2Hash(){return decodeURIComponent((location.hash||'').slice(1))}
function ui2Name(h){h=h||'';const R={'':'캐스팅',cast:'캐스팅',vs:'VS 한판',pm:'촉',league:'리그',explore:'아카이브',actors:'배우',types:'배역',talk:'이야기',me:'나',props:'작품 제안',agent:'AI 연결'};
 if(h in R)return R[h];if(/^a\//.test(h))return h.slice(2).replace(/~\d+$/,'').replace(/\s*\(.*$/,'');if(/^pm\//.test(h))return '촉';if(/^cf\//.test(h))return '상상 CF';if(/^hit\//.test(h))return '적중';
 const t=[...document.querySelectorAll('main.wrap h1, .th h1, #page h1')].find(e=>e.offsetParent!==null);const s=t&&t.textContent.trim();return s?(s.length>12?s.slice(0,12)+'…':s):'이전 화면'}
function ui2Save(){try{sessionStorage.setItem('dc_ui2st',JSON.stringify(UI2.st.slice(-20)))}catch(e){}}
try{UI2.st=JSON.parse(sessionStorage.getItem('dc_ui2st')||'[]')||[]}catch(e){UI2.st=[]}
function ui2Paint(){if(!UI2_ON)return;let b=document.getElementById('cvBack');
 if(!b){document.body.insertAdjacentHTML('beforeend','<button id="cvBack" type="button" data-noprs aria-label="뒤로"><i>‹</i><span></span></button>');b=document.getElementById('cvBack')}
 if(UI2.rt)return;/* 12/31: 글자와 보임은 live_root.js rtCrumb 한 곳에서만. 둘이 번갈아 쓰면 1초에 여러 번 다시 그림 */
 const h=ui2Hash(),top=UI2.st[UI2.st.length-1],other=document.querySelector('.abk:not([hidden]),.anc-back'),
  block=document.querySelector('#gate,#onb,#fstov,#dna,#fstBr')||document.body.classList.contains('fst-play');
 const on=!!top&&!UI2_ROOT.test(h)&&!other&&!block;
 document.body.classList.toggle('cvbk',on);if(on){b.querySelector('span').textContent=top.n;b.setAttribute('aria-label',top.n+'(으)로 돌아가기')}}
function ui2Back(){const s=document.getElementById('dSheet');if(s&&s.classList.contains('in')&&typeof dSheetClose==='function'){dSheetClose();return true}
 const top=UI2.st.pop();ui2Save();if(!top){ui2Paint();return false}UI2.busy=true;try{hashGo(top.h)}finally{UI2.busy=false}try{track('ui2_back',{m:{to:top.h.split('/')[0]}})}catch(e){}setTimeout(ui2Paint,60);return true}
if(UI2_ON&&typeof hashGo==='function'){const hg=hashGo;hashGo=function(v){const from=ui2Hash(),to=String(v==null?'':v).replace(/^#/,'');
  if(!UI2.busy&&decodeURIComponent(to)!==from){if(UI2_ROOT.test(decodeURIComponent(to)))UI2.st=[];else{const f0=/^w\//.test(from)&&typeof WK_NAV!=='undefined'&&WK_NAV!=null?decodeURIComponent(String(WK_NAV).replace(/^#/,'')):from;/* 12/22: 작품 시트에서 떠나면 시트가 아니라 그 아래 화면을 쌓음 */UI2.st.push({h:f0,n:ui2Name(f0)});if(UI2.st.length>20)UI2.st.shift()}ui2Save()}
  const r=hg.apply(this,arguments);setTimeout(ui2Paint,80);return r}}
addEventListener('hashchange',()=>setTimeout(ui2Paint,120));
/* 브라우저 뒤로(덫이 화면을 붙잡은 뒤): 쌓인 곳이 있으면 그리로 */
addEventListener('popstate',e=>{if(!UI2_ON||!(e.state&&e.state.cvb))return;setTimeout(()=>{if(UI2.st.length||document.querySelector('#dSheet.in'))ui2Back()},30)});
document.addEventListener('click',e=>{if(e.target.closest('#cvBack')){e.preventDefault();ui2Back()}});
setInterval(()=>{if(!document.hidden)ui2Paint()},1500);setTimeout(()=>ui2Paint(),800);/* 12/22: 함수 이름을 바로 넘기면 live_root.js가 감싸기 전 것이 불려 본문이 38px 올라갔다 내려왔음 */
/* ---- 손끝 반응 ---- */
const UI2_IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function ui2Hap(){let off=false;try{off=localStorage.getItem('dc_nohap')==='1'}catch(e){}if(off)return;const now=Date.now();if(now-UI2.hapAt<70)return;UI2.hapAt=now;
 if(!UI2_IOS){try{navigator.vibrate&&navigator.vibrate(6)}catch(e){}return}
 let l=document.getElementById('cvHap');if(!l){document.body.insertAdjacentHTML('beforeend','<label id="cvHap" aria-hidden="true" style="position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none"><input type="checkbox" switch tabindex="-1"></label>');l=document.getElementById('cvHap')}
 try{l.click()}catch(e){}}
document.addEventListener('click',e=>{if(e.target.closest('#cvHap'))return;const b=e.target.closest('button,.hb,[data-act],a.fs-way,.card');if(b&&!b.disabled)ui2Hap()},true);
/* ---- 덱 주 버튼 ---- */
function hcRo(n){n=String(n||'');const c=n.charCodeAt(n.length-1);if(c<0xAC00||c>0xD7A3)return n+'(으)로';const j=(c-0xAC00)%28;return n+(j===0||j===8?'로':'으로')}
function hcGoLabel(){const b=document.getElementById('hcGo'),r=typeof curRole==='function'?curRole():null;if(!b||!r)return;const cs=hcCands(r),c=cs[HC.sel],w=!c&&HC.sel<0&&!r.mine;b.classList.toggle('ld2-w',w);if(w){b.disabled=true;b.textContent='배우를 눌러 골라 주세요';return}if(!c)return;
 if(r.mine||HC.voted){b.disabled=true;b.innerHTML=HC.voted?'캐스팅 완료':'이미 캐스팅했어요';return}b.disabled=false;
 let nm=c.keep?'원작 그대로':nmTag(c.name)?nmBase(c.name):String(c.name||'');const kr=nm.match(/\(([^)]*[가-힣][^)]*)\)/);nm=(kr?kr[1]:nm.replace(/\s*\(.*$/,'')).trim();b.innerHTML=`<span class="go-t"><b>${esc(nm)}</b>${c.keep?'':esc(hcRo(nm).slice(nm.length))} 캐스팅</span>`}
if(typeof hcUpdate==='function'){const hu=hcUpdate;hcUpdate=function(){const r=hu.apply(this,arguments);try{hcGoLabel()}catch(e){}return r}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="hc-go"]');if(!b)return;e.preventDefault();const r=curRole();if(!r||HC.voted||r.mine||HC.sel<0)return;HC.confirm=true;try{track('hc_go',{m:{sel:HC.sel}})}catch(x){}hcTap(HC.sel)});
