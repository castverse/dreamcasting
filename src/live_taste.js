/* 12/10 이슈 #32 3단계: AI 취향 가져오기(설계 dreamcasting/taste-profiling-2026-12-09.md 2-2)
   나 탭 내 페이지에 카드 한 장(#meTasteImp, 12/10 #meTaste는 내 캐스팅 성향 카드가 쓰고 있어 이름 바꿈). 복사용 프롬프트(한국어, English) → 내 AI의 답 붙여 넣기 → Edge Function taste가 정해진 항목만 읽음(원문 저장 안 함)
   → "이렇게 이해했어요" 칩(모두 켠 채, 틀린 것만 눌러 빼기, 빠진 작품이나 배우는 더하기) → taste_import_save(255 user_taste에 반영)
   외부 AI가 MCP submit_taste_card로 보낸 카드는 확인 대기로 와서 같은 칩 화면에서 확인. 뺀 칩은 "틀림"일 뿐 싫어함 신호가 아님
   스위치: taste_flags().import(app_config taste_import, 운영자는 늘 켜짐). 꺼져 있으면 아무것도 보이지 않음 */
const TS={f:null,fat:0,d:null,pg:null,html:null,lang:'ko',chips:[],via:'paste',sum:''};
const TS_P={
 ko:`내 드라마, 영화 취향을 캐스트버스(가상 캐스팅 서비스)에 옮기려고 해. 지금까지 나와 나눈 대화에서 알게 된 것만 아래 형식 그대로, 코드 블록 하나로 답해 줘. 모르는 줄은 비워 둬.
이름, 나이, 직업, 사는 곳, 건강, 연애, 가족 같은 개인 정보는 쓰지 마.

[캐스트버스 취향 카드]
좋아하는 작품: (드라마나 영화 제목 최대 5개, | 로 구분)
좋아하는 배우: (최대 3명, | 로 구분)
끌리는 장르: (로맨스 | 코미디 | 드라마 | 스릴러 | 범죄 | 미스터리 | 액션 | 판타지 | SF | 공포 | 사극 | 가족 중에서)
다정한 인물 vs 냉정한 인물: (다정 | 냉정 | 상관없음)
밝은 인물 vs 그늘 있는 인물: (밝음 | 그늘 | 상관없음)
머리 쓰는 인물 vs 몸 던지는 인물: (머리 | 몸 | 상관없음)
지키는 인물 vs 차지하는 인물: (지킴 | 차지 | 상관없음)
실사화 캐스팅: (원작과 닮은 배우 | 연기 잘하는 배우 | 상관없음)
배우 선호: (검증된 스타 | 새로운 신인 | 상관없음)
즐겨 보는 작품 나라: (한국 | 미국과 영어권 | 일본 | 중화권 중에서)
못 참는 것: (발연기 | 너무 잔인함 | 막장 | 없음 중에서)
한 줄 요약: (내 캐스팅 취향 한 줄, 30자 안)`,
 en:`I want to bring my TV and movie taste into Castverse (a fan casting app). Using only what you have learned about me in our conversations, answer in exactly this format, in a single code block. Leave a line empty if you don't know.
Do not include personal information such as my name, age, job, location, health, relationships or family.

[Castverse taste card]
Favorite titles: (up to 5 shows or movies, separated by |)
Favorite actors: (up to 3, separated by |)
Genres: (choose from romance | comedy | drama | thriller | crime | mystery | action | fantasy | sci-fi | horror | historical | family)
Warm or cold characters: (warm | cold | either)
Bright or shadowed characters: (bright | shadowed | either)
Brains or body characters: (brains | body | either)
Protectors or takers: (protect | take | either)
Live-action casting: (looks like the original | strong acting | either)
Star or newcomer: (proven stars | new faces | either)
Regions: (choose from Korea | US and English-language | Japan | Greater China)
Can't stand: (choose from bad acting | too violent | makjang | none)
One-line summary: (my casting taste in one line, under 60 characters)`};
const TS_AX={wc:['다정한 인물에 끌려요','냉정한 인물에 끌려요'],ld:['밝은 인물에 끌려요','그늘 있는 인물에 끌려요'],mp:['머리 쓰는 인물에 끌려요','몸 던지는 인물에 끌려요'],ga:['지키는 인물에 끌려요','차지하는 인물에 끌려요'],orig:['원작과 닮은 배우가 좋아요','연기 잘하는 배우가 먼저예요'],star:['검증된 스타가 좋아요','새로운 신인이 좋아요']};
const TS_RG={kr:'한국 작품',intl:'미국과 영어권 작품',jp:'일본 작품',cn:'중화권 작품'},TS_AV={bad_acting:'발연기는 못 참아요',gore:'너무 잔인한 건 못 참아요',makjang:'막장은 못 참아요'};
const TS_G=[['works','좋아하는 작품'],['actors','좋아하는 배우'],['genres','끌리는 장르'],['ax','끌리는 인물과 캐스팅'],['regions','즐겨 보는 나라'],['avoid','못 참는 것']];

async function tsFlags(){if(!USER)return null;if(TS.fat&&Date.now()-TS.fat<3e5)return TS.f;TS.fat=Date.now();/* 실패도 5분 기억(0.8초마다 다시 부르지 않게) */try{TS.f=await rpc('taste_flags',{})}catch(e){TS.f=null}return TS.f}

