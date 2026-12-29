/* @load 20261229-0800 데스크탑 마우스 반응 네 가지(12/28 PT David "응": 시안 55번의 1, 2, 3, 7번을 보통 세기로). 마우스가 있는 데스크탑 화면(html.dt)에서만.
   1 배역 투표, VS 한판, 촉의 사선이 마우스 쪽을 넓혀 줌  2 솟은 버튼이 다가가면 떠오름(내 최애 칸도)  3 배우 페이지 큰 사진을 좌우로 움직여 넘겨 봄  4 팬 광고판에서 광고를 들고 다니다 자리에 붙임
   다른 화면 파일은 고치지 않고 그려진 자리만 읽어 움직임. 그림은 requestAnimationFrame 하나로, 움직일 것이 없으면 멈춤. 스크롤하는 동안은 쉼.
   움직임 줄이기 설정이면 사진 넘기기만 바로 바뀌고 나머지는 쉼. 규칙은 docs/rules/2026-12-29-mouse.md. 끄기 ?ms=0(기기에 기억), 모두 끄기 MS_ON=false */
var MS_ON=true;
const MS={x:-1,y:-1,in:false,raf:0,t:0,sc:0,at:0,B:[],bt:0,V:null,A:null,G:null,on:(()=>{try{const q=/[?&]ms=([01])/.exec(location.search);if(q)localStorage.setItem('dc_ms',q[1]);return MS_ON&&localStorage.getItem('dc_ms')!=='0'}catch(e){return MS_ON}})()};
const msGo=()=>{if(!MS.raf){MS.t=performance.now();MS.raf=requestAnimationFrame(msTick)}};
const msTo=(v,t,r,dt)=>{const n=v+(t-v)*(1-Math.exp(-dt*r));return Math.abs(t-n)<.02?t:n};
const msCl=(v,a,b)=>Math.max(a,Math.min(b,v));
function msTick(now){MS.raf=0;const dt=Math.min(.05,Math.max(.001,(now-MS.t)/1000));MS.t=now;let go=false;const still=now<MS.sc;
 for(const f of [msVote,msCk,msBtn,msAct,msAdv])try{if(f(dt,still,now))go=true}catch(e){if(!MS.er){MS.er=e;console.warn('ms',e)}}
 if((go||still)&&!document.hidden)msGo()}

