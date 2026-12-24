/* ================= C 디자인 통일 (작품 목록, 작품 상세, 랭킹, 나, 배우, VS 특집) ================= */
/* ---- 공통 ---- */
function c2Short(ch){return chS(ch||'')}
function c2Dd(t){const ms=new Date(t.closes_at)-Date.now();if(t.closed_at||ms<=0)return '결과';const d=Math.floor(ms/864e5);return d<1?'D-DAY':'D-'+d}
function c2Deck(id){return (typeof DECK!=='undefined'&&DECK||[]).find(d=>d.id===id)}
function c2Faces(t,n){const d=c2Deck(t.id);if(!d)return [];return d.roles.flatMap(r=>r.cands||[]).filter(c=>hcImg(c.name)).sort((a,b)=>(b.votes||0)-(a.votes||0)).slice(0,n||4)}
function c2Prog(t){const d=c2Deck(t.id);if(!d||!d.roles.length)return 0;return Math.round(d.roles.filter(r=>r.mine).length/d.roles.length*100)}

/* ---- 작품 목록 ---- */
/* 12/12 David: 첫 화면에 열린 판 전체를 다 보여 주지 않고 큐레이션 줄만(이어서 고르기, 나를 위한 판, 오늘의 발견, 오늘의 원작). 나머지는 찾기와 종류 칩(=전체 보기), 맨 아래 접힌 "열린 판 모두 보기" */
const C2CUR={fav:null,ld:0,all:0,hide:new Set((()=>{try{return JSON.parse(localStorage.getItem('dc_c2hide')||'[]')}catch(e){return []}})()),hld:0};
/* 12/12 David: "관심 없어요". 카드를 길게 누르면 큐레이션 줄에서 뺌(찾기와 전체 목록에는 남음). 기기에 두고 로그인했으면 계정에도(c2_hide 298), 숨긴 작품의 종류와 장르는 나를 위한 판 순위를 낮춤 */
function c2HideSave(){try{localStorage.setItem('dc_c2hide',JSON.stringify([...C2CUR.hide].slice(-300)))}catch(e){}}
function c2HideLoad(){if(C2CUR.hld||!USER)return;C2CUR.hld=1;rpc('my_c2_hide',{}).then(a=>{let ch=0;for(const t of a||[])if(!C2CUR.hide.has(t)){C2CUR.hide.add(t);ch=1}if(ch){c2HideSave();if(typeof HOMEV!=='undefined'&&HOMEV)renderShelves()}}).catch(()=>{})}
function c2Hide(tid,on){if(on)C2CUR.hide.add(tid);else C2CUR.hide.delete(tid);c2HideSave();if(USER)rpc('c2_hide_set',{tid,on_:!!on}).catch(()=>{});track&&track('c2_hide',{t:tid,m:{on:!!on}});renderShelves()}
function c2Day(){return Math.floor((Date.now()+9*3600e3)/864e5)}
function c2Hash(s){let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h)}
function c2CurFav(){if(C2CUR.fav||C2CUR.ld||!USER)return;C2CUR.ld=1;rpc('my_fan_actors',{}).then(a=>{C2CUR.fav=new Set((a||[]).map(x=>x.name));if(typeof HOMEV!=='undefined'&&HOMEV)renderShelves()}).catch(()=>{})}
function c2Curated(open0,soon){c2CurFav();c2HideLoad();const H=C2CUR.hide,open=open0.filter(t=>!H.has(t.id));const hc={},hg={};for(const t of open0)if(H.has(t.id)){hc[t.cat]=(hc[t.cat]||0)+1;for(const g of ((t.work||{}).genres||[]))hg[g]=(hg[g]||0)+1}const used=new Set(soon.map(t=>t.id)),day=c2Day(),pick=(arr,n)=>{const o=[];for(const t of arr){if(o.length>=n)break;if(used.has(t.id))continue;used.add(t.id);o.push(t)}return o};
 const ts=(typeof PROF!=='undefined'&&PROF&&PROF.tastes)||{},cats=new Set(ts.cats||[]),gen=new Set(ts.genres||[]),fav=C2CUR.fav||new Set();
 const cands=t=>{const d=c2Deck(t.id);return d?d.roles.flatMap(r=>r.cands||[]).map(c=>c.name):[]};
 const cont=pick(open.filter(t=>{const p=c2Prog(t);return p>0&&p<100}).sort((a,b)=>c2Prog(b)-c2Prog(a)),6);
 const sc=t=>{let v=0;for(const n of cands(t))if(fav.has(n))v+=3;if(cats.has(t.cat))v+=1;for(const g of ((t.work||{}).genres||[]))if(gen.has(g))v+=1;v-=.5*(hc[t.cat]||0);for(const g of ((t.work||{}).genres||[]))v-=.3*(hg[g]||0);return v+(c2Hash(t.id+day)%100)/1000};
 const mine=pick(open.filter(t=>sc(t)>=1&&c2Prog(t)<100).sort((a,b)=>sc(b)-sc(a)),8);
 const fresh=open.filter(t=>c2Prog(t)===0);const disc=pick(fresh.slice().sort((a,b)=>c2Hash(a.id+day)-c2Hash(b.id+day)),1);
 const cl=CATS.filter(c=>open.some(t=>t.cat===c.id&&!used.has(t.id))),tc=cl.length?cl[day%cl.length]:null;
 const today=tc?pick(open.filter(t=>t.cat===tc.id).sort((a,b)=>c2Hash(a.id+day)-c2Hash(b.id+day)),8):[];
 const row=(h,arr,more)=>arr.length?`<div class="c2h"><b>${h}</b>${more||''}</div><div class="c2hot c2cur" data-shelf="${esc(h.replace(/:.*/,''))}">${arr.map(t=>c2Card(t,1)).join('')}</div>`:'';
 return `${row('이어서 고르기',cont)}${row(fav.size||cats.size||gen.size?'나를 위한 판':'지금 많이 고르는 판',mine.length?mine:pick(open.slice().sort((a,b)=>(b.votes||b.n_votes||0)-(a.votes||a.n_votes||0)),8))}
 ${disc.length?`<div class="c2h"><b>오늘의 발견</b></div><div class="c2one c2cur" data-shelf="오늘의 발견">${c2Card(disc[0],1)}</div>`:''}
 ${tc?row(`오늘의 원작: ${esc(tc.name)}`,today,`<button class="c2more" data-act="excat" data-c="${esc(tc.id)}">전체 보기</button>`):''}
 <div class="c2allw">${C2CUR.all?`<div class="c2h"><b>열린 판 모두</b></div><div class="c2g">${open.filter(t=>!used.has(t.id)).map(t=>c2Card(t)).join('')}</div>`:`<button class="c2allb" data-act="c2all">열린 판 모두 보기 (${open.length})</button>`}</div>`}
(function(){let tm=null,fired=0,sx=0,sy=0,pc=null;const end=()=>{clearTimeout(tm);tm=null};
 document.addEventListener('pointerdown',e=>{const c=e.target.closest('.c2cur .c2c');if(!c)return;pc=c;fired=0;sx=e.clientX;sy=e.clientY;end();tm=setTimeout(()=>{fired=1;try{navigator.vibrate&&navigator.vibrate(10)}catch(x){}const tid=decodeURIComponent((c.getAttribute('href')||'').replace(/^#/,''));const t=(TOPICS||[]).find(x=>x.id===tid);if(!t)return;
  dSheet(esc(t.title),`<div class="c2hs"><button class="b buy big" data-act="c2hide" data-t="${esc(tid)}">관심 없어요</button><p>추천 줄에서 빼요. 찾기와 열린 판 모두 보기에는 그대로 있어요</p><button class="lk" data-act="dshx">취소</button></div>`)},550)},{passive:true});
 document.addEventListener('pointermove',e=>{if(tm&&Math.hypot(e.clientX-sx,e.clientY-sy)>10)end()},{passive:true});
 ['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,end,{passive:true,capture:true}));
 /* 흐르는 줄(화제작, 마감 임박)의 자동 스크롤은 무시하고, 페이지나 누른 카드의 줄이 움직일 때만 취소 */document.addEventListener('scroll',e=>{if(!tm)return;const t=e.target;if(t===document||t===document.documentElement||(pc&&t.contains&&t.contains(pc)))end()},{passive:true,capture:true});
 document.addEventListener('contextmenu',e=>{if(e.target.closest('.c2cur .c2c'))e.preventDefault()});
 document.addEventListener('click',e=>{if(fired&&e.target.closest('.c2cur .c2c')){e.preventDefault();e.stopPropagation();fired=0}},true);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="c2hide"]');if(!b)return;e.preventDefault();typeof dSheetClose==='function'&&dSheetClose();const tid=b.dataset.t;c2Hide(tid,true);
  if(typeof toast==='function')toast('추천 줄에서 뺐어요')})})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="c2all"]');if(!b)return;e.preventDefault();C2CUR.all=1;renderShelves()});
/* 12/12 David: "어떤 작품을 캐스팅할까요"는 모든 칩(전체, 종류)이 같은 한 화면 판. 큰 플립 타일(지금 화제작) + 작은 플립 타일 둘(나를 위한 판 또는 오늘의 발견 / 새로 열린 판).
   타일은 플립차트처럼 위 반쪽이 접혀 내려가며 다음 작품으로, 세 타일은 엇갈려 넘어가고 같은 작품을 내지 않음. 판이 적으면 칸을 줄임. 모든 판은 맨 아래 "열린 판 모두 보기" 시트에서만 스크롤.
   마감은 카드의 D-day로만(내가 표를 낸 판의 마감은 나 탭 칩). 크기는 c2OneFit이 화면 높이에 맞춤 */
const C2F={tiles:[],tm:null,boot:0};
function c2Heat(t){return typeof c2shHeat==='function'?c2shHeat(t):(+t.votes||+t.n_votes||0)}
function c2FaceRow(t){const fc=c2Faces(t,3);return fc.length?`<span class="c2f-fc">${fc.map(c=>`<i style="background-image:url('${esc(hcImg(c.name))}')"></i>`).join('')}</span>`:''}
function c2FlipCard(t,kind,lab,i){const p=shPoster(t),dd=c2Dd(t),hot=dd==='D-DAY'||dd==='D-1',pr=c2Prog(t),d=c2Deck(t.id),nr=d?d.roles.length:0;
 const ph=`<span class="ph"${p?` style="background-image:url('${esc(p)}')"`:''}>${p?'':`<i>${esc(t.title)}</i>`}</span>`;
 if(kind==='hero')return `<a class="c2c c2f-c" href="#${esc(t.id)}" aria-label="${esc(t.title)}">${ph}<span class="c2f-in"><small>${esc(lab)}</small><b>${esc(t.title)}</b><em>${esc(verLabel(t.cat)||'')}</em><span class="c2f-m"><span class="dd${hot?' hot':''}">${dd}</span>${nr?`<span class="dd">배역 ${nr}</span>`:''}</span>${c2FaceRow(t)}${pr?`<span class="bar"><i style="width:${pr}%"></i></span>`:''}</span></a>`;
 return `<a class="c2c c2f-c" href="#${esc(t.id)}" aria-label="${esc(t.title)}">${ph}<span class="c2f-lb">${esc(lab)}</span><span class="dd${hot?' hot':''}">${dd}</span><span class="cap">${/^data:/.test(p||'')?'':`<b>${esc(t.title)}</b>`}${pr?`<span class="bar"><i style="width:${pr}%"></i></span>`:''}</span></a>`}
function c2Board(L0){c2CurFav();c2HideLoad();const H=C2CUR.hide,L=L0.filter(t=>!H.has(t.id)),day=c2Day(),now=Date.now();
 const hc={},hg={};for(const t of L0)if(H.has(t.id)){hc[t.cat]=(hc[t.cat]||0)+1;for(const g of ((t.work||{}).genres||[]))hg[g]=(hg[g]||0)+1}
 const ts=(typeof PROF!=='undefined'&&PROF&&PROF.tastes)||{},cats=new Set(ts.cats||[]),gen=new Set(ts.genres||[]),fav=C2CUR.fav||new Set();
 const cands=t=>{const d=c2Deck(t.id);return d?d.roles.flatMap(r=>r.cands||[]).map(c=>c.name):[]};
 const sc=t=>{let v=0;for(const n of cands(t))if(fav.has(n))v+=3;if(cats.has(t.cat))v+=1;for(const g of ((t.work||{}).genres||[]))if(gen.has(g))v+=1;v-=.5*(hc[t.cat]||0);for(const g of ((t.work||{}).genres||[]))v-=.3*(hg[g]||0);return v+(c2Hash(t.id+day)%100)/1000};
 const used=new Set(),take=(arr,n)=>{const o=[];for(const t of arr){if(o.length>=n)break;if(used.has(t.id))continue;used.add(t.id);o.push(t)}return o};
 const small=L.length<3,hero=take(L.slice().sort((a,b)=>c2Heat(b)-c2Heat(a)),small?L.length:Math.max(1,Math.min(6,L.length-4)));/* 12/12 David: 모든 칩이 전체와 같은 세 칸. 판이 2개 이하일 때만 큰 타일 하나 */
 const capA=Math.max(1,Math.min(6,Math.ceil((L.length-hero.length)/2)));/* 남은 판을 두 작은 타일이 나눠 가짐 */const cont=take(L.filter(t=>{const p=c2Prog(t);return p>0&&p<100}).sort((a,b)=>c2Prog(b)-c2Prog(a)),Math.min(3,capA));
 const named=fav.size||cats.size||gen.size;let mine=named?take(L.filter(t=>sc(t)>=1&&c2Prog(t)<100).sort((a,b)=>sc(b)-sc(a)),capA-cont.length):[];
 const fresh=t=>{const a=new Date(t.opens_at||t.created_at||0).getTime();return now-a<14*864e5};
 if(!named||cont.length+mine.length<2)mine=mine.concat(take(L.filter(t=>c2Prog(t)<100).sort((a,b)=>c2Hash(a.id+day)-c2Hash(b.id+day)),capA-cont.length-mine.length));
 const nw=take(L.filter(fresh).sort((a,b)=>new Date(b.opens_at||b.created_at)-new Date(a.opens_at||a.created_at)),6);
 const A=[...cont.map(t=>[t,'이어서 고르기']),...mine.map(t=>[t,named?'나를 위한 판':'오늘의 발견'])];let B=nw.map(t=>[t,'새로 열린 판']),bS='새로 열린 판';
 if(!B.length){B=take(L.slice().sort((a,b)=>c2Hash(b.id+day)-c2Hash(a.id+day)),6).map(t=>[t,'다른 판']);bS='다른 판'}/* 새로 열린 판이 없으면 남은 판을 날마다 다르게 */
 const tiles=[{k:'hero',s:'지금 화제작',items:hero.map((t,i)=>[t,`${EXCAT?'이 종류 ':''}화제 ${i+1}위`])}];
 if(!small&&A.length)tiles.push({k:'a',s:named?'나를 위한 판':'오늘의 발견',items:A});
 if(!small&&B.length)tiles.push({k:'b',s:bS,items:B});
 C2F.tiles=tiles;C2F.boot=Date.now();
 const solo=tiles.length===1,tileHTML=(T,n)=>T.items.length?`<div class="c2f c2f-${T.k==='hero'?'hero':'sm'}${solo?' solo':''} c2cur" data-f="${n}" data-i="0" data-shelf="${esc(T.s)}">${c2FlipCard(T.items[0][0],T.k==='hero'?'hero':'sm',T.items[0][1])}${T.items.length>1?`<span class="c2f-dots">${T.items.map((_,i)=>`<i${i?'':' class="on"'}></i>`).join('')}</span>`:''}</div>`:'';
 const sm=tiles.filter(T=>T.k!=='hero');
 return `${tileHTML(tiles[0],0)}${sm.length?`<div class="c2f-row n${sm.length}">${sm.map(T=>tileHTML(T,tiles.indexOf(T))).join('')}</div>`:''}
 <button class="c2allb" data-act="c2allsh">${EXCAT?esc((CATS.find(c=>c.id===EXCAT)||{}).name||'')+' ':''}열린 판 모두 보기 (${L0.length})</button>`}
function c2FlipTo(el,dir){const n=+el.dataset.f,T=C2F.tiles[n];if(!T||T.items.length<2)return;const k=T.items.length,i=((+el.dataset.i||0)+(dir||1)+k)%k;el.dataset.i=i;
 const html=c2FlipCard(T.items[i][0],T.k==='hero'?'hero':'sm',T.items[i][1]),old=el.querySelector('.c2f-c');if(!old)return;
 el.querySelectorAll('.c2f-dots i').forEach((d,j)=>d.classList.toggle('on',j===i));
 const rm=c2shRM&&c2shRM();const box=document.createElement('div');box.innerHTML=html;const nc=box.firstElementChild;
 if(rm){old.replaceWith(nc);return}
 const ob=old.cloneNode(true),ot=old.cloneNode(true),nb=nc.cloneNode(true);ob.className+=' c2f-l c2f-ob';ot.className+=' c2f-l c2f-ot';nb.className+=' c2f-l c2f-nb';
 old.replaceWith(nc);el.append(ob,ot,nb);setTimeout(()=>{ob.remove();ot.remove();nb.remove()},700);if(typeof pfScan==='function')try{pfScan(el)}catch(e){}}
function c2FlipTick(){clearTimeout(C2F.tm);C2F.tm=setTimeout(c2FlipTick,1500);if(document.hidden||!(typeof HOMEV!=='undefined'&&HOMEV))return;
 const els=[...document.querySelectorAll('#home .c2f[data-f]')];if(!els.length)return;const step=Math.floor((Date.now()-C2F.boot)/1500);if(step<2)return;
 const el=els[step%els.length];if(el._hold&&Date.now()<el._hold)return;c2FlipTo(el,1)}
