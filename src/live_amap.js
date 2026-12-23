/* @load 20261223-0730 배우 배우 지도(12/22 David "최애를 가운데 두고 펼치기" → 같은 날 "박스보다 노드와 선, 6단계면 만난다는 느낌"). 규칙은 docs/rules/2026-12-23-actor-map.md
   얼굴이 노드, 함께한 작품이 선. 끌거나 누르면 그 배우가 가운데로 오고 둘레가 이어서 채워짐(12/22 PT David "애플 워치 격자보기처럼"). 서버 amap_net이 가운데 배우의 1단계 10명, 2단계 20명까지, amap_path가 두 배우를 잇는 가장 짧은 길을 줌. 점수와 전체 목록은 받지 않음
   주소 #amap, #amap/배우번호, #amap/배우번호/배우번호(두 배우를 잇는 길). 12/23 David: 모두에게 열림. 기기 하나만 끄기 ?amap=0, 모두 끄기 AMAP_ON=false */
const AMAP_ON=true;
const AM={c:0,to:0,nm:'',m:new Map(),p:new Map(),q:new Map(),r:new Map(),N:[],L:[],lk:new Map(),hot:null,G:null};
const amOn=(()=>{try{const v=new URLSearchParams(location.search).get('amap');if(v==='1'||v==='0')localStorage.setItem('dc_amap',v);const s=localStorage.getItem('dc_amap');return s==='1'||(AMAP_ON&&s!=='0')}catch(e){return AMAP_ON}})();
const amCalm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function amStart(id){if(id)return id;try{const l=+sessionStorage.getItem('dc_amap_c');if(l)return l}catch(e){}const f=arcFavs('a').map(x=>+x.ref).filter(Boolean);return f[0]||0}
/* 받는 중이면 진행 중인 약속을, 받은 것은 그대로(최근 12개) 돌려줌 */
function amGet(M,k,fn,a,re){if(!re&&M.has(k))return Promise.resolve(M.get(k));if(!AM.q.has(k))AM.q.set(k,rpc(fn,a).then(d=>{if(d&&!d.none){M.delete(k);M.set(k,d);if(M.size>12)M.delete(M.keys().next().value)}return d}).finally(()=>AM.q.delete(k)));return AM.q.get(k)}
/* keep: 화면에 있던 배우들(첫 번째는 방금 전 가운데). 그들과의 관계도 함께 받아 지도가 끊기지 않음 */
function amNet(c,keep){const d=AM.m.get(c),re=!!(keep&&keep.length&&!(d&&d.n.some(n=>n[0]===keep[0])));return amGet(AM.m,c,'amap_net',re?{p_center:c,p_keep:keep}:{p_center:c},re)}
const amPath=(a,b)=>amGet(AM.p,a+'/'+b,'amap_path',{p_a:a,p_b:b});
const amT=n=>({id:n[0],n:n[1],p:n[2],d:n[3]}),amK=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
/* ---------- 화면 틀 ---------- */
const amPhoto=t=>arcPo(t.p);
let amHead=(on,t)=>`<header class="arc-hd bmp-hd"><h1>배우 지도</h1>${on?'<button type="button" class="ds-btn sec sm" data-act="bmp-pick" data-k="c">배우 바꾸기</button>':''}</header>${t?`<p class="arc-tl no-xl">${t}</p>`:''}`;
const amMsg=(t,b)=>amHead('','')+`<div class="bmp-0"><p>${t}</p><button type="button" class="ds-btn" data-act="bmp-pick" data-k="c">${b}</button></div>`;
const amRate=x=>/rate_limited/.test(String(x&&x.message));
async function amPaint(e,s){ARC.pk=null;const id=amStart(ARC.id),to=ARC.id?ARC.to||0:0,G=AM.G;
 if(!to&&G&&G.g.isConnected&&!AM.to&&id){if(id===AM.c&&!G.wait&&G.ok===id){amGo();return}if(G.n.has(id))return amAnchor(id,s)}
 cancelAnimationFrame(AM.raf);AM.raf=0;AM.G=null;
 if(!id){e.innerHTML=amMsg('좋아하는 배우를 한 명 고르면<br>함께 연기한 배우들과 선으로 이어져요.','가운데에 놓을 배우 고르기');return}
 const M=to?AM.p:AM.m;let d=M.get(to?id+'/'+to:id);
 if(!d){e.innerHTML=amHead('','')+'<p class="arc-e ld">선을 잇는 중</p>';let err=null;try{d=await(to?amPath(id,to):amNet(id))}catch(x){err=x}if(s!==ARC.seq)return;
  if(err){e.innerHTML=amHead('','')+(amRate(err)?'<p class="arc-e">오늘은 지도를 충분히 둘러봤어요. 내일 다시 펼쳐 주세요</p>':arcFail());return}
  if(to&&!d){AM.c=id;const x=AM.m.get(id);AM.nm=x?x.n[0][1]:'';e.innerHTML=amMsg('그 배우까지는 아직 이을 수 없어요.<br>함께한 작품이 더 쌓이면 길이 생겨요.','다른 배우까지 이어 보기').replace('data-k="c"',x?'data-k="to"':'data-k="c"');return}
  if(!d||d.none){e.innerHTML=amMsg('이 배우의 지도는 아직 준비 중이에요.<br>함께한 작품이 더 쌓이면 지도가 열려요.','다른 배우 고르기');return}}
 AM.c=id;AM.to=to;AM.hot=null;AM.N=d.n.map(amT);AM.nm=AM.N[0].n;AM.w=d.w||null;try{sessionStorage.setItem('dc_amap_c',id)}catch(x){}
 if(to){AM.L=(d.w||[]).map((w,i)=>({a:AM.N[i].id,b:AM.N[i+1].id}));amPathHTML(e);amPathLay();amPathRun(true)}else{amNetHTML(e);amBegin(d)}}
