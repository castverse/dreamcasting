/* @load 20261222-2010 첫 리포트 다섯 장(12/22 David 승인, 시안 19): 3장 결정 리플레이, 4장 고르는 방식, 리포트 뒤 "먼저 이것부터"
   3장: 가장 오래 고민한 배역 맞히기 → 배역마다 걸린 시간 그래프(기기의 고르는 과정 기록 bhLoad, 3배역 이상 있을 때만. 모자라면 이 장을 빼고 네 장)
   4장: 첫눈에 ↔ 끝까지 막대와 숫자 세 개. 후보가 처음부터 다 보이는 카드(all 1)라 "넘겨 본 후보" 대신 크게 본 후보
   리포트 뒤: 고르는 과정에서 읽은 신호로 첫 제안 하나를 크게. 가장 오래 본 배우는 고르는 근거로만 쓰고 화면에 밝히지 않음(12/20 David)
   결정 속도 비교는 dna_speed(386)로 분석이 30건 넘을 때만. 되돌리기 R5_ON=false */
const R5_ON=true,R5_MIN=30;
const R5={sp:null,spP:null,rows:null,pick:null,pickP:null};
const r5Sec=ms=>{const s=ms/1000;return s<10?String(Math.round(s*10)/10):String(Math.round(s))};
const r5Long=ms=>{const s=Math.round(ms/1000);return s>=60?`${Math.floor(s/60)}분${s%60?` ${s%60}초`:''}`:r5Sec(ms)+'초'};
const r5Bg=n=>{const u=n?dnaPh(n):'';return u?` style="background-image:url('${esc(u)}')"`:''};
/* 고른 순서대로. 넘긴 배역은 그 사이 자리에(이름이 기록된 것만) */
function r5Rows(){if(typeof DNA==='undefined'||!DNA.d||typeof bhLoad!=='function')return [];const L=bhLoad(),A=[];
 (DNA.d.roles||[]).forEach((r,i)=>{const b=L.filter(x=>!x.skip&&+x.r===+(r.rid||r.id)).pop();if(b&&b.ms)A.push({rid:+(r.rid||r.id),ch:chS(r.ch),title:r.title,orig:!!r.orig,pick:DNA.pick['r'+i],b,at:b.at||0})});
 A.sort((x,y)=>x.at-y.at);A.splice(0,Math.max(0,A.length-6));/* 표가 더 많아도 막대는 최근 여섯 */if(!A.length)return A;const t0=A[0].at-A[0].b.ms-60000,t1=A[A.length-1].at,has=new Set(A.map(x=>x.rid));
 const S=[];L.filter(x=>x.skip&&x.ch&&x.at>=t0&&x.at<=t1&&!has.has(+x.r)).forEach(x=>{if(!S.some(y=>y.rid===+x.r))S.push({rid:+x.r,ch:chS(x.ch),skip:1,at:x.at})});
 return [...A,...S.slice(0,Math.max(0,8-A.length))].sort((x,y)=>x.at-y.at)}
const r5Votes=()=>(R5.rows||[]).filter(x=>!x.skip);
/* 처음 크게 놓인 후보를 골랐는지. 좋아하는 배우로 시작하면 그 배우가 먼저 크게 놓여서 순서(pos)로는 알 수 없음 */
const r5First=x=>x.b.lead!=null?!!x.b.lead:x.b.pos===0;
const r5Back=x=>(x.b.revisit||0)+(x.b.flip||0);
const r5All=()=>r5Votes().some(x=>x.b.all);
const r5Slow=()=>r5Votes().reduce((a,x)=>x.b.ms>a.b.ms?x:a);

/* ---------- 1장 표지(12/22 David, 시안 27 C안) ----------
   v는 -1~1(양수면 왼쪽 결). 점수는 50 + 50|v|, 막대는 가운데에서 내 쪽으로 (점수 - 50)% 길이. 0이면 가는 눈금만 남음 */
