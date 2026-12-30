/* 배우 페이지 팬 참여: 오늘의 응원, 대표작 투표, 이 배역 어때요 */
IC.crown='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/></svg>';
function fanZone(pid,name){const F=PAGE.fan||{};const fans=F.fans||[],mem=!!PAGE.died;/* 12/16 밤: 세상을 떠난 배우는 응원 대신 함께 기억하기, 순위와 응원 왕 같은 경쟁 표현은 뺌 */
 return `<section class="fz" id="fz">
 <div class="cheer">
  <button class="cheer-b${F.mine?' on':''}" data-act="cheer" data-pid="${pid}" ${F.mine?'aria-pressed="true"':''}>${IC.heart}<b>${mem?(F.mine?'오늘 함께 기억했어요':'오늘 함께 기억하기'):F.mine?'오늘 응원 완료':'오늘의 응원 보내기'}</b><small>${mem?(F.mine?'내일 또 들러 주세요':'하루 한 번, 기억하는 마음을 남겨요'):F.mine?'내일 또 와 주세요':'하루 한 번'}</small></button>
  ${/* 12/23: 응원이 5번 미만이면 숫자 대신 말로, 순위는 5명 넘게 겨루는 10위 안일 때만 */(()=>{const c=[+F.today>=LOWN?[fmt(F.today),mem?'오늘 함께 기억':'오늘 응원']:0,+F.week>=LOWN?[fmt(F.week),'이번 주']:0,!mem&&+F.week>=LOWN&&F.rank&&F.rank<=10&&+F.ranked>=LOWN?[F.rank+'위',`주간 응원 랭킹 (${fmt(F.ranked)}명 중)`]:0,[(F.streak||0)+'일',mem?'내가 함께한 날':'내 연속 응원']].filter(Boolean);
   if(c.length===1&&+F.week>0&&!mem)c.unshift(['함께','이번 주에도 팬이 응원했어요']);return `<div class="cheer-st" style="grid-template-columns:repeat(${c.length},minmax(0,1fr))">${c.map(x=>`<span><b class="num">${x[0]}</b><small>${x[1]}</small></span>`).join('')}`})()}
  </div>
 </div>
 ${mem||(fans.length&&fans.length<3)?'':fans.length?`<div class="fz-fans"><small>이번 달 ${esc(name)} 응원 왕</small>${fans.map((f,i)=>`<a${f.priv?'':` href="#u/${encodeURIComponent(f.nick)}"`}><span class="fz-rk">${i+1}</span>${esc(f.nick)}<em>${f.n}일</em></a>`).join('')}</div>`:`<p class="dl" style="margin:8px 0 0">아직 이번 달 응원 기록이 없어요. 첫 응원 왕이 되어 보세요.</p>`}
 </section>`}
/* ===== 12/1 "OO 님, 이 배역 어때요?": 투표 중(이미 후보) / 맞춤 추천(배우의 결과 겹치는 배역) =====
   설계: 프로젝트 문서 dreamcasting/actor-to-role-board-design.md (2단계에서 팬 추천 탭 추가) */
