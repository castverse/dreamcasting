/* @load 20261223-2030 아카이브 배우 칸은 배우 지도(12/23 David, 시안 46번 A안 "지도가 곧 도감"). 규칙은 docs/rules/2026-12-23-actor-dex.md
   #actors를 열면 배우 지도가 바로 나오고, 맨 아래 첫 글자를 누르면 그 글자의 배우들이 가운데 배우와 가까운 순서로 모임(amap_letter).
   지도 오른쪽 위 물음표는 뜻밖의 배우(amap_path가 멀리 있는 한 명을 고름). 되돌리기 ADEX_ON=false면 #actors가 예전 목록으로 */
const ADEX_ON=true;
const adxOn=ADEX_ON&&amOn&&ARC_ON;/* 끄면 아카이브 칸과 검색 메뉴 이름도 예전대로(live_root.js, 아래 SALL) */
/* i 고른 글자(''이면 지도), f 몇 번째부터, m 받은 글자, day 최애가 없는 사람의 오늘 배우 */
const ADX={i:'',f:0,m:new Map(),q:new Map(),d:null,pv:null};
const adxRu=()=>typeof RU==='object'&&RU.on;/* 리그에서 들어온 지도는 그대로 */
const adxDial=()=>arcDial([['','전체'],...ARC_INI.map(i=>[i,i])],ADX.i,'이름 첫 글자로 배우 찾기').replace('class="arc-dial"','class="arc-dial adx-d"').replace(/data-act="arc-dial"/g,'data-act="adx-i"');
function adxDialIn(e,to){const o=e.querySelector('.adx-d');if(o)o.remove();e.insertAdjacentHTML('beforeend',adxDial());const d=e.querySelector('.adx-d'),b=d.querySelector('.on');d.scrollLeft=ADX.sl||0;if(b){const l=b.offsetLeft-(d.clientWidth-b.offsetWidth)/2;if(!to||b.offsetLeft<d.scrollLeft||b.offsetLeft+b.offsetWidth>d.scrollLeft+d.clientWidth)d.scrollLeft=l}d.addEventListener('scroll',()=>{ADX.sl=d.scrollLeft},{passive:true})}
/* 외국 배우의 원어 이름은 늦게 올 수 있어 오면 이름만 바꿈 */
function adxNames(L){const e=arcEl(),s=ARC.seq;loadOrig(L).then(ok=>{if(!ok||s!==ARC.seq||ARC.v!=='map')return;let ch=0;e.querySelectorAll('.bmp-n b[data-n]').forEach(b=>{const o=b.innerHTML;b.innerHTML=amLb(b.dataset.n);if(b.innerHTML!==o)ch=1;b.parentElement.setAttribute('aria-label',dnS(b.dataset.n))});if(ADX.i){if(ch)adxLay(0);return}const G=AM.G,d=AM.m.get(AM.c);if(!G)return;/* 이름 길이가 바뀌면 자리도 한 번 다시 */if(ch&&d&&!G.wait&&!G.drag&&!AM.to){amPlace(d);amGo()}amCard()}).catch(()=>{})}
/* ---------- 글자 모임 ---------- */
const adxLim=()=>{const h=innerHeight;return h<700?12:h<780?16:20};
function adxGet(c,i,f){const k=[c,i,f,adxLim()].join('|');if(ADX.m.has(k))return Promise.resolve(ADX.m.get(k));if(!ADX.q.has(k))ADX.q.set(k,rpc('amap_letter',{p_center:c,p_ini:i,p_off:f,p_lim:adxLim()}).then(d=>{if(d&&d.items){ADX.m.set(k,d);if(ADX.m.size>20)ADX.m.delete(ADX.m.keys().next().value)}return d}).finally(()=>ADX.q.delete(k)));return ADX.q.get(k)}
const adxName=x=>x.en||x.n;
const adxLb=x=>x.en?amLb(x.en):amLb(x.n);
async function adxPaint(e,s,c){cancelAnimationFrame(AM.raf);AM.raf=0;AM.G=null;AM.to=0;AM.hot=null;AM.c=c;const i=ADX.i,f=ADX.f,head=t=>`${arcSegHTML('actors')}<header class="arc-hd bmp-hd adx-hd"><h1>${t}</h1></header>`;
 const cn=AM.m.get(c),was=cn?dnS(cn.n[0][1]):'';
 if(!e.querySelector('.adx-l')||!ADX.d){e.innerHTML=head(was?`${esc(was)} 님과 이어진 ${i} 배우`:`${i} 배우`)+'<p class="arc-tl no-xl">가까운 배우부터 안쪽에 모여요</p><div class="arc-e adx-ld">모이는 중</div>';adxDialIn(e,1)}
 let d=null,er=null;try{d=await adxGet(c,i,f)}catch(x){er=x}if(s!==ARC.seq)return;
 /* 가운데 배우가 아직 지도에 없으면 오늘의 배우를 가운데에 두고 모음 */
 if(!d&&!er){const t=await adxDay();if(t&&t!==c&&s===ARC.seq){c=AM.c=ARC.id=t;try{d=await adxGet(c,i,f)}catch(x){er=x}}if(s!==ARC.seq)return}
 if(!d||!d.items||!d.c){ADX.d=null;e.innerHTML=head(`${i} 배우`)+(amRate(er)?'<p class="arc-e adx-ld">오늘은 지도를 충분히 둘러봤어요. 내일 다시 펼쳐 주세요</p>':`<div class="adx-ld">${arcFail()}</div>`);adxDialIn(e,1);return}
 ADX.d=d;AM.nm=d.c[1];const L=d.items,a=L.filter(x=>x.d===1).length,b=L.filter(x=>x.d===2).length,more=f+L.length<d.n;
 /* 이 화면에 보이는 사람 기준으로만 말함 */
 const T=[a?`함께한 배우 ${d.n1}명`:'',b||(a&&d.n2)?`${a?'':'한 사람 '}건너서 ${d.n2}명`:''].filter(Boolean).join(', ')||'더 멀리 있는 배우들';
 e.innerHTML=head(`${esc(dnS(d.c[1]))} 님과 이어진 ${i} 배우`)+`<p class="arc-tl no-xl">가까운 배우부터 안쪽에 모여요</p>
 <div class="bmp-g net adx-l${amStar()?' ns':''}" id="amG"><canvas id="amC" aria-hidden="true"></canvas><button type="button" class="bmp-n foc" data-act="adx-c" data-id="${+d.c[0]}" data-noprs data-round aria-label="${esc(dnS(d.c[1]))}, 지도로 돌아가기"><span class="ph" data-round${arcBg(ckSz(arcPo(d.c[2]),'w342'))}></span><b data-n="${esc(d.c[1])}">${amLb(d.c[1])}</b></button>${L.map((x,k)=>`<button type="button" class="bmp-n" data-act="adx-n" data-k="${k}" data-noprs data-round aria-label="${esc(adxName(x))}"><span class="ph" data-round${arcBg(ckSz(arcPo(x.p),'w185'))}></span><b>${adxLb(x)}</b></button>`).join('')}</div>
 <div class="bmp-cd no-xl" id="amCd"><div><strong>${T}</strong><p class="w2">${a||b?'실선은 함께 연기한 사이, 점선은 다른 배우를 건너 만나는 사이':'아직 선은 없지만 누르면 이 배우의 지도가 열려요'}</p></div>${more||f?`<button type="button" class="ds-btn sec sm" data-act="adx-more" data-f="${more?f+L.length:0}">${more?'더 먼 배우':'처음으로'}</button>`:''}</div>`;
 ADX.cd=e.querySelector('#amCd').innerHTML;adxDialIn(e,1);adxLay(1);adxNames([d.c[1]]);try{track('adx_letter',{m:{c,i,f,n:d.n}})}catch(x){}}
