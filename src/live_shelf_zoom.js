/* @load 20261230-0530 내 도감 데스크탑 책장 줌인(12/29 PT David "특정 작품을 고르면 해당 작품 화면이 줌인 되게", "다른 작품을 고르면 잠깐 줌아웃돼서 전체 책장을 보여줬다가 그 작품으로 다시 줌인"). 규칙은 docs/rules/2026-12-30-shelf-zoom.md
   책장 안쪽(.shd-cam)만 옮기고 키움. 기운 각도는 그대로. 크게 볼 때 내 캐스팅 글은 실제 글자 크기로 다시 씀(.shz-ct). 되돌리기 SHZ_ON=false */
const SHZ_ON=true;
const SHZ={k:null,to:null,z:1,T:[],x:0,y:0,at:0,w:0,d:false};
const shzB=()=>document.getElementById('shd'),shzCam=()=>document.querySelector('#shd .shd-cam');
const shzClr=()=>{SHZ.T.forEach(clearTimeout);SHZ.T=[]};
/* 다 펼쳐진 뒤의 자리를 계산으로 구함(책 폭이 움직이는 중에도 맞게) */
function shzAt(k){const b=shzB(),G=SHD.G,e=[...b.querySelectorAll('.shd-sc .shd-b[data-k]')].find(x=>x.dataset.k===k);if(!e)return null;const c=b.querySelector('.shd-sc'),fr=e.closest('.shd-fr'),i=[...e.parentNode.querySelectorAll('.shd-b')].indexOf(e),st=c.scrollTop,sh=G.sh-(SHW.open?G_dh()+22:0),mz=sh*.93/(G.bh+16);
 let x=G.pad+i*G.s2,w=G.s2+G.ow,z=Math.min(mz,G.rw*.95/w,2.6);if(z<1.7){x+=G.s2;w=G.ow;z=Math.min(mz,G.rw/w,2.6)}z=Math.max(1,z);
 const y=fr.offsetTop+18,H=c.querySelector('.shd-cam').offsetHeight,R=G.pad+G.rw;let tx=G.pad+(G.rw-w*z)/2-x*z,ty=st+(sh-G.bh*z)/2-y*z;tx=Math.min(tx,0);if((x+w)*z+tx>R)tx=R-(x+w)*z;tx=Math.max(tx,G.W-G.W*z);ty=Math.max(Math.min(ty,st),st+sh-H*z);return {e,z,tx,ty}}
function shzCt(k,z){const o=document.querySelector('#shd .shd-o.in .shd-ct'),x=SHF.L.find(y=>y.k===k),G=SHD.G;if(!o||!x)return;shzCtx();const R=x.r.filter(r=>r.n),op=shfOpen(x),H=G.bh*z,mx=Math.max(1,Math.floor((H-(op.length?182:128))/64)),go=/^(movie|tv):\d+$/.test(x.k||'')||!!x.tid,n=R.length>mx?Math.max(1,mx-1):R.length,s=x.s?(x.s/20).toFixed(1):'';
 o.classList.add('shz-big');o.insertAdjacentHTML('beforeend',`<div class="shz-ct" style="--z:${z.toFixed(4)}"><p class="shz-k">${R.length?'내 캐스팅':s?'내 별점 '+s:'직접 꽂은 작품'}${R.length&&s?`<span>내 별점 ${s}</span>`:''}</p>${R.length?R.slice(0,n).map(r=>`<div class="shz-r"><small>${esc(chS(r.ch||''))}${r.h!=null?' <em>적중</em>':r.f>0?` <em>함께한 팬 ${+r.f}</em>`:''}</small><b>${esc(dnS(r.n||''))}</b></div>`).join(''):`<div class="shz-r"><b>${esc(x.t)}</b></div>`}${R.length>n?`<p class="shz-m">외 ${R.length-n}개 배역</p>`:''}
 <div class="shz-bt">${op.length?s8B(`남은 ${op.length}개 고르기`,'mcast','k',{tid:op[0].g,id:+op[0].id}):''}<div>${go?'<button type="button" class="s8-l" data-shd="w">작품 보기</button>':''}<button type="button" class="s8-l" data-act="shp-off" data-k="${esc(x.k)}">책장에서 빼기</button></div></div></div>`);
 const im=document.querySelector('#shd .shd-o.in .shd-po img');if(im&&x.p){const u=ckSz(arcPo(x.p),'w780');if(im.src!==u){const p=new Image();p.onload=()=>{if(im.isConnected)im.src=u};p.src=u}}}
