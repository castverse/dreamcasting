/* @load 20261223-0800 나 탭 네 칸: 내 캐스팅, 내 최애, 내 광고판, 촉과 리그(12/23 David, 시안 42번 A안) */
/* 광고판은 촉과 성격이 달라(포인트를 쓰는 곳) 따로 한 칸. 칸 이름과 나누기는 live_me3.js(M3_T, m3Sec), 여기는 새 카드만 그림
   #m4Ad 내 광고판 칸(다음 기회, 내 광고, 포인트), #m4Lg 촉과 리그 칸의 내 리그 팀. 예전 내 팬 광고판 카드(#meAd)는 만들지 않음 */
const M4={lg:null,at:0,ld:false,fd:null,ads:0};
adMeCard=async function(){};
const m4In=k=>M3.k==='home'||M3.k===k;
async function m4Load(){if(M4.ld||!USER||!PROF||document.hidden||Date.now()-M4.at<60000)return;M4.ld=true;M4.at=Date.now();
 try{const [l,,fd]=await Promise.all([rpc('fl_me').catch(()=>null),adLoad(),fdGet()]);if(l){FLG=l;M4.lg=l}M4.fd=fd;
  const ns=[...((M4.lg&&M4.lg.picks)||[]),...((fd&&fd.days)||[]).slice(0,4)].map(x=>x.name);if(ns.length)await loadNames(ns).catch(()=>{})}catch(e){}M4.ld=false;m3Tick()}
/* ---------- 다음 기회: 광고를 걸 수 있는 가장 가까운 기념일. 마감은 전날 밤 9시(한국 시간), 세상을 떠난 배우는 빼고 ---------- */
const m4Shut=d=>Date.parse(d+'T00:00:00+09:00')-3*36e5;
const m4AdDay=x=>x.kind!=='memorial'&&x.date&&Date.now()<m4Shut(x.date);
const m4Days=()=>((M4.fd&&M4.fd.days)||[]).filter(m4AdDay);
const m4Bid=x=>`data-act="m4bid" data-pid="${+x.pid}" data-n="${esc(x.name)}" data-d="${esc(x.date||'')}"`;
function m4Next(){const x=m4Days().find(d=>d.kind==='birthday')||m4Days()[0];
 if(x){const e=adDayLb(new Date(Date.parse(x.date+'T00:00:00Z')-864e5).toISOString().slice(0,10)),l=adDayLb(x.date);
  return `<div class="m4-nx"><i class="m4-f"${fsPh(x.name)}></i><span><small>다음 기회, ${fdDD(x)}</small><b>${esc(f5Nm(x.name))} ${fdLab(x)}</b><small>${l.m}월 ${l.d}일, 입찰은 ${e.m}월 ${e.d}일 밤 9시까지</small></span></div><button class="ds-btn wide" ${m4Bid(x)}>이날 광고 걸기</button><button class="ds-btn sec wide" data-act="m4bid">다른 자리 고르기</button>`}
 return `<div class="m4-nx"><span><b>최애에게 하루 광고를 선물해요</b><small>배우 페이지는 하루 ${AD_SLOT.actor[1]}P부터, 떨어지면 전부 돌려받아요</small></span></div><button class="ds-btn wide" data-act="m4bid">새 광고 걸기</button>`}
function m4AdHTML(){const m=AD.me;if(!m)return '<div class="me-c"><p class="me-e">불러오는 중</p></div>';if(!m.on)return '<div class="me-c"><p class="me-e">팬 광고판은 곧 열려요</p></div>';
 const L=adRows(),S=L.slice(0,3);
 return `<div class="me-c">${m4Next()}</div>
 <div class="me-c"><header><h3>내 광고</h3>${L.length?`<button class="ds-link" data-act="ad-open">${L.length>3?`${L.length}개 모두 보기`:'광고판 열기'}</button>`:''}</header>${L.length?`<ul class="adr-l">${S.map(r=>adRowHTML(r).replace('data-act="adc-more"','data-act="m4more"')).join('')}</ul>`:'<p class="me-e">아직 건 광고가 없어요</p>'}</div>
 <div class="me-c"><header><h3>포인트</h3><button class="ds-link" data-act="adc-tier">${m.tier?esc(m.tier)+' 서포터':'서포터 등급'}</button></header><p class="m4-pt"><b>${adN(m.points)}</b>P</p><p class="me-e">배역 한 표에 5P, VS 한 판에 2P가 모여요</p><button class="ds-btn sec wide" data-act="m4earn">포인트 모으러 가기</button></div>`}