/* 얼굴 아래 이름. 원어와 한글이 함께 있거나 긴 외국 이름은 두 줄로(12/23) */
const amLb=n=>{const d=dnS(n),m=/^(.+?)\s*\((.+)\)$/.exec(d);if(m)return esc(m[1])+'<br>'+esc(m[2]);const i=d.length>9?d.lastIndexOf(' '):-1;return i>0?esc(d.slice(0,i))+'<br>'+esc(d.slice(i+1)):esc(d)};
const amFace=(t,k)=>`<span class="ph" data-round${arcBg(ckSz(amPhoto(t),k))}></span><b data-n="${esc(t.n)}">${amLb(t.n)}</b>`;
const amNode=(t,k)=>`<button type="button" class="bmp-n ${k}" data-act="bmp-n" data-id="${t.id}" data-round aria-label="${esc(dnS(t.n))}">${amFace(t,'w342')}</button>`;
function amNetHTML(e){e.innerHTML=amHead(1,'선은 <b>함께한 작품</b>, 얼굴을 누르면 그 배우가 내 북극성이 돼요')+`<div class="bmp-g net" id="amG"><canvas id="amC" aria-hidden="true"></canvas></div>
 <div class="bmp-cd no-xl" id="amCd"></div><div class="bmp-bt"><a class="ds-btn sec" id="amPg" data-act="arc-lk">배우 페이지</a><button type="button" class="ds-btn sec" data-act="bmp-pick" data-k="to">몇 단계면 만날까?</button></div>`}
function amPathHTML(e){const n=AM.N,a=dnS(n[0].n),b=dnS(n[n.length-1].n),k=AM.w?AM.w.length:0;
 e.innerHTML=amHead(1,'')+`<div class="bmp-ph no-xl"><p><b>${esc(a)}</b> 님에서 <b>${esc(b)}</b> 님까지</p><strong>${k?k+'단계':'아직 먼 사이'}</strong></div><div class="bmp-g pth" id="amG"><canvas id="amC" aria-hidden="true"></canvas>${n.map((t,i)=>amNode(t,i&&i<n.length-1?'d1':'d0')).join('')}${(AM.w||[]).map((w,i)=>`<button type="button" class="bmp-wl" data-act="arc-w" data-m="${w.m==='movie'?'movie':'tv'}" data-id="${+w.id}" data-i="${i}"><b>${esc(w.t)}</b>${w.y?`<span>${+w.y}</span>`:''}</button>`).join('')}${k?'':'<p class="arc-e">주요 배역으로 함께한 작품만으로는 아직 이어지지 않아요</p>'}</div>
 <div class="bmp-bt"><button type="button" class="ds-btn sec" data-act="bmp-far">멀리 있는 배우 찾기</button><button type="button" class="ds-btn sec" data-act="bmp-pick" data-k="to">다른 배우까지</button></div>`}
function amCanvas(){const g=document.getElementById('amG'),c=document.getElementById('amC'),r=Math.min(devicePixelRatio||1,3),W=Math.max(g.clientWidth,120),H=Math.max(g.clientHeight,120),x=c.getContext('2d'),cs=getComputedStyle(g);c.width=W*r;c.height=H*r;x.setTransform(r,0,0,r,0,0);x.lineCap='round';AM.W=W;AM.H=H;return {g,x,W,H,i:cs.getPropertyValue('--ds-info').trim(),cta:cs.getPropertyValue('--ds-cta').trim()}}
/* 작품 화면이나 시트가 위를 덮고 있는 동안은 쉼 */
const amOff=()=>document.hidden||(typeof wpOn==='function'&&wpOn()),amShut=()=>document.querySelector('#dSheet.in,#fbSh');
const amLine=(x,p,q,f)=>{x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f);x.stroke()};
/* ---------- 두 배우를 잇는 길 ---------- */
function amPathLay(){const V=amCanvas(),N=AM.N,k=N.length,W=V.W,u=(V.H-26)/k,z=k>4?.2:.24,P=new Map();V.g.style.setProperty('--u',Math.min(84,u*.66)+'px');N.forEach((t,i)=>P.set(t.id,{x:W*(i%2?1-z:z),y:u*(i+.5)-6}));AM.V=V;AM.T=P;
 V.g.querySelectorAll('.bmp-n').forEach(b=>{const q=P.get(+b.dataset.id);b.style.transform=`translate(${q.x}px,${q.y}px) translate(-50%,-50%)`});
 V.g.querySelectorAll('.bmp-wl').forEach((b,i)=>{const p=P.get(N[i].id),q=P.get(N[i+1].id);b.style.left=(p.x+q.x)/2+'px';b.style.top=(p.y+q.y)/2+'px'})}
function amPathRun(open){cancelAnimationFrame(AM.raf);const {g,x,i:ink}=AM.V,t0=performance.now(),calm=!open||amCalm(),end=AM.L.length+1.5,F=[...g.querySelectorAll('.bmp-n')],B=[...g.querySelectorAll('.bmp-wl')];
 const draw=now=>{AM.raf=0;if(!g.isConnected||ARC.v!=='map')return;const d=calm?99:(now-t0)/500;x.clearRect(0,0,AM.W,AM.H);x.strokeStyle=ink;x.lineWidth=3;
  AM.L.forEach((l,i)=>{const p=AM.T.get(l.a),q=AM.T.get(l.b),f=Math.max(0,Math.min(1,d-i));x.globalAlpha=.18;amLine(x,p,q,1);x.globalAlpha=.95;if(f)amLine(x,p,q,f)});x.globalAlpha=1;
  F.forEach((b,i)=>b.classList.toggle('in',d>=i-.1));B.forEach((b,i)=>b.classList.toggle('in',d>=i+.6));if(d<end)AM.raf=requestAnimationFrame(draw)};draw(t0)}
/* ---------- 끌어서 움직이는 지도 ----------
   배우마다 지도 위 자리(x, y)가 있고 화면은 cam이 가리키는 곳을 봄. 가운데는 그대로, 가장자리로 갈수록 좁고 작게 접힘(amFe). 크기는 화면 가운데에서의 거리로만 정함 */
