/* ================= 12/13 David: 첫 온보딩 "캐스팅 DNA 분석" =================
   로그인 없이 누구나. 배역 투표 3, VS 3, 촉 1, 판타지 캐스팅 미니(예산 50으로 3명) 뒤 분석 리포트, 얼마나 맞았는지 4지선다, 맛보기 카드, 계정 연결(강요 없음).
   말투: 점술 느낌 금지, 데이터와 근거로. 데이터는 RPC onb_set(공개 데이터만). 고른 것은 기기에만(localStorage dc_dna). 프로젝트 문서 dreamcasting/onboarding-analysis-2026-12-13.md */
const DNA={d:null,p:null,i:0,steps:[],pick:{},team:[],fit:null,busy:false};
const DNA_BUDGET=50,DNA_TEAM=5;window.__dna=DNA;
/* 12/13 David: 질문에 어떤 판(한국판, 미국판, 리메이크 등)인지와 원작 배우를 꼭 밝힘. "오펜하이머 로버트 오펜하이머 역"처럼 이미 연기한 배우가 있는 작품을 그냥 물으면 어색함 */
const DNA_VER={us2k:['한국판','한국 배우로 다시 만든다면'],jp2k:['한국판','한국 배우로 다시 만든다면'],k2us:['미국판','할리우드 배우로 다시 만든다면'],k2jp:['일본판','일본 배우로 다시 만든다면'],k2cn:['중국판','중화권 배우로 다시 만든다면'],k2tw:['대만판','대만 배우로 다시 만든다면'],k2hk:['홍콩판','홍콩 배우로 다시 만든다면'],k2:['리메이크판','지금 배우들로 새로 만든다면'],wn:['실사판','실제 배우가 연기한다면'],ip2live:['실사판','실제 배우가 연기한다면']};
function dnaAsk(r,end){const v=DNA_VER[r.cat],ch=typeof chS==='function'?chS(r.ch):r.ch;return `《${esc(r.title)}》${v?' '+v[0]:''}, ${esc(ch)} 역${end}`}
function dnaOrig(r){const v=DNA_VER[r.cat],o=r.orig?(typeof dnS==='function'?dnS(r.orig):r.orig):'';return [o?`원작에선 ${esc(o)}`:'',v?esc(v[1])+'?':''].filter(Boolean).join('. ')}
function dnaPh(n){const u=IMG['p:'+n];return u?String(u).replace(/\/t\/p\/[a-z0-9]+\//,'/t/p/w500/'):''}
function dnaLoad(){if(DNA.p)return DNA.p;DNA.p=Promise.all([rpc('onb_set',{}),rpc('onb_seats',{}).catch(()=>null)]).then(async([d,se])=>{d=d||{};DNA.d=d;
 /* 12/13 David: 리그 다섯 자리는 자리마다 다른 후보 6명(onb_seats 312). 분석 계산이 쓰는 market에는 모든 자리 후보를 합쳐 둠 */
 if(Array.isArray(se)&&se.length===5){d.seats=se;const all=[];se.forEach(x=>{[...(x.cands||[]),...((x.by_g&&x.by_g.m)||[])].forEach(c=>{if(!all.some(y=>y.name===c.name))all.push(c)})});d.market=all}
 const ns=[];(d.roles||[]).forEach(r=>(r.cands||[]).forEach(c=>ns.push(c.name)));(d.vs||[]).forEach(r=>(r.cands||[]).forEach(c=>ns.push(c.name)));if(d.chok)ns.push(d.chok.a,d.chok.b);(d.market||[]).forEach(m=>ns.push(m.name));try{await loadNames(ns.slice(0,38));if(ns.length>38)await loadNames(ns.slice(38))}catch(e){}
 /* 사진을 못 불러온 후보는 빼고, 후보가 모자란 판은 건너뜀 */
 const ok=c=>!!dnaPh(c.name);d.roles=(d.roles||[]).map(r=>({...r,cands:(r.cands||[]).filter(ok)})).filter(r=>r.cands.length>=2);d.vs=(d.vs||[]).filter(r=>(r.cands||[]).length===2&&r.cands.every(ok));if(d.chok&&!(dnaPh(d.chok.a)&&dnaPh(d.chok.b)))d.chok=null;d.market=(d.market||[]).filter(m=>dnaPh(m.name));if(d.seats)d.seats.forEach(x=>{x.cands=(x.cands||[]).filter(ok);if(x.by_g){x.by_g.m=(x.by_g.m||[]).filter(ok);x.by_g.f=(x.by_g.f||[]).filter(ok)}});return DNA.d}).catch(e=>{DNA.p=null;throw e});return DNA.p}
function dnaSteps(){const d=DNA.d||{},S=[];(d.roles||[]).forEach((r,i)=>S.push({k:'role',i}));(d.vs||[]).forEach((r,i)=>S.push({k:'vs',i}));if(d.chok)S.push({k:'chok'});if(d.seats||(d.market||[]).length>=6)S.push({k:'team'});S.push({k:'calc'},{k:'report'},{k:'peek'});return S}
async function dnaOpen(){if(document.getElementById('dna'))return;try{typeof closeOnb==='function'&&closeOnb(false)}catch(e){}
 const ov=document.createElement('div');ov.id='dna';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','캐스팅 DNA 분석');ov.innerHTML='<div class="dn-load"><b>분석에 쓸 배역을 고르는 중</b><i></i></div>';document.body.appendChild(ov);document.documentElement.classList.add('dn-on');
 track('onb_step',{m:{s:'start'}});
 try{await dnaLoad()}catch(e){ov.innerHTML='<div class="dn-load"><b>잠시 연결이 불안정해요</b><button class="b buy" data-act="dna-retry">다시 시도</button><button class="lk" data-act="dna-close">그냥 둘러볼게요</button></div>';return}
 DNA.steps=dnaSteps();DNA.i=0;DNA.maxI=0;DNA.pick={};DNA.team=[];DNA.seatN=[null,null,null,null,null];DNA.seatLog=[];DNA.fit=null;dnaPaint()}
function dnaClose(){const o=document.getElementById('dna');if(o)o.remove();document.documentElement.classList.remove('dn-on');try{sessionStorage.setItem('dc_onb_ss','1')}catch(e){}}
function dnaBar(){const n=DNA.steps.filter(s=>!['calc','report','fit','peek'].includes(s.k)).length,c=Math.min(DNA.i,n);return `<div class="dn-top">${DNA.i>0&&DNA.i<=n?'<button class="dn-back" data-act="dna-jump" data-k="'+(DNA.i-1)+'" aria-label="이전 질문">‹ 이전</button>':''}${dnaSegs(n,c)}${DNA.i<n?'<button class="dn-skip" data-act="dna-skip">건너뛰기</button>':''}</div>`}
/* 12/13 David: 진행 줄 칸을 누르면 그 질문으로(지나온 질문과 지금 질문 다음 한 칸까지). 손을 대면 줄이 굵어짐 */
function dnaSegs(n,c){const mx=Math.max(DNA.maxI||0,c);return `<div class="dn-bar dn-seg" role="tablist" aria-label="질문 ${c+1}/${n}">${Array.from({length:n},(_,k)=>{const can=k!==c&&k<=Math.min(n-1,mx);return `<button class="${k<c?'on':k===c?'now':''}${can?' can':''}" ${can?`data-act="dna-jump" data-k="${k}"`:'disabled'} aria-label="${k+1}번 질문${k===c?', 지금':''}"><i></i></button>`}).join('')}</div>`}
function dnaJump(k){k=Math.max(0,Math.min(+k,DNA.steps.length-1));if(k===DNA.i)return;DNA.i=k;const s=DNA.steps[k];
 if(DNP.phase==='vs'&&s&&s.k==='vs'){try{const p=document.getElementById('dkPeek');if(p)p.remove()}catch(e){}DUEL=null;dnaHud();newDuel(false).then(()=>{if(typeof VSF_INK!=='undefined')VSF_INK='';hashGo('#vs');setTimeout(()=>{try{renderDuel()}catch(e){}},40)});return}
 if(DNP.phase==='role'&&s&&s.k==='role'){const p=document.getElementById('dkPeek');if(p)p.remove()}
 dnaPaint()}
function dnaCard(n,act,sel,extra){const u=dnaPh(n);return `<button class="dn-card${sel?' on':''}" data-act="${act}" data-n="${esc(n)}"${extra||''}><span class="dn-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(typeof dnS==='function'?dnS(n):n)}</b></button>`}
function dnaPaint(){const ov=document.getElementById('dna');if(!ov)return;const s=DNA.steps[DNA.i],d=DNA.d;if(!s)return;let h='';
 if(s.k==='role'){const r=d.roles[s.i],o=dnaOrig(r);h=`<div class="dn-q"><small>배역 ${s.i+1}/${d.roles.length}</small><h2>${dnaAsk(r,'에 누가 어울릴까?')}</h2>${o?`<p class="dn-o">${o}</p>`:''}${r.sum?`<p>${esc(r.sum)}</p>`:''}</div><div class="dn-grid g${Math.min(4,r.cands.length)}">${r.cands.map(c=>dnaCard(c.name,'dna-role')).join('')}</div>`}
 else if(s.k==='vs'){const r=d.vs[s.i],[a,b]=r.cands,o=dnaOrig(r);h=`<div class="dn-q"><small>VS 한판 ${s.i+1}/${d.vs.length}</small><h2>${dnaAsk(r,'은 둘 중 누구?')}</h2>${o?`<p class="dn-o">${o}</p>`:''}</div><div class="dn-vs">${dnaCard(a.name,'dna-vs')}<em>VS</em>${dnaCard(b.name,'dna-vs')}</div>`}
 else if(s.k==='chok'){const c=d.chok,hi=DNA.ckHi,half=(n,pos)=>{const u=dnaPh(n);return `<button class="${pos}${hi===n?' hi':hi?' lo':''}" data-act="dna-ck" data-n="${esc(n)}" aria-label="${esc(n)} 고르기"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><span class="nm"><b>${esc(typeof dnS==='function'?dnS(n):n)}</b></span>${hi===n?'<span class="ask2"><b>한 번 더 탭하면 확정</b></span>':''}</button>`};h=`<div class="dn-q"><small>촉</small><h2>${esc(c.q)}</h2><p>결과는 7일 뒤 촉 탭에서 확인할 수 있어요</p></div><div class="dn-ck${hi?' on':''}">${half(c.a,'l')}${half(c.b,'r')}<span class="vsb">VS</span></div>`}
 else if(s.k==='team'){const SN=DNA.seatN,SE=d.seats||[],nOn=SN.filter(Boolean).length;
  h=`<div class="dn-q"><small>판타지 리그</small><h2>내 드림팀 ${DNA_TEAM}명을 모셔 보세요</h2><p>자리마다 역할이 있어요. 자리를 누르면 그 역할 후보가 나와요</p></div>
  <div class="fl-star5 dn-star" role="list" aria-label="내 팀 좌석 ${DNA_TEAM}개"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${[0,3,2,1,4,0].map(i=>FL_LN[i].join(',')).join(' ')}"/></svg>
  <div class="dn-mid"><b class="num">${nOn}<small>/${DNA_TEAM}</small></b><span>모신 배우</span></div>
  ${FL_SEAT.map(([x,y],i)=>{const n=SN[i],r=(SE[i]&&SE[i].t)||'자리',st=`style="left:${x}%;top:${y}%"`;return n?`<button class="fl-seat" role="listitem" ${st} data-act="dna-seat" data-i="${i}" aria-label="${esc(r)} ${esc(dnS(n))}, 바꾸기">${flSeatPh(n)}<em>${esc(dnS(n))}</em><small class="dn-role">${esc(r)}</small></button>`:`<button class="fl-seat empty" role="listitem" ${st} data-act="dna-seat" data-i="${i}" aria-label="${esc(r)} 자리, 배우 모시기"><span class="ph"><i>+</i></span><em>${esc(r)}</em></button>`}).join('')}</div>
  <button class="b buy big dn-go" data-act="dna-teamgo"${nOn>=DNA_TEAM?'':' disabled'}>${nOn>=DNA_TEAM?'이 팀으로 확정':`${DNA_TEAM-nOn}자리 더 채우면 확정`}</button>`}
 else if(s.k==='calc'){h=`<div class="dn-calc"><div class="dn-lg" aria-hidden="true"><svg viewBox="-120 -120 240 240"><g id="dnLgDots"></g><path id="dnLgP" fill="#FF7A1A" stroke="#F4F1E8" stroke-width="5" stroke-linejoin="round"/><text class="t1" x="0" y="-6" text-anchor="middle">CAST</text><text class="t2" x="0" y="30" text-anchor="middle">VERSE</text><text class="q" x="58" y="30" text-anchor="middle">?</text></svg></div><b id="dnCalc">고른 ${dnaCount()}개를 배역 데이터와 맞추는 중</b><small id="dnCalcW">배우들의 연기 결과 출연 이력을 비교하고 있어요</small><div class="dn-cbar"><i id="dnCalcB"></i></div></div>`;setTimeout(dnaCalcRun,30)}
 else if(s.k==='report'){h=dnaReport()}
 else if(s.k==='fit'){h=`<div class="dn-q"><small>캐스팅 DNA 분석</small><h2>이 분석, 얼마나 맞았나요?</h2></div><div class="dn-fit">${[['no','전혀'],['bit','조금'],['much','상당히'],['all','완전히']].map(([k,l])=>`<button class="b" data-act="dna-fit" data-k="${k}">${l}</button>`).join('')}</div><div id="dnFitA"></div>`}
 else if(s.k==='peek'){h=dnaPeek()}
 ov.innerHTML=`<div class="dn-in">${s.k==='calc'||s.k==='report'?'':dnaBar()}<div class="dn-body dnb-${s.k}">${h}</div></div>`;ov.scrollTop=0;
 if(!['calc'].includes(s.k))track('onb_step',{m:{s:s.k+(s.i!=null?s.i:'')}})}
/* 자리별 후보: 상대역은 주인공 성별의 반대쪽 묶음, 주인공이 아직 없으면 섞어서 */
function dnaSeatCands(i){const se=(DNA.d.seats||[])[i];if(!se)return DNA.d.market||[];if(se.by_g){const L=DNA.seatLog[0],g=L&&L.name?L.g:null;if(g===2)return se.by_g.f||se.cands;if(g===1)return se.by_g.m||se.cands;const f=se.by_g.f||[],m=se.by_g.m||[];return [f[0],m[0],f[1],m[1],f[3],m[3]].filter(Boolean)}return se.cands||[]}
function dnaCount(){const p=DNA.pick;return Object.keys(p).length+DNA.team.length}
function dnaNext(ms){setTimeout(()=>{DNA.i=Math.min(DNA.i+1,DNA.steps.length-1);dnaPaint()},ms||0)}
/* 지나온 가장 먼 질문(진행 줄에서 앞으로 돌아갈 수 있는 끝) */
setInterval(()=>{if(DNA.steps&&DNA.i>(DNA.maxI||0))DNA.maxI=DNA.i},300);
/* 12/13 David: 전체 분석 정리 화면. 로고 물결 스티커가 여러 모양(물결, 별, 꽃, 사각, 원)으로 바뀌며 돌고, 고른 것들이 점으로 모여들고, 단계 문구와 위트 한 줄, 끊어 가는 막대. 4~6초 사이 무작위로 뜸 들인 뒤 결과 */
const DNA_CW=['당신의 선택들을 한 장의 명함으로 접는 중','감독님 취향, 생각보다 일관성 있어요. 조금만 더요','방금 고른 배우들끼리 단체 회의 중이에요','원작 팬과 새 해석파 사이에서 저울질하는 중','숨은 원석을 몇 명 골랐는지 세어 보는 중','이 조합, 데이터가 꽤 흥미로워하네요'];
function dnaCalcRun(){const L=[`고른 ${dnaCount()}개를 배역 데이터와 맞추는 중`,'배우들의 연기 결 네 가지 축을 비교하는 중','원작 이미지와의 거리를 재는 중','고르는 방식과 속도를 살펴보는 중','취향 패턴을 찾는 중','캐스팅 DNA를 정리하는 중'],red=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const T=red?1600:4000+Math.random()*2000,t0=performance.now(),N=96,W=DNA_CW.slice().sort(()=>Math.random()-.5);
 const S=[th=>1+.075*Math.sin(12*th),th=>{const k=5,a=((th%(2*Math.PI/k))+2*Math.PI)%(2*Math.PI/k)-Math.PI/k;return .62+.38*Math.pow(Math.cos(a*k/2),6)},th=>1+.16*Math.sin(6*th),th=>{const c=Math.abs(Math.cos(th)),s2=Math.abs(Math.sin(th));return .86/Math.pow(Math.pow(c,4)+Math.pow(s2,4),.25)},()=>.94,th=>1+.05*Math.sin(16*th)];
 const R=f=>Array.from({length:N},(_,i)=>f(i/N*Math.PI*2)),SH=S.map(R),R0=88;
 const dots=document.getElementById('dnLgDots');if(dots){const n=Math.min(14,Math.max(6,dnaCount()));dots.innerHTML=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2+Math.random(),r=150+Math.random()*40;return `<circle r="${(3+Math.random()*3).toFixed(1)}" cx="${(Math.cos(a)*r).toFixed(1)}" cy="${(Math.sin(a)*r).toFixed(1)}" data-a="${a.toFixed(3)}" data-r="${r.toFixed(1)}" fill="${['#F4F1E8','#FF7A1A','#FF4F7B'][i%3]}"/>`}).join('')}
 let wi=0;const setW=()=>{const w=document.getElementById('dnCalcW');if(w){w.classList.remove('in');void w.offsetWidth;w.textContent=(performance.now()-t0)/T>.72?'결과가 거의 나왔어요. 두구두구':W[wi++%W.length];w.classList.add('in')}};setW();const wt=setInterval(setW,1600);
 /* 막대: 구간마다 멈췄다 감 */const J=()=>(Math.random()-.5)*.06,stops=[[.16,.1+J()],[.41,.3+J()],[.58,.5+J()],[.83,.7+J()],[.96,.86+J()],[1,.985]];
 let done=false;const finish=()=>{if(done)return;done=true;clearInterval(wt);const el2=document.getElementById('dnCalc');if(el2)el2.textContent='분석 완료. 결과를 펼칠게요';const lg=document.querySelector('#dna .dn-lg');if(lg)lg.classList.add('done');const b=document.getElementById('dnCalcB');if(b)b.style.width='100%';setTimeout(()=>dnaNext(0),red?200:650)};
 /* 12/13: 어떤 이유로 그리기가 멈춰도 정해진 시간 뒤에는 반드시 결과로 */setTimeout(()=>{if(document.getElementById('dnCalc'))finish()},T+1200);
 const frame=()=>{const el=document.getElementById('dnCalc');if(!el){clearInterval(wt);return}if(done)return;const t=performance.now(),p=Math.min(1,Math.max(0,t-t0)/T);
  const li=Math.min(L.length-1,Math.floor(p*L.length));if(el.dataset.k!=li){el.dataset.k=li;el.textContent=L[li]}
  let bp=.04;for(const [v,at] of stops){if(p>=at)bp=v}const bar=document.getElementById('dnCalcB');if(bar&&bar.dataset.v!=bp){bar.dataset.v=bp;bar.style.width=(bp*100).toFixed(0)+'%'}
  try{const path=document.getElementById('dnLgP');if(path&&!red){const seg=Math.max(0,t-t0)/1100,i=Math.floor(seg)%SH.length,j=(i+1)%SH.length,f=Math.min(1,(seg%1)/.65),e=f<.5?4*f*f*f:1-Math.pow(-2*f+2,3)/2,rot=(t-t0)/40,pulse=1+.035*Math.sin((t-t0)/180);
   let d='';for(let q=0;q<N;q++){const th=q/N*Math.PI*2+rot*Math.PI/180,r=R0*pulse*(SH[i][q]*(1-e)+SH[j][q]*e);d+=(q?'L':'M')+(Math.cos(th)*r).toFixed(1)+' '+(Math.sin(th)*r).toFixed(1)}path.setAttribute('d',d+'Z');
   const hue=['#FF7A1A','#FF7A1A','#FFA15C','#FF7A1A','#F2701A','#FF7A1A'][i];path.setAttribute('fill',hue)}}catch(e){}
  try{if(dots&&!red)dots.querySelectorAll('circle').forEach((c,k)=>{const a=+c.dataset.a+(t-t0)/900,r=+c.dataset.r*(1-Math.min(1,p*1.15))+70*Math.min(1,p*1.15);c.setAttribute('cx',(Math.cos(a)*r).toFixed(1));c.setAttribute('cy',(Math.sin(a)*r).toFixed(1));c.style.opacity=p>.85?String(Math.max(0,1-(p-.85)/.15)):'1'})}catch(e){}
  if(p<1)requestAnimationFrame(frame);else finish()};
 {const path=document.getElementById('dnLgP');if(path){let d='';SH[0].forEach((r,q)=>{const th=q/N*Math.PI*2;d+=(q?'L':'M')+(Math.cos(th)*r*R0).toFixed(1)+' '+(Math.sin(th)*r*R0).toFixed(1)});path.setAttribute('d',d+'Z')}}
 requestAnimationFrame(frame)}