function dreamPick(){const L=(PAGE.fan&&PAGE.fan.dream)||[],fit=L.filter(r=>(r.why||[]).length);return {list:fit.length?fit:L,fallback:!fit.length}}
function dreamRoles(pid,name){const {list,fallback}=dreamPick();if(!list.length)return `<p class="empty3">지금 ${esc(name)} 님에게 추천할 만한, 투표 중인 배역이 없어요</p>`;
 return `${fallback?`<p class="dl" style="margin:0 0 8px">아직 ${esc(name)} 님의 결을 알 만한 기록이 적어서, 성별과 국적권이 맞는 배역을 마감 순으로 보여 드려요</p>`:''}
 <div class="dream">${list.map(r=>`<article class="dr"${r.poster?` style="--bg:url('${esc(r.poster)}')"`:''}><div class="dr-t"><small>${esc(r.title)}</small><b>${esc(chS(r.ch||''))} 역</b><span>${r.orig?`원작 ${esc(r.orig)}, `:''}후보 ${r.cands}명</span>
  ${(r.why||[]).length?`<div class="dr-why"><em>어울리는 이유</em>${r.why.slice(0,3).map(g=>`<button data-act="rctag" data-t="${esc(g.id)}">#${esc(g.l)}</button>`).join('')}</div>`:''}</div>
  <div class="dr-a"><button class="b sm buy" data-act="dream-add" data-rid="${r.rid}" data-nm="${esc(name)}">후보로 올리기</button><a class="b sm" href="#${esc(r.tid)}">배역 보기</a></div></article>`).join('')}</div>
 <p class="dl">후보로 올리면 내 한 표가 함께 들어가요</p>`}
function roleHub(pid,name,open,done,raceCard,cast){const F=PAGE.fan||{},pt=F.ptags||[],nd=dreamPick().list.length,k0=open.length?'race':'fit';
 /* 12/23 David: 세상을 떠난 배우에게는 새 배역을 권하지 않고 남은 기록만 */
 if(PAGE.died){const L=[...open,...done];return `<section id="dream" class="rh"><div class="sh"><h2>캐스트버스에 남은 배역</h2></div>${L.length?`<div class="races">${L.map(raceCard).join('')}</div>`:cast.length?'':`<p class="empty3">캐스트버스에 남은 배역 기록이 없어요</p>`}
  ${cast.length?`<p class="sub" style="margin-top:8px">캐스트버스에서 확정된 캐스팅: ${cast.map(c=>`<a href="#${esc(c.topic_id)}">${esc(c.title)} ${esc(c.ch)}</a>`).join(', ')}</p>`:''}</section>`}
 return `<section id="dream" class="rh"><div class="sh"><h2>${esc(name)} 님, 이 배역 어때요?</h2><span class="sub">어울리는 배역을 찾고 표를 모아요</span></div>
 ${pt.length?`<p class="rh-dna"><small>${esc(name)} 님의 결</small>${pt.map(g=>`<button data-act="rctag" data-t="${esc(g.id)}">#${esc(g.l)}</button>`).join('')}</p>`:''}
 <nav class="rh-tabs" role="tablist"><button role="tab" data-act="rhtab" data-k="race" class="${k0==='race'?'on':''}">투표 중 <b>${open.length}</b></button><button role="tab" data-act="rhtab" data-k="fit" class="${k0==='fit'?'on':''}">맞춤 추천 <b>${nd}</b></button></nav>
 <div class="rh-p${k0==='race'?' on':''}" data-k="race"><div class="races">${open.map(raceCard).join('')||`<p class="empty3">아직 투표가 열린 배역 후보가 아니에요. 맞춤 추천에서 ${esc(name)} 님을 후보로 올려 보세요.</p>`}</div>
  ${done.length?`<details class="talk"><summary>지난 레이스 ${done.length}개</summary><div class="races">${done.map(raceCard).join('')}</div></details>`:''}
  ${cast.length?`<p class="sub" style="margin-top:8px">캐스트버스에서 확정된 캐스팅: ${cast.map(c=>`<a href="#${esc(c.topic_id)}">${esc(c.title)} ${esc(c.ch)}</a>`).join(', ')}</p>`:''}</div>
 <div class="rh-p${k0==='fit'?' on':''}" data-k="fit">${dreamRoles(pid,name)}</div></section>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rhtab"]');if(!b)return;e.preventDefault();const box=b.closest('.rh');
 box.querySelectorAll('.rh-tabs button').forEach(x=>x.classList.toggle('on',x===b));box.querySelectorAll('.rh-p').forEach(p=>p.classList.toggle('on',p.dataset.k===b.dataset.k));try{track('actor_rh_tab',{m:{k:b.dataset.k}})}catch(x){}});

/* ===== 팬 토론: 대댓글 1단계, 배역 붙이기, 공감순과 최신순 ===== */
const FT={sort:'hot',f:'all',open:new Set(),posts:[]};
/* 12/16 밤 David: 팬 토론 주제(연기 결, 대표작, 덕심 배합표, 배역, 자유). 예전 글은 배역이 있으면 배역, 없으면 자유 */
const FT_TP=[['rt','연기 결'],['best','대표작'],['dks','덕심 배합표'],['role','배역'],['free','자유']];
const ftTopic=x=>x.topic||(x.role_id?'role':'free');
function ftPh(tp,name){return {rt:`${name} 님의 연기 결, 어떻게 보세요?`,best:`이 작품을 대표작으로 꼽는 이유를 들려주세요`,dks:`내가 보는 ${name} 님, 어떤 배합인가요?`,role:`${name} 님이 어울릴 배역 이야기를 남겨 주세요`}[tp]||`${name} 님에 대해 하고 싶은 이야기를 남겨 주세요`}
/* 배역 붙이기: 이 배우가 후보인 열린 배역 + 후보로 올려 볼 배역 5개 */
function ftRoleOpts(){const seen=new Set(),A=[],B=[];(PAGE.open||[]).forEach(r=>{const id=+r.role_id;if(id&&!seen.has(id)){seen.add(id);A.push({rid:id,title:r.title,ch:r.ch})}});
 (((PAGE.fan||{}).dream)||[]).forEach(r=>{const id=+r.rid;if(id&&!seen.has(id)&&B.length<5){seen.add(id);B.push({rid:id,title:r.title,ch:r.ch})}});
 const o=x=>`<option value="${+x.rid}">《${esc(x.title)}》 ${esc(chS(x.ch||''))} 역</option>`,nm=esc(dnS(PAGE.name||''));
 return `<option value="">배역 없이</option>${A.length?`<optgroup label="${nm} 님이 후보인 배역">${A.map(o).join('')}</optgroup>`:''}${B.length?`<optgroup label="후보로 올려 볼 배역">${B.map(o).join('')}</optgroup>`:''}`}
function fanTalkHTML(pid,name){if(PAGE&&PAGE.died){FT.f='all';FT.tp='free'}const P=FT.posts,roots=P.filter(x=>!x.parent_id),kids={};P.filter(x=>x.parent_id).forEach(x=>(kids[x.parent_id]=kids[x.parent_id]||[]).push(x));
 if(FT.f==='etc')FT.f='free';if(!FT.tp)FT.tp='free';let L=roots.filter(x=>FT.f==='all'||ftTopic(x)===FT.f);
 L=L.slice().sort(FT.sort==='new'?(a,b)=>new Date(b.created_at)-new Date(a.created_at):(a,b)=>(b.likes+(kids[b.id]||[]).length)-(a.likes+(kids[a.id]||[]).length)||new Date(b.created_at)-new Date(a.created_at));
 const opts=PAGE.roleOpts||[];
 const item=(x,reply)=>`<li class="${reply?'re':''}"><small>${esc(x.nickname)}${x.is_fan?' <span class="pick">팬</span>':''}, ${new Date(x.created_at).toLocaleDateString('ko-KR')}</small>
  ${FT.f==='all'&&['rt','best','dks'].includes(ftTopic(x))?`<span class="ft-tp">${(FT_TP.find(t=>t[0]===ftTopic(x))||[])[1]}</span>`:''}${x.role_id&&x.role_ch?`<a class="ft-role" href="#${esc(x.role_tid)}">《${esc(x.role_title||'')}》 ${esc(chS(x.role_ch))} 역</a>`:''}
  <p>${esc(x.body)}</p><div class="ft-a"><button class="lk" data-act="fanlike" data-id="${x.id}">공감 ${fmt(x.likes)}</button>${reply?'':`<button class="lk" data-act="ftre" data-id="${x.id}">답글${(kids[x.id]||[]).length?` ${(kids[x.id]||[]).length}`:''}</button>`}<button class="lk ft-rp" data-act="postrep" data-k="fan" data-id="${x.id}">신고</button></div>
  ${reply?'':`${(kids[x.id]||[]).length&&FT.open.has(x.id)?`<ul class="cm ft-kids">${kids[x.id].slice().sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)).map(k=>item(k,true)).join('')}</ul>`:''}
  ${FT.open.has(x.id)?`<div class="talkf ft-rf"><input type="text" id="fr${x.id}" maxlength="280" placeholder="답글 쓰기"><button class="b sm" data-act="fanreply" data-pid="${pid}" data-id="${x.id}">등록</button></div>`:''}`}</li>`;
 return `<section id="fanTalk"><div class="sh"><h2>팬 토론</h2><span class="sub">${fmt(roots.length)}개</span></div>
  <div class="ft-w"><small class="ft-cap">어떤 이야기인가요?</small><div class="ft-tps" role="radiogroup" aria-label="이야기 주제">${FT_TP.map(([k,l])=>`<button data-act="fttp" data-k="${k}" class="${FT.tp===k?'on':''}" role="radio" aria-checked="${FT.tp===k}">${l}</button>`).join('')}</div><textarea id="fanTx" maxlength="280" rows="2" placeholder="${esc(ftPh(FT.tp,name))}"></textarea>
  <div class="ft-wr">${FT.tp==='role'?`<select id="fanRole" aria-label="배역 붙이기">${ftRoleOpts()}</select>`:'<span></span>'}<button class="b sm buy" data-act="fanpost" data-pid="${pid}">올리기</button></div></div>
  <div class="ft-bar"><span class="ft-fs">${[['all','전체'],...FT_TP].map(([k,l])=>`<button data-act="ftf" data-k="${k}" class="${FT.f===k?'on':''}">${l}</button>`).join('')}</span>
   <span>${[['hot','공감순'],['new','최신순']].map(([k,l])=>`<button data-act="fts" data-k="${k}" class="${FT.sort===k?'on':''}">${l}</button>`).join('')}</span></div>
  <ul class="cm ft-l">${L.map(x=>item(x,false)).join('')||'<li class="empty3">첫 글을 남겨 주세요</li>'}</ul></section>`}
function ftPaint(){const o=$('#fanTalk');if(o&&PAGE&&PAGE.kind==='a')o.outerHTML=fanTalkHTML(PAGE.pid,PAGE.name)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="ftf"],[data-act="fts"],[data-act="ftre"],[data-act="fttp"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 const keep=a==='fttp'?(($('#fanTx')||{}).value||''):'';
 if(a==='fttp'){FT.tp=b.dataset.k;ftPaint();const t=$('#fanTx');if(t){t.value=keep;t.focus()}return}
 if(a==='ftf'){FT.f=b.dataset.k;if(FT.f!=='all')FT.tp=FT.f}else if(a==='fts')FT.sort=b.dataset.k;else{const id=+b.dataset.id;if(FT.open.has(id))FT.open.delete(id);else FT.open.add(id)}
 ftPaint();if(a==='ftre'){const i=$('#fr'+b.dataset.id);if(i)i.focus()}});
function bestWorks(name){const F=PAGE.fan||{},B=F.best||[],tot=F.best_total||0;
 return `<section id="bestw"><div class="sh"><h2>팬이 뽑은 ${esc(name)} 대표작</h2>${tot>=LOWN?`<span class="sub">${fmt(tot)}명 참여</span>`:''}</div>
 ${B.length?`<ol class="bw">${B.map((b,i)=>{const pct=tot?b.n/tot:0,mine=+F.my_best===+b.tmdb_id;return `<li class="${mine?'mine':''}"><button data-act="wk-open" data-m="${esc(b.media)}" data-id="${b.tmdb_id}" class="bw-p">${b.poster?`<img src="${esc(b.poster)}" alt="" loading="lazy">`:''}</button><div><b>${i+1}. ${esc(b.title)}</b>${mine?' <span class="pick">내 픽</span>':''}<div class="vb"><span><i style="width:${(pct*100).toFixed(1)}%"></i></span><b>${(pct*100).toFixed(0)}% ${fmt(b.n)}명</b></div></div></li>`}).join('')}</ol>`:'<p class="empty3">작품 옆 왕관을 눌러 첫 대표작을 골라 주세요</p>'}
 </section>`}
function refreshFan(){if(!PAGE||PAGE.kind!=='a')return;const name=PAGE.name;
 const z=$('#fz');if(z)z.outerHTML=fanZone(PAGE.pid,name);
 const bw=$('#bestw');if(bw)bw.outerHTML=bestWorks(name);
 const dr=$('#dream .rh-p[data-k="fit"]');if(dr)dr.innerHTML=dreamRoles(PAGE.pid,name);
 document.querySelectorAll('.fc-best').forEach(b=>{const w=PAGE.works[+b.dataset.i];b.classList.toggle('on',!!(w&&PAGE.fan&&+PAGE.fan.my_best===+w.id))})}
function burst(el){const r=el.getBoundingClientRect();for(let i=0;i<14;i++){const s=document.createElement('span');s.className='burst';s.textContent='♥';const a=Math.random()*Math.PI*2,d=50+Math.random()*70;
 s.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-30}px;font-size:${12+Math.random()*14}px`;document.body.appendChild(s);setTimeout(()=>s.remove(),900)}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
 if(a==='cheer'){if(!USER){const pid=+b.dataset.pid;if(gCheerToday(pid)){toast('오늘 응원은 이미 보냈어요. 내일 또 만나요');return}burst(b);b.classList.add('on');try{const r=await rpc('cheer_guest',{pid,p_sid:(typeof SID!=='undefined'&&SID)||localStorage.getItem('dcSid')||''});gCheerSet(pid);track('cheer',{m:{pid,guest:1}});PAGE.fan=Object.assign(PAGE.fan||{},r||{},{mine:true});try{refreshFan()}catch(x){}toast(PAGE.fan.streak>1?`${PAGE.fan.streak}일 연속 응원 중이에요`:'응원을 보냈어요')}catch(err){b.classList.remove('on');toast(/rate_limited/.test(String(err&&err.message))?'오늘은 이 기기에서 응원을 더 보낼 수 없어요':errMsg(err))}return}if(needLogin())return;if(PAGE.fan&&PAGE.fan.mine){toast('오늘 응원은 이미 보냈어요. 내일 또 만나요');return}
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
 const ew=((PAGE&&PAGE.etcWorks)||[]).filter(w=>w&&w.title);
 if(!ws.length&&!(awards||[]).length&&!ew.length)return '';
 const yrs=ws.map(w=>+w.year).filter(y=>y>1900&&y<=NOW_Y),y0=yrs.length?Math.min(...yrs):null;
 const disp=esc(dnS(ORIG[name]||name));
 const mOf=w=>w.type==='영화'?'movie':'tv';
 /* 본인 수상: 수상 정보를 받았으면 작품 id로, 아직이면 작품명으로 붙임. 작품과 이어지지 않는 상은 맨 끝에 따로 */
 const mine={},etc=[];
 if(H&&H.p){H.p.forEach(a=>{const w=a.id?ws.find(x=>+x.id===+a.id&&mOf(x)===a.m):(a.wk?crFind(ws,a.wk):null);if(w)(mine[w.id]=mine[w.id]||[]).push(a);else etc.push(a)})}
 else (awards||[]).filter(a=>a&&a.name).forEach(a=>{const w=a.work?crFind(ws,a.work):null;const x={n:a.name,y:a.year||''};if(w)(mine[w.id]=mine[w.id]||[]).push(x);else etc.push(Object.assign(x,a.work?{wk:a.work}:{}))});
 /* 12/5: 작품상은 주요 출연작만 셈. 드라마 1~2화 게스트, 영화 크레딧 16번째 아래 단역은 그 작품의 작품상을 배우 기록으로 올리지 않음 */
 const major=w=>w.type==='드라마'?(w.ep==null||+w.ep>=3):(w.ord==null||+w.ord<=15);
 const hon=w=>(major(w)&&H&&H.w&&H.w[mOf(w)+':'+w.id])||[];
 const nAw=Object.values(mine).reduce((s,x)=>s+x.length,0)+etc.length,nHon=ws.filter(w=>hon(w).length).length;
 const lau=`<i class="ic">${IC.laurel}</i>`,star='<i class="ic st">★</i>';
 const row=w=>{const m=mOf(w),ch=(c=>w.chk&&c&&!/[가-힣]/.test(c)?`${c} (${w.chk})`:c)(crClean(w.ch)),tp=crTopic(w),pi=(PAGE&&PAGE.works||[]).indexOf(w),wb=`data-act="wk-open" data-m="${m}" data-id="${w.id}"${pi>=0?` data-i="${pi}"`:''}`,i=ws.indexOf(w),my=mine[w.id]||[],hw=hon(w);
  return `<div class="cr-it cw${my.length?' won':''}${hw.length?' hon':''}">
  <button class="cr-po" ${wb} aria-label="${esc(w.title)} 자세히${my.length?', 수상작':''}">${my.length?`<span class="cr-po-aw" aria-hidden="true">${lau}</span>`:''}${w.poster?`<img src="${esc(String(w.poster).replace(/\/t\/p\/w(92|154|185)\//,'/t/p/w342/'))}" alt="" loading="lazy">`:`<span>${esc(w.title.slice(0,6))}</span>`}</button>
  <div class="cr-tx"><em>${esc(w.year||(+w.votes>0?'':'공개 예정'))}${(w.year?+w.year<=NOW_Y:+w.votes>0)?`<button class="cr-rate" ${wb}>☆ 연기 평가</button>`:''}</em><button class="cr-ln b1" ${wb}>${esc(w.title)}</button>
   ${ch?(tp?`<a class="cr-ln" href="#${esc(tp.id)}" title="캐스트버스의 ${esc(tp.title)} 가상 캐스팅">${esc(ch)} 역</a>`:`<button class="cr-ln" ${wb}>${esc(ch)} 역</button>`):''}${w.type==='드라마'&&w.ep>0&&w.ep<3?`<small class="cr-ep">${w.ep}화 출연</small>`:''}
   ${my.map(a=>`<span class="cr-aw me">${lau}${esc(a.n)}${a.y?` <small>${esc(a.y)}</small>`:''}</span>`).join('')}
   ${hw.map(a=>`<span class="cr-aw wk">${star}작품 수상: ${esc(a.n)}${a.y?` <small>${esc(a.y)}</small>`:''}</span>`).join('')}
   <span class="cr-act">${heartBtn(m,w.id,w.title,w.year,w.poster,'person:'+pid)}<button class="fc-best${PAGE&&PAGE.fan&&+PAGE.fan.my_best===+w.id?' on':''}" data-act="best" data-i="${i}" aria-label="${esc(w.title)} 대표작으로 뽑기" title="대표작으로 뽑기">${IC.crown}</button></span>
  </div></div>`};
 const list=ws.slice().sort((a,b)=>(+b.year||9999)-(+a.year||9999));
 /* 12/10 David: TMDB에 아직 없는 공식 출연 확정 작품(확정 보도, 오보로 거른 것 제외). TMDB에 같은 제목이 올라오면 서버가 빼서 TMDB 줄로 넘어감 */
 /* 12/10 밤 리뷰(PR #52): 확정 보도는 관리자 확인 전이라 기사 출처가 있는 줄만, "출연 보도"로 표시(오보 방지) */
 const upN=t=>String(t||'').replace(/[^가-힣A-Za-z0-9]/g,'').toLowerCase();
 /* 기사 제목에 배우 이름과 작품 제목이 모두 있고 1년 안의 보도만(묶음 기사의 잘못된 연결, 이미 공개된 작품 거르기) */
 const up=((window.PUP&&PUP.pid===pid&&PUP.list)||[]).filter(u=>u&&u.url&&Date.now()-(Date.parse(u.at||'')||0)<365*864e5&&upN(u.nt).includes(upN(u.title))&&upN(u.nt).includes(upN(name)));
 const upRow=u=>`<div class="cr-it aw cr-up"><em>출연 보도</em><b>${esc(u.title)}</b>${u.ch?`<span>${esc(u.ch)} 역</span>`:''}<small>공개 전, <a href="${esc(goURL('','news','film_up',u.url))}" target="_blank" rel="noopener">${esc(u.src||'보도')}</a></small></div>`;
 const body=`<div class="cr-name"><small>starring</small><b>${disp}</b></div>
  ${up.length?`<div class="cr-sec"><b>출연 보도</b><small> 기사 기준, 공식 발표 전일 수 있어요</small></div>${up.slice(0,6).map(upRow).join('')}`:''}
  ${list.length?`<div class="cr-sec"><b>필모그래피</b></div>${list.map(row).join('')}`:`<div class="cr-sec"><b>필모그래피</b></div><div class="cr-it aw cr-pre"><b>연기 데뷔 전</b><span>아직 드라마, 영화 연기 출연작이 없어요. 첫 배역을 상상해 보세요</span></div>`}
  ${ew.length?`<div class="cr-sec"><b>기타 출연</b><small> 공연, 다큐, 본인 출연</small></div>${ew.slice().sort((a,b)=>(+b.year||9999)-(+a.year||9999)).slice(0,12).map(w=>`<div class="cr-it aw cr-nf"><em>${esc(w.year||'')}</em><button class="cr-ln b1" data-act="wk-open" data-m="${w.type==='영화'?'movie':'tv'}" data-id="${w.id}">${esc(w.title)}</button><small>${w.nf==='music'?'공연 실황':w.nf==='doc'?'다큐':'본인 출연'}</small></div>`).join('')}`:''}
  ${etc.length?`<div class="cr-sec">${lau}<b>그 밖의 수상</b></div>${etc.map(a=>`<div class="cr-it aw"><em>${esc(a.y||'')}</em><b>${esc(a.n)}</b>${a.wk?`<span>《${esc(a.wk)}》</span>`:''}</div>`).join('')}`:''}
  <div class="cr-end"><small>and many more to come</small></div>`;
 return `<section class="cred" id="cred"><div class="cr-stat">
  ${nAw?`<span class="gold">${lau}<b class="num">${nAw}</b><small>개인 수상</small></span>`:''}
  ${ws.length?`<span><b class="num">${(prof&&prof.n_works)||ws.length}</b><small>작품</small></span>`:`<span><b>연기 데뷔 전</b><small>연기 출연작</small></span>`}
  ${nHon?`<span class="gold"><i class="ic st">★</i><b class="num">${nHon}</b><small>수상한 출연작</small></span>`:(prof&&prof.first_year||y0)?`<span><b class="num">${prof&&prof.first_year||y0}</b><small>첫 작품</small></span>`:''}</div>
  <div class="cr-win" data-act="cr-toggle" role="region" aria-label="${disp} 필모그래피와 수상 크레딧, 눌러서 멈춤"><div class="cr-roll"><div class="cr-pg">${body}</div><div class="cr-pg" aria-hidden="true">${body}</div></div></div>
  <p class="cr-src">누르면 멈춰요. 포스터와 작품명은 작품 상세로, 배역은 판이나 작품 상세로. 수상: 한국어 위키백과, Wikidata, 수상 보도, 출연작: TMDB${prof&&prof.tmdb?`, <a href="${esc(goURL('','tmdb','actor_tmdb',prof.tmdb))}" target="_blank" rel="noopener">TMDB 전체 필모</a>`:''}</p>
  ${prof&&prof.bio?`<div class="cr-bio"><b>소개</b><p class="bio">${esc(prof.bio)}</p>${prof.bio_tr?'<small>TMDB의 영어 소개를 한국어로 옮긴 글이에요</small>':''}</div>`:''}</section>`}
