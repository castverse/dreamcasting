/* @load 20261223-0020 작품 도감 = 큰 표지 하나(12/22 David, 시안 33 C안: 기울어진 액자 타일이 옛 윈도우 화면 같다고 해서).
   가운데 큰 표지, 옆으로 밀면 다음 작품, 아래 작은 표지 줄을 밀면 큰 표지가 함께 바뀜.
   아래 줄은 모든 해가 한 줄로 이어짐(12/22 David: 다음 해 작품도 바로 계속). 위 제목과 아래 연도 줄은 지금 작품의 해를 따라감.
   지금 자리는 아래 줄의 스크롤 하나로만 정하고 나머지는 그 값을 따라 그림. 해마다 몇 편인지 먼저 받아(arc_year_counts) 자리를 잡고, 작품은 보이는 곳만 60편씩 받음.
   규칙은 docs/rules/2026-12-22-work-cover.md, 되돌리기 WC_ON=false */
const WC_ON=true,WC_S=64,WC_P=60,WC={C:{},c:null,i:-1,th:new Map()};
const wcImg=(p,s)=>!p?'':/^https?:/.test(p)?ckSz(p,s):`https://image.tmdb.org/t/p/${s}${p}`;
const wcQ=s=>document.querySelector('#arc .wcv '+s);
const wcRm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const wcBg=(u,v)=>[u,v].filter(Boolean).map(x=>`url("${String(x).replace(/"/g,'%22')}")`).join(',');
/* 연도 고르기: 연도 막대(live_yrule.js), 꺼 두면 예전 연도 버튼 줄 */
const wcDial=(L,y)=>YU_ON?yuHTML(L,y):arcDial(L.map(x=>[x[0],x[0]]),y,'연도 고르기');
const wcShell=body=>`<div class="wcv nc-keep">${body}</div>`;
const WC_SK='<div class="wc-st" aria-hidden="true"><span class="wc-c" style="--d:0;--a:0"></span></div><div class="wc-cp"></div><div class="wc-sw"></div>';
/* 장르마다 해별 편수. 장르 전체는 못 받아도 도감 첫 자료의 편수로 */
async function wcGet(g){const o=WC.C[g];if(o&&Date.now()-o.at<36e5)return o;let Y=null;try{Y=await rpc('arc_year_counts',{p_genre:g||null})}catch(e){}if(!Array.isArray(Y)){if(g)throw 0;Y=ARC.meta.years}
 let b=0;const S=Y.filter(x=>+x[1]>0).map(x=>{const s={y:+x[0],n:+x[1],b,it:[],pg:{}};b+=s.n;return s});return WC.C[g]={g,S,T:b,at:Date.now()}}
function wcSeg(c,i){let a=0,z=c.S.length-1;while(a<z){const m=(a+z+1)>>1;if(c.S[m].b<=i)a=m;else z=m-1}return c.S[a]}
const wcItem=(c,i)=>{const s=wcSeg(c,i);return s.it[i-s.b]};
/* i번째 작품이 든 쪽(60편)을 받아 제자리에 넣음 */
function wcNeed(c,i){if(i<0||i>=c.T)return null;const s=wcSeg(c,i),p=Math.floor((i-s.b)/WC_P);if(s.pg[p])return s.pg[p];return s.pg[p]=rpc('arc_works',{p_year:s.y,p_genre:c.g||null,p_lim:WC_P,p_off:p*WC_P}).then(d=>{if(!d)throw 0;(d.items||[]).forEach((x,j)=>{if(p*WC_P+j<s.n)s.it[p*WC_P+j]=x});if(WC.c===c&&WC.i>=0)wcDraw(true)}).catch(e=>{setTimeout(()=>{delete s.pg[p]},4000);throw e})}
async function wcOpen(){if(YU.on)yuDrop();const s=ARC.seq,g=arcF();ARC.pk=null;WC.c=null;WC.i=-1;WC.th.clear();wcStop();clearTimeout(WC.st);const live=()=>s===ARC.seq&&ARC.v==='works'&&arcF()===g,B=()=>document.querySelector('#arc .wcv');
 if(!ARC.mine)arcMine().then(()=>{if(live())wcDraw(true)}).catch(()=>{});
 let c=null;try{c=await wcGet(g)}catch(e){if(live()&&B())B().innerHTML=arcFail();return}if(!live()||!B())return;
 if(!c.T){B().innerHTML='<p class="arc-e">이 조건에 맞는 작품이 아직 없어요<button type="button" class="ds-btn sec sm" data-act="wc-all">모든 작품 보기</button></p>';return}
 /* 고른 장르의 작품이 없는 해면 가장 가까운 해로 */
 const y=c.S.reduce((a,x)=>Math.abs(x.y-ARC.year)<Math.abs(a.y-ARC.year)?x:a,c.S[c.S.length-1]),at=y.b+Math.min(y.n-1,y.y===ARC.year&&ARC.pos['w'+y.y+g]||0);
 try{await wcNeed(c,at)}catch(e){if(live()&&B())B().innerHTML=arcFail();return}if(!live()||!B())return;
 ARC.year=y.y;WC.c=c;const d=document.querySelector('#arc .arc-dial,#arc .yu-rl');if(d)d.outerHTML=wcDial(c.S.map(x=>[x.y,x.n]),y.y);if(YU_ON)yuOpen(c);
 B().innerHTML=`<div class="wc-st" role="group" aria-label="작품 표지, 좌우로 넘기기"></div><div class="wc-cp" aria-live="polite"></div><div class="wc-sw"><div class="wc-sp"><div class="wc-in" style="width:calc(100% + ${(c.T-1)*WC_S}px)"></div></div></div>`;
 const sp=wcQ('.wc-sp');sp.scrollLeft=at*WC_S;WC.lf=at;sp.addEventListener('scroll',()=>{if(!WC.rf)WC.rf=requestAnimationFrame(()=>{WC.rf=0;wcDraw()})},{passive:true});
 sp.addEventListener('touchstart',()=>{WC.tc=1;wcStop()},{passive:true});['touchend','touchcancel'].forEach(t=>sp.addEventListener(t,()=>{WC.tc=0;clearTimeout(WC.st);WC.st=setTimeout(wcRest,170)},{passive:true}));WC.tc=0;
 wcDrag(wcQ('.wc-st'));arcCenter(false);wcDraw(true)}
