/* 배우 페이지 팬 참여: 오늘의 응원, 대표작 투표, 이 배역 어때요 */
IC.crown='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/></svg>';
function fanZone(pid,name){const F=PAGE.fan||{};const fans=F.fans||[];
 return `<section class="fz" id="fz">
 <div class="cheer">
  <button class="cheer-b${F.mine?' on':''}" data-act="cheer" data-pid="${pid}" ${F.mine?'aria-pressed="true"':''}>${IC.heart}<b>${F.mine?'오늘 응원 완료':'오늘의 응원 보내기'}</b><small>${F.mine?'내일 또 와 주세요':'하루 한 번 누르면 주간 응원 랭킹에 바로 반영돼요'}</small></button>
  <div class="cheer-st">
   <span><b class="num">${fmt(F.today||0)}</b><small>오늘 응원</small></span>
   <span><b class="num">${fmt(F.week||0)}</b><small>이번 주</small></span>
   <span><b class="num">${F.rank?F.rank+'위':'-'}</b><small>주간 응원 랭킹${F.ranked?` (${fmt(F.ranked)}명 중)`:''}</small></span>
   <span><b class="num">${F.streak||0}일</b><small>내 연속 응원</small></span>
  </div>
 </div>
 ${fans.length?`<div class="fz-fans"><small>이번 달 ${esc(name)} 응원 왕</small>${fans.map((f,i)=>`<a href="#u/${encodeURIComponent(f.nick)}"><span class="fz-rk">${i+1}</span>${esc(f.nick)}<em>${f.n}일</em></a>`).join('')}</div>`:`<p class="dl" style="margin:8px 0 0">아직 이번 달 응원 기록이 없어요. 첫 응원 왕이 되어 보세요.</p>`}
 </section>`}
/* ===== 12/1 "OO 님, 이 배역 어때요?": 투표 중(이미 후보) / 맞춤 추천(배우의 결과 겹치는 배역) =====
   설계: 프로젝트 문서 dreamcasting/actor-to-role-board-design.md (2단계에서 팬 추천 탭 추가) */
