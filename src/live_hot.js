/* ===== 12/17 David: 화제 판 한 판으로 시작(시안 캔버스 "Castverse 첫 방문 동선 시안") =====
   처음 온 사람(공유 주소 없이 홈으로)은 질문, 선택, 로그인 없이 이번 주 화제 판 첫 배역부터.
   1 첫 화면: 화제 판 첫 배역 후보 4명, 한 번 탭. "다른 작품으로"는 화제 판 3개 중 바꾸기
   2 고르자마자 결과: 이 배역만(role_peek 상위 3명 + 내 픽), 5표 미만이면 % 대신 표 수(LOWN)
   3 두 번째 배역(주연, 화제 배역만, 최대 2개)
   4 첫 판 정리: 내 캐스팅 카드(공유), 배역마다 나와 같은 선택 수. 로그인 권유는 하지 않음(12/17 David: 필요하면 나 탭에서)
   5 이어 가기: 좋아하는 배우로, 배역으로, 작품으로, 그냥 덱으로(12/17 캐스티 추천 판 뺌)
   공유 주소, 배우 주소, 판 주소로 온 사람은 그 화면 그대로(앵커). 되돌리기는 HOT_ON=false(그러면 세 개 골라 시작)
   "두 배역 모두 나와 똑같이" 인원은 hot_same(360, 12/18 반영, hotBoth). 남은 일: 화제 판 주간 승인 */
const HOT_ON=true,HOT={L:[],i:0,ri:0,picks:[],peek:[],busy:false,step:'main'};
function hotRoles(t){const P=['male_lead','female_lead'],R=(t.roles||[]).filter(r=>!r.mine&&(r.cands||[]).filter(c=>!c.keep&&c.id>0).length>=3);
 R.sort((a,b)=>{const x=P.indexOf(a.slot),y=P.indexOf(b.slot);return (x<0?9:x)-(y<0?9:y)});return R.slice(0,2)}
function hotAllCands(r){let a=[];try{a=hcCands(r)}catch(e){a=r.cands||[]}const seen=new Set(a.map(c=>c.id));(r.cands||[]).forEach(c=>{if(!seen.has(c.id))a.push(c)});a=a.filter(c=>!c.keep&&c.id>0&&IMG['p:'+c.name]);
 /* 12/17 David B안: 판 후보를 다 보면 후보 풀에서 배역에 맞는 새 배우(role_pool_more). 고르기 전에는 후보가 아님 */
 const nm=new Set(a.map(c=>c.name));return a.concat(((HOT.pool||{})[r.id]||[]).filter(c=>!nm.has(c.name)&&IMG['p:'+c.name]))}
/* 12/17 David: 후보가 마음에 안 들면 "다른 후보 보기"로 다음 4명. 이미 본 후보와 겹치지 않게 4명씩 끊어 넘김(HOT.co는 배역마다 지금 쪽 번호).
   4명 한 세트를 다 채울 새 후보가 없으면 버튼이 사라짐(앞쪽을 다시 섞거나 2명만 보여 주지 않음) */
function hotCands(r){const A=hotAllCands(r),p=(HOT.co&&HOT.co[r.id])||0;return A.slice(p*4,p*4+4)}
function hotMoreOk(r){const A=hotAllCands(r),p=(HOT.co&&HOT.co[r.id])||0;return A.length-(p+1)*4>=4||!(HOT.pdone||{})[r.id]}
/* 다음 4명이 모자라면 풀에서 채움. 이미 보여 준 배우와 판 후보는 서버에서도 뺌 */
async function hotFill(r){HOT.pool=HOT.pool||{};HOT.pdone=HOT.pdone||{};const L=HOT.pool[r.id]=HOT.pool[r.id]||[];
 for(let k=0;k<3;k++){const A=hotAllCands(r),p=(HOT.co&&HOT.co[r.id])||0;if(A.length-(p+1)*4>=4)return true;if(HOT.pdone[r.id])return false;
  const skip=[...new Set([...(r.cands||[]).map(c=>c.name),...L.map(c=>c.name)])];
  let got=[];try{got=await rpc('role_pool_more',{p_rid:r.id,p_skip:skip,p_lim:8})||[]}catch(e){HOT.pdone[r.id]=true;return false}
  if(!got.length){HOT.pdone[r.id]=true;return false}
  got.forEach(x=>{if(x&&x.name&&!L.some(y=>y.name===x.name))L.push({id:'p'+x.pid,pid:+x.pid,name:x.name,pool:1,votes:0})});
  try{await loadNames(got.map(x=>x.name))}catch(e){}}
 const A=hotAllCands(r),p=(HOT.co&&HOT.co[r.id])||0;return A.length-(p+1)*4>=4}