/* 분석: 고른 배역의 유형 축 + 고른 배우의 연기 결(film_type) 축, 원작 거리, 인기 단계와 섭외 비용 */
function dnaCalc(){/* 12/22: 표로 만든 리포트는 같은 배역 후보와 견준 점수(live_pref.js) */if(DNA.mode==='votes'&&typeof prefCalc==='function')return prefCalc();const d=DNA.d,ax=[0,0,0,0],an=[0,0,0,0],ev={orig:[],star:[],axis:[[],[],[],[]]};const sgn=(code,i)=>{const c=code[i];return ['W','L','M','G'].includes(c)?1:-1};
 const add=(code,ft,label,nm)=>{for(let i=0;i<4;i++){let v=0,w=0;if(code){v+=sgn(code,i);w++}if(ft&&ft[i]!=null){v+=+ft[i];w++}if(w){ax[i]+=v/w;an[i]++;ev.axis[i].push({v:v/w,label,nm})}}};
 (d.roles||[]).forEach((r,i)=>{const n=DNA.pick['r'+i];if(!n)return;const c=r.cands.find(x=>x.name===n);if(!c)return;add(r.rtype,c.ft,`${typeof chS==='function'?chS(r.ch):r.ch} 역의 ${n}`,n);
  if(c.gap)ev.orig.push(c.gap==='가까움'?1:c.gap==='새 해석'?-1:0);const pops=r.cands.map(x=>+x.pop||0).sort((a,b)=>a-b),mid=pops[Math.floor(pops.length/2)];ev.star.push((+c.pop||0)>mid?1:(+c.pop||0)<mid?-1:0)});
 (d.vs||[]).forEach((r,i)=>{const n=DNA.pick['v'+i];if(!n)return;const c=r.cands.find(x=>x.name===n),o=r.cands.find(x=>x.name!==n);if(!c)return;add(r.rtype,c.ft,`VS ${typeof chS==='function'?chS(r.ch):r.ch} 역의 ${n}`,n);if(c.gap)ev.orig.push(c.gap==='가까움'?1:c.gap==='새 해석'?-1:0);if(o)ev.star.push((+c.pop||0)>(+o.pop||0)?1:-1)});
 DNA.team.forEach(n=>{const m=(d.market||[]).find(x=>x.name===n);if(!m)return;if(m.ft)add(null,m.ft,n,n);ev.star.push(m.cost>=24?1:m.cost<=8?-1:0)});
 const v=ax.map((s,i)=>an[i]?s/an[i]:0),code=['WC','LD','MP','GA'].map((p,i)=>v[i]>=0?p[0]:p[1]).join(''),avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
 const tc=DNA.team.reduce((t,n)=>t+((d.market||[]).find(x=>x.name===n)||{}).cost||0,0);
 return {code,v,an,ev,orig:avg(ev.orig),on:ev.orig.length,star:avg(ev.star),sn:ev.star.length,team:DNA.team.slice(),tcost:tc}}
function dnaConf(n){return n>=6?3:n>=3?2:1}
function dnaReport(){const R=dnaCalc(),d=DNA.d;R.xp=dnaExplore();DNA.res=R;const code=R.code,nm=typeof RT16!=='undefined'?RT16[code]:'',rep=typeof RTREP!=='undefined'?RTREP[code]:null;
 const AX=typeof RTAX!=='undefined'?RTAX:[['온도','W','다정','C','냉정'],['빛','L','밝음','D','그늘'],['무기','M','머리','P','몸'],['향하는 곳','G','지킨다','A','차지한다']];
 let bi=0;R.v.forEach((x,i)=>{if(Math.abs(x)>Math.abs(R.v[bi]))bi=i});const bx=AX[bi],bs=R.v[bi]>=0;
 const line=(t,why,n)=>`<li><b>${t}</b><small>${why}</small><span class="dn-cf c${dnaConf(n)}" aria-label="근거 ${n}개"><i></i><i></i><i></i></span></li>`;
 const L=[];
 L.push(line(R.orig>0.2?'원작 이미지를 지키는 캐스팅을 좋아해요':R.orig<-0.2?'익숙함보다 새로운 해석을 찾는 편이에요':'원작과 새 해석 사이 균형을 잡아요',`원작 이미지와의 거리를 본 선택 ${R.on}개 기준`,R.on));
 L.push(line(R.star>0.25?'검증된 스타에게 믿고 맡기는 편이에요':R.star<-0.25?'아직 덜 알려진 원석을 먼저 알아보는 눈이 있어요':'스타와 원석을 고르게 섞어 써요',`후보 사이 인지도 비교 ${R.sn}번${R.team.length?`, 드림팀 섭외 비용 합 ${R.tcost}`:''}`,R.sn));
 const ev=R.ev.axis[bi].filter(x=>(x.v>=0)===bs).slice(0,2).map(x=>x.label);
 L.push(line(`${bs?bx[2]:bx[4]} 결의 배역에 가장 끌려요`,ev.length?`근거: ${ev.join(', ')}`:`근거 ${R.an[bi]}개`,R.an[bi]));
 const shown=new Set([...(d.roles||[]),...(d.vs||[])].map(r=>r.rid)),rec=d.recs&&d.recs[code]&&!shown.has(d.recs[code].rid)?d.recs[code]:null;
 const wk=(d.fresh||[]).find(f=>![...(d.roles||[]),...(d.vs||[])].some(r=>r.tid===f.tid));
 const act=(d.market||[]).filter(m=>!R.team.includes(m.name)).sort((a,b)=>R.star<0?a.cost-b.cost:b.cost-a.cost)[0];
 const pk=[...Object.values(DNA.pick).filter(n=>typeof n==='string'),...R.team].slice(0,3);
 try{localStorage.setItem('dc_dna',JSON.stringify({code,at:Date.now(),v:R.v.map(x=>Math.round(x*100)/100),orig:R.orig,star:R.star,picks:DNA.pick,team:DNA.seatLog.filter(x=>x&&x.name).length?DNA.seatLog.filter(x=>x&&x.name):R.team}))}catch(e){}
 track('onb_done',{m:{code,orig:Math.round(R.orig*100)/100,star:Math.round(R.star*100)/100}});
 try{rpc('dna_save',{p_sid:SID,p_res:{bh:Object.assign({},DNA.bh,R.rel?{sc:2,z:R.z.map(x=>Math.round(x*100)/100),shown:R.seen}:{},{xp:{e:Math.round(R.xp.e*100)/100,med:R.xp.med,seen:R.xp.seen,flips:R.xp.flips}}),explore:Math.round(R.xp.e*100)/100,code,v:R.v.map(x=>Math.round(x*100)/100),orig:Math.round(R.orig*100)/100,star:Math.round(R.star*100)/100,picks:DNA.pick,team:DNA.seatLog.filter(x=>x&&x.name).length?DNA.seatLog.filter(x=>x&&x.name):R.team}}).catch(()=>{})}catch(e){}
 return dnaStory(R,code,nm,rep,AX,bi)}
/* 12/13 David B안: 리포트는 스토리 4장(12/22부터 5장, 누르면 다음 장). 숫자와 그림이 먼저, 문장은 그 숫자를 위트 있게. 4장째 감독 명함 아래에서 평가하기 전에는 다른 화면으로 가는 길 없음 */
const DNA_WIT={W:'따뜻한 눈빛으로 사람을 품는 배역',C:'눈빛 하나로 방 온도를 낮추는 서늘한 배역',L:'어두운 세상에서도 밝게 버티는 배역',D:'사연을 깊이 숨긴 그늘진 배역',M:'몸싸움보다 머리싸움으로 판을 움직이는 배역',P:'대사보다 몸으로 증명하는 배역',G:'무언가를 끝까지 지켜 내는 사람의 이야기',A:'판을 뒤집고 원하는 것을 차지하는 사람의 이야기'};
/* 12/13 David: 단정 대신 경향으로. 점수가 높을수록 조금 더 분명한 말 */
function dnaWit(k,score){const t=DNA_WIT[k];if(!t)return '';return `${t}에 ${score>=80?'확실히 끌리는':score>=65?'많이 끌리는':'조금 더 끌리는'} 편이에요`};
const DNA_QD={OS:['검증된 조합으로 흥행을 지키는 타입','정공법 제작자','원작 팬도 스타 팬도 실망시키지 않는 캐스팅'],NS:['스타에게 낯선 옷을 입혀 보는 타입','흥행 실험가','익숙한 스타에게서 처음 보는 얼굴 꺼내기'],OG:['원작 그대로인 숨은 얼굴을 찾는 타입','고증 장인','원작 이미지에 딱 맞는 새 얼굴 찾기'],NG:['덜 알려진 얼굴에서 주인공을 찾는 타입','발굴 전문 감독','덜 알려진 배우에게서 새 주인공 찾기']};
function dnaStory(R,code,nm,rep,AX,bi){const d=DNA.d,sc=v=>Math.round(50+50*Math.min(1,Math.abs(v))),side=i=>R.v[i]>=0?AX[i][2]:AX[i][4],ltr=i=>R.v[i]>=0?AX[i][1]:AX[i][3];
 const nPick=Object.keys(DNA.pick).length+R.team.length+(R.role?1:0),nEv=R.rel?0:R.an.reduce((a,x)=>a+x,0);/* 근거 수는 실제 선택만(12/22) */
 const evb=R.ev.axis[bi],same=evb.filter(x=>(x.v>=0)===(R.v[bi]>=0)).length;
 /* 성향 지도: x는 원작 그대로(왼쪽) ~ 새 해석(오른쪽), y는 검증된 스타(위) ~ 숨은 원석(아래) */
 const X=Math.max(12,Math.min(88,50-R.orig*45)),Y=Math.max(12,Math.min(88,50-R.star*45)),qd=(R.orig>0?'O':'N')+(R.star>0?'S':'G'),Q=DNA_QD[qd],XP=R.xp||{e:0,n:0},sty=XP.n>=4&&XP.e>=.25?0:XP.n>=4&&XP.e<=-.25?1:-1,QT=sty<0?Q[0]:DNA_QS[qd][sty];
 let vsLow=0,vsN=0,near=0,nearN=0;(d.vs||[]).forEach((r,i)=>{const n=DNA.pick['v'+i];if(!n)return;const c=r.cands.find(x=>x.name===n),o=r.cands.find(x=>x.name!==n);if(c&&o){vsN++;if((+c.pop||0)<(+o.pop||0))vsLow++}});
 [...(d.roles||[]).map((r,i)=>[r,DNA.pick['r'+i]]),...(d.vs||[]).map((r,i)=>[r,DNA.pick['v'+i]])].forEach(([r,n])=>{if(!n)return;const c=r.cands.find(x=>x.name===n);if(c&&c.gap){nearN++;if(c.gap==='가까움')near++}});
 /* 12/22 시안 19: 장 이름 a 표지, b 끌리는 결, r 결정 리플레이(live_rep5.js, 기록이 모자라면 없음), m 캐스팅 스타일, z 명함 */
 const RP=DNA.mode==='votes'&&typeof r5Replay==='function'?r5Replay():'',PG=RP?['a','b','r','m','z']:['a','b','m','z'],NX={b:'가장 강하게 끌린 결 보기',r:'고른 순간 다시 보기',m:'내 캐스팅 스타일 보기',z:'감독 명함 받기'},KC={a:'k0',b:'k1',r:'kr',m:'k2',z:'k3'};
 const bars=k=>`<div class="dns-bar">${PG.map((_,i)=>`<i class="${i<=k?'on':''}"></i>`).join('')}</div>`;
 const nav=k=>k===PG.length-1?`<div class="dns-nav"><button class="dns-pv" data-act="dna-sn" data-d="-1">‹ 이전 장</button>${DNA.mode==='votes'?'<button class="dns-pv dns-sk" data-act="fst-anchor">건너뛰기 ›</button>':''}</div>`:`<div class="dns-nav">${k?'<button class="dns-pv" data-act="dna-sn" data-d="-1">‹ 이전 장</button>':''}<button class="dns-nx" data-act="dna-sn" data-d="1">${NX[PG[k+1]]} ›</button></div>`;
 const card=(p,inner)=>{const k=PG.indexOf(p);return `<section class="dns-c ${KC[p]}${k===0?' on':''}" data-c="${k}" data-p="${p}">${bars(k)}<small class="dns-k">${k+1} / ${PG.length}</small>${inner}${nav(k)}</section>`};
 const c1=`${typeof r5Cover==='function'&&R5_ON?r5Cover(R,AX,bi,nm||code,nPick,nEv):`<p class="dns-lead">${nPick}번의 선택${nEv>=nPick?`, ${nEv}개의 근거`:''}로<br>읽어 낸 당신이<br>끌리는 배역의 결은</p>
  <div class="dns-ltr">${[0,1,2,3].map(i=>`<span class="${Math.abs(R.v[i])>=.34?'hi':''}" style="--d:${.25+i*.18}s">${ltr(i)}</span>`).join('')}</div>
  <div class="dns-poles" aria-label="네 가지 축, 양쪽 끝 여덟 가지 중 내 쪽">${[0,1,2,3].map(i=>{const p=R.v[i]>=0,pc=sc(R.v[i]),A=AX[i];return `<div class="dns-pole"><span class="${p?'on':''}"><b>${A[1]}</b>${esc(A[2])}${p?`<em class="num">${pc}</em>`:''}</span><i>${esc(A[0])}</i><span class="${p?'':'on'}">${p?'':`<em class="num">${pc}</em>`}${esc(A[4])}<b>${A[3]}</b></span></div>`}).join('')}</div>
  <h1 class="dns-h">${esc(nm||code)}</h1><p class="dns-sub2">이런 배역을 캐스팅할 때 가장 신이 나는 감독이에요</p>`}${rep?`<div class="dns-rep">${rep[2]?`<span class="ph" style="background-image:url('https://image.tmdb.org/t/p/w500/${esc(rep[2])}.jpg')"></span>`:''}<div><small>16개 유형 중 하나, 이 유형의 대표 배역</small><b>${esc(rep[1])}</b><em>《${esc(rep[0])}》</em></div></div>`:''}`;
 const c2=`<div class="dns-big"><b class="num" data-cu="${sc(R.v[bi])}">0</b><span>${esc(side(bi))}</span></div>
  <p class="dns-say">${R.rel?prefSay(R,bi,esc(side(bi))):evb.length?`${evb.length}번 중 ${same}번,<br>${esc(side(bi))} 결의 선택이었어요`:'가장 또렷하게 드러난 결이에요'}</p>
  <div class="dns-ax">${[0,1,2,3].map(i=>`<div class="${i===bi?'top':''}"><span>${esc(side(i))}</span><i style="--w:${sc(R.v[i])}%"></i><b class="num" data-cu="${sc(R.v[i])}">0</b></div>`).join('')}</div>
  ${(()=>{const E=[];evb.filter(x=>(R.rel?(R.v[bi]>=0?x.v>.02:x.v<-.02):(x.v>=0)===(R.v[bi]>=0))&&x.nm).sort((x,y)=>R.rel?Math.abs(y.v)-Math.abs(x.v):0).forEach(x=>{if(!E.some(y=>y.nm===x.nm))E.push(x)});const T=E.slice(0,3);return T.length?`<div class="dns-ev"><small>이 결을 보여 준 내 선택</small><div>${T.map(x=>`<span><i class="ph" style="background-image:url('${esc(dnaPh(x.nm))}')"></i><b>${esc(dnS(x.nm))}</b><em>${esc(x.label===x.nm?'드림팀으로 모심':x.label.slice(0,x.label.lastIndexOf('의 '))+'으로 고름')}</em></span>`).join('')}</div></div>`:''})()}<p class="dns-wit">${esc(R.rel?prefWit(R,bi,ltr(bi)):dnaWit(ltr(bi),sc(R.v[bi])))}</p>${R.rel?'<p class="dns-why">같은 배역의 다른 후보와 견준 점수예요. 50이면 반반</p>':''}`;
 const c3=`<p class="dns-lead s">캐스팅 감독으로서 당신은</p><h2 class="dns-h2">${esc(QT)}</h2><p class="dns-why">${R.rel?'다른 후보보다 원작 이미지에 가까운지, 더 알려졌는지로 그린 지도예요':'고른 배우가 원작 이미지와 얼마나 가까운지, 얼마나 알려졌는지로 그린 지도예요'}</p>
  <div class="dns-map" role="img" aria-label="캐스팅 성향 지도, ${esc(Q[1])}"><i class="vx"></i><i class="hx"></i>
   <small class="t">검증된 스타</small><small class="bt">숨은 원석</small><small class="l">원작 그대로</small><small class="r">새 해석</small>
   ${Object.entries(DNA_QD).map(([k,q])=>`<em class="q ${k}${k===qd?' me':''}">${esc(q[1])}</em>`).join('')}
   <span class="dot" style="left:${X}%;top:${Y}%"></span></div>
  <p class="dns-leg"><span><i class="me"></i>나</span><span><i class="av"></i>전체 평균</span><span><i class="cl"></i>다른 사람들이 모인 곳</span><em id="dnDistN"></em></p>
  ${DNA.mode==='votes'&&typeof R5_ON!=='undefined'&&R5_ON?r5Style(XP):`<div class="dns-two">${(()=>{const T=[],P=(a,b,t)=>{if(b)T.push(`<div><b class="num" data-cu="${Math.round(a/b*100)}" data-u="%">0%</b><p>${t}</p></div>`)};
   P(vsLow,vsN,'VS에서 덜 알려진 쪽을 고른 비율');P(near,nearN,'원작 이미지와 가까운 후보를 고른 비율');
   const L=DNA.seatLog.filter(x=>x&&x.name),tl=R.team.length;P(R.team.filter(n=>((d.market||[]).find(m=>m.name===n)||{}).cost<=11).length,tl,'드림팀 중 원석 배우');
   if(L.length)P(L.filter(x=>x.reg==='kr').length,L.length,'드림팀 중 한국 배우');
   const A=L.filter(x=>x.age).map(x=>x.age);if(A.length>=3)T.push(`<div><b class="num" data-cu="${Math.round(A.reduce((a,b)=>a+b,0)/A.length)}" data-u="세">0세</b><p>드림팀 평균 나이</p></div>`);
   if(XP.n){if(XP.med)T.push(`<div><b class="num" data-cu="${Math.round(XP.med/100)/10}" data-u="초" data-f="1">0초</b><p>한 선택에 걸린 시간(가운데 값)</p></div>`);if(XP.seen!=null)P(XP.seen*100,100,'배역 카드에서 넘겨 본 후보 비율');
    const dec=XP.n,ch=Object.values(DNA.bh||{}).filter(b=>b.flip>0).length+L.filter(x=>x.swaps>0).length;P(ch,dec,'확정 전에 마음을 바꾼 선택')}
   return (DNA.mode==='votes'?T.slice(0,3):T).join('')})()}</div>`}`;/* 표로 만든 리포트는 고르는 방식 칸(12/22 시안 19), 값이 없는 0% 칸은 없음 */
 const CARD={code,nm:nm||code,dir:Q[1],spec:Q[2],how:sty===0?'끝까지 살펴보고 고름':sty===1?'첫눈에 고름':'보통 속도로 고름',ax:[0,1,2,3].map(i=>[ltr(i),side(i),sc(R.v[i])]),at:Date.now()};
 try{const o=JSON.parse(localStorage.getItem('dc_dna')||'{}');o.card=CARD;localStorage.setItem('dc_dna',JSON.stringify(o))}catch(e){}
 const c4=`${dnaCardHTML(CARD,{ctx:'dna'})}
  <h2 class="dns-h2 c">이 분석, 얼마나 맞았나요?</h2>
  <div class="dn-fit">${[['no','전혀'],['bit','조금'],['much','상당히'],['all','완전히']].map(([k,l])=>`<button class="b" data-act="dna-fit" data-k="${k}">${l}</button>`).join('')}</div><div id="dnFitA"></div>`;
 return `<div class="dns" data-cur="0">${card('a',c1)}${card('b',c2)}${RP?card('r',RP):''}${card('m',c3)}${card('z',c4)}</div>`}
