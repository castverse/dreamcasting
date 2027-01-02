/* ================= 12/13 David: 초대 코드 입구 =================
   castverse.app 첫 화면은 투표가 아니라 초대 코드 입력. 코드를 확인한 기기만 로그인 전 첫 화면(캐스팅 DNA 분석, 로그인)으로 들어감.
   - 로그인해 있는 사람(브라우저에 Supabase 세션이 있음)은 바로 통과
   - ?invite=코드 로 들어오면 코드를 채워 두고 확인만 누르면 됨(live_c2.js가 dcInvite에 저장)
   - 12/14: 입구를 통과하면 그 코드를 이 기기(방문 번호)에 묶음(invite_gate). 다른 기기는 "이미 사용된 초대 링크". 같은 기기에서 가입하면 닉네임 창이 같은 코드로 invite_redeem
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
/* 12/16 David(시안 캔버스 "캐스트버스 첫 화면 입구 시안" v2): 입구는 두 단계.
   1) 초대 코드(테스트 기간에만): 코드 입력 + 대기 명단 + "이미 계정이 있어요, 로그인하기"
   2) 로그인: 내 AI로 계속(12/22 숨김, live_agent.js AIMENU_ON), 구글, 카카오(같은 크기) + 코드를 통과한 사람에게만 "게스트로 둘러보기"
   초대 코드는 입장권. 통과하면 계정을 만들든 게스트로 둘러보든 자유. 완전 오픈 때는 1단계만 빼고 2단계가 첫 화면(게스트 줄은 그대로) */
/* 12/25 David: 입구에서 무엇을 하는 앱인지부터. 주요 기능을 유저가 얻는 것으로 쓴 글이 돌아감. 초대 링크로 오면 바로 2단계라 두 단계에 같이 씀
   [기능 이름, 제목(320px에서 한 줄), 굵은 한 줄, 작은 한 줄] */
const GATE_C=[
 ['배역 투표','캐스팅한다.','드라마와 영화 속 배역에 내가 원하는 배우를.',''],
 ['VS 한판','고른다.','한 배역에 배우 둘. 한 명만 고르는 VS 한판.',''],
 ['촉','맞힌다.','팬 투표와 극장 성적을 결과보다 먼저.',''],
 ['리그','영입한다.','배우 다섯 명으로 꾸리는 나만의 리그 팀.',''],
 ['취향 리포트','알아본다.','여섯 번 고르면 보이는 내가 끌리는 배역.',''],
 ['내 도감','간직한다.','내가 완성한 캐스팅을 한 권의 도감으로.','']];
/* 사선 입구(live_f64.js, live_f64m.js)의 대표 문장 아래 두 줄. 12/30 David: 기능마다 동사 하나 */
const gateSay=()=>`<b>${GATE_C[GRI][1]}</b><span>${GATE_C[GRI][2]}</span>`,gateSayHTML=c=>`<p class="gs-say ${c||''}">${gateSay()}</p>`;
const gateRotHTML=id=>`<div class="gt-rot no-xl" data-act="gt-rot"><div class="gt-sls">${GATE_C.map((c,i)=>`<div class="gt-sl${i?'':' on'}"${i?' aria-hidden="true"':''}><small>${c[0]}</small><h1${i||!id?'':` id="${id}"`}>${c[1]}</h1><b>${c[2]}</b>${c[3]?`<p>${c[3]}</p>`:''}</div>`).join('')}</div><button type="button" class="gt-dots" aria-label="다음 소개 보기">${GATE_C.map((_,i)=>`<i${i?'':' class="on"'}></i>`).join('')}</button></div>`;
let GRI=0,GRT=0;
function gateRot(n){const g=document.getElementById('gate');if(!g)return;GRI=n%GATE_C.length;g.querySelectorAll('.gs-say').forEach(e=>{e.innerHTML=gateSay()});g.querySelectorAll('.gt-rot').forEach(w=>{w.querySelectorAll('.gt-sl').forEach((e,i)=>{e.classList.toggle('on',i===GRI);if(i===GRI)e.removeAttribute('aria-hidden');else e.setAttribute('aria-hidden','true')});w.querySelectorAll('.gt-dots i').forEach((e,i)=>e.classList.toggle('on',i===GRI))})}
/* 5초마다. 코드를 넣는 중이거나 다른 앱에 가 있으면 멈춤 */
function gateRotOn(){clearInterval(GRT);GRT=setInterval(()=>{const g=document.getElementById('gate');if(!g){clearInterval(GRT);return}const a=document.activeElement;if(document.hidden||(a&&a.tagName==='INPUT'&&g.contains(a)))return;gateRot(GRI+1)},5000)}
function gateOpen(){if(document.getElementById('gate'))return;const code=(()=>{try{return localStorage.getItem('dcInvite')||''}catch(e){return ''}})();
 const g=document.createElement('div');g.id='gate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','gtH');
 g.innerHTML=`<div class="oh-wall" aria-hidden="true" id="gtWall"></div><div class="gt-dim" aria-hidden="true"></div><div class="gt-in gt-bk">
  <button type="button" class="gt-qlogo" data-act="gt-qnew" aria-label="캐스트버스 로고"><img src="brand/icon-192.png?v=2" alt="" width="44" height="44"></button>
  <section class="gt-st" id="gtSt1">
  ${gateRotHTML('gtH')}
  <form class="gt-f" autocomplete="off"><input id="gtIn" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="16" placeholder="초대 코드 8자리" aria-label="초대 코드" value="${esc(code)}"><button id="gtGo" type="submit">초대 코드로 계속</button></form>
  <p class="gt-m" id="gtMsg" aria-live="polite"></p>
  <form class="gt-wl" id="gtWl" autocomplete="on" hidden><input id="gtWlE" type="email" inputmode="email" maxlength="200" placeholder="이메일 주소" aria-label="이메일 주소" autocomplete="email"><label class="gt-wlc"><input type="checkbox" id="gtWlA"><span>(필수) 출시와 초대 소식 알림을 위해 이메일을 받는 데 동의해요. 알림을 보낸 뒤 또는 신청 1년 뒤에 지워요.</span></label><button class="gt-wlb2" type="submit">대기 명단 신청하기</button><p class="gt-m" id="gtWlM" aria-live="polite"></p></form>
  <div class="gt-2"><button type="button" class="gt-lnk" data-act="gt-wl" id="gtWlT">대기 명단 신청하기</button><button type="button" class="gt-lnk" data-act="gt-have">계정이 있으면 로그인</button></div>
  </section>
  <section class="gt-st" id="gtSt2" hidden>
  <button type="button" class="gt-back" data-act="gt-back">‹ 코드 다시 넣기</button>
  <p class="gt-chip" id="gtChip" hidden></p>
  <h1 id="gtH2" tabindex="-1">어떻게 이어 갈까요?</h1>
  <div id="gtWhat" hidden>${gateRotHTML('')}</div>
  <p class="gt-s" id="gtHas" hidden>이 초대 코드로 만든 계정이 있어요. 처음에 쓴 것과 같은 방법으로 로그인하면 그대로 이어져요</p>
  <div class="gt-acc col"><button type="button" class="lg gt-b gt-guest" data-act="gt-guest" id="gtGuest" hidden>게스트로 둘러보기</button>${AIMENU_ON?'<button class="lg gt-b gt-ai" data-act="gt-ai">내 AI로 계속</button>':''}<button class="lg g gt-b" data-act="google" data-nokko="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>구글 계정으로 계속</button><button class="lg kko gt-b" data-act="kakao" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4C6.5 4 2 7.4 2 11.6c0 2.7 1.8 5 4.6 6.4l-.9 3.4c-.1.3.3.6.6.4l4-2.6c.6.1 1.1.1 1.7.1 5.5 0 10-3.4 10-7.7S17.5 4 12 4z"/></svg>카카오 계정으로 계속</button></div>
  </section>
 </div>`;
 g.classList.add('one');document.body.appendChild(g);GRI=0;gateRotOn();g.addEventListener('click',e=>{if(e.target.closest('[data-act="gt-rot"]')){gateRot(GRI+1);gateRotOn()}});document.documentElement.classList.add('gt-on');track('gate_view',{m:{pre:!!code}});
 g.querySelector('form.gt-f').addEventListener('submit',e=>{e.preventDefault();gateTry()});
 g.querySelector('#gtWl').addEventListener('submit',e=>{e.preventDefault();gateWait()});
 g.addEventListener('click',e=>{const b=e.target.closest('[data-act="gt-have"],[data-act="gt-back"],[data-act="gt-guest"],[data-act="gt-wl"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
  if(a==='gt-wl')gateWl();
  else if(a==='gt-have'){gateStage2(null);try{track('gate_have',{})}catch(x){}}
  else if(a==='gt-back'){gateStage1()}
  else{try{localStorage.setItem(GATE.k,sessionStorage.getItem('dc_gate_ok')||'guest');sessionStorage.removeItem('dc_gate_ok')}catch(x){}try{track('gate_guest',{})}catch(x){}gatePass()}});
 gateWall();try{kkoCheck().then(on=>{const k=g.querySelector('[data-act="kakao"]');if(on&&k)k.hidden=false})}catch(e){}
 let ok='';try{ok=sessionStorage.getItem('dc_gate_ok')||''}catch(e){}
 if(ok)gateStage2(sessionStorage.getItem('dc_gate_by')||'');else if(code.length>=4)gateTry(true);else gateWaitChk()}
