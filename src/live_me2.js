/* ================= 12/15 David: 나 탭 개편 미리보기(?me2=1로 켜고 ?me2=0으로 끔, 기기에 기억) =================
   머리(명함, 성장 막대, 새로 온 것) + 서브 탭 3개: 내 캐스팅(업적과 프로필, 기본) / 추천(나에게 맞는 콘텐츠와 바로 가기) / AI(짝꿍과 연결)
   기존 칸은 옮기지 않고(다른 타이머가 자리를 다시 맞추므로) data-m2 꼬리표와 CSS로 보이고 숨김. 옛 서브 탭(캐스팅 감독 등)은 숨김
   AI 탭 맨 위 상태 카드: 지금 상태에 맞는 큰 버튼 하나(연결하기 → 취향 질문 복사 → 도착한 취향 확인 → 브리핑 복사), 연결 끊기는 ⋯ */
const M2={on:(()=>{try{const q=new URLSearchParams(location.search).get('me2');if(q==='1')localStorage.setItem('dc_me2','1');if(q==='0')localStorage.setItem('dc_me2','0');return localStorage.getItem('dc_me2')!=='0'/* 12/16 밤 David: 기본으로 켬, ?me2=0이면 예전 화면 */}catch(e){return false}})(),
 t:(()=>{try{return sessionStorage.getItem('dc_me2t')||'me'}catch(e){return 'me'}})(),dis:null,disAt:0,html:{}};
const M2_T=[['me','내 캐스팅'],['rec','추천'],['ai','AI']];
if(M2.on){document.documentElement.classList.add('me2');
 /* 옛 서브 탭 적용(data-metab) 끄기: 이 모드에서는 우리 꼬리표만 씀 */
 try{const f=meApply;meApply=function(){const pg=document.querySelector('.pg.user');if(pg&&M2own(pg)){pg.removeAttribute('data-metab');return}return f.apply(this,arguments)}}catch(e){}}
function M2own(pg){return !!(pg&&pg.querySelector('.c2me')&&typeof PROF!=='undefined'&&PROF&&typeof PAGE!=='undefined'&&PAGE&&PAGE.kind==='u'&&PAGE.nick===PROF.nickname)}
function m2Tag(pg){
 const tag=(el,t)=>{if(el&&el.dataset.m2!==t)el.dataset.m2=t};
 for(const el of [...pg.children]){
  if(el.classList.contains('c2me')||el.id==='meNew'||el.id==='m2Bar'||(el.classList.contains('b')&&el.tagName==='BUTTON'))continue;
  if(el.id==='meDuo'||el.id==='m2Ai'||el.id==='meAgent')tag(el,'ai');
  else if(el.classList.contains('c2merel')||el.classList.contains('c2sh')||el.id==='c2taste'||el.id==='m2Rec'||el.id==='hbQuest')tag(el,'rec');
  else if(el.id==='meId')tag(el,'wrap');
  else tag(el,'me')}
 const id=pg.querySelector('#meId');if(id)for(const el of [...id.children]){
  if(el.classList.contains('me-sw'))continue;
  if(el.id==='meTasteImp')tag(el,'ai');else if(el.id==='meDir'){tag(el,'me');for(const c of [...el.children])tag(c,c.id==='qBox'?'rec':'me')}else tag(el,'me')}
 pg.dataset.m2t=M2.t}
function m2Bar(pg){let b=pg.querySelector('#m2Bar');const at=pg.querySelector('#meDuo')||pg.querySelector('#meDna')||pg.querySelector('#meNew')||pg.querySelector('.c2me');if(!at)return;/* 12/15: 다른 타이머가 정한 줄(meNew, meDna, meDuo) 맨 뒤에 붙어 자리를 다투지 않음. 보이는 순서는 CSS order */
 if(!b){at.insertAdjacentHTML('afterend',`<nav id="m2Bar" class="m2-bar" role="tablist">${M2_T.map(([k,l])=>`<button role="tab" data-act="m2t" data-k="${k}">${l}</button>`).join('')}</nav>`);b=pg.querySelector('#m2Bar')}
 else if(b.previousElementSibling!==at)at.after(b);
 b.querySelectorAll('button').forEach(x=>{const on=x.dataset.k===M2.t;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)})}
