/* @load 20261222-1510 배역 투표 "주연과 조연"(12/22 David 승인, 시안 "사진 연출" 기본 조합)
   한 명은 크게(주연), 나머지 후보는 크기와 자른 모양이 서로 다른 조연으로 한 화면에. 조연을 누르거나 옆으로 밀면 그 사진이 주연 자리로 0.5초에 커지고 주연은 그 자리로 들어감.
   후보가 7명(낮은 화면은 5명)을 넘으면 마지막 칸이 "다른 후보 N명"이고 누르면 조연이 다음 묶음으로 바뀜. 확정하면 카드가 흩날리는 대신 주연에만 조명이 남음.
   고르는 순서(주연 한 번 더 누르기 → 확정, 아래 주 버튼은 한 번에 확정), 후보 섞기(hcCands), 고른 자리 기록(pos), HC.sel의 뜻은 예전 그대로.
   칸 자리는 모두 백분율이라 사진이 늦게 와도 밀리지 않음. 되돌리기 LDK_ON=false(예전 부채꼴) */
const LDK_ON=true;
const LDK={key:'',n:0,ord:[]};
/* 후보 수별 자리 [왼쪽, 위, 폭, 높이] %. 첫 칸이 주연 */
const LDK_S={1:[[0,0,100,100]],2:[[0,0,62,100],[62,0,38,100]],3:[[0,0,64,100],[64,0,36,54],[64,54,36,46]],4:[[0,0,66,100],[66,0,34,40],[66,40,34,32],[66,72,34,28]],
 5:[[0,0,58,100],[58,0,21,52],[79,0,21,44],[58,52,21,48],[79,44,21,56]],6:[[0,0,56,100],[56,0,22,36],[78,0,22,50],[56,36,22,32],[56,68,22,32],[78,50,22,50]],
 7:[[0,0,56,100],[56,0,22,35],[78,0,22,32],[56,35,22,32],[78,32,22,35],[56,67,22,33],[78,67,22,33]]};
/* 12/22: 후보 3, 4명은 조연이 넓고 납작한 칸으로 쌓여 이마가 잘렸음. 칸이 낮으면 조연 폭을 줄이고(sm), 더 낮으면 나란히 세움(xs) */
const LDK_SM={4:[[0,0,75,100],[75,0,25,34],[75,34,25,33],[75,67,25,33]]};
const LDK_XS={3:[[0,0,48,100],[48,0,26,100],[74,0,26,100]],4:[[0,0,40,100],[40,0,20,100],[60,0,20,100],[80,0,20,100]]};
const ldkH=arc=>{const h=arc?arc.clientHeight:0;return h>0&&h<250?2:h>0&&h<380?1:0};
/* 자리 순서: 주연을 바꾸면 두 사진만 자리를 맞바꿈 */
function ldkOrd(n){if(LDK.key!==HC.key||LDK.n!==n){LDK.key=HC.key;LDK.n=n;LDK.ord=Array.from({length:n},(_,i)=>(HC.sel+i)%n);return}
 const o=LDK.ord,k=o.indexOf(HC.sel);if(k>0){const a=o[0];o[0]=o[k];o[k]=a}}
/* 12/22: 낮은 칸(작은 휴대폰)에서는 조연 사진이 납작해져 얼굴이 잘리므로 한 번에 다섯 칸까지만 */
const ldkMax=arc=>ldkH(arc)===2?5:7;
function ldkLay(){const arc=document.getElementById('hcArc'),r=curRole();if(!arc||!r)return;const n=hcCands(r).length;if(ld2On(n))return ld2Lay();const mx=ldkMax(arc),more=n>mx,m=more?mx:n,lv=ldkH(arc),S=(lv===2&&LDK_XS[m])||(lv===1&&LDK_SM[m])||LDK_S[m];if(!S)return;arc.dataset.ldh=lv;arc.classList.toggle('ld-low',lv>0);ldkOrd(n);arc.classList.add('lead');
 const put=(el,s)=>{const w=s[0]+s[2]>99.9?0:2,h=s[1]+s[3]>99.9?0:2,st=el.style;st.left=s[0]+'%';st.top=s[1]+'%';st.width=`calc(${s[2]}% - ${w}px)`;st.height=`calc(${s[3]}% - ${h}px)`};
 arc.querySelectorAll('.card').forEach(el=>{const k=LDK.ord.indexOf(+el.dataset.hc),off=k<0||k>=(more?m-1:m);el.classList.toggle('ld-off',off);if(!off)put(el,S[k])});
 let b=arc.querySelector('.ld-more');if(!more||HC.voted){if(b)b.remove();return}
 if(!b){b=document.createElement('button');b.type='button';b.className='ld-more';b.dataset.act='ld-more';arc.appendChild(b)}put(b,S[m-1]);
 const t=`+${n-m+1}`;if(b.firstChild?.textContent!==t){b.innerHTML=`<b>${t}</b><span>다른 후보</span>`;b.setAttribute('aria-label',`다른 후보 ${n-m+1}명 보기`)}}
if(LDK_ON){
 const tf=hcTf;hcTf=function(){const o=tf.apply(this,arguments);o.tf='none';o.z=o.on?3:1;return o};
 hcFlutter=function(el){el.classList.remove('on','ask-on');el.style.zIndex=1;const a=el.querySelector('.ask');if(a)a.remove()};/* 확정 연출은 조명(live_lead.css .picked) */
 /* 칸 높이가 나중에 정해지면(hcFit) 칸 수를 다시 맞춤 */
 const ldRO=typeof ResizeObserver==='function'?new ResizeObserver(es=>{const a=es[0].target;if(a.classList.contains('ld2')||+a.dataset.ldh!==ldkH(a))ldkLay()}):null;
 const hu=hcUpdate;hcUpdate=function(){const r=hu.apply(this,arguments);try{ldkLay();const a=document.getElementById('hcArc');if(ldRO&&a&&!a.dataset.ldo){a.dataset.ldo='1';ldRO.disconnect();ldRO.observe(a)}}catch(e){}return r};
 /* 다른 후보: 조연 자리를 다음 묶음으로. 주연은 그대로 */
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="ld-more"]');if(!b)return;e.preventDefault();e.stopPropagation();if(HC.voted||(HC.swiped&&Date.now()-HC.swiped<300))return;const o=LDK.ord,rest=o.slice(1),q=ldkMax(b.parentElement)-2;LDK.ord=[o[0],...rest.slice(q),...rest.slice(0,q)];
  HC.confirm=false;hcUpdate();const arc=b.parentElement;arc.classList.remove('ld-in');void arc.offsetWidth;arc.classList.add('ld-in');try{track('ld_more',{t:curTopic().id,r:curRole().id,m:{n:o.length}})}catch(x){}},true)}
