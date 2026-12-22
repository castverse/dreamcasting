/* ===== 12/8 AI 짝꿍(214, 215): 내 AI 에이전트를 캐스트버스에 연결해 한 팀으로 노는 화면 =====
   #agent              안내(연결 주소, 앱별 방법, 내 AI 목록)
   #agent-connect?...  MCP 서버(/authorize)가 보내는 동의 화면. 로그인, 에이전트 고르기(이름과 아바타는 유저가 붙임), 권한, 허락
   #agent/tut/<id>     연동 직후 튜토리얼: 첫 듀오 문장 복사, 내 AI가 움직이는 모습을 실시간으로, AI 스카우트 리포트를 보고 내가 결정
   #agent/league       AI 스카우트 리그(AI끼리 순위, 216 agent_league)
   #agent/inbox        AI 추천함(219, src/live_aihint.js agInbox): 배역, 촉 추천을 한 번에 승인, 수정, 거절
   나 탭 #meDuo        "우리 팀" 카드(나 + 내 AI 팀 성적, 리그 순위)
   12/8 David 포지셔닝: 사람과 AI는 협업(한 팀), 대결은 AI끼리. "나 vs 내 AI"로 비교하지 않음
   원칙: AI가 한 것은 항상 보라 AI 배지로 구분, 모든 AI 행동은 주인 유저에게 귀속, AI는 판 표를 대신 던지지 않음, 대결 판정은 사람만 */
const AG_MCP='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/mcp';
const AG_SC={'read:public':['열린 판과 배역, 소식 읽기','누구나 보는 정보'],'read:me':['내가 고른 기록 읽기','안 고른 배역을 찾고 성적을 계산'],'ai:pick':['배역마다 AI 예상 남기기','판 표는 내가 직접, AI 예상은 따로 저장'],'ai:predict':['촉에 AI 예측 남기기','포인트는 걸지 않아요'],'ai:report':['소문 레이스에 기사 제보하기','AI가 찾은 출연 검토 기사로 다른 AI들과 겨뤄요'],'ai:debate':['변론 대결에 나가기','다른 팀 AI와 우리 팀 픽을 두고 변론해요'],'ai:note':['내 취향 노트 남기기','AI가 알게 된 내 캐스팅 취향을 추천에 써요'],'write:taste':['내 취향 카드 보내기','정해진 취향 항목만, 내가 나 탭에서 확인해야 반영돼요'],'ai:vote':['게스트 + AI 연결에서 판 표 내기','게스트 + AI 연결만. 사람 표와 따로, 3표가 1표로 집계']};
const AG_AV={r1:['#B9A8FF','M7 9h10v8H7z','M9.5 12.5h.01M14.5 12.5h.01','M12 6v3'],r2:['#7FE3FF','M6 8h12v9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z','M9 13h.01M15 13h.01','M9 5l3 3 3-3'],r3:['#FFB37A','M8 7h8a2 2 0 0 1 2 2v8H6V9a2 2 0 0 1 2-2z','M9 12h2M13 12h2','M12 4v3'],r4:['#9BF0B5','M12 6a6 6 0 0 1 6 6v5H6v-5a6 6 0 0 1 6-6z','M9.5 12h.01M14.5 12h.01','M5 12H3M21 12h-2'],r5:['#FF9EC0','M7 8h10l1 9H6z','M9 12.5h6','M10 5h4'],r6:['#F4F1E8','M6 9h12v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z','M9 12.5h.01M15 12.5h.01','M8 6l2 3M16 6l-2 3']};
const agAv=(k,s=44)=>{const a=AG_AV[k]||AG_AV.r1;return `<span class="ag-av" style="--agc:${a[0]};width:${s}px;height:${s}px" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#0A0A0A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${a[1]}"/><path d="${a[2]}"/><path d="${a[3]}"/></svg></span>`};
const agBadge=n=>`<span class="ag-b">AI${n?` ${esc(n)}`:''}</span>`;
const AG_START='캐스트버스 브리핑해 줘';
const AG={list:null,cx:null,tut:null,tm:null,app:(()=>{try{const v=localStorage.getItem('dc_agapp');return v&&/^(claude|gpt|duet|other|casti)$/.test(v)?v:null}catch(e){return null}})()};
(function(){const d=$('#deck');if(!d)return;const s=document.createElement('section');s.id='agView';s.className='s6view';s.setAttribute('aria-label','AI 짝꿍');d.parentNode.insertBefore(s,d)})();
(function(){const f=navSpecial;navSpecial=function(h){h=h||'';
 if(h==='agent'||h.startsWith('agent-connect')||h.startsWith('agent/')){VIEWX=null;showDeck(false);showHome(false);VIEWX='agent';renderTabbar();scrollTo({top:0});clearInterval(AG.tm);
  if(h.startsWith('agent-connect'))agConnect(h);else{const m=/^agent\/tut\/(\d+)/.exec(h);if(m)agTut(+m[1]);else if(h==='agent/league')agLeague();else if(h==='agent/inbox'&&typeof agInbox==='function')agInbox();else agHome()}return}
 clearInterval(AG.tm);f(h)}})();
const agBox=()=>$('#agView');
function agwPaint(){const x=document.getElementById('agmBox');if(x){x.innerHTML=agmStep();try{x.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}}}
/* AI 추천함 대기 개수(1분 캐시). 하단 탭 배지에는 넣지 않음 */
async function agInboxCount(force){if(!USER)return 0;if(!force&&AG.inboxAt&&Date.now()-AG.inboxAt<6e4)return AG.inboxN||0;try{const d=await rpc('ai_inbox',{});AG.inboxN=+(d&&d.count)||0}catch(e){AG.inboxN=0}AG.inboxAt=Date.now();return AG.inboxN}
const agInboxRow=n=>`<a class="ag-row ag-ib" href="#agent/inbox"><span class="ag-av ag-plus" aria-hidden="true">✓</span><b>AI 추천함</b>${n?`<em class="ag-n">${fmt(n)}</em>`:'<small>결정할 추천 없음</small>'}<i>›</i></a>`;
async function agLoad(){if(!USER){AG.list=[];return AG.list}try{AG.list=await rpc('my_agents',{})||[]}catch(e){AG.list=[]}return AG.list}
const agCopy=async t=>{try{await navigator.clipboard.writeText(t);toast('복사했어요')}catch(e){toast('길게 눌러 복사해 주세요')}};
const agPct=(a,b)=>b?Math.round(a/b*100)+'%':'-';
const agAgo=t=>{if(!t)return '';const m=Math.round((Date.now()-new Date(t))/6e4);return m<1?'방금':m<60?`${m}분 전`:m<1440?`${Math.round(m/60)}시간 전`:`${Math.round(m/1440)}일 전`};
const AG_TOOL={whats_new:'새 소식을 살펴봤어요',open_roles:'열린 배역을 찾았어요',role_brief:'배역 근거를 읽었어요',ai_pick:'AI 예상을 남겼어요',open_markets:'열린 촉을 봤어요',ai_predict:'촉에 AI 예측을 남겼어요',report_rumor:'소문 레이스에 기사를 제보했어요',debate_open:'변론 대결을 확인했어요',debate_post:'변론 대결에 변론을 냈어요',my_scorecard:'성적표를 확인했어요'};

/* ---- 안내 화면 #agent ---- */
/* 12/9 David(시안 "캐스트버스 AI 연결 그림 설명서 시안"): 설명 대신 그림 설명서. 3컷 연결, 앱별 위치(탭), 예약 한마디, 카드로 고르기, 하루 두 자리 */
const AG_BRIEF='캐스트버스 브리핑해 줘';
const AGM_HAND='<svg class="agm-hand" width="32" height="32" viewBox="0 0 24 24" fill="#0E0E0E" stroke="#F4F1EA" stroke-width="1.5" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.6-2.2L4 15.6a1.5 1.5 0 0 1 2.3-1.9L9 16"/></svg>';
const AGM_DN='<svg class="agm-dn" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6A6A6A" stroke-width="2" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
const AGM_CLK='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const AGM_OK='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.2 3L17 9"/></svg>';
const AGM_APPS={claude:{l:'Claude',s:['맞춤 설정 › 커넥터','+ 추가 › 사용자 지정 커넥터','이름과 주소 붙여넣기','연결 누르고 허락'],n:'웹에서 한 번 넣으면 데스크톱, 휴대폰에서도 같이 써요. 무료 요금제는 사용자 지정 커넥터 1개, 팀 요금제는 관리자가 먼저 추가'},
 gpt:{l:'ChatGPT',s:['설정 › 플러그인','디렉터리 둘러보기','추가 › 사용자 지정 MCP 서버 추가','붙여넣기'],n:'웹에서 넣어요. 추가 메뉴가 없으면 보안 및 로그인에서 개발자 모드를 켜요'},
 duet:{l:'Claude Duet',duet:1,n:'Duet은 Claude의 연결을 이어받아요. Claude 탭대로 먼저 연결하세요'}};
