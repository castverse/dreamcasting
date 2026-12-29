/* ================= 12/3 배우 탭 개편 (시안 "배우 탭 개편") =================
   배우 탭은 "지금 어떤 배우가 뜨고, 나는 누구를 밀까"에만 답함
   순서: 머리와 검색 > 내 최애 줄 > 화력 모듈(레이스, 이번 주, 화력 10위 탭) > 발견 줄(지금 화제, 새 장르 칩) > 오늘의 배우 분석 카드 1장
   한 배우의 배역 유형 분석은 그 배우 페이지의 "연기 결" 칸으로 옮김. 전체 순위는 모듈 안 "전체 보기", 랭킹은 #rank */
const ACX={f:'race',d:'bz',busy:0};
function acxPane(box,id,key){const e=box.querySelector('#'+id);if(!e)return null;e.dataset.pane=key;return e}
function acxMod(id,head,tabs,cur,act){return `<section class="ac-mod" id="${id}"><header class="am-hd">${head}</header><div class="am-tabs" role="tablist">${tabs.map(([k,l])=>`<button role="tab" data-act="${act}" data-k="${k}" class="${k===cur?'on':''}" aria-selected="${k===cur}">${l}</button>`).join('')}</div><div class="am-body"></div></section>`}
/* 12/6: 탭마다 무엇을 어떻게 셌는지 한 줄. 화력 = 팬 수 x 5 + 받은 표 */
const ACX_NOTE={race:'지금 화력 상위 5명이 지난 7일 동안 하루하루 몇 위였는지 보여 줘요',wk:'이번 시즌이 시작된 뒤 화력이 가장 많이 늘어난 배우 순이에요',mk:'오늘 화력 1위부터 10위, 어제보다 오르내린 순위와 14일 흐름이에요'};
function acxShow(mod,cur){mod.querySelectorAll('.am-tabs button').forEach(b=>{const on=b.dataset.k===cur;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});mod.querySelectorAll('.am-body > [data-pane]').forEach(p=>p.hidden=p.dataset.pane!==cur);
 if(mod.id==='acFire'){let n=mod.querySelector('.am-note');if(!n){mod.querySelector('.am-tabs').insertAdjacentHTML('afterend','<p class="am-note"></p>');n=mod.querySelector('.am-note')}n.innerHTML=`${ACX_NOTE[cur]||''}<br><small>화력 = 팬 수 x 5 + 받은 표</small>`}}
