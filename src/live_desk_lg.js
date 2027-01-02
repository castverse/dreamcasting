/* @load 20261228-0610 데스크탑 리그: 배치도 옆에 늘 열린 영입 시장(12/27 PT David 결정, 시안 51번 A안, docs/rules/2026-12-28-desktop-league.md)
   왼쪽은 내 팀 배치도, 8도 사선 오른쪽은 영입 시장. 팝업 없이 자리를 누르면 같은 칸이 배우 설명으로 바뀜. 휴대폰과 다른 화면의 영입 시장(#flSheet)은 그대로.
   점수, 비용, 교체 규칙은 모두 live_s5.js(flLocked, flRuleTx, flDropTx, flSeatBody)를 그대로 씀. 되돌리기 DLG_ON=false */
const DLG_ON=true,DLG_TAN=.1405,DLG_N=30;
/* 자리(가로 %, 위 %)와 사진 가운데를 잇는 별 */
const DLG_SEAT=[[50,3.5],[81,35.5],[67,67.5],[33,67.5],[19,35.5]],DLG_LN=[[50,17],[81,50],[67,82],[33,82],[19,50]],DLG_ORD=['첫 번째','두 번째','세 번째','네 번째','다섯 번째'];
/* sel 고른 자리, det 설명을 보는 배우, sw 바꿀 배우, L 지금 목록, n 그린 줄 수, d 서버에서 받은 시장 */
const DLG={sel:-1,det:0,sw:0,L:[],n:0,d:null,sq:0,q:'',seat:[],hv:0,busy:0};
/* 12/30 시안 66번: 휴대폰도 같은 화면(배치도 아래에 영입 시장). 모양은 live_m66.css */
const dlgOn=()=>DLG_ON&&(typeof dt2On==='function'&&dt2On()||typeof p6On==='function'&&p6On())&&curView()==='league';
const dlgEl=s=>document.querySelector('#flBox.dlg '+s),dlgP=()=>(USER&&FLG&&FLG.picks)||[],dlgPk=id=>dlgP().find(p=>+p.pid===+id);
const dlgLeft=()=>100-((USER&&FLG&&+FLG.used)||0),dlgCan=()=>dlgLeft()+(DLG.sw?+(dlgPk(DLG.sw)||{cost:0}).cost:0);
const DLG_SV='<svg viewBox="0 0 24 24" aria-hidden="true">';

/* ---------- 자리: 서버는 자리 순서를 모르므로 이 기기에서만 기억. 바꾼 배우는 비운 그 자리로 ---------- */
function dlgSeats(){const P=dlgP().map(p=>+p.pid),k='dc_dlgseat';if(!DLG.seat.length){try{DLG.seat=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){}}
 const s=[0,1,2,3,4].map(i=>P.includes(+DLG.seat[i])?+DLG.seat[i]:0);P.filter(id=>!s.includes(id)).forEach(id=>{const w=DLG.want>=0&&!s[DLG.want]?DLG.want:s.indexOf(0);if(w>=0)s[w]=id});DLG.want=-1;
 if(FLG&&USER&&s.join()!==DLG.seat.join()){DLG.seat=s;try{localStorage.setItem(k,JSON.stringify(s))}catch(e){}}return s}
/* 지금 영입을 누르면 들어갈 자리 */
function dlgTo(){const s=dlgSeats();return DLG.sw?s.indexOf(+DLG.sw):DLG.sel>=0&&!s[DLG.sel]?DLG.sel:s.indexOf(0)}

/* ---------- 왼쪽: 내 팀 ---------- */
function dlgPos(i){const [x,y]=DLG_SEAT[i];return `left:calc(${x}% + ${((88-y)*.08).toFixed(1)}cqh);top:${y}%`}
function dlgSeatHTML(id,i){const p=dlgPk(id),sp=p&&FLG&&+FLG.boost===+id,on=i===(DLG.det||DLG.sw?dlgSeats().indexOf(+(DLG.det||DLG.sw)):DLG.sel);
 return `<button type="button" class="dlg-seat${p?'':' no'}${on?' on':''}" style="${dlgPos(i)}" data-act="dlgseat" data-k="${i}" aria-label="${DLG_ORD[i]} 자리, ${p?esc(dnS(p.name))+(sp?', 이번 주 주목 카드':''):'비어 있음'}"><span class="dlg-ph">${p?flSeatPh(p.name):'<i>+</i>'}</span><b>${p?esc(dnS(p.name)):'모시기'}</b>${p?`<small>${sp?'<em>주목</em> ':''}${fmt(+p.pts||0)}점</small>`:''}</button>`}
