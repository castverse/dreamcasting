/* ===== 12/14 David: 앵커 동선 (프로젝트 문서 dreamcasting/anchor-flow-2026-12-14.md) =====
   좋아하는 배우나 작품으로 들어온 사람은 그 배우 페이지, 그 판 페이지를 앵커로 삼아 이미 있는 콘텐츠를 순서대로 잇는다.
   - 앵커는 이번 흐름을 시작한 대상(sessionStorage dc_anchor). 다른 화면 맨 위에 "‹ 보아 페이지로" 줄
   - 내 최애(배우, 작품): 게스트는 기기(localStorage dc_fav), 계정은 user_fav + 팬 등록(327 fav_list, fav_set). 나 탭 맨 위 "내 최애" 줄이 허브
   - 배우와 작품을 둘 다 좋아하면 만나는 지점(내 배우가 내 작품의 후보인 배역)을 양쪽 앵커에 보여 줌
   - 배우로 고르는 동안은 캐스티의 다른 배우 추천을 쉬고 그 배우가 어울릴 다른 배역을, 작품으로 고르는 동안은 비슷한 작품의 판을 보여 줌(12/14 David)
   - 계정 권유는 세 순간만: 첫 흐름 끝, 막힌 행동을 처음 누를 때(그 행동 이름으로), 체험 표가 한도에 가까울 때 */
const ANC={fav:null,favAt:0,pushed:false,ask:false,roles:{},peek:{},sim:{},t:0,def:null};
const ancNm=n=>{try{return typeof dnS==='function'?dnS(n):n}catch(e){return n}};
const ancJo=(n,a,b)=>{try{return typeof fsJo==='function'?fsJo(n,a,b):n+a}catch(e){return n+a}};
function ancGet(){try{return JSON.parse(sessionStorage.getItem('dc_anchor')||'null')}catch(e){return null}}
function ancSet(k,ref,label){try{sessionStorage.setItem('dc_anchor',JSON.stringify({k,ref:String(ref),label}))}catch(e){}}
function ancPicks(){try{return JSON.parse(sessionStorage.getItem('dc_fs_picks')||'[]')}catch(e){return []}}
function ancDone(){try{return JSON.parse(localStorage.getItem('dc_anc_done')||'{}')}catch(e){return {}}}
function ancMark(key){const d=ancDone();d[key]=Date.now();try{localStorage.setItem('dc_anc_done',JSON.stringify(d))}catch(e){}}
/* ---- 내 최애 ---- */
function favLocal(){try{return JSON.parse(localStorage.getItem('dc_fav')||'[]')}catch(e){return []}}
function favSaveLocal(a){try{localStorage.setItem('dc_fav',JSON.stringify(a.slice(0,40)))}catch(e){}}
function favAll(){const m=new Map();for(const x of [...(ANC.fav||[]),...favLocal()]){const k=x.k+'|'+x.ref,o=m.get(k);if(!o)m.set(k,{k:x.k,ref:String(x.ref),label:x.label||(o&&o.label)||'',pinned:!!x.pinned,at:+new Date(x.at)||0});else{o.pinned=o.pinned||!!x.pinned;o.at=Math.max(o.at,+new Date(x.at)||0);if(!o.label&&x.label)o.label=x.label}}
 return [...m.values()].filter(x=>x.label).sort((a,b)=>(b.pinned-a.pinned)||(b.at-a.at))}
function favAdd(k,ref,label,pin){ref=String(ref);const a=favLocal().filter(x=>!(x.k===k&&x.ref===ref));const o=favLocal().find(x=>x.k===k&&x.ref===ref);a.unshift({k,ref,label,at:Date.now(),pinned:pin==null?!!(o&&o.pinned):!!pin});favSaveLocal(a);
 if(typeof USER!=='undefined'&&USER&&typeof PROF!=='undefined'&&PROF)rpc('fav_set',{p_kind:k,p_ref:ref,p_label:label,p_on:true,p_pin:pin==null?null:!!pin}).catch(()=>{});ANC.favAt=0}
