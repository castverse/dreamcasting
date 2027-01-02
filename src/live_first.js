/* ===== 12/18 David: 첫 세션 동선 (368, 프로젝트 문서 first-session-flow-2026-12-18.md, 시안 "캐스트버스 최애 고르기 화면 시안" B안, R3) =====
   1) 처음 온 게스트(공유 주소 아님)의 시작 화면은 "누구부터 캐스팅해 볼까요?": 배우 2, 작품 2, 배역 2 사진 카드(pick3_suggest)와 돋보기 검색, "아무거나"(화제 순 덱)
   2) 카드를 누르면 first_deck(입구 종류, 키)로 경로 판 + 탐색 판 2개(4번째, 7번째) 덱. 판마다 후보 4명은 서버가 축을 돌아가며 양 끝 둘씩 고른 대비 묶음
   3) 위 진행 막대 "리포트까지 N / 6"(이 기기의 배역 표 dc_vlog). 6표가 모이면 팝업 없이 바로 분석 연출과 리포트(live_dna9.js DNA9_N)
   4) 리포트 끝은 "이제 어디로 갈까요?" 네 갈래(결이 가장 맞는 배우 페이지, 가장 많이 고른 작품, 내 유형의 배역 지도, 내 취향 덱 계속), 도착 뒤 저장 권유 한 번(gaAsk)
   5) 프로필(여섯 축 평균과 근거 수, 입구 종류)은 first_prof_put으로 방문 번호마다 저장(데이터 세트 mart.first_profile)
   되돌리기 FIRST_ON=false */
