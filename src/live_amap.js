/* @load 20261223-0730 배우 보물지도(12/22 David "최애를 가운데 두고 펼치기", 1단계 한국 배우). 규칙은 docs/rules/2026-12-23-actor-map.md
   가운데 배우와 함께한 작품이 많고 비중이 클수록 가까운 칸. 자리는 서버(actor_map)가 매주 계산하고 화면은 보이는 묶음(9x9칸)만 amap_view로 받음. 점수와 전체 목록은 받지 않음
   주소 #amap 또는 #amap/배우번호. 지금은 꺼 둠: 기기 하나만 켜기 ?amap=1, 끄기 ?amap=0, 모두에게 켜기 AMAP_ON=true */
const AMAP_ON=false;
const AMK=9;/* 한 묶음의 가로세로 칸 수. 서버 amap_view와 같아야 함 */
const AM={c:0,nm:'',far:false,m:new Map(),at:{},q:new Map(),k:'',seen:null,im:{}};
const amOn=(()=>{try{const v=new URLSearchParams(location.search).get('amap');if(v==='1'||v==='0')localStorage.setItem('dc_amap',v);const s=localStorage.getItem('dc_amap');return s==='1'||(AMAP_ON&&s!=='0')}catch(e){return AMAP_ON}})();
function amSeen(){if(!AM.seen)try{AM.seen=new Set(JSON.parse(localStorage.getItem('dc_amap_seen')||'[]'))}catch(e){AM.seen=new Set()}return AM.seen}
const amSave=()=>{clearTimeout(AM.st);AM.st=setTimeout(()=>{try{localStorage.setItem('dc_amap_seen',JSON.stringify([...amSeen()].slice(-3000)))}catch(e){}},600)};
const amMap=()=>AM.m.get(AM.c);
function amStart(id){if(id)return id;try{const l=+sessionStorage.getItem('dc_amap_c');if(l)return l}catch(e){}const f=arcFavs('a').map(x=>+x.ref).filter(Boolean);return f[0]||0}
/* 다른 배우로 옮겨도 지난 지도 세 장은 다시 받지 않음 */
function amGet(c){let m=AM.m.get(c);if(!m){m={cells:new Map(),b:new Set(),n:0,r:0,nm:''};AM.m.set(c,m);if(AM.m.size>4){for(const k of AM.m.keys())if(k!==c){AM.m.delete(k);break}}}return m}
/* 받는 중이면 진행 중인 약속을 돌려줌 */
function amLoad(c,bx,by){const q=c+':'+bx+','+by;if(!AM.q.has(q))AM.q.set(q,amLoad0(c,bx,by).finally(()=>AM.q.delete(q)));return AM.q.get(q)}
async function amLoad0(c,bx,by){const m=amGet(c),k=bx+','+by;if(m.b.has(k))return true;const d=await rpc('amap_view',{p_center:c,p_bx:bx,p_by:by});if(!d||d.none){m.none=true;return false}m.n=d.n;m.r=d.r;m.b.add(k);d.c.forEach(([x,y,id,n,p])=>m.cells.set(x+','+y,{x,y,id,n,p}));const z=m.cells.get('0,0');if(z)m.nm=z.n;return true}
/* ---------- 화면 ---------- */
const amPhoto=t=>arcPo(t.p);
function amTile(t){const c=!t.x&&!t.y;return `<button type="button" class="arc-c a bmp-t${c?' c':''}" data-act="bmp-t" data-x="${t.x}" data-y="${t.y}" style="--x:${t.x};--y:${t.y}" aria-label="${esc(dnS(t.n))}${c?', 지도의 가운데':''}"><span class="ph"${arcBg(amPhoto(t))}></span><span class="cap"><b>${esc(dnS(t.n))}</b></span></button>`}
async function amPaint(e,s){ARC.pk=null;const id=amStart(ARC.id);
 if(!id){e.innerHTML=amHead('','')+`<div class="bmp-0"><p>좋아하는 배우를 한 명 고르면<br>함께 연기한 배우들이 그 곁으로 모여요.</p><button type="button" class="ds-btn" data-act="bmp-pick">가운데에 놓을 배우 고르기</button></div>`;return}
 AM.c=id;AM.far=false;const m=amGet(id);if(!m.b.has('0,0')){e.innerHTML=amHead('','')+'<p class="arc-e ld">지도를 펼치는 중</p>';let err=false;try{await amLoad(id,0,0)}catch(x){err=true;AM.err=/rate_limited/.test(String(x&&x.message))}
  if(s!==ARC.seq)return;
  if(err){e.innerHTML=amHead('','')+(AM.err?'<p class="arc-e">오늘은 지도를 충분히 둘러봤어요. 내일 다시 펼쳐 주세요</p>':arcFail());return}
  if(m.none){AM.m.delete(id);e.innerHTML=amHead('','')+`<div class="bmp-0"><p>이 배우의 지도는 아직 준비 중이에요.<br>지금은 한국 배우의 지도를 볼 수 있어요.</p><button type="button" class="ds-btn" data-act="bmp-pick">다른 배우 고르기</button></div>`;return}}
 AM.nm=m.nm;try{sessionStorage.setItem('dc_amap_c',id)}catch(x){}
 e.innerHTML=amHead(`${fmt(m.n)}명`,`<b>${esc(dnS(m.nm))}</b> 님과 함께한 작품이 많고 비중이 클수록 가까이 있어요.`)+`<div class="bmp-v" id="amV" tabindex="0" aria-label="배우 지도. 밀어서 둘러볼 수 있어요"><div class="bmp-in" id="amIn"></div></div><canvas class="bmp-far" id="amFar" hidden aria-label="지도 전체. 누르면 그 자리로 가까이 가요"></canvas>
 <div class="bmp-bt"><nav class="ds-seg" aria-label="지도 크기"><button type="button" data-act="bmp-z" data-k="near" class="on" aria-current="true">가까이</button><button type="button" data-act="bmp-z" data-k="far">전체</button></nav><button type="button" class="ds-btn sec sm" data-act="bmp-c">가운데로</button></div>`;
 AM.k='';amSize();const p=AM.at[id]||[0,0];amGo(p[0],p[1],false);amFill()}