/* ---- 나 탭 카드 ---- */
setInterval(async()=>{if(typeof PAGE==='undefined'||!PAGE||PAGE.kind!=='u'||!PROF||PAGE.nick!==PROF.nickname)return;const pg=document.querySelector('.pg.user');if(!pg)return;
 /* 12/10: meLayout이 #meId를 #meDuo 바로 뒤에 두므로 그 사이에 넣으면 서로 자리를 뺏음. 캐스팅 감독 탭 안, 내 캐스팅 성향 카드 아래에 둠 */
 const anchor=pg.querySelector('#meId #meTaste')||pg.querySelector('#meId .me-sw');if(!anchor)return;
 const f=await tsFlags();if(!f||!(f.import||f.mcp))return;/* 12/15: 내 AI 앱이 보낸 취향 카드(MCP) 확인은 taste_mcp로 먼저 열림, 붙여 넣기(Gemini)는 taste_import */
 let d=pg.querySelector('#meTasteImp');
 if(!d){d=document.createElement('section');d.id='meTasteImp';d.className='ts-me';d.dataset.mt='dir';anchor.after(d);if(TS.pg===pg&&TS.html)d.innerHTML=TS.html;else{TS.pg=pg;tstLoad(d)}}
 else if(d.previousElementSibling!==anchor)anchor.after(d);
 if(d.dataset.mt!=='dir')d.dataset.mt='dir'},800);
async function tstLoad(box){try{TS.d=await rpc('my_user_taste',{})}catch(e){TS.d=null}try{TS.pt=await rpc('my_taste_portrait',{})}catch(e){TS.pt=null}tsPaint(box)}
/* 12/15 David: AI가 보는 내 취향(주관식 글). 확인 대기면 맞아요/빼기, 저장됐으면 보여 주고 지우기 */
const TS_PQ='지금까지 내 대화를 보고, 네가 보는 내 배우, 배역, 작품 취향을 말해 줘. 그리고 캐스트버스에 보내 줘';
function tsPortHTML(){const p=TS.pt||{};if(p.pending)return `<div class="ts-port"><span class="ag-b">AI</span><b>${esc(p.pending_agent||'내 AI')}${jj(p.pending_agent||'내 AI','이','가').slice((p.pending_agent||'내 AI').length)} 본 내 취향</b><p>${esc(p.pending)}</p><div class="ts-row"><button class="b buy" data-act="tsport">맞아요, 저장</button><button class="lk" data-act="tsportno">빼기</button></div></div>`;
 if(p.saved)return `<div class="ts-port"><span class="ag-b">AI</span><b>${esc(p.saved_agent||'내 AI')}${jj(p.saved_agent||'내 AI','이','가').slice((p.saved_agent||'내 AI').length)} 본 내 취향</b><p>${esc(p.saved)}</p><div class="ts-row"><button class="lk" data-act="tsportclr">지우기</button></div></div>`;return ''}
function tsPaint(box){box=box||document.getElementById('meTasteImp');if(!box)return;const d=TS.d||{},im=d.src&&d.src.ai_import,has=im&&im.status==='ok'&&im.data,pd=d.pending;
 const sumChips=has?tsChipsOf(im.data).slice(0,8).map(c=>`<span class="ts-tag">${esc(c.label)}</span>`).join(''):'';
 const h=`<div class="ts-card"><header><b>AI 취향 가져오기</b><small>${TS.f&&TS.f.import?'평소 쓰는 AI에게 내 드라마, 영화 취향을 물어 붙여 넣으면 캐스트버스가 바로 알아들어요':'연결한 AI 앱이 보낸 내 드라마, 영화 취향을 확인하는 곳이에요'}</small></header>
  ${tsPortHTML()}
  ${pd&&pd.card?`<div class="ts-pend"><span class="ag-b">AI</span><p><b>${esc(pd.agent||'내 AI')}${jj(pd.agent||'내 AI','이','가').slice((pd.agent||'내 AI').length)} 보낸 취향 카드가 있어요</b><small>확인해야 반영돼요</small></p><button class="b buy" data-act="tspend">확인하기</button></div>`:''}
  ${!(TS.f&&TS.f.import)?(has?`<div class="ts-tags">${sumChips}</div>`:'')+(pd&&pd.card||(TS.pt&&(TS.pt.pending||TS.pt.saved))?'':`<p class="ts-fine">AI 앱을 연결했다면 이렇게 말해 보세요. 보낸 취향이 여기로 와요</p><button class="agm-chip" data-act="agcopy" data-t="${esc(TS_PQ)}">${esc(TS_PQ)}<i>복사</i></button>`):has?`<div class="ts-tags">${sumChips}</div><div class="ts-row"><button class="b" data-act="tsopen">다시 가져오기</button><button class="lk" data-act="tshide">가져온 취향 빼기</button></div>`:`<button class="b buy ts-go" data-act="tsopen">내 AI에게 물어보기</button>`}
  ${TS.f&&TS.f.import?'<p class="ts-fine">붙여 넣은 글은 읽기만 하고 저장하지 않아요. 정해진 취향 항목만 남겨요</p>':''}</div>`;
 TS.html=h;if(box.isConnected)box.innerHTML=h}