const AMFR=1.15,AMSZ=[86,54,34];
const amFe=(u,v)=>{const r=Math.hypot(u,v),k=1/Math.cbrt(1+Math.pow(r/AMFR,3));return [u*k,v*k,r]};
const amFi=(u,v)=>{const r=Math.min(Math.hypot(u,v),AMFR*.97),k=1/Math.cbrt(1-Math.pow(r/AMFR,3));return [u*k,v*k]};
const amSz=r=>34+52*Math.exp(-Math.pow(r/.52,2));
const amBy=id=>AM.N.find(t=>t.id===id);
/* 가운데 배우에서 id까지: 바로 이어진 선, 없으면 사이의 한 명. 둘레를 받는 중에도 맞도록 실제 선에서 찾음 */
const amRoute=id=>{const c=AM.c,k=(a,b)=>AM.lk.has(amK(a,b)),t=amBy(id);if(id===c)return null;if(k(c,id))return [c,id];const m=[t&&t.par,...AM.N.map(n=>n.id)].find(x=>x&&x!==c&&x!==id&&k(c,x)&&k(x,id));return m?[c,m,id]:null};
/* 두 배우의 관계: sub가 말의 주인공(새 가운데 배우), ot가 상대, m은 사이의 배우. 이름과 작품을 함께 담아 지도가 바뀐 뒤에도 카드에 남음.
   mine은 유저가 고른 것(0이면 저절로 비춰 주는 것), far는 화면에 이어진 선이 없는 사이 */
function amHot(R,mine,sub,pv){const far=!R;if(far){if(!mine||!pv||pv===sub)return null;R=[pv,sub]}const n=R.map(id=>(AM.G.n.get(id)||{t:amBy(id)}).t),e=R.length-1,i=R[0]===sub?0:R[e]===sub?e:-1;if(n.some(t=>!t))return null;
 return {ids:R,mine,far,sub:n[i<0?0:i],ot:n[i===0||i<0?e:0],m:e>1?n[1]:null,x:i<0,t:e>1||far?'':(AM.lk.get(amK(R[0],R[1]))||{}).t||'',r:null}}
/* 자세한 관계(함께한 작품 수, 기간, 둘 다 주요 배역인 작품)는 멈춘 뒤에 한 번 받아 채움 */
const amPair=(a,b)=>amGet(AM.r,amK(a,b),'amap_pair',{p_a:a,p_b:b});
function amRel(){const H=AM.hot;if(!H||!H.mine||H.r||H.ask)return;H.ask=1;amPair(H.ot.id,H.sub.id).then(d=>{H.r=d||{}},()=>{H.r={}}).then(()=>{if(AM.hot===H)amCard()})}
/* 누르기(12/23 David): 처음 누른 배우가 가운데로 와 북극성이 되고, 그다음부터는 한 번 누르면 북극성과의 관계, 같은 배우를 다시 누르면(천천히도 됨) 그 배우가 새 북극성.
   AM.ns는 유저가 스스로 고른 가운데 배우. 저절로 놓인 가운데(오늘의 배우, 최애, 다른 화면에서 연 배우)는 아직 북극성이 아님 */