function acxReorg(){const hub=document.getElementById('acHub');if(!hub||curView()!=='actors'||ACX.busy)return;ACX.busy=1;try{
 const hd=hub.querySelector('.ac-hd');if(!hd)return;
 const mine=[...hub.querySelectorAll(':scope > .ac-sec')].find(s=>/내 최애 배우/.test((s.querySelector('h3')||{}).textContent||''));
 /* 화력 모듈 */
 let F=hub.querySelector('#acFire');if(!F){hd.insertAdjacentHTML('afterend',acxMod('acFire','<div><small>화력</small><h3>지금 뜨는 배우</h3></div><a class="am-all" href="#rank">랭킹 전체 ›</a>',[['race','레이스'],['wk','이번 주'],['mk','화력 10위']],ACX.f,'acxf'));F=hub.querySelector('#acFire')}
 const FB=F.querySelector('.am-body');[['acRace','race'],['s3Fandom','wk'],['fireBox','mk']].forEach(([id,k])=>{const e=acxPane(hub,id,k);if(e&&e.parentElement!==FB)FB.appendChild(e)});
 const fb=FB.querySelector('#fireBox');if(fb&&!fb.querySelector('.am-more')){const L=fb.querySelector('.flist');if(L)L.insertAdjacentHTML('afterend','<button class="am-more" data-act="acxall">전체 순위 보기</button>')}
 acxShow(F,ACX.f);
 /* 발견 줄 */
 let D=hub.querySelector('#acDisc');if(!D){F.insertAdjacentHTML('afterend',acxMod('acDisc','<div><small>발견</small><h3>새로 눈여겨볼 배우</h3></div>',[['bz','지금 화제'],['tf','새 장르에서 보고 싶은']],ACX.d,'acxd'));D=hub.querySelector('#acDisc')}
 const DB=D.querySelector('.am-body');[['bzBoard','bz'],['tfBoard','tf']].forEach(([id,k])=>{const e=acxPane(hub,id,k);if(e&&e.parentElement!==DB)DB.appendChild(e)});
 D.hidden=!DB.children.length;acxShow(D,ACX.d);
 /* 오늘의 배우 분석: 카드 한 장만, 누르면 배우 페이지의 연기 결 칸 */
 const rt=hub.querySelector('#rtBox');let A=hub.querySelector('#acAna');
 {if(rt)rt.hidden=true;const M=(typeof AC!=='undefined'&&AC.mine)||[],a=M.length?M[Math.floor((Date.now()+324e5)/864e5)%M.length]:null;/* 12/6: 내 최애 배우 중 날마다 한 명씩 돌아가며(한국 날짜 기준) */
  if(a){const nm=dnS(a.name),d=(typeof RTA!=='undefined'&&RTA.data[a.id]),top=d&&d!=='x'&&d.top,ph=typeof ckPhoto==='function'?ckPhoto(a.name,'h632'):'';
   const h=`<a class="ac-ana pf-card" id="acAna" href="#a/${encodeURIComponent(a.name)}~${+a.id}" data-act="acxana"><span class="aa-ph"${ph?'':` data-i="${esc(nm.slice(0,1))}"`}${ph?` style="background-image:url('${esc(ph)}')"`:''}></span><span class="aa-tx"><small>오늘의 배우 분석</small><b>${esc(nm)}${(c=>c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?'은':'는')(nm.charCodeAt(nm.length-1))} 어떤 배역을 많이 했을까</b>${top&&typeof RT16!=='undefined'?`<em>가장 많이 한 유형, ${esc(RT16[top])}</em>`:''}<i>연기 결 보기 ›</i></span></a>`;
   if(A)A.outerHTML=h;else(D||F).insertAdjacentHTML('afterend',h);A=hub.querySelector('#acAna')}
  else{/* 12/6 David: 최애 배우가 없으면 카드 대신 최애 배우 정하는 법 안내. 지금 팬 많은 배우 3명을 사진으로 바로 보여 줌 */
   const P=((typeof AC!=='undefined'&&AC.fb)||[]).slice(0,3),ph=n=>typeof ckPhoto==='function'?ckPhoto(n,'w342'):'';
   const h=`<section class="ac-ana-g" id="acAna"><small>오늘의 배우 분석</small><b>최애 배우를 정하면 날마다 한 명씩 분석해 드려요</b>
    <ol><li>아래 배우나 찾은 배우 사진을 눌러 배우 페이지로 가요</li><li>이름 아래 <em>팬 되기</em>를 눌러요</li><li>다음부터 이 자리에 최애 배우가 날마다 한 명씩, 어떤 배역을 많이 했는지 나와요</li></ol>
    ${USER?'':'<p class="aag-n">팬 되기는 로그인하면 쓸 수 있어요</p>'}
    ${P.length?`<div class="aag-p">${P.map(x=>{const u=ph(x.name),n=dnS(x.name);return `<a href="#a/${encodeURIComponent(x.name)}~${+x.id}"><span style="${u?`background-image:url('${esc(u)}')`:''}"></span><b>${esc(n)}</b></a>`}).join('')}</div><p class="aag-n">지금 팬이 많은 배우예요</p>`:''}</section>`;
   if(A)A.outerHTML=h;else(D||F).insertAdjacentHTML('afterend',h);A=hub.querySelector('#acAna')}}
 /* 순서 고정 */
 let at=hd;[mine,F,D,A].forEach(e=>{if(e&&e.parentElement===hub){if(at.nextElementSibling!==e)at.after(e);at=e}});
 }finally{ACX.busy=0}}
