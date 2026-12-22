/* ===== 12/17 David: 게스트 기록 저장(DB 357, 시안 "Castverse 게스트 저장 버튼과 저장 코드 시안")
   - 하단 탭: 로그인 전에도 "나"(예전 "로그인"). 이 기기에만 있는 기록이 있으면 탭에 핑크 점
   - 나 탭(로그인 전) 맨 위 저장 카드: 이 기기의 배역 표, 팬, 응원 수 + "기록 저장하기" + "저장 코드로 이어 하기"
   - 저장 방법 네 가지: 구글, 카카오(켜졌을 때), 내 AI(#agent 연결 안내, 동의 화면의 "게스트로 AI만 연결"), 저장 코드
   - 저장 코드: 익명 로그인(캡차) → save_member_start(member_kind saved, 테스트 표시 없음) → 기기 표와 최애를 계정으로 → save_code_issue(CAST-XXXX-XXXX, 서버에는 해시만)
   - 되찾기: Edge Function devopen {code}가 저장 코드(여러 번) 또는 AI에게 받은 6자리 코드(10분, 한 번)로 같은 계정 로그인. IP당 하루 10번
   - 저장 권유는 세 순간에 한 번씩만: 첫 화제 판 정리, 기기 표 10개, 7일 넘게 지나 돌아왔을 때(dc_sv_m)
   - 되돌리기: SV_ON=false */
const SV_ON=true,SV={busy:false};
function svCnt(){let v=0,f=0,c=0,d=0;try{v=pend().length}catch(e){}try{d=Object.keys(gDk()).length}catch(e){}try{f=favLocal().length}catch(e){}
 try{c=Object.keys(JSON.parse(localStorage.getItem('dc_gcheer')||'{}')).length}catch(e){}return {v,f,c,d,n:v+f+c+d}}
function svGuest(){return typeof USER==='undefined'||!USER}
function svSaved(){return typeof PROF!=='undefined'&&PROF&&PROF.member_kind==='saved'}
function svM(k){try{const o=JSON.parse(localStorage.getItem('dc_sv_m')||'{}');return !!o[k]}catch(e){return false}}
function svMSet(k){try{const o=JSON.parse(localStorage.getItem('dc_sv_m')||'{}');o[k]=Date.now();localStorage.setItem('dc_sv_m',JSON.stringify(o))}catch(e){}}

/* ---- 하단 탭 이름과 점 ---- */
if(SV_ON){const f=navItems;navItems=function(){const a=f.apply(this,arguments);try{const L=a[a.length-1];if(L&&L[1]==='로그인')L[1]='나'}catch(e){}return a}
 const g=renderTabbar;renderTabbar=function(){g.apply(this,arguments);try{const on=svGuest()&&svCnt().n>0;
  ['#tabbar','#gnav'].forEach(s=>{const as=document.querySelectorAll(s+' a');const a=as[as.length-1];if(!a)return;a.classList.toggle('sv-dot',on);
   if(on)a.setAttribute('aria-label','나, 이 기기에만 저장된 기록이 있어요');else if(a.getAttribute('aria-label')==='나, 이 기기에만 저장된 기록이 있어요')a.removeAttribute('aria-label')})}catch(e){}}}

/* ---- 나 탭 저장 카드 ---- */
function svCardHTML(){const k=svCnt(),st=(n,l)=>`<span><b>${n}</b><small>${l}</small></span>`;
 return `<section id="svCard" class="sv-card"><small class="sv-k">내 기록</small>
 <h2>${k.n?'이 기기에만 저장돼 있어요':'고른 기록이 이 기기에 쌓여요'}</h2>
 <p>${k.n?'브라우저 기록을 지우거나 기기를 바꾸면 사라질 수 있어요. 저장해 두면 어디서든 이어 할 수 있어요.':'배역을 고르고 팬이 되면 여기에 모여요. 저장해 두면 다른 기기에서도 이어 할 수 있어요.'}</p>
 <div class="sv-st">${st(k.v,'배역 표')}${st(k.f,'최애')}${st(k.c,'응원')}</div>
 <button class="sv-go" data-act="sv-open">기록 저장하기</button>
 <button class="sv-lk" data-act="sv-restore">저장 코드로 이어 하기</button></section>`}