async function favLoad(){if(!(typeof USER!=='undefined'&&USER&&typeof PROF!=='undefined'&&PROF)){ANC.fav=null;return}if(Date.now()-ANC.favAt<180000&&ANC.fav)return;ANC.favAt=Date.now();
 try{if(!ANC.pushed){ANC.pushed=true;const L=favLocal();for(const x of L.slice(0,20))await rpc('fav_set',{p_kind:x.k,p_ref:x.ref,p_label:x.label,p_on:true,p_pin:x.pinned?true:null}).catch(()=>{})}
  ANC.fav=(await rpc('fav_list').catch(()=>null))||[]}catch(e){}}
/* ---- 계정 권유: 그 행동 이름으로 ---- */
function ancAsk(h,p){const H=document.getElementById('loginH'),P=document.querySelector('#loginModal .dl');if(H&&!ANC.def)ANC.def=[H.textContent,P?P.textContent:''];if(H)H.textContent=h;if(P)P.textContent=p;ANC.ask=true;try{track('anc_ask',{m:{h}})}catch(e){}try{needLogin()}catch(e){}}
(function(){if(typeof needLogin!=='function')return;const f=needLogin;needLogin=function(){if(!ANC.ask&&ANC.def){const H=document.getElementById('loginH'),P=document.querySelector('#loginModal .dl');if(H)H.textContent=ANC.def[0];if(P)P.textContent=ANC.def[1]}ANC.ask=false;return f.apply(this,arguments)}})();
const ancGuest=()=>!(typeof USER!=='undefined'&&USER&&typeof PROF!=='undefined'&&PROF);
/* ---- 배우로 시작: 고른 것 기록, 끝 화면은 배우 페이지로 ---- */
(function(){if(typeof deckPick!=='function')return;const f=deckPick;deckPick=async function(rid,cid){try{if(typeof FS!=='undefined'&&FS.on){const t=curTopic(),r=curRole();if(t&&r&&+r.id===+rid){const c=(r.cands||[]).find(x=>+x.id===+cid);const a=ancPicks().filter(x=>+x.rid!==+rid);a.push({pid:FS.pid,tid:t.id,title:t.title,rid:+rid,ch:r.ch,cid:+cid,name:c?c.name:''});try{sessionStorage.setItem('dc_fs_picks',JSON.stringify(a.slice(-20)))}catch(e){}}}}catch(e){}return f.apply(this,arguments)}})();
(function(){if(typeof fsActor!=='function')return;const f=fsActor;fsActor=async function(pid,name){ancSet('a',pid,name);favAdd('a',pid,name);return f.apply(this,arguments)}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="fs-work"]');if(!b)return;const t=(TOPICS||[]).find(x=>x.id===b.dataset.id);if(t){ancSet('w',t.id,t.title);favAdd('w',t.id,t.title)}},true);
if(typeof fsDone==='function'){fsDone=function(box){const nm=ancNm(FS.name),n=ancPicks().filter(x=>+x.pid===+FS.pid).length,g=ancGuest();try{track('fs_done',{m:{pid:FS.pid,n:FS.n,picked:n}})}catch(e){}
 box.innerHTML=`<div class="fs-done"><span class="fs-big"${fsPh(FS.name)}></span><small>오늘 분량 끝</small><h2>${esc(ancJo(nm,'이','가'))} 설 자리,<br>${FS.n}곳을 둘러봤어요</h2>
 <p>고른 배역이 실제로 발표되면, 먼저 알아본 팬으로 기록돼요.</p>
 <button class="b buy big" data-act="anc-apage">${esc(nm)} 페이지로 가기</button><button class="fs-browse" data-act="fs-more">다른 배우로도 해 볼래요</button>
 ${g&&n?`<button class="anc-keep" data-act="anc-keep" data-n="${n}">오늘 고른 ${n}표, 계정에 보관할까요?</button>`:''}</div>`}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="anc-"]');if(!b)return;const a=b.dataset.act;
 if(a==='anc-apage'){e.preventDefault();const n=FS.name,p=FS.pid;ancSet('a',p,n);try{fsEnd()}catch(x){}hashGo('a/'+encodeURIComponent(n));return}
 if(a==='anc-keep'){e.preventDefault();ancAsk(`오늘 고른 ${b.dataset.n}표, 보관할까요?`,'계정에 보관하면 고른 표가 집계에 들어가고, 발표되면 먼저 알아본 팬으로 기록돼요.');return}
 if(a==='anc-back'){e.preventDefault();const A=ancGet();if(!A)return;hashGo(A.k==='a'?'a/'+encodeURIComponent(A.label):A.ref);return}
 if(a==='anc-go'){e.preventDefault();const k=b.dataset.k,ref=b.dataset.ref,l=b.dataset.l;ancSet(k,ref,l);favAdd(k,ref,l);hashGo(k==='a'?'a/'+encodeURIComponent(l):ref);return}
 if(a==='anc-fan'){e.preventDefault();ancMark('fan:'+PAGE.pid);favAdd('a',PAGE.pid,PAGE.name);if(ancGuest()){ancAsk(`${ancNm(PAGE.name)} 팬 기록은 계정에 남아요`,'지금은 이 기기에 내 배우로 기억해 둘게요. 계정으로 보관하면 오늘의 응원, 생일 알림, 팬 공간이 열려요.');ancPaintA(true);return}
  const f=document.querySelector('.pg.actor .ahero [data-act="follow"]');if(f&&f.classList.contains('buy'))f.click();else toast('이미 팬이에요');setTimeout(()=>ancPaintA(true),900);return}
 if(a==='anc-role'){e.preventDefault();ancMark('role:'+PAGE.pid);const d=document.getElementById('dream');if(d)scrollTo({top:d.getBoundingClientRect().top+scrollY-70,behavior:'smooth'});ancPaintA(true);return}
 if(a==='anc-talk'){e.preventDefault();ancMark('talk:'+PAGE.pid);const op=document.querySelector('#acB3 [data-act="acb-open"]');if(op)op.click();setTimeout(()=>{const c=document.querySelector('#acB3 .acols')||document.getElementById('acB3');if(c)scrollTo({top:c.getBoundingClientRect().top+scrollY-70,behavior:'smooth'})},120);ancPaintA(true);return}
 if(a==='anc-deck'){e.preventDefault();if(typeof goDeck==='function')goDeck(b.dataset.t,+b.dataset.r||null,+b.dataset.c||null,'anchor');return}
 if(a==='anc-watch'){e.preventDefault();ancWatch(b);return}
 if(a==='anc-sib'){e.preventDefault();const id=b.dataset.t;hashGo(id);return}
 if(a==='anc-why'){e.preventDefault();const t=SEL;try{track('why_pick',{t,m:{r:b.dataset.r}})}catch(x){}try{localStorage.setItem('dc_why_'+t,b.dataset.r)}catch(x){}ancPaintW(true);toast('고마워요. 캐스티가 메모해 둘게요');return}
 if(a==='anc-wtalk'){e.preventDefault();const c=document.getElementById('talkBox');if(c)scrollTo({top:c.getBoundingClientRect().top+scrollY-70,behavior:'smooth'});return}
 if(a==='anc-fswork'){e.preventDefault();const t=(TOPICS||[]).find(x=>x.id===b.dataset.t);try{fsClose()}catch(x){}if(t){ancSet('w',t.id,t.title);favAdd('w',t.id,t.title)}if(typeof goDeck==='function')goDeck(b.dataset.t,null,null,'fstart-fav');return}
 if(a==='anc-fsact'){e.preventDefault();if(typeof fsActor==='function')fsActor(+b.dataset.ref,b.dataset.l);return}});
