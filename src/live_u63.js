/* @load 20261229-0700 데스크탑 통일 1(시안 63번, 12/28 David "전부 맞추기", docs/rules/2026-12-29-desktop-unify.md)
   기존 화면의 동작(두 번 누르기, 사선 움직임, 얼굴 맞춤, 되돌리기)은 그대로 두고 데스크탑에서만 배치와 버튼 모양을 바꿈
   끄기 ?u63=0(기기에 기억), 켜기 ?u63=1, 모두 끄기 U63_ON=false */
const U63_ON=true;
const U63=(()=>{try{const q=/[?&]u63=([01])/.exec(location.search);if(q)localStorage.setItem('dc_u63',q[1]);return U63_ON&&localStorage.getItem('dc_u63')!=='0'}catch(e){return U63_ON}})();
const u63On=()=>U63&&document.documentElement.classList.contains('dt');
/* html.u63과 옆 칸 높이(사선 각도를 8도로 지키려면 높이를 알아야 함) */
function u63Tick(){const H=document.documentElement,on=u63On();if(H.classList.contains('u63')!==on)H.classList.toggle('u63',on);if(!on)return;const h=innerHeight+'px';if(H.style.getPropertyValue('--sdh')!==h)H.style.setProperty('--sdh',h)}
if(U63){new MutationObserver(u63Tick).observe(document.documentElement,{attributes:true,attributeFilter:['class']});addEventListener('resize',u63Tick);u63Tick()}
/* ── 공통 조각 */
const u6St=()=>u63On()&&dt2On();
const u6Ko=n=>{const d=String(dispName(n)||n||''),m=/\(([^()]*[가-힣][^()]*)\)\s*$/.exec(d);return m?m[1].trim():d.replace(/\s*\([^)]*\)\s*$/,'').trim()};
const u6Nx='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const u6B=(t,at,c='')=>`<button type="button" class="u6-b ${c}" ${at}><span>${t}</span></button>`;
const u6Ic=(at,l,t=u6Nx)=>`<button type="button" class="u6-b ic" ${at} aria-label="${l}"><span>${t}</span></button>`;
/* 작품은 네모 액자, 누르면 작품 페이지 */
function u6Fr(t){if(!t)return '';const u=(typeof hubPoster==='function'&&hubPoster(t))||shPoster(t)||c2GenPoster(t),m=vhMedia(t),s=/image\.tmdb\.org/.test(u)?ckSz(u,'w500'):u;
 return `<${m?`button type="button" data-act="wk-open" data-m="${m.m}" data-id="${m.id}"`:`a href="#${esc(t.id)}"`} class="u6-fr" aria-label="《${esc(t.title)}》 작품 페이지"><i style="background-image:url('${esc(s)}')"></i></${m?'button':'a'}>`}
/* ── VS 한판: 왼쪽에 작품 액자, 배역 이름, 연속 눈금. 사진 위 이름은 배우 페이지로, 확정 버튼은 고른 이름 바로 아래. 원래 조작 줄은 숨겨 두고 대신 눌러 줌 */
const U6={cut:0,k:8};/* cut: 고르기 전 경계를 옆으로 옮기는 값(-20~20, 마우스 반응용) */
function u6Ticks(){const n=STREAK,m=VSM.find(x=>x>n),p=[...VSM].reverse().find(x=>x<=n)||0;if(!m)return '';const on=Math.floor((n-p)/(m-p)*5);
 return `<p class="u6-tk" role="img" aria-label="연속 ${n}판, ${m}판이면 ${VSP[m]}포인트">${[0,1,2,3,4].map(i=>`<i${i<on?' class="on"':''}></i>`).join('')}<b class="num">+${VSP[m]}P</b></p>`}