function svMount(){if(!SV_ON)return;const pg=document.querySelector('#page .pg.melogin');
 if(pg&&svGuest()){const old=pg.querySelector('#svCard');const h=svCardHTML();if(!old){pg.insertAdjacentHTML('afterbegin',h);pg.classList.add('sv-on');track('save_view',{m:{n:svCnt().n}})}
  else if(old.outerHTML!==h)old.outerHTML=h}
 const up=document.querySelector('#page .pg.user');
 if(up&&svSaved()&&typeof PAGE!=='undefined'&&PAGE&&PAGE.kind==='u'&&PROF&&PAGE.nick===PROF.nickname&&!up.querySelector('#svMine')){
  const at=up.querySelector('#meNew')||up.firstElementChild;const w=document.createElement('section');w.id='svMine';w.className='sv-card sv-mine';
  w.innerHTML=`<small class="sv-k">저장 코드 게스트</small><h2>기록이 저장돼 있어요</h2><p>다른 기기에서는 나 탭의 "저장 코드로 이어 하기"에 코드를 넣으면 같은 기록이 열려요. 코드를 잃어버렸으면 새로 만들어요. 새 코드를 만들면 예전 코드는 쓸 수 없어요.</p>
  <button class="sv-go" data-act="sv-newcode">새 저장 코드 만들기</button><button class="sv-lk" data-act="budlinksheet">구글로 이어서 더 안전하게</button>`;
  if(at&&at.parentNode===up)at.insertAdjacentElement('afterend',w);else up.prepend(w)}}
if(SV_ON){new MutationObserver(()=>{if(document.querySelector('#page .pg.melogin:not(:has(#svCard))')||(svSaved()&&document.querySelector('#page .pg.user:not(:has(#svMine))')))svMount()}).observe(document.documentElement,{subtree:true,childList:true});
 setInterval(()=>{if(document.querySelector('#page .pg.melogin #svCard'))svMount()},4000)}

/* ---- 공용 시트(입구 화면 위에도 뜨게 자체 겹) ---- */
function svSheet(html,cls){{const o=document.getElementById('svSh');if(o)o.remove()}const d=document.createElement('div');d.id='svSh';d.className='sv-sh'+(cls?' '+cls:'');d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
 d.innerHTML=`<div class="sv-bd" data-act="sv-x"></div><div class="sv-pn"><button class="sv-x" data-act="sv-x" aria-label="닫기">✕</button>${html}</div>`;document.body.appendChild(d);
 requestAnimationFrame(()=>d.classList.add('on'));const f=d.querySelector('input,button.sv-go,button.sv-way');if(f)setTimeout(()=>f.focus(),60);return d}
function svClose(){const d=document.getElementById('svSh');if(!d)return;d.removeAttribute('id');d.classList.remove('on');d.classList.add('out');setTimeout(()=>d.remove(),330)}