/* ---------- 1. 배역 투표: 칸 사이의 선이 마우스에서 멀어지는 쪽으로 물러나 마우스 쪽 칸이 넓어짐. 큰 후보를 정하는 일은 live_s8a.js 그대로 ---------- */
function msVoteOff(){const v=MS.V;MS.V=null;if(!v||!v.R.isConnected)return;v.R.classList.remove('ms');v.R.querySelectorAll('[data-e]').forEach(e=>{e.style.translate=''});const q=v.R.querySelector('.s8-q1');if(q)q.style.scale=''}
function msVote(dt){const m=document.getElementById('dtM'),R=DT.on&&DT.v==='ask'&&!s8aStack()&&!s8Calm()?m.querySelector(':scope>.s8.vs1.q'):null,n=S8A1.n;let v=MS.V;
 if(v&&(v.R!==R||v.n!==n||v.sz!==DT.W+'x'+DT.H)){msVoteOff();v=null}if(!R||!n||!R.r0)return false;
 const r=m.getBoundingClientRect(),lx=(MS.x-r.left)*DT.k,ly=(MS.y-r.top)*DT.k,H=s8Hh(),W=DT.W,T=S8_T,ph=R.r0[3]+3,on=MS.in&&lx>=0&&ly>=0&&lx<=W&&ly<ph&&!DT.q&&!!(MS.el&&MS.el.closest&&MS.el.closest('#dtM'));
 const el=k=>R.querySelector(`[data-e=${k}]`),B=[];for(let i=0;i<n;i++)B.push(R['r'+i][0]-3);
 if(!v){if(!on)return false;v=MS.V={R,n,sz:DT.W+'x'+DT.H,a:0,E:B.map((_,i)=>el('c'+i)),N:B.map((_,i)=>el('n'+i)),og:el('og'),or:el('or'),q:el('q'),c:[]};
  /* 자리를 옮기던 중이면 지금 보이는 자리에서 이어받음 */v.c=B.map((b,i)=>{const x=parseFloat(getComputedStyle(v.E[i]).left)-(H-R['r'+i][2]-R['r'+i][3])*T-3;return isFinite(x)?x:b});R.classList.add('ms')}
 v.a=msTo(v.a,on?1:0,7,dt);if(on)v.p=lx-(H-ly)*T;const h=S8A1.hot%n,g=B[0]-v.p,s0=g>0?Math.min(g*.1,W*.032):Math.max(g*.07,-W*.042),/* 원작 쪽 선이 움직인 만큼은 가장 큰 후보만 받아서, 좁은 칸의 얼굴이 잘리지 않음 */D=B.map((b,i)=>b+(i<=h?s0*v.a:0));
 let mv=v.key!==B.join();v.key=B.join();v.c=v.c.map((c,i)=>{const x=msTo(c,D[i],11,dt);if(x!==c)mv=true;return x});
 if(mv){const c=v.c;s8aPut(v.og,-H*T,c[0]+H*T,0,H);for(let i=0;i<n;i++){const b=R['r'+i],x=c[i]+3;s8aPut(v.E[i],x,i<n-1?c[i+1]-c[i]-3:b[0]+b[1]-x,b[2],b[3]);if(v.N[i])v.N[i].style.translate=(c[i]-B[i]).toFixed(1)+'px 0'}
  const s=c[0]-B[0];s8aPut(v.or,c[0]+3,W-c[0]+H*T,ph,H-ph);v.q.style.translate=s.toFixed(1)+'px 0';const q1=v.q.querySelector('.s8-q1');if(q1)q1.style.scale=s>1?msCl(1-s/Math.max(200,v.q.offsetWidth),.86,1).toFixed(3):''}
 if(!on&&!mv&&v.a===0){msVoteOff();return false}return true}

/* ---------- 1-2. VS 한판(상상 CF 두 배우 포함)과 촉: 고르기 전에 마우스가 사진 위에 있으면 저절로 오가던 사선이 멈추고 마우스 쪽이 넓어짐. 가운데에서는 반반.
   폭은 저절로 오갈 때(24~76)보다 좁은 안쪽에서만 움직이므로 얼굴 맞춤은 그대로 ---------- */
/* 사진 무대 안에서 마우스가 어느 쪽인지 -1(왼쪽 끝)~1(오른쪽 끝). 무대의 왼쪽 변과 가운데 선이 모두 기울어 있어 높이만큼 되돌려 잼 */
function msSide(f){if(!MS.in||!MS.el||!MS.el.closest||!MS.el.closest('#duel'))return null;const r=f.getBoundingClientRect(),y=MS.y-r.top,W=r.width,S=r.height*S8_T;if(y<0||y>r.height||!W)return null;const x=MS.x-r.left+S*(y/r.height-.5);if(MS.x-r.left<S*(1-y/r.height)||x>W+S/2)return null;return msCl((x/W-.5)*2,-1,1)}
const MSX={w:0,p:0,t:0,f:null};
function msVsS(f,s){const n=performance.now(),dt=Math.min(.05,Math.max(.001,(n-MSX.t)/1000));MSX.t=n;if(MSX.f!==f){MSX.f=f;MSX.w=0;MSX.p=0}
 const q=u6St()&&f.classList.contains('vsxr')&&!f.querySelector(':scope>:is(.hi,.win,.lose)')?msSide(f):null;if(f.querySelector(':scope>:is(.hi,.win,.lose)')){MSX.w=0;f.parentNode.style.removeProperty('--u6xn');return s}
 if(q!==null){if(!MSX.w)MSX.p=(50-s)/36;MSX.p=msTo(MSX.p,Math.abs(q)<.08?0:msCl(q*1.25,-1,1),9,dt)}MSX.w=msTo(MSX.w,q!==null?1:0,q!==null?9:4,dt);
 if(MSX.w)VSX.s=s=s+(50-MSX.p*15-s)*MSX.w;
 /* 오른쪽 배우 이름은 늘 자기 사진 위에 있게 선을 따라 옮김 */const v=f.parentNode;if(MSX.w)v.style.setProperty('--u6xn',(.45+((s-U6.k)/100-.45)*MSX.w).toFixed(4));else if(v.style.getPropertyValue('--u6xn'))v.style.removeProperty('--u6xn');return s}