function r5Cover(R,AX,bi,nm,nPick,nEv){const sc=v=>Math.round(50+50*Math.min(1,Math.abs(v))),L=[0,1,2,3];
 return `<div class="r5-cv"><p>${nPick}번의 선택${nEv>=nPick?`, ${nEv}개의 근거로`:'으로'} 읽어 낸 당신은</p><h1>${esc(nm)}</h1><p>${R.rel&&typeof prefSure==='function'?(prefSure(R,bi)?'이런 배역에 어울리는 배우에게 끌려요':'아직은 살짝 기운 정도라, 표가 쌓이면 바뀔 수 있어요'):'이런 배역을 캐스팅할 때 가장 신이 나는 감독이에요'}</p></div>
  <p class="r5-code" aria-label="유형 코드 ${esc(R.code)}">${L.map(i=>`<b class="${i===bi?'top':''}">${esc(R.v[i]>=0?AX[i][1]:AX[i][3])}</b>`).join('')}</p>
  <div class="r5-axs">${L.map(i=>{const A=AX[i],l=R.v[i]>=0,s=sc(R.v[i]);return `<div class="r5-ax${i===bi?' top':''}" role="img" aria-label="${esc(A[0])}: ${esc(l?A[2]:A[4])} ${s}점"><div class="r5-axt"><span class="${l?'on':''}"><b>${A[1]}</b>${esc(A[2])}${l?`<b>${s}</b>`:''}</span><span class="${l?'':'on'}">${l?'':`<b>${s}</b>`}${esc(A[4])}<b>${A[3]}</b></span></div><span class="r5-axb"><i class="${l?'l':''}" style="--w:${s-50}%;--d:${(.2+i*.12).toFixed(2)}s"></i></span></div>`}).join('')}</div>`}

/* ---------- 3장 결정 리플레이 ---------- */
function r5Replay(){if(!R5_ON)return '';R5.rows=r5Rows();R5.pick=null;R5.pickP=null;r5Speed();const V=r5Votes();if(V.length<3)return '';
 const slow=r5Slow(),rest=V.filter(x=>x!==slow).sort((a,b)=>b.b.ms-a.b.ms),opt=[slow,rest[0],rest[rest.length-1]].sort((a,b)=>a.at-b.at);
 return `<div class="r5-rp r5-q"><h2 class="ds-h1">가장 오래 고민한<br>배역은 누구였을까요?</h2><div class="r5-opts">${opt.map(x=>`<button class="r5-o" data-act="r5-ans" data-r="${x.rid}"><span class="ph"${r5Bg(x.pick)}></span><span class="r5-ot"><small>${esc(x.title)}</small><b>${esc(x.ch)}</b></span></button>`).join('')}</div></div>`}
function r5Chart(){const A=R5.rows,V=r5Votes(),slow=r5Slow(),fast=V.reduce((a,x)=>x.b.ms<a.b.ms?x:a),mx=slow.b.ms;
 const mark=x=>x.skip?'':x===slow?['승부처','a']:r5Back(x)?['다시 봄','u']:x===fast?['즉답','a']:'';
 return `<div class="r5-ch" style="--n:${A.length}" role="img" aria-label="배역마다 고르는 데 걸린 시간. ${esc(A.map(x=>x.skip?`${x.ch} 넘김`:`${x.ch} ${r5Long(x.b.ms)}`).join(', '))}"><div class="r5-cols">${A.map((x,k)=>x.skip?'<span class="r5-c sk"><em>넘김</em><i></i></span>'
  :`<span class="r5-c${x===slow?' top':''}"><b>${r5Sec(x.b.ms)}</b><span class="ph"${r5Bg(x.pick)}></span><i style="--h:${(x.b.ms/mx).toFixed(3)};--d:${k*70}ms"></i></span>`).join('')}</div>
  <div class="r5-labs">${A.map(x=>{const m=mark(x);return `<span${x===slow?' class="top"':''}><b>${esc(x.ch)}</b><small class="${m?m[1]:''}">${m?m[0]:''}</small></span>`}).join('')}</div></div>`}
