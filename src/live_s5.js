/* ===== 게임 레이어: 판타지 캐스팅 리그(대표 칸) =====
   4주 한 라운드, 배우 5명, 캐스팅 비용 예산 100, 2주차부터 주 1회 영입. 점수는 영입한 뒤에 생긴 것만(광장 표 2점, 1:1 대결 승리 1점, 새 팬 5점)
   거래, 포인트로 예산 사기, 내기는 없음. 가상 매니지먼트이며 실제 소속사와 관계없음 */
let FLG=null,FLGB=null,FLGM=null,FLGQ='';
const FL_TITLES=[[0,'신인 매니저'],[20,'캐스팅 실장'],[60,'매니지먼트 이사'],[150,'스타 메이커'],[400,'전설의 대표']];
const flTitle=p=>{let t=FL_TITLES[0];for(const x of FL_TITLES)if(p>=x[0])t=x;const i=FL_TITLES.indexOf(t),nx=FL_TITLES[i+1];return {t:t[1],next:nx?nx[1]:null,need:nx?nx[0]-p:0}};
async function flLoad(){try{const [m,b]=await Promise.all([rpc('fl_me'),rpc('fl_board',{lim:10})]);FLG=m;FLGB=b||[];const ns=[...((FLG&&FLG.picks)||[]).map(x=>x.name)];if(ns.length)await loadNames(ns).catch(()=>{})}catch(e){}return FLG}
function flDays(iso){const ms=new Date(iso)-Date.now();return ms<=0?0:Math.ceil(ms/864e5)}
function flHTML(){const f=FLG;if(!f)return `<section class="me-c" id="flBox"><header><h3>판타지 캐스팅 리그</h3></header><p class="me-e">불러오는 중</p></section>`;
 const left=100-(+f.used||0),picks=f.picks||[],tt=flTitle(+f.total||0),slots=[...picks,...Array(Math.max(0,5-picks.length)).fill(null)];
 const rule=f.week<=1?'1주차에는 자유롭게 영입하고 내보낼 수 있어요':(f.adds_left?'이번 주 영입 1번 남았어요':'이번 주 영입을 썼어요. 다음 주 월요일에 다시 생겨요');
 return `<section class="me-c" id="flBox"><header><h3>판타지 캐스팅 리그</h3><small>라운드 ${+f.round}, ${+f.week}주차 / 4주, ${flDays(f.ends)}일 남음</small></header>
 <div class="fl-sum"><div><b>${fmt(+f.total||0)}</b><span>내 점수</span></div><div><b>${f.rank?f.rank+'위':'-'}</b><span>${+f.teams||0}팀 중</span></div><div><b>${left}</b><span>남은 예산</span></div></div>
 <p class="fl-title"><b>${esc(tt.t)}</b>${tt.next?` <small>${esc(tt.next)}까지 ${fmt(tt.need)}점</small>`:''}</p>
 <ul class="fl-ros">${slots.map(p=>p?`<li><a class="nm" href="#a/${encodeURIComponent(p.name)}~${+p.pid}">${vsFace(p.name)}<span><b>${esc(dispName(p.name).replace(/\s*\(.*\)$/,''))}</b><small>비용 ${+p.cost}, 영입 뒤 ${fmt(+p.pts||0)}점</small></span></a><button class="b sm" data-act="fldrop" data-pid="${+p.pid}" data-n="${esc(dispName(p.name))}">내보내기</button></li>`
  :`<li class="empty"><span class="face">+</span><span><b>빈 자리</b><small>배우를 영입해 주세요</small></span><button class="b sm buy" data-act="flmkt">영입</button></li>`).join('')}</ul>
 <p class="me-e">${esc(rule)}. 점수는 영입한 뒤에 그 배우가 받은 광장 표(2점), 1:1 대결 승리(1점), 새 팬(5점)이에요. 포인트를 걸거나 예산을 살 수 없어요</p>
 ${picks.length<5?`<button class="b buy fl-go" data-act="flmkt">영입 시장 열기</button>`:''}
 ${(FLGB||[]).length?`<h4 class="s3h4">리그 순위</h4><ol class="fl-board">${FLGB.map(x=>`<li class="${x.me?'me':''}"><b class="num">${+x.rank}</b><a href="#u/${encodeURIComponent(x.nickname)}">${esc(x.nickname)}</a><small>${fmt(+x.pts)}점</small></li>`).join('')}</ol>`:''}
 <p class="fl-note">가상 매니지먼트 게임이에요. 실제 소속사와 관계없어요</p></section>`}