/* ---- 배우 앵커 칸 ---- */
async function ancRolesFor(pid){if(ANC.roles[pid])return ANC.roles[pid];ANC.roles[pid]=rpc('fan_roles',{p_pid:+pid,p_lim:10}).catch(()=>[]);return ANC.roles[pid]}
async function ancPeek(p){const k=p.rid+'|'+p.cid;if(k in ANC.peek)return ANC.peek[k];ANC.peek[k]=null;try{const r=await rpc('role_peek',{rid:+p.rid,cid:+p.cid});const me=(r&&r.top||[]).find(x=>x.name===p.name);ANC.peek[k]={tot:+((r&&r.total)||0),v:me?+me.v:0}}catch(e){ANC.peek[k]={tot:0,v:0}}return ANC.peek[k]}
async function ancPaintA(force){const pg=document.querySelector('#page .pg.actor');if(!pg||!PAGE||!PAGE.pid)return;const A=ancGet(),pid=+PAGE.pid,fav=favAll(),isFav=fav.some(x=>x.k==='a'&&+x.ref===pid);
 const picks=ancPicks().filter(x=>+x.pid===pid);if(!(A&&A.k==='a'&&+A.ref===pid)&&!picks.length&&!isFav){const o=document.getElementById('ancA');if(o)o.remove();return}
 const nav=pg.querySelector('.ac-jump');if(!nav)return;let box=document.getElementById('ancA');if(box&&box.dataset.pid==pid&&!force&&box.previousElementSibling===nav)return;
 if(!box){box=document.createElement('section');box.id='ancA';box.className='anc'}box.dataset.pid=pid;if(box.previousElementSibling!==nav)nav.after(box);
 const nm=ancNm(PAGE.name),d=ancDone(),fan=!!(PAGE.fan&&PAGE.fan.isFan)||!!d['fan:'+pid],role=!!d['role:'+pid],talk=!!d['talk:'+pid];
 const steps=[['anc-fan','팬 되기',fan?'팬이에요. 응원과 소식이 열렸어요':`응원, 생일과 소식 알림, 팬 공간이 열려요`,fan],['anc-role',`${ancJo(nm,'이','가')} 어울릴 배역 더 올리기`,'아직 후보가 아닌 배역에 후보로 올려요',role],['anc-talk','팬들과 한마디','팬 토크, 덕심 배합표, 팬이 뽑은 대표작',talk]];
 const now=steps.findIndex(s=>!s[3]);
 const favW=fav.filter(x=>x.k==='w').map(x=>x.ref);let cross='';if(favW.length){const R=(await ancRolesFor(pid))||[];const hit=R.filter(r=>favW.includes(r.tid)).slice(0,2);
  cross=hit.map(r=>{const t=(TOPICS||[]).find(x=>x.id===r.tid)||{};return `<button class="anc-x" data-act="anc-deck" data-t="${esc(r.tid)}" data-r="${+r.rid}" data-c="${+r.cid}"><small>내 작품에서</small><b>《${esc(t.title||'')}》에서 ${esc(nm)}</b><em>›</em></button>`}).join('')}
 let ph='';if(picks.length){const pk=await Promise.all(picks.slice(-5).map(ancPeek));ph=`<div class="anc-picks"><h3>방금 고른 배역</h3>${picks.slice(-5).map((p,i)=>{const q=pk[i]||{};return `<a class="anc-pk" href="#${esc(p.tid)}"><b>《${esc(p.title)}》 ${esc(typeof chS==='function'?chS(p.ch):p.ch)} 역</b><small>${(q.v>1||(ancGuest()&&q.v>0))?`${esc(ancJo(nm,'을','를'))} 함께 민 팬 ${q.v}명`:'아직 아무도 함께 고르지 않았어요. 내 표가 첫 응원'}</small></a>`}).join('')}</div>`}
 box.innerHTML=`${ph}<div class="anc-next"><h3>${esc(ancJo(nm,'과','와'))} 이어 가기</h3>${steps.map((s,i)=>`<button class="anc-st${s[3]?' done':''}${i===now?' now':''}" data-act="${s[0]}"><i>${s[3]?'✓':i+1}</i><span><b>${esc(s[1])}</b><small>${esc(s[2])}</small></span></button>`).join('')}${cross}</div>`;
 }
