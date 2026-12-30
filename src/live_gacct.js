/* ===== 12/18 David: 조용한 게스트 계정과 로그인 한 곳 (369, 프로젝트 문서 first-session-flow-2026-12-18.md 8절 8, 9번) =====
   1) 계정이 필요한 행동(촉 걸기, 리그 팀 꾸리기, 글쓰기, 후보 올리기, 배합표 등)을 처음 하면 로그인 창 없이 이메일 없는 계정을 자동으로 만들고
      누르던 버튼을 다시 눌러 그대로 이어 감(gaEnsure: 익명 로그인 + 캡차, save_member_start, 기기 표와 최애 올리기).
      needLogin과 openLoginSheet 두 관문을 모두 감쌈. 만들기에 실패하면 예전처럼 저장 방법 시트.
   2) 저장하지 않은 게스트 계정은 촉 순위와 리그 순위에서 빠짐(서버 _acct_saved). 화면은 "저장하면 순위에 올라가요"
   3) 로그인과 가입은 한 곳(gaAccount 시트): 저장 코드, 구글로 잇기, 내 AI, 저장 코드로 이어 하기. 로그인이 필요해지는 순간에는
      아래에서 올라오는 질문(gaAsk) 한 번, "좋아요"를 누르면 이 시트로. 한 번 거절한 종류는 다시 묻지 않음(localStorage dc_ga_no)
   되돌리기 GA_ON=false */
const GA_ON=true;
const GA={busy:null,last:null,acct:null,acctAt:0};
function gaNoAcct(){return typeof USER==='undefined'||!USER||(typeof PROF==='undefined'||!PROF)&&!!USER.is_anonymous}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('button,a,[data-act]');if(el&&!el.closest('#gaSheet,#gaAsk,.sv-sh'))GA.last=el},true);
/* 12/24 David: 게스트 계정도 초대 코드 하나에 하나(471). 입구에서 쓴 코드와 방문 번호를 함께 보냄. 코드가 없으면 입구를 다시 엶 */
async function gaMember(){const ls=k=>{try{return localStorage.getItem(k)||null}catch(e){return null}};
 try{const r=await rpc('save_member_start',{p_ver:typeof TERMS_VER!=='undefined'?TERMS_VER:'2026-12-16',p_code:ls('dcInvite'),p_sid:ls('dcSid')});try{localStorage.removeItem('dcInvite')}catch(e){}return r}
 catch(e){if(/초대 코드/.test(String((e&&e.message)||e))){GA.noInv=true;try{localStorage.removeItem('dcInvite')}catch(x){}}throw e}}
function gaInvGate(){GA.noInv=false;try{localStorage.removeItem(GATE.k);if(typeof svClose==='function')svClose();gateOpen();gateMsg('이 초대 코드로는 이미 다른 계정이 만들어졌어요. 그 계정으로 로그인하거나 새 초대 코드를 넣어 주세요')}catch(e){}}
async function gaEnsure(from){if(!gaNoAcct())return true;if(GA.busy)return GA.busy;
 GA.busy=(async()=>{try{
   if(!USER){let tk=null;try{tk=typeof tsToken==='function'?await tsToken():null}catch(e){}
    const r=await sb.auth.signInAnonymously(tk?{options:{captchaToken:tk}}:undefined);if(r.error)throw r.error;
    for(let i=0;i<30&&!(typeof USER!=='undefined'&&USER);i++)await new Promise(ok=>setTimeout(ok,120))}
   await gaMember();try{await refresh()}catch(e){}
   for(let i=0;i<30&&!(typeof PROF!=='undefined'&&PROF);i++)await new Promise(ok=>setTimeout(ok,120));
   try{if(typeof pend==='function'&&pend().length&&typeof flushPending==='function')await flushPending()}catch(e){}
   try{if(typeof ANC!=='undefined'){ANC.favAt=0;ANC.pushed=false}if(typeof favLoad==='function')await favLoad()}catch(e){}
   GA.acct=null;track('gacct_made',{m:{from:from||''}});return !!(typeof PROF!=='undefined'&&PROF)}
  catch(e){track('gacct_fail',{m:{from:from||'',e:String((e&&e.message)||e).slice(0,80)}});
   try{if(USER&&!PROF&&USER.is_anonymous)await sb.auth.signOut()}catch(x){}return false}
  finally{setTimeout(()=>{GA.busy=null},0)}})();
 return GA.busy}