/* 촉은 자기 그리기(c3Upd)가 C3.sway(-1~1이 저절로 오가는 폭)를 읽음. 여덟 칸으로 나눠 바뀔 때만 다시 그리고, 사이는 CSS가 이어 줌 */
function msCk(dt,still,now){const root=DT.on&&!s8Calm()&&VSMODE==='pm'&&typeof C3!=='undefined'&&u6St()?document.querySelector('#duel .ck3:not(.mine)'):null,m=root&&!C3.sel?c3Cur():null,st=m&&+m.id===C3.id&&(c3Type(m)==='duel'||root.classList.contains('stk'))?root.querySelector('.c3-st'):null,q=st?msSide(st):null;
 if(q===null){if(root)root.classList.remove('ms');return false}root.classList.add('ms');C3.nt=Date.now()+1500;const v=Math.abs(q)<.08?0:Math.round(msCl(-q*1.25,-1,1)*8)/8*1.7;if(v!==C3.sway){C3.sway=v;c3Upd(root,m)}return true}

/* ---------- 2. 솟은 버튼: 다가갈수록 떠오르고, 누르면 원래 자리로 내려가 눌림(눌린 모양은 각 화면의 CSS 그대로) ---------- */
const MSB=new WeakMap();
const MSB_NO='.s8-v,.s8-cl,.adp-m *,[data-noprs],[aria-hidden=true]';
/* 솟은 모양인지(translate를 주면 안쪽의 떠 있는 요소가 이 단추를 기준으로 옮겨 앉으므로, 그런 단추는 뺌): 바깥 그림자가 있고, 고르거나 막힌 것이 아닌 단추 */
function msRaised(e){const k=e.className+'|'+e.disabled+'|'+e.getAttribute('aria-pressed')+'|'+e.getAttribute('aria-selected');let m=MSB.get(e);if(m&&m.k===k)return m.up?m:null;if(m)msDrop(m);
 const c=getComputedStyle(e),L=(c.boxShadow||'none').split(/,(?![^(]*\))/).map(x=>x.trim()),out=L.filter(x=>x!=='none'&&!/inset/.test(x)&&/ [1-9][\d.]*px/.test(x));let w=0;for(const x of out){const y=/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/.exec(x);if(y&&+y[3]===0&&+y[2]>w)w=+y[2]}
 m={e,k,v:0,sh:c.boxShadow,w,bg:c.backgroundColor,up:out.length>0&&!e.disabled&&e.getAttribute('aria-pressed')!=='true'&&e.getAttribute('aria-selected')!=='true'&&!e.matches(MSB_NO)&&!(c.position==='static'&&c.transform==='none'&&[...e.children].some(x=>getComputedStyle(x).position==='absolute'))};MSB.set(e,m);return m.up?m:null}
function msDrop(m){m.v=0;m.e.style.translate='';m.e.style.boxShadow=''}
function msScan(){const L=[],W=innerWidth,H=innerHeight;for(const e of document.querySelectorAll('button,a.s8-b,[role=button]')){const r=e.getBoundingClientRect();if(!r.width||r.width>340||r.height>130||r.height<24||r.bottom<0||r.top>H||r.right<0||r.left>W)continue;const m=msRaised(e);if(!m)continue;const d=m.v||0;m.r=[r.left,r.top+d,r.right,r.bottom+d];L.push(m)}
 for(const m of MS.B)if(m.v&&!L.includes(m))msDrop(m);MS.B=L;
 /* 내 최애의 닫힌 칸 */
 MS.F=DT.on&&DT.v==='fav'?[...document.querySelectorAll('#dtM>.s8.fav>.s8-p.key')].map(e=>{const o=(MS.F||[]).find(x=>x.e===e),r=e.getBoundingClientRect();return {e,v:o?o.v:0,l:r.left,w:r.width}}):[]}