/* ---- 저장 방법 네 가지(12/22 내 AI는 숨김, live_agent.js AIMENU_ON, docs/rules/2026-12-22-agent-ask-off.md. 이미 AI로 저장한 사람은 svRestore의 6자리 코드나 #open 링크로 돌아옴) ---- */
function svOpen(from){if(!svGuest()){if(svSaved())return svNewCode();toast('이미 계정에 저장되고 있어요');return}
 const k=svCnt(),kk=typeof KKO!=='undefined'&&KKO.on,w=(a,t,s,ic)=>`<button class="sv-way" data-act="${a}"><i aria-hidden="true">${ic}</i><span><b>${t}</b><small>${s}</small></span><em aria-hidden="true">›</em></button>`;
 svSheet(`<small class="sv-k">기록 저장하기</small><h2>${from==='need'?'이 기능은 기록을 저장하면 열려요':k.v?`지금까지 고른 ${k.v}배역,<br>어떻게 저장할까요?`:'어떻게 저장할까요?'}</h2>${from==='need'?'<p>로그인 없이 저장 코드만 받아도 돼요.</p>':''}
 <div class="sv-ways">${w('sv-g','구글로 저장','구글 계정으로 로그인하면 기록이 계정에 이어져요','<svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg>')}
 ${kk?w('sv-k2','카카오로 저장','카카오 계정으로 로그인하면 기록이 계정에 이어져요','<svg viewBox="0 0 24 24"><path fill="#FEE500" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>'):''}
 ${AIMENU_ON?w('sv-ai','내 AI로 저장','이메일 없이 Claude, ChatGPT 같은 내 AI 앱이 열쇠가 돼요','<svg viewBox="0 0 24 24" fill="none" stroke="#B9A8FF" stroke-width="1.8"><rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 15h5"/></svg>'):''}
 ${w('sv-code','로그인 없이 저장 코드 받기','이 기록만의 코드 CAST-XXXX-XXXX를 받아 두면 어디서든 이어 해요','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h.01M11 12h.01M15 12h.01"/></svg>')}</div>
 <p class="sv-fine">어느 방법이든 이 기기에서 고른 표와 최애가 그대로 옮겨져요.</p>`);track('save_open',{m:{from:from||'me',n:k.n}})}
function svProxy(a){svClose();const b=document.createElement('button');b.dataset.act=a;b.hidden=true;document.body.appendChild(b);b.click();setTimeout(()=>b.remove(),100)}

/* ---- 저장 코드 받기 ---- */
async function svCodeFlow(){if(SV.busy)return;SV.busy=true;track('save_way',{m:{w:'code'}});
 const d=svSheet(`<small class="sv-k">저장 코드 받기</small><h2>기록을 저장하는 중</h2><ol class="sv-prog"><li data-s="1">이 기기 확인</li><li data-s="2">게스트 기록 만들기</li><li data-s="3">고른 표와 최애 옮기기</li><li data-s="4">저장 코드 만들기</li></ol><p class="sv-fine" id="svMsg" aria-live="polite"></p>`,'busy');
 const step=n=>d.querySelectorAll('.sv-prog li').forEach(li=>{const s=+li.dataset.s;li.classList.toggle('done',s<n);li.classList.toggle('now',s===n)});
 try{step(1);if(!USER){let tk=null;try{tk=typeof tsToken==='function'?await tsToken():null}catch(e){}
   const r=await sb.auth.signInAnonymously(tk?{options:{captchaToken:tk}}:undefined);if(r.error)throw r.error;
   for(let i=0;i<20&&!(typeof USER!=='undefined'&&USER);i++)await new Promise(ok=>setTimeout(ok,150))}
  step(2);await rpc('save_member_start',{p_ver:typeof TERMS_VER!=='undefined'?TERMS_VER:'2026-12-16'});try{await refresh()}catch(e){}
  for(let i=0;i<20&&!(typeof PROF!=='undefined'&&PROF);i++)await new Promise(ok=>setTimeout(ok,150));
  step(3);try{if(pend().length)await flushPending()}catch(e){}try{ANC.favAt=0;ANC.pushed=false;await favLoad()}catch(e){}
  step(4);const c=await rpc('save_code_issue',{});step(5);track('save_done',{m:{w:'code'}});SV.busy=false;svTicket(c)}
 catch(e){SV.busy=false;const m=String((e&&(e.message||e.msg))||e||'');
  const t=/captcha/i.test(m)?'자동 가입 확인에 실패했어요. 잠시 뒤 다시 해 주세요':/rate|limit/i.test(m)?'지금은 저장할 수 없어요. 잠시 뒤 다시 해 주세요':(errMsg?errMsg(e):m)||'저장하지 못했어요';
  const g=document.getElementById('svMsg');if(g)g.textContent=t;else toast(t);
  try{if(USER&&!PROF&&USER.is_anonymous)await sb.auth.signOut()}catch(x){}}}
