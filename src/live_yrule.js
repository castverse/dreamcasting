/* @load 20261223-0010 작품 도감 연도 막대(12/23 David, 시안 "작품 도감 연도 이동" B안, 구글 포토의 날짜 막대를 아래에 눕힘).
   손잡이를 밀면 해마다 대표작 한 장씩(arc_year_covers) 손을 따라 지나가고, 손을 떼면 그 해 첫 작품부터 표지 줄이 펼쳐짐. 막대를 톡 누르면 그 해까지 흘러감.
   미는 동안은 live_wcover.js 화면 위에 덮개(.yu-st, .yu-cp, .yu-sw)를 그리고, 끝나면 아래 줄의 스크롤을 그 해 첫 작품으로 옮긴 뒤 덮개를 걷음.
   규칙은 docs/rules/2026-12-23-year-ruler.md, 되돌리기 YU_ON=false(예전 연도 버튼 줄) */
const YU_ON=true,YU_W=72,YU={on:0,me:0,k:0,n:-1,aim:0,raf:0,g:null,c:null,el:null,im:new Map(),pq:[],pn:0};
const yuRl=()=>document.querySelector('#arc .yu-rl');
/* L: [연도, 편수]. 막대 높이는 편수(제곱근). 연도 숫자는 십 년마다, 서로 겹치지 않는 것만 */
function yuHTML(L,y){const N=L.length,at=i=>N>1?i/(N-1)*100:50,mx=Math.max(...L.map(x=>Math.sqrt(+x[1]||1)));let last=-99;
 const lb=L.map((x,i)=>{if(+x[0]%10||at(i)-last<12)return'';last=at(i);return`<span style="left:${at(i).toFixed(2)}%">${x[0]}</span>`}).join('');
 const cur=Math.max(0,L.findIndex(x=>+x[0]===+y));
 return `<div class="yu-rl" role="slider" tabindex="0" aria-label="연도 고르기" aria-valuemin="${L[0][0]}" aria-valuemax="${L[N-1][0]}" aria-valuenow="${L[cur][0]}" aria-valuetext="${L[cur][0]}년"${N<2?' hidden':''}><div class="yu-bs" aria-hidden="true">${L.map((x,i)=>`<i style="left:${at(i).toFixed(2)}%;height:${(5+Math.sqrt(+x[1]||1)/mx*21).toFixed(1)}px"></i>`).join('')}${lb}<b style="left:${at(cur).toFixed(2)}%"></b></div></div>`}
function yuKnob(k){const r=yuRl(),c=WC.c;if(!r||!c)return;r.querySelector('b').style.left=(c.S.length>1?k/(c.S.length-1)*100:50)+'%'}
/* live_wcover.js가 지금 해를 알릴 때(wcYear) */
function yuSet(s){const r=yuRl(),c=WC.c;if(!r||!c)return;r.setAttribute('aria-valuenow',s.y);r.setAttribute('aria-valuetext',s.y+'년');if(!YU.on)yuKnob(c.S.indexOf(s))}
const yuItem=(c,q)=>c.S[q].it[0]||c.F&&c.F[c.S[q].y];
/* 해마다 대표작. 받아 두면 가까운 해의 표지부터 미리 받음 */
function yuLoad(c){if(c.Fp)return c.Fp;return c.Fp=rpc('arc_year_covers',{p_genre:c.g||null}).then(d=>{if(!Array.isArray(d))throw 0;c.F={};d.forEach(x=>c.F[x.y]=x);if(YU.on&&YU.c===c)yuDraw()}).catch(()=>{setTimeout(()=>{c.Fp=null},4000)})}
function yuPre(c,R){yuLoad(c).then(()=>{if(WC.c!==c||!c.F)return;const at=c.S.findIndex(s=>s.y===ARC.year);YU.pq=c.S.map((s,q)=>[Math.abs(q-at),yuItem(c,q)]).filter(x=>x[0]<=R&&x[1]&&x[1].p).sort((a,b)=>a[0]-b[0]).map(x=>wcImg(x[1].p,'w342')).filter(u=>!YU.im.has(u));yuPump()})}
function yuPump(){while(YU.pn<4&&YU.pq.length){const u=YU.pq.shift();if(YU.im.has(u))continue;const i=new Image;YU.im.set(u,i);YU.pn++;i.onload=i.onerror=()=>{YU.pn--;yuPump()};i.src=u}}
function yuOpen(c){setTimeout(()=>{if(WC.c===c&&!document.hidden)yuPre(c,10)},1200)}
/* 덮개를 폄 */
function yuBegin(){if(YU.on)return true;const c=WC.c,v=document.querySelector('#arc .wcv'),st=wcQ('.wc-st'),sw=wcQ('.wc-sw');if(!c||!v||!st||!sw||!wcQ('.wc-sp'))return false;
 wcStop();clearTimeout(WC.st);v.querySelectorAll('.yu-lay').forEach(e=>e.remove());
 const mk=(cl,p)=>{const e=document.createElement('div');e.className='yu-lay '+cl;e.setAttribute('aria-hidden','true');p.appendChild(e);return e};
 YU.el={v,st:mk('wc-st yu-st',v),cp:mk('wc-cp yu-cp',v),sw:mk('yu-sw',sw),T:new Map(),C:new Map()};YU.el.st.style.height=st.offsetHeight+'px';YU.el.cp.style.top=wcQ('.wc-cp').offsetTop+'px';
 YU.on=1;YU.c=c;YU.n=-1;YU.k=YU.aim=Math.max(0,c.S.findIndex(s=>s.y===ARC.year));WC.dg=1;v.classList.add('yu');yuPre(c,99);yuDraw();return true}