/* ---- 1단계: 프롬프트 복사와 붙여 넣기 ---- */
function tsOpen(){TS.via='paste';dSheet('AI 취향 가져오기',tsStep1())}
function tsStep1(){return `<div class="ts-s">
 <p class="ts-h"><b>1</b> 이 질문을 복사해 내 AI에게 물어보세요</p>
 <div class="ts-lang" role="tablist"><button role="tab" class="${TS.lang==='ko'?'on':''}" data-act="tslang" data-k="ko">한국어</button><button role="tab" class="${TS.lang==='en'?'on':''}" data-act="tslang" data-k="en">English</button></div>
 <pre class="ts-pre">${esc(TS_P[TS.lang])}</pre>
 <button class="b" data-act="tscopy">질문 복사하기</button>
 <div class="ts-ask"><small>바로 묻기(질문을 복사하고 그 앱을 열어요)</small><a class="b" data-act="tsask" data-k="claude" href="https://claude.ai/new?q=${encodeURIComponent(TS_P[TS.lang])}" target="_blank" rel="noopener">Claude에서 묻기</a><a class="b" data-act="tsask" data-k="gpt" href="https://chatgpt.com/?q=${encodeURIComponent(TS_P[TS.lang])}" target="_blank" rel="noopener">ChatGPT에서 묻기</a></div>
 <p class="ts-fine">앱에 따라 질문이 미리 채워져 있어요. 비어 있으면 복사한 질문을 붙여 넣으세요</p>
 <p class="ts-h"><b>2</b> AI의 답을 여기에 붙여 넣으세요</p>
 <textarea id="tsIn" maxlength="4000" rows="6" placeholder="[캐스트버스 취향 카드]로 시작하는 답을 그대로 붙여 넣기" aria-label="AI의 답 붙여 넣기"></textarea>
 <p class="ts-fine">답을 한 번 읽어 보고 붙여 넣어 주세요. 이름, 직업 같은 개인 정보가 있으면 지우고 붙여 넣어요. 붙여 넣은 글은 저장하지 않아요. 형식이 맞지 않으면 Google Gemini로 정해진 항목만 읽어요</p>
 <button class="b buy" data-act="tsread">읽어 보기</button></div>`}
async function tsRead(b){const t=(($('#tsIn')||{}).value||'').trim();if(t.length<10){toast('AI의 답을 붙여 넣어 주세요');return}
 b.disabled=true;b.textContent='읽는 중...';
 try{const {data}=await sb.auth.getSession();const tk=data&&data.session&&data.session.access_token;if(!tk){b.disabled=false;b.textContent='읽어 보기';needLogin();return}
  const r=await fetch(SB_URL+'/functions/v1/taste',{method:'POST',headers:{'Content-Type':'application/json',apikey:ANON,Authorization:'Bearer '+tk},body:JSON.stringify({text:t})});
  const o=await r.json().catch(()=>({}));if(!o||!o.card){toast((o&&o.error)||'답을 읽지 못했어요');b.disabled=false;b.textContent='읽어 보기';return}
  TS.via='paste';TS.sum=o.summary||'';tsChipsInit(o.card);tsStep2();track('taste_import_read',{m:{how:o.how||''}})}
 catch(e){toast('잠시 뒤 다시 해 주세요');b.disabled=false;b.textContent='읽어 보기'}}

/* ---- 2단계: 이렇게 이해했어요 ---- */
function tsChipsOf(c){const L=[],seenA=new Set();c=c||{};
 (c.works||[]).forEach(w=>L.push({g:'works',k:'works',ok:w.ok!==false&&(w.tid||w.key),v:w.tid?{tid:w.tid}:w.key?{key:w.key,title:w.title}:null,label:w.ok===false?w.q:'《'+(w.title||w.q)+'》'}));
 (c.actors||[]).forEach(a=>{if(a.pid&&seenA.has(+a.pid))return;if(a.pid)seenA.add(+a.pid);L.push({g:'actors',k:'actors',ok:a.ok!==false&&!!a.pid,v:a.pid?{pid:+a.pid}:null,label:a.ok===false?a.q:a.name})});
 (c.genres||[]).forEach(x=>L.push({g:'genres',k:'genres',ok:true,v:x,label:x}));
 Object.keys(TS_AX).forEach(k=>{const n=+c[k];if(c[k]==null||!n)return;L.push({g:'ax',k,ok:true,v:n>0?1:-1,label:TS_AX[k][n>0?0:1]})});
 (c.regions||[]).forEach(x=>TS_RG[x]&&L.push({g:'regions',k:'regions',ok:true,v:x,label:TS_RG[x]}));
 (c.avoid||[]).forEach(x=>TS_AV[x]&&L.push({g:'avoid',k:'avoid',ok:true,v:x,label:TS_AV[x]}));
 return L}
