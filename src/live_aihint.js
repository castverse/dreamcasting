/* ===== 12/8 David: AI 추천을 콘텐츠 안에서 아바타 말풍선으로(인라인) + AI 추천함(#agent/inbox)에서 한 번에 승인, 수정, 거절 (219) =====
   협업 포지셔닝: AI는 찾고 추천하고 최종 선택은 사람. 추천은 내가 고르기 전에도 작게 보이고, 누르면 시트에서 전체 이유와
   "이 추천으로 고르기"(사람 행동으로 판 표, agent_decide가 cast_vote_src src 'ai'로 던짐), "다른 후보 고르기", "이 추천은 넘길래요"(거절, 다시 안 띄움)
   붙는 곳: 홈 배역 카드(덱), 판 배역 화면, 촉 상세, 결과 화면(내 픽과 AI 추천 비교 한 줄). VS 한판에는 붙이지 않음(빠른 게임)
   추천함 종류는 AH_KINDS에 하나씩 더하면 됨(다음 후보: 상상 CF 카피 초안) */
const AH={r:{},m:{},at:{},busy:new Set(),inbox:null,ckWant:null,t:null,open:{}};
const AH_TTL=120000;
/* 결정이 생기면 추천함 개수와 나 탭 카드를 다시 셈 */
const ahDirty=()=>{if(typeof AG!=='undefined')AG.inboxAt=0;if(typeof MEDUO!=='undefined')MEDUO.html=null};
const ahOne=s=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>46?s.slice(0,45)+'…':s};
/* 12/8: AI 짝꿍도 외부 AI도 없는 유저는 말풍선 조회를 하지 않음(my_agents 1회 확인, 5분 캐시. 짝꿍을 만들거나 연결하면 AG.list가 바뀌어 다시 확인) */
const AH_HAS={at:0,v:null,n:-1};
/* 12/8 QA: AG.list가 로그인 전에 빈 배열로 채워지면 짝꿍이 있어도 말풍선과 클로디 픽이 영영 안 뜨던 것을 고침. 빈 목록은 믿지 않고, "없음"은 1분만 캐시 */
async function ahHasAgent(){const L=(typeof AG!=='undefined'&&AG.list)||null;if(L&&L.length){const v=L.some(a=>!a.paused&&a.connected!==false);if(v||L.length!==AH_HAS.n){AH_HAS.v=v;AH_HAS.n=L.length;AH_HAS.at=Date.now()}return v}
 if(AH_HAS.v!==null&&Date.now()-AH_HAS.at<(AH_HAS.v?3e5:6e4))return AH_HAS.v;try{const l=await rpc('my_agents',{})||[];if(typeof AG!=='undefined')AG.list=l;AH_HAS.v=l.some(a=>!a.paused&&a.connected!==false);AH_HAS.n=l.length}catch(e){AH_HAS.v=true}AH_HAS.at=Date.now();return AH_HAS.v}
async function ahNeed(rids,mids){if(!USER)return;if(!(await ahHasAgent())){const now=Date.now();rids.forEach(x=>{if(x){AH.r[x]=null;AH.at['r'+x]=now}});mids.forEach(x=>{if(x){AH.m[x]=null;AH.at['m'+x]=now}});ahScan();return}const now=Date.now(),fr=(o,k)=>!(k in o)||now-(AH.at[k]||0)>AH_TTL;
 const R=[...new Set(rids.filter(x=>x&&fr(AH.r,'r'+x)&&!AH.busy.has('r'+x)))],M=[...new Set(mids.filter(x=>x&&fr(AH.m,'m'+x)&&!AH.busy.has('m'+x)))];
 if(!R.length&&!M.length)return;R.forEach(x=>AH.busy.add('r'+x));M.forEach(x=>AH.busy.add('m'+x));
 let d=null;try{d=await rpc('my_ai_hints',{rids:R,mids:M})}catch(e){}
 R.forEach(x=>{AH.r[x]=null;AH.at['r'+x]=Date.now();AH.busy.delete('r'+x)});M.forEach(x=>{AH.m[x]=null;AH.at['m'+x]=Date.now();AH.busy.delete('m'+x)});
 ((d&&d.roles)||[]).forEach(h=>{AH.r[h.rid]=h});((d&&d.markets)||[]).forEach(h=>{AH.m[h.mid]=h});ahScan()}
function ahBubble(k,id,h){const nm=k==='r'?dnS(h.pick):h.label||(h.side==='a'?'A':'B');
 const tail=k==='m'&&h.conf!=null?`, 자신감 ${Math.round(+h.conf*100)}%`:'';
 return `<button class="aih" data-act="aihopen" data-k="${k}" data-id="${+id}" aria-label="${esc(h.agent)} 추천 보기">${agAv(h.avatar,28)}<span class="aih-t"><b>${esc(h.agent)} ${k==='r'?'추천':'예측'}</b> <em>${esc(nm)}</em>${esc(tail)}${h.why?`<small>${esc(ahOne(h.why))}</small>`:''}</span>${agBadge()}</button>`}
function ahPut(host,where,k,id,h){if(!host)return false;let el=host.parentNode&&host.parentNode.querySelector(`:scope > .aih[data-k="${k}"]`);
 if(!h){if(el){el.remove();return true}return false}if(el&&+el.dataset.id===+id)return false;if(el)el.remove();host.insertAdjacentHTML(where,ahBubble(k,id,h));return true}
/* 12/9 이슈 15 4번(David 범위 조정): 배역 투표에서 짝꿍 픽은 고른 뒤 공개. 고르기 전에는 "<짝꿍> 생각 보기" 접힘 버튼만,
   펼치면 그 자리에서 추천과 이유가 열리고(ai_seen_mark), 펼친 뒤 고른 표는 서버가 votes.ai_seen으로 남겨 사람 단독 표와 나눠 집계 */
/* 12/9 David: 고르기 전 버튼은 "<짝꿍>에게 추천받아 볼까요?"로 묻고, 누르면 짝꿍이 일하는 로딩(단계 문구)을 보여 준 뒤 추천을 펼침.
   미리 계산된 추천이 있어도 최소 2.4초 로딩(실제로 배역 자료와 취향을 맞춰 보는 단계를 보여 줌), 없으면 그 자리에서 짝꿍에게 이 배역만 맡기고(buddy_prefetch) 나올 때까지 기다림(최대 90초).
   짝꿍(또는 외부 AI)이 있는 유저라면 미리 계산된 추천이 없는 배역에도 버튼이 보임 */