function dlgLines(s){if(typeof ruLit!=='function'||!USER||!FLG)return '';try{ruLoad();return ruLit().map(l=>{const a=DLG_LN[s.indexOf(+l[0])],b=DLG_LN[s.indexOf(+l[1])];return a&&b?`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`:''}).join('')}catch(e){return ''}}
function dlgStage(){const f=USER&&FLG,s=dlgSeats(),tt=f?flTitle(+f.total||0):null,n=typeof ruL==='function'&&f?ruL().length:0,map=f&&typeof RU!=='undefined'&&RU.d&&RU.d.on.length&&dlgP().length;
 return `<div class="dlg-hd"><p>${f?`라운드 ${+f.round} ${+f.week}주차, ${flDays(f.ends)}일 남음`:'판타지 캐스팅 리그'}</p><h2>우리 팀</h2><p>${f?(f.rank&&+f.teams>=LOWN?`${fmt(+f.teams)}팀 중 ${+f.rank}위, `:'')+esc(tt.t):'4주 동안 받은 표와 새 팬이 점수가 돼요'}</p><p class="dlg-bud">남은 예산<b class="num">${dlgLeft()}</b></p></div>
 ${n||map?`<div class="dlg-ru">${n?`<button type="button" class="dlg-b" data-act="ru-list">재회 ${ruLit().length}쌍</button>`:''}${map?'<button type="button" class="dlg-b" data-act="ru-map">배우 지도</button>':''}</div>`:''}
 <div class="dlg-star"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 17 33 82 81 50 19 50 67 82Z"/>${dlgLines(s)}</svg>${s.map(dlgSeatHTML).join('')}${f?flMidHTML(f):''}</div>
 <div class="dlg-side"><button type="button" class="dlg-b ic" data-act="flrules" aria-label="규칙과 점수표">${FL2_IC.q}</button><button type="button" class="dlg-b ic" data-act="fl2more" aria-label="순위와 보상">${FL2_IC.r}</button></div>`}
/* 목록의 배우 위에 마우스를 올리면 들어갈 자리와 남을 예산을 미리 보여 줌 */
function dlgHover(id){if(DLG.hv===id)return;DLG.hv=id;const x=id&&(DLG.d||[]).find(o=>+o.pid===id),i=dlgTo(),ok=x&&i>=0&&!dlgNo(x),s=dlgSeats();
 document.querySelectorAll('#flBox.dlg .dlg-seat').forEach((b,k)=>{const g=ok&&k===i;if(g)b.outerHTML=dlgSeatHTML(s[k],k).replace('class="dlg-seat','class="dlg-seat gh').replace(/<span class="dlg-ph">[\s\S]*$/,()=>`<span class="dlg-ph">${flSeatPh(x.name)}</span><b>${esc(dnS(x.name))}</b></button>`);else if(b.classList.contains('gh'))b.outerHTML=dlgSeatHTML(s[k],k)});
 const n=dlgEl('.dlg-bud .num');if(n)n.textContent=ok?dlgCan()-+x.cost:dlgLeft()}