const amHead=(n,t)=>`<header class="arc-hd bmp-hd"><h1>보물지도 <small>${n}</small></h1>${n?'<button type="button" class="ds-btn sec sm" data-act="bmp-pick">배우 바꾸기</button>':''}</header>${t?`<p class="arc-tl no-xl">${t}</p>`:''}`;
/* 한 화면에 네 칸 반. 가장자리에 걸린 칸이 옆으로 더 있다는 표시 */
function amSize(){const v=document.getElementById('amV'),m=amMap();if(!v||!m)return;const w=v.clientWidth,g=6,t=Math.round(w/4.4)-g;AM.w=t+g;AM.h=Math.round(t*4/3)+g;const i=document.getElementById('amIn');i.style.setProperty('--w',AM.w+'px');i.style.setProperty('--h',AM.h+'px');i.style.setProperty('--r',m.r);i.style.width=(2*m.r+1)*AM.w+g+'px';i.style.height=(2*m.r+1)*AM.h+g+'px'}
const amXY=()=>{const v=document.getElementById('amV'),m=amMap();return [(v.scrollLeft+v.clientWidth/2-3)/AM.w-m.r-.5,(v.scrollTop+v.clientHeight/2-3)/AM.h-m.r-.5]};
function amGo(x,y,sm){const v=document.getElementById('amV'),m=amMap();if(!v||!m)return;const o={left:(x+m.r+.5)*AM.w+3-v.clientWidth/2,top:(y+m.r+.5)*AM.h+3-v.clientHeight/2};if(sm&&!matchMedia('(prefers-reduced-motion:reduce)').matches)v.scrollTo({...o,behavior:'smooth'});else{v.scrollLeft=o.left;v.scrollTop=o.top}}
/* 보이는 묶음만 받아 그리고, 두 묶음 넘게 멀어진 것은 화면에서 뺌(받은 것은 기억) */
function amFill(){const v=document.getElementById('amV'),i=document.getElementById('amIn'),m=amMap();if(!v||!i||!m||AM.far)return;const c=AM.c,[x,y]=amXY(),hx=v.clientWidth/2/AM.w,hy=v.clientHeight/2/AM.h,B=q=>Math.round(q/AMK),R=B(m.r+3.9),cl=q=>Math.max(-R,Math.min(R,q));AM.at[c]=[x,y];
 const x0=cl(B(x-hx)),x1=cl(B(x+hx)),y0=cl(B(y-hy)),y1=cl(B(y+hy));
 for(let a=x0;a<=x1;a++)for(let b=y0;b<=y1;b++){const k=a+','+b;let d=i.querySelector(`[data-b="${k}"]`);
  if(!d){d=document.createElement('div');d.className='bmp-b';d.dataset.b=k;i.appendChild(d)}
  if(m.b.has(k)){if(!d.dataset.ok){d.dataset.ok='1';let h='';for(let p=a*AMK-4;p<=a*AMK+4;p++)for(let q=b*AMK-4;q<=b*AMK+4;q++){const t=m.cells.get(p+','+q);if(t)h+=amTile(t)}d.innerHTML=h}}
  else if(!d.dataset.w){d.dataset.w='1';let h='';for(let p=a*AMK-4;p<=a*AMK+4;p++)for(let q=b*AMK-4;q<=b*AMK+4;q++)if(Math.max(Math.abs(p),Math.abs(q))<=m.r)h+=`<i class="bmp-t sk" style="--x:${p};--y:${q}"></i>`;d.innerHTML=h;
   amLoad(c,a,b).then(ok=>{if(AM.c===c&&ok)amFill()}).catch(er=>{if(/rate_limited/.test(String(er&&er.message))){if(!AM.lim){AM.lim=1;toast('오늘은 지도를 충분히 둘러봤어요. 내일 이어서 볼 수 있어요')}}else setTimeout(()=>{delete d.dataset.w;if(AM.c===c)amFill()},4000)})}}
 i.querySelectorAll('.bmp-b').forEach(d=>{const [a,b]=d.dataset.b.split(',').map(Number);if(a<x0-1||a>x1+1||b<y0-1||b>y1+1)d.remove()});
 const S=amSeen(),n=S.size;for(let p=Math.ceil(x-hx+.3);p<=x+hx-.3;p++)for(let q=Math.ceil(y-hy+.3);q<=y+hy-.3;q++){const t=m.cells.get(p+','+q);if(t)S.add(t.id)}if(S.size!==n)amSave();
 const z=document.querySelector('[data-act="bmp-c"]');if(z)z.classList.toggle('off',Math.abs(x)<1&&Math.abs(y)<1)}