const FIRST_ON=true,FST_N=6;
const FST={post:{},on:false,kind:'',key:'',name:'',rec:{},q:'',res:null,busy:false,done:[]};
/* 12/21: 아직 한 표도 없고 잠긴 기기(고르다 새로고침한 사람)는 안 본 것으로 쳐서 최애 고르기를 다시 엶 */
function fstSeen(){try{return !!localStorage.getItem('dc_first_seen')&&!(typeof opLocked==='function'&&opLocked()&&!fstVotes())}catch(e){return true}}
function fstVotes(){try{return (typeof dn9Log==='function'?dn9Log():[]).length}catch(e){return 0}}
function fstEl(){let ov=document.getElementById('fstov');if(!ov){ov=document.createElement('div');ov.id='fstov';ov.className='fs-ov fst-ov no-xl';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','누구부터 캐스팅해 볼까요');document.body.appendChild(ov)}document.documentElement.classList.add('fs-lock');return ov}
function fstClose(){const ov=document.getElementById('fstov');if(ov)ov.remove();document.documentElement.classList.remove('fs-lock')}
const fstBg=u=>u?` style="background-image:url('${esc(u)}')"`:'';
function fstBar(n){const v=Math.min(n,FST_N);return `<div class="fst-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${FST_N}" aria-valuenow="${v}" aria-label="내 취향 분석까지 ${v} / ${FST_N}"><span><i style="width:${Math.max(4,v/FST_N*100)}%"></i></span><b>내 취향 분석까지 ${v} / ${FST_N}</b></div>`}
/* 12/21: 서버가 바빠 빈 값이 오면 두 번 더 받음(예전엔 배우 칸이 빈 채로 굳었음) */
async function fstRec(kind){if(FST.rec[kind]&&FST.rec[kind].length)return FST.rec[kind];let L=[];
 for(let i=0;i<3;i++){L=await fstRec1(kind);if(L.length)break;if(i<2)await new Promise(r=>setTimeout(r,i?1800:700))}
 FST.rec[kind]=L;return L}
/* 배역 카드 사진은 그 배역의 원작 배우(12/21: 판 포스터를 쓰면 김신 역에 김고은이 나왔음). 사진이 없으면 포스터 */
async function fstOrig(L){await Promise.race([fstOrig1(L),new Promise(r=>setTimeout(r,2500))]);const T=L.map(x=>({...x}));return [...T.filter(x=>x.op),...T.filter(x=>!x.op)]}
async function fstOrig1(L){try{const {data}=await sb.from('roles').select('id,orig').in('id',L.map(x=>+x.rid));const O={};(data||[]).forEach(r=>{if(r.orig)O[r.id]=r.orig});L.forEach(x=>{if(O[x.rid])x.on=O[x.rid]});
 /* 12/23 배역 사진은 작품 속 모습(role_pic). 없는 배역은 판 포스터 그대로 두고 뒤로 */const RP=await rpc('role_pics',{p_rids:L.map(x=>+x.rid)}).catch(()=>null);if(RP){L.forEach(x=>{const r=RP[x.rid];if(r){x.img=rolePic({rp:r});x.op=1}});return}
 await loadNames(Object.values(O));L.forEach(x=>{const o=O[x.rid],u=o&&c2Ph(o);if(o)x.on=o;if(u){x.img=u;x.op=1}})}catch(e){}}
/* 12/28 David: 첫 방문의 배역은 널리 알려진 최신 작품의 배역만(490 first_roles, 알려진 후보 넷이 함께 옴). 스위치가 꺼져 있으면 예전 방식 */
async function fstRoles(){try{const L=await rpc('first_roles',{p_lim:12});return L&&L.length>1?L:null}catch(e){return null}}
async function fstRec1(kind){let L=[];try{L=(kind==='actor'?await rpc('first_actors',{p_lim:8}):kind==='work'&&await ezWorks()||kind==='role'&&await fstRoles()||await rpc('pick3_suggest',{p_kind:kind,p_lim:12}))||[]}catch(e){}
 if(kind==='actor'){try{await loadNames(L.map(x=>x.name))}catch(e){}L=L.filter(x=>x.img||IMG['p:'+x.name])}
 if(kind==='work')L=L.filter(x=>x.tid);if(kind==='role')L=await fstOrig(L[0]&&L[0].cands?L:await ezRoles(L.filter(x=>x.rid&&x.tid)));
 return kind==='role'?L:L.slice(0,2)}
/* 화면에 놓을 두 장: 배역은 위 작품 칸과 같은 판, 위 배우 칸과 같은 사람이 겹치지 않게(12/21). 겹치지 않는 것이 모자라면 그대로 채움 */
function fstShow(k){const L=FST.rec[k];if(k!=='role'||!L)return L;if(L._s)return L._s;/* 한 번 놓은 두 장은 바꾸지 않음 */const W=FST.rec.work||[],A=FST.rec.actor||[];if((!FST.rec.work||!FST.rec.actor)&&Date.now()-(FST.t0||0)<4000)return null;
 const t=new Set(W.map(x=>x.tid)),n=new Set(A.map(x=>x.name)),ok=x=>!t.has(x.tid)&&!n.has(x.on);return L._s=[...L.filter(ok),...L.filter(x=>!ok(x))].slice(0,2)}
function fstCard(kind,x){let img='',nm='',sub='',d='';
 if(kind==='actor'){img=x.img||IMG['p:'+x.name]||'';nm=typeof dnS==='function'?dnS(x.name):x.name;sub=x.chip||'';d=`data-act="fst-pick" data-k="a" data-key="${+x.pid}" data-n="${esc(x.name)}"`}
 else if(kind==='work'){img=x.img||'';nm=x.title;sub=x.chip||'';d=`data-act="fst-pick" data-k="w" data-key="${esc(x.tid||'')}" data-n="${esc(x.title)}"`}
 else{img=x.img||'';nm=(typeof chS==='function'?chS(x.ch):x.ch)+' 역';sub='《'+x.title+'》';d=`data-act="fst-pick" data-k="r" data-key="${esc(x.rt||'')}" data-rid="${+x.rid}" data-tid="${esc(x.tid||'')}" data-n="${esc(nm)}"`}
 return `<button class="fst-c${kind==='work'?' fst-w':''}" ${d} aria-label="${esc(typeof hcRo==='function'?hcRo(nm):nm)} 시작"><span class="fst-ph"${fstBg(img)}></span><span class="fst-bd"><b${nm.length>9?' class="fst-lg"':''}>${esc(nm)}</b>${sub?`<small class="${esc(x.cc||'')}">${esc(sub)}</small>`:''}</span></button>`}
function fstPaint(){const ov=fstEl();const row=(k,lab)=>{const L=fstShow(k);if(L&&!L.length)return '';return `<div class="fst-row"><span class="fst-lb">${lab}</span><div class="fst-g">${L?L.map(x=>fstCard(k,x)).join(''):'<span class="fst-wait"></span><span class="fst-wait"></span>'}</div></div>`};
 ov.innerHTML=`<div class="fs-in fst-in">${fstBar(fstVotes())}
 <div class="fst-h"><h1>누구부터 캐스팅해 볼까요?</h1></div><p class="fst-what">드라마와 영화를 내 마음대로 다시 캐스팅하고, 다른 팬들은 누구를 골랐는지 보는 곳이에요</p>
 ${row('actor','배우')+row('work','작품')+row('role','배역')}
 <div class="fb-ft"><button class="fst-any" data-act="fst-any">아무거나 보여 주세요 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>${fbMag('fst-search','배우, 작품, 배역 찾기')}</div></div>`}
/* 12/28 David: 첫 화면인데 "리포트까지 6 / 6"으로 꽉 차 있었음. 로그인해서 고르다 로그아웃한 브라우저에는 그 계정의 표 기록(dc_vlog)이 남아, 새 게스트가 한 표만 내도 남의 표로 리포트가 나왔음.
   이 화면을 처음 열 때는 이 기기의 게스트 표(pend)만 셈. 그 표만으로 여섯 개가 넘어도 0부터. 계정의 표는 서버에 있음 */
function fstFresh(){try{if(localStorage.getItem('dc_first_seen')||typeof USER!=='undefined'&&USER&&!USER.is_anonymous)return;const g=new Set(pend().map(x=>+x.rid)),L=dn9Log().filter(x=>g.has(+x.r));localStorage.setItem('dc_vlog',JSON.stringify(L.length<FST_N?L:[]))}catch(e){}}
async function fstOpen(){if(!FIRST_ON||document.getElementById('gate'))return false;fstFresh();try{localStorage.setItem('dc_first_seen','1')}catch(e){}FST.t0=Date.now();fstPaint();track('fst_open',{});
 /* 12/21: 칸마다 받는 대로 그림(한 칸이 늦어도 나머지는 바로). 이미 골라서 덱을 받는 중이면 건드리지 않음 */
 const again=()=>{if(document.getElementById('fstov')&&!FST.busy)fstPaint()};
 setTimeout(again,4100);/* 배우나 작품 칸이 늦어도 배역 칸은 4초 뒤 그림 */
 await Promise.all(['actor','work','role'].map(k=>fstRec(k).then(again)))}
/* 찾기: 공통 부품(live_fbar.js). 배우, 작품, 배역 중 무엇을 적어도 세 묶음을 함께 보여 줌 */
function fstSearch(){fbOpen({k:'first',t:'누구부터 캐스팅해 볼까요?',ph:'배우, 작품, 배역 이름',hint:'<p class="fb-e">좋아하는 배우나 작품, 배역 이름을 적으면 바로 찾아 드려요</p>',run:async q=>{
 const no=()=>null,[A,w,r,d]=await Promise.all([fbFind(q,'a').catch(no),rpc('pick3_work_search',{q}).catch(no),rpc('pick3_role_search',{q}).catch(no),rpc('arc_find',{q}).catch(no)]);if(!A&&!w&&!r)throw 0;
 /* 12/22: 검색 결과 배역도 첫 화면처럼 원작 배우 사진으로(판 포스터면 세 배역이 같은 얼굴) */
 const R0=(r||[]).filter(x=>x.rid&&x.tid).slice(0,6),R1=R0.length?await fstOrig(R0):[],R=R0.map(x=>R1.find(y=>y.rid===x.rid)||x),W=(w||[]).filter(x=>x.tid).slice(0,6),P=(A||[]).filter(x=>x.img).slice(0,6);
 /* 12/23: 지금 투표가 없는 작품도 보여 주고, 누르면 가장 비슷한 판으로 시작(원피스, 젤다를 적으면 아무것도 안 나왔음). 우리 목록에 없으면 TMDB에서 */
 let N=(w||[]).filter(x=>!x.tid);if(!N.length&&!W.length&&!P.some(x=>fbN(x.n+dispName(x.n)).includes(fbN(q)))&&q.length>1)N=await fstTmdb(q);
 for(const x of N.slice()){const t=(TOPICS||[]).find(t=>fstLive(t)&&fbN(t.title)===fbN(x.title));if(t&&!W.some(y=>y.tid===t.id)){W.push({...x,tid:t.id});N.splice(N.indexOf(x),1)}}N=N.slice(0,6);
 /* 투표가 없는 배역(화산귀환 청명)도 결을 알면 같은 결의 배역으로 시작 */
 for(const x of (d&&d.roles)||[]){if(R.length>=6)break;if(x.rt&&!R.some(y=>chS(y.ch)===chS(x.ch)&&y.title===x.t))R.push({rt:x.rt,ch:x.ch,title:x.t,img:x.img||'',op:1,near:1})}
 track('fst_search',{m:{n:P.length+W.length+R.length,near:N.length}});
 const sec=(t,h)=>h?`<section class="fb-s"><h3>${t}</h3>${h}</section>`:'',at=(k,key,n,x)=>`data-act="fst-pick" data-k="${k}" data-key="${esc(key||'')}" data-n="${esc(n)}" ${x||''}`;
 return sec('배우',fbGrid(P,x=>fbCard(x,at('a',x.id,x.n))))+sec('배역',fbGrid(R,x=>{const n=x.near?`${x.title} ${chS(x.ch)}`:chS(x.ch)+' 역';return fbCard({n,img:x.img,sub:x.near?'같은 결로 시작':`《${x.title}》`},at('r',x.rt,n,x.rid?`data-rid="${+x.rid}" data-tid="${esc(x.tid)}"`:''),x.op?2:1)}))+sec('작품',fbGrid(W,x=>fbCard({n:x.title,img:arcPo(x.img),sub:x.chip},at('w',x.tid,x.title),1)))+sec('지금은 투표가 없는 작품',N.length?''+fbGrid(N,x=>fbCard({n:x.title,img:arcPo(x.img),sub:'비슷한 판으로 시작'},at('n',x.key,x.title),1)):'')}})}
const fstLive=t=>!t.closed_at&&(!t.opens_at||Date.parse(t.opens_at)<=Date.now())&&(!t.closes_at||Date.parse(t.closes_at)>Date.now());
async function fstTmdb(q){try{const r=await fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q})}),L=await r.json();return (Array.isArray(L)?L:[]).filter(x=>x.poster&&x.id).slice(0,6).map(x=>({key:(x.m==='movie'?'movie':'tv')+':'+x.id,title:x.title,img:x.poster}))}catch(e){return []}}
/* 투표가 없는 작품: 장르가 가장 가까운 열린 판(work_near), 없으면 화제 판. 고른 작품은 내 최애에 넣지 않음(최애 작품은 열린 판만) */
async function fstNear(b){if(FST.busy)return;const n=b.dataset.n||'';let t=null;try{t=await rpc('work_near',{p_key:b.dataset.key})}catch(e){}track('fst_near',{m:{key:b.dataset.key,t:t||''}});
 toast(`《${n}》${jj(n,'은','는').slice(n.length)} 아직 투표가 없어요. ${t?'비슷한 판':'요즘 화제 판'}부터 보여 드릴게요`);return fstGo(t?{k:'w',key:t,n:((TOPICS||[]).find(x=>x.id===t)||{}).title||n,near:1}:{k:'h'})}
