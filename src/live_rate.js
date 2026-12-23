/* 12/16 밤 David: 평점 두 축. 작품 평점(작품 자체, 작품 화면이면 어디서든)과 연기 평점(배우 페이지에서 연 작품, 그 배우의 그 배역).
   입력은 별 다섯 개 반 개 단위(한 번 탭으로 저장, 서버에는 10~100). 보여 줄 때는 별 단위 평균과 비교 기준을 함께 적음:
   배우 맥락이면 "김선호 출연작 평균 대비 +0.3", 아니면 작품 평점만 "전체 작품 평균 대비". 평가 5명 미만이면 평균 대신 개수,
   비교 기준은 평가 5명 이상인 작품이 3편 이상일 때만(RT_MIN, RT_BASE) */
const WSC={};let WSC_ALL=null;const RT_MIN=5,RT_BASE=3;
const rsStar=v=>v==null?null:Math.round(+v/2)/10;/* 0~100 → 별 소수 한 자리 */
async function wscLoad(keys){keys=[...new Set((keys||[]).filter(Boolean))].filter(k=>!WSC[k]||WSC[k]._stale);if(!keys.length)return false;keys.forEach(k=>{WSC[k]=Object.assign(WSC[k]||{n:0},{_l:1,_stale:0})});
 try{const r=await rpc('work_board',{keys});(r&&r.items||[]).forEach(x=>{WSC[x.k]=x});WSC_ALL={avg:r&&r.all_avg,n:+(r&&r.all_n)||0};return true}catch(e){return false}}
const wkKey=w=>w?(w.type==='영화'?'movie':'tv')+':'+(+w.id):'';
/* 비교 기준: 배우 맥락이면 그 배우 출연작 평균, 아니면 전체 작품 평균(작품 평점만) */
function rsBaseActing(){const L=((typeof PERF!=='undefined'&&PAGE&&PERF[PAGE.pid])||[]).filter(p=>+p.n>=RT_MIN);return L.length>=RT_BASE?L.reduce((s,p)=>s+ +p.avg,0)/L.length:null}
function rsBaseWorkActor(){const W=(PAGE&&PAGE.kind==='a'&&PAGE.works)||[];const L=W.map(w=>WSC[wkKey(w)]).filter(x=>x&&+x.n>=RT_MIN);return L.length>=RT_BASE?L.reduce((s,x)=>s+ +x.avg,0)/L.length:null}
function rsBaseWorkAll(){return WSC_ALL&&WSC_ALL.n>=RT_BASE&&WSC_ALL.avg!=null?+WSC_ALL.avg:null}
function rsDelta(avg,base,label){if(avg==null||base==null)return '';const d=Math.round((+avg-base)/2)/10;return `<span class="rs-d${d>0?' up':d<0?' dn':''}">${esc(label)} 평균 대비 ${d>0?'+':d<0?'−':'±'}${Math.abs(d).toFixed(1)}</span>`}
/* 한 줄: "연기 평점 ★4.3 김선호 출연작 평균 대비 +0.3" 또는 "연기 평가 3개" */
function rsLine(name,n,avg,base,label){n=+n||0;if(!n)return '';if(n<RT_MIN)return `<span class="rs-l"><span class="rs-k">${name}</span><span class="rs-c">평가 ${fmt(n)}개</span></span>`;
 return `<span class="rs-l"><span class="rs-k">${name}</span><b class="num">★${rsStar(avg).toFixed(1)}</b>${rsDelta(avg,base,label)}</span>`}