(function(){const f=acRender;acRender=function(){const r=f.apply(this,arguments);acxReorg();setTimeout(acxReorg,400);setTimeout(acxReorg,1500);return r}})();
document.addEventListener('click',e=>{if(e.target.closest('[data-act="acxana"]'))ACX.goRt=1},true);
setInterval(()=>{if(curView()==='actors'&&!document.hidden){const hub=document.getElementById('acHub');if(hub&&[...hub.children].some(e=>['acRace','s3Fandom','fireBox','bzBoard','tfBoard'].includes(e.id)||(e.id==='rtBox'&&!e.hidden)))acxReorg()}},700);
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="acxf"],[data-act="acxd"],[data-act="acxall"]');if(!b)return;e.preventDefault();
 if(b.dataset.act==='acxall'){const fb=b.closest('#fireBox');if(fb){fb.classList.toggle('all');b.textContent=fb.classList.contains('all')?'10위까지만 보기':'전체 순위 보기'}return}
 const mod=b.closest('.ac-mod');if(b.dataset.act==='acxf')ACX.f=b.dataset.k;else ACX.d=b.dataset.k;acxShow(mod,b.dataset.k);if(typeof track==='function')track('acx_tab',{m:{k:b.dataset.k}})});

/* ================= 12/3 배우 페이지 =================
   1) 연기 결: 배우 탭에서 옮겨 온 배역 유형 분석(rtHTML)
   2) 이 배우가 원작 배우였던 배역: 캐스트버스에서 누가 추천되고 득표 중인지(orig_roles, 167)
   3) 개인 수상(배우 본인), 수상한 출연작(배우가 나온 작품이 받은 상, 12/6 이름 변경) 숫자를 누르면 같은 화면 시트로 해당 작품 목록 */
function dSheet(title,html){let s=document.getElementById('dSheet');if(s&&s._ht){clearTimeout(s._ht);s._ht=0}if(!s){document.body.insertAdjacentHTML('beforeend','<div id="dSheet" class="dsh" hidden><div class="dsh-bg" data-act="dshx"></div><section class="dsh-p" role="dialog" aria-modal="true"><span class="dsh-g"></span><header><b></b><button data-act="dshx" aria-label="닫기">✕</button></header><div class="dsh-b"></div></section></div>');s=document.getElementById('dSheet')}
 s.querySelector('header b').textContent=title;s.querySelector('.dsh-b').innerHTML=html;s.hidden=false;requestAnimationFrame(()=>s.classList.add('in'));document.documentElement.classList.add('dsh-lock')}