const yuLive=()=>YU.on&&YU.c===WC.c&&YU.el.v.isConnected;
function yuDrop(){cancelAnimationFrame(YU.raf);YU.on=0;WC.dg=0;const e=YU.el;if(!e)return;e.v.classList.remove('yu');[e.st,e.cp,e.sw].forEach(x=>{x.classList.add('off');setTimeout(()=>x.remove(),220)});YU.el=null}
function yuDraw(){if(!yuLive())return;const c=YU.c,E=YU.el,k=YU.k,N=c.S.length,n=Math.max(0,Math.min(N-1,Math.round(k))),R=Math.ceil(E.sw.clientWidth/YU_W/2)+1;
 const pool=(M,r,box,make)=>{M.forEach((e,q)=>{if(Math.abs(q-n)>r){e.remove();M.delete(q)}});for(let q=Math.max(0,n-r);q<=Math.min(N-1,n+r);q++){let e=M.get(q);if(!e){e=make(q);box.appendChild(e);M.set(q,e)}const x=yuItem(c,q);if(x&&!e._d){e._d=1;e.style.backgroundImage=wcBg(wcImg(x.p,'w342'));if(!x.p)e.insertAdjacentHTML('afterbegin',wcNp(x,box===E.st))}}};
 pool(E.T,R,E.sw,q=>{const e=document.createElement('span');e.className='wc-t fy';e.innerHTML=`<i>${c.S[q].y}</i>`;return e});
 pool(E.C,2,E.st,()=>{const e=document.createElement('span');e.className='wc-c';return e});
 E.T.forEach((e,q)=>{e.style.transform=`translateX(${((q-k)*YU_W).toFixed(1)}px)`});
 E.C.forEach((e,q)=>{const d=q-k,a=Math.min(1,Math.abs(d));e.style.setProperty('--d',d.toFixed(3));e.style.setProperty('--a',a.toFixed(3));e.style.zIndex=9-Math.round(Math.abs(d)*3)});
 if(n!==YU.n){YU.n=n;E.cp.innerHTML=`<b>${c.S[n].y}</b>`;YU.me=1;wcYear(c.S[n]);YU.me=0}}
