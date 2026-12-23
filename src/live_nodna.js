/* ===== 12/15 David: 캐스팅 DNA 분석 루트 숨김 =====
   첫 화면 주 길은 "세 개만 골라 주세요"(live_seed.js). 로그인 전 첫 화면(openOnb)과 DNA 분석(dnaOpen, dnaResume)은 열지 않고
   두 갈래 시작(#fstart)을 엶. 코드는 남겨 두고 DNA_ON=true로 되돌릴 수 있음.
   명함은 테스트 결과 대신 실제 표로: 로그인 계정의 표가 CARD_MIN개를 넘으면 user_taste(축, 원작파, 스타파)로 나 탭 명함을 만듦.
   예전에 분석을 한 기기의 명함(dc_dna.card)은 표가 모자랄 때만 보여 줌 */
const DNA_ON=false,CARD_MIN=10;
(function(){if(DNA_ON)return;
 if(typeof openOnb==='function'){const f=openOnb;openOnb=function(){if(typeof USER!=='undefined'&&USER)return f.apply(this,arguments);
  if(document.getElementById('fstart')||(typeof FS!=='undefined'&&FS.on))return;try{sessionStorage.setItem('dc_onb_ss','1')}catch(e){}
  if(typeof fsOpen==='function'){try{fsOpen('home')}catch(e){}}}}
 if(typeof dnaOpen==='function')dnaOpen=async function(){if(typeof fsOpen==='function')fsOpen('home')};
 if(typeof dnaResume==='function')dnaResume=function(){try{sessionStorage.removeItem('dc_dna_st')}catch(e){}return false};
 try{sessionStorage.removeItem('dc_dna_go')}catch(e){}})();
/* 실제 표로 만든 명함 */
const VC={d:null,at:0,busy:null};
function vcLoad(){if(typeof USER==='undefined'||!USER)return Promise.resolve(null);if(VC.d&&Date.now()-VC.at<300000)return Promise.resolve(VC.d);if(VC.busy)return VC.busy;
 VC.busy=rpc('my_user_taste',{}).then(d=>{VC.d=d||null;VC.at=Date.now();VC.busy=null;return VC.d}).catch(()=>{VC.busy=null;return null});return VC.busy}
function vcCard(t){if(!t||!t.code||(+t.votes_n||0)<CARD_MIN)return null;const v=[+t.wc||0,+t.ld||0,+t.mp||0,+t.ga||0];
 const AX=typeof RTAX!=='undefined'?RTAX:[['온도','W','다정','C','냉정'],['빛','L','밝음','D','그늘'],['무기','M','머리','P','몸'],['향하는 곳','G','지킨다','A','차지한다']];
 const qd=((+t.orig||0)>0?'O':'N')+((+t.star||0)>0?'S':'G'),Q=(typeof DNA_QD!=='undefined'&&DNA_QD[qd])||['','',''];
 const nm=(typeof RT16!=='undefined'&&RT16[t.code])||t.code,sc=x=>Math.round(50+50*Math.min(1,Math.abs(x)));
 return {code:t.code,nm,dir:Q[1],spec:Q[2],how:`실제 표 ${+t.votes_n}개로 읽음`,ax:v.map((x,i)=>[x>=0?AX[i][1]:AX[i][3],x>=0?AX[i][2]:AX[i][4],sc(x)]),at:Date.now(),src:'votes'}}
function vcGate(n){/* 표는 넉넉한데 견줄 배우 자료가 모자란 계정 */if((n||0)>=CARD_MIN)return '<div class="vc-gate"><p><b>명함을 읽을 자료가 아직 모자라요</b><span class="vc-s">고른 배우를 같은 배역의 다른 후보와 견줄 자료를 모으고 있어요. 다른 배역을 몇 개 더 고르면 빨라져요</span></p></div>';const k=Math.max(0,Math.min(CARD_MIN,n||0));return `<div class="vc-gate"><p><b>표 ${CARD_MIN}개를 모으면 내 캐스팅 명함이 열려요</b><span class="vc-s">실제로 고른 배역과 배우로 끌리는 배역의 결과 캐스팅 스타일을 읽어요</span></p><div class="vc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${CARD_MIN}" aria-valuenow="${k}"><i style="width:${k/CARD_MIN*100}%"></i></div><small>${k} / ${CARD_MIN}표</small></div>`}
if(!DNA_ON&&typeof dnaMeMount==='function'){const old=dnaMeMount;dnaMeMount=function(){
 const pg=document.querySelector('.pg.user');
 if(pg&&pg.dataset.me==='0')return;/* 남의 프로필에는 내 명함을 붙이지 않음 */
 if(pg&&!pg.querySelector('#meDna')){const after=pg.querySelector('#meNew')||pg.querySelector('.c2me')||pg.firstElementChild;if(!after)return;
  const w=document.createElement('section');w.id='meDna';w.className='me-dna';w.innerHTML='<h3>내 캐스팅 명함</h3><p class="fs-wait">표를 읽는 중이에요</p>';after.insertAdjacentElement('afterend',w);
  vcLoad().then(t=>{if(!w.isConnected)return;const C=vcCard(t);let o=null;try{o=JSON.parse(localStorage.getItem('dc_dna')||'null')}catch(e){}
   const anon=typeof cvGuestAcct==='function'&&cvGuestAcct();
   if(C){w.innerHTML=`<h3>내 캐스팅 명함</h3>${dnaCardHTML(C,{ctx:'me',tier:anon?'guest':'full'})}<p class="dnc-hint">실제로 고른 표 ${+t.votes_n}개로 읽었어요. 표가 쌓일수록 더 정확해져요${PROF&&!PROF.avatar&&!anon?'. 사진 칸을 누르면 명함 사진을 넣을 수 있어요':''}</p>`;if(typeof dnaWalletUp==='function')try{dnaWalletUp({card:C})}catch(e){}}
   else if(o&&o.card){w.innerHTML=`<h3>내 캐스팅 명함</h3>${dnaCardHTML(o.card,{ctx:'me',tier:anon?'guest':'full'})}${vcGate(t&&t.votes_n)}`}
   else w.innerHTML=`<h3>내 캐스팅 명함</h3>${vcGate(t&&t.votes_n)}`});return}
 const lg=document.querySelector('.pg.melogin');
 if(lg&&!lg.querySelector('#meDna')){let o=null;try{o=JSON.parse(localStorage.getItem('dc_dna')||'null')}catch(e){}if(o&&o.card)return old.apply(this,arguments);
  const n=(typeof pend==='function'?pend().length:0),ics=lg.querySelector('.ml-ics');const w=document.createElement('section');w.id='meDna';w.className='me-dna';
  w.innerHTML=`<h3>내 캐스팅 명함</h3><div class="vc-gate"><p><b>계정으로 표 ${CARD_MIN}개를 모으면 명함이 열려요</b><span class="vc-s">${n?`이 기기에서 고른 ${n}표는 로그인하면 계정으로 옮겨져요`:'게스트로 고른 표도 로그인하면 계정으로 옮겨져요'}</span></p></div>`;
  if(ics)ics.insertAdjacentElement('afterend',w);else lg.appendChild(w)}};}