(function(){let sx=0,sy=0,el=null,sw=0;
 document.addEventListener('pointerdown',e=>{el=e.target.closest('#home .c2f[data-f]');if(!el)return;sx=e.clientX;sy=e.clientY;sw=0;el._hold=Date.now()+8000},{passive:true});
 document.addEventListener('pointerup',e=>{if(!el)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.3){sw=1;c2FlipTo(el,dx<0?1:-1);track&&track('c2_flip',{m:{s:el.dataset.shelf}})}el._hold=Date.now()+6000;el=null},{passive:true});
 document.addEventListener('click',e=>{if(sw&&e.target.closest('.c2f')){e.preventDefault();e.stopPropagation();sw=0}},true)})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="c2allsh"]');if(!b)return;e.preventDefault();const H=C2CUR.hide;
 const L=(TOPICS||[]).filter(t=>isOpen(t)&&(!t.opens_at||new Date(t.opens_at)<=new Date())&&(!EXCAT||t.cat===EXCAT)).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at));
 dSheet(`${EXCAT?esc((CATS.find(c=>c.id===EXCAT)||{}).name||'')+' ':''}열린 판 ${L.length}개`,`<div class="c2g c2g-sh">${L.map(t=>c2Card(t)).join('')}</div>`);track&&track('c2_all',{m:{c:EXCAT||''}});
 if(typeof pfScan==='function')setTimeout(()=>{try{pfScan(document.getElementById('dSheet'))}catch(x){}},60)});
function c2OneFit(){const w=document.querySelector('#home .c2w.one');if(!w)return;const tb=document.querySelector('#tabbar'),bot=tb&&tb.getBoundingClientRect().height?tb.getBoundingClientRect().top:innerHeight;
 const top=w.getBoundingClientRect().top+scrollY,Hh=Math.max(380,Math.round(bot-top-26));w.style.height=Hh+'px';
 const fx=()=>[...w.children].filter(k=>!k.matches('.c2f,.c2f-row')).reduce((n,k)=>n+k.getBoundingClientRect().height+parseFloat(getComputedStyle(k).marginTop||0),0);
 w.classList.toggle('tight',Hh-fx()<400);const R=Hh-fx()-22,hasRow=!!w.querySelector('.c2f-row'),hero=hasRow?Math.round(R*.45):R;
 w.style.setProperty('--fh',Math.max(120,hero)+'px');w.style.setProperty('--fs',Math.max(120,R-hero-10)+'px')}
addEventListener('resize',()=>{clearTimeout(C2F.rt);C2F.rt=setTimeout(c2OneFit,120)});
setTimeout(()=>{const f=renderShelves;renderShelves=function(){const r=f.apply(this,arguments);try{c2OneFit();requestAnimationFrame(c2OneFit);setTimeout(c2OneFit,400);c2FlipTick()}catch(e){}return r};if(typeof HOMEV!=='undefined'&&HOMEV)c2OneFit()},0);/* 이 줄은 renderShelves 정의보다 앞에 있어 모든 감싸기가 끝난 뒤 맨 바깥에서 감쌈 */
const c2Shelf={};
function c2Card(t,big){const p=shPoster(t),fc=c2Faces(t,4),pr=c2Prog(t),dd=c2Dd(t),soon=dd==='D-DAY'||dd==='D-1';
 return `<a class="c2c pf-card${big?' big':''}" href="#${esc(t.id)}"><span class="ph"${p?` style="background-image:url('${esc(p)}')"`:''}>${p?'':`<i>${esc(t.title)}</i>`}</span><span class="dd${soon?' hot':''}">${dd}</span>
 <span class="cap"><small>${esc(verLabel(t.cat)||'')}</small><b>${esc(t.title)}</b>${big&&fc.length?`<span class="fc">${fc.map(c=>`<i style="background-image:url('${esc(hcImg(c.name))}')"></i>`).join('')}</span>`:''}${pr?`<span class="bar"><i style="width:${pr}%"></i></span>`:''}</span></a>`}
renderShelves=function(){const box=$('#home');if(!box)return;if(!(DECK&&DECK.length)&&!c2Shelf.ld){c2Shelf.ld=1;loadDeck().then(()=>{if(HOMEV)renderShelves()})}const all=(TOPICS||[]).filter(t=>!t.opens_at||new Date(t.opens_at)<=new Date());
 const open=all.filter(t=>isOpen(t)),closed=all.filter(t=>!isOpen(t)).sort((a,b)=>new Date(b.closed_at||b.closes_at)-new Date(a.closed_at||a.closes_at));
 const cats=CATS.filter(c=>open.some(t=>t.cat===c.id)),L=EXCAT?open.filter(t=>t.cat===EXCAT):open;
 const byD=L.slice().sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at)),soon=byD.filter(t=>new Date(t.closes_at)-Date.now()<3*864e5).slice(0,6),rest0=byD.filter(t=>!soon.includes(t)),rest=rest0.length?rest0:byD;/* 12/7 David: 종류의 판이 모두 마감 임박에 있어도 모든 판 칸은 비우지 않음 */
 box.innerHTML=`<div class="c2w one"><div class="c2t"><small>${EXCAT?esc((CATS.find(c=>c.id===EXCAT)||{}).name||'')+' 판 '+L.length+'개':'지금 열린 판 '+open.length+'개'}</small><h1>어떤 작품을 <em>캐스팅</em>할까요</h1></div>
 <div class="c2chips"><button data-act="excat" data-c="" class="${EXCAT?'':'on'}">전체</button>${cats.map(c=>`<button data-act="excat" data-c="${esc(c.id)}" class="${EXCAT===c.id?'on':''}">${esc(c.name)}</button>`).join('')}</div>
 ${c2Board(L)}
 <a class="c2add" href="#make"><b>+</b>보고 싶은 작품 제안하기</a></div>`};


/* ---- 지금 화제작(넷플릭스 Top 10, Trakt, TVmaze) ---- */
var C2BZ=null;
function c2BzTag(x){return x.kr?`넷플릭스 한국 ${x.kr}위`:x.gl?`넷플릭스 전세계 ${x.gl}위`:x.tt?`Trakt 급상승 ${x.tt}위`:'스트리밍 화제작'}
function c2Buzz(){if(C2BZ===null){C2BZ=[];sb.rpc('buzz_cards',{n:12}).then(({data})=>{C2BZ=(data||[]);if(HOMEV&&C2BZ.length)renderShelves()}).catch(()=>{})}
 const L=(C2BZ||[]).slice().sort((a,b)=>(b.tid?1:0)-(a.tid?1:0)).slice(0,10);if(!L.length)return'';
 return `<div class="c2h"><b>지금 화제작</b></div><div class="c2bz">${L.map(x=>{const p=x.poster?'https://image.tmdb.org/t/p/w342'+x.poster:'',inner=`<span class="ph"${p?` style="background-image:url('${esc(p)}')"`:''}>${p?'':`<i>${esc(x.title)}</i>`}</span><span class="tg">${esc(c2BzTag(x))}</span><b>${esc(x.title)}</b><small>${x.tid?'판 열림':'판 준비 중'}</small>`;const km=String(x.key||'').split(':');return x.tid?`<a class="bz on" href="#${esc(x.tid)}">${inner}</a>`:km[1]?`<button class="bz" data-act="wk-open" data-m="${km[0]==='movie'?'movie':'tv'}" data-id="${+km[1]}" aria-label="${esc(x.title)} 자세히">${inner}</button>`:`<span class="bz">${inner}</span>`}).join('')}</div>`}

/* ---- 작품 상세: 배역 보드 ---- */
var C2SEL=null;
function c2Ph(n){return String(hcImg(n)||IMG['p:'+n]||'').replace(/\/t\/p\/(?:w780|original)\//,'/t/p/h632/')}
function c2Nm(n){const d=dispName(n),m=d.match(/^(.*?)\s*\((.*)\)$/);return m?`<b>${esc(m[1])}</b><small>${esc(m[2])}</small>`:`<b>${esc(d)}</b>`}
function c2RoleFace(r){if(isSync(r))return r.actor?c2Ph(r.actor):'';/* 12/23: 확정된 배역은 확정 배우 사진 */const mv=D.myVote[r.id],cs=D.cands[r.id]||[];let c=mv&&cs.find(x=>x.candidate_id===mv.candidate_id);if(!c&&D.seen)c=cs.slice().sort((a,b)=>b.votes-a.votes)[0];return c?c2Ph(c.name):''}
function c2RoleHTML(r){const t=topic(),open=isOpen(t),mv=D.myVote[r.id],blind=open&&!mv&&!isOpt(r),cs0=D.cands[r.id]||[];
 const cs=blind?cs0.slice().sort((a,b)=>a.candidate_id-b.candidate_id):cs0.slice().sort((a,b)=>b.votes-a.votes),tot=total(r)||1,EXP=EXPC.has(r.id),LIM=blind?8:7;
 const op=r.orig?c2Ph(r.orig):'',ag=r.orig&&typeof ageTxt==='function'?'':'';
 const head=`<div class="c2rh"><h2>${esc(c2Short(r.ch))}</h2>${r.orig?`<a class="og" href="#a/${encodeURIComponent(r.orig)}${r.orig_pid?'~'+r.orig_pid:''}">${op?`<i style="background-image:url('${esc(op)}')"></i>`:''}${memOf(r.orig,r.orig_pid)?memLeft(r.orig):`원작 ${esc(dnS(r.orig))}${c2OrigAge(r)}`}</a>`:''}</div>${r.descr?`<p class="c2rd">${esc(r.descr)}</p>`:''}`;
 if(!cs.length)return `<article class="c2role">${head}<p class="empty3">아직 후보가 없어요</p>${open?c2Add(r):''}</article>`;
 if(blind){const sh=EXP?cs:cs.slice(0,LIM);
  return `<article class="c2role">${head}<div class="c2pk">${sh.map(c=>{const on=C2SEL&&C2SEL.rid===r.id&&C2SEL.cid===c.candidate_id,u=c2Ph(c.name),a=ageTxt(c.name);
   return `<button class="c2p${on?' on':''}" data-act="c2pick" data-rid="${r.id}" data-cid="${c.candidate_id}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><span class="nm">${c2Nm(c.name)}${a?`<em>${esc(a)}</em>`:''}</span>${on?'<span class="ok">한 표</span>':''}</button>`}).join('')}</div>
  ${cs.length>LIM?`<button class="c2more" data-act="moreCands" data-rid="${r.id}">${EXP?'접기':`후보 ${cs.length-LIM}명 더`}</button>`:''}${c2Add(r)}</article>`}
 const few=total(r)<LOWN,/* 12/23: 표가 5표 미만이면 순위와 비율 대신 표 수(docs/rules/2026-12-23-taste-first.md) */lead=cs[0],rest=EXP?cs.slice(1):cs.slice(1,LIM),lu=c2Ph(lead.name),mine=c=>mv&&mv.candidate_id===c.candidate_id,pc=c=>Math.round((c.votes||0)/tot*100);
 return `<article class="c2role">${head}${!open?`<div class="c2closed">투표 마감</div>`:''}
 <a class="c2ld" href="#a/${encodeURIComponent(lead.name)}"><span class="ph"${lu?` style="background-image:url('${esc(lu)}')"`:''}></span>${few?'':'<span class="cr">1</span>'}${mine(lead)?'<span class="me">내 표</span>':''}<span class="cap"><span class="nm">${c2Nm(lead.name)}</span><span class="pc">${few?`${lead.votes||0}<small>표</small>`:`${pc(lead)}<small>%</small>`}</span></span></a>
 <div class="c2ls">${rest.map((c,i)=>{const u=c2Ph(c.name),uo='';return `<a class="c2row${mine(c)?' me':''}" href="#a/${encodeURIComponent(c.name)}"><span class="n">${few?'':i+2}</span><span class="av${uo?' og':''}"${(u||uo)?` style="background-image:url('${esc(u||uo)}')"`:''}></span><span class="nm">${c2Nm(c.name)}</span><span class="br"><i style="width:${Math.max(2,pc(c)/Math.max(1,pc(lead))*100)}%"></i></span><span class="pc">${few?`${c.votes||0}표`:pc(c)+'%'}</span></a>`}).join('')}</div>
 ${cs.length>LIM?`<button class="c2more" data-act="moreCands" data-rid="${r.id}">${EXP?'접기':`후보 ${cs.length-LIM}명 더`}</button>`:''}
 <a class="c2vsq" href="#vs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.5 4L7 12.5h4.5L11 20l6-8.5h-4.5z"/></svg>VS로 빠르게</a>${open?c2Add(r):''}</article>`}
function c2Add(r){return `<details class="c2addc"><summary>후보에 없는 배우 올리기</summary><div class="row2"><input type="text" id="ad${r.id}" placeholder="배우 이름" maxlength="20" aria-label="새 후보 배우 이름"><button class="b sm" data-act="add" data-rid="${r.id}">올리기</button></div></details>`}
renderRoles=function(){const box=$('#roles');if(!box||!D)return;if(SROLE>=D.roles.length)SROLE=0;
 const rs=D.roles.length>1?`<div class="c2rs" role="tablist">${D.roles.map((r,i)=>{const u=c2RoleFace(r),uo=!u&&r.orig?c2Ph(r.orig):'',done=isSync(r)?D.mySync[r.id]:D.myVote[r.id];return `<button role="tab" class="${i===SROLE?'on':''}${done?' v':''}" data-act="rchip" data-i="${i}"><span class="av${isSync(r)?' act':''}"${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(c2Short(r.ch))}</b>${u?`<small class="c2rs-k">${isSync(r)?esc(c2Short(r.actor)):done?'내 픽':total(r)<LOWN?'':'지금 1위'}</small>`:''}</button>`}).join('')}</div>`:'';
 const r=D.roles[SROLE];box.classList.add('c2');box.innerHTML=D.roles.length?rs+(isSync(r)?roleHTML(r,SROLE):c2RoleHTML(r)):'<p class="empty3">배역이 없어요</p>'};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="c2pick"]');if(!b)return;e.preventDefault();const rid=+b.dataset.rid,cid=+b.dataset.cid;
 if(C2SEL&&C2SEL.rid===rid&&C2SEL.cid===cid){C2SEL=null;const x=document.createElement('button');x.dataset.act='vote';x.dataset.rid=rid;x.dataset.cid=cid;x.hidden=true;document.body.appendChild(x);x.click();x.remove();navigator.vibrate&&navigator.vibrate([12,40,24]);return}
 C2SEL={rid,cid};navigator.vibrate&&navigator.vibrate(6);renderRoles()},true);
/* 작품 탭 버튼의 이모지 제거 */
(function(){document.querySelectorAll('#tTabs button > span[aria-hidden]').forEach(s=>s.remove())})();

/* 작품 머리: 보고 싶어요가 0이면 숨김 */
(function(){const f=renderHead;renderHead=function(){f();const t=topic&&topic();const b=document.querySelector('#tInfo [data-act="want"]');if(b&&t)b.classList.toggle('zero',!(t.wants>0)&&!WANTS.has(t.id))}})();

/* ---- 랭킹 ---- */
function c2Pod(L,ph,val,href){const t=[L[1],L[0],L[2]].filter(Boolean);return `<div class="c2pod">${t.map(x=>{const r=L.indexOf(x)+1,u=ph(x);return `<a class="p${r}" href="${href(x)}"><span class="av"${u?` style="background-image:url('${esc(u)}')"`:''}><i>${r}</i></span><b>${esc(x._n)}</b><small>${val(x)}</small></a>`}).join('')}</div>`}
renderFanBoard=function(){const b=$('#fanb');if(!b)return;const L=FANB.slice().sort((a,b)=>(b.votes-a.votes)||(b.fans-a.fans)).map(r=>Object.assign({},r,{_n:dnS(r.name)}));
 if(!L.length){b.innerHTML='<p class="empty3">후보가 올라오면 배우별 화력이 집계돼요.</p>';return}const href=x=>`#a/${encodeURIComponent(x.name)}`;
 loadOrig(L.map(x=>x.name)).then(ch=>{if(ch)renderFanBoard()});
 b.innerHTML=c2Pod(L,x=>c2Ph(x.name),x=>`${fmt(x.votes)}표`,href)+`<div class="c2rk">${L.slice(3).map((x,i)=>{const u=c2Ph(x.name);return `<a class="c2rr" href="${href(x)}"><span class="n">${i+4}</span><span class="av"${u?` style="background-image:url('${esc(u)}')"`:''}></span><span class="nm"><b>${esc(x._n)}</b><small>팬 ${fmt(x.fans)}, 1위 ${x.leads}</small></span><span class="v">${fmt(x.votes)}<small>표</small></span></a>`}).join('')}</div>
 <div class="c2srch"><input type="text" id="aSearch" maxlength="20" placeholder="배우 찾기" aria-label="배우 이름"><button data-act="asearch" aria-label="찾기"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg></button></div>`};
renderRank=function(){const b=$('#rank');if(!b)return;if(!LEAD.length){b.innerHTML='<p class="empty3">아직 순위가 없어요</p>';return}
 b.innerHTML=`<div class="c2rk">${LEAD.slice(0,10).map((r,i)=>`<a class="c2rr${PROF&&r.id===PROF.id?' me':''}" href="#u/${encodeURIComponent(r.nickname)}"><span class="n">${i+1}</span><span class="av ini">${esc(String(r.nickname).slice(0,1))}</span><span class="nm"><b>${esc(r.nickname)}</b><small>${GRADES[grade(fm(r))][1]}</small></span><span class="v">${fmt(fm(r))}<small>명성</small></span></a>`).join('')}</div>`};
(function(){document.querySelectorAll('.rknav button > span[aria-hidden]').forEach(s=>s.remove());const side=document.querySelector('.side');if(side&&!side.querySelector('.c2rt')){const h=document.createElement('div');h.className='c2rt';h.innerHTML='<small>지금 캐스트버스에서</small><h1>누가 <em>가장 뜨거울</em>까요</h1>';side.insertBefore(h,side.firstChild)}})();

/* ---- 나 (유저 페이지) v2 ---- */
const C2I={week:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',report:'<path d="M5 20V10M12 20V4M19 20v-7"/>',av:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',vote:'<path d="M5 12l4 4 10-10"/>',sheet:'<rect x="5" y="10" width="14" height="9" rx="1"/><path d="M5 10l2-4h12l-2 4"/>',badge:'<path d="M12 3l7 4v6c0 4-3 7-7 8-4-1-7-4-7-8V7z"/>',taste:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4"/>',set:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'};
const C2B=['<path d="M5 12l4 4 10-10"/>','<path d="M6 9h11v5a5 5 0 0 1-10 0zM17 10h2a2 2 0 0 1 0 4h-2"/>','<path d="M12 3l2 5 5 .5-4 3.5 1 5-4-2.5-4 2.5 1-5-4-3.5 5-.5z"/>','<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>','<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>','<path d="M12 20v-8M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>','<rect x="5" y="10" width="14" height="9" rx="1"/><path d="M5 10l2-4h12l-2 4"/>','<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>','<path d="M5 6h14v9h-7l-4 3v-3H5z"/>','<path d="M12.5 3L6 13h5l-1 8 7-11h-5z"/>','<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>','<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>'];
const C2CAT={bio:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',wn:'<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>',k2:'<path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4"/>',k2us:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',us2k:'<path d="M5 21V4h12l-2 4 2 4H5"/>',ip2live:'<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M10 9l5 3-5 3z"/>'};
function c2Svg(d){return `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`}
let C2BUB=null;
function c2Bubbles(box){cancelAnimationFrame(C2BUB);if(!box||!box.isConnected)return;const W=box.clientWidth,H=box.clientHeight;
 const B=[...box.querySelectorAll('.tb')].map(el=>{const r=el.offsetWidth/2;return {el,r,x:r+Math.random()*Math.max(1,W-2*r),y:r+Math.random()*Math.max(1,H-2*r),vx:(Math.random()-.5)*.6,vy:(Math.random()-.5)*.6,m:r*r}});let drag=null;
 box.onpointerdown=e=>{const t=e.target.closest('.tb');if(!t)return;drag=B.find(b=>b.el===t);box.setPointerCapture(e.pointerId)};
 box.onpointermove=e=>{if(!drag)return;const R=box.getBoundingClientRect(),nx=e.clientX-R.left,ny=e.clientY-R.top;drag.vx=(nx-drag.x)*.3;drag.vy=(ny-drag.y)*.3;drag.x=nx;drag.y=ny};box.onpointerup=()=>drag=null;
 const step=()=>{if(!box.isConnected)return;for(const b of B){if(b!==drag){b.vx+=(Math.random()-.5)*.04-(b.x-W/2)*.0003;b.vy+=(Math.random()-.5)*.04-(b.y-H/2)*.0004;b.vx*=.992;b.vy*=.992;b.x+=b.vx;b.y+=b.vy}
   if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.7}if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*.7}if(b.y<b.r){b.y=b.r;b.vy=Math.abs(b.vy)*.7}if(b.y>H-b.r){b.y=H-b.r;b.vy=-Math.abs(b.vy)*.7}}
  for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],c=B[j],dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy)||1,o=a.r+c.r+2-d;
   if(o>0){const nx=dx/d,ny=dy/d,ma=a===drag?1e9:a.m,mc=c===drag?1e9:c.m,ta=mc/(ma+mc),tc=ma/(ma+mc);a.x-=nx*o*ta;a.y-=ny*o*ta;c.x+=nx*o*tc;c.y+=ny*o*tc;
    const rv=(c.vx-a.vx)*nx+(c.vy-a.vy)*ny;if(rv<0){const k=-1.6*rv/(1/a.m+1/c.m);if(a!==drag){a.vx-=k/a.m*nx;a.vy-=k/a.m*ny}if(c!==drag){c.vx+=k/c.m*nx;c.vy+=k/c.m*ny}}}}
  for(const b of B)b.el.style.transform=`translate(${b.x-b.r}px,${b.y-b.r}px)`;C2BUB=requestAnimationFrame(step)};step()}