function flPaint(){const box=$('#meMgr');if(!box)return;const o=$('#flBox'),h=flHTML();if(o)o.outerHTML=h;else box.insertAdjacentHTML('afterbegin',h)}
(function(){const f=meMgrHTML;meMgrHTML=function(x){const h=f.apply(this,arguments);setTimeout(()=>{flPaint();flLoad().then(flPaint)},0);return h}})();

/* 영입 시장 시트 */
async function flMarket(q){const el=$('#flSheet');if(!el)return;const list=el.querySelector('.fl-mk');list.innerHTML='<li class="me-e">불러오는 중</li>';
 try{FLGM=await rpc('fl_market',{q:q||null,lim:60})||[]}catch(e){FLGM=[]}await loadNames(FLGM.map(x=>x.name)).catch(()=>{});
 const left=100-((FLG&&+FLG.used)||0),full=FLG&&(FLG.picks||[]).length>=5;
 list.innerHTML=FLGM.map(x=>{const nm=dispName(x.name).replace(/\s*\(.*\)$/,''),no=x.mine||full||x.cost>left;
  return `<li><span class="nm">${vsFace(x.name)}<span><b>${esc(nm)}</b><small>최근 7일 ${fmt(+x.pts7)}점</small></span></span><em class="fl-cost">${+x.cost}</em><button class="b sm${no?'':' buy'}" data-act="fladd" data-pid="${+x.pid}" ${no?'disabled':''}>${x.mine?'내 팀':x.cost>left?'예산 부족':full?'자리 없음':'영입'}</button></li>`}).join('')||'<li class="me-e">찾는 배우가 없어요. 지금 열린 판의 후보 배우만 영입할 수 있어요</li>'}
function flSheet(){if(needLogin())return;let el=$('#flSheet');if(!el){el=document.createElement('div');el.id='flSheet';el.className='s1sh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','영입 시장');document.body.appendChild(el)}
 const left=100-((FLG&&+FLG.used)||0);
 el.innerHTML=`<div class="s1sh-in"><header><h3>영입 시장</h3><button data-act="flx" aria-label="닫기">닫기</button></header>
 <p class="sh-cap">남은 예산 <b>${left}</b>. 캐스팅 비용은 라운드 시작 때 화력 순위로 정해져요(30, 24, 18, 12, 8)</p>
 <input class="fl-q" id="flQ" placeholder="배우 이름으로 찾기" aria-label="배우 이름으로 찾기" value="${esc(FLGQ)}"><ul class="fl-mk"></ul></div>`;
 el.classList.add('on');flMarket(FLGQ);track('fl_market',{})}
let FLGQT=0;document.addEventListener('input',e=>{if(e.target.id!=='flQ')return;clearTimeout(FLGQT);FLGQ=e.target.value;FLGQT=setTimeout(()=>flMarket(FLGQ),300)});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="flmkt"],[data-act="fladd"],[data-act="fldrop"],[data-act="flx"]');const sh=$('#flSheet');
 if(!b){if(sh&&e.target===sh)sh.classList.remove('on');return}e.preventDefault();const a=b.dataset.act;
 if(a==='flx'){sh&&sh.classList.remove('on');return}
 if(a==='flmkt'){flSheet();return}
 if(needLogin())return;b.disabled=true;
 try{if(a==='fladd'){FLG=await rpc('fl_add',{pid:+b.dataset.pid});toast('영입했어요');track('fl_add',{});if((FLG.picks||[]).length>=5&&sh)sh.classList.remove('on');else flMarket(FLGQ)}
  else{if(!confirmSoft(b,`${b.dataset.n} 배우를 내보낼까요? 2주차부터는 한 주에 한 명만 새로 영입할 수 있어요`,'한 번 더 누르면 내보내요')){b.disabled=false;return}FLG=await rpc('fl_drop',{pid:+b.dataset.pid});toast('내보냈어요');track('fl_drop',{})}
  try{FLGB=await rpc('fl_board',{lim:10})}catch(x){}await loadNames((FLG.picks||[]).map(x=>x.name)).catch(()=>{});flPaint()}
 catch(x){toast(errMsg?errMsg(x):x.message);b.disabled=false}});
addEventListener('hashchange',()=>{const el=$('#flSheet');if(el)el.classList.remove('on')});