document.addEventListener('click',e=>{const w=e.target.closest('#dna .dns');if(!w)return;const sn=e.target.closest('[data-act="dna-sn"]');if(!sn&&e.target.closest('button,a'))return;const cur=+w.dataset.cur||0;
 const r=w.getBoundingClientRect(),back=sn?+sn.dataset.d<0:(e.clientX<r.left+r.width*.28&&cur>0);const P=w.querySelectorAll('.dns-c'),last=P.length-1;if(!sn&&cur>=last)return;if(sn)e.stopPropagation();if(typeof r5Hold==='function'&&r5Hold(P[cur],!back,!!sn))return;const n=Math.max(0,Math.min(last,back?cur-1:cur+1));w.dataset.cur=n;w.querySelectorAll('.dns-c').forEach(c=>c.classList.toggle('on',+c.dataset.c===n));try{document.getElementById('dna').scrollTop=0}catch(x){}if(typeof r5Turn==='function')r5Turn(n,last);track('onb_step',{m:{s:'rep'+n,p:P[n].dataset.p}})});
const DNA_FIT={no:['인정할게요. 이번엔 캐스팅 미스예요','첫 오디션에서 주연을 못 알아본 감독도 많았대요. 배역 다섯 개만 더 고르면 분석을 처음부터 다시 짜 볼게요. 이번엔 정말로 당신 쪽으로'],
 bit:['절반의 적중, 절반의 숙제','윤곽은 잡혔는데 디테일이 비어요. 고를수록 축 점수가 움직이니, 다음 판에서 나머지 반쪽을 채워 주세요'],
 much:['거의 다 왔어요','남은 한 끗은 아직 안 본 장르에 있을 확률이 높아요. 다음 판을 몇 개만 더 고르면 그 한 끗까지 잡아 볼게요'],
 all:['캐스팅 성공. 이 정도면 크레딧에 이름 올려야죠','장난 아니죠? 몇 번의 선택만으로 이만큼 읽어 내는 게 캐스트버스 분석의 실력이에요. 이제 이 눈으로 진짜 판을 맞혀 볼 차례'] };
/* 12/13 David: 마지막 화면은 이어 가는 방법 하나씩을 같은 모양 카드로. 각 카드에 무엇이 달라지는지 한 줄 위트 + 혜택 칩 */
function dnaWay(act,ic,t,line,chips,extra){return `<button class="dn-way" data-act="${act}"${extra||''}><span class="dn-ic" aria-hidden="true">${ic}</span><span class="dn-wt"><b>${t}</b><small>${line}</small><span class="dn-chips">${chips.map(c=>`<i>${c}</i>`).join('')}</span></span><span class="dn-ar" aria-hidden="true">›</span></button>`}
const DNA_IC={g:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',save:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',ai:'<svg viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01"/></svg>'};
function dnaPeek(){const ko=KKO.on;let C=null;try{C=(JSON.parse(localStorage.getItem('dc_dna')||'{}')).card}catch(e){}return `<div class="dn-q"><small>캐스팅 DNA 분석</small><h2>마지막으로, 내 감독 명함을 완성해요</h2><p>계정으로 이어 가면 내 이름과 연락처가 새겨진 캐스팅 디렉터 명함이 나 탭에 남아요</p></div>
 ${C?`<div class="dnc-build">${dncBuild(C,'sample')}</div><h3 class="dn-wh">이어 가는 방법</h3>`:''}
 <div class="dn-ways">
  ${dnaWay('google',DNA_IC.save,'구글 계정으로 로그인해 이어가기','명함이 완성되고, 이번 분석이 계정에 붙어 어느 폰에서나 따라와요',['명함: 개인','어느 기기에서나','실제 발표 적중 기록'],' data-nokko="1"')}
  ${ko?dnaWay('kakao',DNA_IC.save,'카카오 계정으로 로그인해 이어가기','카카오 계정 하나로, 명함과 혜택은 구글과 똑같이',['명함: 개인','어느 기기에서나','실제 발표 적중 기록']):''}
  ${dnaWay('dna-ai',DNA_IC.ai,'게스트로 내 AI만 연결하기','이메일도 이름도 없이. Claude, ChatGPT 같은 내 AI가 대리인이 되어 매일 판을 브리핑해 줘요',['명함 2장: 게스트 + AI','개인정보 없이','매일 브리핑'])}
  ${dnaWay('dna-guest',DNA_IC.g,'게스트로 둘러보기','가입 없이 바로. 기록은 이 기기에만 남아요',['명함: 게스트','지금 바로'])}
 </div>
 <p class="dn-note">계정으로 이어 간 뒤에도 언제든 내 AI를 붙일 수 있어요. 이번 분석 결과는 이 기기에 저장해 뒀어요</p>`}
document.addEventListener('click',e=>{const t=e.target.closest('#dSheet [data-act="dna-tpick"]');if(!t)return;e.preventDefault();e.stopPropagation();const i=DNA.seat,n=t.dataset.n;if(i==null)return;const prev=DNA.seatN[i],se=(DNA.d.seats||[])[i]||{},c=dnaSeatCands(i).find(x=>x.name===n);DNA.seatN[i]=n||null;DNA.team=DNA.seatN.filter(Boolean);
 /* 자리 기록: 역할, 고른 배우와 그 칸 속성(권역, 인기 단계, 나이대, 성별), 함께 본 후보, 고른 시간, 바꾼 횟수, 채운 순서 */
 const lg=DNA.seatLog[i]||{seat:se.k,swaps:0,order:DNA.seatLog.filter(Boolean).length+1};if(prev&&n)lg.swaps++;if(n&&c){Object.assign(lg,{name:n,pid:c.pid,reg:c.reg,tier:c.tier,age:c.age,g:c.g,ms:Math.round(performance.now()-(DNA.seatT0||0)),shown:dnaSeatCands(i).map(x=>x.pid)})}else if(!n){lg.name=null}DNA.seatLog[i]=lg;try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}dSheetClose();dnaPaint()},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="dna-"]');if(!b)return;const a=b.dataset.act;
 if(a==='dna-go'){e.preventDefault();dnaOpen();return}
 if(!document.getElementById('dna'))return;e.preventDefault();const s=DNA.steps[DNA.i];
 if(a==='dna-retry'){DNA.p=null;dnaClose();dnaOpen();return}
 if(a==='dna-close'||a==='dna-guest'){track('onb_step',{m:{s:a==='dna-guest'?'guest':'close'}});dnaClose();if(typeof hashGo==='function')hashGo('#cast');return}
 if(a==='dna-ai'){track('onb_step',{m:{s:'ai'}});dnaClose();try{AG.fromDna=true;AG.st=0}catch(x){}hashGo('#agent');return}
 if(a==='dna-out'){const h=b.getAttribute('href');track('onb_step',{m:{s:'rec'}});dnaClose();if(h)hashGo(h);return}
 if(a==='dna-skip'){DNA.i++;dnaPaint();return}
 if(a==='dna-jump'){dnaJump(b.dataset.k);return}
 if(a==='dna-next'){dnaNext(0);return}
 if(!s)return;const n=b.dataset.n;
 if(a==='dna-role'||a==='dna-vs'||a==='dna-chok'){if(DNA.busy)return;DNA.busy=true;DNA.pick[(a==='dna-role'?'r':a==='dna-vs'?'v':'c')+(s.i!=null?s.i:'')]=n;b.classList.add('on');b.parentElement.classList.add('picked');try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}setTimeout(()=>{DNA.busy=false},450);dnaNext(420);return}
 if(a==='dna-ck'){if(DNA.busy)return;if(DNA.ckHi!==n){if(!DNA.bt||DNA.bt.k!=='c')dnaBhStart('c');else DNA.bt.flip++;DNA.ckHi=n;try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}dnaPaint();return}DNA.busy=true;DNA.pick.c=n;dnaBhEnd('c',{n:2});const box=b.parentElement;box.classList.add('done');b.insertAdjacentHTML('beforeend','<span class="cast2">PICK!</span>');const q=b.querySelector('.ask2');if(q)q.remove();setTimeout(()=>{DNA.busy=false;DNA.ckHi=null},900);dnaNext(900);return}
 if(a==='dna-seat'){const i=+b.dataset.i,cur=DNA.seatN[i],L=dnaSeatCands(i);DNA.seat=i;DNA.seatT0=performance.now();const se=(DNA.d.seats||[])[i]||{};
  dSheet(`${se.t||'이 자리'}${cur?', 다른 배우로':''}`,`${se.s?`<p class="dn-shs">${esc(se.s)}</p>`:''}<div class="dn-shg">${L.map(m=>`<button class="dn-card${m.name===cur?' on':''}" data-act="dna-tpick" data-n="${esc(m.name)}"><span class="dn-ph" style="background-image:url('${esc(dnaPh(m.name))}')"></span><b>${esc(dnS(m.name))}</b></button>`).join('')}</div>${cur?'<button class="lk dn-unseat" data-act="dna-tpick" data-n="">자리 비우기</button>':''}`);track('onb_step',{m:{s:'seat'+i}});return}
 if(a==='dna-team'){if(b.getAttribute('aria-disabled')==='true'){toast('다섯 자리가 다 찼어요. 자리의 배우를 누르면 비워져요');return}const i=DNA.team.indexOf(n);if(i>=0)DNA.team.splice(i,1);else DNA.team.push(n);dnaPaint();return}
 if(a==='dna-teamgo'){if(DNA.seatN.filter(Boolean).length<DNA_TEAM)return;dnaNext(0);return}
 if(a==='dna-fit'){/* 12/22 David: 고른 뒤에도 네 답이 모두 보이고 바꿔 누를 수 있음. 저장은 차례로 보내 마지막 답이 남게. onb_fit은 첫 답, 바꾼 답은 onb_fit_ch */
  const f=b.dataset.k,ch=!!DNA.fit;if(b.classList.contains('on'))return;DNA.fit=f;track(ch?'onb_fit_ch':'onb_fit',{m:{a:f,code:DNA.res&&DNA.res.code}});DNA.fitQ=(DNA.fitQ||Promise.resolve()).then(()=>rpc('dna_fit',{p_sid:SID,p_fit:f})).catch(()=>{});
  b.parentElement.querySelectorAll('.b').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});b.parentElement.classList.add('done');
  /* 12/13 David: 답을 받으면 AI가 분석을 다시 점검하는 단계를 보여 준 뒤 문장, 읽고 눌러야 다음 단계 */
  const w=document.getElementById('dnFitA');if(!w)return;const L=['답을 분석에 반영하는 중','고른 배역과 배우 결을 다시 맞춰 보는 중','다음 판 추천을 고치는 중'];let k=0;clearInterval(DNA.fitI);clearTimeout(DNA.fitT);w.innerHTML=`<div class="dn-chk"><i class="dn-orb2"></i><span id="dnChk">${L[0]}</span></div>`;
  const tm=DNA.fitI=setInterval(()=>{k++;const e=document.getElementById('dnChk');if(e&&k<L.length)e.textContent=L[k]},800);
  DNA.fitT=setTimeout(()=>{clearInterval(tm);const F=DNA_FIT[DNA.fit]||['',''];w.innerHTML=`<div class="dn-say2"><b>${esc(F[0])}</b><p>${esc(F[1])}</p><button class="b buy big dn-fnx" data-act="dna-next">이 분석, 어떻게 이어 갈지 보기 ›</button></div>`;try{w.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(x){}},ch?700:2500);return}
});
/* 로그인 전 첫 화면: 주 버튼을 DNA 분석으로. 로그인과 AI 연결은 초대 코드 입구와 분석 끝에서만 묻고 여기서는 묻지 않음(12/13 David) */
(function(){if(typeof onbHero!=='function')return;const f=onbHero;onbHero=function(ov){const r=f.apply(this,arguments);try{const m=ov.querySelector('#ohMain');if(m){m.textContent='3분 캐스팅 DNA 분석 시작';m.dataset.act='dna-go';/* 12/13 David: 로그인은 초대 코드 입구에서 이미 물었으므로 여기서는 다시 묻지 않음 */ov.querySelectorAll('.oh-login,.oh-ag,.oh-acc').forEach(x=>x.remove())}const g=ov.querySelector('.oh-guest');if(g)g.textContent='분석 없이 둘러보기';onbHeroFit&&onbHeroFit();dnaLoad().catch(()=>{})}catch(e){}return r}})();
/* 카카오 로그인: Supabase에서 카카오 공급자가 켜져 있을 때만 구글 버튼 옆에 나타남(꺼져 있으면 버튼이 없어 오류 화면으로 가지 않음) */
const KKO={on:null};
function kkoCheck(){if(KKO.on!==null)return Promise.resolve(KKO.on);return fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:ANON}}).then(r=>r.json()).then(j=>{KKO.on=!!(j&&j.external&&j.external.kakao);return KKO.on}).catch(()=>{KKO.on=false;return false})}
function kkoAdd(){if(!KKO.on)return;document.querySelectorAll('[data-act="google"]:not([data-nokko])').forEach(g=>{if(g.nextElementSibling&&g.nextElementSibling.dataset.act==='kakao')return;if(g.parentElement&&g.parentElement.querySelector(':scope>[data-act="kakao"]'))return;/* 12/16 로그인 창에 카카오 버튼이 두 개 붙던 것 */const big=g.classList.contains('big');g.insertAdjacentHTML('afterend',`<button class="lg kko${big?' big':''}" data-act="kakao"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4C6.5 4 2 7.4 2 11.6c0 2.7 1.8 5 4.6 6.4l-.9 3.4c-.1.3.3.6.6.4l4-2.6c.6.1 1.1.1 1.7.1 5.5 0 10-3.4 10-7.7S17.5 4 12 4z"/></svg>${g.closest('.oh-acc')?'카카오로 로그인':g.textContent.includes('계속')?'카카오로 계속하기':g.textContent.includes('기록')?'카카오로 기록 지키기':'카카오로 시작하기'}</button>`)})}
kkoCheck().then(on=>{if(!on)return;kkoAdd();let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;kkoAdd()},150)}).observe(document.body,{childList:true,subtree:true})});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="kakao"]');if(!b)return;e.preventDefault();track('login_kakao',{});
 const {error}=await sb.auth.signInWithOAuth({provider:'kakao',options:{redirectTo:location.origin+location.pathname}});if(error)toast(errMsg(error))});
