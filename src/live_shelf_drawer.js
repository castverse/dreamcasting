/* @load 20261229-0600 내 도감 데스크탑 책장 서랍(12/29 David, 시안 60 A안 "책장 자체에서 정리 가능하게"). 규칙은 docs/rules/2026-12-29-shelf-drawer.md
   책 정리 팝업 대신 책장 아래 나무 서랍. 책을 끌어 서랍에 넣거나 "빼기"를 누르면 빠지고, 서랍의 책을 누르거나 끌면 다시 꽂힘. 책장 안에서 끌면 순서가 바뀜.
   사선 책장(live_shelf_desk.js) 안에서만. 저장은 live_shelf_pick.js(shpPut, shoMove). 끌기는 마우스만. 되돌리기 SHW_ON=false */
const SHW_ON=true;
const SHW={open:false,q:'',R:null,s:0,t:0,d:null,g:null,x:0,raf:0};
function shwOk(){return SHW_ON&&shfPk()&&typeof S8!=='undefined'&&S8.on&&typeof DT!=='undefined'&&DT.on}
const shwOff=()=>{const h=new Set(SHF.L.map(x=>x.k));return shpAll().filter(x=>!h.has(x.k)).sort((a,b)=>(SHW.at&&SHW.at.get(b.k)||0)-(SHW.at&&SHW.at.get(a.k)||0))};
const shwList=()=>{if(!SHW.q)return shwOff();const h=new Set(SHF.L.map(x=>x.k));return (SHW.R||[]).filter(x=>!h.has(x.k))};
const shwBook=x=>shdBook({...x,r:x.r||[]},false).replace('data-shd="b"','data-shw="b"').replace(/aria-pressed="\w+" aria-label="([^"]*)"/,'aria-label="$1, 누르면 꽂기"');
function shwDraw(){const b=document.getElementById('shd');if(!b||!shwOk())return;let w=b.querySelector('.shw');const G=SHD.G;
 if(!w){b.insertAdjacentHTML('beforeend',`<div class="shw"><div class="shw-pit"><div class="shw-in"></div><p class="shw-no"></p></div><div class="shw-fr"><button type="button" class="s8-b shw-t" data-shw="t"><span></span></button><p class="shw-say" role="status"></p><label class="shw-f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5L20 20"/></svg><input type="search" id="shwQ" placeholder="꽂을 작품 찾기" aria-label="꽂을 작품 찾기" autocomplete="off" enterkeyhint="search"></label></div></div><div class="shw-dl" aria-hidden="true"></div>`);w=b.querySelector('.shw');w.querySelector('input').value=SHW.q}
 const h=Math.round(Math.max(120,Math.min(178,G.bh)));b.style.setProperty('--dh',h+'px');b.classList.toggle('shw-on',SHW.open);
 const L=shwList(),n=L.length,sg=[SHW.q?1:0,h,...L.map(x=>x.k+(x.f?1:0))].join();w.querySelector('.shw-pit').inert=!SHW.open;
 if(SHW.g!==sg||!w.querySelector('.shw-in').firstChild){SHW.g=sg;const e=w.querySelector('.shw-in');e.innerHTML=L.map(shwBook).join('');shfTtFit(e)}
 w.querySelector('.shw-no').textContent=n?'':SHW.q?(SHW.R===null?'찾는 중이에요':SHW.R===0?'찾지 못했어요. 잠시 후 다시 해 주세요':SHW.R.length?'이미 책장에 꽂혀 있어요':'찾는 작품이 없어요'):'서랍이 비어 있어요. 책을 끌어 넣어 보세요';
 const t=w.querySelector('.shw-t');t.firstChild.innerHTML=`${SHW.q?'찾은 작품':'뺀 책'} <b>${n}</b>`;t.setAttribute('aria-expanded',SHW.open);shwSay()}