/* 덱 만들기: first_deck 줄마다 그 판을 받아 배역 하나와 후보 4명만 남김 */
async function fstDeck(kind,key,first){const done=(typeof dn9Log==='function'?dn9Log().map(x=>+x.r):[]).concat(FST.done);FST.d0=done.length;
 let rows=[];FST.err=false;
 /* 12/21: 서버가 한 번 실패하면 잠깐 뒤 한 번 더(실패를 "맞는 판 없음"으로 읽지 않게) */
 for(let i=0;i<2;i++){try{rows=await (kind==='m'?/* 12/30 작품 두 편 + 배우 두 명(live_f64.js, 497). key는 '작품,작품|배우,배우' */rpc('first_pick4',{p_w:(String(key).split('|')[0]||'').split(',').filter(Boolean),p_a:(String(key).split('|')[1]||'').split(',').filter(Boolean).map(Number),p_done:done,p_lim:8}):rpc('first_deck',{p_kind:kind,p_key:key?String(key):null,p_done:done,p_prof:null,p_lim:8}))||[];FST.err=false;break}catch(e){rows=[];FST.err=true;if(!i)await new Promise(r=>setTimeout(r,700))}}
 FST.na=rows.filter(y=>y.why==='a').length;/* 고른 배우가 후보인 판 수(안내 문구용) */
 if(first&&first.rid)rows=[{tid:first.tid,rid:first.rid,why:'p',cands:first.cands||null}].concat(rows.filter(x=>+x.rid!==+first.rid));
 /* 12/21: 처음에 받아 둔 덱(24판)에 있는 판은 다시 받지 않음(판마다 vote_deck을 한 번씩 더 불러 가장 무거웠음). 10분 넘게 지났으면 새로 */
 let have=new Map();if(!USER&&Date.now()-FQ_T0<6e5&&window.__deckRaw){const g=await Promise.race([window.__deckRaw,new Promise(r=>setTimeout(r,2500))]);have=new Map((g||[]).map(t=>[t.id,t]))}
 const L=await Promise.all(rows.map(x=>(have.get(x.tid)||{roles:[]}).roles.some(r=>+r.id===+x.rid)?JSON.parse(JSON.stringify(have.get(x.tid)))/* 평소 덱과 같은 객체를 나눠 쓰지 않게 복사 */:rpc('vote_deck',{lim:1,want:x.tid}).then(d=>(d||[]).find(t=>t.id===x.tid)).catch(()=>null)));
 const deck=L.map((t,i)=>{const x=rows[i];if(!t)return null;const rr=(t.roles||[]).filter(r=>+r.id===+x.rid&&!r.mine).map(r=>{if(!x.cands||!x.cands.length)return r;
   const by=new Map((r.cands||[]).map(c=>[+c.id,c]));const C=x.cands.map(id=>by.get(+id)).filter(Boolean);return C.length>=2?Object.assign({},r,{cands:C,_fst:1}):r});
  if(!rr.length)return null;if(!t.poster&&!t.vposter&&typeof c2GenPoster==='function'){const tt=(TOPICS||[]).find(y=>y.id===t.id)||t;t.vposter=t.poster=c2GenPoster(tt)}
  return Object.assign({},t,{roles:rr,_fs:1,_fst:x.why,_ax:x.ax,_rid:+x.rid,_cid:x.why==='a'&&x.cands&&x.cands.length?+x.cands[0]:null})}).filter(Boolean);
 if(rows.length&&!deck.length)FST.err=true;/* 판 줄은 왔는데 카드가 비면 맞는 판이 없는 게 아니라 받기 실패 */
 FST.done=FST.done.concat(deck.map(t=>t._rid));deck.forEach(t=>{const u=t.vposter||t.poster;if(u&&typeof u==='string')FST.post[t.id]=u});
 try{const ns=[...new Set(deck.flatMap(t=>t.roles.flatMap(r=>[...(r.orig?[r.orig]:[]),...(r.cands||[]).map(c=>c.name)])))];/* loadNames는 한 번에 38명까지 */for(let i=0;i<ns.length;i+=38){const w=loadNames(ns.slice(i,i+38));if(!i)await w;else w.catch(()=>{})}}catch(e){}
 /* 덱에 나올 사진의 얼굴 위치를 한 번에(카드마다 따로 묻지 않게) */
 try{deck.forEach(t=>{[t.vposter,t.poster].forEach(u=>{const p=pfPath(u);if(p)pfAsk(p)});t.roles.forEach(r=>[r.orig,...(r.cands||[]).map(c=>c.name)].forEach(n=>{if(!n)return;[hcImg(n),IMG['p:'+n]].forEach(u=>{const p=pfPath(u);if(p)pfAsk(p)})}))})}catch(e){}
 return deck}