/* ---- 작품 앵커 칸 ---- */
function ancSims(t){if(ANC.sim[t.id])return ANC.sim[t.id];const g=new Set(((t.work&&t.work.genres)||[]).map(x=>typeof x==='string'?x:(x&&x.name)||''));
 const L=(TOPICS||[]).filter(x=>x.id!==t.id&&(typeof isOpen!=='function'||isOpen(x))&&!(x.work&&t.work&&x.work.tmdb_id&&x.work.tmdb_id===t.work.tmdb_id)).map(x=>{let s=0;if(x.cat===t.cat)s+=2;for(const y of ((x.work&&x.work.genres)||[]))if(g.has(typeof y==='string'?y:(y&&y.name)||''))s+=1;if(t.src_medium&&x.src_medium===t.src_medium)s+=1;return [s,x]}).filter(([s])=>s>=2).sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1]);
 ANC.sim[t.id]=L;return L}
function ancSibs(t){return (TOPICS||[]).filter(x=>x.id!==t.id&&x.work&&t.work&&x.work.tmdb_id&&x.work.tmdb_id===t.work.tmdb_id&&(typeof isOpen!=='function'||isOpen(x)))}
const CATN={us2k:'한국판',k2us:'미국판',k2jp:'일본판',k2cn:'중국판',k2:'리메이크',jp2k:'한국판',wn:'소설 실사화',bio:'실화',ip2live:'실사화'};
function ancMyPicks(tid){const o={};try{if(typeof D!=='undefined'&&D&&D.tid===tid)for(const k in D.myVote)o[k]=D.myVote[k].candidate_id;(pend()||[]).filter(p=>p.tid===tid).forEach(p=>{o[p.rid]=p.cid})}catch(e){}return o}
async function ancWatch(b){const tid=SEL;const P=ancMyPicks(tid);let sid='';try{sid=localStorage.getItem('dcSid')||''}catch(e){}
 try{await rpc('watch_want_set',{p_tid:tid,p_sid:sid,p_picks:Object.keys(P).length?P:null})}catch(e){}try{localStorage.setItem('dc_ww_'+tid,'1')}catch(e){}try{track('watch_want',{t:tid,m:{n:Object.keys(P).length}})}catch(e){}ancPaintW(true)}