const wcCur=()=>{const sp=wcQ('.wc-sp');return sp?sp.scrollLeft/WC_S:0};
/* 포스터가 아직 없는 공개 예정작: 제목과 주연을 적은 글자 표지 */
const wcNp=(x,big)=>x.p?'':`<span class="wc-np${x.t.length>9?' lg':''}">${big&&x.s?'<small>포스터 공개 전</small>':''}<b>${esc(x.t)}</b>${big&&x.l?`<i>${esc(x.l)}</i>`:''}</span>`;
/* 아직 공개 전인 작품은 공개일을 편수 앞에(12/23 David: 2027년 공개 예정작). 규칙은 docs/rules/2026-12-23-upcoming-works.md */
const wcSub=(s,x,n)=>`${x&&x.s?`<em>${esc(x.s)}</em>`:''}${s.y}년 ${fmt(n)} / ${fmt(s.n)}`;
function wcMark(x){const m=ARC.wmap&&ARC.wmap.get(x.k);return !m?'':m.s?`★ ${(m.s/20).toFixed(1)}`:m.c?'캐스팅함':''}
/* 자리 f에 맞춰 큰 표지 다섯 장과 보이는 작은 표지만 그림 */
function wcDraw(force){const st=wcQ('.wc-st'),sp=wcQ('.wc-sp'),c=WC.c;if(!st||!sp||!c||ARC.v!=='works')return;const f=wcCur(),max=c.T-1,i=Math.max(0,Math.min(max,Math.round(f))),slow=Math.abs(f-WC.lf)<2.5,have=new Map();WC.lf=f;
 const R=Math.ceil(sp.clientWidth/WC_S/2)+4,box=sp.firstElementChild;
 WC.th.forEach((t,j)=>{if(Math.abs(j-i)>R){t.remove();WC.th.delete(j)}});
 for(let j=Math.max(0,i-R);j<=Math.min(max,i+R);j++){let t=WC.th.get(j);const s=wcSeg(c,j),x=s.it[j-s.b];if(!t){t=document.createElement('button');t.type='button';t.className='wc-t'+(j===s.b?' fy':'');t.dataset.act='wc-to';t.dataset.i=j;t.tabIndex=-1;t.style.setProperty('--i',j);if(j===s.b)t.innerHTML=`<i>${s.y}</i>`;box.appendChild(t);WC.th.set(j,t)}
  if(x&&!t._d){t._d=1;t.style.backgroundImage=wcBg(wcImg(x.p,'w342'));if(!x.p)t.insertAdjacentHTML('afterbegin',wcNp(x));t.setAttribute('aria-label',`${x.t}, ${s.y}년${x.s?`, ${x.s}`:''}`)}t.classList.toggle('on',j===i)}
 if(slow)wcLoad(c,i);
 [...st.children].forEach(e=>{const j=+e.dataset.i;if(Math.abs(j-i)>2)e.remove();else have.set(j,e)});
 for(let j=Math.max(0,i-2);j<=Math.min(max,i+2);j++){let e=have.get(j);if(!e){e=document.createElement('button');e.type='button';e.className='arc-c w wc-c';e.dataset.i=j;st.appendChild(e)}
  const x=wcItem(c,j),d=j-f,on=j===i;if(x&&!e._d){e._d=1;e.style.backgroundImage=wcBg(wcImg(x.p,'w342'));if(!x.p)e.innerHTML=wcNp(x,1)}
  if(x){const m=wcMark(x),o=e.querySelector('.arc-mk');if(m?!o||o.textContent!==m:o){if(o)o.remove();if(m)e.insertAdjacentHTML('beforeend',`<em class="arc-mk">${m}</em>`)}}
  e.style.setProperty('--d',d.toFixed(3));e.style.setProperty('--a',Math.min(1,Math.abs(d)).toFixed(3));e.style.zIndex=9-Math.round(Math.abs(d)*3);
  e.dataset.act=!on?'wc-to':x?'arc-w':'';e.tabIndex=on?0:-1;e.setAttribute('aria-hidden',on?'false':'true');
  if(x){const q=String(x.k).split(':');e.dataset.m=q[0]==='movie'?'movie':'tv';e.dataset.id=+q[1];e.setAttribute('aria-label',`${x.t}${x.y?', '+x.y+'년':''}${x.s?', '+x.s:''} 작품 페이지 보기`)}}
 if(i!==WC.i||force){const s=wcSeg(c,i),x=s.it[i-s.b],p=wcQ('.wc-cp'),h=`<b${x&&x.t.length>13?' class="wc-lg"':''}>${x?esc(x.t):'&nbsp;'}</b><span>${wcSub(s,x,i-s.b+1)}</span>`;if(p.innerHTML!==h)p.innerHTML=h;WC.i=i;ARC.pos['w'+s.y+c.g]=i-s.b;wcYear(s)}
 clearTimeout(WC.st);WC.st=setTimeout(wcRest,140)}
