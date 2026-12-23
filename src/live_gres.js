/* @load 20261223-1100 다시 온 게스트에게 투표 결과 알리기(12/23 David 승인, docs/rules/2026-12-23-guest-results.md)
   로그인하지 않은 사람은 서버 알림을 받을 수 없으므로, 이 기기에 남은 픽(체험 표 pend, 표 기록 dc_vlog)을 guest_results(446)에 보내
   고른 뒤 마감된 투표의 결과와 공식 발표를 받아 회원 알림(live_notice.js)과 같은 모양으로 보여 줌
   - 다른 화면: 위에 한 줄 4초(새 결과가 있을 때 한 번, 고르는 중에는 미룸) / 나 탭: 맨 위 한 줄, 누를 때까지 둠 / 하단 나 탭 숫자
   - 고른 지 6시간이 지난 픽이 있을 때만, 6시간에 한 번 받음. 결과와 읽음 표시는 기기(dc_gres)에만. 되돌리기: GR_ON=false */
const GR_ON=true,GR_K='dc_gres',GR_GAP=6*36e5,GR={busy:null,d:null,t0:Date.now()};
const grGuest=()=>GR_ON&&(typeof USER==='undefined'||!USER);
function grGet(){if(!GR.d){try{GR.d=JSON.parse(localStorage.getItem(GR_K)||'null')}catch(e){}if(!GR.d||!Array.isArray(GR.d.L))GR.d={at:0,L:[]}}return GR.d}
function grSave(){try{localStorage.setItem(GR_K,JSON.stringify(GR.d))}catch(e){}}
/* 배역마다 마지막에 고른 것 하나. 후보 풀에서 고른 배우(cid<0)는 사람 번호로 */
function grPicks(){const m=new Map(),add=(r,c,p,at)=>{r=+r;at=Math.round(+at||0);if(!r||!at)return;const o=m.get(r);if(!o||at>=o.at)m.set(r,{r,c:+c||0,...(p?{p:+p}:{}),at})};
 try{JSON.parse(localStorage.getItem('dc_vlog')||'[]').forEach(v=>add(v.r,v.c,+v.c<0?-v.c:0,v.at))}catch(e){}
 try{pend().forEach(v=>add(v.rid,v.cid,v.pid,v.at))}catch(e){}
 return [...m.values()].filter(x=>Date.now()-x.at>GR_GAP).sort((a,b)=>b.at-a.at).slice(0,40)}
const grId=x=>x.k+x.rid+'_'+x.s;
const grUn=()=>grGuest()?grGet().L.filter(x=>!x.read):[];
function grLoad(){const d=grGet();if(!grGuest()||GR.busy||document.hidden||Date.now()-d.at<GR_GAP)return;const P=grPicks();if(!P.length)return;
 GR.busy=rpc('guest_results',{p:P}).then(async a=>{if(!grGuest())return;const old=new Map(d.L.map(x=>[grId(x),x]));let nw=0;
   (a||[]).forEach(x=>{const o=old.get(grId(x));if(!o)nw++;old.set(grId(x),{...x,read:!!(o&&o.read)})});
   d.L=[...old.values()].sort((a,b)=>(b.hit-a.hit)||(new Date(b.at)-new Date(a.at))).slice(0,60);d.at=Date.now();if(nw)d.pop=nw;grSave();
   if(nw)track('gres_new',{m:{n:nw,hit:(a||[]).filter(x=>x.hit).length}});
   try{await loadNames([...new Set(d.L.filter(x=>!x.read).flatMap(x=>[x.nm,x.win]).filter(Boolean))].slice(0,40))}catch(e){}grAfter()})
  .catch(()=>{d.at=Date.now()-GR_GAP+6e5/* 10분 뒤 다시 */}).finally(()=>{GR.busy=null})}