/* ---- 추천 탭: 결이 맞는 배역과 아직 모르는 배우(my_discover, 본인 데이터와 공개 정보만) ---- */
async function m2Rec(pg){let box=pg.querySelector('#m2Rec');const ref=pg.querySelector('.c2merel')||pg.querySelector('.c2sh');
 if(!box){box=document.createElement('section');box.id='m2Rec';box.className='m2-rec';box.dataset.m2='rec';if(ref)ref.before(box);else{const a=pg.querySelector('.acct-bottom');a?a.before(box):pg.appendChild(box)}if(M2.html.rec)box.innerHTML=M2.html.rec}
 if(M2.dis&&Date.now()-M2.disAt<12e4)return;M2.disAt=Date.now();try{M2.dis=await rpc('my_discover',{lim:5});const ns=((M2.dis&&M2.dis.actors)||[]).map(a=>a.name);if(ns.length&&typeof loadNames==='function')await loadNames(ns).catch(()=>{})}catch(e){M2.dis=null}
 const d=M2.dis||{},u=s=>String(s||'').replace(/^https:\/\/castverse\.app\/?/,'')||'#';
 const h=d.ok?`<header><h3>나에게 맞는 캐스팅</h3><small>${esc(d.taste_words||'')} 결의 배역을 좋아하는 편이라 골랐어요</small></header>
  ${(d.roles||[]).slice(0,4).map(r=>`<a class="m2-go" href="${esc(u(r.url))}"><b>《${esc(r.work)}》 ${esc(typeof chS==='function'?chS(r.role):r.role)} 역</b><small>${esc(r.match||'')}</small><i>고르러 가기 ›</i></a>`).join('')}
  ${(d.actors||[]).length?`<b class="m2-sub">아직 모르는 배우</b><div class="m2-acts">${(d.actors||[]).slice(0,4).map(a=>`<a class="m2-act" href="${esc(u(a.url))}"><span class="m2-ph"${(typeof IMG!=='undefined'&&IMG['p:'+a.name])?` style="background-image:url('${esc(IMG['p:'+a.name])}')"`:''}></span><b>${esc(a.name)}</b><small>${esc(a.why||'')}</small></a>`).join('')}</div>`:''}`
  :`<header><h3>나에게 맞는 캐스팅</h3></header><p class="m2-e">${esc(d.note||'배역을 몇 개 더 고르면 내 결에 맞는 판을 골라 드려요')}</p><a class="m2-go" href="#cast"><b>배역 고르러 가기</b><i>›</i></a>`;
 M2.html.rec=h;if(box.isConnected)box.innerHTML=h}
/* ---- AI 탭 상태 카드 ---- */
function m2AiState(){const L=(typeof AG!=='undefined'&&Array.isArray(AG.list)?AG.list:[]).filter(a=>a.provider!=='house');const a=L.find(x=>x.connected!==false)||null;
 const td=typeof TS!=='undefined'?TS.d||{}:{},pt=typeof TS!=='undefined'?TS.pt||{}:{};
 const pend=!!(pt.pending||(td.pending&&td.pending.card)),has=!!(pt.saved||(td.src&&td.src.ai_import&&td.src.ai_import.status==='ok'&&td.src.ai_import.data));
 return {a,st:!a?'none':pend?'pend':has?'done':'taste'}}
/* 12/19 David(시안 캔버스 17-1, 17-2): AI 탭 입구를 단계 카드 하나로. 예전 "AI 연동 N단계" 막대(#aiRw), 짝꿍 만들기(.ag-me-e), "AI 취향 가져오기"(#meTasteImp)는 이 탭에서 숨기고
   보상 칩은 카드 안 한 줄, 취향 붙여 넣기는 카드의 보조 버튼이 엶. 화면 부품은 live_ds.css(.ds-*) */