function rsMine(perfMy,workMy){const a=[];if(perfMy!=null)a.push(`연기 ★${rsStar(perfMy).toFixed(1)}`);if(workMy!=null)a.push(`작품 ★${rsStar(workMy).toFixed(1)}`);return a.length?`<span class="rs-l me"><span class="rs-k">내 평가</span>${a.join(', ')}</span>`:''}
/* 필모 한 작품의 두 평점(배우 페이지) */
function rsWorkLines(w){const pf=typeof perfOf==='function'&&PAGE?perfOf(PAGE.pid,w):null,ws=WSC[wkKey(w)]||{},lb=`${dnS(PAGE.name||'')} 출연작`;
 const h=rsLine('연기 평점',pf&&pf.n,pf&&pf.avg,rsBaseActing(),lb)+rsLine('작품 평점',ws.n,ws.avg,rsBaseWorkActor(),lb)+rsMine(pf&&pf.my,ws.my);return h?`<span class="rs-ws">${h}</span>`:''}
/* 별 입력 칸 */
function rsInput(kind,val,label){const v=+val||0;return `<div class="rs-in" role="slider" tabindex="0" aria-label="${esc(label)}" aria-valuemin="0.5" aria-valuemax="5" aria-valuenow="${v/20}" data-rs="${kind}" data-v="${v}"><span class="rs-bg" aria-hidden="true">★★★★★</span><span class="rs-fg" aria-hidden="true" style="width:${v}%">★★★★★</span></div><b class="rs-n num">${v?(v/20).toFixed(1):''}</b>`}
/* 작품 화면 평가 카드: 작품 평점은 늘, 연기 평점은 배우 페이지에서 연 작품(fw)일 때만 */
function wkRateHTML(d,fw,i){if(!d||d._sn||d.year&&+d.year>NOW_Y)return '';const k=d.media+':'+d.id,ws=WSC[k]||{},actor=!!fw&&PAGE&&PAGE.kind==='a',lb=actor?`${dnS(PAGE.name||'')} 출연작`:'전체 작품';
 const wBase=actor?rsBaseWorkActor():rsBaseWorkAll();
 let h=`<div class="wk-rate no-xl"><div class="rs-row"><div class="rs-q">《${esc(d.title)}》 작품, 몇 점?</div><div class="rs-box">${rsInput('work',ws.my,`${d.title} 작품 평점`)}</div><div class="rs-sum">${rsLine('작품 평점',ws.n,ws.avg,wBase,lb)||'<span class="rs-c">아직 작품 평가가 없어요</span>'}</div></div>`;
 const fAired=fw&&(fw.year?+fw.year<=NOW_Y:+fw.votes>0);
 if(actor&&fAired){const pf=typeof perfOf==='function'?perfOf(PAGE.pid,fw):null,c=crClean(fw.ch||''),ch=c?chS(c):'',nm=dnS(PAGE.name||'');
  h+=`<div class="rs-row"><div class="rs-q">${esc(nm)} 님의 ${ch?esc(ch)+' ':''}연기, 몇 점?</div><div class="rs-box">${rsInput('perf',pf&&pf.my,`${nm} 님의 ${ch} 연기 평점`)}</div><div class="rs-sum">${rsLine('연기 평점',pf&&pf.n,pf&&pf.avg,rsBaseActing(),lb)||'<span class="rs-c">아직 연기 평가가 없어요</span>'}</div>
   <div class="rs-rv"><input type="text" id="rsRv${i}" maxlength="200" placeholder="이 연기 한줄평(선택)" value="${esc((pf&&pf.my_review)||'')}"><button class="b sm" data-act="rs-rv" data-i="${i}">${pf&&pf.my_review?'고치기':'남기기'}</button></div></div>`}
 return h+'</div>'}
