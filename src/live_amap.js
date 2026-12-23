/* @load 20261223-0730 배우 보물지도(12/22 David "최애를 가운데 두고 펼치기" → 같은 날 "박스보다 노드와 선, 6단계면 만난다는 느낌"). 규칙은 docs/rules/2026-12-23-actor-map.md
   얼굴이 노드, 함께한 작품이 선. 서버 amap_net이 가운데 배우의 1단계 10명, 2단계 20명까지, amap_path가 두 배우를 잇는 가장 짧은 길을 줌. 점수와 전체 목록은 받지 않음
   주소 #amap, #amap/배우번호, #amap/배우번호/배우번호(두 배우를 잇는 길). 지금은 꺼 둠: 기기 하나만 켜기 ?amap=1, 끄기 ?amap=0, 모두에게 켜기 AMAP_ON=true */
const AMAP_ON=false;
const AM={c:0,to:0,nm:'',m:new Map(),p:new Map(),q:new Map(),N:[],L:[],pos:new Map(),sel:0,demo:0};
const amOn=(()=>{try{const v=new URLSearchParams(location.search).get('amap');if(v==='1'||v==='0')localStorage.setItem('dc_amap',v);const s=localStorage.getItem('dc_amap');return s==='1'||(AMAP_ON&&s!=='0')}catch(e){return AMAP_ON}})();
const amCalm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function amStart(id){if(id)return id;try{const l=+sessionStorage.getItem('dc_amap_c');if(l)return l}catch(e){}const f=arcFavs('a').map(x=>+x.ref).filter(Boolean);return f[0]||0}
/* 받는 중이면 진행 중인 약속을, 받은 것은 그대로(최근 12개) 돌려줌 */
function amGet(M,k,fn,a){if(M.has(k))return Promise.resolve(M.get(k));if(!AM.q.has(k))AM.q.set(k,rpc(fn,a).then(d=>{if(d&&!d.none){M.set(k,d);if(M.size>12)M.delete(M.keys().next().value)}return d}).finally(()=>AM.q.delete(k)));return AM.q.get(k)}
const amNet=c=>amGet(AM.m,c,'amap_net',{p_center:c}),amPath=(a,b)=>amGet(AM.p,a+'/'+b,'amap_path',{p_a:a,p_b:b});
const amT=n=>({id:n[0],n:n[1],p:n[2],d:n[3]}),amK=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
/* ---------- 화면 틀 ---------- */
const amPhoto=t=>arcPo(t.p);
const amHead=(on,t)=>`<header class="arc-hd bmp-hd"><h1>보물지도</h1>${on?'<button type="button" class="ds-btn sec sm" data-act="bmp-pick" data-k="c">배우 바꾸기</button>':''}</header>${t?`<p class="arc-tl no-xl">${t}</p>`:''}`;
const amMsg=(t,b)=>amHead('','')+`<div class="bmp-0"><p>${t}</p><button type="button" class="ds-btn" data-act="bmp-pick" data-k="c">${b}</button></div>`;
async function amPaint(e,s){ARC.pk=null;cancelAnimationFrame(AM.raf);AM.raf=0;const id=amStart(ARC.id),to=ARC.id?ARC.to||0:0;
 if(!id){e.innerHTML=amMsg('좋아하는 배우를 한 명 고르면<br>함께 연기한 배우들과 선으로 이어져요.','가운데에 놓을 배우 고르기');return}
 const M=to?AM.p:AM.m,k=to?id+'/'+to:id;let d=M.get(k);
 if(!d){if(!e.querySelector('#amG'))e.innerHTML=amHead('','')+'<p class="arc-e ld">선을 잇는 중</p>';let err=null;try{d=await(to?amPath(id,to):amNet(id))}catch(x){err=x}if(s!==ARC.seq)return;
  if(err){e.innerHTML=amHead('','')+(/rate_limited/.test(String(err&&err.message))?'<p class="arc-e">오늘은 지도를 충분히 둘러봤어요. 내일 다시 펼쳐 주세요</p>':arcFail());return}
  if(to&&!d){AM.c=id;const x=AM.m.get(id);AM.nm=x?x.n[0][1]:'';e.innerHTML=amMsg('그 배우까지는 아직 이을 수 없어요.<br>지금은 한국 배우끼리 이어 볼 수 있어요.','다른 배우까지 이어 보기').replace('data-k="c"',x?'data-k="to"':'data-k="c"');return}
  if(!d||d.none){e.innerHTML=amMsg('이 배우의 지도는 아직 준비 중이에요.<br>지금은 한국 배우의 지도를 볼 수 있어요.','다른 배우 고르기');return}}
 AM.c=id;AM.to=to;AM.N=d.n.map(amT);AM.nm=AM.N[0].n;AM.sel=0;AM.w=d.w||null;try{sessionStorage.setItem('dc_amap_c',id)}catch(x){}
 AM.L=to?(d.w||[]).map((w,i)=>({a:AM.N[i].id,b:AM.N[i+1].id,t:w.t,s:3})):d.l.map(l=>({a:l[0],b:l[1],t:l[2],s:l[3]}));AM.lk=new Map(AM.L.map(l=>[amK(l.a,l.b),l]));
 to?amPathHTML(e):amNetHTML(e);amLay();amRun(true)}