/* 12/21: 고른 길을 기기에 남겨(dc_fst) 새로고침해도 같은 길로 이어 감. k는 a 배우, w 작품, r 배역, h 아무거나 */
function fstSaved(){try{const o=JSON.parse(localStorage.getItem('dc_fst')||'null');return o&&/^[awrhm]$/.test(o.k)?o:null}catch(e){return null}}
function fstStart(b){const d=b.dataset;return fstGo({k:d.k,key:d.key,n:d.n||'',rid:d.rid,tid:d.tid})}
async function fstGo(o,again,keep){if(FST.busy)return;FST.busy=true;const k=o.k,key=o.key||'',nm=o.n||'';
 FST.kind=k;FST.key=key;FST.name=nm;/* keep: 서버 오류로 잠깐 화제 판을 보일 때는 원래 고른 길을 지우지 않음 */
 try{if(!keep)localStorage.setItem('dc_fst',JSON.stringify({k,key,n:nm,rid:o.rid,tid:o.tid,near:o.near}))}catch(e){}
 track(again?'fst_resume':k==='h'?'fst_any':'fst_pick',{m:{k,key:String(key).slice(0,20)}});
 const ov=fstEl();ov.innerHTML=`<div class="fs-in fs-c"><div class="fs-load"><p>${k==='m'?'고른 작품과 배우에 맞는 배역':k==='h'?'요즘 화제 판':esc(nm)+(k==='a'?'의 자리':k==='w'?'의 빈자리':' 같은 결 배역')}${/[hm]/.test(k)?'을':'를'} 고르는 중이에요</p></div></div>`;if(typeof f64Load==='function')f64Load();
 try{if(!again&&k==='a'&&typeof favAdd==='function')favAdd('a',+key,nm);if(!again&&!o.near&&k==='w'&&typeof favAdd==='function')favAdd('w',key,nm)}catch(e){}
 const got=k==='r'&&dn9Log().some(x=>+x.r===+o.rid);let deck=[];try{deck=await fstDeck(k,key,k==='r'&&!got&&o.rid?{rid:+o.rid,tid:o.tid,cands:o.cands||((FST.rec.role||[]).find(x=>+x.rid===+o.rid)||{}).cands}:null)}catch(e){deck=[]}FST.busy=false;
 if(!deck.length){if(k!=='h'){toast(FST.err?'연결이 불안정해요. 요즘 화제 작품부터 보여 드릴게요':'지금 열린 투표에서 딱 맞는 자리를 찾지 못했어요. 화제 작품으로 시작할게요');fstGo({k:'h'},true,FST.err);return}
  /* 화제 판도 못 받으면 평소 덱으로. 진행 막대와 6표 세기는 그대로 */
  FST.on=true;fstClose();document.body.classList.add('fst-play');fqNow('names');fstHud();fsToDeck();return}
 if(!FS.on)FS.keep={deck:DECK,di:DI,dr:DR};FS.on=true;FS.seed=false;FS.pid=k==='a'?+key:0;FS.name=k==='a'?nm:'';FS.n=deck.length;
 DECK=deck;DI=0;DR=0;if(typeof HC!=='undefined'){HC.key='';HC.voted=false;HC.confirm=false}FST.on=true;
 try{if(k==='a'&&typeof ancSet==='function')ancSet('a',+key,nm);else if(k==='w'&&!o.near&&typeof ancSet==='function')ancSet('w',key,nm)}catch(e){}
 fstClose();document.body.classList.add('fs-play','fst-play');fstHud();fsToDeck();setTimeout(()=>{try{if(DECKV)renderDeck()}catch(e){}},60)}
/* 12/21: "아무거나"도 같은 6표 길로(first_deck h = 화제 순, 후보 4명 대비). 예전엔 화제 판 덮개(#hotov)를 열었는데 첫 리포트 잠금(op-lock)이 그 안 버튼을 모두 막아 갇혔음 */
function fstAny(){return fstGo({k:'h'})}
/* 위 진행 막대: 첫 세션 덱에서만 */
function fstHud(){let h=document.getElementById('fstHud');const n=fstVotes();
 if(!FST.on||(n>=FST_N&&!document.getElementById('dna'))){if(h&&!FST.on)h.remove()}
 if(!FST.on){document.body.classList.remove('fst-play');return}
 if(!h){h=document.createElement('div');h.id='fstHud';document.body.appendChild(h)}const html=fstBar(n);if(h.dataset.h!==html){h.dataset.h=html;h.innerHTML=html}}
setInterval(()=>{if(!document.hidden&&FST.on)fstHud()},800);
/* 덱을 다 돌았는데 6표가 안 되면 더 받아 이어 감 */
(function(){if(typeof fsDone!=='function')return;const fd=fsDone;fsDone=function(box){if(FST.on&&fstVotes()<FST_N&&!FST.more){FST.more=true;
  box.innerHTML='<div class="fs-load"><p>다음 판을 고르는 중이에요</p></div>';
  fstDeck(FST.kind==='h'?'h':FST.kind,FST.key,null).then(d=>{FST.more=false;if(!d.length){if(typeof opLocked==='function'&&opLocked())fstMore(box);else fd.call(this,box);return}DECK=d;DI=0;DR=0;FS.n=d.length;renderDeck()});return}
 return fd.apply(this,arguments)}})();