let C2TR=null;

(function(){const f=renderUser;renderUser=function(d){f(d);try{c2User(d)}catch(e){console.error(e)}}})();
function c2User(d){const pg=document.querySelector('.pg.user');if(!pg)return;pg.dataset.me=d.me?'1':'0';const p=d.profile,s=d.stats,F=fm(p),g=grade(F),nx=GRADES[g+1],prog=nx?clamp((F-GRADES[g][0])/(nx[0]-GRADES[g][0]),0,1):1,rate=s.decided?Math.round(s.hits/s.decided*100):null;
 const C=2*Math.PI*44,ring=`<svg class="rg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="on" cx="50" cy="50" r="44" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-prog)}"/></svg>`;
 const tile=(ic,v,l)=>`<span class="st">${c2Svg(ic)}<b>${v}</b><small>${l}</small></span>`;
 const likes=(s.sheet_likes||0)+(s.comment_likes||0)+(s.fan_likes||0);
 const hero=`<div class="c2me"><div class="top">${ring}<div class="id"><small>${d.me?'내 캐스팅 디렉터 카드':'캐스팅 디렉터'}</small><h1>${esc(p.nickname)}</h1><span class="gr">${GRADES[g][1]}</span></div></div>
  <div class="pts"><div class="pl"><b>${fmt(F)}<small>명성</small></b>${nx?`<span>${GRADES[g+1][1]}까지 ${fmt(nx[0]-F)}</span>`:''}</div><div class="bar"><i style="width:${Math.round(prog*100)}%"></i></div><span class="rkl">랭킹 ${fmt(p.rank)}위, 포인트 ${fmt(p.points)}P</span></div>
  <div class="sts">${tile(C2B[3],rate==null?'-':rate+'%','적중률')}${tile(C2B[0],fmt(s.votes),'던진 표')}${tile(C2B[7],fmt(likes),'받은 공감')}${d.me?tile(C2B[2],fmt(p.points)+'P','내 포인트').replace('class="st"','class="st" id="mePt"'):tile(C2B[6],fmt(s.sheets),'시트')}</div></div>`;
 /* 취향 버블 */
 const cats=d.taste&&d.taste.cats?Object.entries(d.taste.cats).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,8):[];const mx=cats.length?cats[0][1]:1;
 const taste=cats.length?`<div class="c2sh"><b>내 취향</b></div><div class="c2taste" id="c2taste">${cats.map(([k,v])=>{const w=Math.round(62+46*Math.sqrt(v/mx));return `<span class="tb" style="width:${w}px;height:${w}px">${c2Svg(C2CAT[k]||C2B[2])}<small>${esc((CATS.find(c=>c.id===k)||{}).name||k)}</small></span>`}).join('')}</div>`:'';
 /* 내 캐스팅 팀: 작품별 카드, 배역 사진 로테이션 */
 const G={};(d.votes||[]).forEach(v=>{(G[v.tid]=G[v.tid]||{t:v.title,tid:v.tid,cs:[]}).cs.push(v)});const teams=Object.values(G).filter(x=>x.cs.length).slice(0,10);
 const team=teams.length?`<div class="c2sh"><b>내 캐스팅 팀</b><small>${teams.length}개 작품</small></div><div class="c2fl" id="c2fl"><div class="fl-st">${teams.map((x,pi)=>{const n=x.cs.length,sh=x.cs.slice(0,4),cols=n===1?1:n===3?3:2;return `<div class="fp${pi?'':' on'}" data-i="${pi}"><a class="fh" href="#${esc(x.tid)}"><b>${esc(x.t)}</b><small>내 캐스팅 ${n}명 →</small></a><div class="fg" style="--c:${cols}">${sh.map((v,k)=>`<a class="ft" href="#a/${encodeURIComponent(v.name)}">${(()=>{const u=c2Ph(v.name);return `<span class="ph" data-n="${esc(v.name)}"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<i class="ini">${esc(dispName(v.name).slice(0,1))}</i>`}</span>`})()}<span class="tx"><em>${esc(c2Short(v.ch))} 역</em><b>${esc(dnS(v.name))}</b></span>${k===3&&n>4?`<i class="more">+${n-4}</i>`:''}</a>`).join('')}</div></div>`}).join('')}</div>${teams.length>1?`<div class="fl-nav"><button data-act="flp" data-d="-1" aria-label="이전 작품">←</button><span class="fl-pg"><b>1</b> / ${teams.length}</span><button data-act="flp" data-d="1" aria-label="다음 작품">→</button></div>`:''}</div>`:'';
 /* 업적 */
 STATS_CUR=s;const bd=BADGES.map((b,i)=>{const v=Math.min(b[3](s)||0,b[4]);return {i,on:v>=b[4],l:b[1],v,max:b[4]}}),non=bd.filter(x=>x.on).length;
 const badges=`<div class="c2sh"><b>업적</b><small>${non}/${bd.length}</small></div><div class="c2bd">${bd.sort((a,b)=>b.on-a.on).map(x=>`<span class="bd${x.on?' on':''}" title="${esc(BADGES[x.i][2])}"><i>${badgeArt(x.i,x.on,x.v/x.max)}</i><small>${esc(x.l)}</small></span>`).join('')}</div>`;
 const uh=pg.querySelector('.uhero');if(uh)uh.outerHTML=hero;
 const ix=pg.querySelector('.dindex');if(ix){ix.insertAdjacentHTML('beforebegin',taste+team+(d.me?'':'')+badges+'<div class="c2sh"><b>'+(d.me?'내 기록':'메뉴')+'</b></div>');
  ix.querySelectorAll('button').forEach(b=>{const s0=b.querySelector('.di');if(s0)s0.innerHTML=c2Svg(C2I[b.dataset.k]||C2B[2])})}
 pg.querySelectorAll('.badges2 .bdg').forEach((el,i)=>{const s0=el.querySelector('.bi');if(s0)s0.innerHTML=c2Svg(C2B[i]||C2B[2])});
 setTimeout(()=>{c2Bubbles($('#c2taste'));c2TeamRot()},50)}

/* ---- 배우 페이지 ---- */
const C2PL={'South Korea':'대한민국','Korea':'대한민국','USA':'미국','United States':'미국','U.S.A.':'미국','UK':'영국','United Kingdom':'영국','England':'영국','China':'중국','Japan':'일본','Taiwan':'대만','Hong Kong':'홍콩','Canada':'캐나다','Australia':'호주','France':'프랑스','Seoul':'서울','Busan':'부산','Incheon':'인천','Daegu':'대구','Gwangju':'광주','Daejeon':'대전','Gyeonggi-do':'경기도','London':'런던','New York City':'뉴욕','Los Angeles':'로스앤젤레스','Beijing':'베이징','Shanghai':'상하이','Tokyo':'도쿄','Taipei':'타이베이'};
function c2Place(s){return String(s||'').split(/,\s*/).map(x=>C2PL[x.trim()]||x.trim()).filter((x,i,a)=>a.indexOf(x)===i).join(' ')}
(function(){const f=renderActor;renderActor=async function(){await f.apply(this,arguments);try{c2Actor()}catch(e){console.error(e)}}})();
function c2Actor(){const pg=document.querySelector('.pg.actor');if(!pg)return;
 pg.querySelectorAll('.ahero .astats > span').forEach(sp=>{const v=(sp.querySelector('b')||{}).textContent;if(v==='0'||v==='-')sp.remove()});
 const st=pg.querySelector('.ahero .astats');if(st&&!st.children.length)st.remove();
 pg.querySelectorAll('.ahero p.sub').forEach(p=>{p.innerHTML=p.innerHTML.replace(/, ([A-Za-z][^<]*)$/,(m,x)=>', '+esc(c2Place(x)))});
 const dl=pg.querySelector('.ahero p.dl');if(dl)dl.remove();
 const ph=pg.querySelector('.ahero img.aph');if(ph){const h=pg.querySelector('.ahero');h.style.setProperty('--ab',`url('${ph.src}')`);h.classList.add('c2a')}
 const cs=pg.querySelector('.cheer-st');if(cs&&[...cs.querySelectorAll('b')].every(b=>/^(0|-|0일)$/.test(b.textContent.trim()))){const nx=cs.nextElementSibling;if(nx&&/아직/.test(nx.textContent))nx.remove();cs.remove()}
 if(!pg.querySelector('.cheer-st'))pg.querySelectorAll('.cheer p, .cheer .sub').forEach(x=>{if(/아직 이번 달 응원/.test(x.textContent))x.remove()});
 pg.querySelectorAll('.race .row2 .b.sm.buy').forEach(b=>b.textContent='한 표')}

/* ---- VS 특집(케미, 원작 대 새 얼굴)도 확정 VS 디자인으로 ---- */
vsRenderSpecial=function(box){const d=DUEL,R=d.res,[L,Rt]=vsSides(),ver=verLabel(d.cat),W=box.clientWidth||360,H=vsFitH(d)||Math.max(300,Math.min(innerHeight-(DUEL&&DUEL.res?420:340),760)),h=d.hi2;
 const cls=s=>R?(R.bad?'lose':R.pick===s.key?'win':'lose'):h?(h===s.key?'hi':'dim'):'idle';
 const ik=d.pk+':'+d.t0,intro=!h&&!R&&(VSF_INK!==ik||performance.now()-VSF_INT<900);if(intro&&VSF_INK!==ik&&box.offsetParent){VSF_INK=ik;VSF_INT=performance.now()}/* 12/12: 같은 작업 안에서 칸 높이를 맞춰 다시 그려도 등장 연출을 지킴 */
 const pct=s=>R&&R.tot?Math.round((R.pick===s.key?R.same:R.tot-R.same)/R.tot*100):null;
 const body=(s,pos)=>d.kind==='chem'?`<span class="ph2c"><span class="t">${vsfPhC(s.m.name)}</span><span class="b">${vsfPhC(s.f.name)}</span></span><span class="hl"></span><span class="nm"><b>${esc(dnS(s.m.name))}</b><em>× ${esc(dnS(s.f.name))}</em></span>`
  :d.kind==='legacy'?`${vsfPh(s.n,W,H,pos,R?R.pick===s.key:h===s.key)}<span class="hl"></span><span class="tg2">${esc(s.y||'')}${s.wk?' '+esc(c2Short(s.wk)):''}</span><span class="nm">${vsfNm(s.n)}</span>`
  :`${vsfPh(s.n,W,H,pos,R?R.pick===s.key:h===s.key)}<span class="hl"></span><span class="tg2">${s.key==='orig'?'원작':'새 얼굴'}</span><span class="nm">${vsfNm(s.n)}</span>`;
 const half=(s,pos)=>`<button class="${pos} ${cls(s)}" data-act="c2sp" data-v="${s.key}">${body(s,pos)}${R&&!R.bad&&pct(s)!=null?`<span class="pct">${R.tot<LOWN?(R.pick===s.key?R.same:R.tot-R.same)+'표':pct(s)+'%'}</span>`:''}${h===s.key&&!R?'<span class="ask2"><b>한 번 더 탭하면 확정</b></span>':''}${R&&R.pick===s.key?'<span class="cast2">PICK!</span>':''}</button>`;
 const q=d.kind==='legacy'?`역대 ${esc(d.ch)}, 누가 최고?`:d.kind==='chem'?`${esc(c2Short(d.rm.ch))} × ${esc(c2Short(d.rf.ch))}, 더 끌리는 커플은?`:`${esc(c2Short(d.ch))} 역, 원작 그대로?`;
 box.innerHTML=`<div class="vsf c2sp ${d.kind}"><div class="vsf-hd">${d.tid?`<a href="#${esc(d.tid)}">${esc(d.title)}${ver?' '+esc(ver):''}</a>`:`<a>${esc(d.title)}</a>`}<b>${q}</b></div>
<div class="fight${intro?' intro':''}" style="height:${H}px">${half(L,'l')}${half(Rt,'r')}<span class="vsb">VS</span><span class="wl"></span></div>
${R&&!R.bad?(()=>{const nmOf=s=>d.kind==='chem'?`${c2Short(dispName(s.m.name))} × ${c2Short(dispName(s.f.name))}`:dispName(s.n);const lp=pct(L);return vsResHTML(nmOf(L),nmOf(Rt),lp,R.tot,R.pick===L.key?0:1)})():''}${vsStreakHTML()}
${d.kind==='legacy'&&R&&d.line?`<div class="c2line"><b>역대 ${esc(d.ch)}</b>${d.line.map(x=>`<span><em>${esc(x.year||'')}</em>${esc(x.name)} <small>${esc(c2Short(x.work||''))}</small></span>`).join('')}</div>`:''}
<div class="hc-bar vsf-bar${R?' one':''}">${R?(R.bad?'':'<button class="hb main" data-act="vsNext">다음 대결<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'):'<button class="hb" data-act="vsBad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14V4M7 14l4 6c1.1 0 2-.9 2-2v-3h5.3a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.1 4H7M7 14H4V4h3"/></svg>둘 다 별로</button><button class="hb main" data-act="vsNext">다른 대결<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'}</div></div>`};
document.addEventListener('click',e=>{const d=DUEL;if(!d||!d.kind)return;const b=e.target.closest('[data-act="c2sp"]');
 if(!b){if(d.hi2&&!d.res&&e.target.closest('#duel')&&!e.target.closest('[data-act]')){d.hi2=null;renderDuel()}return}
 e.preventDefault();if(d.res)return;const k=b.dataset.v;if(d.hi2!==k){d.hi2=k;try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}renderDuel();return}vsPick(k,false)});/* 12/13 David: 두 번 탭으로 확정 */

/* ---- P2 15: 배우 페이지, 남의 페이지에서는 들어온 탭을 그대로 켜 둠 ---- */
var C2TAB='#';
(function(){const f=navItems;navItems=function(){const L=f(),v=curView(),own=L[4][3];
 if(v==='page'&&PAGE&&!own&&(PAGE.kind==='a'||PAGE.kind==='u')){L.forEach(x=>x[3]=x[0]===C2TAB)}
 else{const on=L.find(x=>x[3]);if(on)C2TAB=on[0]}return L}})();

/* ---- P2 17: 육각 타일 작품명은 단어 단위로 줄여 두 줄까지 ---- */
function c2HexLab(t){t=String(t||'').replace(/&amp;/g,'&');if(t.length<=6)return t;const w=t.split(/\s+/);let o='';for(const x of w){if((o+' '+x).trim().length>9)break;o=(o+' '+x).trim()}
 if(!o)o=w[0].slice(0,5);return o.length<t.length?o+'…':o}
(function(){const f=storyRings;storyRings=function(){return f.apply(this,arguments).replace(/<em>([^<]*)<\/em>/g,(m,x)=>`<em>${esc(c2HexLab(x))}</em>`)}})();

/* ---- P2 18: 원작 배우 나이는 원작 공개 당시 기준 ---- */
const C2OA={};
(function(){const f=loadTopic;loadTopic=async function(){const r=await f.apply(this,arguments);const tid=SEL;if(tid&&!C2OA[tid]){C2OA[tid]={};rpc('cast_links',{tid}).then(L=>{(L||[]).forEach(x=>{if(x.ob&&x.oy&&!C2OA[tid][x.rid])C2OA[tid][x.rid]=x.oy-x.ob});if(D&&D.tid===tid)renderRoles()}).catch(()=>{})}return r}})();
function c2OrigAge(){return ''}

/* ---- P2 21: 추천 노출 확대 (VS 확정 직후, 나 탭) ---- */
function c2RelItem(d,r,why){const v=verLabel(d.cat),u=d.vposter||d.poster;return `<a class="rl" href="#${esc(d.id)}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><span class="tx"><b>《${esc(d.title)}》${v?' '+esc(v):''} ${esc(c2Short(r.ch))} 역</b><small>${why}</small></span><i>›</i></a>`}
function c2RelFor(names,skipRid,n){const out=[],used=new Set(),pd=pend(),open=r=>!r.mine&&!pd.some(p=>p.rid===r.id);
 for(const nm of names){for(const d of (DECK||[])){if(out.length>=n)break;if(used.has(d.id))continue;const r=(d.roles||[]).find(r=>r.id!==skipRid&&open(r)&&(r.cands||[]).some(c=>c.name===nm));
  if(r){used.add(d.id);out.push(c2RelItem(d,r,`<em>${esc(dnS(nm))}</em>, 여기서도 후보예요`))}}}
 if(out.length<n){const s=(DECK||[]).filter(d=>!used.has(d.id)&&new Date(d.closes_at)>Date.now()).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at));
  for(const d of s){if(out.length>=n)break;const r=(d.roles||[]).find(open);if(r){used.add(d.id);const h=Math.ceil((new Date(d.closes_at)-Date.now())/36e5);out.push(c2RelItem(d,r,h<=24?'오늘 마감':`마감 D-${Math.ceil(h/24)}`))}}}
 return out}