/* 누르던 버튼을 계정이 생긴 뒤 다시 누름 */
/* 12/20 David 신고(팬 토론에 글이 안 올라감): 계정을 만든 뒤 화면이 다시 그려지면 누르던 버튼과 적던 글이 새로 생긴 칸으로 바뀌어,
   예전 버튼을 다시 누르지 못하고 글도 사라졌음. 이제 적던 글을 아이디로 기억했다가 다시 채우고, 버튼은 같은 data-act와 data-pid, data-id, data-k로 다시 찾음 */
function gaSel(el){if(!el||!el.dataset||!el.dataset.act)return '';let q=`[data-act="${el.dataset.act}"]`;for(const k of ['pid','id','k','t','r'])if(el.dataset[k]!=null)q+=`[data-${k}="${String(el.dataset[k]).replace(/"/g,'')}"]`;return q}
function gaGo(from,fallback){const el=GA.last;toast('시작할게요');const sel=gaSel(el);
 const keep=[...document.querySelectorAll('textarea[id],input[id]:not([type=hidden]):not([type=checkbox]):not([type=radio])')].filter(x=>x.value).map(x=>[x.id,x.value]);
 gaEnsure(from).then(ok=>{if(!ok){if(GA.noInv)gaInvGate();else if(fallback)fallback();return}
  const go=(n)=>{for(const [id,v] of keep){const x=document.getElementById(id);if(x&&!x.value)x.value=v}
   let b=el&&el.isConnected?el:null;if(!b&&sel)b=[...document.querySelectorAll(sel)].find(x=>x.offsetParent!==null)||document.querySelector(sel);
   if(b){b.click();return}if(n>0)setTimeout(()=>go(n-1),300);else toast('준비됐어요. 한 번 더 눌러 주세요')};
  setTimeout(()=>go(8),120)})}
if(GA_ON){
 if(typeof needLogin==='function'){const nl=needLogin;needLogin=function(){if(!gaNoAcct())return nl.apply(this,arguments);gaGo('need',()=>nl.apply(this,arguments));return true}}
 if(typeof openLoginSheet==='function'){const ol=openLoginSheet;openLoginSheet=function(){const a=arguments;if(!gaNoAcct())return ol.apply(this,a);gaGo('sheet',()=>ol.apply(this,a))}}
 /* 내 촉: 계정이 없으면 로그인 대신 빈 상태와 열린 촉으로 */
 if(typeof ckMineHTML==='function'){const cm=ckMineHTML;ckMineHTML=function(){if(gaNoAcct())return `<div class="ck-empty"><b>아직 건 촉이 없어요</b><p class="ck-mute">열린 촉에서 하나 골라 걸면 여기 모여요</p><button class="ck-go" data-act="ckview" data-v="list">열린 촉 보기</button></div>`;return cm.apply(this,arguments)}}
 /* 촉 순위: 저장 전 게스트는 순위 밖 */
 if(typeof ckRankHTML==='function'){const cr=ckRankHTML;ckRankHTML=function(){const R=typeof CK!=='undefined'&&CK.rank;let h=cr.apply(this,arguments);
  if(R&&R.me&&R.me.saved===false)h=h.replace(/<span>나는 [^<]*<\/span>/,'<span><button class="ga-lk" data-act="ga-acct" data-k="rank">계정을 연동하면 순위에 올라가요</button></span>');return h}}
 /* 리그: 로그인하고 시작 대신 바로 내 팀 꾸리기 */
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="fllogin"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  b.disabled=true;gaEnsure('league').then(ok=>{b.disabled=false;if(!ok){if(GA.noInv)gaInvGate();else toast('잠시 뒤 다시 해 주세요');return}try{flOpen()}catch(x){}setTimeout(()=>{const m=document.querySelector('[data-act="flmkt"]');if(m)m.click()},900)})},true);
 new MutationObserver(()=>{const b=document.querySelector('[data-act="fllogin"]:not([data-ga])');if(!b)return;b.dataset.ga=1;b.textContent='내 팀 꾸리기';
  const p=b.parentNode&&b.parentNode.querySelector('.me-e');if(p&&/로그인/.test(p.textContent))p.textContent='배우 5명을 영입해 4주 동안 키우는 가상 매니지먼트 게임이에요. 지금 바로 내 팀을 꾸려 보세요'}).observe(document.documentElement,{childList:true,subtree:true});
}
/* ---- 저장 상태: 저장 코드나 구글, 카카오, 내 AI가 붙었는지 ---- */
async function gaAcct(force){if(gaNoAcct())return null;if(!force&&GA.acct&&Date.now()-GA.acctAt<60000)return GA.acct;
 try{GA.acct=await rpc('my_acct',{});GA.acctAt=Date.now()}catch(e){GA.acct=null}return GA.acct}
