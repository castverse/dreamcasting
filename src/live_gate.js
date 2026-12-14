/* ================= 12/13 David: 초대 코드 입구 =================
   castverse.app 첫 화면은 투표가 아니라 초대 코드 입력. 코드를 확인한 기기만 로그인 전 첫 화면(캐스팅 DNA 분석, 로그인)으로 들어감.
   - 로그인해 있는 사람(브라우저에 Supabase 세션이 있음)은 바로 통과
   - ?invite=코드 로 들어오면 코드를 채워 두고 확인만 누르면 됨(live_c2.js가 dcInvite에 저장)
   - 코드는 여기서 쓰지(소진하지) 않고 확인만. 실제 가입할 때 닉네임 창이 같은 코드로 invite_redeem
   - QA(방문 번호가 qa_로 시작, ?vsfx)는 통과. 서버 invite_status가 초대제를 끄면 입구도 사라짐 */
const GATE={k:'dc_gate',busy:false};
/* 12/13 David: 다른 기기에서 열기(DB 317, Edge Function devopen). AI 앱이 준 castverse.app/#open/<토큰>으로 오면 입구를 통과시키고 같은 계정으로 로그인 */
const DEVOPEN=(()=>{try{const m=/^#open\/([0-9a-f]{48})$/.exec(location.hash||'');if(!m)return null;history.replaceState(null,'',location.pathname+location.search+'#me');try{localStorage.setItem('dc_gate','open')}catch(e){}return m[1]}catch(e){return null}})();
async function devOpenRun(){if(!DEVOPEN)return;try{const r=await fetch(SB_URL+'/functions/v1/devopen',{method:'POST',headers:{'Content-Type':'application/json',apikey:ANON},body:JSON.stringify({token:DEVOPEN,sid:localStorage.getItem('dcSid')||''})});const d=await r.json().catch(()=>({}));if(!r.ok||!d.token_hash){toast(d.error||'링크를 열지 못했어요. AI 앱에 다시 부탁해 주세요');return}
 const v=await sb.auth.verifyOtp({token_hash:d.token_hash,type:'magiclink'});if(v.error){toast('로그인하지 못했어요. AI 앱에 새 링크를 부탁해 주세요');return}track('device_open',{});toast('같은 기록으로 열었어요');setTimeout(()=>location.reload(),600)}catch(e){toast('링크를 열지 못했어요')}}
setTimeout(devOpenRun,50);
/* 화면에 보이면 안 되는 내부 주소(이메일 없는 게스트 + AI 연결 계정에 붙인 로그인용 주소) */
function cvRealMail(m){return m&&!/@device\.castverse\.app$/i.test(m)?m:''}
function cvGuestAcct(){try{return !!(USER&&(USER.is_anonymous||/@device\.castverse\.app$/i.test(USER.email||'')||(typeof PROF!=='undefined'&&PROF&&PROF.member_kind==='agent')))}catch(e){return false}}
function gateOk(){try{if(localStorage.getItem(GATE.k))return true;if((localStorage.getItem('dcSid')||'').startsWith('qa_'))return true;if(/[?&]vsfx=/.test(location.search))return true;
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)&&localStorage.getItem(k))return true}}catch(e){}return false}
function gateOpen(){if(document.getElementById('gate'))return;const code=(()=>{try{return localStorage.getItem('dcInvite')||''}catch(e){return ''}})();
 const g=document.createElement('div');g.id='gate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','gtH');
 g.innerHTML=`<div class="oh-wall" aria-hidden="true" id="gtWall"></div><div class="gt-dim" aria-hidden="true"></div><div class="gt-in">
  <img class="gt-logo" src="brand/icon-512.png" alt="캐스트버스 CASTVERSE" width="132" height="132">
  <h1 id="gtH">캐스트버스는 지금<br>초대로만 열려 있어요</h1>
  <p class="gt-s">내가 고른 배우로 다시 만드는 드라마와 영화. 친구에게 받은 초대 코드를 넣어 주세요</p>
  <form class="gt-f" autocomplete="off"><input id="gtIn" inputmode="latin" maxlength="12" placeholder="초대 코드 8자리" aria-label="초대 코드" value="${esc(code)}" autocapitalize="characters" spellcheck="false"><button class="b buy big" id="gtGo" type="submit">입장하기</button></form>
  <p class="gt-m" id="gtMsg" aria-live="polite"></p>
  <div class="gt-or"><span>이미 계정이 있어요</span></div>
  <div class="gt-acc"><button class="lg g gt-b" data-act="google" data-nokko="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>구글로 로그인</button><button class="lg kko gt-b" data-act="kakao" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4C6.5 4 2 7.4 2 11.6c0 2.7 1.8 5 4.6 6.4l-.9 3.4c-.1.3.3.6.6.4l4-2.6c.6.1 1.1.1 1.7.1 5.5 0 10-3.4 10-7.7S17.5 4 12 4z"/></svg>카카오로 로그인</button></div>
  <p class="gt-n">초대 코드는 먼저 들어온 친구가 나 탭에서 나눠 줄 수 있어요. 소식은 인스타그램 @castverse.app, X @castverse_app</p>
 </div>`;
 document.body.appendChild(g);document.documentElement.classList.add('gt-on');track('gate_view',{m:{pre:!!code}});
 const i=g.querySelector('#gtIn');i.addEventListener('input',()=>{i.value=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'');gateMsg('')});
 g.querySelector('form').addEventListener('submit',e=>{e.preventDefault();gateTry()});
 gateWall();try{kkoCheck().then(on=>{const k=g.querySelector('[data-act="kakao"]');if(on&&k)k.hidden=false})}catch(e){}
 if(code.length>=8)gateTry(true);else setTimeout(()=>{try{i.focus()}catch(e){}},300)}