/* 가장 또렷한 사실 하나: 원작 유무에 따른 시간 차이 > 처음 크게 보인 후보 > 되돌아 봄 > 나머지 */
/* 숫자는 숫자 글꼴, 단위는 본문 글꼴 */
const r5Num=ms=>r5Long(ms).replace(/([\d.]+)/g,'<span class="ds-num">$1</span>');
function r5Fact(){const V=r5Votes(),n=V.length,av=a=>a.reduce((s,x)=>s+x.b.ms,0)/a.length,cells=k=>`<div class="r5-fx"><span class="r5-cells" aria-hidden="true">${V.map((_,i)=>`<i${i<k?' class="on"':''}></i>`).join('')}</span><b class="ds-num">${k}/${n}</b></div>`;
 const o=V.filter(x=>x.orig),w=V.filter(x=>!x.orig);if(o.length>1&&w.length>1){const a=av(o),b=av(w),r=Math.max(a,b)/Math.max(1,Math.min(a,b));
  if(r>=1.6){const hi=a>b;return `<div class="r5-fx"><span class="r5-two" aria-hidden="true"><i class="on" style="width:100%"></i><i style="width:${Math.round(100/r)}%"></i></span><b><span class="ds-num">${r.toFixed(1)}</span>배</b></div><b>원작 배우가 ${hi?'있는':'없는'} 배역에서 더 오래 고민했어요</b>`}}
 const f=V.filter(r5First).length,bk=V.filter(r5Back).length,big=r5All()?'처음 크게 보인':'맨 처음 본';
 if(f/n>=.5)return cells(f)+`<b>${big} 후보를 그대로 골랐어요</b>`;
 if(bk>=2)return cells(bk)+'<b>되돌아 보고 마음을 정했어요</b>';
 return cells(n-f)+`<b>${big} 후보 대신 다른 배우를 골랐어요</b>`}
function r5Speed(){if(!R5.spP)R5.spP=rpc('dna_speed').then(d=>{R5.sp=d||null}).catch(()=>{});return R5.spP}
/* 걸린 시간의 가운데 값이 전체 분포의 어디인지. 칸은 1초부터 1.23배씩 17칸(서버와 같은 셈) */
function r5SpeedHTML(){const V=r5Votes(),ms=V.map(x=>x.b.ms).sort((a,b)=>a-b),med=ms[Math.floor(ms.length/2)],D=R5.sp;
 if(D&&+D.n>=R5_MIN&&Array.isArray(D.b)&&D.b.length===17){const k=Math.max(0,Math.min(16,Math.floor(Math.log2(Math.max(1,med/1000))/.3))),mx=Math.max(...D.b,1),lo=D.b.slice(0,k).reduce((a,v)=>a+(+v),0),q=(lo+(+D.b[k])/2)/D.n,fast=q<=.5,p=Math.max(1,Math.round((fast?q:1-q)*100));
  return `<div class="r5-dist" role="img" aria-label="결정 속도 분포에서 나는 ${fast?'빠른':'신중한'} 쪽 상위 ${p}퍼센트"><em style="left:${((k+.5)/17*100).toFixed(1)}%">나</em><span>${D.b.map((v,i)=>`<i${i===k?' class="on"':''} style="height:${Math.round(8+92*v/mx)}%"></i>`).join('')}</span><small><u>빠름</u><u>신중</u></small></div><b>결정 속도 ${fast?'빠른':'신중한'} 쪽 상위 <em>${p}%</em></b>`}
 const sum=ms.reduce((a,v)=>a+v,0),slow=r5Slow();return `<div class="r5-sum"><b>${r5Num(sum)}</b><span aria-hidden="true">${V.map(x=>`<i${x===slow?' class="on"':''} style="flex:${x.b.ms}"></i>`).join('')}</span></div><b>배역 ${V.length}개를 고르는 데 걸린 시간이에요</b>`}