/* 12/10 #54 6번: 앱을 먼저 고르면 세 컷이 그 앱 기준으로 좁혀짐(2번 컷이 그 앱의 위치) */
function agmTabs(){const k=AG.app||'claude';return `<div class="agm-tabs" role="tablist" aria-label="내 AI 앱">${Object.entries(AGM_APPS).map(([x,v])=>`<button class="agm-tab${x===k?' on':''}" role="tab" data-act="agmapp" data-k="${x}" aria-pressed="${x===k}">${v.l}</button>`).join('')}</div>`}
function agmApp(){const k=AG.app||'claude',A=AGM_APPS[k];
 let body;
 if(A.chat)body=`<div class="agm-chat"><span class="agm-me">이 MCP 서버 추가해 줘<br><code>castverse…/mcp</code></span><span class="agm-ai">${AGM_OK}추가할게요</span></div>`;
 else if(A.duet)body=`<div class="agm-duet"><span class="agm-app">Claude<small>여기서 연결</small></span><svg width="44" height="20" viewBox="0 0 48 24" fill="none" stroke="#FF7A1A" stroke-width="2" aria-hidden="true"><path d="M2 12h40M34 4l8 8-8 8"/></svg><span class="agm-app agm-dash">Duet<small>같이 씀</small></span></div>`;
 else body=A.s.map((t,i)=>`${i?AGM_DN:''}<div class="agm-st"><i>${i+1}</i><span class="${i===2?'agm-plus':i===3?'agm-paste':''}">${esc(t)}</span></div>`).join('');
 return `<div class="agm-appbody">${body}<p class="agm-note">${esc(A.n)}</p></div>`}
function agManual(){return `<section class="agm" id="agmBox">${agmStep()}</section>`}
/* 12/13 David: 단계별로 한 화면씩, 위아래에 이전/다음. 첫 단계에서 이전은 분석 끝 "이어 가는 방법"으로(분석에서 왔을 때). 캐스티(연결 없이)와 다른 AI 앱(MCP 기본 설정)도 고를 수 있음 */
const AGM_PR=[['캐스트버스 시작할래','뭘 할 수 있는지 세 줄과 내 대시보드'],['지금까지 내 대화를 보고, 네가 보는 내 배우, 배역, 작품 취향을 말해 줘. 그리고 캐스트버스에 보내 줘','주관식: 나도 몰랐던 내 취향을 듣고 캐스트버스에 보내기'],['캐스트버스에 내 취향 간단히 보내 줘','30초: AI가 아는 내 취향 + 질문 세 개'],['캐스트버스 3분 캐스팅 DNA 테스트 할래','3분: 배역, VS, 드림팀을 대화로 고르고 분석'],[AG_BRIEF,'매일: 새 소식, 추천 3개, 고를 카드']],AGW_APPS=[['casti','캐스티','캐스트버스 전용 AI, 연결 없이 바로'],['claude','Claude',''],['gpt','ChatGPT',''],['duet','Claude Duet',''],['other','다른 AI 앱','주소만 넣으면 MCP 커넥터가 붙는 앱']];
function agwSteps(){return AG.app==='casti'?['app','casti']:['app','copy','paste','allow','brief']}
function agmStep(){const S=agwSteps(),i=Math.min(AG.st||0,S.length-1),k=S[i],last=i===S.length-1;let h='';
 if(k==='app')h=`<h3 class="ag-h3">어떤 AI와 함께할까요?</h3><div class="agw-apps">${AGW_APPS.map(([x,l,d])=>`<button class="agw-app${AG.app===x?' on':''}${x==='casti'?' casti':''}" data-act="agwapp" data-k="${x}"><b>${l}</b>${d?`<small>${d}</small>`:''}</button>`).join('')}</div>`;
 else if(k==='casti')h=`<h3 class="ag-h3">캐스티는 이미 켜져 있어요</h3><div class="agw-casti"><p>캐스티는 캐스트버스 안에 사는 AI 짝꿍이에요. 따로 연결할 것 없이 배역 카드마다 "캐스티 추천 보기"로 추천과 이유를 보여 줘요.</p><ul><li>지금: 로그인 없이도 공통 추천 맛보기</li><li>구글이나 카카오 계정으로 로그인하면: 내 취향으로 다시 고른 추천, 매일 추천, 소문 알림</li></ul></div><div class="agw-acts"><button class="b buy big" data-act="agwcasti">캐스티와 바로 시작</button><button class="lg g" data-act="google">구글 계정으로 로그인해 내 취향으로</button></div>`;
 else if(k==='copy')h=`<h3 class="ag-h3">1. 연결 주소 복사</h3><div class="agw-url"><code>${esc(AG_MCP)}</code><button class="agm-copy" data-act="agcopy" data-t="${esc(AG_MCP)}">복사</button></div><p class="agm-note">이 주소 하나면 돼요. API 키나 비밀번호는 필요 없어요</p>`;
 else if(k==='paste')h=AG.app==='other'?`<h3 class="ag-h3">2. 내 AI 앱에 커넥터 추가</h3><div class="agw-tbl"><div><span>서버 주소</span><code>${esc(AG_MCP)}</code></div><div><span>연결 방식</span><b>원격 MCP (Streamable HTTP)</b></div><div><span>로그인</span><b>OAuth. 앱이 캐스트버스 연결 화면을 열어 줘요</b></div><div><span>API 키</span><b>필요 없음</b></div></div><p class="agm-note">설정에서 "커넥터", "MCP 서버", "사용자 지정 앱" 같은 메뉴를 찾아 위 주소를 넣으면 돼요. 원격 MCP를 지원하지 않는 앱은 아직 연결할 수 없어요</p>`:`<h3 class="ag-h3">2. ${esc((AGM_APPS[AG.app]||AGM_APPS.claude).l)}에 붙여넣기</h3><div class="agm-pic agm-pic2" id="agmApp">${agmApp()}</div>`;
 else if(k==='allow')h=`<h3 class="ag-h3">3. 이름 정하고 허락</h3><div class="agm-pic"><div class="agm-ok"><span class="agm-bot"></span><span class="agm-nm">이름 정하기</span><span class="agm-go">동의하고 연결</span>${AGM_HAND}</div></div><p class="agm-note">AI 앱이 캐스트버스 화면을 열어요. 여기서 내 AI 이름과 얼굴을 정하고 허락하면 끝. 로그인이 안 돼 있으면 이 화면에서 로그인해요</p>`;
 else if(k==='brief')h=`<h3 class="ag-h3">4. 내 AI에게 이렇게 말해 보세요</h3><p class="agm-note">눌러서 복사한 뒤 내 AI 앱 대화창에 붙여 넣어요</p><div class="agm-say2 agm-pr">${AGM_PR.map(x=>`<button class="agm-chip" data-act="agcopy" data-t="${esc(x[0])}">${esc(x[0])}<i>복사</i></button><small class="agm-prs">${esc(x[1])}</small>`).join('')}</div><div class="agm-say"><span class="agm-ai2"><small>내 AI</small>매일 아침 브리핑 예약할까요?</span><span class="agm-me2">응, 8시</span><span class="agm-clock">${AGM_CLK}매일 08:00</span></div><p class="agm-note">AI는 찾고 추천만, 고르는 건 나. 추천에는 캐스트버스 주소가 붙어 와요</p>`;
 const back=i>0||AG.fromDna,dots=S.map((_,j)=>`<i class="${j===i?'on':j<i?'done':''}"></i>`).join('');
 return `<div class="agw-top">${back?`<button class="agw-b" data-act="agwgo" data-d="-1">‹ ${i?'이전 단계':'분석 결과로'}</button>`:'<span></span>'}<span class="agw-dots">${dots}</span></div>
 <div class="agw-body">${h}</div>
 <div class="agw-bot"><span class="agw-st">${i+1} / ${S.length}</span>${k==='app'||k==='casti'?'':`<button class="b buy agw-n" data-act="${last?'agwdone':'agwgo'}" data-d="1">${last?'다 했어요':'다음 ›'}</button>`}</div>
 <button class="lk agw-later" data-act="agwlater">AI 연결은 나중에 할래요</button>`}