async function c2EnsureDeck(){if(!(DECK&&DECK.length))try{await loadDeck()}catch(e){}}
/* VS: 확정하면 그 배우가 후보인 다른 배역을 아래에 */
(function(){const f=vsfCast;vsfCast=async function(d,k){const w=k==='a'?d.a:d.b;f.apply(this,arguments);await c2EnsureDeck();
 const it=c2RelFor([w.name],d.rid,2);let box=$('#c2vsRel');if(!box){const du=$('#duel');if(!du)return;du.insertAdjacentHTML('afterend','<div class="hc-rel c2vsrel" id="c2vsRel"></div>');box=$('#c2vsRel')}
 if(it.length)box.innerHTML=`<b class="hd">이어서 고르기</b>${it.join('')}`}})();
/* 나 탭: 내 픽 배우가 후보인 판, 곧 마감인 판 */
(function(){const f=c2User;c2User=function(d){f(d);if(!d.me)return;c2EnsureDeck().then(()=>{const pg=document.querySelector('.pg.user');if(!pg||pg.querySelector('.c2merel'))return;
 const names=[...new Set((d.votes||[]).map(v=>v.name))];const it=c2RelFor(names,null,3);if(!it.length)return;
 const at=pg.querySelector('.c2sh');if(at)at.insertAdjacentHTML('beforebegin',`<div class="hc-rel c2merel"><b class="hd">이어서 고르기</b>${it.join('')}</div>`)})}})();

/* ---- P2 22: 팬 투표 중인 배역의 원작 배우를 머리에 표시 (포스터 속 인물 구분은 자동으로 할 수 없어 원작 얼굴로 대신) ---- */
(function(){const f=renderDeckC;renderDeckC=function(box,t,r){f.apply(this,arguments);if(!r||!r.orig)return;const u=c2Ph(r.orig),hd=box.querySelector('.hc-hd > div');if(!hd||!u)return;
 hd.insertAdjacentHTML('beforeend',`<a class="hc-og" href="#a/${encodeURIComponent(r.orig)}${r.orig_pid?'~'+r.orig_pid:''}"><i style="background-image:url('${esc(u)}')"></i><span>${memOf(r.orig,r.orig_pid)?memLeft(r.orig):`원작 <b>${esc(dispName(r.orig))}</b>`}</span></a>`)}})();

/* ---- P3 25: 내 팀 안에서 같은 소속사, 레이블, 그룹 출신 찾기 (Wikidata, person_affil) ---- */
(function(){const f=renderDoneC;renderDoneC=async function(box,t){const r=await f.apply(this,arguments);try{
 const S=t.roles.map(hcRoleStat).filter(Boolean),P=S.map(s=>({pid:s.mine.pid,nm:dnS(s.mine.name)})).filter(x=>x.pid);if(P.length<2)return r;
 const {data}=await sb.from('person_affil').select('person_id,kind,name,qid').in('person_id',P.map(x=>x.pid));if(!data||!data.length)return r;
 const G={};data.forEach(a=>{(G[a.qid]=G[a.qid]||{n:a.name,k:a.kind,p:new Set()}).p.add(a.person_id)});
 const hits=Object.values(G).filter(g=>g.p.size>=2).sort((a,b)=>(a.k==='group'?0:1)-(b.k==='group'?0:1)),used=new Set(),lines=[];
 for(const g of hits){const key=[...g.p].sort().join();if(used.has(key))continue;used.add(key);const nms=P.filter(x=>g.p.has(x.pid)).map(x=>x.nm);lines.push(`${nms.map(esc).join(', ')}, 같은 ${g.k==='group'?'그룹':'소속'} ${esc(g.n)} 출신`);if(lines.length>=2)break}
 if(!lines.length)return r;if(typeof d4Aff==='function')d4Aff(t,lines);const at=box.querySelector('.mp-links')||box.querySelector('.mp-type');const html=`<div class="mp-links c2tm"><b>우리 팀 연결고리</b>${lines.map(x=>`<p>${x}</p>`).join('')}</div>`;
 if(at)at.insertAdjacentHTML('afterend',html)}catch(e){}return r}})();