/* ---------- 내 리그 팀 ---------- */
function m4LgHTML(){const f=M4.lg,P=(f&&f.picks)||[];
 if(!P.length)return `<header><h3>내 리그 팀</h3></header><p class="me-e">배우 5명을 모아 4주 동안 함께 키워요</p><button class="b mck-go" data-act="m4lg">내 팀 꾸리기</button>`;
 return `<header><h3>내 리그 팀</h3><small>${f.rank&&+f.teams>=LOWN?`${fmt(+f.teams||0)}팀 중 ${+f.rank}위`:'순위 집계 전'}, ${fmt(+f.total||0)}점</small></header><div class="m4-tm">${P.slice(0,5).map(x=>`<span><i class="m4-f"${fsPh(x.name)}></i><small>${esc(f5Nm(x.name))}</small></span>`).join('')}${'<span><i class="m4-f m4-no"></i><small>빈자리</small></span>'.repeat(Math.max(0,5-P.length))}</div><button class="b mck-go" data-act="m4lg">리그로 가기</button>`}
/* ---------- 첫 화면 칸 ---------- */
function m4AdTile(pg){const r=m4MyAd(pg);if(!r)return '<span class="m4-tl">첫 광고 걸기</span>';const n=adRows().filter(x=>x.g===0).length;return `<span class="m4-tl">${n>1?`${r.s} 외 ${n-1}개`:r.s}</span>`}
function m4GameTile(pg){const r=m3Num(/(\d+)\s*%/,pg.querySelector('#meCk'));return r?`<span class="m3-big">${r}<small>% 적중</small></span>`:'<span class="m4-tl">촉 걸어 보기</span>'}
/* ---------- 칸 사진(12/23 David, 시안 46번 A안): 네 칸 모두 사진. 광고판은 밤거리 전광판, 촉과 리그는 두 배우를 사선으로 ----------
   전광판에는 배우 사진(TMDB 인물 사진)을 쓰지 않음. 내 광고, 없으면 작품의 공식 장면이나 포스터만
   사진을 못 구하면 빈 문자열을 돌려주고 live_me3.js가 예전 아이콘 칸을 그림 */
function m4MyAd(pg){if(m3Guest(pg)||!AD.me)return null;const L=adRows().filter(r=>r.g===0);return L.find(x=>x.live)||L[0]||null}
const M4B={};/* 작품 장면 주소: 받는 중 null, 없으면 '' */
function m4Back(t){const w=t.work||{};if(w.backdrop)return w.backdrop;const m=/themoviedb\.org\/(tv|movie)\/(\d+)/.exec(w.tmdb||'');if(!m)return '';
 if(!(t.id in M4B)){M4B[t.id]=null;wdetail(m[1],+m[2]).then(d=>{M4B[t.id]=(d&&d.backdrop)||''}).catch(()=>{M4B[t.id]=''}).then(()=>m3Tick())}return M4B[t.id]}
/* 전광판에 걸 작품: 최애 작품, 최애 배우의 출연작, 요즘 화제작 순. 내 캐스팅 칸과 같은 작품은 피함 */
function m4AdWork(pg){const T=TOPICS.filter(t=>t.work&&hubPoster(t));if(!T.length)return null;
 const id=u=>String(u||'').split('/').pop(),cast=id(m3Bg('cast',pg)),F=favAll(),W=F.filter(x=>x.k==='w').map(x=>x.ref),A=new Set(F.filter(x=>x.k==='a').map(x=>x.label));
 const own=t=>(t.work.cast||[]).some(c=>A.has(c.name)),hot=[...T].sort((a,b)=>c2Heat(b)-c2Heat(a));
 return [...T.filter(t=>W.includes(String(t.id))),...(A.size?hot.filter(own):[]),...hot].find(t=>id(hubPoster(t))!==cast)||null}
