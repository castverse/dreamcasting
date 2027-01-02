/* @load 20261229-0700 누르면 그 페이지로(12/29 David: "작품, 배우, 배역 등을 클릭하면 최대한 해당 페이지로 연결되도록").
   사진과 이름이 있는데 눌러도 아무 일이 없던 자리를 한곳에서 잇는다. 화면을 그린 뒤 자리마다 data-lk만 붙이고, 이동은 아래 클릭 하나가 맡음.
   배우는 배우 페이지, 작품은 작품 페이지. 배역만의 화면은 없으므로 투표가 열린 배역은 그 투표로, 아니면 작품 페이지로.
   투표나 예측을 고르는 사진에는 붙이지 않음(누르면 고르는 뜻이라 섞이지 않게). 규칙은 docs/rules/2026-12-29-links.md. 끄기 PGL_ON=false */
var PGL_ON=true;
/* 배역 지도 대표 배역의 작품(RTREP, 제목 검색으로는 다른 편이 먼저 나오는 것이 있어 번호로) */
const PGL_RT={WLMG:'tv:96102',WLMA:'movie:640',WLPG:'movie:1771',WLPA:'movie:361743',WDMG:'tv:76662',WDMA:'tv:96162',WDPG:'movie:396535',WDPA:'tv:93405',CLMG:'movie:1726',CLMA:'tv:19885',CLPG:'movie:280',CLPA:'tv:42573',CDMG:'movie:155',CDMA:'movie:670',CDPG:'movie:51608',CDPA:'movie:6977'};
const pglA=(n,id)=>n?{h:'a/'+n+(id?'~'+id:''),l:dnS(n)+' 배우 페이지'}:null;
const pglW=(k,t)=>/^(tv|movie):\d+$/.test(k||'')?{w:k,l:`${t||'작품'} 작품 페이지`}:k?{h:k,l:`${t||'작품'} 작품 페이지`}:null;
/* 자리에 표시. o.k가 있으면 키보드로도 갈 수 있는 이름, 없으면 사진(마우스와 손가락만) */
function pglSet(e,o,k){if(!e||!o)return;const v=o.w?'w:'+o.w:'h:'+o.h;if(e.dataset.lk===v)return;e.dataset.lk=v;if(k){e.setAttribute('role','link');e.tabIndex=0;e.setAttribute('aria-label',o.l)}else e.title=o.l}
function pglGo(v){try{track('lk_go',{m:{v}})}catch(e){}if(v[0]==='w'){const [m,i]=v.slice(2).split(':');openWork(m,+i);return}if(typeof dtFav==='function'&&DT.on)DT.fav=false;rtOpenHash(v.slice(2))}
const PGL={
 fav(q){const x=F5.cur;if(!x)return;const o=x.k==='a'?pglA(x.label,x.ref):pglW(x.ref,x.label),d=f5S(x).d||{},M=d.mine||[];pglSet(q('.s8-p[data-p="0"]')[0]||q('.dt-fi')[0],o);pglSet(q('.s8-n1')[0]||q('.dt-on h1')[0],o,1);
  q('.s8-kp>span').forEach((e,i)=>{const m=M[i];if(m)pglSet(e,x.k==='a'?pglW(m.key,m.t):pglA(m.name,m.pid),1)})},
 ask(q){const r=curRole();if(r)pglOrig(q,r)},
 after(q){const a=DT.a;if(!a)return;pglOrig(q,a.r);const o=pglA(a.me);if(!a.keep)pglSet(q('[data-e="c0"]')[0],o);pglSet(q('.who')[0],o,1)},
 work(q){const t=dtWkData().t,w=tlWork(t),o=w&&pglW(w.m+':'+w.id,t.title);if(o){pglSet(q('.dt-wl')[0],o);pglSet(q('.dt-wt h1')[0],o,1)}},
 arc(q){const i=s8ArcI();if(i===2){const d=AM.m.get(s8AcId()),c=d&&d.n&&d.n[0];if(c){pglSet(q('.s8-a0')[0],pglA(c[1],c[0]));pglSet(q('.s8-n1.a')[0],pglA(c[1],c[0]),1)}}
  else if(i===3){const r=RTREP[RMAP.c],o=pglW(PGL_RT[RMAP.c],r&&r[0]);pglSet(q('.s8-rp')[0],o);pglSet(q('.s8-rp~.s8-fl .s8-s')[0],o,1)}
  else if(i===4&&ARC.mine){const x=shfList(ARC.mine).find(y=>y.k===SHF.k),R=x?x.r.filter(r=>r.n):[];if(R.length)q('.shd-o:last-of-type .shd-r b,.s8-br:not(:has(.s8-b)) b').forEach((e,j)=>{if(R[j]&&dnS(R[j].n)===e.textContent)pglSet(e,pglA(R[j].n),1)})}},
 act(q){q('.s8-k2').forEach(e=>{const b=e.closest('.s8-fl').querySelector('[data-tid]');if(b&&/《/.test(e.textContent))pglSet(e,{h:b.dataset.tid,l:e.textContent+' 투표 보기'},1)})}};