/* 12/29 David: 대기 명단은 운영자가 승인하면 초대 코드가 나감(서버 502). 신청한 기기로 다시 오면 메일을 찾지 않아도 바로 통과 */
const GTW_K='dc_wait';
async function gateWaitChk(){let on='';try{on=localStorage.getItem(GTW_K)||''}catch(e){}if(!on)return;
 let r=null;try{r=await rpc('waitlist_mine',{p_sid:localStorage.getItem('dcSid')||''})}catch(e){return}
 const g=document.getElementById('gate'),i=g&&g.querySelector('#gtIn');if(!r||!i||i.value.trim()||g.querySelector('#gtSt1').hidden)return;
 if(r.st==='ok'&&r.code){i.value=r.code;track('wait_in',{});gateMsg('신청이 승인됐어요. 바로 들어갈게요',true);gateTry(true)}
 else gateMsg(r.st==='wait'?'대기 명단에 있어요. 승인되면 바로 열려요':'초대 메일을 보냈어요. 메일의 링크를 눌러 주세요',true)}
/* 12/25 David: 스크롤 없이 한 화면. 대기 명단은 코드 칸 자리에 바꿔 넣음. on을 주면 그 상태로 */
function gateWl(on){const g=document.getElementById('gate'),w=g&&g.querySelector('#gtWl'),f=g&&g.querySelector('form.gt-f'),t=g&&g.querySelector('#gtWlT');if(!w||!f||!t)return;const o=on===undefined?w.hidden:on;w.hidden=!o;f.hidden=o;g.querySelector('#gtMsg').hidden=o;t.textContent=o?'초대 코드 넣기':'대기 명단 신청하기'}
/* 2단계(로그인). by가 null이면 "이미 계정이 있어요"로 온 사람: 초대 확인 표시와 게스트 줄 없음 */
function gateStage2(by){const g=document.getElementById('gate');if(!g)return;const s1=g.querySelector('#gtSt1'),s2=g.querySelector('#gtSt2');if(!s2)return;
 s1.hidden=true;s2.hidden=false;const c=g.querySelector('#gtChip'),gu=g.querySelector('#gtGuest'),inv=by!==null;
 /* 12/17 David: 표시만 하는 문구는 뺌. 초대한 사람 이름이 있을 때만 "○○ 님의 초대가 확인됐어요" */const showC=inv&&!!by&&by!=='__qa';c.hidden=!showC;c.innerHTML=showC?`<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3.5"/></svg>${esc(by)} 님의 초대가 확인됐어요`:'';gu.hidden=!inv;
 g.querySelector('#gtSt2 .gt-back').textContent=inv?'‹ 코드 다시 넣기':'‹ 초대 코드 화면으로';
 /* 12/24 David: 첫 배치 코드는 계정이 생긴 뒤에도 입구를 지남(472). 그때는 새로 시작하는 버튼 대신 쓰던 계정으로 로그인하게 */
 let has=false;try{has=inv&&sessionStorage.getItem('dc_gate_has')==='1'}catch(e){}if(has){gu.hidden=true;c.hidden=true}
 s2.classList.toggle('have',has||!inv);g.querySelector('#gtH2').textContent=has?'쓰던 계정으로 로그인해 주세요':'어떻게 이어 갈까요?';g.querySelector('#gtH2').hidden=inv&&!has;const wt=g.querySelector('#gtWhat');if(wt)wt.hidden=has||!inv;const hs=g.querySelector('#gtHas');if(hs)hs.hidden=!has;
 g.scrollTop=0;try{g.querySelector('#gtH2').focus({preventScroll:true})}catch(e){}try{track('gate_login_view',{m:{inv:inv?1:0}})}catch(e){}}
function gateStage1(){const g=document.getElementById('gate');if(!g)return;g.querySelector('#gtSt2').hidden=true;g.querySelector('#gtSt1').hidden=false;try{sessionStorage.removeItem('dc_gate_ok');sessionStorage.removeItem('dc_gate_by');sessionStorage.removeItem('dc_gate_has')}catch(e){}gateMsg('');g.scrollTop=0}
/* 12/23 David: QA 기기에서만 입구 왼쪽 위 로고를 한 번 누르면 이 기기를 처음 온 사람으로 비우고(localStorage, sessionStorage, 새 방문 번호) 2단계(로그인)를 엶.
   QA 기기 = QA 입장용 초대 코드로 한 번 들어온 기기. 코드 값은 저장소에 두지 않고 서버(invite_gate의 qa)가 판정, 누를 때마다 다시 확인하므로 코드 기간을 끝내면 로고도 멈춤.
   QA_KEY는 기기 기록을 지울 때(cvReset, live_body.html)도 남김. 다른 사람에게 로고는 장식 */