/* 12/21: 첫 리포트 전에 덱이 끝났는데 더 못 받으면, 잠긴 버튼뿐인 끝 화면 대신 다시 받기 하나 */
function fstMore(box){box.innerHTML='<div class="dk-empty"><p>다음 판을 불러오지 못했어요</p><button class="ds-btn" data-act="fst-more">다시 불러오기</button></div>'}
(function(){if(typeof deckEnd!=='function')return;const de=deckEnd;deckEnd=function(box){if(typeof opLocked==='function'&&opLocked()&&fstVotes()<FST_N){fstMore(box);return}return de.apply(this,arguments)}})();
(function(){if(typeof fsEnd!=='function')return;const fe=fsEnd;fsEnd=function(){FST.on=false;fstHud();return fe.apply(this,arguments)}})();
/* 시작 화면: 처음 온 게스트는 화제 판 대신 최애 고르기 */
(function(){if(!FIRST_ON||typeof fsOpen!=='function')return;const F=fsOpen;fsOpen=function(step){const s=step||'home';
 /* 12/21: 입구(#gate) 뒤에서 미리 열면 "이미 봤음"으로 남아 새로고침 뒤 건너뛰었음. 입구를 지난 뒤(gatePass)에만 */
 if(s==='home'&&(document.getElementById('fstov')||document.getElementById('gate')))return;
 if(s==='home'&&!(typeof USER!=='undefined'&&USER)&&!fstSeen()){fstOpen();return}
 return F.apply(this,arguments)}})();
/* 화제 판이 따로 불려도 최애 고르기 화면이 떠 있으면 열지 않음 */
/* 12/21: 입구 뒤에서는 자동 시작 화면(openOnb)도 열지 않음. 기기에 본 기록(dc_fs_seen, dc_onb_ss)이 남지 않게 맨 바깥에서 막음 */
(function(){if(!FIRST_ON||typeof openOnb!=='function')return;const O=openOnb;openOnb=function(){if(document.getElementById('gate')&&!(typeof USER!=='undefined'&&USER))return;return O.apply(this,arguments)}})();
(function(){if(!FIRST_ON||typeof hotOpen!=='function')return;const H=hotOpen;hotOpen=function(){if(document.getElementById('fstov'))return;return H.apply(this,arguments)}})();
/* ---- 리포트 끝: 이제 어디로 갈까요 ---- */
function fstBest(){const R=typeof DNA!=='undefined'&&DNA.res,d=typeof DNA!=='undefined'&&DNA.d;if(!R||!d)return {};
 let best=null,bd=1e9;const cnt={},tc={};
 (d.roles||[]).forEach((r,i)=>{const n=DNA.pick['r'+i];if(!n)return;cnt[n]=(cnt[n]||0)+1;tc[r.tid]=tc[r.tid]||{n:0,title:r.title,tid:r.tid};tc[r.tid].n++;
  const c=(r.cands||[]).find(x=>x.name===n);if(!c||!c.ft)return;let s=0;for(let k=0;k<4;k++)s+=Math.pow((+c.ft[k]||0)-(+(R.pf||R.v)[k]||0),2);s-=cnt[n]*0.3;if(s<bd){bd=s;best=n}});
 if(!best){best=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]||''}
 const hit=(d.roles||[]).filter((r,i)=>{const c=(r.cands||[]).find(x=>x.name===DNA.pick['r'+i]),me=(r.cands||[]).find(x=>x.name===best);if(!c||!c.ft||!me||!me.ft)return DNA.pick['r'+i]===best;let s=0;for(let k=0;k<4;k++)s+=Math.sign(+c.ft[k]||0)===Math.sign(+me.ft[k]||0)?1:0;return s>=3}).length;
 /* 모두 한 번씩이면 이 기기에서 가장 먼저 고른 판(votes_dna는 고른 순서를 지키지 않음, 12/21) */let w=Object.values(tc).sort((a,b)=>b.n-a.n)[0]||null;
 if(w&&w.n<2){const V=typeof dn9Log==='function'?dn9Log():[];for(const v of V){const r=(d.roles||[]).find(x=>+x.rid===+v.r);if(r&&tc[r.tid]){w=tc[r.tid];break}}}return {actor:best,hit,n:(d.roles||[]).length,work:w,code:R.code}}
function fstAnchor(){const ov=fstEl();const B=fstBest();const rep=(typeof RTREP!=='undefined'&&RTREP[B.code])||[];const nm=B.actor?(typeof dnS==='function'?dnS(B.actor):B.actor):'';
 const wImg=B.work?(FST.post[B.work.tid]||((TOPICS||[]).find(t=>t.id===B.work.tid)||{}).poster||''):'';
 ov.innerHTML=`<div class="fs-in fst-in fst-anc"><small class="fst-k">리포트를 다 봤어요</small><h1>이제 어디로 갈까요?</h1><p class="fs-sub">한 곳을 정해 두면 다음에도 거기서 시작해요</p>
 ${nm?`<button class="fst-a" data-act="fst-go" data-k="a" data-v="${esc(B.actor)}"><span class="fst-aph"${fstBg(IMG['p:'+B.actor]||'')}></span><span class="fst-at"><small>결이 가장 맞는 배우</small><b>${esc(nm)}</b><em>${B.hit>=2?`고른 ${B.n}표 중 ${B.hit}표가 이 배우의 연기 결과 같았어요`:'내가 고른 배우 중 내 캐스팅 결과 가장 가까운 배우예요'}</em><i>배우 페이지로 ›</i></span></button>`:''}
 ${B.work?`<button class="fst-a" data-act="fst-go" data-k="w" data-v="${esc(B.work.tid)}"><span class="fst-aph po"${fstBg(wImg||'')}></span><span class="fst-at"><small>가장 많이 고른 작품</small><b>《${esc(B.work.title)}》</b><em>${B.work.n}개 배역을 골랐어요</em><i>작품으로 ›</i></span></button>`:''}
 ${B.code?`<button class="fst-a fst-rt" data-act="fst-go" data-k="r" data-v="${esc(B.code)}"><span class="fst-code">${esc(B.code)}</span><span class="fst-at"><small>내 유형의 배역들</small><b>배역 지도에서 보기</b>${rep.length?`<em>${esc(rep[1]||'')}${rep[1]?' 같은 결':''}</em>`:''}</span></button>`:''}
 <button class="fst-cont" data-act="fst-go" data-k="d"><span><b>내 취향 덱 계속</b><small>고를수록 명함이 정확해져요</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>`;
 track('fst_anchor_view',{m:{a:!!nm,w:!!B.work,r:!!B.code}})}
function fstProfPut(){try{const R=typeof DNA!=='undefined'&&DNA.res;if(!R)return;const sid=typeof SID!=='undefined'?SID:(localStorage.getItem('dcSid')||'');
 const m=[...R.v.map(x=>Math.round(x*100)/100),Math.round((R.orig||0)*100)/100,Math.round((R.star||0)*100)/100],nn=[...(R.an||[0,0,0,0]),R.on||0,R.sn||0];
 rpc('first_prof_put',{p_sid:sid,p_entry:FST.kind||'h',p_prof:{m,nn,code:R.code,...(R.rel?{sc:2}:{})},p_n:fstVotes()}).catch(()=>{})}catch(e){}}