/* ---------- 오른쪽: 영입 시장 ---------- */
/* 못 모시는 까닭. 비어 있으면 모실 수 있음 */
function dlgNo(x){return dlgPk(x.pid)?'내 팀':USER&&flLocked()?(flLast()?'영입 끝':'다음 주에'):dlgTo()<0?'자리 없음':+x.cost>dlgCan()?'예산 초과':''}
function dlgHint(){if(DLG.sw&&dlgPk(DLG.sw))return `${esc(dnS(dlgPk(DLG.sw).name))} 자리에 모실 배우를 골라 주세요`;const f=USER&&FLG,n=dlgP().length;
 if(f&&flLocked())return esc(flRuleTx());
 if(n>=5)return +f.week<=1||f.free||flWild()?'바꾸고 싶은 자리를 누르면 다른 배우로 바꿀 수 있어요':'이번 주에 한 명, 바꿀 자리를 눌러 주세요';
 if(DLG.sel>=0)return `${DLG_ORD[DLG.sel]} 자리에 모실 배우를 골라 주세요`;
 return f&&+f.week>=2&&!f.free&&!flWild()?esc(flRuleTx()):'영입을 누르면 빈자리에 바로 들어가요'}
function dlgRow(x){const dm=/^([^가-힣]+?)\s*\(([가-힣][가-힣 .\u00b7]*)\)$/.exec(dispName(x.name)),nm=dm?dm[1]:dnS(x.name),no=dlgNo(x),i=DLG.L.indexOf(x);
 const meta=x.why||x.re||(FLM.v==='pop'?`이번 주 영입 ${+x.adds||0}`:`투표 후보 ${+x.races||0}`);
 return `<li data-pid="${+x.pid}" style="--y:${i*132}px"><a href="#a/${encodeURIComponent(x.name)}"><span class="dlg-ph">${flSeatPh(x.name)}</span><span class="t"><b>${esc(nm)}</b><small>${dm?esc(dm[2])+', ':''}7일 점수 ${+x.pts7||0}</small><small${x.why||x.re?' class="why"':''}>${esc(meta)}</small></span></a>
 <span class="c"><b class="num">${+x.cost}${flMv(x)}</b><small>${+x.nxt?`다음 주 ${+x.nxt>0?'+1':'-1'} 예상`:'영입 비용'}</small></span><button type="button" class="dlg-b${no?' off':' m'}" data-act="dlgadd" data-pid="${+x.pid}"${no?' disabled':''}>${no||(DLG.sw?'바꾸기':'영입')}</button></li>`}
function dlgMore(){const ul=dlgEl('.dlg-l');if(!ul||DLG.n>=DLG.L.length)return;const L=DLG.L,part=L.slice(DLG.n,DLG.n+DLG_N);DLG.n+=part.length;ul.insertAdjacentHTML('beforeend',part.map(dlgRow).join(''));
 const again=A=>{const u=dlgEl('.dlg-l');if(DLG.L!==L||!u)return;A.forEach(x=>{const li=u.querySelector(`li[data-pid="${+x.pid}"]`);if(li)li.outerHTML=dlgRow(x)})};
 if(USER&&typeof ruRows==='function')ruRows(part,again);
 const need=part.filter(x=>!(('p:'+x.name) in IMG)||!(x.name in ORIG));if(need.length)loadNames(need.map(x=>x.name)).catch(()=>{}).then(()=>again(need))}
/* 목록을 다시 그림. keep이면 보던 자리 그대로 */
function dlgList(keep){const ul=dlgEl('.dlg-l');if(!ul)return;const top=keep?ul.scrollTop:0,n=keep?Math.max(DLG.n,DLG_N):DLG_N;
 if(!DLG.d){ul.innerHTML='<li class="e">불러오는 중</li>';return}
 let L=DLG.d.filter(x=>!FLM.reg||x.reg===FLM.reg);const p7=(a,b)=>+b.pts7-+a.pts7,rc=(a,b)=>+b.races-+a.races;
 if(FLM.v==='gem')L=L.filter(x=>+x.cost<=8);L.sort(FLM.v==='pop'?(a,b)=>(+b.adds-+a.adds)||(+b.sel-+a.sel)||p7(a,b):(a,b)=>p7(a,b)||rc(a,b));
 DLG.L=L;DLG.n=0;ul.innerHTML=L.length?'':'<li class="e">조건에 맞는 배우가 없어요. 지금 열린 투표의 후보만 모실 수 있어요</li>';
 do dlgMore();while(DLG.n<Math.min(n,L.length));ul.scrollTop=top;ul.style.setProperty('--s',ul.scrollTop+'px')}
