/* ===== 12/17 David: 처음 탐색하는 유저가 표 9개를 내면 캐스팅 DNA 분석 제안 팝업 (시안 "첫 방문 동선" 5번) =====
   표는 이 기기에 (배역, 고른 후보)로 남김(localStorage dc_vlog, 게스트 체험 표와 로그인 표 모두).
   9개가 모이면 어느 화면이든 진행 중인 흐름(화제 판, 시작 화면, 다른 시트)이 끝난 뒤 한 번 팝업(dc_dna9).
   "분석 보기"는 votes_dna(352)로 그 표들의 배역 유형과 후보 연기 결을 받아 기존 DNA 리포트(정리 화면, 스토리 4장, 얼마나 맞았나요)를 그대로 보여 줌.
   리포트 끝의 로그인 카드(이어 가는 방법)는 보여 주지 않고 "캐스팅 계속하기"로 닫음(12/17 로그인 질문 숨김). 되돌리기 DNA9_ON=false */
/* 12/18 David: 리포트 기준 배역 표 6개(적응형 출제 전제), 팝업 없이 바로 분석 연출(live_first.js 진행 막대가 차면) */
const DNA9_ON=true,DNA9_N=6;
function dn9Log(){try{return JSON.parse(localStorage.getItem('dc_vlog')||'[]')}catch(e){return[]}}
(function(){if(!DNA9_ON||typeof track!=='function')return;const T=track;
 track=function(k,o){try{if((k==='vote_done'||k==='guest_vote')&&o&&o.r&&o.c&&!(o.m&&o.m.after_login)){const a=dn9Log().filter(x=>+x.r!==+o.r);const sh=typeof prefShown==='function'?prefShown(o):null;a.push({r:+o.r,c:+o.c,at:Date.now(),...(sh?{s:sh}:{})});localStorage.setItem('dc_vlog',JSON.stringify(a.slice(-40)));setTimeout(dn9Check,2200)}}catch(e){}return T.apply(this,arguments)}})();
