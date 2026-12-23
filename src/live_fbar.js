/* @load 20261223-0130 검색칸은 어디서나 같은 자리, 같은 부품(12/22 David: "어떤 검색이든 검색창 위치는 동일하게") */
/* 돋보기는 오른쪽 아래(탭바 돋보기와 같은 자리, 탭바가 없는 창은 fbMag), 누르면 입력칸이 화면 맨 아래에(자판이 있으면 바로 위) 열리고 결과는 그 위.
   고르기 위한 검색은 fbOpen 하나로: fbOpen({t:제목, ph:입력칸 안내, hint:처음 글(html), run:async q=>결과 html, pick:카드 요소=>{}})
   결과 카드에는 data-fb를 붙임. 누르면 창이 닫힘. pick이 없으면 카드의 data-act가 원래 처리대로 실행됨
   fbFind(q,'a')는 배우를 이름, 배역, 작품으로, fbFind(q,'t')는 열린 투표 판을 제목, 배역, 배우로 찾아 [{id,n,img,sub}]를 돌려줌 */
const FBR={o:null,n:0,t:0,h:0};
const fbIc=x=>arcIc(x?ARC_P.x:ARC_P.find,x?18:22);
function fbBar(o){return `<form class="fb-bar" id="${o.f}" role="search"><button type="button" class="fb-l" data-act="${o.back}" aria-label="${o.bl||'이전으로'}">${arcIc('<path d="M15 5l-7 7 7 7"/>',20)}</button><input id="${o.id}" type="search" enterkeyhint="search" autocomplete="off" maxlength="40" placeholder="${esc(o.ph)}" aria-label="${esc(o.lab||o.ph)}" value="${esc(o.q||'')}"><button type="button" class="fb-m" data-act="fb-m" aria-label="${o.q?'검색어 지우기':'찾기'}">${fbIc(!!o.q)}</button></form>`}
const fbMag=(act,lab,data='')=>`<button type="button" class="fb-mag" data-act="${act}" ${data} aria-label="${esc(lab)}">${fbIc()}</button>`;
function fbBtn(i){const b=i&&i.form&&i.form.querySelector('.fb-m');if(!b)return;const x=!!i.value;if(b.dataset.x===String(x))return;b.dataset.x=x;b.setAttribute('aria-label',x?'검색어 지우기':'찾기');b.innerHTML=fbIc(x)}
/* ---------- 고르기 창 ---------- */
function fbClose(){const e=document.getElementById('fbSh');FBR.o=null;FBR.n++;clearTimeout(FBR.t);if(e)e.remove()}
function fbHint(){const o=FBR.o,b=document.getElementById('fbR');if(o&&b)b.innerHTML=o.hint||''}
function fbOpen(o){fbClose();FBR.o=o;
 document.body.insertAdjacentHTML('beforeend',`<section id="fbSh" role="dialog" aria-modal="true" aria-label="${esc(o.t)}"><h2>${esc(o.t)}</h2><div class="fb-r" id="fbR" aria-live="polite"></div>${fbBar({f:'fbF',id:'fbQ',ph:o.ph,back:'fb-x'})}</section>`);
 fbHint();document.getElementById('fbQ').focus({preventScroll:true});try{track('fb_open',{m:{k:o.k||''}})}catch(e){}}
async function fbRun(q){q=String(q||'').trim();const o=FBR.o,b=()=>document.getElementById('fbR');clearTimeout(FBR.t);if(!o||!b()||(q&&q===o.q))return;/* 같은 말이 다시 오면(자동 찾기 뒤 엔터) 받던 결과를 버리지 않음 */const n=++FBR.n;if(!q){o.q='';fbHint();return}o.q=q;
 b().innerHTML=`<div class="fb-g">${'<span class="fb-c sk"><span class="ph"></span></span>'.repeat(6)}</div>`;b().scrollTop=0;let h=null;try{h=await o.run(q)}catch(e){}
 if(n!==FBR.n||!b())return;if(h===null)o.q='';b().innerHTML=h===null?'<p class="fb-e">지금은 찾지 못했어요. 잠시 후 다시 적어 주세요</p>':h||`<p class="fb-e">'${esc(q)}'${jj(q,'을','를').slice(q.length)} 찾지 못했어요. 다른 이름으로도 찾아 보세요</p>`}
