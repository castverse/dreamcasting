/* ===== 12/16 David: 배우 페이지를 앵커로(혼합안) =====
   1) 가벼운 것은 배우 페이지 위 시트: 배우 소식(요약 시트), 물망 배역 한 표(후보 사진 시트). 시트 안에서 다른 시트를 열지 않음
   2) 무거운 것(판, VS 한판, 촉, 리그, 이야기 탭)은 그 화면으로 가되, 배우 섬이 화면 위에 따라옴. 누르면 보던 칸, 보던 위치로 돌아감
   3) 섬은 이 탭 세션 동안 30분, ✕로 끔. 섬이 떠 있으면 글자 줄 "‹ 배우 페이지로"(anc-back)는 숨김
   지금은 배우 페이지 개편 시험(ap2)이 켜진 배우에서만 동작 */
const ABK={h:null,exp:0,go:null,nw:{},el:null,tm:null,i:0,key:''};
const ABK_TTL=30*60*1000;
function abkGet(){try{return JSON.parse(sessionStorage.getItem('dc_abk')||'null')}catch(e){return null}}
function abkMark(r){if(!r||!r.dataset.pid)return;const sub=r.querySelector('.ap2-sub'),open=sub&&!sub.hidden;
 const o={pid:+r.dataset.pid,nm:r.dataset.nm||'',tab:open?AP2.tab:null,y:open?Math.round(sub.scrollTop):0,ph:(AP2.ph||[]).slice(0,4),at:Date.now()};if(!o.nm)return;
 try{sessionStorage.setItem('dc_abk',JSON.stringify(o))}catch(e){}}