/* 작품 화면이 열리면 그 작품 평점을 받아 다시 그림(한 번만) */
(function(){if(typeof renderWorkSheet!=='function')return;const f=renderWorkSheet;renderWorkSheet=function(){const r=f.apply(this,arguments);const d=typeof WK!=='undefined'&&WK;if(d){const k=d.media+':'+d.id;if(!WSC[k])wscLoad([k]).then(ok=>{if(ok&&WK&&WK.media+':'+WK.id===k)renderWorkSheet()/* 12/22: 옛 f를 부르면 나중에 덧붙인 칸(볼 수 있는 곳)이 빠졌음 */})}return r}})();
async function rsSave(el,v){if(needLogin()){renderWorkSheet();return}const kind=el.dataset.rs,d=typeof WK!=='undefined'&&WK;if(!d)return;
 try{if(kind==='work'){const r=await rpc('rate_work',{med:d.media,tid:+d.id,ttl:d.title,yr:d.year?+d.year:null,sc:v});WSC[d.media+':'+d.id]=Object.assign(WSC[d.media+':'+d.id]||{},{_stale:1});await wscLoad([d.media+':'+d.id]);toast(`《${d.title}》 작품 평점 ★${(v/20).toFixed(1)}을 남겼어요`)}
  else{const {fw,i}=workFw(d);if(!fw)return;const pf=perfOf(PAGE.pid,fw),rv=(document.getElementById('rsRv'+i)||{}).value;const r=await rpc('rate_perf',{pid:PAGE.pid,med:fw.type==='영화'?'movie':'tv',tid:fw.id,ttl:fw.title,yr:fw.year?+fw.year:null,chr:fw.ch||'',sc:v,rv:(rv!=null?rv:(pf&&pf.my_review)||'').trim()});await loadPerf(PAGE.pid);toast(`${dnS(PAGE.name)} 님의 연기 평점 ★${(v/20).toFixed(1)}을 남겼어요`)}
  renderWorkSheet()}catch(e){toast(errMsg(e))}}
function rsPick(el,x){const r=el.getBoundingClientRect();let v=Math.ceil(Math.max(0,Math.min(1,(x-r.left)/r.width))*10)*10;if(v<10)v=10;return v}
document.addEventListener('click',e=>{const el=e.target.closest('.rs-in');if(!el)return;e.preventDefault();const v=rsPick(el,e.clientX);el.dataset.v=v;const fg=el.querySelector('.rs-fg');if(fg)fg.style.width=v+'%';const n=el.parentElement.querySelector('.rs-n');if(n)n.textContent=(v/20).toFixed(1);rsSave(el,v)});
document.addEventListener('keydown',e=>{const el=e.target.closest&&e.target.closest('.rs-in');if(!el)return;let v=+el.dataset.v||0;if(e.key==='ArrowRight'||e.key==='ArrowUp')v=Math.min(100,v+10);else if(e.key==='ArrowLeft'||e.key==='ArrowDown')v=Math.max(10,v-10);else if(e.key==='Enter'){rsSave(el,v||10);return}else return;e.preventDefault();el.dataset.v=v;el.setAttribute('aria-valuenow',v/20);el.querySelector('.rs-fg').style.width=v+'%';const n=el.parentElement.querySelector('.rs-n');if(n)n.textContent=(v/20).toFixed(1)});
/* 한줄평: 연기 별점을 먼저 골라야 저장 */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="rs-rv"]');if(!b)return;e.preventDefault();if(needLogin())return;const d=WK;const {fw,i}=workFw(d);if(!fw)return;const pf=perfOf(PAGE.pid,fw);const el=document.querySelector('#wkBox .rs-in[data-rs="perf"]'),v=+(el&&el.dataset.v)||(pf&&pf.my)||0;
 if(!v){toast('먼저 연기 별점을 골라 주세요');return}const rv=((document.getElementById('rsRv'+i)||{}).value||'').trim();
 try{await rpc('rate_perf',{pid:PAGE.pid,med:fw.type==='영화'?'movie':'tv',tid:fw.id,ttl:fw.title,yr:fw.year?+fw.year:null,chr:fw.ch||'',sc:v,rv});await loadPerf(PAGE.pid);toast(rv?'한줄평을 남겼어요. 팬 라운지에 모여요':'한줄평을 지웠어요');renderWorkSheet()}catch(err){toast(errMsg(err))}});