function msBtn(dt,still,now){if(s8Calm()||!DT.on){for(const m of MS.B)msDrop(m);MS.B=[];return false}
 if(MS.in&&!still&&now-MS.bt>260){MS.bt=now;msScan()}let go=false;const x=MS.x,y=MS.y;
 for(const m of MS.B){if(!m.e.isConnected){m.v=0;continue}const r=m.r,dx=Math.max(r[0]-x,0,x-r[2]),dy=Math.max(r[1]-y,0,y-r[3]),d=Math.hypot(dx,dy),h=r[3]-r[1];let t=0;
  if(MS.in&&!still&&!MS.dn){t=Math.exp(-(d*d)/3600)*msCl(h*.13,4,8);if(d===0)t=Math.min(t,Math.max(0,r[3]-y-1));if(t<.4)t=0}
  const v=MS.dn&&d===0?0:msTo(m.v,t,13,dt);if(v===m.v&&v===t)continue;if(v!==t)go=true;m.v=v;if(v<.05){if(!t)msDrop(m);continue}
  m.e.style.translate=`0 ${(-v).toFixed(2)}px`;m.e.style.boxShadow=`${m.sh},0 ${(m.w+v).toFixed(2)}px 0 color-mix(in srgb,${m.bg} 48%,#000)`}
 for(const f of MS.F||[]){const lx=x+(y-innerHeight/2)*S8_T,c=f.l+f.w/2,d=Math.abs(lx-c),e=f.e,open=e.classList.contains('in'),t=MS.in&&!still&&!MS.dn&&!open&&MS.el&&MS.el.closest&&MS.el.closest('#dtM')?Math.exp(-(d*d)/(f.w*f.w*1.2))*18:0,v=msTo(f.v,t,12,dt);
  if(v!==f.v||v!==t){go=go||v!==t;f.v=v;e.style.translate=v>.05?`0 ${(-v).toFixed(2)}px`:'';e.classList.toggle('ms-u',v>9)}}
 return go}

/* ---------- 3. 배우 페이지: 큰 사진 위에서 마우스를 좌우로 움직이면 다른 사진이 사선으로 열림. 얼굴은 s8Fit이 늘 같은 자리에 둠 ---------- */
function msActP(){const p=DT.on&&DT.v==='act'?document.querySelector('#dtM>.s8.act>.s8-p[data-p="0"]'):null;return p&&typeof AP2!=='undefined'&&AP2.ph.length>1&&!PAGE.died?p:null}
/* 몇 장인지 알리는 작은 칸은 들어오자마자, 사진은 마우스가 올라왔을 때 받음 */
function msActTk(){const p=msActP();if(!p)return;const n=Math.min(6,AP2.ph.length);let t=p.querySelector(':scope>.ms-tk');if(t&&t.children.length===n)return;if(t)t.remove();p.insertAdjacentHTML('beforeend',`<div class="ms-tk" aria-hidden="true">${'<i></i>'.repeat(n)}</div>`);p.querySelector('.ms-tk i').classList.add('on');for(const u of AP2.ph.slice(1,6)){const k=pfPath(u);if(k&&!(k in PF.f))pfAsk(k)}}
function msActMk(p){const L=AP2.ph.slice(1,6),k=L.map(u=>u+(PF.f[pfPath(u)]?1:0)).join();if(p._ms===k)return;p._ms=k;p.querySelectorAll(':scope>.ms-l').forEach(e=>e.remove());const sh=p.querySelector(':scope>.s8-sh');if(!sh)return;
 sh.insertAdjacentHTML('beforebegin',L.map(u=>s8Ph(u,{al:'',w:560,at:.36,c:'ms-l'})).join(''));const w=p.offsetWidth;p.querySelectorAll(':scope>.ms-l').forEach(m=>{s8Fit(m,w);if(!m.dataset.f)m.addEventListener('load',()=>s8Fit(m,p.offsetWidth),{once:true})})}