async function loadHonors(pid,prof){const tp=prof&&prof.tmdb&&(String(prof.tmdb).match(/person\/(\d+)/)||[])[1];const ws=(PAGE&&PAGE.works)||[];
 if(!tp&&!ws.length)return;
 try{const r=await fetch(SB_URL+'/functions/v1/honors',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({person:tp?+tp:null,name:nmWho(PAGE&&PAGE.name),works:ws.slice(0,120).map(w=>[w.type==='영화'?'movie':'tv',+w.id])})});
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
 const disp=n=>esc(dnS(n));
 box.innerHTML=`<div class="sh"><h2>${disp(name)} ${PAGE.died?'배우와':'님과'} 자주 함께한 배우</h2><span class="sub">같은 작품 주요 배역 기준</span></div>
 <div class="co">${L.map((x,i)=>{const u=(typeof ckPhoto==='function'?ckPhoto(x.name,'h632'):'')||IMG['p:'+x.name]||x.photo||'',w=(x.works||[]).slice(0,3),h='#a/'+encodeURIComponent(x.name)+'~'+x.id;return `<div class="co-c${i===0?' top':''}"><a class="co-ph" href="${h}" aria-label="${disp(x.name)} 페이지, ${x.n}편 함께"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<i aria-hidden="true">${esc(x.name[0])}</i>`}<span class="co-n">${x.n}편 함께</span><span class="co-cap"><b>${disp(x.name)}</b></span></a><span class="co-w">${w.map(v=>v.id?`<button data-act="wk-open" data-m="${esc(v.m||'movie')}" data-id="${v.id}">${esc(v.t)}</button>`:`<span>${esc(v.t)}</span>`).join('')}${x.n>w.length?`<span class="co-more">외 ${x.n-w.length}편</span>`:''}</span></div>`}).join('')}</div>`;/* 12/18 #85: 작품은 3개까지만 보여 주므로 남은 수를 적음 */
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
 const box=$('#trivia');if(!box)return;box.innerHTML=triviaHTML(L,PAGE.died?`${dnS(name)} 배우의 발자취`:`${dnS(name)} 님에 대해 알고 계셨나요`);box.hidden=false}
(function(){const f=renderWorkSheet;renderWorkSheet=function(){f.apply(this,arguments);const d=WK;if(!d)return;const key=d.media+':'+d.id;
 (d._tv?Promise.resolve(d._tv):rpc('work_trivia',{med:d.media,tid:+d.id})).then(L=>{d._tv=L||[];if(!WK||WK.media+':'+WK.id!==key||!L||!L.length)return;const box=$('#wkBox');if(!box||box.querySelector('.tv'))return;
  const at=box.querySelector('.wk-sec');const h=`<div class="wk-sec wk-tv">${triviaHTML(L,'이 작품, 알고 계셨나요',true)}</div>`;if(at)at.insertAdjacentHTML('beforebegin',h);else box.insertAdjacentHTML('beforeend',h)}).catch(()=>{})}})();

/* ===== 12/1 덕심 배합표: 팬이 배우를 배역 태그 비율로 정의(팬만 만들기, 투표와 점수에는 영향 없음) =====
   설계: 프로젝트 문서 dreamcasting/actor-take-design.md. 조작은 원형 그래프와 조그 다이얼(경계 손잡이를 돌림) */
const DK={pid:null,d:null,sort:'hot',ed:null,sel:0};
const DK_PAL=['#FF7A1A','#FF4F7B','#E6C77A','#F2F2F0','#8A8A8A'];
const dkLab=id=>{for(const g of Object.keys(RTAG))for(const [k,l] of RTAG[g][1])if(k===id)return l;return id};
const dkSort=mix=>Object.entries(mix||{}).map(([k,v])=>[k,+v]).sort((a,b)=>b[1]-a[1]);
const dkCol=i=>DK_PAL[i%DK_PAL.length];
const dkPhoto=(n,w)=>{const u=IMG['p:'+n];return u?String(u).replace(/\/t\/p\/(?:w\d+|h\d+|original)\//,`/t/p/${w||'w500'}/`):''};
/* 원형 그래프 SVG(가운데 사진 선택) */
function dkArc(cx,cy,r,a0,a1){const p=a=>[cx+r*Math.sin(a*2*Math.PI),cy-r*Math.cos(a*2*Math.PI)],[x0,y0]=p(a0),[x1,y1]=p(a1);return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1-a0>.5?1:0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`}
function dkDonut(L,size,o){o=o||{};const c=size/2,sw=o.sw||size*.13,r=c-sw/2-2,gap=L.length>1?.006:0;let acc=0;
 const segs=L.map(([k,v],i)=>{const a0=acc/100+gap,a1=(acc+v)/100-gap;acc+=v;return `<path d="${dkArc(c,c,r,a0,Math.max(a0+.001,a1))}" stroke="${dkCol(i)}" stroke-width="${sw}" fill="none" stroke-linecap="butt"${o.sel===i?' class="on"':''} data-i="${i}"/>`}).join('');
 const ph=o.photo?`<defs><clipPath id="${o.id}c"><circle cx="${c}" cy="${c}" r="${r-sw/2-4}"/></clipPath></defs><image href="${esc(o.photo)}" x="${c-(r-sw/2-4)}" y="${c-(r-sw/2-4)}" width="${2*(r-sw/2-4)}" height="${2*(r-sw/2-4)}" preserveAspectRatio="xMidYMin slice" clip-path="url(#${o.id}c)"/>`:'';
 return `<svg class="dk-donut" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">${ph}<circle cx="${c}" cy="${c}" r="${r}" stroke="#222" stroke-width="${sw}" fill="none" opacity=".6"/>${segs}${o.knobs||''}</svg>`}