function abkOff(){try{sessionStorage.removeItem('dc_abk')}catch(e){}abkPaint()}
function abkHere(I){if(document.body.classList.contains('ap2on'))return true;try{if(typeof PAGE!=='undefined'&&PAGE&&PAGE.kind==='a'&&+PAGE.pid===+I.pid)return true}catch(e){}return false}
function abkBlocked(){return !!document.querySelector('#gate,#onb,#fstart:not([hidden]),#shLand')}
/* 12/23: 맨 위가 제목이나 뒤로 버튼인 화면(작품 제안, CF 캐스팅, 시즌, AI 안내 등)은 섬 자리를 비워 두고 그 아래부터 시작. 판은 사진 위에 뜨고, 탭 첫 화면은 예전 그대로 */
function abkPad(){try{const h=ui2Hash();return !UI2_ROOT.test(h)&&curView()!=='topic'&&!/^(u|w|role)\//.test(h)&&!document.body.classList.contains('ap2on')}catch(e){return false}}
function abkPaint(){const I=abkGet(),show=!!(I&&Date.now()-I.at<ABK_TTL&&!abkHere(I)&&!abkBlocked());
 document.body.classList.toggle('abk-on',show);document.body.classList.toggle('abk-pad',show&&abkPad());
 if(!show){if(ABK.el){ABK.el.remove();ABK.el=null;clearInterval(ABK.tm)}return}
 const h=location.hash||'',key=I.pid+'|'+I.at;if(h!==ABK.h){ABK.h=h;ABK.exp=Date.now()+4000}
 /* 화면에 들어온 뒤 4초는 이름까지 펼쳐 보여 주고, 그 뒤엔 얼굴 원 하나로 접어 화면을 가리지 않음 */
 /* 12/22: 이야기와 나 탭은 위쪽에 칸과 닉네임이 있어 처음부터 접은 채 빈 오른쪽 위 모서리에 둠(나 탭은 톱니 왼쪽, 이야기 탭은 카드 사진 모서리) */
 const low=/^#(talk|u\/|me\b)/.test(h),mini=low||Date.now()>ABK.exp;
 if(!ABK.el||ABK.key!==key){if(ABK.el)ABK.el.remove();ABK.key=key;const nm=dnS(I.nm),L=I.ph&&I.ph.length?I.ph:[];
  const d=document.createElement('div');d.className='abk';d.innerHTML=`<button class="abk-b" data-act="abk-go" aria-label="${esc(nm)} 페이지로 돌아가기"><span class="abk-cir" data-round>${L.map((u,i)=>`<img src="${esc(u)}" alt="" class="${i?'':'on'}" decoding="async">`).join('')||`<i>${esc(nm.slice(0,1))}</i>`}</span><span class="abk-t"><b>${esc(nm)}</b><small>‹ 페이지로 돌아가기</small></span></button><button class="abk-x" data-act="abk-x" aria-label="돌아가기 섬 닫기">×</button>`;
  document.body.appendChild(d);ABK.el=d;ABK.i=0;clearInterval(ABK.tm);
  if(L.length>1&&!(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))ABK.tm=setInterval(()=>{if(document.hidden||!ABK.el)return;const im=ABK.el.querySelectorAll('.abk-cir img');if(!im.length)return;ABK.i=(ABK.i+1)%im.length;im.forEach((x,j)=>x.classList.toggle('on',j===ABK.i))},3200);
  try{track&&track('isl_show',{m:{pid:I.pid,h:h.slice(0,12)}})}catch(e){}}
 ABK.el.classList.toggle('mini',mini);ABK.el.classList.toggle('low',low);ABK.el.classList.toggle('tk',low&&/^#talk/.test(h));const tb=document.getElementById('tnBar'),r=tb&&tb.getClientRects().length?tb.getBoundingClientRect():null;ABK.el.style.top=!(low&&/^#talk/.test(h))&&r&&r.bottom>0&&r.top<50?Math.round(r.bottom+6)+'px':''}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="abk-go"],[data-act="abk-x"]');if(!b)return;e.preventDefault();e.stopPropagation();const I=abkGet();if(!I)return;
 if(b.dataset.act==='abk-x'){try{track&&track('isl_x',{m:{pid:I.pid}})}catch(x){}abkOff();return}
 try{track&&track('isl_back',{m:{pid:I.pid,h:(location.hash||'').slice(0,12)}})}catch(x){}
 try{if(typeof dSheetClose==='function')dSheetClose();document.querySelector('.nw-sheet')?.remove()}catch(x){}
 ABK.go={pid:I.pid,tab:I.tab,y:I.y};if(typeof AP2!=='undefined'&&+AP2.pid===+I.pid){AP2.resume=I.tab;AP2.rsTop=I.y}
 hashGo('a/'+encodeURIComponent(I.nm))},true);
setInterval(()=>{if(!document.hidden)try{abkPaint()}catch(e){}},500);

/* ---- 가벼운 것 1: 배우 소식은 배우 페이지 위 요약 시트로 ---- */
async function abkNews(id){const nm=nmWho(PAGE.name),pid=PAGE.pid;
 if(!ABK.nw[pid])ABK.nw[pid]=rpc('news_feed',{lim:12,who:[nm]}).catch(()=>[]);
 const L=await ABK.nw[pid]||[];const x=L.find(y=>String(y.id)===String(id));
 if(!x){NW.f='';NW.open=id;hashGo('talk');return}
 try{track&&track('ap2_qnews',{m:{id,pid}})}catch(e){}nwSheet(x)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act="acnw"]');if(!a||!a.closest('.ap2')||!a.dataset.id)return;e.preventDefault();e.stopPropagation();abkNews(a.dataset.id)},true);

/* ---- 가벼운 것 2: 물망 배역 한 표는 후보 사진 시트로 ---- */
const IV={d:null,pick:null,done:false};
function abkSeed(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%10000)/10000}}
/* 12/23 David: 이미 고른 배역인데 "여기서 바로 한 표"가 나와, 다 누른 뒤에야 "이미 투표했어요"로 막혔음.
   배우 페이지를 그릴 때 내 표(계정은 votes, 게스트는 기기의 체험 표)를 후보 배역에 붙여, 고른 배역은 내 한 표와 결과 보기로, 아직 안 고른 배역을 위로 */
async function raceMine(L){const O=L.filter(r=>r.open);if(!O.length)return L;const M=new Map();
 const P0=pend();
 if(typeof USER!=='undefined'&&USER)try{const {data}=await sb.from('votes').select('role_id,candidate_id').eq('user_id',USER.id).in('role_id',O.map(r=>+r.role_id));(data||[]).forEach(v=>M.set(+v.role_id,{cid:+v.candidate_id,name:''}));keptGet().forEach(x=>{if(!M.has(x))M.set(x,{cid:-1,name:''})})}catch(e){}
 /* 표를 읽는 사이에 고르거나 되돌린 것까지 맞게: 기기 기록은 앞뒤로 두 번 보고, 되돌린 배역은 뺌 */
 [...P0.filter(p=>!AV.un.has(+p.rid)),...pend()].forEach(p=>{const m=M.get(+p.rid);if(!m||m.local||m.cid<0)M.set(+p.rid,{cid:+p.cid,name:p.nm||'',local:true})});
 O.forEach(r=>{const m=M.get(+r.role_id);if(m){r.mine=m;if(m.cid===+r.cid)m.name=PAGE&&PAGE.name||''}});
 const no=O.filter(r=>r.mine&&!r.mine.name&&r.mine.cid>0);
 if(no.length)try{const {data}=await sb.from('candidates').select('id,name').in('id',no.map(r=>r.mine.cid));(data||[]).forEach(c=>no.forEach(r=>{if(r.mine.cid===+c.id)r.mine.name=c.name}))}catch(e){}
 return [...O.filter(r=>!r.mine),...O.filter(r=>r.mine),...L.filter(r=>!r.open)]}