AH.wait={};
/* 12/9: 추천이 아직 없는 배역에서 "추천받아 볼까요?"를 맡는 것은 항상 짝꿍(우리 서버가 바로 일함). 외부 AI 추천이 이미 있으면 그 추천의 AI 이름(h)을 씀 */
/* 12/10 David: 짝꿍 목록(AG.list)이 아직 안 왔을 때는 마지막으로 본 짝꿍(dc_ahmine)으로 버튼 자리를 먼저 잡음. 목록이 오면 그 결과를 따름 */
const ahMine=()=>{const L0=typeof AG!=='undefined'?AG.list:null;if(!Array.isArray(L0)||(!L0.length&&AH_HAS.v!==false)){if(!USER)return null;try{const c=JSON.parse(localStorage.getItem('dc_ahmine')||'null');return c&&c.name&&c.uid===USER.id?c:null}catch(e){return null}}
 const a=L0.find(a=>!a.paused&&a.provider==='house')||L0.find(a=>!a.paused&&a.connected!==false)||null;try{const v=a&&USER?JSON.stringify({uid:USER.id,name:a.name,avatar:a.avatar,provider:a.provider}):null;if(v!==localStorage.getItem('dc_ahmine')){if(v)localStorage.setItem('dc_ahmine',v);else localStorage.removeItem('dc_ahmine')}}catch(e){}return a};
/* 12/15: 접힘 버튼(추천받기)은 늘 우리 짝꿍. 외부 AI만 연결된 계정은 짝꿍 이름 대신 외부 AI 이름이 떠서 "ChatGPT 픽"을 눌러도 짝꿍 요청이 실패했음 */
const ahAskee=()=>{const m=ahMine();if(m&&m.provider==='house')return m;const L=typeof AG!=='undefined'&&Array.isArray(AG.list)?AG.list:[];return L.find(a=>!a.paused&&a.provider==='house')||(m?{name:'캐스티',avatar:'r1',provider:'house'}:null)};
function ahFold(id,h){const A=h?{name:h.agent,avatar:h.avatar}:ahAskee();if(!A)return '';return `<button class="aih aih-fold" data-act="aihfold" data-k="r" data-id="${+id}" data-f="1" data-a="${esc(A.name)}" aria-expanded="false">${agAv(A.avatar,24)}<span class="aih-t"><b>${esc(A.name)} 픽, 살짝 볼까요?</b><small>고민될 땐 커닝도 실력이에요</small></span><i class="aih-ch" aria-hidden="true">›</i></button>`}
function ahLoadHTML(id){const A=ahAskee()||{name:'AI 짝꿍'},t=typeof curTopic==='function'?curTopic():null,r=t&&(t.roles||[]).find(x=>+x.id===+id),nick=(typeof PROF!=='undefined'&&PROF&&PROF.nickname)||'';
 const W=ahWit(nick),real=[`《${t?t.title:'작품'}》 ${r?chS(r.ch):''} 역 자료를 읽는 중`,`후보 ${r&&r.cands?r.cands.length:''}명의 출연작과 맡았던 배역을 살펴보는 중`,`${nick?nick+'님':'내'} 취향과 맞춰 보는 중`,'추천 이유를 정리하는 중'];
 const steps=[real[0],W[0],real[1],W[1],real[2],W[2],real[3]];
 return `<div class="aih aih-load" data-k="r" data-id="${+id}" data-f="w" aria-live="polite">${agAv(A.avatar,28)}<span class="aih-t"><b>${esc(jj(A.name,'이','가'))} 찾는 중이에요</b><small class="aih-st" data-steps="${esc(JSON.stringify(steps))}">${esc(steps[0])}</small></span><i class="aih-spin" aria-hidden="true"></i></div>`}
/* 12/9 David: 로딩 문구에 위트 한 숟갈(심시티 "양떼를 배치하는 중"처럼). 실제 단계 사이사이에 섞음. 배우를 평가하거나 외모를 말하는 문구는 넣지 않음 */
const AH_WIT=['오디션장 조명을 켜는 중','대본 리딩 의자를 줄 맞추는 중','캐스팅 보드에 사진을 붙였다 떼는 중','원작 명장면을 한 번 더 돌려 보는 중','감독 의자에 앉아 턱을 괴는 중','필모그래피를 정주행하는 중','커피를 한 잔 더 내리는 중','슬레이트를 닦는 중','엔딩 크레딧 순서를 상상하는 중','촬영장 간식차를 예약하는 중','{n} 취향 메모를 다시 펼치는 중','시나리오에 형광펜을 긋는 중'];
function ahWit(nick){const L=AH_WIT.map(x=>x.replace('{n}',nick?nick+'님':'내')).sort(()=>Math.random()-.5);return L.slice(0,3)}
function ahPutR(host,where,id,h){if(!host)return false;let el=host.parentNode&&host.parentNode.querySelector(':scope > .aih[data-k="r"]');
 /* 12/9: "이 추천은 넘길래요"로 넘긴 배역은 다시 묻지 않음(서버도 그 배역은 다시 추천하지 않음) */
 if(AH.nope&&AH.nope[id]){if(el){el.remove();return true}return false}
 const f=AH.wait[id]?'w':(AH.open[id]&&h)?'0':'1';
 if(f==='1'&&!h&&!ahMine()){if(el){el.remove();return true}return false}
 if(el&&+el.dataset.id===+id&&(el.dataset.f||'0')===f&&(f!=='1'||el.dataset.a===((h&&h.agent)||(ahAskee()||{}).name)))return false;if(el)el.remove();
 const html=f==='w'?ahLoadHTML(id):f==='0'?ahBubble('r',id,h):ahFold(id,h);if(!html)return false;host.insertAdjacentHTML(where,html);
 if(f==='w')ahSteps(id);return true}
function ahSteps(id){const el=document.querySelector(`.aih-load[data-id="${+id}"] .aih-st`);if(!el||el.dataset.run)return;el.dataset.run=1;let i=0;const L=JSON.parse(el.dataset.steps||'[]');
 const tick=()=>{if(!el.isConnected||!AH.wait[id])return;i=Math.min(i+1,L.length-1);el.textContent=L[i];if(i<L.length-1)setTimeout(tick,1300)};setTimeout(tick,1100)}
