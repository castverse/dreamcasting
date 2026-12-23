/* ===== 12/16 David: 배우 페이지 개편 시험(시안 "배우 페이지 개편 시안") =====
   지금은 김선호 페이지만(AP2_NAMES). ?ap2=1 이면 이 기기에서 모든 배우, ?ap2=0 이면 끔(localStorage dc_ap2).
   첫 화면: 큰 사진(여러 장이 3초마다 바뀜) + 이름과 팬 되기 + "오늘 새로 온 것" 한 줄 + 네 칸(알아보기(12/16 밤 명예의 전당에서 이름 바꿈), 캐스팅, 응원하기, 팬 라운지). 칸 순서는 고정.
   칸을 누르면 큰 사진 위로 시트가 올라오고, 시트를 끝까지 올리면 사진이 위 가운데 검은 섬(원 안 얼굴 사진이 바뀌며 물결처럼 숨 쉼)으로 줄어듦. 섬을 누르면 다시 큰 사진.
   기존 칸(#cred, #rtAct, #trivia, #costar, #dream, #fz, #dks, .acols 등)은 새로 만들지 않고 네 칸 안으로 옮겨 그대로 씀. 팬 라운지는 팬 전용 */
const AP2_NAMES=new Set(['김선호']);
const AP2={pid:null,ph:[],i:0,tm:null,tk:null,tki:0,items:[],tab:'hall',root:null,resume:null};
/* 12/16: 화면 묶음은 #page 밖 body에 붙임(#page 안에서는 겹침 순서가 낮아 로그인 창과 사이트 바닥 글이 위로 보였음) */
const ap2R=()=>AP2.root&&AP2.root.isConnected?AP2.root:null;
function ap2Kill(){const r=ap2R();try{if(r&&typeof abkMark==='function')abkMark(r)}catch(e){}if(r)r.remove();AP2.root=null;document.body.classList.remove('ap2on');clearInterval(AP2.tm);clearInterval(AP2.tk)}
const AP2_T=[['hall','알아보기','bk',['#cred','#trivia','#costar']],['cast','캐스팅','cl',['#ancA','#dream','.cf-line']],['cheer','응원하기','ch',['#acNews','#fz']],['lounge','팬 라운지','ln',['#rtAct','#bestw','#dks','.acols']]];
const AP2_I={bk:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h13"/><path d="M9 7h6M9 11h4"/>',cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',tr:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',cl:'<path d="M4 20l7-16 9 4-7 16z"/><path d="M7.5 12l9 4M9.5 7.5l9 4"/>',ch:'<path d="M4 20h16v-7H4zM4 15c2 1 4 1 6 0s4-1 6 0 4 1 4 0"/><path d="M12 13V9"/>',ln:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',back:'<path d="M15 5l-7 7 7 7"/>',heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',arr:'<path d="M9 5l7 7-7 7"/>'};
const ap2Ic=(k,s=20)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${AP2_I[k]}</svg>`;
const ap2Calm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
function ap2On(){try{const q=location.search;if(/[?&]ap2=0/.test(q))localStorage.setItem('dc_ap2','0');else if(/[?&]ap2=1/.test(q))localStorage.setItem('dc_ap2','1');const v=localStorage.getItem('dc_ap2');if(v==='0')return false;if(v==='1')return true}catch(e){}
 /* 12/16 밤 David: 모든 배우 페이지를 개편안으로(예전 화면은 ?ap2=0) */
 return !!PAGE}
function ap2Stack(cls){const L=AP2.ph.length?AP2.ph:[PAGE.photo||''];return `<span class="ap2-st ${cls}">${L.map((u,i)=>`<img src="${esc(u)}" alt="" class="${i===AP2.i%L.length?'on':''}" decoding="async">`).join('')}</span>`}
/* 사진 여러 장: 검수된 대표 사진 먼저, 그다음 TMDB 인물 사진 목록(pimg)의 세로 사진 */
async function ap2Photos(){const main=PAGE.photo||'';AP2.ph=main?[main]:[];if(!PAGE.tmdbId)return;
 try{const r=await sb.functions.invoke('pimg',{body:{ids:[+PAGE.tmdbId]}});const L=(r.data&&r.data[String(PAGE.tmdbId)])||[];
  const seen=new Set(AP2.ph.map(u=>(u.match(/\/[A-Za-z0-9]+\.(jpg|png)/)||[''])[0]));
  for(const x of L){if(AP2.ph.length>=6)break;if(!x.p||x.h<600||seen.has(x.p))continue;seen.add(x.p);AP2.ph.push('https://image.tmdb.org/t/p/h632'+x.p)}}catch(e){}
 if(PAGE&&PAGE.pid===AP2.pid&&ap2R())ap2R().querySelectorAll('.ap2-st').forEach(st=>{const c=st.className;st.outerHTML=ap2Stack(c.replace('ap2-st','').trim())})}
function ap2Cycle(){clearInterval(AP2.tm);if(ap2Calm())return;AP2.tm=setInterval(()=>{if(document.hidden)return;const pg=ap2R();if(!pg){clearInterval(AP2.tm);return}
 if(AP2.ph.length<2)return;AP2.i=(AP2.i+1)%AP2.ph.length;pg.querySelectorAll('.ap2-st').forEach(st=>{[...st.children].forEach((im,k)=>im.classList.toggle('on',k===AP2.i))})},3000)}
function ap2Stats(pg){const o={};pg.querySelectorAll('.ahero .astats span').forEach(s=>{const k=(s.querySelector('small')||{}).textContent,v=(s.querySelector('b')||{}).textContent;if(k)o[k.trim()]=(v||'').trim()});return o}
const ap2Fan=pg=>!!pg.querySelector('.ahero [data-act="follow"]:not(.buy)');
function ap2Dday(bd){if(!bd)return null;const m=String(bd).match(/(\d{4})-(\d{2})-(\d{2})/);if(!m)return null;const now=new Date(),t=new Date(now.getFullYear(),+m[2]-1,+m[3]);const d0=new Date(now.getFullYear(),now.getMonth(),now.getDate());if(t<d0)t.setFullYear(t.getFullYear()+1);return Math.round((t-d0)/864e5)}
/* 12/23 David: 세상을 떠난 배우의 기억하는 날은 생일이 아니라 별세일. 남은 날을 D-4처럼 세지 않고 날짜로만 적고, 이름 아래에 생몰일 */
const ap2Bd=()=>PAGE.died||(PAGE.prof&&PAGE.prof.birthday);
const ap2Ymd=d=>{const m=String(d||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?`${m[1]}. ${+m[2]}. ${+m[3]}`:''};
const ap2Md=d=>{const m=String(d||'').match(/\d{4}-(\d{2})-(\d{2})/);return m?`${+m[1]}월 ${+m[2]}일`:''};
const ap2Life=()=>PAGE.died&&ap2Ymd(PAGE.died)?`<p class="ap2-sub2 num">${`${ap2Ymd(PAGE.prof&&PAGE.prof.birthday)} ~ ${ap2Ymd(PAGE.died)}`.trim()}</p>`:'';
/* 팬 수가 5명 미만이면 숫자를 보이지 않음(12/23) */
const ap2FanN=st=>+String(st['팬']||0).replace(/[^\d]/g,'')||0;
function ap2Tiles(pg){const nm=dnS(PAGE.name),st=ap2Stats(pg),open=PAGE.open||[],fan=ap2Fan(pg),works=(PAGE.works||[]).length,dd=ap2Dday(ap2Bd());
 const o0=open[0];const posts=(typeof FT!=='undefined'&&FT.posts)||[];
 let seen=0;try{seen=+localStorage.getItem('dc_ap2_seen_'+PAGE.pid)||0}catch(e){}
 const newPosts=seen?posts.filter(p=>Date.parse(p.created_at||'')>seen).length:0;
 const T={hall:[works?`출연작 ${works}편`:'연기 데뷔 전','대표작, 필모, 수상',''],
  cast:PAGE.died?['지난 캐스팅 기록','캐스트버스에 남은 배역','']:[open.length?`팬 투표 후보 ${open.length}곳`:'지금 후보인 배역 없음',o0?`《${o0.title}》 ${chS?chS(o0.ch):o0.ch} 역`:'VS, 촉, 상상 CF','' ],
  cheer:[dd!=null?(PAGE.died?(dd===0?'오늘 기억하는 날':`기억하는 날 ${ap2Md(PAGE.died)}`):dd===0?'오늘 생일이에요':`생일까지 D-${dd}`):PAGE.died?'오늘 함께 기억하기':'오늘의 응원 보내기',PAGE.died?'소식, 함께 기억하기, 기억하는 날':'소식, 오늘의 응원, 기념일',''],
  lounge:[fan?(posts.length?`팬 토론 ${posts.length}개`:'첫 이야기를 남겨 주세요'):'팬 전용',fan?'연기 결, 대표작 투표, 팬 토론':(ap2FanN(st)>=LOWN?`팬 ${st['팬']}명이 이야기 중이에요`:'팬이 되면 열려요'),fan&&newPosts?String(newPosts):'']};
 return `<div class="ap2-tiles">${AP2_T.map(([k,t,ic])=>{const [a,b,n]=T[k];return `<button class="ap2-tile t-${k}" data-act="ap2-go" data-t="${k}">${n?`<em class="ap2-new" aria-label="새 글 ${n}개">${n}</em>`:''}<span class="ap2-tt">${ap2Ic(k==='lounge'&&!fan?'lock':k==='cheer'&&PAGE.died?'cal':ic)}<b>${t}</b></span><span class="ap2-tl"><span>${esc(a)}</span><small>${esc(b)}</small></span></button>`}).join('')}</div>`}
function ap2HeroHTML(pg){const nm=PAGE.name,st=ap2Stats(pg),fan=ap2Fan(pg),disp=(typeof ORIG!=='undefined'&&ORIG[nm])||nm;
 return `<section class="ap2-hero">${ap2Stack('big')}<i class="ap2-fade" aria-hidden="true"></i>
 <button class="ap2-ib ap2-back" data-act="back" aria-label="뒤로">${ap2Ic('back',22)}</button>
 <div class="ap2-low"><div class="ap2-nm"><div><small>배우</small><h1>${esc(disp)}</h1>${disp!==nm?`<p class="ap2-sub2">${esc(nm)}</p>`:''}${ap2Life()}<p class="ap2-sub2">${ap2FanN(st)>=LOWN?`팬 ${esc(st['팬'])}명이 ${PAGE.died?'함께 기억해요':'이 배우를 응원해요'}`:ap2FanN(st)>(fan?1:0)?(PAGE.died?'함께 기억하는 팬이 모이는 중이에요':'팬이 모이는 중이에요'):fan?(PAGE.died?'내가 함께 기억하는 첫 팬이에요':'내가 첫 팬이에요'):PAGE.died?'함께 기억하는 첫 팬이 되어 주세요':'첫 팬이 되어 주세요'}</p></div>
  <button class="ap2-fan${fan?' on':''}" data-act="ap2-fan">${ap2Ic('heart',18)}${fan?'팬이에요':'팬 되기'}</button></div>
 <div class="ap2-tk" aria-live="polite"><button class="ap2-tki" data-act="ap2-tk"><em class="k-tv">알고 계셨나요</em><span>${esc(dnS(nm))} 님의 오늘 소식을 모으는 중이에요</span>${ap2Ic('arr',16)}</button></div>
 ${ap2Tiles(pg)}</div></section>`}
/* 팬 되기 버튼: 첫 화면 이름 옆과 시트 머리 두 곳(12/16 David: 시트에서도 팬 되기) */
function ap2FanBtn(pg,cls){const on=!!(pg&&ap2Fan(pg));return `<button class="${cls}${on?' on':''}" data-act="ap2-fan">${ap2Ic('heart',cls==='ap2-fan2'?16:18)}${on?'팬이에요':'팬 되기'}</button>`}
function ap2SubHTML(){const nm=PAGE.name;
 return `<section class="ap2-sub" hidden><div class="ap2-bg">${ap2Stack('big')}<i class="ap2-fade" aria-hidden="true"></i></div>
 <div class="ap2-fx"><button class="ap2-ib ap2-back2" data-act="ap2-home" aria-label="배우 첫 화면으로">${ap2Ic('back',22)}</button>
 <button class="ap2-isl" data-act="ap2-top" aria-label="${esc(dnS(nm))} 사진 크게 보기" tabindex="-1"><span class="ap2-cir" data-round>${ap2Stack('cir')}</span><span class="ap2-it"><b>${esc(dnS(nm))}</b><small class="ap2-il"></small></span></button><nav class="ap2-tabs" aria-label="배우 페이지 네 칸">${AP2_T.map(([k,t])=>`<button data-act="ap2-tab" data-t="${k}" class="t-${k}">${t}</button>`).join('')}</nav></div>
 <div class="ap2-sp" aria-hidden="true"></div>
 <div class="ap2-sheet"><i class="ap2-grab" aria-hidden="true"></i><div class="ap2-sh"><b>${esc(dnS(nm))}</b>${ap2FanBtn(document.querySelector('.pg.actor'),'ap2-fan2')}</div>
 <nav class="ap2-tabs" aria-label="배우 페이지 네 칸">${AP2_T.map(([k,t])=>`<button data-act="ap2-tab" data-t="${k}" class="t-${k}">${t}</button>`).join('')}</nav>
 ${AP2_T.map(([k])=>`<div class="ap2-pn" data-t="${k}" hidden></div>`).join('')}</div></section>`}
/* 오늘 새로 온 것: 소식, 물망 배역, 생일, 알고 계셨나요(날마다 다른 한 줄) */
async function ap2Ticker(){const nm=nmBase(PAGE.name),wh=nmWho(PAGE.name),pid=PAGE.pid,L=[];
 let N=[],T=[];try{if(wh)N=(typeof nwUniq==='function'?nwUniq:(x=>x))(await rpc('news_feed',{lim:3,who:[wh]})||[])}catch(e){}
 try{T=await rpc('person_trivia',{pid})||[]}catch(e){}
 if(!PAGE||PAGE.pid!==pid)return;
 N.slice(0,2).forEach(x=>L.push({k:'새 소식',c:'k-nw',t:x.title,a:'acnw',id:x.id}));
 const o=(PAGE.open||[])[0];if(o&&!PAGE.died)L.push({k:'가상 캐스팅',c:'k-cl',t:`《${o.title}》 ${typeof chS==='function'?chS(o.ch):o.ch} 역${o.mine?`, 내 한 표는 ${mineNm(o.mine)}`:` 후보${o.rank&&o.votes>0?`, 지금 ${o.rank}위`:o.few&&o.votes>0?', 표가 모이는 중':''}`}`,a:'ap2-go',t2:'cast'});
 const dd=ap2Dday(ap2Bd());if(dd!=null&&dd<=30)L.push({k:PAGE.died?'기억하는 날':'다가오는 날',c:'k-ch',t:PAGE.died?(dd===0?`오늘은 ${dnS(nm)} 님을 기억하는 날이에요`:`${ap2Md(PAGE.died)}, 함께 기억해요`):dd===0?`오늘은 ${dnS(nm)} 님 생일이에요`:`${dnS(nm)} 님 생일까지 D-${dd}`,a:'ap2-go',t2:'cheer'});
 if(T.length){const d=Math.floor(Date.now()/864e5);for(let j=0;j<Math.min(2,T.length);j++){const x=T[(d+j)%T.length];L.push({k:'알고 계셨나요',c:'k-tv',t:x.t,a:'ap2-go',t2:'hall'})}}
 AP2.items=L;AP2.tki=0;ap2TkPaint();clearInterval(AP2.tk);if(L.length>1&&!ap2Calm())AP2.tk=setInterval(()=>{if(document.hidden)return;if(!ap2R()){clearInterval(AP2.tk);return}AP2.tki=(AP2.tki+1)%AP2.items.length;ap2TkPaint()},4000)}
function ap2TkPaint(){const R=ap2R();if(!R)return;const x=AP2.items[AP2.tki],box=R.querySelector('.ap2-tk');if(!box)return;const il=R.querySelector('.ap2-il');
 if(!x){box.innerHTML=`<span class="ap2-tki0">새로 온 소식이 없어요. 네 칸에서 둘러보세요</span>`;if(il)il.textContent='';return}
 box.innerHTML=`<button class="ap2-tki in" data-act="${x.a}" ${x.id!=null?`data-id="${esc(String(x.id))}"`:''} ${x.t2?`data-t="${x.t2}"`:''}><em class="${x.c}">${x.k}</em><span>${esc(x.t)}</span>${ap2Ic('arr',16)}</button>${AP2.items.length>1?`<span class="ap2-dots" aria-hidden="true">${AP2.items.map((_,i)=>`<i class="${i===AP2.tki?'on':''}"></i>`).join('')}</span>`:''}`;
 if(il)il.textContent=x.t}
/* 기존 칸을 네 칸 안으로(늦게 붙는 칸도 계속 맞춤) */
function ap2Place(pg){const R=ap2R();if(!R)return;for(const [k,,,sels] of AP2_T){const pn=R.querySelector(`.ap2-pn[data-t="${k}"]`);if(!pn)continue;
  for(const s of sels){pg.querySelectorAll(s).forEach(el=>{if(!el.closest('.ahero'))pn.appendChild(el)})}
  /* 늦게 바뀌는 칸이 잠깐 줄어도 스크롤이 위로 튀지 않게 가장 컸던 높이를 지킴 */if(!pn._ro&&typeof ResizeObserver!=='undefined'){pn._ro=new ResizeObserver(()=>{if(pn.hidden)return;const h=pn.scrollHeight;if(h>(+pn.dataset.mh||0)){pn.dataset.mh=h;pn.style.minHeight=h+'px'}});pn._ro.observe(pn);[...pn.children].forEach(c=>pn._ro.observe(c))}else if(pn._ro)[...pn.children].forEach(c=>pn._ro.observe(c))
  if(k==='hall')ap2Fm(pn);
  if(k==='lounge'){ap2Rv(pn);ap2Tt(pn)}
  if(k==='lounge'){const rt=pn.querySelector('#rtAct');if(rt){rt.querySelectorAll('.rt-ev').forEach(x=>x.remove());const cta=rt.querySelector('.rt-cta');if(cta){const cp=R.querySelector('.ap2-pn[data-t="cast"]');if(cp){cp.querySelectorAll(':scope>.rt-cta').forEach(x=>x.remove());const mo=cp.querySelector('.ap2-more');mo?cp.insertBefore(cta,mo):cp.appendChild(cta)}}}}
  if(k==='cast'&&!pn.querySelector('.ap2-more'))pn.insertAdjacentHTML('beforeend',ap2MoreHTML());
  if(k==='cheer')ap2Day(pn)/* 순서는 ap2Ord(AP2_ORD) 한 곳에서만 */
  if(k==='cheer'&&!PAGE.died&&!pn.querySelector('.ap2-rally'))pn.insertAdjacentHTML('beforeend',`<section class="ap2-rally"><h2>더 많은 팬 모으기</h2><button class="b" data-act="ap2-rally">투표 부탁 문구 복사</button></section>`);
  if(k==='lounge'){const fan=ap2Fan(pg);pn.classList.toggle('locked',!fan);if(!fan&&!pn.querySelector('.ap2-lock'))pn.insertAdjacentHTML('afterbegin',`<section class="ap2-lock">${ap2Ic('lock',28)}<b>팬 라운지는 팬 전용이에요</b><p>팬이 되면 연기 결 분석을 함께 읽고, 대표작을 뽑고, 덕심 배합표를 만들고, 같은 배우를 좋아하는 팬들과 이야기할 수 있어요.</p><button class="b buy" data-act="ap2-fan">${ap2Ic('heart',18)}팬 되고 들어가기</button></section>`);if(fan)pn.querySelector('.ap2-lock')?.remove()}};R.querySelectorAll('.ap2-pn').forEach(pn=>ap2Ord(pn,pn.dataset.t));R.classList.toggle('mem',!!PAGE.died);ap2Empty(R)}
/* 12/16 밤 전수 점검: 필모가 아직 없는 배우(다원)는 알아보기 칸이 통째로 비었음. 빈 칸에는 안내 한 줄 */
function ap2Empty(R){const pn=R.querySelector('.ap2-pn[data-t="hall"]');if(!pn)return;const has=[...pn.children].some(c=>!c.matches('.ap2-empty')&&c.innerText.trim().length>20);let e=pn.querySelector('.ap2-empty');
 if(has){if(e)e.remove();return}if(e)return;pn.insertAdjacentHTML('afterbegin',`<p class="ap2-empty">${esc(dnS(PAGE.name))} 님의 출연작 기록을 아직 모으고 있어요. 소식과 캐스팅 칸을 먼저 둘러보세요.</p>`)}
/* 12/16 David: 응원하기에 생일과 기념일 카드(팬이면 알림 스위치, 아니면 팬 되기 안내). 세상을 떠난 배우는 기억하는 날 */
function ap2Day(pn){const pg=document.querySelector('.pg.actor.ap2pg'),fan=ap2Fan(pg),bd=ap2Bd(),m=bd&&String(bd).match(/(\d{4})-(\d{2})-(\d{2})/);let c=pn.querySelector('.ap2-day');
 if(!m){if(c)c.remove();return}const dd=ap2Dday(bd),mem=!!PAGE.died,nm=dnS(PAGE.name),sig=[dd,fan?1:0].join('|');if(c&&c.dataset.sig===sig)return;
 const on=(()=>{try{return localStorage.getItem('dc_fdnotice')!=='0'}catch(e){return true}})();
 const h=`<section class="ap2-day" data-sig="${sig}"><div class="ap2-dh">${ap2Ic('cal',22)}<div><small>${mem?'기억하는 날':'생일'}</small><b>${+m[2]}월 ${+m[3]}일</b></div>${dd===0||!mem?`<em>${dd===0?(mem?'오늘':'오늘이에요'):'D-'+dd}</em>`:''}</div>
  ${(x=>x?`<p>${x}</p>`:'')(dd===0?(mem?`오늘은 ${esc(nm)} 님을 기억하는 날이에요`:`오늘은 ${esc(nm)} 님 생일이에요. 응원 한마디 남겨 주세요`):dd<=7&&!mem?`${esc(nm)} 님 생일이 일주일 안이에요`:'')}
  ${fan?`<label class="mc-sw"><span><b>${mem?'기억하는 날 알림':'기념일 알림'}</b><small>하루 전과 당일에 알려 드려요</small></span><input type="checkbox" data-act="fdsw"${on?' checked':''}><i aria-hidden="true"></i></label>`:`<button class="ap2-row" data-act="ap2-fan">${ap2Ic('heart')}<span><b>팬 되고 알림 받기</b><small>하루 전과 당일에 알려 드려요</small></span><em>팬 되기</em></button>`}</section>`;
 if(c)c.outerHTML=h;else{const nw=pn.querySelector('#acNews');nw?nw.after(document.createRange().createContextualFragment(h)):pn.insertAdjacentHTML('afterbegin',h)}}
/* 12/16 밤 David: 필모 작품마다 팬 평균 연기 점수와 내 점수 */
function ap2PsHTML(w){return typeof rsWorkLines==='function'?rsWorkLines(w):''}
/* 12/16 밤 David: 팬 라운지 연기 결 아래 팬들의 연기 한줄평(작품마다 최근 5개를 모아 최신 순 6개) */
function ap2Rv(pn){const PF=(typeof PERF!=='undefined'&&PERF[PAGE.pid])||[],L=[];PF.forEach(p=>(p.reviews||[]).forEach(r=>L.push({...r,p})));L.sort((a,b)=>Date.parse(b.at||0)-Date.parse(a.at||0));
 const sig=L.length+'|'+(L[0]&&L[0].at||'');let el=pn.querySelector('.ap2-rv');if(el&&el.dataset.sig===sig)return;const nm=dnS(PAGE.name);
 const chOf=p=>{const w=(PAGE.works||[]).find(x=>+x.id===+p.tmdb_id&&(x.type==='영화')===(p.media==='movie'));const c=crClean((w&&w.ch)||p.ch||'');return c?chS(c)+' 역':''};
 const h=`<section class="ap2-rv" data-sig="${sig}"><h2>팬들의 연기 한줄평<small>${L.length?fmt(L.length)+'개':''}</small></h2>${L.length?`<ul>${L.slice(0,6).map(r=>`<li><div class="rv-h"><span>《${esc(r.p.title)}》 ${esc(chOf(r.p))}</span><b class="num">★${(+r.score/20).toFixed(1)}</b></div><p>${esc(r.review)}</p><small>${esc(r.nick||'')}</small></li>`).join('')}</ul>`:''}
  <button class="ap2-row" data-act="ap2-film">${ap2Ic('tr')}<span><b>연기 평가 남기기</b><small>필모에서 작품을 골라 별점과 한줄평</small></span><em>필모 열기</em></button></section>`;
 if(el)el.outerHTML=h;else{const rt=pn.querySelector('#rtAct');rt?rt.after(document.createRange().createContextualFragment(h)):pn.insertAdjacentHTML('beforeend',h)}}
/* 12/16 밤 David: 팬 라운지 주제 칸(연기 결, 대표작, 덕심 배합표) 아래 그 주제의 최근 이야기 2개와 "이 주제로 이야기하기" */
function ap2Tt(pn){const P=((typeof FT!=='undefined'&&FT.posts)||[]).filter(x=>!x.parent_id);
 for(const [k,sel,q] of [['rt','#rtAct','연기 결'],['best','#bestw','대표작'],['dks','#dks','덕심 배합표']]){const anchor=pn.querySelector(sel);let el=pn.querySelector(`.ap2-tt[data-k="${k}"]`);if(!anchor){if(el)el.remove();continue}
  const L=P.filter(x=>(typeof ftTopic==='function'?ftTopic(x):x.topic)===k).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)),sig=L.length+'|'+(L[0]&&L[0].id||'');if(el&&el.dataset.sig===sig)continue;
  const h=`<section class="ap2-tt" data-k="${k}" data-sig="${sig}">${L.slice(0,2).map(x=>`<div class="tt-p"><p>${esc(x.body)}</p><small>${esc(x.nickname||'')}${+x.likes?`, 공감 ${fmt(+x.likes)}`:''}</small></div>`).join('')}<button class="ap2-row" data-act="ap2-talk" data-k="${k}">${ap2Ic('ln')}<span><b>${L.length?`${q} 이야기 ${fmt(L.length)}개`:'첫 이야기를 남겨 볼까요?'}</b></span><em>이야기하기</em></button></section>`;
  if(el)el.outerHTML=h;else anchor.insertAdjacentHTML('afterend',h)}}
/* 12/16 David: 명예의 전당 필모는 대표 출연작 5편 + "필모 전체 보기" 시트로 접음. 연기 결로 나뉜 출연작에는 유형 기호를 붙여
   맛보기로 보여 주고(근거 목록은 없앰), 자세한 분석과 토론은 팬 라운지에서 */
/* 늦게 붙는 칸이 있어도 칸 안 순서를 지킴(어긋날 때만 옮김) */
const AP2_ORD={hall:['#cred','.ap2-fm','#trivia','#costar'],cast:['#ancA','#dream','.cf-line','.rt-cta','.ap2-more'],cheer:['.adslot.as-a','#acNews','.ap2-day','#fz','.ap2-rally'],lounge:['.ap2-lock','#rtAct','.ap2-rv','.ap2-tt[data-k="rt"]','#bestw','.ap2-tt[data-k="best"]','#dks','.ap2-tt[data-k="dks"]','.acols']};
function ap2Ord(pn,k){const O=AP2_ORD[k];if(!O)return;const rk=el=>{const i=O.findIndex(s=>el.matches(s));return i<0?99:i};const C=[...pn.children],S=C.slice().sort((a,b)=>rk(a)-rk(b));if(S.every((x,i)=>x===C[i]))return;S.forEach(x=>pn.appendChild(x))}
function ap2RtMap(){const d=PAGE&&RTA.data[PAGE.pid],M={};if(!d||typeof d!=='object')return M;
 (d.all||[]).forEach(r=>{const w=rtWk(r);if(w&&r.code&&RT16[r.code])M[(w.type==='영화'?'movie':'tv')+':'+w.id]=r.code});return M}
function ap2Fm(pn){const cr=pn.querySelector('#cred');const W=((PAGE&&PAGE.works)||[]).filter(w=>w&&w.title);let fm=pn.querySelector('.ap2-fm');
 if(!cr||!W.length){if(fm)fm.remove();return}const M=ap2RtMap(),PF=(typeof PERF!=='undefined'&&PERF[PAGE.pid])||[],sig=W.length+'|'+Object.keys(M).length+'|'+PF.map(x=>x.id+':'+x.n+':'+(x.my==null?'':x.my)).join(',')+'|'+W.map(w=>{const x=typeof WSC!=='undefined'&&WSC[(w.type==='영화'?'movie':'tv')+':'+w.id];return x?x.n+':'+(x.my==null?'':x.my):''}).join(',');
 if(typeof wscLoad==='function'&&AP2.wsc!==PAGE.pid){AP2.wsc=PAGE.pid;wscLoad(W.map(w=>(w.type==='영화'?'movie':'tv')+':'+w.id))}
 if(fm&&fm.dataset.sig===sig){if(cr.nextElementSibling!==fm)cr.after(fm);return}
 const ok=w=>w.poster&&(w.type==='드라마'?(w.ep==null||+w.ep>=3):(w.ord==null||+w.ord<=15))&&(w.year?+w.year<=NOW_Y:+w.votes>0);
 const L=W.filter(ok).sort((a,b)=>(+b.votes||0)-(+a.votes||0)).slice(0,5),nR=Object.keys(M).length;
 const h=`<section class="ap2-fm" data-sig="${sig}"><h2>대표 출연작<small>많이 본 순</small></h2>
  <div class="ap2-fmr">${L.map(w=>{const m=w.type==='영화'?'movie':'tv',c=M[m+':'+w.id],pi=PAGE.works.indexOf(w);return `<button class="ap2-fmc" data-act="wk-open" data-m="${m}" data-id="${+w.id}"${pi>=0?` data-i="${pi}"`:''} aria-label="${esc(w.title)} 자세히${c?', 연기 결 '+RT16[c]:''}"><span class="ap2-fmp"><img src="${esc(String(w.poster).replace(/\/t\/p\/w\d+\//,'/t/p/w342/'))}" alt="" loading="lazy">${c?`<i class="ap2-rtb">${rtEmb(c,26)}</i>`:''}</span><b>${esc(w.title)}</b><small>${esc([w.year,crClean(w.ch)?chS(crClean(w.ch))+' 역':''].filter(Boolean).join(', '))}</small>${c?`<small class="ap2-rtn">${RT16[c]}</small>`:''}${ap2PsHTML(w)}</button>`}).join('')}</div>
  ${nR?`<button class="ap2-rtl" data-act="ap2-gol">${rtEmb(Object.values(M)[0],20)}<span>기호는 연기 결</span><em>연기 결 보기</em></button>`:''}
  <button class="ap2-row" data-act="ap2-film">${ap2Ic('tr')}<span><b>필모 전체 보기</b><small>출연작 ${W.length}편${nR?', 연기 결 기호 함께':''}</small></span><em>펼치기</em></button></section>`;
 if(fm)fm.outerHTML=h;else cr.insertAdjacentHTML('afterend',h)}
function ap2FilmSheet(){const pg0=document.querySelector('#cred .cr-pg');if(!pg0||typeof dSheet!=='function')return;const d=document.createElement('div');d.innerHTML=pg0.innerHTML;d.querySelector('.cr-name')?.remove();d.querySelector('.cr-end')?.remove();
 const M=ap2RtMap();d.querySelectorAll('.cr-it.cw').forEach(it=>{const b=it.querySelector('.cr-po');const c=b&&M[b.dataset.m+':'+b.dataset.id];if(!c)return;const t=it.querySelector('.cr-tx .cr-ln.b1');if(t)t.insertAdjacentHTML('afterend',`<span class="ap2-rtt">${rtEmb(c,18)}<small>${RT16[c]}</small></span>`)});
 d.querySelectorAll('.cr-it.cw').forEach(it=>{const b=it.querySelector('.cr-po');if(!b)return;const w=(PAGE.works||[]).find(x=>+x.id===+b.dataset.id&&(x.type==='영화')===(b.dataset.m==='movie'));if(!w)return;const h=ap2PsHTML(w);const t=it.querySelector('.cr-tx .cr-ln.b1');if(h&&t)t.insertAdjacentHTML('afterend',h);const pf=perfOf(PAGE.pid,w),ws=typeof WSC!=='undefined'&&WSC[(w.type==='영화'?'movie':'tv')+':'+w.id],rb=it.querySelector('.cr-rate');if(rb)rb.textContent=(pf&&pf.my!=null)||(ws&&ws.my!=null)?'☆ 내 평가 고치기':'☆ 평가하기'});
 const nR=Object.keys(M).length;
 dSheet(`${dnS(PAGE.name)} 필모그래피`,`<div class="cred ap2-film">${nR?`<button class="ap2-rtl" data-act="ap2-gol">${rtEmb(Object.values(M)[0],20)}<span>기호가 붙은 ${nR}편은 연기 결로 나눈 배역이에요</span><em>팬 라운지에서 보기</em></button>`:''}${d.innerHTML}</div>`)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act="ap2-gol"]');if(!a||a.closest('.ap2'))return;e.preventDefault();if(typeof dSheetClose==='function')dSheetClose();setTimeout(()=>ap2Open('lounge'),120)},true);
/* 12/16 David: 이 배우가 나오는 대결, 촉, 리그로 바로(없으면 그 화면 첫 페이지) */
function ap2MoreHTML(){const nm=dnS(PAGE.name),L=AP2.links||{},v=L.vs;
 return `<section class="ap2-more"><h2>${esc(nm)} 님과 연관된 다른 추천 콘텐츠</h2>
  <button class="ap2-row" data-act="ap2-vs">${ap2Ic('cl')}<span><b>VS 한판</b><small>${v?esc(`《${v.title}》 ${chS(v.ch)} 역, ${dnS(v.a.name)} 대 ${dnS(v.b.name)}`):'지금은 이 배우 대결이 없어요. 다른 대결로'}</small></span><em>${v?'대결하기':'하러 가기'}</em></button>
  <button class="ap2-row" data-act="ap2-pm">${ap2Ic('tr')}<span><b>촉</b><small>${L.pm?`${esc(nm)} 님이 걸린 촉이 열려 있어요`:'지금은 이 배우 촉이 없어요. 열린 촉으로'}</small></span><em>${L.pm?'걸어 보기':'둘러보기'}</em></button>
  <button class="ap2-row" data-act="ap2-fl">${ap2Ic('heart')}<span><b>판타지 리그</b><small>${L.league?`영입 시장에서 ${esc(nm)} 님을 모실 수 있어요`:'이번 라운드 영입 시장에는 없어요. 리그로'}</small></span><em>${L.league?'모시기':'둘러보기'}</em></button></section>`}
/* 12/23: 첫 화면 오른쪽 위 "배우 지도"(얼굴을 가리지 않게 사진 밖). 지도에 있는 배우만(actor_links map, 452) */
function ap2MapBt(){const h=ap2R()&&ap2R().querySelector('.ap2-hero');if(!h||h.querySelector('.ap2-map')||!AP2.links||!AP2.links.map||typeof amOn==='undefined'||!amOn||!ARC_ON)return;h.insertAdjacentHTML('beforeend',`<a class="ds-btn sec sm ap2-map" href="#amap/${+PAGE.pid}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 12 5 6M12 12l7-5M12 12l-3 7"/><circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="7" r="2"/><circle cx="9" cy="19" r="2"/></svg>배우 지도</a>`)}
async function ap2Links(){if(!PAGE||PAGE.kind!=='a')return;const pid=PAGE.pid;try{const L=await rpc('actor_links',{p_pid:+pid});if(!PAGE||PAGE.pid!==pid)return;AP2.links=L||{};ap2MapBt();const m=ap2R()&&ap2R().querySelector('.ap2-more');if(m)m.outerHTML=ap2MoreHTML()}catch(e){}}
async function ap2GoVs(){const v=AP2.links&&AP2.links.vs;AP2.links&&(AP2.links.vs=null);setTimeout(ap2Links,1500);
 if(v){try{await duelImgs([v.a.name,v.b.name])}catch(e){}
  if(typeof hcImg!=='function'||(hcImg(v.a.name)&&hcImg(v.b.name))){DUEL=Object.assign({vsf:true,hi:null,res:null,t0:performance.now()},v);try{track&&track('ap2_vs',{r:v.rid})}catch(e){}if(typeof VSF_INK!=='undefined')VSF_INK='';hashGo('#vs');setTimeout(()=>{try{renderDuel()}catch(e){}},60);return}}
 hashGo('#vs')}
function ap2Build(){const pg=document.querySelector('#page .pg.actor');
 if(!pg||!PAGE||PAGE.kind!=='a'){if(ap2R())ap2Kill();return}
 if(pg.classList.contains('ap2pg')&&ap2R()){ap2Place(pg);return}
 /* 같은 배우 페이지가 다시 그려지면(팬 되기 뒤 등) 묶음은 그대로 두고 칸만 새 것으로 바꿈: 보던 칸과 스크롤 위치 유지 */
 const R0=ap2R();if(R0&&R0.dataset.pid==PAGE.pid&&pg.querySelector('.ahero')&&ap2On()){pg.classList.add('ap2pg');pg.querySelector('.ac-jump')?.remove();
  R0.querySelectorAll('.ap2-pn').forEach(pn=>[...pn.children].forEach(c=>{if(!c.matches('.ap2-more,.ap2-rally,.ap2-lock'))c.remove()}));
  const t=R0.querySelector('.ap2-tiles');if(t)t.outerHTML=ap2Tiles(pg);const fb=R0.querySelector('.ap2-hero .ap2-fan');if(fb)fb.outerHTML=ap2FanBtn(pg,'ap2-fan');const fb2=R0.querySelector('.ap2-fan2');if(fb2)fb2.outerHTML=ap2FanBtn(pg,'ap2-fan2')
  ap2Place(pg);avStrip();return}
 if(!pg.querySelector('.ahero')||!ap2On()){if(ap2R())ap2Kill();return}
 const first=AP2.pid!==PAGE.pid;if(ap2R())ap2Kill();AP2.pid=PAGE.pid;if(first){AP2.i=0;AP2.tab='hall';AP2.resume=null}if(typeof ABK!=='undefined'&&ABK.go&&+ABK.go.pid===+PAGE.pid){AP2.resume=ABK.go.tab;AP2.rsTop=ABK.go.y;ABK.go=null}
 pg.classList.add('ap2pg');document.body.classList.add('ap2on');pg.querySelector('.ac-jump')?.remove();
 if(first||!AP2.ph.length)AP2.ph=PAGE.photo?[PAGE.photo]:[];
 const R=document.createElement('div');R.className='ap2';R.dataset.pid=PAGE.pid;R.dataset.nm=PAGE.name;R.innerHTML=ap2HeroHTML(pg)+ap2SubHTML();document.body.appendChild(R);AP2.root=R;
 const ft=document.querySelector('.wrap .foot');if(ft)R.querySelector('.ap2-sheet').insertAdjacentHTML('beforeend',`<div class="ap2-foot foot">${ft.innerHTML}</div>`);
 ap2Place(pg);avStrip();if(first)ap2Photos();ap2Cycle();ap2Ticker();ap2Links();
 const sub=R.querySelector('.ap2-sub');sub.addEventListener('scroll',()=>ap2Scroll(sub),{passive:true});
 if(AP2.resume){const t=AP2.resume,y=AP2.rsTop||0;AP2.resume=null;AP2.rsTop=0;ap2Open(t,true);if(y){let n=0;const f=()=>{const s2=ap2R()&&ap2R().querySelector('.ap2-sub');if(!s2)return;s2.scrollTop=y;ap2Scroll(s2);if(Math.abs(s2.scrollTop-y)>4&&++n<12)setTimeout(f,250)};setTimeout(f,60)}}
 try{if(first&&typeof track==='function')track('ap2_open',{m:{pid:PAGE.pid}})}catch(e){}
 const sp=PAGE.pid;setTimeout(()=>{try{localStorage.setItem('dc_ap2_seen_'+sp,String(Date.now()))}catch(e){}},4000)}
/* 시트 위치에 따라 큰 사진이 섬으로 줄어듦 */
function ap2Scroll(sub){const bg=sub.querySelector('.ap2-bg'),isl=sub.querySelector('.ap2-isl'),sp=sub.querySelector('.ap2-sp');if(!bg||!sp)return;
 const H=sp.offsetHeight-70,p=Math.max(0,Math.min(1,sub.scrollTop/Math.max(1,H)));
 bg.style.opacity=String(1-p*.92);bg.style.transform=`translateY(${-p*60}px) scale(${1-p*.12})`;
 isl.style.opacity=String(Math.max(0,(p-.55)/.45));isl.style.transform=`translateX(-50%) scale(${.82+.18*p})`;isl.tabIndex=p>.8?0:-1;isl.style.pointerEvents=p>.8?'auto':'none';sub.classList.toggle('up',p>.8)}
function ap2Open(t,quiet){const pg=ap2R();if(!pg)return;const sub=pg.querySelector('.ap2-sub'),hero=pg.querySelector('.ap2-hero');
 const go=()=>{AP2.tab=t;hero.hidden=true;sub.hidden=false;ap2Tab(t,true);sub.scrollTop=0;ap2Scroll(sub)};
 if(document.startViewTransition&&!ap2Calm()&&!quiet)document.startViewTransition(go);else go();try{track&&track('ap2_tab',{m:{t,pid:PAGE.pid}})}catch(e){}}
function ap2Tab(t,keep){const pg=ap2R();if(!pg)return;AP2.tab=t;
 pg.querySelectorAll('.ap2-tabs button').forEach(b=>{const on=b.dataset.t===t;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')});
 pg.querySelectorAll('.ap2-pn').forEach(p=>p.hidden=p.dataset.t!==t);
 if(!keep){const sub=pg.querySelector('.ap2-sub'),sp=pg.querySelector('.ap2-sp');if(sub&&sp&&sub.scrollTop>sp.offsetHeight-70)sub.scrollTop=sp.offsetHeight-70}}
function ap2Home(){const pg=ap2R();if(!pg)return;const pgA=document.querySelector('.pg.actor.ap2pg');const sub=pg.querySelector('.ap2-sub'),hero=pg.querySelector('.ap2-hero');
 const go=()=>{sub.scrollTop=0;sub.hidden=true;hero.hidden=false;const t=pg.querySelector('.ap2-tiles');if(t&&pgA)t.outerHTML=ap2Tiles(pgA)};
 if(document.startViewTransition&&!ap2Calm())document.startViewTransition(go);else go()}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act^="ap2-"]');if(!a||!a.closest('.ap2'))return;e.preventDefault();const act=a.dataset.act,pg=document.querySelector('.pg.actor.ap2pg');
 if(act==='ap2-go'){ap2Open(a.dataset.t);return}
 if(act==='ap2-tab'){ap2Tab(a.dataset.t);return}
 if(act==='ap2-home'||act==='ap2-top'){ap2Home();return}
 if(act==='ap2-fan'){const f=pg&&pg.querySelector('.ahero [data-act="follow"]');const sub=ap2R()&&ap2R().querySelector('.ap2-sub');if(sub&&!sub.hidden)AP2.resume=a.closest('.ap2-lock')?'lounge':AP2.tab;if(f)f.click();return}
 if(act==='ap2-film'){ap2FilmSheet();return}
 if(act==='ap2-talk'){FT.tp=a.dataset.k;FT.f=a.dataset.k;if(typeof ftPaint==='function')ftPaint();const ft=document.getElementById('fanTalk');if(ft){ft.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>{const t=document.getElementById('fanTx');if(t)t.focus({preventScroll:true})},400)}return}
 if(act==='ap2-gol'){ap2Open('lounge');return}
 if(act==='ap2-rally'){const r=pg&&pg.querySelector('.ahero [data-act="rally"]');if(r)r.click();return}
 if(act==='ap2-tk'){ap2Open('hall');return}
 if(act==='ap2-vs'){ap2GoVs();return}
 if(act==='ap2-pm'){const id=AP2.links&&AP2.links.pm;try{track&&track('ap2_pm',{m:{id:id||0}})}catch(e){}hashGo(id?'#pm/'+id:'#pm');return}
 if(act==='ap2-fl'){const nm=PAGE.name,on=AP2.links&&AP2.links.league;hashGo('#league');if(on&&typeof USER!=='undefined'&&USER&&typeof flSheet==='function')setTimeout(()=>{try{flSheet();setTimeout(()=>{try{flMarket(nm)}catch(e){}},500)}catch(e){}},700);return}},true);
/* 12/16 밤 전수 점검: 원어 이름(ORIG)이 머리를 그린 뒤에 오면 이름이 한글로만 남았음(Josh O'Connor, 卢昱晓). 늦게 와도 맞춤 */
function ap2NmFix(){const R=ap2R();if(!R||!PAGE||typeof ORIG==='undefined')return;const nm=PAGE.name;if(!(nm in ORIG)&&typeof loadOrig==='function'&&AP2.origAsk!==nm){AP2.origAsk=nm;loadOrig([nm]).catch(()=>{})}
 const d=ORIG[nm],h=R.querySelector('.ap2-hero .ap2-nm h1');if(!d||!h||h.textContent===d)return;h.textContent=d;const nx=h.nextElementSibling;if(!(nx&&nx.textContent===nm))h.insertAdjacentHTML('afterend',`<p class="ap2-sub2">${esc(nm)}</p>`)}
setInterval(()=>{if(typeof PAGE!=='undefined'&&PAGE&&PAGE.kind==='a'){ap2Build();try{ap2NmFix()}catch(e){}}else if(ap2R()||document.body.classList.contains('ap2on'))ap2Kill()},400);
