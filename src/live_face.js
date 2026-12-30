/* @load 20261222-2300 VS 한판 사진: 얼굴이 사선과 이름에 가리지 않게 */
/* ================= 12/22 David: "얼굴이 또 짤렸어" =================
   원인: actor_meta에 눈 위치를 따로 넣은 배우(약 370명)만 얼굴에 맞추고, 나머지는 얼굴 위치(img_face)가 있어도 쓰지 않고
   칸 폭의 120%로 키워 바깥쪽 끝에 붙였음. 클로즈업 사진은 코와 입이 사선과 이름 아래로 들어갔음.
   이제 배역 대결과 CF 캐스팅은 모두 vfBox 하나로 자리를 정함(규칙: docs/rules/2026-12-22-face-fit.md)
   1) 이마부터 턱까지가 이름 줄(아래 VF_NM px) 위에
   2) 얼굴 폭은 사선이 가운데 있을 때 자기 쪽에 들어가는 크기로. 사진은 칸의 80%보다 좁아지지 않아 자기 차례에는 사진 한 장으로 꽉 참
   3) 고르기 전, 와이퍼, 첫 탭은 배율이 그대로고 사선을 따라 옆으로만 미끄러짐. 확정하면 칸 전체를 사진 한 장으로 채움(칸보다 좁은 클로즈업만 그만큼 다가감, 눈썹 위부터 턱까지는 늘 칸 안에)
   4) 첫 탭에서 살짝 모자란 가장자리는 같은 사진을 뒤집어 이어 붙임(검은 칸, 흐림 없음)
   5) 얼굴 위치를 아직 모르는 새 사진은 TMDB 프로필의 흔한 얼굴 자리를 넉넉하게 잡은 값(VF_DEF) */
const VF_NM=74,VF_FW=.47,VF_DEF=[0,0,.19,.15,.62,.55,.5,.38,0];
/* 왼쪽 기준으로 계산하고 오른쪽은 좌우를 뒤집어 같은 식을 씀. x: 고르기 전, x1: 자기 차례와 첫 탭(칸의 80%가 보임), t2/u2/z: 확정(칸 전체) 때 옮길 거리와 배율 */
function vfBox(W,H,f,side){const g=f&&f[8]>0&&f[5]>0?f:VF_DEF,ar=(f&&f[0]&&f[1])?f[0]/f[1]:2/3,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 const R=side==='r',fl=R?1-g[2]-g[4]:g[2],fw=g[4],top=Math.max(0,g[3]-g[5]*.08),bot=Math.min(1,g[3]+g[5]*1.03),nm=Math.min(VF_NM,H*.24);
 let w=Math.min(Math.max(VF_FW*W/fw,.82*W),1.7*W,(H-nm-H*.02)/(bot-top)*ar);w=Math.max(w,.8*H*ar,.66*W);const h=w/ar;
 let y=Math.min(.38*H-g[7]*h,H-nm-bot*h);y=Math.min(0,Math.max(y,Math.min(0,.8*H-h),H*.02-top*h));
 const x=Math.min(0,Math.max(.23*W-(fl+fw/2)*w,.02*W-fl*w));
 const x1=Math.max(x,Math.min((typeof u6St==='function'&&u6St()?.97:.8)*W-w,.7*W-(fl+fw)*w,.03*W));
 /* 확정: 칸보다 좁은 사진만 다가가되 눈썹 위부터 턱까지는 칸 안에. 턱이 넘치면 위로 올림 */
 const tp=Math.max(top,g[7]-g[5]*.24),z=Math.max(1,Math.min(W/w,(H-16)/(h*(bot-tp)))),wz=w*z,x2=wz>=W-.5?cl(.5*W-(fl+fw/2)*wz,W-wz,0):(W-wz)/2,s=(v,ww)=>R?W-ww-v:v;
 return{w,h,y,x:s(x,w),x1:s(x1,w),t2:s(x2,wz)-s(x,w)*z,z,u2:Math.min(-y*z,Math.max(H-(y+h)*z,z>1?Math.min(0,Math.max(H-14-(y+bot*h)*z,-(y+tp*h)*z)):0))}}