const amNode=(t,k)=>`<button type="button" class="bmp-n ${k}" data-act="bmp-n" data-id="${t.id}" data-round aria-label="${esc(dnS(t.n))}"><span class="ph" data-round${arcBg(ckSz(amPhoto(t),k==='d2'?'w185':'w342'))}></span><b>${esc(dnS(t.n))}</b></button>`;
function amNetHTML(e){e.innerHTML=amHead(1,`선은 <b>함께한 작품</b>, 가까울수록 비중이 커요`)+`<div class="bmp-g" id="amG"><canvas id="amC" aria-hidden="true"></canvas>${AM.N.map(t=>amNode(t,'d'+t.d)).join('')}</div>
 <div class="bmp-cd no-xl" id="amCd"></div><div class="bmp-bt"><button type="button" class="ds-btn sec" data-act="bmp-mv" id="amMv" disabled>이 배우로 이동</button><button type="button" class="ds-btn sec" data-act="bmp-pick" data-k="to">몇 단계면 만날까?</button></div>`;amCard(0)}
function amPathHTML(e){const n=AM.N,a=dnS(n[0].n),b=dnS(n[n.length-1].n),k=AM.w?AM.w.length:0;
 e.innerHTML=amHead(1,'')+`<div class="bmp-ph no-xl"><p><b>${esc(a)}</b> 님에서 <b>${esc(b)}</b> 님까지</p><strong>${k?k+'단계':'아직 먼 사이'}</strong></div><div class="bmp-g pth" id="amG"><canvas id="amC" aria-hidden="true"></canvas>${n.map((t,i)=>amNode(t,i&&i<n.length-1?'d1':'d0')).join('')}${(AM.w||[]).map((w,i)=>`<button type="button" class="bmp-wl" data-act="arc-w" data-m="${w.m==='movie'?'movie':'tv'}" data-id="${+w.id}" data-i="${i}"><b>${esc(w.t)}</b>${w.y?`<span>${+w.y}</span>`:''}</button>`).join('')}${k?'':'<p class="arc-e">주요 배역으로 함께한 작품만으로는 아직 이어지지 않아요</p>'}</div>
 <div class="bmp-bt"><button type="button" class="ds-btn sec" data-act="bmp-far">멀리 있는 배우 찾기</button><button type="button" class="ds-btn sec" data-act="bmp-pick" data-k="to">다른 배우까지</button></div>`}