function r5Reveal(rid){const p=document.querySelector('#dna .r5-rp');if(!p||!p.classList.contains('r5-q'))return;const s=r5Slow(),ok=+rid===s.rid;
 p.classList.remove('r5-q');p.classList.add('r5-a');p.innerHTML=`<small class="r5-v">${rid?(ok?'맞혔어요':`아깝다, 답은 ${esc(s.ch)}`):'가장 오래 고민한 배역'}</small><h2 class="ds-h1">${esc(s.ch)} 앞에서 ${esc(r5Long(s.b.ms))}</h2>${r5Chart()}
  <div class="r5-cards"><div>${r5Fact()}</div><div>${r5SpeedHTML()}</div></div><p class="r5-ft">고른 결과가 아니라 걸린 시간, ${r5All()?'크게 본':'넘겨 본'} 후보, 되돌아 본 횟수로 만든 장이에요.</p>`;
 r5Nav();track('r5_replay',{m:{ok:rid?ok:null,n:r5Votes().length,cmp:!!(R5.sp&&+R5.sp.n>=R5_MIN)}})}
/* 맞히기 전에는 다음 버튼이 정답 보기 */
function r5Nav(){const c=document.querySelector('#dna .dns-c.kr');if(!c)return;const b=c.querySelector('.dns-nx'),q=!!c.querySelector('.r5-q');if(!b)return;if(!b.dataset.t)b.dataset.t=b.textContent;b.textContent=q?'정답 바로 보기':b.dataset.t;b.classList.toggle('sec',q)}
/* 장을 넘길 때: 리플레이 장의 버튼 이름, 명함 장에 오면 첫 제안을 미리 받아 둠 */
function r5Turn(n,last){r5Nav();if(n>=last-1&&typeof DNA!=='undefined'&&DNA.mode==='votes')r5Pre()}
/* 리포트 넘기기가 먼저 물어봄: 맞히기 화면이면 장을 넘기지 않음 */
function r5Hold(sec,fwd,btn){if(!fwd||!sec||!sec.querySelector('.r5-q'))return false;if(btn)r5Reveal(0);return true}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="r5-ans"]');if(!b)return;e.preventDefault();e.stopPropagation();try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}r5Reveal(+b.dataset.r)},true);

/* ---------- 4장 고르는 방식 ---------- */
function r5Style(XP){const V=r5Votes();if(V.length<3||!XP)return '';const ms=V.map(x=>x.b.ms).sort((a,b)=>a-b),med=ms[Math.floor(ms.length/2)],p=Math.max(5,Math.min(95,50+45*XP.e)),q=p<50;
 const seen=Math.round(V.reduce((a,x)=>a+Math.max(1,x.b.seen||1),0)/V.length*10)/10,bk=V.reduce((a,x)=>a+r5Back(x),0);
 const st=(n,u,t)=>`<div><b class="ds-num">${n}</b>${u}<small>${t}</small></div>`;
 return `<div class="r5-st"><div class="r5-sl" role="img" aria-label="${q?'첫눈에 고르는':'끝까지 살펴보는'} 쪽에 가까움"><i style="left:${Math.min(p,50)}%;width:${Math.abs(50-p)}%"></i><u></u><em style="left:${p}%"></em></div><p class="r5-sll"><b${q?' class="on"':''}>첫눈에 고르는 쪽</b><b${q?'':' class="on"'}>끝까지 살펴보는 쪽</b></p>
  <div class="r5-n3" style="--n:${bk?3:2}">${st(r5Sec(med),'초','보통 걸린 시간')}${st(seen,'명',r5All()?'크게 본 후보':'넘겨 본 후보')}${bk?st(bk,'번','되돌아 봄'):''}</div></div>`}