function tsChipsInit(card){TS.chips=tsChipsOf(card).map(c=>({...c,on:!!c.ok}))}
function tsStep2(){const C=TS.chips;
 const grp=TS_G.map(([g,t])=>{const L=C.map((c,i)=>[c,i]).filter(([c])=>c.g===g);if(!L.length)return '';
  return `<div class="ts-g"><small>${t}</small><div class="ts-chips">${L.map(([c,i])=>c.ok?`<button class="ts-chip${c.on?' on':''}" data-act="tschip" data-i="${i}" aria-pressed="${c.on}">${esc(c.label)}<i aria-hidden="true">${c.on?'✕':'+'}</i></button>`:`<span class="ts-chip miss" title="캐스트버스에서 찾지 못했어요">${esc(c.label)}<i>찾지 못함</i></span>`).join('')}</div></div>`}).join('');
 const n=C.filter(c=>c.on).length;
 dSheet('이렇게 이해했어요',`<div class="ts-s">
  <p class="ts-fine">맞으면 "좋아요" 한 번이면 돼요. 틀린 칩만 눌러 빼 주세요. 뺀 칩은 틀린 것으로만 보고 싫어하는 것으로 보지 않아요</p>
  ${TS.sum?`<blockquote class="ts-q">${esc(TS.sum)}<small>AI 요약, 저장하지 않아요</small></blockquote>`:''}
  ${grp||'<p class="ts-fine">알아들은 항목이 없어요. 아래에서 작품이나 배우를 더해 주세요</p>'}
  <div class="ts-add"><input id="tsAdd" maxlength="40" placeholder="빠진 작품이나 배우 더하기" aria-label="빠진 작품이나 배우 이름"><button class="b" data-act="tsadd">더하기</button></div>
  <button class="b buy" data-act="tssave"${n?'':' disabled'}>좋아요${n?` (${fmt(n)}개)`:''}</button>
  ${TS.via==='mcp'?'<button class="lk" data-act="tsdismiss">이 카드는 넘길래요</button>':'<button class="lk" data-act="tsback">다시 붙여 넣기</button>'}</div>`)}
async function tsAdd(b){const q=(($('#tsAdd')||{}).value||'').trim();if(q.length<1)return;b.disabled=true;
 try{let n=await rpc('taste_card_preview',{p_card:{works:[q]}});let w=(n.works||[])[0];
  if(w&&w.ok){if(!TS.chips.some(c=>c.k==='works'&&c.v&&(c.v.tid===w.tid||c.v.key===w.key)))TS.chips.push({...tsChipsOf({works:[w]})[0],on:true})}
  else{n=await rpc('taste_card_preview',{p_card:{actors:[q]}});const a=(n.actors||[])[0];
   if(a&&a.ok){if(!TS.chips.some(c=>c.k==='actors'&&c.v&&c.v.pid===+a.pid))TS.chips.push({...tsChipsOf({actors:[a]})[0],on:true})}else{toast('캐스트버스에서 찾지 못했어요');b.disabled=false;return}}
  tsStep2()}catch(e){toast(errMsg(e));b.disabled=false}}
async function tsSave(b){const card={};TS.chips.filter(c=>c.on&&c.ok&&c.v!=null).forEach(c=>{if(c.g==='ax')card[c.k]=c.v;else(card[c.k]=card[c.k]||[]).push(c.v)});
 if(!Object.keys(card).length){toast('남은 칩이 없어요');return}
 const had=!!(TS.d&&TS.d.src&&TS.d.src.ai_import&&TS.d.src.ai_import.status==='ok'&&TS.d.src.ai_import.data);
 b.disabled=true;try{TS.d=await rpc('taste_import_save',{p_card:card,p_via:TS.via});TS.html=null;dSheetClose();tsPaint();toast('취향을 담았어요. 고를수록 더 정확해져요');if(typeof aiRwAfterCard==='function')aiRwAfterCard(had);track('taste_import_save',{m:{via:TS.via,n:TS.chips.filter(c=>c.on).length,off:TS.chips.filter(c=>c.ok&&!c.on).length}})}
 catch(e){b.disabled=false;toast(errMsg(e))}}

document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="ts"]');if(!b)return;const a=b.dataset.act;
 if(a==='tsask'){/* 12/10 #54 5번: 미리 채운 주소를 열되(새 탭) 질문도 복사해 둠 */try{navigator.clipboard.writeText(TS_P[TS.lang])}catch(x){}track('taste_import_ask',{m:{k:b.dataset.k}});return}
 if(!['tsopen','tspend','tslang','tscopy','tsread','tschip','tsadd','tssave','tsback','tsdismiss','tshide','tsport','tsportno','tsportclr'].includes(a))return;e.preventDefault();
 if(a==='tsopen'){if(needLogin())return;tsOpen();track('taste_import_open');return}
 if(a==='tsport'||a==='tsportno'||a==='tsportclr'){try{TS.pt=a==='tsportclr'?await rpc('taste_portrait_clear',{}):await rpc('taste_portrait_decide',{p_ok:a==='tsport'});TS.html=null;tsPaint();toast(a==='tsport'?'저장했어요. 캐스티 추천에 써요':a==='tsportno'?'뺐어요':'지웠어요');track('taste_portrait',{m:{a}})}catch(x){toast(errMsg(x))}return}
 if(a==='tspend'){const p=TS.d&&TS.d.pending;if(!p||!p.card)return;TS.via='mcp';TS.sum='';tsChipsInit(p.card);tsStep2();track('taste_import_pending');return}
 if(a==='tslang'){TS.lang=b.dataset.k==='en'?'en':'ko';const keep=(($('#tsIn')||{}).value)||'';dSheet('AI 취향 가져오기',tsStep1());const i=$('#tsIn');if(i)i.value=keep;return}
 if(a==='tscopy'){try{await navigator.clipboard.writeText(TS_P[TS.lang]);toast('복사했어요. 내 AI에게 붙여 넣어 물어보세요')}catch(x){toast('길게 눌러 복사해 주세요')}track('taste_import_copy',{m:{lang:TS.lang}});return}
 if(a==='tsread'){tsRead(b);return}
 if(a==='tschip'){const c=TS.chips[+b.dataset.i];if(!c)return;c.on=!c.on;tsStep2();return}
 if(a==='tsadd'){tsAdd(b);return}
 if(a==='tssave'){tsSave(b);return}
 if(a==='tsback'){tsOpen();return}
 if(a==='tsdismiss'){try{TS.d=await rpc('taste_pending_dismiss',{});TS.html=null;dSheetClose();tsPaint();toast('넘겼어요')}catch(x){toast(errMsg(x))}return}
 if(a==='tshide'){if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='한 번 더 누르면 빼요';return}
  try{TS.d=await rpc('taste_import_hide',{});TS.html=null;tsPaint();toast('가져온 취향을 뺐어요. 내가 고른 표로만 볼게요');track('taste_import_hide')}catch(x){toast(errMsg(x))}return}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='tsAdd'){e.preventDefault();const g=document.querySelector('[data-act="tsadd"]');if(g)g.click()}});