/* 원작 유지 표는 화면에서 읽을 수 없어, 서버가 "이미 투표했어요"로 거절했는데 내 후보 표가 없으면 그 배역을 기기에 기억해 다음부터 버튼을 두지 않음 */
const keptKey=()=>'dc_kept_'+USER.id;
function keptGet(){try{return JSON.parse(localStorage.getItem(keptKey())||'[]')}catch(e){return []}}
function keptAdd(rid){try{localStorage.setItem(keptKey(),JSON.stringify([...new Set([...keptGet(),+rid])].slice(-200)))}catch(e){}}
const mineNm=m=>m.name?dnS(m.name):m.cid<0?'원작 그대로':'넣었어요';
const raceOf=rid=>typeof PAGE!=='undefined'&&PAGE&&(PAGE.open||[]).find(r=>+r.role_id===+rid)||null;
async function abkResult(rid,why){const r=raceOf(rid),m=r&&r.mine;if(!r)return;const d={rid:+rid,tid:r.topic_id,title:r.title,ch:r.ch,cands:[]};IV.d=d;IV.pick=null;IV.done=true;
 const h=await abkResHTML(d,m?{name:m.name,label:mineNm(m),cid:m.cid}:null,m&&m.cid>0?m.cid:+r.cid,!!(m&&m.local),why);if(IV.d!==d||!raceOf(rid))return;dSheet(`《${d.title}》 ${chS(d.ch||'')} 역`,`<div class="isv">${h}</div>`)}
/* 12/23 David B안: 배우 첫 화면 "한 표 주기" → 얼굴을 누르면 바로 한 표(두 번이면 끝). 규칙 docs/rules/2026-12-23-actor-two-tap.md
   표는 누른 순간 기기(pend)에 적고 5초 뒤 서버로 보냄. 그 전에는 되돌릴 수 있고, 앱을 닫아도 다음에 열 때 옮겨짐 */
const AV={q:0,t:0,iv:0,w:null,fly:null,un:new Set()},AV_S=5;
const avMem=()=>typeof USER!=='undefined'&&!!USER&&!!PROF;
const avTopic=r=>((typeof TOPICS!=='undefined'&&TOPICS)||[]).find(t=>t.id===r.topic_id)||null;
const avNext=()=>typeof PAGE!=='undefined'&&PAGE&&!PAGE.died&&(PAGE.open||[]).find(r=>r.open&&!r.mine)||null;
const avBox=()=>document.querySelector('#dSheet.in .isv');
function avSkel(n){return `<div class="isv" aria-busy="true"><p class="isv-q">후보를 불러오는 중이에요</p><div class="isv-g">${Array(Math.max(1,Math.min(9,n||3))).fill('<span class="isv-c"><span class="isv-ph"></span><b>&nbsp;</b></span>').join('')}</div></div>`}
async function abkVote(rid,tid){const had=raceOf(rid);if(had&&had.mine){abkResult(rid);return}avCommit();
 const q=++AV.q;IV.d=null;IV.pick=null;IV.done=false;if(had)dSheet(`《${had.title}》 ${chS(had.ch||'')} 역`,avSkel(+had.field));
 let d=null;try{d=await rpc('share_land',{p_rid:+rid})}catch(e){}
 if(q!==AV.q||(had&&!avBox()))return;
 if(!d||!d.open||!(d.cands||[]).length){if(had)dSheetClose();if(typeof goDeck==='function')goDeck(tid,+rid,null,'actor');return}
 try{await duelImgs(d.cands.map(c=>c.name))}catch(e){}
 if(q!==AV.q||(had&&!avBox()))return;
 /* 지금 보는 배우를 맨 앞에, 나머지는 사람과 배역마다 섞은 순서 */
 const pid=+(PAGE&&PAGE.pid),rnd=abkSeed((typeof SID!=='undefined'?SID:'')+'|'+rid),C=d.cands.map(c=>({c,k:+c.pid===pid?-1:rnd()})).sort((a,b)=>a.k-b.k).map(x=>x.c);d.cands=C.slice(0,9);d.tid=d.tid||tid;d.at=performance.now();IV.d=d;
 try{track&&track('actor_vote_open',{t:d.tid,r:+rid,m:{pid,n:d.cands.length}})}catch(e){}
 dSheet(`《${d.title}》 ${chS(d.ch||'')} 역`,abkVoteHTML())}
