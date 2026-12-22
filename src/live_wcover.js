/* @load 20261223-0020 작품 도감 = 큰 표지 하나(12/22 David, 시안 33 C안: 기울어진 액자 타일이 옛 윈도우 화면 같다고 해서).
   가운데 큰 표지, 옆으로 밀면 다음 작품, 아래 작은 표지 줄을 밀면 큰 표지가 함께 바뀜(253편인 해도 빨리 훑게).
   지금 자리는 아래 줄의 스크롤 하나로만 정하고 큰 표지는 그 값을 따라 그림. 자료는 60편씩 보이는 자리만 받음.
   규칙은 docs/rules/2026-12-22-work-cover.md, 되돌리기 WC_ON=false */
const WC_ON=true,WC_S=64,WC_P=60,WC={L:{},i:-1,k:''};
const wcImg=(p,s)=>!p?'':/^https?:/.test(p)?ckSz(p,s):`https://image.tmdb.org/t/p/${s}${p}`;
const wcQ=s=>document.querySelector('#arc .wc '+s);
const wcRm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const wcBg=(u,v)=>[u,v].filter(Boolean).map(x=>`url("${String(x).replace(/"/g,'%22')}")`).join(',');
function wcYear(){const Y=ARC.meta.years.map(x=>+x[0]),i=Y.indexOf(ARC.year);return Y[i+1]||Y[i-1]||0}
function wcShell(body){return `<div class="wc nc-keep">${body}</div>`}
const WC_SK='<div class="wc-st" aria-hidden="true"><span class="wc-c" style="--d:0;--a:0"></span></div><div class="wc-cp"></div><div class="wc-sw"></div>';
/* 한 쪽(60편)을 받아 제자리에 넣음 */
function wcPage(c,p){if(c.pg[p])return c.pg[p];const y=c.y,g=c.g;return c.pg[p]=rpc('arc_works',{p_year:y,p_genre:g||null,p_lim:WC_P,p_off:p*WC_P}).then(d=>{if(!d)throw 0;if(c.n<0)c.n=d.n;(d.items||[]).forEach((x,j)=>{c.it[p*WC_P+j]=x});return d}).catch(e=>{delete c.pg[p];throw e})}
async function wcOpen(){const k='w'+ARC.year+ARC.gen,s=ARC.seq;ARC.pk=null;WC.k=k;WC.i=-1;cancelAnimationFrame(WC.af);clearTimeout(WC.st);
 const c=WC.L[k]=WC.L[k]||{y:ARC.year,g:ARC.gen,n:-1,it:[],pg:{}},live=()=>s===ARC.seq&&WC.k===k&&ARC.v==='works';
 if(!ARC.mine)arcMine().then(()=>{if(live())wcDraw(true)}).catch(()=>{});
 try{await wcPage(c,0)}catch(e){const b=document.querySelector('#arc .wc');if(live()&&b)b.innerHTML=arcFail();return}
 if(!live())return;const b=document.querySelector('#arc .wc'),n=document.getElementById('arcN');if(!b)return;if(n)n.textContent=fmt(c.n)+'편';
 if(!c.n){b.innerHTML='<p class="arc-e">이 해에는 이 장르 작품이 없어요<button type="button" class="ds-btn sec sm" data-act="wc-all">장르 전체 보기</button></p>';return}
 WC.ny=wcYear();b.innerHTML=`<div class="wc-st" role="group" aria-label="작품 표지, 좌우로 넘기기"></div><div class="wc-cp" aria-live="polite"></div><div class="wc-sw"><div class="wc-sp">${Array.from({length:c.n+(WC.ny?1:0)},(_,i)=>`<button type="button" class="wc-t" data-act="wc-to" data-i="${i}" tabindex="-1" aria-label="${i<c.n?i+1+'번째 작품':WC.ny+'년'}">${i<c.n?'':WC.ny}</button>`).join('')}</div></div>`;
 const sp=wcQ('.wc-sp');if(WC.io)WC.io.disconnect();
 WC.io=new IntersectionObserver(E=>E.forEach(x=>{x.target._v=x.isIntersecting;if(x.isIntersecting)wcThumb(x.target,c)}),{root:sp,rootMargin:'0px 320px'});sp.querySelectorAll('.wc-t').forEach(t=>WC.io.observe(t));
 sp.scrollLeft=(ARC.pos[k]||0)*WC_S;sp.addEventListener('scroll',()=>{if(!WC.rf)WC.rf=requestAnimationFrame(()=>{WC.rf=0;wcDraw()})},{passive:true});
 ['pointerdown','touchstart'].forEach(t=>sp.addEventListener(t,wcStop,{passive:true}));
 wcDrag(wcQ('.wc-st'));wcDraw(true)}