function u6Topic(id){return (TOPICS||[]).find(x=>x.id===id)||null}
function u6Vs(){const box=document.getElementById('duel'),v=box&&box.querySelector(':scope>.vsf'),d=DUEL;if(!v||!d||!u6St())return;
 const k=d.kind||'role',R=d.res,done=R&&!R.bad,pick=done?(R.k||R.pick):null,hi=d.hi||d.hi2||null,bar=v.querySelector('.vsf-bar');v.classList.add('u6v','u6-'+k);
 let L='',nm=[];
 if(k==='cf'){const c=d.cf;L=`<div class="u6-cfi">${u6CfI(c)}</div><h1>${esc(c.cat_label)}</h1><p>${esc(cfdBrief(c))}</p>`;nm=[['a',c.a.name],['b',c.b.name]]}
 else{const t=d.t||u6Topic(d.tid)||(d.title?{id:d.tid,title:d.title}:null),vr=t&&verLabel(d.cat||t.cat);
  if(k==='ad')L=`${u6Fr(t)}<h1>어울리는 광고</h1>`;
  else if(k==='chem')L=`${u6Fr(t)}<small>${esc(t?t.title:'')} ${esc(vr||'')}</small><h1>주연 커플</h1>`;
  else{const r=vhRole(d).r||{},ds=String(r.descr||'').split(/(?<=[.!?])\s/)[0].replace(/\.$/,'');
   L=`${u6Fr(t)}<small>${esc(t?t.title:'')} ${esc(vr||'')}</small><h1>${d.rid?`<a href="#role/${+d.rid}">${esc(chS(d.ch))}</a>`:esc(chS(d.ch))}</h1>${ds&&ds.length<=44?`<p>${esc(ds)}</p>`:''}`;nm=[['a',d.a.name],['b',d.b.name]]}}
 const pct=q=>{if(!done)return '';const e=v.querySelector(`[data-v="${q}"] :is(.pct,.xk-pc)`);return e&&e.style.visibility!=='hidden'?e.textContent.trim():''};
 const row=nm.map(([q,n])=>`<div class="u6-nm" data-q="${q}"${done&&pick!==q?' hidden':''}>${pct(q)?`<em class="num">${esc(pct(q))}</em>`:''}<a href="#a/${encodeURIComponent(n)}">${esc(u6Ko(n))}</a>${hi===q&&!R?u6B(jj(u6Ko(n),'으로','로')+' 확정','data-act="vsf2-ok"','m'):''}</div>`).join('');
 const el=nm.length||!hi||R?null:v.querySelector('.hi[data-act]'),nx=bar&&bar.querySelector('[data-act="vsNext"],[data-act="vsfSkip"],[data-act="vsfGo"]'),bad=bar&&bar.querySelector('[data-act$="Bad"]'),sh=v.querySelector('.vsf-hd .xhd,.vsf-hd [data-act="vsshare"]');
 const h=`<div class="u6-l">${L}${u6Ticks()}</div>${row}${el?`<div class="u6-ok ${hi}">${u6B((vsf2Name(el)?jj(vsf2Name(el),'으로','로'):'이쪽으로')+' 확정','data-act="vsf2-ok"','m')}</div>`:''}<div class="u6-ft">${!R&&bad?'<button type="button" class="u6-u" data-u6="bad">둘 다 별로</button>':done&&sh?'<button type="button" class="u6-u" data-u6="sh">공유</button>':''}${nx?u6Ic('data-u6="nx"','다음 대결'):''}</div>`;
 let w=v.querySelector(':scope>.u6-w');if(!w){w=document.createElement('div');w.className='u6-w no-xl';v.appendChild(w)}if(w._h!==h){w._h=h;w.innerHTML=h}
 u6Geo(v);const f=v.querySelector(':scope>.fight:not(.chem2),:scope>.xk-pair');if(f)u6Cut(f,VSX.s)}