const QA_KEY='qa_entry';let GQN=false;
document.addEventListener('click',async e=>{if(!e.target.closest('#gate [data-act="gt-qnew"]'))return;e.preventDefault();if(GQN)return;
 let c='';try{c=localStorage.getItem(QA_KEY)||''}catch(x){}if(!c)return;GQN=true;
 try{const r=await rpc('invite_gate',{c,sid:localStorage.getItem('dcSid')||''});
  if(!r||!r.qa){/* 정말 끝난 코드일 때만 지움. 통신이 잠깐 끊긴 것까지 지우면 로고가 죽음 */const end=r&&(r.why==='expired'||r.why==='none');if(end)try{localStorage.removeItem(QA_KEY)}catch(x){}GQN=false;toast(end?'QA 입장 코드 기간이 끝났어요':'연결이 고르지 않아요. 한 번 더 눌러 주세요');return}
  try{track('gate_qa_new',{})}catch(x){}await new Promise(k=>setTimeout(k,120));
  try{localStorage.clear();localStorage.setItem(QA_KEY,c);localStorage.setItem('dcInvite',c)}catch(x){}try{sessionStorage.clear();sessionStorage.setItem('dc_gate_ok',c);sessionStorage.setItem('dc_gate_by','__qa')}catch(x){}
  try{window.stop()}catch(x){}location.replace(location.origin+location.pathname)}
 catch(x){toast('잠시 연결이 불안정해요. 다시 눌러 주세요')}finally{GQN=false}});
/* 코드 통과 표시는 이 탭에서만(sessionStorage). 게스트로 둘러보기를 누르거나 로그인하면 다음부터 입구 없음 */
function gateOkCode(c,by,has){try{if(has)sessionStorage.setItem('dc_gate_has','1');else sessionStorage.removeItem('dc_gate_has');sessionStorage.setItem('dc_gate_ok',c||'qa');sessionStorage.setItem('dc_gate_by',by||'');if(c)localStorage.setItem('dcInvite',c)}catch(e){}gateStage2(by||'')}
/* 12/13 David A안(시안 캔버스 "캐스트버스 입구 배경 애니메이션 시안" A, 같은 날 F안에서 바꿈): 로고 물결 모양 창이 물결, 별, 꽃, 둥근 사각, 원으로 천천히 바뀌고(14초), 창 안으로만 포스터가 흐름.
   포스터는 3D: 비스듬히 누운 벽(rotateX, rotateZ)에 두께 있는 광택 카드로 붙어 각자 그림자를 드리우고, 창 테두리는 라임 선 + 안쪽 그림자로 깊이. 창 밖은 같은 벽을 흐리고 어둡게. 움직임 줄이기면 멈춤 */