function ancPaintW(force){const v=typeof curView==='function'?curView():'';const th=document.querySelector('#topicView .th');if(v!=='topic'||!th||!SEL){return}
 const t=(TOPICS||[]).find(x=>x.id===SEL);if(!t)return;const A=ancGet(),fav=favAll(),isFav=fav.some(x=>x.k==='w'&&x.ref===SEL);
 let box=document.getElementById('ancW');if(!(A&&A.k==='w'&&A.ref===SEL)&&!isFav){if(box)box.remove();return}
 if(box&&box.dataset.t===SEL&&!force&&box.previousElementSibling===th)return;if(!box){box=document.createElement('section');box.id='ancW';box.className='anc'}box.dataset.t=SEL;if(box.previousElementSibling!==th)th.after(box);
 let ww=false,why='';try{ww=!!localStorage.getItem('dc_ww_'+SEL);why=localStorage.getItem('dc_why_'+SEL)||''}catch(e){}
 const sib=ancSibs(t),voted=Object.keys(ancMyPicks(SEL)).length;
 const favA=fav.filter(x=>x.k==='a');let cross='';if(favA.length&&typeof D!=='undefined'&&D&&D.tid===SEL){const H=[];for(const r of (D.roles||[]))for(const c of ((D.cands&&D.cands[r.id])||[])){const nm=c.name||c.cand_name||'';const f=favA.find(x=>x.label===nm);if(f&&H.length<2)H.push({r,c,nm})}
  cross=H.map(h=>`<button class="anc-x" data-act="anc-deck" data-t="${esc(SEL)}" data-r="${+h.r.id}" data-c="${+(h.c.candidate_id||h.c.cand_id||h.c.id||0)}"><small>내 배우</small><b>${esc(ancJo(ancNm(h.nm),'이','가'))} ${esc(typeof chS==='function'?chS(h.r.ch):h.r.ch)} 역 후보예요</b><em>›</em></button>`).join('')}
 const WHY=['원작 이미지','연기 결','신선함','그냥 최애'];
 box.innerHTML=`<div class="anc-next"><h3>《${esc(t.title)}》 이어 가기</h3>
  <button class="anc-st${ww?' done':''}${!ww?' now':''}" data-act="anc-watch"${ww?' disabled':''}><i>${ww?'✓':1}</i><span><b>${ww?'볼래요, 남겨 뒀어요':'이 캐스팅이면 볼래요'}</b><small>${ww?'원작을 아직 못 봤다면 아래 감상하러 가기에서':voted?'지금 고른 배우들로 만든다면, 한 번 탭':'배역을 고르고 눌러도, 지금 눌러도 돼요'}</small></span></button>
  ${sib.length?`<div class="anc-sib"><small>다른 나라에서 다시 만든다면</small>${sib.slice(0,3).map(x=>`<button data-act="anc-sib" data-t="${esc(x.id)}">${esc(CATN[x.cat]||x.title)}</button>`).join('')}</div>`:`<a class="anc-st" href="#props"><i>2</i><span><b>다른 나라 판도 보고 싶어요</b><small>작품 제안판에서 한국판, 미국판, 일본판을 요청해요</small></span></a>`}
  <button class="anc-st" data-act="anc-wtalk"><i>3</i><span><b>같은 작품 팬들과</b><small>이 판의 이야기와 내 캐스팅 팀</small></span></button>
  ${voted&&!why?`<div class="anc-why"><small>이번 배역, 왜 끌렸나요?</small>${WHY.map(w=>`<button data-act="anc-why" data-r="${esc(w)}">${esc(w)}</button>`).join('')}</div>`:''}
  ${cross}</div>`}
