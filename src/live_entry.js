/* ===== 12/15 David 승인: 입구와 가입 흐름 두 갈래(시안 캔버스 "제안: 두 갈래") =====
   1) 입구 화면은 로그인이 첫 화면(구글, 카카오, 내 AI). 초대는 링크로만(?invite=코드면 바로 통과), 코드 입력칸 없음
   2) 처음 온 사람만 두 갈래 시작(#fstart). 다시 온 사람(게스트, 회원)은 홈 주소로 들어오면 최애 페이지로(고정 최애, 없으면 최근 최애)
   3) 게스트 체험 표 한도 없음(live_onb.js GUEST_MAX). 덱에 "고른 표 N개, 이 기기에만 있어요" 저장 띠
   4) 로그인 권유는 가치가 생기는 순간에만: 게스트 10번째 표(명함), 리그와 촉처럼 로그인이 필요한 행동을 누를 때(needLogin)
   5) 로그인 시트는 구글, 카카오, 내 AI로 계속(이메일 없이), 나중에. 로그인하고 돌아오면 누르기 전 보던 화면으로
   6) VS 한판은 게스트도 고름(서버에 기록하지 않음, 결과 화면과 다음 판은 그대로)
   되돌리기: ENTRY_ON=false (입구 화면 문구와 GUEST_MAX는 live_gate.js, live_onb.js에서 따로) */
const ENTRY_ON=true,VS_GUEST=true,SAVE_AT=10;
const EN={landed:false};
function enGuest(){return !(typeof USER!=='undefined'&&USER)}
function enSeen(){try{return !!(localStorage.getItem('dc_fs_seen')||localStorage.getItem('dc_seed')||localStorage.getItem('dc_fav')||(typeof pend==='function'&&pend().length))}catch(e){return false}}
/* 처음 한 번만 두 갈래 시작 */
(function(){if(!ENTRY_ON)return;
 if(typeof fsOpen==='function'){const f=fsOpen;fsOpen=function(){try{localStorage.setItem('dc_fs_seen','1')}catch(e){}return f.apply(this,arguments)}}
 if(typeof openOnb==='function'){const f=openOnb;openOnb=function(){if(enGuest()&&enSeen()){try{sessionStorage.setItem('dc_onb_ss','1')}catch(e){}enLand();return}return f.apply(this,arguments)}}})();