/* 나 탭: 자동으로 만든 게스트 계정에 아직 저장 코드가 없으면 "기록이 저장돼 있어요" 대신 저장 권유 */
setInterval(async()=>{if(!GA_ON||document.hidden)return;const s=document.getElementById('svMine');if(!s||s.dataset.ga)return;s.dataset.ga=1;
 const a=await gaAcct();if(!a||a.saved)return;
 s.innerHTML=`<small class="sv-k">내 기록</small><h2>지금은 이 기기에만 있어요</h2><p>게스트 계정을 받아 두면 다른 기기에서도, 기록을 지운 뒤에도 그대로 이어져요. 촉 순위와 리그 순위에도 올라가요.</p>
 <button class="sv-go" data-act="ga-acct" data-k="me">계정 연동하기</button>`},1500);
/* ---- 로그인 한 곳: 계정 시트 ---- */
function gaAccount(from){const old=document.getElementById('gaSheet');if(old)old.remove();
 const w=document.createElement('div');w.id='gaSheet';w.className='ga-sh';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label','계정 받기와 로그인');
 const lg=from==='login',it=(a,t,s,c)=>`<button class="ga-w${c?' '+c:''}" data-act="${a}"><b>${t}</b>${s?`<small>${s}</small>`:''}</button>`;
 w.innerHTML=`<div class="ga-bg" data-act="ga-x"></div><div class="ga-in"><span class="ga-hd" aria-hidden="true"></span>
  <h2>${lg?'어떤 계정으로 로그인할까요?':'어떤 계정으로 연동할까요?'}</h2>${lg?'':'<p class="ga-s">지금까지 고른 표, 촉, 리그 팀이 그대로 옮겨져요</p>'}
  ${lg?'':it('ga-code','게스트 계정 받기','이메일 없이, 게스트 코드 하나로 로그인해요','main')}
  ${it('ga-google','구글 계정으로','',lg?'main':'')}
  ${typeof KKO!=='undefined'&&KKO.on?it('ga-kakao','카카오 계정으로','','kko'):''}
  ${AIMENU_ON?it('ga-ai','내 AI로','이메일 없이 내 AI 앱이 열쇠가 돼요','ai'):''}
  ${lg?'':'<p class="ga-or">이미 게스트 계정이 있나요?</p>'}
  ${it('ga-restore','게스트 계정 로그인','받아 둔 게스트 코드를 넣어요')}
  <button class="ga-lk" data-act="ga-x">닫기</button></div>`;
 document.body.appendChild(w);requestAnimationFrame(()=>w.classList.add('on'));track('ga_account',{m:{from:from||''}})}
function gaClose(id){const w=document.getElementById(id);if(!w)return;w.classList.remove('on');setTimeout(()=>w.remove(),260)}
/* ---- 로그인이 필요해지는 순간: 슬라이드업으로 한 번 묻기 ---- */
function gaNo(){try{return JSON.parse(localStorage.getItem('dc_ga_no')||'{}')}catch(e){return {}}}
async function gaAsk(k,title,body){if(!GA_ON)return;if(gaNo()[k]||document.getElementById('gaAsk')||document.getElementById('gaSheet'))return;
 if(!gaNoAcct()){const a=await gaAcct();if(a&&a.saved)return}
 const w=document.createElement('div');w.id='gaAsk';w.className='ga-ask';w.setAttribute('role','dialog');w.setAttribute('aria-label',title);w.dataset.k=k;
 w.innerHTML=`<div class="ga-in"><h2>${esc(title)}</h2><p class="ga-s">${esc(body)}</p><button class="ga-yes" data-act="ga-yes">좋아요, 계정 받을게요</button><button class="ga-lk" data-act="ga-no">나중에 할게요</button></div>`;
 document.body.appendChild(w);requestAnimationFrame(()=>w.classList.add('on'));track('ga_ask',{m:{k}})}