/* ---- 다른 화면 맨 위: 앵커로 돌아가기 ---- */
function ancBack(){const A=ancGet();const v=typeof curView==='function'?curView():'';let host=null,isAnc=false;
 if(v==='page'){host=document.querySelector('#page .pg');isAnc=!!(A&&A.k==='a'&&PAGE&&PAGE.kind==='a'&&+PAGE.pid===+A.ref)}else if(v==='topic'){host=document.getElementById('topicView');isAnc=!!(A&&A.k==='w'&&SEL===A.ref)}
 const at=host&&(host.querySelector(':scope > .ahero')||host.querySelector(':scope > .th')||host.querySelector('.th'));
 document.querySelectorAll('.anc-back').forEach(e=>{if(!host||!host.contains(e)||isAnc||!A||(at&&e.previousElementSibling!==at))e.remove()});if(!A||!host||isAnc||host.matches('.pg.user,.pg.melogin'))return;if(host.querySelector('.anc-back'))return;
 const nm=A.k==='a'?ancNm(A.label):'《'+A.label+'》',h=`<button class="anc-back" data-act="anc-back">‹ ${esc(nm)} ${A.k==='a'?'페이지로':'판으로'}</button>`;if(at)at.insertAdjacentHTML('afterend',h);else host.insertAdjacentHTML('afterbegin',h)}