function dreamPick(){const L=(PAGE.fan&&PAGE.fan.dream)||[],fit=L.filter(r=>(r.why||[]).length);return {list:fit.length?fit:L,fallback:!fit.length}}
function dreamRoles(pid,name){const {list,fallback}=dreamPick();if(!list.length)return `<p class="empty3">지금 ${esc(name)} 님에게 추천할 만한, 투표 중인 배역이 없어요</p>`;
 return `${fallback?`<p class="dl" style="margin:0 0 8px">아직 ${esc(name)} 님의 결을 알 만한 기록이 적어서, 성별과 국적권이 맞는 배역을 마감 순으로 보여 드려요</p>`:''}
 <div class="dream">${list.map(r=>`<article class="dr"${r.poster?` style="--bg:url('${esc(r.poster)}')"`:''}><div class="dr-t"><small>${esc(r.title)}</small><b>${esc(String(r.ch||'').replace(/\s*\(.*\)$/,''))} 역</b><span>${r.orig?`원작 ${esc(r.orig)}, `:''}후보 ${r.cands}명</span>
  ${(r.why||[]).length?`<div class="dr-why"><em>어울리는 이유</em>${r.why.slice(0,3).map(g=>`<button data-act="rctag" data-t="${esc(g.id)}">#${esc(g.l)}</button>`).join('')}</div>`:''}</div>
  <div class="dr-a"><button class="b sm buy" data-act="dream-add" data-rid="${r.rid}" data-nm="${esc(name)}">후보로 올리기</button><a class="b sm" href="#${esc(r.tid)}">배역 보기</a></div></article>`).join('')}</div>
 <p class="dl">후보로 올리면 내 한 표가 함께 들어가요. 어울리는 이유는 ${esc(name)} 님이 후보로 표를 받은 배역과 실제로 연기한 배역의 유형에서 찾아요.</p>`}
function roleHub(pid,name,open,done,raceCard,cast){const F=PAGE.fan||{},pt=F.ptags||[],nd=dreamPick().list.length,k0=open.length?'race':'fit';
 return `<section id="dream" class="rh"><div class="sh"><h2>${esc(name)} 님, 이 배역 어때요?</h2><span class="sub">어울리는 배역을 찾고 표를 모아요</span></div>
 ${pt.length?`<p class="rh-dna"><small>${esc(name)} 님의 결</small>${pt.map(g=>`<button data-act="rctag" data-t="${esc(g.id)}">#${esc(g.l)}</button>`).join('')}</p>`:''}
 <nav class="rh-tabs" role="tablist"><button role="tab" data-act="rhtab" data-k="race" class="${k0==='race'?'on':''}">투표 중 <b>${open.length}</b></button><button role="tab" data-act="rhtab" data-k="fit" class="${k0==='fit'?'on':''}">맞춤 추천 <b>${nd}</b></button></nav>
 <div class="rh-p${k0==='race'?' on':''}" data-k="race"><div class="races">${open.map(raceCard).join('')||`<p class="empty3">아직 투표가 열린 배역 후보가 아니에요. 맞춤 추천에서 ${esc(name)} 님을 후보로 올려 보세요.</p>`}</div>
  ${done.length?`<details class="talk"><summary>지난 레이스 ${done.length}개</summary><div class="races">${done.map(raceCard).join('')}</div></details>`:''}
  ${cast.length?`<p class="sub" style="margin-top:8px">광장에서 확정된 캐스팅: ${cast.map(c=>`<a href="#${esc(c.topic_id)}">${esc(c.title)} ${esc(c.ch)}</a>`).join(', ')}</p>`:''}</div>
 <div class="rh-p${k0==='fit'?' on':''}" data-k="fit">${dreamRoles(pid,name)}</div></section>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rhtab"]');if(!b)return;e.preventDefault();const box=b.closest('.rh');
 box.querySelectorAll('.rh-tabs button').forEach(x=>x.classList.toggle('on',x===b));box.querySelectorAll('.rh-p').forEach(p=>p.classList.toggle('on',p.dataset.k===b.dataset.k));try{track('actor_rh_tab',{m:{k:b.dataset.k}})}catch(x){}});

/* ===== 팬 토론: 대댓글 1단계, 배역 붙이기, 공감순과 최신순 ===== */
const FT={sort:'hot',f:'all',open:new Set(),posts:[]};
function fanTalkHTML(pid,name){const P=FT.posts,roots=P.filter(x=>!x.parent_id),kids={};P.filter(x=>x.parent_id).forEach(x=>(kids[x.parent_id]=kids[x.parent_id]||[]).push(x));
 let L=roots.filter(x=>FT.f==='all'||(FT.f==='role'?!!x.role_id:!x.role_id));
 L=L.slice().sort(FT.sort==='new'?(a,b)=>new Date(b.created_at)-new Date(a.created_at):(a,b)=>(b.likes+(kids[b.id]||[]).length)-(a.likes+(kids[a.id]||[]).length)||new Date(b.created_at)-new Date(a.created_at));
 const opts=PAGE.roleOpts||[];
 const item=(x,reply)=>`<li class="${reply?'re':''}"><small>${esc(x.nickname)}${x.is_fan?' <span class="pick">팬</span>':''}, ${new Date(x.created_at).toLocaleDateString('ko-KR')}</small>
  ${x.role_id&&x.role_ch?`<a class="ft-role" href="#${esc(x.role_tid)}">《${esc(x.role_title||'')}》 ${esc(String(x.role_ch).replace(/\s*\(.*\)$/,''))} 역</a>`:''}
  <p>${esc(x.body)}</p><div class="ft-a"><button class="lk" data-act="fanlike" data-id="${x.id}">공감 ${fmt(x.likes)}</button>${reply?'':`<button class="lk" data-act="ftre" data-id="${x.id}">답글${(kids[x.id]||[]).length?` ${(kids[x.id]||[]).length}`:''}</button>`}</div>
  ${reply?'':`${(kids[x.id]||[]).length&&FT.open.has(x.id)?`<ul class="cm ft-kids">${kids[x.id].slice().sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).map(k=>item(k,true)).join('')}</ul>`:''}
  ${FT.open.has(x.id)?`<div class="talkf ft-rf"><input type="text" id="fr${x.id}" maxlength="280" placeholder="답글 쓰기"><button class="b sm" data-act="fanreply" data-pid="${pid}" data-id="${x.id}">등록</button></div>`:''}`}</li>`;
 return `<section id="fanTalk"><div class="sh"><h2>팬 토론</h2><span class="sub">${fmt(roots.length)}개</span></div>
  <div class="ft-w"><textarea id="fanTx" maxlength="280" rows="2" placeholder="${esc(name)} 님이 어울릴 배역이나 하고 싶은 이야기를 남겨 주세요"></textarea>
  <div class="ft-wr"><select id="fanRole" aria-label="배역 붙이기"><option value="">배역 없이</option>${opts.map(o=>`<option value="${+o.rid}">《${esc(o.title)}》 ${esc(String(o.ch||'').replace(/\s*\(.*\)$/,''))} 역</option>`).join('')}</select><button class="b sm buy" data-act="fanpost" data-pid="${pid}">올리기</button></div></div>
  <div class="ft-bar"><span>${[['all','전체'],['role','배역 이야기'],['etc','그냥 이야기']].map(([k,l])=>`<button data-act="ftf" data-k="${k}" class="${FT.f===k?'on':''}">${l}</button>`).join('')}</span>
   <span>${[['hot','공감순'],['new','최신순']].map(([k,l])=>`<button data-act="fts" data-k="${k}" class="${FT.sort===k?'on':''}">${l}</button>`).join('')}</span></div>
  <ul class="cm ft-l">${L.map(x=>item(x,false)).join('')||'<li class="empty3">첫 글을 남겨 주세요</li>'}</ul></section>`}
function ftPaint(){const o=$('#fanTalk');if(o&&PAGE&&PAGE.kind==='a')o.outerHTML=fanTalkHTML(PAGE.pid,PAGE.name)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="ftf"],[data-act="fts"],[data-act="ftre"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='ftf')FT.f=b.dataset.k;else if(a==='fts')FT.sort=b.dataset.k;else{const id=+b.dataset.id;if(FT.open.has(id))FT.open.delete(id);else FT.open.add(id)}
 ftPaint();if(a==='ftre'){const i=$('#fr'+b.dataset.id);if(i)i.focus()}});
function bestWorks(name){const F=PAGE.fan||{},B=F.best||[],tot=F.best_total||0;
 return `<section id="bestw"><div class="sh"><h2>팬이 뽑은 ${esc(name)} 대표작</h2><span class="sub">${fmt(tot)}명 참여</span></div>
 ${B.length?`<ol class="bw">${B.map((b,i)=>{const pct=tot?b.n/tot:0,mine=+F.my_best===+b.tmdb_id;return `<li class="${mine?'mine':''}"><button data-act="wk-open" data-m="${esc(b.media)}" data-id="${b.tmdb_id}" class="bw-p">${b.poster?`<img src="${esc(b.poster)}" alt="" loading="lazy">`:''}</button><div><b>${i+1}. ${esc(b.title)}</b>${mine?' <span class="pick">내 픽</span>':''}<div class="vb"><span><i style="width:${(pct*100).toFixed(1)}%"></i></span><b>${(pct*100).toFixed(0)}% ${fmt(b.n)}명</b></div></div></li>`}).join('')}</ol>`:'<p class="empty3">아직 투표가 없어요. 위 크레딧에서 작품 옆 왕관을 눌러 첫 대표작을 골라 주세요.</p>'}
 </section>`}
function refreshFan(){if(!PAGE||PAGE.kind!=='a')return;const name=PAGE.name;
 const z=$('#fz');if(z)z.outerHTML=fanZone(PAGE.pid,name);
 const bw=$('#bestw');if(bw)bw.outerHTML=bestWorks(name);
 const dr=$('#dream .rh-p[data-k="fit"]');if(dr)dr.innerHTML=dreamRoles(PAGE.pid,name);
 document.querySelectorAll('.fc-best').forEach(b=>{const w=PAGE.works[+b.dataset.i];b.classList.toggle('on',!!(w&&PAGE.fan&&+PAGE.fan.my_best===+w.id))})}
function burst(el){const r=el.getBoundingClientRect();for(let i=0;i<14;i++){const s=document.createElement('span');s.className='burst';s.textContent='♥';const a=Math.random()*Math.PI*2,d=50+Math.random()*70;
 s.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-30}px;font-size:${12+Math.random()*14}px`;document.body.appendChild(s);setTimeout(()=>s.remove(),900)}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
 if(a==='cheer'){if(needLogin())return;if(PAGE.fan&&PAGE.fan.mine){toast('오늘 응원은 이미 보냈어요. 내일 또 만나요');return}
  burst(b);b.classList.add('on');try{PAGE.fan=Object.assign(PAGE.fan||{},await rpc('cheer',{pid:+b.dataset.pid}));track('cheer',{m:{pid:+b.dataset.pid}});refreshFan();toast(PAGE.fan.streak>1?`${PAGE.fan.streak}일 연속 응원 중이에요`:'응원을 보냈어요')}catch(err){b.classList.remove('on');toast(errMsg(err))}return}
 if(a==='best'){e.stopPropagation();if(needLogin())return;const w=PAGE.works[+b.dataset.i];if(!w)return;const m=w.type==='영화'?'movie':'tv';
  try{PAGE.fan=Object.assign(PAGE.fan||{},await rpc('pick_best',{pid:PAGE.pid,tid:+w.id,med:m,ttl:w.title,pst:w.poster||null}));track('best_pick',{m:{pid:PAGE.pid,id:w.id}});refreshFan();burst(b);toast(`${w.title}, ${PAGE.name} 대표작으로 뽑았어요`)}catch(err){toast(errMsg(err))}return}
 if(a==='dream-add'){if(needLogin())return;b.disabled=true;
  try{await rpc('add_candidate',{rid:+b.dataset.rid,nm:b.dataset.nm,pitch:null});track('dream_add',{r:+b.dataset.rid});toast('후보로 올리고 한 표 넣었어요');const card=b.closest('.dr');if(card){card.classList.add('done');b.textContent='후보 등록 완료'}}catch(err){b.disabled=false;toast(errMsg(err))}return}
});