function msAct(dt,still){const p=msActP();if(!p){MS.A=null;return false}let A=MS.A;const r=p.parentNode.getBoundingClientRect(),lx=(MS.x-r.left)*DT.k,ly=(MS.y-r.top)*DT.k,H=s8Hh(),w=p.offsetWidth,edge=p.offsetLeft+w-s8S()*ly/H,on=MS.in&&lx>=0&&ly>=0&&ly<=H&&lx<edge&&!!(MS.el&&p.contains(MS.el));
 if(!A||A.p!==p){if(!on)return false;A=MS.A={p,i:0,P:[]}}if(on)msActMk(p);const I=[...p.querySelectorAll(':scope>.ms-l')],n=I.length+1;
 if(on&&!still&&!(MS.el.closest('button')))A.i=msCl(Math.floor(lx/edge*n),0,n-1);else if(!on)A.i=0;
 let go=false,top=0;I.forEach((m,j)=>{const ok=m.complete&&m.naturalWidth>0,t=ok&&j+1<=A.i?1:0;if(!ok&&on)go=true;const o=A.P[j]||0,v=s8Calm()?t:msTo(o,t,10,dt);if(v!==t)go=true;A.P[j]=v>.985&&t?1:v<.01&&!t?0:v;const q=A.P[j];if(q>.5)top=j+1;
  m.style.visibility=q>0?'visible':'';if(q>0&&q<1){const ih=m.offsetHeight,k=S8_T*ih,e=-m.offsetLeft-k+q*(w+k);m.style.clipPath=`polygon(0 0,${(e+k).toFixed(1)}px 0,${e.toFixed(1)}px 100%,0 100%)`}else m.style.clipPath=''});
 const tk=p.querySelector('.ms-tk');if(tk)[...tk.children].forEach((x,j)=>x.classList.toggle('on',j===top));return go}

