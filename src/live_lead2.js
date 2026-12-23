/* @load 20261223-0600 배역 투표 "돌아가는 주연"(12/23 David, 시안 40번 B안)
   처음에는 아무도 고르지 않은 상태(HC.sel -1). 큰 자리는 보이는 후보가 1.5초씩 차례로 맡고, 오른쪽 작은 사진은 모두 같은 크기로 제자리에 있음(잘못 누르지 않게).
   작은 사진(또는 큰 사진)을 누르면 멈추고 그 배우가 큰 자리에. 주 버튼은 누르기 전에는 회색. 한 묶음은 6명, 나머지는 원작 배우 칩 옆 "다른 후보 N명".
   이미 정해진 배우가 있으면(내가 고른 배역, 좋아하는 배우로 시작) 돌지 않고 그 배우부터. 후보가 1명이면 예전 화면.
   움직임 줄이기 설정이면 돌지 않고 큰 자리에 물음표. 되돌리기 LD2_ON=false(주연 한 명이 크게 시작하는 live_lead.js) */
var LD2_ON=true;
const LD2_MS=1500,LD2_CAP=6;
const LD2={key:'',n:0,off:0,at:0,sel:-2,t:0,sig:'',down:-1};
function ld2On(n){return !!LD2_ON&&LDK_ON&&n>1}
const ld2Still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
/* 지금 묶음의 후보 번호들 */
function ld2Page(n){const m=Math.min(n,LD2_CAP);return Array.from({length:m},(_,k)=>(LD2.off+k)%n)}
/* 작은 사진 자리: 폭과 높이가 모두 같음. [큰 자리 폭 %, 칸 수, 줄 수] */
function ld2Grid(m,H){if(H>0&&H<330)return m<=2?[50,m,1]:m===3?[42,3,1]:m===4?[50,2,2]:[42,3,2];return m<=3?[62,1,Math.max(2,m)]:[55,2,Math.ceil(m/2)]}
function ld2Lay(){const arc=document.getElementById('hcArc'),r=curRole();if(!arc||!r)return;const cs=hcCands(r),n=cs.length;
 if(LD2.key!==HC.key||LD2.n!==n){LD2.key=HC.key;LD2.n=n;LD2.off=0;LD2.at=0;LD2.sel=-2}
 if(HC.sel!==LD2.sel){LD2.sel=HC.sel;if(HC.sel>=0&&!ld2Page(n).includes(HC.sel))LD2.off=Math.floor(HC.sel/LD2_CAP)*LD2_CAP}
 const pg=ld2Page(n),m=pg.length,H=arc.clientHeight,[bw,co,ro]=ld2Grid(m,H),idle=HC.sel<0;LD2.at%=m;
 arc.classList.add('lead','ld2');arc.classList.toggle('ld2-idle',idle);arc.classList.remove('ld-low');arc.classList.toggle('ld2-sm',H>0&&H<330);
 let b=arc.querySelector('.ld2-b');if(!b){b=document.createElement('div');b.className='card on ld2-b';b.setAttribute('aria-hidden','true');arc.prepend(b);LD2.sig=''}
 b.classList.add('on');b.classList.toggle('ask-on',HC.confirm);b.style.width=`calc(${bw}% - 3px)`;
 /* 틈 3px을 뺀 나머지를 똑같이 나눔(모든 작은 사진이 정확히 같은 크기) */const W=`(${100-bw}% - ${3*(co-1)}px)/${co}`,T=`(100% - ${3*(ro-1)}px)/${ro}`;
 arc.querySelectorAll('.card[data-hc]').forEach(el=>{const i=+el.dataset.hc,k=pg.indexOf(i),s=el.style;el.classList.remove('on','ask-on');const a=el.querySelector('.ask');if(a)a.remove();
  el.classList.toggle('ld-off',k<0);el.classList.toggle('ld2-s',i===HC.sel);el.setAttribute('aria-pressed',i===HC.sel?'true':'false');if(k<0)return;
  const c=k%co,q=Math.floor(k/co);s.left=`calc(${bw}% + (${W} + 3px)*${c})`;s.top=`calc((${T} + 3px)*${q})`;s.width=`calc(${W})`;s.height=`calc(${T})`});
 /* 큰 자리: 묶음의 후보를 겹쳐 두고 보이는 것만 바꿈(사진은 작은 칸과 같은 w780이라 대부분 더 받지 않음). 고른 배우가 다른 묶음이면 그 배우도 */
 const ids=HC.sel>=0&&!pg.includes(HC.sel)?[...pg,HC.sel]:pg,sig=HC.key+'|'+ids.join()+'|'+ids.map(i=>hcImg(cs[i].name)?1:0).join('');
 if(LD2.sig!==sig||!b.firstChild){LD2.sig=sig;b.innerHTML=ids.map(i=>{const c=cs[i],u=hcImg(c.name),src=arc.querySelector(`.card[data-hc="${i}"] .nm`);return `<div class="ld2-l${c.keep?' keep':''}" data-i="${i}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc(c.name[0])}</span>${c.keep?'<span class="kp">ORIGINAL</span>':''}<span class="nm">${src?src.innerHTML:''}</span></div>`}).join('')+(ld2Still()?'<div class="ld2-q">?</div>':'')}
 let a=b.querySelector('.ask');if(HC.confirm&&!a)b.insertAdjacentHTML('beforeend','<span class="ask"><b>한 표 확정?</b><small>한 번 더 탭</small></span>');else if(!HC.confirm&&a)a.remove();
 ld2Show();ld2More(arc,n);clearTimeout(LD2.t);if(idle&&!ld2Still())LD2.t=setTimeout(ld2Tick,LD2_MS)}