/* 12/21: 첫 리포트를 못 받은 기기(잠김)는 기록이 있어도 다시 시도 */
function dn9Lk(){return typeof opLocked==='function'&&opLocked()}
function dn9Seen(){try{return !!localStorage.getItem('dc_dna9')&&!dn9Lk()}catch(e){return true}}
/* 12/28: 데스크탑의 고른 뒤 화면(DT.a)에서는 "리포트 보기"를 누를 때까지 기다림. 그 화면은 #dkPeek를 숨겨 두고 그려서, 안 보인다고 여기고 리포트를 먼저 띄웠음 */
function dn9Busy(){if(document.hidden||typeof DT!=='undefined'&&DT.on&&DT.a)return true;return [...document.querySelectorAll('#dna,#dn9,#gate,#onb,.hot-ov,.fs-ov,#fstart,#dSheet.in,#dkPeek')].some(e=>!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden')}
let DN9_T=null;
async function dn9Check(){if(!DNA9_ON||dn9Seen())return;const L=dn9Log();if(L.length<DNA9_N)return;
 /* 못 받아서 둘러보기를 고른 사람에게 표마다 다시 띄우지 않음. 새로 들어올 때(새 세션) 다시 시도 */
 try{if(!dn9Lk()&&sessionStorage.getItem('dc_dna9_f'))return}catch(e){}
 /* 처음 탐색하는 사람만: 이미 분석을 받은 기기, 표가 많이 쌓인 계정은 제외 */
 try{const o=JSON.parse(localStorage.getItem('dc_dna')||'null');if(o&&o.card&&!dn9Lk()){localStorage.setItem('dc_dna9','had');return}}catch(e){}
 if(typeof USER!=='undefined'&&USER&&typeof vcLoad==='function'){try{const t=await vcLoad();if(t&&(+t.votes_n||0)>40){localStorage.setItem('dc_dna9','veteran');if(dn9Lk()){opUnlock('veteran');FST.on=false;fstHud()}return}}catch(e){}}
 if(dn9Busy()){clearTimeout(DN9_T);DN9_T=setTimeout(dn9Check,2000);return}
 track('dna9_auto',{m:{n:L.length}});dn9Run()}
function dn9Pop(n){if(document.getElementById('dn9'))return;try{localStorage.setItem('dc_dna9',String(Date.now()))}catch(e){}
 const w=document.createElement('div');w.id='dn9';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label','캐스팅 DNA 분석 제안');
 w.innerHTML=`<div class="dn9-bg" data-act="dn9-later"></div><div class="dn9-card"><div class="dn9-mk" aria-hidden="true"><svg viewBox="-60 -60 120 120"><path d="${dn9Wave()}" fill="#FF7A1A" stroke="#F4F1E8" stroke-width="4"/><text x="0" y="-2" text-anchor="middle">DNA</text><text class="q" x="26" y="22" text-anchor="middle">?</text></svg></div>
  <p class="dn9-n"><b class="num">${n}</b>표가 모였어요</p><p class="dn9-h" role="heading" aria-level="2">캐스팅 DNA를 분석할 수 있어요</p><p class="dn9-s">내가 고른 배역과 배우 데이터로, 근거와 함께 보여 드려요</p>
  <button class="dn9-go" data-act="dn9-go">분석 보기</button><button class="dn9-later" data-act="dn9-later">나중에</button></div>`;
 document.body.appendChild(w);requestAnimationFrame(()=>w.classList.add('on'));track('dna9_show',{m:{n}})}
function dn9Wave(){let d='';for(let q=0;q<72;q++){const th=q/72*Math.PI*2,r=44*(1+.075*Math.sin(12*th));d+=(q?'L':'M')+(Math.cos(th)*r).toFixed(1)+' '+(Math.sin(th)*r).toFixed(1)}return d+'Z'}
function dn9Close(){const w=document.getElementById('dn9');if(w)w.remove()}
async function dn9Run(){dn9Close();if(document.getElementById('dna'))return;
 const ov=document.createElement('div');ov.id='dna';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','캐스팅 DNA 분석');ov.innerHTML='<div class="dn-load"><b>내가 고른 표를 모으는 중</b><i></i></div>';document.body.appendChild(ov);document.documentElement.classList.add('dn-on');
 const L=dn9Log();let R=[];
 /* 12/21: 서버가 몰려 3초를 넘기면(500) 실패 화면 전에 두 번 더. 다시 부르면 대부분 0.3초 */
 for(let i=0;i<3;i++){try{R=await rpc('votes_dna',{p_rids:L.map(x=>x.r),p_cids:L.map(x=>x.c)})||[];break}catch(e){R=[];if(i<2)await new Promise(r=>setTimeout(r,i?1800:700))}}
 if(!ov.isConnected)return;
 R=(R||[]).map(r=>({...r,cands:(r.cands||[]).filter(c=>c&&c.name)})).filter(r=>r.pick&&r.cands.length>=2);
 if(R.length<3){ov.innerHTML='<div class="dn-load"><b>잠시 연결이 불안정해요</b><button class="b buy" data-act="dn9-retry">다시 시도</button><button class="lk" data-act="dn9-skip">그냥 둘러볼게요</button></div>';track('dna9_fail',{m:{n:L.length}});return}
 try{await loadNames(R.map(r=>r.pick).slice(0,30))}catch(e){}
 DNA.d={roles:R,vs:[],market:[],fresh:[],recs:{}};DNA.mode='votes';DNA.pick={};R.forEach((r,i)=>{DNA.pick['r'+i]=r.pick});
 DNA.steps=[{k:'calc'},{k:'report'}];DNA.i=0;DNA.maxI=0;DNA.team=[];DNA.seatN=[null,null,null,null,null];DNA.seatLog=[];DNA.fit=null;DNA.bh={};
 /* 본 기록은 리포트를 실제로 받은 뒤에(12/21, 예전엔 받기 전에 남겨 실패하거나 새로고침하면 다시 못 봤음) */
 try{localStorage.setItem('dc_dna9',String(Date.now()))}catch(e){}track('dna9_go',{m:{n:R.length}});dnaPaint()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="dn9-"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act;
 if(a==='dn9-go'||a==='dn9-retry'){if(a==='dn9-retry'){const o=document.getElementById('dna');if(o)o.remove()}dn9Run();return}
 /* 리포트를 못 받은 채 둘러보기: 잠금을 풀고 평소 덱으로. 다음에 새로 들어오면 리포트를 다시 시도 */
 if(a==='dn9-skip'){try{sessionStorage.setItem('dc_dna9_f','1')}catch(x){}const o=document.getElementById('dna');if(o)o.remove();document.documentElement.classList.remove('dn-on');if(typeof opUnlock==='function')opUnlock('report_fail');
  try{FS.on&&fsEnd(false);FST.on=false;fstHud();DECK=[];loadDeck()}catch(x){}hashGo('cast');return}
 if(a==='dn9-later'){track('dna9_later',{});dn9Close()}},true);
/* 표로 만든 리포트는 마지막 "어떻게 이어 갈지 보기"(로그인 카드) 대신 캐스팅으로 돌아감 */
new MutationObserver(()=>{if(DNA.mode!=='votes')return;const b=document.querySelector('#dna .dn-fnx');if(b&&b.dataset.act!=='dna-close'&&b.dataset.act!=='fst-anchor'&&!(typeof FIRST_ON!=='undefined'&&FIRST_ON)){b.dataset.act='dna-close';b.textContent='캐스팅 계속하기 ›'}}).observe(document.documentElement,{childList:true,subtree:true});
setTimeout(dn9Check,4000);