function abkVoteHTML(){const d=IV.d;
 return `<div class="isv"><p class="isv-q">어울리는 배우를 누르면 바로 한 표예요</p><div class="isv-g">${d.cands.map(c=>{const u=hcImg(c.name),me=typeof PAGE!=='undefined'&&PAGE&&+c.pid===+PAGE.pid;
  return `<button class="isv-c" data-act="isv-pick" data-c="${+c.id}"><span class="isv-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(dnS(c.name))}</b>${me?'<em>지금 보는 배우</em>':''}</button>`}).join('')}</div>
  <div class="isv-ft"><button class="isv-all" data-act="isv-all">판 전체 보러 가기 ›</button></div></div>`}
/* 얼굴을 누름: 화면은 바로 바뀌고, 서버에는 5초 뒤에 */
function avPick(cid){const d=IV.d,c=d&&d.cands.find(x=>+x.id===cid);if(!c||IV.done||performance.now()-d.at<350)return;IV.done=true;
 const r=raceOf(d.rid),w=AV.w={rid:+d.rid,tid:d.tid,cid,name:c.name,d,n:AV_S,pid:PAGE&&PAGE.pid,uid:avMem()?USER.id:null};
 const p=pend().filter(x=>+x.rid!==w.rid);p.push({tid:w.tid,rid:w.rid,cid,at:Date.now()});setPend(p);AV.un.delete(w.rid);/* 저장 공간이 막힌 기기면 기기에 적지 못했으므로 그대로 서버로 보냄 */w.kept=avMineP(w);if(r)r.mine={cid,name:c.name,local:true};
 avDone(w);avStrip();AV.t=setTimeout(avCommit,AV_S*1e3);AV.iv=setInterval(()=>{w.n--;const b=avBox()&&document.querySelector('#dSheet .isv-un b');if(b&&IV.d===d)b.textContent=Math.max(1,w.n)},1e3);
 rpc('role_peek',{rid:w.rid,cid}).then(k=>{w.pk=k;const e=document.querySelector('#dSheet .isv-tot');if(e&&IV.d===d&&IV.done)e.textContent=avTot(w)}).catch(()=>{})}
/* 득표 한 줄: 아직 서버에 없는 내 한 표를 더함 */
function avTot(w){const k=w.pk;if(!k)return '';const tot=+k.total+1,v=+k.mine+1;if(tot<=1)return '이 배역의 첫 캐스팅이에요';if(tot<LOWN)return '모두의 선택, 표가 모이는 중';
 return `모두의 선택 ${fmt(tot)}표, ${dnS(w.name)} ${Math.round(v/tot*100)}%`}
function avDone(w){const box=avBox();if(!box||IV.d!==w.d)return;const nx=avNext();
 box.querySelector('.isv-q').textContent=`${dnS(w.name)}에게 한 표를 넣었어요`;box.querySelector('.isv-q').setAttribute('role','status');
 box.querySelectorAll('.isv-c').forEach(b=>{const on=+b.dataset.c===w.cid;b.classList.add(on?'on':'off');b.disabled=true});
 box.querySelector('.isv-ft').innerHTML=`<div class="isv-un"><span class="isv-tot">${esc(avTot(w))}</span><button class="ds-btn sec" data-act="isv-undo">되돌리기 <b>${w.n}</b></button></div>
  ${nx?`<button class="b buy big isv-nx" data-act="isv-next" data-rid="${+nx.role_id}" data-tid="${esc(nx.topic_id)}"><span>다음 배역, 《${esc(nx.title)}》 ${esc(chS(nx.ch||''))}</span></button>`:`<button class="b buy big" data-act="dshx">${esc(dnS(PAGE&&PAGE.name||''))} 페이지로 돌아가기</button>`}
  <button class="isv-all" data-act="isv-all">판 전체 보러 가기 ›</button>`}
function avStop(){clearTimeout(AV.t);clearInterval(AV.iv);const w=AV.w;AV.w=null;if(w&&IV.d===w.d){const b=document.querySelector('#dSheet .isv-un [data-act="isv-undo"]');if(b)b.remove()}return w}
const avMineP=(w)=>pend().some(x=>+x.rid===w.rid&&+x.cid===w.cid);
function avDrop(w){setPend(pend().filter(x=>!(+x.rid===w.rid&&+x.cid===w.cid)))}
/* 그사이 배우 페이지를 다시 그리면 배역 줄이 새 것으로 바뀌므로 늘 지금 것을 찾아 지움 */
function avClear(w){const r=raceOf(w.rid);if(r)delete r.mine}
function avUndo(){const w=avStop();if(!w)return;if(w.kept&&!avMineP(w)){toast('표가 이미 들어가서 되돌릴 수 없어요');return}
 avDrop(w);AV.un.add(w.rid);avClear(w);try{track&&track('actor_vote_undo',{t:w.tid,r:w.rid,c:w.cid})}catch(e){}
 if(IV.d===w.d){IV.done=false;w.d.at=performance.now();const b=avBox();if(b)b.outerHTML=abkVoteHTML()}avStrip()}
async function avCommit(){const w=avStop();if(!w)return;
 const c=w.d.cands,m={pid:w.pid,pos:c.findIndex(x=>+x.id===w.cid),n:c.length};
 /* 게스트는 기기에 적은 체험 표가 곧 표. 로그인하면 옮겨짐 */
 if(!w.uid||!avMem()||USER.id!==w.uid||(w.kept&&!avMineP(w))){try{track&&track('actor_vote',{t:w.tid,r:w.rid,c:w.cid,m})}catch(e){}abkRedraw();return}
 AV.fly=w;try{try{await rpc('cast_vote_src',{rid:w.rid,cid:w.cid,src:'actor'});avDrop(w)}finally{AV.fly=null}{const r=raceOf(w.rid);if(r&&r.mine)r.mine.local=false}try{track&&track('actor_vote',{t:w.tid,r:w.rid,c:w.cid,m})}catch(e){}}
 catch(e){const y=typeof kpWhy==='function'?kpWhy(e):'lost';
  /* 연결 문제면 기기에 남겨 다음에 열 때 옮김 */if(y==='later'){toast('연결이 불안해서 표를 이 기기에 담아 뒀어요. 다음에 열 때 넣을게요');return}
  avDrop(w);avClear(w);
  /* 다른 화면이나 기기에서 이미 고른 배역이면 막지 않고 결과로 */
  if(y==='dup'){if(raceOf(w.rid)){try{PAGE.open=await raceMine(PAGE.open);if(!raceOf(w.rid).mine){keptAdd(w.rid);PAGE.open=await raceMine(PAGE.open)}}catch(x){}}if(IV.d===w.d&&avBox())await abkResult(w.rid,'이 배역은 전에 골라 두셨어요');else toast('전에 골라 둔 배역이라 먼저 고른 표를 그대로 뒀어요')}
  else{toast(typeof errMsg==='function'?errMsg(e):'표를 넣지 못했어요');if(IV.d===w.d&&avBox())dSheetClose()}}
 avStrip();abkRedraw()}
/* 앱을 벗어나거나 다른 화면으로 가면 바로 보내고, 돌아왔을 때 못 보낸 표가 남아 있으면 다시 */
document.addEventListener('visibilitychange',()=>{if(document.hidden)avCommit();else setTimeout(()=>{if(avMem()&&!AV.w&&!AV.fly&&pend().length)flushPending()},1500)});
addEventListener('hashchange',()=>{if(AV.w)avCommit()});
/* 배우 첫 화면의 "한 표 주기" 줄. 아직 안 고른 배역이 있을 때만 새 소식 줄 자리에 나오고, 다 고르면 새 소식 줄로 돌아옴 */
function avStrip(){const R=typeof ap2R==='function'&&ap2R(),tk=R&&R.querySelector('.ap2-tk');if(!tk)return;const r=+R.dataset.pid===+(PAGE&&PAGE.pid)?avNext():null,old=R.querySelector('.ap2-av');tk.hidden=!!r;
 if(!r){if(old)old.remove();return}const k=r.role_id+'|'+r.closes_at;if(old&&old.dataset.k===k)return;const t=avTopic(r),po=t?tPoster(t):'',dd=r.closes_at&&typeof dday==='function'?dday(r.closes_at):'';
 const h=`<div class="ap2-av" data-k="${esc(k)}">${po?`<img src="${esc(po)}" alt="">`:''}<span class="av-t"><small>《${esc(r.title)}》${dd?`<i>${dd}</i>`:''}</small><b>${esc(chS(r.ch||''))} 역</b></span><button class="ds-btn sm" data-act="abkvote" data-rid="${+r.role_id}" data-tid="${esc(r.topic_id)}">한 표 주기</button></div>`;
 if(old)old.outerHTML=h;else tk.insertAdjacentHTML('beforebegin',h)}
function abkRedraw(){setTimeout(()=>{try{if(typeof renderActor==='function'&&PAGE&&PAGE.kind==='a')renderActor()}catch(e){}},400)}
/* 결과 칸. 게스트의 체험 표는 서버 득표에 없으므로 내 한 표를 화면에서 더함 */
async function abkResHTML(d,me,cid,local,why){let pk=null;try{pk=await rpc('role_peek',{rid:d.rid,cid})}catch(e){}
 let tot=pk?+pk.total:0,top=((pk&&pk.top)||[]).map(x=>({name:x.name,v:+x.v}));
 if(pk&&local&&me){tot++;const t=top.find(x=>x.name===me.name);if(t)t.v++;else if(me.name)top.push({name:me.name,v:1+(cid>0&&me.cid===cid&&+pk.mine||0)});top=top.sort((a,b)=>b.v-a.v).filter((x,i)=>i<3||x.name===me.name)}
 const low=tot<(typeof LOWN!=='undefined'?LOWN:5),pct=x=>tot?Math.round(x/tot*100):0;
 return `${why?`<p class="isv-n l">${esc(why)}</p>`:''}${me?`<p class="isv-r">내 한 표, <em>${esc(me.label)}</em></p>`:''}
  ${tot?`<div class="peek-bars isv-bars"><small>모두의 선택, ${low?'표가 모이는 중':`지금까지 ${fmt(tot)}표`}</small>${top.map(x=>`<div class="${me&&x.name===me.name?'me':''}"><span>${dispHTML(x.name)}</span><i style="--p:${pct(x.v)}%"></i><b>${low?'':pct(x.v)+'%'}</b></div>`).join('')}</div>`:pk?'<p class="isv-n">이 배역의 첫 캐스팅이에요</p>':'<p class="isv-n">득표를 불러오지 못했어요</p>'}
  <button class="b buy big" data-act="dshx">${esc(dnS(PAGE&&PAGE.name||''))} 페이지로 돌아가기</button>
  <button class="isv-all" data-act="isv-all">판 전체 보러 가기 ›</button>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="abkvote"],[data-act="abkres"],[data-act="isv-pick"],[data-act="isv-undo"],[data-act="isv-next"],[data-act="isv-all"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act;
 if(a==='abkres'){abkResult(+b.dataset.rid);return}
 if(a==='abkvote'){const l=b.closest('.race')&&b.closest('.race').querySelector('a[href^="#"]'),tid=b.dataset.tid||(l?decodeURIComponent(l.getAttribute('href').slice(1)):'');abkVote(+b.dataset.rid,tid);return}
 if(a==='isv-pick'){avPick(+b.dataset.c);return}
 if(a==='isv-undo'){avUndo();return}
 if(a==='isv-next'){abkVote(+b.dataset.rid,b.dataset.tid);return}
 if(a==='isv-all'){const d=IV.d,sent=Promise.race([avCommit(),new Promise(f=>setTimeout(f,2500))]);if(typeof dSheetClose==='function')dSheetClose();if(d){try{track&&track('actor_vote_all',{r:d.rid})}catch(x){}sent.then(()=>setTimeout(()=>{if(typeof goDeck==='function')goDeck(d.tid,+d.rid,null,'actor');else hashGo(d.tid)},150))}}},true);
/* 배우 페이지 개편 안의 레이스 카드: 덱으로 보내던 버튼을 그 자리 한 표로 */
setInterval(()=>{if(document.hidden)return;document.querySelectorAll('.ap2 [data-act="avote"]').forEach(b=>{b.dataset.act='abkvote';b.textContent='여기서 바로 한 표'})},600);