/* ---------- 리포트 뒤: 먼저 이것부터 ---------- */
/* 신호마다 0~1 점수, 높은 것부터 실제로 갈 곳이 있는지 확인 */
async function r5Suggest(){const V=r5Votes(),R=(DNA.res||{}),XP=R.xp||{e:0,n:0},cl=v=>Math.max(0,Math.min(1,v)),S=[];
 const cand=(DNA.d.roles||[]).flatMap(r=>r.cands||[]),nameOf=c=>(cand.find(x=>+x.id===+c)||{}).name;
 if(V.length>=3){const ms=V.map(x=>x.b.ms).sort((a,b)=>a-b),med=ms[Math.floor(ms.length/2)],pk=V.map(x=>x.b.peek||0).filter(Boolean),pa=pk.length?pk.reduce((a,v)=>a+v,0)/pk.length:0;
  S.push(['vs',cl((5500-med)/4000)],['pm',cl((pa-3500)/5000)]);
  const T={};V.forEach(x=>{if(x.b.top){const n=nameOf(x.b.top.c);if(n){T[n]=T[n]||{n,c:x.b.top.c,ms:0,k:0};T[n].ms+=x.b.top.ms;T[n].k++}}});
  const t=Object.values(T).sort((a,b)=>b.k-a.k||b.ms-a.ms)[0];if(t)S.push(['a',cl((t.ms-2000)/5000+(t.k-1)*.4),t])}
 if(R.sn>=3)S.push(['lg',cl((-R.star-.2)/.6)]);
 S.push(['rem',Math.max(.05,cl(XP.n>=4?(XP.e-.1)/.6:0),R.on>=3?cl((R.orig-.3)/.6):0)]);
 S.sort((a,b)=>b[1]-a[1]);
 for(const [k,s,x] of S){if(!s)continue;
  if(k==='a'){const n=await r5Await(x);if(n)return {k,x,n}}else if(k==='rem'){const m=await r5Rem();if(m)return {k,...m}}else return {k}}
 return {k:'vs'}}
/* 그 배우가 후보인 열린 배역 가운데 아직 안 고른 것 */
async function r5Await(t){try{const {data}=await sb.from('candidates').select('person_id').eq('id',+t.c).limit(1);const pid=data&&data[0]&&data[0].person_id;if(!pid)return 0;
  const done=new Set(dn9Log().map(x=>+x.r));return ((await rpc('fan_roles',{p_pid:+pid,p_lim:10}))||[]).filter(x=>!done.has(+x.rid)).length}catch(e){return 0}}
/* 방금 고른 판 가운데 아직 안 고른 배역이 남은 판 */
async function r5Rem(){const c={};(DNA.d.roles||[]).forEach(r=>{c[r.tid]=(c[r.tid]||0)+1});const done=new Set(dn9Log().map(x=>+x.r));
 for(const tid of Object.keys(c).sort((a,b)=>c[b]-c[a]).slice(0,3)){try{const t=((await rpc('vote_deck',{lim:1,want:tid}))||[])[0];if(!t||t.id!==tid)continue;const L=(t.roles||[]).filter(r=>!r.mine&&!done.has(+r.id)&&(r.cands||[]).length>1);
   if(L.length){const r=L[0],nm=r.cands.map(x=>x.name).slice(0,6);await loadNames(nm).catch(()=>{});return {tid,rid:+r.id,n:L.length,title:t.title,nm}}}catch(e){}}return null}
function r5Pre(){if(!R5.pickP)R5.pickP=r5Suggest().catch(()=>({k:'vs'})).then(async s=>{R5.pick=s;/* 사진이 늦어도 제안은 먼저 씀 */
  try{const P=Object.values(DNA.pick).filter(x=>typeof x==='string');await loadNames([...P,...(DNA.d.roles||[]).flatMap(r=>(r.cands||[]).map(c=>c.name)),...(s.x?[s.x.n]:[])]).catch(()=>{})}catch(e){}return s});return R5.pickP}
