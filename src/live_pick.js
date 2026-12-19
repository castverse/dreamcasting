/* 12/8 짝꿍 픽(231, 233): 홈 덱 배역 카드에 "<짝꿍> 픽" 배지, 말풍선 아래 "왜 이 배우?" "다른 후보 순서",
   덱 앞 배역 6개를 짝꿍이 미리 골라 둠(buddy_prefetch, 하루 20개), 후보 추가 시트 맨 위 "새 후보 5명"(우리 후보 풀에서만, 7일 캐시).
   배지는 얼굴을 가리지 않게 카드 왼쪽 위 번호 자리에만. 결정(표)은 언제나 사람이 함 */
const PK={pf:{},home:null,mo:null,t:null,ck:'',s0:-1,done:false};
/* 1) 덱 카드 배지 + 말풍선 아래 버튼 줄 */
function pkScan(){clearTimeout(PK.t);PK.t=setTimeout(pkScan0,80)}
function pkScan0(){if(!USER||typeof curView!=='function'||curView()!=='deck')return;const arc=document.getElementById('hcArc'),r=typeof curRole==='function'?curRole():null;if(!arc||!r)return;
 /* 12/9 이슈 15: 배지, 가운데 카드, 버튼 줄은 "생각 보기"를 펼친 뒤에만(AH.open) */
 const h=(typeof AH!=='undefined'&&AH.r[r.id])||null,on=h&&!h.mine_cid&&!r.mine&&!r._re&&!(typeof HC!=='undefined'&&HC.voted)&&!!(AH.open&&AH.open[r.id])&&!(AH.wait&&AH.wait[r.id]);/* 12/14 David: 추천받기 분석 문구가 도는 동안에는 배지와 가운데 카드를 바꾸지 않음. 문구가 끝난 뒤 한꺼번에 */
 const cs=typeof hcCands==='function'?hcCands(r):(r.cands||[]);
 /* 12/8 David: 짝꿍 픽 후보를 처음부터 가운데 카드로. 배역을 열 때 한 번만, 유저가 카드를 옮겼거나 고르는 중(대기 표)이면 건드리지 않음 */
 if(typeof HC!=='undefined'){if(PK.ck!==HC.key){PK.ck=HC.key;PK.s0=HC.sel;PK.done=false}
  if(on&&!PK.done&&!HC.confirm){/* 12/14 David: 추천은 유저가 펼쳐야만 보이므로, 보이는 순간 카드를 옮겨 두었더라도 캐스티 픽 카드로 한 번 정렬 */PK.done=true;const pd=typeof pend==='function'&&pend().find(x=>+x.rid===+r.id);const i=cs.findIndex(c=>+c.id===+h.cid);
   if(!pd&&i>=0&&i!==HC.sel){HC.sel=i;PK.s0=i;if(typeof hcUpdate==='function')hcUpdate()}}}
 arc.querySelectorAll('.card[data-hc]').forEach(el=>{const c=cs[+el.dataset.hc],want=on&&c&&+c.id===+h.cid,b=el.querySelector(':scope > .cpk-b');
  if(want&&!b){el.classList.add('cpk-on');el.insertAdjacentHTML('beforeend',`<span class="cpk-b" aria-label="${esc(h.agent)} 픽">${typeof agBadge==='function'?agBadge():''}<b>${esc(h.agent)} 픽</b></span>`)}
  else if(!want&&b){b.remove();el.classList.remove('cpk-on')}});
 const hc=document.querySelector('#deck .hc:not(.hcd)'),bub=hc&&hc.querySelector('.aih[data-k="r"]'),row=hc&&hc.querySelector('.cpk-row');
 if(on&&bub){if(!row||+row.dataset.rid!==+r.id){if(row)row.remove();bub.insertAdjacentHTML('afterend',`<div class="cpk-row" data-rid="${+r.id}"><button class="cpk-q" data-act="aihopen" data-k="r" data-id="${+r.id}">왜 이 배우?</button><button class="cpk-q" data-act="pkorder" data-rid="${+r.id}">다른 후보 순서</button></div>`);try{if(typeof hcFit==='function')hcFit()}catch(e){}}}
 else if(row){row.remove();try{if(typeof hcFit==='function')hcFit()}catch(e){}}
 pkPrefetch();pkOrder()}