/* 12/13 David F안: 캐스팅 보드(포스터 카드가 하나씩 떨어져 핀으로 꽂히고 빨간 실이 잇고 마지막에 ? 메모) + 카드 안 사선 컷(포스터 두 장, 넓은 쪽 컬러, 좁은 쪽 흑백).
   한 주기 14초: 꽂히고 3초 멈춤, 한쪽으로 밀렸다 반대쪽으로, 가운데로 돌아와 한 번 왕복한 뒤 사라지고 다음 포스터 짝으로 바뀜. 카드마다 0.9초씩 늦게. 움직임 줄이기면 멈춘 보드. 시안 캔버스 "캐스트버스 입구 배경 애니메이션 시안" F */
const GTB_POS=[[8,12,-6],[38,8,4],[69,14,-3],[15,44,5],[48,40,-5],[76,48,7],[31,73,-2]];
const GTB_LN=[[0,1],[1,2],[3,4],[4,5],[0,3],[4,6]];
function gateWall(n){n=n||0;const w=document.getElementById('gtWall');if(!w||w.children.length)return;let ps=[];
 try{(typeof DECK!=='undefined'?DECK:[]).forEach(d=>ps.push(d.vposter||d.poster));(typeof TOPICS!=='undefined'?TOPICS:[]).forEach(t=>ps.push(t.work&&t.work.poster))}catch(e){}
 ps=[...new Set(ps.filter(u=>typeof u==='string'&&/^https?:/.test(u)))].map(u=>u.replace(/\/w(92|154|185)\//,'/w342/')).slice(0,40);
 if(ps.length<8){if(n<40)setTimeout(()=>gateWall(n+1),400);return}
 const cx=i=>GTB_POS[i][0]+11,cy=i=>GTB_POS[i][1]-.6;let k=0;const nx=()=>ps[(k++)%ps.length];
 const card=(i)=>{const [x,y,r]=GTB_POS[i],d=(i*.9).toFixed(1)+'s';return `<div class="gtb-c" data-i="${i}" style="left:${x}%;top:${y}%;--r:${r}deg;--d:${d};--sw:${(6+i%3*1.3).toFixed(1)}s"><div class="gtb-f"><div class="gtb-in"><span class="gtb-a" style="background-image:url('${esc(nx())}')"></span><span class="gtb-b" style="background-image:url('${esc(nx())}')"></span><i class="gtb-sh"></i><i class="gtb-l"></i></div></div><b class="gtb-pin"></b></div>`};
 w.classList.add('gt-bd');
 w.innerHTML=`<div class="gtb">${GTB_POS.map((_,i)=>card(i)).join('')}<svg class="gtb-s" aria-hidden="true"></svg><div class="gtb-c gtb-q" style="left:64%;top:76%;--r:4deg;--d:6.4s">?</div></div>`;
 /* 한 주기가 끝날 때마다 그 카드의 포스터 짝을 다음 것으로 */
 w.querySelectorAll('.gtb-c[data-i]').forEach(c=>c.addEventListener('animationiteration',()=>{const a=c.querySelector('.gtb-a'),b=c.querySelector('.gtb-b');if(a)a.style.backgroundImage=`url('${esc(nx())}')`;if(b)b.style.backgroundImage=`url('${esc(nx())}')`}));
 gtbStr(w);w.classList.add('on')}
/* 실은 화면 크기 그대로(픽셀) 그려야 처진 곡선과 그리기 연출이 깨지지 않음. 핀 위치에서 핀 위치로 */
function gtbStr(w){const g=w.querySelector('.gtb'),sv=w.querySelector('.gtb-s');if(!g||!sv)return;const W=g.clientWidth,H=g.clientHeight;if(!W||!H)return;const px=i=>[(GTB_POS[i][0]+11)/100*W,GTB_POS[i][1]/100*H-1];
 sv.setAttribute('viewBox',`0 0 ${W} ${H}`);sv.innerHTML=`<defs><linearGradient id="gtbY" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0646A"/><stop offset=".55" stop-color="#B8252E"/><stop offset="1" stop-color="#6E1218"/></linearGradient></defs>`+GTB_LN.map(([a,b],j)=>{const [x1,y1]=px(a),[x2,y2]=px(b),sag=14+Math.abs(x2-x1)*.12,d=`M${x1.toFixed(1)} ${y1.toFixed(1)} Q${((x1+x2)/2).toFixed(1)} ${(Math.max(y1,y2)+sag).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,dl=(1+j*.8).toFixed(1)+'s';return `<path class="gtb-ys" d="${d}" pathLength="1" style="--d:${dl}"/><path class="gtb-y" d="${d}" pathLength="1" style="--d:${dl}"/>`}).join('')}
addEventListener('resize',()=>{const w=document.getElementById('gtWall');if(w)gtbStr(w)});
function gateMsg(t,ok){const m=document.getElementById('gtMsg');if(m){m.textContent=t;m.className='gt-m'+(ok?' ok':t?' no':'')}}
async function gateTry(auto){if(GATE.busy)return;const i=document.getElementById('gtIn');const c=(i&&i.value||'').trim().toUpperCase();
 if(c.length<8){if(!auto)gateMsg('초대 코드 8자리를 넣어 주세요');return}
 GATE.busy=true;const b=document.getElementById('gtGo');if(b)b.disabled=true;
 try{const r=await rpc('invite_check',{c});
  if(r&&r.ok){gateMsg(`${r.by} 님의 초대 코드예요`,true);try{localStorage.setItem(GATE.k,c);localStorage.setItem('dcInvite',c);sessionStorage.removeItem('dc_onb_ss')}catch(e){}
   track('gate_pass',{m:{auto:!!auto}});setTimeout(gatePass,auto?900:600)}
  else{gateMsg('쓸 수 없는 코드예요. 다시 확인해 주세요');track('gate_fail',{})}}
 catch(e){gateMsg('잠시 연결이 불안정해요. 다시 눌러 주세요')}
 finally{GATE.busy=false;if(b)b.disabled=false}}
function gatePass(){const g=document.getElementById('gate');if(g)g.remove();document.documentElement.classList.remove('gt-on');
 try{if(typeof USER!=='undefined'&&USER)return;if(typeof closeOnb==='function'&&document.getElementById('onb'))return;if(typeof openOnb==='function')openOnb()}catch(e){}}
/* 처음 그릴 때 바로 덮어서 투표 화면이 비치지 않게. 그다음 서버에 초대제가 켜져 있는지 확인 */
/* 12/13 David: 초대 코드를 이미 통과한 사람이 로그인 없이 다시 오면(새 세션) 첫 화면은 "로그인할지, 게스트로 이어 갈지". 분석해 둔 명함이 있으면 게스트 명함과 계정 명함을 함께 보여 줌. 게스트로 이어 가면 분석을 안 했으면 분석 첫 화면, 했으면 바로 캐스팅 */
function gateAuthed(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)&&localStorage.getItem(k))return true}}catch(e){}return false}
function gateBackNeed(){try{if(!localStorage.getItem(GATE.k)||gateAuthed())return false;if((localStorage.getItem('dcSid')||'').startsWith('qa_')||/[?&](vsfx|invite)=/.test(location.search))return false;if(sessionStorage.getItem('dc_back_ss'))return false;if(sessionStorage.getItem('dc_dna_st'))return false;const h=location.hash||'';return h===''||h==='#'||h==='#cast'}catch(e){return false}}
function gateBack(){if(document.getElementById('gate'))return;let C=null;try{C=(JSON.parse(localStorage.getItem('dc_dna')||'{}')).card||null}catch(e){}
 try{sessionStorage.setItem('dc_onb_ss','1')}catch(e){}
 const g=document.createElement('div');g.id='gate';g.className='back';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','gtH');
 const card=C&&typeof dnaCardHTML==='function'?`<div class="gt-cards">${dnaCardHTML(C,{tier:'guest'})}<p class="gt-up">계정으로 이어 가면 이름, 사진, 이메일이 새겨진 명함으로 바뀌어요</p>${dnaCardHTML(C,{tier:'sample'})}</div>`:'';
 g.innerHTML=`<div class="oh-wall" aria-hidden="true" id="gtWall"></div><div class="gt-dim" aria-hidden="true"></div><div class="gt-in">
  <img class="gt-logo sm" src="brand/icon-512.png" alt="캐스트버스 CASTVERSE" width="88" height="88">
  <h1 id="gtH">다시 오셨네요</h1><p class="gt-s">${C?'지난번 캐스팅 DNA 분석 결과가 이 기기에 남아 있어요. 어떻게 이어 갈까요?':'로그인해서 이어 가거나, 게스트로 바로 둘러볼 수 있어요'}</p>${card}
  <div class="gt-acc col"><button class="lg g gt-b" data-act="google" data-nokko="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>구글 계정으로 로그인해 이어가기</button><button class="lg kko gt-b" data-act="kakao" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4C6.5 4 2 7.4 2 11.6c0 2.7 1.8 5 4.6 6.4l-.9 3.4c-.1.3.3.6.6.4l4-2.6c.6.1 1.1.1 1.7.1 5.5 0 10-3.4 10-7.7S17.5 4 12 4z"/></svg>카카오 계정으로 로그인해 이어가기</button></div>
  <button class="gt-guest" data-act="gt-guest">게스트로 계속하기<small>${C?'게스트 명함과 기록은 이 기기에만 남아요':'가입 없이 바로, 기록은 이 기기에만'}</small></button>
 </div>`;
 document.body.appendChild(g);document.documentElement.classList.add('gt-on');track('gate_back_view',{m:{dna:!!C}});gateWall();try{kkoCheck().then(on=>{const k=g.querySelector('[data-act="kakao"]');if(on&&k)k.hidden=false})}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('#gate [data-act="gt-guest"]');if(!b)return;e.preventDefault();let C=null;try{C=(JSON.parse(localStorage.getItem('dc_dna')||'{}')).card;sessionStorage.setItem('dc_back_ss','1')}catch(x){}
 track('gate_back_guest',{m:{dna:!!C}});const g=document.getElementById('gate');if(g)g.remove();document.documentElement.classList.remove('gt-on');
 if(!C){try{sessionStorage.removeItem('dc_onb_ss');if(typeof openOnb==='function')openOnb()}catch(x){}}});
if(gateOk()&&gateBackNeed())gateBack();
if(!gateOk()){gateOpen();(async()=>{try{const s=typeof invSt==='function'?await invSt():await rpc('invite_status',{});if(s&&s.only===false)gatePass()}catch(e){}})()}
/* 입구에서 구글 로그인을 하고 돌아오면 세션이 생겨 다음부터 통과. 같은 화면에서 로그인 상태가 되면 입구를 걷음 */
(function(){const w=()=>{if(typeof sb==='undefined'||!sb.auth){setTimeout(w,300);return}sb.auth.onAuthStateChange((e,s)=>{if(s&&s.user&&document.getElementById('gate')){const g=document.getElementById('gate');g.remove();document.documentElement.classList.remove('gt-on')}})};w()})();
(function(){const st=document.createElement('style');st.textContent=`
html.gt-on,html.gt-on body{overflow:hidden}
#gate{position:fixed;inset:0;z-index:10000;background:#0A0A0B;color:#F4F1E8;overflow-y:auto;overflow-x:hidden;display:flex}
#gate .oh-wall{opacity:0;transition:opacity 1.2s}#gate .oh-wall.on{opacity:.3}
/* F안 캐스팅 보드(12/13 David 고급화): 어두운 펠트 벽과 위에서 비추는 조명, 인화지처럼 흰 테두리가 있는 두꺼운 광택 포스터 카드(옆면 두께, 종이 결, 반사광이 한 번 지나감, 핀에 매달려 살짝 흔들림), 사선은 한 장이 다른 장 위에 겹친 그림자 + 은은한 라임 선, 실은 처진 곡선에 그라데이션과 그림자, 핀은 둥근 머리 */
#gate .oh-wall.gt-bd{position:fixed;inset:0;overflow:hidden;background:radial-gradient(ellipse 70% 55% at 50% 18%,#3A332C 0%,#1E1B18 55%,#0E0D0C 100%)}#gate .oh-wall.gt-bd.on{opacity:1}
#gate .oh-wall.gt-bd::before{content:'';position:absolute;inset:0;opacity:.35;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
#gate .gtb{position:absolute;left:50%;top:0;width:min(100%,var(--appw,480px));height:62vh;min-height:360px;transform:translateX(-50%);perspective:900px}
#gate .gtb-c{position:absolute;width:22%;aspect-ratio:86/124;rotate:var(--r);opacity:0;animation:gtbDp 14s var(--d) infinite}
@keyframes gtbDp{0%{opacity:0;translate:0 -34px;scale:1.12}5%{opacity:1;translate:0 2px;scale:1}7%{translate:0 0}88%{opacity:1}100%{opacity:0}}
#gate .gtb-f{position:absolute;inset:0;padding:5%;box-sizing:border-box;border-radius:4px;background:#ECE7DC;transform-origin:50% 0;transform:rotateX(7deg);
 box-shadow:0 1px 0 #D9D2C3,0 2px 0 #C9C0AE,0 3px 0 #B3A993,0 4px 1px rgba(0,0,0,.35),6px 18px 22px -4px rgba(0,0,0,.65),14px 30px 38px -10px rgba(0,0,0,.45);animation:gtbSw var(--sw) ease-in-out infinite alternate}
@keyframes gtbSw{from{transform:rotateX(7deg) rotateZ(-1.1deg)}to{transform:rotateX(5deg) rotateZ(1.1deg)}}
#gate .gtb-f::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:3;opacity:.28;mix-blend-mode:multiply;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E")}
#gate .gtb-f::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:4;background:linear-gradient(118deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.34) 47%,rgba(255,255,255,.08) 53%,rgba(255,255,255,0) 62%),linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,0) 40%,rgba(0,0,0,.12));background-size:260% 100%,100% 100%;background-repeat:no-repeat;animation:gtbGl 14s ease-in-out var(--d) infinite}
@keyframes gtbGl{0%,10%{background-position:130% 0,0 0}30%{background-position:-30% 0,0 0}100%{background-position:-30% 0,0 0}}
#gate .gtb-in{position:relative;width:100%;height:100%;overflow:hidden;border-radius:2px;background:#1A1A1A;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}
#gate .gtb-a,#gate .gtb-b{position:absolute;inset:0;background-size:cover;background-position:center;animation:gtbA 14s cubic-bezier(.65,0,.25,1) var(--d) infinite}#gate .gtb-b{animation-name:gtbB}
@keyframes gtbA{0%,22%{clip-path:polygon(0 0,62% 0,38% 100%,0 100%);filter:grayscale(1) brightness(.62) contrast(1.05)}38%,50%{clip-path:polygon(0 0,92% 0,68% 100%,0 100%);filter:none}66%,74%{clip-path:polygon(0 0,32% 0,8% 100%,0 100%);filter:grayscale(1) brightness(.62) contrast(1.05)}86%,100%{clip-path:polygon(0 0,62% 0,38% 100%,0 100%);filter:grayscale(1) brightness(.62) contrast(1.05)}}
@keyframes gtbB{0%,22%{clip-path:polygon(62% 0,100% 0,100% 100%,38% 100%);filter:grayscale(1) brightness(.62) contrast(1.05)}38%,50%{clip-path:polygon(92% 0,100% 0,100% 100%,68% 100%);filter:grayscale(1) brightness(.62) contrast(1.05)}66%,74%{clip-path:polygon(32% 0,100% 0,100% 100%,8% 100%);filter:none}86%,100%{clip-path:polygon(62% 0,100% 0,100% 100%,38% 100%);filter:grayscale(1) brightness(.62) contrast(1.05)}}
#gate .gtb-sh,#gate .gtb-l{position:absolute;top:-8%;height:116%;transform:skewX(-11deg);animation:gtbL 14s cubic-bezier(.65,0,.25,1) var(--d) infinite}
#gate .gtb-sh{width:14%;margin-left:1px;background:linear-gradient(90deg,rgba(0,0,0,.55),rgba(0,0,0,0))}
#gate .gtb-l{width:1.5px;margin-left:-.75px;background:linear-gradient(180deg,rgba(212,255,58,.15),rgba(212,255,58,.7) 30%,rgba(212,255,58,.7) 70%,rgba(212,255,58,.15));box-shadow:0 0 5px rgba(212,255,58,.35),-1px 0 0 rgba(255,255,255,.25)}
@keyframes gtbL{0%,22%{left:50%}38%,50%{left:80%}66%,74%{left:20%}86%,100%{left:50%}}
#gate .gtb-pin{position:absolute;left:50%;top:-7px;width:13px;height:13px;margin-left:-6.5px;border-radius:50%;z-index:5;background:radial-gradient(circle at 35% 30%,#FFD3DF 0%,#FF6F92 28%,#D23660 62%,#8E1E40 100%);box-shadow:3px 5px 4px rgba(0,0,0,.55),inset -1px -2px 2px rgba(0,0,0,.25)}
#gate .gtb-s{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:3}
#gate .gtb-c{z-index:2}
#gate .gtb-s path{fill:none;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;animation:gtbS 14s var(--d) infinite}
#gate .gtb-y{stroke:url(#gtbY);stroke-width:2.4}
#gate .gtb-ys{stroke:rgba(0,0,0,.5);stroke-width:2.6;transform:translate(1.2px,3px);filter:blur(1.2px)}
@keyframes gtbS{0%{stroke-dashoffset:1;opacity:1}9%,88%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
#gate .gtb-q{width:24%;aspect-ratio:96/80;background:#F2EDE1;display:flex;align-items:center;justify-content:center;font-family:Anton,sans-serif;font-size:36px;color:#E0456D;box-shadow:0 1px 0 #D9D2C3,0 2px 0 #C9C0AE,6px 16px 20px -4px rgba(0,0,0,.6)}
@media (prefers-reduced-motion:reduce){#gate .gtb-c,#gate .gtb-f,#gate .gtb-f::after,#gate .gtb-a,#gate .gtb-b,#gate .gtb-l,#gate .gtb-sh,#gate .gtb-s path{animation:none;opacity:1;stroke-dashoffset:0}#gate .gtb-a{clip-path:polygon(0 0,62% 0,38% 100%,0 100%)}#gate .gtb-b{clip-path:polygon(62% 0,100% 0,100% 100%,38% 100%);filter:grayscale(1) brightness(.62)}#gate .gtb-l,#gate .gtb-sh{left:50%}}
#gate .gt-dim{position:fixed;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(10,10,11,.05) 0%,rgba(10,10,11,.35) 28%,rgba(10,10,11,.86) 52%,#0A0A0B 78%)}
#gate .gt-in{position:relative;z-index:1}
#gate .gt-in{margin:auto;width:100%;max-width:var(--appw,480px);padding:40px 24px 32px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px}
#gate .gt-logo{width:132px;height:132px;border-radius:30px;filter:drop-shadow(0 8px 28px rgba(212,255,58,.25))}#gate .gt-logo.sm{width:88px;height:88px;border-radius:22px}
#gate .gt-cards{width:100%;text-align:left}#gate .gt-cards .dnc-wrap:first-child{width:86%;margin:0 auto;opacity:.92}
#gate .gt-up{margin:12px 0 0;font-size:13px;font-weight:700;color:#E9CF8C;text-align:center}
#gate .gt-acc.col{flex-direction:column;margin-top:8px}
#gate .gt-guest{width:100%;min-height:52px;border-radius:14px;border:1px solid rgba(244,241,232,.2);background:none;color:#F4F1E8;font:700 15px inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:8px}#gate .gt-guest small{font-size:11px;font-weight:500;color:rgba(244,241,232,.55)}
#gate h1{margin:6px 0 0;font-size:24px;line-height:1.35}
#gate .gt-s{margin:0;color:rgba(244,241,232,.72);font-size:14px;line-height:1.5}
#gate .gt-f{width:100%;display:flex;flex-direction:column;gap:10px;margin-top:6px}
#gate #gtIn{width:100%;box-sizing:border-box;height:56px;border-radius:14px;border:1.5px solid rgba(244,241,232,.2);background:#141414;color:#F4F1E8;font:700 22px/1 ui-monospace,Menlo,monospace;letter-spacing:.28em;text-align:center;outline:none}
#gate #gtIn:focus{border-color:#D4FF3A}
#gate #gtGo{width:100%}
#gate .gt-m{min-height:20px;margin:0;font-size:13px;color:rgba(244,241,232,.6)}#gate .gt-m.ok{color:#F4F1E8}#gate .gt-m.no{color:#FF4F7B}
#gate .gt-or{width:100%;display:flex;align-items:center;gap:10px;margin-top:10px;color:rgba(244,241,232,.55);font-size:12px}#gate .gt-or::before,#gate .gt-or::after{content:"";flex:1;height:1px;background:rgba(244,241,232,.15)}
#gate .gt-acc{width:100%;display:flex;gap:10px}
.gt-b,.oh-acc .lg{flex:1;min-height:52px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:700;font-size:15px;padding:0 12px;box-sizing:border-box;cursor:pointer}
.gt-b svg,.oh-acc .lg svg{width:18px;height:18px;flex:none}
.gt-b.g,.oh-acc .lg.g{background:#131314;color:#F4F1E8;border:1px solid rgba(244,241,232,.28)}
.gt-b.g .gdot,.oh-acc .lg.g .gdot{width:16px;height:16px}
.gt-b.kko,.oh-acc .lg.kko{background:#FEE500;color:#191919;border:1px solid #FEE500}.gt-b.kko svg,.oh-acc .lg.kko svg{fill:#191919}
.oh-acc{width:100%;display:flex;flex-wrap:wrap;gap:10px}.oh-acc small{width:100%;text-align:center;color:rgba(244,241,232,.6);font-size:12px}
#gate .gt-n{margin:10px 0 0;color:rgba(244,241,232,.45);font-size:12px;line-height:1.5}
`;document.head.appendChild(st)})();