async function ahAsk(id){if(AH.wait[id])return;AH.wait[id]=Date.now();AH.open[id]=true;try{rpc('ai_seen_mark',{p_rid:id}).catch(()=>{})}catch(x){}track('aihint_ask',{r:id});ahScan0();
 const t0=Date.now(),minMs=2400,done=()=>{const left=minMs-(Date.now()-t0);setTimeout(()=>{delete AH.wait[id];ahScan0();if(typeof pkScan==='function')pkScan();try{if(typeof hcFit==='function')hcFit()}catch(e){}},Math.max(0,left))};
 const have=()=>AH.r[id]&&!AH.r[id].mine_cid;
 if(have())return done();
 let need=0;try{const d=await rpc('buddy_prefetch',{rids:[id]});need=d&&d.ok?+d.need||0:-1}catch(e){need=-1}
 const poll=async()=>{delete AH.r[id];delete AH.at['r'+id];await ahNeed([id],[]).catch(()=>{});if(have())return done();
  if(need<=0||Date.now()-t0>90000){delete AH.wait[id];AH.open[id]=false;ahScan0();toast(need<0?'지금은 추천을 받을 수 없어요':'추천이 늦어지고 있어요. 잠시 뒤 다시 눌러 주세요');return}
  setTimeout(poll,6000)};
 setTimeout(poll,need>0?9000:500)}
/* 고른 뒤 비교: 내 픽 / 짝꿍 픽 / 팬들 픽 + 이유 2~3줄 */
/* 12/9 David: 내 픽이 가장 중요. 순서는 내 픽, 팬들 픽, 짝꿍 픽. 짝꿍 칸 테두리 없음 */
function ahCmp3(h,mineNm,fanNm){const same=mineNm&&cs0(mineNm)===cs0(h.pick);
 return `<div class="aih-c3"><span class="me"><small>내 픽</small><b>${esc(mineNm?dnS(mineNm):'')}</b></span><span class="fan"><small>팬들 픽</small><b>${fanNm?esc(dnS(fanNm)):'아직 없음'}</b></span><span class="ai">${agAv(h.avatar,16)}<small>${esc(h.agent)} 픽</small><b>${esc(dnS(h.pick))}</b></span></div>${same?`<p class="aih-c3s">${esc(h.agent)}도 같은 배우를 골랐어요</p>`:''}${h.why?`<p class="aih-c3w">${esc(h.why)}</p>`:''}`}
const cs0=s=>String(s||'').replace(/\s+/g,'');
const ahFit=()=>{try{if(typeof hcFit==='function')hcFit()}catch(e){}};
function ahScan(){clearTimeout(AH.t);AH.t=setTimeout(ahScan0,120)}
function ahScan0(){if(!USER||typeof curView!=='function')return;const v=curView();
 /* 1) 홈 배역 카드 */
 const hc=document.querySelector('#deck .hc:not(.hcd)');
 if(hc&&v==='deck'&&typeof curRole==='function'){const r=curRole(),hint=hc.querySelector('#hcHint');
  if(r&&hint){if(r.mine||r._re||(typeof HC!=='undefined'&&HC.voted)){const o=hc.querySelector('.aih');if(o){o.remove();ahFit()}}
   else if(r.id in AH.r||AH.wait[r.id]){const h=AH.r[r.id];if(ahPutR(hint,'afterend',r.id,h&&!h.mine_cid?h:null)){ahFit();if(typeof pkScan==='function')pkScan()}}else ahNeed([r.id],[])}}
 /* 2) 결과 화면: 배역마다 내 픽과 AI 추천 비교 한 줄 */
 const hd=document.querySelector('#deck .hc.hcd');
 if(hd&&v==='deck'&&typeof curTopic==='function'){const t=curTopic();if(t&&t.roles){const rows=[...hd.querySelectorAll('.mp-roles > .mr')];const need=[];
  rows.forEach((row,i)=>{const r=t.roles[i];if(!r)return;if(!(r.id in AH.r)){need.push(r.id);return}const h=AH.r[r.id],tx=row.querySelector('.tx')||row;let el=row.querySelector('.aih-cmp');
   if(!h){if(el)el.remove();return}const st=typeof hcRoleStat==='function'?hcRoleStat(r):null,mine=h.mine_cid||r.mine,mc=mine&&(r.cands||[]).find(c=>+c.id===+mine);
   const html=ahCmp3(h,mc?mc.name:(st&&st.mine&&st.mine.name)||'',st&&st.tot?st.top.name:'');
   const key=h.cid+'|'+(mine||'')+'|'+(st&&st.tot?st.top.id:'');if(!el){tx.insertAdjacentHTML('beforeend',`<div class="aih-cmp" data-k="${esc(key)}">${html}</div>`)}else if(el.dataset.k!==key){el.innerHTML=html;el.dataset.k=key}});
  if(need.length)ahNeed(need,[])}}
 /* 3) 판 배역 화면(한 배역씩) */
 if(v==='topic'&&typeof D!=='undefined'&&D&&D.roles&&typeof SROLE!=='undefined'){const r=D.roles[SROLE],art=document.querySelector('article.c2role'),rh=art&&art.querySelector('.c2rh');
  if(r&&rh){const open=typeof isOpen==='function'&&typeof topic==='function'?isOpen(topic()):true,voted=D.myVote&&D.myVote[r.id];
   if(!open){const o=art.querySelector('.aih');if(o)o.remove()}
   else if(!(r.id in AH.r))ahNeed([r.id],[])
   else if(voted){const o=art.querySelector(':scope .aih');if(o)o.remove();const h=AH.r[r.id];let el=art.querySelector('.aih-cmp');
    if(!h){if(el)el.remove()}else{const cs=D.cands[r.id]||[],mc=cs.find(c=>c.candidate_id===voted.candidate_id),top=D.seen?cs.slice().sort((a,b)=>b.votes-a.votes)[0]:null,key=h.cid+'|'+voted.candidate_id;
     if(!el||el.dataset.k!==key){if(el)el.remove();rh.insertAdjacentHTML('afterend',`<div class="aih-cmp aih-cmpt" data-k="${esc(key)}">${ahCmp3(h,mc?mc.name:'',top&&top.votes?top.name:'')}</div>`)}}}
   else{const c=art.querySelector('.aih-cmp');if(c)c.remove();const h=AH.r[r.id];ahPutR(rh,'afterend',r.id,h&&!h.mine_cid?h:null)}}}
 /* 4) 촉 상세 */
 const ck=document.querySelector('.ck-det:not(.ck-past)');
 if(ck&&typeof CK!=='undefined'&&CK.v==='det'&&CK.cur){const mid=+CK.cur,dh=ck.querySelector('.ck-dh');
  if(AH.ckWant&&AH.ckWant.mid===mid){const w=AH.ckWant;AH.ckWant=null;const b=ck.querySelector(`.ck-pick[data-k="${w.side}"]`);if(b&&!b.classList.contains('on'))setTimeout(()=>b.click(),60)}
  if(dh){if(mid in AH.m){const h=AH.m[mid];ahPut(dh,'afterend','m',mid,h&&!h.mine_side?h:null)}else ahNeed([],[mid])}}}