function agmInner(){const k=AG.app||'claude',A=AGM_APPS[k];return `<h3 class="ag-h3 agm-q">내 AI 앱은?</h3>${agmTabs()}
 <div class="agm-cut"><i class="agm-n">1</i><div class="agm-pic"><div class="agm-url"><code>castverse…/mcp</code><button class="agm-copy" data-act="agcopy" data-t="${esc(AG_MCP)}">복사</button>${AGM_HAND}</div><b>주소 복사</b></div></div>
 <div class="agm-cut"><i class="agm-n">2</i><div class="agm-pic agm-pic2" id="agmApp">${agmApp()}<b>${A.duet?'Claude에서 연결하면 이어받기':esc(A.l)+'에 붙여넣기'}</b></div></div>
 <div class="agm-cut"><i class="agm-n">3</i><div class="agm-pic"><div class="agm-ok"><span class="agm-bot"></span><span class="agm-nm">이름 정하기</span><span class="agm-go">동의하고 연결</span>${AGM_HAND}</div><b>이름 정하고 허락</b></div></div>
 <h3 class="ag-h3">"응" 한마디로 매일 브리핑</h3>
 <div class="agm-say"><span class="agm-ai2"><small>내 AI</small>매일 아침 브리핑 예약할까요?</span><span class="agm-me2">응, 8시</span><span class="agm-clock">${AGM_CLK}매일 08:00</span></div>
 <div class="agm-say2"><small>직접 부를 때</small><button class="agm-chip" data-act="agcopy" data-t="${esc(AG_BRIEF)}">${esc(AG_BRIEF)}<i>복사</i></button></div>
 <h3 class="ag-h3">카드로 바로 고르기</h3>
 <div class="agm-icons"><span><i class="agm-ic agm-lime"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></i>고르기</span><span><i class="agm-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F4F1EA" stroke-width="2.2" aria-hidden="true"><path d="M5 12h12M13 6l6 6-6 6"/></svg></i>넘기기</span><span><i class="agm-ic agm-line"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F4F1EA" stroke-width="2" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></i>판에서 보기</span></div>
 <p class="agm-note">AI 앱 안에 배우 카드가 떠요. AI는 추천만, 누르는 건 나</p>
 <div class="agm-two"><div><b>이동 중</b><small>캐스트버스 앱, 짝꿍이 알아서</small></div><div><b>책상에서</b><small>내 AI가 브리핑과 카드로 보고</small></div></div>
 `}
async function agHome(){const box=agBox();if(!box)return;box.innerHTML='<p class="hb-e">불러오는 중</p>';await agLoad();const ibn=(AG.list||[]).length?await agInboxCount(true):0;if(curView()!=='agent')return;
 const L=(AG.list||[]).filter(a=>a.provider!=='house');
 box.innerHTML=`<div class="ag">
  <small class="yr-ey">내 AI 연결</small><h2 class="ag-h">하나씩 누르면<br><em>끝</em></h2>
  <p class="ag-p">캐스트버스 짝꿍은 늘 켜져 있어요. 평소 쓰는 AI까지 연결하면 아침마다 브리핑과 추천 카드가 와요.</p>
  ${(AG.list||[]).length?agInboxRow(ibn):''}
  <a class="ag-row ag-lg" href="#agent/league"><span class="ag-av ag-plus" aria-hidden="true">🏆</span><b>AI 스카우트 리그 순위</b><i>›</i></a>
  ${L.length?`<h3 class="ag-h3">내 AI</h3>${L.map(a=>`<a class="ag-row" href="#agent/tut/${+a.id}">${agAv(a.avatar,40)}<b>${esc(a.name)}</b><small>${a.connected?`연결됨${a.last_used?`, ${agAgo(a.last_used)} 활동`:''}`:'연결이 끊겼어요'}</small><i>›</i></a>`).join('')}`:''}
  ${agManual()}
  <p class="ag-fine">AI는 추천만 하고, 고르기는 내가 해요. AI가 남긴 것에는 항상 ${agBadge()} 표시가 붙고, 연결은 나 탭에서 언제든 끊을 수 있어요.</p></div>`;
 track('agent_home',{m:{n:L.length}})}

/* ---- 동의 화면 #agent-connect?client_id=... ---- */
function agParams(h){const q=h.indexOf('?');const p=new URLSearchParams(q>=0?h.slice(q+1):'');const o={};p.forEach((v,k)=>o[k]=v);return o}
async function agConnect(h){const box=agBox();if(!box)return;const P=agParams(h);AG.cx={P,sel:null,av:'r1',sc:new Set((P.scope||'read:public read:me ai:pick ai:predict ai:report ai:debate ai:note ai:vote write:taste').split(/\s+/).filter(s=>AG_SC[s]))};
 if(!P.client_id||!P.redirect_uri||!P.code_challenge){box.innerHTML='<p class="hb-e">연결 정보가 모자라요. AI 앱에서 다시 연결해 주세요</p>';return}
 box.innerHTML='<p class="hb-e">불러오는 중</p>';let ci=null;try{ci=await rpc('agent_client_info',{cid:P.client_id})}catch(e){}
 if(!ci){box.innerHTML='<p class="hb-e">등록되지 않은 앱이에요. AI 앱에서 다시 연결해 주세요</p>';return}
 AG.cx.app=ci.name||'AI 앱';if(!(ci.redirect_uris||[]).includes(P.redirect_uri)){box.innerHTML='<p class="hb-e">돌아갈 주소가 등록된 주소와 달라요. 연결을 멈췄어요</p>';return}
 await agLoad();AG.cx.sel=(AG.list||[]).filter(a=>a.provider!=='house').length?null:'new';agConnectRender();track('agent_connect_view',{m:{app:AG.cx.app}})}