const m4Url=u=>`style="background-image:url('${String(u).replace(/'/g,'%27')}')"`;
const M4_CITY='<svg class="m4-city" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="m4sky" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#57432c"/><stop offset=".5" stop-color="#2a2320"/><stop offset="1" stop-color="#121214"/></radialGradient></defs><path fill="url(#m4sky)" d="M0 0h100v100H0z"/><path fill="#0e0e10" d="M0 100V70h9v-8h11v11h9v-7h13v10h10V64h9v12h11v-8h13v8h7v-9h8v33z"/><path fill="#e6b968" opacity=".5" d="M11 66h1.4v2H11zM16 71h1.4v2H16zM32 71h1.4v2H32zM55 69h1.4v2H55zM76 73h1.4v2H76zM94 71h1.4v2H94z"/><path fill="#4a453d" d="M29 64h4v36h-4zM67 64h4v36h-4z"/><path fill="#ffe9bd" d="M23 21h7v2.6h-7zM46.5 21h7v2.6h-7zM70 21h7v2.6h-7z"/></svg>';
function m4Board(pg){const r=m4MyAd(pg);let h='',bg='';
 if(r){const c=r.c?adCrShow(r.c):{},im=c.img&&c.img_kind==='poster'?c.img:c.img&&c.img_kind==='fanart'?SB_URL+'/storage/v1/object/public/fanart/'+String(c.img).split('/').map(encodeURIComponent).join('/'):'';
  bg=` style="background:${AD_BG[c.bg||0]}"`;h=`<b>${esc(c.txt||'내 팬 광고')}</b>${im?`<i class="nc-keep" ${m4Url(im)}></i>`:''}`}
 else{const t=m4AdWork(pg);if(!t)return '';const u=m4Back(t);
  h=u?`<i class="nc-keep m4-full" ${m4Url(ckSz(u,'w780'))}></i>`:`<b>이 자리에<br>내 광고</b><i class="nc-keep" ${m4Url(ckSz(hubPoster(t),'w342'))}></i>`}
 return `${M4_CITY}<span class="m4-bd"${bg}>${h}</span>`}
/* 촉과 리그의 두 사람: 결과를 기다리는 내 촉(내가 고른 쪽만 컬러), 내 리그 팀 두 명, 열린 배우 촉, 리그에서 모실 수 있는 배우 순. 열린 촉은 다른 화면이 이미 받은 것만 씀 */
function m4Duo(pg){const has=(a,b)=>a&&b&&a!==b&&ckPhoto(a)&&ckPhoto(b),two=L=>{const P=L.map(x=>x.name).filter(n=>ckPhoto(n));return has(P[0],P[1])?[P[0],P[1],'']:null};
 if(!m3Guest(pg)){const m=((PM.mine&&PM.mine.bets)||[]).find(x=>!x.result&&CK_DUEL.includes(x.kind)&&has(x.na,x.nb));if(m)return [m.na,m.nb,m.side==='a'?'b':'a'];
  const P=two((M4.lg&&M4.lg.picks)||[]);if(P)return P}
 const L=(PM.list&&PM.list.length?PM.list:C4.pm||[]).find(x=>ckType(x)==='duel'&&new Date(x.closes_at)>Date.now()&&has(x.a.name,x.b.name));if(L)return [L.a.name,L.b.name,''];
 const fv=favAll().map(x=>x.label);return two((FS.sug||[]).filter(x=>!fv.includes(x.name)))}
async function m4DuoLoad(){if(M4.ph||document.hidden)return;M4.ph=1;
 try{const B=((PM.mine&&PM.mine.bets)||[]).filter(x=>!x.result&&CK_DUEL.includes(x.kind)).slice(0,4).flatMap(x=>[x.na,x.nb]);
  await Promise.all([fsSug(),B.length?loadNames(B):0]);m3Tick()}catch(e){}}