/* ---- 나 탭 허브: 내 최애 ---- */
function ancHub(){const pg=document.querySelector('#page .pg.user,#page .pg.melogin');if(!pg)return;const L=favAll().slice(0,10);let box=pg.querySelector('#meFav');
 if(!L.length){if(box)box.remove();return}
 if(!box){box=document.createElement('section');box.id='meFav';box.className='me-fav'}
 if(pg.matches('.pg.user')){const nw=pg.querySelector('#meNew'),card=pg.querySelector('.c2me');if(nw){if(nw.previousElementSibling!==box)nw.before(box)}else if(card&&card.nextElementSibling!==box)card.after(box)}
 else{const h=pg.querySelector('.ml-hero');if(h&&h.nextElementSibling!==box)h.after(box);else if(!h&&pg.firstElementChild!==box)pg.prepend(box)}
 const key=L.map(x=>x.k+x.ref+(x.pinned?1:0)).join(',');if(box.dataset.key===key)return;box.dataset.key=key;
 box.innerHTML=`<h3>내 최애</h3><div class="mf-row">${L.map(x=>{if(x.k==='a'){const u=IMG['p:'+x.label];return `<button class="mf-c a" data-act="anc-go" data-k="a" data-ref="${esc(x.ref)}" data-l="${esc(x.label)}"><span${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(ancNm(x.label))}</b><small data-mfa="${esc(x.ref)}">${x.pinned?'고정':''}</small></button>`}
  const t=(TOPICS||[]).find(y=>y.id===x.ref),p=t&&typeof shPoster==='function'?shPoster(t):'';const dd=t&&t.closes_at?Math.ceil((new Date(t.closes_at)-Date.now())/864e5):null;
  return `<button class="mf-c w" data-act="anc-go" data-k="w" data-ref="${esc(x.ref)}" data-l="${esc(x.label)}"><span${p?` style="background-image:url('${esc(p)}')"`:''}>${p?'':`<i>${esc(x.label)}</i>`}</span><b>${esc(x.label)}</b><small>${!t?'':(typeof isOpen==='function'&&!isOpen(t))?'결과 발표':dd!=null&&dd>=0?'D-'+dd:''}</small></button>`}).join('')}</div>`;
 try{loadNames(L.filter(x=>x.k==='a').map(x=>x.label)).then(()=>{box.dataset.key='';}).catch(()=>{})}catch(e){}
 L.filter(x=>x.k==='a').slice(0,4).forEach(async x=>{const R=await ancRolesFor(x.ref);const n=(R||[]).filter(r=>!(pend()||[]).some(p=>+p.rid===+r.rid)).length;const s=box.querySelector(`[data-mfa="${CSS.escape(x.ref)}"]`);if(s&&n)s.textContent=`고를 배역 ${n}${n>=10?'+':''}`})}