/* 12/12 이슈 #32 2단계: 30초 취향 질문(설계 dreamcasting/taste-profiling-2026-12-09.md 2-1, 문구 톤 David 승인)
   질문 6개(모두 건너뛰기 가능) + 빠른 대결 5판 → taste_quiz_save(301, user_taste_src quiz) → 16개 유형 이름의 캐스팅 디렉터 카드와 공유
   대결은 배역 유형 축이 다른 두 배우(taste_quiz_deck). 축 계산은 서버가 고른 배우의 필모로 함(화면 값은 보내지 않음)
   게스트는 답을 기기(localStorage dc_quiz)에 두고 로그인하면 계정으로 합침(via guest)
   스위치: taste_flags().quiz(app_config taste_quiz, 운영자는 늘 켜짐). 꺼져 있으면 아무것도 보이지 않음
   입구: 나 탭 캐스팅 감독 탭의 카드(#meQuiz). 다른 화면에서는 qzOpen()으로 엶 */
const QZ={f:null,fat:0,fp:null,fu:null,adv:0,deck:null,i:0,a:null,res:null,busy:0,pg:null,html:null};
const QZ_STEPS=['actor','works','orig','star','mood','avoid','duel'];
const QZ_INTRO='카드 번호는 안 물어볼게요. 대신 이 정도는 인간적으로 알려 주셔야 제가 눈치를 채죠.';
const QZ_MOOD=[['thriller','스릴러'],['romcom','로코'],['sitcom','시트콤'],['human','휴먼']],QZ_AV=[['bad_acting','발연기'],['gore','너무 잔인함'],['makjang','막장'],['none','없음']];
/* 게스트 답은 하루만 둠(공용 기기에서 다른 사람 계정에 섞이지 않게) */
function qzLoad(){try{const g=JSON.parse(localStorage.getItem('dc_quiz')||'null');if(g&&!(Date.now()-(+g.at||0)<864e5)){localStorage.removeItem('dc_quiz');return null}return g}catch(e){return null}}
function qzStore(a){try{if(a)localStorage.setItem('dc_quiz',JSON.stringify({a,at:Date.now()}));else localStorage.removeItem('dc_quiz')}catch(e){}}
/* 불러오는 중이면 진행 중인 약속을 돌려줌(12/12 규칙). 로그인 상태가 바뀌면 다시 받음, 실패는 30초만 기억 */
function qzFlags(){const who=USER?USER.id||1:0;if(QZ.fu!==who){QZ.fu=who;QZ.fat=0;QZ.fp=null}
 if(QZ.fp)return QZ.fp;if(QZ.fat&&Date.now()-QZ.fat<(QZ.f?3e5:3e4))return Promise.resolve(QZ.f);
 const fp=QZ.fp=rpc('taste_flags',{}).then(f=>{if(QZ.fu===who)QZ.f=f;return f},()=>{if(QZ.fu===who)QZ.f=null;return null}).finally(()=>{if(QZ.fp===fp){QZ.fat=Date.now();QZ.fp=null}});return fp}
function qzNew(){return {actor:null,works:[],orig:null,star:null,mood:null,avoid:null,duels:[]}}
async function qzOpen(){const f=await qzFlags();if(!f||!f.quiz){toast('아직 준비 중이에요');return}
 QZ.a=qzNew();QZ.i=-1;QZ.res=null;QZ.deck=null;QZ.adv=0;qzPaint();const tok=QZ.tok=(QZ.tok||0)+1;
 try{QZ.deck=await rpc('taste_quiz_deck',{})}catch(e){QZ.deck={grid:[],duels:[]}}
 if(tok!==QZ.tok)return;if(QZ.deck&&QZ.deck.off){dSheetClose();toast('아직 준비 중이에요');return}
 /* 덱을 기다리는 동안 시트를 닫았으면 다시 열지 않음 */const sh=document.getElementById('dSheet');if(QZ.i<0&&sh&&!sh.hidden&&sh.querySelector('.qz'))qzPaint();track('taste_quiz_open',{m:{guest:USER?0:1}})}