if(FIRST_ON){
 /* 리포트 마지막 버튼: 캐스팅 계속하기 대신 이제 어디로 갈까요 */
 new MutationObserver(()=>{if(typeof DNA==='undefined'||DNA.mode!=='votes')return;const b=document.querySelector('#dna .dn-fnx');if(b&&b.dataset.act!=='fst-anchor'){b.dataset.act='fst-anchor';b.textContent='이제 어디로 갈까요 ›'}}).observe(document.documentElement,{childList:true,subtree:true});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="fst-"]');if(!b||['fst-br','fst-brx','fst-send','fst-img'].includes(b.dataset.act))return;const a=b.dataset.act;e.preventDefault();e.stopImmediatePropagation();
 if(a==='fst-search'){fstSearch();return}
 if(a==='fst-pick'){if(b.dataset.k==='n')fstNear(b);else fstStart(b);return}
 if(a==='fst-any'){fstAny();return}
 if(a==='fst-more'){FST.done=[];fstGo(fstSaved()||{k:'h'},true);return}
 if(a==='fst-anchor'){if(b.classList.contains('dns-sk'))track('onb_fit',{m:{a:'skip'}});fstProfPut();const o=document.getElementById('dna');if(o)o.remove();document.documentElement.classList.remove('dn-on');FS.on&&fsEnd(false);FST.on=false;fstHud();/* 새로고침 뒤 리포트만 본 경우 FS.on이 꺼져 있어 진행 막대와 fst-play가 남았음(12/21) */fstAnchor();return}
 if(a==='fst-go'){const k=b.dataset.k,v=b.dataset.v||'';track('fst_anchor',{m:{k}});fstClose();
  if(k==='a'){hashGo('a/'+encodeURIComponent(v))}
  else if(k==='w'){hashGo(v)}
  else if(k==='r'){hashGo('types');setTimeout(()=>{try{rtOpen(v)}catch(x){}},600)}
  else{try{DECK=[];loadDeck()}catch(x){}hashGo('cast')}
  setTimeout(()=>{if(typeof gaAsk==='function')gaAsk('report','이 리포트와 명함, 계정에 담아 둘까요?','지금은 이 기기에만 있어요. 게스트 계정을 받아 두면 다른 기기에서도 이어서 해요')},1800);return}},true);

/* ===== 12/18 2차: 판 결과(체험 결과 시트) 주 버튼, 쉬어 가기 VS와 촉, 저장 코드 받은 뒤 화면 ===== */
/* 1) 첫 세션 동안 체험 결과 시트의 "계속 고르기"는 "다음 판 ›" + "리포트까지 N판" 한 줄 */
new MutationObserver(()=>{const p=document.getElementById('dkPeek');if(!p)return;const b=p.querySelector('[data-act="peek-x"]');if(!b||b.dataset.fst)return;b.dataset.fst=1;
 if(!FST.on){fstAuto(p,b,-1,PEEK_AUTO);return}
 const n=fstVotes(),left=Math.max(0,FST_N-n);b.textContent=left?'다음 판 ›':'내 취향 분석 보기 ›';b.classList.add('fst-next');
 if(!left&&!p.querySelector('.fst-left')){const s=document.createElement('p');s.className='fst-left';s.textContent='내가 끌리는 배우와 배역, 분석이 끝났어요';b.insertAdjacentElement('beforebegin',s)}
 fstAuto(p,b,left,FST_AUTO)}).observe(document.documentElement,{childList:true,subtree:true});
/* 12/23 David: 첫 여섯 표는 고르면 결과를 잠깐 보여 주고 버튼을 누르지 않아도 다음 판으로(6표째는 리포트로). 버튼 안 막대가 남은 시간.
   버튼이나 시트 바깥을 누르면 바로 넘어가고, 결과 칸을 누르면 멈춰서 천천히 볼 수 있음. 다른 앱에 가 있는 동안은 시간이 가지 않음. 되돌리기 FST_AUTO=0
   같은 날 David: 보통 배역 투표도 저절로 다음 배역으로. 다른 배역, 이 판 이야기, 공유 버튼이 있어 조금 길게(3초), 되돌리기 PEEK_AUTO=0 */
const FST_AUTO=1800,PEEK_AUTO=3000;
function fstAuto(p,b,left,T){if(!T)return;const i=document.createElement('i');i.className='fst-tm';i.setAttribute('aria-hidden','true');b.appendChild(i);
 let ms=0,last=performance.now();const iv=setInterval(()=>{const now=performance.now(),dt=now-last;last=now;if(!p.isConnected||!b.isConnected){clearInterval(iv);return}if(document.hidden)return;
  ms+=Math.min(dt,200);i.style.transform=`scaleX(${Math.min(1,ms/T)})`;if(ms<T)return;
  clearInterval(iv);track('peek_auto',{m:{left}});b.click();FST.auto=Date.now()},50);
 /* 손가락이 닿는 순간 멈춤(다른 버튼을 누르려던 사람이 넘어가지 않게). 다음 버튼과 시트 바깥은 바로 넘어가므로 제외 */
 const stop=e=>{if(!e.target.closest('.peek-in')||e.target.closest('[data-act="peek-x"]'))return;clearInterval(iv);i.remove()};
 p.addEventListener('pointerdown',stop);p.addEventListener('click',stop);p.addEventListener('focusin',stop)}