/* 큰 카드 그림: 같은 배역의 두 후보(VS, 촉), 배우 한 명, 별 다섯 자리, 남은 배역의 후보들 */
function r5Pair(){for(const [i,r] of (DNA.d.roles||[]).entries()){const p=DNA.pick['r'+i],o=(r.cands||[]).find(c=>c.name!==p&&dnaPh(c.name));if(p&&dnaPh(p)&&o)return [p,o.name]}return []}
function r5Art(s){if(s.k==='vs'||s.k==='pm'){const [a,b]=r5Pair();return `<span class="r5-art ${s.k}"><span class="ph"${r5Bg(a)}></span><span class="ph"${r5Bg(b)}></span>${s.k==='pm'?'<i>?</i>':''}</span>`}
 if(s.k==='a')return `<span class="r5-art one"><span class="ph"${r5Bg(s.x.n)}></span></span>`;
 if(s.k==='rem'){const L=s.nm.filter(dnaPh).slice(0,4);return `<span class="r5-art grid n${L.length}">${L.map(n=>`<span class="ph"${r5Bg(n)}></span>`).join('')}</span>`}
 const P=(DNA.d.roles||[]).map((r,i)=>(r.cands||[]).find(c=>c.name===DNA.pick['r'+i])).filter(Boolean).sort((a,b)=>(+a.pop||0)-(+b.pop||0))[0];
 return `<span class="r5-art star"><span class="ph"${r5Bg(P&&P.name)}></span><i></i><i></i><i></i><i></i></span>`}
function r5Copy(s){const m={vs:['VS 한판','둘 중 하나, 3초 승부가 맞는 감독이에요','한판 붙기','VS 한판','data-act="op-go" data-v="vs"'],pm:['촉','남들이 누구를 골랐는지, 이번엔 먼저 맞혀 봐요','촉 걸기','촉 하나','data-act="op-go" data-v="pm"'],lg:['리그','원석을 먼저 알아보는 안목, 내 팀에 써 봐요','원석 모시기','내 팀 꾸리기','data-act="op-go" data-v="league"']};
 if(s.k==='a')return [dnS(s.x.n),`이 배우를 기다리는 배역이 ${s.n>=10?'10개 이상':s.n+'개'} 있어요`,'배우 만나러 가기','배우 만나기',`data-act="fst-go" data-k="a" data-v="${esc(s.x.n)}"`];
 if(s.k==='rem')return [s.title,`이 판에 아직 못 고른 배역이 ${s.n}개 있어요`,'이어서 고르기','남은 배역',`data-act="r5-rem" data-t="${esc(s.tid)}" data-r="${s.rid}"`];return m[s.k]||m.vs}