function pkWatch(){const d=document.getElementById('deck');if(!d||PK.mo)return;PK.mo=new MutationObserver(ms=>{if(ms.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&!(n.classList&&(n.classList.contains('cpk-b')||n.classList.contains('cpk-row'))))))pkScan()});PK.mo.observe(d,{childList:true,subtree:true})}
setInterval(()=>{if(!PK.mo)pkWatch()},1500);

/* 2) 덱 앞 배역 10개 미리 고르기(12/9 이슈 15 2번, 238: 서버가 5개씩 나눠 동시에). 같은 묶음은 10분에 한 번만 */
async function pkPrefetch(){if(!USER||typeof DECK==='undefined'||!DECK.length)return;if(typeof ahHasAgent==='function'&&!(await ahHasAgent()))return;const ids=[];
 for(let i=DI;i<DECK.length&&ids.length<10;i++){const t=DECK[i];((t&&t.roles)||[]).forEach(r=>{if(ids.length<10&&!r.mine&&!(typeof AH!=='undefined'&&AH.r[r.id])&&(r.cands||[]).length>=2)ids.push(+r.id)})}
 if(!ids.length)return;const k=ids.join(','),now=Date.now();let last=0;try{last=+(localStorage.getItem('dc_pkpf')||0);if(localStorage.getItem('dc_pkpfk')!==k)last=0}catch(e){}
 if(PK.pf[k]||now-last<6e5)return;PK.pf[k]=1;try{localStorage.setItem('dc_pkpf',String(now));localStorage.setItem('dc_pkpfk',k)}catch(e){}
 try{const d=await rpc('buddy_prefetch',{rids:ids});if(d&&+d.need>0){/* 짝꿍이 고르는 중: 잠시 뒤 이 배역들 추천을 다시 받아 옴 */
   [35,70,130].forEach(s=>setTimeout(()=>{if(typeof AH==='undefined')return;ids.forEach(x=>{if(AH.r[x]===null){delete AH.r[x];delete AH.at['r'+x]}});if(typeof ahScan==='function')ahScan();PK.oat=0;pkOrder()},s*1000))}}catch(e){}}
/* 3) 덱 순서(12/9 이슈 15 3번): 지금 보는 작품 다음부터는 짝꿍 픽이 준비된 배역이 있는 작품을 앞으로, 계산 중인 작품은 뒤로(기다리는 화면 없음).
   지금 작품과 작품 안 배역 순서는 그대로(배역 순서를 바꾸면 투표 뒤 서버 목록으로 다시 받을 때 자리가 어긋남). 1분에 한 번만 */
async function pkOrder(){if(!USER||typeof DECK==='undefined'||!DECK.length||typeof AH==='undefined')return;const now=Date.now();if(now-(PK.oat||0)<6e4)return;PK.oat=now;
 if(typeof ahHasAgent==='function'&&!(await ahHasAgent()))return;const up=[];
 for(let i=DI+1;i<DECK.length&&i<=DI+15;i++)((DECK[i]&&DECK[i].roles)||[]).forEach(r=>{if(!r.mine&&up.length<40)up.push(+r.id)});
 if(!up.length)return;try{await ahNeed(up,[])}catch(e){return}
 const ready=t=>((t&&t.roles)||[]).some(r=>!r.mine&&AH.r[r.id]&&!AH.r[r.id].mine_cid);
 const rest=DECK.slice(DI+1),nx=rest.filter(ready).concat(rest.filter(t=>!ready(t)));
 if(nx.some((t,i)=>t!==rest[i])){DECK.splice(DI+1,rest.length,...nx);track('deck_reorder',{m:{ready:rest.filter(ready).length}})}}

/* 3) 다른 후보 순서: 내 AI가 남긴 순서로 수정 시트(228 ahEdit 재사용) */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="pkorder"]');if(!b)return;e.preventDefault();const rid=+b.dataset.rid;b.disabled=true;
 try{const x=await rpc('my_ai_cands',{p_rid:rid});if(!x){toast('이 배역 추천이 아직 없어요');return}PK.home=rid;/* 수정 시트의 ahxpick이 AI 추천 그대로면 승인(accepted)으로 기록하도록 추천함 목록에도 넣어 둠 */
  if(typeof AH!=='undefined'){if(!AH.inbox)AH.inbox={roles:[],markets:[],count:0};AH.inbox.roles=(AH.inbox.roles||[]).filter(y=>+y.rid!==rid).concat([x])}ahEdit(x);track('pick_order',{r:rid})}catch(er){toast(errMsg(er))}finally{b.disabled=false}});