/* 돌아온 사람: 최애 페이지로 */
function enLandTarget(){if(typeof favAll!=='function')return null;const a=favAll().filter(x=>x&&x.ref&&(x.k==='a'?x.label:true));if(!a.length)return null;
 a.sort((x,y)=>(y.pinned-x.pinned)||(y.at-x.at));const x=a[0];return {h:x.k==='a'?'a/'+encodeURIComponent(x.label):String(x.ref).replace(/^#/,''),x}}
function enAtHome(){const h=location.hash||'';return !h||h==='#'||h==='#home'||h==='#cast'}
/* 12/21: 첫 리포트 전(잠김)에는 최애 페이지로 보내지 않음(그 화면의 버튼이 모두 잠겨 갇혔음). 고르던 길은 live_onepath.js opResume */
function enLand(){if(!ENTRY_ON||EN.landed)return;if(faWait()){FA.land=true;return}if(faNew())return;if(typeof opLocked==='function'&&opLocked())return;try{if(sessionStorage.getItem('dc_land'))return}catch(e){}if(!enAtHome())return;
 const t=enLandTarget();if(!t)return;EN.landed=true;try{sessionStorage.setItem('dc_land','1')}catch(e){}
 try{if(typeof ancSet==='function')ancSet(t.x.k,t.x.ref,t.x.label)}catch(e){}try{track('entry_land',{m:{k:t.x.k,pin:!!t.x.pinned,g:enGuest()}})}catch(e){}hashGo(t.h)}
/* 로그인하고 돌아오면 누르기 전 보던 화면으로. 없으면 최애 페이지로 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="google"],[data-act="kakao"]');if(!b)return;
 try{localStorage.setItem('dc_ret',JSON.stringify({h:location.hash||'',t:Date.now()}))}catch(x){}},true);
function enHasTok(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)&&localStorage.getItem(k))return true}}catch(e){}return false}
function enRet(n){n=n||0;if(!ENTRY_ON)return;if(enGuest()){if(!enHasTok()){enBoot();return}if(n<16)setTimeout(()=>enRet(n+1),500);else enBoot();return}
 let r=null;try{r=JSON.parse(localStorage.getItem('dc_ret')||'null');localStorage.removeItem('dc_ret')}catch(e){}
 if(r&&Date.now()-r.t<20*60000){try{sessionStorage.setItem('dc_land','1')}catch(e){}if(r.h&&r.h!=='#'&&enAtHome()){hashGo(r.h);try{track('entry_return',{m:{h:r.h.slice(0,20)}})}catch(e){}}return}
 enBoot()}
function enBoot(){if(!ENTRY_ON)return;if(typeof gateOk==='function'&&!gateOk())return;if(document.getElementById('gate'))return;
 if(!enGuest()&&typeof favLoad==='function'){favLoad().then(enLand).catch(()=>{});return}if(enSeen())enLand()}
setTimeout(()=>enRet(0),300);
/* 입구 화면 버튼: 내 AI로 계속, QA 둘러보기 */
document.addEventListener('click',e=>{const b=e.target.closest('#gate [data-act="gt-ai"],#gate [data-act="gt-qa"],#loginModal [data-act="en-ai"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='en-ai'){const m=document.getElementById('loginModal');if(m)m.classList.remove('on');try{track('entry_ai',{m:{from:'sheet'}})}catch(x){}hashGo('agent');return}
 try{localStorage.setItem('dc_gate',a==='gt-ai'?'ai':'qa')}catch(x){}try{track(a==='gt-ai'?'entry_ai':'gate_pass',{m:{from:'gate',qa:a==='gt-qa'?1:0}})}catch(x){}
 if(a==='gt-ai'){const g=document.getElementById('gate');if(g)g.remove();document.documentElement.classList.remove('gt-on');hashGo('agent');return}
 if(typeof gatePass==='function')gatePass()});
/* 로그인 시트: 문구와 세 갈래 */
function enSheetPrep(){const m=document.getElementById('loginModal');if(!m)return;const bx=m.querySelector('.loginbox');if(!bx||bx.dataset.en)return;bx.dataset.en='1';
 const g=bx.querySelector('[data-act="google"]');if(g&&!/계속/.test(g.textContent))g.lastChild.textContent='구글로 계속';
 const close=bx.querySelector('[data-act="loginClose"]');if(AIMENU_ON){const ai=document.createElement('button');ai.className='lg en-ai';ai.dataset.act='en-ai';ai.innerHTML='내 AI로 계속<small>이메일, 이름 없이</small>';
 if(close)bx.insertBefore(ai,close);else bx.appendChild(ai)}if(close)close.textContent='나중에'}
function enSheetText(){const n=typeof pend==='function'?pend().length:0;
 return n?[`고른 ${n}표, 계정에 저장할까요?`,'지금은 이 기기에만 있어요. 저장하면 집계에 들어가고, 실제 캐스팅이 발표되면 먼저 알아본 팬으로 기록돼요.']:['기록을 계정에 저장할까요?','고른 배역과 적중 기록, 명함이 계정에 남아 어느 기기에서든 이어져요.']}
(function(){if(!ENTRY_ON||typeof needLogin!=='function')return;const f=needLogin;needLogin=function(){
 if(enGuest()){enSheetPrep();if(typeof ANC==='undefined'||!ANC.ask){const t=enSheetText(),H=document.getElementById('loginH'),P=document.querySelector('#loginModal .dl');if(H)H.textContent=t[0];if(P)P.textContent=t[1]}}
 const r=f.apply(this,arguments);if(enGuest())setTimeout(()=>{document.querySelectorAll('#loginModal [data-act="kakao"]').forEach(k=>{const t=[...k.childNodes].reverse().find(n=>n.nodeType===3&&n.textContent.trim());if(t)t.textContent='카카오로 계속'})},60);return r}})();
function enAsk(h,p,k){try{if(sessionStorage.getItem('dc_ask_'+k))return}catch(e){}try{sessionStorage.setItem('dc_ask_'+k,'1')}catch(e){}enSheetPrep();
 try{track('entry_ask',{m:{k}})}catch(e){}if(typeof ancAsk==='function')ancAsk(h,p);else needLogin()}
/* 게스트 10번째 표: 명함이 열리는 순간 */
(function(){if(!ENTRY_ON||typeof guestPick!=='function')return;const f=guestPick;guestPick=async function(){const r=await f.apply(this,arguments);
 try{const n=pend().length;if(n===SAVE_AT)setTimeout(()=>enAsk(`${n}표째, 내 캐스팅 명함이 열려요`,'고른 배역으로 읽은 내 캐스팅 결이 명함이 돼요. 계정에 저장하면 명함과 고른 표가 함께 남아요.','card'),1600)}catch(e){}
 try{enBand()}catch(e){}return r}})();
/* 저장 띠: 게스트가 표를 고르면 캐스팅 화면 아래에 */
function enBand(){let el=document.getElementById('enBand');const n=enGuest()&&typeof pend==='function'?pend().length:0;
 const show=ENTRY_ON&&n>0&&enAtHome()&&!document.getElementById('fstart')&&!document.getElementById('gate')&&!document.querySelector('.modal.on');
 if(!show){if(el)el.remove();return}
 if(!el){el=document.createElement('button');el.id='enBand';el.type='button';el.dataset.act='en-save';document.body.appendChild(el)}
 const t=`고른 표 ${n}개, 이 기기에만 있어요<b>저장</b>`;if(el.innerHTML!==t)el.innerHTML=t}
document.addEventListener('click',e=>{const b=e.target.closest('#enBand');if(!b)return;e.preventDefault();try{track('entry_band',{m:{n:pend().length}})}catch(x){}needLogin()});
setInterval(()=>{if(!document.hidden)try{enBand()}catch(e){}},1500);
window.addEventListener('hashchange',()=>{try{enBand()}catch(e){}});