function svTicket(c){if(!c||!c.code)return;const code=c.code,url=c.url||('https://castverse.app/#save/'+code);
 svSheet(`<small class="sv-k">저장 완료</small><h2>이 코드가 내 기록의 열쇠예요</h2>
 <div class="sv-tk"><small>CASTVERSE 저장 코드</small><b id="svCode">${esc(code)}</b><span>${esc(PROF?PROF.nickname:'')}</span></div>
 <div class="sv-acts"><button class="sv-go" data-act="sv-copy" data-v="${esc(code)}">코드 복사</button><button class="sv-b2" data-act="sv-copy" data-v="${esc(url)}">링크 복사</button>${navigator.share?`<button class="sv-b2" data-act="sv-send" data-v="${esc(url)}" data-c="${esc(code)}">나에게 보내기</button>`:''}</div>
 <p class="sv-warn">이 코드가 있으면 누구나 이 기록을 열 수 있어요. 나만 볼 수 있는 곳(메모, 나에게 보내기)에 두고 다른 사람과 나누지 마세요. 캐스트버스는 코드를 다시 보여 줄 수 없어요. 잃어버리면 이 기기 나 탭에서 새 코드를 만들어요.</p>
 <button class="sv-lk" data-act="sv-x">다 적어 뒀어요</button>`,'tk');try{renderTabbar()}catch(e){}}
async function svNewCode(){if(SV.busy)return;SV.busy=true;try{const c=await rpc('save_code_issue',{});SV.busy=false;track('save_recode',{});svTicket(c)}catch(e){SV.busy=false;toast(errMsg?errMsg(e):'코드를 만들지 못했어요')}}

/* ---- 저장 코드로 이어 하기 ---- */
function svRestore(pre){track('restore_open',{m:{pre:!!pre}});
 svSheet(`<small class="sv-k">이어 하기</small><h2>저장 코드로 이어 하기</h2>
 <p>저장할 때 받은 CAST로 시작하는 코드, 또는 내 AI에게 받은 6자리 숫자 코드를 넣어요.</p>
 <form id="svRf" autocomplete="off"><input id="svRi" maxlength="20" autocapitalize="characters" spellcheck="false" placeholder="CAST-XXXX-XXXX 또는 123 456" aria-label="저장 코드" value="${esc(pre||'')}"><button class="sv-go" type="submit">기록 찾기</button></form>
 <p class="sv-fine" id="svRm" aria-live="polite">${svCnt().n?'지금 이 기기에서 고른 표와 최애도 찾은 기록에 합쳐져요.':''}</p>`);
 document.getElementById('svRf').addEventListener('submit',e=>{e.preventDefault();svRestoreGo()})}
async function svRestoreGo(){if(SV.busy)return;const i=document.getElementById('svRi'),m=document.getElementById('svRm'),v=(i&&i.value||'').trim();
 const n=v.toUpperCase().replace(/[^0-9A-Z]/g,'');if(!/^CAST[2-9A-HJ-NP-Z]{8}$/.test(n)&&!/^[0-9]{6}$/.test(n)){if(m)m.textContent='코드 모양을 확인해 주세요. CAST-XXXX-XXXX 또는 6자리 숫자예요';return}
 SV.busy=true;if(m)m.textContent='기록을 찾는 중이에요';track('restore_try',{m:{k:n.length===6?'ai':'code'}});
 try{const r=await fetch(SB_URL+'/functions/v1/devopen',{method:'POST',headers:{'Content-Type':'application/json',apikey:ANON},body:JSON.stringify({code:n,sid:localStorage.getItem('dcSid')||''})});
  const d=await r.json().catch(()=>({}));if(!r.ok||!d.token_hash){SV.busy=false;if(m)m.textContent=d.error||'기록을 찾지 못했어요';return}
  if(USER){try{await sb.auth.signOut()}catch(e){}}
  const vv=await sb.auth.verifyOtp({token_hash:d.token_hash,type:'magiclink'});if(vv.error){SV.busy=false;if(m)m.textContent='로그인하지 못했어요. 코드를 다시 넣어 주세요';return}
  try{localStorage.setItem('dc_gate','open')}catch(e){}track('restore_ok',{m:{k:n.length===6?'ai':'code'}});if(m)m.textContent='찾았어요. 기록을 여는 중이에요';
  setTimeout(()=>{location.replace(location.pathname+location.search+'#me');location.reload()},500)}catch(e){SV.busy=false;if(m)m.textContent='기록을 찾지 못했어요'}}