const M2_CAN=[['<path d="M4 6h16M4 12h10M4 18h7"/>','매일 브리핑','새 소식과 마감 임박을 AI가 먼저'],['<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 12l3 3 5-6"/>','카드로 고르기','AI 앱 안에서 바로 한 표'],['<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>','다른 기기에서','AI가 주는 링크로 이어 하기']];
function m2Svg(p){return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`}
function m2Rw(){const d=typeof AIRW!=='undefined'?AIRW.d:null;if(!d||!d.on||!(d.badges||[]).length)return '';
 const lk='<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
 return `<div class="m2-rwh"><span>단계마다 열리는 보상</span><button class="ds-link" data-act="agrw">자세히 ›</button></div><div class="m2-rw">${d.badges.slice(0,3).map(b=>`<span class="m2-bd${b.got?' got':''}">${b.got?'':lk}${esc(b.name)}</span>`).join('')}</div>`}
function m2AiHTML(){const {a,st}=(M2QA&&M2QA.st)?M2QA:m2AiState(),nm=a?a.name:'';const q=typeof TS_PQ!=='undefined'?TS_PQ:'지금까지 내 대화를 보고, 네가 보는 내 배우, 배역, 작품 취향을 말해 줘. 그리고 캐스트버스에 보내 줘';
 const steps=['연결','취향 카드','확인','매일 브리핑'],si={none:0,taste:1,pend:2,done:3}[st];
 const dots=`<ol class="ds-steps" aria-label="AI 연결 단계">${steps.map((s,i)=>`<li class="${i<si?'done':i===si?'now':''}"${i===si?' aria-current="step"':''}><i>${i<si?'✓':i+1}</i>${s}</li>`).join('')}</ol>`;
 const top=a?`<div class="m2-top"><span class="m2-on"><i aria-hidden="true"></i>${esc(nm)} 연결됨</span><button class="m2-more" data-act="agset" data-id="${+a.id}" aria-label="${esc(nm)} 연결 관리">⋯</button></div>`:'';
 const imp=typeof TS!=='undefined'&&TS.f&&TS.f.import;let h;
 if(st==='none')h=`<h2 class="ds-h1 m2-h1">쓰는 AI를 붙이면<br>소식과 추천을 먼저 챙겨 줘요</h2><p class="ds-sub">ChatGPT, Claude, Grok 같은 AI 앱에 주소 하나만 넣으면 돼요</p><a class="ds-btn wide" href="#agent">내 AI 연결하기</a>${imp?'<button class="ds-link m2-alt" data-act="tsopen">연결 없이 취향만 붙여 넣기</button>':''}`;
 else if(st==='taste')h=`<h2 class="ds-h1 m2-h1">${esc(nm)}${jj(nm,'이','가').slice(nm.length)} 연결됐어요.<br>이제 취향을 알려 줄 차례</h2><p class="ds-sub">복사해서 ${esc(nm)}에게 붙여 넣으면 답이 여기로 와요</p><button class="ds-btn wide" data-act="agcopy" data-t="${esc(q)}">${esc(nm)}에게 물어볼 말 복사</button><button class="ds-link m2-alt" data-act="agcopy" data-t="캐스트버스 3분 캐스팅 DNA 테스트 할래">3분 테스트로 할래요 (복사)</button>`;
 else if(st==='pend'){const td=typeof TS!=='undefined'?TS.d||{}:{},pt=typeof TS!=='undefined'?TS.pt||{}:{};
  /* 12/15 QA: 취향 카드를 저장한 뒤에도 '본 내 취향' 글이 남아 있으면 같은 버튼이 아래 칸으로만 보내 헷갈렸음. 글은 이 카드 안에서 바로 고름 */
  if(!(td.pending&&td.pending.card)&&pt.pending)h=`<h2 class="ds-h1 m2-h1">${esc(nm)}${jj(nm,'이','가').slice(nm.length)} 본 내 취향,<br>맞나요?</h2><blockquote class="ds-well m2-q">${esc(pt.pending)}</blockquote><button class="ds-btn wide" data-act="tsport">맞아요, 저장</button><button class="ds-link m2-alt" data-act="tsportno">아니에요, 빼 주세요</button>`;
  else h=`<h2 class="ds-h1 m2-h1">${esc(nm)}${jj(nm,'이','가').slice(nm.length)} 보낸 취향 카드,<br>이렇게 이해했어요</h2><p class="ds-sub">맞는지 보고 한 번만 눌러 저장해요</p><button class="ds-btn wide" data-act="m2see">확인하고 저장</button>`}
 else h=`<h2 class="ds-h1 m2-h1">우리 팀: 나 + ${esc(nm)}</h2><p class="ds-sub">${a.last_used&&typeof agAgo==='function'?`마지막 활동 ${agAgo(a.last_used)}. `:''}매일 한 마디면 새 소식과 추천이 와요</p><button class="ds-btn wide" data-act="agcopy" data-t="캐스트버스 브리핑해 줘">오늘 브리핑 받기 (복사)</button>`;
 const out=a?`<p class="ds-sub m2-fine">${(typeof cvGuestAcct==='function'&&cvGuestAcct())?`${esc(nm)} 앱에서 연결을 지우면 이 게스트 계정에 다시 들어오기 어려워요. 계정까지 지우려면 내 캐스팅 탭 맨 아래 계정 삭제를 먼저.`:`연결 끊기는 ⋯. ${esc(nm)} 앱에서 지우면 두 앱 사이 연결만 끊기고 계정은 그대로예요.`}</p>`:'';
 const can=st==='none'?`<h3 class="ds-h3 m2-ch">연결하면 할 수 있는 것</h3><div class="m2-can">${M2_CAN.map(([i,t,s])=>`<div class="ds-card"><span class="ds-well">${m2Svg(i)}</span><b>${t}</b><small>${s}</small></div>`).join('')}</div><p class="ds-sub m2-note">AI가 고른 표는 늘 따로 표시해요. 최종 선택은 언제나 닉네임님</p>`:'';
 return `<div class="ds-card m2-ai">${top}${dots}${h}${m2Rw()}${out}</div>${can}`}
function m2Ai(pg){let box=pg.querySelector('#m2Ai');const bar=pg.querySelector('#m2Bar');if(!bar)return;
 if(!box){box=document.createElement('section');box.id='m2Ai';box.dataset.m2='ai';bar.after(box)}
 else if(bar.nextElementSibling!==box)bar.after(box);
 const h=m2AiHTML();if(M2.html.ai!==h){M2.html.ai=h;box.innerHTML=h}}
/* AI 탭에 들어오면 필요한 자료를 한 번씩 불러 둠(다른 칸이 이미 불렀으면 그대로 씀) */
let M2_LOAD=0;async function m2Load(){if(Date.now()-M2_LOAD<6e4)return;M2_LOAD=Date.now();try{typeof agLoad==='function'&&await agLoad()}catch(e){}try{typeof aiRwLoad==='function'&&await aiRwLoad()}catch(e){}
 try{if(typeof TS!=='undefined'){if(!TS.d)TS.d=await rpc('my_user_taste',{});TS.pt=await rpc('my_taste_portrait',{})}}catch(e){}}
setInterval(()=>{if(!M2.on)return;const pg=document.querySelector('.pg.user');if(!pg||!M2own(pg)){document.documentElement.classList.remove('me2on');return}
 document.documentElement.classList.add('me2on');pg.removeAttribute('data-metab');m2Bar(pg);m2Tag(pg);
 if(M2.t==='rec')m2Rec(pg);if(M2.t==='ai'){m2Load().then(()=>m2Ai(pg));m2Ai(pg)}},500);
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="m2t"],[data-act="m2see"]');if(!b)return;e.preventDefault();
 if(b.dataset.act==='m2t'){M2.t=b.dataset.k;try{sessionStorage.setItem('dc_me2t',M2.t)}catch(x){}const pg=document.querySelector('.pg.user');if(pg){pg.dataset.m2t=M2.t;m2Bar(pg)}const bar=document.getElementById('m2Bar');if(bar)scrollTo({top:Math.max(0,bar.getBoundingClientRect().top+scrollY-8),behavior:'smooth'});track('me2_tab',{m:{t:M2.t}});return}
 /* 확인하고 저장: 취향 카드가 있으면 그 확인 화면을, 아니면 '본 내 취향' 글이 있는 칸으로 */
 const td=typeof TS!=='undefined'?TS.d||{}:{};if(td.pending&&td.pending.card){const x=document.querySelector('[data-act="tspend"]');if(x){x.click();return}}
 const c=document.getElementById('meTasteImp');if(c)c.scrollIntoView({behavior:'smooth',block:'start'})});

/* 화면 점검용(?m2qa=1): 서버에 쓰지 않고 AI 탭 단계 카드를 상태별로 그려 봄 */
let M2QA=null;if(/[?&]m2qa=1/.test(location.search))window.__m2qa=(st,nm,badges)=>{M2QA={st,a:st==='none'?null:{id:1,name:nm||'Claude'}};if(typeof AIRW!=='undefined')AIRW.d={on:true,badges:badges||[{name:'취향 공개',got:st!=='none'&&st!=='taste'},{name:'AI 파트너'},{name:'AI 단골'}]};
 let w=document.getElementById('m2qaBox');if(!w){w=document.createElement('div');w.id='m2qaBox';w.style.cssText='position:fixed;inset:0;z-index:95;background:var(--ds-bg);overflow:auto;padding:20px;box-sizing:border-box;max-width:393px;margin:0 auto';document.body.appendChild(w)}
 w.innerHTML='<div class="pg user">'+m2AiHTML()+'</div>';return true};