/* ---------- 찾기와 카드 ---------- */
const fbN=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
async function fbFind(q,k){
 if(k==='a'){const [d,s]=await Promise.all([rpc('arc_find',{q}).catch(()=>null),rpc('people_suggest',{q,lim:6}).catch(()=>null)]);if(!d&&!s)throw 0;const M=new Map(),P=(d&&d.people)||[],R=(d&&d.roles)||[],n=fbN(q);
  const put=(id,x)=>{if(id&&!M.has(+id))M.set(+id,{id:+id,...x})};
  const hit=x=>fbN(x.n+' '+dispName(x.n)).includes(n);P.filter(hit).forEach(x=>put(x.id,{n:x.n,p:x.p,sub:''}));
  R.forEach(r=>{if(r.op&&r.o)put(r.op,{n:r.o,p:r.img,sub:`《${r.t}》 ${chS(r.ch)}`})});
  P.filter(x=>x.cast).forEach(x=>put(x.id,{n:x.n,p:x.p,sub:'이 작품 출연'}));(s||[]).forEach(x=>put(x.id,{n:x.name,p:'',sub:x.hint?`《${x.hint}》`:''}));P.forEach(x=>put(x.id,{n:x.n,p:x.p,sub:''}));
  const L=[...M.values()].slice(0,18),need=L.filter(x=>!arcFace(x.n,x.p)).map(x=>x.n);if(need.length)try{await loadNames(need)}catch(e){}
  return L.map(x=>({id:x.id,n:x.n,img:arcFace(x.n,x.p),sub:x.sub}))}
 const [m,d]=await Promise.all([rpc('find_more',{q}).catch(()=>null),rpc('arc_find',{q}).catch(()=>null)]);if(!m&&!d)throw 0;
 const M=new Map(),O=fsHot(),n=fbN(q),put=(id,sub)=>{const t=O.find(x=>x.id===id);if(t&&!M.has(id))M.set(id,{id,n:t.title,img:arcPo(fsPo(t)),sub:sub||(typeof verLabel==='function'&&verLabel(t.cat))||''})};
 O.filter(t=>fbN(t.title).includes(n)).forEach(t=>put(t.id));((m&&m.vote)||[]).forEach(x=>put(x.tid,x.rid?`${chS(x.ch||'')} 역${x.c?', '+dnS(x.c):''}`:''));
 ((d&&d.roles)||[]).forEach(r=>O.filter(t=>t.title===r.t).forEach(t=>put(t.id,`${chS(r.ch)} 역, ${dnS(r.o||'')}`)));return [...M.values()].slice(0,18)}
/* at: 카드에 붙일 속성 글. po: 1 포스터 카드, 2 이름을 그대로 쓰는 사진 카드(배역) */
const fbCard=(x,at,po)=>`<button type="button" class="fb-c${po===1?' po':''}" data-fb ${at}><span class="ph"${arcBg(x.img)}>${x.img?'':`<i>${esc(po?x.n:dnS(x.n))}</i>`}</span><b>${esc(po?x.n:dnS(x.n))}</b><small>${esc(x.sub||'')}</small></button>`;
const fbGrid=(L,f)=>L.length?`<div class="fb-g">${L.map(f).join('')}</div>`:'';
/* ---------- 누르기와 적기 ---------- */
/* window에서 먼저 받음: 고르는 화면마다 자기 처리에서 전파를 멈춰 창이 안 닫히는 일이 없게 */
window.addEventListener('click',e=>{
 const m=e.target.closest('[data-act="fb-m"]');if(m){e.preventDefault();e.stopPropagation();const i=m.form.querySelector('input');if(i.value){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))}i.focus({preventScroll:true});return}
 if(e.target.closest('[data-act="fb-x"]')){e.preventDefault();e.stopPropagation();fbClose();return}
 const c=e.target.closest('#fbSh [data-fb]');if(!c)return;const o=FBR.o;try{track('fb_pick',{m:{k:(o&&o.k)||''}})}catch(x){}
 if(o&&o.pick){e.preventDefault();e.stopPropagation();fbClose();o.pick(c);return}setTimeout(fbClose,0)},true);