function dkLegend(L,n){return `<ul class="dk-lg">${L.slice(0,n||5).map(([k,v],i)=>`<li><i style="background:${dkCol(i)}"></i>${esc(dkLab(k))}<b>${v}%</b></li>`).join('')}</ul>`}
function dkBar(mix){const L=dkSort(mix);return `<div class="dk-bar" role="img" aria-label="${L.map(([k,v])=>`${esc(dkLab(k))} ${v}%`).join(', ')}">${L.map(([k,v],i)=>`<i style="width:${v}%;background:${dkCol(i)}"></i>`).join('')}</div>`}
function dkHTML(){const d=DK.d,name=PAGE.name,fan=!!(PAGE.fan&&PAGE.fan.isFan);if(!d)return `<section id="dks" class="dks"><p class="dl">덕심 배합표를 불러오는 중이에요</p></section>`;
 const avg={};(d.avg||[]).forEach(a=>avg[a.id]=a.pct);const mine=d.mine,others=(d.list||[]).filter(x=>!x.mine),photo=dkPhoto(name,'w342');
 return `<section id="dks" class="dks"><div class="sh"><h2>${esc(name)} 덕심 배합표</h2><span class="sub">${d.n?`팬 ${fmt(d.n)}명이 만들었어요`:'내가 보는 이 배우를 비율로 담아 보세요'}</span></div>
 ${mine?`<article class="dk-card mine dk-hero">${dkDonut(dkSort(mine.mix),148,{photo,id:'dkm'})}<div><small>내 배합표</small>${mine.title?`<b>"${esc(mine.title)}"</b>`:''}${dkLegend(dkSort(mine.mix))}${mine.why?`<p>${esc(mine.why)}</p>`:''}
  <div class="dk-a"><button class="b sm" data-act="dkedit">고치기</button><button class="b sm buy" data-act="dkshare">카드로 공유</button></div></div></article>`
  :fan?`<button class="b buy dk-go" data-act="dkedit">내 배합표 만들기</button>`:`<div class="dk-gate"><p>팬이 되면 배합표를 만들 수 있어요</p><button class="b sm buy" data-act="follow" data-pid="${PAGE.pid}">팬 되기</button></div>`}
 ${d.n?`<div class="dk-avg"><small>팬들이 본 ${esc(name)}</small>${dkBar(avg)}${dkLegend(dkSort(avg),4)}
  ${(d.names||[]).length?`<p class="dk-names">${d.names.slice(0,3).map(x=>`<span>"${esc(x.title)}" <b>${fmt(x.n)}명</b></span>`).join('')}</p>`:''}
  ${(d.camps||[]).length>1?`<p class="dk-camps">${d.camps.slice(0,4).map(c=>`<span>#${esc(c.l)}파 ${fmt(c.n)}명</span>`).join('')}</p>`:''}</div>`:''}
 ${others.length?`<div class="dk-bar2"><b>다른 팬의 배합표</b><span>${[['hot','공감순'],['new','최신순']].map(([k,l])=>`<button data-act="dksort" data-k="${k}" class="${DK.sort===k?'on':''}">${l}</button>`).join('')}</span></div>
  <div class="dk-list">${others.slice(0,12).map(x=>`<article class="dk-card"><header><small>${esc(x.nick)}</small>${x.title?`<b>"${esc(x.title)}"</b>`:''}</header>${dkBar(x.mix)}${dkLegend(dkSort(x.mix),3)}${x.why?`<p>${esc(x.why)}</p>`:''}
   <div class="dk-a"><button class="lk${x.liked?' on':''}" data-act="dklike" data-id="${x.id}">공감 ${fmt(x.likes)}</button><button class="lk" data-act="dkrep" data-id="${x.id}">신고</button></div></article>`).join('')}</div>`:''}
 <p class="dl">팬들이 보는 이 배우의 결이에요.</p></section>`}
function dkPaint(){const o=$('#dks');if(o)o.outerHTML=dkHTML()}
async function dkLoad(){if(!PAGE||PAGE.kind!=='a')return;const pid=PAGE.pid;try{const d=await rpc('take_list',{pid,srt:DK.sort});if(PAGE&&PAGE.pid===pid){DK.d=d;DK.pid=pid;dkPaint()}}catch(e){}}
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);try{if(!PAGE||PAGE.kind!=='a')return r;
 PAGE.fan=PAGE.fan||{};PAGE.fan.isFan=!!document.querySelector('#page .ahero [data-act="follow"]:not(.buy)');
 if(DK.pid!==PAGE.pid)DK.d=null;if(!$('#dks')){const at=$('#fz');if(at)at.insertAdjacentHTML('afterend',dkHTML())}dkLoad()}catch(e){console.error(e)}return r}})();

/* ===== 만들기: 원형 그래프 위 경계 손잡이를 돌려 비율 조정(5% 단위), 가운데 조그로 고른 재료를 5%씩 ===== */
const DK_SZ=280;
function dkEdMix(){const m={};DK.ed.order.forEach((k,i)=>m[k]=DK.ed.v[i]);return m}
function dkSpreadV(n){const base=Math.floor(100/n/5)*5,v=Array(n).fill(base);let r=100-base*n;for(let i=0;r>0;i++,r-=5)v[i%n]+=5;return v}
function dkWheel(){const e=DK.ed,n=e.order.length,L=e.order.map((k,i)=>[k,e.v[i]]);if(n<2)return `<div class="dk-wheel z"><p>재료를 2개 이상 골라 주세요</p></div>`;
 const c=DK_SZ/2,sw=DK_SZ*.13,r=c-sw/2-2;let acc=0,kn='';
 for(let i=0;i<n;i++){const a=acc/100,x=c+r*Math.sin(a*2*Math.PI),y=c-r*Math.cos(a*2*Math.PI);if(i>0)kn+=`<circle class="dk-knob" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" data-b="${i}" tabindex="0" role="slider" aria-label="${esc(jj(dkLab(e.order[i-1]),'과','와'))} ${esc(dkLab(e.order[i]))} 사이 경계" aria-valuenow="${acc}"/>`;acc+=e.v[i]}
 const s=Math.min(DK.sel,n-1),k=e.order[s];
 return `<div class="dk-wheel">${dkDonut(L,DK_SZ,{sel:s,knobs:kn})}
  <div class="dk-mid"><i style="background:${dkCol(s)}"></i><b>${esc(dkLab(k))}</b><strong>${e.v[s]}%</strong>
   <span class="dk-jog"><button data-act="dkjog" data-d="-5" aria-label="5% 줄이기">−</button><button data-act="dkjog" data-d="5" aria-label="5% 늘리기">+</button></span></div></div>
  <div class="dk-pick">${L.map(([kk,v],i)=>`<button data-act="dksel" data-i="${i}" class="${i===s?'on':''}"><i style="background:${dkCol(i)}"></i>${esc(dkLab(kk))} <b>${v}%</b></button>`).join('')}</div>`}
function dkEdHTML(){const e=DK.ed;
 return `<div class="s1sh-in dk-ed"><header><h3>${esc(PAGE.name)} 덕심 배합표</h3><button data-act="dkx" aria-label="닫기">닫기</button></header>
 <p class="dl">손잡이를 돌리거나 − + 로 5%씩 맞춰 보세요.</p>
 <div id="dkWheelBox">${dkWheel()}</div>
 <details class="dk-tags"${e.order.length<2?' open':''}><summary>재료 고르기 (${e.order.length}/5)</summary>${Object.keys(RTAG).map(g=>`<div class="dk-grp"><small>${esc(RTAG[g][0])}</small><div>${RTAG[g][1].map(([k,l])=>`<button data-act="dktag" data-k="${k}" class="${e.order.includes(k)?'on':''}">${esc(l)}</button>`).join('')}</div></div>`).join('')}</details>
 <input id="dkTitle" maxlength="14" placeholder="해석 이름 (예: 확신의 북부대공상)" value="${esc(e.title||'')}"><input id="dkWhy" maxlength="80" placeholder="한 줄 이유 (선택)" value="${esc(e.why||'')}">
 <button class="b buy" data-act="dksave"${e.order.length<2?' disabled':''}>저장하기</button></div>`}
function dkWheelPaint(){const b=$('#dkWheelBox');if(b)b.innerHTML=dkWheel()}
function dkEdPaint(){let el=$('#dkSheet');if(!el){el=document.createElement('div');el.id='dkSheet';el.className='s1sh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el)el.classList.remove('on')});
  el.addEventListener('input',e=>{const t=e.target;if(t.id==='dkTitle')DK.ed.title=t.value;if(t.id==='dkWhy')DK.ed.why=t.value});
  /* 경계 손잡이 끌기 */
  let drag=null;
  el.addEventListener('pointerdown',e=>{const k=e.target.closest('.dk-knob');if(!k)return;e.preventDefault();drag=+k.dataset.b;k.setPointerCapture&&k.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(drag==null)return;const svg=el.querySelector('.dk-wheel svg');if(!svg)return;const R=svg.getBoundingClientRect(),x=e.clientX-R.left-R.width/2,y=e.clientY-R.top-R.height/2;
   let a=Math.atan2(x,-y)/(2*Math.PI);if(a<0)a+=1;dkMove(drag,Math.round(a*20)*5)});
  const end=()=>{drag=null};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('keydown',e=>{const k=e.target.closest&&e.target.closest('.dk-knob');if(!k)return;const d=e.key==='ArrowRight'||e.key==='ArrowUp'?5:e.key==='ArrowLeft'||e.key==='ArrowDown'?-5:0;if(!d)return;e.preventDefault();const b=+k.dataset.b,cur=DK.ed.v.slice(0,b).reduce((s,x)=>s+x,0);dkMove(b,cur+d);const nk=el.querySelector(`.dk-knob[data-b="${b}"]`);if(nk)nk.focus()})}
 el.innerHTML=dkEdHTML();el.classList.add('on')}
/* 경계 b(재료 b-1과 b 사이)를 누적 위치 pos로: 양옆 재료만 바뀌고 각각 5% 이상 */
function dkMove(b,pos){const v=DK.ed.v,lo=v.slice(0,b-1).reduce((s,x)=>s+x,0)+5,hi=v.slice(0,b+1).reduce((s,x)=>s+x,0)-5;pos=Math.max(lo,Math.min(hi,pos));
 const prev=v.slice(0,b-1).reduce((s,x)=>s+x,0),tot=v[b-1]+v[b];if(pos-prev===v[b-1])return;v[b-1]=pos-prev;v[b]=tot-v[b-1];DK.sel=b-1;dkWheelPaint()}
/* 조그: 고른 재료를 5% 늘리면 다음 재료(끝이면 앞 재료)에서 5% 가져옴 */
function dkJog(d){const e=DK.ed,v=e.v,n=v.length,i=Math.min(DK.sel,n-1);let j=-1;
 const order=[...Array(n).keys()].filter(x=>x!==i).sort((a,b)=>d>0?v[b]-v[a]:v[a]-v[b]);for(const x of order){if(d>0?v[x]>5:v[x]<95){j=x;break}}
 if(j<0||v[i]+d<5||v[i]+d>95)return;v[i]+=d;v[j]-=d;dkWheelPaint()}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="dk"]');if(!b)return;const a=b.dataset.act;
 if(a==='dksort'){e.preventDefault();DK.sort=b.dataset.k;dkLoad();return}
 if(a==='dkedit'){e.preventDefault();if(needLogin())return;const m=DK.d&&DK.d.mine;let order,v;
  if(m){const L=dkSort(m.mix);order=L.map(x=>x[0]);v=L.map(x=>x[1])}else{order=((PAGE.fan&&PAGE.fan.ptags)||[]).slice(0,3).map(x=>x.id);if(order.length<2)order=['sweet','noble'];v=dkSpreadV(order.length)}
  DK.ed={order,v,title:m?m.title||'':'',why:m?m.why||'':''};DK.sel=0;dkEdPaint();track&&track('duksim_edit',{m:{pid:PAGE.pid}});return}
 if(a==='dkx'){$('#dkSheet').classList.remove('on');return}
 if(a==='dksel'){DK.sel=+b.dataset.i;dkWheelPaint();return}
 if(a==='dkjog'){dkJog(+b.dataset.d);return}
 if(a==='dktag'){const k=b.dataset.k,e2=DK.ed,i=e2.order.indexOf(k);if(i>=0){e2.order.splice(i,1)}else{if(e2.order.length>=5){toast('재료는 5개까지 고를 수 있어요');return}e2.order.push(k)}
  e2.v=e2.order.length?dkSpreadV(e2.order.length):[];DK.sel=Math.max(0,e2.order.length-1);const op=$('#dkSheet .dk-tags')?.open;dkEdPaint();const t=$('#dkSheet .dk-tags');if(t&&op)t.open=true;return}
 if(a==='dksave'){if(DK.ed.order.length<2){toast('재료를 2개 이상 골라 주세요');return}b.disabled=true;
  try{await rpc('take_set',{pid:PAGE.pid,mx:dkEdMix(),ttl:DK.ed.title||null,wy:DK.ed.why||null});$('#dkSheet').classList.remove('on');toast('덕심 배합표를 저장했어요');track&&track('duksim_save',{m:{pid:PAGE.pid,n:DK.ed.order.length}});await dkLoad()}catch(err){toast(errMsg(err));b.disabled=false}return}
 if(a==='dklike'){if(needLogin())return;try{await rpc('take_like',{tid:+b.dataset.id});await dkLoad()}catch(err){toast(errMsg(err))}return}
 if(a==='dkrep'){if(needLogin())return;if(!confirmSoft(b,'이 배합표를 신고할까요?','한 번 더 누르면 신고해요'))return;try{await rpc('take_report',{tid:+b.dataset.id});toast('신고했어요. 3건이 모이면 숨겨져요');await dkLoad()}catch(err){toast(errMsg(err))}return}
 if(a==='dkshare'){const m=DK.d&&DK.d.mine;if(!m)return;b.disabled=true;try{const cv=await dkCanvas(m);shOpen('duksim',{canvas:cv,name:PAGE.name,title:m.title||''})}finally{b.disabled=false}return}
});