/* ---------- 자리 ---------- */
/* 1단계는 가운데 둘레, 2단계는 이어 준 배우의 바깥쪽. 서로 겹치지 않게 밀어냄 */
function amLay(){const g=document.getElementById('amG');if(!g||!AM.N.length)return;const W=g.clientWidth,H=g.clientHeight,c=document.getElementById('amC'),r=Math.min(devicePixelRatio||1,3);AM.W=W;AM.H=H;c.width=W*r;c.height=H*r;c.getContext('2d').setTransform(r,0,0,r,0,0);const P=new Map(),N=AM.N;
 if(AM.to){const k=N.length,z=k>4?.2:.24;g.style.setProperty('--u',Math.min(84,H/k*.66)+'px');N.forEach((t,i)=>{const u=H/k;P.set(t.id,{x:W*(k===2?.5:i%2?1-z:z),y:u*(i+.5)-6})});if(k===2){P.get(N[0].id).x=W*z;P.get(N[1].id).x=W*(1-z)}
  AM.T=P;AM.w&&g.querySelectorAll('.bmp-wl').forEach((b,i)=>{const p=P.get(N[i].id),q=P.get(N[i+1].id);b.style.left=(p.x+q.x)/2+'px';b.style.top=(p.y+q.y)/2+'px'});return}
 const S=Math.max(.8,Math.min(1.7,Math.min(W/393,H/520))),D=[86*S,54*S,34*S];g.style.setProperty('--s',S);
 const cap=W*H<393*430*S*S?16:20,F=N.filter(t=>t.d===1),B=N.filter(t=>t.d===2).slice(0,cap);AM.hid=new Set(N.filter(t=>t.d===2&&!B.includes(t)).map(t=>t.id));g.querySelectorAll('.bmp-n').forEach(b=>{b.hidden=AM.hid.has(+b.dataset.id)});
 const lk=(a,b)=>AM.lk.has(amK(a,b)),O=[F[0]],left=F.slice(1);while(left.length){const l=O[O.length-1];let i=left.findIndex(t=>lk(l.id,t.id));O.push(left.splice(i<0?0:i,1)[0])}
 const cx=W/2,cy=H/2-6,rx=W/2,ry=H/2,Q=[];O.forEach((t,i)=>{const a=-Math.PI/2+.35+i/O.length*2*Math.PI,f=.5+.02*F.indexOf(t);t.a=a;Q.push({t,k:1,tx:cx+Math.cos(a)*rx*f,ty:cy+Math.sin(a)*ry*f})});
 const kid=new Map();B.forEach(t=>{const p=O.find(o=>lk(o.id,t.id)&&!((kid.get(o.id)||0)>1))||O.find(o=>lk(o.id,t.id))||O[0],n=kid.get(p.id)||0;kid.set(p.id,n+1);t.par=p.id;const a=p.a+[-.52,.52,0,-.9,.9][n%5]*Math.PI/O.length+n*.003;Q.push({t,k:2,tx:cx+Math.cos(a)*rx*1.02,ty:cy+Math.sin(a)*ry*1.02})});
 Q.push({t:N[0],k:0,tx:cx,ty:cy});Q.forEach(q=>{q.x=q.tx;q.y=q.ty});const nm=16*S;
 for(let i=0;i<260;i++){const u=i<200?.06:.02;Q.forEach(q=>{q.x+=(q.tx-q.x)*u;q.y+=(q.ty-q.y)*u});
  for(let a=0;a<Q.length;a++)for(let b=a+1;b<Q.length;b++){const p=Q[a],q=Q[b],dx=q.x-p.x||.3+b*.01,dy=(q.y-p.y)*.86||.2+a*.01,l=Math.hypot(dx,dy)||1,m=(D[p.k]+D[q.k])/2+nm;if(l<m){const v=(m-l)/2/l,x=dx*v,y=dy*v;if(p.k){p.x-=x;p.y-=y}if(q.k){q.x+=x;q.y+=y}}}
  Q.forEach(q=>{if(!q.k){q.x=cx;q.y=cy;return}const h=D[q.k]/2+6;q.x=Math.max(h,Math.min(W-h,q.x));q.y=Math.max(h-2,Math.min(H-h-nm,q.y))})}
 Q.forEach(q=>P.set(q.t.id,{x:q.x,y:q.y}));AM.T=P}
