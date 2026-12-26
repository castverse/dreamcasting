/* @load 20261222-1520 사진이 커지며 이어지는 전환과 첫 화면 자동 넘김 끔(12/22 David 승인). live_zoom.css와 함께
   누른 사진을 그대로 복사해 화면 위에 띄우고, 아래에서 다음 화면이 열리는 동안 그 화면의 큰 사진 자리까지 0.5초에 커짐. 화면 이동은 기다리지 않음(누르는 즉시 평소처럼 이동).
   자리: 배우 사진 → 배우 페이지 큰 사진, 배역 → 배역 페이지 큰 사진, 작품 포스터 → 작품 화면 포스터, 캐스팅 첫 화면 포스터 → 배역 투표의 그 판 링.
   늦게 열려 자리가 1.6초 안에 안 나오면 그냥 사라짐. 움직임 줄이기 설정이면 쓰지 않음. 되돌리기 ZM_ON=false, 자동 넘김 되돌리기 C4_AUTO=true */
const ZM_ON=true,C4_AUTO=false;
const ZM={n:0};
/* 배우와 배역 페이지의 큰 사진 자리는 미리 알 수 있어(live_ap2.css .ap2-hero, live_arc.css .arc-hero) 페이지를 받는 동안 먼저 커짐 */
function zmPre(k){const w=Math.min(innerWidth,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--appw'))||393),l=(innerWidth-w)/2;return k==='a'?{left:l,top:0,width:w,height:innerHeight*(innerHeight<=720?.56:.64)}:k==='r'?{left:l,top:0,width:w,height:innerHeight*.62}:null}
/* 큰 사진이 놓일 자리. 아직 없으면 null */
const ZM_TO={a:()=>document.querySelector('.ap2 .ap2-st.big'),r:()=>document.querySelector('#arc .arc-hero'),w:()=>document.querySelector('#wkModal.on #wkBox .wk-p'),t:()=>document.querySelector(typeof TDROW_ON!=='undefined'&&!TDROW_ON?'#hcArc':'#tdRow .td.cur .po')/* 12/26: 판 줄을 뺀 뒤로는 후보 사진 칸으로 커짐 */};
function zmSrc(el){let b=null,m=0;[el,...el.querySelectorAll('*')].forEach(x=>{const cs=getComputedStyle(x),u=x.tagName==='IMG'?x.currentSrc||x.src:(x.style&&x.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)||[])[1];if(!u)return;const r=x.getBoundingClientRect(),s=r.width*r.height;if(s>m&&r.width>=70){m=s;b={u,r,x,rad:cs.borderRadius,pos:x.tagName==='IMG'?cs.objectPosition:'50% 20%'}}});return b}
function zmWait(k){return k==='a'?/^#a\//.test(location.hash)&&/여는 중/.test((document.querySelector('#page')||{}).textContent||''):/^#role\//.test(location.hash)&&!document.querySelector('#arc .arc-e:not(.ld)')}
function zmGo(kind,el,s0){if(!ZM_ON||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const s=s0||zmSrc(el);if(!s)return;const to=ZM_TO[kind],old=to();
 document.querySelectorAll('.zm').forEach(x=>x.remove());const id=++ZM.n,z=document.createElement('div');z.className='zm';z.setAttribute('aria-hidden','true');
 const put=(r,rad)=>{z.style.left=r.left+'px';z.style.top=r.top+'px';z.style.width=r.width+'px';z.style.height=r.height+'px';z.style.borderRadius=rad};
 z.style.backgroundImage=`url("${s.u.replace(/"/g,'%22')}")`;z.style.backgroundPosition=s.pos;put(s.r,s.rad);document.body.appendChild(z);
 const t0=performance.now(),pre=zmPre(kind);let g0=0;const off=()=>{if(z.dataset.off)return;z.dataset.off='1';z.classList.add('off');setTimeout(()=>z.remove(),260)},
  grow=(r,rad)=>{g0=g0||performance.now();z.classList.add('go');put(r,rad)};
 if(pre){void z.offsetWidth;grow(pre,'0px')}
 (function wait(){if(id!==ZM.n||!z.isConnected)return;const e=to();if(kind==='t'&&e){const w=e.closest('#tdRow');if(w){w.style.scrollBehavior='auto';hcTodoFocus();w.style.scrollBehavior=''}}/* 판 줄이 그 판으로 다 밀린 자리로 보냄. 밀리기 전 자리를 재면 화면 밖으로 날아갔음 */const r=e&&(e!==old||kind==='t')&&e.isConnected?e.getBoundingClientRect():null,now=performance.now();
  if(r&&r.width>20&&r.height>20){if(!pre){void z.offsetWidth;grow(r,getComputedStyle(e).borderRadius)}setTimeout(off,Math.max(0,520-(now-g0)));return}
  /* 12/22: 먼저 커진 사진은 느린 연결에서 페이지를 받는 동안 그대로 두고(빈 화면이 끼지 않게), 다른 곳으로 옮겼거나 못 받았다는 안내가 나오면 바로 거둠 */
  if(now-t0>(pre?9000:1600)||pre&&now-t0>700&&!zmWait(kind)){off();return}requestAnimationFrame(wait)})()}
/* 이동을 막는 처리기(첫 리포트 전 잠금 등)가 먼저 돌도록 다음 순간에, 실제로 이동했을 때만 */
document.addEventListener('click',e=>{if(!ZM_ON||e.button||e.metaKey||e.ctrlKey||e.shiftKey||document.body.classList.contains('op-lock'))return;const q=s=>e.target.closest(s);let k='',el=null;
 if(el=q('[data-act="arc-w"],[data-act="wk-open"]'))k='w';else if(el=q('a[href^="#a/"]')){k='a';if(el.classList.contains('hc-fan'))el=document.querySelector('#hcArc .card.ld2-s,#hcArc .card.on')||el}
 else if(el=q('a[href^="#role/"]'))k='r';
 if(k&&el)zmGo(k,el)},true);
/* 캐스팅 첫 화면은 누르는 순간 스스로 닫히므로 손을 대는 때 포스터 자리를 적어 두고, 닫힌 것을 본 뒤 이어감 */
document.addEventListener('pointerdown',e=>{const p=e.target.closest&&e.target.closest('#rtRoot')&&document.querySelector('#rtRoot .c4-hero.k0 .c4-po');ZM.t=p?zmSrc(p):null},{capture:true,passive:true});
window.addEventListener('click',()=>{const s=ZM.t;ZM.t=null;if(s)setTimeout(()=>{if(!document.body.classList.contains('rt-on')&&curView()==='deck')zmGo('t',null,s)},0)},true);
/* 캐스팅 첫 화면: 10초 자동 넘김 없이 위 칸을 누르거나 옆으로 밀 때만 넘어감 */
if(!C4_AUTO&&typeof c4Show==='function'){const f=c4Show;c4Show=function(){const r=f.apply(this,arguments);C4.run=false;try{c4Bar()}catch(e){}return r}}