function shwSay(){const p=document.querySelector('#shd .shw-say');if(!p)return;const d=SHW.d;const s=d&&d.on?(d.z==='d'?(d.from==='s'?'여기에 놓으면 책장에서 빠져요':'놓으면 서랍에 그대로 있어요'):d.z==='s'?'놓으면 이 자리에 꽂혀요':''):SHW.say||(SHW.open?'누르거나 끌면 책장에 꽂혀요':'책을 여기로 끌면 책장에서 빠져요');if(p.textContent!==s)p.textContent=s}
function shwPut(t){SHW.say=t+'. 투표와 별점은 그대로예요';clearTimeout(SHW.st);SHW.st=setTimeout(()=>{SHW.say='';shwSay()},5000);SHW.open=true;SHW.q='';shwQ('');shwDraw()}
function shwQ(v){const i=document.getElementById('shwQ');if(i&&i.value!==v)i.value=v}
function shwOpen(f){SHW.open=true;shwDraw();const i=document.getElementById('shwQ');if(f&&i)i.focus({preventScroll:true})}
function shwClose(){SHW.open=false;SHW.q='';SHW.R=null;SHW.s++;shwQ('');shwDraw()}
/* 찾기: 글자를 멈추면 서랍에 책으로 섬 */
function shwSeek(v){const q=v.trim(),s=++SHW.s;clearTimeout(SHW.t);SHW.q=q;SHW.R=null;SHW.say='';SHW.open=true;shwDraw();if(!q)return;SHW.t=setTimeout(async()=>{let L=0;try{L=await shpSeek(q)}catch(e){}if(s!==SHW.s)return;SHW.R=L;shwDraw();if(L.length)try{track('shelf_seek',{m:{n:L.length}})}catch(e){}},280)}
/* 책 자리를 기억했다가 다시 그린 뒤 그 자리에서 미끄러지게 */
function shwFlip(fn,skip){const P=()=>new Map([...document.querySelectorAll('#shd .shd-sc .shd-b[data-k]')].map(e=>[e.dataset.k,[e.offsetLeft,e.closest('.shd-fr').offsetTop,e]])),a=P();fn();if(s8Calm())return;P().forEach(([x,y,e],k)=>{const o=a.get(k);if(k===skip||!o)e.animate([{opacity:.2,transform:'translateY(-26px)'},{opacity:1,transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.9,.2,1)'});else if(o[0]!==x||o[1]!==y)e.animate([{transform:`translate(${o[0]-x}px,${o[1]-y}px)`},{transform:'none'}],{duration:380,easing:'cubic-bezier(.2,.9,.2,1)'})})}
function shwIns(k,n){const x=shwList().find(y=>y.k===k)||shpAll().find(y=>y.k===k);if(!x)return;const a=shpAll().find(y=>y.k===k);SHF.f=null;SHF.k=k;shwFlip(()=>{shpPut([a||{...x,y:String(x.y||'')}],0);if(n!==undefined)shoMove(k,n);SHW.say=`${shpJ(x.t)} 꽂았어요`;clearTimeout(SHW.st);SHW.st=setTimeout(()=>{SHW.say='';shwSay()},4000);SHW.q='';SHW.R=null;SHW.s++;shwQ('');shpDraw(true);shwDraw()},k);try{track('shelf_add',{m:{k,w:n!==undefined?'drag':'tap'}})}catch(e){}}
function shwRm(k){(SHW.at=SHW.at||new Map()).set(k,Date.now());shwFlip(()=>shpOff(k));if(!shwOff().length)shwDraw()}
/* 마우스를 올린 책 위에 뜨는 빼기 */
function shwTag(b){const o=document.querySelector('#shd .shw-rm');if(!b||b.classList.contains('on')||SHW.d){if(o)o.remove();return}if(o&&o.dataset.k===b.dataset.k)return;if(o)o.remove();const e=document.createElement('button');e.type='button';e.className='shw-rm';e.dataset.shw='rm';e.dataset.k=b.dataset.k;e.tabIndex=-1;e.setAttribute('aria-hidden','true');e.innerHTML='<span>빼기</span>';e.style.cssText=`left:${b.offsetLeft}px;width:${b.offsetWidth-2}px`;b.parentNode.appendChild(e)}
/* ---------- 끌기 ---------- */
function shwPt(e){const b=document.getElementById('shd'),r=b.getBoundingClientRect(),k=r.width/b.offsetWidth||1,G=SHD.G,y=(e.clientY-r.top)/k-G.hd;return {x:(e.clientX-r.left)/k-(G.hh-y)*S8_T,y}}
function shwZone(p){const G=SHD.G,c=document.querySelector('#shd .shd-sc'),d=SHW.d;if(p.y>G.sh-(SHW.open?G_dh()+22:0))return {z:'d'};if(SHF.f)return {z:''};
 const F=[...c.querySelectorAll('.shd-fr')],f=F[Math.max(0,Math.min(F.length-1,Math.floor((p.y+c.scrollTop)/(G.bh+34))))],B=[...f.querySelectorAll('.shd-b[data-k]')].filter(e=>e.dataset.k!==d.k),x=p.x-G.pad;
 let i=B.findIndex(e=>x<e.offsetLeft+e.offsetWidth/2+(e.classList.contains('shw-gp')?SHW.gw/2:0));const row=f.querySelector('.shd-row');if(i>=0)return {z:'s',n:B[i].dataset.k,row,e:B[i]};
 const A=[...c.querySelectorAll('.shd-b[data-k]')].filter(e=>e.dataset.k!==d.k),l=B.length?A.indexOf(B[B.length-1])+1:A.length;if(!B.length)return {z:'s',n:null,row:null,e:c.querySelector('.shd-add')};return {z:'s',n:A[l]?A[l].dataset.k:null,row,e:null}}
const G_dh=()=>Math.round(Math.max(120,Math.min(178,SHD.G.bh)));
function shwGap(z){const b=document.getElementById('shd'),G=SHD.G,d=SHW.d;b.querySelectorAll('.shw-gp').forEach(e=>{if(e!==z.e)e.classList.remove('shw-gp')});b.querySelectorAll('.shw-ge').forEach(e=>{if(e!==z.row||z.e)e.classList.remove('shw-ge')});if(z.e)z.e.classList.add('shw-gp');else if(z.row)z.row.classList.add('shw-ge');const R=z.row||z.e&&z.e.parentNode;
 b.querySelectorAll('.shd-row').forEach(r=>{const on=r.querySelector('.shd-b.on:not(.shw-src)'),n=[...r.querySelectorAll('.shd-b')].filter(e=>!e.classList.contains('shw-src')).length+(r===R&&z.z==='s'?1:0),w=Math.min(on?G.s2:G.sw,(G.rw-(on?G.ow:0))/Math.max(1,n));r.style.setProperty('--sw',w.toFixed(1)+'px');if(r===R)SHW.gw=w});b.style.setProperty('--gp',(SHW.gw||44).toFixed(1)+'px')}
function shwMove(e){const d=SHW.d;if(!d)return;const p=shwPt(e);
 if(!d.on){if(Math.hypot(e.clientX-d.cx,e.clientY-d.cy)<7)return;const s=[...document.querySelectorAll(d.from==='s'?'#shd .shd-sc .shd-b[data-k]':'#shd .shw-in .shd-b')].find(x=>x.dataset.k===d.k);if(!s){SHW.d=null;return}d.on=true;shwTag(null);const w=s.offsetWidth,h=s.offsetHeight,b=document.getElementById('shd'),c=b.querySelector('.shd-sc');
  let x,y;if(d.from==='s'){x=SHD.G.pad+s.offsetLeft;y=s.closest('.shd-fr').offsetTop+18-c.scrollTop}else{const i=b.querySelector('.shw-in');x=SHD.G.pad+s.offsetLeft;y=SHD.G.sh-G_dh()-4+s.offsetTop-i.scrollTop}d.dx=d.p.x-x;d.dy=d.p.y-y;if(Math.abs(d.dx-w/2)>w)d.dx=w/2;if(d.dy<0||d.dy>h)d.dy=h/2;
  const g=s.cloneNode(true);g.classList.remove('on');g.removeAttribute('data-shd');g.removeAttribute('data-shw');g.removeAttribute('data-k');g.style.width=w+'px';g.style.height=h+'px';b.querySelector('.shw-dl').replaceChildren(g);b.style.setProperty('--sws',w+'px');s.classList.add('shw-src');const o=s.nextElementSibling;if(o&&o.classList.contains('shd-o'))o.classList.remove('in');b.classList.add('shw-dg');document.body.style.userSelect='none'}
 d.e=e;d.pt=p;const z=shwZone(p);d.z=z.z;d.n=z.n;const b=document.getElementById('shd');if(!b){shwEnd(true);return}b.querySelector('.shw-dl').firstChild.style.transform=`translate(${(p.x-d.dx).toFixed(1)}px,${(p.y-d.dy).toFixed(1)}px)`;b.classList.toggle('shw-hot',z.z==='d'&&d.from==='s');shwGap(z.z==='s'?z:{z:''});shwSay();if(!SHW.raf)SHW.raf=requestAnimationFrame(shwAuto)}
/* 끄는 동안 위아래 끝에 가면 책장이 천천히 넘어감 */
function shwAuto(){SHW.raf=0;const d=SHW.d,c=document.querySelector('#shd .shd-sc');if(!d||!d.on||!c)return;const lo=SHD.G.sh-(SHW.open?G_dh()+22:0),v=d.pt.y<36?-9:d.pt.y>lo-36&&d.pt.y<=lo?9:0;if(v){const t=c.scrollTop;c.scrollTop+=v;if(c.scrollTop!==t)shwMove(d.e);SHW.raf=SHW.raf||requestAnimationFrame(shwAuto)}}
function shwEnd(no){const d=SHW.d;SHW.d=null;if(!d||!d.on)return;SHW.x=Date.now();document.body.style.userSelect='';const b=document.getElementById('shd');if(!b)return;b.classList.remove('shw-dg','shw-hot');b.querySelector('.shw-dl').replaceChildren();
 const clr=()=>{b.querySelectorAll('.shw-gp,.shw-ge,.shw-src').forEach(e=>e.classList.remove('shw-gp','shw-ge','shw-src'));b.querySelectorAll('.shd-b.on+.shd-o').forEach(o=>o.classList.add('in'));b.querySelectorAll('.shd-row').forEach(shdSw)};
 if(no||!d.z||d.z==='d'&&d.from==='d'){clr();shwSay();return}
 if(d.z==='d'){clr();shwRm(d.k)}
 else if(d.from==='d'){clr();shwIns(d.k,d.n)}
 else{const V=SHF.L.map(x=>x.k),i=V.indexOf(d.k);if((V[i+1]||null)===d.n){clr();shwSay();return}shwFlip(()=>{shoMove(d.k,d.n);shdDraw(true)});try{track('shelf_order',{m:{k:d.k}})}catch(e){}}shwSay()}
if(SHW_ON){
 addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button||!shwOk())return;const b=e.target.closest&&e.target.closest('#shd .shd-b[data-k]');if(!b||SHW.d&&SHW.d.on)return;SHW.d={k:b.dataset.k,from:b.dataset.shw?'d':'s',cx:e.clientX,cy:e.clientY,p:shwPt(e)}},true);
 addEventListener('pointermove',e=>{if(SHW.d)shwMove(e)});
 addEventListener('pointerup',()=>shwEnd());addEventListener('pointercancel',()=>shwEnd(true));addEventListener('blur',()=>shwEnd(true));
 /* 찾기 칸에 글을 쓰면 브라우저가 바깥 틀까지 옆으로 밀어 버리는 것을 되돌림 */
 document.addEventListener('scroll',e=>{const t=e.target,b=document.getElementById('shd');if(!b||t===document||!t.contains||t.classList.contains('shd-sc')||t.classList.contains('shw-in'))return;if(t.contains(b)||b.contains(t)){if(t.scrollLeft)t.scrollLeft=0;if(t.scrollTop)t.scrollTop=0}},true);
 document.addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest('#shd'))e.preventDefault()});
 document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'||!e.target.closest)return;if(e.target.closest('.shw-rm'))return;shwTag(shwIn()?e.target.closest('#shd .shd-sc .shd-b[data-k]'):null)});
 document.addEventListener('input',e=>{if(e.target.id==='shwQ'){e.stopPropagation();shwSeek(e.target.value)}},true);
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&SHW.d&&SHW.d.on){e.preventDefault();e.stopPropagation();shwEnd(true);return}if(!shwIn())return;if(e.target.id==='shwQ'){if(e.key==='Escape'){e.preventDefault();shwClose()}e.stopPropagation();return}
  const b=e.target.closest&&e.target.closest('#shd .shd-sc .shd-b[data-k]');if(b&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();shwRm(b.dataset.k)}},true);
 window.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#shd'))return;if(SHW.x&&Date.now()-SHW.x<80){SHW.x=0;e.preventDefault();e.stopImmediatePropagation();return}
  const f=e.target.closest('[data-act="shp-off"]');if(f&&shwOk()){e.preventDefault();e.stopImmediatePropagation();shwRm(f.dataset.k);return}
  const b=e.target.closest('[data-shw]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const a=b.dataset.shw;if(a==='t'){if(SHW.open)shwClose();else shwOpen()}else if(a==='b')shwIns(b.dataset.k);else if(a==='rm')shwRm(b.dataset.k)},true)}