function qzPh(u){return typeof ckSz==='function'?ckSz(u,'w342'):u}
function qzNav(skipLabel){const n=QZ_STEPS.length,i=QZ.i;return `<div class="qz-nav"><span class="qz-dots" aria-label="${i+1}/${n}">${QZ_STEPS.map((_,k)=>`<i class="${k<i?'done':k===i?'on':''}"></i>`).join('')}</span><button class="lk" data-act="qzskip">${skipLabel||'건너뛰기'}</button></div>`}
function qzQ(t,sub){return `<p class="qz-q">${esc(t)}</p>${sub?`<p class="ts-fine">${esc(sub)}</p>`:''}`}
function qzOpts(k,L){return `<div class="qz-opts">${L.map(([v,t])=>`<button class="qz-opt${QZ.a[k]===v?' on':''}" data-act="qzpick" data-k="${k}" data-v="${esc(String(v))}">${esc(t)}</button>`).join('')}</div>`}
function qzBody(){const s=QZ_STEPS[QZ.i],D=QZ.deck||{grid:[],duels:[]};
 if(QZ.i<0)return `<div class="ts-s qz"><p class="qz-intro">${esc(QZ_INTRO)}</p><p class="ts-fine">질문 6개와 빠른 대결 5판이에요. 모두 건너뛸 수 있어요</p><button class="b buy" data-act="qzgo"${QZ.deck?'':' disabled'}>${QZ.deck?'시작하기':'준비하는 중...'}</button></div>`;
 if(s==='actor')return `<div class="ts-s qz">${qzNav()}${qzQ('솔직히 요즘 머릿속에 사는 배우 한 명?')}
  <div class="qz-grid">${(D.grid||[]).map(p=>`<button class="qz-ph${QZ.a.actor===+p.pid?' on':''}" data-act="qzactor" data-pid="${+p.pid}" aria-label="${esc(p.name)}"><span style="background-image:url('${esc(qzPh(p.u))}')"></span><b>${esc(typeof dnS==='function'?dnS(p.name):p.name)}</b></button>`).join('')||'<p class="ts-fine">배우를 불러오지 못했어요. 건너뛰어 주세요</p>'}</div></div>`;
 if(s==='works')return `<div class="ts-s qz">${qzNav(QZ.a.works.length?'다음':'건너뛰기')}${qzQ('인생 작품 3편. 길티 플레저도 됩니다, 판단 안 해요')}
  <div class="ts-chips">${QZ.a.works.map((w,k)=>`<button class="ts-chip on" data-act="qzwdel" data-i="${k}">《${esc(w.title)}》<i aria-hidden="true">✕</i></button>`).join('')}</div>
  ${QZ.a.works.length<3?`<div class="ts-add"><input id="qzW" maxlength="40" placeholder="작품 제목" aria-label="작품 제목"><button class="b" data-act="qzwfind">찾기</button></div><div id="qzWr" class="qz-wr"></div>`:''}</div>`;
 if(s==='orig')return `<div class="ts-s qz">${qzNav()}${qzQ('원작 캐릭터랑 얼굴이 닮아야 해요, 연기만 되면 돼요?')}${qzOpts('orig',[[1,'닮아야 해요'],[-1,'연기만 되면 돼요']])}</div>`;
 if(s==='star')return `<div class="ts-s qz">${qzNav()}${qzQ('아는 맛 vs 새로운 맛?','검증된 배우 vs 신인')}${qzOpts('star',[[1,'아는 맛, 검증된 배우'],[-1,'새로운 맛, 신인']])}</div>`;
 if(s==='mood')return `<div class="ts-s qz">${qzNav()}${qzQ('금요일 밤 11시에 틀어 두는 건?')}${qzOpts('mood',QZ_MOOD)}</div>`;
 if(s==='avoid')return `<div class="ts-s qz">${qzNav()}${qzQ('이건 진짜 못 참아')}${qzOpts('avoid',QZ_AV)}</div>`;
 if(s==='duel'){const L=D.duels||[],k=QZ.a.duels.length,m=L[k];if(!m)return qzDoneBody();
  const card=p=>`<button class="qz-ph qz-dp" data-act="qzduel" data-pid="${+p.pid}"><span style="background-image:url('${esc(qzPh(p.u))}')"></span><b>${esc(typeof dnS==='function'?dnS(p.name):p.name)}</b></button>`;
  return `<div class="ts-s qz">${qzNav('이번 판 넘기기')}${qzQ('빠른 대결 '+(k+1)+'/'+L.length,'내 캐스팅이라면 누구? 생각 말고 바로')}<div class="qz-duel">${card(m.a)}${card(m.b)}</div></div>`}
 return qzDoneBody()}
function qzDoneBody(){return `<div class="ts-s qz"><p class="qz-q">다 됐어요</p><button class="b buy" data-act="qzsave">결과 보기</button></div>`}
function qzPaint(){dSheet('30초 취향 질문',QZ.res?qzResBody():qzBody());const i=$('#qzW');if(i)setTimeout(()=>{try{i.focus()}catch(e){}},50)}
function qzNext(){QZ.adv=0;if(QZ.i<QZ_STEPS.length-1){QZ.i++;qzPaint()}else qzPaint()}
/* 고른 뒤 넘어가는 짧은 틈에는 다른 탭을 받지 않음(두 번 탭으로 질문을 건너뛰거나 대결 판을 잃지 않게) */
function qzLater(fn,ms){QZ.adv=1;setTimeout(()=>{QZ.adv=0;fn()},ms)}
function qzPayload(){const a=QZ.a,D=QZ.deck||{};return {actor:a.actor,works:a.works.map(w=>w.tid?{tid:w.tid}:{key:w.key}),orig:a.orig,star:a.star,mood:a.mood,avoid:a.avoid,
 duels:a.duels.filter(d=>d.pick).map(d=>({a:d.a,b:d.b,ax:d.ax,pick:d.pick}))}}