function hotSid(c){return c.pool?'p'+c.pid:'c'+c.id}
async function hotLoad(){const L=await rpc('vote_deck',{lim:60}).catch(()=>null)||[];const ok=L.filter(t=>t&&t.id&&!t.done&&hotRoles(t).length>=1);
 ok.sort((a,b)=>(+b.buzz||0)-(+a.buzz||0));const top=ok.slice(0,12);
 /* loadNames는 한 번에 38명까지라 나눠서 부름(전엔 앞 두 판만 사진이 채워져 같은 두 판만 반복됐음) */
 const names=[...new Set([].concat(...top.map(t=>[].concat(...hotRoles(t).map(r=>(r.cands||[]).map(c=>c.name))).concat((t.roles||[]).map(r=>r.orig).filter(Boolean)))))];
 for(let i=0;i<names.length;i+=30){try{await loadNames(names.slice(i,i+30))}catch(e){}}
 const good=top.filter(t=>hotRoles(t).every(r=>hotAllCands(r).length>=3)).slice(0,8);
 /* 사람과 날마다 첫 판을 돌림 */let sd='';try{sd=localStorage.getItem('dcSid')||''}catch(e){}let h=0;const k=sd+new Date().toISOString().slice(0,10);for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))>>>0;
 const st=good.length?h%Math.min(good.length,4):0;HOT.L=good.slice(st).concat(good.slice(0,st));HOT.co={};HOT.all=L;return HOT.L}