/* 배우 페이지: 엔딩 크레딧(수상, 출연작), 자주 함께한 배우 */
IC.laurel='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M7 20c-3-2-4.5-5.5-4-9.5M17 20c3-2 4.5-5.5 4-9.5"/><path d="M4.2 14.5c1.3.2 2.4-.3 3-1.3M3.3 10.6c1.2.5 2.4.2 3.2-.7M4.3 6.8c1 .7 2.3.7 3.2 0M19.8 14.5c-1.3.2-2.4-.3-3-1.3M20.7 10.6c-1.2.5-2.4.2-3.2-.7M19.7 6.8c-1 .7-2.3.7-3.2 0"/><path d="M12 6.5l1.2 2.5 2.7.3-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.3z"/></svg>';
function crNorm(t){return String(t||'').replace(/[\s:,.!?'"《》<>()\-]/g,'').toLowerCase()}
function crFind(ws,t){const k=crNorm(t);return k?ws.find(w=>crNorm(w.title)===k)||null:null}
function crTopic(w){if(typeof TOPICS==='undefined'||!w||!w.id)return null;const kn=w.type==='영화'?'영화':'드라마',now=Date.now();return TOPICS.find(t=>t.work&&+t.work.tmdb_id===+w.id&&(!t.work.kind||t.work.kind===kn)&&(!t.opens_at||Date.parse(t.opens_at)<=now))||null}
function crClean(ch){return String(ch||'').replace(/\s*\(voice\)|\s*\(uncredited\)/gi,'').trim()}
function credRoll(name,awards,works,prof){
 const ws=(works||[]).filter(w=>w&&w.title),H=PAGE&&PAGE.hon,pid=PAGE&&PAGE.pid;
 if(!ws.length&&!(awards||[]).length)return '';
 const yrs=ws.map(w=>+w.year).filter(y=>y>1900&&y<=NOW_Y),y0=yrs.length?Math.min(...yrs):null;
 const disp=esc(dispName(ORIG[name]||name).replace(/\s*\(.*\)$/,''));
 const mOf=w=>w.type==='영화'?'movie':'tv';
 /* 본인 수상: 수상 정보를 받았으면 작품 id로, 아직이면 작품명으로 붙임. 작품과 이어지지 않는 상은 맨 끝에 따로 */
 const mine={},etc=[];
 if(H&&H.p){H.p.forEach(a=>{const w=a.id?ws.find(x=>+x.id===+a.id&&mOf(x)===a.m):null;if(w)(mine[w.id]=mine[w.id]||[]).push(a);else etc.push(a)})}
 else (awards||[]).filter(a=>a&&a.name).forEach(a=>{const w=a.work?crFind(ws,a.work):null;const x={n:a.name,y:a.year||''};if(w)(mine[w.id]=mine[w.id]||[]).push(x);else etc.push(Object.assign(x,a.work?{wk:a.work}:{}))});
 const hon=w=>(H&&H.w&&H.w[mOf(w)+':'+w.id])||[];
 const nAw=Object.values(mine).reduce((s,x)=>s+x.length,0)+etc.length,nHon=ws.filter(w=>hon(w).length).length;
 const lau=`<i class="ic">${IC.laurel}</i>`,star='<i class="ic st">★</i>';
 const row=w=>{const m=mOf(w),ch=crClean(w.ch),tp=crTopic(w),pi=(PAGE&&PAGE.works||[]).indexOf(w),wb=`data-act="wk-open" data-m="${m}" data-id="${w.id}"${pi>=0?` data-i="${pi}"`:''}`,i=ws.indexOf(w),my=mine[w.id]||[],hw=hon(w);
  return `<div class="cr-it cw${my.length?' won':''}${hw.length?' hon':''}">
  <button class="cr-po" ${wb} aria-label="${esc(w.title)} 자세히">${w.poster?`<img src="${esc(w.poster)}" alt="" loading="lazy">`:`<span>${esc(w.title.slice(0,6))}</span>`}</button>
  <div class="cr-tx"><em>${esc(w.year||'공개 예정')}${w.year&&+w.year<=NOW_Y?`<button class="cr-rate" ${wb}>☆ 연기 평가</button>`:''}</em><button class="cr-ln b1" ${wb}>${esc(w.title)}</button>
   ${ch?(tp?`<a class="cr-ln" href="#${esc(tp.id)}" title="광장의 ${esc(tp.title)} 가상 캐스팅">${esc(ch)} 역</a>`:`<button class="cr-ln" ${wb}>${esc(ch)} 역</button>`):''}
   ${my.map(a=>`<span class="cr-aw me">${lau}${esc(a.n)}${a.y?` <small>${esc(a.y)}</small>`:''}</span>`).join('')}
   ${hw.map(a=>`<span class="cr-aw wk">${star}작품 수상: ${esc(a.n)}${a.y?` <small>${esc(a.y)}</small>`:''}</span>`).join('')}
   <span class="cr-act">${heartBtn(m,w.id,w.title,w.year,w.poster,'person:'+pid)}<button class="fc-best${PAGE&&PAGE.fan&&+PAGE.fan.my_best===+w.id?' on':''}" data-act="best" data-i="${i}" aria-label="${esc(w.title)} 대표작으로 뽑기" title="대표작으로 뽑기">${IC.crown}</button></span>
  </div></div>`};
 const list=ws.slice().sort((a,b)=>(+b.year||9999)-(+a.year||9999));
 const body=`<div class="cr-name"><small>starring</small><b>${disp}</b></div>
  ${list.length?`<div class="cr-sec"><b>필모그래피</b></div>${list.map(row).join('')}`:''}
  ${etc.length?`<div class="cr-sec">${lau}<b>그 밖의 수상</b></div>${etc.map(a=>`<div class="cr-it aw"><em>${esc(a.y||'')}</em><b>${esc(a.n)}</b>${a.wk?`<span>《${esc(a.wk)}》</span>`:''}</div>`).join('')}`:''}
  <div class="cr-end"><small>and many more to come</small></div>`;
 return `<section class="cred" id="cred"><div class="cr-stat">
  ${nAw?`<span class="gold">${lau}<b class="num">${nAw}</b><small>수상</small></span>`:''}
  <span><b class="num">${ws.length}</b><small>작품</small></span>
  ${nHon?`<span class="gold"><i class="ic st">★</i><b class="num">${nHon}</b><small>작품상 받은 작품</small></span>`:y0?`<span><b class="num">${y0}</b><small>첫 작품</small></span>`:''}</div>
  <div class="cr-win" data-act="cr-toggle" role="region" aria-label="${disp} 필모그래피와 수상 크레딧, 눌러서 멈춤"><div class="cr-roll"><div class="cr-pg">${body}</div><div class="cr-pg" aria-hidden="true">${body}</div></div></div>
  <p class="cr-src">누르면 멈춰요. 포스터와 작품명은 작품 상세로, 배역은 광장 판이나 작품 상세로. 수상: Wikidata, 출연작: TMDB${prof&&prof.tmdb?`, <a href="${esc(prof.tmdb)}" target="_blank" rel="noopener">TMDB 전체 필모</a>`:''}</p>
  ${prof&&prof.bio?`<details class="talk"><summary>소개</summary><p class="bio">${esc(prof.bio)}</p></details>`:''}</section>`}
async function loadHonors(pid,prof){const tp=prof&&prof.tmdb&&(String(prof.tmdb).match(/person\/(\d+)/)||[])[1];const ws=(PAGE&&PAGE.works)||[];
 if(!tp&&!ws.length)return;
 try{const r=await fetch(SB_URL+'/functions/v1/honors',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({person:tp?+tp:null,works:ws.slice(0,120).map(w=>[w.type==='영화'?'movie':'tv',+w.id])})});
  const d=await r.json();if(!r.ok||d.error||!PAGE||PAGE.pid!==pid)return;if(!d.p_ok&&!Object.keys(d.w||{}).length)return;
  PAGE.hon={p:d.p_ok?d.p:null,w:d.w||{}};if(!PAGE.hon.p)delete PAGE.hon.p;
  const c=$('#cred');if(!c)return;const keep=c.querySelector('.cr-win.hold');c.outerHTML=credRoll(PAGE.name||'',PAGE.awards||[],ws,PAGE.prof);if(keep){const w=document.querySelector('#cred .cr-win');if(w)w.classList.add('hold')}bindCred()}catch(e){}}
function bindCred(){const w=document.querySelector('#cred .cr-win');if(!w)return;const pg=w.querySelector('.cr-pg');if(!pg)return;
 const h=pg.offsetHeight;if(h<=w.clientHeight+20){w.classList.add('still');return}
 w.style.setProperty('--crd',Math.max(20,Math.round(h/30))+'s');w.classList.add('run')}
document.addEventListener('click',e=>{const w=e.target.closest('[data-act="cr-toggle"]');if(!w||e.target.closest('a,button'))return;w.classList.toggle('hold')});

async function loadCostars(pid,name){let L=[];try{L=await rpc('costars',{pid,lim:12})||[]}catch(e){return}
 if(!PAGE||PAGE.pid!==pid)return;const box=$('#costar');if(!box||!L.length)return;
 try{await loadNames(L.map(x=>x.name))}catch(e){}
 if(!PAGE||PAGE.pid!==pid)return;
 const disp=n=>esc(dispName(n).replace(/\s*\(.*\)$/,''));
 box.innerHTML=`<div class="sh"><h2>${disp(name)} 님과 자주 함께한 배우</h2><span class="sub">같은 작품 주요 배역 기준</span></div>
 <div class="co">${L.map(x=>{const u=IMG['p:'+x.name]||x.photo||'',w=(x.works||[]).slice(0,3),h='#a/'+encodeURIComponent(x.name)+'~'+x.id;return `<div class="co-c"><a class="co-ph" href="${h}" aria-label="${disp(x.name)} 페이지"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc(x.name[0])}</a><a class="co-nm" href="${h}"><b>${disp(x.name)}</b></a><em>${x.n}편 함께</em><span class="co-w">${w.map(v=>v.id?`<button data-act="wk-open" data-m="${esc(v.m||'movie')}" data-id="${v.id}">${esc(v.t)}</button>`:`<span>${esc(v.t)}</span>`).join('')}</span></div>`}).join('')}</div>`;
 box.hidden=false;flowRow(box.querySelector('.co'),'.co-c',0.022)}
(function(){const f=bindFilmCarousel;bindFilmCarousel=function(){f.apply(this,arguments);bindCred();
 const tr=$('#fcTrack');if(!tr||tr._flow)return;const orig=[...tr.querySelectorAll('.fc-c')],N=orig.length;if(N<3)return;
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 /* 끝없이 흐르도록 카드 한 벌을 뒤에 복제(읽기 도구에서는 숨김) */
 if(!calm){orig.forEach(c=>{const k=c.cloneNode(true);k.classList.add('fc-dup');k.setAttribute('aria-hidden','true');k.querySelectorAll('button,a').forEach(x=>x.tabIndex=-1);tr.appendChild(k)});tr.classList.add('fc-run')}
 const cards=[...tr.querySelectorAll('.fc-c')],loopW=()=>cards[N].offsetLeft-cards[0].offsetLeft;
 const mark=()=>{const mid=tr.scrollLeft+tr.clientWidth/2;let b=0,bd=1e9;cards.forEach((c,i)=>{const d=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(d<bd){bd=d;b=i}});
  cards.forEach((c,i)=>{c.classList.toggle('on',i===b);c.classList.toggle('lf',i<b);c.classList.toggle('rt',i>b)});
  const ix=$('#fcIdx'),yr=$('#fcYr');if(ix)ix.textContent=(b%N)+1;if(yr)yr.textContent=cards[b].dataset.year||''};
 tr.addEventListener('scroll',()=>requestAnimationFrame(mark),{passive:true});mark();tr._flow=1;if(calm)return;
 let hold=0,pos=tr.scrollLeft,last=0;const stop=ms=>hold=Date.now()+ms;
 ['pointerdown','wheel','touchstart','keydown','focusin'].forEach(ev=>tr.addEventListener(ev,()=>stop(5000),{passive:true}));
 tr.addEventListener('mouseenter',()=>stop(1e9));tr.addEventListener('mouseleave',()=>stop(800));
 const fc=tr.closest('.fc');if(fc)fc.addEventListener('click',e=>{if(e.target.closest('.fc-b,.fc-y'))stop(6000)},true);
 const step=t=>{if(!document.body.contains(tr))return;const dt=last?Math.min(64,t-last):16;last=t;
  const r=tr.getBoundingClientRect(),vis=r.bottom>0&&r.top<innerHeight&&!document.hidden;
  if(Date.now()>hold&&vis){if(Math.abs(tr.scrollLeft-pos)>2)pos=tr.scrollLeft;pos+=dt*0.045;const L=loopW();if(L>0&&pos>=L)pos-=L;tr.scrollLeft=pos}else pos=tr.scrollLeft;
  requestAnimationFrame(step)};
 requestAnimationFrame(step)}})();

/* 가로 줄을 끊김 없이 천천히 흘리기(카드 한 벌 복제). 손대면 5초 멈춤, 마우스 올리면 멈춤 */
function flowRow(tr,sel,speed){if(!tr||tr._flow)return;const orig=[...tr.querySelectorAll(sel)],N=orig.length;tr._flow=1;
 if(N<3||matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(tr.scrollWidth<=tr.clientWidth+8)return;
 orig.forEach(c=>{const k=c.cloneNode(true);k.setAttribute('aria-hidden','true');k.querySelectorAll('button,a').forEach(x=>x.tabIndex=-1);tr.appendChild(k)});tr.classList.add('fc-run');
 const all=[...tr.querySelectorAll(sel)],loopW=()=>all[N].offsetLeft-all[0].offsetLeft;
 let hold=0,pos=tr.scrollLeft,last=0;const stop=ms=>hold=Date.now()+ms;
 ['pointerdown','wheel','touchstart','keydown','focusin'].forEach(ev=>tr.addEventListener(ev,()=>stop(5000),{passive:true}));
 tr.addEventListener('mouseenter',()=>stop(1e9));tr.addEventListener('mouseleave',()=>stop(800));
 const step=t=>{if(!document.body.contains(tr))return;const dt=last?Math.min(64,t-last):16;last=t;const r=tr.getBoundingClientRect(),vis=r.bottom>0&&r.top<innerHeight&&!document.hidden;
  if(Date.now()>hold&&vis){if(Math.abs(tr.scrollLeft-pos)>2)pos=tr.scrollLeft;pos+=dt*speed;const L=loopW();if(L>0&&pos>=L)pos-=L;tr.scrollLeft=pos}else pos=tr.scrollLeft;requestAnimationFrame(step)};
 requestAnimationFrame(step)}

/* 트리비아: 작품과 배우마다 모아 둔 사실, 누르면 그 작품, 배우, 판으로 */
const TV_IC={pair:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M12 20c0-3 2-5 4-5s6 2 6 5',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',globe:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20',ticket:'M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3zM14 4v12',mask:'M4 5h16v6a8 8 0 0 1-16 0zM8 10h2M14 10h2M9 15c2 1 4 1 6 0',star:'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z',vote:'M4 12l5 5L20 6',genre:'M4 4h16v16H4zM4 9h16M9 4v16',film:'M3 5h18v14H3zM7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4'};
function triviaHTML(L,title,inModal){if(!L||!L.length)return '';const go=inModal?' data-act="wk-go"':'';
 const lk=x=>x.a?`<a class="tv-l" href="#a/${encodeURIComponent(x.a)}"${go}>${esc(x.n||x.a)}</a>`:x.w?`<button class="tv-l" data-act="wk-open" data-m="${esc(x.w[0])}" data-id="${+x.w[1]}">《${esc(x.n||'')}》</button>`:x.tp?`<a class="tv-l hot" href="#${esc(x.tp)}"${go}>${esc(x.n||'')} 판</a>`:'';
 return `<div class="tv"><div class="tv-h"><b>${esc(title)}</b><small>${L.length}개</small></div><div class="tv-row">${L.map(x=>`<article class="tv-c"><i class="tv-i"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${TV_IC[x.i]||TV_IC.star}"/></svg></i><p>${esc(x.t)}</p>${(x.l||[]).length?`<div class="tv-ls">${x.l.map(lk).join('')}</div>`:''}</article>`).join('')}</div></div>`}
async function loadPersonTrivia(pid,name){let L=[];try{L=await rpc('person_trivia',{pid})||[]}catch(e){return}if(!PAGE||PAGE.pid!==pid||!L.length)return;
 const box=$('#trivia');if(!box)return;box.innerHTML=triviaHTML(L,`${dispName(name).replace(/\s*\(.*\)$/,'')} 님에 대해 알고 계셨나요`);box.hidden=false}
(function(){const f=renderWorkSheet;renderWorkSheet=function(){f.apply(this,arguments);const d=WK;if(!d)return;const key=d.media+':'+d.id;
 (d._tv?Promise.resolve(d._tv):rpc('work_trivia',{med:d.media,tid:+d.id})).then(L=>{d._tv=L||[];if(!WK||WK.media+':'+WK.id!==key||!L||!L.length)return;const box=$('#wkBox');if(!box||box.querySelector('.tv'))return;
  const at=box.querySelector('.wk-sec');const h=`<div class="wk-sec wk-tv">${triviaHTML(L,'이 작품, 알고 계셨나요',true)}</div>`;if(at)at.insertAdjacentHTML('beforebegin',h);else box.insertAdjacentHTML('beforeend',h)}).catch(()=>{})}})();

/* ===== 12/1 덕심 배합표: 팬이 배우를 배역 태그 비율로 정의(팬만 만들기, 투표와 점수에는 영향 없음) =====
   설계: 프로젝트 문서 dreamcasting/actor-take-design.md */
const DK={pid:null,d:null,sort:'hot',ed:null};
const DK_C={A:['#D4FF3A','#b6e62e','#98cc22','#7ab316'],B:['#7fd1ff','#5bb8f0','#3a9fe0','#1f86c9'],C:['#ffb36b','#f59a45','#e88127','#d4690f']};
const dkLab=id=>{for(const g of Object.keys(RTAG))for(const [k,l] of RTAG[g][1])if(k===id)return l;return id};
const dkGrp=id=>{for(const g of Object.keys(RTAG))if(RTAG[g][1].some(([k])=>k===id))return g;return 'A'};
function dkCol(id,i){const c=DK_C[dkGrp(id)];return c[i%c.length]}
const dkSort=mix=>Object.entries(mix||{}).map(([k,v])=>[k,+v]).sort((a,b)=>b[1]-a[1]);
function dkBar(mix){const L=dkSort(mix);return `<div class="dk-bar" role="img" aria-label="${L.map(([k,v])=>`${esc(dkLab(k))} ${v}%`).join(', ')}">${L.map(([k,v],i)=>`<i style="width:${v}%;background:${dkCol(k,i)}"></i>`).join('')}</div>`}
function dkLegend(mix,n){return `<ul class="dk-lg">${dkSort(mix).slice(0,n||5).map(([k,v],i)=>`<li><i style="background:${dkCol(k,i)}"></i>${esc(dkLab(k))}<b>${v}%</b></li>`).join('')}</ul>`}
function dkHTML(){const d=DK.d,name=PAGE.name,fan=!!(PAGE.fan&&PAGE.fan.isFan);if(!d)return `<section id="dks" class="dks"><p class="dl">덕심 배합표를 불러오는 중이에요</p></section>`;
 const avg={};(d.avg||[]).forEach(a=>avg[a.id]=a.pct);const mine=d.mine,others=(d.list||[]).filter(x=>!x.mine);
 return `<section id="dks" class="dks"><div class="sh"><h2>${esc(name)} 덕심 배합표</h2><span class="sub">${d.n?`팬 ${fmt(d.n)}명이 만들었어요`:'내가 생각하는 이 배우를 비율로 정의해요'}</span></div>
 ${d.n?`<div class="dk-avg"><small>팬들이 본 ${esc(name)}</small>${dkBar(avg)}${dkLegend(avg,4)}
  ${(d.names||[]).length?`<p class="dk-names">${d.names.slice(0,3).map(x=>`<span>"${esc(x.title)}" <b>${fmt(x.n)}명</b></span>`).join('')}</p>`:''}
  ${(d.camps||[]).length>1?`<p class="dk-camps">${d.camps.slice(0,4).map(c=>`<span>#${esc(c.l)}파 ${fmt(c.n)}명</span>`).join('')}</p>`:''}</div>`:''}
 ${mine?`<article class="dk-card mine"><header><small>내 배합표</small>${mine.title?`<b>"${esc(mine.title)}"</b>`:''}</header>${dkBar(mine.mix)}${dkLegend(mine.mix)}${mine.why?`<p>${esc(mine.why)}</p>`:''}
  <div class="dk-a"><button class="b sm" data-act="dkedit">고치기</button><button class="b sm buy" data-act="dkshare">카드로 공유</button></div></article>`
  :fan?`<button class="b buy dk-go" data-act="dkedit">내 배합표 만들기</button>`:`<div class="dk-gate"><p>팬이 되면 배합표를 만들 수 있어요</p><button class="b sm buy" data-act="follow" data-pid="${PAGE.pid}">팬 되기</button></div>`}
 ${others.length?`<div class="dk-bar2"><b>다른 팬의 배합표</b><span>${[['hot','공감순'],['new','최신순']].map(([k,l])=>`<button data-act="dksort" data-k="${k}" class="${DK.sort===k?'on':''}">${l}</button>`).join('')}</span></div>
  <div class="dk-list">${others.slice(0,12).map(x=>`<article class="dk-card"><header><small>${esc(x.nick)}</small>${x.title?`<b>"${esc(x.title)}"</b>`:''}</header>${dkBar(x.mix)}${dkLegend(x.mix,3)}${x.why?`<p>${esc(x.why)}</p>`:''}
   <div class="dk-a"><button class="lk${x.liked?' on':''}" data-act="dklike" data-id="${x.id}">공감 ${fmt(x.likes)}</button><button class="lk" data-act="dkrep" data-id="${x.id}">신고</button></div></article>`).join('')}</div>`:''}
 <p class="dl">팬이 만든 해석이에요. 실제 배우와 관계없고, 투표 결과에는 영향을 주지 않아요.</p></section>`}
function dkPaint(){const o=$('#dks');if(o)o.outerHTML=dkHTML()}
async function dkLoad(){if(!PAGE||PAGE.kind!=='a')return;const pid=PAGE.pid;try{const d=await rpc('take_list',{pid,srt:DK.sort});if(PAGE&&PAGE.pid===pid){DK.d=d;DK.pid=pid;dkPaint()}}catch(e){}}
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);try{if(!PAGE||PAGE.kind!=='a')return r;
 PAGE.fan=PAGE.fan||{};PAGE.fan.isFan=!!document.querySelector('#page [data-act="follow"]:not(.buy)');
 if(DK.pid!==PAGE.pid)DK.d=null;if(!$('#dks')){const at=$('#fz');if(at)at.insertAdjacentHTML('afterend',dkHTML())}dkLoad()}catch(e){console.error(e)}return r}})();
/* 만들기 시트: 재료 2~5개, 비율 5% 단위, 합은 늘 100 */
function dkNorm(m,keep){const ks=Object.keys(m);if(!ks.length)return m;let s=ks.reduce((a,k)=>a+m[k],0);const others=ks.filter(k=>k!==keep);
 let diff=100-s,guard=200;while(diff!==0&&guard-->0){const step=diff>0?5:-5;const pool=others.filter(k=>step>0?m[k]<95:m[k]>5);if(!pool.length)break;
  pool.sort((a,b)=>step>0?m[a]-m[b]:m[b]-m[a]);m[pool[0]]+=step;diff-=step}
 if(diff!==0&&keep){m[keep]+=diff}return m}
function dkSpread(ks){const m={},n=ks.length;if(!n)return m;const base=Math.floor(100/n/5)*5;ks.forEach(k=>m[k]=base);let r=100-base*n;for(const k of ks){if(r<=0)break;m[k]+=5;r-=5}return m}
function dkEdHTML(){const e=DK.ed,ks=Object.keys(e.mix);
 return `<div class="s1sh-in dk-ed"><header><h3>${esc(PAGE.name)} 덕심 배합표</h3><button data-act="dkx" aria-label="닫기">닫기</button></header>
 <p class="dl">재료를 2~5개 고르고 비율을 정해요. 합은 늘 100%로 맞춰져요.</p>
 ${Object.keys(RTAG).map(g=>`<div class="dk-grp"><small>${esc(RTAG[g][0])}</small><div>${RTAG[g][1].map(([k,l])=>`<button data-act="dktag" data-k="${k}" class="${k in e.mix?'on':''}">${esc(l)}</button>`).join('')}</div></div>`).join('')}
 <div class="dk-sl">${ks.length?ks.map((k,i)=>`<label><span><i style="background:${dkCol(k,i)}"></i>${esc(dkLab(k))}</span><input type="range" min="5" max="95" step="5" value="${e.mix[k]}" data-k="${k}" aria-label="${esc(dkLab(k))} 비율"><b>${e.mix[k]}%</b></label>`).join(''):'<p class="dl">위에서 재료를 골라 주세요</p>'}</div>
 ${ks.length?dkBar(e.mix):''}
 <input id="dkTitle" maxlength="14" placeholder="해석 이름 (예: 확신의 북부대공상)" value="${esc(e.title||'')}"><input id="dkWhy" maxlength="80" placeholder="한 줄 이유 (선택)" value="${esc(e.why||'')}">
 <button class="b buy" data-act="dksave"${ks.length<2?' disabled':''}>저장하기</button></div>`}
function dkEdPaint(){let el=$('#dkSheet');if(!el){el=document.createElement('div');el.id='dkSheet';el.className='s1sh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el)el.classList.remove('on')});
  el.addEventListener('input',e=>{const t=e.target;if(t.id==='dkTitle'){DK.ed.title=t.value;return}if(t.id==='dkWhy'){DK.ed.why=t.value;return}
   if(t.type==='range'){DK.ed.mix[t.dataset.k]=+t.value;dkNorm(DK.ed.mix,t.dataset.k);el.querySelectorAll('.dk-sl input').forEach(i=>{i.value=DK.ed.mix[i.dataset.k];i.nextElementSibling.textContent=DK.ed.mix[i.dataset.k]+'%'});const b=el.querySelector('.dk-ed>.dk-bar');if(b)b.outerHTML=dkBar(DK.ed.mix)}})}
 const ae=document.activeElement&&document.activeElement.id;el.innerHTML=dkEdHTML();el.classList.add('on');if(ae){const x=$('#'+ae);if(x)x.focus()}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="dk"]');if(!b)return;const a=b.dataset.act;
 if(a==='dksort'){e.preventDefault();DK.sort=b.dataset.k;dkLoad();return}
 if(a==='dkedit'){e.preventDefault();if(needLogin())return;const m=DK.d&&DK.d.mine;let mix;
  if(m)mix={...m.mix};else{const pt=((PAGE.fan&&PAGE.fan.ptags)||[]).slice(0,3).map(x=>x.id);mix=dkSpread(pt.length>=2?pt:['sweet','noble'])}
  for(const k in mix)mix[k]=+mix[k];DK.ed={mix,title:m?m.title:'',why:m?m.why:''};dkEdPaint();track&&track('duksim_edit',{m:{pid:PAGE.pid}});return}
 if(a==='dkx'){$('#dkSheet').classList.remove('on');return}
 if(a==='dktag'){const k=b.dataset.k,mix=DK.ed.mix;if(k in mix){delete mix[k]}else{if(Object.keys(mix).length>=5){toast('재료는 5개까지 고를 수 있어요');return}mix[k]=5}
  DK.ed.mix=dkSpread(Object.keys(mix));dkEdPaint();return}
 if(a==='dksave'){const mix=DK.ed.mix;if(Object.keys(mix).length<2){toast('재료를 2개 이상 골라 주세요');return}b.disabled=true;
  try{await rpc('take_set',{pid:PAGE.pid,mx:mix,ttl:DK.ed.title||null,wy:DK.ed.why||null});$('#dkSheet').classList.remove('on');toast('덕심 배합표를 저장했어요');track&&track('duksim_save',{m:{pid:PAGE.pid,n:Object.keys(mix).length}});await dkLoad()}catch(err){toast(errMsg(err));b.disabled=false}return}
 if(a==='dklike'){if(needLogin())return;try{await rpc('take_like',{tid:+b.dataset.id});await dkLoad()}catch(err){toast(errMsg(err))}return}
 if(a==='dkrep'){if(needLogin())return;if(!confirmSoft(b,'이 배합표를 신고할까요?','한 번 더 누르면 신고해요'))return;try{await rpc('take_report',{tid:+b.dataset.id});toast('신고했어요. 3건이 모이면 숨겨져요');await dkLoad()}catch(err){toast(errMsg(err))}return}
 if(a==='dkshare'){const m=DK.d&&DK.d.mine;if(!m)return;shOpen('duksim',{canvas:dkCanvas(m),name:PAGE.name,title:m.title||''});return}
});
/* 공유 카드(글자 카드, 배우 사진 없음) */
function dkCanvas(m){const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d'),X=72,W=SH_W-144;
 c.fillStyle='#0b0b0b';c.fillRect(0,0,SH_W,SH_H);c.fillStyle='#D4FF3A';c.fillRect(0,0,SH_W,14);c.font=`800 34px ${SH_F}`;c.fillText('DREAMCASTING 광장',X,110);
 let y=220;c.fillStyle='#a8a8a8';c.font=`600 38px ${SH_F}`;c.fillText(`${shNm(PAGE.name)} 덕심 배합표`,X,y);y+=110;
 if(m.title){c.fillStyle='#ffffff';const s=shFit(c,`"${m.title}"`,W,96,900);c.fillText(`"${m.title}"`,X,y);y+=s+40}
 const L=dkSort(m.mix);let bx=X;L.forEach(([k,v],i)=>{const w=W*v/100;c.fillStyle=dkCol(k,i);c.fillRect(bx,y,w-4,56);bx+=w});y+=120;
 L.forEach(([k,v],i)=>{c.fillStyle=dkCol(k,i);c.fillRect(X,y-34,30,30);c.fillStyle='#ffffff';c.font=`700 44px ${SH_F}`;c.fillText(dkLab(k),X+54,y);c.fillStyle='#D4FF3A';c.font=`900 48px ${SH_F}`;const t=v+'%';c.fillText(t,SH_W-X-c.measureText(t).width,y);y+=82});
 if(m.why){c.fillStyle='#cfcfcf';c.font=`500 36px ${SH_F}`;y=shWrap(c,m.why,X,y+20,W,52,2)}
 c.fillStyle='#8f8f8f';c.font=`500 28px ${SH_F}`;c.fillText('팬이 만든 해석이에요. 실제 배우와 관계없어요',X,SH_H-250);
 c.fillStyle='#1d1d1d';c.fillRect(X,SH_H-190,W,120);c.fillStyle='#ffffff';c.font=`700 38px ${SH_F}`;c.fillText('너의 덕심 배합은?',X+36,SH_H-118);
 c.fillStyle='#a8a8a8';c.font=`500 28px ${SH_F}`;const host=location.host+location.pathname.replace(/index\.html$/,'');c.fillText(host,SH_W-X-36-c.measureText(host).width,SH_H-118);return cv}
(function(){const f=shText;shText=function(kind,d,code){if(kind!=='duksim')return f.apply(this,arguments);const base=location.origin+location.pathname.replace(/index\.html$/,''),url=(code?`${base}?invite=${code}`:base)+'#a/'+encodeURIComponent(d.name);
 const t=`내가 본 ${shNm(d.name)}${d.title?`은 "${d.title}"`:''}. 너의 덕심 배합은?`;return {text:code?`${t} 초대 코드 ${code}`:t,url}}})();
