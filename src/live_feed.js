/* ---------- 광장 카드 피드: 섹션마다 카드 한 장. 화면 가운데서 멀어질수록 작아지고 흐려짐(틸트 시프트). 동작 줄이기 설정이면 스냅만 ---------- */
(function(){const FB=10,RM=matchMedia('(prefers-reduced-motion: reduce)');let on=false,raf=0,cards=[],cur=null;
 ['t','b'].forEach(k=>{const d=document.createElement('div');d.className='fd-lens '+k;d.setAttribute('aria-hidden','true');document.body.appendChild(d)});
 const clear=c=>{c.style.filter=c.style.transform=c.style.opacity='';c._fk=null};
 function paint(){raf=0;if(!on)return;const vh=innerHeight,tb=$('#tabbar'),th=tb&&tb.getClientRects().length?tb.offsetHeight:0,av=vh-th,mid=av/2,rm=RM.matches;let best=null,bd=1e9;
  const D=cards.map(c=>{const r=c.getBoundingClientRect();return [c,r,(r.top+r.height/2-mid)/(av*.75)]});D.forEach(x=>{if(Math.abs(x[2])<bd){bd=Math.abs(x[2]);best=x[0]}});
  const se=document.scrollingElement,edge=se.scrollTop<8||se.scrollTop+vh>=se.scrollHeight-4,sh=edge&&best?D.find(x=>x[0]===best)[2]:0;
  const R=document.documentElement;R.classList.toggle('fd-top',se.scrollTop<8);R.classList.toggle('fd-end',se.scrollTop+vh>=se.scrollHeight-4);
  for(const [c,r,d0] of D){const a=Math.abs(d0-sh);
   if(rm||r.bottom<-vh*.3||r.top>vh*1.3){if(c._fk!==''){clear(c);c._fk=''}continue}
   const e=Math.min(Math.max(0,a-.12)/.88,1.3),bl=Math.round(FB*Math.pow(e,1.4)*2)/2,k=bl+'|'+e.toFixed(2);if(c._fk===k)continue;c._fk=k;
   if(e<=0){c.style.filter=c.style.transform=c.style.opacity='';continue}
   const m=Math.min(e,1);c.style.filter=`blur(${bl}px) brightness(${(1-.25*m).toFixed(3)}) saturate(${(1-.3*m).toFixed(2)})`;c.style.transform=`scale(${(1-.06*m).toFixed(3)})`;c.style.opacity=(1-.15*m).toFixed(3)}
  if(best!==cur){if(cur)cur.classList.remove('cur');cur=best;if(cur)cur.classList.add('cur')}}
 const req=()=>{if(on&&!raf)raf=requestAnimationFrame(paint)};
 function tag(){const h=$('#hub');cards.forEach(c=>{if(!h||c.parentNode!==h)clear(c)});cards=h?[...h.children].filter(e=>!e.hidden&&e.offsetHeight>0):[];cards.forEach(c=>c.classList.add('fd'));if(cards[0])document.documentElement.style.scrollPaddingTop=Math.max(0,Math.round(cards[0].getBoundingClientRect().top+scrollY))+'px';req()}
 function setOn(v){if(v===on){if(v)tag();return}on=v;document.documentElement.classList.toggle('feed',v);if(!v){document.documentElement.classList.remove('fd-top','fd-end','fd-snap');document.documentElement.style.scrollPaddingTop=''}if(v)tag();else{cards.forEach(c=>{clear(c);c.classList.remove('cur')});cur=null}}
 const f=applyView;applyView=function(){f.apply(this,arguments);setOn(curView()==='hub')};
 const h=$('#hub');if(h)new MutationObserver(()=>{if(on)requestAnimationFrame(tag)}).observe(h,{childList:true});
 /* 스냅은 첫 손동작 뒤에 켬: 불러오는 동안 화면이 저절로 튀지 않게 */
 const arm=()=>{if(on)document.documentElement.classList.add('fd-snap')};['touchstart','wheel','keydown','pointerdown'].forEach(k=>addEventListener(k,arm,{passive:true}));
 addEventListener('scroll',req,{passive:true});addEventListener('resize',req);
 setOn(curView()==='hub')})();
