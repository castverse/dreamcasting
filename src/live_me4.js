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
  return `<div class="m4-nx"><i class="m4-f"${fsPh(x.name)}></i><span><small>다음 기회, ${fdDD(x)}</small><b>${esc(dnS(x.name))} ${fdLab(x)}</b><small>${l.m}월 ${l.d}일, 입찰은 ${e.m}월 ${e.d}일 밤 9시까지</small></span></div><button class="ds-btn wide" ${m4Bid(x)}>이날 광고 걸기</button><button class="ds-btn sec wide" data-act="m4bid">다른 자리 고르기</button>`}
 return `<div class="m4-nx"><span><b>최애에게 하루 광고를 선물해요</b><small>배우 페이지는 하루 ${AD_SLOT.actor[1]}P부터, 떨어지면 전부 돌려받아요</small></span></div><button class="ds-btn wide" data-act="m4bid">새 광고 걸기</button>`}
function m4AdHTML(){const m=AD.me;if(!m)return '<div class="me-c"><p class="me-e">불러오는 중</p></div>';if(!m.on)return '<div class="me-c"><p class="me-e">팬 광고판은 곧 열려요</p></div>';
 const L=adRows(),S=L.slice(0,3);
 return `<div class="me-c">${m4Next()}</div>
 <div class="me-c"><header><h3>내 광고</h3>${L.length?`<button class="ds-link" data-act="ad-open">${L.length>3?`${L.length}개 모두 보기`:'광고판 열기'}</button>`:''}</header>${L.length?`<ul class="adr-l">${S.map(r=>adRowHTML(r).replace('data-act="adc-more"','data-act="m4more"')).join('')}</ul>`:'<p class="me-e">아직 건 광고가 없어요. 첫 광고를 걸면 여기에 모여요</p>'}</div>
 <div class="me-c"><header><h3>포인트</h3><button class="ds-link" data-act="adc-tier">${m.tier?esc(m.tier)+' 서포터':'서포터 등급'}</button></header><p class="m4-pt"><b>${adN(m.points)}</b>P</p><p class="me-e">배역 한 표에 5P, VS 한 판에 2P가 모여요</p><button class="ds-btn sec wide" data-act="m4earn">포인트 모으러 가기</button></div>`}
/* ---------- 내 리그 팀 ---------- */
function m4LgHTML(){const f=M4.lg,P=(f&&f.picks)||[];
 if(!P.length)return `<header><h3>내 리그 팀</h3></header><p class="me-e">배우 5명을 모아 4주 동안 함께 키워요</p><button class="b mck-go" data-act="m4lg">내 팀 꾸리기</button>`;
 return `<header><h3>내 리그 팀</h3><small>${f.rank?`${fmt(+f.teams||0)}팀 중 ${+f.rank}위`:'순위 집계 전'}, ${fmt(+f.total||0)}점</small></header><div class="m4-tm">${P.slice(0,5).map(x=>`<span><i class="m4-f"${fsPh(x.name)}></i><small>${esc(dnS(x.name))}</small></span>`).join('')}${'<span><i class="m4-f m4-no"></i><small>빈자리</small></span>'.repeat(Math.max(0,5-P.length))}</div><button class="b mck-go" data-act="m4lg">리그로 가기</button>`}
/* ---------- 첫 화면 칸 ---------- */
function m4AdTile(pg){if(m3Guest(pg)||!AD.me)return '<span class="m3-big m3-e">첫 광고 걸기</span>';
 const L=adRows().filter(r=>r.g===0),r=L.find(x=>x.live)||L[0];if(!r)return '<span class="m3-big m3-e">첫 광고 걸기</span>';
 return `<span class="m4-mini" style="background:${AD_BG[(r.c&&r.c.bg)||0]}">${esc((r.c&&r.c.txt)||'내 팬 광고')}</span><span class="m4-tl">${L.length>1?`${r.s} 외 ${L.length-1}개`:r.s}</span>`}
function m4GameTile(pg){const r=m3Num(/(\d+)\s*%/,pg.querySelector('#meCk')),P=(M4.lg&&M4.lg.picks)||[];
 return `${P.length?`<span class="m3-ph m4-ph">${P.slice(0,5).map(x=>`<i${fsPh(x.name)}></i>`).join('')}</span>`:''}${r?`<span class="m3-big">${r}<small>% 적중</small></span>`:'<span class="m3-big m3-e">촉 걸어 보기</span>'}`}
/* 칸 아래 한 줄 */
function m4Sub(k,pg,s){if(m3Guest(pg))return s;if(k==='game'&&M4.lg&&M4.lg.rank&&(M4.lg.picks||[]).length)return `리그 ${fmt(+M4.lg.teams||0)}팀 중 ${+M4.lg.rank}위`;
 if(k==='fav'){const n=((M4.fd&&M4.fd.days)||[]).filter(d=>d.kind==='birthday').length;if(n)return `다가오는 생일 ${n}개`}
 if(k==='ad'&&AD.me&&AD.me.on){const x=m4Days().find(d=>d.kind==='birthday');if(x)return `${esc(dnS(x.name))} 생일 ${fdDD(x)}`}return s}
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