async function dlgLoad(){const sq=++DLG.sq,q=DLG.q.trim();let d=[];try{d=await rpc('fl_market',{q:q||null,lim:500})||[]}catch(e){}if(sq!==DLG.sq)return;DLG.d=d;DLG.k=q;dlgList()}
function dlgMkHTML(){return `<h2 data-e>영입 시장</h2><p class="dlg-hint" data-e>${dlgHint()}</p>
 <div class="dlg-tb" data-e>${[['hot','지금 뜨는'],['pop','많이 영입'],['gem','원석']].map(([k,l])=>`<button type="button" class="dlg-b" data-act="dlgv" data-k="${k}" aria-pressed="${FLM.v===k}">${l}</button>`).join('')}<label class="dlg-b"><select id="dlgReg" aria-label="지역"><option value="">모든 지역</option>${Object.keys(FL_REG).map(r=>`<option value="${r}"${FLM.reg===r?' selected':''}>${FL_REG[r]}</option>`).join('')}</select></label></div>
 <ul class="dlg-l" aria-label="영입할 배우"></ul>
 <label class="dlg-f">${DLG_SV}<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="dlgQ" type="search" autocomplete="off" placeholder="배우, 배역, 출연작으로 찾기" aria-label="영입할 배우 찾기" value="${esc(DLG.q)}"></label>`}

/* ---------- 오른쪽: 자리를 누르면 배우 설명 ---------- */
/* 내용은 휴대폰 팝업과 같은 flSeatBody에서 꺼내 자리만 다시 놓음 */
function dlgDetHTML(p){const d=FLS[+p.pid],t=document.createElement('div');t.innerHTML=flSeatBody(p,d);const g=s=>[...t.querySelectorAll(s)].map(x=>x.outerHTML).join(''),lock=flLocked();
 return `<div class="dlg-big">${flSeatPh(p.name)}<h2>${esc(dnS(p.name))}</h2></div><button type="button" class="dlg-b bk" data-act="dlgback">영입 시장으로</button>
 <div class="dlg-lo"><div class="dlg-i" data-e>${g('.fl-ss-t')}${g('.fl-wk')}</div><div data-e>${g('.fl-tw')}</div><div data-e>${g('.fl-bo,.fl-bon')}</div>${g('.fl-rp')?`<div data-e>${g('.fl-rp')}</div>`:''}<div data-e class="dlg-rw">${g('.fl-ss-l')}</div>
 <div class="dlg-ac" data-e><a class="dlg-b" href="#a/${encodeURIComponent(p.name)}~${+p.pid}">배우 페이지</a><button type="button" class="dlg-b" data-act="fldrop" data-pid="${+p.pid}" data-n="${esc(dispName(p.name))}">자리 비우기</button></div>
 <div class="dlg-ac" data-e><button type="button" class="dlg-b ${lock?'off':'m'}" data-act="dlgswap"${lock?' disabled':''}>${lock?(flLast()?'이번 라운드 교체 끝':'다음 주에 바꿀 수 있어요'):'다른 배우로 바꾸기'}</button></div></div>`}
/* 글은 기울이지 않고 줄마다 시작하는 자리만 사선을 따라감. 소식 줄은 사진이 너무 작아지지 않을 만큼만 */
function dlgEdge(){const pn=dlgEl('.dlg-pn');if(!pn)return;const H=pn.clientHeight,T=H*DLG_TAN,big=pn.querySelector('.dlg-big');
 if(big){const li=[...pn.querySelectorAll('.dlg-rw li')];li.forEach(x=>x.hidden=false);const q=li.slice().sort((a,b)=>+b.dataset.o-+a.dataset.o);while(q.length&&big.clientHeight<H*.42)q.shift().hidden=true;for(const c of ['.fl-wk','.fl-rp']){const w=pn.querySelector(c);if(w){w.hidden=false;if(big.clientHeight<H*.42)w.hidden=true}}
  big.style.setProperty('--bw',Math.round(big.clientHeight*1.25)+'px');try{pfScan(big,true)}catch(e){}}
 pn.querySelectorAll('[data-e]').forEach(e=>{let y=0;for(let o=e;o&&o!==pn;o=o.offsetParent)y+=o.offsetTop;e.style.marginLeft=Math.round(T*(1-y/H)+24)+'px'});
 const ul=pn.querySelector('.dlg-l');if(ul){ul.style.setProperty('--lt',ul.offsetTop+'px');ul.style.setProperty('--T',T+'px')}}