/* 원작 배우 사진과 이름. 사진이 없어 포스터가 나올 때는 작품으로 */
function pglOrig(q,r){const t=DT.a?DT.a.t:curTopic(),o=r.orig?pglA(r.orig,r.orig_pid):t&&{h:t.id,l:t.title+' 보기'};pglSet(q('[data-e="og"]')[0],o);pglSet(q('[data-e="on"] .s8-n3')[0],o,1)}
function pglRun(){const m=document.getElementById('dtM');if(!DT.on||!m||m.hidden||opLocked()||!PGL[DT.v])return;try{PGL[DT.v](s=>[...m.querySelectorAll(s)])}catch(e){console.warn('lk',e)}}
/* 휴대폰 내 최애: 사진 한 장마다 이름표(alt)가 있어 그 이름의 페이지로 */
function pglF5(){const el=f5El(),x=F5.cur,d=x&&f5S(x).d;if(!el||!d||opLocked())return;const M=new Map(),put=(n,o)=>{if(n&&o&&!M.has(dnS(n)))M.set(dnS(n),o)};
 put(x.label,x.k==='a'?pglA(x.label,x.ref):pglW(x.ref,x.label));(d.who||[]).forEach(n=>put(n,pglA(n)));
 [...(d.today||[]),...(d.roles||[]),...(d.mine||[]),...(d.others||[]).flat()].filter(Boolean).forEach(r=>{put(r.t,pglW(r.key,r.t));if(r.o)put(r.o,pglA(r.o,r.op));if(r.name)put(r.name,pglA(r.name,r.pid));(r.cands||[]).forEach(c=>put(c.name,pglA(c.name,c.id)));if(r.key)put(f5Ch(r),pglW(r.key,r.t))});
 el.querySelectorAll('.f5-s img[alt]').forEach(i=>{if(!i.closest('button'))pglSet(i,M.get(dnS(i.alt)))})}
/* 휴대폰 판 첫 화면: 포스터와 제목은 작품 페이지로 */
function pglTp(){const t=topic(),w=t&&tlWork(t),o=w&&pglW(w.m+':'+w.id,t.title);if(o&&!DT.on&&!opLocked())document.querySelectorAll('body.tp-root #topicView .th,body.tp-root #topicView .th h1').forEach(e=>pglSet(e,o,e.tagName==='H1'))}
/* 주소 #fav로 바로 들어와도 내 최애가 열림 */
function pglFav(n){if(location.hash!=='#fav')return;if(opLocked()||document.querySelector('#gate,#onb')||typeof f5Show!=='function'){if(n<40)setTimeout(pglFav,500,n+1);return}
 history.replaceState(history.state,'',location.pathname+location.search+'#cast');dispatchEvent(new HashChangeEvent('hashchange',{oldURL:location.href,newURL:location.href}));setTimeout(()=>f5Show('link'),350)}
if(PGL_ON){
 /* 데스크탑 고르기 창: 바깥을 누르거나 Esc로 닫음 */
 const fbOut=()=>document.documentElement.classList.contains('dt')&&document.getElementById('fbSh');
 addEventListener('click',e=>{const s=fbOut();if(!s||s.contains(e.target))return;e.preventDefault();e.stopImmediatePropagation();fbClose()},true);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&fbOut()){e.stopImmediatePropagation();fbClose()}},true);
 setTimeout(pglFav,900,0);addEventListener('hashchange',()=>setTimeout(pglFav,0,0));
 {const f=f5Paint;f5Paint=function(){const r=f.apply(this,arguments);try{pglF5()}catch(e){console.warn('lk',e)}return r}}
 {const f=rtTpPaint;rtTpPaint=function(){const r=f.apply(this,arguments);try{pglTp()}catch(e){console.warn('lk',e)}return r}}
 {const f=dtPaint;dtPaint=function(){const r=f.apply(this,arguments);pglRun();return r}}
 const hit=e=>{const c=e.target.closest&&e.target.closest('[data-lk],button,a,input,label,textarea,select');return c&&c.dataset.lk?c:null};
 document.addEventListener('click',e=>{const c=hit(e);if(!c||opLocked())return;e.preventDefault();pglGo(c.dataset.lk)});
 document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const c=hit(e);if(c&&c===e.target){e.preventDefault();pglGo(c.dataset.lk)}})}
