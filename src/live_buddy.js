/* ===== 12/8 David: 로그인보다 "AI 짝꿍과 시작하기"를 앞세움 (224 anon_open, anon_profile, anon_upgrade) =====
   1) 익명 시작: sb.auth.signInAnonymously(이메일 없음) → anon_profile(자동 닉네임 "캐스팅 손님 1234", test_tag 'anon', 약관 동의 기록)
      초대제(invite_only)가 켜져 있고 app_config anon_start가 꺼져 있으면 anon_open()이 false라 기존 흐름(로그인 없이 둘러보기)으로 돌아감
   2) 짝꿍: 첫 화면에서 이름과 얼굴을 고르면 우리 서버의 기본 AI(Gemini)가 짝꿍이 됨(작업 1 RPC buddy_ensure, buddy_set, buddy_now. 없으면 조용히 넘어감)
   3) 구글로 잇기: sb.auth.linkIdentity로 같은 계정에 구글을 붙여 기록 유지 → anon_upgrade로 익명 표시를 지우고 닉네임 한 번 정하기
   익명 계정의 표는 공개 득표 집계에 들어가고, 데이터 상품과 AI 리그에서는 is_test_user(test_tag)로 빠짐 */
const BUD={open:null,name:null,av:'r1',linkErr:null};
/* 12/8 David: 손님 계정 대량 생성을 막는 Cloudflare Turnstile. TS_KEY는 공개 사이트 키(비밀 키는 Supabase 대시보드 Attack Protection에만).
   키가 비어 있으면 캡차 없이 진행(Supabase에서 캡차를 켜기 전까지만 동작). 화면에는 Cloudflare가 필요할 때만 확인 칸을 띄움 */
const TS_KEY='0x4AAAAAAGmwo_qT6WfIO7NM';
function tsLoad(){if(window.turnstile)return Promise.resolve();if(tsLoad.p)return tsLoad.p;
 tsLoad.p=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=()=>ok();s.onerror=()=>{tsLoad.p=null;no(new Error('turnstile load'))};document.head.appendChild(s)});return tsLoad.p}
async function tsToken(){if(!TS_KEY)return null;await tsLoad();
 return new Promise((ok,no)=>{let box=document.getElementById('tsBox');if(!box){box=document.createElement('div');box.id='tsBox';box.className='ts-box';document.body.appendChild(box)}box.innerHTML='';box.hidden=false;
  const done=(fn,v)=>{clearTimeout(tm);try{window.turnstile.remove(wid)}catch(e){}box.hidden=true;fn(v)};
  const tm=setTimeout(()=>done(no,new Error('captcha timeout')),45000);
  const wid=window.turnstile.render(box,{sitekey:TS_KEY,appearance:'interaction-only',language:'ko',callback:t=>done(ok,t),'error-callback':()=>done(no,new Error('captcha error'))})})}