/* 저절로 넘어가는 순간 "다음 판"을 누르던 손가락이 새 카드의 버튼(건너뛰기, 캐스팅)을 누르지 않게 0.5초 동안 손 탭을 받지 않음 */
window.addEventListener('click',e=>{if(e.isTrusted&&Date.now()-(FST.auto||0)<500){e.preventDefault();e.stopImmediatePropagation()}},true);
/* 6표째 결과 시트가 닫히면 다음 배역 카드를 보여 주지 않고 바로 리포트로(예전엔 최대 2초 동안 일곱 번째 카드가 보였음) */
document.addEventListener('click',e=>{if(FST_AUTO&&FST.on&&e.target.closest('[data-act="peek-x"]')&&fstVotes()>=FST_N)dn9Check()});
/* 2) 쉬어 가기: 3표 뒤 VS 한판, 5표 뒤 촉 하나(건너뛸 수 있고 표 수에는 안 셈). VS는 아직 덜 본 축을 가르는 대결(first_vs) */
FST.br={};FST.axUsed=[];
function fstBreak(){if(!FST.on||document.getElementById('fstBr'))return;const n=fstVotes();
 const k=n===3&&!FST.br.vs?'vs':n===5&&!FST.br.pm?'pm':'';if(!k)return;
 if(document.getElementById('dkPeek')&&document.getElementById('dkPeek').getClientRects().length){setTimeout(fstBreak,900);return}
 FST.br[k]=1;const w=document.createElement('div');w.id='fstBr';w.className='ga-ask fst-br';w.setAttribute('role','dialog');w.setAttribute('aria-label','쉬어 가기');
 w.innerHTML=`<div class="ga-in"><small class="fst-k">쉬어 가기, 표 수에는 안 들어가요</small><h2>${k==='vs'?'VS 한판, 둘 중 한 명만':'촉 하나, 결과를 먼저 맞혀 봐요'}</h2><p class="ga-s">${k==='vs'?'같은 배역의 두 후보 중 더 끌리는 쪽을 골라요. 고르면 바로 돌아와요':'방금 고른 판과 이어진 예측이에요. 걸면 바로 돌아와요'}</p><button class="ga-yes" data-act="fst-br" data-k="${k}">한 판 하기</button><button class="ga-lk" data-act="fst-brx" data-k="${k}">건너뛰기</button></div>`;
 document.body.appendChild(w);requestAnimationFrame(()=>w.classList.add('on'));track('fst_break',{m:{k}})}
(function(){const T=track;track=function(k,o){const r=T.apply(this,arguments);try{
  if(FST.on&&(k==='vote_done'||k==='guest_vote'))setTimeout(fstBreak,2400);
  if(FST.back&&FST.back.k==='vs'&&k==='duel_pick'){const b=FST.back;FST.back=null;setTimeout(()=>{track('fst_break_done',{m:{k:'vs'}});hashGo('cast')},2600)}
  if(FST.back&&FST.back.k==='pm'&&k==='pm_bet'){FST.back=null;setTimeout(()=>{track('fst_break_done',{m:{k:'pm'}});hashGo('cast')},2200)}}catch(e){}return r}})();
async function fstBreakGo(k){const w=document.getElementById('fstBr');if(w)w.remove();FST.back={k,at:Date.now()};
 const tids=(typeof dn9Log==='function'?dn9Log():[]).map(x=>x.r);
 if(k==='vs'){let tid=null;try{const used=[...new Set(FST.axUsed)];const ax=[5,4,0,1,2,3].find(a=>!used.includes(a));tid=await rpc('first_vs',{p_ax:ax==null?5:ax})}catch(e){}
  try{if(tid&&typeof VSF_PREF!=='undefined'){VSF_PREF=tid;DUEL=null}}catch(e){}hashGo('vs');setTimeout(()=>{try{VSF_PREF=null}catch(x){}},8000);return}
 let id=null;try{const L=await rpc('pm_feed',{lim:30})||[];const vt=new Set(DECK.slice(0,DI+1).map(t=>t.id));const m=L.find(x=>vt.has(x.topic_id))||L[0];id=m&&m.id}catch(e){}
 hashGo(id?'pm/'+id:'pm')}