function dSheetClose(){const s=document.getElementById('dSheet');if(!s)return;s.classList.remove('in');document.documentElement.classList.remove('dsh-lock');clearTimeout(s._ht);s._ht=setTimeout(()=>{s._ht=0;if(!s.classList.contains('in'))s.hidden=true},260)}/* 12/15: 닫는 중에 새 시트를 열면 260ms 뒤 새 시트까지 숨겨졌음(계정 삭제 창이 바로 사라짐) */
document.addEventListener('click',e=>{if(e.target.closest('[data-act="dshx"]')){e.preventDefault();dSheetClose();return}if(e.target.closest('#dSheet a[href],#dSheet a[data-act],#dSheet [data-act="wk-open"]'))setTimeout(dSheetClose,30)});
addEventListener('keydown',e=>{if(e.key==='Escape')dSheetClose()});addEventListener('hashchange',dSheetClose);
/* 수상 시트: 롤링 크레딧의 첫 페이지에서 행을 읽어 만듦 */
function awSheet(kind){const pg=document.querySelector('#cred .cr-pg');if(!pg)return;const rows=[...pg.querySelectorAll(kind==='me'?'.cr-it.won':'.cr-it.hon')];
 const it=r=>{const po=r.querySelector('.cr-po'),img=po&&po.querySelector('img'),t=(r.querySelector('.cr-ln.b1')||{}).textContent||'',y=((r.querySelector('.cr-tx em')||{}).firstChild||{}).textContent||'',ch=[...r.querySelectorAll('.cr-ln')].find(x=>/ 역$/.test(x.textContent)),aw=[...r.querySelectorAll(kind==='me'?'.cr-aw.me':'.cr-aw.wk')].map(a=>a.textContent.replace(/^작품 수상: /,'').trim());
  return `<button class="aw-it" data-act="wk-open" data-m="${esc(po?po.dataset.m:'')}" data-id="${esc(po?po.dataset.id:'')}"${po&&po.dataset.i?` data-i="${esc(po.dataset.i)}"`:''}><span class="aw-po">${img?`<img src="${esc(img.src)}" alt="">`:`<i>${esc(t.slice(0,4))}</i>`}<em aria-hidden="true">${kind==='me'?'🏆':'★'}</em></span><span class="aw-tx"><small>${esc(y)}${ch?', '+esc(ch.textContent):''}</small><b>${esc(t)}</b>${aw.map(a=>`<span>${esc(a)}</span>`).join('')}</span></button>`};
 let h=rows.map(it).join('');
 if(kind==='me'){const etc=[...pg.querySelectorAll('.cr-it.aw:not(.cr-nf,.cr-up,.cr-pre)')];if(etc.length)h+=`<div class="aw-sub">그 밖의 수상</div>`+etc.map(r=>`<div class="aw-etc"><small>${esc((r.querySelector('em')||{}).textContent||'')}</small><b>${esc((r.querySelector('b')||{}).textContent||'')}</b>${r.querySelector('span')?`<span>${esc(r.querySelector('span').textContent)}</span>`:''}</div>`).join('')}
 const nm=dnS(PAGE&&PAGE.name||'');
 dSheet(kind==='me'?`${nm} 개인 수상 ${pg.querySelectorAll('.cr-it.won .cr-aw.me,.cr-it.aw:not(.cr-nf,.cr-up,.cr-pre)').length}`:`수상한 출연작 ${rows.length}편`,(h||'<p class="aw-none">목록을 불러오는 중이에요</p>')+`<p class="aw-src">${kind==='me'?'배우 본인이 받은 상':'작품이 받은 상(작품상, 감독상 등)'}. 출처 ${kind==='me'?'한국어 위키백과, Wikidata, 수상 보도':'Wikidata'}. 포스터를 누르면 작품 정보</p>`)}