new MutationObserver(()=>{if(USER)ahScan()}).observe(document.body,{childList:true,subtree:true});

/* 시트 */
function ahOpen(k,id){const h=k==='r'?AH.r[id]:AH.m[id];if(!h)return;
 if(k==='r')dSheet(`${h.agent} 스카우트 리포트`,`<div class="aih-sh">${agAv(h.avatar,48)}<p class="aih-pk"><small>${esc(h.agent)} 추천 ${agBadge()}</small><b>${esc(dnS(h.pick))}</b></p>${h.why?`<p class="aih-why">${esc(h.why)}</p>`:''}
  <p class="ag-fine">판 표는 내가 직접 던져요. AI 추천으로 고르면 우리 팀 기록에 "AI 리포트를 보고 고른 표"로 남아요.</p>
  <button class="yr-go" data-act="aihok" data-k="r" data-id="${+id}">이 추천으로 고르기</button><button class="b" data-act="dshx">다른 후보 고르기</button><button class="lk" data-act="aihno" data-k="r" data-id="${+id}">이 추천은 넘길래요</button></div>`);
 else dSheet(`${h.agent} 촉 예측`,`<div class="aih-sh">${agAv(h.avatar,48)}<p class="aih-pk"><small>${esc(h.agent)} 예측 ${agBadge()}</small><b>${esc(h.label||'')}</b>${h.conf!=null?`<span>자신감 ${Math.round(+h.conf*100)}%</span>`:''}</p>${h.why?`<p class="aih-why">${esc(h.why)}</p>`:''}
  <p class="ag-fine">AI 예측에는 포인트가 걸리지 않아요. 내 촉과 걸 포인트는 내가 정해요.</p>
  <button class="yr-go" data-act="aihok" data-k="m" data-id="${+id}">이 쪽으로 고르기</button><button class="lk" data-act="aihno" data-k="m" data-id="${+id}">이 추천은 넘길래요</button></div>`);
 track('aihint_open',{m:{k,id}})}
/* 12/8(232): AI가 둘 이상이면 어떤 AI 추천에 대한 결정인지 aid로(agent_decide_aid). aid를 모르면 가장 최근 추천 */
const ahDecide=(aid,args)=>aid?rpc('agent_decide_aid',Object.assign({p_aid:+aid},args)):rpc('agent_decide',args);
const ahAid=rid=>{const h=AH.r[rid];if(h&&h.aid)return h.aid;const x=((AH.inbox&&AH.inbox.roles)||[]).find(y=>+y.rid===+rid);return x&&x.aid||null};
async function ahAcceptRole(rid,cid,aid){/* cid가 없으면 AI 추천 후보(승인), 있으면 수정 */
 const res=await ahDecide(aid||ahAid(rid),{p_kind:'pick',p_ref:rid,p_decision:cid?'edited':'accepted',p_cid:cid||null});const pick=+res.cid;
 if(AH.r[rid])AH.r[rid].mine_cid=pick;ahDirty();track('vote_done',{r:rid,c:pick,m:{ai:1}});return pick}
async function ahOk(k,id){if(needLogin())return;dSheetClose();const h0=k==='r'?AH.r[id]:null;
 try{if(k==='m'){const h=AH.m[id];if(!h)return;
   const b=document.querySelector(`.ck-det:not(.ck-past) .ck-pick[data-k="${h.side}"]`);if(b&&typeof CK!=='undefined'&&+CK.cur===+id){if(!b.classList.contains('on'))b.click()}
   else{AH.ckWant={mid:+id,side:h.side};ahCkGo(+id)}
   toast('AI 예측 쪽을 골랐어요. 걸 포인트를 정하고 한 번 더 누르면 촉이 걸려요');return}
  /* 배역: 덱에서 보고 있는 배역이면 카드 애니메이션까지 */
  const t=typeof curTopic==='function'?curTopic():null,r=typeof curRole==='function'?curRole():null;
  if(curView()==='deck'&&r&&r.id===+id){const cid=await ahAcceptRole(+id,null,h0&&h0.aid);const cs=hcCands(r),i=cs.findIndex(c=>+c.id===cid);
   /* 12/8: 일반 투표(hcTap → deckPick)와 같은 후속 처리. 한 표 알갱이, 투표 수, 되돌리기 줄, 카드 날리기, 득표 새로 받기, 다음 배역 */
   if(i>=0){HC.sel=i;HC.confirm=false;HC.voted=true;hcUpdate()}r.mine=cid;if(t)t.seen=true;
   try{const c=document.querySelector('#deck .hc .card.on')||$('#dkCard');const bx=c&&c.getBoundingClientRect();if(typeof voteBurst==='function')voteBurst(bx?bx.left+bx.width/2:innerWidth/2,bx?bx.top+bx.height/2:innerHeight/2)}catch(e){}
   try{navigator.vibrate&&navigator.vibrate([12,40,24])}catch(e){}
   const key=HC.key;setTimeout(async()=>{if(HC.key!==key)return;try{castStamp()}catch(e){}try{localStorage.setItem('dialVotes',(+localStorage.getItem('dialVotes')||0)+1)}catch(e){}
    try{if(typeof showUndo==='function')showUndo(r.id,`${r.ch} 역 한 표 반영`)}catch(e){}
    const card=$('#dkCard');if(card){card.classList.add('fly-r');await new Promise(o=>setTimeout(o,220))}
    const fresh=await rpc('vote_deck',{lim:16}).catch(()=>null);const ft=fresh&&t&&fresh.find(x=>x.id===t.id);if(ft)Object.assign(t,{seen:ft.seen,roles:ft.roles});if(HC.key===key)nextRole()},1100);return}
  if(curView()==='topic'&&typeof D!=='undefined'&&D&&D.roles&&D.roles.some(x=>x.id===+id)){await ahAcceptRole(+id,null,h0&&h0.aid);await loadTopic();render();toast('AI 추천으로 한 표를 던졌어요');return}
  await ahAcceptRole(+id,null,h0&&h0.aid);toast('AI 추천으로 한 표를 던졌어요');if(curView()==='agent'&&AG.tut)agTutPoll(true)}
 catch(e){toast(errMsg(e))}}