document.addEventListener('submit',e=>{if(e.target.id!=='fbF')return;e.preventDefault();const i=document.getElementById('fbQ');i.blur();fbRun(i.value)});
document.addEventListener('input',e=>{if(!e.target.closest('.fb-bar'))return;fbBtn(e.target);if(e.target.id!=='fbQ')return;clearTimeout(FBR.t);const v=e.target.value.trim();if(!v){fbRun('');return}
 if(v.length===1&&!/[가-힣a-z0-9]/i.test(v))return;FBR.t=setTimeout(()=>fbRun(v),v.length>1?400:700)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('fbSh')){e.stopPropagation();fbClose()}},true);
/* 자판이 올라오면 창을 자판 위 남은 자리에 맞춤(영입 시장 flKb와 같은 방식). 찾기 화면(#arc)과 고르기 창에 함께 */
function fbKb(){const v=window.visualViewport,a=document.activeElement,i=a&&a.closest&&a.closest('.fb-bar');if(!v)return;if(!i)FBR.h=Math.max(innerHeight,v.height);
 const up=!!i&&v.height<FBR.h-120;for(const id of ['arc','fbSh']){const e=document.getElementById(id);if(!e)continue;const on=up&&e.contains(i);if(!on&&!e.classList.contains('fb-kb'))continue;e.classList.toggle('fb-kb',on);e.style.top=on?v.offsetTop+'px':'';e.style.height=on?v.height+'px':'';e.style.bottom=on?'auto':''}}
try{visualViewport.addEventListener('resize',fbKb);visualViewport.addEventListener('scroll',fbKb)}catch(e){}
document.addEventListener('focusin',e=>{if(e.target.closest('.fb-bar')){FBR.h=Math.max(FBR.h,innerHeight);fbKb()}});
document.addEventListener('focusout',e=>{if(e.target.closest('.fb-bar'))setTimeout(fbKb,60)});
/* 기기 뒤로는 고르기 창만 닫고, 화면이 바뀌면 창도 닫음 */
addEventListener('popstate',e=>{if(e.state&&e.state.cvb&&document.getElementById('fbSh')){FBR.pop=Date.now();fbClose()}},true);
addEventListener('hashchange',()=>{if(document.getElementById('fbSh'))fbClose()});
{const f=ui2Back;ui2Back=function(){if(Date.now()-(FBR.pop||0)<300)return true;return f.apply(this,arguments)}}
/* ---------- 배우를 적던 칸(후보 올리기 등): 누르면 고르기 창이 열리고, 고른 배우가 칸에 들어감 ---------- */
document.addEventListener('focusin',e=>{const inp=e.target;if(!inp.matches||!(inp.matches('[data-psg]')||/^ad\d+$/.test(inp.id)))return;inp.blur();
 if(inp.id==='aheQ'&&inp.value){inp.value='';delete inp.dataset.pid;inp.dispatchEvent(new Event('input',{bubbles:true}));clearTimeout(PSG.t)}/* 목록을 거르는 칸은 다시 누르면 전체로 */
 fbOpen({k:'cand',t:'배우 고르기',ph:'배우, 배역, 작품 이름',hint:'<p class="fb-e">배우 이름이 생각나지 않으면 맡았던 배역이나 작품으로 찾아 보세요</p>',
  run:async q=>fbGrid(await fbFind(q,'a'),x=>fbCard(x,`data-pid="${x.id}" data-n="${esc(x.n)}"`)),
  pick:c=>{const i=inp.isConnected?inp:document.getElementById(inp.id);if(!i)return;i.value=c.dataset.n;i.dataset.pid=c.dataset.pid;i.dataset.pnm=c.dataset.n;clearTimeout(PSG.t);PSG.seq++;const b=i.parentElement.querySelector('.psg');if(b)b.hidden=true;if(i.id==='aheQ'){i.dispatchEvent(new Event('input',{bubbles:true}));clearTimeout(PSG.t)}
   /* 다음 할 일로 초점: 한 줄 이유 옆 올리기 버튼 */const nx=i.id==='dlNew'?document.querySelector('#hcAddSheet .hca-go'):document.querySelector(`[data-act="add"][data-rid="${i.id.slice(2)}"]`);if(nx)nx.focus({preventScroll:true})}})});