function vfUrl(n){const a=AMF[n];return a&&a.p?'https://image.tmdb.org/t/p/w500'+a.p:(IMG['p:'+n]||'')}
/* 사진 칸 하나를 채움: 가운데 사진 + 양옆에 뒤집은 같은 사진 */
function vfFill(el,W,H,side,u0){const p=pfPath(u0),f=p&&PF.f[p],key=[p||u0,W,H,f?1:0].join('|');if(el.dataset.vf===key)return;
 const b=vfBox(W,H,f,side),u=pfSized(hiRes(u0),b.w*Math.min(devicePixelRatio||1,3),f&&f[0]||0);el.dataset.vf=key;el.classList.add('vf');el.classList.toggle('vf-sh',b.y+b.h<H-1);
 const px=v=>v.toFixed(1)+'px',i=(c,x)=>`<span class="${c}" style="left:${px(x)};top:${px(b.y)};width:${px(b.w)};height:${px(b.h)};background-image:url('${esc(u)}')"></span>`;
 el.style.setProperty('--vx1',px(b.x1-b.x));el.style.setProperty('--vx2',px(b.t2));el.style.setProperty('--vy2',px(b.u2));el.style.setProperty('--vz',b.z.toFixed(4));
 el.innerHTML=i('vf-m',b.x-b.w+1)+i('vf-m',b.x+b.w-1)+i('vf-c',b.x)}
/* 확정 연출은 다시 그려도(득표가 늦게 옴) 처음부터 돌지 않게 시작 시각을 기억 */
const VF_W={k:'',t:0};
function vfPaint(){const pr=document.querySelector('#duel .vsf .fight:not(.chem2),#duel .vsf.xk-cf .xk-pair');if(!pr)return;
 for(const [c,s] of [[vsxL(pr),'l'],[vsxR(pr),'r']]){const ph=c&&c.querySelector('.ph,.xk-ph');if(!ph)continue;
  if(!ph.dataset.vfu){const u=pfSrc(ph);if(!u)continue;ph.dataset.vfu=u;ph.style.backgroundImage='none'}
  const W=pr.clientWidth,H=pr.clientHeight;pr.classList.toggle('vf-low',H<300);if(W>8&&H>8)vfFill(ph,W,H,s,ph.dataset.vfu)}
 const win=pr.querySelector(':scope>.win');if(win){const d=DUEL||{},k=[d.pk,d.t0].join('|');if(VF_W.k!==k){VF_W.k=k;VF_W.t=performance.now()}win.style.setProperty('--vfd',Math.round(VF_W.t-performance.now())+'ms')}else VF_W.k='';
 if(VF_RO&&!pr.dataset.vfo){pr.dataset.vfo='1';VF_RO.disconnect();VF_RO.observe(pr)}}
const VF_RO=typeof ResizeObserver==='function'?new ResizeObserver(()=>vfPaint()):null;
{const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{vfPaint()}catch(e){}return r}}
/* 사선을 그리는 곳(live_vsx.js)이 칸이 넓어진 만큼(가운데 50 → 자기 차례 76) 사진도 옆으로 */
{const f=vsxApply;vsxApply=function(pr,s){f(pr,s);const L=vsxL(pr),R=vsxR(pr),k=v=>vsxSm(50,76,v).toFixed(3);if(L)L.style.setProperty('--vk',k(s));if(R)R.style.setProperty('--vk',k(100-s))}}
/* 이 칸은 live_photo.js가 다시 맞추지 않음 */
{const f=pfOne;pfOne=function(el,force){if(el.dataset.vfu||el.closest('.vf'))return;return f(el,force)}}
/* 사진 주소를 받은 뒤 얼굴 위치까지 받아 두고 대결을 그림(그린 뒤 사진이 움직이지 않게). 1.2초 안에 못 받으면 VF_DEF로 */
async function vfFaces(ns){const ps=[...new Set((ns||[]).map(n=>pfPath(vfUrl(n))).filter(p=>p&&!(p in PF.f)))];if(!ps.length)return;
 const q=rpc('face_get',{paths:ps}).then(r=>{if(r)ps.forEach(p=>{if(!(p in PF.f))PF.f[p]=r[p]||0})}).catch(()=>null);await Promise.race([q,new Promise(r=>setTimeout(r,1200))])}
{const f=duelImgs;duelImgs=async function(ns){const r=await f.apply(this,arguments);try{await vfFaces(ns)}catch(e){}return r}}
/* CF 캐스팅은 이름을 다른 길로 받으므로 판이 정해진 뒤 한 번 더 */
{const f=newDuel;newDuel=async function(){const r=await f.apply(this,arguments),c=DUEL&&DUEL.kind==='cf'&&DUEL.cf;if(c)try{await vfFaces([c.a.name,c.b.name])}catch(e){}return r}}
