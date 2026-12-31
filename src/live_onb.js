/* ================= 온보딩: 한 화면 훅, 취향 3개 고르기, 체험 3표 후 로그인 ================= */
const ONB_K='dc_onb',ONB_CATS=[['wn','소설 실사화','📖'],['k2','리메이크 2.0','🔁'],['us2k','한국판','🇰🇷'],['k2us','미국판','🎬'],['k2cn','중국판','🐉'],['k2jp','일본판','🎌']];
function onbGet(){try{return JSON.parse(localStorage.getItem(ONB_K)||'null')}catch(e){return null}}
function onbSet(o){try{localStorage.setItem(ONB_K,JSON.stringify(o))}catch(e){}}
/* 비로그인일 때 고른 배우와 분류로 덱 순서를 다시 매김(로그인 뒤에는 서버 취향이 순서를 정함) */
function onbSort(deck){const o=onbGet();if(USER||!o||!deck||!deck.length)return deck||[];const A=new Set(o.actors||[]),C=new Set(o.cats||[]);
 const sc=d=>(C.has(d.cat)?3:0)+8*Math.min(3,d.roles.reduce((n,r)=>n+r.cands.filter(c=>A.has(c.name)).length,0));
 return deck.map((d,i)=>[d,sc(d),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(x=>x[0])}
let ONB={step:0,actors:[],cats:[]};
function openOnb(){if($('#onb'))return;ONB={step:0,actors:[],cats:[]};const ov=document.createElement('div');ov.id='onb';ov.className='onb';document.body.appendChild(ov);renderOnb();track('onb_open',{})}
function onbPid(n){for(const d of DECK)for(const r of d.roles)for(const c of r.cands)if(c.name===n&&c.pid)return c.pid;return null}
function closeOnb(done){const o=$('#onb');if(o)o.remove();try{sessionStorage.setItem('dc_onb_ss','1')}catch(e){}const cur=onbGet()||{};const pids=ONB.actors.map(onbPid).filter(Boolean);onbSet({...cur,done:true,actors:ONB.actors.length?ONB.actors:cur.actors||[],pids:ONB.actors.length?pids:cur.pids||[],followed:ONB.actors.length?false:cur.followed,cats:ONB.cats.length?ONB.cats:cur.cats||[]});if(USER&&PROF&&pids.length)onbFollow();
 if(done){DECK=onbSort(DECK);DI=0;DR=DECK[0]?firstOpenRole(DECK[0]):0;if(location.hash&&location.hash!=='#')hashGo('');renderDeck();scrollTo({top:0})}track('onb_close',{m:{done:!!done,a:ONB.actors.length,c:ONB.cats.length}})}
function onbFaces(){const seen=new Set(),out=[];const rank=['classic','buzz','chem','seed','user','wild'];
 const cs=DECK.flatMap(d=>d.roles.flatMap(r=>r.cands)).sort((a,b)=>rank.indexOf(a.pick)-rank.indexOf(b.pick));
 for(const c of cs){if(seen.has(c.name)||!IMG['p:'+c.name])continue;seen.add(c.name);out.push(c.name);if(out.length>=12)break}return out}
/* 12/7 David 결정(시안 "캐스트버스 첫 화면 시안" D안): 로그인 전 첫 화면. 장면 다섯 개(캐스팅, VS, 촉, 상상 CF, 리포트)가 5초마다 넘어가고,
   장면마다 큰 기호 하나와 두 줄 제목만 크게. 포스터 월만 배경에 흐리게(12/7 David 결정: 초상권 때문에 첫 화면에 배우 얼굴을 크게 쓰지 않음). 서비스는 아래 글자 한 줄 */
const OH_S=[{m:'캐스팅',k:'CASTING',big:'?',h:'그 역,\n누가 맡아야 할까',s:'실사화와 리메이크, 배역마다 한 표',a:'#FF7A1A'},
 {m:'VS',k:'VS 한판',big:'VS',h:'둘 중 한 명,\n3초면 충분',s:'고르는 순간 모두의 비율이 열려요',a:'#FF7A1A'},
 {m:'촉',k:'PREDICT',big:'촉',h:'모두의 선택을\n맞혀 보세요',s:'맞히면 포인트, 결과는 자동 정산',a:'#FF5C8A'},
 {m:'상상 CF',k:'IMAGINARY CF',big:'CF',h:'내 배우에게\n어울리는 광고',s:'제품을 고르고 카피를 써요',a:'#F5E6C8'},
 {m:'리포트',k:'MY TASTE',big:'DNA',h:'고를수록 보이는\n내 캐스팅 취향',s:'전체 1위와 얼마나 같은지, 나만 아는 배우까지',a:'#E8C25A'}];
let OH={i:0,t:0,tm:null};
function onbHero(ov){const ps=[...new Set(DECK.map(d=>d.vposter||d.poster).filter(Boolean))].slice(0,12);
 const col=(k,sp)=>{const a=ps.filter((_,n)=>n%3===k);const L=a.length?a.concat(a):[];return `<div class="oh-col"><div style="animation-duration:${sp}s;animation-direction:${k===1?'reverse':'normal'}">${L.map(u=>`<span style="background-image:url('${esc(u)}')"></span>`).join('')}</div></div>`};
 ov.innerHTML=`<div class="onb-in oh"><div class="oh-wall" aria-hidden="true">${typeof gtaBuild==='function'&&ps.length>=5?'':col(0,60)+col(1,75)+col(2,52)}</div><div class="oh-dim" aria-hidden="true"></div>
  <div class="oh-bars">${OH_S.map(()=>'<i><b></b></i>').join('')}</div>
  <div class="oh-top"><b>CASTVERSE</b><button class="oh-login" data-act="onb-login">로그인</button></div>
  <button class="oh-scene" data-act="onb-hnext" aria-label="다음 장면"><small></small><strong></strong><span class="oh-h"></span><span class="oh-s"></span></button>
  <div class="oh-foot"><nav class="oh-nav" aria-label="서비스">${OH_S.map((x,k)=>`<button data-act="onb-hgo" data-i="${k}">${x.m}</button>`).join('')}</nav>
  <!-- 12/9 David: 처음 온 사람의 세 갈래. 본인(구글), 내 AI 에이전트, 게스트 -->
  <button class="b buy big" data-act="onb-login" id="ohMain">구글로 시작하기</button>
  <button class="b oh-ag" data-act="onb-myai">내 AI 에이전트로 시작<small>Claude, ChatGPT, Gemini</small></button>
  <button class="lk oh-guest" data-act="onb-ai">게스트로 둘러보기</button>
  <p class="oh-legal" hidden>시작하면 <a href="terms.html" target="_blank" rel="noopener">이용약관</a>과 <a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>에 동의하는 것으로 봐요</p></div></div></div>`;
 /* 12/13 David: 첫 화면 배경도 A안(로고 모핑 창 + 3D 포스터 벽) */ try{const w=ov.querySelector('.oh-wall');if(w&&typeof gtaBuild==='function'&&ps.length>=5)gtaBuild(w,ps)}catch(e){}
 if(typeof budHeroLabel==='function')budHeroLabel();
 onbHeroFit();onbHeroSet(0);clearInterval(OH.tm);OH.tm=setInterval(()=>{if(!document.querySelector('#onb .oh')){clearInterval(OH.tm);return}OH.t+=100;if(OH.t>=5000)onbHeroSet((OH.i+1)%OH_S.length);else onbHeroBar()},100)}
/* 12/9: 장면 글이 아래 버튼 묶음(서비스 줄 포함)에 가리지 않게 묶음 높이만큼 띄움 */
function onbHeroFit(){const r=document.querySelector('#onb .oh'),f=r&&r.querySelector('.oh-foot'),sc=r&&r.querySelector('.oh-scene');if(!f||!sc)return;sc.style.bottom=(f.offsetHeight+34)+'px'}
addEventListener('resize',()=>{try{onbHeroFit()}catch(e){}});
function onbHeroBar(){document.querySelectorAll('#onb .oh-bars i').forEach((e,k)=>{e.firstChild.style.width=k<OH.i?'100%':k>OH.i?'0%':Math.round(OH.t/50)+'%'})}
function onbHeroSet(i){const r=document.querySelector('#onb .oh');if(!r)return;OH.i=i;OH.t=0;const x=OH_S[i];r.style.setProperty('--oa',x.a);
 r.querySelector('.oh-scene small').textContent=`0${i+1}  ${x.k}`;r.querySelector('.oh-scene strong').textContent=x.big;r.querySelector('.oh-h').textContent=x.h;r.querySelector('.oh-s').textContent=x.s;
 r.querySelectorAll('.oh-nav button').forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-current',k===i?'true':'false')});
 const sc=r.querySelector('.oh-scene');sc.classList.remove('in');void sc.offsetWidth;sc.classList.add('in');onbHeroBar()}
function renderOnb(){const ov=$('#onb');if(!ov)return;const s=ONB.step,dots=`<div class="onb-dots">${[0,1,2].map(i=>`<i class="${i===s?'on':''}"></i>`).join('')}</div>`;
 if(s===0){onbHero(ov);return}
 if(s==='bud'&&typeof budPickHTML==='function'){ov.innerHTML=budPickHTML();return}
 if(s==='prep'&&typeof budPrep==='function'){budPrep(ov);return}
 if(s===1){const fs=onbFaces();
  ov.innerHTML=`<div class="onb-in onb-taste">${dots}<h2>좋아하는 배우를 골라 주세요</h2>
   <div class="onb-faces">${fs.map(n=>{const on=ONB.actors.includes(n);return `<button class="fc${on?' on':''}" data-act="onb-actor" data-n="${esc(n)}" aria-pressed="${on}"><span style="background-image:url('${esc(IMG['p:'+n])}')"></span><b>${esc(n)}</b>${on?'<i>✓</i>':''}</button>`}).join('')||'<p class="sub">후보를 불러오는 중이에요</p>'}</div>
   <h3>어떤 판이 끌려요?</h3><div class="onb-cats">${ONB_CATS.map(([k,l,ic])=>`<button class="ct${ONB.cats.includes(k)?' on':''}" data-act="onb-cat" data-k="${k}"><span>${ic}</span>${l}</button>`).join('')}</div>
   <div class="onb-foot"><button class="b buy big" data-act="onb-next"${ONB.actors.length||ONB.cats.length?'':' disabled'}>${ONB.actors.length?`${ONB.actors.length}명 골랐어요, 다음`:'다음'}</button><button class="lk" data-act="onb-next">건너뛰기</button></div></div>`;
  if(!fs.length)setTimeout(()=>{if(ONB.step===1)renderOnb()},800);return}
 ov.innerHTML=`<div class="onb-in onb-go">${dots}<h2>첫 3표를 던져 보세요</h2>
  <ol class="onb-how"><li><b>고르고</b>옆으로 넘겨 한 번 탭</li><li><b>확정</b>한 번 더 탭</li><li><b>적중</b>1위를 맞히면 포인트</li></ol><button class="b buy big" data-act="onb-done">시작!</button></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="onb-"]');if(!b)return;const a=b.dataset.act;
 if(a==='onb-next'){if(ONB.ai&&ONB.step===1){ONB.step='prep';renderOnb();return}ONB.step=Math.min(2,ONB.step+1);renderOnb();return}
 if(a==='onb-ai'){if(b.disabled)return;b.disabled=true;(async()=>{let ok=false;try{ok=typeof anonStart==='function'&&await anonStart()}catch(x){console.warn('anon start',x)}b.disabled=false;
  if(ok){ONB.ai=true;ONB.step='bud'}else{const o=onbGet();if(o&&o.done){closeOnb(true);track('onb_start',{m:{ai:false,back:true}});return}ONB.ai=false;ONB.step=1}renderOnb();track('onb_start',{m:{ai:ok}})})();return}
 if(a==='onb-myai'){closeOnb(false);setTimeout(()=>{hashGo('agent')},50);return}
 if(a==='onb-skip'){closeOnb(false);return}
 if(a==='onb-hnext'){onbHeroSet((OH.i+1)%OH_S.length);return}
 if(a==='onb-hgo'){onbHeroSet(+b.dataset.i);return}
 if(a==='onb-login'){closeOnb(false);setTimeout(()=>{try{needLogin()}catch(x){}},50);return}
 if(a==='onb-done'){closeOnb(true);return}
 if(a==='onb-actor'){const n=b.dataset.n,i=ONB.actors.indexOf(n);if(i>=0)ONB.actors.splice(i,1);else if(ONB.actors.length<5)ONB.actors.push(n);else toast('5명까지 고를 수 있어요');renderOnb();return}
 if(a==='onb-cat'){const k=b.dataset.k,i=ONB.cats.indexOf(k);if(i>=0)ONB.cats.splice(i,1);else ONB.cats.push(k);renderOnb();return}});
/* 처음 온 사람: 덱이 준비되면 온보딩을 띄움. #welcome으로 언제든 다시 보기 */
/* 12/9 David: 로그인 안 한 사람은 첫 방문이 아니어도 새로 들어올 때마다 첫 화면(로그인 방법 고르기)부터. 같은 탭에서 한 번 닫으면 그 세션은 다시 띄우지 않음(sessionStorage dc_onb_ss). 공유 주소(#판, #a/배우 등)로 바로 들어온 사람은 그 화면 그대로 */
function onbSeen(){try{return sessionStorage.getItem('dc_onb_ss')==='1'}catch(e){return false}}
function onbMaybe(){if(location.hash==='#welcome'){hashGo('');openOnb();return}
 if(!USER&&!onbSeen()&&curView()==='deck'&&DECK.length)openOnb()}
window.addEventListener('hashchange',()=>{if(location.hash==='#welcome')onbMaybe()});
const ONB_T0=Date.now();setTimeout(function wait(){if(location.hash==='#welcome'||(DECK.length&&curView()==='deck'))onbMaybe();else if(Date.now()-ONB_T0<15000)setTimeout(wait,300)},1000);

/* 체험 투표: 비로그인도 계속 고를 수 있음(12/3 이탈 점검). 표는 기기에 두고, 3표부터 저장 권유는 하되 막지 않음. GUEST_MAX표에서만 로그인 필요 */
const GUEST_MAX=100000;/* 12/15 David: 체험 표 한도 없앰. 저장 권유는 가치가 생기는 순간에만(live_entry.js) */
async function guestPick(t,r,cid){const a=pend().filter(p=>p.rid!==r.id);a.push({tid:t.id,rid:r.id,cid,at:Date.now(),...ezPend(r,cid)});setPend(a);track('guest_vote',{t:t.id,r:r.id,c:cid,m:{n:a.length}});
 const pk=await rpc('role_peek',{rid:r.id,cid}).catch(()=>null);/* 표를 내고 바로 다른 화면으로 옮겼으면 결과 시트를 그 화면 위에 띄우지 않고 다음 배역으로만 넘겨 둠(12/22) */if(curView()!=='deck'||document.body.classList.contains('rt-on')){const q=curRole();if(q&&q.id===r.id)nextRole();return}const me=(r.cands.find(c=>c.id===cid)||{}).name||'';showPeek(r,me,pk,a.length,t)}
/* 12/19 David(시안 캔버스 3번 "고른 뒤 결과 슬라이드업", 디자인 기준 live_ds.css): 내 픽 사진 + 도넛(나와 같은 선택), 후보 막대(내 픽 크림, 나머지 회색),
   옆으로(같은 배우 다른 역)와 깊이(이 판 이야기) 두 보조 버튼, 주 버튼 "다음 배역" 하나. 게스트 체험 표는 서버 집계에 없으므로 화면에서만 한 표 더함
   다른 코드가 쓰는 자리는 그대로: #dkPeek, .peek, data-act peek-x, peek-share, peek-save */
function pkDonut(p,label){const R=34,C=2*Math.PI*R,d=Math.max(0,Math.min(1,p))*C;
 return `<svg class="pk2-dn" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${R}" fill="none" stroke="var(--ds-s3)" stroke-width="10"/><circle cx="42" cy="42" r="${R}" fill="none" stroke="var(--ds-info)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${d} ${C}" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle">${label}</text></svg>`}
function showPeek(r,me,pk,n,t){const gs=gShData(t);const old=$('#dkPeek');if(old)old.remove();
 const tot0=pk?+pk.total||0:0,mine0=pk?+pk.mine||0:0,tot=tot0+1,mine=mine0+1,few=tot<LOWN,pct=x=>tot?Math.round(x/tot*100):0;
 let rows=((pk&&pk.top)||[]).map(x=>({name:x.name,v:+x.v+(x.name===me?1:0)}));if(!rows.some(x=>x.name===me))rows.push({name:me,v:mine});
 rows=rows.sort((a,b)=>b.v-a.v).slice(0,4);const mx=Math.max(1,...rows.map(x=>x.v));
 const ph=nm=>{const u=IMG['p:'+nm];return u?` style="background-image:url('${esc(u)}')"`:` data-i="${esc((nm||'?').slice(0,1))}"`};
 const dn=few?'':pkDonut(mine/tot,`${pct(mine)}%`);
 const same=mine0?`나와 같은 선택 <b class="ds-num">${fmt(mine0)}</b>${mine0>=1?'명':''}`:tot0?'이 배우를 떠올린 첫 번째 팬':'';
 const msg=tot0===0?'이 배역의 첫 캐스팅이에요':few?`${LOWN}표가 모이면 순위가 열려요`:rows[0]&&(rows[0].name===me||rows[0].v===mine)?'지금 1위와 같은 표':`지금 1위 ${esc(dnS?dnS(rows[0].name):rows[0].name)}`;
 const tid=t&&t.id;
 const el=document.createElement('div');el.id='dkPeek';el.className='peek';el.setAttribute('role','dialog');el.setAttribute('aria-label',`${r.ch} 역 결과`);
 el.innerHTML=`<div class="peek-in pk2" data-act="pk2" data-noprs>
  <i class="pk2-grab" aria-hidden="true"></i>
  <p class="ds-sub pk2-ctx">${esc(chS?chS(r.ch):r.ch)} 역</p>
  <div class="pk2-top"><span class="pk2-me"${ph(me)}><em>CAST!</em></span>
   <div class="pk2-sum">${dn}<div><b class="pk2-nm">${dispHTML(me)}</b>${same?`<span class="ds-sub">${same}</span>`:''}<span class="ds-sub">${msg}</span></div></div></div>
  <ul class="pk2-bars">${rows.map(x=>`<li class="${x.name===me?'me':''}"><span class="pk2-th"${ph(x.name)}></span><span class="pk2-n">${esc(dnS?dnS(x.name):x.name)}</span><i style="--p:${Math.round(x.v/mx*100)}%"></i><b>${few?'':pct(x.v)+'%'}</b></li>`).join('')}</ul>
  ${tot0&&!few?`<p class="ds-sub pk2-tot">지금까지 ${fmt(tot)}표</p>`:''}
  <div class="pk2-side"><button class="ds-btn sec sm" data-act="pk2-actor" data-n="${esc(me)}">${esc(dnS?dnS(me):me)} 다른 배역</button><button class="ds-btn sec sm" data-act="pk2-talk" data-t="${esc(tid||'')}">이 작품 이야기</button></div>
  <button class="ds-btn wide" data-act="peek-x">다음 배역 ›</button>
  ${n>=10?`<button class="ds-link pk2-lk" data-act="peek-save">${n}표, 내 캐스팅 명함 받기</button>`:''}${gs?`<button class="ds-link pk2-lk" data-act="peek-share">이 작품 내 캐스팅 공유${gs.rows.length>1?` (${gs.rows.length}배역)`:''}</button>`:''}</div>`;
 el.addEventListener('click',e=>{if(e.target===el){el.remove();nextRole()}});
 document.body.appendChild(el);
 /* 12/22: 덱에 없던 후보(1위 등)는 사진을 받은 적이 없어 글자 칸으로 나왔음 */
 const miss=rows.map((x,i)=>[x.name,i]).filter(([n])=>!IMG['p:'+n]);if(miss.length)loadNames(miss.map(m=>m[0])).then(()=>miss.forEach(([n,i])=>{const s=el.querySelectorAll('.pk2-th')[i],u=IMG['p:'+n];if(s&&u){s.style.backgroundImage=`url('${u}')`;s.removeAttribute('data-i')}if(u&&n===me){const m=el.querySelector('.pk2-me');m.style.backgroundImage=`url('${u}')`;m.removeAttribute('data-i')}})).catch(()=>{});
 track('peek_view',{r:r.id,m:{n,few}})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="pk2-actor"],[data-act="pk2-talk"]');if(!b)return;e.preventDefault();const el=$('#dkPeek');if(el)el.remove();
 track('peek_side',{m:{k:b.dataset.act==='pk2-actor'?'actor':'talk'}});
 if(b.dataset.act==='pk2-actor')hashGo('#a/'+encodeURIComponent(b.dataset.n));else if(b.dataset.t)hashGo('#'+b.dataset.t+'/talk')});
/* 12/11 David: 게스트도 이 판에서 지금까지 고른 배우로 내 캐스팅 카드 공유(득표 없이, 기기에 둔 체험 표 기준) */
let GSH=null;function gShData(t){try{if(!t||!Array.isArray(t.roles))return null;const rows=pend().filter(p=>p.tid===t.id).map(p=>{const r=t.roles.find(x=>x.id===p.rid),c=r&&((r.cands||[]).find(x=>x.id===p.cid)||(p.cid<0&&p.nm?{name:p.nm}:null));return r&&c?{ch:chS(r.ch||''),name:shNm(c.name),rid:+r.id,cid:+p.cid,raw:c.name,orig:r.orig}:null}).filter(Boolean);GSH=rows.length?{tid:t.id,rid:rows[0].rid,cid:rows[0].cid,title:t.title,rows}:null;return GSH}catch(e){return null}}
document.addEventListener('click',e=>{if(!e.target.closest('[data-act="peek-share"]')||!GSH)return;e.preventDefault();e.stopPropagation();track&&track('hc_share',{t:GSH.tid,m:{guest:1}});/* 12/17: 결과 시트(#dkPeek)가 공유 카드보다 위에 떠 공유 카드가 가려졌음. 시트를 닫고 연다 */const pk=document.getElementById('dkPeek');if(pk){pk.remove();try{nextRole()}catch(x){}}shOpen('team',GSH)},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="peek-x"],[data-act="peek-save"]');if(!b)return;const el=$('#dkPeek');if(el)el.remove();
 if(b.dataset.act==='peek-save'){openLoginSheet(true);return}nextRole()});

/* 온보딩에서 고른 배우를 로그인 뒤 팬 채널에 등록(고유 번호 people.id 기준, 이미 들어간 채널은 그대로) */
async function onbFollow(){const o=onbGet();if(!o||o.followed||!(o.pids||[]).length||!USER)return;try{const n=await rpc('follow_many',{pids:o.pids});onbSet({...o,followed:true});if(n)toast(`고른 배우 ${n}명의 팬이 됐어요`)}catch(e){}}
async function onbAfterLogin(){if(!USER||!PROF)return;try{const o=onbGet();if(o&&!o.saved&&(o.cats||[]).length&&!(PROF.tastes&&(PROF.tastes.cats||[]).length)){await rpc('set_tastes',{t:{cats:o.cats,genres:(PROF.tastes||{}).genres||[],makers:(PROF.tastes||{}).makers||[]},b:PROF.bio||''});onbSet({...o,saved:true})}}catch(e){}onbFollow()}