function shzCtx(){document.querySelectorAll('#shd .shz-ct').forEach(e=>e.remove());document.querySelectorAll('#shd .shz-big').forEach(e=>e.classList.remove('shz-big'))}
function shzSet(t,now){const m=shzCam();if(!m)return;if(now||s8Calm()){m.style.transition='none'}else m.style.transition='';m.style.transform=t;if(m.style.transition){void m.offsetWidth;m.style.transition=''}}
function shzIn(k,now){const b=shzB(),p=b&&shzAt(k);if(!p){shzOut(true);return}SHZ.k=k;SHZ.to=null;SHZ.z=p.z;SHZ.d=SHW.open;SHZ.at=Date.now();SHZ.w=0;const c=b.querySelector('.shd-sc');SHZ.st=c.scrollTop;c.scrollTo({top:SHZ.st,behavior:'auto'});b.classList.add('shz-on');shzCt(k,p.z);SHZ.t=`translate(${p.tx.toFixed(1)}px,${p.ty.toFixed(1)}px) scale(${p.z.toFixed(4)})`;shzSet(SHZ.t,now)}
function shzOut(now){shzClr();SHZ.k=null;SHZ.to=null;SHZ.t='';const b=shzB();if(!b)return;b.classList.remove('shz-on');shzSet('none',now);if(now||s8Calm())shzCtx();else SHZ.T.push(setTimeout(()=>{SHZ.T=[];shzCtx();if(!SHW.d)shdSee()},470))}
if(SHZ_ON&&SHF_ON&&typeof S8!=='undefined'&&S8.on){
 {const f=shdHead;shdHead=function(){return f.apply(this,arguments).replace('</header>','<div class="shd-ac shz-ac"><button type="button" class="s8-b" data-shz="out"><span>책장 전체 보기</span></button></div></header>')}}
 {const f=shdPick;shdPick=function(k){if(!shwOk())return f(k);if(SHZ.to===k)return;if(SHZ.k===k){shdWork(SHF.L.find(x=>x.k===k)||{});return}
  /* 이미 크게 보던 책이 있으면 전체 책장을 한 번 보여 주고 다음 책으로 */
  if(SHZ.k||SHZ.to){const mv=!!SHZ.k;shzClr();if(mv){shzOut();shzClr()}SHZ.to=k;if(s8Calm()){shzCtx();if(SHF.k!==k)f(k);shzIn(k);return}
   SHZ.T.push(setTimeout(()=>{shzCtx();if(SHF.k!==k)f(k)},mv?300:0),setTimeout(()=>{SHZ.T=[];shzIn(k)},mv?860:560));return}
  shzClr();shzCtx();if(SHF.k!==k)f(k);shzIn(k)}}
 {const f=shdDraw;shdDraw=function(){const b=shzB(),m=shzCam();if(b&&!b.firstChild){shzClr();SHZ.k=SHZ.to=null;b.classList.remove('shz-on')}f.apply(this,arguments);const n=shzCam();if(!n||n===m)return;if(SHZ.to&&SHF.k!==SHZ.to&&!SHF.L.some(x=>x.k===SHZ.to)){shzClr();SHZ.to=null}if(!SHZ.k)return;if(SHF.k===SHZ.k)shzIn(SHZ.k,true);else{shzSet(SHZ.t,true);shzOut()}}}
 {const f=shwDraw;shwDraw=function(){f.apply(this,arguments);if(SHZ.k&&SHZ.d!==SHW.open){if(SHW.open)shzOut();else shzIn(SHZ.k)}}}
 addEventListener('pointermove',()=>{if(SHW.d&&SHW.d.on&&(SHZ.k||SHZ.to))shzOut()});
 window.addEventListener('click',e=>{const t=e.target;if(!t.closest||e.defaultPrevented||!shwIn())return;if(t.closest('#shd [data-shz]')){e.preventDefault();e.stopPropagation();shzOut();return}
  if(!t.closest('#shd .shd-sc')||t.closest('button,a'))return;const o=t.closest('.shd-o.in');if(o){if(!SHZ.k&&!SHZ.to&&SHF.k){shzClr();shzIn(SHF.k)}}else if(SHZ.k)shzOut()},true);
 document.addEventListener('wheel',e=>{if(!SHZ.k||e.ctrlKey||!e.target.closest||!e.target.closest('#shd .shd-sc')||Date.now()-SHZ.at<900)return;SHZ.w+=e.deltaY;if(Math.abs(SHZ.w)>80)shzOut()},{passive:true});
 document.addEventListener('scroll',e=>{const t=e.target;if(SHZ.k&&t.classList&&t.classList.contains('shd-sc')&&t.scrollTop!==SHZ.st)t.scrollTop=SHZ.st},true);
 document.addEventListener('focusin',e=>{const t=e.target;if(SHZ.k&&t.matches&&t.matches('#shd .shd-sc .shd-b:not(.on):focus-visible'))shzOut()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&(SHZ.k||SHZ.to)&&shwIn()&&(e.target===document.body||e.target.closest('#shd'))){e.preventDefault();shzOut()}})}