(function(){const st=document.createElement('style');st.textContent=`
html.dn-on,html.dn-on body{overflow:hidden}
#dna{position:fixed;inset:0;z-index:9500;background:#0A0A0A;color:#F4F1E8;overflow-y:auto;-webkit-overflow-scrolling:touch}
#dna .dn-in{max-width:var(--appw,480px);margin:0 auto;min-height:100%;padding:14px 16px 28px;box-sizing:border-box;display:flex;flex-direction:column}
#dna .dn-top{display:flex;align-items:center;gap:12px;margin-bottom:14px}
#dna .dn-bar{flex:1;display:flex;gap:4px}#dna .dn-bar i{flex:1;height:4px;border-radius:4px;background:rgba(255,255,255,.14)}#dna .dn-bar i.on{background:var(--cta,#FF7A1A)}#dna .dn-bar i.now{background:rgba(255,122,26,.45)}
#dna .dn-skip{background:none;border:0;color:rgba(244,241,232,.6);font:inherit;font-size:13px;padding:8px 4px;cursor:pointer}
#dna .dn-q small,#dna .dn-k{display:block;color:rgba(244,241,232,.6);font-size:13px;margin-bottom:6px}
#dna .dn-q h2{margin:0 0 6px;font-size:22px;line-height:1.3}#dna .dn-q p{margin:0 0 12px;color:rgba(244,241,232,.72);font-size:14px;line-height:1.45}
#dna .dn-grid{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:8px}#dna .dn-grid.g3{grid-template-columns:repeat(3,minmax(0,1fr))}
#dna .dn-card{position:relative;display:flex;flex-direction:column;gap:6px;background:none;border:0;padding:0;color:inherit;font:inherit;text-align:left;cursor:pointer}
#dna .dn-card .dn-ph{display:block;width:100%;aspect-ratio:3/4;border-radius:14px;background:#1a1a1a center 22%/cover no-repeat;box-shadow:0 0 0 2px transparent;transition:box-shadow .2s,transform .2s,filter .3s}
#dna .dn-card b{font-size:14px;line-height:1.25}
#dna .dn-card.on .dn-ph{box-shadow:0 0 0 3px var(--cta,#FF7A1A),0 0 24px rgba(255,122,26,.3);transform:scale(1.02)}
#dna .picked .dn-card:not(.on) .dn-ph{filter:grayscale(1) brightness(.55)}
#dna .dn-card[aria-disabled="true"]{opacity:.38}
#dna .dn-mk .dn-card b{font-size:12px}#dna .dn-cost{position:absolute;top:6px;right:6px;background:rgba(10,10,10,.78);color:#E6C77A;border-radius:10px;padding:2px 7px;font-size:12px;font-weight:700}#dna .dn-cost.gem{color:#FF4F7B}
#dna .dn-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-top:8px}#dna .dn-vs em{font-family:Anton,sans-serif;font-style:normal;font-size:30px;color:#F4F1E8;opacity:.8}
#dna .dn-go{margin-top:16px;width:100%}
#dna .dn-lg{width:200px;height:200px}#dna .dn-lg svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 10px 30px rgba(255,122,26,.25))}
#dna .dn-lg text{font-family:Anton,sans-serif;fill:#0A0A0B}#dna .dn-lg .t1{font-size:40px;letter-spacing:1px}#dna .dn-lg .t2{font-size:36px}#dna .dn-lg .q{font-size:36px;fill:#FF4F7B}
#dna .dn-lg.done svg{animation:dnLgPop .6s cubic-bezier(.2,1.6,.4,1) both}@keyframes dnLgPop{40%{transform:scale(1.12)}100%{transform:scale(1)}}
#dna .dn-calc small{min-height:20px;max-width:300px;line-height:1.5}#dna .dn-calc small.in{animation:dnAnIn .35s both}
#dna .dn-cbar{width:220px;height:4px;border-radius:2px;background:#262626;overflow:hidden;margin-top:6px}#dna .dn-cbar i{display:block;height:100%;width:0;background:var(--cta,#FF7A1A);transition:width .35s ease-out}
#dna .dn-load,#dna .dn-calc{min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px}
#dna .dn-load b{font-size:17px}#dna .dn-load .b{width:min(280px,80vw)}#dna .dn-load .lk{padding:10px 14px;background:none;border:0;color:rgba(244,241,232,.66);font:inherit;font-size:14px;cursor:pointer}
#dna .dn-load i{width:36px;height:36px;border-radius:50%;border:3px solid rgba(255,122,26,.2);border-top-color:#FF7A1A;animation:dnSpin .8s linear infinite}
#dna .dn-orb{width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#FF7A1A,rgba(255,122,26,.15) 70%);animation:dnPulse 1.4s ease-in-out infinite}
#dna .dn-calc b{font-size:17px}#dna .dn-calc small{color:rgba(244,241,232,.6)}
@keyframes dnSpin{to{transform:rotate(360deg)}}@keyframes dnPulse{50%{transform:scale(1.1);opacity:.75}}
#dna .dn-rep h2{margin:2px 0 6px;font-size:26px;line-height:1.25}#dna .dn-rep h2 em{font-style:normal;color:#F4F1E8;border-bottom:3px solid #FF7A1A}
#dna .dn-like{margin:0 0 12px;color:rgba(244,241,232,.75);font-size:14px}
#dna .dn-pk{display:flex;gap:8px;margin:6px 0 14px}#dna .dn-pk .dn-ph{width:64px;aspect-ratio:3/4;border-radius:10px;background:#1a1a1a center 22%/cover no-repeat}
#dna .dn-lines{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
#dna .dn-lines li{position:relative;background:#141414;border-radius:14px;padding:12px 56px 12px 14px;display:flex;flex-direction:column;gap:4px}
#dna .dn-lines b{font-size:15px;line-height:1.35}#dna .dn-lines small{color:rgba(244,241,232,.6);font-size:12px;line-height:1.4}
#dna .dn-cf{position:absolute;right:12px;top:14px;display:flex;gap:3px}#dna .dn-cf i{width:6px;height:14px;border-radius:3px;background:rgba(244,241,232,.15)}
#dna .dn-cf.c1 i:nth-child(1),#dna .dn-cf.c2 i:nth-child(-n+2),#dna .dn-cf.c3 i{background:#F4F1E8}
#dna .dn-rep h3{margin:18px 0 8px;font-size:14px;color:rgba(244,241,232,.7)}
#dna .dn-recs{display:flex;flex-direction:column;gap:8px}#dna .dn-rec{display:flex;flex-direction:column;gap:2px;background:#141414;border-radius:12px;padding:11px 14px;color:inherit;text-decoration:none}#dna .dn-rec small{color:rgba(244,241,232,.55);font-size:12px}#dna .dn-rec b{font-size:14px}
#dna .dn-fit{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}#dna .dn-fit .b{min-height:52px;font-size:16px}#dna .dn-fit .b.on{background:#FF7A1A;color:#0A0A0A}
#dna .dn-say{margin:16px 0 0;background:#141414;border-radius:16px;padding:14px 16px;font-size:15px;line-height:1.5}
#dna .dn-note{margin:12px 0 0;text-align:center;color:rgba(244,241,232,.55);font-size:12px}
#dna .dn-o{color:rgba(244,241,232,.55)!important;font-size:13px!important;margin-bottom:6px!important}
#dna .dn-ways{display:flex;flex-direction:column;gap:10px;margin-top:6px}
#dna .dn-way{display:grid;grid-template-columns:40px 1fr 14px;gap:12px;align-items:center;width:100%;text-align:left;background:#141414;border:1px solid rgba(244,241,232,.12);border-radius:16px;padding:14px;color:#F4F1E8;font:inherit;cursor:pointer;transition:border-color .2s,transform .15s}
#dna .dn-way:active{transform:scale(.99)}#dna .dn-way:hover{border-color:rgba(255,122,26,.55)}
#dna .dn-way .dn-ic{width:40px;height:40px;border-radius:12px;background:rgba(255,122,26,.1);display:flex;align-items:center;justify-content:center}
#dna .dn-way[data-act="kakao"] .dn-ic{background:#FEE500}#dna .dn-way[data-act="kakao"] .dn-ic svg{stroke:#191919}
#dna .dn-way svg{width:22px;height:22px;fill:none;stroke:#FF7A1A;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#dna .dn-wt{display:flex;flex-direction:column;gap:3px;min-width:0}#dna .dn-wt b{font-size:16px}#dna .dn-wt small{color:rgba(244,241,232,.7);font-size:13px;line-height:1.4}
#dna .dn-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}#dna .dn-chips i{font-style:normal;font-size:11px;padding:3px 8px;border-radius:20px;background:rgba(244,241,232,.08);color:rgba(244,241,232,.8)}
#dna .dn-ar{color:rgba(244,241,232,.4);font-size:22px}
.oh-acc{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}.oh-acc small{color:rgba(244,241,232,.65);font-size:12px}.oh-acc .lg{padding:8px 14px;font-size:13px;min-height:40px}
.lg.kko{background:#FEE500;color:#191919;border:0;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:700}.lg.kko svg{width:18px;height:18px;fill:#191919}
@media (prefers-reduced-motion: reduce){#dna .dn-orb,#dna .dn-load i{animation:none}}
`;document.head.appendChild(st)})();

/* 12/13 밤 David 승인(318): 기기의 분석 결과를 새 계정 취향으로. 서버 스위치 dna_taste가 꺼져 있으면 아무것도 안 하고 다음에 다시 시도. 판 표 20개 이상 계정은 서버가 건드리지 않음 */
function dnaTasteImport(uid){try{const k='dc_dnat_'+uid;if(localStorage.getItem(k))return;rpc('dna_taste_import',{}).then(r=>{if(r&&!r.off)localStorage.setItem(k,'1')}).catch(()=>{})}catch(e){}}
/* 12/13 David: 첫 분석부터 한 사람으로 이어 보기. 로그인(구글, 카카오, AI 회원, 손님 계정)하면 이 기기의 방문 번호(dcSid)에 쌓인 기록과 DNA 분석을 그 계정에 이음(sid_claim). 기기마다 계정당 한 번 */
(function(){const claim=s=>{try{const u=s&&s.user;if(!u||typeof SID==='undefined'||!SID)return;const k='dc_sidc_'+u.id;if(localStorage.getItem(k)){dnaTasteImport(u.id);return}const via=(u.app_metadata&&u.app_metadata.provider)||(u.is_anonymous?'anon':'');rpc('sid_claim',{p_sid:SID,p_via:via}).then(r=>{if(r)localStorage.setItem(k,'1');dnaTasteImport(u.id)}).catch(()=>{})}catch(e){}};
 const go=()=>{if(typeof sb==='undefined'||!sb.auth){setTimeout(go,300);return}sb.auth.getSession().then(r=>claim(r&&r.data&&r.data.session)).catch(()=>{});sb.auth.onAuthStateChange((e,s)=>{if(e==='SIGNED_IN'||e==='USER_UPDATED')claim(s)})};setTimeout(go,800)})();
/* 12/13 David: 기기 정보와 대략 지역(시간대, 언어). IP, 기기 고유번호, 정밀 위치는 쓰지 않음. 서버 스위치 device_meta가 켜져 있을 때만 저장(개인정보처리방침 2027-01-14안 시행 뒤). 하루 한 번 */
(function(){try{const k='dc_devm_'+new Date().toISOString().slice(0,10);if(localStorage.getItem(k))return;
 const ua=navigator.userAgent||'',tz=(Intl.DateTimeFormat().resolvedOptions().timeZone)||'',w=Math.max(screen.width||0,screen.height||0),
  os=/iPhone|iPad|iPod/.test(ua)?'ios':/Android/.test(ua)?'android':/Mac OS X/.test(ua)?'mac':/Windows/.test(ua)?'windows':/Linux/.test(ua)?'linux':'other',
  osv=(ua.match(/OS (\d+)[_.]\d/)||ua.match(/Android (\d+)/)||[])[1]||null,
  br=/CriOS|Chrome\//.test(ua)&&!/Edg/.test(ua)?'chrome':/Edg/.test(ua)?'edge':/Firefox|FxiOS/.test(ua)?'firefox':/Safari/.test(ua)?'safari':/KAKAOTALK/.test(ua)?'kakao':'other',
  TZC={'Asia/Seoul':'KR','Asia/Tokyo':'JP','Asia/Shanghai':'CN','Asia/Hong_Kong':'HK','Asia/Taipei':'TW','Asia/Singapore':'SG','Asia/Bangkok':'TH','Asia/Jakarta':'ID','Asia/Manila':'PH','Asia/Ho_Chi_Minh':'VN','Europe/London':'GB','Europe/Paris':'FR','Europe/Berlin':'DE','Australia/Sydney':'AU'},
  cc=TZC[tz]||(tz.startsWith('America/')?'AM':tz.startsWith('Europe/')?'EU':null),
  meta={dev:/iPad|Tablet/.test(ua)?'tablet':/Mobi|iPhone|Android/.test(ua)?'phone':'desktop',os,osv,br,app:!!window.Capacitor||/CastverseApp/.test(ua),scr:w<500?'s':w<1000?'m':'l',lang:(navigator.language||'').slice(0,5),tz,cc,pwa:matchMedia('(display-mode: standalone)').matches};
 const go=()=>{if(typeof rpc!=='function'||typeof SID==='undefined'||!SID){setTimeout(go,500);return}rpc('device_meta_put',{p_sid:SID,p_meta:meta}).then(()=>{try{localStorage.setItem(k,'1')}catch(e){}}).catch(()=>{})};setTimeout(go,4000)}catch(e){}})();

/* ================= 12/13 David: DNA 분석 질문도 실제 화면 그대로(실전 모드) =================
   배역 3문항은 캐스팅 탭 배역 카드(덱), VS 3문항은 VS 한판 화면 그 자체로 진행. 같은 카드, 같은 연출, 같은 결과 화면(체험 투표 결과, 득표)을 미리 익히게.
   분석 화면은 숨기고 위에 진행 줄(#dnHud)만. 표는 실제 화면과 같은 규칙(게스트는 기기 체험 표, VS는 vs_log). 촉과 드림팀, 리포트는 분석 화면에서 */
const DNP={phase:null,deck:null,nd:null,nr:null,dp:null,vc:null,keep:null};
function dnaHud(){let h=document.getElementById('dnHud');if(!DNP.phase){if(h)h.remove();document.body.classList.remove('dna-play');return}
 document.body.classList.add('dna-play');const n=DNA.steps.filter(s=>!['calc','report','fit','peek'].includes(s.k)).length,c=Math.min(DNA.i,n);
 if(!h){h=document.createElement('div');h.id='dnHud';document.body.appendChild(h)}
 const away=dnaAway();h.classList.toggle('away',away);
 h.innerHTML=away?`<button class="dn-ret" data-act="dna-ret">‹ 분석 질문으로 돌아가기</button><span class="dn-n">${c+1} / ${n}</span>`:`${DNA.i>0?`<button class="dn-back" data-act="dna-jump" data-k="${DNA.i-1}" aria-label="이전 질문">‹ 이전</button>`:'<b>캐스팅 DNA 분석</b>'}${dnaSegs(n,c)}<button data-act="dna-pskip">건너뛰기</button>`}