const amStar=()=>!!AM.c&&AM.ns===AM.c;
const amSel=()=>AM.hot&&AM.hot.tap?AM.hot.sub.id:0,AMHINT='한 번 더 누르면 이 배우가 새 북극성이 돼요';
function amTap(id){const H=amHot(amRoute(id),1,id,AM.c);if(!H)return amMove(id,'tap');H.tap=1;AM.hot=H;AM.G.tour=0;try{track('amap_sel',{m:{id,c:AM.c}})}catch(x){}amCard();amRel();amGo()}
/* 고른 얼굴의 테두리와 안내 한 줄 */
function amMark(G,id){G.n.forEach((o,k)=>{o.el.classList.toggle('sel',k===id);k===id?o.el.setAttribute('aria-pressed','true'):o.el.removeAttribute('aria-pressed')});const t=document.querySelector('#arc .arc-tl');if(!t)return;if(G.tl==null)G.tl=t.textContent;t.textContent=id?AMHINT:amStar()?'얼굴을 누르면 북극성과의 관계가 보여요':G.tl}
function amBegin(d){const V=amCanvas();AM.G={...V,n:new Map(),cam:{x:0,y:0},at:0,foc:AM.c,tour:performance.now()+1600,ti:0,last:0};AM.L=[];V.g.addEventListener('wheel',amWheel,{passive:false});amPlace(d);amCard();amGo()}
function amPlace(d){const G=AM.G,c=G.ok=AM.c,W=G.W,H=G.H,S=G.S=Math.max(.8,Math.min(1.7,Math.min(W/393,H/520))),rx=G.rx=W/2,ry=G.ry=H/2,D=AMSZ.map(v=>v*S),nm=16*S;G.g.style.setProperty('--s',S);
 const N=AM.N=d.n.map(amT);AM.nm=N[0].n;const old=AM.lk;AM.lk=new Map();d.l.forEach(l=>{const k=amK(l[0],l[1]),o=old.get(k);AM.lk.set(k,{a:l[0],b:l[1],t:l[2],s:l[3],k:o?o.k:0})});old.forEach((l,k)=>{if(!AM.lk.has(k)&&l.k>.05){l.out=1;AM.lk.set(k,l)}});
 const lk=(a,b)=>{const l=AM.lk.get(amK(a,b));return l&&!l.out},F=N.filter(t=>t.d===1),B=N.filter(t=>t.d===2).slice(0,(W*H<393*430*S*S?16:20)-(AM.ob&&N.filter(t=>/^[^가-힣]/.test(dnS(t.n))).length>N.length/2?(H<340?9:6):0)),A=G.n.get(c)||{x:0,y:0},ax=A.x,ay=A.y,ang=id=>{const q=G.n.get(id);return q&&!q.out?Math.atan2((q.y-ay)/ry,(q.x-ax)/rx):null},T=2*Math.PI,gap=(a,b)=>Math.abs(((a-b)%T+T*1.5)%T-T/2);
 /* 1단계: 이미 있던 배우는 지금 방향에서 가장 가까운 자리에, 새 배우는 남은 자리에 이어진 배우 곁으로 */
 const n=F.length,pv=G.pv&&F.some(t=>t.id===G.pv)?ang(G.pv):null,a0=pv==null?-Math.PI/2+.35:pv,O=Array(n).fill(null),free=()=>O.map((o,i)=>o?-1:i).filter(i=>i>=0);
 F.filter(t=>ang(t.id)!=null).sort((x,y)=>(y.id===G.pv)-(x.id===G.pv)).forEach(t=>{const a=ang(t.id);O[free().sort((i,j)=>gap(a0+i/n*T,a)-gap(a0+j/n*T,a))[0]]=t});
 const left=F.filter(t=>!O.includes(t));for(let i=0;i<n;i++)if(!O[i]){const p=O[(i+n-1)%n];let k=p?left.findIndex(t=>lk(p.id,t.id)):0;O[i]=left.splice(k<0?0:k,1)[0]}
 const /* 이름 자리: h는 두 줄이거나 얼굴보다 넓은 이름만큼 더 띄울 거리, w는 화면 끝에서 이름이 잘리지 않을 반폭 */
  lw=t=>Math.max(...amLb(t.n).split('<br>').map(x=>x.length*(/[a-z]/i.test(x)?6.1:10.5)))*S/2,hx=t=>AM.ob?Math.max(/<br>/.test(amLb(t.n))?6*S:0,(lw(t)-22*S)*.55):0,Q=[{t:N[0],k:0,tx:0,ty:0,h:hx(N[0]),w:0}];O.forEach((t,i)=>{const a=t.a=a0+i/n*T,f=.5+.02*F.indexOf(t);Q.push({t,k:1,tx:Math.cos(a)*rx*f,ty:Math.sin(a)*ry*f,h:hx(t),w:lw(t)})});
 const kid=new Map();B.forEach(t=>{const p=O.find(o=>lk(o.id,t.id)&&!((kid.get(o.id)||0)>1))||O.find(o=>lk(o.id,t.id))||O[0],m=kid.get(p.id)||0;kid.set(p.id,m+1);t.par=p.id;const a=p.a+[-.52,.52,0,-.9,.9][m%5]*Math.PI/n+m*.003;Q.push({t,k:2,tx:Math.cos(a)*rx*1.02,ty:Math.sin(a)*ry*1.02,h:hx(t),w:lw(t)})});
 Q.forEach(q=>{q.x=q.tx;q.y=q.ty});
 for(let i=0;i<260;i++){const u=i<200?.06:.02;Q.forEach(q=>{q.x+=(q.tx-q.x)*u;q.y+=(q.ty-q.y)*u});
  for(let a=0;a<Q.length;a++)for(let b=a+1;b<Q.length;b++){const p=Q[a],q=Q[b],dx=q.x-p.x||.3+b*.01,dy=(q.y-p.y)*.86||.2+a*.01,l=Math.hypot(dx,dy)||1,m=(D[p.k]+D[q.k])/2+nm+p.h+q.h;if(l<m){const v=(m-l)/2/l,x=dx*v,y=dy*v;if(p.k){p.x-=x;p.y-=y}if(q.k){q.x+=x;q.y+=y}}
   /* 나란한 두 이름이 겹치면 옆으로 벌림(가운데 배우는 그대로) */
   if(AM.ob&&i>99&&p.k){const ox=p.w+q.w+4*S-Math.abs(dx),ly=Math.abs(q.y+D[q.k]/2-p.y-D[p.k]/2);if(ox>0&&ly<(p.h||q.h?25:13)*S){const v=ox/2*Math.sign(dx);p.x-=v;q.x+=v}}}
  Q.forEach(q=>{if(!q.k){q.x=q.y=0;return}if(AM.ob){const o=AM.ob(G),dx=q.x-o.x||.1,dy=q.y-o.y||.1,l=Math.hypot(dx,dy),m=(D[q.k]+o.d)/2+nm;if(l<m){q.x+=dx/l*(m-l);q.y+=dy/l*(m-l)}}const h=D[q.k]/2+6,w=Math.max(h,q.w+3);q.x=Math.max(w-rx,Math.min(rx-w,q.x));q.y=Math.max(h+9*S-ry,Math.min(ry-h-nm-q.h*2,q.y))})}
 /* 화면 자리를 지도 자리로 옮기고, 새 배우는 이어 준 배우 곁에서 자라남. 빠지는 배우는 바깥으로 */
 const on=new Set();Q.forEach(q=>{const [u,v]=amFi(q.x/rx,q.y/ry),x=ax+u*rx,y=ay+v*ry,id=q.t.id;on.add(id);let o=G.n.get(id);if(!o||o.out===2){const f=G.n.get(q.t.par)||G.n.get(c)||{x:ax,y:ay};o={x:f.x,y:f.y,a:0,el:amEl(q.t)};G.n.set(id,o)}o.t=q.t;o.tx=x;o.ty=y;o.out=0});
 G.n.forEach((o,id)=>{if(on.has(id)||o.out)return;o.out=1;o.tx=ax+(o.x-ax)*1.5;o.ty=ay+(o.y-ay)*1.5});
 /* 화면 읽기와 키보드: 가운데 배우를 알리고, 지도 안에 있던 초점은 새 가운데로 */
 G.n.forEach((o,id)=>id===c?o.el.setAttribute('aria-current','true'):o.el.removeAttribute('aria-current'));const fc=document.activeElement;if(fc&&fc.classList.contains('bmp-n'))G.n.get(c).el.focus({preventScroll:true});
 const pg=document.getElementById('amPg');if(pg)pg.href=`#a/${encodeURIComponent(AM.nm)}~${c}`}