function wcLoad(c,i){for(let d=0;d<=12;d++)[i+d,i-d].forEach(j=>{const p=wcNeed(c,j);if(p)p.catch(()=>{})})}
/* 위 제목과 아래 연도 줄이 지금 작품의 해를 따라감 */
function wcYear(s){if(YU.on&&!YU.me)return;yuSet(s);const n=document.getElementById('arcN'),t=fmt(s.n)+'편';if(n&&n.textContent!==t)n.textContent=t;const h=n&&n.parentNode.firstChild,v=`${s.y}년 작품 `;if(h&&h.nodeType===3&&h.data!==v)h.data=v;
 const d=document.querySelector('#arc .arc-dial'),o=d&&d.querySelector('.on');ARC.year=s.y;if(!d||o&&+o.dataset.k===s.y)return;if(o){o.classList.remove('on');o.removeAttribute('aria-current')}const b=d.querySelector(`[data-k="${s.y}"]`);if(b){b.classList.add('on');b.setAttribute('aria-current','true')}
 const w=Date.now();arcCenter(w-(WC.ya||0)>400);WC.ya=w}
/* 멈춘 뒤: 가운데로 맞추고, 고화질 표지와 뒤에 번지는 색을 받음 */
function wcRest(){const st=wcQ('.wc-st'),c=WC.c;if(!st||!c||WC.tc||WC.af||WC.dg)return;const f=wcCur();wcLoad(c,WC.i);if(Math.abs(f-WC.i)>.02){wcTo(WC.i);return}arcSave();const x=wcItem(c,WC.i);if(!x)return;
 [WC.i,WC.i+1,WC.i-1].forEach(j=>{const e=st.querySelector(`.wc-c[data-i="${j}"]`),y=j>=0&&j<c.T&&wcItem(c,j);if(!e||!y||!y.p||e._h)return;e._h=1;const u=wcImg(y.p,'w780'),im=new Image();im.onload=()=>{e.style.backgroundImage=wcBg(u,wcImg(y.p,'w342'))};im.src=u});
 const b=st.parentNode,u=wcImg(x.p,'w342'),A=[...b.querySelectorAll('.wc-am')],l=A[A.length-1];if(l&&l._u===u)return;const n=document.createElement('i');n.className='wc-am';n.setAttribute('aria-hidden','true');n._u=u;n.style.backgroundImage=wcBg(u);if(l)l.after(n);else b.prepend(n);setTimeout(()=>A.forEach(e=>e.remove()),560)}
function wcStop(){if(WC.af){cancelAnimationFrame(WC.af);WC.af=0}}
function wcTo(i){const sp=wcQ('.wc-sp'),c=WC.c;if(!sp||!c)return;wcStop();i=Math.max(0,Math.min(c.T-1,i));const a=sp.scrollLeft,z=i*WC_S,far=Math.abs(z-a);if(wcRm()||far<1||far>WC_S*20){sp.scrollLeft=z;wcDraw(true);return}
 const T=Math.min(520,240+far*.5),t0=performance.now(),go=()=>{const p=Math.max(0,Math.min(1,(performance.now()-t0)/T));sp.scrollLeft=a+(z-a)*(1-Math.pow(1-p,3));if(p<1&&sp.isConnected)WC.af=requestAnimationFrame(go);else{WC.af=0;sp.scrollLeft=z;clearTimeout(WC.st);WC.st=setTimeout(wcRest,60)}};WC.af=requestAnimationFrame(go)}