async function ahNo(k,id,why){dSheetClose();if(k==='r'){AH.nope=AH.nope||{};AH.nope[id]=true}try{const hx=k==='r'?AH.r[id]:AH.m[id];await ahDecide(hx&&hx.aid,{p_kind:k==='r'?'pick':'predict',p_ref:+id,p_decision:'rejected',p_reason:why||null});if(k==='r')AH.r[id]=null;else AH.m[id]=null;ahDirty();
 document.querySelectorAll(`.aih[data-k="${k}"][data-id="${+id}"]`).forEach(x=>x.remove());toast(why&&why!=='그냥 넘길래'?'알려 줘서 고마워요. 다음 추천부터 반영할게요':'이번 추천은 넘겼어요');track('aihint_reject',{m:{k,id,why:why||null}})}catch(e){toast(errMsg(e))}}

/* ===== AI 추천함 #agent/inbox ===== */
const AH_KINDS=[
 {k:'roles',title:'배역 추천',sub:'AI가 고른 후보로 판 표를 던지거나, 다른 후보로 바꾸거나, 넘겨요',all:true,
  item:x=>`<article class="ahx" data-rid="${+x.rid}"><small>《${esc(x.title)}》 ${esc(chS(x.ch||''))} 역${x.closes_at?`, ${esc(ahLeft(x.closes_at))}`:''}</small>
   <div class="ag-rep"><span>${agAv(x.avatar,22)}${esc(x.agent)} 추천 ${agBadge()}</span><b>${esc(dnS(x.pick))}</b>${x.why?`<p>${esc(x.why)}</p>`:''}</div>
   <div class="ahx-b"><button class="b buy" data-act="ahxok" data-rid="${+x.rid}">승인</button><button class="b" data-act="ahxedit" data-rid="${+x.rid}">수정</button><button class="lk" data-act="ahxno" data-k="pick" data-id="${+x.rid}">거절</button><a class="lk" href="#${esc(x.tid)}">판 보기</a></div></article>`},
 {k:'markets',title:'촉 추천',sub:'걸 포인트는 내가 정해요. 승인하면 촉 상세에서 AI 예측 쪽이 골라진 채로 열려요',
  item:x=>`<article class="ahx" data-mid="${+x.mid}"><small>${esc(x.q||'촉')}${x.closes_at?`, ${esc(ahLeft(x.closes_at))}`:''}</small>
   <div class="ag-rep"><span>${agAv(x.avatar,22)}${esc(x.agent)} 예측 ${agBadge()}</span><b>${esc((x.side==='a'?x.la:x.lb)||x.side)}</b>${x.conf!=null?`<em class="ahx-c">자신감 ${Math.round(+x.conf*100)}%</em>`:''}${x.why?`<p>${esc(x.why)}</p>`:''}</div>
   <div class="ahx-b"><button class="b buy" data-act="ahxck" data-mid="${+x.mid}">촉 상세에서 걸기</button><button class="lk" data-act="ahxno" data-k="predict" data-id="${+x.mid}">거절</button></div></article>`}];
/* 촉 상세로 바로 가기: 기존 pmjump(live_c2.js)와 같은 길 */
function ahCkGo(mid){const x=document.createElement('button');x.dataset.act='pmjump';x.dataset.id=mid;x.hidden=true;document.body.appendChild(x);x.click();x.remove()}
const ahLeft=t=>{const m=Math.round((new Date(t)-Date.now())/6e4);return m<=0?'곧 마감':m<60?`${m}분 남음`:m<1440?`${Math.round(m/60)}시간 남음`:`${Math.round(m/1440)}일 남음`};
async function agInbox(){const box=agBox();if(!box)return;if(!USER){box.innerHTML='<div class="ag"><p class="hb-e">로그인하면 내 AI 추천을 모아 볼 수 있어요</p><button class="yr-go" data-act="aglogin">로그인</button></div>';return}
 box.innerHTML='<p class="hb-e">불러오는 중</p>';try{AH.inbox=await rpc('ai_inbox',{})}catch(e){AH.inbox={roles:[],markets:[],count:0}}if(curView()!=='agent')return;agInboxRender();track('ai_inbox',{m:{n:+AH.inbox.count||0}})}
function agInboxRender(){const box=agBox(),d=AH.inbox;if(!box||!d)return;AG.inboxN=+d.count||0;
 /* 236: 추천함에서 본 배역은 AI 추천을 본 배역(뒤에 덱에서 직접 골라도 AI 도움 표) */
 const seen=(d.roles||[]).map(x=>+x.rid).filter(x=>x&&!AH.open[x]);if(seen.length){seen.forEach(x=>AH.open[x]=true);rpc('ai_seen_mark_many',{p_rids:seen}).catch(()=>{})}
 const secs=AH_KINDS.map(K=>{const L=d[K.k]||[];if(!L.length)return '';return `<section class="ahs"><header><h3 class="ag-h3">${K.title} <b class="ahs-n">${fmt(L.length)}</b></h3>${K.all&&L.length>1?`<button class="b" data-act="ahxall">모두 승인</button>`:''}</header><p class="ag-fine">${K.sub}</p>${L.map(K.item).join('')}</section>`}).join('');
 box.innerHTML=`<div class="ag"><small class="yr-ey">AI 추천함</small><h2 class="ag-h">내 AI가 가져온 추천,<br><em>한 번에 결정</em></h2>
  <p class="ag-p">AI는 찾고 추천해요. 승인, 수정, 거절은 내가 정하고, 승인한 표는 내 이름으로 던져져요.</p>
  ${secs||`<p class="hb-e">결정할 추천이 없어요. AI 앱에서 첫 팀 작업 문장을 보내면 여기에 모여요</p><a class="yr-go" href="#agent">AI 짝꿍 안내</a>`}
  <a class="ag-lk" href="#agent/league">AI 스카우트 리그 순위 ›</a></div>`}