/* ---------- 그리기 ---------- */
function dlgSide(){const pn=dlgEl('.dlg-pn');if(!pn)return;const p=DLG.det&&dlgPk(DLG.det),k=p?'d'+p.pid:'m';if(!p)DLG.det=0;
 if(p){pn.innerHTML=dlgDetHTML(p);pn.dataset.k=k;dlgEdge();return}
 if(pn.dataset.k!==k){pn.innerHTML=dlgMkHTML();pn.dataset.k=k;dlgEdge();dlgList();if(DLG.top){const u=dlgEl('.dlg-l');u.scrollTop=DLG.top}}
 else{pn.querySelector('.dlg-hint').innerHTML=dlgHint();pn.querySelectorAll('[data-act="dlgv"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===FLM.v));dlgEdge();dlgList(true)}
 if(!DLG.d&&!DLG.ld){DLG.ld=1;dlgLoad().finally(()=>{DLG.ld=0})}}
function dlgPaint(){const v=$('#flView');if(!v)return;let b=v.querySelector('#flBox.dlg');if(!b){v.innerHTML='<section id="flBox" class="dlg"><div class="dlg-st" aria-label="내 팀 배치도"></div><aside class="dlg-mk" aria-label="영입 시장"><div class="dlg-pn"></div></aside></section>';b=v.firstChild}
 if(DLG.sw&&!dlgPk(DLG.sw))DLG.sw=0;if(DLG.sel>=0&&dlgSeats()[DLG.sel]&&!DLG.det&&!DLG.sw)DLG.sel=-1;DLG.hv=0;b.querySelector('.dlg-st').innerHTML=dlgStage();dlgSide()}
async function dlgDetOpen(p){const pid=+p.pid,see=()=>dlgOn()&&DLG.det===pid;const ul=dlgEl('.dlg-l');if(ul)DLG.top=ul.scrollTop;DLG.det=pid;DLG.sw=0;DLG.sel=-1;dlgPaint();
 const paint=d=>{FLS[pid]=d;if(see())dlgSide()};
 try{const d=await rpc('fl_seat',{pid});paint(d);
  if(!d.sched){try{await fetch(SB_URL+'/functions/v1/sched',{method:'POST',headers:{'Content-Type':'application/json',apikey:ANON,Authorization:'Bearer '+ANON},body:JSON.stringify({name:p.name})});paint(await rpc('fl_seat',{pid}))}catch(e){}}}
 catch(e){if(see())toast(errMsg(e))}}
function dlgBack(){DLG.det=0;DLG.sw=0;DLG.sel=-1;dlgPaint()}
async function dlgAdd(b){const id=+b.dataset.pid,x=(DLG.d||[]).find(o=>+o.pid===id);if(!x||DLG.busy||dlgNo(x))return;const o=DLG.sw?dlgPk(DLG.sw):null;
 if(o&&+FLG.week>=2&&!FLG.free&&!flWild()&&!confirmSoft(b,`${dnS(o.name)} 님 자리에 ${dnS(x.name)} 님을 모실까요? 이번 주 교체 한 번을 써요`,'한 번 더'))return;
 DLG.busy=1;b.disabled=true;const to=dlgTo();
 try{FLG=o?await rpc('fl_swap',{p_out:+o.pid,p_in:id}):await rpc('fl_add',{pid:id});DLG.want=to;DLG.sw=0;DLG.sel=-1;toast(`${dnS(x.name)} 님을 모셨어요`);track('fl_add',{m:{via:'desk',sw:o?1:0}});
  await loadNames(dlgP().map(p=>p.name)).catch(()=>{});flPaint();try{[FLGB,FLP]=await Promise.all([rpc('fl_board',{lim:10}),(USER?rpc('fl_pod_me'):Promise.resolve({on:true})).catch(()=>FLP)])}catch(e){}}
 catch(e){toast(errMsg(e));try{const m=await rpc('fl_me');if(m)FLG=m}catch(y){}}
 finally{DLG.busy=0;flPaint()}}

if(DLG_ON){
 {const f=flPaint;flPaint=function(){if(dlgOn())return dlgPaint();return f.apply(this,arguments)}}
 {const f=flSeatOpen;flSeatOpen=function(p){if(dlgOn())return dlgDetOpen(p);return f.apply(this,arguments)}}
 /* 다른 화면에서 시장을 열라고 하면(배우 페이지, 배우 지도) 옆 칸을 시장으로 */
 {const f=flSheet;flSheet=function(){if(!dlgOn())return f.apply(this,arguments);DLG.top=0;DLG.det=0;DLG.sw=0;const p=dlgEl('.dlg-pn');if(p)p.dataset.k='';dlgPaint()}}
 {const f=flMarket;flMarket=function(q){if(!dlgOn())return f.apply(this,arguments);DLG.q=q||'';const i=document.getElementById('dlgQ');if(i)i.value=DLG.q;return dlgLoad()}}
 document.addEventListener('click',e=>{const b=e.target.closest('#flBox.dlg [data-act^="dlg"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
  if(a==='dlgseat'){const i=+b.dataset.k,p=dlgPk(dlgSeats()[i]);if(p){DLG.det===+p.pid?dlgBack():dlgDetOpen(p);return}DLG.det=0;DLG.sw=0;DLG.sel=DLG.sel===i?-1:i;dlgPaint()}
  else if(a==='dlgback')dlgBack();
  else if(a==='dlgswap'){DLG.sw=DLG.det;DLG.det=0;DLG.top=0;dlgPaint()}
  else if(a==='dlgv'){FLM.v=b.dataset.k;const u=dlgEl('.dlg-l');if(u)u.scrollTop=0;dlgSide();try{track('fl_filter',{m:{a,v:FLM.v}})}catch(x){}}
  else if(a==='dlgadd'){if(needLogin())return;dlgAdd(b)}});
 document.addEventListener('change',e=>{if(e.target.id!=='dlgReg')return;FLM.reg=e.target.value||null;const u=dlgEl('.dlg-l');if(u)u.scrollTop=0;dlgList()});
 let qt=0;document.addEventListener('input',e=>{if(e.target.id!=='dlgQ')return;DLG.q=e.target.value;clearTimeout(qt);qt=setTimeout(dlgLoad,300)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(DLG.det||DLG.sw||DLG.sel>=0)&&dlgOn()&&!document.querySelector('#dSheet:not([hidden])'))dlgBack()});
 document.addEventListener('mouseover',e=>{if(!dlgOn())return;const li=e.target.closest&&e.target.closest('#flBox.dlg .dlg-l li[data-pid]');dlgHover(li?+li.dataset.pid:0)});
 document.addEventListener('scroll',e=>{const t=e.target;if(!t.classList||!t.classList.contains('dlg-l'))return;t.style.setProperty('--s',t.scrollTop+'px');if(t.scrollTop+t.clientHeight>t.scrollHeight-600)dlgMore()},{capture:true,passive:true});
 /* 창을 줄이거나 넓혀 휴대폰 배치와 데스크탑 배치가 바뀌면 다시 그림 */
 /* 데스크탑인지는 live_desk.js가 창 크기를 다시 잰 뒤에 바뀌므로 잠깐 뒤에 한 번 더 봄 */
 let rz=0;const chk=()=>{if(curView()!=='league')return;if(dlgOn()!==!!dlgEl('.dlg-pn')||!document.querySelector('#flBox'))flPaint();else if(dlgOn())dlgEdge()};
 addEventListener('resize',()=>{requestAnimationFrame(chk);clearTimeout(rz);rz=setTimeout(chk,260)});
 addEventListener('dc:auth',()=>{DLG.seat=[];DLG.d=null;DLG.det=0;DLG.sw=0;DLG.sel=-1;if(dlgOn())flPaint()})}