/* ---------- 그리기: 선은 캔버스, 얼굴은 버튼. 처음엔 가운데(또는 방금 있던 자리)에서 퍼져 나감 ---------- */
function amRun(open){const g=document.getElementById('amG');if(!g)return;cancelAnimationFrame(AM.raf);const el=new Map([...g.querySelectorAll('.bmp-n')].map(b=>[+b.dataset.id,b])),c=AM.T.get(AM.c),old=AM.pos,from=new Map(),calm=amCalm(),cs=getComputedStyle(g),col={i:cs.getPropertyValue('--ds-info').trim(),s:cs.getPropertyValue('--ds-cta').trim()},x=document.getElementById('amC').getContext('2d');
 AM.T.forEach((p,id)=>from.set(id,open&&!calm?old.get(id)||old.get(AM.c)||c:p));const t0=performance.now();AM.t1=open?t0:-1e6;const dur=AM.to?500*AM.L.length+300:900,cur=new Map();let last=0;AM.demoAt=t0+dur+500;AM.demo=0;
 const ease=v=>1-Math.pow(1-v,3),draw=now=>{const G=document.getElementById('amG');if(G!==g||ARC.v!=='map'){AM.raf=0;return}
  if(calm||(!amOff()&&now-last>30)){last=now;const k=Math.max(0,Math.min(1,open&&!calm?(now-t0)/dur:1)),v=ease(AM.to?1:k);
   AM.T.forEach((p,id)=>{const b=el.get(id);if(!b||b.hidden)return;const f=from.get(id),z=calm||AM.to?0:Math.min(1,k)*(id===AM.c?1:2.4),q={x:f.x+(p.x-f.x)*v+Math.sin(now/1500+id)*z,y:f.y+(p.y-f.y)*v+Math.cos(now/1900+id*1.7)*z};cur.set(id,q);b.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-50%)`});
   AM.pos=cur;amLines(x,cur,col,k,now);
   if(AM.to){const d=open?(now-t0)/500:99;AM.N.forEach((t,i)=>el.get(t.id).classList.toggle('in',calm||d>=i-.1));g.querySelectorAll('.bmp-wl').forEach((b,i)=>b.classList.toggle('in',calm||d>=i+.6))}
   else if(!calm&&!AM.sel&&!amShut()&&now>AM.demoAt){AM.demoAt=now+2600;amTour()}}
  if(calm){AM.raf=0;return}/* 길 화면은 다 그리면 멈춤 */if(AM.to&&(!open||now-t0>dur+900)&&last===now){AM.raf=0;return}AM.raf=requestAnimationFrame(draw)};draw(t0)}
function amLines(x,P,col,k,now){x.clearRect(0,0,AM.W,AM.H);const on=AM.sel||AM.demo,R=on?amRoute(on):[],hot=new Set(R.slice(1).map((id,i)=>amK(R[i],id))),line=(p,q,f)=>{x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f);x.stroke()};x.lineCap='round';
 if(AM.to){const d=(now-AM.t1)/500;AM.L.forEach((l,i)=>{const p=P.get(l.a),q=P.get(l.b);if(!p||!q)return;x.strokeStyle=col.i;x.globalAlpha=.18;x.lineWidth=3;line(p,q,1);x.globalAlpha=.95;const f=amCalm()?1:Math.max(0,Math.min(1,d-i));if(f)line(p,q,f)});x.globalAlpha=1;return}
 AM.L.forEach(l=>{const p=P.get(l.a),q=P.get(l.b);if(!p||!q||AM.hid.has(l.a)||AM.hid.has(l.b)||hot.has(amK(l.a,l.b)))return;const c=l.a===AM.c||l.b===AM.c,o=!c&&(amPar(l.a)===l.b||amPar(l.b)===l.a);x.strokeStyle=col.i;x.lineWidth=[0,1,1.6,2.4][l.s]*(c?1:o?.8:.5);x.globalAlpha=(c?.7:o?.42:.13)*k*(on?.45:1);line(p,q,1)});
 for(let i=1;i<R.length;i++){const p=P.get(R[i-1]),q=P.get(R[i]);if(!p||!q)continue;x.strokeStyle=AM.sel?col.s:col.i;x.globalAlpha=1;x.lineWidth=4;line(p,q,1);if(!amCalm()){const f=(now/900+i*.5)%1;x.fillStyle=col.i;x.beginPath();x.arc(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,4,0,7);x.fill()}}x.globalAlpha=1}
/* 작품 화면이나 시트가 위를 덮고 있는 동안은 쉼 */
const amOff=()=>document.hidden||(typeof wpOn==='function'&&wpOn()),amShut=()=>document.querySelector('#dSheet.in,#fbSh');
const amBy=id=>AM.N.find(t=>t.id===id),amPar=id=>{const t=amBy(id);return t&&t.par};
const amRoute=id=>{const t=amBy(id);return !t||!t.d?[]:t.d===1?[AM.c,id]:[AM.c,t.par,id]};
/* 손대기 전에는 이어진 길을 하나씩 비춰 줌. 누르면 멈춤 */
function amTour(){const A=AM.N.filter(t=>t.d&&!AM.hid.has(t.id)),F=A.filter(t=>t.d===1),B=A.filter(t=>t.d===2);AM.ti=(AM.ti||0)+1;const i=AM.ti,t=i%3===0&&B.length?B[(i*7)%B.length]:F[i%F.length];AM.demo=t.id;amMark(t.id);amCard(t.id)}
function amMark(id){const g=document.getElementById('amG'),R=new Set(amRoute(id));if(!g)return;g.classList.toggle('sel',!!AM.sel);g.querySelectorAll('.bmp-n').forEach(b=>{const n=+b.dataset.id;b.classList.toggle('hot',R.has(n));b.classList.toggle('pick',!!AM.sel&&n===AM.sel);b.setAttribute('aria-pressed',n===AM.sel)})}
function amCard(id){const c=document.getElementById('amCd');if(!c)return;const R=amRoute(id),mv=document.getElementById('amMv');if(mv){mv.disabled=!AM.sel;mv.dataset.id=AM.sel||''}AM.sel?c.setAttribute('aria-live','polite'):c.removeAttribute('aria-live');
 if(!R.length){c.innerHTML='<p>얼굴을 누르면 어떤 작품으로 이어졌는지 보여요</p>';return}
 let h=`<b>${esc(dnS(amBy(R[0]).n))}</b>`;for(let i=1;i<R.length;i++){const l=AM.lk.get(amK(R[i-1],R[i]));h+=`<i>${esc(l?l.t:'')}</i><b>${esc(dnS(amBy(R[i]).n))}</b>`}
 c.innerHTML=`<em>${R.length-1}단계</em><p class="ln">${h}</p>${AM.sel?`<button type="button" class="ds-btn sec sm" data-act="bmp-o" data-id="${AM.sel}">자세히</button>`:''}`}
/* ---------- 배우를 누르면 ---------- */
async function amOpen(t){const a=dnS(AM.nm),b=dnS(t.n),c=AM.c,self=t.id===c,ph=`<span class="ph"${arcBg(ckSz(amPhoto(t),'w500'))}></span>`,go=`<a class="ds-btn wide" href="#a/${encodeURIComponent(t.n)}~${t.id}" data-act="arc-lk">배우 페이지 보기</a>`;
 try{track('amap_tile',{m:{c,id:t.id,r:t.d||0}})}catch(x){}
 dSheet(`${b} 님`,`<div class="bmp-s" data-id="${t.id}"><div class="bmp-sh">${ph}<p id="amWhy" class="no-xl">${self?'이 지도의 가운데에 있어요. 선을 따라가면 함께 연기한 배우를 만나요.':'함께한 작품을 찾는 중이에요'}</p></div><div id="amWk"></div>${go}${self?'':`<button type="button" class="ds-btn sec wide" data-act="bmp-mv" data-id="${t.id}">이 배우를 가운데로</button>`}</div>`);
 if(self)return;let d=null;try{d=await rpc('amap_pair',{p_a:c,p_b:t.id})}catch(x){}
 const s=document.querySelector(`#dSheet .bmp-s[data-id="${t.id}"]`);if(!s)return;const y=s.querySelector('#amWhy');
 if(!d){y.textContent='함께한 작품을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요';return}
 y.innerHTML=d.n?`${esc(a)} 님과 <b>함께한 작품 ${d.n}편</b>${d.lead?'<br>둘 다 앞자리 배역으로 나온 작품이 있어요':''}`:d.via?`아직 함께한 작품은 없어요.<br>두 사람 모두 <b>${esc(dnS(d.via.n))}</b> 님과 함께 연기했어요`:'아직 함께한 작품은 없어요.<br>여러 배우를 건너 이어져 있어요';
 if(d.w.length)s.querySelector('#amWk').innerHTML=d.w.slice(0,4).map(w=>`<button type="button" class="bmp-w" data-act="arc-w" data-m="${w.m==='movie'?'movie':'tv'}" data-id="${+w.id}"><b>${esc(w.t)}</b><span>${w.y?w.y+', ':''}${w.m==='movie'?'영화':'드라마'}</span></button>`).join('')+(d.n>4?`<p class="arc-sp">이 밖에 ${d.n-4}편이 더 있어요</p>`:'')}
function amPick(k){const F=arcFavs('a').filter(f=>+f.ref&&(k!=='to'||+f.ref!==AM.c)).slice(0,9),act=k==='to'?'bmp-to':'bmp-mv';fbOpen({t:k==='to'?`${dnS(AM.nm)} 님에서 누구까지 이어 볼까요?`:'누구를 가운데에 놓을까요?',ph:'배우 이름',k:'amap',hint:F.length?`<div class="fb-g">${F.map(f=>fbCard({id:+f.ref,n:f.label,img:arcFace(f.label,''),sub:'내 최애'},`data-act="${act}" data-id="${+f.ref}"`)).join('')}</div>`:`<p class="fb-e">${k==='to'?'한국 배우의 이름을 적어 주세요':'좋아하는 배우의 이름을 적어 주세요'}</p>`,run:async q=>fbGrid(await fbFind(q,'a'),x=>fbCard(x,`data-act="${act}" data-id="${x.id}"`))})}
/* 세 단계 이상 떨어진 배우 한 명을 서버가 골라 줌 */
async function amFar(b){if(AM.busy)return;const c=AM.c,s=ARC.seq;AM.busy=1;b.disabled=true;try{const d=await rpc('amap_path',{p_a:c,p_b:null});if(s!==ARC.seq||ARC.v!=='map'||amOff())return;if(!d||!d.w){toast('지금은 찾지 못했어요. 한 번 더 눌러 주세요');return}const z=d.n[d.n.length-1][0];AM.p.set(c+'/'+z,d);hashGo('amap/'+c+'/'+z)}catch(x){toast(/rate_limited/.test(String(x&&x.message))?'오늘은 충분히 찾아봤어요. 내일 이어서 찾을 수 있어요':'지금은 찾지 못했어요. 한 번 더 눌러 주세요')}finally{AM.busy=0;b.disabled=false}}
/* ---------- 잇기 ---------- */
if(amOn&&ARC_ON){
 const re=/^amap(?:\/(\d{1,12})(?:\/(\d{1,12}))?)?$/;
 const ps=arcParse;arcParse=function(h){const m=re.exec(h||'');if(!m)return ps(h);ARC.to=+m[2]||0;return {v:'map',id:+m[1]||0}};
 const pt=arcPaint;arcPaint=async function(){if(ARC.v!=='map')return pt.apply(this,arguments);return amPaint(arcEl(),++ARC.seq)};
 const un=ui2Name;ui2Name=function(h){const m=re.exec(h||'');if(!m)return un.apply(this,arguments);if(m[2]){const p=AM.p.get(m[1]+'/'+m[2]);return p?dnS(p.n[p.n.length-1][1])+'까지':'보물지도'}const x=AM.m.get(+m[1]||AM.c);return x?dnS(x.n[0][1])+' 지도':'보물지도'};
 /* 입구 1: 배우 도감 */
 const li=arcList;arcList=function(e){li.apply(this,arguments);if(ARC.v!=='people')return;const h=e.querySelector('.arc-hd'),f=arcFavs('a')[0];if(h)h.insertAdjacentHTML('beforebegin',`<button type="button" class="bmp-in1" data-act="arc-go" data-h="amap${f&&+f.ref?'/'+(+f.ref):''}"><b>보물지도</b><span>${f?`${esc(dnS(f.label))} 님 곁에는 누가 있을까`:'함께한 작품으로 이어진 배우들'}</span><i aria-hidden="true">›</i></button>`)};
 /* 입구 2: 배우 페이지 "자주 함께한 배우" */
 const lc=loadCostars;loadCostars=async function(pid,name){await lc.apply(this,arguments);const b=document.querySelector('#costar:not([hidden])'),k=b&&PAGE&&PAGE.pid===pid&&b.querySelector('.co');if(k&&!b.querySelector('.bmp-ln')&&/^[가-힣 ]+$/.test(name))k.insertAdjacentHTML('afterend',`<a class="ds-btn sec wide bmp-ln" href="#amap/${+pid}">${esc(dnS(name))} 님의 보물지도 보기</a>`)};
 addEventListener('resize',()=>{const g=document.getElementById('amG');if(ARC.v!=='map'||!g||(g.clientWidth===AM.W&&g.clientHeight===AM.H))return;amLay();amRun(false)});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="bmp-"]');if(!b){if(AM.sel&&e.target.closest('#amG')&&!AM.to){AM.sel=0;AM.demo=0;AM.demoAt=performance.now()+4000;amMark(0);amCard(0);if(amCalm())amRun(false)}return}const a=b.dataset.act,id=+b.dataset.id;e.preventDefault();
  if(a==='bmp-n'){const t=amBy(id);if(!t)return;if(AM.to||!t.d||AM.sel===id){amOpen(t);return}AM.sel=id;AM.demo=0;amMark(id);amCard(id);if(amCalm())amRun(false);try{track('amap_node',{m:{c:AM.c,id,d:t.d}})}catch(x){}return}
  if(a==='bmp-o'){const t=amBy(id);if(t)amOpen(t);return}
  if(a==='bmp-pick'){amPick(b.dataset.k);return}
  if(a==='bmp-far'){amFar(b);return}
  if(a==='bmp-to'){fbClose();if(id===AM.c){toast('같은 배우예요. 다른 배우를 골라 주세요');return}try{track('amap_to',{m:{c:AM.c,id}})}catch(x){}hashGo('amap/'+AM.c+'/'+id);return}
  if(a==='bmp-mv'){fbClose();dSheetClose();if(!id)return;try{track('amap_center',{m:{id}})}catch(x){}hashGo('amap/'+id)}})}
