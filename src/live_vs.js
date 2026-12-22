/* ================= VS 한판 개편: 상세 기록, 케미 대결, 원작 대 새 얼굴, VS 레이팅 ================= */
/* VS 한판은 공식 표와 별개. 고른 결과는 vs_log에 쌓이고(비로그인 포함), 매일 후보별 VS 레이팅으로 계산돼요 */
var VS_N=0,VSR={};
var VS_SKIP=(()=>{try{return JSON.parse(localStorage.getItem('vsSpecDone')||'[]')}catch(e){return[]}})();
function vsSaveSkip(){VS_SKIP=VS_SKIP.slice(-120);try{localStorage.setItem('vsSpecDone',JSON.stringify(VS_SKIP))}catch(e){}}

/* 기록 한 건: 이긴 쪽, 진 쪽, 고른 시간, 둘 다 별로, 비로그인 세션 */
function vsLog(k,o){return rpc('vs_log_add',{k,tid:o.tid||null,rid:o.rid||null,w:o.w||null,l:o.l||null,bad:!!o.bad,ms:o.ms!=null?Math.round(o.ms):null,s:SID||'',pk:o.pk,m:o.m||{}}).catch(()=>null)}

/* 세 판에 한 번꼴로 케미 대결이나 원작 대 새 얼굴을 섞어요. 첫 판과 작품에서 들어온 판은 배역 대결 */
async function vsTrySpecial(first){if(first)return false;VS_N++;if(VS_N%3!==0)return false;
 const order=(VS_N/3)%2?['chem','orig']:['orig','chem'];
 for(const k of order){const s=await rpc('vs_special',{k,prefer:SEL||null,skip:VS_SKIP}).catch(()=>null);
  if(s&&s.kind){const names=s.kind==='chem'?[s.a.m.name,s.a.f.name,s.b.m.name,s.b.f.name]:[s.orig,s.c.name];await duelImgs(names);
   DUEL={...s,flip:Math.random()<.5,res:null,t0:performance.now()};track&&track('vs_special',{t:s.tid,r:s.rid||null,m:{k:s.kind}});return true}}
 return false}