async function qzSave(b){if(QZ.busy)return;QZ.busy=1;if(b)b.disabled=true;const p=qzPayload();
 try{if(!USER){const empty=!p.actor&&!p.works.length&&p.orig==null&&p.star==null&&!p.mood&&!p.avoid&&!p.duels.length;if(!empty)qzStore(p);QZ.res={guest:1,empty};qzPaint();track('taste_quiz_done',{m:{guest:1,duels:p.duels.length}});return}
  const d=await rpc('taste_quiz_save',{p});QZ.res={d};qzStore(null);if(typeof TS!=='undefined'){TS.d=d}QZ.html=null;qzPaintCard();qzPaint();track('taste_quiz_done',{m:{guest:0,duels:p.duels.length,code:d&&d.code||''}})}
 catch(e){toast(errMsg(e));if(b)b.disabled=false}finally{QZ.busy=0}}
function qzType(d){const c=d&&d.code;return c&&typeof RT16!=='undefined'&&RT16[c]?RT16[c]:''}
function qzResBody(){const r=QZ.res;
 if(r.guest&&r.empty)return `<div class="ts-s qz"><div class="qz-card"><small>캐스팅 디렉터 카드</small><b>모두 건너뛰었어요</b><p>배역을 고르다 보면 캐스티가 취향을 알아채요. 언제든 다시 답할 수 있어요</p></div><button class="lk" data-act="qzclose">닫기</button></div>`;
 if(r.guest)return `<div class="ts-s qz"><div class="qz-card"><small>캐스팅 디렉터 카드</small><b>답을 이 기기에 담아 뒀어요</b><p>로그인하면 내 계정으로 옮기고, 어떤 인물을 캐스팅하는 디렉터인지 카드로 보여 드려요</p></div><button class="b buy" data-act="qzlogin">로그인하고 카드 받기</button></div>`;
 const t=qzType(r.d);
 return `<div class="ts-s qz"><div class="qz-card">${t?`<small>캐스팅 디렉터 카드</small><b>당신은 '${esc(t)}'${jj(t,'을','를').slice(t.length)} 캐스팅하는 디렉터</b><p>고를수록 더 정확해져요. 실제 표가 쌓이면 처음 답보다 표를 더 믿어요</p>`:`<small>캐스팅 디렉터 카드</small><b>취향을 담았어요</b><p>빠른 대결을 몇 판 더 하거나 배역을 고르면 어떤 인물을 캐스팅하는 디렉터인지 카드로 보여 드려요</p>`}</div>
  ${t?'<button class="b buy" data-act="qzshare">카드 공유하기</button>':''}<button class="lk" data-act="qzclose">닫기</button></div>`}