/* ---- P3 24: 포스터가 없는 웹소설, 웹툰 원작 판은 직접 만든 글자 카드로 (원작 그림은 쓰지 않음) ---- */
const C2GP={};
function c2GenPoster(t){if(!t)return '';if(C2GP[t.id])return C2GP[t.id];let h=0;for(const ch of String(t.id))h=(h*31+ch.charCodeAt(0))>>>0;
 const MH={'웹소설':[212,236],'웹툰':[268,300],'소설':[160,190],'만화':[20,350]},[a,b]=MH[t.src_medium]||[212,236],title=String(t.title||'').replace(/[『』《》「」"]/g,'').trim(),w=[];let line='';
 for(const x of title.split(/\s+/)){if((line+' '+x).trim().length>6&&line){w.push(line);line=x}else line=(line+' '+x).trim()}if(line)w.push(line);
 const fs=w.length>3?50:w.length>2?58:68,y0=420-(w.length-1)*fs*.55,med=t.src_medium||'원작',au=String(t.info||'').split(',')[0].replace(/\s*(웹소설|웹툰)$/,'');
 const e=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 750"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${a},45%,22%)"/><stop offset="1" stop-color="hsl(${b},40%,8%)"/></linearGradient><radialGradient id="r" cx=".75" cy=".2" r=".7"><stop offset="0" stop-color="hsl(${a},70%,55%)" stop-opacity=".45"/><stop offset="1" stop-opacity="0"/></radialGradient></defs><rect width="500" height="750" fill="url(#g)"/><rect width="500" height="750" fill="url(#r)"/><g fill="none" stroke="#FF7A1A" stroke-opacity=".5"><path d="M40 160h420M40 600h420"/></g><text x="40" y="130" font-family="sans-serif" font-size="22" font-weight="800" fill="#FF7A1A" letter-spacing="2">${e(t.src_medium?med+' 원작':(t.tag||''))}</text>${w.map((l,i)=>`<text x="40" y="${560-(w.length-1-i)*(fs+8)}" font-family="'Black Han Sans','Noto Sans KR',sans-serif" font-size="${fs}" font-weight="900" fill="#fff" letter-spacing="-1">${e(l)}</text>`).join('')}<text x="40" y="650" font-family="sans-serif" font-size="22" font-weight="700" fill="#BDBDBD">${e(au)}</text><text x="40" y="690" font-family="sans-serif" font-size="18" font-weight="700" fill="#8A8A8A" letter-spacing="3">CASTVERSE</text></svg>`;
 return C2GP[t.id]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg).replace(/'/g,'%27').replace(/\(/g,'%28').replace(/\)/g,'%29')}
(function(){const f=shPoster;shPoster=function(t){return f(t)||c2GenPoster(t)}})();
(function(){const f=topicHero;topicHero=function(){f();const th=document.querySelector('#topicView .th'),t=typeof topic==='function'&&topic();if(th&&t&&!tBack(t))th.style.setProperty('--hb',`url("${c2GenPoster(t)}")`)}})();
(function(){const f=loadDeck;loadDeck=async function(){const r=await f.apply(this,arguments);try{(DECK||[]).forEach(d=>{if(!d.poster&&!d.vposter){const t=(TOPICS||[]).find(x=>x.id===d.id)||d;d.vposter=d.poster=tPoster(t)||c2GenPoster(t)}})}catch(e){}return r}})();

/* ---- 역대 배역 대결(legacy): 같은 배역을 맡은 실사 배우끼리. 결과 뒤에 배역 연표 ---- */
(function(){const _sides=vsSides;vsSides=function(){const d=DUEL;if(d&&d.kind==='legacy'){const A={key:'a',w:String(d.a.id),n:d.a.name,y:d.a.year,wk:d.a.work},B={key:'b',w:String(d.b.id),n:d.b.name,y:d.b.year,wk:d.b.work};return d.flip?[B,A]:[A,B]}return _sides()}})();
vsTrySpecial=async function(first){if(first)return false;VS_N++;if(VS_N%3!==0)return false;
 const cyc=['chem'],st=0 /* 원작 배우가 후보로 나오는 원작 대 새 얼굴, 역대 대결은 내 픽에서 뺌 (11/25) */,order=[cyc[st]].concat(cyc.filter((_,i)=>i!==st));
 for(const k of order){const s=k==='legacy'?await rpc('vs_legacy',{skip:VS_SKIP}).catch(()=>null):await rpc('vs_special',{k,prefer:SEL||null,skip:VS_SKIP}).catch(()=>null);
  if(s&&s.kind){let names;if(s.kind==='legacy'){for(const x of [s.a,s.b])if(x.p&&!IMG['p:'+x.name])IMG['p:'+x.name]='https://image.tmdb.org/t/p/w500'+x.p;names=[s.a.name,s.b.name]}else names=s.kind==='chem'?[s.a.m.name,s.a.f.name,s.b.m.name,s.b.f.name]:[s.orig,s.c.name];
   await duelImgs(names);DUEL={...s,flip:Math.random()<.5,res:null,t0:performance.now()};track&&track('vs_special',{t:s.tid,r:s.rid||null,m:{k:s.kind}});return true}}
 return false};

/* ===== VS 연속 보상(11/25): 오늘 5, 10, 20판에 포인트 +10, +20, +50. 3판마다 특별 대결(역대 배역, 원작, 케미) ===== */
const VSM=[5,10,20],VSP={5:10,10:20,20:50};let VS_DONE=new Set();
function vsStreakHTML(){const n=STREAK,m=VSM.find(x=>x>n),prev=[...VSM].reverse().find(x=>x<=n)||0,toSp=3-(VS_N%3||0);
 const pips=m?Array.from({length:m-prev},(_,i)=>`<i class="${prev+i<n?'on':''}${prev+i===n?' nx':''}"></i>`).join(''):'';
 const sp=DUEL&&DUEL.kind&&DUEL.kind!=='normal'?'<b>지금 특별 대결</b>':`특별 대결까지 <b>${toSp===3?3:toSp}판</b>`;
 return `<div class="vstk" aria-label="연속 ${n}판">
  <div class="vstk-n"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.6 2.4 2.9C11 9 11 6 12 3z"/></svg><b>${n}</b><small>연속</small></div>
  <div class="vstk-m">${m?`<div class="vstk-t"><span>${m}판 달성하면</span><b>+${VSP[m]} 포인트</b></div><div class="vstk-p">${pips}</div>`:`<div class="vstk-t"><span>오늘 연속 보상</span><b>모두 받았어요</b></div>`}</div>
  <div class="vstk-s"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/></svg><span>${sp}</span></div></div>`}
async function vsStreakCheck(){const m=VSM.find(x=>x===STREAK);if(!m||VS_DONE.has(m))return;VS_DONE.add(m);
 let got=0,guest=!USER||!PROF;if(!guest){try{got=await rpc('vs_streak_claim',{n:m})||0}catch(e){}}
 const el=document.createElement('div');el.className='vsburst';
 el.innerHTML=`<div class="vb-in"><small>연속 ${m}판 달성</small><b>+${VSP[m]}</b><span>${guest?'로그인하면 포인트로 쌓여요':got?'포인트를 받았어요':'오늘 이미 받은 보상이에요'}</span></div>`;
 document.body.appendChild(el);setTimeout(()=>el.classList.add('out'),1900);setTimeout(()=>el.remove(),2400);try{navigator.vibrate&&navigator.vibrate([10,30,10,30,20])}catch(e){}
 try{track('vs_streak',{m:{n:m,got,guest}})}catch(e){}if(got&&PROF){PROF.points=(PROF.points||0)+got;if(PROF.fame!=null)PROF.fame+=got;try{renderMe&&renderMe()}catch(e){}}}
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);vsStreakCheck();return r}})();

/* VS 결과 막대: 투표하면 양쪽 득표율과 광장 몇 명의 선택인지 보여 줌. 자동으로 넘어가지 않고 "다음 대결"로 */
/* 12/12 David: 표가 적을 때(LOWN 미만)는 퍼센트 대신 표 수. 1명 중 100% 같은 숫자는 의미가 없음 */
const LOWN=5;
function vsResHTML(a,b,pa,n,mine){if(pa==null)return `<div class="vsres wait"><p>전체 표를 세는 중이에요</p></div>`;
 const pb=100-pa,me=mine===0?pa:pb,strip=x=>esc(String(x).replace(/\s*\(.*\)$/,''));
 const say=n<=1?'첫 표예요':n<LOWN?`지금까지 ${n}명이 골랐어요`:me>=50?`${n}명 중 ${me}%가 나와 같은 선택`:`${n}명 중 ${me}%만 고른 소신 픽`;
 /* 12/12 David: 득표율은 사진 위에 이미 있으니 아래 이름과 막대는 빼고 한 줄 해석만 */
 return `<div class="vsres one"><p>${say}</p></div>`}

/* ===== VS 탭 나누기(11/25): 내 픽(내 취향) / 민심 픽(모두가 누구를 더 고를지 포인트로 예측) =====
   민심 픽 정답은 그 판 마감 때 실제 득표. 정산할 때 내 표는 빼고 셈. 배역 표가 20표 미만이면 돌려받음
   포인트는 충전, 현금, 상품권 교환이 없음 */
let VSMODE='mine';const PM={want:null,list:null,i:0,side:null,stake:30,done:null,mine:null,busy:false};
function vsTabsHTML(){return `<div class="vstabs" role="tablist"><button role="tab" aria-selected="${VSMODE==='mine'}" class="${VSMODE==='mine'?'on':''}" data-act="vsmode" data-m="mine"><b>내 픽</b><small>내 취향대로</small></button><button role="tab" aria-selected="${VSMODE==='pm'}" class="${VSMODE==='pm'?'on':''}" data-act="vsmode" data-m="pm"><b>민심 픽</b><small>모두의 선택 맞히기</small></button></div>`}
(function(){const f=renderDuel;renderDuel=function(){const box=$('#duel');if(VSMODE==='pm'&&box){pmRender(box);return}const r=f.apply(this,arguments);if(box&&box.firstElementChild&&!box.querySelector('.vstabs'))box.insertAdjacentHTML('afterbegin',vsTabsHTML());return r}})();
async function pmLoad(force){if(PM.list&&!force&&!PM.err)return;try{PM.list=await rpc('pm_feed',{lim:30})||[];PM.err=0}catch(e){/* 12/23: 받지 못한 것을 '열린 촉이 없음'으로 굳히지 않음 */PM.list=PM.list||[];PM.err=1;toast(errMsg(e))}PM.i=0;if(PM.want){const j=PM.list.findIndex(x=>+x.id===+PM.want);if(j>0)PM.list.unshift(PM.list.splice(j,1)[0]);PM.want=null}
 try{await loadNames(PM.list.slice(0,8).filter(m=>m.kind==='role'||m.kind==='pv'||m.kind==='vs').flatMap(m=>[m.a.name,m.b.name]))}catch(e){}
 if(USER&&PROF){try{PM.mine=await rpc('pm_mine',{})}catch(e){}}}
function pmOdds(m,side,stake){const sa=+m.sa||0,sb=+m.sb||0,pool=sa+sb+stake,mine=(side==='a'?sa:sb)+stake;return Math.min(5,Math.max(1.2,pool/mine))}
function pmEnd(t){const d=new Date(t);return `${d.getMonth()+1}월 ${d.getDate()}일`}
function pmLeft(t){const ms=new Date(t)-Date.now(),d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);return d>0?`D-${d}`:h>0?`${h}시간 남음`:'곧 마감'}
const PMK={role:{tag:'팬 투표',res:'판이 마감되면 실제 득표로 정산'},nf_kr:{tag:'넷플릭스 한국 순위',res:'다음 주 넷플릭스 공식 순위가 나오면 정산'},pv:{tag:'위키백과 조회수',res:'7일 조회수가 모이면 정산'},box:{tag:'극장 관객 수',res:'그날 박스오피스 집계가 나오면 정산'},vs:{tag:'VS 한판',res:'기간 동안 VS 한판 결과로 정산'},pvb:{tag:'위키백과 조회수',res:'7일 조회수가 모이면 지난 7일과 비교해 정산'},ev:{tag:'사건 예측',res:'관련 보도를 확인해 정산, 정산일까지 보도가 없으면 아니오로 정산, 가리지 못하면 돌려줌'},nf_gl:{tag:'넷플릭스 세계 순위',res:'다음 주 넷플릭스 공식 순위가 나오면 정산'},nfin:{tag:'넷플릭스 Top 10',res:'다음 주 넷플릭스 한국 순위가 나오면 정산'},yt:{tag:'유튜브 화제성',res:'일주일 뒤 작품 관련 영상의 30일 조회수로 정산'},hx:{tag:'화제성 지수',res:'7일 뒤 화제성 지수로 정산. 지수는 최근 7일 뉴스 언급 45%, TMDB 인기도 40%, 위키백과 조회수 15%를 비교군 안 백분위(0~100)로 합친 값'}};
/* 확률 변화 그래프: 예측이 걸릴 때마다 기록한 A쪽 포인트 비율 */
function pmChart(m){const h=(m.hist||[]).slice();const now=Date.now()/1000,cur=(+m.sa+ +m.sb)?(+m.sa/(+m.sa+ +m.sb)):.5;
 if(!h.length)h.push([now-3600,.5]);h.push([now,cur]);const t0=h[0][0],t1=Math.max(h[h.length-1][0],t0+1),W=300,H=64;
 const pt=h.map(([t,p])=>[((t-t0)/(t1-t0))*W,H-4-(+p)*(H-8)]),path=pt.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' ');
 return `<svg class="pm-ch" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" class="mid"/><path d="${path}" class="ln"/><circle cx="${pt[pt.length-1][0]}" cy="${pt[pt.length-1][1]}" r="3.5" class="dot"/></svg>`}
function pmFace(m,k,W,H){const c=m[k];if(m.kind==='nfin'&&m.a.img&&k==='a'){return `<span class="ph pm-po" style="background-image:url('${esc(m.a.img)}')"></span>`}if(m.kind==='ev'||m.kind==='pvb'||m.kind==='nfin'){const up=k==='a';return `<span class="ph pm-yn ${up?'y':'n'}"><svg viewBox="0 0 24 24" aria-hidden="true">${m.kind==='pvb'?(up?'<path d="M12 19V5M6 11l6-6 6 6"/>':'<path d="M12 5v14M6 13l6 6 6-6"/>'):(up?'<path d="M5 12.5l4.5 4.5L19 7"/>':'<path d="M6 6l12 12M18 6L6 18"/>')}</svg></span>`}if(m.kind==='nf_kr'||m.kind==='nf_gl'||m.kind==='yt'||m.kind==='box'){return c.img?`<span class="ph pm-po" style="background-image:url('${esc(c.img)}')"></span>`:`<span class="ph pm-tx"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/></svg></span>`}return vsfPh(c.name,W,H)}
async function pmRender(box){box.innerHTML=vsTabsHTML()+'<div class="pm pm-load"><p>촉을 불러오는 중</p></div>';await pmLoad();if(VSMODE!=='pm')return;
 const m=PM.done||PM.list[PM.i],W=box.clientWidth||360,H=Math.max(240,Math.min(innerHeight-600,520)),pts=PROF?PROF.points||0:null;
 const st=PM.mine&&PM.mine.done?`<span class="pm-hit">적중 ${PM.mine.hit}/${PM.mine.done}</span>`:'';
 if(!m){box.innerHTML=vsTabsHTML()+`<div class="pm pm-empty"><b>열린 촉을 모두 예측했어요</b><span>결과가 나오면 정산 결과가 포인트로 들어와요</span>${st}</div>`;return}
 if(m.kind==='pv'&&!(IMG['p:'+m.a.name]&&IMG['p:'+m.b.name])){try{await loadNames([m.a.name,m.b.name])}catch(e){}}
 const K=PMK[m.kind]||PMK.role,sa=+m.sa||0,sb=+m.sb||0,tot=sa+sb,pa=tot?Math.round(sa/tot*100):50,done=PM.done===m,sel=done?m.my:PM.side;
 const nmf=k=>esc(dnS(m[k].name)),rk=(m.kind==='nf_kr'||m.kind==='nf_gl')&&m.now?k=>`<span class="pm-rk">이번 주 ${m.now[k==='a'?0:1]}위</span>`:m.kind==='yt'&&m.now?k=>`<span class="pm-rk">지금 ${fmt(Math.round(+m.now[k==='a'?0:1]/10000))}만 회</span>`:()=>'';
 const half=(k)=>`<button class="${k==='a'?'l':'r'} ${sel?(sel===k?'win':'lose'):'idle'}" data-act="pmside" data-k="${k}" aria-pressed="${sel===k}">${pmFace(m,k,W,H)}<span class="hl"></span><span class="nm">${m.kind==='role'||m.kind==='pv'||m.kind==='vs'?vsfNm(m[k].name):`<b>${esc(m[k].name)}</b>`}${rk(k)}</span>${sel===k?`<span class="pm-tag">${done?'예측 완료':'이쪽 예측'}</span>`:''}</button>`;
 const odds=sel&&!done?pmOdds(m,sel,PM.stake):null;
 const hd=m.kind==='role'||m.kind==='vs'?`<a href="#${esc(m.topic_id)}">${esc(m.title)}${verLabel(m.cat)?' '+esc(verLabel(m.cat)):''}</a><b>${esc(chS(m.ch))} 역, ${m.kind==='vs'?'VS 한판에서 누가 더 뽑힐까?':'누가 더 많은 표를 받을까?'}</b>`:`<b>${esc(m.q)}</b>`;
 box.innerHTML=vsTabsHTML()+`<div class="vsf pm"><div class="vsf-hd"><span class="pm-kind">${esc(K.tag)}</span>${hd}</div>
<div class="fight" style="height:${H}px">${half('a')}${half('b')}<span class="vsb">VS</span><span class="wl"></span></div>
<div class="pm-mkt"><div class="pm-mh"><b>예측 확률</b><small>건 포인트 비율</small></div>
 <div class="vr-n"><span>${nmf('a')}<b>${pa}%</b></span><span><b>${100-pa}%</b>${nmf('b')}</span></div>${pmChart(m)}
 <p>${m.n?`예측 ${m.n}명`:'아직 아무도 예측하지 않았어요'}, ${pmLeft(m.closes_at)} 예측 마감, ${esc(m.res||K.res)}</p></div>
${done?`<div class="pm-ok"><b>${nmf(m.my)} 쪽에 ${m.stake}포인트 예측 완료</b><span>${m.res?esc(m.res):esc(K.res)+'돼요'}</span></div>`:
 `<div class="pm-stake"><span>얼마나 확신해요?</span>${[10,30,50].map(v=>`<button class="${PM.stake===v?'on':''}" data-act="pmstake" data-v="${v}"${pts!=null&&pts<v?' disabled':''}>${v}</button>`).join('')}<em>${pts!=null?`내 포인트 ${pts}`:'로그인 후 예측'}</em></div>
 ${odds?`<p class="pm-odds">맞히면 <b>+${Math.round(PM.stake*odds)}</b> 포인트 (${odds.toFixed(1)}배)</p>`:''}`}
<div class="hc-bar vsf-bar">${done?`<button class="hb main" data-act="pmnext">다음 예측<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`:`<button class="hb" data-act="pmnext">다른 대결</button><button class="hb main" data-act="pmgo"${sel?'':' disabled'}>${sel?`${PM.stake}포인트 예측하기`:'한쪽을 먼저 골라요'}</button>`}</div>
<p class="pm-rule">${m.kind==='role'?'정산 때 내 표는 빼고 계산해요. 배역 표가 10표 미만이거나 동점이면 포인트를 돌려드려요. ':m.kind==='vs'?`${pmEnd(m.resolve_at)}까지 VS 한판에서 이 대결의 선택으로 정산해요. 내 VS 선택은 빼고, 5표 미만이거나 동점이면 포인트를 돌려드려요. `:m.kind==='ev'?`${pmEnd(m.resolve_at)}까지 관련 보도가 확인되면 예, 없으면 아니오로 정산해요. `:'동점이면 포인트를 돌려드려요. '}포인트는 현금이나 상품으로 바꿀 수 없어요. ${st}</p></div>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="pm"],[data-act="vsmode"]');if(!b)return;const a=b.dataset.act;
 if(a==='vsmode'){e.preventDefault();const m=b.dataset.m;if(VSMODE===m)return;VSMODE=m;track&&track('vs_mode',{m:{mode:m}});if(m==='pm'){PM.done=null;PM.side=null}renderDuel();return}
 if(VSMODE!=='pm')return;e.preventDefault();const box=$('#duel');
 if(a==='pmside'){if(PM.done)return;PM.side=b.dataset.k;pmRender(box);return}
 if(a==='pmstake'){PM.stake=+b.dataset.v;pmRender(box);return}
 if(a==='pmnext'){PM.done=null;PM.side=null;PM.i++;if(PM.i>=PM.list.length){PM.list=null}pmRender(box);return}
 if(a==='pmgo'){const m=PM.list[PM.i];if(!m||!PM.side||PM.busy)return;if(!USER||!PROF){track&&track('login_prompt',{m:{pm:true}});openLoginSheet();return}
  PM.busy=true;try{const r=await rpc('pm_bet_place',{mid:m.id,side:PM.side,stake:PM.stake});Object.assign(m,{sa:r.sa,sb:r.sb,n:(+m.n||0)+1,my:PM.side,stake:PM.stake});PROF.points=r.points;PM.done=m;PM.list.splice(PM.i,1);PM.i--;
   track&&track('pm_bet',{t:m.topic_id,r:m.role_id,m:{stake:PM.stake}});try{navigator.vibrate&&navigator.vibrate([12,40,24])}catch(x){}pmRender(box)}catch(err){toast(errMsg(err))}PM.busy=false}});

/* ---------- 심화 분석 (포인트 30P로 판별 해금) ---------- */
const DEEP={};
async function loadDeepT(tid){if(DEEP[tid]&&DEEP[tid]!=='x')return;DEEP[tid]='x';try{DEEP[tid]=USER?await rpc('topic_deep',{tid}):{locked:true}}catch(e){DEEP[tid]={locked:true}}renderDeepT()}
function dpSpark(c,mx,days){const W=220,H=46;if(!c.pts.length)return'';const xs=d=>days.length>1?days.indexOf(d)/(days.length-1)*W:W/2;let last=0;const pt=days.map(d=>{const f=c.pts.find(p=>p[0]===d);if(f)last=f[1];return`${xs(d).toFixed(1)},${(H-2-last/mx*(H-6)).toFixed(1)}`});return`<polyline points="${pt.join(' ')}" fill="none" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`}
const DPG={'14-19':'10대','20-24':'20대 초반','25-29':'20대 후반','30-34':'30대 초반','35-39':'30대 후반','40-49':'40대','50+':'50대 이상',m:'남성',f:'여성',x:'미공개','?':'미공개'};
function dpDemo(L){const by={};L.forEach(x=>{const [a,g]=String(x.g).split('|');const k=[DPG[a]||a,DPG[g]||g].filter(v=>v&&v!=='미공개').join(' ')||'미공개';(by[k]=by[k]||[]).push(x)});const ks=Object.keys(by);if(!ks.length)return'<p class="dp-e">그룹별 3표가 쌓이면 보여요</p>';return ks.map(k=>{const a=by[k].sort((x,y)=>y.n-x.n),t=a.reduce((m,x)=>m+x.n,0);return`<div class="dp-dr"><b>${esc(k)}</b><span>${esc(a[0].c)} ${Math.round(a[0].n/t*100)}%</span></div>`}).join('')}
/* 12/11 David: 심화 분석은 숨김(세대와 성별 선호, 같은 픽 사람들의 선택은 유료 등급 데이터라 해자 원칙에 어긋남). 서버 topic_deep, deep_unlock_buy 실행 권한도 회수(283) */
const DEEP_ON=false;
function renderDeepT(){const box=$('#tDeep');if(!box)return;if(!DEEP_ON){box.innerHTML='';box.hidden=true;return}const t=topic();if(!t){box.innerHTML='';return}const d=DEEP[t.id];if(d===undefined){loadDeepT(t.id);box.innerHTML='';return}if(d==='x')return;
 if(d.locked){box.innerHTML=`<div class="dp lock"><div><b>심화 분석</b><p>후보별 득표 흐름, 세대와 성별 선호, 나와 같은 픽을 한 사람들의 다른 선택</p></div><button class="hb" data-act="dpbuy">${USER?'30P로 열기':'로그인하고 열기'}</button></div>`;return}
 const R=(d.roles||[]).filter(r=>(r.flow||[]).length);if(!R.length){box.innerHTML=`<div class="dp"><b>심화 분석</b><p class="dp-e">아직 쌓인 표가 없어요</p></div>`;return}
 box.innerHTML=`<div class="dp"><b>심화 분석</b>${R.map(r=>{const days=[...new Set(r.flow.flatMap(c=>c.pts.map(p=>p[0])))].sort(),mx=Math.max(1,...r.flow.flatMap(c=>c.pts.map(p=>p[1])));
  return`<section class="dp-r"><h4>${esc(r.ch||'')}</h4><div class="dp-fl"><svg viewBox="0 0 220 46" preserveAspectRatio="none">${r.flow.map(c=>dpSpark(c,mx,days)).join('')}</svg><div class="dp-lg">${r.flow.map((c,i)=>`<span class="c${i}">${esc(c.c)} ${fmt((c.pts[c.pts.length-1]||[0,0])[1])}표</span>`).join('')}</div></div>
  <div class="dp-sub"><small>세대와 성별 1위</small>${dpDemo(r.demo||[])}</div>
  ${(r.twins||[]).length?`<div class="dp-sub"><small>나와 같은 픽을 한 사람들이 다른 배역에서 많이 고른 배우</small><div class="dp-tw">${r.twins.map(x=>`<span>${esc(x.name)} ${x.n}</span>`).join('')}</div></div>`:''}</section>`}).join('')}</div>`}
{const f=renderStats;renderStats=function(){f.apply(this,arguments);try{renderDeepT()}catch(e){}}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="dpbuy"]');if(!b)return;if(!USER){try{needLogin()}catch(x){}return}const t=topic();if(!t)return;
 if(!confirmBuy())return;b.disabled=true;try{const n=await rpc('deep_unlock_buy',{tid:t.id});if(PROF&&n)PROF.points-=n;toast(n?'심화 분석을 열었어요. 30P를 썼어요':'이미 열려 있어요');delete DEEP[t.id];loadDeepT(t.id);try{renderWho()}catch(x){}}catch(x){b.disabled=false;toast(errMsg(x))}
 function confirmBuy(){if(PROF&&PROF.points<30){toast('포인트가 모자라요. 30P가 필요해요');return false}return true}});

/* ---------- 크로스 미디어 수요: 줄을 누르면 어떤 판과 시트인지 펼침 ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="mmx"]');if(!b)return;const box=b.nextElementSibling;if(!box)return;
 const open=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!open));box.hidden=open;if(open||box.dataset.ok)return;box.innerHTML='<p class="empty3">불러오는 중이에요</p>';
 try{const L=await rpc('media_topics',{s:b.dataset.s,d:b.dataset.d});box.dataset.ok=1;
  box.innerHTML=(L||[]).map(x=>`<div class="mmi"><a class="mmn" href="#${esc(x.id)}"><b>${esc(x.title)}</b><small>${x.closed?'마감, ':''}투표 ${fmt(x.votes)}, 보고 싶어요 ${fmt(x.wants)}</small></a>${x.sheets?`<a class="mms" href="#${esc(x.id)}/talk">시트 ${fmt(x.sheets)}장 보기 →</a>`:'<span class="mms off">시트 0</span>'}</div>`).join('')||'<p class="empty3">아직 판이 없어요</p>'}catch(x){box.innerHTML='<p class="empty3">불러오지 못했어요</p>'}});

/* ---------- 등급과 권한: 표 ---------- */
const PERK_ROWS=[
 ['투표, VS 한판, 이야기, 캐스팅 시트',[1,1,1,1,1]],
 ['하루 후보 추가',['10명','15명','20명','30명','50명']],
 ['새 작품 판 제안',[0,1,1,1,1]],
 ['댓글 등급 배지',[0,1,1,1,1]],
 ['내 한 표가 두 표로',[0,0,1,1,1]],
 ['배역별 디렉터스 픽',[0,0,0,1,1]],
 ['포스터 캐스팅 디렉터 크레딧',[0,0,0,1,1]],
 ['적중 배역 명예 크레딧',[0,0,0,0,1]]];
renderPerks=function(){const box=$('#perks');if(!box)return;const g=PROF?grade(fm(PROF)):-1,F=PROF?fm(PROF):0,nx=GRADES[g+1];
 const head=`<tr><th></th>${GRADES.map((x,i)=>`<th class="${i===g?'cur':''}${i<=g?' on':''}"><b>${x[1].replace(' ','<br>')}</b><small>${x[0]?'명성 '+fmt(x[0]):'시작'}</small></th>`).join('')}</tr>`;
 const body=PERK_ROWS.map(([l,v])=>`<tr><th>${esc(l)}</th>${v.map((c,i)=>`<td class="${i===g?'cur':''}${i<=g?' on':''}">${c===1?'<i class="ok">✓</i>':c===0?'<i class="no">-</i>':`<b>${c}</b>`}</td>`).join('')}</tr>`).join('');
 box.innerHTML=`${PROF?`<p class="pk-me">지금 <b>${GRADES[Math.max(g,0)][1]}</b>, 명성 ${fmt(F)}${nx?`. ${nx[1]}까지 ${fmt(nx[0]-F)} 남았어요`:''}</p>`:''}<div class="pk-wrap"><table class="pk-t"><thead>${head}</thead><tbody>${body}</tbody></table></div><p class="dl">명성은 투표, 댓글, 후보 추가처럼 캐스트버스에 기여할 때 쌓여요. 촉에서 딴 포인트는 명성에 들어가지 않아요.</p>`};

/* 탭별 튜토리얼(11/25)은 12/11 David 결정으로 없앰: 설명 없이도 쓰는 화면이 목표. 예전 기록 dc_tour는 지움 */
try{localStorage.removeItem('dc_tour')}catch(e){}
/* 배우 페이지를 다시 그릴 때(응원, 팬글, 평가 뒤) 스크롤 자리를 지킴 */
(function(){const f=renderActor;let last=null;renderActor=async function(){const same=PAGE&&last===PAGE.pid,y=scrollY;const r=await f.apply(this,arguments);if(same&&y)requestAnimationFrame(()=>scrollTo(0,y));last=PAGE&&PAGE.pid;return r}})();

/* 내 캐스팅 팀: 작품별 페이지를 플립차트처럼 위로 넘김 (11/25) */
const FL={i:0,t:0,busy:0};
function flTo(d,user){const box=$('#c2fl');if(!box||FL.busy)return;const st=box.querySelector('.fl-st'),ps=[...box.querySelectorAll('.fp:not(.flc)')],n=ps.length;if(n<2)return;const a=ps[FL.i],ni=(FL.i+d+n)%n,b=ps[ni];FL.busy=1;
 /* 플립 시계처럼 가운데가 갈라짐: 현재 카드 윗장이 아래로 넘어가고, 다음 카드 아랫장이 내려와 덮음 */
 const mk=(src,half,z)=>{const c=src.cloneNode(true);c.classList.add('flc',half==='t'?'flt':'flb');c.classList.remove('on','nx');c.removeAttribute('data-i');c.style.zIndex=z;c.setAttribute('aria-hidden','true');st.appendChild(c);return c};
 b.classList.add('nx');b.style.zIndex=1;
 const aBot=mk(a,'b',2),aTop=mk(a,'t',3),bBot=mk(b,'b',4);bBot.style.transform='perspective(800px) rotateX(90deg)';a.style.visibility='hidden';
 const T=300;
 aTop.animate([{transform:'perspective(800px) rotateX(0deg)',filter:'brightness(1)'},{transform:'perspective(800px) rotateX(-90deg)',filter:'brightness(.45)'}],{duration:T,easing:'cubic-bezier(.55,0,.9,.6)',fill:'forwards'}).onfinish=()=>{aTop.remove();
  bBot.animate([{transform:'perspective(800px) rotateX(90deg)',filter:'brightness(1.5)'},{transform:'perspective(800px) rotateX(-8deg)',offset:.82},{transform:'perspective(800px) rotateX(0deg)',filter:'brightness(1)'}],{duration:T+80,easing:'cubic-bezier(.2,.6,.4,1)',fill:'forwards'}).onfinish=()=>{
   aBot.remove();bBot.remove();a.style.visibility='';a.classList.remove('on');b.classList.remove('nx');b.style.zIndex='';b.classList.add('on');FL.i=ni;FL.busy=0;const pg=box.querySelector('.fl-pg b');if(pg)pg.textContent=ni+1}};
 if(user)flAuto(9000)}
function flAuto(delay){clearTimeout(FL.t);const go=()=>{if(!$('#c2fl'))return;if(document.visibilityState==='visible')flTo(1);FL.t=setTimeout(go,4200)};FL.t=setTimeout(go,delay||4200)}
var c2TeamRot=function(){FL.i=0;FL.busy=0;const box=$('#c2fl');if(!box)return;flAuto();
 const miss=[...box.querySelectorAll('.ph[data-n]')].filter(e=>!e.style.backgroundImage);if(miss.length&&typeof loadNames==='function')Promise.resolve(loadNames([...new Set(miss.map(e=>e.dataset.n))])).then(()=>miss.forEach(e=>{const u=c2Ph(e.dataset.n);if(u){e.style.backgroundImage=`url('${u}')`;e.innerHTML=''}})).catch(()=>{});
 let sx=null,sy=null;box.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY});box.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dy)>40&&Math.abs(dy)>Math.abs(dx)){flTo(dy<0?1:-1,1)}else if(Math.abs(dx)>40)flTo(dx<0?1:-1,1)})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="flp"]');if(!b)return;e.preventDefault();flTo(+b.dataset.d,1)});

/* ---------- 작품 좋아요(시네마 서재에 담기)와 인생작: 작품 탭 화면과 작품 팝업이 같은 막대를 씀 (11/25, 12/1 통합) ---------- */
let MYLIFE=new Set(),MYLIFE_AT=0;const LOVE={};
async function loadMyLife(){if(!USER){MYLIFE=new Set();return}if(Date.now()-MYLIFE_AT<60000)return;MYLIFE_AT=Date.now();try{MYLIFE=new Set(await rpc('my_life_ids',{})||[])}catch(e){}}
const TLREQ=new Set();function tlWork(t){if(!(t.id in WORK)&&!TLREQ.has(t.id)&&typeof loadWork==='function'){TLREQ.add(t.id);loadWork(t)}const w=(WORK&&WORK[t.id])||t.work;if(!w||!w.tmdb_id)return null;return {m:w.kind==='영화'?'movie':'tv',id:+w.tmdb_id,title:w.title||t.title,y:w.year||'',p:w.poster&&/^https:\/\/image\.tmdb\.org\/t\/p\//.test(w.poster)?w.poster:''}}
function loveBtns(w){const k=w.m+':'+w.id,fav=MYCOL.has(k),life=MYLIFE.has(k),c=LOVE[k]||{};
 return `<button class="tl${fav?' on':''}" data-act="tlove" data-k="fav" aria-pressed="${fav}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.7 1.2 5.3 3 1.6-1.8 3.2-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg><span>좋아요</span>${c.fav?`<b>${fmt(c.fav)}</b>`:''}</button><button class="tl life${life?' on':''}" data-act="tlove" data-k="life" aria-pressed="${life}"><i aria-hidden="true">👑</i><span>인생작</span>${c.life?`<b>${fmt(c.life)}</b>`:''}</button>`}
function loveFetch(w){if(fqOn())return;const k=w.m+':'+w.id;if(!(k in LOVE)){LOVE[k]={};rpc('work_love',{media:w.m,tmdb_id:+w.id}).then(r=>{LOVE[k]=r||{};paintLove()}).catch(()=>{})}
 if(USER&&Date.now()-MYLIFE_AT>60000)loadMyLife().then(paintLove)}
/* 어디서든 쓰는 좋아요, 인생작 막대. via는 기록용(topic, work) */
function loveBar(w,via){loveFetch(w);return `<div class="tlove" data-wk="${w.m}:${+w.id}" data-m="${w.m}" data-id="${+w.id}" data-t="${esc(w.title||'')}" data-y="${esc(w.y||'')}" data-p="${esc(w.p||'')}" data-via="${esc(via||'')}">${loveBtns(w)}</div>`}
const loveOf=bar=>({m:bar.dataset.m,id:+bar.dataset.id,title:bar.dataset.t,y:bar.dataset.y,p:bar.dataset.p});
function paintLove(){document.querySelectorAll('.tlove[data-wk]').forEach(bar=>{bar.innerHTML=loveBtns(loveOf(bar))});
 document.querySelectorAll('.hrt[data-m][data-id]').forEach(h=>{const on=MYCOL.has(h.dataset.m+':'+h.dataset.id);h.classList.toggle('on',on);h.setAttribute('aria-pressed',on)})}
function renderTLove(){const th=document.querySelector('#topicView .th'),t=typeof topic==='function'&&topic();if(!th||!t)return;let bar=th.querySelector('.tlove');const w=tlWork(t);
 if(!w){if(bar)bar.remove();return}
 const k=w.m+':'+w.id;if(bar&&bar.dataset.wk===k){bar.innerHTML=loveBtns(w);loveFetch(w);return}
 const tmp=document.createElement('div');tmp.innerHTML=loveBar(w,'topic');const nb=tmp.firstElementChild;
 if(bar)bar.replaceWith(nb);else{const h1=th.querySelector('#tTitle');(h1&&h1.parentNode||th).appendChild(nb)}}
(function(){const f=topicHero;topicHero=function(){f.apply(this,arguments);try{renderTLove()}catch(e){}}})();
(function(){const f=loadWork;loadWork=async function(){const r=await f.apply(this,arguments);try{renderTLove()}catch(e){}return r}})();
(function(){const f=render;render=function(){f.apply(this,arguments);try{renderTLove()}catch(e){}}})();
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="tlove"]');if(!b)return;e.preventDefault();if(needLogin())return;const bar=b.closest('.tlove[data-wk]');if(!bar)return;const w=loveOf(bar),via=bar.dataset.via||'topic',k=w.m+':'+w.id,isLife=b.dataset.k==='life';b.disabled=true;
 try{const args={media:w.m,tmdb_id:w.id,title:w.title,yr:+w.y||null,poster:w.p||null,via};const on=await rpc(isLife?'toggle_life':'toggle_collect',args);
  if(isLife){if(on){MYLIFE.add(k);MYCOL.add(k)}else MYLIFE.delete(k)}else{if(on)MYCOL.add(k);else{MYCOL.delete(k);MYLIFE.delete(k)}}
  const c=LOVE[k]=LOVE[k]||{};if(isLife){c.life=Math.max(0,(c.life||0)+(on?1:-1))}else{c.fav=Math.max(0,(c.fav||0)+(on?1:-1))}
  try{track(isLife?'life_pick':'collect',{m:{k,on,via}})}catch(x){}
  toast(isLife?(on?`${w.title}, 내 인생작으로 시네마 서재 맨 앞에 걸었어요`:'인생작에서 뺐어요'):(on?`${w.title}, 내 시네마 서재에 담았어요`:'시네마 서재에서 뺐어요'));
  paintLove();const nb=bar.querySelector(`[data-k="${b.dataset.k}"]`);if(on&&nb){nb.classList.add('pop');try{burst(nb)}catch(x){}tlFly(nb,w.p,isLife)}
  if($('#avroom')&&PROF&&PAGE&&PAGE.nick===PROF.nickname)loadAvRoom(PROF.nickname,true)}catch(err){toast(errMsg(err))}finally{b.disabled=false}});
/* 배우 나이는 어디에도 보여주지 않으므로 나이 조회 요청도 보내지 않음 (11/25 봇 점검) */
loadAges=function(){};

/* 좋아요, 인생작을 누르면 포스터가 나 탭(시네마 서재)으로 날아가 걸림 */
function tlFly(from,poster,life){const tabs=[...document.querySelectorAll('#tabbar a')],me=tabs[tabs.length-1];if(!me||!poster)return;
 const a=from.getBoundingClientRect(),b=me.getBoundingClientRect(),img=document.createElement('div');img.className='tlfly'+(life?' life':'');img.style.backgroundImage=`url('${poster}')`;
 Object.assign(img.style,{left:(a.left+a.width/2-36)+'px',top:(a.top-110)+'px'});document.body.appendChild(img);
 const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top-(a.top-110)-20;
 img.animate([{transform:'scale(.4) rotate(-8deg)',opacity:0},{transform:'scale(1.05) rotate(3deg)',opacity:1,offset:.25},{transform:'scale(1) rotate(0)',opacity:1,offset:.45},{transform:`translate(${dx}px,${dy}px) scale(.18) rotate(-10deg)`,opacity:.6}],{duration:1300,easing:'cubic-bezier(.3,.1,.3,1)'}).onfinish=()=>{img.remove();me.animate([{transform:'scale(1)'},{transform:'scale(1.3)'},{transform:'scale(1)'}],{duration:380});me.classList.add('tl-dot');setTimeout(()=>me.classList.remove('tl-dot'),2400)}}
/* 팀 탭의 빈 자리(고르기)를 누르면 투표 탭으로 옮겨 그 배역을 바로 고르게 (11/25) */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="team-gap"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
 try{setTTab('vote')}catch(x){}
 setTimeout(()=>{const c=document.querySelector(`#topicView [data-act="rchip"][data-i="${b.dataset.i}"]`);if(c){c.click();const box=c.closest('.c2rs')||c;box.scrollIntoView({behavior:'smooth',block:'start'});c.classList.add('flash');setTimeout(()=>c.classList.remove('flash'),1400)}else{const el=document.querySelector(`#roles .role[data-rid="${b.dataset.rid}"]`);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}},60)},true);