function wcThumb(t,c){const i=+t.dataset.i,x=c.it[i];if(i>=c.n||t._d)return;if(!x){wcPage(c,Math.floor(i/WC_P)).then(()=>{if(t.isConnected&&c.it[i]&&t._v)wcThumb(t,c);if(WC.L[WC.k]===c)wcDraw(true)}).catch(()=>{});return}t._d=1;t.style.backgroundImage=wcBg(wcImg(x.p,'w342'));t.setAttribute('aria-label',x.t)}
const wcCur=()=>{const sp=wcQ('.wc-sp');return sp?sp.scrollLeft/WC_S:0};
function wcMark(x){const m=ARC.wmap&&ARC.wmap.get(x.k);return !m?'':m.s?`★ ${(m.s/20).toFixed(1)}`:m.c?'캐스팅함':''}
/* 자리 f에 맞춰 가까운 표지 다섯 장만 그림 */
function wcDraw(force){const st=wcQ('.wc-st'),c=WC.L[WC.k];if(!st||!wcQ('.wc-sp')||!c||ARC.v!=='works')return;const f=wcCur(),max=c.n-1+(WC.ny?1:0),i=Math.max(0,Math.min(max,Math.round(f))),have=new Map();
 [...st.children].forEach(e=>{const j=+e.dataset.i;if(Math.abs(j-i)>2)e.remove();else have.set(j,e)});
 for(let j=Math.max(0,i-2);j<=Math.min(max,i+2);j++){let e=have.get(j);if(!e){e=document.createElement('button');e.type='button';e.className='arc-c w wc-c'+(j===c.n?' end':'');e.dataset.i=j;if(j===c.n){e.textContent=WC.ny+'년 작품 보기'}st.appendChild(e)}
  const x=c.it[j],d=j-f,on=j===i;if(x&&!e._d){e._d=1;e.style.backgroundImage=wcBg(wcImg(x.p,'w342'))}
  if(x){const m=wcMark(x),o=e.firstElementChild;if(m?!o||o.textContent!==m:o)e.innerHTML=m?`<em class="arc-mk">${m}</em>`:''}
  e.style.setProperty('--d',d.toFixed(3));e.style.setProperty('--a',Math.min(1,Math.abs(d)).toFixed(3));e.style.zIndex=9-Math.round(Math.abs(d)*3);
  const act=!on?'wc-to':j===c.n?'wc-y':x?'arc-w':'';e.dataset.act=act;e.tabIndex=on?0:-1;e.setAttribute('aria-hidden',on?'false':'true');
  if(x){const q=String(x.k).split(':');e.dataset.m=q[0]==='movie'?'movie':'tv';e.dataset.id=+q[1];e.setAttribute('aria-label',`${x.t}${x.y?', '+x.y+'년':''} 작품 페이지 보기`)}}
 if(i!==WC.i||force){const o=wcQ('.wc-t.on');if(o)o.classList.remove('on');const t=wcQ(`.wc-t[data-i="${i}"]`);if(t)t.classList.add('on');const x=c.it[i],p=wcQ('.wc-cp'),h=i===c.n?`<b>${WC.ny}년</b><span>${ARC.year}년 작품은 여기까지예요</span>`:`<b${x&&x.t.length>13?' class="wc-lg"':''}>${x?esc(x.t):'&nbsp;'}</b><span>${fmt(i+1)} / ${fmt(c.n)}</span>`;if(p.innerHTML!==h)p.innerHTML=h;WC.i=i;ARC.pos[WC.k]=i}
 clearTimeout(WC.st);WC.st=setTimeout(wcRest,140)}
/* 멈춘 뒤에만 고화질 표지와 뒤에 번지는 색을 받음 */
function wcRest(){const st=wcQ('.wc-st'),c=WC.L[WC.k];if(!st||!c)return;const x=c.it[WC.i];if(!x)return;[WC.i,WC.i+1,WC.i-1].forEach(j=>{const e=st.querySelector(`.wc-c[data-i="${j}"]`),y=c.it[j];if(!e||!y||e._h)return;e._h=1;const u=wcImg(y.p,'w780'),im=new Image();im.onload=()=>{e.style.backgroundImage=wcBg(u,wcImg(y.p,'w342'))};im.src=u});
 const b=st.parentNode,u=wcImg(x.p,'w342'),A=[...b.querySelectorAll('.wc-am')],l=A[A.length-1];if(l&&l._u===u)return;const n=document.createElement('i');n.className='wc-am';n.setAttribute('aria-hidden','true');n._u=u;n.style.backgroundImage=wcBg(u);if(l)l.after(n);else b.prepend(n);setTimeout(()=>A.forEach(e=>e.remove()),560)}
