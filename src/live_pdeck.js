/* ================= 12/3 작품 탭 여러 포스터 전환 (시안 "작품 탭 여러 포스터") =================
   1) 마감 임박 큰 카드: 포스터 2~3장 덱. 차례가 오면 흰 빛줄기가 훑고 지나가며 다음 장이 드러남(0.6초), 아래 점이 몇 번째인지
   2) 모든 판 그리드: 화면에 보이는 카드 중 한 장씩 차례로 뒤집혀 다른 포스터로
   3) 한 화면에서 동시에 한 장만 움직임. 스크롤 중, 화면 숨김, 줄인 움직임 설정이면 멈춤
   4) 포스터가 한 장뿐이면 배경 사진 한 장(서버가 "b:"로 표시), 그것도 없으면 지금 그대로
   데이터: Edge Function tmdb의 pdeck(한국어, 영어 포스터 우선 최대 3장, tmdb_cache 30일) */
/* 12/7 David: 작품과 맞지 않아 보이는 포스터는 덱에서 뺌(TMDB 경로). 살인의 추억 삽화 포스터 */
const PD_SKIP=new Set(['/6dvdgnEqeDgp9HFdW2hpy7m5khT.jpg']);
const PD={k:{},ask:new Set(),busy:0,tick:0,lastScroll:0,rr:{big:0,g:0},t:0};
const PD_IMG=p=>p.startsWith('b:')?'https://image.tmdb.org/t/p/w780'+p.slice(2):'https://image.tmdb.org/t/p/w500'+p;
const pdRM=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function pdKey(t){const w=(typeof WORK!=='undefined'&&WORK&&WORK[t.id])||t.work;if(!w||!w.tmdb_id)return '';return (w.media==='movie'||w.media==='tv'?w.media:(w.kind==='영화'?'movie':'tv'))+':'+(+w.tmdb_id)}
function pdCardTopic(c){const id=decodeURIComponent((c.getAttribute('href')||'').slice(1));return (typeof TOPICS!=='undefined'&&TOPICS||[]).find(t=>t.id===id)}
function pdFetch(){clearTimeout(PD.t);PD.t=setTimeout(async()=>{const ks=[...PD.ask].slice(0,24);ks.forEach(k=>{PD.ask.delete(k);PD.k[k]=PD.k[k]||null});if(!ks.length)return;
 try{const r=await fetch(SB_URL+'/functions/v1/tmdb',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({pdeck:ks})});const d=r.ok?await r.json():{};ks.forEach(k=>PD.k[k]=Array.isArray(d[k])?d[k]:[])}catch(e){ks.forEach(k=>PD.k[k]=[])}
 pdScan();if(PD.ask.size)pdFetch()},200)}
/* 카드마다 덱 붙이기: 지금 포스터 + 다른 장(같은 경로는 빼고) */
function pdScan(){document.querySelectorAll(".c2w .c2c,.c2w .c2sh .bz[href^='#']").forEach(c=>{if(c.dataset.pdk)return;const t=pdCardTopic(c);if(!t){c.dataset.pdk='-';return}const k=pdKey(t);if(!k){c.dataset.pdk='-';return}
  if(!(k in PD.k)){PD.ask.add(k);pdFetch();return}const L=PD.k[k];if(!L)return;c.dataset.pdk=k;
  const ph=c.querySelector('.ph');if(!ph||!ph.style.backgroundImage)return;const cur=(/\/t\/p\/[a-z0-9]+(\/[^'")]+)/.exec(ph.style.backgroundImage)||[])[1]||'';
  const rest=L.filter(p=>p.replace(/^b:/,'')!==cur&&!PD_SKIP.has(p.replace(/^b:/,'')));if(!rest.length)return;
  c._pd=[ph.style.backgroundImage.replace(/^url\(["']?|["']?\)$/g,''),...rest.map(PD_IMG)];c._pi=0;c.classList.add('pd-on');
  if(c.classList.contains('big')&&c.closest('.c2hot')){const cap=c.querySelector('.cap');if(cap&&!cap.querySelector('.pd-dots'))cap.insertAdjacentHTML('beforeend',`<span class="pd-dots" aria-hidden="true">${c._pd.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</span>`)}})}
function pdVisible(c){const r=c.getBoundingClientRect(),H=innerHeight,W=innerWidth;return r.top>=-r.height*.2&&r.bottom<=H+r.height*.2&&r.left>=-4&&r.right<=W+4&&r.width>0}
function pdNext(c){const n=c._pd.length;c._pi=(c._pi+1)%n;const u=c._pd[c._pi];const pre=new Image();pre.src=u;return {u,pre}}
function pdDots(c){c.querySelectorAll('.pd-dots i').forEach((d,i)=>d.classList.toggle('on',i===c._pi))}
/* 덱: 빛줄기가 훑고 지나가며 다음 장 */
function pdSweep(c){const ph=c.querySelector('.ph');if(!ph)return;const {u,pre}=pdNext(c);c._busy=1;
 const go=()=>{const nx=document.createElement('span');nx.className='pd-nx';nx.style.backgroundImage=`url('${u}')`;const sw=document.createElement('span');sw.className='pd-sw';ph.append(nx,sw);
  requestAnimationFrame(()=>{nx.classList.add('in');sw.classList.add('in')});
  setTimeout(()=>{ph.style.backgroundImage=`url('${u}')`;delete ph.dataset.pk;nx.remove();sw.remove();pdDots(c);c._busy=0},680)};
 if(pre.complete)go();else{pre.onload=go;pre.onerror=()=>{c._busy=0}}}
/* 그리드: 한 장 뒤집기 */
function pdFlip(c){const ph=c.querySelector('.ph');if(!ph)return;const {u,pre}=pdNext(c);c._busy=1;
 const go=()=>{ph.classList.add('pd-flip');setTimeout(()=>{ph.style.backgroundImage=`url('${u}')`;delete ph.dataset.pk;ph.classList.remove('pd-flip');ph.classList.add('pd-flop');setTimeout(()=>{ph.classList.remove('pd-flop');c._busy=0},280)},260)};
 if(pre.complete)go();else{pre.onload=go;pre.onerror=()=>{c._busy=0}}}
/* 12/7 David: 여러 장이 있는 포스터는 카드마다 제 주기(5~12초, 처음 시작도 제각각)로 넘어감. 한 번에 최대 2장까지 동시에.
   스스로 흐르는 줄(data-drift)의 스크롤은 사람 스크롤로 치지 않음 */
addEventListener('scroll',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.drift)return;PD.lastScroll=Date.now()},{passive:true,capture:true});
const PD_SEL='.c2w .c2c.pd-on,.c2w .c2sh .bz.pd-on';
setInterval(()=>{if(!document.querySelector('.c2w'))return;pdScan();
 if(document.hidden||pdRM()||Date.now()-PD.lastScroll<900)return;const now=Date.now();let run=[...document.querySelectorAll(PD_SEL)].filter(c=>c._busy).length;
 [...document.querySelectorAll(PD_SEL)].filter(pdVisible).forEach(c=>{if(!c._due){c._due=now+1500+Math.random()*7000;c._per=5000+Math.random()*7000;return}
  if(c._busy||now<c._due||run>=2)return;run++;c._due=now+c._per;if(c.classList.contains('big')&&c.closest('.c2hot'))pdSweep(c);else pdFlip(c)})},400);