/* 광고 종류 그림: 종류마다 다 그리지 않고 낱말로 몇 가지만 가름 */
function u6CfI(c){const s=String(c.cat_label||'')+c.cat,p=/커피|coffee|카페/.test(s)?'M14 34h44v22a18 18 0 0 1-18 18h-8a18 18 0 0 1-18-18zM58 40h6a9 9 0 0 1 0 18h-6M26 14c-4 5 4 7 0 13M38 14c-4 5 4 7 0 13M50 14c-4 5 4 7 0 13'
  :/차|자동차|car/.test(s)&&!/주전|세차/.test(s)?'M8 54V42l10-4 10-16h26l12 16 8 4v12zM18 54a7 7 0 1 0 14 0 7 7 0 1 0-14 0M50 54a7 7 0 1 0 14 0 7 7 0 1 0-14 0M22 38h40':/맥주|소주|술|음료|탄산|주류|beer/.test(s)?'M18 20h32v52H18zM50 32h12v26H50M26 32v28M34 32v28M42 32v28M16 20c0-10 14-12 18-6 6-6 18-2 18 6'
  :/폰|통신|전자|가전|노트북|앱/.test(s)?'M24 8h32v64H24zM36 62h8M24 18h32M24 54h32':/화장|뷰티|스킨|립|향수|선크림|샴푸/.test(s)?'M26 34h28v38H26zM32 34V22h16v12M36 22V10l10 4v8M26 48h28'
  :/정장|패션|옷|의류|속옷|아웃도어|운동화|신발|명품|가방/.test(s)?'M28 10l-20 12 6 14 8-4v40h36V32l8 4 6-14-20-12c-4 8-20 8-24 0z':/라면|치킨|피자|버거|과자|음식|배달|초콜릿|아이스|식품|밀키트|김치/.test(s)?'M8 40h64a32 32 0 0 1-64 0zM20 72h40M46 40L64 8M38 40L50 6':'M14 30l40-16v44L14 46zM14 30v16M22 48l6 20h10l-6-16M62 28a12 12 0 0 1 0 18';
 return `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="${p}"/></svg>`}
/* 사선 각도 8도: 무대 폭과 높이로 퍼센트를 구함. 왼쪽 글 칸 폭은 창 폭에 맞춤 */
function u6Geo(v){const f=v.querySelector(':scope>.fight,:scope>.xk-pair,:scope>.xk-ops'),W=f?f.clientWidth:0,H=f?f.clientHeight:0;if(!W||!H)return;U6.k=H*.1405/W*50;const k=U6.k.toFixed(2)+'%';if(v.style.getPropertyValue('--u6k')!==k)v.style.setProperty('--u6k',k)}
function u6Cut(f,s){const v=f.parentNode,k=U6.k,L=vsxL(f),R=vsxR(f),p=x=>Math.max(-15,Math.min(115,x)).toFixed(2)+'%';if(!L||!R)return;
 L.style.setProperty('--vc',`polygon(0 0,${p(s+k-.15)} 0,${p(s-k-.15)} 100%,0 100%)`);R.style.setProperty('--vc',`polygon(${p(s+k+.15)} 0,100% 0,100% 100%,${p(s-k+.15)} 100%)`);
 f.style.setProperty('--wlc',`polygon(${p(s+k-.15)} 0,${p(s+k+.15)} 0,${p(s-k+.15)} 100%,${p(s-k-.15)} 100%)`);
 v.style.setProperty('--u6x',(s-k).toFixed(2)+'%');v.style.setProperty('--u6a',s<34?'0':'1');v.style.setProperty('--u6b',s>66?'0':'1')}