function adxLay(open){const d=ADX.d;if(!d||!document.querySelector('#amG.adx-l'))return;const V=amCanvas(),{g,x,W,H,i:ink}=V,S=Math.max(.8,Math.min(1.7,Math.min(W/393,H/470))),rx=W/2,ry=H/2,L=d.items,D=[80,60,44].map(v=>v*S),n1=Math.min(L.length,L.length<9?L.length:8),B=[...g.querySelectorAll('.bmp-n')];g.style.setProperty('--s',S);
const kf=k=>D[k]/(86*S),fs=k=>(k===2?11.5:12.5)*S/12;
 /* 사람마다 얼굴과 이름을 합친 칸(반폭 w, 얼굴 가운데에서 위 u, 아래 v)이 서로 겹치지 않게. 이름 크기는 실제로 잰 값 */
 const Q=[{k:0,tx:0,ty:0}];L.forEach((t,i)=>{const in1=i<n1,m=in1?n1:L.length-n1,j=in1?i:i-n1,a=-Math.PI/2+(in1?0:Math.PI/m)+j/m*2*Math.PI;Q.push({k:in1?1:2,tx:Math.cos(a)*rx*(in1?.52:.92),ty:Math.sin(a)*ry*(in1?.5:.92)})});
 Q.forEach((q,i)=>{const t=B[i].querySelector('b'),f=fs(q.k),r=D[q.k]/2;q.w=Math.max(r,t.offsetWidth*f/2)+3;q.u=r+(q.k?3:10);q.v=r+6*kf(q.k)+t.offsetHeight*f+2;q.x=q.tx;q.y=q.ty});
 const E=260;for(let i=0;i<E;i++){const u=i<150?.05:i<210?.015:0;Q.forEach(q=>{q.x+=(q.tx-q.x)*u;q.y+=(q.ty-q.y)*u});for(let a=0;a<Q.length;a++)for(let b=a+1;b<Q.length;b++){const p=Q[a],q=Q[b],dx=q.x-p.x||.3+b*.01,cy=(q.y+(q.v-q.u)/2)-(p.y+(p.v-p.u)/2)||.2+a*.01,ox=p.w+q.w-Math.abs(dx),oy=(p.u+p.v+q.u+q.v)/2-Math.abs(cy);if(ox<=0||oy<=0)continue;
   /* 덜 밀어도 되는 쪽으로 밀어냄 */const X=ox<oy,v=(X?ox*Math.sign(dx):oy*Math.sign(cy))*(p.k?.5:1),z=X?'x':'y';if(p.k)p[z]-=v;q[z]+=v}
  Q.forEach(q=>{if(!q.k){q.x=q.y=0;return}q.x=Math.max(q.w+4-rx,Math.min(rx-q.w-4,q.x));q.y=Math.max(q.u+2-ry,Math.min(ry-q.v,q.y))})}
 const P=Q.map(q=>({x:rx+q.x,y:ry+q.y}));B.forEach((b,i)=>{const k=kf(Q[i].k);b.style.zIndex=3-Q[i].k;b.style.setProperty('--k',(fs(Q[i].k)/k).toFixed(2));b.style.transform=`translate(${P[i].x.toFixed(1)}px,${P[i].y.toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(3)})`;if(open&&!amCalm()){b.style.transition='opacity .3s '+(i*22)+'ms';requestAnimationFrame(()=>requestAnimationFrame(()=>{b.style.opacity=1}))}else b.style.opacity=1});
 x.clearRect(0,0,W,H);x.strokeStyle=ink;L.forEach((t,i)=>{if(t.d>2)return;const on=t.id===amSel();x.strokeStyle=on?V.cta:ink;x.globalAlpha=on?1:t.d===1?.75:.38;x.lineWidth=on?3.2:t.d===1?2.4:1.4;x.setLineDash(t.d===1?[]:[2,7]);amLine(x,P[0],P[i+1],1)});x.setLineDash([]);x.globalAlpha=1}