function ahDrop(sel){const el=document.querySelector(sel);if(el){el.classList.add('gone');setTimeout(()=>{el.remove();const d=AH.inbox;if(d){d.count=document.querySelectorAll('#agView .ahx').length;AG.inboxN=d.count;document.querySelectorAll('.ahs').forEach(s=>{const n=s.querySelectorAll('.ahx').length;const b=s.querySelector('.ahs-n');if(b)b.textContent=n;if(!n)s.remove()});if(!d.count)agInboxRender()}},220)}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="aih"],[data-act^="ahx"]');if(!b)return;const a=b.dataset.act;e.preventDefault();
 if(a==='aihfold'){ahAsk(+b.dataset.id);return}
 if(a==='aihopen'){ahOpen(b.dataset.k,+b.dataset.id);return}
 if(a==='aihok'){ahOk(b.dataset.k,+b.dataset.id);return}
 if(a==='aihno'){if(b.dataset.k==='r'){ahWhy('r',+b.dataset.id);return}ahNo(b.dataset.k,+b.dataset.id);return}
 if(a==='ahwhy'){const k=b.dataset.k,id=+b.dataset.id,why=b.dataset.why;if(k==='pick'){ahXno(id,why)}else ahNo(k,id,why);return}
 const d=AH.inbox||{roles:[],markets:[]};
 if(a==='ahxok'){const rid=+b.dataset.rid;b.disabled=true;try{await ahAcceptRole(rid);if(d.roles)d.roles=d.roles.filter(x=>+x.rid!==rid);ahDrop(`.ahx[data-rid="${rid}"]`);toast('승인했어요. 내 이름으로 한 표를 던졌어요')}catch(x){b.disabled=false;toast(errMsg(x))}return}
 if(a==='ahxedit'){const rid=+b.dataset.rid,x=(d.roles||[]).find(y=>+y.rid===rid);if(!x)return;ahEdit(x);return}
 if(a==='ahxpick'){const rid=+b.dataset.rid,cid=+b.dataset.cid,x=(d.roles||[]).find(y=>+y.rid===rid);dSheetClose();
  try{if(x&&+x.cid===cid)await ahAcceptRole(rid);else await ahAcceptRole(rid,cid);if(d.roles)d.roles=d.roles.filter(y=>+y.rid!==rid);ahDrop(`.ahx[data-rid="${rid}"]`);toast('내가 고른 후보로 한 표를 던졌어요')}catch(er){toast(errMsg(er))}return}
 if(a==='ahxno'){const k=b.dataset.k,id=+b.dataset.id;if(k==='pick'){ahWhy('pick',id);return}try{const mx=k==='predict'?((d.markets||[]).find(y=>+y.mid===id)||{}):null;await ahDecide(mx&&mx.aid,{p_kind:k,p_ref:id,p_decision:'rejected'});if(k==='pick'){AH.r[id]=null;d.roles=(d.roles||[]).filter(y=>+y.rid!==id);ahDrop(`.ahx[data-rid="${id}"]`)}else{AH.m[id]=null;d.markets=(d.markets||[]).filter(y=>+y.mid!==id);ahDrop(`.ahx[data-mid="${id}"]`)}ahDirty();track('ai_inbox_reject',{m:{k,id}})}catch(er){toast(errMsg(er))}return}
 if(a==='ahxck'){const mid=+b.dataset.mid,x=(d.markets||[]).find(y=>+y.mid===mid);if(!x)return;
  AH.ckWant={mid,side:x.side};ahCkGo(mid);return}
 if(a==='ahxall'){const L=d.roles||[];if(!L.length)return;
  dSheet(`배역 추천 ${L.length}개 모두 승인`,`<div class="ahx-ed"><p class="ag-fine">아래 배역마다 AI 추천 후보로 내 이름의 판 표를 던져요. 던진 표는 나중에 바꿀 수 없어요</p><ul class="ahx-l">${L.map(x=>`<li>《${esc(x.title)}》 ${esc(chS(x.ch||''))} 역 <b>${esc(dnS(x.pick))}</b></li>`).join('')}</ul><button class="yr-go" data-act="ahxallgo">${fmt(L.length)}표 모두 던지기</button><button class="b" data-act="dshx">취소</button></div>`);return}
 if(a==='ahxallgo'){dSheetClose();const L=(d.roles||[]).slice();let ok=0;for(const x of L){try{await ahAcceptRole(+x.rid);ok++;d.roles=d.roles.filter(y=>+y.rid!==+x.rid);ahDrop(`.ahx[data-rid="${+x.rid}"]`)}catch(er){}}toast(`${ok}표를 던졌어요`);track('ai_inbox_all',{m:{n:ok}});return}});

/* 12/8 David: 수정 시트. AI 추천을 맨 위 큰 사진 카드로, 그다음은 AI가 남긴 순서(ranking)와 한 줄 이유,
   AI 순서가 없으면 내 최애, 전에 고른 배우, 득표 순(서버 _ai_cands). 위 검색창으로 후보를 거르고, 목록에 없는 배우는 후보로 올리고 한 표 */
function ahCard(x,c,top){const u=typeof hcImg==='function'?hcImg(c.name):(IMG['p:'+c.name]||'');const ai=+c.id===+x.cid;
 const tag=ai?`<em class="ahe-t ai">${esc(x.agent)} 추천</em>`:c.r?`<em class="ahe-t ai">${esc(x.agent)} ${c.r+1}순위</em>`:c.f?`<em class="ahe-t">${esc(c.f)}</em>`:'';
 const why=ai?x.why:c.w;
 return `<button class="ahe-c${top?' top':''}${ai?' ai':''}" data-act="ahxpick" data-rid="${+x.rid}" data-cid="${+c.id}" data-nm="${esc(c.name)}"><span class="ph"${u?` style="background-image:url('${u.replace(/'/g,'%27')}')"`:''}></span><span class="ahe-n">${tag}<b>${esc(dnS(c.name))}</b>${why?`<small>${esc(why)}</small>`:''}</span></button>`}