/* ===== 공유 카드(12/1 결정: 내보내는 이미지에는 배우 사진을 넣지 않음). 원형 그래프가 가운데 이름 타이포를 감싸는 포스터식 글자 카드
   받은 사람이 링크를 열면 사진이 있는 배우 페이지로 감 ===== */
async function dkCanvas(m){const W0=SH_W,H0=SH_H,cv=document.createElement('canvas');cv.width=W0;cv.height=H0;const c=cv.getContext('2d'),L=dkSort(m.mix),name=PAGE.name,en=(typeof ORIG!=='undefined'&&ORIG[name])||'';
 try{await document.fonts.ready}catch(e){}
 /* 배경: 재료 색으로 은은한 빛 번짐 */
 c.fillStyle='#0a0a0a';c.fillRect(0,0,W0,H0);
 [[0,W0*.2,300],[1,W0*.85,520],[2,W0*.3,900]].forEach(([i,x,y])=>{if(!L[i])return;const g=c.createRadialGradient(x,y,10,x,y,560);g.addColorStop(0,dkCol(i)+'40');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W0,H0)});
 c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,0,W0,H0);
 c.textAlign='center';c.textBaseline='alphabetic';
 c.fillStyle='#FF7A1A';c.font=`800 30px ${SH_F}`;c.fillText('CASTVERSE',W0/2,96);
 c.fillStyle='rgba(255,255,255,.7)';c.font=`600 34px ${SH_F}`;c.fillText('덕심 배합표',W0/2,150);
 const cx=W0/2,cy=560,R=330,SW=64,PR=R-SW/2-22;
 c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.lineWidth=SW;c.strokeStyle='rgba(255,255,255,.07)';c.stroke();
 let acc=0;const gap=L.length>1?.012:0;
 L.forEach(([k,v],i)=>{const a0=(acc/100+gap/2)*Math.PI*2-Math.PI/2,a1=((acc+v)/100-gap/2)*Math.PI*2-Math.PI/2;acc+=v;c.beginPath();c.arc(cx,cy,R,a0,Math.max(a0+.01,a1));c.lineWidth=SW;c.strokeStyle=dkCol(i);c.lineCap='butt';c.stroke();
  const mid=(a0+a1)/2,tx=cx+Math.cos(mid)*R,ty=cy+Math.sin(mid)*R;if(v>=10){c.fillStyle='#111';c.font=`900 28px ${SH_F}`;c.fillText(v+'%',tx,ty+10)}});
 /* 가운데: 사진 대신 포스터 크레딧식 이름 */
 const ig=c.createRadialGradient(cx,cy-60,20,cx,cy,PR);ig.addColorStop(0,'#232323');ig.addColorStop(1,'#0d0d0d');c.fillStyle=ig;c.beginPath();c.arc(cx,cy,PR,0,Math.PI*2);c.fill();
 c.beginPath();c.arc(cx,cy,PR,0,Math.PI*2);c.lineWidth=2;c.strokeStyle='rgba(255,255,255,.35)';c.stroke();
 c.fillStyle='rgba(255,255,255,.55)';c.font=`600 24px ${SH_F}`;c.fillText('내가 본',cx,cy-110);
 c.fillStyle='#ffffff';const ns=shFit(c,name,PR*1.6,112,900);c.font=`900 ${ns}px ${SH_F}`;c.fillText(name,cx,cy+ns*.32-8);
 if(en){c.fillStyle='rgba(255,255,255,.6)';c.font=`700 26px ${SH_F}`;const t=en.toUpperCase().split('').join(String.fromCharCode(8202));c.fillText(t,cx,cy+ns*.32+48)}
 c.fillStyle=dkCol(0);c.fillRect(cx-40,cy+ns*.32+76,80,4);
 /* 해석 이름과 재료 */
 let y=cy+R+SW/2+96;
 if(m.title){c.fillStyle='#ffffff';const s=shFit(c,`"${m.title}"`,W0-160,80,900);c.font=`900 ${s}px ${SH_F}`;c.fillText(`"${m.title}"`,W0/2,y);y+=s*.35+40}else y-=20;
 c.font=`700 34px ${SH_F}`;const items=L.map(([k,v],i)=>({t:`${dkLab(k)} ${v}%`,col:dkCol(i)}));
 const rows=[];let cur=[],wsum=0;items.forEach(it=>{const w=c.measureText(it.t).width+64;if(wsum+w>W0-140&&cur.length){rows.push(cur);cur=[];wsum=0}cur.push(it);wsum+=w});if(cur.length)rows.push(cur);
 c.textAlign='left';rows.slice(0,2).forEach(rw=>{const tw=rw.reduce((s2,it)=>s2+c.measureText(it.t).width+64,0)-24;let x=(W0-tw)/2;rw.forEach(it=>{c.fillStyle=it.col;c.beginPath();c.arc(x+12,y-11,12,0,Math.PI*2);c.fill();c.fillStyle='#f2f2f2';c.fillText(it.t,x+34,y);x+=c.measureText(it.t).width+64});y+=56});
 c.textAlign='center';c.fillStyle='rgba(255,255,255,.5)';c.font=`500 24px ${SH_F}`;c.fillText('팬들이 보는 이 배우의 결',W0/2,H0-150);
 c.fillStyle='#FF7A1A';c.beginPath();if(c.roundRect)c.roundRect(W0/2-250,H0-118,500,72,36);else c.rect(W0/2-250,H0-118,500,72);c.fill();
 c.fillStyle='#111';c.font=`800 32px ${SH_F}`;c.fillText('너의 덕심 배합은?',W0/2,H0-71);c.textAlign='left';
 return cv}
(function(){const f=shText;shText=function(kind,d,code){if(kind!=='duksim')return f.apply(this,arguments);const base=location.origin+location.pathname.replace(/index\.html$/,''),url=(code?`${base}?invite=${code}`:base)+'#a/'+encodeURIComponent(d.name);
 const t=`내가 본 ${d.name}${d.title?`, "${d.title}"`:''}. 너의 덕심 배합은?`;return {text:code?`${t} 초대 코드 ${code}`:t,url}}})();