/* 아직 최애가 없으면 조명만 켜진 빈 액자. 다른 배우를 내 최애처럼 보이지 않게 함 */
const m4FavE=()=>'<span class="m4-sil"><em>+</em></span>';
function m4Pair(pg){m4DuoLoad();const d=m4Duo(pg);if(!d)return '';const s=(n,k)=>`<span class="m4-d ${k}${d[2]===k?' off':''}"><i class="nc-keep" ${m4Url(ckPhoto(n,'w342'))}></i></span>`;
 return s(d[0],'a')+s(d[1],'b')+'<svg class="m4-cut" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M60 0L40 100"/></svg>'}
function m4Scene(k,pg){try{return k==='ad'?m4Board(pg):k==='game'?m4Pair(pg):k==='fav'&&!m3FavN()?m4FavE():''}catch(e){return ''}}
/* 칸 아래 한 줄 */
function m4Sub(k,pg,s){if(m3Guest(pg))return s;if(k==='game'&&M4.lg&&M4.lg.rank&&+M4.lg.teams>=LOWN&&(M4.lg.picks||[]).length)return `리그 ${fmt(+M4.lg.teams||0)}팀 중 ${+M4.lg.rank}위`;
 if(k==='fav'){const n=((M4.fd&&M4.fd.days)||[]).filter(d=>d.kind==='birthday').length;if(n)return `다가오는 생일 ${n}개`}
 if(k==='ad'&&AD.me&&AD.me.on){const x=m4Days().find(d=>d.kind==='birthday');if(x)return `${esc(f5Nm(x.name))} 생일 ${fdDD(x)}`}return s}
/* ---------- 붙이기: 자리는 처음 한 번만, 내용은 달라졌을 때만 ---------- */
(function(){if(!ME3_ON)return;const f=m3Tag;m3Tag=function(pg){
  if(USER&&PROF&&!m3Guest(pg)){m4Load();
   if(!pg.querySelector('#m4Ad'))pg.insertAdjacentHTML('beforeend','<section id="m4Ad"></section>');
   const ck=pg.querySelector('#meCk');if(ck&&!pg.querySelector('#m4Lg'))ck.insertAdjacentHTML('afterend','<section id="m4Lg" class="me-c mck"></section>');
   const put=(q,h)=>{const e=pg.querySelector(q);if(e&&e._h!==h){e.innerHTML=h;e._h=h}};
   if(m4In('ad'))put('#m4Ad',m4AdHTML());if(m4In('game'))put('#m4Lg',m4LgHTML());
   const pt=pg.querySelector('#mePt b');if(pt&&AD.me&&AD.me.points!=null){const v=fmt(AD.me.points)+'P';if(pt.textContent!==v)pt.textContent=v}}
  return f.apply(this,arguments)}})();
/* 처음 온 게스트: 로그인을 묻지 않고 조용한 게스트 계정으로 바로 엶(12/20 David). 만들지 못하면 예전처럼 저장 시트 */
function m4Guest(){if(typeof gaEnsure!=='function'){adOpen('home');return}toast('광고판을 준비하고 있어요');gaEnsure('ad').then(()=>adOpen('home'))}
/* ---------- 누르기 ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="m4bid"],[data-act="m4more"],[data-act="m4earn"],[data-act="m4lg"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='m4earn'){track('me4_earn',{});rtOpenHash('cast');return}
 if(a==='m4lg'){hashGo('league');return}
 if(a==='m4more'){await adOpen('home');adMore(b.dataset.id);return}
 if(b._w)return;b._w=1;track('me4_bid',{m:{d:b.dataset.d?1:0}});
 try{const p=b.dataset.pid,d=b.dataset.d;await adOpen('bid',p?{kind:'actor',key:p,label:b.dataset.n}:{kind:'actor',key:''});
  if(d&&AD.slot&&String(AD.slot.key)===p){const x=AD.days.find(y=>y.day===d);if(x&&!x.closed&&!x.taken){AD.sel=new Set([d]);adPaint();const o=document.querySelector(`#adCon .adc-day[data-d="${d}"]`),w=o&&o.parentElement;if(w)w.scrollLeft+=o.getBoundingClientRect().left-w.getBoundingClientRect().left-w.clientWidth/2+o.offsetWidth/2}else toast(x?'이날은 이미 마감됐어요. 다른 날을 골라 보세요':'아직 열리지 않은 날이에요. 걸 수 있는 날을 골라 보세요')}}finally{b._w=0}});