/* 시트에서 고르면 홈 카드도 일반 투표(232 ahOk 덱 처리)와 같게: 알갱이, 투표 수, 되돌리기 줄, 득표 새로 받기, 다음 배역 */
function pkDeckAfter(rid,cid){const t=curTopic(),r=curRole();if(!r||+r.id!==rid||curView()!=='deck')return;const cs=hcCands(r),i=cs.findIndex(c=>+c.id===+cid);
 if(i<0){rpc('vote_deck',{lim:16}).then(f=>{const ft=f&&t&&f.find(x=>x.id===t.id);if(ft)Object.assign(t,{seen:ft.seen,roles:ft.roles});const rr=((t&&t.roles)||[]).find(x=>+x.id===rid),c=rr&&(rr.cands||[]).find(x=>+x.id===+cid);hcAddCast(t,rid,+cid,c?c.name:'')}).catch(()=>nextRole());return}
 HC.sel=i;HC.confirm=false;HC.voted=true;hcUpdate();r.mine=+cid;if(t)t.seen=true;
 try{const c=document.querySelector('#deck .hc .card.on');const bx=c&&c.getBoundingClientRect();if(typeof voteBurst==='function')voteBurst(bx?bx.left+bx.width/2:innerWidth/2,bx?bx.top+bx.height/2:innerHeight/2)}catch(e){}
 const key=HC.key;setTimeout(async()=>{if(HC.key!==key)return;try{castStamp()}catch(e){}try{localStorage.setItem('dialVotes',(+localStorage.getItem('dialVotes')||0)+1)}catch(e){}
  try{if(typeof showUndo==='function')showUndo(r.id,`${r.ch} 역 한 표 반영`)}catch(e){}
  const fresh=await rpc('vote_deck',{lim:16}).catch(()=>null);const ft=fresh&&t&&fresh.find(x=>x.id===t.id);if(ft)Object.assign(t,{seen:ft.seen,roles:ft.roles});if(HC.key===key)nextRole()},1100)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="ahxpick"],[data-act="ahxadd"]');if(!b)return;const rid=+b.dataset.rid;if(!rid||PK.home!==rid)return;
 const t0=Date.now(),tick=()=>{const h=typeof AH!=='undefined'?AH.r[rid]:null;if(h&&h.mine_cid){PK.home=null;pkDeckAfter(rid,+h.mine_cid);return}if(Date.now()-t0<6000)setTimeout(tick,200)};setTimeout(tick,200)},true);

/* 4) 후보 추가 시트 맨 위 "새 후보 5명" */
const _pkOpenHcAdd=openHcAdd;
openHcAdd=function(rid){_pkOpenHcAdd(rid);const sh=document.getElementById('hcAddSheet');if(!sh||!USER)return;const sub=sh.querySelector('.hca-sub');if(!sub)return;
 sub.insertAdjacentHTML('afterend','<div class="cpk-add" aria-live="polite"></div>');pkAddLoad(rid,sh.querySelector('.cpk-add'),false)};
/* 12/9 David: 새 후보 찾는 동안 위트 문구가 1.6초마다 바뀜(live_aihint.js AH_WIT 재사용) */
function pkWit(box){const el=box&&box.querySelector('.cpk-wit');if(!el||typeof ahWit!=='function')return;const nick=(typeof PROF!=='undefined'&&PROF&&PROF.nickname)||'';const L=['배역 설명과 원작 장면을 읽는 중','같은 장르 대표작을 찾아보는 중'].concat(ahWit(nick),ahWit(nick));let i=0;el.textContent=L[0];
 const tick=()=>{if(!el.isConnected)return;i=(i+1)%L.length;el.textContent=L[i];setTimeout(tick,1600)};setTimeout(tick,1600)}