function hotT(){return HOT.L[HOT.i]||null}
function hotTitle(t){if(t.title)return t.title;try{const x=(TOPICS||[]).find(y=>y.id===t.id);return x?x.title:''}catch(e){return ''}}
function hotQ(t){const c=t.cat||'',n=`《${esc(hotTitle(t))}》`;return c==='k2'?`${n} 다시 만든다면?`:c==='us2k'?`${n} 한국판으로 만든다면?`:c==='k2us'?`${n} 미국판으로 만든다면?`:c==='k2jp'?`${n} 일본판으로 만든다면?`:c==='k2cn'?`${n} 중국판으로 만든다면?`:c==='jp2k'?`${n} 한국판으로 만든다면?`:c==='bio'?`${n} 실화를 다시 만든다면?`:`${n} 실사로 만든다면?`}
function hotWhy(t){return t.why==='buzz'||(+t.buzz||0)>=40?'요즘 화제':'이번 주 열린 판'}
function hotEl(){let ov=document.getElementById('hotov');if(!ov){ov=document.createElement('div');ov.id='hotov';ov.className='fs-ov hot-ov no-xl';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','이번 주 화제 판');document.body.appendChild(ov)}return ov}
function hotClose(){const ov=document.getElementById('hotov');if(ov)ov.remove();document.documentElement.classList.remove('fs-lock')}
const hotPh=n=>{const u=IMG['p:'+n];return u?` style="background-image:url('${esc(u)}')"`:''};
function hotTop(){return `<header class="fs-top"><span class="fs-brand">CASTVERSE</span><button class="fs-x" data-act="hot-x" aria-label="닫기">✕</button></header>`}
async function hotOpen(){if(HOT.busy)return;HOT.busy=true;hotEl().innerHTML=`<div class="fs-in fs-c">${hotTop()}<div class="fs-load"><p>이번 주 화제 판을 고르는 중이에요</p></div></div>`;document.documentElement.classList.add('fs-lock');
 try{await hotLoad()}catch(e){}HOT.busy=false;if(!HOT.L.length){hotClose();if(typeof HOT_FS0==='function')HOT_FS0('home');return}
 try{localStorage.setItem('dc_hot_seen','1');localStorage.setItem('dc_fs_seen','1')}catch(e){}HOT.i=0;HOT.ri=0;HOT.picks=[];HOT.peek=[];hotPaint('main');try{track('hot_open',{t:hotT().id})}catch(e){}}
function hotPaint(k){const ov=document.getElementById('hotov');if(!ov)return;HOT.step=k||HOT.step;const t=hotT();if(!t)return;const R=hotRoles(t),r=R[HOT.ri];
 if(HOT.step==='main'){const C=hotCands(r);
  ov.innerHTML=`<div class="fs-in hot-in">${hotTop()}<p class="hot-step">배역 ${HOT.ri+1} / ${R.length}</p>
  <div class="hot-head"><span class="hot-chip">요즘 화제 판</span></div>
  <p class="hot-q" role="heading" aria-level="1">${hotQ(t)}</p><p class="hot-r">${esc(chS(r.ch||''))} 역, 누가 어울려요?</p>
  <p class="hot-sub">${r.orig?`원작 ${esc(dnS(r.orig)).replace(/\.$/,'')}. `:''}한 명만 탭하세요</p>
  <div class="hot-grid">${C.map(c=>`<button class="hot-c" data-act="hot-pick" data-c="${esc(String(c.id))}"><span${hotPh(c.name)}></span><b>${esc(dnS(c.name))}</b></button>`).join('')}</div>
  <div class="hot-alt">${hotMoreOk(r)?`<button class="hot-ab" data-act="hot-more"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h11l-3-3M20 17H9l3 3"/></svg>다른 후보 보기</button>`:''}${HOT.ri===0&&HOT.L.length>1?`<button class="hot-ab" data-act="hot-other"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="12" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12"/></svg>다른 작품으로</button>`:''}</div></div>`;
  /* 보여 준 묶음 기록(배역, 몇 번째 묶음, 4명 순서). 고른 것과 함께 보면 "보고도 안 고른 배우"가 남음 */
  try{const pg=(HOT.co&&HOT.co[r.id])||0,key=r.id+':'+pg;HOT.logged=HOT.logged||{};if(!HOT.logged[key]){HOT.logged[key]=1;track('hot_set',{t:t.id,r:r.id,m:{pg,shown:C.map(hotSid)}})}}catch(e){}return}
 if(HOT.step==='result'){const p=HOT.peek[HOT.ri]||{},me=HOT.picks[HOT.ri];
  /* 12/17: 게스트 체험 표는 서버 집계에 없으므로 화면에서만 내 한 표를 더함. "나와 같은 선택"은 나를 뺀 사람 수 */
  const G=!(typeof USER!=='undefined'&&USER&&typeof PROF!=='undefined'&&PROF);
  const top=(p.top||[]).map(x=>({...x}));if(me&&!top.some(x=>x.name===me.name))top.push({name:me.name,v:+p.mine||0});if(G&&me){const m=top.find(x=>x.name===me.name);m.v=(+m.v||0)+1}top.sort((a,b)=>b.v-a.v);
  const tot=(+p.total||0)+(G&&me?1:0),few=tot<(typeof LOWN!=='undefined'?LOWN:5),pct=v=>tot?Math.round(v/tot*100):0;
  const same=me?Math.max(0,((top.find(x=>x.name===me.name)||{}).v||0)-1):0,nx=R[HOT.ri+1];
  ov.innerHTML=`<div class="fs-in hot-in">${hotTop()}<p class="hot-step">배역 ${HOT.ri+1} / ${R.length}</p>
  <p class="hot-sub">《${esc(hotTitle(t))}》 ${esc(chS(r.ch||''))} 역</p>
  <div class="hot-me"><span${hotPh(me.name)}></span><div><small>내 픽</small><b>${dispHTML(me.name)}</b></div></div>
  <div class="hot-big">${tot<=1?'<b>이 배역의 첫 캐스팅이에요</b>':few?(same?`<b>나와 같은 선택 ${same}명</b>`:'<b>이 배우는 내가 처음 골랐어요</b>'):`<b>나와 같은 선택 ${pct(same+1)}%</b>`}<small>${few?(tot>1?'표가 모이는 중이에요':'다음 팬은 누구를 고를까요?'):`내 표까지 ${fmt(tot)}표가 모였어요`}</small></div>
  ${tot?`<div class="hot-bars">${top.map(x=>`<div class="${x.name===me.name?'me':''}"><span>${esc(dnS(x.name))}${x.name===me.name?' <em>내 픽</em>':''}</span><i style="--p:${pct(x.v)}%"></i><b>${few?'':pct(x.v)+'%'}</b></div>`).join('')}</div>`:''}
  <div class="fs-sp"></div><button class="b buy big hot-go" data-act="hot-next">${nx?`다음 배역: ${esc(chS(nx.ch||''))} 역 고르기`:'내 캐스팅 보기'}</button></div>`;return}
 if(HOT.step==='recap'){const rows=R.map((x,i)=>{const p=HOT.peek[i]||{},me=HOT.picks[i];if(!me)return '';const top=(p.top||[])[0],tot=+p.total||0,lab=!tot?'첫 캐스팅':tot<LOWN?'표가 모이는 중':top&&top.name===me.name?'팬 1위와 같음':'소수 의견';
   return `<div class="hot-rc"><span${hotPh(me.name)}></span><div><small>${esc(chS(x.ch||''))} 역</small><b>${esc(dnS(me.name))}</b><em>${lab}</em></div></div>`}).join('');
  const sm=R.map((x,i)=>{const me=HOT.picks[i];if(!me)return '';return `${esc(chS(x.ch||''))} 역 <b>${Math.max(0,(+(HOT.peek[i]||{}).mine||0)-(USER&&PROF?1:0))}명</b>`}).filter(Boolean).join(', ');
  ov.innerHTML=`<div class="fs-in hot-in">${hotTop()}<p class="hot-step">첫 판 완료</p>
  <p class="hot-q" role="heading" aria-level="1">내가 만든 《${esc(hotTitle(t))}》</p><div class="hot-rcs">${rows}</div>
  <div class="hot-sim"><small>나와 비슷한 사람</small><p>${/<b>[1-9]/.test(sm)?`나와 같은 배우를 고른 팬<br>${sm}`:'아직 나와 같은 배우를 고른 팬이 없어요.<br>먼저 알아본 캐스팅이에요'}</p><p class="hot-both" id="hotBoth" hidden></p></div>
  <button class="fs-browse hot-share" data-act="hot-share">내 캐스팅 카드 공유</button>
  <div class="fs-sp"></div><button class="b buy big hot-go" data-act="hot-cont">계속하기</button></div>`;hotBoth(R);return}
 if(HOT.step==='next'){
  ov.innerHTML=`<div class="fs-in hot-in">${hotTop()}<p class="hot-q" role="heading" aria-level="1">다음엔 뭘 해 볼까요?</p>
  <button class="fs-way hot-w" data-act="hot-fs" data-k="actor"><b>좋아하는 배우로</b><small>그 배우가 후보인 배역부터 골라요</small><em aria-hidden="true">›</em></button>
  <button class="fs-way hot-w" data-act="hot-fs" data-k="role"><b>좋아하는 배역으로</b><small>끌리는 배역과 닮은 배역부터 골라요</small><em aria-hidden="true">›</em></button>
  <button class="fs-way hot-w" data-act="hot-fs" data-k="work"><b>좋아하는 작품으로</b><small>그 작품의 판을 끝까지 골라요</small><em aria-hidden="true">›</em></button>
  <button class="fs-way hot-w" data-act="hot-x"><b>그냥 이것저것</b><small>요즘 열린 판을 차례로 골라요</small><em aria-hidden="true">›</em></button></div>`;return}}
function hotNextBoard(){const t0=hotT(),L=(HOT.all||[]).filter(t=>t.id!==(t0&&t0.id));for(const t of L){const R=hotRoles(t);if(R.length)return {t,r:R[0]}}return null}
function hotNextWhy(){const n=HOT.picks.filter(Boolean).length,top=HOT.picks.filter((m,i)=>{const p=HOT.peek[i]||{},x=(p.top||[])[0];return m&&x&&x.name===m.name}).length;
 return !n?'요즘 많이 고르는 판이에요':top===n?'방금 팬들 마음과 같은 쪽을 고르셨어요. 이 판도 그 눈으로 골라 볼래요?':top===0?'방금 남들과 다른 배우를 고르셨어요. 이 판에서도 나만의 캐스팅이 나올지 궁금해요':'한 배역은 팬들과 같고, 한 배역은 나만의 선택이었어요. 다음 판에서 결을 더 볼게요'}
async function hotPick(cid){const t=hotT(),r=hotRoles(t)[HOT.ri];if(!t||!r||HOT.busy)return;const C=hotCands(r),c=C.find(x=>String(x.id)===String(cid));if(!c)return;HOT.busy=true;
 const pos=C.indexOf(c),shown=C.map(hotSid),pg=(HOT.co&&HOT.co[r.id])||0,LG=typeof USER!=='undefined'&&USER&&typeof PROF!=='undefined'&&PROF;let id=c.pool?null:c.id;
 try{if(c.pool){
   /* 풀 배우: 로그인이면 지금 후보로 올리고 한 표(add_candidate), 게스트는 기기에 두었다가 로그인 때 올림(flushPending) */
   if(LG){id=await rpc('add_candidate',{rid:r.id,nm:c.name,pitch:null,pid:c.pid});r.mine=id;track('cand_add',{t:t.id,r:r.id,c:id,m:{from:'hot_pool',pid:c.pid}})}
   else{const a=pend().filter(p=>p.rid!==r.id);a.push({tid:t.id,rid:r.id,cid:-c.pid,pid:c.pid,nm:c.name,at:Date.now()});setPend(a);track('guest_vote',{t:t.id,r:r.id,m:{n:a.length,hot:1,pid:c.pid}})}}
  else if(LG){await castPick(r.id,c.id);r.mine=c.id}else{const a=pend().filter(p=>p.rid!==r.id);a.push({tid:t.id,rid:r.id,cid:c.id,at:Date.now()});setPend(a);track('guest_vote',{t:t.id,r:r.id,c:c.id,m:{n:a.length,hot:1}})}
  track('vote_done',{t:t.id,r:r.id,c:id,m:{hot:1,pos,n:C.length,pg,shown,pick:hotSid(c)}})}catch(e){HOT.busy=false;toast((e&&e.message)||'잠시 후 다시 골라 주세요');return}
 HOT.picks[HOT.ri]={id:id||c.id,name:c.name};/* 게스트가 고른 풀 배우는 후보 번호가 없어 다른 후보 번호로 전체 표만 받고 내 배우 표는 0 */
 const pk=await rpc('role_peek',{rid:r.id,cid:id||((r.cands||[])[0]||{}).id||null}).catch(()=>null)||{};if(!id)pk.mine=0;HOT.peek[HOT.ri]=pk;HOT.busy=false;hotPaint('result')}

/* 12/17 David: 다른 후보 보기(A 스캔 라인)와 다른 작품으로(B 셔플 덱). 실제로 받아 오는 동안 최소 시간만큼 분석 연출, 받기가 늦으면 끝까지 기다림. 움직임 줄이기면 연출 없음 */
const HOT_FXM={scan:['배역 결 읽는 중','후보 풀 살피는 중','나이와 장르 맞추는 중','새 후보 4명 고르는 중'],deck:['요즘 화제 판 살피는 중','사진 갖춘 배역 찾는 중','다음 판 고르는 중']};
const hotRM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
async function hotFx(k,fn){const ov=document.getElementById('hotov'),g=ov&&ov.querySelector('.hot-grid'),n=ov&&ov.querySelector('.hot-n');
 if(!g||hotRM())return fn();ov.querySelectorAll('.hot-ab').forEach(x=>x.disabled=true);const M=HOT_FXM[k];let i=0,cnt=0,tm=0;
 if(k==='scan'){g.classList.add('fx-scan');g.insertAdjacentHTML('beforeend','<i class="fx-line" aria-hidden="true"></i>');
  const T=['나이대','장르 경험','권역','성별'];g.querySelectorAll('.hot-c').forEach((c,j)=>{c.insertAdjacentHTML('beforeend',`<em class="fx-tag" style="--d:${.35+j*.28}s">${T[j%4]}</em>`)})}
 else{const gr=g.getBoundingClientRect(),cx=gr.left+gr.width/2,cy=gr.top+gr.height/2;g.querySelectorAll('.hot-c').forEach((c,j)=>{const b=c.getBoundingClientRect();c.style.setProperty('--dx',(cx-b.left-b.width/2)+'px');c.style.setProperty('--dy',(cy-b.top-b.height/2)+'px');c.style.setProperty('--r',((j%2?1:-1)*(4+j*2))+'deg');c.style.setProperty('--j',j)});g.classList.add('fx-deck')}
 if(n){n.classList.add('fx-log');const say=()=>{n.innerHTML=`<span class="fx-dot" aria-hidden="true"></span>${M[Math.min(i,M.length-1)]}${k==='deck'&&cnt?`<b>살펴본 판 ${cnt}개</b>`:''}`};say();
  tm=setInterval(()=>{if(k==='deck'){cnt+=1+Math.floor(Math.random()*3);if(Math.random()<.45)i++}else i++;say()},k==='scan'?560:480)}
 const min=1800+Math.random()*500;let out;try{[out]=await Promise.all([fn(),new Promise(r=>setTimeout(r,min))])}finally{clearInterval(tm)}return out}
function hotFxIn(k){if(hotRM())return;const g=document.querySelector('#hotov .hot-grid');if(!g)return;
 if(k==='deck'){const gr=g.getBoundingClientRect(),cx=gr.left+gr.width/2,cy=gr.top+gr.height/2;g.querySelectorAll('.hot-c').forEach((c,j)=>{const b=c.getBoundingClientRect();c.style.setProperty('--dx',(cx-b.left-b.width/2)+'px');c.style.setProperty('--dy',(cy-b.top-b.height/2)+'px');c.style.setProperty('--j',j)})}
 g.classList.add(k==='scan'?'fx-in-scan':'fx-in-deck');setTimeout(()=>g.classList.remove('fx-in-scan','fx-in-deck'),1200)}
document.addEventListener('click',e=>{const b=e.target.closest('#hotov [data-act]');if(!b)return;e.preventDefault();const a=b.dataset.act,t=hotT();
 if(a==='hot-pick')hotPick(b.dataset.c);
 else if(a==='hot-more'){const r=hotRoles(t)[HOT.ri];if(!r||HOT.busy)return;HOT.busy=true;b.disabled=true;
  hotFx('scan',()=>hotFill(r)).then(ok=>{HOT.busy=false;HOT.co=HOT.co||{};if(ok)HOT.co[r.id]=(HOT.co[r.id]||0)+1;else toast('이 배역은 새 후보를 다 봤어요');track('hot_more',{t:t.id,r:r.id,m:{ok:!!ok,pg:HOT.co[r.id]||0}});hotPaint('main');if(ok)hotFxIn('scan')})}
 else if(a==='hot-other'){if(HOT.busy)return;HOT.busy=true;b.disabled=true;hotFx('deck',async()=>{try{for(const x of hotAllCands(hotRoles(HOT.L[(HOT.i+1)%HOT.L.length])[0]||{}).slice(0,4))if(x.name&&!IMG['p:'+x.name]&&typeof loadNames==='function'){await loadNames([x.name]);break}}catch(e){}return 1}).then(()=>{HOT.busy=false;HOT.i=(HOT.i+1)%HOT.L.length;HOT.ri=0;track('hot_other',{t:hotT().id});hotPaint('main');hotFxIn('deck')})}
 else if(a==='hot-next'){const R=hotRoles(t);if(HOT.ri+1<R.length){HOT.ri++;hotPaint('main')}else{track('hot_done',{t:t.id,m:{n:HOT.picks.length}});hotPaint('recap')}}
 else if(a==='hot-share'){const R=hotRoles(t),rows=R.map((r,i)=>HOT.picks[i]?{ch:chS(r.ch||''),name:typeof shNm==='function'?shNm(HOT.picks[i].name):HOT.picks[i].name,rid:+r.id,raw:HOT.picks[i].name,orig:r.orig}:null).filter(Boolean);track('hc_share',{t:t.id,m:{hot:1}});try{const k=R.findIndex((r,i)=>HOT.picks[i]);shOpen('team',{tid:t.id,rid:k<0?0:+R[k].id,cid:k<0?0:+HOT.picks[k].id||0,title:hotTitle(t),rows})}catch(x){}}
 else if(a==='hot-cont')hotPaint('next');
 else if(a==='hot-deck'){track('hot_next',{m:{k:'casti'}});hotClose();goDeck(b.dataset.t)}
 else if(a==='hot-fs'){const k=b.dataset.k;track('hot_next',{m:{k}});hotClose();if(typeof HOT_FS0!=='function')return;
  /* 12/17 David: 좋아하는 배역으로는 배역 하나만 고르고 바로 그 배역과 닮은 배역 덱으로(12/18 David: 세 개 고르기 2/3, 3/3로 이어지지 않게, SD.solo) */
  if(k==='role'&&typeof SD!=='undefined'&&typeof fsPaint==='function'){Object.assign(SD,{on:true,solo:'r',pid:0,name:'',aimg:'',rid:0,rch:'',rt:'',rtid:'',rtitle:'',rimg:'',tid:'',title:'',wkey:'',wimg:'',rows:null,q:'',res:null,back:false});HOT_FS0('home');fsPaint('sd-r');try{track('sd_open',{m:{from:'hot'}})}catch(x){}return}
  HOT_FS0(k)}
 else if(a==='hot-x'){track('hot_next',{m:{k:'deck',step:HOT.step}});hotClose();try{if(typeof loadDeck==='function'){DECK=[];}}catch(x){}const hid=t&&t.id;hashGo('cast');try{if(typeof loadDeck==='function')loadDeck()}catch(x){}
  /* 방금 고른 화제 판은 덱 맨 앞에서 한 칸 밀기 */setTimeout(()=>{try{const c=curTopic();if(c&&c.id===hid&&typeof nextTopic==='function')nextTopic()}catch(x){}},1800)}});
/* 처음 온 사람의 시작 화면(fsOpen('home'))을 화제 판으로. 배우로, 작품으로 같은 다른 단계는 그대로 */
let HOT_FS0=null;
(function(){if(!HOT_ON||typeof fsOpen!=='function')return;HOT_FS0=fsOpen;fsOpen=function(step){const s=step||'home';
 if(s==='home'&&!(typeof USER!=='undefined'&&USER)&&!document.getElementById('hotov')){let seen=false;try{seen=!!localStorage.getItem('dc_hot_seen')}catch(e){}if(!seen){hotOpen();return}}
 return HOT_FS0.apply(this,arguments)}})();
/* ===== 12/17 David: 로그인을 권하는 질문은 모두 숨김. 계정이 필요하다고 느낀 사람이 나 탭에서 직접 로그인 =====
   숨기는 것: 게스트 10번째 표 명함 권유(enAsk), 덱 아래 "고른 표 N개, 저장" 띠(enBand), 체험 결과 시트의 "명함 받기"(peek-save),
   첫 흐름 끝 "오늘 고른 N표, 보관할까요?"(anc-keep), 팬 되기 뒤 "팬 기록은 계정에 남아요"(ancAsk), 캐스티 맛보기의 로그인 버튼,
   새 세션 "다시 오셨네요" 로그인 화면(gateBack), 덱 끝 "표 저장하기" 칸(dk-login).
   남기는 것: 계정 없이는 할 수 없는 행동(촉 걸기, 글쓰기, 후보 올리기 등)을 직접 눌렀을 때의 로그인 시트(needLogin)와 나 탭 로그인. 되돌리기 NOASK=false */
const NOASK=true;
(function(){if(!NOASK)return;
 if(typeof enAsk==='function')enAsk=function(){};
 if(typeof enBand==='function'){enBand=function(){const el=document.getElementById('enBand');if(el)el.remove()}}
 if(typeof ancAsk==='function'){const f=ancAsk;ancAsk=function(h){if(/보관할까요|계정에 남아요/.test(h||''))return;return f.apply(this,arguments)}}
 document.documentElement.classList.add('noask')})();
document.addEventListener('click',e=>{if(!NOASK)return;const b=e.target.closest('[data-act="anc-keep"],[data-act="peek-save"],[data-act="dk-login"],[data-act="aihglogin"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation()},true);
/* 12/17 David: 화제 판을 한 번 끝낸 게스트에게는 시작 화면(세 개만 골라 주세요)을 저절로 다시 띄우지 않음.
   입구 통과, 새 세션 첫 덱 등 자동으로 openOnb를 부르는 자리만 막고, 이어 가기 버튼(배우로, 배역으로, 작품으로)과 #start 주소는 그대로 */
(function(){if(!HOT_ON||typeof openOnb!=='function')return;const O=openOnb;openOnb=function(){
 let seen=false;try{seen=!!localStorage.getItem('dc_hot_seen')}catch(e){}
 if(seen&&!(typeof USER!=='undefined'&&USER)){try{sessionStorage.setItem('dc_onb_ss','1')}catch(e){}return}
 return O.apply(this,arguments)}})();

/* 12/18 360 hot_same: 두 배역 이상 고르면 "모두 나와 똑같이 캐스팅한 팬" 수(나를 뺀 인원, 공개 정보는 인원 수만) */
async function hotBoth(R){try{const rids=[],cids=[];R.forEach((x,i)=>{const me=HOT.picks[i];if(me&&+me.id>0&&+x.id>0){rids.push(+x.id);cids.push(+me.id)}});
 if(rids.length<2)return;const {data,error}=await sb.rpc('hot_same',{rids:rids.slice(0,3),cids:cids.slice(0,3)});if(error)return;
 const n=+data||0,el=document.getElementById('hotBoth');if(!el)return;
 el.innerHTML=n?`${rids.length}개 배역 모두 나와 똑같이 캐스팅한 팬 <b>${fmt(n)}명</b>`:`${rids.length}개 배역을 모두 이렇게 고른 건 내가 처음이에요`;el.hidden=false;track('hot_same',{m:{n,k:rids.length}})}catch(x){}}