const GTA_D='M0.9600 0.5000 L0.9860 0.5425 L0.9805 0.5847 L0.9443 0.6191 L0.9061 0.6478 L0.8916 0.6826 L0.8984 0.7300 L0.8997 0.7798 L0.8737 0.8136 L0.8253 0.8253 L0.7778 0.8310 L0.7479 0.8540 L0.7300 0.8984 L0.7062 0.9422 L0.6669 0.9585 L0.6191 0.9443 L0.5750 0.9255 L0.5377 0.9305 L0.5000 0.9600 L0.4575 0.9860 L0.4153 0.9805 L0.3809 0.9443 L0.3522 0.9061 L0.3174 0.8916 L0.2700 0.8984 L0.2202 0.8997 L0.1864 0.8737 L0.1747 0.8253 L0.1690 0.7778 L0.1460 0.7479 L0.1016 0.7300 L0.0578 0.7062 L0.0415 0.6669 L0.0557 0.6191 L0.0745 0.5750 L0.0695 0.5377 L0.0400 0.5000 L0.0140 0.4575 L0.0195 0.4153 L0.0557 0.3809 L0.0939 0.3522 L0.1084 0.3174 L0.1016 0.2700 L0.1003 0.2202 L0.1263 0.1864 L0.1747 0.1747 L0.2222 0.1690 L0.2521 0.1460 L0.2700 0.1016 L0.2938 0.0578 L0.3331 0.0415 L0.3809 0.0557 L0.4250 0.0745 L0.4623 0.0695 L0.5000 0.0400 L0.5425 0.0140 L0.5847 0.0195 L0.6191 0.0557 L0.6478 0.0939 L0.6826 0.1084 L0.7300 0.1016 L0.7798 0.1003 L0.8136 0.1263 L0.8253 0.1747 L0.8310 0.2222 L0.8540 0.2521 L0.8984 0.2700 L0.9422 0.2938 L0.9585 0.3331 L0.9443 0.3809 L0.9255 0.4250 L0.9305 0.4623Z',GTA_V='M0.9600 0.5000 L0.9860 0.5425 L0.9805 0.5847 L0.9443 0.6191 L0.9061 0.6478 L0.8916 0.6826 L0.8984 0.7300 L0.8997 0.7798 L0.8737 0.8136 L0.8253 0.8253 L0.7778 0.8310 L0.7479 0.8540 L0.7300 0.8984 L0.7062 0.9422 L0.6669 0.9585 L0.6191 0.9443 L0.5750 0.9255 L0.5377 0.9305 L0.5000 0.9600 L0.4575 0.9860 L0.4153 0.9805 L0.3809 0.9443 L0.3522 0.9061 L0.3174 0.8916 L0.2700 0.8984 L0.2202 0.8997 L0.1864 0.8737 L0.1747 0.8253 L0.1690 0.7778 L0.1460 0.7479 L0.1016 0.7300 L0.0578 0.7062 L0.0415 0.6669 L0.0557 0.6191 L0.0745 0.5750 L0.0695 0.5377 L0.0400 0.5000 L0.0140 0.4575 L0.0195 0.4153 L0.0557 0.3809 L0.0939 0.3522 L0.1084 0.3174 L0.1016 0.2700 L0.1003 0.2202 L0.1263 0.1864 L0.1747 0.1747 L0.2222 0.1690 L0.2521 0.1460 L0.2700 0.1016 L0.2938 0.0578 L0.3331 0.0415 L0.3809 0.0557 L0.4250 0.0745 L0.4623 0.0695 L0.5000 0.0400 L0.5425 0.0140 L0.5847 0.0195 L0.6191 0.0557 L0.6478 0.0939 L0.6826 0.1084 L0.7300 0.1016 L0.7798 0.1003 L0.8136 0.1263 L0.8253 0.1747 L0.8310 0.2222 L0.8540 0.2521 L0.8984 0.2700 L0.9422 0.2938 L0.9585 0.3331 L0.9443 0.3809 L0.9255 0.4250 L0.9305 0.4623Z;M0.9600 0.5000 L0.9564 0.5399 L0.9457 0.5786 L0.9282 0.6147 L0.9041 0.6471 L0.8736 0.6742 L0.8364 0.6942 L0.7874 0.7012 L0.7882 0.7419 L0.7854 0.7854 L0.7722 0.8244 L0.7515 0.8592 L0.7247 0.8891 L0.6929 0.9136 L0.6572 0.9320 L0.6189 0.9437 L0.5791 0.9484 L0.5390 0.9458 L0.5000 0.9358 L0.4634 0.9183 L0.4307 0.8928 L0.4045 0.8566 L0.3765 0.8392 L0.3336 0.8569 L0.2919 0.8604 L0.2516 0.8547 L0.2137 0.8413 L0.1790 0.8210 L0.1485 0.7949 L0.1233 0.7638 L0.1039 0.7287 L0.0912 0.6906 L0.0856 0.6508 L0.0877 0.6105 L0.0982 0.5709 L0.1188 0.5333 L0.1688 0.5000 L0.1188 0.4667 L0.0982 0.4291 L0.0877 0.3895 L0.0856 0.3492 L0.0912 0.3094 L0.1039 0.2713 L0.1233 0.2362 L0.1485 0.2051 L0.1790 0.1790 L0.2137 0.1587 L0.2516 0.1453 L0.2919 0.1396 L0.3336 0.1431 L0.3765 0.1608 L0.4045 0.1434 L0.4307 0.1072 L0.4634 0.0817 L0.5000 0.0642 L0.5390 0.0542 L0.5791 0.0516 L0.6189 0.0563 L0.6572 0.0680 L0.6929 0.0864 L0.7247 0.1109 L0.7515 0.1408 L0.7722 0.1756 L0.7854 0.2146 L0.7882 0.2581 L0.7874 0.2988 L0.8364 0.3058 L0.8736 0.3258 L0.9041 0.3529 L0.9282 0.3853 L0.9457 0.4214 L0.9564 0.4601Z;M0.9600 0.5000 L0.9460 0.5390 L0.9077 0.5719 L0.8555 0.5952 L0.8026 0.6101 L0.7613 0.6219 L0.7390 0.6380 L0.7362 0.6654 L0.7467 0.7070 L0.7602 0.7602 L0.7661 0.8171 L0.7568 0.8667 L0.7300 0.8984 L0.6892 0.9057 L0.6416 0.8890 L0.5952 0.8555 L0.5559 0.8171 L0.5251 0.7872 L0.5000 0.7760 L0.4749 0.7872 L0.4441 0.8171 L0.4048 0.8555 L0.3584 0.8890 L0.3108 0.9057 L0.2700 0.8984 L0.2432 0.8667 L0.2339 0.8171 L0.2398 0.7602 L0.2533 0.7070 L0.2638 0.6654 L0.2610 0.6380 L0.2387 0.6219 L0.1974 0.6101 L0.1445 0.5952 L0.0923 0.5719 L0.0540 0.5390 L0.0400 0.5000 L0.0540 0.4610 L0.0923 0.4281 L0.1445 0.4048 L0.1974 0.3899 L0.2387 0.3781 L0.2610 0.3620 L0.2638 0.3346 L0.2533 0.2930 L0.2398 0.2398 L0.2339 0.1829 L0.2432 0.1333 L0.2700 0.1016 L0.3108 0.0943 L0.3584 0.1110 L0.4048 0.1445 L0.4441 0.1829 L0.4749 0.2128 L0.5000 0.2240 L0.5251 0.2128 L0.5559 0.1829 L0.5952 0.1445 L0.6416 0.1110 L0.6892 0.0943 L0.7300 0.1016 L0.7568 0.1333 L0.7661 0.1829 L0.7602 0.2398 L0.7467 0.2930 L0.7362 0.3346 L0.7390 0.3620 L0.7613 0.3781 L0.8026 0.3899 L0.8555 0.4048 L0.9077 0.4281 L0.9460 0.4610Z;M0.8680 0.5000 L0.8680 0.5322 L0.8680 0.5649 L0.8680 0.5986 L0.8680 0.6339 L0.8680 0.6716 L0.8680 0.7125 L0.8680 0.7577 L0.8680 0.8088 L0.8448 0.8448 L0.8088 0.8680 L0.7577 0.8680 L0.7125 0.8680 L0.6716 0.8680 L0.6339 0.8680 L0.5986 0.8680 L0.5649 0.8680 L0.5322 0.8680 L0.5000 0.8680 L0.4678 0.8680 L0.4351 0.8680 L0.4014 0.8680 L0.3661 0.8680 L0.3284 0.8680 L0.2875 0.8680 L0.2423 0.8680 L0.1912 0.8680 L0.1552 0.8448 L0.1320 0.8088 L0.1320 0.7577 L0.1320 0.7125 L0.1320 0.6716 L0.1320 0.6339 L0.1320 0.5986 L0.1320 0.5649 L0.1320 0.5322 L0.1320 0.5000 L0.1320 0.4678 L0.1320 0.4351 L0.1320 0.4014 L0.1320 0.3661 L0.1320 0.3284 L0.1320 0.2875 L0.1320 0.2423 L0.1320 0.1912 L0.1552 0.1552 L0.1912 0.1320 L0.2423 0.1320 L0.2875 0.1320 L0.3284 0.1320 L0.3661 0.1320 L0.4014 0.1320 L0.4351 0.1320 L0.4678 0.1320 L0.5000 0.1320 L0.5322 0.1320 L0.5649 0.1320 L0.5986 0.1320 L0.6339 0.1320 L0.6716 0.1320 L0.7125 0.1320 L0.7577 0.1320 L0.8088 0.1320 L0.8448 0.1552 L0.8680 0.1912 L0.8680 0.2423 L0.8680 0.2875 L0.8680 0.3284 L0.8680 0.3661 L0.8680 0.4014 L0.8680 0.4351 L0.8680 0.4678Z;M0.9462 0.5000 L0.9445 0.5389 L0.9394 0.5775 L0.9310 0.6155 L0.9193 0.6526 L0.9044 0.6886 L0.8864 0.7231 L0.8655 0.7559 L0.8418 0.7868 L0.8155 0.8155 L0.7868 0.8418 L0.7559 0.8655 L0.7231 0.8864 L0.6886 0.9044 L0.6526 0.9193 L0.6155 0.9310 L0.5775 0.9394 L0.5389 0.9445 L0.5000 0.9462 L0.4611 0.9445 L0.4225 0.9394 L0.3845 0.9310 L0.3474 0.9193 L0.3114 0.9044 L0.2769 0.8864 L0.2441 0.8655 L0.2132 0.8418 L0.1845 0.8155 L0.1582 0.7868 L0.1345 0.7559 L0.1136 0.7231 L0.0956 0.6886 L0.0807 0.6526 L0.0690 0.6155 L0.0606 0.5775 L0.0555 0.5389 L0.0538 0.5000 L0.0555 0.4611 L0.0606 0.4225 L0.0690 0.3845 L0.0807 0.3474 L0.0956 0.3114 L0.1136 0.2769 L0.1345 0.2441 L0.1582 0.2132 L0.1845 0.1845 L0.2132 0.1582 L0.2441 0.1345 L0.2769 0.1136 L0.3114 0.0956 L0.3474 0.0807 L0.3845 0.0690 L0.4225 0.0606 L0.4611 0.0555 L0.5000 0.0538 L0.5389 0.0555 L0.5775 0.0606 L0.6155 0.0690 L0.6526 0.0807 L0.6886 0.0956 L0.7231 0.1136 L0.7559 0.1345 L0.7868 0.1582 L0.8155 0.1845 L0.8418 0.2132 L0.8655 0.2441 L0.8864 0.2769 L0.9044 0.3114 L0.9193 0.3474 L0.9310 0.3845 L0.9394 0.4225 L0.9445 0.4611Z;M0.9600 0.5000 L0.9860 0.5425 L0.9805 0.5847 L0.9443 0.6191 L0.9061 0.6478 L0.8916 0.6826 L0.8984 0.7300 L0.8997 0.7798 L0.8737 0.8136 L0.8253 0.8253 L0.7778 0.8310 L0.7479 0.8540 L0.7300 0.8984 L0.7062 0.9422 L0.6669 0.9585 L0.6191 0.9443 L0.5750 0.9255 L0.5377 0.9305 L0.5000 0.9600 L0.4575 0.9860 L0.4153 0.9805 L0.3809 0.9443 L0.3522 0.9061 L0.3174 0.8916 L0.2700 0.8984 L0.2202 0.8997 L0.1864 0.8737 L0.1747 0.8253 L0.1690 0.7778 L0.1460 0.7479 L0.1016 0.7300 L0.0578 0.7062 L0.0415 0.6669 L0.0557 0.6191 L0.0745 0.5750 L0.0695 0.5377 L0.0400 0.5000 L0.0140 0.4575 L0.0195 0.4153 L0.0557 0.3809 L0.0939 0.3522 L0.1084 0.3174 L0.1016 0.2700 L0.1003 0.2202 L0.1263 0.1864 L0.1747 0.1747 L0.2222 0.1690 L0.2521 0.1460 L0.2700 0.1016 L0.2938 0.0578 L0.3331 0.0415 L0.3809 0.0557 L0.4250 0.0745 L0.4623 0.0695 L0.5000 0.0400 L0.5425 0.0140 L0.5847 0.0195 L0.6191 0.0557 L0.6478 0.0939 L0.6826 0.1084 L0.7300 0.1016 L0.7798 0.1003 L0.8136 0.1263 L0.8253 0.1747 L0.8310 0.2222 L0.8540 0.2521 L0.8984 0.2700 L0.9422 0.2938 L0.9585 0.3331 L0.9443 0.3809 L0.9255 0.4250 L0.9305 0.4623Z';
function gateWall(n){n=n||0;const w=document.getElementById('gtWall');if(!w||w.children.length)return;let ps=[];
 try{(typeof DECK!=='undefined'?DECK:[]).forEach(d=>ps.push(d.vposter||d.poster));(typeof TOPICS!=='undefined'?TOPICS:[]).forEach(t=>ps.push(t.work&&t.work.poster))}catch(e){}
 ps=[...new Set(ps.filter(u=>typeof u==='string'&&/^https?:/.test(u)))].map(u=>u.replace(/\/t\/p\/(?:w\d+|h\d+|original)\//,'/t/p/w342/')).slice(0,20);/* 12/23: 창 안과 흐린 바깥이 같은 20장(w342)을 함께 씀 */
 if(ps.length<8){if(n<40)setTimeout(()=>gateWall(n+1),400);return}
 gtaBuild(w,ps);
 w.classList.add('on')}
/* A안 창을 만드는 공통 함수(입구, 다시 오셨네요, DNA 분석 첫 화면) */
function gtaBuild(w,ps){const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const col=(k)=>{const a=ps.filter((_,i)=>i%5===k);const one=a.length?a:ps;let h=one;while(h.length<7)h=h.concat(one);const L=h.concat(h);return `<div class="gta-col"><div class="gta-run" style="animation-duration:${34+k*7}s;animation-direction:${k%2?'reverse':'normal'}">${L.map(u=>`<span class="gta-p"><i style="background-image:url('${esc(u)}')"></i></span>`).join('')}</div></div>`};
 const plane=`<div class="gta-pl">${[0,1,2,3,4].map(col).join('')}</div>`;
 const anim=red?'':`<animate attributeName="d" dur="14s" repeatCount="indefinite" values="${GTA_V}" calcMode="spline" keyTimes="0;.2;.4;.6;.8;1" keySplines=".5 0 .2 1;.5 0 .2 1;.5 0 .2 1;.5 0 .2 1;.5 0 .2 1"/>`;
 const id='gtaMk'+Math.random().toString(36).slice(2,7);
 w.classList.add('gt-ad');
 w.innerHTML=`<svg width="0" height="0" style="position:absolute"><defs><clipPath id="${id}" clipPathUnits="objectBoundingBox"><path d="${GTA_D}">${anim}</path></clipPath></defs></svg>
 <div class="gta"><div class="gta-out">${plane}</div><div class="gta-win" style="clip-path:url(#${id})"><div class="gta-in">${plane}</div></div>
 <svg class="gta-rim" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path class="gta-rs" d="${GTA_D}">${anim}</path><path class="gta-rl" d="${GTA_D}">${anim}</path></svg></div>`}
function gateMsg(t,ok){const m=document.getElementById('gtMsg');if(m){m.textContent=t;m.className='gt-m'+(ok?' ok':t?' no':'')}}
/* 12/15 David: QA 기간에는 아무 코드나 넣어도 통과(서버 invite_only도 꺼서 가입 때 코드를 묻지 않음). 베타 초대제로 돌아갈 때 false로.
   12/23 David: 자격시험 공개와 함께 false. 서버 app_config invite_only도 on */
const GATE_ANY=false;
async function gateTry(auto){if(GATE.busy)return;const i=document.getElementById('gtIn');const c=(i&&i.value||'').trim().toUpperCase();
 if(GATE_ANY){gateMsg('QA 기간이라 아무 코드나 들어가요',true);try{sessionStorage.removeItem('dc_onb_ss')}catch(e){}try{track('gate_pass',{m:{auto:!!auto,qa:1}})}catch(e){}setTimeout(()=>gateOkCode(c,''),auto?500:350);return}
 if(c.length<8){if(!auto)gateMsg('초대 코드 8자리를 넣어 주세요');return}
 GATE.busy=true;const b=document.getElementById('gtGo');if(b)b.disabled=true;
 try{const r=await rpc('invite_gate',{c,sid:(()=>{try{return localStorage.getItem('dcSid')||''}catch(x){return ''}})()});
  if(r&&r.ok){if(r.qa){try{localStorage.setItem(QA_KEY,c)}catch(x){}r.by='__qa'}gateMsg(r.qa?'QA 기기로 확인했어요. 다음부터는 왼쪽 위 로고만 누르면 돼요':`${r.by} 님의 초대 코드예요`,true);try{sessionStorage.removeItem('dc_onb_ss')}catch(e){}
   track('gate_pass',{m:{auto:!!auto}});setTimeout(()=>gateOkCode(c,r.by||'',r.has),auto?700:450)}
  else{const w=r&&r.why;gateMsg(w==='used'?'이미 계정이 만들어진 초대 코드예요. 내 계정이면 아래에서 로그인해 주세요':w==='expired'?'기간이 지난 초대 코드예요':'쓸 수 없는 코드예요. 다시 확인해 주세요');
   if(w==='used'||w==='expired'){try{localStorage.removeItem('dcInvite')}catch(x){}}track('gate_fail',{m:{why:w||''}})}}
 catch(e){gateMsg('잠시 연결이 불안정해요. 다시 눌러 주세요')}
 finally{GATE.busy=false;if(b)b.disabled=false}}
/* 12/14 David: 초대 코드가 없는 사람은 대기 명단(이메일 + 필수 동의). 서버 waitlist_join, 같은 이메일은 한 번만 */
let GTW=false;async function gateWait(){if(GTW)return;const e=document.getElementById('gtWlE'),a=document.getElementById('gtWlA'),m=document.getElementById('gtWlM'),say=(t,ok)=>{if(m){m.textContent=t;m.className='gt-m'+(ok?' ok':t?' no':'')}};
 const v=(e&&e.value||'').trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){say('이메일 주소를 확인해 주세요');return}if(!a||!a.checked){say('알림을 받으려면 동의가 필요해요');return}
 GTW=true;try{const r=await rpc('waitlist_join',{email:v,sid:localStorage.getItem('dcSid')||null,src:typeof EXM!=='undefined'&&EXM.wait?'exam':'gate',agree:true});
  if(r&&r.ok){try{localStorage.setItem(GTW_K,'1')}catch(x){}say('신청했어요. 승인되면 메일로 초대 코드가 가요',true);track('wait_join',{});const f=document.getElementById('gtWl');if(f){f.querySelectorAll('input,button').forEach(x=>x.disabled=true);f.classList.add('ok')}}
  else say(r&&r.why==='limit'?'오늘은 더 신청할 수 없어요. 내일 다시 해 주세요':'신청하지 못했어요. 다시 눌러 주세요')}catch(x){say('잠시 연결이 불안정해요. 다시 눌러 주세요')}finally{GTW=false}}
function gatePass(){const g=document.getElementById('gate');if(g)g.remove();document.documentElement.classList.remove('gt-on');
 /* 12/14 David: 공유 링크(?invite=코드#판, #a/배우 등)로 들어와 통과하면 그 화면을 그대로 보여 줌. DNA 분석 첫 화면은 홈 주소로 들어올 때만 */
 try{const h=location.hash||'';if(h&&h!=='#'&&h!=='#cast'&&h!=='#home'){try{sessionStorage.setItem('dc_onb_ss','1')}catch(x){}return}}catch(e){}
 try{if(typeof USER!=='undefined'&&USER)return;if(typeof closeOnb==='function'&&document.getElementById('onb'))return;if(typeof openOnb==='function')openOnb()}catch(e){}}
/* 처음 그릴 때 바로 덮어서 투표 화면이 비치지 않게. 그다음 서버에 초대제가 켜져 있는지 확인 */
/* 12/13 David: 초대 코드를 이미 통과한 사람이 로그인 없이 다시 오면(새 세션) 첫 화면은 "로그인할지, 게스트로 이어 갈지". 분석해 둔 명함이 있으면 게스트 명함과 계정 명함을 함께 보여 줌. 게스트로 이어 가면 분석을 안 했으면 분석 첫 화면, 했으면 바로 캐스팅 */
function gateAuthed(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)&&localStorage.getItem(k))return true}}catch(e){}return false}
function gateBackNeed(){return false;/* 12/15 David: 다시 오셨네요 화면 없앰. 돌아온 사람은 바로 최애 페이지로(live_entry.js) */try{if(!localStorage.getItem(GATE.k)||gateAuthed())return false;if((localStorage.getItem('dcSid')||'').startsWith('qa_')||/[?&](vsfx|invite)=/.test(location.search))return false;if(sessionStorage.getItem('dc_back_ss'))return false;if(sessionStorage.getItem('dc_dna_st'))return false;const h=location.hash||'';return h===''||h==='#'||h==='#cast'}catch(e){return false}}
function gateBack(){if(document.getElementById('gate'))return;let C=null;try{C=(JSON.parse(localStorage.getItem('dc_dna')||'{}')).card||null}catch(e){}
 try{sessionStorage.setItem('dc_onb_ss','1')}catch(e){}
 const g=document.createElement('div');g.id='gate';g.className='back';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','gtH');
 const card=C&&typeof dnaCardHTML==='function'?`<div class="gt-cards">${dnaCardHTML(C,{tier:'guest'})}<p class="gt-up">계정으로 이어 가면 이름, 사진, 이메일이 새겨진 명함으로 바뀌어요</p>${dnaCardHTML(C,{tier:'sample'})}</div>`:'';
 g.innerHTML=`<div class="oh-wall" aria-hidden="true" id="gtWall"></div><div class="gt-dim" aria-hidden="true"></div><div class="gt-in gt-bk">
  <h1 id="gtH">다시 오셨네요</h1><p class="gt-s">${C?'지난번 캐스팅 DNA 분석 결과가 이 기기에 남아 있어요. 어떻게 이어 갈까요?':'로그인해서 이어 가거나, 게스트로 바로 둘러볼 수 있어요'}</p>${card}
  <div class="gt-acc col"><button class="lg g gt-b" data-act="google" data-nokko="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>구글 계정으로 로그인해 이어가기</button><button class="lg kko gt-b" data-act="kakao" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4C6.5 4 2 7.4 2 11.6c0 2.7 1.8 5 4.6 6.4l-.9 3.4c-.1.3.3.6.6.4l4-2.6c.6.1 1.1.1 1.7.1 5.5 0 10-3.4 10-7.7S17.5 4 12 4z"/></svg>카카오 계정으로 로그인해 이어가기</button></div>
  <button class="gt-guest" data-act="gt-guest">게스트로 계속하기<small>${C?'게스트 명함과 기록은 이 기기에만 남아요':'가입 없이 바로, 기록은 이 기기에만'}</small></button>
  <img class="gt-logo sm gt-foot" src="brand/icon-192.png?v=2" alt="캐스트버스 CASTVERSE" width="64" height="64">
 </div>`;
 document.body.appendChild(g);document.documentElement.classList.add('gt-on');track('gate_back_view',{m:{dna:!!C}});gateWall();try{kkoCheck().then(on=>{const k=g.querySelector('[data-act="kakao"]');if(on&&k)k.hidden=false})}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('#gate [data-act="gt-guest"]');if(!b)return;e.preventDefault();let C=null;try{C=(JSON.parse(localStorage.getItem('dc_dna')||'{}')).card;sessionStorage.setItem('dc_back_ss','1')}catch(x){}
 track('gate_back_guest',{m:{dna:!!C}});const g=document.getElementById('gate');if(g)g.remove();document.documentElement.classList.remove('gt-on');
 if(!C){try{sessionStorage.removeItem('dc_onb_ss');if(typeof openOnb==='function')openOnb()}catch(x){}}});