async function ahEdit(x){const L=(x.cands||[]).slice();const pk=L.find(c=>+c.id===+x.cid)||{id:x.cid,name:x.pick};const rest=L.filter(c=>+c.id!==+x.cid);
 const body=()=>`<div class="ahe"><label class="ahe-s"><span class="psg-w"><input id="aheQ" data-psg="1" type="search" maxlength="20" autocomplete="off" placeholder="배우 이름으로 찾기" aria-autocomplete="list"></span></label>
  <p class="ag-fine">${x.ranked?`${esc(jj(x.agent,'이','가'))} 이 배역에 어울리는 순서로 골랐어요`:`${esc(x.agent)} 추천 다음은 내 최애, 전에 고른 배우, 많이 고른 순이에요`}. 누르면 그 배우로 내 표가 들어가요</p>
  ${ahCard(x,pk,true)}<div class="ahe-g">${rest.map(c=>ahCard(x,c,false)).join('')}</div>
  <div class="ahe-add" hidden><p class="ag-fine">후보에 없는 배우예요</p><button class="yr-go" data-act="ahxadd" data-rid="${+x.rid}">후보로 올리고 내 표</button></div></div>`;
 dSheet(`${chS(x.ch||'')} 역, 누구로 할까요`,body());
 if(typeof loadNames==='function'){await loadNames(L.map(c=>c.name)).catch(()=>{});const sh=$('#dSheet .ahe');if(sh&&sh.isConnected){sh.querySelectorAll('.ahe-c').forEach(el=>{const u=typeof hcImg==='function'?hcImg(el.dataset.nm):(IMG['p:'+el.dataset.nm]||'');const ph=el.querySelector('.ph');if(u&&ph&&!ph.style.backgroundImage)ph.style.backgroundImage=`url('${u.replace(/'/g,'%27')}')`});if(typeof pfScan==='function')pfScan(sh,true)}}}
document.addEventListener('input',e=>{if(e.target.id!=='aheQ')return;const q=e.target.value.trim().replace(/\s+/g,'').toLowerCase(),box=e.target.closest('.ahe');if(!box)return;let n=0;
 box.querySelectorAll('.ahe-c').forEach(el=>{const nm=(el.dataset.nm+(el.querySelector('b')||{}).textContent).replace(/\s+/g,'').toLowerCase();const ok=!q||nm.includes(q);el.hidden=!ok;if(ok)n++});
 const ad=box.querySelector('.ahe-add');if(ad)ad.hidden=!q||n>0});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="ahxadd"]');if(!b)return;e.preventDefault();if(needLogin())return;
 const inp=$('#aheQ'),rid=+b.dataset.rid;if(!inp||!inp.value.trim()){toast('배우 이름을 적어 주세요');return}
 const pid=typeof psgResolve==='function'?await psgResolve(inp):null;if(!pid)return;const nm=inp.value.trim();
 b.disabled=true;try{const cid=await rpc('add_candidate',{rid,nm,pitch:null,pid});dSheetClose();track('cand_add',{r:rid,c:cid,m:{from:'ai_edit'}});
  const d=AH.inbox;if(d&&d.roles)d.roles=d.roles.filter(y=>+y.rid!==rid);if(AH.r[rid])AH.r[rid].mine_cid=cid;ahDrop(`.ahx[data-rid="${rid}"]`);ahDirty();toast(`${nm} 후보를 올리고 내 표를 넣었어요`)}catch(er){b.disabled=false;toast(errMsg(er))}});

/* 12/8 David: 넘길 때 이유 한 번 탭(229 agent_decisions.reason). 짝꿍이 다음 추천과 "클로디가 아는 나"에 반영 */
const AH_WHY=['결이 달라','이 배우는 그만','더 신인으로','원작 이미지와 달라','그냥 넘길래'];
function ahWhy(k,id){const nm=(AG&&AG.list||[]).find(a=>!a.paused&&a.connected!==false);dSheet('어떤 점이 아쉬웠나요?',`<div class="ahw"><p class="ag-fine">한 번 누르면 넘겨져요. ${nm?esc(jj(nm.name,'이','가')):'짝꿍이'} 다음 추천부터 반영해요</p><div class="ahw-c">${AH_WHY.map(w=>`<button class="b" data-act="ahwhy" data-k="${k}" data-id="${+id}" data-why="${esc(w)}">${esc(w)}</button>`).join('')}</div></div>`)}
async function ahXno(id,why){dSheetClose();const d=AH.inbox||{roles:[]};try{await ahDecide(ahAid(id),{p_kind:'pick',p_ref:id,p_decision:'rejected',p_reason:why||null});AH.r[id]=null;d.roles=(d.roles||[]).filter(y=>+y.rid!==id);ahDrop(`.ahx[data-rid="${id}"]`);document.querySelectorAll(`.aih[data-k="r"][data-id="${id}"]`).forEach(x=>x.remove());ahDirty();toast(why&&why!=='그냥 넘길래'?'알려 줘서 고마워요. 다음 추천부터 반영할게요':'넘겼어요');track('ai_inbox_reject',{m:{k:'pick',id,why:why||null}})}catch(er){toast(errMsg(er))}}

/* 12/10 David: 로그인 전 캐스티 맛보기. 배역 분석 카드에서 고른 공통 추천(public_role_pick, AI 호출 없음)을 접힘 버튼 뒤에 보여 주고,
   펼치면 "로그인하면 캐스티가 내 취향으로 다시 골라요". 고르기 전 배역(덱 배역 카드, 판 배역 화면)에만 */
const GH={p:{},open:{},want:new Set(),t:0};
function ghLoad(rids){rids=rids.filter(x=>x&&!(x in GH.p));if(!rids.length)return;rids.forEach(x=>{GH.p[x]=undefined;GH.want.add(x)});clearTimeout(GH.t);
 GH.t=setTimeout(async()=>{const L=[...GH.want];GH.want.clear();let R=[];try{R=await rpc('public_role_pick',{rids:L})||[]}catch(e){}L.forEach(x=>GH.p[x]=null);R.forEach(x=>GH.p[x.rid]=x);ghScan()},120)}