/* ---------- 전체: 둘러본 자리만 얼굴이 나타남. 얼굴은 이미 받은 칸만 씀 ---------- */
function amFar(){const c=document.getElementById('amFar'),m=amMap();if(!c||!m)return;const b=c.getBoundingClientRect(),W=b.width,H=b.height,d=Math.min(devicePixelRatio||1,3),N=2*m.r+1,w=Math.min(W/N,H/N/1.1),h=Math.min(w*1.35,H/N);c.width=W*d;c.height=H*d;const g=c.getContext('2d');g.scale(d,d);const X=(W-w*N)/2,Y=(H-h*N)/2,css=getComputedStyle(c),v=n=>css.getPropertyValue(n).trim(),S=amSeen();AM.f={X,Y,w,h};
 const box=(x,y,k)=>[X+(x+m.r)*w+k,Y+(y+m.r)*h+k,w-2*k,h-2*k],G=Math.max(.4,w*.06);
 g.fillStyle=v('--ds-info');for(let x=-m.r;x<=m.r;x++)for(let y=-m.r;y<=m.r;y++){const r=Math.max(Math.abs(x),Math.abs(y));g.globalAlpha=.26-.19*r/m.r;g.fillRect(...box(x,y,G))}g.globalAlpha=1;
 const cur=AM.f;m.cells.forEach(t=>{const on=S.has(t.id),u=(amPhoto(t)||'').replace(/\/w\d+\//,'/w185/'),im=AM.im[u]||(AM.im[u]=new Image()),dr=()=>{if(AM.f!==cur||!AM.far)return;const [x,y,a,z]=box(t.x,t.y,G),q=im.naturalWidth,k=q*z/a;g.globalAlpha=on?1:.3;try{g.drawImage(im,0,Math.max(0,(im.naturalHeight-k)*.2),q,Math.min(k,im.naturalHeight),x,y,a,z)}catch(e){}g.globalAlpha=1;if(!t.x&&!t.y){g.strokeStyle=v('--ds-info');g.lineWidth=2;g.strokeRect(x-1,y-1,a+2,z+2)}};if(im.complete&&im.naturalWidth)dr();else{im.addEventListener('load',dr,{once:true});if(!im.src)im.src=u}})}
function amZoom(far){const e=document.getElementById('arc'),m=amMap();if(!m||AM.far===far)return;AM.far=far;document.getElementById('amV').hidden=far;document.getElementById('amFar').hidden=!far;e.querySelectorAll('[data-act="bmp-z"]').forEach(b=>{const on=(b.dataset.k==='far')===far;b.classList.toggle('on',on);on?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current')});
 const n=[...m.cells.values()].filter(t=>amSeen().has(t.id)).length;e.querySelector('.arc-tl').innerHTML=far?`이 지도에서 <b>${fmt(n)}명</b>을 만났어요. 누르면 그 자리로 가요.`:`<b>${esc(dnS(m.nm))}</b> 님과 함께한 작품이 많고 비중이 클수록 가까이 있어요.`;
 if(far)amFar();else{amSize();const p=AM.at[AM.c]||[0,0];amGo(p[0],p[1],false);amFill()}try{track('amap_zoom',{m:{far}})}catch(x){}}
/* ---------- 배우를 누르면 ---------- */
async function amOpen(t){const a=dnS(AM.nm),b=dnS(t.n),c=AM.c,self=t.id===c,ph=`<span class="ph"${arcBg(ckSz(amPhoto(t),'w500'))}></span>`,go=`<a class="ds-btn wide" href="#a/${encodeURIComponent(t.n)}~${t.id}" data-act="arc-lk">배우 페이지 보기</a>`;
 try{track('amap_tile',{m:{c,id:t.id,r:Math.max(Math.abs(t.x),Math.abs(t.y))}})}catch(x){}
 dSheet(`${b} 님`,`<div class="bmp-s" data-id="${t.id}"><div class="bmp-sh">${ph}<p id="amWhy" class="no-xl">${self?'이 지도의 가운데에 있어요. 바깥으로 갈수록 인연이 먼 배우예요.':'함께한 작품을 찾는 중이에요'}</p></div><div id="amWk"></div>${go}${self?'':`<button type="button" class="ds-btn sec wide" data-act="bmp-mv" data-id="${t.id}">이 배우를 가운데로</button>`}</div>`);
 if(self)return;let d=null;try{d=await rpc('amap_pair',{p_a:c,p_b:t.id})}catch(x){}
 const s=document.querySelector(`#dSheet .bmp-s[data-id="${t.id}"]`);if(!s)return;const y=s.querySelector('#amWhy');
 if(!d){y.textContent='함께한 작품을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요';return}
 y.innerHTML=d.n?`${esc(a)} 님과 <b>함께한 작품 ${d.n}편</b>${d.lead?'<br>둘 다 앞자리 배역으로 나온 작품이 있어요':''}`:d.via?`아직 함께한 작품은 없어요.<br>두 사람 모두 <b>${esc(dnS(d.via.n))}</b> 님과 함께 연기했어요`:'아직 함께한 작품은 없어요.<br>여러 배우를 건너 이어져 있어요';
 if(d.w.length)s.querySelector('#amWk').innerHTML=d.w.slice(0,4).map(w=>`<button type="button" class="bmp-w" data-act="arc-w" data-m="${w.m==='movie'?'movie':'tv'}" data-id="${+w.id}"><b>${esc(w.t)}</b><span>${w.y?w.y+', ':''}${w.m==='movie'?'영화':'드라마'}</span></button>`).join('')+(d.n>4?`<p class="arc-sp">이 밖에 ${d.n-4}편이 더 있어요</p>`:'')}
function amPick(){const F=arcFavs('a').slice(0,9);fbOpen({t:'누구를 가운데에 놓을까요?',ph:'배우 이름',k:'amap',hint:F.length?`<div class="fb-g">${F.map(f=>fbCard({id:+f.ref,n:f.label,img:arcFace(f.label,''),sub:'내 최애'},`data-act="bmp-mv" data-id="${+f.ref}"`)).join('')}</div>`:'<p class="fb-e">좋아하는 배우의 이름을 적어 주세요</p>',run:async q=>fbGrid(await fbFind(q,'a'),x=>fbCard(x,`data-act="bmp-mv" data-id="${x.id}"`))})}
/* ---------- 잇기 ---------- */
if(amOn&&ARC_ON){
 const ps=arcParse;arcParse=function(h){const m=/^amap(?:\/(\d{1,12}))?$/.exec(h||'');return m?{v:'map',id:+m[1]||0}:ps(h)};
 const pt=arcPaint;arcPaint=async function(){if(ARC.v!=='map')return pt.apply(this,arguments);return amPaint(arcEl(),++ARC.seq)};
 const un=ui2Name;ui2Name=function(h){const m=/^amap(?:\/(\d+))?$/.exec(h||'');if(!m)return un.apply(this,arguments);const x=AM.m.get(+m[1]||AM.c);return x&&x.nm?dnS(x.nm)+' 지도':'보물지도'};
 /* 입구 1: 배우 도감 */
 const li=arcList;arcList=function(e){li.apply(this,arguments);if(ARC.v!=='people')return;const h=e.querySelector('.arc-hd'),f=arcFavs('a')[0];if(h)h.insertAdjacentHTML('beforebegin',`<button type="button" class="bmp-in1" data-act="arc-go" data-h="amap${f&&+f.ref?'/'+(+f.ref):''}"><b>보물지도</b><span>${f?`${esc(dnS(f.label))} 님 곁에는 누가 있을까`:'함께한 작품으로 이어진 배우들'}</span><i aria-hidden="true">›</i></button>`)};
 /* 입구 2: 배우 페이지 "자주 함께한 배우" */
 const lc=loadCostars;loadCostars=async function(pid,name){await lc.apply(this,arguments);const b=document.querySelector('#costar:not([hidden])'),k=b&&PAGE&&PAGE.pid===pid&&b.querySelector('.co');if(k&&!b.querySelector('.bmp-ln')&&/^[가-힣 ]+$/.test(name))k.insertAdjacentHTML('afterend',`<a class="ds-btn sec wide bmp-ln" href="#amap/${+pid}">${esc(dnS(name))} 님의 보물지도 보기</a>`)};
 document.addEventListener('scroll',ev=>{if(ev.target.id!=='amV'||AM.raf)return;AM.raf=requestAnimationFrame(()=>{AM.raf=0;amFill()})},true);
 addEventListener('resize',()=>{if(ARC.v!=='map'||!document.getElementById('amV'))return;const p=AM.at[AM.c]||[0,0];if(AM.far)amFar();else{amSize();amGo(p[0],p[1],false);amFill()}});
 /* 마우스로도 끌어서 움직임 */
 let dr=null;document.addEventListener('pointerdown',e=>{const v=e.pointerType==='mouse'&&e.target.closest&&e.target.closest('#amV');if(v)dr={v,x:e.clientX,y:e.clientY,l:v.scrollLeft,t:v.scrollTop,m:0}});
 document.addEventListener('pointermove',e=>{if(!dr)return;const x=e.clientX-dr.x,y=e.clientY-dr.y;if(Math.abs(x)+Math.abs(y)>6)dr.m=1;if(dr.m){dr.v.scrollLeft=dr.l-x;dr.v.scrollTop=dr.t-y}});
 document.addEventListener('pointerup',()=>{if(dr&&dr.m)AM.no=Date.now();dr=null});
 document.addEventListener('click',e=>{const f=e.target.closest('#amFar');if(f&&AM.f){const b=f.getBoundingClientRect(),m=amMap(),q=(p,o,w)=>Math.max(-m.r,Math.min(m.r,Math.floor((p-o)/w)-m.r));AM.at[AM.c]=[q(e.clientX-b.left,AM.f.X,AM.f.w),q(e.clientY-b.top,AM.f.Y,AM.f.h)];amZoom(false);return}
  const b=e.target.closest('[data-act^="bmp-"]');if(!b)return;const a=b.dataset.act;e.preventDefault();
  if(a==='bmp-t'){if(Date.now()-(AM.no||0)<80)return;const t=amMap()&&amMap().cells.get(b.dataset.x+','+b.dataset.y);if(t)amOpen(t);return}
  if(a==='bmp-z'){amZoom(b.dataset.k==='far');return}
  if(a==='bmp-c'){AM.at[AM.c]=[0,0];if(AM.far)amZoom(false);else amGo(0,0,true);return}
  if(a==='bmp-pick'){amPick();return}
  if(a==='bmp-mv'){fbClose();dSheetClose();const id=+b.dataset.id;delete AM.at[id];if(id===AM.c&&ARC.v==='map'){if(AM.far)amZoom(false);amGo(0,0,true);return}try{track('amap_center',{m:{id}})}catch(x){}hashGo('amap/'+id)}})}