/* ---------- 4. 팬 광고판: 자리 고르는 화면에서 광고 띠가 마우스를 따라다니고, 자리 단추나 그림 속 자리에 가까워지면 거기 붙음. 정하는 것은 단추를 누를 때 그대로 ---------- */
function msAdOff(){const g=MS.G;MS.G=null;if(!g)return;g.el.remove();g.o.classList.remove('ms-h','ms-s');g.o.querySelectorAll('.ms-see').forEach(e=>e.classList.remove('ms-see'))}
function msAdv(dt,still){const o=DT.on&&!s8Calm()?document.getElementById('adCon'):null,st=o&&AD.v==='bid'&&!AD.raise?o.querySelector('.adp-st'):null;let g=MS.G;if(g&&(g.o!==o||!st||!g.el.isConnected)){msAdOff();g=null}if(!st)return false;
 const r=st.getBoundingClientRect(),x=MS.x,y=MS.y,key=!MS.in||MS.kb?document.activeElement:null,kc=key&&key.closest?key.closest('.adp-c'):null,ov=kc||(MS.in&&MS.el&&MS.el.closest?MS.el.closest('.adp-c'):null),on=!!kc||MS.in&&!!(MS.el&&o.contains(MS.el))&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
 if(!g&&!on)return false;const cur=st.querySelector('.adp-c.on');if(!cur)return false;
 /* 손을 올린 자리의 화면을 미리 보여 줌 */
 const seeC=ov&&on&&(kc||!(MS.el.closest&&MS.el.closest('.adp-f')))?ov:cur,src=seeC.querySelector('.adp-m .adb');if(!src)return false;
 const b=src.getBoundingClientRect(),z=parseFloat(st.style.getPropertyValue('--z'))||.5,base=o.getBoundingClientRect();
 /* 기울기로 넓어진 만큼은 뺀 원래 폭 */const w=src.offsetWidth,h=src.offsetHeight,sk=!!src.closest('.l3'),gx=b.left+(b.width-w*z)/2,gy=b.top;
 if(!g){o.insertAdjacentHTML('beforeend','<div class="adp-m ms-ad nc-keep" aria-hidden="true"></div>');g=MS.G={o,el:o.lastElementChild,x:gx,y:gy,h:''}}
 const htm=src.outerHTML;if(g.h!==htm){g.h=htm;g.el.innerHTML=htm}g.el.classList.toggle('sk',sk);g.el.style.width=w+'px';
 if(seeC!==cur){if(!seeC.classList.contains('ms-see')){st.querySelectorAll('.ms-see').forEach(e=>e.classList.remove('ms-see'));seeC.classList.add('ms-see');o.classList.add('ms-s');const k=seeC.dataset.k;if(k==='result')adResPv(adPvKey(k).key)}}else if(o.classList.contains('ms-s')){o.classList.remove('ms-s');st.querySelectorAll('.ms-see').forEach(e=>e.classList.remove('ms-see'))}
 const dx=Math.max(gx-x,0,x-gx-w*z),dy=Math.max(gy-y,0,y-gy-h*z),snap=!on||seeC!==cur||!!(ov&&!(MS.el&&MS.el.closest('.adp-f')))||Math.hypot(dx,dy)<46,f=src.closest('.adp-f').getBoundingClientRect(),tx=snap?gx:msCl(x+14,f.left+8,f.right-w*z-8),ty=snap?gy:msCl(y+12,f.top+8,f.bottom-h*z-8);
 if(!still){g.x=msTo(g.x,tx,snap?13:16,dt);g.y=msTo(g.y,ty,snap?13:16,dt)}const far=Math.hypot(g.x-gx,g.y-gy);o.classList.toggle('ms-h',far>1.5);g.el.style.visibility=far>1.5?'visible':'hidden';
 g.el.style.transform=`translate(${(g.x-base.left).toFixed(1)}px,${(g.y-base.top).toFixed(1)}px) scale(${z})`;
 if(!on&&far<=1.5){msAdOff();return false}return on?g.x!==tx||g.y!==ty||seeC!==cur:true}

if(MS.on){
 const mv=e=>{if(e.pointerType==='touch')return;MS.x=e.clientX;MS.y=e.clientY;MS.el=e.target;MS.in=true;MS.kb=false;if(DT.on&&performance.now()>=MS.sc)msGo()};
 document.addEventListener('pointermove',mv,{passive:true});
 document.addEventListener('pointerdown',e=>{mv(e);if(e.pointerType!=='touch'){MS.dn=true;for(const m of MS.B)if(m.v){const r=m.r;if(MS.x>=r[0]&&MS.x<=r[2]&&MS.y>=r[1]&&MS.y<=r[3])msDrop(m)}}},{passive:true,capture:true});
 for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{MS.dn=false;MS.bt=0;if(DT.on)msGo()},{passive:true});
 const out=()=>{MS.in=false;MS.dn=false;if(DT.on)msGo()};document.documentElement.addEventListener('pointerleave',out);addEventListener('blur',out);
 document.addEventListener('scroll',()=>{MS.sc=performance.now()+140;MS.bt=0;if(DT.on)msGo()},{passive:true,capture:true});
 document.addEventListener('focusin',()=>{if(document.getElementById('adCon')){MS.kb=true;if(DT.on)msGo()}});
 addEventListener('resize',()=>{MS.bt=0;msAdOff();if(DT.on)msGo()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&DT.on)msGo()});
 {const f=vsxApply;vsxApply=function(pr,s){try{s=msVsS(pr,s)}catch(e){}return f(pr,s)}}
 {const f=dtPaint;dtPaint=function(){f.apply(this,arguments);if(DT.on&&DT.v==='act')dtTry(msActTk)}}
}