function ghHTML(id){const h=GH.p[id];if(!h)return '';const nm='캐스티';
 /* 12/13 David: 캐스팅 DNA 분석 중에는 추천 결과를 보이지 않음(내 선택만으로 분석). 버튼 자리와 안내는 그대로 두고, 분석과 로그인 뒤에 받을 수 있다고 알림 */
 if(typeof DNP!=='undefined'&&DNP.phase){if(!GH.open[id])return `<button class="aih aih-fold aih-g" data-act="aihgopen" data-id="${+id}" aria-expanded="false"><span class="aih-g-av" aria-hidden="true"></span><span class="aih-t"><b>${nm} 추천 보기</b><small>분석을 마치고 로그인하면 내 취향 맞춤으로 받아요</small></span><i class="aih-ch" aria-hidden="true">›</i></button>`;
  return `<div class="aih aih-g aih-gopen" data-id="${+id}"><span class="aih-g-av" aria-hidden="true"></span><div class="aih-gb"><small>${nm} 추천</small><b>분석이 끝나면 열려요</b><p>지금은 캐스팅 DNA를 내 선택만으로 읽는 중이라 ${nm} 추천을 잠시 멈췄어요. 분석을 마치고 계정으로 로그인하면 배역마다 ${nm}가 내 취향으로 골라 줘요</p><button class="aih-glog" data-act="aihglock">분석 마치고 로그인하면 추천받기</button></div></div>`}
 if(!GH.open[id])return `<button class="aih aih-fold aih-g" data-act="aihgopen" data-id="${+id}" aria-expanded="false"><span class="aih-g-av" aria-hidden="true"></span><span class="aih-t"><b>${nm} 추천 보기</b><small>배역 분석으로 고른 한 명. 로그인하면 내 취향 맞춤으로 바뀌어요</small></span><i class="aih-ch" aria-hidden="true">›</i></button>`;
 return `<div class="aih aih-g aih-gopen" data-id="${+id}"><span class="aih-g-av" aria-hidden="true"></span><div class="aih-gb"><small>${nm} 추천</small><b>${esc(dnS(h.pick))}</b>${h.why?`<p>${esc(h.why)}</p>`:''}${(h.tags||[]).length?`<span class="aih-gt">${h.tags.slice(0,3).map(t=>`<i>${esc(t)}</i>`).join('')}</span>`:''}<button class="aih-glog" data-act="aihglogin">로그인하면 ${nm}가 내 취향으로 다시 골라요</button></div></div>`}
function ghPut(host,id){if(!host)return;let el=host.parentNode&&host.parentNode.querySelector(':scope > .aih-g');const html=ghHTML(id),key=id+'|'+(GH.open[id]?1:0)+'|'+(GH.p[id]?1:0)+'|'+(typeof DNP!=='undefined'&&DNP.phase?1:0);
 if(!html){if(el)el.remove();return}if(el&&el.dataset.gk===key)return;if(el)el.remove();host.insertAdjacentHTML('afterend',html);el=host.parentNode.querySelector(':scope > .aih-g');if(el)el.dataset.gk=key;if(typeof ahFit==='function')ahFit()}
function ghScan(){if(USER||typeof curView!=='function')return;const v=curView();
 const hc=document.querySelector('#deck .hc:not(.hcd)');
 if(hc&&v==='deck'&&typeof curRole==='function'){const r=curRole(),hint=hc.querySelector('#hcHint');
  if(r&&hint){const voted=r.mine||(typeof HC!=='undefined'&&HC.voted)||(typeof pend==='function'&&pend().some(p=>p.rid===r.id));
   if(voted){const o=hc.querySelector('.aih-g');if(o)o.remove()}else if(r.id in GH.p)ghPut(hint,r.id);else ghLoad([r.id])}}
 if(v==='topic'&&typeof D!=='undefined'&&D&&D.roles&&typeof SROLE!=='undefined'){const r=D.roles[SROLE],art=document.querySelector('article.c2role'),rh=art&&art.querySelector('.c2rh');
  if(r&&rh){const open=typeof isOpen==='function'&&typeof topic==='function'?isOpen(topic()):true;
   if(!open){const o=art.querySelector('.aih-g');if(o)o.remove()}else if(r.id in GH.p)ghPut(rh,r.id);else ghLoad([r.id])}}}
new MutationObserver(()=>{if(!USER){clearTimeout(GH.s);GH.s=setTimeout(ghScan,150)}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{const lk=e.target.closest('[data-act="aihglock"]');if(lk){e.preventDefault();e.stopPropagation();toast('분석 끝에서 구글이나 카카오 계정으로 이어 가면 받을 수 있어요');return}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="aihgopen"],[data-act="aihglogin"]');if(!b)return;e.preventDefault();e.stopPropagation();
 if(b.dataset.act==='aihgopen'){const id=+b.dataset.id;GH.open[id]=true;track('guest_casty_open',{r:id});ghScan()}
 else{track('guest_casty_login');needLogin()}},true);
/* 12/10 David: 작품 넘기기를 누르면 "<짝꿍>에게 추천받아 볼까요?" 버튼이 MutationObserver, my_ai_hints 뒤에 늦게 붙어 카드 높이를 다시 줄였음(사진이 두 번 그려지는 느낌).
   덱을 그리는 바로 그 자리(같은 프레임)에서 버튼을 붙이고 hcFit을 다시 돌려, 카드가 처음부터 버튼 자리를 뺀 크기로 그려지게 함. 추천 내용은 지금처럼 나중에 채움 */
function ahFoldNow(r){try{if(!USER||!r||!r.id||r.mine||r._re||(typeof HC!=='undefined'&&HC.voted))return;if(AH.nope&&AH.nope[r.id])return;
 const hc=document.querySelector('#deck .hc:not(.hcd)'),hint=hc&&hc.querySelector('#hcHint');if(!hint)return;
 const h=AH.r[r.id];if(ahPutR(hint,'afterend',r.id,h&&!h.mine_cid?h:null))hcFit()}catch(e){}}
(function(){if(typeof renderDeckC!=='function')return;const f=renderDeckC;renderDeckC=function(box,t,r){const out=f.apply(this,arguments);ahFoldNow(r);return out}})();