/* 덱 판마다 서버가 고른 축을 기억(쉬어 가기 VS가 아직 덜 본 축을 고르게) */
(function(){const T=track;track=function(k,o){try{if(FST.on&&(k==='vote_done'||k==='guest_vote')&&o&&o.t){const t=DECK.find(x=>x.id===o.t);if(t&&t._ax!=null)FST.axUsed.push(t._ax)}}catch(e){}return T.apply(this,arguments)}})();
/* 3) 저장 코드 받은 뒤 화면(시안 R5, R6): 나에게 보내기(주), 이미지로 저장, 코드 복사, PC는 QR, 암호 관리자에 저장 */
const fstPc=()=>{try{return !matchMedia('(pointer:coarse)').matches}catch(e){return false}};
function fstQr(url){return new Promise(ok=>{const go=()=>{try{const q=qrcode(0,'M');q.addData(url);q.make();ok(q.createSvgTag({cellSize:4,margin:2,scalable:true}))}catch(e){ok('')}};
 if(window.qrcode)return go();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';s.onload=go;s.onerror=()=>ok('');document.head.appendChild(s)})}
function fstCodeImg(code,nick,url){const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');
 x.fillStyle='#0E0E0E';x.fillRect(0,0,1080,1350);x.fillStyle='#FF7A1A';x.font='900 56px sans-serif';x.fillText('CASTVERSE',90,160);
 x.fillStyle='#A9A39A';x.font='500 40px sans-serif';x.fillText('내 게스트 코드',90,420);x.fillText(nick||'',90,1060);
 x.fillStyle='#F3EFE6';x.font='900 92px monospace';x.fillText(code,90,560);x.font='500 36px sans-serif';x.fillStyle='#A9A39A';x.fillText(url.replace('https://',''),90,1120);
 x.fillStyle='#FF9FC0';x.font='500 34px sans-serif';x.fillText('비밀번호처럼 남에게 보여 주지 마세요',90,680);
 return new Promise(ok=>c.toBlob(b=>ok(b),'image/png'))}
if(typeof svTicket==='function'){svTicket=function(c){if(!c||!c.code)return;const code=c.code,url=c.url||('https://castverse.app/#save/'+code),nick=(typeof PROF!=='undefined'&&PROF&&PROF.nickname)||'캐스팅 게스트';
 const pc=fstPc();
 svSheet(`<h2>게스트 계정이 생겼어요</h2><p class="sv-fine">다른 기기에서는 이 게스트 코드로 로그인해요. 표가 쌓여도 다시 받을 필요 없어요.</p>
 <form class="fst-pw" id="fstPw" autocomplete="on" action="#"><label class="fst-pwu">${esc(nick)}<input type="text" name="username" autocomplete="username" value="${esc(nick)}" readonly tabindex="-1"></label>
 <b class="fst-code-b">${esc(code)}</b><input class="fst-pwp" type="password" name="password" autocomplete="new-password" value="${esc(code)}" readonly tabindex="-1" aria-hidden="true">
 <small class="fst-warn">비밀번호처럼 남에게 보여 주지 마세요</small>
 <button type="submit" class="fst-pwb">암호 관리자에 저장</button></form>
 <button class="sv-go fst-send" data-act="fst-send" data-v="${esc(url)}"><b>나에게 보내기</b><small>카톡 나와의 채팅, 메모, 메일</small></button>
 <div class="sv-acts"><button class="sv-b2" data-act="fst-img" data-c="${esc(code)}" data-u="${esc(url)}">이미지로 저장</button><button class="sv-b2" data-act="sv-copy" data-v="${esc(code)}">코드 복사</button></div>
 ${pc?'<div class="fst-qr" id="fstQr"><span class="fst-qrb"></span><p>휴대폰 카메라로 찍으면<br>휴대폰에서 바로 이어 해요</p></div>':''}
 <p class="sv-warn">아이폰 암호나 1Password가 저장할지 물으면 저장을 눌러 주세요. 캐스트버스는 코드를 다시 보여 줄 수 없어요.</p>
 <button class="sv-lk" data-act="sv-x">다 했어요</button>`,'tk');
 if(pc)fstQr(url).then(svg=>{const b=document.querySelector('#fstQr .fst-qrb');if(b&&svg)b.innerHTML=svg;else{const q=document.getElementById('fstQr');if(q)q.remove()}});
 /* 크롬은 PasswordCredential로 바로 저장 창 */
 try{if(window.PasswordCredential&&navigator.credentials)navigator.credentials.store(new PasswordCredential({id:nick,password:code,name:'Castverse 게스트 코드'})).catch(()=>{})}catch(e){}
 try{renderTabbar()}catch(e){}track('save_ticket',{m:{pc}})}}
document.addEventListener('submit',e=>{const f=e.target.closest('#fstPw');if(!f)return;e.preventDefault();track('save_pw',{});
 try{if(window.PasswordCredential&&navigator.credentials)navigator.credentials.store(new PasswordCredential(f)).catch(()=>{})}catch(x){}
 toast('저장할지 묻는 창이 뜨면 저장을 눌러 주세요');const b=f.querySelector('.fst-pwb');if(b){b.disabled=true;b.textContent='저장을 요청했어요'}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="fst-br"],[data-act="fst-brx"],[data-act="fst-send"],[data-act="fst-img"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const a=b.dataset.act;
 if(a==='fst-br'){track('fst_break_go',{m:{k:b.dataset.k}});fstBreakGo(b.dataset.k);return}
 if(a==='fst-brx'){track('fst_break_skip',{m:{k:b.dataset.k}});const w=document.getElementById('fstBr');if(w)w.remove();return}
 if(a==='fst-send'){const u=b.dataset.v;track('save_send',{});try{if(navigator.share){await navigator.share({title:'캐스트버스 게스트 계정 링크',text:'내 캐스트버스 게스트 계정 로그인 링크(남에게 보내지 마세요)',url:u});return}}catch(x){return}
  try{await navigator.clipboard.writeText(u);toast('링크를 복사했어요. 메모나 나에게 보내기에 붙여 두세요')}catch(x){toast(u)}return}
 if(a==='fst-img'){track('save_img',{});const blob=await fstCodeImg(b.dataset.c,(typeof PROF!=='undefined'&&PROF&&PROF.nickname)||'',b.dataset.u);if(!blob)return;
  const file=new File([blob],'castverse-save-code.png',{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'캐스트버스 게스트 코드'});return}}catch(x){return}
  const a2=document.createElement('a');a2.href=URL.createObjectURL(blob);a2.download='castverse-save-code.png';document.body.appendChild(a2);a2.click();setTimeout(()=>{URL.revokeObjectURL(a2.href);a2.remove()},1000)}},true);

/* ===== 12/18 3차: 표마다 남은 덱 다시 정렬(행동 신호) =====
   고른 판의 축(_ax)은 근거가 쌓인 축, 표 없이 "다음 작품"으로 넘긴 판의 종류(cat)는 덜 끌리는 종류.
   남은 판을 근거가 적은 축 먼저, 넘긴 종류는 뒤로 다시 줄 세움(탐색 판 x는 자리 고정). 되돌리기 FST_REORDER=false */
const FST_REORDER=true;FST.skipCat={};
function fstReorder(){if(!FST_REORDER||!FST.on||!Array.isArray(DECK))return;const from=DI+1;if(from>=DECK.length-1)return;
 const ev={};FST.axUsed.forEach(a=>{ev[a]=(ev[a]||0)+1});
 const rest=DECK.slice(from),fixed=rest.map((t,i)=>t&&t._fst==='x'?i:-1).filter(i=>i>=0);
 const mov=rest.filter(t=>!(t&&t._fst==='x')).map((t,i)=>({t,i,s:(ev[t._ax]||0)*10+(FST.skipCat[t.cat]||0)*25+i*0.1}));
 mov.sort((a,b)=>a.s-b.s);const out=[];let k=0;for(let i=0;i<rest.length;i++){if(fixed.includes(i))out.push(rest[i]);else out.push(mov[k++].t)}
 const before=rest.map(t=>t.id).join(),after=out.map(t=>t.id).join();if(before===after)return;
 DECK.splice(from,rest.length,...out);track('fst_reorder',{m:{n:rest.length}})}
(function(){const T=track;track=function(k,o){const r=T.apply(this,arguments);try{if(FST.on){
  if(k==='topic_skip'&&o&&o.t){const t=DECK.find(x=>x.id===o.t);if(t&&t.cat)FST.skipCat[t.cat]=(FST.skipCat[t.cat]||0)+1;setTimeout(fstReorder,50)}
  if(k==='vote_done'||k==='guest_vote')setTimeout(fstReorder,300)}}catch(e){}return r}})();

/* 12/18 쉬어 가기 왕복 고침: VS, 촉으로 다녀오는 동안 첫 세션 덱을 끝내지 않고(hashchange가 fsEnd를 부르던 문제), #cast로 돌아오면 덱과 진행 막대를 다시 그림.
   쉬어 가기 3분 안에 vs, pm 화면에 있는 동안만 지킴. 다른 화면으로 가면 원래대로 끝냄 */
(function(){const fe=fsEnd;fsEnd=function(restore){
  const away=FST.away&&Date.now()-FST.away<180000,h=(location.hash||'').slice(1);
  if(away&&restore===undefined&&/^(vs|pm)(\/|$)/.test(h))return;
  FST.away=0;return fe.apply(this,arguments)}})();
(function(){const g=fstBreakGo;fstBreakGo=function(k){FST.away=Date.now();return g.apply(this,arguments)}})();
addEventListener('hashchange',()=>{if(!FST.away||!FST.on)return;const h=(location.hash||'').slice(1);
  if(h===''||h==='cast'){FST.away=0;document.body.classList.add('fs-play','fst-play');setTimeout(()=>{try{fstHud();if(typeof DECKV!=='undefined'&&DECKV)renderDeck()}catch(e){}},80)}});