/* 12/17 David: 로그인을 권하는 질문은 숨김. 다시 온 게스트도 "다시 오셨네요" 로그인 화면 없이 바로(되돌리기 GATE_BACK_ON=true) */
const GATE_BACK_ON=false;
if(GATE_BACK_ON&&gateOk()&&gateBackNeed())gateBack();
/* 12/23 David: 친구가 보낸 배역 하나는 초대장 없이(live_share2.js slHold). 고른 뒤 더 보려 하면 gateOpen */
if(!gateOk()){if(!(typeof slHold==='function'&&slHold()))gateOpen();(async()=>{try{const s=typeof invSt==='function'?await invSt():await rpc('invite_status',{});if(s&&s.only===false&&!GATE_ANY){if(typeof slHeld==='function'&&slHeld())SL.off=true;else gatePass()}}catch(e){}})()}
/* 입구에서 구글 로그인을 하고 돌아오면 세션이 생겨 다음부터 통과. 같은 화면에서 로그인 상태가 되면 입구를 걷음 */
(function(){const w=()=>{if(typeof sb==='undefined'||!sb.auth){setTimeout(w,300);return}sb.auth.onAuthStateChange((e,s)=>{if(s&&s.user&&document.getElementById('gate')){const g=document.getElementById('gate');g.remove();document.documentElement.classList.remove('gt-on')}})};w()})();
(function(){const st=document.createElement('style');st.textContent=`
html.gt-on,html.gt-on body{overflow:hidden}
/* 12/23: 덮개 뒤 화면 사진은 덮개가 걷힌 뒤에 받음 */
html.gt-on .wrap [style*="background-image"]{background-image:none!important}
body:has(#fstov) .wrap [style*="background-image"]{background-image:none!important}
#gate{position:fixed;inset:0;z-index:10000;background:#0A0A0B;color:#F4F1E8;overflow-y:auto;overflow-x:hidden;display:flex}
#gate .oh-wall{opacity:0;transition:opacity 1.2s}#gate .oh-wall.on{opacity:.3}
/* A안 로고 모핑 창(12/13 David): 창 모양은 SVG clipPath(objectBoundingBox) d 애니메이션, 포스터 벽은 3D로 기운 평면 */
/* 12/25: 창이 화면에 붙어 있으면 스크롤할 때 소개 글이 포스터 위로 올라와 안 읽힘. 글과 함께 움직이게 */#gate .oh-wall.gt-ad{position:absolute;inset:0;height:100vh}.oh-wall.gt-ad{display:block;gap:0;transform:none;filter:none;overflow:hidden;background:radial-gradient(ellipse 80% 55% at 50% 22%,#22201C 0%,#121110 60%,#0A0A0B 100%)}#gate .oh-wall.gt-ad.on,.oh-wall.gt-ad{opacity:1}
  .gt-ad .gta{position:absolute;left:50%;top:1.5vh;width:min(80vw,calc(var(--appw,480px)*.8),40vh);aspect-ratio:1;transform:translateX(-50%)}
  .gt-ad .gta-out,  .gt-ad .gta-win{position:absolute;inset:-28%;perspective:900px;overflow:hidden}
  .gt-ad .gta-out{inset:-60% -40%;opacity:.16;filter:grayscale(1) blur(2px)}
.gt-ad .gta-win{inset:0;background:#0E0D0C}
  .gt-ad .gta-in{position:absolute;inset:-18%}
  .gt-ad .gta-out .gta-pl{position:absolute;inset:0}
  .gt-ad .gta-pl{position:absolute;inset:0;display:flex;gap:3%;justify-content:center;transform:rotateX(30deg) rotateZ(-12deg) scale(1);transform-style:preserve-3d}
  .gt-ad .gta-col{flex:0 0 17%;overflow:visible}
  .gt-ad .gta-run{display:flex;flex-direction:column;gap:12px;animation:gtaRun linear infinite}
@keyframes gtaRun{from{transform:translateY(0)}to{transform:translateY(-50%)}}
  .gt-ad .gta-p{position:relative;display:block;aspect-ratio:2/3;border-radius:7px;transform:translateZ(14px);
 box-shadow:0 1px 0 #2C2A26,0 2px 0 #23211E,0 3px 0 #1B1A18,0 4px 0 #141311,8px 18px 18px -2px rgba(0,0,0,.7),16px 34px 34px -10px rgba(0,0,0,.55)}
  .gt-ad .gta-p i{position:absolute;inset:0;border-radius:inherit;background-size:cover;background-position:center;overflow:hidden}
  .gt-ad .gta-p::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(125deg,rgba(255,255,255,.26) 0%,rgba(255,255,255,.06) 22%,rgba(255,255,255,0) 45%,rgba(0,0,0,.18) 100%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),inset 0 -10px 18px rgba(0,0,0,.25)}
  .gt-ad .gta-rim{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
  .gt-ad .gta-rs{fill:none;stroke:rgba(0,0,0,.9);stroke-width:34px;vector-effect:non-scaling-stroke;filter:blur(8px)}
  .gt-ad .gta-rl{fill:none;stroke:rgba(255,122,26,.8);stroke-width:1.6px;vector-effect:non-scaling-stroke;filter:drop-shadow(0 0 6px rgba(255,122,26,.35))}
.oh .oh-wall.gt-ad{inset:0}.oh .gt-ad .gta{top:7vh;width:min(68vw,calc(var(--appw,480px)*.68))}
@media (prefers-reduced-motion:reduce){.gt-ad .gta-run{animation:none}}
#gate .gt-dim{position:absolute;inset:0;height:100vh;pointer-events:none;background:linear-gradient(180deg,rgba(10,10,11,.05) 0%,rgba(10,10,11,.35) 28%,rgba(10,10,11,.86) 52%,#0A0A0B 78%)}
#gate .gt-in{position:relative;z-index:1}
html:not(.nosk) body #gate{background:#0A0A0B!important}
/* 한 화면: 글과 버튼이 차지하고 남는 높이를 포스터 창이 가짐(--gw). 2단계는 버튼이 셋이라 더 남겨 둠 */
#gate.one{--gw:clamp(90px,min(80vw,calc(var(--appw,480px)*.8),calc(100vh - 412px)),400px)}#gate.one:has(#gtSt2:not([hidden])){--gw:clamp(90px,min(80vw,calc(var(--appw,480px)*.8),calc(100vh - 450px)),400px)}#gate.one:has(#gtWl:not([hidden])){--gw:clamp(90px,min(80vw,calc(var(--appw,480px)*.8),calc(100vh - 454px)),400px)}
/* 큰 휴대폰은 남는 높이를 위아래로 나눔(--go) */
#gate.one{--go:max(0px,calc((100vh - var(--gw) - 440px)*.42))}#gate.one .gt-ad .gta{width:var(--gw);top:calc(1.5vh + var(--go))}#gate.one .gt-in.gt-bk{padding:calc(var(--gw) + 3vh + var(--go)) 24px 20px}
#gate .gt-f[hidden],#gate .gt-m[hidden]{display:none}#gate.one .gt-m:empty{display:none}
#gate .gt-2{display:flex;gap:10px;width:100%}#gate .gt-2 .gt-lnk{flex:1;margin:0;padding:8px 6px;white-space:nowrap}
#gate #gtSt2:not(.have) .gt-gst{display:none}
#gate #gtWhat{width:100%}#gate #gtWhat[hidden],#gate #gtH2[hidden]{display:none}
#gate .gt-rot{width:100%;cursor:pointer;-webkit-tap-highlight-color:transparent}#gate .gt-sls{display:grid}
#gate .gt-sl{grid-area:1/1;opacity:0;visibility:hidden;transform:translateY(6px);transition:opacity .35s,transform .35s,visibility 0s .35s;word-break:keep-all}#gate .gt-sl.on{opacity:1;visibility:visible;transform:none;transition:opacity .45s .2s,transform .45s .2s,visibility 0s .2s}
#gate .gt-sl small{display:block;font-size:12px;font-weight:700;color:rgba(244,241,232,.6)}#gate .gt-sl h1{margin:2px 0 8px;white-space:nowrap}
#gate .gt-sl b{display:block;color:#F4F1E8;font-size:14px;line-height:1.45;font-weight:700;text-wrap:balance}#gate .gt-sl p{margin:3px 0 0;font-size:13px;line-height:1.45;color:rgba(244,241,232,.7);text-wrap:balance}
#gate .gt-dots{display:flex;gap:6px;justify-content:center;width:100%;margin:0;padding:10px 0 2px;background:none!important;border:0;box-shadow:none!important;cursor:pointer}#gate .gt-dots i{width:6px;height:6px;border-radius:3px;background:rgba(244,241,232,.25);transition:width .3s}#gate .gt-dots i.on{width:16px;background:#F4F1E8}
@media (prefers-reduced-motion:reduce){#gate .gt-sl,#gate .gt-sl.on{transition:none;transform:none}}
#gate .gt-in{margin:auto;width:100%;max-width:var(--appw,480px);padding:40px 24px 32px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px}
#gate .gt-logo{width:132px;height:132px;border-radius:30px;filter:drop-shadow(0 8px 28px rgba(255,122,26,.25))}#gate .gt-logo.sm{width:88px;height:88px;border-radius:22px}#gate .gt-in.gt-bk{margin:0 auto;padding-top:calc(min(80vw,calc(var(--appw,480px)*.8),40vh) + 4vh)}#gate .gt-logo.gt-foot{width:64px;height:64px;border-radius:16px;margin-top:10px;filter:drop-shadow(0 6px 18px rgba(255,122,26,.2))}
#gate .gt-cards{width:100%;text-align:left}#gate .gt-cards .dnc-wrap:first-child{width:86%;margin:0 auto;opacity:.92}
#gate .gt-up{margin:12px 0 0;font-size:13px;font-weight:700;color:#E9CF8C;text-align:center}
#gate .gt-acc.col{flex-direction:column;margin-top:8px}
#gate .gt-guest{width:100%;min-height:52px;border-radius:14px;border:1px solid rgba(244,241,232,.2);background:none;color:#F4F1E8;font:700 15px inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:8px}#gate .gt-guest small{font-size:11px;font-weight:500;color:rgba(244,241,232,.55)}
#gate h1{margin:6px 0 0;font-size:24px;line-height:1.35}
#gate .gt-s{margin:0;color:rgba(244,241,232,.72);font-size:14px;line-height:1.5}
#gate .gt-f{width:100%;display:flex;flex-direction:column;gap:10px;margin-top:6px}
#gate #gtIn{width:100%;box-sizing:border-box;height:56px;border-radius:14px;border:1.5px solid rgba(244,241,232,.2);background:#141414;color:#F4F1E8;font:700 22px/1 ui-monospace,Menlo,monospace;letter-spacing:.28em;text-align:center;outline:none}
#gate #gtIn:focus{border-color:#FF7A1A}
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
#gate .gt-wlt{margin-top:14px;background:none;border:0;color:rgba(244,241,232,.7);font-size:13px;padding:8px;cursor:pointer}#gate .gt-wlt b{color:var(--info,#F4F1E8);text-decoration:underline;text-underline-offset:3px;font-weight:600}#gate .gt-wl{width:100%;display:flex;flex-direction:column;gap:8px;margin-top:4px}#gate .gt-wl[hidden],#gate .gt-wl.ok .gt-wlc,#gate .gt-wl.ok .gt-wlb2{display:none}#gate .gt-wls{margin:0;font-size:13px;color:rgba(244,241,232,.75);text-align:center}#gate .gt-wl input[type=email]{height:52px;border-radius:14px;border:1px solid rgba(244,241,232,.25);background:rgba(0,0,0,.45);color:#F4F1E8;font-size:16px;padding:0 14px}#gate .gt-wlc{display:flex;gap:8px;align-items:flex-start;font-size:12px;line-height:1.5;color:rgba(244,241,232,.7);text-align:left}#gate .gt-wlc input{margin-top:3px;width:18px;height:18px;flex:none;accent-color:var(--cta,#FF7A1A)}#gate .gt-wlb{height:52px;border-radius:14px}#gate .gt-n{margin:10px 0 0;color:rgba(244,241,232,.45);font-size:12px;line-height:1.5}
#gate .gt-st{width:100%;display:flex;flex-direction:column;align-items:center;gap:12px}#gate .gt-st[hidden]{display:none}
#gate .gt-f .b.big{height:52px;border-radius:14px;width:100%}
#gate .gt-wlb2{height:50px;border-radius:14px;border:1px solid rgba(244,241,232,.25);background:rgba(20,20,20,.8);color:#F4F1E8;font:600 15px inherit;cursor:pointer}
#gate .gt-lnk{margin-top:6px;background:none;border:0;color:rgba(244,241,232,.72);font-size:13px;padding:10px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
#gate .gt-back{align-self:flex-start;background:none;border:0;color:rgba(244,241,232,.6);font-size:13px;padding:4px 0;cursor:pointer}
#gate .gt-chip{margin:0;display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:#1C1C1C;border:1px solid rgba(244,241,232,.15);font-size:12px;color:#F4F1E8}#gate .gt-chip[hidden]{display:none}
#gate .gt-chip svg{width:12px;height:12px;fill:none;stroke:#FF7A1A;stroke-width:1.8}
/* 12/17 David: 로그인 부담을 줄이려고 게스트로 둘러보기를 맨 위, 같은 크기의 주 버튼으로 */#gate #gtGuest{background:#FF7A1A;color:#0A0A0A;border:0;font-weight:700}#gate #gtGuest[hidden]{display:none}/* 12/17 David: 로그인 버튼은 채우기 없이 같은 회색 테두리, 글자색만 다르게(게스트 네온, 내 AI 퍼플, 구글 그대로, 카카오 노랑) */#gate #gtSt2 .gt-acc .gt-b{background:transparent!important;border:1.5px solid rgba(244,241,232,.28)!important;box-shadow:none!important;font-weight:700}#gate #gtSt2 #gtGuest{color:#FF7A1A!important}#gate #gtSt2 .gt-ai{color:#B9A8FF!important}#gate #gtSt2 [data-act="kakao"]{color:#FEE500!important}#gate #gtSt2 [data-act="kakao"] svg path{fill:#FEE500!important}#gate #gtH2{outline:none}#gate #gtSt2 .gt-b{min-height:54px;font-size:16px}#gate #gtSt2 .gt-n{margin:0}
#gate .gt-qlogo{position:absolute;top:14px;left:16px;z-index:3;width:44px;height:44px;padding:0;border:0;background:none;border-radius:12px;cursor:pointer;filter:drop-shadow(0 4px 12px rgba(0,0,0,.5))}#gate .gt-qlogo img{width:44px;height:44px;border-radius:12px;display:block}#gate .gt-qlogo:active{transform:scale(.92)}
#gate .gt-f #gtGo{height:52px;border-radius:14px;width:100%;background:#FF7A1A;color:#0A0A0A;border:0;font-weight:700;font-size:16px;cursor:pointer}#gate .gt-f #gtGo:disabled{opacity:.6}
#gate #gtIn::placeholder{letter-spacing:.04em;font:500 17px/1 -apple-system,system-ui,sans-serif;color:rgba(244,241,232,.4)}
`;document.body.appendChild(st)})();