const R5_IC={vs:'<path d="M4 5l5 14 3-8M20 5l-5 14"/>',pm:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="5"/>',league:'<path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3.100L6.400 20l1.200-6.200L3 9.500l6.300-.8z"/>',explore:'<circle cx="12" cy="12" r="8"/><path d="M15 9l-2 4-4 2 2-4z"/>',talk:'<path d="M4 5h16v11H10l-5 4v-4H4z"/>'};
const r5Svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
/* 방금 고른 판 가운데 내일까지 끝나는 판 수(한국 날짜) */
function r5Soon(){const day=t=>Math.floor((+new Date(t)+324e5)/864e5),d=day(Date.now()),T=new Set((DNA.d.roles||[]).map(r=>r.tid));return (TOPICS||[]).filter(t=>T.has(t.id)&&!t.closed_at&&t.closes_at&&Date.parse(t.closes_at)>Date.now()&&day(t.closes_at)<=d+1).length}
if(R5_ON&&typeof fstAnchor==='function'&&typeof fstClose==='function'){
 const cl=fstClose;fstClose=function(){document.body.classList.remove('r5-open');return cl.apply(this,arguments)};
 const old=fstAnchor;fstAnchor=async function(){if(typeof DNA==='undefined'||!DNA.d||!DNA.res)return old.apply(this,arguments);
  if(!R5.rows)R5.rows=r5Rows();opUnlock('anchor');const ov=fstEl();ov.setAttribute('aria-label','먼저 이것부터');document.body.classList.add('r5-open');ov.innerHTML='<div class="fs-in op-open r5-open-in"><h1 class="ds-h1">먼저 이것부터</h1></div>';
  const s=await Promise.race([r5Pre(),new Promise(o=>setTimeout(()=>o(R5.pick||{k:'vs'}),2500))]);if(!ov.isConnected||!document.body.classList.contains('r5-open'))return;
  const C=r5Copy(s),B=fstBest(),cur={vs:'vs',pm:'pm',lg:'league'}[s.k],saved=(typeof BUD_SAVED!=='undefined'&&BUD_SAVED===true)||(typeof USER!=='undefined'&&USER&&!USER.is_anonymous),soon=r5Soon();
  const O=[['vs','VS 한판','둘 중 한 명'],['pm','촉','결과 맞히기'],['league','리그','내 팀 꾸리기'],['explore','아카이브','작품과 배우'],['talk','이야기','팬들 한마디']].filter(x=>x[0]!==cur).slice(0,4);
  const todo=(t,on,at)=>`<li${on?' class="done"':''}>${on?`<span><i>${r5Svg('<path d="M5 12.5l4.500 4.500L19 7.500"/>')}</i>${t}</span>`:`<button ${at}><i></i>${t}</button>`}</li>`;
  ov.innerHTML=`<div class="fs-in op-open r5-open-in"><div class="r5-hd"><h1 class="ds-h1">먼저 이것부터</h1>${typeof dnaShBtn==='function'?dnaShBtn('sm'):'<span>모든 메뉴가 열렸어요</span>'}</div>
   <section class="r5-big">${r5Art(s)}<div><h2>${esc(C[0])}</h2><p>${esc(C[1])}</p><button class="ds-btn wide" ${C[4]}>${C[2]}</button></div></section>
   <div class="r5-oth">${O.map(x=>`<button data-act="op-go" data-v="${x[0]}">${r5Svg(R5_IC[x[0]])}<b>${x[1]}</b><small>${x[2]}</small></button>`).join('')}</div>
   <section class="r5-todo" aria-label="오늘의 세 가지"><p><b>오늘의 세 가지</b><em>1 / 3</em></p><ul>${todo('첫 리포트',1)}${todo(C[3],0,C[4])}${B.actor?todo('팬 되기',0,`data-act="fst-go" data-k="a" data-v="${esc(B.actor)}"`):''}</ul></section>
   ${saved&&!soon?'':`<div class="r5-save"><p>${soon?`<b>고른 작품 ${soon}곳이 곧 마감이에요.</b> ${saved?'끝나기 전에 알려 드릴게요':'저장해 두면 끝나기 전에 알려 드려요'}`:'<b>기록이 이 기기에만 있어요.</b> 저장해 두면 다른 기기에서도 이어져요'}</p>${saved?'':'<button class="ds-btn sec sm" data-act="op-save">기록 저장</button>'}</div>`}</div>`;
  track('fst_anchor_view',{m:{s:s.k,open:1,soon}})};
 const leave=()=>{fstClose();try{FS.on&&fsEnd(false)}catch(x){}};
 window.addEventListener('click',e=>{if(!document.body.classList.contains('r5-open'))return;const t=e.target.closest('.tabbar a');if(t){track('fst_anchor',{m:{k:'tab'}});leave();if(/^#(cast)?$/.test(t.getAttribute('href')||'')){try{DECK=[];loadDeck()}catch(x){}}return}
  const b=e.target.closest('#fstov [data-act="r5-rem"]');if(b){e.preventDefault();e.stopImmediatePropagation();track('fst_anchor',{m:{k:'rem'}});leave();goDeck(b.dataset.t,+b.dataset.r,null,'report')}},true)}
