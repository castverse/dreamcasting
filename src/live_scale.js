/* @load off 화면 배율(12/22 David: 접속한 기기에 맞춰 빈 공간 없이). tools/build.py가 index.html 맨 앞에 직접 넣음(다른 스크립트보다 먼저 실행)
   휴대폰(폭 480 이하)은 그대로. 태블릿과 PC처럼 넓은 화면은 휴대폰 기준 화면(393x852)을 창에 꽉 차게 통째로 키움(최대 1.8배).
   - 손가락 기기(태블릿, 펼친 폴더블): viewport 폭을 줄여 브라우저가 스스로 키우게 함
   - PC: html에 zoom을 걸고, 크기와 위치를 재는 값(innerHeight, getBoundingClientRect, 마우스 좌표, scrollY)을 같은 배율로 나눠 돌려줌.
     그래서 다른 코드는 배율을 몰라도 됨. vh, vw는 build.py가 var(--vh,1vh)로 바꿔 두고 여기서 값을 넣음
   데스크탑 화면(live_desk.js)에서는 좁은 창이면 1보다 작아져 통째로 줄어듦
   끄기 ?scale=0(기기에 기억), 켜기 ?scale=1 */
(function(){
 const D=document.documentElement,W0=393,H0=852,MAX=1.8;
 try{const q=/[?&]scale=([01])/.exec(location.search);if(q)localStorage.setItem('dc_scale',q[1]);if(localStorage.getItem('dc_scale')==='0')return}catch(e){}
 const kOf=(w,h)=>w<=480?1:Math.round(Math.max(1,Math.min(MAX,w/W0,h/H0))*1000)/1000;
 const touch=window.matchMedia&&matchMedia('(hover:none) and (pointer:coarse)').matches;
 if(touch){const m=document.querySelector('meta[name=viewport]');if(!m)return;const c0=m.content;let last='';
  /* 태블릿: 원래 폭으로 되돌려 재지 않도록 화면(screen) 크기와 지금 보이는 비율로 계산 */
  const fit=()=>{const r=innerHeight/innerWidth,cur=+D.dataset.k||1,w=Math.round(innerWidth*cur),k=kOf(w,w*r);if(String(k)===last)return;last=String(k);D.dataset.k=k;
   m.content=k>1?c0.replace(/width=device-width/,'width='+Math.round(w/k)).replace(/,?\s*initial-scale=[\d.]+/,''):c0};
  const again=()=>{D.dataset.k=1;last='';m.content=c0;setTimeout(()=>{fit();W=phys()},250)};
  /* 화면 나눠 보기로 폭이 바뀌면 다시 맞춤. 실제 폭 = 문서 폭 x 지금 보이는 배율(손가락으로 확대한 동안은 화면보다 커지므로 무시) */
  const phys=()=>innerWidth*(window.visualViewport?visualViewport.scale:1);let W=0,rt=0;fit();setTimeout(()=>{W=phys()},400);
  addEventListener('orientationchange',again);
  addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{const w=phys();if(!W||w>Math.max(screen.width,screen.height)+4||Math.abs(w-W)<24)return;W=w;again()},200)});return}
 const get=(o,p)=>{let x=o;while(x){const d=Object.getOwnPropertyDescriptor(x,p);if(d)return d;x=Object.getPrototypeOf(x)}};
 const iw=get(window,'innerWidth'),ih=get(window,'innerHeight');if(!iw||!iw.get||!ih||!ih.get||!('zoom' in D.style))return;
 const RW=()=>iw.get.call(window),RH=()=>ih.get.call(window);let k=1,on=false,q=1,pq=1;/* q: 요소 크기와 위치, pq: 마우스 좌표와 스크롤. 배율만큼 커져 나오는 브라우저면 k, 아니면 1(옛 사파리는 q 1, pq k) */
 const div=(P,p,f)=>{const d=P&&Object.getOwnPropertyDescriptor(P,p);if(d&&d.get&&d.configurable)Object.defineProperty(P,p,{...d,get(){const v=d.get.call(this);return typeof v==='number'?v/f():v}})};
 function shim(){if(on)return;on=true;
  for(const p of ['innerWidth','innerHeight'])Object.defineProperty(window,p,{configurable:true,get(){return (p==='innerWidth'?RW():RH())/k},set(){}});
  const K=()=>k,Q=()=>q,PQ=()=>pq;
  if(window.VisualViewport)for(const p of ['width','height','offsetTop','offsetLeft','pageTop','pageLeft'])div(VisualViewport.prototype,p,K);
  const R=r=>q===1?r:new DOMRect(r.x/q,r.y/q,r.width/q,r.height/q);
  for(const P of [Element.prototype,Range.prototype]){const g=P.getBoundingClientRect,l=P.getClientRects;P.getBoundingClientRect=function(){return R(g.call(this))};P.getClientRects=function(){return q===1?l.call(this):Array.from(l.call(this),R)}}
  if(window.IntersectionObserverEntry){for(const p of ['boundingClientRect','intersectionRect','rootBounds']){const d=Object.getOwnPropertyDescriptor(IntersectionObserverEntry.prototype,p);d&&Object.defineProperty(IntersectionObserverEntry.prototype,p,{...d,get(){const r=d.get.call(this);return r&&R(r)}})}}
  for(const p of ['clientX','clientY','pageX','pageY','x','y','movementX','movementY'])div(MouseEvent.prototype,p,PQ);
  if(window.Touch)for(const p of ['clientX','clientY','pageX','pageY'])div(Touch.prototype,p,PQ);
  for(const n of ['elementFromPoint','elementsFromPoint']){const f=Document.prototype[n];Document.prototype[n]=function(x,y){return f.call(this,x*pq,y*pq)}}
  for(const p of ['scrollX','scrollY','pageXOffset','pageYOffset']){const d=get(window,p);d&&d.get&&Object.defineProperty(window,p,{configurable:true,get(){return d.get.call(window)/pq},set(){}})}
  for(const n of ['scrollTo','scroll','scrollBy']){const f=window[n];window[n]=function(a,b){if(a&&typeof a==='object'){const o={...a};if('top' in o)o.top*=pq;if('left' in o)o.left*=pq;return f.call(window,o)}return f.call(window,(+a||0)*pq,(+b||0)*pq)}}
  const dp=get(window,'devicePixelRatio');dp&&dp.get&&Object.defineProperty(window,'devicePixelRatio',{configurable:true,get(){return dp.get.call(window)*k},set(){}})}
 const rect=Element.prototype.getBoundingClientRect,hit=Document.prototype.elementFromPoint;
 /* 데스크탑 화면(live_desk.js, 창 폭 600, 높이 400 이상. 폭 750 아래는 가로로 긴 창만)은 폭 940, 높이 720 기준으로 그림. 창이 그보다 좁으면 통째로 줄임(12/28 David: 노트북의 좁은 창).
    전체를 덮는 화면(dt-cov: 입구, 첫 선택, 리포트)은 세로 화면이라 줄이지 않음 */
 let dt0=false;try{dt0=localStorage.getItem('dc_dt')==='0'&&!/[?&]dt=1/.test(location.search)||/[?&]dt=0/.test(location.search)}catch(e){}
 /* 좁은 창(12/31 David: "너무 작거나 하면 레이아웃이 엉망"): 데스크탑 화면을 .8배보다 더 줄여야 하는 세로 창은 휴대폰 배치를 창 폭에 꽉 차게(html[data-nw], 폭은 --nw).
    크면 키우고(420x760 기준), 휴대폰 화면(360x640)보다 작으면 겹치기 전에 .8배까지 줄임 */
 const nw=(w,h)=>!dt0&&w<750&&(w<600||h<400||w/h<.9),kNW=(w,h)=>{const a=Math.min(MAX,w/420,h/760),b=a>=1?a:Math.max(.8,Math.min(1,w/360,h/640));return b>.97&&b<1.03?1:Math.round(b*1000)/1000};
 const kPC=(w,h)=>{if(nw(w,h))return kNW(w,h);const a=kOf(w,h);if(dt0||w<600||h<400||D.classList.contains('dt-cov'))return a;const b=Math.min(a,w/940,h/720);return b>.94&&b<1?1:Math.round(b*1000)/1000};
 function fit(){const n=kPC(RW(),RH());if(nw(RW(),RH())){D.dataset.nw=1;D.style.setProperty('--nw',Math.round(Math.min(RW()/n,Math.max(360,RH()/n*.9)))+'px')}else if(D.dataset.nw){delete D.dataset.nw;D.style.removeProperty('--nw')}if(n!==k||(on&&n!==1)){k=n;if(k!==1){shim();D.style.zoom=k}else D.style.zoom='';D.dataset.k=k;
   if(on){const t=document.createElement('div');t.style.cssText='position:fixed;left:100px;top:100px;width:100px;height:100px;z-index:2147483647';D.appendChild(t);q=Math.abs(rect.call(t).width-100*k)<1?k:1;/* 배율이 1.06보다 작아도 가려지게 왼쪽 끝(101)으로 잼 */pq=hit.call(document,190*k,190*k)===t&&hit.call(document,101,190)!==t?k:hit.call(document,150,190)===t?1:k;t.remove()}}
  if(on){const s=D.style,h=RH()/k/100,w=RW()/k/100;for(const u of ['','d','s','l']){s.setProperty('--'+u+'vh',h+'px');s.setProperty('--'+u+'vw',w+'px')}s.setProperty('--vmin',Math.min(w,h)+'px');s.setProperty('--vmax',Math.max(w,h)+'px')}}
 fit();addEventListener('resize',fit,true)
})();