document.addEventListener('click',e=>{const s=e.target.closest('#cred .cr-stat .gold');if(!s)return;e.preventDefault();awSheet(/출연작/.test(s.textContent)?'wk':'me')});
/* 숫자 칸을 누를 수 있게 표시 */
function awMark(){document.querySelectorAll('#cred .cr-stat .gold:not([role])').forEach(s=>{s.setAttribute('role','button');s.tabIndex=0;s.insertAdjacentHTML('beforeend','<i class="aw-go" aria-hidden="true">›</i>');s.setAttribute('aria-label',s.textContent.replace('›','').trim()+', 눌러서 목록 보기')})}
setInterval(()=>{if(PAGE&&PAGE.kind==='a')awMark()},800);
/* 원작 배역 */
function origHTML(L,nm){if(!L||!L.length)return '';if(PAGE&&PAGE.died&&typeof memOrigHTML==='function')return memOrigHTML(L,nm);return `<section class="og-sec" id="ogBox"><header><small>원작 배역</small><h3>${esc(nm)}의 배역, 지금 누가 이어받을까</h3><p>${esc(jj(nm,'이','가'))} 원작에서 연기한 배역에 모두가 추천하고 표를 준 배우들이에요</p></header>
 <div class="og-row">${L.map(r=>{const C=r.cands||[],tot=+r.total||0;return `<article class="og-c"><a class="og-h" href="#${esc(r.tid)}"><small>《${esc(r.title)}》${r.open?'':' 결과'}</small><b>${esc(r.ch||'')} 역</b><span class="og-st${r.open?' open':''}">${r.open?'투표 중':'마감'}</span></a>
  <ol>${C.length?C.map((c,i)=>{const u=typeof ckPhoto==='function'?ckPhoto(c.name,'h632'):'',p=tot?Math.round(+c.votes/tot*100):0;return `<li><a class="og-ph" href="#a/${encodeURIComponent(c.name)}${c.pid?'~'+(+c.pid):''}"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<i>${esc(c.name[0])}</i>`}</a><span><b>${esc(dnS(c.name))}</b><em class="og-bar"><i style="width:${Math.max(3,p)}%"></i></em><small>${fmt(+c.votes)}표${tot?`, ${p}%`:''}</small></span></li>`}).join(''):'<li class="og-none">아직 추천된 배우가 없어요</li>'}</ol>
  <a class="og-go" href="#${esc(r.tid)}">${r.open?'이 배역에 한 표 ›':'결과 보기 ›'}</a></article>`}).join('')}</div></section>`}
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);const pid=PAGE&&PAGE.pid,name=PAGE&&PAGE.name;if(!pid)return r;const nm=dnS(name||'');
 /* 원작 배역 */
 rpc('orig_roles',{pid}).then(async L=>{if(!PAGE||PAGE.pid!==pid||!L||!L.length)return;try{if(typeof loadNames==='function')await loadNames([...new Set(L.flatMap(x=>(x.cands||[]).map(c=>c.name)))])}catch(e){}
  const pg=document.querySelector('.pg.actor');if(!pg||PAGE.pid!==pid)return;const o=pg.querySelector('#ogBox');if(o)o.remove();const at=pg.querySelector('#cred')||pg.querySelector('#tfBox')||pg.querySelector('.ahero');if(at)at.insertAdjacentHTML('afterend',origHTML(L,nm))}).catch(()=>{});
 /* 연기 결 */
 if(typeof rtHTML==='function'&&typeof rtLoad==='function'){const paint=()=>{if(!PAGE||PAGE.pid!==pid)return;const pg=document.querySelector('.pg.actor');if(!pg)return;const d=RTA.data[pid];if(d===undefined||d==='x')return;/* 12/16: 개편 배우 화면(live_ap2)은 이 칸을 본문 밖 시트로 옮기므로 문서 전체에서 찾음(본문에서만 찾으면 0.5초마다 새로 끼워 두 번 나왔음) */const fx=()=>pg.querySelector('#rtAct')||document.querySelector('.ap2 #rtAct');if(!d||!d.n){const o=fx();if(o)o.remove();return}
   const h=`<section class="ac-sec rt rt-act" id="rtAct">${rtHTML({id:pid,name},d)}</section>`;const o=fx();if(o){o.outerHTML=h}else{const at=pg.querySelector('#ogBox')||pg.querySelector('#cred')||pg.querySelector('.ahero');if(at)at.insertAdjacentHTML('afterend',h)}
   const x=fx();if(x){rtSlides(x,name);x.querySelectorAll('.ck-chips').forEach(c=>c.remove());const hh=x.querySelector('.rt-hd small');if(hh)hh.textContent='연기 결';if(ACX.goRt&&!x.dataset.go){x.dataset.go=1;ACX.goRt=0;setTimeout(()=>x.scrollIntoView({behavior:'smooth',block:'start'}),200)}}};
  if(RTA.data[pid]===undefined)rtLoad(pid).then(paint).catch(()=>{});let n=0;const iv=setInterval(()=>{paint();if(++n>12||(RTA.data[pid]&&RTA.data[pid]!=='x'))clearInterval(iv)},500)}
 return r}})();

/* 12/6: 연기 결 머리 사진을 배우 얼굴 대신 그 배우가 분한 배역 장면으로. 대표 출연작(평가 많은 순, 단역 제외) 최대 8편을
   천천히 확대하며 겹쳐 넘기는 슬라이드. 장면은 TMDB에서 배우가 태그된 그 작품 스틸(tmdb tagged, 30일 캐시), 없으면 작품 포스터 */
const RTS={};
function rtSlides(sec,name){const hero=sec.querySelector('.rt-hero');if(!hero||hero.dataset.sl)return;const W=(PAGE&&PAGE.works)||[];
 const ok=w=>w&&w.ch&&w.poster&&!/self|narrator|himself|herself|본인|내레이/i.test(w.ch)&&(w.type==='드라마'?(w.ep==null||+w.ep>=3):(w.ord==null||+w.ord<=15))&&(w.year?+w.year<=NOW_Y:+w.votes>0);
 const L=W.filter(ok).sort((a,b)=>(+b.votes||0)-(+a.votes||0)).slice(0,8);if(L.length<2)return;hero.dataset.sl=1;
 const big=u=>String(u).replace(/\/t\/p\/w\d+\//,'/t/p/w780/');
 hero.insertAdjacentHTML('afterbegin',`<div class="rt-sls" aria-hidden="true">${L.map((w,i)=>`<div class="rt-sl${i?'':' on'}" data-k="${w.type==='드라마'?'tv':'movie'}:${+w.id}" data-cap="${esc(`《${w.title}》 ${crClean(w.ch)} 역`)}" style="background-image:url('${esc(big(w.poster))}')"></div>`).join('')}</div>`);
 hero.style.backgroundImage='none';hero.setAttribute('aria-label',`${jj(dispName(name),'이','가')} 분한 배역 장면: `+L.map(w=>`《${w.title}》 ${w.ch}`).join(', '));
 const sl=[...hero.querySelectorAll('.rt-sl')];let i=0;const hb=hero.querySelector('.rt-hb');if(hb)hb.insertAdjacentHTML('beforebegin','<p class="rt-now" aria-live="off"></p>');const cap=hero.querySelector('.rt-now'),setCap=()=>{if(cap)cap.textContent=sl[i].dataset.cap};setCap();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const iv=setInterval(()=>{if(!document.body.contains(hero)){clearInterval(iv);return}if(document.hidden)return;sl[i].classList.remove('on');i=(i+1)%sl.length;sl[i].classList.add('on');setCap()},3800)}
 /* 장면 사진 바꿔 끼우기(앞에서부터 차례로) */
 (async()=>{for(const el of sl){const k=el.dataset.k,ck=name+'|'+k;try{let u=RTS[ck];if(u===undefined){const r=await fetch(SB_URL+'/functions/v1/tmdb',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({tagged:String(name).replace(/\s*\(.*\)$/,'').slice(0,40),tk:k})}).then(x=>x.json());u=RTS[ck]=(r&&r.u)||''}
  if(u&&document.body.contains(el)){const im=new Image();im.onload=()=>{el.style.backgroundImage=`url('${big(u)}')`;el.classList.add('still')};im.src=big(u)}}catch(e){}}})()}

/* 12/6: 사이트 글 속 작품명《…》과 배우 이름에 자동 링크. 이미 버튼, 링크, 입력칸 안에 있는 글은 건드리지 않음
   배우: 화면에 사진을 불러온 배우 이름(IMG p:, AMF)을 사전으로 씀 → #a/이름. 작품: 누르면 work_search로 같은 제목의 판(#판) 또는 작품 상세(openWork)로 */
const XL={done:new WeakSet(),re:null,n:-1,busy:false,t:0};
const XL_SKIP='.f5,[data-act],a,button,input,textarea,select,label,script,style,svg,code,canvas,[contenteditable],[role=button],.xl,.no-xl,.tabbar,#tabbar,nav,.cr-roll,.dsh header,h1,h2,h3,.rt-cta,.rt-hd,.ahero';
/* 12/6: 배우 이름이 흔한 낱말과 같으면(주연, 태양 등) 글 속 낱말에 배우 링크를 걸지 않음. 서버 news_names(188)와 같은 목록 */
const XL_WORD=new Set(['주연','지수','지표','점수','조연','태양','감독','하늘','사랑','우주','바다','소유','보아','가인','신인','대상','수상','배우','가수','작가','은하','한결','나라','다정','하나','진심','미소','기적','이유','영웅','공유','나나','별','비','주인공','악역','서브','승리','우승','최고','기대','희망','행복','소원','진실','눈물']);
function xlNames(){const s=new Set();for(const k in IMG){if(k.startsWith('p:')&&IMG[k]){const n=k.slice(2).replace(/\s*\(.*\)$/,'').trim();if(n.length>=2&&n.length<=24)s.add(n)}}if(typeof AMF==='object')for(const k in AMF){const n=String(k).replace(/\s*\(.*\)$/,'').trim();if(n.length>=2&&n.length<=24)s.add(n)}for(const w of XL_WORD)s.delete(w);return [...s]}
function xlRe(){const ns=xlNames();if(ns.length===XL.n&&XL.re)return XL.re;XL.n=ns.length;const esc2=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const nm=ns.sort((a,b)=>b.length-a.length).map(esc2).join('|');XL.re=new RegExp(`《([^《》\\n]{1,60})》${nm?`|(^|[^가-힣A-Za-z])(${nm})(?=$|[^가-힣A-Za-z]|[은는이가을를의와과도로에께]|에게|께서|처럼|보다|까지|부터)`:''}`,'g');return XL.re}
function xlRun(root){const re=xlRe();const w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT,{acceptNode:t=>{if(XL.done.has(t)||!t.nodeValue||t.nodeValue.length<2)return NodeFilter.FILTER_REJECT;const p=t.parentElement;if(!p||p.closest(XL_SKIP))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}});
 const list=[];while(w.nextNode())list.push(w.currentNode);
 for(const t of list){XL.done.add(t);const s=t.nodeValue;re.lastIndex=0;if(!re.test(s))continue;re.lastIndex=0;const f=document.createDocumentFragment();let last=0,m;
  while((m=re.exec(s))){if(m[1]){f.append(s.slice(last,m.index));const a=document.createElement('a');a.className='xl xl-w';a.href='#';a.dataset.act='xl-w';a.dataset.t=m[1];a.textContent=m[0];f.append(a);last=m.index+m[0].length}
   else if(m[3]&&!(PAGE&&PAGE.kind==='a'&&location.hash.startsWith('#a/')&&String(PAGE.name||'').replace(/\s*\(.*\)$/,'')===m[3])){const st=m.index+m[2].length;f.append(s.slice(last,st));const a=document.createElement('a');a.className='xl xl-a';a.href='#a/'+encodeURIComponent(m[3]);a.textContent=m[3];a.title=m[3]+' 배우 페이지';f.append(a);last=st+m[3].length}}
  if(!last)continue;f.append(s.slice(last));const p=t.parentNode;if(p)p.replaceChild(f,t)}}
function xlSoon(){clearTimeout(XL.t);XL.t=setTimeout(()=>{if(XL.busy)return;XL.busy=true;try{XL.obs&&XL.obs.disconnect();xlRun(document.querySelector('#app')||document.body)}catch(e){}finally{XL.busy=false;XL.obs&&XL.obs.observe(document.body,{childList:true,subtree:true,characterData:false})}},450)}
XL.obs=new MutationObserver(xlSoon);XL.obs.observe(document.body,{childList:true,subtree:true});xlSoon();
document.addEventListener('click',async e=>{const a=e.target.closest('a.xl-w[data-act="xl-w"]');if(!a)return;e.preventDefault();const t=a.dataset.t||'';const nt=x=>String(x||'').replace(/\s+/g,'').toLowerCase();
 try{track&&track('xl_work',{m:{t}})}catch(x){}
 try{const r=await rpc('work_search',{q:t});const tp=(r&&r.topics||[]).find(x=>nt(x.title)===nt(t));if(tp){hashGo(tp.id);return}
  const w=(r&&r.works||[]).find(x=>nt(x.title)===nt(t))||((r&&r.works||[])[0]&&+(r.works[0].sc)>=.8?r.works[0]:null);
  if(w&&w.key&&typeof openWork==='function'){const[m,id]=w.key.split(':');openWork(m,+id);return}
  if(typeof toast==='function')toast(`《${t}》 작품 정보를 아직 찾지 못했어요`)}catch(x){}});
/* 12/6: 외국 배우 페이지는 원어 이름이 먼저(영어명, 그 아래 한글명). 원어 이름을 아직 안 불러왔으면 먼저 불러옴 */
(function(){const f=renderActor;renderActor=async function(){const n=PAGE&&PAGE.kind==='a'&&PAGE.name;if(n&&/[가-힣]/.test(n)&&!(n in ORIG)&&!NM[n]){try{await loadOrig([n])}catch(e){}}return f.apply(this,arguments)}})();
/* 12/6: 배우 페이지 "물망 중" 숫자를 누르면 그 배우가 후보로 올라 있는 배역 투표 칸(#dream, 투표 중 탭)으로 */
/* 12/6 David: "물망 중"도 1위 배역, 시트 언급처럼 같은 화면 시트로 목록(아래로 내려갔다 올라오지 않게). 항목을 누르면 그 판으로 */
document.addEventListener('click',e=>{const b=e.target.closest('.pg.actor .as-go[data-go="races"]');if(!b)return;e.preventDefault();
 const nm=dnS(PAGE&&PAGE.name||''),L=((PAGE&&PAGE.open)||[]).slice().sort((x,y)=>(x.rank||99)-(y.rank||99));
 const left=r=>{const t=r.closes_at?(new Date(r.closes_at)-Date.now())/864e5:null;return t==null?'':uncLong(r.closes_at)?', 발표 전까지':t<1?', 오늘 마감':`, 마감 ${Math.ceil(t)}일 남음`};
 dSheet(`${nm}, 팬 투표 후보 ${L.length}곳`,L.map(r=>`<a class="aw-it ld-it" href="#${esc(r.topic_id)}"><span class="aw-tx"><b>《${esc(r.title)}》</b><small>${esc(r.ch)} 역${r.rank?`, 지금 ${r.rank}위`:''}${r.few?(r.votes?`, ${fmt(r.votes)}표`:''):r.total&&r.votes?`, ${Math.round(r.votes/r.total*100)}%`:''}${left(r)}</small></span><i aria-hidden="true">›</i></a>`).join('')+'<p class="aw-src">팬들이 상상으로 하는 가상 캐스팅이에요. 실제 출연이나 섭외 소식이 아니에요.</p>')});
/* 12/6: "1위 배역", "시트 언급" 숫자도 누르면 같은 화면 시트로 목록, 항목을 누르면 그 판으로 */
document.addEventListener('click',async e=>{const b=e.target.closest('.pg.actor .as-go[data-go="lead"],.pg.actor .as-go[data-go="sheets"]');if(!b)return;e.preventDefault();
 const nm=dnS(PAGE&&PAGE.name||'');
 const row=(id,t,sub)=>`<a class="aw-it ld-it" href="#${esc(id)}"><span class="aw-tx"><b>《${esc(t)}》</b><small>${esc(sub)}</small></span><i aria-hidden="true">›</i></a>`;
 if(b.dataset.go==='lead'){const L=((PAGE&&PAGE.open)||[]).filter(r=>r.rank===1&&r.votes>0);
  dSheet(`${nm} 1위 배역 ${L.length}`,L.map(r=>row(r.topic_id,r.title,`${r.ch} 역, 지금 1위${r.total?`, ${Math.round(r.votes/r.total*100)}%`:''}`)).join('')+'<p class="aw-src">투표 중인 판에서 지금 1위인 배역이에요.</p>');return}
 dSheet(`${nm} 시트 언급`,'<p class="aw-none">불러오는 중이에요</p>');
 try{const L=await rpc('person_sheet_topics',{pid:PAGE.pid})||[];dSheet(`${nm} 시트 언급 ${L.reduce((s,x)=>s+x.n,0)}`,(L.length?L.map(x=>row(x.topic_id,x.title,`캐스팅 시트 ${x.n}장에 이름이 올랐어요`)).join(''):'<p class="aw-none">아직 없어요</p>')+'<p class="aw-src">유저가 만든 캐스팅 시트에 이 배우를 넣은 판이에요. 누르면 그 판의 시트로</p>')}catch(x){dSheet(`${nm} 시트 언급`,`<p class="aw-none">${esc(errMsg(x))}</p>`)}});