async function pkAddLoad(rid,box,again){if(!box||!box.isConnected)return;let d=null;try{d=await rpc('my_addcands',{p_rid:rid})}catch(e){box.remove();return}
 if(!d||!d.agent){if(d&&d.paused){box.remove();return}box.innerHTML=`<p class="cpk-none">AI 짝꿍이 있으면 이 배역에 어울리는 새 후보 5명을 골라 와요 <button class="cpk-lk" data-act="budmake">짝꿍 만들기</button></p>`;return}
 const A=d.agent;if(d.items==null&&!again){box.innerHTML=`<p class="cpk-wait">${typeof agAv==='function'?agAv(A.avatar,28):''}<span><b>${esc(jj(A.name,'이','가'))}</b> 새 후보를 찾는 중이에요<small class="cpk-wit"></small></span></p>`;pkWit(box);
  try{const {data}=await sb.auth.getSession();const tk=data&&data.session&&data.session.access_token;if(!tk){box.remove();return}
   const r=await fetch(SB_URL+'/functions/v1/buddy',{method:'POST',headers:{'Content-Type':'application/json',apikey:ANON,Authorization:'Bearer '+tk},body:JSON.stringify({addcands:{rid}})});await r.json().catch(()=>null)}catch(e){}
  return pkAddLoad(rid,box,true)}
 const L=(d.items||[]).slice(0,5);if(!L.length){box.remove();return}
 const card=x=>{const u=typeof hcImg==='function'?hcImg(x.name):'';return `<div class="cpk-c" data-nm="${esc(x.name)}"><span class="ph"${u?` style="background-image:url('${u.replace(/'/g,'%27')}')"`:''}></span><b>${esc(dnS(x.name))}</b>${x.fact?`<em class="cpk-f">${esc(x.fact)}</em>`:''}${x.why?`<small>${esc(x.why)}</small>`:''}<button class="cpk-go" data-act="pkadd" data-rid="${+rid}" data-pid="${+x.pid}" data-nm="${esc(x.name)}">후보로 올리고 한 표</button></div>`};
 box.innerHTML=`<p class="cpk-h">${typeof agBadge==='function'?agBadge():''}<b>${esc(jj(A.name,'이','가'))} 찾은 새 후보</b></p><div class="cpk-g">${L.map(card).join('')}</div><p class="cpk-or">직접 찾기</p>`;
 track('addcands_view',{r:rid,m:{n:L.length}});
 if(typeof loadNames==='function'){await loadNames(L.map(x=>x.name)).catch(()=>{});if(!box.isConnected)return;box.querySelectorAll('.cpk-c').forEach(el=>{const u=hcImg(el.dataset.nm),ph=el.querySelector('.ph'),nb=el.querySelector(':scope > b');if(nb)nb.textContent=dnS(el.dataset.nm);if(u&&ph&&!ph.style.backgroundImage)ph.style.backgroundImage=`url('${u.replace(/'/g,'%27')}')`});if(typeof pfScan==='function')pfScan(box,true)}}
document.addEventListener('click',async e=>{const g=e.target.closest('[data-act="pkadd"]');if(!g)return;e.preventDefault();const sh=$('#hcAddSheet'),t=curTopic(),r=curRole(),rid=+g.dataset.rid,pid=+g.dataset.pid,nm=g.dataset.nm;
 if(!USER||!PROF){let ok=false;if(typeof GA_ON!=='undefined'&&GA_ON&&typeof gaEnsure==='function'){g.disabled=true;try{ok=await gaEnsure('cand_add')}catch(x){ok=false}g.disabled=false}
  if(!ok||!USER||!PROF){if(sh)sh.remove();openLoginSheet();return}}
 g.disabled=true;try{const cid=await rpc('add_candidate',{rid,nm,pitch:null,pid});track('cand_add',{t:t&&t.id,r:rid,c:cid,m:{from:'buddy'}});toast(`${dnS(nm)} 후보를 올리고 한 표 넣었어요`);if(r&&r.id===rid&&!r.mine)r.mine=cid;
  if(sh){sh.classList.remove('on');setTimeout(()=>sh.remove(),250)}
  const [fresh]=await Promise.all([rpc('vote_deck',{lim:16}).catch(()=>null),(typeof loadNames==='function'?loadNames([nm]).catch(()=>{}):null)]);
  const ft=fresh&&t&&fresh.find(x=>x.id===t.id);if(ft)Object.assign(t,{seen:ft.seen,roles:ft.roles});hcAddCast(t,rid,cid,nm)}catch(err){g.disabled=false;toast(errMsg(err))}});