/* 민심 팀 순위 더 보기, 아직 아무도 고르지 않은 조합의 하트 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="ct-more"],[data-act="team-like0"]');if(!b)return;e.preventDefault();
 if(b.dataset.act==='ct-more'){TALK.crowdAll=!TALK.crowdAll;renderTalk();return}
 toast('이 조합으로 모든 배역을 고른 사람이 생기면 공감할 수 있어요')});

/* ================= 업적 메달 (11/25): 업적마다 다른 틀과 상징, 난이도별 금속 ================= */
const BD_ART=[
 /* [틀, 등급, 상징 path(24 기준)] 틀: c 원, h 육각, s 방패, o 팔각, r 로제트, d 마름모 */
 ['c','br','<path d="M5 11h14v9H5z"/><path d="M8 11V5h8v6"/><path d="M10 8h4"/><path d="M5 14h14"/>'],                       // 첫 한 표: 투표함
 ['h','si','<path d="M4 8h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 8v10" stroke-dasharray="1.6 1.6"/>'],       // 캐스트버스 단골: 입장권
 ['r','go','<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>'],                                         // 촉이 왔다: 반짝임
 ['o','pr','<circle cx="12" cy="10" r="6"/><path d="M7 20h10M8.5 16.5 7 20M15.5 16.5 17 20"/><path d="M9.5 8.5a3 3 0 0 1 2.5-1.5"/>'], // 예언가: 수정구
 ['d','br','<path d="M6 9l3-4h6l3 4-6 10z"/><path d="M6 9h12M9 5l3 4 3-4M12 9v10"/>'],                                       // 원석 감별사: 원석
 ['s','pr','<path d="M12 20v-8"/><path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>'],    // 떡잎: 새싹
 ['h','si','<path d="M4 10h16v9H4z"/><path d="M4 10l2-5 14 1-1 4"/><path d="M8 5.3 9.5 10M13 5.6l1.3 4.4"/>'],                // 감독: 슬레이트
 ['r','go','<path d="M12 19s-6-3.7-7.6-7.3C3.2 8.9 4.9 6 7.8 6c1.7 0 3 1 4.2 2.4C13.2 7 14.5 6 16.2 6c2.9 0 4.6 2.9 3.4 5.7C18 15.3 12 19 12 19z"/>'], // 인기인: 하트
 ['c','si','<path d="M4 6h10v7H8l-3 3v-3H4z"/><path d="M14 9h6v7h-1v3l-3-3h-4v-3"/>'],                                       // 토론러: 말풍선
 ['s','go','<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>'],                                                                         // VS 고인물: 번개
 ['o','si','<circle cx="9.5" cy="12" r="5"/><circle cx="14.5" cy="12" r="5"/>'],                                              // 싱크로: 겹친 원
 ['d','br','<path d="M7 21V4"/><path d="M7 5h11l-2.5 4L18 13H7"/>']];                                                         // 판 깔아주는 사람: 깃발
const BD_TIER={br:['#F3C9A0','#B26A3A','#5C2F14','동'],si:['#F4F6FA','#A9B2C3','#4B5363','은'],go:['#FFF2B0','#E8B931','#7A5310','금'],pr:['#FFD3B0','#8FE3FF','#B98BFF','전설']};
let BD_UID=0;
function bdFrame(k){switch(k){case 'h':return 'M32 3 57 17.5v29L32 61 7 46.5v-29z';case 's':return 'M32 3 56 11v20c0 15-10 25-24 30C18 56 8 46 8 31V11z';case 'o':return 'M21 3h22l18 18v22L43 61H21L3 43V21z';case 'd':return 'M32 2 62 32 32 62 2 32z';case 'r':{let p='';for(let i=0;i<24;i++){const a=i*Math.PI/12,r=i%2?26:30;p+=(i?'L':'M')+(32+r*Math.sin(a)).toFixed(1)+' '+(32-r*Math.cos(a)).toFixed(1)}return p+'Z'}default:return 'M32 3a29 29 0 1 0 .01 0z'}}
function badgeArt(i,on,prog){const [fr,t,em]=BD_ART[i]||BD_ART[0],[c1,c2,c3]=BD_TIER[t],u='bd'+(++BD_UID),P=bdFrame(fr),pr=Math.max(0,Math.min(1,prog||0));
 const metal=t==='pr'?`<linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>`
  :`<linearGradient id="${u}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>`;
 if(!on){const L=2*Math.PI*30;return `<svg class="bdm off" viewBox="0 0 64 64" aria-hidden="true"><path d="${P}" fill="#161616" stroke="#2e2e2e" stroke-width="1.5"/><path d="${P}" transform="translate(32 32) scale(.78) translate(-32 -32)" fill="none" stroke="#262626" stroke-width="1"/><g transform="translate(17.6 17.6) scale(1.2)" fill="none" stroke="#4a4a4a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${em}</g>${pr>0?`<circle cx="32" cy="32" r="30" fill="none" stroke="#FF7A1A" stroke-width="2" stroke-linecap="round" stroke-dasharray="${(L*pr).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 32 32)" opacity=".85"/>`:''}</svg>`}
 return `<svg class="bdm on t-${t}" viewBox="0 0 64 64" aria-hidden="true"><defs>${metal}<linearGradient id="${u}e" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22"><stop offset="0" stop-color="${c1}"/><stop offset=".6" stop-color="${c2}"/><stop offset="1" stop-color="${t==='pr'?c3:c2}"/></linearGradient><radialGradient id="${u}g" cx=".35" cy=".25" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="${u}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1b1b"/><stop offset="1" stop-color="#050505"/></linearGradient></defs>
  <path d="${P}" fill="url(#${u}m)"/><path d="${P}" transform="translate(32 32) scale(.8) translate(-32 -32)" fill="url(#${u}i)" stroke="url(#${u}m)" stroke-width="1.2"/>
  <g transform="translate(17.6 17.6) scale(1.2)" fill="none" stroke="url(#${u}e)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${em}</g>
  <path d="${P}" fill="url(#${u}g)"/></svg>`}