function wcDrag(st){let g=null;WC.dg=0;
 st.addEventListener('pointerdown',e=>{if(e.button)return;wcStop();WC.sup=0;g={x:e.clientX,lx:e.clientX,lt:e.timeStamp,v:0,s:wcCur(),on:false}});
 st.addEventListener('pointermove',e=>{if(!g)return;const dx=e.clientX-g.x,sp=wcQ('.wc-sp');if(!g.on){if(Math.abs(dx)<7)return;g.on=true;WC.dg=1;try{st.setPointerCapture(e.pointerId)}catch(x){}}
  const dt=Math.max(1,e.timeStamp-g.lt);g.v=.6*g.v+.4*(e.clientX-g.lx)/dt;g.lx=e.clientX;g.lt=e.timeStamp;const w=(st.querySelector('.wc-c')||st).offsetWidth*.86;g.w=w;sp.scrollLeft=(g.s-dx/w)*WC_S});
 const up=e=>{if(!g)return;const o=g;g=null;WC.dg=0;if(!o.on){wcTo(Math.round(wcCur()));return}WC.sup=Date.now();const f=wcCur(),s0=Math.round(o.s),v=e.timeStamp-o.lt>90?0:o.v;let t=Math.round(f-v*180/o.w);if(t===s0&&Math.abs(f-o.s)>.18)t+=f>o.s?1:-1;wcTo(t)};
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 st.addEventListener('wheel',e=>{e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,n=Date.now();if(Math.abs(d)<8||n-(WC.wh||0)<260)return;WC.wh=n;wcTo(WC.i+(d>0?1:-1))},{passive:false})}
if(WC_ON&&ARC_ON){
 const al=arcList;arcList=function(e){if(ARC.v!=='works'){WC.c=null;return al.apply(this,arguments)}const Y=ARC.meta.years.map(x=>+x[0]);if(!Y.includes(ARC.year))ARC.year=Y.includes(NOW_Y)?NOW_Y:Y[Y.length-1];
  e.innerHTML=arcSearch()+arcSegHTML('explore')+arcHead(`${ARC.year}년 작품`,'',['arc-gen',arcFName()],1)+wcShell(WC_SK)+wcDial(ARC.meta.years,ARC.year);arcCenter(false);wcOpen()};
 const ap=arcPaint;arcPaint=async function(){if(ARC.v!=='works'||ARC.meta)return ap.apply(this,arguments);const e=arcEl(),s=++ARC.seq;e.innerHTML=arcSearch()+arcSegHTML('explore')+'<header class="arc-hd"><h1>도감을 펼치는 중</h1></header>'+wcShell(WC_SK);let M=null;try{M=await arcMeta()}catch(x){}if(s!==ARC.seq)return;if(!M){e.querySelector('.wcv').innerHTML=arcFail();return}arcList(e)};
 /* 연도를 고르면 화면을 다시 그리지 않고 같은 줄에서 그 해의 첫 작품으로 */
 const pk=arcPick;arcPick=function(k){const c=WC.c,s=ARC.v==='works'&&c&&c.g===arcF()&&wcQ('.wc-sp')&&c.S.find(x=>x.y===+k);if(!s)return pk.apply(this,arguments);try{track('arc_dial',{m:{v:'works',k}})}catch(e){}wcTo(s.b)};
 /* 밀고 난 손가락이 작품 페이지를 열지 않게 */
 addEventListener('click',e=>{if(WC.sup&&Date.now()-WC.sup<350&&e.target.closest&&e.target.closest('.wc-st')){WC.sup=0;e.preventDefault();e.stopImmediatePropagation()}},true);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="wc-"]');if(!b)return;e.preventDefault();if(b.dataset.act==='wc-to')wcTo(+b.dataset.i);else if(b.dataset.act==='wc-all'){ARC.gen='';ARC.reg='';arcSave();arcPaint()}});
 document.addEventListener('keydown',e=>{if(ARC.v!=='works'||!/^Arrow(Left|Right)$/.test(e.key)||!wcQ('.wc-st')||!document.activeElement||document.activeElement!==document.body&&!document.activeElement.closest('.wcv')||document.querySelector('#wkModal.on,#dSheet.on'))return;e.preventDefault();wcTo(WC.i+(e.key==='ArrowRight'?1:-1))})}