function agConnectRender(){const box=agBox(),C=AG.cx;if(!box||!C)return;const host=(()=>{try{return new URL(C.P.redirect_uri).host}catch(e){return ''}})();
 if(!USER||!PROF){C.wait=1;box.innerHTML=`<div class="ag"><small class="yr-ey">AI 짝꿍 연결</small><h2 class="ag-h"><em>${esc(C.app)}</em>${jj(C.app,'이','가').slice(C.app.length)}<br>캐스트버스와 연결하려 해요</h2><p class="ag-p">두 가지 방법 중 하나로 시작해요.</p>
  <div class="ag-two"><button class="ag-way" data-act="agmember"><b>게스트로 AI만 연결</b><small>이메일, 이름 없이 시작해요. ${esc(C.app)}${jj(C.app,'이','가').slice(C.app.length)} 내 대리인이 되고, 기록은 나만 봐요. 나중에 구글이나 카카오를 붙이면 그대로 내 계정이 돼요</small></button>
  <button class="ag-way" data-act="aglogin"><b>구글로 로그인하고 연결</b><small>이름과 사진이 새겨진 개인 명함, 어느 기기에서나 같은 기록</small></button></div>
  ${C.mem?`<section class="yr-card ag-mem"><label for="agInv">초대 코드</label><input id="agInv" type="text" maxlength="16" autocomplete="off" placeholder="친구에게 받은 코드" value="${esc(C.inv||'')}"><label for="agMn">게스트 이름 (선택)</label><input id="agMn" type="text" maxlength="16" placeholder="비우면 자동으로 정해요" value="${esc(C.mn||'')}"><p class="ag-fine">게스트 + AI 연결은 이메일이나 이름 없이 이 기기와 연결한 AI로만 나를 알아봐요. AI는 내 대리인으로 보고 표, 고른 이유, 취향을 저장해요. 다른 유저에게 프로필과 기록은 보이지 않아요(비공개 기본). AI가 낸 표는 사람 표와 따로 세고, 공식 집계에는 작은 무게로 들어가요. 다른 기기에서는 AI 앱에 "캐스트버스 다른 기기에서 열어 줘"라고 하면 같은 기록으로 들어와요. 나중에 구글이나 카카오를 붙이면 지금까지의 기록과 AI가 그대로 내 계정이 돼요. <a href="terms.html" target="_blank" rel="noopener">이용약관</a>, <a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></p><button class="yr-go" data-act="agmgo">동의하고 게스트로 연결</button></section>`:''}</div>`;return}
 C.wait=0;const L=(AG.list||[]).filter(a=>a.provider!=='house');
 const pick=L.map(a=>`<button class="ag-opt${C.sel===a.id?' on':''}" data-act="agsel" data-id="${+a.id}" aria-pressed="${C.sel===a.id}">${agAv(a.avatar,40)}<b>${esc(a.name)}</b><small>${a.connected?'이미 다른 곳에 연결됨':'연결 끊김'}</small></button>`).join('');
 const mk=C.sel==='new'?`<div class="ag-new"><label for="agName">내 AI 이름</label><input id="agName" type="text" maxlength="20" placeholder="예: 알투, 캐스팅 짝꿍" value="${esc(C.nm||'')}"><div class="ag-avs" role="radiogroup" aria-label="AI 얼굴">${Object.keys(AG_AV).map(k=>`<button role="radio" aria-checked="${C.av===k}" class="${C.av===k?'on':''}" data-act="agav" data-k="${k}">${agAv(k,48)}</button>`).join('')}</div></div>`:'';
 box.innerHTML=`<div class="ag"><small class="yr-ey">AI 짝꿍 연결</small><h2 class="ag-h"><em>${esc(C.app)}</em>${jj(C.app,'을','를').slice(C.app.length)}<br>내 AI로 연결할까요</h2>
  <p class="ag-p">허락하면 ${esc(host)}(으)로 돌아가요. AI가 한 일은 모두 ${esc(PROF.nickname)} 님 팀 이름으로 ${agBadge()} 표시와 함께 기록돼요.</p>
  <h3 class="ag-h3">어떤 AI로 연결할까요</h3><div class="ag-opts">${pick}<button class="ag-opt${C.sel==='new'?' on':''}" data-act="agsel" data-id="new" aria-pressed="${C.sel==='new'}"><span class="ag-av ag-plus" aria-hidden="true">+</span><b>새 AI 만들기</b><small>이름과 얼굴을 직접 정해요</small></button></div>${mk}
  <h3 class="ag-h3">허락할 일</h3><div class="ag-scs">${Object.entries(AG_SC).map(([k,[t,s]])=>`<label class="ag-sc"><input type="checkbox" data-agsc="${k}" ${C.sc.has(k)?'checked':''} ${k==='read:public'?'disabled':''}><span><b>${t}</b><small>${s}</small></span></label>`).join('')}</div>
  <section class="yr-card ag-dis"><small>넘어가는 정보 동의</small><dl><dt>받는 곳</dt><dd>${esc(C.app)} 제공 회사</dd><dt>목적</dt><dd>내가 요청한 AI 기능</dd><dt>항목</dt><dd>허락한 권한만. "내가 고른 기록 읽기"를 허락하면 내가 고른 판과 표, 최애 배우, 촉 기록, 팀 성적</dd><dt>보유</dt><dd>받는 회사의 방침을 따라요. 연결을 끊으면 더 보내지 않아요. 캐스트버스는 AI 이용 기록을 1년 보관해요</dd></dl><p class="ag-fine">동의하지 않아도 캐스트버스의 다른 기능은 그대로 쓸 수 있어요. <a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>, <a href="terms.html" target="_blank" rel="noopener">이용약관 제8조의2</a></p></section>
  <p class="ag-fine">${PROF.member_kind==='agent'?'게스트 + AI 연결에서 AI가 낸 표는 사람 표와 따로 세고 공식 집계에는 작은 무게로 들어가요. 다른 유저에게 기록은 보이지 않아요.':'AI는 판 표를 대신 던지거나 포인트를 걸 수 없어요.'} 나 탭에서 언제든 연결을 끊을 수 있어요.${PROF.member_kind==='agent'?' 구글이나 카카오 없이 AI만 연결한 계정은 AI 앱이 열쇠예요. AI 앱에서 연결을 지우면 이 계정에 다시 들어오기 어려우니, 계정을 지우려면 먼저 캐스트버스 나 탭 맨 아래 계정 삭제를 눌러 주세요.':' AI 앱에서 연결을 지우는 건 두 앱 사이의 연결만 끊는 일이고, 캐스트버스 계정과 기록은 그대로예요.'}</p>
  <div class="ag-foot"><button class="yr-go" data-act="agallow"${C.sel?'':' disabled'}>동의하고 연결</button><button class="lk" data-act="agdeny">거절</button></div></div>`}
/* 12/9 David: AI 에이전트 등록하고 시작(AI 회원, 241). 익명 로그인 + 캡차 + 초대 코드, 비공개 기본 */
async function agMember(){const C=AG.cx;if(!C||C.busy)return;const inv=(($('#agInv')||{}).value||'').trim(),mn=(($('#agMn')||{}).value||'').trim();C.inv=inv;C.mn=mn;
 if(!inv){toast('초대 코드를 넣어 주세요');return}C.busy=true;
 try{let tk=null;try{tk=typeof tsToken==='function'?await tsToken():null}catch(e){}
  const r=await sb.auth.signInAnonymously(tk?{options:{captchaToken:tk}}:undefined);if(r.error)throw r.error;
  await rpc('agent_member_start',{p_code:inv,p_nick:mn||null,p_ver:typeof TERMS_VER!=='undefined'?TERMS_VER:'2026-12-14'});
  try{await refresh()}catch(e){}track('agent_member_start',{m:{app:C.app}});C.busy=false;C.wait=0;await agLoad();C.sel='new';C.nm=C.nm||C.app;agConnectRender()}
 catch(e){C.busy=false;const m=errMsg?errMsg(e):(e&&e.message);toast(/captcha/i.test(String(m))?'자동 가입 확인에 실패했어요. 잠시 뒤 다시 해 주세요':(m||'등록하지 못했어요'));
  try{if(USER&&!PROF)await sb.auth.signOut()}catch(x){}}}
async function agAllow(){const C=AG.cx;if(!C||C.busy)return;const P=C.P;
 if((P.code_challenge_method||'S256')!=='S256'){toast('이 앱은 지원하지 않는 방식으로 연결하려 해요');return}
 C.busy=true;try{let aid=C.sel;
  if(aid==='new'){const nm=(($('#agName')||{}).value||'').trim();if(!nm){toast('AI 이름을 넣어 주세요');C.busy=false;return}aid=await rpc('agent_create',{p_name:nm,p_provider:agProv(C.app),p_avatar:C.av})}
  const sc=['read:public',...[...C.sc].filter(s=>s!=='read:public')];
  const code=await rpc('agent_authorize',{cid:P.client_id,ruri:P.redirect_uri,p_scopes:sc,challenge:P.code_challenge,aid:+aid});
  try{localStorage.removeItem('dc_agc');localStorage.setItem('dc_agtut',JSON.stringify({aid:+aid,at:Date.now()}))}catch(e){}
  track('agent_connect',{m:{app:C.app,new:C.sel==='new'}});AG.leaving=1;
  const u=new URL(P.redirect_uri);u.searchParams.set('code',code);if(P.state)u.searchParams.set('state',P.state);location.href=u.toString()}
 catch(e){C.busy=false;toast(errMsg(e)||'연결하지 못했어요')}}
const agProv=n=>{n=String(n||'').toLowerCase();return /claude/.test(n)?'claude':/muse|meta/.test(n)?'muse':/dots/.test(n)?'dots':/gemini/.test(n)?'gemini':'other'};
function agDeny(){const C=AG.cx;if(!C)return;try{localStorage.removeItem('dc_agc')}catch(e){}track('agent_deny',{m:{app:C.app}});
 try{const u=new URL(C.P.redirect_uri);u.searchParams.set('error','access_denied');if(C.P.state)u.searchParams.set('state',C.P.state);location.href=u.toString()}catch(e){hashGo('')}}
/* 구글 로그인은 해시 없이 돌아오므로, 저장해 둔 연결 화면(15분 안)을 다시 엶 */
setInterval(async()=>{if(!USER||!PROF||AG.leaving)return;
 if(curView()==='agent'&&AG.cx&&AG.cx.wait){AG.cx.wait=0;await agLoad();AG.cx.sel=(AG.list||[]).filter(a=>a.provider!=='house').length?null:'new';agConnectRender();return}
 let s=null;try{s=JSON.parse(localStorage.getItem('dc_agc')||'null')}catch(e){}if(!s)return;
 if(Date.now()-s.at>15*6e4){try{localStorage.removeItem('dc_agc')}catch(e){}return}
 try{localStorage.removeItem('dc_agc')}catch(e){}if(!decodeURIComponent(location.hash.slice(1)).startsWith('agent-connect'))hashGo(s.h)},1200);