/* 12/16 David: 입구와 "다시 오셨네요" 화면 로고를 2초 안에 5번 누르면 기기 초기화(cvReset, live_body.html). 홈 화면 앱은 주소창이 없어 ?reset=1을 못 쓰기 때문 */
(function(){let n=0,t0=0;document.addEventListener('click',e=>{if(!e.target.closest('#gate .gt-logo'))return;const now=Date.now();if(now-t0>2000)n=0;if(!n)t0=now;n++;if(n>=5){n=0;try{window.cvReset&&window.cvReset()}catch(x){}}})})();

/* 12/16 David: 로그인 전에는 페이지 맨 아래 약관 줄 끝에 "이 기기 기록 지우기"(cvReset). 로그인 중에는 숨김 */
const GATE_RST_LINK=true;/* 12/23 David: QA가 끝날 때까지 켜 둠. 끄면 약관 줄과 게스트 나 탭(live_me3.js) 두 곳에서 함께 사라짐 */
(function(){const paint=()=>{const s=document.getElementById('cvRst');if(!s)return;const on=GATE_RST_LINK&&!(typeof USER!=='undefined'&&USER);if(s.hidden===on)s.hidden=!on};
 paint();setInterval(()=>{if(!document.hidden)paint()},1500);
 document.addEventListener('click',e=>{if(!e.target.closest('[data-act="cvreset"]'))return;e.preventDefault();try{window.cvReset&&window.cvReset()}catch(x){}})})();
