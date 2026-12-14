/* ================= 12/13 David: 초대 코드 입구 =================
   castverse.app 첫 화면은 투표가 아니라 초대 코드 입력. 코드를 확인한 기기만 로그인 전 첫 화면(캐스팅 DNA 분석, 로그인)으로 들어감.
   - 로그인해 있는 사람(브라우저에 Supabase 세션이 있음)은 바로 통과
   - ?invite=코드 로 들어오면 코드를 채워 두고 확인만 누르면 됨(live_c2.js가 dcInvite에 저장)
   - 코드는 여기서 쓰지(소진하지) 않고 확인만. 실제 가입할 때 닉네임 창이 같은 코드로 invite_redeem
   - QA(방문 번호가 qa_로 시작, ?vsfx)는 통과. 서버 invite_status가 초대제를 끄면 입구도 사라짐 */
const GATE={k:'dc_gate',busy:false};
function gateOk(){try{if(localStorage.getItem(GATE.k))return true;if((localStorage.getItem('dcSid')||'').startsWith('qa_'))return true;if(/[?&]vsfx=/.test(location.search))return true;
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)&&localStorage.getItem(k))return true}}catch(e){}return false}
function gateOpen(){if(document.getElementById('gate'))return;const code=(()=>{try{return localStorage.getItem('dcInvite')||''}catch(e){return ''}})();
 const g=document.createElement('div');g.id='gate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','gtH');
 g.innerHTML=`<div class="gt-in">
  <img class="gt-logo" src="brand/icon-512.png" alt="캐스트버스 CASTVERSE" width="132" height="132">
  <h1 id="gtH">캐스트버스는 지금<br>초대로만 열려 있어요</h1>
  <p class="gt-s">내가 고른 배우로 다시 만드는 드라마와 영화. 친구에게 받은 초대 코드를 넣어 주세요</p>
  <form class="gt-f" autocomplete="off"><input id="gtIn" inputmode="latin" maxlength="12" placeholder="초대 코드 8자리" aria-label="초대 코드" value="${esc(code)}" autocapitalize="characters" spellcheck="false"><button class="b buy big" id="gtGo" type="submit">입장하기</button></form>
  <p class="gt-m" id="gtMsg" aria-live="polite"></p>
  <div class="gt-acc"><small>이미 계정이 있어요</small><button class="lg g" data-act="google"><span class="gdot"></span>구글로 로그인</button></div>
  <p class="gt-n">초대 코드는 먼저 들어온 친구가 나 탭에서 나눠 줄 수 있어요. 소식은 인스타그램 @castverse.app, X @castverse_app</p>
 </div>`;
 document.body.appendChild(g);document.documentElement.classList.add('gt-on');track('gate_view',{m:{pre:!!code}});
 const i=g.querySelector('#gtIn');i.addEventListener('input',()=>{i.value=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'');gateMsg('')});
 g.querySelector('form').addEventListener('submit',e=>{e.preventDefault();gateTry()});
 if(code.length>=8)gateTry(true);else setTimeout(()=>{try{i.focus()}catch(e){}},300)}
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
if(!gateOk()){gateOpen();(async()=>{try{const s=typeof invSt==='function'?await invSt():await rpc('invite_status',{});if(s&&s.only===false)gatePass()}catch(e){}})()}
/* 입구에서 구글 로그인을 하고 돌아오면 세션이 생겨 다음부터 통과. 같은 화면에서 로그인 상태가 되면 입구를 걷음 */
(function(){const w=()=>{if(typeof sb==='undefined'||!sb.auth){setTimeout(w,300);return}sb.auth.onAuthStateChange((e,s)=>{if(s&&s.user&&document.getElementById('gate')){const g=document.getElementById('gate');g.remove();document.documentElement.classList.remove('gt-on')}})};w()})();
(function(){const st=document.createElement('style');st.textContent=`
html.gt-on,html.gt-on body{overflow:hidden}
#gate{position:fixed;inset:0;z-index:10000;background:radial-gradient(120% 80% at 50% 0%,#1b1f0b 0%,#0A0A0A 60%);color:#F4F1E8;overflow-y:auto;display:flex}
#gate .gt-in{margin:auto;width:100%;max-width:var(--appw,480px);padding:40px 24px 32px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px}
#gate .gt-logo{width:132px;height:132px;border-radius:30px;filter:drop-shadow(0 8px 28px rgba(212,255,58,.25))}
#gate h1{margin:6px 0 0;font-size:24px;line-height:1.35}
#gate .gt-s{margin:0;color:rgba(244,241,232,.72);font-size:14px;line-height:1.5}
#gate .gt-f{width:100%;display:flex;flex-direction:column;gap:10px;margin-top:6px}
#gate #gtIn{width:100%;box-sizing:border-box;height:56px;border-radius:14px;border:1.5px solid rgba(244,241,232,.2);background:#141414;color:#F4F1E8;font:700 22px/1 ui-monospace,Menlo,monospace;letter-spacing:.28em;text-align:center;outline:none}
#gate #gtIn:focus{border-color:#D4FF3A}
#gate #gtGo{width:100%}
#gate .gt-m{min-height:20px;margin:0;font-size:13px;color:rgba(244,241,232,.6)}#gate .gt-m.ok{color:#F4F1E8}#gate .gt-m.no{color:#FF4F7B}
#gate .gt-acc{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:4px}#gate .gt-acc small{color:rgba(244,241,232,.6);font-size:12px}#gate .gt-acc .lg{padding:8px 14px;font-size:13px;min-height:40px}
#gate .gt-n{margin:10px 0 0;color:rgba(244,241,232,.45);font-size:12px;line-height:1.5}
`;document.head.appendChild(st)})();