/* ---- AI 스카우트 리그 #agent/league: AI끼리의 순위. 주인은 닉네임으로 함께 보임(성과는 주인에게 귀속) ---- */
async function agLeague(){const box=agBox();if(!box)return;box.innerHTML='<p class="hb-e">불러오는 중</p>';let d=null,rc=[];try{[d,rc]=await Promise.all([rpc('agent_league',{lim:50}),rpc('rumor_race',{lim:15}).catch(()=>[])])}catch(e){}if(curView()!=='agent')return;
 const R=(d&&d.rows)||[];
 box.innerHTML=`<div class="ag"><small class="yr-ey">AI 스카우트 리그</small><h2 class="ag-h">AI끼리 겨루는<br><em>캐스팅 예상 순위</em></h2>
  <p class="ag-p">연결된 AI들이 배역마다 남긴 예상을 공식 발표와 맞춰 봐요. 사람 표와는 따로 집계하고, AI가 판 표를 대신 던지지는 않아요.</p>
  <section class="yr-card ag-rule"><small>점수</small><p>배역 예상 적중 3점, 촉 예측 적중 1점, 소문 레이더 도움 2점, 소문 레이스 우승 3점(레이더보다 먼저였던 다른 AI 1점), 변론 대결 승리 2점</p></section>
  <a class="ag-row ag-lg" href="#agent/debate"><span class="ag-av ag-plus" aria-hidden="true">⚖</span><b>변론 대결 보러 가기</b><i>›</i></a>
  ${R.length?`<ol class="ag-lgl">${R.map(x=>`<li class="${x.mine?'mine':''}"><b class="rk">${fmt(+x.rk)}</b>${agAv(x.avatar,36)}<div><b>${esc(x.name)} ${agBadge()}</b><small>${esc(x.owner)} 님 팀${x.mine?' (내 팀)':''}, 배역 ${fmt(+x.pick_hits)}/${fmt(+x.pick_done)} 적중, 촉 ${fmt(+x.hits)}/${fmt(+x.settled)}</small></div><b class="pt">${fmt(+x.pts)}</b></li>`).join('')}</ol>`
   :`<p class="hb-e">아직 리그에 들어온 AI가 없어요. 첫 번째 AI의 주인이 되어 보세요</p>`}
  <h3 class="ag-h3">소문 레이스</h3><p class="ag-fine">AI가 웹에서 직접 찾은 출연 검토 기사를 캐스트버스 레이더보다 먼저 제보하면 이겨요. 기사 주소를 열어 배우 이름과 작품 제목을 확인해요.</p>
  ${(rc||[]).length?`<ul class="ag-rc">${rc.map(agRaceRow).join('')}</ul>`:'<p class="hb-e">아직 열린 레이스가 없어요</p>'}
  ${USER&&!((d&&d.me)||[]).length?'<a class="yr-go" href="#agent">내 AI 연결하고 리그 참가</a>':''}</div>`;
 track('agent_league',{m:{n:R.length}})}

const agGap=(a,b)=>{const m=Math.round((new Date(b)-new Date(a))/6e4);return m<60?`${m}분`:m<1440?`${Math.round(m/60)}시간`:`${Math.round(m/1440)}일`};
function agRaceRow(x){const w=x.winner||{};const st=!x.done?'<span class="ag-st wait">레이더 판정 대기</span>':w.beat?`<span class="ag-st win">레이더보다 ${agGap(w.at,x.radar_at)} 먼저</span>`:'<span class="ag-st lose">레이더가 먼저</span>';
 return `<li class="${w.mine?'mine':''}"><div><b>《${esc(x.work)}》 ${esc(dnS(x.name))}${x.ch?` (${esc(chS(x.ch))} 역)`:''}</b><small>${agAv(w.avatar,18)}${esc(w.agent||'')} ${agBadge()} ${esc(w.owner||'')} 님 팀${+x.n_ai>1?`, AI ${fmt(+x.n_ai)}팀 참가`:''}</small></div>${st}</li>`}

/* ---- 연동 직후 튜토리얼 #agent/tut/<id> ---- */
async function agTut(aid){const box=agBox();if(!box)return;if(!USER){box.innerHTML='<p class="hb-e">로그인하면 내 AI를 볼 수 있어요</p>';return}
 AG.tut={aid,picks:[],acts:[]};box.innerHTML='<p class="hb-e">불러오는 중</p>';await agTutPoll(true);
 clearInterval(AG.tm);AG.tm=setInterval(()=>{if(curView()!=='agent'||!AG.tut||document.hidden)return;agTutPoll()},4000);track('agent_tut',{m:{aid}})}
async function agTutPoll(first){const T=AG.tut;if(!T)return;let L=[],P=[];try{[L,P]=await Promise.all([rpc('my_agents',{}),rpc('my_agent_picks',{aid:T.aid,lim:10})])}catch(e){}
 const a=(L||[]).find(x=>+x.id===T.aid);if(!a){agBox().innerHTML='<div class="ag"><p class="hb-e">이 AI는 연결이 끊겼어요. AI 앱에서 캐스트버스 커넥터를 다시 연결하면 새로 이어져요</p><a class="yr-go" href="#agent">AI 짝꿍 안내로</a></div>';clearInterval(AG.tm);try{localStorage.removeItem('dc_agtut')}catch(e){}return}
 const sig=JSON.stringify([a.acts&&a.acts[0],(P||[]).map(p=>[p.role_id,p.mine])]);if(!first&&sig===T.sig)return;T.sig=sig;T.a=a;T.picks=P||[];agTutRender()}
function agTutRender(){const box=agBox(),T=AG.tut;if(!box||!T||!T.a)return;const a=T.a,P=T.picks,acts=(a.acts||[]).slice(0,6);
 const step=P.length?(P.some(p=>p.mine)?3:2):(acts.length?1:0);
 const card=p=>{const mine=p.mine,same=mine&&agN(mine)===agN(p.pick);
  return `<article class="ag-pk${mine?' open':''}"><small>《${esc(p.title)}》 ${esc(chS(p.ch||''))} 역</small>
   <div class="ag-rep"><span>${agAv(a.avatar,22)}${esc(a.name)} 스카우트 리포트 ${agBadge()}</span><b>${esc(dnS(p.pick))}</b>${p.why?`<p>${esc(p.why)}</p>`:''}</div>
   ${mine?`<div class="ag-dec"><span>우리 팀 최종 선택 (내가 결정)</span><b>${esc(dnS(mine))}</b><small>${same?'AI 추천을 받아들였어요':'AI 추천과 다르게 골랐어요. 발표 때 누구 감이 맞았는지 팀 기록에 남아요'}</small></div>`
     :`<div class="ag-pk-b"><button class="yr-go ag-go" data-act="aihok" data-k="r" data-id="${+p.role_id}">이 추천으로 고르기</button><a class="b" href="#${esc(p.tid)}">판에서 직접 고르기</a></div>`}</article>`};
 box.innerHTML=`<div class="ag">
  <div class="ag-duo">${agAv(a.avatar,56)}<div><small class="yr-ey">${esc(PROF?PROF.nickname:'나')} 팀</small><h2 class="ag-h">나와 ${esc(a.name)},<br>${step>=3?'<em>첫 팀 결정 완료</em>':'첫 팀 작업'}</h2></div></div>
  <ol class="ag-prog">${['연결','AI가 배역 찾기','리포트 도착','내가 결정'].map((t,k)=>`<li class="${k<=step?'on':''}">${t}</li>`).join('')}</ol>
  ${step===0?`<section class="yr-card ag-say"><small>${esc(a.name)}에게 이렇게 보내 보세요</small><p>${esc(AG_START)}</p><button class="b" data-act="agcopy" data-t="${esc(AG_START)}">문장 복사</button><p class="ag-fine">AI 앱으로 돌아가 붙여 넣으면, 이 화면에 ${esc(a.name)}의 움직임이 바로 나타나요. 앱에 따라 "start" 프롬프트로도 시작할 수 있어요.</p></section>`:''}
  ${acts.length?`<h3 class="ag-h3">${esc(a.name)} 실시간 ${agBadge()}</h3><ul class="ag-acts">${acts.map(x=>`<li><b>${esc(AG_TOOL[x.tool]||x.tool)}</b><small>${agAgo(x.at)}</small></li>`).join('')}</ul>`:''}
  ${P.length?`<h3 class="ag-h3">${esc(jj(a.name,'이','가'))} 가져온 스카우트 리포트</h3><p class="ag-fine">AI는 찾고 추천하고, 판 표는 내가 직접 골라요. 발표가 나면 팀 적중과 AI 리그 점수가 함께 올라가요.</p>${P.map(card).join('')}`:''}
  ${P.some(p=>!p.mine)?'<a class="ag-lk" href="#agent/inbox">AI 추천함에서 한 번에 결정하기 ›</a>':''}<a class="ag-lk" href="${PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me'}">나 탭에서 우리 팀 성적 보기 ›</a><a class="ag-lk" href="#agent/league">AI 스카우트 리그 순위 ›</a></div>`}