const BUD_NAMES=['캐스티','픽키','레이더','스카우트','버디','큐','토토'];
/* 구글 잇기가 실패해 돌아온 경우(이미 가입된 구글 계정 등): 주소의 오류 표시를 먼저 읽고 지움 */
(function(){const raw=(location.hash||'')+'&'+(location.search||'');if(!/error_code=|error_description=/.test(raw))return;
 const p=new URLSearchParams(raw.replace(/^[#?]/,'').replace(/[?#]/g,'&'));BUD.linkErr={code:p.get('error_code')||'',desc:p.get('error_description')||''};
 try{history.replaceState(null,'',location.pathname)}catch(e){}})();
async function anonOpen(){if(BUD.open!==null)return BUD.open;try{BUD.open=!!(await rpc('anon_open',{}))}catch(e){BUD.open=false}return BUD.open}
/* 첫 화면 주 버튼: 익명 시작이 열려 있을 때만 "AI 짝꿍과 시작하기" */
async function budHeroLabel(){const ok=await anonOpen();const b=document.querySelector('#onb .oh-guest');if(!b)return;if(ok&&!USER){b.textContent='AI 짝꿍과 게스트로 시작';const l=document.querySelector('#onb .oh-legal');if(l)l.hidden=false}}
async function anonStart(){if(USER&&PROF)return true;if(USER&&USER.is_anonymous){return anonEnsure()}if(USER)return false;
 if(!(await anonOpen()))return false;
 let r;try{const tk=await tsToken();r=await sb.auth.signInAnonymously(tk?{options:{captchaToken:tk}}:undefined)}catch(e){console.warn('익명 로그인 실패',e);return false}
 if(r.error||!r.data||!r.data.user){console.warn('익명 로그인 실패(Supabase 설정의 Allow anonymous sign-ins 확인)',r.error);BUD.open=false;return false}
 USER=r.data.user;return anonEnsure()}
async function anonEnsure(){if(!USER||!USER.is_anonymous)return false;if(PROF)return true;
 try{await rpc('anon_profile',{p_ver:TERMS_VER})}catch(e){console.warn('익명 프로필 실패',e);
  if(String(e&&e.message||'').includes('anon_closed')){BUD.open=false;try{await sb.auth.signOut({scope:'local'})}catch(x){}USER=null}return false}
 try{await refresh()}catch(e){}track('anon_start');return !!PROF}

/* ---- 첫 화면 2단계: 짝꿍 이름과 얼굴 ---- */
function budPickHTML(){if(!BUD.name)BUD.name=BUD_NAMES[Math.floor(Math.random()*BUD_NAMES.length)];
 return `<div class="onb-in bud-pick"><div class="onb-dots"><i class="on"></i><i></i><i></i></div>
  <small class="yr-ey">AI 짝꿍</small><h2>나와 한 팀이 될<br>AI 짝꿍을 정해 주세요</h2>
  <p class="bud-p">짝꿍이 출연 검토 소식과 배역마다 근거를 먼저 찾아 와요. 고르는 건 언제나 내가 해요.</p>
  <div class="bud-me">${agAv(BUD.av,72)}<label for="budName">짝꿍 이름</label><input id="budName" type="text" maxlength="20" value="${esc(BUD.name)}"></div>
  <div class="ag-avs bud-avs" role="radiogroup" aria-label="짝꿍 얼굴">${Object.keys(AG_AV).map(k=>`<button role="radio" aria-checked="${BUD.av===k}" class="${BUD.av===k?'on':''}" data-act="budav" data-k="${k}">${agAv(k,48)}</button>`).join('')}</div>
  <p class="ag-fine">기본 짝꿍은 캐스트버스가 제공하는 AI(Gemini)예요. 나중에 내 AI(Claude, ChatGPT, Grok)를 연결할 수도 있어요.</p>
  <div class="onb-foot"><button class="b buy big" data-act="budgo">이 짝꿍으로 시작</button></div></div>`}
/* ---- 마지막: 짝꿍이 오늘 고를 배역을 준비 ---- */
async function budPrep(ov){const nm=BUD.name||'짝꿍';
 ov.innerHTML=`<div class="onb-in bud-prep">${agAv(BUD.av,88)}<h2>${esc(jj(nm,'이','가'))} 오늘 고를 배역을<br>찾고 있어요</h2><div class="bud-bar"><i></i></div><p class="bud-p">취향에 맞는 판과 출연 검토 소식을 살피는 중</p></div>`;
 /* 검토 반영: 고른 배우와 판 종류를 먼저 저장해야 짝꿍의 첫 추천이 취향을 씀 */
 const cur=onbGet()||{};onbSet({...cur,actors:ONB.actors.length?ONB.actors:cur.actors||[],pids:ONB.actors.length?ONB.actors.map(onbPid).filter(Boolean):cur.pids||[],followed:ONB.actors.length?false:cur.followed,cats:ONB.cats.length?ONB.cats:cur.cats||[]});
 const t0=Date.now();const job=(async()=>{try{if(typeof onbAfterLogin==='function')await onbAfterLogin()}catch(e){}try{await onbFollow()}catch(e){}try{await rpc('buddy_ensure',{p_name:nm,p_avatar:BUD.av})}catch(e){}try{await rpc('buddy_now',{})}catch(e){}try{localStorage.setItem('dc_bud_day',budDay())}catch(e){}})();
 await Promise.race([job,new Promise(r=>setTimeout(r,6000))]);const w=2600-(Date.now()-t0);if(w>0)await new Promise(r=>setTimeout(r,w));
 if(typeof AH!=='undefined'){AH.r={};AH.at={}}
 closeOnb(true);toast(`${jj(nm,'과','와')} 한 팀이 됐어요. 카드 위 말풍선이 짝꿍의 추천이에요`);track('bud_start',{m:{av:BUD.av}})}
const budDay=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);

/* ---- 하루 한 번: 짝꿍이 새 추천을 준비(로그인 또는 익명) ---- */
setTimeout(function budDaily(){if(!USER||!PROF)return;let d=null;try{d=localStorage.getItem('dc_bud_day')}catch(e){}if(d===budDay())return;
 try{localStorage.setItem('dc_bud_day',budDay())}catch(e){}rpc('buddy_now',{}).then(()=>{if(typeof AH!=='undefined'){AH.r={};AH.at={}}}).catch(()=>{})},5000);

/* ---- 구글로 잇기 ---- */
async function budLinkGoogle(){if(!USER||!USER.is_anonymous)return;
 try{const {error}=await sb.auth.linkIdentity({provider:'google',options:{redirectTo:location.origin+location.pathname}});
  if(error){console.warn('구글 잇기 실패',error);toast(/manual linking|disabled/i.test(error.message||'')?'지금은 구글 잇기를 쓸 수 없어요. 잠시 뒤 다시 시도해 주세요':errMsg(error))}}catch(e){toast(errMsg(e))}
 track('anon_link_try')}
function budLinkSheet(){dSheet('기록 지키기',`<div class="bud-ln"><p>지금은 이메일 없는 손님 계정이에요. 이 기기에서 로그아웃하거나 앱 데이터를 지우면 기록을 다시 찾을 수 없어요.</p>
 <p>구글을 이으면 지금까지의 표, 포인트, 촉, AI 짝꿍 기록이 그대로 남아요.</p><button class="yr-go" data-act="budlink">구글로 이어서 기록 지키기</button><button class="lk" data-act="dshx">나중에</button></div>`)}
/* 돌아온 뒤: 이어졌으면 익명 표시를 지우고 닉네임을 한 번 정함. 이미 가입된 구글 계정이면 선택지 */
setTimeout(async function budAfterLink(){
 if(BUD.linkErr){const e=BUD.linkErr;BUD.linkErr=null;if(/identity_already_exists|already linked|already exists/i.test(e.code+' '+e.desc)){
   dSheet('이미 가입된 구글 계정이에요',`<div class="bud-ln"><p>그 구글 계정으로 로그인하면 지금 손님 계정의 기록은 합칠 수 없어요.</p><button class="b" data-act="dshx">지금 손님 계정 그대로 쓰기</button><button class="lk" data-act="budswitch">구글 계정으로 바꾸기</button></div>`)}
  else if(e.code||e.desc)toast('구글 잇기를 마치지 못했어요');return}
 if(!USER||USER.is_anonymous||!PROF||PROF.test_tag!=='anon')return;
 let ok=false;try{ok=await rpc('anon_upgrade',{})}catch(x){}if(!ok)return;try{await refresh()}catch(x){}
 const m=$('#nickModal'),i=$('#nickIn'),h=$('#nickH');if(m&&i){i.value='';if(h)h.textContent='이제 쓸 닉네임을 정해 주세요';try{fillConsent()}catch(x){}m.classList.add('on');i.focus()}track('anon_linked')},2500);

/* 나 탭 명함: 익명일 때 "구글로 이어서 기록 지키기" */
/* 12/19: 저장 여부(BUD_SAVED, live_gacct.js가 채움)를 알기 전과 저장한 계정에는 붙이지 않음. 붙인 뒤 지우는 쪽이 따로 있으면 둘이 번갈아 화면이 깜빡였음 */
let BUD_SAVED=null;
setInterval(()=>{if(document.hidden||!USER||!USER.is_anonymous)return;const pg=document.querySelector('.pg.user');if(!pg)return;const card=pg.querySelector('.c2me');if(!card)return;const k=card.querySelector('.bud-keep');
 if(BUD_SAVED!==false){if(k)k.remove();return}if(k)return;
 card.insertAdjacentHTML('beforeend','<button class="bud-keep" data-act="budlinksheet">기록이 아직 이 기기에만 있어요. 저장 방법 보기 ›</button>')},900);
/* 톱니 설정 시트에도 같은 버튼 */
/* 12/20: 저장 여부를 아는 쪽(BUD_SAVED)만 보고 붙임. 예전엔 여기서 붙이고 live_gacct.js가 저장 계정이면 지워, 둘이 끝없이 번갈아 톱니 시트에서 페이지가 멈췄음 */
new MutationObserver(()=>{if(!USER||!USER.is_anonymous||BUD_SAVED!==false)return;const s=document.querySelector('#dSheet .me-set');if(!s||s.querySelector('[data-act="budlink"]'))return;
 s.insertAdjacentHTML('afterbegin','<button class="b buy" data-act="budlink">구글로 이어서 기록 지키기</button>')}).observe(document.body,{childList:true,subtree:true});
/* 로그인 창: 손님으로 바로 시작하는 길 */
new MutationObserver(()=>{const m=document.getElementById('loginModal');if(!m||!m.classList.contains('on')||m.querySelector('.bud-guest')||USER)return;
 anonOpen().then(ok=>{if(!ok||m.querySelector('.bud-guest'))return;const g=m.querySelector('[data-act="google"]');if(!g)return;
  g.insertAdjacentHTML('afterend','<button class="b bud-guest" data-act="budguest">로그인 없이 AI 짝꿍과 시작</button><small class="bud-legal">시작하면 <a href="terms.html" target="_blank" rel="noopener">이용약관</a>과 <a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>에 동의하는 것으로 봐요</small>')})}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});

/* 손님 계정 로그아웃은 기록을 잃으므로 한 번 확인 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="logout"]');if(!b||!USER||!USER.is_anonymous||b.dataset.budok==='1')return;
 e.preventDefault();e.stopImmediatePropagation();try{dSheetClose()}catch(x){}
 setTimeout(()=>dSheet('손님 계정 로그아웃',`<div class="bud-ln"><p>로그아웃하면 이 손님 계정의 표, 포인트, AI 짝꿍 기록을 다시 찾을 수 없어요.</p><button class="yr-go" data-act="budlink">구글로 이어서 기록 지키기</button><button class="lk" data-act="logout" data-budok="1">그래도 로그아웃</button></div>`),280)},true);

document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="bud"]');if(!b)return;const a=b.dataset.act;
 if(a==='budav'){e.preventDefault();const nm=$('#budName');if(nm)BUD.name=nm.value.trim()||BUD.name;BUD.av=b.dataset.k;renderOnb();return}
 if(a==='budgo'){e.preventDefault();const nm=$('#budName');BUD.name=((nm&&nm.value)||'').trim().slice(0,20)||BUD.name||'캐스티';ONB.step=1;renderOnb();return}
 if(a==='budlink'){e.preventDefault();try{dSheetClose()}catch(x){}budLinkGoogle();return}
 if(a==='budlinksheet'){e.preventDefault();budLinkSheet();return}
 if(a==='budswitch'){e.preventDefault();try{dSheetClose()}catch(x){}try{await sb.auth.signOut({scope:'local'})}catch(x){}
  const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)toast(errMsg(error));return}
 if(a==='budguest'){e.preventDefault();b.disabled=true;const ok=await anonStart();b.disabled=false;const m=$('#loginModal');if(m)m.classList.remove('on');
  if(ok){try{await rpc('buddy_ensure',{p_name:BUD_NAMES[0],p_avatar:'r1'})}catch(x){}try{await rpc('buddy_now',{})}catch(x){}toast('손님 계정으로 시작했어요. AI 짝꿍 캐스티가 추천을 준비해요')}
  else toast('지금은 손님 시작을 쓸 수 없어요. 구글로 로그인해 주세요');return}
 if(a==='budmake'){e.preventDefault();if(needLogin())return;b.disabled=true;try{await rpc('buddy_ensure',{p_name:BUD_NAMES[0],p_avatar:'r1'});await rpc('buddy_now',{}).catch(()=>{});toast('AI 짝꿍이 생겼어요');if(typeof MEDUO!=='undefined')MEDUO.html=null;const d=$('#meDuo');if(d&&typeof agMeLoad==='function')agMeLoad(d)}catch(x){toast('지금은 짝꿍을 만들 수 없어요');b.disabled=false}return}});

/* ---- 나 탭: 우리 쪽 AI 짝꿍 설정(이름, 얼굴, 모델). 모델은 서버 buddy_models에서 켜진 것만 보임 ---- */
const BUD_ML={gemini:'Gemini',claude:'Claude'};
const budModelLabel=m=>BUD_ML[m]||m||'Gemini';
async function budSet(a){let d=null;try{d=await rpc('buddy_ensure',{})}catch(e){}
 const models=(d&&d.models)||[{id:'gemini',label:'Gemini'}];models.forEach(x=>{BUD_ML[x.id]=x.label});const cur=(d&&d.model)||a.model||'gemini';
 dSheet(`${a.name} 설정`,`<div class="me-set ag-set bud-set" data-id="${+a.id}"><label for="agRen">이름</label><input id="agRen" type="text" maxlength="20" value="${esc(a.name)}">
  <div class="ag-avs">${Object.keys(AG_AV).map(k=>`<button class="${a.avatar===k?'on':''}" data-act="agav2" data-k="${k}">${agAv(k,44)}</button>`).join('')}</div>
  ${models.length>1?`<label>짝꿍이 쓰는 AI 모델</label><div class="bud-ms" role="radiogroup">${models.map(x=>`<button role="radio" aria-checked="${x.id===cur}" class="b${x.id===cur?' on':''}" data-act="budm" data-m="${esc(x.id)}">${esc(x.label)}</button>`).join('')}</div>`:`<small>짝꿍이 쓰는 AI 모델: ${esc(models[0].label)}</small>`}
  <button class="b buy" data-act="budsave">저장</button><small>캐스트버스가 제공하는 기본 AI예요. 판 표는 대신 던지지 않고, 추천만 남겨요</small></div>`)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="budm"],[data-act="budsave"]');if(!b)return;e.preventDefault();
 if(b.dataset.act==='budm'){b.parentNode.querySelectorAll('button').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-checked',on)});return}
 const box=b.closest('.bud-set');if(!box)return;const av=box.querySelector('.ag-avs .on'),m=box.querySelector('.bud-ms .on');
 try{await rpc('buddy_set',{p_name:(box.querySelector('#agRen')||{}).value||'',p_avatar:av?av.dataset.k:null,p_model:m?m.dataset.m:null});toast('짝꿍 설정을 바꿨어요');dSheetClose();
  if(typeof MEDUO!=='undefined')MEDUO.html=null;const d=$('#meDuo');if(d&&typeof agMeLoad==='function')agMeLoad(d);track('bud_set',{m:{model:m?m.dataset.m:null}})}catch(x){toast(errMsg(x))}});