/* 분석 중 배우 페이지 등 다른 화면을 보고 있는지(배역은 #cast 덱, VS는 #vs) */
function dnaAway(){if(!DNP.phase)return false;const h=location.hash||'';return DNP.phase==='role'?!(h===''||h==='#'||/^#cast/.test(h)):!/^#vs/.test(h)}
function dnaReturn(){if(DNP.phase==='role'){hashGo('#cast');setTimeout(()=>{try{dnaRoleShow()}catch(e){}},80)}else if(DNP.phase==='vs'){hashGo('#vs');setTimeout(()=>{try{if(!DUEL)newDuel(false).then(()=>renderDuel());else renderDuel()}catch(e){}},80)}setTimeout(dnaHud,150)}
window.addEventListener('hashchange',()=>{if(DNP.phase)setTimeout(dnaHud,60)});setInterval(()=>{if(DNP.phase){const h=document.getElementById('dnHud');if(h&&h.classList.contains('away')!==dnaAway())dnaHud()}},700);
function dnaPlayEnd(){if(DNP.nd){newDuel=DNP.nd;DNP.nd=null}if(DNP.phase==='role'){DECK=[];DI=0;DR=0;try{loadDeck()}catch(e){}}DNP.phase=null;dnaHud();const ov=document.getElementById('dna');if(ov)ov.hidden=false;document.documentElement.classList.add('dn-on')}
function dnaPlayGo(){const s=DNA.steps[DNA.i],ov=document.getElementById('dna');if(!s||!ov)return false;
 if(s.k==='role'){if(DNP.phase!=='role')dnaRolePlay();else dnaRoleShow();return true}
 if(s.k==='vs'){if(DNP.phase==='role')dnaPlayEnd();if(DNP.phase!=='vs')dnaVsPlay();return true}
 if(DNP.phase)dnaPlayEnd();return false}
function dnaHide(){const ov=document.getElementById('dna');if(ov)ov.hidden=true;document.documentElement.classList.remove('dn-on')}
/* ---- 배역: 덱에 DNA 배역만 올림 ---- */
async function dnaRolePlay(){DNP.phase='role';dnaHide();dnaHud();const d=DNA.d;
 if(!DNP.deck){const L=await Promise.all(d.roles.map(r=>rpc('vote_deck',{lim:1,want:r.tid}).then(x=>(x||[]).find(t=>t.id===r.tid)).catch(()=>null)));
  DNP.deck=L.map((t,i)=>{if(!t)return null;const rr=(t.roles||[]).filter(x=>+x.id===+d.roles[i].rid);return rr.length?Object.assign({},t,{roles:rr.map(x=>Object.assign({},x,{mine:null})),_dna:i}):null}).filter(Boolean);
  try{await loadNames(DNP.deck.flatMap(t=>t.roles.flatMap(r=>[...(r.orig?[r.orig]:[]),...r.cands.map(c=>c.name)])))}catch(e){}}
 if(!DNP.deck.length){/* 덱을 못 받으면 분석 화면 카드로 */DNP.phase=null;dnaHud();const ov=document.getElementById('dna');if(ov)ov.hidden=false;DNA.noplay=true;dnaPaint();return}
 dnaRoleShow()}
function dnaRoleShow(){const s=DNA.steps[DNA.i];let k=DNP.deck.findIndex(t=>t._dna===s.i);if(k<0){DNA.i++;dnaPaint();return}dnaBhStart('r'+s.i);
 DECK=DNP.deck;DI=k;DR=0;HC.sel=0;HC.voted=false;HC.confirm=false;dnaHud();if(typeof curView==='function'&&curView()==='deck'&&DECKV)renderDeck();else hashGo('#cast');setTimeout(()=>{try{if(DECKV)renderDeck()}catch(e){}},60)}
(function(){const f=deckPick;deckPick=async function(rid,cid){if(DNP.phase==='role'){const s=DNA.steps[DNA.i],t=curTopic(),r=curRole();if(s&&s.k==='role'&&t&&t._dna===s.i&&r&&+r.id===+rid){const c=(r.cands||[]).find(x=>+x.id===+cid),dr=DNA.d.roles[s.i];if(c){DNA.pick['r'+s.i]=c.name;dnaBhEnd('r'+s.i,{n:hcCands(r).length});if(!dr.cands.some(x=>x.name===c.name))dr.cands.push({name:c.name,id:c.id,ft:null,st:0,pop:0})}}}return f.apply(this,arguments)}})();
(function(){const f=nextRole;nextRole=function(){if(DNP.phase==='role'){const s=DNA.steps[DNA.i];if(s&&s.k==='role'&&DNA.pick['r'+s.i]){DNA.i++;const p=document.getElementById('dkPeek');if(p)p.remove();dnaPaint();return}}return f.apply(this,arguments)}})();
/* 체험 투표 결과 시트에서 로그인 권유 줄은 분석 중에는 감춤(분석 끝에서 저장 방법을 고름) */
new MutationObserver(()=>{if(DNP.phase!=='role')return;const p=document.getElementById('dkPeek');if(!p||p.dataset.dna)return;p.dataset.dna=1;p.querySelectorAll('[data-act="peek-save"],[data-act="peek-share"],.peek-dots').forEach(x=>x.remove());const b=p.querySelector('[data-act="peek-x"]');if(b){const s=DNA.steps[DNA.i+1];b.outerHTML=`<div class="dn-auto dn-an" role="status" aria-live="polite"><div class="dn-an-h"><span class="dn-an-dot"></span><b id="dnAnT">이 선택을 분석하는 중</b><em id="dnAnP">0%</em></div><i><u id="dnAnB"></u></i><span id="dnAnW"></span></div>`;const i0=DNA.i;dnaAnalyze(s&&s.k==='role'?'role':'vs',()=>{if(DNP.phase==='role'&&DNA.i===i0&&document.getElementById('dkPeek')){const x=document.getElementById('dkPeek');if(x)x.remove();nextRole()}})}}).observe(document.body,{childList:true});
/* ---- VS: VS 한판 화면에 DNA 대결만 ---- */
function dnaVsFx(i){const r=DNA.d.vs[i],[a,b]=r.cands;return {vsf:true,a:{name:a.name,candidate_id:a.id},b:{name:b.name,candidate_id:b.id},n:0,ch:r.ch,pk:`role:${r.rid}:${a.id}:${b.id}`,pm:null,cat:r.cat,rid:r.rid,tid:r.tid,orig:r.orig,title:r.title,res:null,hi:null,hi2:null,busy:false,_at:0,stay:false,t0:performance.now(),_dna:i}}
async function dnaVsPlay(){DNP.phase='vs';dnaHide();dnaHud();DNP.nd=newDuel;
 newDuel=async function(){const s=DNA.steps[DNA.i];if(DNP.phase==='vs'&&s&&s.k==='vs'){const r=DNA.d.vs[s.i];try{await duelImgs(r.cands.map(c=>c.name))}catch(e){}DUEL=dnaVsFx(s.i);dnaBhStart('v'+s.i);return}
  /* VS 문항이 끝나면 분석 화면으로 돌아감 */const nd=DNP.nd;dnaPlayEnd();DUEL=null;setTimeout(()=>{dnaPaint();try{nd(false)}catch(e){}},0)};
 DUEL=null;await newDuel(false);if(typeof VSF_INK!=='undefined')VSF_INK='';hashGo('#vs');setTimeout(()=>{try{renderDuel()}catch(e){}},60)}
(function(){const f=vsfCast;vsfCast=function(d,k){const dna=DNP.phase==='vs'&&d&&d._dna!=null;if(dna){DNA.pick['v'+d._dna]=(k==='a'?d.a:d.b).name;dnaBhEnd('v'+d._dna,{n:2});DNA.i++;dnaHud()}const r=f.apply(this,arguments);
 /* 12/13 David: VS도 배역 문항과 같은 분석 연출로. 자동 다음 판 타이머 대신 분석이 끝나면 다음 질문 */
 if(dna){clearTimeout(d.auto);d.auto=-1;const nx=DNA.steps[DNA.i];dnaVsAn(nx&&nx.k==='vs'?'vs':'end',()=>{dnaVsAnOff();if(DUEL===d&&d.res&&DNP.phase==='vs'){DUEL=null;newDuel(false).then(()=>{try{renderDuel()}catch(e){}})}})}return r}})();
function dnaVsAnOff(){const x=document.getElementById('dnVsAn');if(x)x.remove()}
function dnaVsAn(nx,done){dnaVsAnOff();const w=document.createElement('div');w.id='dnVsAn';w.innerHTML=`<div class="dn-auto dn-an" role="status" aria-live="polite"><div class="dn-an-h"><span class="dn-an-dot"></span><b id="dnAnT">이 선택을 분석하는 중</b><em id="dnAnP">0%</em></div><i><u id="dnAnB"></u></i><span id="dnAnW"></span></div>`;document.body.appendChild(w);dnaAnalyze('vs',done)}
setInterval(()=>{if(DNP.phase!=='vs'||!/^#vs/.test(location.hash||''))dnaVsAnOff()},500);
document.addEventListener('click',e=>{if(DNP.phase!=='vs')return;const b=e.target.closest('#duel [data-act="vsfBad"],#duel [data-act="vsfSkip"]');if(!b||!DUEL||DUEL._dna==null||DUEL.res)return;DNA.i++;dnaHud()},true);
/* ---- 진행 중에는 다른 탭으로 새지 않게 ---- */
document.addEventListener('click',e=>{if(!DNP.phase)return;const jb=e.target.closest('#dnHud [data-act="dna-jump"]');if(jb){e.preventDefault();e.stopPropagation();dnaJump(jb.dataset.k);return}if(e.target.closest('#dnHud [data-act="dna-ret"]')){e.preventDefault();e.stopPropagation();dnaReturn();return}if(e.target.closest('[data-act="dna-pskip"]')){e.preventDefault();e.stopPropagation();const k=DNA.steps[DNA.i]&&DNA.steps[DNA.i].k;while(DNA.steps[DNA.i]&&DNA.steps[DNA.i].k===k)DNA.i++;if(DNP.phase==='vs'){const nd=DNP.nd;dnaPlayEnd();DUEL=null;try{nd(false)}catch(x){}}dnaPaint();return}
 const out=e.target.closest('[data-act="dk-nexttopic"],[data-act="hc-add"],[data-act="dk-goto"],#tdRow .td,#tabbar a,#tabbar button,#iaSeg a,#iaSeg button,.vsf-hd a,.vsf-hd button,[data-act="vsfAct"],[data-act="vsfTopic"],[data-act="vsshare"],.hc-rail,.hc-quote,#tdRow a');
 if(out){e.preventDefault();e.stopPropagation();toast('분석을 마치면 자유롭게 둘러볼 수 있어요')}},true);
(function(){const f=dnaPaint;dnaPaint=function(){if(!DNA.noplay&&dnaPlayGo())return;if(DNP.phase)dnaPlayEnd();return f.apply(this,arguments)}})();
(function(){const st=document.createElement('style');st.textContent=`
#dnHud{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);z-index:9400;width:min(calc(var(--appw,480px) - 24px),calc(100vw - 24px));box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:14px;background:rgba(10,10,11,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(244,241,232,.12);color:#F4F1E8;font-size:12px}
#dna .dn-top{display:flex;align-items:center;gap:8px}#dna .dn-top .dn-bar{flex:1}
.dn-seg{display:flex;gap:4px;align-items:center}
.dn-seg button{flex:1;height:18px;padding:0;border:0;background:none;display:flex;align-items:center;cursor:default}
.dn-seg button.can{cursor:pointer}
.dn-seg button i{display:block;width:100%;height:3px;border-radius:2px;background:rgba(244,241,232,.18);transition:height .18s,background .18s}
.dn-seg button.on i{background:var(--cta,#FF7A1A)}.dn-seg button.now i{background:rgba(255,122,26,.55)}
.dn-seg:hover button i,.dn-seg:focus-within button i,.dn-seg:active button i{height:8px}
.dn-seg button.can:hover i{background:#F4F1E8}
.dn-back{flex:none;background:none;border:1px solid rgba(244,241,232,.25);color:#F4F1E8;border-radius:10px;height:30px;padding:0 10px;font:600 12px inherit;cursor:pointer}
#dnHud .dn-back{border-color:rgba(244,241,232,.3);color:#F4F1E8!important}
#dna .dn-seg button i,#dnHud .dn-seg button i{flex:none;width:100%;height:4px}#dna .dn-seg button.on i,#dnHud .dn-seg button.on i{background:var(--cta,#FF7A1A)}#dna .dn-seg button.now i,#dnHud .dn-seg button.now i{background:rgba(255,122,26,.5)}
#dna .dn-seg:hover button i,#dna .dn-seg:active button i,#dnHud .dn-seg:hover button i,#dnHud .dn-seg:active button i{height:9px}#dna .dn-seg button.can:hover i,#dnHud .dn-seg button.can:hover i{background:#F4F1E8}
#dnHud .dn-seg button{padding:0!important}
#dnHud.away{background:rgba(10,10,11,.96);border:1px solid var(--cta,#FF7A1A)}
#dnHud .dn-ret{flex:1;text-align:left;color:var(--cta,#FF7A1A)!important;font-weight:800!important;font-size:14px!important}
#dnHud .dn-n{font-size:12px;color:rgba(244,241,232,.6)}
#dnHud b{white-space:nowrap;font-size:12px}#dnHud .dn-bar{flex:1;display:flex;gap:4px}#dnHud .dn-bar i{flex:1;height:3px;border-radius:2px;background:rgba(244,241,232,.18)}#dnHud .dn-bar i.on{background:var(--cta,#FF7A1A)}#dnHud .dn-bar i.now{background:rgba(255,122,26,.55)}
#dnHud button{background:none;border:0;color:rgba(244,241,232,.65);font:inherit;font-size:12px;cursor:pointer;padding:4px 2px;white-space:nowrap}
body.dna-play #iaSeg{visibility:hidden}
#dnVsAn{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 100px);z-index:9300;width:min(calc(var(--appw,480px) - 24px),calc(100vw - 24px));box-sizing:border-box;padding:14px 16px 12px;border-radius:18px;background:#141414;border:1px solid rgba(244,241,232,.12);box-shadow:0 -10px 30px rgba(0,0,0,.5);animation:dnAnUp .3s both}
#dnVsAn .dn-auto{margin-top:0}@keyframes dnAnUp{from{opacity:0;transform:translate(-50%,16px)}}
.dn-an{text-align:left!important}.dn-an-h{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;color:#F4F1E8}.dn-an-h b{flex:1;font-weight:700}.dn-an-h em{font-style:normal;font-family:Anton,sans-serif;font-size:15px;color:#F4F1E8;min-width:40px;text-align:right}
.dn-an-dot{width:8px;height:8px;border-radius:50%;background:var(--cta,#FF7A1A);box-shadow:0 0 8px rgba(255,122,26,.8);animation:dnAnBlink .8s ease-in-out infinite alternate}@keyframes dnAnBlink{to{opacity:.25}}
.dn-an i::after{display:none}.dn-an i u{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,rgba(255,122,26,.6),var(--cta,#FF7A1A));border-radius:2px}
.dn-an i u::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent);animation:dnAnSh 1s linear infinite}@keyframes dnAnSh{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.dn-an>span{display:block;min-height:18px;font-size:12.5px;color:rgba(244,241,232,.62);opacity:0}.dn-an>span.in{animation:dnAnIn .35s both}@keyframes dnAnIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.dn-an.ok .dn-an-dot{animation:none;opacity:1}.dn-an.ok .dn-an-h b{color:#F4F1E8}
.dn-auto{margin-top:14px;cursor:pointer;text-align:center;font-size:13px;color:rgba(244,241,232,.7)}.dn-auto i{display:block;height:4px;border-radius:2px;background:#2a2a2a;overflow:hidden;margin-bottom:8px;position:relative}.dn-auto i::after{content:"";position:absolute;inset:0;background:var(--cta,#FF7A1A);transform-origin:left;animation:dnAuto 3s linear both}@keyframes dnAuto{from{transform:scaleX(0)}to{transform:scaleX(1)}}
/* 리포트 스토리 4장(B안) */
#dna .dnb-report{padding:0!important;max-width:none}
#dna .dns{position:relative;min-height:100dvh;min-height:100vh;cursor:pointer;-webkit-tap-highlight-color:transparent}
#dna .dns-c{display:none;flex-direction:column;box-sizing:border-box;min-height:100vh;padding:calc(env(safe-area-inset-top,0px) + 18px) 22px calc(env(safe-area-inset-bottom,0px) + 26px);max-width:480px;margin:0 auto}
#dna .dns-c.on{display:flex;animation:ohIn .45s both}
#dna .dns-bar{display:flex;gap:4px}#dna .dns-bar i{flex:1;height:3px;border-radius:2px;background:#333}#dna .dns-bar i.on{background:#F4F1E8}
#dna .dns-k{margin-top:22px;font-size:13px;color:rgba(244,241,232,.6)}
#dna .dns-lead{margin:7vh 0 0;font-size:20px;line-height:1.5}
#dna .dns-ltr{margin-top:24px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#dna .dns-ltr span{font-family:Anton,sans-serif;font-size:76px;line-height:1;text-align:center;border-radius:12px;padding:8px 0;background:#1E1E1E;color:#F4F1E8;animation:dnsPop .5s var(--d) both}
#dna .dns-ltr span.hi{background:#F4F1E8;color:#0A0A0B}
@keyframes dnsPop{from{opacity:0;transform:translateY(18px) scale(.9)}to{opacity:1;transform:none}}
.dnc-wrap{margin-top:14px;perspective:1400px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.dnc{position:relative;aspect-ratio:1.75/1;min-height:190px;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.3,.7,.2,1);font-family:inherit}
.dnc-wrap.bk .dnc{transform:rotateY(180deg)}
.dnc-f,.dnc-b{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:6px;padding:7% 7.5% 6.5%;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden}
.dnc-f{background:#F6F4EF;color:#111;box-shadow:0 1px 0 rgba(0,0,0,.05),0 18px 34px rgba(0,0,0,.5)}
.dnc-b{background:#0E0E0F;color:#F4F1E8;transform:rotateY(180deg);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06),0 18px 34px rgba(0,0,0,.5)}
.dnc-hd{display:flex;align-items:center;justify-content:space-between}
.dnc-mk{width:26px;height:26px}.dnc-mk text{font-family:Anton,sans-serif;font-size:17px;fill:#0A0A0B}
.dnc-wm{font-family:Anton,sans-serif;font-weight:400;font-size:11px;letter-spacing:.32em}
.dnc-lb{font-size:9.5px;font-weight:700;letter-spacing:.28em;color:#FF7A1A}
.dnc-id{flex:1;display:flex;align-items:center;gap:14px;min-height:0;padding:6px 0 8px;overflow:hidden}
.dnc-pic{flex:none;height:100%;max-height:66px;width:auto;aspect-ratio:3/4;border-radius:3px;overflow:hidden;background:#E6E3DC;display:flex;align-items:center;justify-content:center}
.dnc-pic .uav{width:100%;height:100%;border-radius:0!important;filter:grayscale(1) contrast(1.05)}
.dnc-pic.ph{border:0;background:#EAE7E0;color:#B4B0A6;cursor:pointer;padding:0;height:auto}.dnc-pic.ph button{border:0;background:none;color:inherit;cursor:pointer;padding:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center}.dnc-pic.ph{outline:1px dashed #C9C4B8;outline-offset:-1px}
.dnc-pic svg{width:46%;fill:none;stroke:currentColor;stroke-width:1.4}
.dnc-who{min-width:0}
.dnc-nm{display:block;font-size:24px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
.dnc-ttl{margin:7px 0 0;font-size:12.5px;font-weight:700}
.dnc-en{margin:2px 0 0;font-size:9.5px;letter-spacing:.04em;color:#6C6A64}
.dnc-ct{border-top:1px solid #111;padding-top:8px;display:flex;flex-direction:column;gap:3px;font-size:10.5px}
.dnc-ct p{margin:0;display:flex;align-items:baseline;gap:10px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dnc-ct i{font-style:normal;font-weight:700;font-size:9px;width:10px;color:#6C6A64}
.dnc-ph{border:0;border-bottom:1px dashed #A9A498;background:none;color:#A9A498;font:inherit;padding:0 14px 0 0;cursor:default}button.dnc-ph{cursor:pointer}
.dnc-ph.nm{font-size:22px;font-weight:800;letter-spacing:-.02em}
.dnc-ph.url{padding:0 8px 0 0}
.dnc-code{margin-top:auto;display:flex;gap:14px}.dnc-code span{display:flex;flex-direction:column;gap:3px}
.dnc-code b{font-family:Anton,sans-serif;font-weight:400;font-size:40px;line-height:.95}.dnc-code small{font-size:9.5px;color:rgba(244,241,232,.6)}
.dnc-ty{margin:12px 0 0;font-size:12.5px;font-weight:700}
.dnc-dl{margin:10px 0 0;display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:10.5px}.dnc-dl dt{color:rgba(244,241,232,.5);letter-spacing:.08em;font-size:9px;text-transform:uppercase;padding-top:1px}.dnc-dl dd{margin:0}
.dnc.smp .dnc-f::after{content:'미리보기';position:absolute;right:7.5%;top:7%;margin-top:34px;font-size:9px;font-weight:700;letter-spacing:.1em;color:#A9A498}
.dnc.g .dnc-f{background:#DAD8D2;color:#6D6B66;box-shadow:0 8px 16px rgba(0,0,0,.35)}.dnc.g .dnc-b{background:#2A2A2B}.dnc.g .dnc-lb{color:#8A8882}
.dnc-nm.g{color:#9C9990;font-family:Anton,sans-serif;font-weight:400;letter-spacing:.06em}
.dnc-pic.g{background:#C9C6BF;color:#F0EEE9;font-family:Anton,sans-serif;font-size:26px}
.dnc.g .dnc-ct{border-color:#A9A69F}.dnc.g .dnc-code b{color:#BDBBB5}
.dnc-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#141414;border-radius:12px;padding:4px}
.dnc-tabs button{height:40px;border:0;border-radius:9px;background:none;color:rgba(244,241,232,.6);font:600 13px inherit;cursor:pointer}
.dnc-tabs button.on{background:#F4F1E8;color:#0A0A0B}
.dnc-cap{margin:12px 2px 0;font-size:12.5px;color:rgba(244,241,232,.65);line-height:1.5}
.dn-wh{margin:22px 0 4px;font-size:14px;color:rgba(244,241,232,.75)}
@media (prefers-reduced-motion:reduce){.dnc{transition:none}}
/* 12/13 David 명함 고급화: 두꺼운 흰 코튼지(앞뒤 같은 종이), 둥근 모서리, 옆면 두께, 활판 눌림, 뒷면 금박. 살짝 기울인 3D */
.dnc{border-radius:14px;transform:rotateX(9deg) rotateY(-7deg)}.dnc-wrap.bk .dnc{transform:rotateX(9deg) rotateY(173deg)}
.dnc-f,.dnc-b{border-radius:14px}
.dnc.f .dnc-f,.dnc.f .dnc-b{background-color:#F3EFE6;color:#1A1A1A;box-shadow:0 1px 0 #E2DCCF,0 2px 0 #D8D1C2,0 3px 0 #CEC6B6,0 4px 0 #C4BBA9,0 5px 0 #BAB09D,0 22px 34px rgba(0,0,0,.55)}
.dnc.f .dnc-f::before,.dnc.f .dnc-b::before,.dnc.g .dnc-f::before,.dnc.g .dnc-b::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:.22;mix-blend-mode:multiply;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E")}
.dnc.f .dnc-f::after,.dnc.f .dnc-b::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(125deg,rgba(255,255,255,.3),rgba(255,255,255,0) 38%,rgba(0,0,0,0) 70%,rgba(0,0,0,.07))}
.dnc.f .dnc-f>*,.dnc.f .dnc-b>*{position:relative;z-index:1}
.dnc.f .dnc-nm,.dnc.f .dnc-ttl,.dnc.f .dnc-wm,.dnc.f .dnc-ty{text-shadow:0 1px 0 rgba(255,255,255,.75),0 -1px 0 rgba(0,0,0,.16)}
.dnc.f .dnc-b{background-image:none}.dnc.f .dnc-b .dnc-hd,.dnc.f .dnc-b .dnc-code{z-index:1}
.dnc.f .dnc-b{outline:1px solid #B08F45;outline-offset:-10px}
.dnc.f .dnc-lb{color:#6B685F}
.foil,.dnc.f .dnc-code b{background:linear-gradient(105deg,#8a6a2b 0%,#e9d28a 32%,#a7843c 52%,#f6e7b0 68%,#8a6a2b 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.dnc.f .dnc-code small,.dnc.f .dnc-dl dt{color:#7A766C}.dnc.f .dnc-dl dd{color:#1A1A1A}
.dnc.smp .dnc-f::after{content:'미리보기';background:none;inset:auto;right:7.5%;top:7%;margin-top:34px}
.dnc.g .dnc-f,.dnc.g .dnc-b{box-shadow:0 1px 0 #C9C6BF,0 2px 0 #BDBAB2,0 3px 0 #B1AEA6,0 16px 26px rgba(0,0,0,.45)}
/* AI 에이전트 명함: 회로 기판 */
.dnc.ag .dnc-f{background:#0D1411;color:#EAF0EA}.dnc.ag .dnc-b{background:#0A100D;color:#EAF0EA}
.dnc.ag .dnc-f,.dnc.ag .dnc-b{box-shadow:0 1px 0 #1F2A24,0 2px 0 #1A241F,0 3px 0 #151E1A,0 4px 0 #111915,0 22px 34px rgba(0,0,0,.6)}
.dnc.ag .dnc-f>*,.dnc.ag .dnc-b>*{position:relative;z-index:1}
.dnc-tr{position:absolute!important;inset:0;width:100%;height:100%;z-index:0!important;pointer-events:none}.dnc-tr path{fill:none;stroke:#C9A44C;stroke-opacity:.36;stroke-width:1.2}.dnc-tr circle{fill:#0D1411;stroke:#C9A44C;stroke-opacity:.6;stroke-width:1.2}
.dnc-on{display:flex;align-items:center;gap:6px;font:600 9px ui-monospace,Menlo,monospace;letter-spacing:.18em;color:#B9A8FF}.dnc-on i{width:6px;height:6px;border-radius:50%;background:#B9A8FF;box-shadow:0 0 8px #B9A8FF}
.dnc-chip{flex:none;position:relative;width:58px;height:62px;border-radius:5px;background:#1A1F1C;border:1px solid #3B4A41;box-shadow:inset 0 0 0 3px #121714,-5px 10px 0 -8px #C9A44C,5px 10px 0 -8px #C9A44C,-5px 22px 0 -8px #C9A44C,5px 22px 0 -8px #C9A44C,-5px 34px 0 -8px #C9A44C,5px 34px 0 -8px #C9A44C;display:flex;align-items:center;justify-content:center;color:#B9A8FF}
.dnc.ag .dnc-nm{color:#EAF0EA}.dnc.ag .dnc-ph.nm{color:#7E8A82;border-color:#3B4A41}.dnc.ag .dnc-en{color:#9AA79F}
.dnc-pw{margin-left:auto;align-self:flex-start;display:flex;flex-direction:column;align-items:flex-end;gap:2px}.dnc-pw small{font:600 7.5px ui-monospace,Menlo,monospace;letter-spacing:.14em;color:#9AA79F}.dnc-pw b{font-size:11px;padding:3px 7px;border:1px solid #3B4A41;border-radius:5px;background:#121A16}
.dnc.ag .dnc-ct{border-color:#2A3830}.dnc.ag .dnc-ct i{color:#C9A44C;width:16px}.dnc.ag .dnc-ct code{font:10px ui-monospace,Menlo,monospace;letter-spacing:.06em}
.dnc.ag .dnc-lb{color:#B9A8FF;font-family:ui-monospace,Menlo,monospace}.dnc.ag .dnc-code small{color:#9AA79F}.dnc.ag .dnc-dl dt{color:#9AA79F}
.dnc-bk{margin:8px 0 0;display:flex;align-items:center;gap:8px}.dnc-bk small{font:600 8px ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#9AA79F}.dnc-bk span{display:flex;gap:3px}.dnc-bk i{width:9px;height:9px;border-radius:2px;border:1px solid #3B4A41}.dnc-bk i.on{background:#C9A44C;border-color:#C9A44C}
.dnc.ag .dnc-dl{grid-template-columns:auto 1fr auto 1fr auto 1fr;margin-top:8px}
.dnc.ag.smp .dnc-f::after{display:none}.dnc-pw b{white-space:nowrap}
.dnc-tabs.n3{grid-template-columns:repeat(3,1fr)}.dnc-tabs.n3 button{font-size:12px}
.dnc-wal{position:relative;padding-top:4px}.dnc-peek{display:flex;align-items:center;justify-content:space-between;width:100%;height:40px;padding:0 14px;border:1px solid #2A3830;border-radius:12px;background:#0D1411;color:#EAF0EA;font:600 13px inherit;cursor:pointer}.dnc-wal.sw .dnc-peek{background:#F3EFE6;color:#1A1A1A;border-color:#D8D1C2}
.dnc-hint{margin:8px 2px 0;font-size:12px;color:rgba(244,241,232,.6)}
.me-dna{margin:14px 0}.me-dna .dnc-pic{border-radius:3px!important;height:auto!important;padding:0!important}.me-dna .dnc-up span{background:none!important;padding:0!important;border:0!important;font-size:13px!important}.me-dna .dnc-ct p,.me-dna .dnc-code span,.me-dna .dnc-dl dd{background:none!important;padding:0!important;border-radius:0!important}.me-dna h3{margin:0;font-size:14px;color:rgba(244,241,232,.75)}
#dna .dns-leg i{flex:none;width:10px!important;height:10px!important;padding:0!important;margin:0!important;box-sizing:border-box}
/* 12/13 David: 3장은 스크롤 없이 한 화면. 지도가 남는 높이를 차지하고 숫자 칸은 3열로 작게 */
#dna .dns-c.k2{height:100dvh;min-height:0;overflow:hidden;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 26px)}
#dna .dns-c.k2 .dns-h2{margin-top:4px;font-size:22px;line-height:1.2}
#dna .dns-c.k2 .dns-lead.s{margin:6px 0 2px;font-size:12.5px}
#dna .dns-c.k2 .dns-why{margin:4px 0 0;font-size:11px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#dna .dns-c.k2 .dns-map{flex:1 1 auto;min-height:150px;aspect-ratio:auto;max-height:none;margin-top:10px;border-radius:18px}
#dna .dns-c.k2 .dns-leg{margin-top:6px;font-size:11px;gap:4px 10px}#dna .dns-c.k2 .dns-leg em{flex-basis:auto;margin-left:auto}
#dna .dns-c.k2 .dns-two{margin-top:8px;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;flex:none}#dna .dns-c.k2 .dns-two>div{grid-column:span 2}#dna .dns-c.k2 .dns-two>div:nth-child(3n+1):nth-last-child(2),#dna .dns-c.k2 .dns-two>div:nth-child(3n+2):last-child{grid-column:span 3}#dna .dns-c.k2 .dns-two>div:nth-child(3n+1):last-child{grid-column:span 6}
#dna .dns-c.k2 .dns-two div{padding:8px 9px;border-radius:11px}
#dna .dns-c.k2 .dns-two b{font-size:21px;line-height:1.05}
#dna .dns-c.k2 .dns-two p{font-size:10px;line-height:1.3;margin-top:3px}
#dna .dns-c.k2 .dns-nav{padding-top:10px;flex:none}
#dna .dns-c.k2 .dns-map small{font-size:10px}
#dna .dn-fit.done~.dns-nav .dns-sk{display:none}#dna .dns-c.k2 .dns-map em.q{font-size:10.5px}
#dna .dns-poles{margin-top:10px;display:flex;flex-direction:column;gap:6px}
#dna .dns-pole{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}
#dna .dns-pole span{display:flex;align-items:center;gap:6px;height:34px;padding:0 10px;border-radius:10px;font-size:13px;color:rgba(244,241,232,.38);border:1px dashed rgba(244,241,232,.14)}
#dna .dns-pole span:last-child{justify-content:flex-end}
#dna .dns-pole span b{font-family:Anton,sans-serif;font-weight:400;font-size:18px}
#dna .dns-pole span.on{background:#F4F1E8;color:#0A0A0B;border:0;font-weight:700}
#dna .dns-pole span em{font-style:normal;font-size:12px;opacity:.7}
#dna .dns-pole span:first-child em{margin-left:auto}#dna .dns-pole span:last-child em{margin-right:auto}
#dna .dns-pole i{font-style:normal;font-size:11px;color:rgba(244,241,232,.5);min-width:44px;text-align:center}
#dna .dns-lab{margin-top:6px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;text-align:center;font-size:11px;color:rgba(244,241,232,.6)}
#dna .dns-h{margin:30px 0 0;font-family:'Black Han Sans',sans-serif;font-weight:400;font-size:42px;line-height:1.1}
#dna .dns-sub{margin:12px 0 0;font-size:15px;line-height:1.55;color:rgba(244,241,232,.8)}
#dna .dns-tap{margin-top:auto;text-align:center;font-size:12px;color:rgba(244,241,232,.45)}
#dna .dns-big{margin-top:5vh;display:flex;align-items:baseline;gap:10px}#dna .dns-big b{font-family:Anton,sans-serif;font-size:140px;line-height:.9}#dna .dns-big span{font-size:22px;font-weight:700}
#dna .dns-say{margin:16px 0 0;font-size:19px;line-height:1.55}
#dna .dns-ax{margin-top:28px;display:flex;flex-direction:column;gap:14px}
#dna .dns-ax div{display:grid;grid-template-columns:56px 1fr 30px;align-items:center;gap:10px;font-size:13px}
#dna .dns-ax i{position:relative;height:8px;border-radius:4px;background:#1E1E1E;overflow:hidden}#dna .dns-ax i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--w);border-radius:4px;background:rgba(244,241,232,.5);animation:dnsW .9s .2s both}
#dna .dns-ax .top i::after{background:#F4F1E8}#dna .dns-ax b{text-align:right}
@keyframes dnsW{from{width:0}}
#dna .dns-wit{margin:auto 0 0;font-size:15px;line-height:1.55;background:#141414;border-radius:14px;padding:14px}
#dna .dns-h2{margin:18px 0 0;font-family:'Black Han Sans',sans-serif;font-weight:400;font-size:28px;line-height:1.25}#dna .dns-h2.c{text-align:center;font-size:24px;margin-top:26px}
#dna .dns-map{position:relative;margin-top:22px;aspect-ratio:1/1;max-height:42vh;border-radius:22px;background:#141414;overflow:hidden}
#dna .dns-map .vx{position:absolute;left:50%;top:16px;bottom:16px;width:1px;background:rgba(244,241,232,.16)}#dna .dns-map .hx{position:absolute;top:50%;left:16px;right:16px;height:1px;background:rgba(244,241,232,.16)}
#dna .dns-map small{position:absolute;font-size:11px;color:rgba(244,241,232,.6);background:#141414;padding:0 6px}
#dna .dns-map small.t{top:8px;left:50%;transform:translateX(-50%)}#dna .dns-map small.bt{bottom:8px;left:50%;transform:translateX(-50%)}
#dna .dns-map small.l{left:4px;top:50%;transform:translateY(-50%);writing-mode:vertical-rl;padding:4px 0}#dna .dns-map small.r{right:4px;top:50%;transform:translateY(-50%);writing-mode:vertical-rl;padding:4px 0}
#dna .dns-map .q{position:absolute;font-style:normal;font-size:12px;color:rgba(244,241,232,.4)}#dna .dns-map .q.me{color:#F4F1E8;font-weight:700}
#dna .dns-map .OS{left:30px;top:30px}#dna .dns-map .NS{right:30px;top:30px}#dna .dns-map .OG{left:30px;bottom:30px}#dna .dns-map .NG{right:30px;bottom:30px}
#dna .dns-map .dot{position:absolute;z-index:3;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:var(--cta,#FF7A1A);box-shadow:0 0 12px 3px rgba(255,122,26,.55),0 0 0 8px rgba(255,122,26,.14);animation:dnsDot .8s .3s both,dnsGlow 2.2s 1.2s ease-in-out infinite}
@keyframes dnsGlow{0%,100%{box-shadow:0 0 12px 3px rgba(255,122,26,.55),0 0 0 8px rgba(255,122,26,.14);opacity:1}50%{box-shadow:0 0 22px 8px rgba(255,122,26,.35),0 0 0 14px rgba(255,122,26,.06);opacity:.72}}
#dna .dns-dist{position:absolute;inset:0;pointer-events:none}
#dna .dns-dist .dd{position:absolute;width:var(--s);height:var(--s);transform:translate(-50%,-50%);border-radius:50%;background:rgba(244,241,232,var(--o))}
#dna .dns-dist .dc{position:absolute;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side,rgba(244,241,232,.12),rgba(244,241,232,0));border:1px dashed rgba(244,241,232,.22)}
#dna .dns-dist .da{position:absolute;width:14px;height:14px;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #F4F1E8;background:#141414}
#dna .dns-leg{display:flex;flex-wrap:wrap;gap:6px 12px;margin:10px 0 0;font-size:12px;color:rgba(244,241,232,.7)}#dna .dns-leg span{display:flex;align-items:center;gap:5px}#dna .dns-leg i{display:inline-block;width:10px;height:10px;border-radius:50%}
#dna .dns-leg i.me{background:var(--cta,#FF7A1A);box-shadow:0 0 6px rgba(255,122,26,.7)}#dna .dns-leg i.av{border:2px solid #F4F1E8}#dna .dns-leg i.cl{border:1px dashed rgba(244,241,232,.5);background:rgba(244,241,232,.12)}#dna .dns-leg em{flex-basis:100%;font-style:normal;font-size:11px;color:rgba(244,241,232,.5)}
@keyframes dnsDot{from{left:50%;top:50%;opacity:0}}
#dna .dns-two{margin-top:16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#dna .dns-two div{background:#141414;border-radius:14px;padding:12px}#dna .dns-two b{font-family:Anton,sans-serif;font-size:32px}#dna .dns-two p{margin:2px 0 0;font-size:12px;line-height:1.4;color:rgba(244,241,232,.7)}
#dna .dns-card{margin-top:18px;border-radius:22px;background:#F4F1E8;color:#0A0A0B;padding:20px;display:flex;flex-direction:column;gap:8px}
#dna .dns-card .top{display:flex;justify-content:space-between;align-items:center}#dna .dns-card .top b{font-family:Anton,sans-serif;font-size:18px;letter-spacing:.04em}#dna .dns-card .top span{font-family:Anton,sans-serif;font-size:14px;background:#0A0A0B;color:#F4F1E8;border-radius:999px;padding:3px 10px}
#dna .dns-card h2{margin:6px 0 0;font-family:'Black Han Sans',sans-serif;font-weight:400;font-size:32px;line-height:1.12}#dna .dns-card p{margin:0;font-size:14px;line-height:1.5}#dna .dns-card small{font-size:11px;color:#555}
#dna .dns-c .dn-fit{margin-top:12px}
#dna .dns-nav{margin-top:auto;padding-top:18px;display:flex;justify-content:space-between;align-items:center;gap:10px}
#dna .dns-nx{flex:1;height:50px;border-radius:14px;border:0;background:var(--cta,#FF7A1A);color:#0A0A0B;font:700 15px inherit;cursor:pointer;animation:dnsNudge 2.4s 1.5s ease-in-out infinite}
#dna .dns-pv{height:50px;padding:0 14px;border-radius:14px;border:1px solid rgba(244,241,232,.22);background:none;color:#F4F1E8;font:600 14px inherit;cursor:pointer}
@keyframes dnsNudge{0%,80%,100%{transform:none}88%{transform:translateX(4px)}94%{transform:translateX(-2px)}}
#dna .dns-rep{margin-top:20px;display:flex;gap:14px;align-items:center;background:#141414;border-radius:18px;padding:12px}
#dna .dns-rep .ph{flex:none;width:96px;aspect-ratio:2/3;border-radius:12px;background:#222 center/cover}
#dna .dns-rep small{display:block;font-size:11px;color:rgba(244,241,232,.55)}#dna .dns-rep b{display:block;font-size:22px;margin-top:4px}#dna .dns-rep em{font-style:normal;font-size:14px;color:rgba(244,241,232,.75)}
#dna .dns-ev{margin-top:22px}#dna .dns-ev>small{font-size:12px;color:rgba(244,241,232,.6)}#dna .dns-ev>div{margin-top:8px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#dna .dns-ev span{display:flex;flex-direction:column;gap:3px}#dna .dns-ev .ph{display:block;aspect-ratio:3/4;border-radius:12px;background:#222 center 22%/cover}#dna .dns-ev b{font-size:13px}#dna .dns-ev em{font-style:normal;font-size:11px;color:rgba(244,241,232,.6)}
#dna .dns-wit{margin:18px 0 0}
#dna .dns-lead.s{font-size:14px;margin:0 0 6px;color:rgba(244,241,232,.65)}#dna .dns-why{margin:8px 0 12px;font-size:12px;line-height:1.5;color:rgba(244,241,232,.55)}#dna .dns-sub2{margin:8px 0 0;font-size:14px;color:rgba(244,241,232,.7)}
#dna .dn-chk{margin-top:16px;display:flex;align-items:center;gap:10px;font-size:14px;color:rgba(244,241,232,.8)}#dna .dn-orb2{width:18px;height:18px;border-radius:50%;border:2px solid rgba(255,122,26,.25);border-top-color:var(--cta,#FF7A1A);animation:dnSpin .8s linear infinite}@keyframes dnSpin{to{transform:rotate(360deg)}}
#dna .dn-fnx{width:100%;height:52px;border-radius:14px}
#dna .dn-say2{margin-top:16px;background:#141414;border-radius:16px;padding:16px;animation:ohIn .4s both}#dna .dn-say2 b{display:block;font-family:'Black Han Sans',sans-serif;font-weight:400;font-size:21px;line-height:1.3}#dna .dn-say2 p{margin:8px 0 14px;font-size:15px;line-height:1.6;color:rgba(244,241,232,.85)}
html.dn-on #dSheet{z-index:9600}#dSheet .dn-shg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#dSheet .dn-card{display:flex;flex-direction:column;gap:6px;background:none;border:0;padding:0;color:inherit;font:inherit;text-align:left;cursor:pointer}#dSheet .dn-card .dn-ph{display:block;width:100%;aspect-ratio:3/4;border-radius:12px;background:#1a1a1a center 22%/cover no-repeat}#dSheet .dn-card.on .dn-ph{box-shadow:0 0 0 3px var(--cta,#FF7A1A)}#dSheet .dn-card b{font-size:13px}#dSheet .dn-shs{margin:-4px 0 12px;font-size:13px;color:rgba(244,241,232,.65)}#dna .dn-star .dn-role{display:block;font-size:10px;color:rgba(244,241,232,.55);margin-top:1px}#dSheet .dn-unseat{display:block;margin:14px auto 0}
#dna .dn-star{position:relative;margin:10px auto 6px}
#dna .dn-mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-30%);text-align:center;pointer-events:none}#dna .dn-mid b{font-family:Anton,sans-serif;font-size:34px}#dna .dn-mid b small{font-size:16px;opacity:.6}#dna .dn-mid span{display:block;font-size:11px;color:rgba(244,241,232,.6)}
@media (prefers-reduced-motion:reduce){#dna .dns-c.on,#dna .dns-ltr span,#dna .dns-ax i::after,#dna .dns-map .dot{animation:none}}

#dna .dn-rep a:not([data-act]),#dna .dns a:not([data-act]){pointer-events:none;color:inherit;text-decoration:none;border:0;background:none}
#dna .dn-ck{position:relative;height:min(62vh,520px);margin-top:12px;border-radius:18px;overflow:hidden;background:#000}
#dna .dn-ck>button{position:absolute;inset:0;border:0;padding:0;background:none;cursor:pointer;color:#F4F1E8;transition:clip-path .6s cubic-bezier(.2,.8,.2,1),opacity .35s}
#dna .dn-ck .l{clip-path:polygon(0 0,58% 0,42% 100%,0 100%);animation:dnckL 1s cubic-bezier(.2,.8,.2,1)}#dna .dn-ck .r{clip-path:polygon(58% 0,100% 0,100% 100%,42% 100%);animation:dnckR 1s cubic-bezier(.2,.8,.2,1)}
#dna .dn-ck .ph{position:absolute;top:0;bottom:0;width:62%;background:#1a1a1a center 18%/cover no-repeat;filter:grayscale(1) brightness(.85)!important;transition:filter .5s}#dna .dn-ck .l .ph{left:0}#dna .dn-ck .r .ph{right:0}
#dna .dn-ck .nm{position:absolute;bottom:16px;font-size:20px;font-weight:800;text-shadow:0 2px 10px rgba(0,0,0,.7)}#dna .dn-ck .l .nm{left:16px}#dna .dn-ck .r .nm{right:16px}
#dna .dn-ck .vsb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-family:Anton,sans-serif;font-size:40px;color:#F4F1E8;text-shadow:0 2px 12px #000;pointer-events:none;transition:opacity .3s}
#dna .dn-ck.on .vsb{opacity:0}
#dna .dn-ck .l.hi{clip-path:polygon(0 0,82% 0,72% 100%,0 100%);z-index:2}#dna .dn-ck .r.hi{clip-path:polygon(28% 0,100% 0,100% 100%,18% 100%);z-index:2}
#dna .dn-ck .hi .ph{filter:none!important;width:100%}#dna .dn-ck .lo .ph{filter:grayscale(1) brightness(.45) blur(1px)!important}
#dna .dn-ck.done .hi{clip-path:polygon(0 0,100% 0,100% 100%,0 100%);}#dna .dn-ck.done{box-shadow:0 0 0 3px var(--cta,#FF7A1A)}#dna .dn-ck.done .lo{opacity:0}
#dna .dn-ck .ask2{position:absolute;top:14px;left:50%;transform:translateX(-50%);background:rgba(10,10,11,.78);border-radius:999px;padding:6px 12px;font-size:12px;white-space:nowrap}
#dna .dn-ck .cast2{position:absolute;top:22%;left:50%;transform:translateX(-50%) rotate(-6deg);background:var(--cta,#FF7A1A);color:#0A0A0A;font-family:Anton,sans-serif;font-size:34px;padding:2px 14px;animation:ohIn .35s both}
@keyframes dnckL{from{transform:translateX(-60%)}to{transform:none}}@keyframes dnckR{from{transform:translateX(60%)}to{transform:none}}
@media (prefers-reduced-motion:reduce){#dna .dn-ck>button,#dna .dn-ck .ph{transition:none;animation:none}}
`;document.head.appendChild(st)})();

/* 12/13: 새 버전 배포 뒤 이미 열려 있던 탭이 옛 코드로 도는 문제. 분석을 시작할 때와 화면으로 돌아올 때 새 버전이 있으면 다시 불러옴(분석 시작이면 다시 불러온 뒤 바로 시작) */
const APPV=(()=>{const e=document.querySelector('script[src*="assets/app/app."]');return e?(e.getAttribute('src').match(/app\.([a-z0-9]+)\.js/)||[])[1]:''})();
async function appLatest(){try{const t=await (await fetch('./?v='+Date.now(),{cache:'no-store'})).text();return (t.match(/assets\/app\/app\.([a-z0-9]+)\.js/)||[])[1]||''}catch(e){return ''}}
async function appStale(){if(!APPV)return false;const v=await appLatest();return !!v&&v!==APPV}
(function(){const f=dnaOpen;dnaOpen=async function(){if(!document.getElementById('dna')&&await appStale()){try{sessionStorage.setItem('dc_dna_go','1')}catch(e){}location.reload();return}return f.apply(this,arguments)}})();
try{if(sessionStorage.getItem('dc_dna_go')){sessionStorage.removeItem('dc_dna_go');setTimeout(()=>{try{dnaOpen()}catch(e){}},1200)}}catch(e){}
let APPCK=0;document.addEventListener('visibilitychange',async()=>{if(document.hidden||Date.now()-APPCK<120000)return;APPCK=Date.now();if(document.getElementById('dna')||document.querySelector('input:focus,textarea:focus'))return;if(await appStale())location.reload()});

/* AI 연결 안내에서 "이어 가는 방법 다시 고르기"로 분석 끝 화면에 돌아옴 */
function dnaWaysAgain(){try{AG.fromDna=false;AG.st=0}catch(e){}if(!DNA.steps||!DNA.steps.length){hashGo('#cast');return}let ov=document.getElementById('dna');if(!ov){ov=document.createElement('div');ov.id='dna';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','캐스팅 DNA 분석');document.body.appendChild(ov)}document.documentElement.classList.add('dn-on');DNA.i=Math.max(0,DNA.steps.findIndex(x=>x.k==='peek'));dnaPaint()}

/* 12/13 David: 고르는 방식도 분석에 넣음. 한 선택에 걸린 시간, 넘겨 본 후보 수, 확정 전에 마음을 바꾼 횟수.
   덱은 가운데 카드(HC.sel)가 바뀔 때마다, VS는 첫 탭 쪽이 바뀔 때마다, 촉은 고른 쪽이 바뀔 때마다, 드림팀은 자리 바꾸기(seatLog.swaps)로 셈 */
DNA.bh=DNA.bh||{};
function dnaBhStart(k){DNA.bt={k,t0:Date.now(),seen:new Set(),flip:0,last:null};dnaBhTick()}
function dnaBhTick(){const b=DNA.bt;if(!b)return;try{if(b.k[0]==='r'&&typeof HC!=='undefined'){if(b.last!=null&&HC.sel!==b.last)b.flip++;b.last=HC.sel;if(HC.sel>=0)b.seen.add(HC.sel)}
  if(b.k[0]==='v'){const h=document.querySelector('#duel .hi,#duel [class*="hi "]');const w=h?(h.className.match(/\b(a|b|l|r|left|right)\b/)||[''])[0]||h.className:null;if(w&&b.last!=null&&w!==b.last)b.flip++;if(w)b.last=w}}catch(e){}
 clearTimeout(DNA.btT);DNA.btT=setTimeout(dnaBhTick,200)}
function dnaBhEnd(k,x){const b=DNA.bt;if(!b||b.k!==k)return;clearTimeout(DNA.btT);const ms=Math.min(120000,Date.now()-b.t0);
 DNA.bh[k]=Object.assign({ms,flip:b.k[0]==='r'?0:b.flip},b.k[0]==='r'?{seen:Math.max(1,b.seen.size),n:x&&x.n||0,all:typeof LDK_ON!=='undefined'&&LDK_ON?1:0}:{});DNA.bt=null}
/* 탐색 깊이 -1(첫눈에 결정) ~ 1(끝까지 살펴봄). 시간(5초가 가운데, 20초면 끝), 넘겨 본 비율, 마음 바꾼 비율의 평균 */
function dnaExplore(){const B=DNA.bh||{},S=DNA.seatLog.filter(x=>x&&x.name),ms=[],sn=[];let flips=0,dec=0;
 Object.values(B).filter(b=>b&&typeof b==='object').forEach(b=>{if(b.ms)ms.push(b.ms);dec++;flips+=b.flip||0;if(b.n>1&&b.seen&&!b.all)sn.push((Math.min(b.seen,b.n)-1)/(b.n-1))});
 S.forEach(x=>{if(x.ms)ms.push(x.ms);dec++;flips+=x.swaps||0});
 if(!dec)return {e:0,n:0};const med=ms.length?ms.slice().sort((a,b)=>a-b)[Math.floor(ms.length/2)]:0,cl=v=>Math.max(-1,Math.min(1,v));
 const parts=[];if(med)parts.push(cl(Math.log2(med/5000)/2));if(sn.length)parts.push(cl((sn.reduce((a,v)=>a+v,0)/sn.length-.5)*2));const fr=flips/dec;parts.push(fr>0?cl(fr*3-.2):-.4);
 return {e:parts.reduce((a,v)=>a+v,0)/parts.length,n:dec,med,seen:sn.length?sn.reduce((a,v)=>a+v,0)/sn.length:null,flips,cands:Object.values(B).filter(b=>b.n>1&&!b.all).map(b=>[b.seen,b.n])}}
/* 4분면 x 고르는 방식: deep(끝까지 살펴봄), quick(첫눈에), 가운데는 DNA_QD 기본 */
const DNA_QS={OS:['검증된 조합도 끝까지 따져 보고 고르는 타입','흥행 공식을 한눈에 알아보는 타입'],NS:['스타의 낯선 얼굴을 오래 들여다보는 타입','스타에게 낯선 옷을 단번에 입히는 타입'],OG:['원작에 딱 맞는 새 얼굴을 끝까지 찾는 타입','원작 이미지를 한눈에 겹쳐 보는 타입'],NG:['오디션장 맨 뒷줄까지 보는 타입','첫눈에 원석을 알아보는 타입']};

/* 12/13 David: 숫자는 장이 열릴 때 0에서 올라가며 나타남(움직임 줄이기면 바로) */
function dnaCountUp(el){const red=matchMedia('(prefers-reduced-motion: reduce)').matches;el.querySelectorAll('[data-cu]').forEach(b=>{if(b.dataset.done)return;b.dataset.done=1;const to=+b.dataset.cu,u=b.dataset.u||'',f=+b.dataset.f||0,fmt=v=>(f?v.toFixed(f):Math.round(v))+u;if(red){b.textContent=fmt(to);return}
 const t0=performance.now(),D=900+Math.random()*300;const st=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);b.textContent=fmt(k<1?to*e:to);if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)})}
new MutationObserver(()=>{const c=document.querySelector('#dna .dns-c.on');if(c)dnaCountUp(c)}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['class'],childList:true});
/* 성향 지도 위 전체 분포: 칸별 점(건수만큼 진하게), 전체 평균, 평균에서 1 표준편차 범위. 분석이 적으면 범위를 넓게 잡아 대략의 자리만 */
let DNA_DIST=null;
async function dnaDistPaint(){const m=document.querySelector('#dna .dns-map');if(!m||m.dataset.dist)return;m.dataset.dist=1;try{if(!DNA_DIST)DNA_DIST=await rpc('dna_dist')}catch(e){return}const D=DNA_DIST;if(!D||!D.n)return;
 const px=v=>Math.max(8,Math.min(92,50-v*45)),mx=Math.max(...D.bins.map(b=>b[2]),1);let h='';
 D.bins.forEach(([x,y,c])=>{h+=`<i class="dd" style="left:${px(x)}%;top:${px(y)}%;--o:${(.12+.38*c/mx).toFixed(2)};--s:${Math.round(10+16*c/mx)}px"></i>`});
 const wide=D.n<30,sx=Math.max(wide?.35:.12,+D.sx||0),sy=Math.max(wide?.35:.12,+D.sy||0);
 h+=`<i class="dc" style="left:${px(D.ax)}%;top:${px(D.ay)}%;width:${(sx*90).toFixed(1)}%;height:${(sy*90).toFixed(1)}%"></i><i class="da" style="left:${px(D.ax)}%;top:${px(D.ay)}%"></i>`;
 m.insertAdjacentHTML('afterbegin',`<div class="dns-dist">${h}</div>`);const n=document.getElementById('dnDistN');if(n)n.textContent=wide?`분석 ${D.n}건, 쌓일수록 범위가 좁아져요`:`분석 ${D.n}건 기준`}
new MutationObserver(()=>{if(document.querySelector('#dna .dns-map:not([data-dist])'))dnaDistPaint()}).observe(document.documentElement,{subtree:true,childList:true});

/* 12/13 David 개편: 실제 영화사, 기획사 명함 문법(흰 종이 앞면 = 이름, 직함, 부서, 연락처 / 검정 뒷면 = 분석 결과, 큰 여백, 왼쪽 정렬 격자, 한 가지 강조색). 앞뒤가 자동으로 뒤집히고 누르면 직접 뒤집음.
   등급: full(계정: 사진, 이름, 이메일, 내 페이지 주소, 뒷면 전체 분석), sample(로그인 전 미리보기: full 격자에 빈칸), guest(회색 종이, 이름 대신 Guest, 연락처 없음, 뒷면은 유형만). 내부 데이터(고르는 속도 등)는 싣지 않음 */
const DNC_STY={'정공법 제작자':'정공법 캐스팅','흥행 실험가':'흥행 실험형 캐스팅','고증 장인':'원작 고증형 캐스팅','발굴 전문 감독':'신인 발굴형 캐스팅'};
function dncMark(){const N=72,R=46,d=Array.from({length:N},(_,i)=>{const t=i/N*Math.PI*2,r=R*(1+.07*Math.sin(12*t));return (i?'L':'M')+(50+Math.cos(t)*r).toFixed(1)+' '+(50+Math.sin(t)*r).toFixed(1)}).join('')+'Z';
 return `<svg class="dnc-mk" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" fill="#FF7A1A"/><text x="50" y="47" text-anchor="middle">CAST</text><text x="50" y="66" text-anchor="middle">VERSE</text></svg>`}
function dnaCardHTML(C,o){o=o||{};const P=typeof PROF!=='undefined'?PROF:null,U=typeof USER!=='undefined'?USER:null,tier=o.tier||(U?'full':'sample'),me=o.ctx==='me',lg=me&&!U?'google':'';
 const ph=(cls,t)=>lg?`<button class="dnc-ph ${cls}" data-act="${lg}" data-nokko>${t}</button>`:`<span class="dnc-ph ${cls}">${t}</span>`;
 const nick=tier==='full'&&P&&P.nickname?P.nickname:'',mail=tier==='full'&&U&&typeof cvRealMail==='function'?cvRealMail(U.email):'',av=tier==='full'&&P&&P.avatar&&typeof avHTML==='function'?avHTML(P.avatar,'uav'):'';
 const sty=DNC_STY[C.dir]||C.dir,g=tier==='guest';
 const name=g?'<b class="dnc-nm g">Guest</b>':nick?`<b class="dnc-nm">${esc(nick)}</b>`:ph('nm','이름');
 const photo=g?'<span class="dnc-pic g" aria-hidden="true">G</span>':av?`<span class="dnc-pic">${av}</span>`:tier==='full'?`<button class="dnc-pic ph" data-act="dnc-av" aria-label="명함 사진 넣기"><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></button>`:`<span class="dnc-pic ph">${lg?`<button data-act="${lg}" data-nokko aria-label="로그인하고 사진 넣기">`:''}<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>${lg?'</button>':''}</span>`;
 const url=nick?`castverse.app/u/${esc(nick)}`:'castverse.app/u/';
 const front=`<div class="dnc-f">
   <div class="dnc-hd">${g?'<b class="dnc-wm">CASTVERSE</b>':dncMark()}${g?'':'<b class="dnc-wm">CASTVERSE</b>'}</div>
   <div class="dnc-id">${photo}<div class="dnc-who">${name}<p class="dnc-ttl">캐스팅 디렉터</p><p class="dnc-en">Casting Director, Casting Department</p></div></div>
   <div class="dnc-ct">${g?'<p><i>W</i>castverse.app</p>':`<p><i>E</i>${mail?esc(mail):ph('mail','my@email.com')}</p><p><i>W</i>${nick?url:`castverse.app/u/${ph('url','내 이름')}`}</p>`}</div></div>`;
 const back=`<div class="dnc-b">
   <div class="dnc-hd"><b class="dnc-lb">CASTING DNA</b><b class="dnc-wm">CASTVERSE</b></div>
   <div class="dnc-code">${C.ax.map(a=>`<span><b>${esc(a[0])}</b><small>${esc(a[1])}</small></span>`).join('')}</div>
   <p class="dnc-ty">${esc(C.nm)} 배역에 끌리는 캐스팅 디렉터</p>
   ${g?'':`<dl class="dnc-dl"><dt>Style</dt><dd>${esc(sty)}</dd><dt>Specialty</dt><dd>${esc(C.spec)}</dd></dl>`}</div>`;
 return `<div class="dnc-wrap" data-act="dnc-flip"><div class="dnc ${g?'g':tier==='sample'?'f smp':'f'}" role="group" aria-label="캐스트버스 캐스팅 디렉터 명함, 누르면 뒷면">${front}${back}</div></div>`}
/* 앞뒤 자동 뒤집기: 화면에 보이는 명함마다 4초 앞, 3.5초 뒤. 누르면 바로 뒤집고 8초 쉼 */
setInterval(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden)return;const now=Date.now();document.querySelectorAll('.dnc-wrap').forEach(w=>{const r=w.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const t=+(w.dataset.t||0);if(!t){w.dataset.t=now;return}const back=w.classList.contains('bk'),hold=+(w.dataset.hold||0);if(now<hold)return;if(now-t>(back?3500:4000)){w.classList.toggle('bk');w.dataset.t=now}})},400);
document.addEventListener('click',e=>{const w=e.target.closest('[data-act="dnc-flip"]');if(!w||e.target.closest('button,a'))return;w.classList.toggle('bk');w.dataset.t=Date.now();w.dataset.hold=Date.now()+8000});
/* 쌍대 비교: 계정 명함과 게스트 명함만 바꿔 보기(완성도 숫자와 항목 목록은 없음) */
function dncBuild(C,t){t=t==='guest'||t==='agent'?t:'sample';const T=[['sample','계정 명함'],['guest','게스트 명함'],['agent','AI 에이전트 명함']];const cap={sample:'구글이나 카카오 계정으로 이어 가면 내 이름, 사진, 이메일이 새겨져요',guest:'게스트로 이어 가면 이 명함이 이 기기에 남아요',agent:'내 AI를 연결하면 게스트든 계정이든 이 명함이 한 장 더 생겨요'}[t];
 return `<div class="dnc-tabs n3" role="tablist">${T.map(([k,l])=>`<button role="tab" class="${t===k?'on':''}" data-act="dnc-tab" data-t="${k}">${l}</button>`).join('')}</div>${t==='agent'?dncAgentHTML(C,null):dnaCardHTML(C,{tier:t})}<p class="dnc-cap">${cap}</p>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="dnc-tab"]');if(!b)return;const w=b.closest('.dnc-build');if(!w)return;let o={};try{o=JSON.parse(localStorage.getItem('dc_dna')||'{}')}catch(x){}if(!o.card)return;w.innerHTML=dncBuild(o.card,b.dataset.t);track('onb_card_tab',{m:{t:b.dataset.t}})});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="dnc-av"]');if(!b)return;if(typeof avSheet==='function'){if(typeof hashGo==='function'&&!document.querySelector('.pg.user'))hashGo('#me');setTimeout(()=>{try{avSheet()}catch(x){}},300)}});
/* 12/13 David: AI 에이전트 명함(회로 기판 위 칩, 금색 배선, 에이전트 번호, 뒷면 팀 적중 블록). 회사 로고는 브랜드 지침 확인 전이라 이름 글자로 */
const DNC_PROV={claude:'Claude',gemini:'Gemini',muse:'Meta AI',dots:'Dots',chatgpt:'ChatGPT',grok:'Grok',other:'내 AI'};
function dncTraces(d){const G='#C9A44C',p=['M0 60H120L140 80H230','M0 250H90L110 230H200','M540 40H430L410 60H330','M540 270H460L440 250H360','M260 0V30L280 50','M300 316V280L320 260H360','M150 316V290L170 270','M480 0V24L500 44H540'].concat(d?['M0 120H60L80 140H160','M0 190H140L160 170H260','M540 130H470L450 150H380','M540 200H420L400 220H300']:[]),v=[[230,80],[200,230],[330,60],[360,250],[280,50],[360,260],[170,270],[500,44]].concat(d?[[160,140],[260,170],[380,150],[300,220]]:[]);
 return `<svg class="dnc-tr" viewBox="0 0 540 316" preserveAspectRatio="none" aria-hidden="true">${p.map(x=>`<path d="${x}"/>`).join('')}${v.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.2"/>`).join('')}</svg>`}
function dncAgentHTML(C,a){const P=typeof PROF!=='undefined'?PROF:null,nick=P&&P.nickname||'',smp=!a;
 const nm=a?`<b class="dnc-nm">${esc(a.name)}</b>`:'<span class="dnc-ph nm">AI 이름</span>',prov=a?(DNC_PROV[a.provider]||DNC_PROV.other):'내 AI',id=a?'CV-AG-'+String(a.id).padStart(6,'0'):'CV-AG-000000';
 const face=a&&typeof agAv==='function'?agAv(a.avatar,40):'<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M10 16h4"/></svg>';
 const hits=a&&a.score?Math.min(12,+a.score.team_hits||0):0,blk=Array.from({length:12},(_,i)=>`<i class="${i<hits?'on':''}"></i>`).join('');
 const front=`<div class="dnc-f">${dncTraces(0)}
   <div class="dnc-hd">${dncMark()}<span class="dnc-on"><i></i>ONLINE</span></div>
   <div class="dnc-id"><span class="dnc-chip" aria-hidden="true">${face}</span><div class="dnc-who">${nm}<p class="dnc-ttl">AI 캐스팅 에이전트</p><p class="dnc-en">AI Casting Agent, Casting Department</p></div><span class="dnc-pw"><small>POWERED BY</small><b>${esc(prov)}</b></span></div>
   <div class="dnc-ct"><p><i>ID</i><code>${id}</code></p><p><i>F</i>${nick?esc(nick)+' 님의 에이전트':'주인 닉네임'}</p></div></div>`;
 const back=`<div class="dnc-b">${dncTraces(1)}
   <div class="dnc-hd"><b class="dnc-lb">AGENT BRIEF</b><b class="dnc-wm foil">CASTVERSE</b></div>
   <div class="dnc-code">${C.ax.map(x=>`<span><b class="foil">${esc(x[0])}</b><small>${esc(x[1])}</small></span>`).join('')}</div>
   <p class="dnc-ty">${nick?esc(nick)+' 님의':'주인의'} 캐스팅 DNA로 찾고 추천해요</p>
   <p class="dnc-bk"><small>TEAM HITS</small><span>${blk}</span></p>
   <dl class="dnc-dl"><dt>Works for</dt><dd>${nick?esc(nick):'나'}</dd><dt>Model</dt><dd>${esc(prov)}</dd><dt>Duty</dt><dd>브리핑</dd></dl></div>`;
 return `<div class="dnc-wrap" data-act="dnc-flip"><div class="dnc ag${smp?' smp':''}" role="group" aria-label="캐스트버스 AI 에이전트 명함, 누르면 뒷면">${front}${back}</div></div>`}
/* 명함 지갑: 내 명함(개인 또는 게스트) 뒤에 AI 에이전트 명함이 겹쳐 꽂힘. 뒤에 보이는 띠를 누르면 서로 바뀜 */
function dncWallet(first,second,lbl){return `<div class="dnc-wal"><button class="dnc-peek" data-act="dnc-swap">${lbl}<span aria-hidden="true">›</span></button><div class="dnc-w0">${first}</div><div class="dnc-w1" hidden>${second}</div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="dnc-swap"]');if(!b)return;const w=b.closest('.dnc-wal'),x=w.querySelector('.dnc-w0'),y=w.querySelector('.dnc-w1');const sh=y.hidden;x.hidden=sh;y.hidden=!sh;w.classList.toggle('sw',sh);b.firstChild.textContent=sh?(w.dataset.l0||'내 명함 보기'):(w.dataset.l1||'AI 에이전트 명함 보기');track('me_card_swap',{})});
async function dnaWalletUp(o){const box=document.querySelector('#meDna');if(!box||box.dataset.wal||typeof agLoad!=='function'||!USER)return;box.dataset.wal='1';let L=[];try{L=(AG&&AG.list)||await agLoad()}catch(e){}L=(L||[]).filter(a=>a.provider!=='house');if(!L.length)return;const card=box.querySelector('.dnc-wrap');if(!card)return;
 const anon=typeof cvGuestAcct==='function'&&cvGuestAcct(),w=document.createElement('div');w.innerHTML=dncWallet(card.outerHTML,dncAgentHTML(o.card,L[0]),'AI 에이전트 명함 보기');const wal=w.firstElementChild;wal.dataset.l0=anon?'게스트 명함 보기':'내 명함 보기';wal.dataset.l1='AI 에이전트 명함 보기';card.replaceWith(wal);const h=box.querySelector('h3');if(h)h.textContent=anon?'내 명함: 게스트 + AI':'내 명함: 나 + 내 AI'}
/* 나 탭: 분석한 기기면 로그인한 사람은 완성 명함을 프로필 카드 아래에, 로그인 전 화면에서는 명함 완성 미리보기를 아이콘 줄 자리에 */
function dnaMeMount(){let o=null;try{o=JSON.parse(localStorage.getItem('dc_dna')||'null')}catch(e){}if(!o||!o.card)return;
 const pg=document.querySelector('.pg.user');if(pg&&!pg.querySelector('#meDna')){const after=pg.querySelector('#meNew')||pg.querySelector('.c2me')||pg.firstElementChild;if(!after)return;const w=document.createElement('section');w.id='meDna';w.className='me-dna';const anon=typeof cvGuestAcct==='function'&&cvGuestAcct();w.innerHTML=`<h3>내 캐스팅 DNA 명함</h3>${dnaCardHTML(o.card,{ctx:'me',tier:anon?'guest':'full'})}${anon?'<p class="dnc-hint">구글이나 카카오를 붙이면 지금까지의 기록과 AI가 그대로 내 계정이 되고, 이름과 사진이 새겨진 개인 명함으로 바뀌어요</p>':PROF&&!PROF.avatar?'<p class="dnc-hint">사진 칸을 누르면 명함 사진을 넣을 수 있어요</p>':''}`;after.insertAdjacentElement('afterend',w);dnaWalletUp(o);return}
 const lg=document.querySelector('.pg.melogin');if(lg&&!lg.querySelector('#meDna')){const ics=lg.querySelector('.ml-ics');const w=document.createElement('section');w.id='meDna';w.className='me-dna';w.innerHTML=`<h3>지금 내 명함</h3>${dnaCardHTML(o.card,{tier:'guest'})}${typeof dnaShBtn==='function'?dnaShBtn():''}<p class="dnc-hint">게스트 명함은 이 기기에 저장돼 있어요. 분석 결과는 그대로 남아요</p><div class="dnc-up"><span>계정으로 이어 가면 이 명함으로 바뀌어요</span></div>${dnaCardHTML(o.card,{tier:'sample',ctx:'me'})}`;if(ics)ics.replaceWith(w);else lg.appendChild(w);try{kkoAdd()}catch(e){}}}
new MutationObserver(()=>{if(document.querySelector('.pg.user:not(:has(#meDna)),.pg.melogin:not(:has(#meDna))'))dnaMeMount()}).observe(document.documentElement,{subtree:true,childList:true});

/* 12/13 David: 고른 뒤 기다리는 막대 대신 분석 연출. 막대는 단계마다 멈췄다 가고(서버와 주고받는 것처럼), 단계 문구와 위트 한 줄이 바뀌고, 끝나면 다음 질문으로 */
const DNA_AN={steps:['고른 배우의 출연작을 불러오는 중','연기 결 네 가지 축과 맞춰 보는 중','원작 배우와의 거리를 재는 중','지금까지 고른 것과 패턴을 비교하는 중'],
 wit:['방금 고른 배우, 데이터상으로도 꽤 납득이 가요','배우 필모를 한 편씩 넘겨 보는 중이에요. 생각보다 많네요','원작 팬들이 이 선택을 보면 고개를 끄덕일지 계산 중','이 정도 감이면 오디션장에 앉아도 되겠는데요','캐스팅 디렉터들도 이 단계에서 커피를 한 잔 더 마셔요','숫자를 굴려 보니 취향이 조금씩 선명해지고 있어요','방금 그 선택, 분석 모델이 메모해 뒀어요']};
function dnaAnalyze(kind,done){const red=matchMedia('(prefers-reduced-motion: reduce)').matches,R=(a,b)=>a+Math.random()*(b-a);
 const plan=[[R(14,24),R(250,420),R(350,650)],[R(38,52),R(300,500),R(500,900)],[R(63,74),R(200,380),R(250,550)],[R(86,94),R(300,450),R(450,800)],[100,R(200,300),R(250,400)]];
 const W=DNA_AN.wit.slice().sort(()=>Math.random()-.5);let k=0,cur=0,wi=0;const B=()=>document.getElementById('dnAnB'),P=()=>document.getElementById('dnAnP'),T=()=>document.getElementById('dnAnT'),Wt=()=>document.getElementById('dnAnW');
 const setW=()=>{const w=Wt();if(w){w.classList.remove('in');void w.offsetWidth;w.textContent=W[wi++%W.length];w.classList.add('in')}};setW();const wt=setInterval(setW,1500);
 const tween=(to,ms,cb)=>{const from=cur,t0=performance.now();const st=t=>{const x=Math.min(1,(t-t0)/ms),e=x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;cur=from+(to-from)*e;const b=B(),p=P();if(b)b.style.width=cur.toFixed(1)+'%';if(p)p.textContent=Math.round(cur)+'%';if(x<1)requestAnimationFrame(st);else cb()};requestAnimationFrame(st)};
 const fin=()=>{clearInterval(wt);const t=T();if(t)t.textContent='분석 반영 완료';const a=document.querySelector('.dn-an');if(a)a.classList.add('ok');setTimeout(done,red?200:450)};
 if(red){const t=T();if(t)t.textContent=DNA_AN.steps[0];setTimeout(()=>{cur=100;const b=B();if(b)b.style.width='100%';fin()},1600);return}
 const next=()=>{if(!document.getElementById('dnAnB')){clearInterval(wt);return}if(k>=plan.length){fin();return}const [to,ms,hold]=plan[k];const t=T();if(t&&k<DNA_AN.steps.length)t.textContent=DNA_AN.steps[k];
  tween(to,ms,()=>{k++;setTimeout(next,k>=plan.length?0:hold)})};setTimeout(next,250)}

/* 나 탭이 칸을 다시 놓은 뒤에도 명함은 "새로 온 것" 바로 아래(캐스팅 감독 탭 위) */
setInterval(()=>{const m=document.getElementById('meDna'),n=document.getElementById('meNew');if(m&&n&&m.parentNode===n.parentNode&&n.nextElementSibling!==m)n.after(m)},800);

/* 12/13 David: 분석 중 새로 고침해도 하던 곳에서 이어서(같은 탭 세션, 1시간 안). 끝까지 가서 닫으면 지움 */
function dnaSnap(){try{if(!DNA.steps||!DNA.steps.length||!DNA.d||!document.getElementById('dna')&&!DNP.phase)return;const k=(DNA.steps[DNA.i]||{}).k;if(k==='peek'&&DNA.fit){sessionStorage.removeItem('dc_dna_st');return}
 sessionStorage.setItem('dc_dna_st',JSON.stringify({at:Date.now(),d:DNA.d,steps:DNA.steps,i:DNA.i,maxI:DNA.maxI||DNA.i,pick:DNA.pick,team:DNA.team,seatN:DNA.seatN,seatLog:DNA.seatLog,bh:DNA.bh||{},fit:DNA.fit||null}))}catch(e){}}
setInterval(dnaSnap,1000);
(function(){const f=dnaClose;dnaClose=function(){try{sessionStorage.removeItem('dc_dna_st')}catch(e){}return f.apply(this,arguments)}})();
function dnaResume(){let o=null;try{o=JSON.parse(sessionStorage.getItem('dc_dna_st')||'null')}catch(e){}if(!o||!o.d||Date.now()-o.at>36e5)return false;
 if(document.getElementById('dna'))return true;try{typeof closeOnb==='function'&&closeOnb(false)}catch(e){}const g=document.getElementById('gate');if(g&&g.classList.contains('back')){g.remove();document.documentElement.classList.remove('gt-on')}
 Object.assign(DNA,{d:o.d,steps:o.steps,i:o.i,maxI:o.maxI,pick:o.pick||{},team:o.team||[],seatN:o.seatN||[null,null,null,null,null],seatLog:o.seatLog||[],bh:o.bh||{},fit:o.fit});
 const k=(DNA.steps[DNA.i]||{}).k;if(k==='report'||k==='peek'){const c=DNA.steps.findIndex(x=>x.k==='calc');if(k==='report'&&c>=0)DNA.i=c}
 const ov=document.createElement('div');ov.id='dna';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','캐스팅 DNA 분석');document.body.appendChild(ov);document.documentElement.classList.add('dn-on');track('onb_step',{m:{s:'resume'}});dnaPaint();return true}
try{if(sessionStorage.getItem('dc_dna_st')){const t0=Date.now();(function w(){if(typeof DECK!=='undefined'&&(DECK.length||Date.now()-t0>4000)){try{dnaResume()}catch(e){}}else setTimeout(w,300)})()}}catch(e){}