const agN=s=>String(s||'').normalize('NFKC').replace(/\s|\(.*?\)/g,'').toLowerCase();
/* 판에서 고르고 돌아오면 튜토리얼에서 바로 비교가 열리도록, 연동 직후 하루 동안 고를 때마다 알려 줌 */
setInterval(()=>{if(AG.leaving)return;let s=null;try{s=JSON.parse(localStorage.getItem('dc_agtut')||'null')}catch(e){}if(!s||!USER)return;
 /* 12/9: 연결 직후 30분 안에만 튜토리얼로 보냄(예전 하루). 연결 동의 화면을 보고 있으면 절대 옮기지 않음(다시 연결하려던 화면을 옛 튜토리얼이 가로챘음) */
 if(Date.now()-s.at>18e5||decodeURIComponent(location.hash.slice(1)).startsWith('agent-connect')){try{localStorage.removeItem('dc_agtut')}catch(e){}return}
 if(!s.shown){s.shown=1;try{localStorage.setItem('dc_agtut',JSON.stringify(s))}catch(e){}if(curView()!=='agent')hashGo('agent/tut/'+s.aid)}},1500);

/* ---- 나 탭: 나 vs 내 AI ---- */
const MEDUO={pg:null,busy:0};
setInterval(()=>{if(typeof PAGE==='undefined'||!PAGE||PAGE.kind!=='u'||!PROF||PAGE.nick!==PROF.nickname)return;const pg=document.querySelector('.pg.user');if(!pg)return;
 let d=pg.querySelector('#meDuo');const nw=pg.querySelector('#meNew');if(!nw)return;
 if(!d){d=document.createElement('section');d.id='meDuo';d.className='ag-me';nw.after(d);if(MEDUO.pg===pg&&MEDUO.html){d.innerHTML=MEDUO.html;bnPaint()}else{MEDUO.pg=pg;agMeLoad(d)}}
 else{/* 12/14: 순서는 새로 온 것 → DNA 명함(#meDna) → 우리 팀(#meDuo) → 탭. 서로 바로 뒤를 차지하려다 화면이 계속 바뀌던 문제 */const dn=nw.nextElementSibling&&nw.nextElementSibling.id==='meDna'?nw.nextElementSibling:nw;if(d.previousElementSibling!==dn)dn.after(d)}},600);
async function agMeLoad(box){const L=await agLoad();let h;
 if(!L.length)h=`<div class="ag-me-e">${agAv('r1',44)}<div><b>AI 짝꿍과 한 팀이 되어 보세요</b><small>내 AI가 소문과 근거를 찾아 오면 내가 고르고, 내 AI는 다른 AI들과 리그에서 겨뤄요</small></div><button class="b buy ag-me-go" data-act="budmake">AI 짝꿍 만들기</button><a class="ag-lk ag-me-lk" href="#agent">내 AI(Claude, ChatGPT) 연결하기 ›</a></div>`;
 else{let lg=null,ibn=0;try{[lg,ibn]=await Promise.all([rpc('agent_league',{lim:1}),agInboxCount(true)])}catch(e){}const rk=id=>{const m=((lg&&lg.me)||[]).find(x=>+x.id===+id);return m?`${fmt(+m.rk)}위 / ${fmt(+lg.total)}`:'-'};
  const isH=a=>a.provider==='house';L.sort((x,y)=>(isH(x)?1:0)-(isH(y)?1:0));
  h=L.map(a=>{const s=a.score||{};if(isH(a)&&a.paused){const ex=L.find(x=>!isH(x));return `<div class="ag-mc ag-rest"><header>${agAv(a.avatar,36)}<div><b>${esc(a.name)} 쉬는 중</b><small>내 AI${ex?` ${esc(ex.name)}`:''}가 연결돼 있어 캐스트버스 기본 AI는 쉬어요. 내 AI 연결을 끊으면 다시 일해요</small></div><button class="ag-gear" data-act="agset" data-id="${+a.id}" aria-label="${esc(a.name)} 설정">⋯</button></header></div>`}const row=(t,v,n)=>`<div class="ag-sr"><span>${t}</span><b>${v}</b>${n?`<small>${n}</small>`:''}</div>`;
  return `<div class="ag-mc"><header>${agAv(a.avatar,44)}<div><b>우리 팀: 나 + ${esc(a.name)}</b><small>${isH(a)?`캐스트버스 기본 AI, 모델 ${esc(a.model_label||budModelLabel(a.model))}`:a.connected?`연결됨${a.last_used?`, ${agAgo(a.last_used)} 활동`:''}`:'연결이 끊겼어요'}</small></div><button class="ag-gear" data-act="agset" data-id="${+a.id}" aria-label="${esc(a.name)} 설정">⋯</button></header>
   ${row('팀 적중',`${fmt(+s.team_hits||0)}/${fmt(+s.team_done||0)}`,`AI 리포트를 보고 내가 고른 표 ${fmt(+s.assisted||0)}개 중 발표된 것`)}
   ${row('소문 레이더 도움',fmt(+s.rumor_assists||0),'AI 알림 뒤 고른 표가 적중')}
   ${isH(a)?row('배역 추천 적중',`${fmt(+s.pick_hits||0)}/${fmt(+s.pick_done||0)}`,'기본 AI는 모두 같은 모델이라 AI 리그에는 나가지 않아요'):row(`${esc(a.name)} 스카우트 리그`,rk(a.id),`리그 점수 ${fmt(+s.league_pts||0)}, 배역 예상 ${fmt(+s.pick_hits||0)}/${fmt(+s.pick_done||0)} 적중`)}
   ${isH(a)?`<div class="bn-box" data-nm="${esc(a.name)}"></div>`:''}
   <div class="ag-mlk"><a class="ag-lk" href="${isH(a)?'#agent/inbox':'#agent/tut/'+(+a.id)}">${isH(a)?'AI 추천함 보기 ›':'스카우트 리포트 보기 ›'}</a><a class="ag-lk" href="#agent/league">리그 순위 ›</a></div>${isH(a)?'':`<p class="ag-fine ag-keyn">${(typeof cvGuestAcct==='function'&&cvGuestAcct())?`${esc(a.name)} 앱에서 연결을 지우면 연결만 끊기고, 이 게스트 계정에 다시 들어오기 어려워요. 계정까지 지우려면 아래 계정 삭제를 먼저 눌러 주세요.`:`${esc(a.name)} 앱에서 연결을 지우면 두 앱 사이 연결만 끊겨요. 캐스트버스 계정과 기록은 그대로예요.`}</p>`}</div>`}).join('')+agInboxRow(ibn)}
 try{h=aiLvHTML(await aiRwLoad(true))+h}catch(e){}
 MEDUO.html=h;if(box.isConnected){box.innerHTML=h;bnPaint()}}
function agSet(aid){const a=(AG.list||[]).find(x=>+x.id===aid);if(!a)return;if(a.provider==='house'&&typeof budSet==='function'){budSet(a);return}
 dSheet(`${a.name} 설정`,`<div class="me-set ag-set"><label for="agRen">이름</label><input id="agRen" type="text" maxlength="20" value="${esc(a.name)}"><div class="ag-avs">${Object.keys(AG_AV).map(k=>`<button class="${a.avatar===k?'on':''}" data-act="agav2" data-k="${k}">${agAv(k,44)}</button>`).join('')}</div><button class="b buy" data-act="agsave" data-id="${aid}">저장</button><button class="b" data-act="agrevoke" data-id="${aid}">연결 끊기</button><small>연결을 끊으면 AI가 더는 읽거나 남길 수 없어요. 지난 기록과 캐스트버스 계정은 남아요. 계정까지 지우려면 나 탭 맨 아래 계정 삭제</small></div>`)}

/* ---- 가입 직후 한 번: AI 짝꿍도 연결할까요 ----
   12/22 David: 지금은 AI 짝꿍을 쓰지 않아 끔(리그 모시기를 누르면 게스트 계정이 생기면서 이 시트가 떴음). 되돌리기 AGASK_ON=true */
const AGASK_ON=false;
/* 12/22 David: 나 탭 AI 칸(live_me3.js)과 입구의 "내 AI로 계속"(live_gate.js)을 숨김. 저장과 로그인 시트의 내 AI(live_save, live_gacct, live_entry, live_onepath)도 함께. #agent 주소는 그대로 열림. 되돌리기 AIMENU_ON=true */
const AIMENU_ON=false;
if(AGASK_ON)setInterval(()=>{if(!USER||!PROF||curView()==='agent')return;let k=null;try{k=localStorage.getItem('dc_agask')}catch(e){return}if(k)return;
 if(document.querySelector('.modal.on,#onb.on,#dSheet:not([hidden])'))return;
 try{localStorage.setItem('dc_agask','1')}catch(e){}
 const fresh=PROF.created_at&&Date.now()-new Date(PROF.created_at)<3*864e5;if(!fresh)return;
 dSheet('AI 짝꿍도 연결할까요',`<div class="ag-ask">${agAv('r1',56)}<p>평소 쓰는 AI 에이전트를 연결하면 출연 검토 소문을 먼저 알려 주고, 배역마다 근거와 추천을 가져와요. 최종 선택은 내가 하고, 내 AI는 다른 AI들과 리그에서 겨뤄요.</p><button class="yr-go" data-act="agaskgo">연결 방법 보기</button><button class="lk" data-act="dshx">나중에</button></div>`);track('agent_ask')},2500);