/* 저장 링크 castverse.app/#save/CAST-XXXX-XXXX: 입구를 지나 이어 하기 칸을 채워 엶 */
const SVLINK=(()=>{try{const m=/^#save\/([A-Za-z0-9-]{8,20})$/.exec(location.hash||'');if(!m)return null;history.replaceState(null,'',location.pathname+location.search);try{localStorage.setItem('dc_gate','open')}catch(e){}return m[1]}catch(e){return null}})();
if(SV_ON&&SVLINK)setTimeout(()=>svRestore(SVLINK),900);

/* ---- 입구 화면에도 이어 하기 ---- */
if(SV_ON)new MutationObserver(()=>{const g=document.getElementById('gate');if(!g)return;
 g.querySelectorAll('[data-act="gt-have"],#gtSt2 .gt-acc').forEach(el=>{const nx=el.nextElementSibling;if(nx&&nx.dataset&&nx.dataset.act==='sv-restore')return;
  el.insertAdjacentHTML('afterend','<button type="button" class="gt-lnk sv-glk" data-act="sv-restore">저장 코드로 이어 하기</button>')})}).observe(document.documentElement,{subtree:true,childList:true});

/* ---- 저장 권유 세 순간(한 번씩) ---- */
function svMoment(k){if(!SV_ON||!svGuest()||svM(k)||document.getElementById('svSh')||document.getElementById('gate'))return;const c=svCnt();if(!c.n)return;svMSet(k);
 const t=k==='back'?'다시 오셨네요. 이 기기의 기록, 저장해 둘까요?':`지금까지 고른 ${c.v||c.n}${c.v?'배역':'개'}, 저장해 둘까요?`;
 const d=svSheet(`<small class="sv-k">중간 저장</small><h2>${t}</h2><p>저장해 두면 기기를 바꿔도 이어 할 수 있어요. 로그인 없이 저장 코드만 받아도 돼요.</p>
 <div class="sv-acts"><button class="sv-go" data-act="sv-open">저장하기</button><button class="sv-b2" data-act="sv-later">나중에</button></div>`,'sv-mo');track('save_moment',{m:{k,n:c.n}})}
if(SV_ON){const tr=track;track=function(k,o){const r=tr.apply(this,arguments);try{if(svGuest()){
  if(k==='hot_done')setTimeout(()=>svMoment('hot'),1800);
  else if((k==='guest_vote'||k==='vote_done')&&pend().length>=10)setTimeout(()=>svMoment('v10'),1500)}}catch(e){}return r};
 setTimeout(()=>{try{const last=+localStorage.getItem('dc_sv_last')||0,now=Date.now();localStorage.setItem('dc_sv_last',String(now));
  if(last&&now-last>7*864e5&&svGuest())setTimeout(()=>svMoment('back'),4000)}catch(e){}},2500)}

/* ---- 클릭 ---- */
if(SV_ON)document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="sv-"]');if(!b)return;const a=b.dataset.act;
 if(a==='sv-open'){e.preventDefault();svOpen(b.closest('.sv-mo')?'moment':'me')}
 else if(a==='sv-x'){svClose()}
 else if(a==='sv-later'){svClose();toast('나 탭에서 언제든 저장할 수 있어요')}
 else if(a==='sv-g'){track('save_way',{m:{w:'google'}});svProxy('google')}
 else if(a==='sv-k2'){track('save_way',{m:{w:'kakao'}});svProxy('kakao')}
 else if(a==='sv-ai'){track('save_way',{m:{w:'ai'}});svClose();try{AG.fromSave=true}catch(x){}hashGo('#agent')}
 else if(a==='sv-code'){svCodeFlow()}
 else if(a==='sv-newcode'){svNewCode()}
 else if(a==='sv-restore'){e.preventDefault();svRestore('')}
 else if(a==='sv-copy'){const v=b.dataset.v;try{navigator.clipboard.writeText(v).then(()=>toast('복사했어요'),()=>toast(v))}catch(x){toast(v)}track('save_copy',{m:{k:/^https/.test(v)?'url':'code'}})}
 else if(a==='sv-send'){try{navigator.share({title:'캐스트버스 저장 코드',text:'캐스트버스 저장 코드 '+b.dataset.c+'\n나만 보관하세요',url:b.dataset.v}).catch(()=>{})}catch(x){}track('save_copy',{m:{k:'share'}})}},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('svSh')&&!SV.busy)svClose()});