/* 나 탭 카드형 업적 */
(function(){const old=document.createElement('style');old.textContent='';document.head.appendChild(old)})();
function badgeTier(i){return BD_TIER[(BD_ART[i]||BD_ART[0])[1]][3]}

/* ================= X에 물어보기 (11/26) =================
   VS 대결을 사진 없이 스타일라이즈한 삽화로 만들어 유저가 X 투표로 올리고, 올린 게시물 주소를 붙이면 X 투표 결과를 가져와 팬 투표 결과 옆에 보여줌.
   삽화는 실존 배우 얼굴을 그리지 않음: 이름마다 모양이 달라지는 익명 실루엣과 무대 연출만 씀 */
const XH=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
function xFig(cx,flip,seed,col,pid){const v=seed%3,s=flip?-1:1,hx=cx,hy=300;
 const hair=[`M${hx-74} ${hy-6}C${hx-80} ${hy-110} ${hx+80} ${hy-120} ${hx+76} ${hy-10}C${hx+60} ${hy-60} ${hx-40} ${hy-70} ${hx-74} ${hy-6}Z`,
  `M${hx-80} ${hy+120}C${hx-110} ${hy-40} ${hx-70} ${hy-118} ${hx} ${hy-112}C${hx+70} ${hy-118} ${hx+110} ${hy-40} ${hx+80} ${hy+120}L${hx+52} ${hy+40}C${hx+40} ${hy-40} ${hx-40} ${hy-40} ${hx-52} ${hy+40}Z`,
  `M${hx-88} ${hy+10}C${hx-120} ${hy-80} ${hx-50} ${hy-130} ${hx+4} ${hy-118}C${hx+80} ${hy-130} ${hx+128} ${hy-60} ${hx+86} ${hy+16}C${hx+70} ${hy-40} ${hx-50} ${hy-60} ${hx-88} ${hy+10}Z`][v];
 const body=`M${hx-210} 675C${hx-200} ${hy+170} ${hx-120} ${hy+140} ${hx-40} ${hy+118}L${hx-30} ${hy+70}L${hx+30} ${hy+70}L${hx+40} ${hy+118}C${hx+120} ${hy+140} ${hx+200} ${hy+170} ${hx+210} 675Z`;
 return `<g transform="translate(${cx} 0) scale(${s} 1) rotate(${s*-4} 0 ${hy}) translate(${-cx} 0)"><path d="${body}" fill="url(#${pid})"/><ellipse cx="${hx}" cy="${hy}" rx="72" ry="88" fill="url(#${pid})"/><path d="${hair}" fill="${col}" opacity=".92"/><path d="${body}" fill="none" stroke="${col}" stroke-width="3" opacity=".8"/><ellipse cx="${hx}" cy="${hy}" rx="72" ry="88" fill="none" stroke="${col}" stroke-width="3" opacity=".8"/></g>`}
function xArt(d){const W=1200,H=675,F="-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif",cl=n=>dnS(n),A=cl(d.a.name),B=cl(d.b.name),ch=chS(d.ch),tl=String(d.title||'');
 const fs=n=>Math.max(40,Math.min(76,Math.floor(440/Math.max(1,[...n].length))));
 const stars=Array.from({length:26},(_,i)=>{const h=XH(A+B+i);return `<circle cx="${h%W}" cy="${(h>>7)%380}" r="${1+(h%3)}" fill="#fff" opacity="${.15+(h%5)/10}"/>`}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>
 <pattern id="xdA" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#10160a"/><circle cx="4.5" cy="4.5" r="2.2" fill="#FF7A1A" opacity=".55"/></pattern>
 <pattern id="xdB" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#1a0b12"/><circle cx="4.5" cy="4.5" r="2.2" fill="#FF4F7B" opacity=".55"/></pattern>
 <linearGradient id="xbg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#121a06"/><stop offset=".5" stop-color="#0a0a0a"/><stop offset="1" stop-color="#1c0812"/></linearGradient>
 <radialGradient id="xspA" cx=".25" cy="0" r=".9"><stop offset="0" stop-color="#FF7A1A" stop-opacity=".28"/><stop offset="1" stop-color="#FF7A1A" stop-opacity="0"/></radialGradient>
 <radialGradient id="xspB" cx=".75" cy="0" r=".9"><stop offset="0" stop-color="#FF4F7B" stop-opacity=".28"/><stop offset="1" stop-color="#FF4F7B" stop-opacity="0"/></radialGradient>
 <linearGradient id="xfade" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#0a0a0a" stop-opacity="0"/><stop offset="1" stop-color="#0a0a0a" stop-opacity=".95"/></linearGradient></defs>
 <rect width="${W}" height="${H}" fill="url(#xbg)"/>${stars}<rect width="${W}" height="${H}" fill="url(#xspA)"/><rect width="${W}" height="${H}" fill="url(#xspB)"/>
 <path d="M300 0 L120 675 L480 675Z" fill="#FF7A1A" opacity=".06"/><path d="M900 0 L720 675 L1080 675Z" fill="#FF4F7B" opacity=".06"/>
 ${xFig(300,false,XH(A),'#FF7A1A','xdA')}${xFig(900,true,XH(B),'#FF4F7B','xdB')}
 <path d="M640 0 L560 675" stroke="#000" stroke-width="16"/><path d="M640 0 L560 675" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>
 <rect width="${W}" height="${H}" fill="url(#xfade)"/>
 <text x="600" y="68" font-family="${F}" font-size="30" font-weight="700" fill="#bbb" text-anchor="middle">${esc(tl)} ${esc(verLabel(d.cat)||'')}</text>
 <text x="600" y="122" font-family="${F}" font-size="46" font-weight="900" fill="#fff" text-anchor="middle">${esc(ch)} 역, 누가 어울려?</text>
 <text x="600" y="430" font-family="Arial Black,Impact,${F}" font-size="170" font-weight="900" fill="none" stroke="#FF7A1A" stroke-width="5" text-anchor="middle" font-style="italic">VS</text>
 <text x="60" y="600" font-family="${F}" font-size="${fs(A)}" font-weight="900" fill="#fff">${esc(A)}</text><rect x="60" y="616" width="120" height="8" rx="4" fill="#FF7A1A"/>
 <text x="1140" y="600" font-family="${F}" font-size="${fs(B)}" font-weight="900" fill="#fff" text-anchor="end">${esc(B)}</text><rect x="1020" y="616" width="120" height="8" rx="4" fill="#FF4F7B"/>
 <text x="600" y="652" font-family="${F}" font-size="20" font-weight="800" fill="#FF7A1A" text-anchor="middle" letter-spacing="4">CASTVERSE</text></svg>`}
function xSvgPng(svg){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=1200;c.height=675;c.getContext('2d').drawImage(img,0,0);c.toBlob(b=>b?ok(b):no(new Error('png')),'image/png')};img.onerror=no;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})}
/* 12/5: 두 배우의 공식 X 계정을 글에 언급(@). 사진은 넣지 않음. 계정은 Edge Function xh가 Wikidata 공개 정보로 찾음 */
const XHC={};async function xHandles(ns){const need=ns.filter(n=>!(n in XHC));if(need.length){try{const r=await fetch(SB_URL+'/functions/v1/xh',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({names:need})});const j=r.ok?await r.json():{};need.forEach(n=>XHC[n]=(j.x||{})[n]||'')}catch(e){}}return ns.map(n=>XHC[n]||'')}
/* 12/5: 인용할 배우 본인 글(X API, 서버 3일 캐시). 없으면 빈 값 */
const XQC={};async function xQuotes(ns){const need=ns.filter(n=>!(n in XQC));if(need.length){try{const r=await fetch(SB_URL+'/functions/v1/xh',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({names:need,quote:true})});const j=r.ok?await r.json():{};need.forEach(n=>{XQC[n]=(j.q||{})[n]||'';if(!(n in XHC))XHC[n]=(j.x||{})[n]||''})}catch(e){}}return ns.map(n=>XQC[n]||'')}
function xText(d,h){const cl=n=>dnS(n),ch=chS(d.ch),hh=h||[],who=[0,1].map(i=>{const n=cl(i?d.b.name:d.a.name);return hh[i]?`${n} @${hh[i]}`:n}).join(' vs ');return `《${d.title}》 ${verLabel(d.cat)||''} ${ch} 역, 누가 어울려?\n${who}\n\n투표로 골라 주세요\n#캐스트버스 #가상캐스팅 #${String(d.title).replace(/\s+/g,'')}`}
function xGo(u){return `${SB_URL}/functions/v1/go?p=xcom&k=x_ask&u=${encodeURIComponent(u)}&s=${encodeURIComponent(SID)}&pg=vs`}
let XS=null;
function xOpen(){const d=DUEL;if(!d||!d.a||!d.b)return;XS={d};const cl=n=>dnS(n),A=cl(d.a.name),B=cl(d.b.name),svg=xArt(d),txt=xText(d);
 const link=`https://castverse.app/#${d.tid}`;
 let m=$('#xsheet');if(!m){m=document.createElement('div');m.id='xsheet';document.body.appendChild(m)}
 m.innerHTML=`<div class="xs-bg" data-act="xclose"></div><div class="xs" role="dialog" aria-label="X에 물어보기"><button class="xs-x" data-act="xclose" aria-label="닫기">✕</button>
 <b class="xs-t">X에 물어보기</b><div class="xs-art">${svg}</div>
 <ol class="xs-step"><li><b>삽화 저장</b><span>사진 없이 만든 대결 삽화예요</span><button class="hb" data-act="xsave">이미지 저장</button></li>
 <li><b>X에 글 쓰기</b><span>삽화를 첨부하고 투표 기능으로 선택지를 넣어 주세요</span><small class="xs-men"></small><div class="xs-poll"><em>${esc(A)}</em><em>${esc(B)}</em><em>둘 다 별로</em></div><button class="hb main" data-act="xpost">X 열기</button></li>
 <li><b>올린 게시물 주소 붙이기</b><span>투표 결과를 캐스트버스로 가져와 민심과 나란히 보여줘요</span><div class="xs-in"><input id="xurl" placeholder="https://x.com/아이디/status/숫자" inputmode="url"><button class="hb" data-act="xlink">연결</button></div><small id="xmsg"></small></li></ol></div>`;
 m.classList.add('on');XS.svg=svg;XS.txt=txt+'\n'+link;const xs=XS;xHandles([d.a.name,d.b.name]).then(h=>{if(XS!==xs)return;XS.txt=xText(d,h)+'\n'+link;const el=m.querySelector('.xs-men');if(el&&(h[0]||h[1]))el.innerHTML='공식 계정을 함께 불러요 '+h.filter(Boolean).map(x=>`<em>@${esc(x)}</em>`).join('')});try{track('x_ask_open',{t:d.tid,r:d.rid})}catch(e){}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="xask"],[data-act="xclose"],[data-act="xsave"],[data-act="xpost"],[data-act="xlink"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='xask'){const sh=$('#shSheet');if(sh)sh.classList.remove('on');return xOpen()}if(a==='xclose'){const m=$('#xsheet');if(m)m.classList.remove('on');return}if(!XS)return;const d=XS.d;
 if(a==='xsave'){try{const blob=await xSvgPng(XS.svg),f=new File([blob],`dreamcasting-vs-${d.rid}.png`,{type:'image/png'});
   if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],text:XS.txt});else{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
   try{track('x_ask_save',{t:d.tid,r:d.rid})}catch(x){}}catch(err){if(err&&err.name!=='AbortError')toast('이미지를 만들지 못했어요')}return}
 if(a==='xpost'){window.open(xGo('https://x.com/intent/post?text='+encodeURIComponent(XS.txt)),'_blank','noopener');return}
 if(a==='xlink'){if(needLogin())return;const u=($('#xurl')||{}).value||'',msg=$('#xmsg');b.disabled=true;
  try{const r=await rpc('x_poll_submit',{url:u,rid:d.rid,ca:d.a.candidate_id,cb:d.b.candidate_id});msg.textContent='연결했어요. 투표 결과를 가져오는 중이에요';
   const j=await sb.functions.invoke('xpoll',{body:{id:r.id}}).then(x=>x.data).catch(()=>null);
   msg.textContent=j&&j.status==='nokey'?'연결했어요. X 결과는 곧 자동으로 반영돼요':'연결했어요. 팬 투표 결과 옆에 X 민심이 보여요';xSum(d,true)}catch(err){msg.textContent=errMsg(err)}finally{b.disabled=false}}});
const XSUM={};
async function xSum(d,force){const k=`${d.rid}:${d.a.candidate_id}:${d.b.candidate_id}`;if(!force&&k in XSUM)return xSumPaint(d,XSUM[k]);XSUM[k]=null;try{XSUM[k]=await rpc('x_poll_summary',{rid:d.rid,ca:d.a.candidate_id,cb:d.b.candidate_id})}catch(e){}xSumPaint(d,XSUM[k])}
function xSumPaint(d,s){const el=$('#xsum');if(!el||DUEL!==d)return;if(!s||!(s.a+s.b)){el.innerHTML=s&&s.pending?'X 투표 결과를 기다리는 중':'';return}const t=s.a+s.b,pa=Math.round(s.a/t*100);el.innerHTML=`X 민심 <b>${pa}%</b> 대 <b>${100-pa}%</b> <small>(${fmt(t)}표, 게시물 ${s.polls}개)</small>`}
(function(){const f=vsResHTML;vsResHTML=function(){const h=f.apply(this,arguments);if(!(DUEL&&DUEL.vsf&&DUEL.a&&DUEL.a.candidate_id))return h;setTimeout(()=>xSum(DUEL),0);return h+`<div class="xask"><span id="xsum"></span></div>`}})();
/* 고르기 전에도 보이게: VS 제목 줄 오른쪽에 X 버튼 */
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const hd=document.querySelector('#duel .vsf-hd');if(hd&&DUEL&&DUEL.vsf&&DUEL.a&&DUEL.a.candidate_id&&!hd.querySelector('.xhd'))hd.insertAdjacentHTML('beforeend','<button class="xhd" data-act="vsshare" aria-label="내가 고른 배우로 공유하기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/></svg>공유</button>')}catch(e){}return r}})();

/* VS 결과 화면: 이 조합이 민심 대결(예측)에 걸려 있으면 바로 예측하러 가기 */
const PMVS={};
(function(){const f=vsResHTML;vsResHTML=function(){const h=f.apply(this,arguments);const d=DUEL;if(!(d&&d.vsf&&d.pk))return h;
 setTimeout(async()=>{if(!(d.pk in PMVS)){PMVS[d.pk]=null;try{PMVS[d.pk]=await rpc('pm_vs_open',{pk:d.pk})}catch(e){}}const id=PMVS[d.pk],el=$('#pmhint');if(!el||DUEL!==d||!id)return;
  el.innerHTML=`<button class="hb" data-act="pmjump" data-id="${+id}"><span class="pm-kind">촉</span>이 대결, 일주일 뒤 누가 이길까? 예측하기</button>`},0);
 return h+'<div class="pmhint" id="pmhint"></div>'}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="pmjump"]');if(!b)return;e.preventDefault();PM.want=+b.dataset.id;PM.list=null;PM.done=null;PM.side=null;track&&track('pm_jump',{m:{id:PM.want}});hashGo('pm');try{$('#duel').scrollIntoView({block:'start'})}catch(x){}});

/* ================= 팬 포스터(11/28): 내 팀 캐스팅을 끝낸 유저가 직접 만든 포스터를 올리고 공감, 공유 =================
   우리는 이미지를 만들지 않음. 올릴 때 동의 체크, AI 표시, 신고 3건이면 자동 숨김(운영자 검토). 위치 정보 등 사진 메타데이터는 다시 그려서 지움 */
const FA={tid:null,srt:'hot',list:[]};
const faUrl=p=>SB_URL+'/storage/v1/object/public/fanart/'+String(p).split('/').map(encodeURIComponent).join('/');
async function faLoad(tid,srt){const box=$('#faBox');if(!box)return;FA.tid=tid;if(srt)FA.srt=srt;
 box.innerHTML='<p class="fa-empty">불러오는 중</p>';
 try{FA.list=await rpc('fanart_feed',{tid,srt:FA.srt,lim:40,off:0})||[]}catch(e){FA.list=[]}
 if(FA.tid!==tid)return;
 box.innerHTML=`<div class="fa-hd"><div><b>팬 포스터</b><small>모든 배역을 고른 팬들이 만든 포스터</small></div><button class="hb main sm" data-act="fa-up" data-tid="${esc(tid)}">올리기</button></div>
 <div class="fa-sort"><button data-act="fa-srt" data-s="hot" class="${FA.srt==='hot'?'on':''}">공감순</button><button data-act="fa-srt" data-s="new" class="${FA.srt==='new'?'on':''}">최신순</button></div>
 ${FA.list.length?`<div class="fa-grid">${FA.list.map((a,i)=>`<button class="fa-it" data-act="fa-open" data-i="${i}" aria-label="${esc(a.nick)}님의 팬 포스터"><img src="${esc(faUrl(a.path))}" alt="" loading="lazy">${a.ai?'<span class="fa-ai">AI</span>':''}${a.st==='pending'?'<span class="fa-pend">검수 중</span>':''}<span class="fa-lk${a.liked?' on':''}">♥ ${a.likes}</span></button>`).join('')}</div>`:'<p class="fa-empty">아직 올라온 팬 포스터가 없어요. 첫 포스터의 주인공이 되어 보세요.</p>'}`}
function faView(i){const a=FA.list[i];if(!a)return;let v=$('#faView');if(!v){v=document.createElement('div');v.id='faView';v.className='fa-view';document.body.appendChild(v)}
 const picks=(a.picks||[]).map(p=>`<span><em>${esc(chS(p.ch))}</em> ${esc(dnS(p.name))}${p.keep?' <i class="kp2">대체 불가</i>':''}</span>`).join('');
 v.innerHTML=`<div class="fa-in" role="dialog" aria-label="팬 포스터"><button class="x" data-act="fa-x" aria-label="닫기">✕</button>
  <img src="${esc(faUrl(a.path))}" alt="${esc(a.cap||'팬 포스터')}">
  <div class="fa-meta"><b>${esc(a.nick)}</b>${a.ai?'<span class="fa-ai in">AI로 만든 이미지</span>':''}<p class="fa-disc">팬메이드, 실제 캐스팅 아님</p>${a.st==='pending'?'<p class="fa-disc">검수 중이라 나에게만 보여요</p>':''}${a.cap?`<p>${esc(a.cap)}</p>`:''}<div class="fa-picks">${picks}</div></div>
  <div class="fa-acts"><button class="hb${a.liked?' main':''}" data-act="fa-like" data-i="${i}"${a.mine?' disabled':''}>♥ 공감 ${a.likes}</button><button class="hb" data-act="fa-share" data-i="${i}">공유</button>${a.mine?`<button class="hb" data-act="fa-del" data-i="${i}">지우기</button>`:`<button class="hb" data-act="fa-rep" data-i="${i}">신고</button>`}</div></div>`;
 v.classList.add('on')}
function faSheet(tid){if(needLogin())return;let m=$('#faUp');if(!m){m=document.createElement('div');m.id='faUp';m.className='fa-view';document.body.appendChild(m)}
 const t=(typeof TOPICS!=='undefined'&&TOPICS.find(x=>x.id===tid))||{title:''};
 m.innerHTML=`<div class="fa-in up" role="dialog" aria-label="팬 포스터 올리기"><button class="x" data-act="fa-upx" aria-label="닫기">✕</button>
  <b class="fa-t">${esc(t.title)} 팬 포스터 올리기</b>
  <label class="fa-file"><input type="file" id="faFile" accept="image/jpeg,image/png,image/webp"><span id="faPrev">이미지 고르기<small>JPG, PNG, WEBP, 최대 6MB</small></span></label>
  <input id="faCap" maxlength="100" placeholder="한마디 (선택, 100자)">
  <label class="fa-chk"><input type="checkbox" id="faAi"> 생성형 AI로 만든 이미지예요 (실존 배우 얼굴을 AI로 만들었다면 꼭 체크)</label>
  <label class="fa-chk"><input type="checkbox" id="faOk"> 실존 인물을 성적이거나 모욕적으로 표현하지 않았고, 다른 사람이 만든 이미지를 허락 없이 올리지 않았어요. 실제 캐스팅처럼 속이지 않아요. 신고, 운영자 판단, 배우 측 요청이 있으면 내려갈 수 있어요.</label>
  <button class="hb main" data-act="fa-send" data-tid="${esc(tid)}">올리기</button></div>`;
 m.classList.add('on');
 $('#faFile').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);$('#faPrev').innerHTML=`<img src="${u}" alt="">`})}