/* 덮개를 걷고 그 해 첫 작품부터 표지 줄을 펼침 */
function yuEnd(n){if(!yuLive()){yuDrop();return}const c=YU.c,s=c.S[Math.max(0,Math.min(c.S.length-1,n))],sp=wcQ('.wc-sp'),x=yuItem(c,c.S.indexOf(s));if(x&&!s.it[0])s.it[0]=x;const p=wcNeed(c,s.b);if(p)p.catch(()=>{});
 yuDrop();sp.scrollLeft=s.b*WC_S;wcDraw(true);yuKnob(c.S.indexOf(s));if(wcRm())return;
 WC.th.forEach((t,j)=>{if(j!==s.b&&t.animate)t.animate([{transform:`translateX(${(s.b-j)*WC_S*.8}px)`,opacity:0},{transform:'none',opacity:t.classList.contains('fy')?1:.6}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'})});
 const w=wcQ('.wc-sw');w.classList.remove('yu-hit');void w.offsetWidth;w.classList.add('yu-hit')}
/* 톡 눌렀을 때: 빠르게 출발해 길게 느려지며 그 해까지. 옆 해 0.35초, 가장 먼 해 0.9초 */
const yuEase=p=>p<.2?p*p/.2*.72:.144+.856*(1-Math.pow(1-(p-.2)/.8,3.37));
function yuGo(n){const c=WC.c;if(!c)return;n=Math.max(0,Math.min(c.S.length-1,n));if(!YU.on&&c.S[n].y===ARC.year){wcTo(c.S[n].b);return}if(!yuBegin())return;YU.to=n;cancelAnimationFrame(YU.raf);if(wcRm()){yuEnd(n);return}
 const a=YU.k,T=Math.min(900,330+Math.abs(n-a)*18),t0=performance.now(),p0=wcNeed(c,c.S[n].b);if(p0)p0.catch(()=>{});
 const go=()=>{if(!yuLive()){yuDrop();return}const p=Math.max(0,Math.min(1,(performance.now()-t0)/T));YU.k=a+(n-a)*yuEase(p);yuDraw();yuKnob(YU.k);if(p<1)YU.raf=requestAnimationFrame(go);else yuEnd(n)};YU.raf=requestAnimationFrame(go)}
/* 손잡이를 잡고 있는 동안 표지가 손을 조금 늦게 따라옴 */
function yuFollow(){if(!yuLive()){yuDrop();return}const z=Math.round(YU.aim),d=z-YU.k;YU.k=wcRm()||Math.abs(d)<.01?z:YU.k+d*.35;yuDraw();YU.raf=requestAnimationFrame(yuFollow)}
if(YU_ON){
 const N=()=>WC.c?WC.c.S.length-1:0,ix=(r,x)=>{const b=r.querySelector('.yu-bs').getBoundingClientRect();return Math.max(0,Math.min(N(),(x-b.left)/b.width*N()))},log=(k,h)=>{try{track('arc_dial',{m:{v:'works',k:String(k),h}})}catch(e){}};
 document.addEventListener('pointerdown',e=>{const r=e.target.closest&&e.target.closest('.yu-rl');if(!r||e.button||!WC.c||YU.g)return;const kb=r.querySelector('b').getBoundingClientRect(),off=e.clientX-(kb.left+kb.width/2),on=Math.abs(off)<20;YU.g={id:e.pointerId,r,x:e.clientX,off:on?off:0,kn:on,mv:0,h:[]};try{r.setPointerCapture(e.pointerId)}catch(x){}r.classList.add('dg');yuPre(WC.c,99)});
 document.addEventListener('pointermove',e=>{const g=YU.g;if(!g||e.pointerId!==g.id)return;if(!g.mv){if(Math.abs(e.clientX-g.x)<5)return;cancelAnimationFrame(YU.raf);if(!yuBegin()){YU.g=null;g.r.classList.remove('dg');return}g.mv=1;YU.aim=YU.k;yuFollow()}
  const a=ix(g.r,e.clientX-g.off),o=Math.round(YU.aim),z=Math.round(a);YU.aim=a;yuKnob(a);if(z!==o){g.h.push([e.timeStamp,o]);if(g.h.length>9)g.h.shift();try{navigator.vibrate&&navigator.vibrate(4)}catch(x){}}});
 const up=e=>{const g=YU.g;if(!g||e.pointerId!==g.id)return;YU.g=null;g.r.classList.remove('dg');if(!g.mv){if(e.type==='pointerup'&&!g.kn&&WC.c){const n=Math.round(ix(g.r,e.clientX));log(WC.c.S[n].y,'tap');yuGo(n)}return}
  if(!yuLive()){yuDrop();return}
  /* 손을 떼는 순간 한 칸 흔들린 것은 떼기 직전에 보던 해로 */
  let n=Math.round(YU.aim);const l=g.h[g.h.length-1];if(l&&e.timeStamp-l[0]<70&&Math.abs(l[1]-n)===1&&(g.h.length<2||l[0]-g.h[g.h.length-2][0]>180))n=l[1];cancelAnimationFrame(YU.raf);log(YU.c.S[n].y,'drag');yuGo(n)};
 /* 이 장르 작품이 없거나 받지 못했을 때도 연도를 누르면 그 해로 다시 받음 */
 document.addEventListener('click',e=>{const r=!WC.c&&ARC.meta&&e.target.closest&&e.target.closest('.yu-rl');if(!r)return;const L=ARC.meta.years,b=r.querySelector('.yu-bs').getBoundingClientRect(),n=Math.max(0,Math.min(L.length-1,Math.round((e.clientX-b.left)/b.width*(L.length-1))));arcPick(+L[n][0])});
 document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 document.addEventListener('keydown',e=>{if(!e.target.closest||!e.target.closest('.yu-rl')||!WC.c||YU.g)return;const c=WC.c,i=YU.on&&!YU.g?YU.to:c.S.findIndex(s=>s.y===ARC.year),n={ArrowRight:i+1,ArrowUp:i+1,ArrowLeft:i-1,ArrowDown:i-1,PageUp:i+10,PageDown:i-10,Home:0,End:N()}[e.key];if(n===undefined)return;e.preventDefault();if(n>=0&&n<=N()||/Page/.test(e.key))yuGo(n)})}