/* 글자 모임에서도 같은 규칙: 북극성이 없으면 누른 배우가 바로 가운데로, 있으면 한 번은 관계, 다시 누르면 새 북극성. 빈 곳을 누르면 처음 카드로 */
function adxSel(x){const c=ADX.d.c,H=x?{ids:[+c[0],+x.id],mine:1,far:1,tap:1,sub:{id:+x.id,n:x.n,p:x.p,d:x.d},ot:{id:+c[0],n:c[1],p:c[2],d:0},m:null,x:false,t:'',r:null}:null,g=document.getElementById('amG'),t=document.querySelector('#arc .arc-tl');AM.hot=H;
 g.querySelectorAll('[data-act="adx-n"]').forEach(b=>{const on=!!x&&ADX.d.items[+b.dataset.k]===x;b.classList.toggle('sel',on);on?b.setAttribute('aria-pressed','true'):b.removeAttribute('aria-pressed')});
 if(t)t.textContent=x?AMHINT:'가까운 배우부터 안쪽에 모여요';adxLay(0);
 if(!x){document.getElementById('amCd').innerHTML=ADX.cd;return}try{track('amap_sel',{m:{id:+x.id,c:+c[0],how:'letter'}})}catch(e){}amCard();amRel();loadOrig([x.n]).then(ok=>{if(ok&&AM.hot===H)amCard()}).catch(()=>{})}