function vsFace(n){const u=IMG['p:'+n];const hi=u?String(u).replace(/\/t\/p\/(?:w\d+|h\d+)\//,'/t/p/h632/'):'';return `<span class="face">${hi?`<img src="${esc(hi)}" alt="" loading="lazy" decoding="async">`:esc((n||'?')[0])}</span>`}
function vsSides(){const d=DUEL;if(d.kind==='chem'){const A={key:'a',w:d.a.m.id+'-'+d.a.f.id,m:d.a.m,f:d.a.f},B={key:'b',w:d.b.m.id+'-'+d.b.f.id,m:d.b.m,f:d.b.f};return d.flip?[B,A]:[A,B]}
 const O={key:'orig',w:'orig',n:d.orig,lab:'원작 배우'},N={key:'new',w:'new',n:d.c.name,lab:'새 얼굴'};return d.flip?[N,O]:[O,N]}
function vsRenderSpecial(box){const d=DUEL,R=d.res,ver=verLabel(d.cat),[L,Rt]=vsSides();
 const where=`<a href="#${esc(d.tid)}">${esc(d.title)}${ver?' '+esc(ver):''}</a>`;
 const head=d.kind==='chem'
  ?`<div class="dq"><b>케미 대결: 어느 커플이 더 끌려요?</b><span>${where}, ${esc(jj(d.rm.ch,'과','와'))} ${esc(d.rf.ch)}</span></div>`
  :`<div class="dq"><b>원작 대 새 얼굴: ${esc(d.ch)} 역, 누가 더 어울려요?</b><span>${where}, 원작은 ${esc(d.orig)}</span></div>`;
 const res=s=>{if(!R)return '';if(R.bad)return '';const mine=R.pick===s.key,p=R.tot?Math.round((mine?R.same:R.tot-R.same)/R.tot*100):0;return `<span class="res num">${p}%${mine?'<small>내 선택</small>':''}</span>`};
 const side=(cls,s)=>d.kind==='chem'
  ?`<button class="${cls} vsx-c${R&&R.pick===s.key?' on':''}" data-act="vsPick" data-v="${s.key}"${R?' disabled':''}><span class="fc2">${vsFace(s.m.name)}${vsFace(s.f.name)}</span><b class="cn2"><span>${dispHTML(s.m.name)}</span><i>×</i><span>${dispHTML(s.f.name)}</span></b>${res(s)}</button>`
  :`<button class="${cls}${R&&R.pick===s.key?' on':''}" data-act="vsPick" data-v="${s.key}"${R?' disabled':''}><small class="vsx-lab">${s.lab}</small>${vsFace(s.n)}<b>${dispHTML(s.n)}</b>${res(s)}</button>`;
 const msg=R?(R.bad?'둘 다 별로라고 남겼어요. 후보를 바꿀 때 참고할게요':`캐스트버스에서 ${R.tot}명이 이 대결을 골랐어요. 1:1 대결은 내 취향 기록에 쌓이고, 공식 결과는 배역 투표로 정해져요`):(d.kind==='chem'?'두 사람 조합만 보고 골라 주세요. 커플 리포트에 반영돼요':'원작 그대로가 좋은지, 새 얼굴이 좋은지 골라 주세요');
 box.innerHTML=`<div class="duel vsx">${head}<div class="vs">${side('side-a',L)}<div class="vsmid">VS<small class="dround">${d.kind==='chem'?'케미':'원작'}</small></div>${side('side-b',Rt)}</div><div class="dft"><span>${msg}</span><span style="display:flex;gap:6px;align-items:center">${STREAK?`<span class="num">연속 ${STREAK}판</span>`:''}${R?'':'<button class="chip" data-act="vsBad">둘 다 별로</button>'}<button class="chip" data-act="vsNext">${R?'다음 대결':'건너뛰기'}</button></span></div></div>`}

async function vsNext(){if(DUEL&&DUEL.kind&&!DUEL.res){VS_SKIP.push(DUEL.pk);vsSaveSkip()}DUEL=null;await newDuel(false);renderDuel()}
async function vsPick(key,bad){const d=DUEL;if(!d||!d.kind||d.res)return;const ms=performance.now()-(d.t0||0);
 const [A,B]=vsSides(),me=bad?null:(A.key===key?A:B),other=bad?null:(me===A?B:A);
 const m={w:me?me.w:null,l:other?other.w:null,flip:d.flip};if(d.kind==='chem')Object.assign(m,{rm:d.rm.id,rf:d.rf.id});else Object.assign(m,{orig:d.orig,c:d.c.id});
 d.res={pick:key,bad:!!bad,same:0,tot:0};VS_SKIP.push(d.pk);vsSaveSkip();if(!bad)STREAK++;renderDuel();
 const r=await vsLog(d.kind,{tid:d.tid,rid:d.kind==='orig'?d.rid:null,w:d.kind==='orig'&&key==='new'?d.c.id:null,bad,ms,pk:d.pk,m});
 if(r&&DUEL===d){d.res.same=+r.same||0;d.res.tot=+r.tot||0;if(!bad&&!d.res.tot){d.res.same=1;d.res.tot=1}renderDuel()}
 track&&track('vs_pick',{t:d.tid,r:d.rid||null,ms,m:{k:d.kind,v:bad?'bad':key}});
 if(bad)setTimeout(()=>{if(DUEL===d)vsNext()},900)}

document.addEventListener('click',e=>{const b=e.target.closest('[data-act="vsPick"],[data-act="vsBad"],[data-act="vsNext"],[data-act="vsHere"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='vsPick')vsPick(b.dataset.v,false);else if(a==='vsBad')vsPick(null,true);else if(a==='vsNext')vsNext();
 else if(a==='vsHere'){VSF_PREF=(typeof SEL!=='undefined'&&SEL)||(D&&D.tid)||null;DUEL=null;try{track('vs_from_topic',{t:SEL})}catch(x){}hashGo('#vs')}});

/* ---- VS 레이팅: 작품 페이지 투표 탭에 득표 순위와 함께 ---- */
function vsTag(c){const v=VSR[c.candidate_id];return v?`, VS ${v.rk}위`:''}
async function vsLoadRatings(){const tid=SEL;if(!tid)return;const rows=await rpc('vs_ratings',{tid}).catch(()=>null);if(!rows||SEL!==tid)return;
 for(const r of rows)VSR[r.cand_id]={rk:r.rk,n:r.n,w:r.w,rid:r.role_id};if(D&&D.tid===tid){try{renderRoles()}catch(e){}}vsHereRender()}
function vsHereRender(){const box=$('#vsHere');if(!box||!D)return;const t=topic(),open=t&&isOpen(t);
 const sur=[];for(const r of (D.roles||[])){const cs=(D.cands[r.id]||[]).filter(c=>VSR[c.candidate_id]);if(cs.length<2)continue;
  if(open&&!D.myVote[r.id])continue;const v1=cs.find(c=>VSR[c.candidate_id].rk===1);if(!v1)continue;const all=D.cands[r.id]||[],rank=1+all.filter(x=>x.votes>v1.votes).length;if(rank>1)sur.push({r,c:v1,rank})}
 box.innerHTML=`<div class="vsh"><div><b>⚡ 1:1 대결</b><span>${sur.length?sur.slice(0,2).map(x=>`${esc(chS(x.r.ch))} 역 의외의 강자 <em>${dispHTML(x.c.name)}</em>: 득표 ${x.rank}위, VS 1위`).join('<br>'):'둘씩 붙여 봐야 보이는 내 취향 순위'}</span></div>${open?'<button class="b sm" data-act="vsHere">이 작품으로 1:1 대결</button>':''}</div>`}
const _vsLoadTopic=loadTopic;loadTopic=async function(){const r=await _vsLoadTopic.apply(this,arguments);vsHereRender();vsLoadRatings();return r};

/* ================= VS 한판 확정 디자인(11/24) =================
   두 얼굴을 사선으로 나눠 겹치고(눈 위치를 맞춘 정렬), 평소엔 흑백. 탭하면 고른 쪽이 중심선에서 상대 쪽으로 밀어내며
   나머지 반쪽 얼굴을 드러냄(상대는 가장자리에 흑백으로 남아 바꿔 탭 가능). 같은 쪽을 한 번 더 탭하면 확정.
   다음 대결은 vs_pair가 고름: 한 배역 연달아 2판(작품에서 들어오면 3판)까지, 정보가 필요한 조합 먼저, 수집 끝난 조합과 이미 고른 조합은 빼고 */
var VSF_ROLE=null,VSF_RUN=0,VSF_INK='',VSF_INT=0,VSF_EMPTY=false,VSF_FROMT=false,VSF_PREF=null;/* 12/6: "이 작품으로 1:1 대결"로 들어온 판 id. 그 판 대결을 먼저 내고 로테이션(커플, CF)은 건너뜀 */
/* 12/7 David: "다른 대결"로 건너뛴 배역은 6시간 동안 다시 내지 않음(건너뛰기는 기록이 남지 않아 촉 걸린 대결이 계속 되돌아오던 문제) */
function vsSkipGet(){try{const o=JSON.parse(localStorage.getItem('dc_vsskip')||'{}'),now=Date.now(),r={};for(const k in o)if(now-o[k]<216e5)r[k]=o[k];return r}catch(e){return {}}}
function vsSkipAdd(rid){if(!rid)return;try{const o=vsSkipGet();o[rid]=Date.now();localStorage.setItem('dc_vsskip',JSON.stringify(o))}catch(e){}}
function vsfAvoid(){const a=Object.keys(vsSkipGet()).map(Number).filter(Boolean);if(VSF_ROLE&&VSF_RUN>=(VSF_FROMT?3:2))a.push(VSF_ROLE);return [...new Set(a)]}
const _vsfNew=newDuel;const VS_NOPH=[];
newDuel=async function(first){if(duelLoading)return;duelLoading=true;try{
 if(!VSF_PREF&&await vsTrySpecial(first))return;
 const t=topic(),pf=VSF_PREF||((curView()==='topic'||curView()==='page')&&t?t.id:(VSF_FROMT&&DUEL&&DUEL.tid)||null);
 /* 12/11 David: 사진이 없는 배우는 VS 한판에 내지 않음(사진을 한 번 찾아보고 없으면 그 배역을 이 세션에서 빼고 다시 뽑음, 최대 5번) */
 let p=null;for(let k=0;k<5;k++){p=await rpc('vs_pair',{s:SID||'',prefer:pf,avoid:[...vsfAvoid(),...VS_NOPH]}).catch(()=>null);if(!p||!p.a||!p.b)break;await duelImgs([p.a.name,p.b.name]);if(hcImg(p.a.name)&&hcImg(p.b.name))break;VS_NOPH.push(p.rid);track&&track('vs_nophoto',{r:p.rid});p=null}
 if(!p||!p.a||!p.b){DUEL=null;VSF_EMPTY=true;VSF_PREF=null;return}
 if(VSF_PREF&&p.tid!==VSF_PREF){VSF_PREF=null;try{toast('이 작품의 대결은 다 골랐어요. 다른 작품 대결로 이어 가요')}catch(x){}}
 VSF_EMPTY=false;if(p.rid===VSF_ROLE)VSF_RUN++;else{VSF_ROLE=p.rid;VSF_RUN=1}
 await duelImgs([p.a.name,p.b.name]);
 DUEL=Object.assign({vsf:true,hi:null,res:null,t0:performance.now()},p);track&&track('duel_start',{t:p.tid,r:p.rid})
}finally{duelLoading=false}};
const _vsfRender=renderDuel;
renderDuel=function(){const box=$('#duel');if(!box)return;
 if(DUEL&&DUEL.vsf)return vsfRender(box);
 if(!DUEL&&VSF_EMPTY&&!duelLoading){box.innerHTML='<div class="vsf vsf-empty"><b>지금 열린 대결을 모두 골랐어요</b><span>새 판이 열리거나 후보가 늘면 다시 대결이 생겨요</span></div>';return}
 return _vsfRender()};
/* 12/12 David: 두 사람 얼굴을 칸 전체 가운데에 맞추면 사선 양쪽이 한 얼굴처럼 이어져 보였음. 얼굴은 자기 쪽 보이는 칸의 가운데(왼쪽 30%, 오른쪽 70%, 고른 쪽은 넓어진 칸의 가운데)로 */
function vsfAl(n,W,H,side,win){const a=AMF[n];if(!a||!a.f||!a.p)return '';const f=a.f,iw=500,ih=750,pad=40,k=(f[2]+f[3])/2;if(k<.09)return '';
 /* 12/11 David: 눈 맞춤 사진이 칸을 다 덮지 못하면 뒤의 흐린 같은 사진이 비쳐 두 장이 겹쳐 보였음. 칸(여백 포함) 전체를 덮도록 크기와 위치를 맞춤(기울기 여유 6%) */
 /* 12/12 David: 각 사진은 자기 쪽 보이는 칸(왼쪽 0~60%, 오른쪽 40~100%, 확정한 쪽은 전체)만 덮고 얼굴을 그 칸 가운데에. 칸 전체에 맞추면 두 얼굴이 사선 양쪽으로 한 얼굴처럼 이어졌음 */
 /* 12/12 David: 고르기 전과 탭, 확정 뒤 모두 같은 사진 배율과 위치. 얼굴은 자기 쪽(왼쪽 38%, 오른쪽 62%, 12/12 David: 확대를 줄이려고 30/70에서 옮김)에 두고, 사진은 칸 전체를 덮을 만큼 키움 */
 /* 12/13 David: 칸 전체를 덮으려고 사진을 키우니 얼굴이 칸 절반만큼 커져 사선에서 두 얼굴이 겹쳐 보였음. 사진은 자기 쪽 보이는 칸(왼쪽 0~60%, 오른쪽 40~100%)과 위아래만 덮고, 얼굴은 칸 높이의 17%, 덮지 못한 바깥은 검정으로 부드럽게 사라짐(고른 쪽이 넓어져도 배율과 위치 그대로) */
 const BW=W+2*pad,BH=H+2*pad,ex=W*(side==='l'?.41:side==='r'?.59:.5),ey=H*.41,fx0=Math.min(.9,Math.max(.1,f[0])),cx=ex+pad;
 const L=side==='r'?pad+W*.4:0,Rr=side==='l'?pad+W*.6:BW;
 let s=Math.max((H*.17)/(k*ih),BH*1.04/ih,(cx-L)*1.02/(fx0*iw),(Rr-cx)*1.02/((1-fx0)*iw));
 /* 12/22: 고른 쪽이 칸 전체로 넓어졌을 때 옆이 검게 비지 않게, 처음부터 보이는 칸 전체를 덮음(양옆 여유는 6px + 기울인 만큼). 얼굴이 사진 한쪽에 치우쳤으면 1.15배까지만 키우고 나머지는 옆으로 옮겨서 덮음. 고르기 전후 배율과 위치는 그대로 */
 const sp=6+Math.min(24,H*.59*Math.abs(Math.sin((f[5]||0)*Math.PI/180)));
 if(PF_FIT)s=Math.max(s,(W+2*sp)/iw,Math.min(s*1.15,Math.max((cx-pad+sp)/(fx0*iw),(W+pad+sp-cx)/((1-fx0)*iw))));
 /* 12/14 David: 클로즈업 사진은 칸을 덮느라 이마부터 입까지만 보였음. 얼굴(이마~턱, 눈 기준 값의 약 2.9배)이 칸 높이의 44%를 넘지 않게 줄이고 모자란 가장자리는 검정으로 사라지게 */
 const sc=Math.max(.44*H/(2.9*f[3]*ih),BH*.78/ih),cap=!PF_FIT&&sc<s;if(cap)s=sc;const bw=iw*s,bh=ih*s;
 let x=cx-f[0]*iw*s,y=ey+pad-f[1]*ih*s;const my=BH*.02;if(cap){x=side==='r'?Math.max(Rr-W*.04-bw,x):Math.min(L+W*.04,x);/* 12/18 #81: 오른쪽 사진은 오른쪽 끝에 붙임 */y=bh<BH?BH-bh:Math.min(0,Math.max(BH-bh,y))}else{x=Math.min(L,Math.max(Rr-bw,x));y=Math.min(-my,Math.max(BH+my-bh,y));if(PF_FIT)x=Math.min(pad-sp,Math.max(W+pad+sp-bw,x))}
 const x0=Math.round(x),x1=Math.round(x+bw),fd=56,mk=[];if(cap&&y>0)mk.push(`linear-gradient(to bottom,transparent ${Math.round(y)}px,#000 ${Math.round(y)+fd}px)`);if(!PF_FIT&&x0>0)mk.push(`linear-gradient(to right,transparent ${x0}px,#000 ${x0+fd}px)`);if(!PF_FIT&&x1<BW)mk.push(`linear-gradient(to left,transparent ${BW-x1}px,#000 ${BW-x1+fd}px)`);
 const mask=mk.length?`-webkit-mask-image:${mk.join(',')};mask-image:${mk.join(',')};${mk.length>1?'-webkit-mask-composite:source-in;mask-composite:intersect;':''}`:'';
 return `top:-${pad}px;left:-${pad}px;right:-${pad}px;bottom:-${pad}px;background-image:url('https://image.tmdb.org/t/p/h632${esc(a.p)}');background-repeat:no-repeat;background-size:${Math.round(bw)}px auto;background-position:${x0}px ${Math.round(y)}px;${mask}transform-origin:${Math.round(cx)}px ${Math.round(ey+pad)}px;transform:rotate(${-f[5]}deg)`}
function vsfPh(n,W,H,side,win){const al=vsfAl(n,W,H,side,win),a0=AMF[n];if(al)return `<span class="ph al" style="${al}"></span>`;const a=AMF[n],u=hiRes(a&&a.p?'https://image.tmdb.org/t/p/w500'+a.p:IMG['p:'+n]);return `<span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span>`}
/* 커플 대결: 가로로 넓은 칸에 세로 사진을 꽉 채우면 얼굴이 잘리므로, 사진 전체(contain)를 흐린 같은 사진 위에 올림 */
function vsfPhC(n){const a=AMF[n],u=hiRes(a&&a.p?'https://image.tmdb.org/t/p/w500'+a.p:IMG['p:'+n]);if(!u)return '<span class="ph"></span>';return `<span class="ph bgc" style="background-image:url('${esc(u)}')"></span><span class="ph phc" style="background-image:url('${esc(u)}')"></span>`}
function vsfNm(n){const d=dispName(n),m=d.match(/^(.*?)\s*\(([^()]*)\)$/);return m?`<b>${esc(m[1])}</b><em>${esc(m[2])}</em>`:`<b>${esc(d)}</b>`}
/* 같은 대결을 다시 그릴 때는 직전에 맞춘 사진 칸 높이를 그대로(live_trim.js VSFIT) */
function vsFitH(d){try{if(typeof VSFIT==='undefined'||!VSFIT.v||!VSFIT.v.f)return 0;const key=[d.kind||'',d.pk||'',d.tg||'',d.t0||'',d.tid||'',d.rid||''].join('|');return VSFIT.k===key?parseFloat(VSFIT.v.f)||0:0}catch(e){return 0}}
function vsfRender(box){const d=DUEL,W=box.clientWidth||360,H=vsFitH(d)||Math.max(300,Math.min(innerHeight-400,720)),R=d.res,h=d.hi,ver=verLabel(d.cat);
 const cls=k=>R?(R.k===k?'win':'lose'):h?(h===k?'hi':'dim'):'idle';
 const ik=d.pk+':'+d.t0,intro=!h&&!R&&(VSF_INK!==ik||performance.now()-VSF_INT<900);if(intro&&VSF_INK!==ik&&box.offsetParent){VSF_INK=ik;VSF_INT=performance.now()}/* 12/12: 같은 작업 안에서 칸 높이를 맞춰 다시 그려도 등장 연출을 지킴 */
 const pct=k=>Math.round((k==='a'?R.pa:1-R.pa)*100);
 const half=(k,c,pos)=>`<button class="${pos} ${cls(k)}" data-act="vsf" data-v="${k}" aria-label="${esc(dispName(c.name))} 고르기">${vsfPh(c.name,W,H,pos,R?R.k===k:h===k)}<span class="hl"></span><span class="nm">${vsfNm(c.name)}${R&&!R.bad&&R.n>0?`<span class="pct">${R.n<LOWN?Math.round((k==='a'?R.pa:1-R.pa)*R.n)+'표':pct(k)+'%'}</span>`:''}</span>${h===k&&!R?'<span class="ask2"><b>한 번 더 탭하면 확정</b></span>':''}${R&&R.k===k?'<span class="cast2">CAST!</span>':''}</button>`;
 box.innerHTML=`<div class="vsf"><div class="vsf-hd"><a href="#${esc(d.tid)}">${esc(d.title)}${ver?' '+esc(ver):''}</a><b>${esc(chS(d.ch))} 역, 둘 중 누구?</b></div>
<div class="fight${intro?' intro':''}" style="height:${H}px">${half('a',d.a,'l')}${half('b',d.b,'r')}<span class="vsb">VS</span><span class="wl"></span></div>
${R&&!R.bad?vsResHTML(dispName(d.a.name),dispName(d.b.name),R.n?Math.round(R.pa*100):null,R.n,R.k==='a'?0:1):''}${vsStreakHTML()}
<div class="hc-bar vsf-bar${R?' three':''}">${R?(R.bad?'':`<a class="hb" href="#a/${encodeURIComponent((R.k==='a'?d.a:d.b).name)}" data-act="vsfAct">배우 보기</a><a class="hb" href="#${esc(d.tid)}" data-act="vsfTopic">이 배역 판</a>`+'<button class="hb main" data-act="vsfGo">다음 대결<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'):'<button class="hb" data-act="vsfBad"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14V4M7 14l4 6c1.1 0 2-.9 2-2v-3h5.3a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.1 4H7M7 14H4V4h3"/></svg>둘 다 별로</button><button class="hb main" data-act="vsfSkip">다른 대결<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'}</div></div>`}
function vsfNext(d,ms){setTimeout(()=>{if(DUEL===d){DUEL=null;newDuel(false).then(()=>renderDuel())}},ms)}
async function vsfCast(d,k){const w=k==='a'?d.a:d.b,l=k==='a'?d.b:d.a,guest=!USER||!PROF,ms=performance.now()-d.t0;
 d.res={k,pa:k==='a'?1:0,n:0};STREAK++;renderDuel();
 const lp=vsLog('role',{tid:d.tid,rid:d.rid,w:w.candidate_id,l:l.candidate_id,ms,pk:d.pk,m:{v:'vsf',n:d.n}});
 if(guest){GUEST++;try{localStorage.setItem('guestDuels',GUEST)}catch(e){}}else rpc('duel_vote',{rid:d.rid,x:d.a.candidate_id,y:d.b.candidate_id,win:w.candidate_id}).then(()=>loadProfile().then(renderWho)).catch(()=>null);
 try{const r=await lp;if(r&&+r.tot>0&&DUEL===d){const s=+r.same/(+r.tot);d.res.pa=k==='a'?s:1-s;d.res.n=+r.tot;renderDuel()}}catch(e){}
 track&&track('duel_pick',{t:d.tid,r:d.rid,ms})}
document.addEventListener('click',e=>{const d=DUEL;if(!d||!d.vsf)return;const b=e.target.closest('[data-act="vsf"],[data-act="vsfBad"],[data-act="vsfSkip"],[data-act="vsfGo"]');
 if(!b){if(d.hi&&!d.res&&e.target.closest('#duel')){d.hi=null;renderDuel()}return}
 e.preventDefault();const a=b.dataset.act;if(a==='vsfGo'){track&&track('duel_next',{t:d.tid,r:d.rid});DUEL=null;newDuel(false).then(()=>renderDuel());return}if(d.res)return;
 if(a==='vsfSkip'){track&&track('duel_skip',{t:d.tid,r:d.rid});vsSkipAdd(d.rid);DUEL=null;newDuel(false).then(()=>renderDuel());return}
 if(a==='vsfBad'){d.res={bad:true};vsLog('role',{tid:d.tid,rid:d.rid,bad:true,ms:performance.now()-d.t0,pk:d.pk,m:{v:'vsf',a:d.a.candidate_id,b:d.b.candidate_id}});renderDuel();vsfNext(d,500);return}
 const k=b.dataset.v;if(d.hi!==k){d.hi=k;try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}typeof vsMorph==='function'?vsMorph(renderDuel):renderDuel();return}vsfCast(d,k)});/* 12/13 David: 두 번 탭으로 확정(첫 탭은 고른 쪽을 넓혀 컬러로, 같은 쪽 한 번 더 누르면 확정). 되돌리기는 live_trim.js */
/* 작품 페이지의 '이 작품으로 VS 한판'으로 들어오면 그 작품 대결을 3판까지 이어서 */
document.addEventListener('click',e=>{if(e.target.closest('[data-act="vsHere"]')){VSF_FROMT=true;VSF_ROLE=null;VSF_RUN=0}},true);