/* 리워드 순간: 촉 첫 적중, 리그 팀 다섯 자리 완성 */
setInterval(()=>{if(!GA_ON||document.hidden||gaNoAcct())return;
 try{const M=typeof PM!=='undefined'&&PM.mine;if(M&&(M.bets||[]).some(b=>b.result==='win'))gaAsk('pm_win','촉을 맞혔어요','받은 포인트와 적중 기록을 다른 기기에서도 지키려면 게스트 계정을 받아 두세요. 촉 순위에도 올라가요')}catch(e){}
 try{if(typeof FLG!=='undefined'&&FLG&&(FLG.picks||[]).length>=5)gaAsk('fl_full','내 팀을 다 꾸렸어요','게스트 계정을 받으면 리그 순위에 올라가고 다른 기기에서도 내 팀을 이어 꾸려요')}catch(e){}},5000);
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="ga-"]');if(!b)return;const a=b.dataset.act;e.preventDefault();e.stopImmediatePropagation();
 if(a==='ga-login'){gaAccount('login');return}if(a==='ga-set'){st1Open();return}
 if(a==='ga-acct'){gaAccount(b.dataset.k||'');return}
 if(a==='ga-x'){gaClose('gaSheet');return}
 if(a==='ga-yes'){const k=(document.getElementById('gaAsk')||{}).dataset;track('ga_yes',{m:{k:k&&k.k}});gaClose('gaAsk');setTimeout(()=>gaAccount('ask'),200);return}
 if(a==='ga-no'){const w=document.getElementById('gaAsk');const k=w&&w.dataset.k;if(k){const o=gaNo();o[k]=Date.now();try{localStorage.setItem('dc_ga_no',JSON.stringify(o))}catch(x){}}track('ga_no',{m:{k}});gaClose('gaAsk');return}
 gaClose('gaSheet');
 if(a==='ga-code'){track('ga_way',{m:{w:'code'}});if(gaNoAcct()){if(typeof svCodeFlow==='function')svCodeFlow();return}if(typeof svNewCode==='function')svNewCode().then(()=>{GA.acct=null});return}
 if(a==='ga-google'){track('ga_way',{m:{w:'google'}});if(gaNoAcct()){const g=document.querySelector('[data-act="sv-g"]');if(typeof svOpen==='function'){svOpen('account');setTimeout(()=>{const x=document.querySelector('[data-act="sv-g"]');if(x)x.click()},120)}return}
  if(typeof budLinkGoogle==='function')budLinkGoogle();return}
 if(a==='ga-kakao'){track('ga_way',{m:{w:'kakao'}});if(gaNoAcct()){if(typeof svOpen==='function'){svOpen('account');setTimeout(()=>{const x=document.querySelector('[data-act="sv-k2"]');if(x)x.click()},120)}return}
  try{sb.auth.linkIdentity({provider:'kakao',options:{redirectTo:location.origin+location.pathname}}).then(r=>{if(r&&r.error)toast('지금은 카카오 잇기를 쓸 수 없어요. 잠시 뒤 다시 시도해 주세요')})}catch(x){}return}
 if(a==='ga-ai'){track('ga_way',{m:{w:'ai'}});hashGo('agent');return}
 if(a==='ga-restore'){track('ga_way',{m:{w:'restore'}});if(typeof svRestore==='function')svRestore();return}},true);

/* ---- 12/19 David: 예전 "구글로만 이어서 기록 지키기" 안내를 저장 방법 네 가지(저장 코드, 구글, 카카오, 내 AI) 시트 하나로 ----
   - 손님 계정 명함 줄, 톱니 설정, 손님 로그아웃 확인의 구글 버튼은 모두 gaAccount로
   - 저장을 마친 계정(저장 코드, 구글, 카카오, 내 AI 중 하나)에는 명함 아래 안내 줄을 띄우지 않음 */
if(GA_ON){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="budlinksheet"],[data-act="budlink"]');if(!b||!USER||!USER.is_anonymous)return;
  e.preventDefault();e.stopImmediatePropagation();try{dSheetClose()}catch(x){}setTimeout(()=>gaAccount(b.dataset.act==='budlink'?'old':'me'),200)},true);
 setInterval(async()=>{if(document.hidden||!USER||!USER.is_anonymous)return;const a=await gaAcct();BUD_SAVED=!!(a&&a.saved)},3000);
}