function ld2Cur(){return HC.sel>=0?HC.sel:ld2Still()?-1:ld2Page(LD2.n)[LD2.at]}
function ld2Show(){const arc=document.getElementById('hcArc');if(!arc)return;const cur=ld2Cur();
 arc.querySelectorAll('.ld2-l').forEach(e=>e.classList.toggle('v',+e.dataset.i===cur));
 arc.querySelectorAll('.card[data-hc]').forEach(e=>e.classList.toggle('ld2-n',HC.sel<0&&+e.dataset.hc===cur))}
function ld2Step(k){if(ld2Still())return;const m=Math.min(LD2.n,LD2_CAP);LD2.at=(LD2.at+k+m)%m;ld2Show();clearTimeout(LD2.t);LD2.t=setTimeout(ld2Tick,LD2_MS)}
/* 시트나 다른 화면이 덮고 있거나 손을 대고 있으면 넘기지 않음 */
function ld2Tick(){const arc=document.getElementById('hcArc');if(!arc||HC.sel>=0||HC.voted)return;
 const q=arc.getBoundingClientRect(),top=!document.hidden&&q.width?document.elementFromPoint(q.left+q.width/4,q.top+q.height/2):null;
 if(top&&arc.contains(top)&&LD2.down<0)ld2Step(1);else{clearTimeout(LD2.t);LD2.t=setTimeout(ld2Tick,600)}}
/* 원작 배우 칩 옆 "다른 후보 N명". 칩이 나중에 붙으므로(live_c2.js) 그린 뒤에도 자리를 맞춤 */
function ld2More(arc,n){const box=arc.closest('.hc'),hd=box&&box.querySelector('.hc-hd > div');if(!hd)return;let w=hd.querySelector('.ld2-row');
 if(n<=LD2_CAP||HC.voted){const x=w&&w.querySelector('.ld2-m');if(x)x.remove();return}
 if(!w){w=document.createElement('div');w.className='ld2-row';hd.appendChild(w)}
 const og=hd.querySelector(':scope > .hc-og');if(og)w.prepend(og);
 if(!w.querySelector('.ld2-m'))w.insertAdjacentHTML('beforeend',`<button type="button" class="ld2-m" data-act="ld-more">다른 후보 ${n-LD2_CAP}명 ›</button>`)}
/* 고르기 전에는 빈 줄로 자리만 둠(12/23 David, 문구 정리). 고른 뒤의 "배우 페이지 보기" 줄과 높이가 같아야 누르는 순간 화면이 다시 맞춰지며 사진이 움직이지 않음 */
{const hh=hcHint;hcHint=function(r,cs){return cs&&HC.sel<0&&!HC.voted&&ld2On(cs.length)?'<span class="hc-fan ld2-h" aria-hidden="true">&nbsp;</span>':hh.apply(this,arguments)}}
{const rc=renderDeckC;renderDeckC=function(){const x=rc.apply(this,arguments);try{const arc=document.getElementById('hcArc'),r=curRole();if(arc&&r){const n=hcCands(r).length;if(ld2On(n))ld2More(arc,n)}}catch(e){}return x};
 const arcOf=e=>e.target.closest&&e.target.closest('#hcArc.ld2');
 document.addEventListener('pointerdown',e=>{LD2.down=arcOf(e)?ld2Cur():-1;if(LD2.down>=0)LD2.dn=LD2.down},true);
 for(const k of ['pointerup','pointercancel'])document.addEventListener(k,()=>{LD2.down=-1},true);
 document.addEventListener('click',e=>{const m=e.target.closest('.ld2-m');
  if(m){e.preventDefault();e.stopPropagation();if(HC.voted)return;LD2.off=(LD2.off+LD2_CAP)%LD2.n;LD2.at=0;HC.confirm=false;hcUpdate();const arc=document.getElementById('hcArc');if(arc){arc.classList.remove('ld-in');void arc.offsetWidth;arc.classList.add('ld-in')}try{track('ld_more',{t:curTopic().id,r:curRole().id,m:{n:LD2.n}})}catch(x){}return}
  /* 큰 사진을 누르면 손을 댄 순간 보이던 배우를 고름 */
  if(e.target.closest('#hcArc .ld2-b')){e.preventDefault();e.stopPropagation();if(HC.swiped&&Date.now()-HC.swiped<300)return;const i=HC.sel>=0?HC.sel:LD2.dn;if(i>=0)hcTap(i)}},true)}