/* 길게 눌러 고정 */
(function(){let tm=null;document.addEventListener('pointerdown',e=>{const b=e.target.closest('#meFav .mf-c');if(!b)return;tm=setTimeout(()=>{tm=null;const k=b.dataset.k,ref=b.dataset.ref,l=b.dataset.l,o=favAll().find(x=>x.k===k&&x.ref===ref);favAdd(k,ref,l,!(o&&o.pinned));toast(o&&o.pinned?'고정을 풀었어요':'맨 앞에 고정했어요');b.dataset.lp='1';const bx=document.getElementById('meFav');if(bx)bx.dataset.key=''},600)});
 ['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,()=>{if(tm){clearTimeout(tm);tm=null}},true));
 document.addEventListener('click',e=>{const b=e.target.closest('#meFav .mf-c[data-lp]');if(b){delete b.dataset.lp;e.preventDefault();e.stopImmediatePropagation()}},true)})();
/* ---- 두 갈래 시작 화면: 내 최애로 이어 가기 ---- */
(function(){if(typeof fsPaint!=='function')return;const f=fsPaint;fsPaint=function(k){const r=f.apply(this,arguments);try{if((k||FS.k)==='home'){const L=favAll().slice(0,3),s=document.querySelector('#fstart .fs-sub');if(L.length&&s&&!document.querySelector('#fstart .fs-cont'))s.insertAdjacentHTML('afterend',`<div class="fs-cont"><small>이어 가기</small>${L.map(x=>x.k==='a'?`<button data-act="anc-fsact" data-ref="${esc(x.ref)}" data-l="${esc(x.label)}"><span${fsPh(x.label)}></span>${esc(ancJo(ancNm(x.label),'으로','로'))}</button>`:`<button data-act="anc-fswork" data-t="${esc(x.ref)}"><span class="po"${(()=>{const t=(TOPICS||[]).find(y=>y.id===x.ref);const p=t&&shPoster(t);return p?` style="background-image:url('${esc(p)}')"`:''})()}></span>《${esc(x.label)}》</button>`).join('')}</div>`)}}catch(e){}return r}})();
/* ---- 덱: 배우로 고르는 동안은 캐스티의 다른 배우 추천 대신 그 배우가 어울릴 다른 배역, 작품 앵커 판은 비슷한 작품 ---- */
function ancDeckHint(){const hc=document.querySelector('#deck .hc');document.body.classList.toggle('anc-noai',false);if(!hc){return}let el=hc.querySelector('.anc-hint');const t=typeof curTopic==='function'&&curTopic(),A=ancGet();
 let html='',mode='';if(typeof FS!=='undefined'&&FS.on&&t){mode='a';const nm=ancNm(FS.name),rest=DECK.slice(DI+1,DI+4);html=`<small>캐스티 메모</small><p>오늘은 ${esc(nm)} 차례라 다른 배우 추천은 쉬어요.${rest.length?` ${esc(ancJo(nm,'이','가'))} 어울릴 배역이 ${DECK.length-DI-1}곳 더 기다려요`:''}</p>${rest.length?`<div>${rest.map((x,i)=>`<button data-act="anc-jump" data-i="${DI+1+i}">《${esc(x.title)}》</button>`).join('')}</div>`:''}`}
 else if(A&&A.k==='w'&&t&&t.id===A.ref){mode='w';const S=ancSims((TOPICS||[]).find(x=>x.id===t.id)||t).slice(0,3);if(S.length)html=`<small>캐스티 메모</small><p>《${esc(t.title)}》 팬이라면 이런 판도 끌릴 거예요</p><div>${S.map(x=>`<button data-act="anc-deck" data-t="${esc(x.id)}">《${esc(x.title)}》</button>`).join('')}</div>`}
 document.body.classList.toggle('anc-noai',!!mode);
 if(!html){if(el)el.remove();return}if(!el){el=document.createElement('div');el.className='anc-hint';const arc=hc.querySelector('.hc-arc');(arc||hc.firstElementChild||hc).after(el)}if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="anc-jump"]');if(!b)return;e.preventDefault();if(typeof cardLeave==='function')cardLeave();DI=+b.dataset.i;DR=0;renderDeck()});
/* 작품으로 시작한 판을 다 고르면 결과 화면에 그 판 페이지로 가는 버튼 */
(function(){if(typeof renderDone!=='function')return;const f=renderDone;renderDone=function(t){const r=f.apply(this,arguments);try{const A=ancGet();if(A&&A.k==='w'&&t&&t.id===A.ref&&!(typeof FS!=='undefined'&&FS.on)){const box=document.querySelector('#deck .dk');if(box&&!box.querySelector('.anc-done')){const n=t.roles.filter(r=>r.mine||(pend()||[]).some(p=>p.rid===r.id)).length;box.insertAdjacentHTML('beforeend',`<div class="anc-done"><button class="b buy big" data-act="anc-back">《${esc(t.title)}》 판 페이지로</button>${ancGuest()&&n?`<button class="anc-keep" data-act="anc-keep" data-n="${n}">오늘 고른 ${n}표, 계정에 보관할까요?</button>`:''}</div>`)}}}catch(e){}return r}})();
/* 배우로 고르는 동안 덱 순서를 짝꿍 픽 순으로 바꾸지 않음 */
(function(){if(typeof pkOrder!=='function')return;const f=pkOrder;pkOrder=function(){if(typeof FS!=='undefined'&&FS.on)return;return f.apply(this,arguments)}})();
/* 체험 표 한도 가까이: 한 번만 권유 */
(function(){if(typeof guestPick!=='function')return;const f=guestPick;guestPick=async function(){const r=await f.apply(this,arguments);try{const n=(pend()||[]).length,M=typeof GUEST_MAX!=='undefined'?GUEST_MAX:20;if(n===M-3&&!sessionStorage.getItem('dc_anc_lim')){sessionStorage.setItem('dc_anc_lim','1');setTimeout(()=>ancAsk(`체험 표 ${n}개, 곧 한도예요`,`${M}표까지 이 기기에 보관해요. 계정에 보관하면 고른 표가 모두 집계에 들어가요.`),1400)}}catch(e){}return r}})();
/* 한 곳에서 돌림(숨은 탭이면 쉼) */
function ancTick(){if(document.hidden)return;try{ancBack()}catch(e){}try{ancPaintA()}catch(e){}try{ancPaintW()}catch(e){}try{ancHub()}catch(e){}try{if(typeof curView==='function'&&curView()==='deck')ancDeckHint();else document.body.classList.remove('anc-noai')}catch(e){}}
setInterval(ancTick,700);setInterval(()=>{if(!document.hidden)favLoad()},5000);setTimeout(favLoad,1500);