/* ---- 12/17 David: 로그인 요청 자제. 게스트도 덕심 배합표를 만들어 이 기기에 둠(dc_dk), 계정이 생기면 take_set으로 올림 ---- */
function gDk(){try{return JSON.parse(localStorage.getItem('dc_dk')||'{}')}catch(e){return {}}}
function gDkSet(o){try{localStorage.setItem('dc_dk',JSON.stringify(o))}catch(e){}}
function gDkMine(pid){const x=gDk()[pid];return x?{mix:x.mix,title:x.title||'',why:x.why||'',local:true}:null}
if(SV_ON){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="dkedit"],[data-act="dksave"]');if(!b||!svGuest()||typeof PAGE==='undefined'||!PAGE||!PAGE.pid)return;
  if(b.dataset.act==='dkedit'){SV.noAsk=1;setTimeout(()=>{SV.noAsk=0},0);return}
  e.preventDefault();e.stopImmediatePropagation();if(!DK.ed||DK.ed.order.length<2){toast('재료를 2개 이상 골라 주세요');return}
  const o=gDk();o[PAGE.pid]={mix:dkEdMix(),title:DK.ed.title||'',why:DK.ed.why||'',at:Date.now()};gDkSet(o);
  const s=document.getElementById('dkSheet');if(s)s.classList.remove('on');if(DK.d)DK.d.mine=gDkMine(PAGE.pid);dkPaint();toast('이 기기에 저장했어요');track('duksim_save',{m:{pid:PAGE.pid,guest:1}});try{renderTabbar()}catch(x){}},true);
 /* 이번 클릭만 로그인 창 없이 지나가게 */
 /* 계정이 꼭 필요한 행동(공감, 신고, 글쓰기 등)도 로그인 창 대신 저장 방법 시트(저장 코드 포함)로 */
 const nl=needLogin;needLogin=function(){if(svGuest()){if(SV.noAsk)return false;svOpen('need');return true}return nl.apply(this,arguments)};
 const dl=dkLoad;dkLoad=async function(){const r=await dl.apply(this,arguments);try{if(svGuest()&&PAGE&&DK.d&&!DK.d.mine){const m=gDkMine(PAGE.pid);if(m){DK.d.mine=m;dkPaint()}}}catch(e){}return r};
 /* 계정이 생기면(로그인, 저장 코드) 기기의 배합표를 계정으로 */
 setInterval(async()=>{if(document.hidden||svGuest()||typeof PROF==='undefined'||!PROF)return;const o=gDk(),ks=Object.keys(o);if(!ks.length||SV.dkUp)return;SV.dkUp=1;
  for(const pid of ks){try{await rpc('take_set',{pid:+pid,mx:o[pid].mix,ttl:o[pid].title||null,wy:o[pid].why||null});delete o[pid]}catch(e){}}
  gDkSet(o);SV.dkUp=0},5000);
}