// 긴 변 1600px, JPEG로 다시 그림(용량 줄이고 촬영 위치 같은 메타데이터 제거)
function faPrep(f){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?ok(b):no(new Error('이미지를 읽지 못했어요')),'image/jpeg',.88)};im.onerror=()=>no(new Error('이미지를 읽지 못했어요'));im.src=URL.createObjectURL(f)})}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="fa-"]');if(!b)return;const a=b.dataset.act;
 if(a==='fa-up'){e.preventDefault();faSheet(b.dataset.tid);return}
 if(a==='fa-see'){e.preventDefault();const tid=b.dataset.tid;hashGo('#'+tid);setTimeout(()=>{try{setTTab('fan');$('#tTabs').scrollIntoView({block:'start'})}catch(x){}},700);return}
 if(a==='fa-srt'){faLoad(FA.tid,b.dataset.s);return}
 if(a==='fa-open'){faView(+b.dataset.i);return}
 if(a==='fa-x'){$('#faView').classList.remove('on');return}
 if(a==='fa-upx'){$('#faUp').classList.remove('on');return}
 const it=FA.list[+b.dataset.i];
 if(a==='fa-like'){if(needLogin())return;try{const r=await rpc('fanart_like',{aid:it.id});it.likes=r.likes;it.liked=r.liked;faView(+b.dataset.i);faLoad(FA.tid)}catch(err){toast(err.message||'잠시 후 다시 시도해 주세요')}return}
 if(a==='fa-share'){const url=location.origin+location.pathname+'#'+it.tid,tx=`${it.title} 팬 포스터(가상 캐스팅, 실제 캐스팅 아님), 내 캐스팅은? 캐스트버스`;try{if(navigator.share){await navigator.share({title:tx,text:tx,url})}else{await navigator.clipboard.writeText(url);toast('링크를 복사했어요')}track('fanart_share',{t:it.tid,m:{id:it.id}})}catch(err){}return}
 if(a==='fa-rep'){if(needLogin())return;const why=prompt('신고 이유를 적어 주세요 (예: 성적 표현, 모욕, 남의 작품 도용)');if(why==null)return;try{await rpc('fanart_report',{aid:it.id,why});toast('신고를 접수했어요. 운영자가 확인할게요')}catch(err){toast(err.message||'잠시 후 다시 시도해 주세요')}return}
 if(a==='fa-del'){if(!confirm('이 포스터를 지울까요?'))return;try{const p=await rpc('fanart_remove',{aid:it.id});await sb.storage.from('fanart').remove([p]).catch(()=>{});$('#faView').classList.remove('on');faLoad(FA.tid)}catch(err){toast(err.message||'잠시 후 다시 시도해 주세요')}return}
 if(a==='fa-send'){const f=$('#faFile').files[0];if(!f){toast('이미지를 골라 주세요');return}if(f.size>15*1048576){toast('이미지가 너무 커요');return}if(!$('#faOk').checked){toast('안내에 동의해 주세요');return}
  b.disabled=true;b.textContent='올리는 중';const tid=b.dataset.tid;let path=null;
  try{const blob=await faPrep(f);path=`${USER.id}/${tid}-${Date.now()}.jpg`;const up=await sb.storage.from('fanart').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(up.error)throw up.error;
   await rpc('fanart_post',{tid,fpath:path,cap:$('#faCap').value,is_ai:$('#faAi').checked,agree:true});
   $('#faUp').classList.remove('on');toast('팬 포스터를 올렸어요');try{sb.functions.invoke('vision',{body:{}}).then(()=>{if($('#faBox')&&SEL===tid)faLoad(tid,FA.srt)}).catch(()=>{})}catch(x){}track('fanart_post',{t:tid});if($('#faBox')&&SEL===tid)faLoad(tid,'new')}
  catch(err){if(path)sb.storage.from('fanart').remove([path]).catch(()=>{});toast(err.message||'올리지 못했어요');b.disabled=false;b.textContent='올리기'}}});

/* VS 결과가 나오면 1.5초 뒤 다음 대결로 자동으로 넘어감(12/22 David, 예전 3.5초). 네 종류 대결이 이 값을 함께 씀(live_ux2.js). 결과 화면에서 사진 말고 다른 곳을 누르면 멈춤(공유, 배우 칩 등)
   움직이는 시간 막대는 되돌리기 하나만(다음 대결 버튼에는 없음) */
const VSF_AUTO=1500;
(function(){const f=vsfCast;vsfCast=async function(d,k){const r=f.apply(this,arguments);if(d&&!d.auto){d.at=performance.now();d.auto=setTimeout(()=>{const x=document.querySelector('#xsheet.on,#shSheet.on');if(DUEL===d&&!d.stay&&!x){DUEL=null;newDuel(false).then(()=>renderDuel())}},VSF_AUTO)}return r}})();
document.addEventListener('click',e=>{const d=DUEL;if(!d||!d.vsf||!d.res||!d.auto||d.stay)return;if(!e.target.closest('#duel,#xsheet,#shSheet,[data-act="vsshare"]')||e.target.closest('[data-act="vsfGo"],.fight'))return;d.stay=true;clearTimeout(d.auto)},true);

/* ================= 초대제(11/28): 초대 코드를 리딤한 사람만 계정(닉네임)을 만들 수 있음 =================
   ?invite=코드 로 들어오면 저장해 두고, 닉네임 창에서 자동으로 채움. 추천 관계는 서버 invite_use에 기록 */
const INV={st:null,code:''};
(function(){try{const q=new URLSearchParams(location.search),c=q.get('invite');
 /* 12/24: 카카오톡 안 화면에서는 구글 로그인이 막히고 기록도 따로 남으므로 휴대폰 기본 브라우저로 엶. 열리지 않으면 그대로 이 화면에서 이어 감 */
 if(c&&/KAKAOTALK/i.test(navigator.userAgent||''))location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href);
 if(c){localStorage.setItem('dcInvite',c.toUpperCase().trim());q.delete('invite');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}INV.code=localStorage.getItem('dcInvite')||''}catch(e){}})();
async function invSt(force){if(INV.st&&!force)return INV.st;try{INV.st=await rpc('invite_status',{})}catch(e){INV.st={only:false}}return INV.st}
function invNeed(){const s=INV.st;return !!(s&&s.only&&USER&&!PROF&&!s.redeemed)}
async function invPaint(){const m=$('#nickModal');if(!m||!m.classList.contains('on'))return;await invSt(true);let row=$('#invRow');
 if(!invNeed()){if(row)row.remove();return}
 if(!row){row=document.createElement('div');row.id='invRow';row.className='inv-row';row.innerHTML=`<label for="invIn">초대 코드</label><input id="invIn" maxlength="12" autocomplete="off" placeholder="친구에게 받은 8자리 코드" style="text-transform:uppercase"><small id="invBy">캐스트버스는 지금 초대로만 가입할 수 있어요.</small>`;const n=$('#nickIn');n.parentNode.insertBefore(row,n)}
 const i=$('#invIn');if(INV.code&&!i.value)i.value=INV.code;invCheck()}
let INVT=0;async function invCheck(){clearTimeout(INVT);INVT=setTimeout(async()=>{const i=$('#invIn'),b=$('#invBy');if(!i||!b)return;const c=i.value.trim();if(c.length<8){b.textContent='캐스트버스는 지금 초대로만 가입할 수 있어요.';b.className='';return}
 try{const r=await rpc('invite_check',{c});b.textContent=r&&r.ok?`${r.by} 님의 초대 코드예요`:'쓸 수 없는 코드예요. 다시 확인해 주세요';b.className=r&&r.ok?'ok':'no'}catch(e){}},300)}
document.addEventListener('input',e=>{if(e.target.id==='invIn')invCheck()});
new MutationObserver(()=>{const m=$('#nickModal');if(m&&m.classList.contains('on')&&!m.dataset.invp){m.dataset.invp=1;invPaint()}else if(m&&!m.classList.contains('on'))delete m.dataset.invp}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="nick"]');if(!b||!$('#invRow')||!invNeed()||b.dataset.invok)return;
 e.preventDefault();e.stopImmediatePropagation();const c=($('#invIn').value||'').trim();if(!c){toast('초대 코드를 입력해 주세요');$('#invIn').focus();return}
 try{await rpc('invite_redeem',{c,sid:(()=>{try{return localStorage.getItem('dcSid')||null}catch(x){return null}})()});INV.st.redeemed=true;try{localStorage.removeItem('dcInvite')}catch(x){}track&&track('invite_redeem',{});b.dataset.invok=1;b.click();delete b.dataset.invok}catch(err){toast(errMsg?errMsg(err):err.message)}},true);
// 로그인 안내에도 초대제 표시
(async function(){const s=await invSt();if(!s||!s.only)return;const ls=$('#loginSheet p');if(ls&&!$('#invNote')){ls.insertAdjacentHTML('afterend','<p class="inv-note" id="invNote">처음이라면 친구에게 받은 초대 코드가 있어야 가입할 수 있어요.</p>')}})();
// 내 페이지: 초대 코드와 내가 초대한 친구
(function(){const f=showPage;showPage=function(){const r=f.apply(this,arguments);try{if(typeof PAGE!=='undefined'&&PAGE&&PROF&&USER&&PAGE.nick===PROF.nickname)invMine()}catch(e){}return r}})();
async function invMine(){let d;try{d=await rpc('my_invites',{})}catch(e){return}const pg=$('#page .pg')||$('#page');if(!pg||$('#invBox'))return;
 /* 12/14 David: 초대 코드는 구글/카카오 정회원만. 게스트 + AI 계정은 한 줄 안내와 구글로 잇기 */
 if(d&&!(d.codes||[]).length&&!(d.friends||[]).length&&!d.can)return;
 if(d&&d.eligible===false){pg.insertAdjacentHTML('beforeend',`<section class="inv-box" id="invBox"><h3>친구 초대</h3><p class="sub">구글이나 카카오 계정으로 저장하면 친구에게 보낼 초대 링크 ${+d.can||0}장을 받아요.</p>${typeof budLinkGoogle==='function'&&USER&&USER.is_anonymous?'<button class="hb sm" data-act="inv-link">구글로 저장하기</button>':''}</section>`);const lb=document.querySelector('[data-act="inv-link"]');if(lb)lb.onclick=()=>{try{budLinkGoogle()}catch(x){}};return}
 const url=c=>location.origin+location.pathname+'?invite='+c;
 pg.insertAdjacentHTML('beforeend',`<section class="inv-box" id="invBox"><h3>친구 초대</h3><p class="sub">링크 하나로 친구 한 명이 들어올 수 있어요. 한 번 쓰인 링크는 다시 쓸 수 없어요.</p>
 <div class="inv-codes">${(d.codes||[]).map(x=>`<div class="ic${x.used?' used':''}"><b>초대 링크 ${(d.codes||[]).indexOf(x)+1}</b>${x.used?'<span>사용됨</span>':`<button class="hb sm" data-act="inv-share" data-c="${esc(x.code)}">보내기</button>`}</div>`).join('')}</div>
 ${(d.friends||[]).length?`<p class="sub" style="margin-top:10px">내가 초대한 친구 ${d.friends.length}명: ${d.friends.map(f=>esc(f.nick)).join(', ')}</p>`:''}</section>`);
 document.querySelectorAll('[data-act="inv-share"]').forEach(b=>b.onclick=async()=>{const c=b.dataset.c,u=url(c),tx=`캐스트버스 초대장이에요. 링크를 누르면 바로 시작돼요`;try{if(navigator.share)await navigator.share({title:'캐스트버스 초대',text:tx,url:u});else{await navigator.clipboard.writeText(tx+' '+u);toast('초대 링크를 복사했어요')}track&&track('invite_share',{})}catch(e){}})}
/* VS 한판: 게스트도 고를 수 있음(VS_GUEST, 12/18 367부터 서버가 방문 번호로 저장). VS_GUEST가 꺼지면 로그인한 사람만 */
document.addEventListener('click',e=>{if((USER&&PROF)||window.__vsfx||(typeof VS_GUEST!=='undefined'&&VS_GUEST&&!USER)||(typeof DNP!=='undefined'&&DNP.phase==='vs'))return;/* DNA 분석 중 VS도 통과. 고정 대결 QA 모드는 서버에 쓰지 않으므로 통과 */const b=e.target.closest('#duel [data-act="vsf"],#duel [data-act="vsfBad"],#duel [data-act="vsPick"],#duel [data-act="vsBad"],#duel [data-act="duel"]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();track&&track('vs_login_gate',{});needLogin()},true);

/* VS 한판 공유: 다른 탭과 같은 공유 카드(1080x1350, 초대 코드, 공유하기/이미지 저장/링크 복사). X 투표 묻기는 카드 아래 버튼으로 */
/* 12/6 결정: 외부 공유는 배우를 재발견하는 목적으로만. 두 배우 비교, 득표 경쟁은 공유하지 않음.
   VS의 공유는 내가 고른 배우 한 명으로 "이 배역을 이 배우가 새로 맡는다면" 카드(kind cast) */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="vsshare"]');if(!b)return;e.preventDefault();const d=DUEL;if(!d||!d.a||!d.b)return;
 const cl=n=>dnS(n),R=d.res&&!d.res.bad?d.res:null;
 if(!R||!R.k){toast('먼저 한 명을 고르면 그 배우로 공유할 수 있어요');return}
 const raw=R.k==='a'?d.a.name:d.b.name;
 shOpen('cast',{tid:d.tid,rid:d.rid,cid:R.k==='a'?d.a.candidate_id:d.b.candidate_id,title:d.title,ver:verLabel(d.cat)||'',ch:chS(d.ch||''),name:cl(raw),raw});
 try{track('vs_share',{t:d.tid,r:d.rid})}catch(x){}});
/* 12/12 David: 큐레이션 줄 측정. 줄이 화면에 보이면 shelf_view(세션마다 줄당 한 번), 카드를 누르면 shelf_click(판 id). 표까지 간 비율은 admin_shelf(299)가 같은 세션의 vote_done으로 셈 */
(function(){const seen=new Set();let io=null;
 const scan=()=>{if(typeof IntersectionObserver!=='function')return;if(!io)io=new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;const s=e.target.dataset.shelf;io.unobserve(e.target);if(!s||seen.has(s))continue;seen.add(s);track&&track('shelf_view',{m:{s,n:e.target.querySelectorAll('.c2c').length}})}},{threshold:.5});
  document.querySelectorAll('#home .c2cur[data-shelf]').forEach(el=>{if(!el.dataset.obs){el.dataset.obs='1';io.observe(el)}})};
 const f=renderShelves;renderShelves=function(){const r=f.apply(this,arguments);try{setTimeout(scan,50)}catch(e){}return r};
 document.addEventListener('click',e=>{const c=e.target.closest('.c2cur .c2c');if(!c)return;const sh=c.closest('[data-shelf]');const tid=decodeURIComponent((c.getAttribute('href')||'').replace(/^#/,''));
  const i=[...sh.querySelectorAll('.c2c')].indexOf(c);track&&track('shelf_click',{t:tid,m:{s:sh.dataset.shelf,i}})})})();