function amEl(t){const b=document.createElement('button');b.type='button';b.className='bmp-n';b.dataset.act='bmp-n';b.dataset.id=t.id;b.setAttribute('data-round','');b.setAttribute('data-noprs','');b.setAttribute('aria-label',dnS(t.n));b.innerHTML=amFace(t,'w185');AM.G.g.appendChild(b);return b}
/* 다른 배우를 가운데로: 먼저 그쪽으로 움직이고, 둘레는 받는 대로 채움 */
async function amAnchor(id,s){const G=AM.G,again=id===AM.c,pv=again?G.pv:AM.c,R=again?null:amRoute(id);clearTimeout(AM.wt);G.whl=0;G.tour=0;G.pv=pv;G.wait=1;if(!again)G.hb=AM.hot=amHot(R,1,id,pv);AM.c=id;G.slid=0;clearTimeout(G.sl);try{sessionStorage.setItem('dc_amap_c',id)}catch(x){}amCard();amRel();amGo();
 let d=null,er=null;try{d=await amNet(id,amKeep(pv,R))}catch(x){er=x;d=AM.m.get(id)}
 if(s!==ARC.seq||G!==AM.G)return;G.wait=0;
 if(!d||d.none){toast(amRate(er)?'오늘은 지도를 충분히 둘러봤어요. 내일 이어서 볼 수 있어요':'이 배우의 둘레를 불러오지 못했어요');AM.hot=G.hb=null;AM.c=G.ok;try{sessionStorage.setItem('dc_amap_c',G.ok)}catch(x){}amHash(G.ok);amCard();amGo();return}
 if(G.g.clientWidth!==G.W||G.g.clientHeight!==G.H)Object.assign(G,amCanvas());
 amPlace(d);amCard();amGo();if(G.drag&&G.foc!==id)amSoon(G.foc)}
const amKeep=(pv,R)=>pv?[pv,...(R&&R[2]?[R[1]]:[])]:null;
/* 끄는 동안 한 배우가 가운데에 잠깐 머물면 놓기 전에 그 배우의 둘레를 받아 이어서 채움. 스쳐 지나간 배우는 받지 않음 */
function amSoon(id){const G=AM.G;clearTimeout(G.sl);if(id===AM.c)return;G.sl=setTimeout(async()=>{const ok=()=>G===AM.G&&G.g.isConnected&&ARC.v==='map'&&G.drag&&!G.wait&&G.foc===id&&id!==AM.c;if(!ok())return;const pv=AM.c;let d=null;try{d=await amNet(id,amKeep(pv,amRoute(id)))}catch(x){return}if(!d||d.none||!ok()||AM.c!==pv)return;
 const R=amRoute(id);G.hb=AM.hot=amHot(R,1,id,pv);G.pv=pv;G.slid=1;AM.c=id;try{sessionStorage.setItem('dc_amap_c',id)}catch(x){}amPlace(d);amCard();amGo()},130)}
/* ---------- 그리기: 선은 캔버스, 얼굴은 버튼 ---------- */
function amGo(){if(!AM.raf&&AM.G)AM.raf=requestAnimationFrame(amTick)}
function amTick(now){AM.raf=0;const G=AM.G;if(!G||!G.g.isConnected||ARC.v!=='map')return;const calm=amCalm(),dt=G.last?Math.min(60,now-G.last):33,busy=G.drag||now<(G.bz||0);
 if(!calm&&(amOff()||(!busy&&dt<30))){if(amOff())G.last=now;AM.raf=requestAnimationFrame(amTick);return}G.last=now;
 const e=t=>calm?1:1-Math.exp(-dt/t),kx=e(190),ka=e(170),kc=e(120),z=calm||busy?0:1;let mv=0;
 if(!G.age)G.age=now;const fl=calm?0:Math.min(1,(now-G.age)/1500)*2;
 G.n.forEach((o,id)=>{const dx=(o.tx-o.x)*kx,dy=(o.ty-o.y)*kx;o.x+=dx;o.y+=dy;mv=Math.max(mv,Math.abs(dx)+Math.abs(dy));o.a+=((o.out?0:1)-o.a)*ka;if(o.out&&o.a<.03){o.el.remove();G.n.delete(id)}});
 const A=G.n.get(AM.c);if(A&&!G.drag&&!G.whl){const dx=(A.x-G.cam.x)*kc,dy=(A.y-G.cam.y)*kc;G.cam.x+=dx;G.cam.y+=dy;mv=Math.max(mv,Math.abs(dx)+Math.abs(dy))}if(mv>.25)G.bz=now+120;
 let best=null,br=9;const cx=G.W/2,cy=G.H/2-6*G.S;
 G.n.forEach((o,id)=>{const [u,v,r]=amFe((o.x-G.cam.x)/G.rx,(o.y-G.cam.y)/G.ry);o.r=r;const w=r<.02?0:fl;o.px=cx+u*G.rx+Math.sin(now/1500+id)*w;o.py=cy+v*G.ry+Math.cos(now/1900+id*1.7)*w;if(!o.out&&r<br){br=r;best=id}
  const k=amSz(r)*G.S/(86*G.S),f=11+3*Math.exp(-Math.pow(r/.35,2)),st=o.el.style;st.transform=`translate(${o.px.toFixed(1)}px,${o.py.toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(3)})`;st.opacity=(o.a*Math.max(0,Math.min(1,(2.3-r)/.7))).toFixed(2);const zi=Math.max(1,Math.round(60-r*30));if(o.z!==zi)st.zIndex=o.z=zi;const lb=(f*G.S/12/k).toFixed(2);if(o.lb!==lb)st.setProperty('--k',o.lb=lb)});
 if(best&&best!==G.foc){G.foc=best;if(G.drag){try{typeof ui2Hap==='function'&&ui2Hap()}catch(x){}}if(G.drag||G.whl){if(best!==AM.c)AM.hot=amHot(amRoute(best),1,best,AM.c);else AM.hot=G.hb||null;amCard()}if(G.drag)amSoon(best)}
 if(G.fe!==G.foc){const o=G.n.get(G.fe),q=G.n.get(G.foc);if(o)o.el.classList.remove('foc');if(q){q.el.classList.add('foc');if(!q.big){q.big=1;const im=new Image(),u=ckSz(amPhoto(q.t),'w342');im.onload=()=>{q.el.querySelector('.ph').style.backgroundImage=`url("${u}")`};im.src=u}}G.fe=G.foc}
 const se=amSel(),sk=se+(amStar()?'*':'');if(G.se!==sk){amMark(G,se);G.g.classList.toggle('ns',amStar());G.se=sk}
 amDraw(G,now,ka,calm);
 if(G.tour&&now>G.tour&&!calm&&!amShut()){G.tour=now+2700;amTour(G)}
 if(!calm)AM.raf=requestAnimationFrame(amTick)}