/* ---------- 잇기 ---------- */
if(!adxOn){const m=SALL_M.find(x=>x[0]==='배우 지도');if(m){m[0]='배우 도감';m[1]='이름과 대표작으로 보기'}}
if(adxOn){
 const ps=arcParse;arcParse=function(h){if(h!=='actors')return ps(h);if(adxRu())ruMode(false);/* 리그 지도에서 바로 왔으면 리그 모드를 먼저 끔 */ARC.to=0;return {v:'map',id:0}};
 const hd=amHead;amHead=function(on,t){if(adxRu())return hd(on,t);return arcSegHTML('actors')+hd(on,t).replace('data-act="bmp-pick" data-k="c">배우 바꾸기','data-act="bmp-pick" data-k="to">몇 단계면 만날까?')};
 const nh=amNetHTML;amNetHTML=function(e){nh.apply(this,arguments);if(adxRu())return;const b=e.querySelector('.bmp-bt'),t=e.querySelector('.arc-tl');if(b)b.remove();if(t)t.textContent=ADX.day===AM.c?`오늘은 ${dnS(AM.nm)} 님에서 시작해요. 누른 배우가 북극성이 돼요`:'얼굴을 누르면 그 배우가 내 북극성이 돼요';
  e.querySelector('#amG').insertAdjacentHTML('beforeend','<button type="button" class="adx-q" data-act="bmp-far"><i aria-hidden="true">?</i><b>뜻밖의 배우</b></button>');adxDialIn(e,1);adxNames(AM.N.map(t=>t.n))};
 AM.ob=G=>adxRu()?{x:9e3,y:9e3,d:0}:{x:G.rx-46*G.S,y:-G.ry+40*G.S,d:86*G.S};
 const pl=amPlace;amPlace=function(d){pl.apply(this,arguments);if(!adxRu())adxNames(d.n.map(x=>x[1]))};
 const ph=amPathHTML;amPathHTML=function(e){ph.apply(this,arguments);if(adxRu())return;const z=AM.N[AM.N.length-1],b=e.querySelector('.bmp-bt');if(b)b.innerHTML=`<button type="button" class="ds-btn sec" data-act="bmp-far">다른 배우 만나기</button><button type="button" class="ds-btn" data-act="bmp-mv" data-id="${z.id}">이 배우를 북극성으로</button>`;adxDialIn(e,1);adxNames(AM.N.map(t=>t.n))};
 /* 첫 글자 줄은 밀어도 저절로 고르지 않음. 누른 것만 고름 */
 const sn=arcSnap;arcSnap=function(d){if(!d.classList.contains('adx-d'))sn.apply(this,arguments)};
 /* 카드 오른쪽은 배우 페이지. 관계를 보고 있으면 원래대로 "자세히" */
 const cd=amCard;amCard=function(){cd.apply(this,arguments);if(adxRu()||AM.to)return;const c=document.getElementById('amCd'),H=AM.hot;if(!c||(H&&H.mine))return;c.insertAdjacentHTML('beforeend',`<a class="ds-btn sec sm" href="#a/${encodeURIComponent(AM.nm)}~${AM.c}" data-act="arc-lk"${H&&H.x?' style="visibility:hidden"':''}>배우 페이지</a>`)};
 const pt=amPaint;amPaint=async function(e,s){if(adxRu())return pt.apply(this,arguments);let id=amStart(ARC.id);
  if(!id){/* 최애도 본 배우도 없으면 날마다 바뀌는 한 명에서 시작 */e.innerHTML=amHead('','')+'<p class="arc-e ld">선을 잇는 중</p>';id=await adxDay();if(s!==ARC.seq)return;if(id)ARC.id=ADX.day=id}
  /* 첫 최애가 아직 지도에 없으면 오늘의 배우로 */
  else if(!ARC.id&&!AM.m.has(id)){e.innerHTML=amHead('','')+'<p class="arc-e ld">선을 잇는 중</p>';let d=1;try{d=await amNet(id)}catch(x){}if(s!==ARC.seq)return;if(!d||d.none){const t=await adxDay();if(s!==ARC.seq)return;if(t)id=ARC.id=ADX.day=t}}
  if(ADX.i&&AM.c&&ARC.id&&ARC.id!==AM.c)ADX.i='';/* 다른 화면에서 배우를 골라 왔으면 글자는 처음으로 */
  if(ADX.i&&id&&!ARC.to)return adxPaint(e,s,id);ADX.i='';const pv=ADX.pv;ADX.pv=null;await pt.apply(this,arguments);if(s!==ARC.seq||AM.to)return;
  if(!e.querySelector('.adx-d'))adxDialIn(e,1);
  /* 글자에서 고른 배우: 방금 전 가운데 배우와 어떻게 이어지는지 카드에 */
  if(pv&&AM.G&&AM.c===id&&pv.id!==id){const t=amBy(id);if(t){AM.G.tour=0;AM.G.pv=pv.id;AM.G.hb=AM.hot={ids:[pv.id,id],mine:1,far:1,sub:t,ot:pv,m:null,x:false,t:'',r:null};amCard();amRel()}}};
 const mv=amMove;amMove=function(){ADX.i='';return mv.apply(this,arguments)};
 const un=ui2Name;ui2Name=function(h){return h==='actors'?'배우 지도':un.apply(this,arguments)};
 /* 지도에서 돋보기를 눌러 찾은 배우는 배우 페이지 대신 지도 가운데로 */
 if(typeof SALL_R==='object'){const p0=SALL_R.people;SALL_R.people=x=>{const h=p0(x);return SALL.back&&/^(actors|amap)/.test(SALL.back.h||'')?h.replace(/href="[^"]*"/,`href="#amap/${+x.id}" data-adx`):h}}
 addEventListener('resize',()=>{if(ARC.v==='map'&&ADX.i)adxLay(0)});
 document.addEventListener('click',e=>{const y=e.target.closest('[data-adx]');if(y){ADX.i='';AM.ns=+(/amap\/(\d+)/.exec(y.getAttribute('href'))||[])[1]||0;return}const b=e.target.closest('[data-act^="adx-"]');if(!b){if(ADX.i&&amSel()&&e.target.closest('#amG.adx-l'))adxSel(null);return}e.preventDefault();const a=b.dataset.act;
  if(a==='adx-i'||a==='adx-c'){const k=a==='adx-c'?'':b.dataset.k,c=AM.c;if(k===ADX.i&&!AM.to&&!ARC.to)return;ADX.i=k;ADX.f=0;try{track('arc_dial',{m:{v:'people',k:k||'all'}})}catch(x){}if(c)amGoTo(c);else arcPaint();return}
  if(a==='adx-more'){ADX.f=+b.dataset.f||0;arcPaint();return}
  if(a==='adx-n'){const x=ADX.d&&ADX.d.items[+b.dataset.k],c=ADX.d&&ADX.d.c;if(!x)return;if(x.d<=3&&amStar()&&amSel()!==+x.id){adxSel(x);return}try{track('amap_center',{m:{id:x.id,c:c[0],how:'letter'}})}catch(_){}
   /* 선이 하나도 없는 배우는 지도가 없으므로 배우 페이지로 */if(x.d>3){hashGo(`a/${x.n}~${+x.id}`);return}
   AM.ns=+x.id;ADX.i='';ADX.pv={id:+c[0],n:c[1],p:c[2],d:0};amGoTo(+x.id)}})}
/* 같은 주소면 다시 그리고, 아니면 주소를 옮김(뒤로 가기에는 쌓지 않음) */
function amGoTo(id){const h='amap/'+id;if(arcHash()===h){ARC.id=id;ARC.to=0;arcPaint();return}const u=typeof UI2==='object'?UI2:{},b=u.busy;u.busy=true;try{hashGo(h)}finally{u.busy=b}}
async function adxDay(){const k=new Date(Date.now()+9*36e5).toISOString().slice(0,10);try{const o=JSON.parse(localStorage.getItem('dc_adx_day')||'null');if(o&&o.k===k&&o.id)return o.id}catch(e){}let id=0;try{id=+(await rpc('amap_day'))||0;if(id)localStorage.setItem('dc_adx_day',JSON.stringify({k,id}))}catch(e){}return id}