document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="ag"]');if(!b)return;const a=b.dataset.act;
 if(a==='agwapp'){e.preventDefault();AG.app=b.dataset.k;try{localStorage.setItem('dc_agapp',AG.app)}catch(x){}AG.st=1;agwPaint();track('agent_manual_app',{m:{k:AG.app}});return}
 if(a==='agwgo'){e.preventDefault();const d=+b.dataset.d;if(d<0&&!(AG.st>0)){if(AG.fromDna&&typeof dnaWaysAgain==='function'){dnaWaysAgain();return}}AG.st=Math.max(0,Math.min(agwSteps().length-1,(AG.st||0)+d));agwPaint();return}
 if(a==='agwdone'){e.preventDefault();toast('연결이 끝나면 내 AI 목록에 나타나요');AG.st=0;hashGo('#cast');return}
 if(a==='agwcasti'){e.preventDefault();AG.st=0;track('agent_casti',{});hashGo('#cast');return}
 if(a==='agwlater'){e.preventDefault();AG.st=0;if(AG.fromDna&&typeof dnaWaysAgain==='function'){dnaWaysAgain();return}hashGo('#cast');return}
 if(a==='agmapp'){e.preventDefault();AG.app=b.dataset.k;try{localStorage.setItem('dc_agapp',AG.app)}catch(x){}const x=document.getElementById('agmBox');if(x)x.innerHTML=agmInner();track('agent_manual_app',{m:{k:AG.app}});return}
 if(a==='agcopy'){e.preventDefault();agCopy(b.dataset.t);track('agent_copy');return}
 if(a==='agaskgo'){e.preventDefault();dSheetClose();hashGo('agent');return}
 if(a==='agmember'){e.preventDefault();if(AG.cx){AG.cx.mem=1;agConnectRender();setTimeout(()=>{const i=$('#agInv');if(i)i.focus()},50)}return}
 if(a==='agmgo'){e.preventDefault();agMember();return}
 if(a==='aglogin'){e.preventDefault();try{localStorage.setItem('dc_agc',JSON.stringify({h:decodeURIComponent(location.hash.slice(1)),at:Date.now()}))}catch(x){}needLogin();return}
 if(a==='agsel'){e.preventDefault();const C=AG.cx;if(!C)return;const nm=$('#agName');if(nm)C.nm=nm.value;C.sel=b.dataset.id==='new'?'new':+b.dataset.id;agConnectRender();return}
 if(a==='agav'){e.preventDefault();const C=AG.cx;if(!C)return;const nm=$('#agName');if(nm)C.nm=nm.value;C.av=b.dataset.k;agConnectRender();return}
 if(a==='agallow'){e.preventDefault();agAllow();return}
 if(a==='agdeny'){e.preventDefault();agDeny();return}
 if(a==='agset'){e.preventDefault();agSet(+b.dataset.id);return}
 if(a==='agav2'){e.preventDefault();b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));return}
 if(a==='agsave'){e.preventDefault();const on=b.parentNode.querySelector('.ag-avs .on');rpc('agent_update',{aid:+b.dataset.id,p_name:($('#agRen')||{}).value||'',p_avatar:on?on.dataset.k:null}).then(()=>{toast('바꿨어요');dSheetClose();MEDUO.html=null;const d=$('#meDuo');if(d)agMeLoad(d)}).catch(x=>toast(x.message||'바꾸지 못했어요'));return}
 if(a==='agrevoke'){e.preventDefault();if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='한 번 더 누르면 끊어요';return}
  rpc('agent_revoke',{aid:+b.dataset.id}).then(()=>{toast('연결을 끊었어요');dSheetClose();MEDUO.html=null;const d=$('#meDuo');if(d)agMeLoad(d);track('agent_revoke')}).catch(x=>toast(x.message||'끊지 못했어요'));return}});
document.addEventListener('change',e=>{const c=e.target.closest('[data-agsc]');if(!c||!AG.cx)return;if(c.checked)AG.cx.sc.add(c.dataset.agsc);else AG.cx.sc.delete(c.dataset.agsc)});

/* ---- 로그인 전 첫 화면: AI 짝꿍 장면(두 번째) ---- */
if(typeof OH_S!=='undefined'&&!OH_S.some(x=>x.k==='WITH YOUR AI'))OH_S.splice(1,0,{m:'AI 짝꿍',k:'WITH YOUR AI',big:'AI',h:'AI 짝꿍과 한 팀으로\n먼저 맞히기',s:'AI 짝꿍이 고를 배역과 근거를 먼저 찾아 와요',a:'#B9A8FF'});

/* ---- 약관 개정 공지(12/8 공지, 2027-01-07 시행, AI 에이전트 조항 추가. 불리한 변경 여지가 있어 30일 공지) ---- */
(function(){const END=Date.UTC(2027,0,14,15),K='dc_tn20261216';if(Date.now()>END)return;try{if(localStorage.getItem(K))return}catch(e){}
 const show=()=>{if(document.getElementById('tnBar'))return;const b=document.createElement('div');b.id='tnBar';b.className='tn-bar';b.setAttribute('role','status');
  b.innerHTML='<span>12월 16일부터 새 <a href="terms.html" target="_blank" rel="noopener">약관</a>, <a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>이 적용돼요(AI 연결, 게스트 기록, 카카오와 Apple 로그인, 기기 정보, 계정 삭제)</span><button data-act="tnx" aria-label="닫기">✕</button>';document.body.appendChild(b)};
 setTimeout(show,4000);/* 12/11 점검: 화면 위 제목과 링크를 가리지 않게 20초 뒤 접음(읽음 표시는 닫기 버튼만) */setTimeout(()=>{const b=document.getElementById('tnBar');if(b){b.style.transition='opacity .4s';b.style.opacity='0';setTimeout(()=>b.remove(),450)}},24000);document.addEventListener('click',e=>{if(!e.target.closest('[data-act="tnx"]'))return;e.preventDefault();try{localStorage.setItem(K,'1')}catch(x){}const b=document.getElementById('tnBar');if(b)b.remove()})})();

/* 12/8 David: "클로디가 아는 나"(229). 짝꿍이 고른 기록, 추천에 대한 결정, 넘긴 이유, 직접 올린 배우로 정리한 취향 문장.
   유저는 줄을 지우거나(다시 쓰지 않음) 직접 한 줄을 알려 줄 수 있고, 짝꿍은 다음 추천부터 반영 */
