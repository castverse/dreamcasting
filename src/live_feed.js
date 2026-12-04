/* ---------- 광장 카드 피드: 섹션마다 카드 한 장. 화면 가운데서 멀어질수록 작아지고 흐려짐(틸트 시프트). 동작 줄이기 설정이면 스냅만 ---------- */
(function(){const FB=10,RM=matchMedia('(prefers-reduced-motion: reduce)');let on=false,raf=0,cards=[],cur=null;
 ['t','b'].forEach(k=>{const d=document.createElement('div');d.className='fd-lens '+k;d.setAttribute('aria-hidden','true');document.body.appendChild(d)});
 const clear=c=>{c.style.filter=c.style.transform=c.style.opacity='';c._fk=null};
 function paint(){raf=0;if(!on)return;const vh=innerHeight,tb=$('#tabbar'),th=tb&&tb.getClientRects().length?tb.offsetHeight:0,av=vh-th,mid=av/2,rm=RM.matches;let best=null,bd=1e9;
  /* 화면 안에 다 보이는 카드는 선명하게, 화면 밖으로 잘려 나간 비율만큼 흐리게 */
  const D=cards.map(c=>{const r=c.getBoundingClientRect(),hid=Math.max(0,-r.top)+Math.max(0,r.bottom-av),fr=r.height?Math.min(1,hid/r.height):1;return [c,r,fr,Math.abs(r.top+r.height/2-mid)]});
  D.forEach(x=>{const k=x[2]*10000+x[3];if(k<bd){bd=k;best=x[0]}});
  const se=document.scrollingElement,R=document.documentElement;R.classList.toggle('fd-top',se.scrollTop<8);R.classList.toggle('fd-end',se.scrollTop+vh>=se.scrollHeight-4);
  for(const [c,r,fr] of D){
   if(rm||r.bottom<-vh*.3||r.top>vh*1.3){if(c._fk!==''){clear(c);c._fk=''}continue}
   const e=Math.min(Math.max(0,fr-.08)/.6,1.3),bl=Math.round(FB*Math.pow(e,1.4)*2)/2,k=bl+'|'+e.toFixed(2);if(c._fk===k)continue;c._fk=k;
   if(e<=0){c.style.filter=c.style.transform=c.style.opacity='';continue}
   const m=Math.min(e,1);c.style.filter=`blur(${bl}px) brightness(${(1-.25*m).toFixed(3)}) saturate(${(1-.3*m).toFixed(2)})`;c.style.transform=`scale(${(1-.06*m).toFixed(3)})`;c.style.opacity=(1-.15*m).toFixed(3)}
  if(best!==cur){if(cur)cur.classList.remove('cur');cur=best;if(cur)cur.classList.add('cur')}}
 const req=()=>{if(on&&!raf)raf=requestAnimationFrame(paint)};
 /* 높이를 맞춘 카드에서 넘치는 목록 줄은 뒤에서부터 숨기고, 목록이 없으면 그 카드만 내용 높이로 */
 let fitting=false,mo=null;
 function fit(){if(!on)return;fitting=true;try{for(const c of cards){c.classList.remove('fd-auto');c.querySelectorAll('[data-fdh]').forEach(x=>x.removeAttribute('data-fdh'));const m=c.querySelector('.fd-more');if(m)m.remove();
  if(c.scrollHeight<=c.clientHeight+2)continue;const items=[...c.querySelectorAll('li,.hb-pm,.ug-list>li,.hb-lead>li')].filter(x=>!x.closest('.yr-ins'));let n=0;
  while(c.scrollHeight>c.clientHeight+2&&items.length){const x=items.pop();x.setAttribute('data-fdh','');n++}
  if(c.scrollHeight>c.clientHeight+2){c.querySelectorAll('[data-fdh]').forEach(x=>x.removeAttribute('data-fdh'));c.classList.add('fd-auto');continue}
  if(n){const last=[...c.querySelectorAll('li,.hb-pm')].filter(x=>!x.hasAttribute('data-fdh')).pop();const sp=document.createElement('small');sp.className='fd-more';sp.textContent=`${n}개 더 있어요. 눌러서 전체 보기`;const tgt=c.querySelector('.hb-more');if(tgt){sp.style.cursor='pointer';sp.onclick=()=>tgt.click()}else sp.textContent=`${n}개 더 있어요`;
   if(last&&last.parentNode){last.parentNode.after?last.parentNode.after(sp):0}while(c.scrollHeight>c.clientHeight+2){const v=[...c.querySelectorAll('li,.hb-pm')].filter(x=>!x.hasAttribute('data-fdh')&&!x.closest('.yr-ins')).pop();if(!v)break;v.setAttribute('data-fdh','');n++;sp.textContent=sp.textContent.replace(/^\d+/,n)}}}}finally{fitting=false;if(mo)mo.takeRecords()}}
 function tag(){const h=$('#hub');cards.forEach(c=>{if(!h||c.parentNode!==h)clear(c)});cards=h?[...h.children].filter(e=>!e.hidden&&e.offsetHeight>0):[];cards.forEach(c=>c.classList.add('fd'));fit();if(cards[0])document.documentElement.style.scrollPaddingTop=Math.max(0,Math.round(cards[0].getBoundingClientRect().top+scrollY))+'px';req()}
 function setOn(v){if(v===on){if(v)tag();return}on=v;document.documentElement.classList.toggle('feed',v);if(!v){document.documentElement.classList.remove('fd-top','fd-end','fd-snap');document.documentElement.style.scrollPaddingTop=''}if(v)tag();else{cards.forEach(c=>{clear(c);c.classList.remove('cur')});cur=null}}
 const f=applyView;applyView=function(){f.apply(this,arguments);setOn(false)} /* 12/3: 이야기 탭은 섞인 피드라 카드 초점 흐림과 스냅을 끔 */;
 const h=$('#hub');let mq=0;if(h){mo=new MutationObserver(rs=>{if(!on||fitting||mq)return;if(rs.every(r=>r.target.closest&&r.target.closest('[data-cd],.fd-more')))return;mq=requestAnimationFrame(()=>{mq=0;tag()})});mo.observe(h,{childList:true,subtree:true})}
 /* 스냅은 첫 손동작 뒤에 켬: 불러오는 동안 화면이 저절로 튀지 않게 */
 const arm=()=>{if(on)document.documentElement.classList.add('fd-snap')};['touchstart','wheel','keydown','pointerdown'].forEach(k=>addEventListener(k,arm,{passive:true}));
 /* 자석처럼: 살짝 넘겼는데 원래 카드로 돌아오면 그 방향의 다음 카드로 붙임. 아주 약한 손동작(40px 미만)은 그대로 */
 let gi=0,gCard=null,ty=null,touching=false,endT=0,auto=false,armed=false;
 const gStart=()=>{if(!on||auto)return;if(!armed){armed=true;gi=0;gCard=cur}};
 addEventListener('touchstart',e=>{touching=true;armed=false;gStart();ty=e.touches[0]?e.touches[0].clientY:null},{passive:true});
 addEventListener('touchmove',e=>{if(ty!=null&&e.touches[0])gi=ty-e.touches[0].clientY},{passive:true});
 addEventListener('touchend',()=>{touching=false;ty=null;clearTimeout(endT);endT=setTimeout(settle,260)},{passive:true});
 addEventListener('wheel',e=>{gStart();gi+=e.deltaY;clearTimeout(endT);endT=setTimeout(settle,260)},{passive:true});
 function settle(){if(!on||touching)return;if(auto){auto=false;armed=false;return}if(!armed)return;const dy=gi,c=gCard;armed=false;gi=0;paint();
  if(!c||cur!==c||Math.abs(dy)<40||RM.matches)return;const av=innerHeight-(($('#tabbar')||{}).offsetHeight||0);if(c.offsetHeight>av)return;
  const i=cards.indexOf(c),n=cards[i+(dy>0?1:-1)];if(!n)return;auto=true;n.scrollIntoView({block:'center',behavior:'smooth'})}
 addEventListener('scroll',()=>{if(touching)return;clearTimeout(endT);endT=setTimeout(settle,200)},{passive:true});
 addEventListener('scroll',req,{passive:true});addEventListener('resize',()=>{fit();req()});
 setOn(curView()==='hub')})();