/* 제목과 설명: 1위가 아닐 때는 순위 대신 함께 고른 팬 수 */
function grInfo(x){const w=`《${x.title}》 ${chS(x.ch||'')}`,me=dnS(x.nm||''),wn=dnS(x.win||'');
 if(x.k==='cast')return x.hit?['발표 전에 맞혔어요',`${w}, ${me}`,'ok']:['캐스팅이 발표됐어요',`${w}, ${wn}`,'horn'];
 if(x.hit)return['내 픽이 1위예요',`${w}, ${me}`,'star'];
 return['결과가 나왔어요',`${w} 1위 ${wn}. `+(x.n>0?`내 픽 ${me}, ${x.n}명이 함께 골랐어요`:`내 픽은 ${me}`),'ok']}
{const f=ntInfo;ntInfo=function(x){return x&&x.gr?grInfo(x):f.apply(this,arguments)}}
const grRow=(x,c)=>ntRow({...x,gr:1,id:0},c,'grgo').replace('data-id="0"',`data-k="${esc(grId(x))}"`);
function grAfter(){grPaint();try{renderTabbar()}catch(e){}}
function grPaint(){const pg=document.querySelector('#page .pg.melogin');if(!pg)return;const L=grUn();let el=pg.querySelector('#ntLine');
 if(!L.length){if(el)el.remove();return}
 const h=grRow(L[0],'nt-m')+(L.length>1?`</button><button class="nt-more" data-act="grlist">외 ${L.length-1}개</button>`:'<span class="nt-go" aria-hidden="true">›</span></button>');
 if(!el){pg.insertAdjacentHTML('afterbegin','<section id="ntLine" class="nt-line gr-line" aria-label="고른 배역의 결과"></section>');el=pg.querySelector('#ntLine')}
 if(el._h!==h){el._h=h;el.innerHTML=h}}
function grSheet(){const L=grGet().L,n=grUn().length;ntPopHide();
 dSheet('고른 배역의 결과',`<div class="nt-sh">${n?'<button class="nt-all" data-act="grall">모두 읽음</button>':''}${L.map(x=>grRow(x,'nt-r'+(x.read?'':' n'))+(x.read?'':'<u aria-label="안 읽음"></u>')+'</button>').join('')}</div>`);
 track('gres_list',{m:{n}})}
function grBusy(){return ntBusy()||!!document.querySelector('#bootCv,#svSh,#kpNote,#page .pg.melogin,#fstov,#hotov')}
function grPop(){const d=grGet();if(!d.pop||!grGuest()||document.hidden||document.getElementById('ntPop')||Date.now()-GR.t0<3000)return;const L=grUn();if(!L.length){d.pop=0;grSave();return}if(grBusy())return;
 d.pop=0;grSave();const one=L.length===1,h=L.filter(x=>x.hit).length;
 const row=one?grRow(L[0],'nt-m'):ntRow({gr:2,id:0},'nt-m','grlist').replace(/<b>.*<\/b>/,`<b>고른 배역 ${L.length}개의 결과가 나왔어요</b><small>${h?`${h}개는 내 픽이 1위예요`:`《${esc(L[0].title)}》부터 확인해 보세요`}</small>`);
 document.body.insertAdjacentHTML('beforeend',`<div id="ntPop" class="nt-line nt-pop" role="status">${row}<span class="nt-go" aria-hidden="true">›</span></button></div>`);
 const p=document.getElementById('ntPop');void p.offsetWidth;p.classList.add('in');NT.hide=setTimeout(ntPopHide,4000);track('gres_pop',{m:{n:L.length}})}
{const f=grInfo;grInfo=function(x){return x.gr===2?['결과','','ok']:f(x)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act="grgo"],[data-act="grlist"],[data-act="grall"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act;
 if(a==='grlist'){grSheet();return}
 if(a==='grall'){grGet().L.forEach(x=>{x.read=true});grSave();grAfter();dSheetClose();return}
 const x=grGet().L.find(y=>grId(y)===b.dataset.k);if(!x)return;x.read=true;grSave();ntPopHide();grAfter();try{dSheetClose()}catch(q){}track('gres_open',{t:x.tid,r:x.rid,m:{k:x.k,hit:!!x.hit}});hashGo(x.tid)},true);
{const f=navItems;navItems=function(){const a=f.apply(this,arguments);try{const n=grUn().length;if(n&&a.length)a[a.length-1][4]=n}catch(e){}return a}}
if(GR_ON)setInterval(()=>{if(document.hidden||!grGuest())return;if(Date.now()-GR.t0>2500&&!(typeof fqOn==='function'&&fqOn()))grLoad();grPaint();if(document.getElementById('ntPop')&&document.querySelector('#page .pg.melogin'))ntPopHide();grPop()},700);