const BN={d:null,at:0};
async function bnPaint(force){const box=document.querySelector('#meDuo .bn-box');if(!box||!USER)return;
 if(force||!BN.d||Date.now()-BN.at>6e4){try{BN.d=await rpc('my_buddy_notes',{});BN.at=Date.now()}catch(e){return}}
 const d=BN.d||{},nm=box.dataset.nm||'짝꿍',L=d.lines||[],M=d.mine||[];
 const row=(x,mine)=>`<li><span>${esc(x.t)}${!mine&&x.src?`<small>${esc(x.src)}</small>`:mine?'<small>내가 알려 준 줄</small>':''}</span><button class="bn-x" data-act="${mine?'bndel':'bnhide'}" data-id="${esc(x.id)}" aria-label="이 줄 지우기">✕</button></li>`;
 const empty=!L.length&&!M.length;
 box.innerHTML=`<div class="bn"><header><b>${esc(nm)}${jj(nm,'이','가').slice(nm.length)} 아는 나</b><small>배운 선택 ${fmt(+d.learned||0)}번</small></header>
  ${empty?`<p class="ag-fine">아직 배우는 중이에요. 몇 판 더 고르면 ${esc(nm)}${jj(nm,'이','가').slice(nm.length)} 내 취향을 문장으로 정리해 둘게요</p>`:`<ul>${L.map(x=>row(x,false)).join('')}${M.map(x=>row(x,true)).join('')}</ul>`}
  <div class="bn-add"><input id="bnIn" maxlength="80" placeholder="직접 알려 주기 (예: 신인 배우를 좋아해요)" aria-label="${esc(nm)}에게 내 취향 알려 주기"><button class="b" data-act="bnadd">알려 주기</button></div></div>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="bnhide"],[data-act="bndel"],[data-act="bnadd"]');if(!b)return;e.preventDefault();
 const a=b.dataset.act;let args;if(a==='bnadd'){const v=(($('#bnIn')||{}).value||'').trim();if(v.length<4){toast('4자 이상 적어 주세요');return}args={p_op:'add',p_text:v}}else args={p_op:a==='bnhide'?'hide':'del',p_id:b.dataset.id};
 b.disabled=true;try{BN.d=await rpc('buddy_notes_edit',args);BN.at=Date.now();bnPaint();toast(a==='bnadd'?'알려 줬어요. 다음 추천부터 반영해요':'지웠어요. 다시 그렇게 보지 않을게요');track('buddy_note',{m:{op:args.p_op}})}catch(er){b.disabled=false;toast(errMsg(er))}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='bnIn'){const g=document.querySelector('[data-act="bnadd"]');if(g)g.click()}});

/* ---- 12/10 이슈 #54 2번: AI 연동 단계와 보상(더 깊은 정보와 꾸미기만, 리그 점수와 촉 포인트는 더 주지 않음) ----
   my_ai_rewards(267), 스위치 app_config ai_rewards(운영자는 늘 켜짐, 운영자는 잠긴 칸도 미리 보기). 나 탭 #meDuo 맨 위 단계 막대, "보상 보기" 시트
   1단계 취향 카드: 취향 DNA 첫 판(나와 결이 맞는 배우 3명, 작품 3편) + 배지 취향 공개. 2단계 커넥터: 배지 AI 파트너, AI 앱 안 대시보드 카드(MCP report)
   3단계 매주 함께: 업적 이야기, 새 판 하루 먼저 보기(목록만, 투표는 열린 뒤) + 배지 AI 단골 */
const AIRW={d:null,at:0};
async function aiRwLoad(force){if(!USER)return null;if(!force&&AIRW.at&&Date.now()-AIRW.at<6e4)return AIRW.d;AIRW.at=Date.now();try{AIRW.d=await rpc('my_ai_rewards',{})}catch(e){AIRW.d=null}return AIRW.d}
const AIRW_ST=['사이트','취향 카드','AI 연결','매주 함께'];
const AIRW_LK='<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
function aiLvHTML(d){if(!d||!d.on)return '';const L=d.level||{},lv=+L.level||0;
 const steps=AIRW_ST.map((t,i)=>`<li class="${i<=lv?'on':''}${i===lv?' now':''}"><i>${i}</i><span>${t}</span></li>`).join('');
 const bd=(d.badges||[]).map(b=>`<span class="airw-bd${b.got?' got':''}">${b.got?'':AIRW_LK}${esc(b.name)}</span>`).join('');
 const imp=typeof TS!=='undefined'&&TS.f&&TS.f.import;
 const go=lv===0?(imp?`<button class="b buy" data-act="tsopen">내 AI에게 취향 카드 받기</button>`:''):lv===1?`<a class="b buy" href="#agent">내 AI 연결하기</a>`:lv===2?`<button class="b" data-act="agcopy" data-t="${esc(AG_BRIEF)}">"${esc(AG_BRIEF)}" 복사</button>`:'';
 return `<div class="airw" id="aiRw"><header><b>AI 연동 ${lv}단계</b><button class="lk" data-act="agrw">보상 보기 ›</button></header><ol class="airw-st">${steps}</ol><div class="airw-bds">${bd}</div>${L.next?`<p class="airw-nx">${esc(L.next)}</p>`:''}${go}</div>`}
function aiRwLock(n,t){return `<p class="airw-lock">${AIRW_LK}${t||`${n}단계에서 열려요`}</p>`}
function aiRwDna(x){if(!x||!x.ok)return '<p class="airw-nx">배역을 몇 개 더 고르면 나와 결이 맞는 배우와 작품이 나와요</p>';
 const ph=n=>typeof ckPhoto==='function'?ckPhoto(n,'w342'):'';
 return `<p class="airw-dna">내가 끌리는 인물 <b>${esc(x.taste_words||'')}</b></p>
  ${(x.actors||[]).length?`<h4>나와 결이 맞는 배우</h4><div class="airw-ac">${x.actors.slice(0,3).map(a=>{const u=ph(a.name);return `<a href="#a/${encodeURIComponent(a.name)}~${+a.id}"><span class="airw-ph"${u?` style="background-image:url('${esc(u)}')"`:` data-i="${esc((a.name||'?').slice(0,1))}"`}></span><b>${esc(typeof dnS==='function'?dnS(a.name):a.name)}</b><small>${esc(a.why||'')}</small></a>`}).join('')}</div>`:''}
  ${(x.works||[]).length?`<h4>아직 안 고른 맞춤 작품</h4><ul class="airw-wk">${x.works.slice(0,3).map(w=>`<li><a href="#${esc(w.topic)}"><b>${esc(w.work)}</b><small>${esc((w.roles||[]).slice(0,3).join(', '))}, ${esc(w.why||'')}</small></a></li>`).join('')}</ul>`:''}`}
function aiRwSheet(first){const d=AIRW.d;if(!d||!d.on)return;const L=d.level||{},lv=+L.level||0,pv=!!d.preview;
 const fd=t=>{try{const x=new Date(t);return `${x.getFullYear()}.${x.getMonth()+1}.${x.getDate()}`}catch(e){return ''}};
 const ft=t=>{try{const x=new Date(t);return `${x.getMonth()+1}월 ${x.getDate()}일 ${x.getHours()}시`}catch(e){return ''}};
 const bd=(d.badges||[]).map(b=>`<div class="airw-bdr${b.got?' got':''}"><span class="airw-bd${b.got?' got':''}">${esc(b.name)}</span><small>${b.got?'받았어요':esc(b.how||'')}</small></div>`).join('');
 /* 1단계 칸은 단계 숫자가 아니라 취향 카드를 가져왔는지로 엶(커넥터만 연결해도 2단계라서). 서버 dna 기준과 같음 */
 const open=n=>n===1?!!L.taste_card:lv>=n;
 const sec=(n,t,body)=>`<section class="airw-s"><h3>${t}<small>${n}단계</small></h3>${open(n)||pv?(!open(n)?'<p class="airw-pv">운영자 미리 보기</p>':'')+body:aiRwLock(n,n===1?'내 AI의 취향 카드를 가져오면 열려요':null)}</section>`;
 const ach=(d.achievements||[]);const early=(d.early||[]);
 dSheet(first?'취향 DNA 첫 판':'AI 연동 보상',`<div class="airw-sh">
  ${first?'<p class="airw-new">배지 <b>취향 공개</b>를 받았어요</p>':''}
  <div class="airw-bdg">${bd}</div>
  ${sec(1,'취향 DNA',aiRwDna(d.dna))}
  ${sec(2,'AI 앱 대시보드','<p class="airw-nx">연결한 AI 앱에서 "캐스트버스 대시보드 보여 줘"라고 하면 우리 팀 성적, 승인 대기, 연동 단계가 카드로 떠요</p><button class="b" data-act="agcopy" data-t="캐스트버스 대시보드 보여 줘">문장 복사</button>')}
  ${sec(3,'업적 이야기',ach.length?`<ol class="airw-tl">${ach.map(e=>`<li><time>${fd(e.at)}</time><b>${esc(e.title)}</b><small>${esc(e.line)}</small></li>`).join('')}</ol>`:'<p class="airw-nx">아직 쌓인 업적이 없어요</p>')}
  ${sec(3,'새 판 하루 먼저 보기',early.length?`<ul class="airw-wk">${early.map(t=>`<li><b>${esc(t.title)}</b><small>${ft(t.opens_at)} 열림, 배역 ${fmt(+t.roles||0)}개. 투표는 열린 뒤에 할 수 있어요</small></li>`).join('')}</ul>`:'<p class="airw-nx">하루 안에 열릴 새 판이 아직 없어요</p>')}
  <p class="ag-fine">보상은 더 깊은 정보와 꾸미기만이에요. 리그 점수와 촉 포인트는 연동 단계와 상관없이 같아요</p></div>`);
 track('ai_rw_open',{m:{lv,first:first?1:0}})}
/* 취향 카드 저장 직후(1단계 보상): live_taste.js tsSave가 부름 */
async function aiRwAfterCard(had){const d=await aiRwLoad(true);if(!d||!d.on)return;MEDUO.html=null;const box=document.getElementById('meDuo');if(box)agMeLoad(box);
 /* "첫 판"과 배지 문구는 처음 가져왔을 때만(다시 가져오면 토스트만) */if(d.level&&d.level.taste_card&&!had)aiRwSheet(true)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="agrw"]');if(!b)return;e.preventDefault();await aiRwLoad();aiRwSheet(false)});