/* 어느 두 배우든 함께한 작품이 있으면 선. 화면 가운데에 가까운 배우의 선이 밝아짐 */
function amDraw(G,now,ka,calm){const x=G.x,H=AM.hot,hk=new Set(H&&!H.far?H.ids.slice(1).map((id,i)=>amK(H.ids[i],id)):[]);x.clearRect(0,0,G.W,G.H);x.strokeStyle=G.i;
 AM.lk.forEach((l,k)=>{const p=G.n.get(l.a),q=G.n.get(l.b);l.k+=((l.out?0:1)-l.k)*ka;if(l.out&&(l.k<.03||!p||!q)){AM.lk.delete(k);return}if(!p||!q||hk.has(k))return;const m=Math.min(p.r,q.r),M=Math.max(p.r,q.r),g=Math.exp(-Math.pow(m/.3,2)),b=[0,.17,.22,.28][l.s]*(m>.85?.6:1);x.globalAlpha=(b+g*.5)*(H&&H.mine?.75:1)*l.k*Math.min(p.a,q.a)*Math.max(0,Math.min(1,(2.3-M)/.7));x.lineWidth=[0,1,1.5,2.1][l.s]*(.8+.45*g);amLine(x,{x:p.px,y:p.py},{x:q.px,y:q.py},1)});
 if(H&&!H.far)for(let i=1;i<H.ids.length;i++){const p=G.n.get(H.ids[i-1]),q=G.n.get(H.ids[i]);if(!p||!q)continue;const P={x:p.px,y:p.py},Q={x:q.px,y:q.py};x.globalAlpha=Math.min(p.a,q.a);x.strokeStyle=H.mine?G.cta:G.i;x.lineWidth=3.6;amLine(x,P,Q,1);if(!calm){const f=(now/1000+i*.5)%1;x.fillStyle=G.i;x.beginPath();x.arc(P.x+(Q.x-P.x)*f,P.y+(Q.y-P.y)*f,3.6,0,7);x.fill()}}x.globalAlpha=1}
/* 손대기 전에는 이어진 길을 하나씩 비춰 줌. 가운데가 아닌 배우끼리의 선도 섞음 */
function amTour(G){const F=AM.N.filter(t=>t.d===1),B=AM.N.filter(t=>t.d===2&&G.n.has(t.id)),X=[...AM.lk.values()].filter(l=>!l.out&&F.some(t=>t.id===l.a)&&F.some(t=>t.id===l.b)),i=G.ti++,k=i%3;AM.hot=amHot(k===1&&X.length?[X[(i*5)%X.length].a,X[(i*5)%X.length].b]:k===2&&B.length?amRoute(B[(i*7)%B.length].id):amRoute(F[(i*3)%F.length].id),0,AM.c);amCard()}
/* 아래 칸: 새 가운데 배우를 주인공으로, 방금 전 배우와 무엇을 함께했는지. "1단계" 같은 말은 두 배우를 잇는 화면에서만 */
const amYrs=d=>d.y0?`, ${d.y0===d.y1?d.y0:d.y0+'~'+d.y1}`:'';
function amSay(H){const o=esc(dnS(H.ot.n)),d=H.r||{},W=d.w||[];
 if(d.n){const L=W.filter(w=>w.l),q=w=>esc(w.t);return [H.x?`함께한 작품 <b>${d.n}편</b>${amYrs(d)}`:`${o} 님과 함께한 작품 <b>${d.n}편</b>${amYrs(d)}`,d.n===1?q(W[0])+(L.length?', 둘 다 주요 배역':''):L.length?'둘 다 주요 배역: '+L.map(q).join(', '):W.map(q).join(', ')]}
 if(H.t)return [H.x?'함께한 작품':`${o} 님과 함께한 작품`,esc(H.t)];
 const v=H.m?H.m.n:d.via&&d.via.n;if(d.n===0)return [`${o} 님과 아직 함께한 작품은 없어요`,v?`${esc(dnS(v))} 님이 두 사람 모두와 연기했어요`:'여러 배우를 건너 이어져 있어요'];
 return v?[`${o} 님과는 ${esc(dnS(v))} 님으로 이어져요`,'']:H.r?['함께한 작품을 불러오지 못했어요','']:[`${o} 님과의 관계를 찾는 중이에요`,'']}
function amCard(){const c=document.getElementById('amCd'),H=AM.hot;if(!c)return;H&&H.mine&&!(AM.G&&AM.G.drag)?c.setAttribute('aria-live','polite'):c.removeAttribute('aria-live');
 const [a,b]=H?amSay(H):['함께 연기한 배우들이 둘레에 있어요','선을 누르면 두 사람의 작품이 보여요'];
 c.innerHTML=`<div><strong>${H?esc(dnS(H.sub.n))+(H.x?', '+esc(dnS(H.ot.n)):''):esc(dnS(AM.nm))}</strong><p>${a}</p><p class="w">${b}</p></div>${H&&H.mine?'<button type="button" class="ds-btn sec sm" data-act="bmp-o">자세히</button>':''}`}