function wcStop(){if(!WC.af)return;cancelAnimationFrame(WC.af);WC.af=0;const sp=wcQ('.wc-sp');if(sp)sp.classList.remove('mv')}
function wcTo(i){const sp=wcQ('.wc-sp'),c=WC.L[WC.k];if(!sp||!c)return;wcStop();i=Math.max(0,Math.min(c.n-1+(WC.ny?1:0),i));const a=sp.scrollLeft,z=i*WC_S,T=Math.min(520,260+Math.abs(z-a)*.5);sp.classList.add('mv');
 if(wcRm()||Math.abs(z-a)<1){sp.scrollLeft=z;sp.classList.remove('mv');return}
 const t0=performance.now(),go=()=>{const p=Math.max(0,Math.min(1,(performance.now()-t0)/T));sp.scrollLeft=a+(z-a)*(1-Math.pow(1-p,3));if(p<1&&sp.isConnected)WC.af=requestAnimationFrame(go);else{WC.af=0;sp.scrollLeft=z;sp.classList.remove('mv')}};WC.af=requestAnimationFrame(go)}
function wcDrag(st){let g=null;
 st.addEventListener('pointerdown',e=>{if(e.button)return;wcStop();WC.sup=0;g={x:e.clientX,lx:e.clientX,lt:e.timeStamp,v:0,s:wcCur(),on:false}});
 st.addEventListener('pointermove',e=>{if(!g)return;const dx=e.clientX-g.x,sp=wcQ('.wc-sp');if(!g.on){if(Math.abs(dx)<7)return;g.on=true;sp.classList.add('mv');try{st.setPointerCapture(e.pointerId)}catch(x){}}
  const dt=Math.max(1,e.timeStamp-g.lt);g.v=.6*g.v+.4*(e.clientX-g.lx)/dt;g.lx=e.clientX;g.lt=e.timeStamp;const w=(st.querySelector('.wc-c')||st).offsetWidth*.86;g.w=w;sp.scrollLeft=(g.s-dx/w)*WC_S});
 const up=e=>{if(!g)return;const o=g;g=null;if(!o.on)return;WC.sup=Date.now();const f=wcCur(),s0=Math.round(o.s),v=e.timeStamp-o.lt>90?0:o.v;let t=Math.round(f-v*180/o.w);if(t===s0&&Math.abs(f-o.s)>.18)t+=f>o.s?1:-1;wcTo(t)};
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 st.addEventListener('wheel',e=>{e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,n=Date.now();if(Math.abs(d)<8||n-(WC.wh||0)<260)return;WC.wh=n;wcTo(WC.i+(d>0?1:-1))},{passive:false})}
if(WC_ON&&ARC_ON){
 const al=arcList;arcList=function(e){if(ARC.v!=='works'){WC.k='';return al.apply(this,arguments)}const Y=ARC.meta.years.map(x=>+x[0]);if(!Y.includes(ARC.year))ARC.year=Y[Y.length-1];
  e.innerHTML=arcSearch()+arcSegHTML('explore')+arcHead(`${ARC.year}년 작품`,'',['arc-gen',ARC.gen||'장르 전체'],1)+wcShell(WC_SK)+arcDial(Y.map(y=>[y,y]),ARC.year,'연도 고르기');arcCenter(false);wcOpen()};
 const ap=arcPaint;arcPaint=async function(){if(ARC.v!=='works'||ARC.meta)return ap.apply(this,arguments);const e=arcEl(),s=++ARC.seq;e.innerHTML=arcSearch()+arcSegHTML('explore')+'<header class="arc-hd"><h1>도감을 펼치는 중</h1></header>'+wcShell(WC_SK);let M=null;try{M=await arcMeta()}catch(x){}if(s!==ARC.seq)return;if(!M){e.querySelector('.wc').innerHTML=arcFail();return}arcList(e)};
 /* 밀고 난 손가락이 작품 페이지를 열지 않게 */
 addEventListener('click',e=>{if(WC.sup&&Date.now()-WC.sup<350&&e.target.closest&&e.target.closest('.wc-st')){WC.sup=0;e.preventDefault();e.stopImmediatePropagation()}},true);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="wc-"]');if(!b)return;e.preventDefault();const a=b.dataset.act;if(a==='wc-to')wcTo(+b.dataset.i);else if(a==='wc-y'){arcPick(WC.ny)}else if(a==='wc-all'){ARC.gen='';arcSave();arcPaint()}});
 document.addEventListener('keydown',e=>{if(ARC.v!=='works'||!/^Arrow(Left|Right)$/.test(e.key)||!wcQ('.wc-st')||!document.activeElement||document.activeElement!==document.body&&!document.activeElement.closest('.wc')||document.querySelector('#wkModal.on,#dSheet.on'))return;e.preventDefault();wcTo(WC.i+(e.key==='ArrowRight'?1:-1))})}