async function qzShare(){const t=qzType(QZ.res&&QZ.res.d);if(!t)return;const url='https://castverse.app/',txt=`나는 '${t}'${jj(t,'을','를').slice(t.length)} 캐스팅하는 디렉터. 30초 취향 질문 해 보기`;
 track('taste_quiz_share',{m:{code:QZ.res.d.code}});
 try{if(navigator.share){await navigator.share({title:'캐스트버스 캐스팅 디렉터 카드',text:txt,url});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(txt+' '+url);toast('문구와 주소를 복사했어요')}catch(e){toast('길게 눌러 복사해 주세요')}}
async function qzWFind(b){const q=(($('#qzW')||{}).value||'').trim();if(!q)return;b.disabled=true;const box=$('#qzWr');
 try{const r=await rpc('work_search',{q});const T=((r&&r.topics)||[]).slice(0,3).map(t=>({tid:t.id,title:t.title})),W=((r&&r.works)||[]).slice(0,3).map(w=>({key:w.key,title:w.title,year:w.year}));
  const L=[...T,...W].filter((x,k,A)=>A.findIndex(y=>y.title===x.title)===k).slice(0,4);QZ.wr=L;
  if(box)box.innerHTML=L.length?L.map((x,k)=>`<button class="ts-chip" data-act="qzwadd" data-i="${k}">《${esc(x.title)}》${x.year?`<i>${+x.year}</i>`:''}</button>`).join(''):'<p class="ts-fine">찾지 못했어요. 다른 제목으로 찾아 주세요</p>'}
 catch(e){toast(errMsg(e))}finally{b.disabled=false}}
/* ---- 나 탭 카드 ---- */
function qzCardHTML(){const d=(typeof TS!=='undefined'&&TS.d)||null,q=d&&d.src&&d.src.quiz,has=q&&q.status==='ok'&&q.data,t=qzType(d);
 return `<div class="ts-card"><header><b>30초 취향 질문</b><small>${has&&t?`지금은 '${esc(t)}'${jj(t,'을','를').slice(t.length)} 캐스팅하는 디렉터`:'질문 6개와 빠른 대결 5판이면 캐스티가 눈치를 채요'}</small></header>
  <div class="ts-row"><button class="b${has?'':' buy'}" data-act="qzopen">${has?'다시 답하기':'시작하기'}</button>${has?'<button class="lk" data-act="qzhide">이 답 빼기</button>':''}</div></div>`}
function qzPaintCard(){const c=document.getElementById('meQuiz');if(c){QZ.html=qzCardHTML();c.innerHTML=QZ.html}}
setInterval(async()=>{if(typeof PAGE==='undefined'||!PAGE||PAGE.kind!=='u'||!PROF||PAGE.nick!==PROF.nickname)return;const pg=document.querySelector('.pg.user');if(!pg)return;
 const anchor=pg.querySelector('#meId #meTaste')||pg.querySelector('#meId .me-sw');if(!anchor)return;
 const f=await qzFlags();if(!f||!f.quiz)return;
 let c=pg.querySelector('#meQuiz');
 /* #meTasteImp(AI 취향 가져오기)가 있으면 그 뒤에 둠(같은 기준점을 두고 0.8초마다 자리를 빼앗지 않게) */
 const ref=pg.querySelector('#meTasteImp')||anchor;
 if(!c){c=document.createElement('section');c.id='meQuiz';c.className='ts-me';c.dataset.mt='dir';ref.after(c);
  if(QZ.pg===pg&&QZ.html)c.innerHTML=QZ.html;else{QZ.pg=pg;if(typeof TS!=='undefined'&&!TS.d){try{TS.d=await rpc('my_user_taste',{})}catch(e){}}qzPaintCard()}}
 else if(c.previousElementSibling!==ref)ref.after(c);
 if(c.dataset.mt!=='dir')c.dataset.mt='dir'},800);
/* 게스트 답 합치기: 로그인하고 스위치가 켜져 있으면 한 번 저장(이미 계정에 quiz 답이 있으면 기기 답은 버림) */
setInterval(async()=>{if(!USER||!PROF||QZ.busy||QZ.merging||(QZ.mergeOff&&Date.now()<QZ.mergeOff))return;const g=qzLoad();if(!g||!g.a)return;QZ.merging=1;
 try{const f=await qzFlags();if(!f||!f.quiz)return;let d;try{d=await rpc('my_user_taste',{})}catch(x){return}/* 계정 답을 모르면 이번 차례는 넘김 */
  if(d&&d.src&&d.src.quiz&&d.src.quiz.status==='ok'&&d.src.quiz.data){qzStore(null);return}
  const r=await rpc('taste_quiz_save',{p:{...g.a,via:'guest'}});qzStore(null);if(typeof TS!=='undefined')TS.d=r;QZ.html=null;qzPaintCard();
  const t=qzType(r);toast(t?`게스트로 답한 취향을 담았어요. '${t}'${jj(t,'을','를').slice(t.length)} 캐스팅하는 디렉터예요`:'게스트로 답한 취향을 담았어요');track('taste_quiz_merge')}
 catch(e){/* 서버가 분명히 거절한 답만 버림. 네트워크나 일시 오류면 남겨 두고 다음에 다시 */const m=String(e&&e.message||e);if(/저장할 답이 없어요|형식|까지/.test(m))qzStore(null);else if(/오늘은/.test(m))QZ.mergeOff=Date.now()+36e5/* 하루 상한이면 한 시간 쉼 */}finally{QZ.merging=0}},4000);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="qz"]');if(!b)return;const a=b.dataset.act;e.preventDefault();
 if(QZ.adv&&['qzactor','qzpick','qzduel','qzskip'].includes(a))return;
 if(a==='qzhide'){if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='한 번 더 누르면 빼요';return}try{const d=await rpc('taste_quiz_hide',{});if(typeof TS!=='undefined')TS.d=d;qzPaintCard();toast('질문 답을 뺐어요. 내가 고른 표로만 볼게요');track('taste_quiz_hide')}catch(x){toast(errMsg(x))}return}
 if(a==='qzopen'){qzOpen();return}
 if(a==='qzgo'){QZ.i=0;qzPaint();return}
 if(a==='qzskip'){if(QZ_STEPS[QZ.i]==='duel'){const m=(QZ.deck.duels||[])[QZ.a.duels.length];if(m)QZ.a.duels.push({a:+m.a.pid,b:+m.b.pid,pick:null});qzPaint();return}qzNext();return}
 if(a==='qzactor'){const p=+b.dataset.pid;QZ.a.actor=QZ.a.actor===p?null:p;if(QZ.a.actor)qzLater(qzNext,180);else qzPaint();return}
 if(a==='qzpick'){const k=b.dataset.k,v=['orig','star'].includes(k)?+b.dataset.v:b.dataset.v;QZ.a[k]=QZ.a[k]===v?null:v;if(QZ.a[k]!=null)qzLater(qzNext,180);else qzPaint();return}
 if(a==='qzwfind'){qzWFind(b);return}
 if(a==='qzwadd'){const x=(QZ.wr||[])[+b.dataset.i];if(x&&QZ.a.works.length<3&&!QZ.a.works.some(w=>w.title===x.title))QZ.a.works.push(x);qzPaint();return}
 if(a==='qzwdel'){QZ.a.works.splice(+b.dataset.i,1);qzPaint();return}
 if(a==='qzduel'){const m=(QZ.deck.duels||[])[QZ.a.duels.length];if(!m)return;QZ.a.duels.push({a:+m.a.pid,b:+m.b.pid,ax:m.ax,pick:+b.dataset.pid});b.classList.add('on');qzLater(qzPaint,220);return}
 if(a==='qzsave'){qzSave(b);return}
 if(a==='qzshare'){qzShare();return}
 if(a==='qzlogin'){dSheetClose();needLogin();return}
 if(a==='qzclose'){dSheetClose();return}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='qzW'){e.preventDefault();const g=document.querySelector('[data-act="qzwfind"]');if(g)g.click()}});
/* 로그아웃하면 기기의 게스트 답도 지움(다음 사람 계정에 섞이지 않게) */
document.addEventListener('click',e=>{if(e.target.closest('[data-act="logout"]'))qzStore(null)},true);