/* 손가락 자리가 가리키는 지도 위 거리(가운데 기준). 잡은 배우가 손가락에 붙어 따라오게 */
function amAt(x,y){const G=AM.G,q=G.g.getBoundingClientRect(),k=q.width/G.W||1;let u=((x-q.left)/k-G.W/2)/G.rx,v=((y-q.top)/k-(G.H/2-6*G.S))/G.ry;const l=Math.hypot(u,v),m=AMFR*.92;if(l>m){u*=m/l;v*=m/l}const f=amFi(u,v);return [f[0]*G.rx,f[1]*G.ry]}
/* 끌기와 놓기. 놓으면 밀던 방향의 가장 가까운 배우가 가운데로 */
function amNear(x,y){const G=AM.G;let b=0,m=1e9;G.n.forEach((o,id)=>{if(o.out)return;const d=Math.hypot((o.x-x)/G.rx,(o.y-y)/G.ry);if(d<m){m=d;b=id}});return b}
function amDrop(vx,vy){const G=AM.G;if(!G||!G.g.isConnected||ARC.v!=='map')return;const id=amNear(G.cam.x-vx*160,G.cam.y-vy*160);const sl=G.slid;G.drag=null;G.whl=0;G.slid=0;clearTimeout(G.sl);AM.no=Date.now();if(id&&id!==AM.c)amMove(id,'drag');else if(sl){AM.hot=G.hb;amMove(AM.c,'drag');amCard();amRel()}else{AM.hot=G.hb||null;amCard()}amGo()}
function amMove(id,how){AM.ns=id;try{track('amap_center',{m:{id,c:AM.c,how}})}catch(x){}/* 끄는 동안 가운데가 바뀌었다가 처음 배우로 돌아오면 주소가 그대로라 직접 옮김 */if(ARC.id===id&&id!==AM.c&&AM.G&&!AM.to)amAnchor(id,++ARC.seq);else amHash(id)}
/* 지도 안에서 옮겨 다닌 것은 뒤로 가기에 쌓지 않음. 뒤로는 지도에 들어오기 전 화면 */
function amHash(id){const u=typeof UI2==='object'&&AM.G&&!AM.to?UI2:{},b=u.busy;u.busy=true;try{hashGo('amap/'+id)}finally{u.busy=b}}
function amWheel(e){e.preventDefault();const G=AM.G;if(!G||AM.to||G.drag)return;G.tour=0;G.whl=1;G.cam.x+=e.deltaX;G.cam.y+=e.deltaY;clearTimeout(AM.wt);AM.wt=setTimeout(()=>{if(AM.G===G&&G.whl)amDrop(0,0)},180);amGo()}
/* 빈 곳을 누르면 가장 가까운 선. 가운데가 아닌 두 배우의 관계도 볼 수 있음 */
function amPickLine(px,py){const G=AM.G;let b=null,m=16;AM.lk.forEach(l=>{const p=G.n.get(l.a),q=G.n.get(l.b);if(l.out||!p||!q)return;const dx=q.px-p.px,dy=q.py-p.py,t=Math.max(0,Math.min(1,((px-p.px)*dx+(py-p.py)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(p.px+dx*t-px,p.py+dy*t-py);if(d<m){m=d;b=l}});return b}
/* ---------- 배우를 누르면 ---------- */
async function amOpen(t,f,m){const c=f?f.id:AM.c,a=dnS(f?f.n:AM.nm),b=dnS(t.n),self=t.id===c,ph=`<span class="ph"${arcBg(ckSz(amPhoto(t),'w500'))}></span>`,go=`<a class="ds-btn wide" href="#a/${encodeURIComponent(t.n)}~${t.id}" data-act="arc-lk">배우 페이지 보기</a>`;
 try{track('amap_tile',{m:{c,id:t.id,r:t.d||0}})}catch(x){}
 dSheet(`${b} 님`,`<div class="bmp-s" data-id="${t.id}"><div class="bmp-sh">${ph}<p id="amWhy" class="no-xl">${self?'이 지도의 가운데에 있어요. 선을 따라가면 함께 연기한 배우를 만나요.':'함께한 작품을 찾는 중이에요'}</p></div><div id="amWk"></div>${go}${t.id===AM.c?'':`<button type="button" class="ds-btn sec wide" data-act="bmp-mv" data-id="${t.id}">이 배우를 북극성으로</button>`}</div>`);
 if(self)return;let d=null;try{d=await amPair(c,t.id)}catch(x){}
 const s=document.querySelector(`#dSheet .bmp-s[data-id="${t.id}"]`);if(!s)return;const y=s.querySelector('#amWhy');
 if(!d){y.textContent='함께한 작품을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요';return}
 y.innerHTML=d.n?`${esc(a)} 님과 <b>함께한 작품 ${d.n}편</b><br>${amYrs(d).slice(2)}`:d.via?`아직 함께한 작품은 없어요.<br>두 사람 모두 <b>${esc(dnS(m?m.n:d.via.n))}</b> 님과 함께 연기했어요`:'아직 함께한 작품은 없어요.<br>여러 배우를 건너 이어져 있어요';
 if(d.w.length)s.querySelector('#amWk').innerHTML=d.w.slice(0,4).map(w=>`<button type="button" class="bmp-w" data-act="arc-w" data-m="${w.m==='movie'?'movie':'tv'}" data-id="${+w.id}"><b>${esc(w.t)}</b><span>${w.l?'둘 다 주요 배역, ':''}${w.y?w.y+', ':''}${w.m==='movie'?'영화':'드라마'}</span></button>`).join('')+(d.n>4?`<p class="arc-sp">이 밖에 ${d.n-4}편이 더 있어요</p>`:'')}
function amPick(k){const F=arcFavs('a').filter(f=>+f.ref&&(k!=='to'||+f.ref!==AM.c)).slice(0,9),act=k==='to'?'bmp-to':'bmp-mv';fbOpen({t:k==='to'?`${dnS(AM.nm)} 님에서 누구까지 이어 볼까요?`:'누구를 북극성으로 놓을까요?',ph:'배우 이름',k:'amap',hint:F.length?`<div class="fb-g">${F.map(f=>fbCard({id:+f.ref,n:f.label,img:arcFace(f.label,''),sub:'내 최애'},`data-act="${act}" data-id="${+f.ref}"`)).join('')}</div>`:`<p class="fb-e">${k==='to'?'이어 보고 싶은 배우의 이름을 적어 주세요':'좋아하는 배우의 이름을 적어 주세요'}</p>`,run:async q=>fbGrid(await fbFind(q,'a'),x=>fbCard(x,`data-act="${act}" data-id="${x.id}"`))})}
/* 세 단계 이상 떨어진 배우 한 명을 서버가 골라 줌 */
async function amFar(b){if(AM.busy)return;const c=AM.c,s=ARC.seq;AM.busy=1;b.disabled=true;try{const d=await rpc('amap_path',{p_a:c,p_b:null});if(s!==ARC.seq||ARC.v!=='map'||amOff())return;if(!d||!d.w){toast('지금은 찾지 못했어요. 한 번 더 눌러 주세요');return}const z=d.n[d.n.length-1][0];AM.p.set(c+'/'+z,d);hashGo('amap/'+c+'/'+z)}catch(x){toast(/rate_limited/.test(String(x&&x.message))?'오늘은 충분히 찾아봤어요. 내일 이어서 찾을 수 있어요':'지금은 찾지 못했어요. 한 번 더 눌러 주세요')}finally{AM.busy=0;b.disabled=false}}
/* ---------- 잇기 ---------- */
if(amOn&&ARC_ON){
 const re=/^amap(?:\/(\d{1,12})(?:\/(\d{1,12}))?)?$/;
 const ps=arcParse;arcParse=function(h){const m=re.exec(h||'');if(!m)return ps(h);ARC.to=+m[2]||0;return {v:'map',id:+m[1]||0}};
 const pt=arcPaint;arcPaint=async function(){if(ARC.v!=='map')return pt.apply(this,arguments);return amPaint(arcEl(),++ARC.seq)};
 const un=ui2Name;ui2Name=function(h){const m=re.exec(h||'');if(!m)return un.apply(this,arguments);if(m[2]){const p=AM.p.get(m[1]+'/'+m[2]);return p?dnS(p.n[p.n.length-1][1])+'까지':'배우 지도'}const x=AM.m.get(+m[1]||AM.c);return x?dnS(x.n[0][1])+' 지도':'배우 지도'};
 /* 입구 1: 배우 도감 */
 const li=arcList;arcList=function(e){li.apply(this,arguments);if(ARC.v!=='people')return;const h=e.querySelector('.arc-hd'),f=arcFavs('a')[0];if(h)h.insertAdjacentHTML('beforebegin',`<button type="button" class="bmp-in1" data-act="arc-go" data-h="amap${f&&+f.ref?'/'+(+f.ref):''}"><b>배우 지도</b><span>${f?`${esc(dnS(f.label))} 님 곁에는 누가 있을까`:'함께한 작품으로 이어진 배우들'}</span><i aria-hidden="true">›</i></button>`)};
 /* 입구 2: 배우 페이지 "자주 함께한 배우" */
 const lc=loadCostars;loadCostars=async function(pid,name){await lc.apply(this,arguments);const b=document.querySelector('#costar:not([hidden])'),k=b&&PAGE&&PAGE.pid===pid&&b.querySelector('.co');if(k&&!b.querySelector('.bmp-ln'))k.insertAdjacentHTML('afterend',`<a class="ds-btn sec wide bmp-ln" href="#amap/${+pid}">${esc(dnS(name))} 님의 배우 지도 보기</a>`)};
 addEventListener('resize',()=>{const g=document.getElementById('amG');if(ARC.v!=='map'||!g||(g.clientWidth===AM.W&&g.clientHeight===AM.H))return;if(AM.to){amPathLay();amPathRun(false);return}const d=AM.m.get(AM.c);if(AM.G&&d&&!AM.G.wait){Object.assign(AM.G,amCanvas());amPlace(d);amGo()}});
 const inG=e=>AM.G&&!AM.to&&e.target.closest&&e.target.closest('#amG.net');let dr=null;
 document.addEventListener('pointerdown',e=>{if(!inG(e)||(e.pointerType==='mouse'&&(e.button||e.ctrlKey))||dr)return;const G=AM.G;clearTimeout(AM.wt);G.whl=0;if(!AM.hot||!AM.hot.mine){AM.hot=null;amCard()}G.tour=0;dr={id:e.pointerId,x:e.clientX,y:e.clientY,v:[]}});
 document.addEventListener('pointermove',e=>{if(!dr||e.pointerId!==dr.id)return;const G=AM.G;if(!G||!G.g.isConnected){dr=null;return}if(e.pointerType==='mouse'&&!e.buttons){dr=null;if(G.drag)amDrop(0,0);return}const x=e.clientX-dr.x,y=e.clientY-dr.y;if(!G.drag){if(Math.hypot(x,y)<9)return;G.drag=1;const a=amAt(e.clientX,e.clientY);dr.gx=G.cam.x+a[0];dr.gy=G.cam.y+a[1];try{G.g.setPointerCapture(e.pointerId)}catch(_){}return}
  const k=G.g.getBoundingClientRect().width/G.W||1;const a=amAt(e.clientX,e.clientY);G.cam.x=dr.gx-a[0];G.cam.y=dr.gy-a[1];dr.v.push([e.timeStamp,e.clientX/k,e.clientY/k]);if(dr.v.length>6)dr.v.shift();amGo()});
 const up=e=>{if(!dr||e.pointerId!==dr.id)return;const v=dr.v,G=AM.G;dr=null;if(!G||!G.drag)return;const a=v[0],b=v[v.length-1],t=a&&b?b[0]-a[0]:0,ok=t>0&&e.timeStamp-b[0]<80;amDrop(ok?(b[1]-a[1])/t:0,ok?(b[2]-a[2])/t:0)};
 document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="bmp-"]'),g=inG(e);if(g&&Date.now()-(AM.no||0)<120){e.preventDefault();return}
  if(!b){if(!g)return;const q=g.getBoundingClientRect(),k=q.width/AM.G.W||1,l=amPickLine((e.clientX-q.left)/k,(e.clientY-q.top)/k);AM.hot=l?amHot([l.a,l.b],1,AM.c):null;amCard();amRel();amGo();return}
  const a=b.dataset.act,id=+b.dataset.id;e.preventDefault();
  if(a==='bmp-n'){if(AM.to||id===AM.c){const t=amBy(id);if(t)amOpen(t);return}const o=AM.G&&AM.G.n.get(id);if(o&&!o.out)!amStar()||amSel()===id?amMove(id,'tap'):amTap(id);return}
  if(a==='bmp-o'){const H=AM.hot;if(H)H.tap||H.x||H===(AM.G||{}).hb?amOpen(H.sub,H.ot,H.m):amOpen(H.ot,H.sub,H.m);return}
  if(a==='bmp-pick'){amPick(b.dataset.k);return}
  if(a==='bmp-far'){amFar(b);return}
  if(a==='bmp-to'){fbClose();if(id===AM.c){toast('같은 배우예요. 다른 배우를 골라 주세요');return}try{track('amap_to',{m:{c:AM.c,id}})}catch(x){}hashGo('amap/'+AM.c+'/'+id);return}
  if(a==='bmp-mv'){fbClose();dSheetClose();if(id)amMove(id,'pick')}})}