if(U63){
 {const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{if(VSMODE!=='pm')u6Vs()}catch(e){console.error(e)}return r}}
 {const f=vsxApply;vsxApply=function(pr,s){if(!u6St())return f(pr,s);if(U6.cut&&!pr.querySelector(':scope>:is(.hi,.win)'))s=Math.max(20,Math.min(80,s+U6.cut));f(pr,s);u6Cut(pr,s)}}
 /* 얼굴 맞춤: 왼쪽 변도 사선이라 그만큼 좁은 칸으로 보고 계산한 뒤 옆으로 밀고, 아래 이름과 버튼 자리를 비워 둠 */
 {const f=vfBox;vfBox=function(W,H,g,side){if(!u6St()||W<200)return f(W,H,g,side);const S=H*.1405*.8,b=f(W-S,H-44,g,side),wz=b.w*b.z;let x2=b.t2+b.x*b.z+S;if(wz>=W)x2=Math.min(0,Math.max(W-wz,x2));const x=b.x+S;return{...b,x,x1:b.x1+S,t2:x2-x*b.z}}}
 {const f=vsUndoAt;vsUndoAt=function(){f.apply(this,arguments);const el=document.getElementById('vsUndo'),b=u6St()&&document.querySelector('#duel .u6-ft');if(!el||!b||el.hidden)return;const r=b.getBoundingClientRect();el.style.left=Math.round(r.left)+'px';el.style.top=Math.round(r.top-el.offsetHeight-14)+'px'}}
 document.addEventListener('click',e=>{const b=e.target.closest('#duel [data-u6]');if(!b)return;e.preventDefault();e.stopPropagation();const v=b.closest('.vsf'),q={bad:'.vsf-bar [data-act$="Bad"]',nx:'.vsf-bar :is([data-act="vsNext"],[data-act="vsfSkip"],[data-act="vsfGo"])',sh:'.vsf-hd .xhd,.vsf-hd [data-act="vsshare"]'}[b.dataset.u6],o=v&&q&&v.querySelector(q);if(o)o.click()},true);
 addEventListener('resize',()=>requestAnimationFrame(()=>{const v=document.querySelector('#duel>.vsf.u6v');if(v&&u6St())u6Geo(v)}))
}
/* 걸어 둔 촉이 없으면 지금 열린 촉을 보여 주고, 누르면 그 촉으로 */
function u6Op4(){return ckSorted().slice(0,8).map((m,i)=>{const t=c3Type(m),u=t==='yn'?c3YnImg(m,m.ia):c3Img(m,'a'),nm=t==='yn'?'':c3Nm(m,'a')+' 대 '+c3Nm(m,'b'),q=ckPastQ(m);return u?`<button type="button" class="u6-bt${t==='duel'?'':' po'}" data-u6o="${+m.id}" aria-label="${esc(q)}"><i data-vfu="1" style="background-image:url('${esc(ckSz(u,'w500'))}')"></i><span>${esc(nm||q)}</span><em>${esc(c3Left(m.closes_at).replace(/^마감 (.*) 전$/,'$1 남음'))}</em></button>`:''}).filter(Boolean).slice(0,4).join('')}
/* ── 촉: 왼쪽에 남은 시간, 질문, 걸 포인트. 아래에 내 촉, 규칙, 다음 */
if(U63&&CK3_ON){
 {const f=c3Upd;c3Upd=function(root,m){f(root,m);if(!u6St())return;const st=root.querySelector('.c3-st'),W=st.clientWidth,H=st.clientHeight,t=c3Type(m),s=C3.sel;if(!W||!H)return;
  if(t!=='scn'){const c=s==='a'?78:s==='b'?22:50+C3.sway*9,k=H*.1405/W*50,p=x=>x.toFixed(2)+'%',A=root.querySelector('.c3-s[data-k="a"]'),B=root.querySelector('.c3-s[data-k="b"]');
   A.style.clipPath=`polygon(0 0,${p(c+k-.15)} 0,${p(c-k-.15)} 100%,0 100%)`;B.style.clipPath=`polygon(${p(c+k+.15)} 0,100% 0,100% 100%,${p(c-k+.15)} 100%)`;root.querySelector('.c3-sl').style.clipPath=`polygon(${p(c+k-.15)} 0,${p(c+k+.15)} 0,${p(c-k+.15)} 100%,${p(c-k-.15)} 100%)`;root.style.setProperty('--u6x',p(c-k))}
  for(const b of root.querySelectorAll('.c3-nx')){const l=s?'다음 촉':'건너뛰기';if(b.getAttribute('aria-label')!==l)b.setAttribute('aria-label',l)}
  root.querySelector('.c3-cd').textContent=c3Left(m.closes_at).replace(/^마감 (.*) 전$/,'$1 남음')}}
 {const f=c3Place;c3Place=function(root,m){f(root,m);if(!u6St()||c3Type(m)!=='work')return;const st=root.querySelector('.c3-st'),W=st.clientWidth,H=st.clientHeight,S=H*.1405;if(!W||!H)return;
  const w=Math.min(W*.33,(W*.5-S*.5-24)/1.21,(H-210)/1.5),h=w*1.5,y=Math.max(30,(H-130-h)/2+8),at=q=>{const my=y+h/2,e=S*(1-my/H),c=W*.5+S*(.5-my/H);return q==='a'?(e+c)/2:(c+W+S*(.5-my/H))/2-S*.12};
  for(const q of ['a','b']){const e=root.querySelector(`.c3-s[data-k="${q}"] .c3-ph`);if(!e)continue;const x=Math.max(8,Math.min(W-w-12,at(q)-w/2)),z=Math.min(1.12,(H-170)/h);
   for(const [n,v] of [['left',x],['top',y],['width',w],['height',h]])e.style[n]=v.toFixed(1)+'px';e.style.setProperty('--x2',((W-w)/2-x).toFixed(1)+'px');e.style.setProperty('--y2','0px');e.style.setProperty('--z',z.toFixed(3))}}}
 /* 규칙: 큰 숫자 셋 */
 {const f=dSheet;dSheet=function(t,h){if(u63On()&&t==='결과가 정해지는 기준'){const m=c3Cur(),K=m&&(PMK[m.kind]||PMK.role),s=c3Stake();if(m){const o=['a','b'].map(k=>pmOdds(m,k,s)),mx=Math.max(...o);t='촉';h=`<div class="u6-ru"><p><b>${s}<small>P</small></b>고른 만큼 걸고</p><p><b>${mx.toFixed(1).replace('.0','')}<small>배</small></b>맞히면 최대 이만큼</p><p><b>0<small>P</small></b>빗나가면 사라져요</p><div><strong>포인트가 없어도 하루 세 번</strong><span class="u6-tk"><i></i><i></i><i></i></span></div><em>${m.kind==='hx'?'최근 7일 뉴스 45%, TMDB 인기 40%, 위키백과 조회 15%로 정해요.':esc(c3Rule(m.res||K.res))}${m.kind==='role'?' 내 표는 빼고 세요.':''} 비기거나 표가 모자라면 돌려받아요.</em></div>`}}return f.call(this,t,h)}}
 /* 내 촉: 결과 전, 맞음, 빗나감 세 칸. 접힌 칸을 누르면 그 자리에서 펼침 */
 const past=c3MineHTML;c3MineHTML=function(){if(!u6St()||CK.v==='rank')return past.apply(this,arguments);
  const M=PM.mine,B=M&&M.bets||[],live=B.filter(b=>!b.result&&b.id),win=B.filter(b=>b.result==='win'),out=B.filter(b=>b.result&&b.result!=='win'),wait=C3.mb||(PROF&&!M),G=[['live','결과 전',live],['win','맞음',win],['lose','빗나감',out]];
  let o=U6.m||(C3.tab==='past'?(win.length||!out.length?'win':'lose'):'live');
  const cell=(b,k)=>{b.pick=b.pick||(b.side==='a'?b.na:b.nb);const t=ckType(b),yn=t==='yn',u=yn?c3YnImg(b,b.ia):b.img?ckSz(b.img,'w342'):t==='duel'?ckPhoto(b.pick,'w342'):c3Po(b.pick,b.kind),po=t==='work'||yn&&(b.ia||!c3Who(b)),q=b.kind==='role'||b.kind==='vs'?`《${b.title}》 ${chS(b.ch||'')} 역`:ckPastQ(b),vd=b.result==='void'||b.result==='refund',nm=yn?b.pick:ckNm(b.pick);
   const n=k==='win'?`+${+b.payout||0}P`:k==='lose'?(vd||b.free?'0P':`-${+b.stake}P`):b.free?'무료':`${+b.stake}P`,sm=k==='live'?(new Date(b.closes_at)>Date.now()?c3Left(b.closes_at).replace(/^마감 (.*) 전$/,'$1 남음'):pmEnd(b.resolve_at)+' 결과'):vd?'돌려받음':'';
   return `<button type="button" class="u6-bt${po?' po':''}" ${k==='live'?`data-u6q="${esc(q)}"`:`data-act="ckpast" data-id="${+b.id}"`} title="${esc(q)}" aria-label="${esc(q)}, ${esc(nm)}, ${n}"><i data-vfu="1"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<span>${esc(nm)}</span>`}</i><b class="num">${n}</b><span>${esc(nm)}</span>${sm?`<em>${esc(sm)}</em>`:''}</button>`};
  return `<div class="ck3 mine u6-mine no-xl" style="--o:${G.findIndex(g=>g[0]===o)}">${G.map(([k,l,A],i)=>`<section class="${k}${k===o?' on':''}" style="--i:${i}">${k===o?'':`<button type="button" class="u6-op" data-u6m="${k}" aria-label="${l} ${A.length}개 펼치기"></button>`}<div class="u6-mh"><span>${l}</span><b class="num">${wait?'':A.length}</b></div>${k===o?`<div class="u6-mg">${A.length||wait||k!=='live'?A.map(b=>cell(b,k)).join(''):u6Op4()}</div>`:''}</section>`).join('')}<div class="u6-ft">${u6B('촉 고르기','data-act="c3list"',o==='live'&&!live.length&&!wait?'m':'')}<button type="button" class="u6-u" data-u6r="1">촉 순위</button></div></div>`};
 window.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#duel [data-u6m],#duel [data-u6r],#duel [data-u6q],#duel [data-u6o]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(b.dataset.u6m){U6.m=b.dataset.u6m;ckPaint(document.getElementById('duel'));return}
  if(b.dataset.u6o){const i=ckSorted().findIndex(m=>+m.id===+b.dataset.u6o);CK.v='list';CK.pinList=1;C3.mn=(C3.mn||0)+1;C3.id=0;if(i>=0)CK.i=i;ckPaint(document.getElementById('duel'));return}
  if(b.dataset.u6q){toast(b.dataset.u6q);return}
  dSheet('촉 순위','');let R=null;try{R=await rpc('pm_rank',{days:7})}catch(x){}const me=R&&R.me,box=document.querySelector('#dSheet.in .dsh-b');if(!box)return;
  box.innerHTML=R&&R.top&&R.top.length&&+R.n>=LOWN?`<ol class="u6-rk">${R.top.map(r=>`<li${me&&me.rk!=null&&+me.rk===+r.rk&&PROF&&r.nick===PROF.nickname?' class="me"':''}><b class="num">${+r.rk}</b><span>${esc(r.nick||'익명')}</span><em class="num">${+r.hit}<small>/${+r.done}</small></em></li>`).join('')}</ol>${me&&me.saved===false?'<button class="ds-btn sec" data-act="ga-acct" data-k="rank">계정 받고 순위에 오르기</button>':''}`:`<p>${LOWN}명이 모이면 순위가 열려요</p>`},true);
 document.addEventListener('click',e=>{if(e.target.closest('[data-act="c3my"]'))U6.m=null},true)
}
