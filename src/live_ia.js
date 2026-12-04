/* ================= 12/3 사이트 구조 개편 (시안 "사이트 구조 개편") =================
   1) 탭 7개를 "하는 일" 4개로: 캐스팅(홈, 배역 카드 투표 + VS 한판 + 촉), 탐색(작품, 배우, 배역 지도, 랭킹), 이야기(토론, 상상 CF, 작품 제안판, 결산), 나
   2) 첫 세션: 홈은 배역 카드 한 장. 결과 화면에는 "옆으로 한 칸"과 "깊이 한 칸" 두 버튼만 크게
   3) 처음 온 사람(비로그인)은 표 수에 따라 단계적으로: 3표에 VS 한판, 10표에 촉. 이야기와 나는 3표 전까지 흐리게(누르면 열림)
   기존 화면은 지우지 않고 자리만 옮김. 옛 주소(#hub, #actors, #types 등)는 그대로 동작 */
const IAIC={
 cast:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="12" height="16" rx="2"/><path d="M9 3h10a2 2 0 0 1 2 2v12"/></svg>',
 exp:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
 talk:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>'};
const IA_CAST=['deck','vs','pm','cf'],IA_EXP=['explore','topic','actors','types','rank'],IA_TALK=['hub','props','report','season','recap'];
function iaVotes(){if(USER&&PROF)return 99;let n=0;try{n=+localStorage.getItem('dialVotes')||0}catch(e){}try{n=Math.max(n,(typeof pend==='function'?pend():[]).length)}catch(e){}return n}
navItems=function(){const v=curView(),me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me',pg=v==='page'&&PAGE,
 myPage=pg&&((PAGE.kind==='u'&&PROF&&PAGE.nick===PROF.nickname)||PAGE.kind==='me'),unread=(typeof NOTICES!=='undefined'&&NOTICES?NOTICES.filter(x=>!x.read).length:0);
 const talk=IA_TALK.includes(v)||(pg&&PAGE.kind==='u'&&!myPage);
 return [['#','캐스팅',IAIC.cast,IA_CAST.includes(v)],['#explore','탐색',IAIC.exp,IA_EXP.includes(v)||(pg&&PAGE.kind==='a')],['#talk','이야기',IAIC.talk,talk],[me,USER?(PROF?'나':'닉네임'):'로그인',IC.user,myPage,unread]]};
(function(){const f=renderTabbar;renderTabbar=function(){f.apply(this,arguments);const n=iaVotes();
 ['#tabbar','#gnav'].forEach(sel=>document.querySelectorAll(sel+' a').forEach((a,i)=>a.classList.toggle('ia-dim',n<3&&i>=2&&!a.classList.contains('on'))));iaSeg()}})();
/* 주소: 홈은 캐스팅(배역 카드), #talk은 이야기(광장에서 이야기 칸만) */
(function(){const f=navSpecial;navSpecial=function(h){
 document.body.classList.toggle('ia-talk',h==='talk'||h==='hub');
 if(!h||h==='home')return f('cast');
 if(h==='talk'||h==='hub'){f('');talkMount();return}
 return f(h)}})();
/* ---- 위쪽 유리 칸 고르기: 캐스팅과 탐색 안의 세부 화면 ---- */
const IA_SEG={cast:[['#cast','배역 투표','deck',0],['#vs','VS 한판','vs',3],['#pm','촉','pm',10]],exp:[['#explore','작품','explore',0],['#actors','배우','actors',0],['#types','배역 지도','types',0],['#rank','랭킹','rank',0]]};
function iaSeg(){const v=curView(),grp=['deck','vs','pm'].includes(v)?'cast':['explore','actors','types','rank'].includes(v)?'exp':null;let el=document.getElementById('iaSeg');
 document.body.classList.toggle('ia-seg',!!grp);if(!grp){if(el)el.hidden=true;return}
 if(!el){el=document.createElement('nav');el.id='iaSeg';el.setAttribute('aria-label','세부 화면');document.body.appendChild(el)}
 const n=iaVotes(),L=IA_SEG[grp].filter(x=>n>=x[3]);
 const html=L.map(([h,l,k])=>`<a href="${h}" class="${v===k?'on':''}"${v===k?' aria-current="page"':''}>${l}</a>`).join('')+(grp==='cast'&&L.length<3?`<span class="ia-lock">${n<3?`${3-n}표 더 하면 VS 한판`:`${10-n}표 더 하면 촉`}</span>`:'');
 if(el.innerHTML!==html)el.innerHTML=html;el.hidden=false}
/* ---- 이야기 탭: 맨 위 "지금 이야기"(여러 판의 근거 한마디와 토론), 아래로 상상 CF, 작품 제안판, 결산 ---- */
const IATK={d:null,at:0};
async function talkMount(){if(!IATK.d||Date.now()-IATK.at>60e3){try{IATK.d=await rpc('talk_feed',{lim:20})||[];IATK.at=Date.now()}catch(e){IATK.d=IATK.d||[]}}
 const box=document.getElementById('hub');if(!box||!document.body.classList.contains('ia-talk'))return;
 const L=IATK.d||[],ago=a=>{const m=(Date.now()-new Date(a))/6e4;return m<60?Math.max(1,Math.round(m))+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전'};
 const h=`<section class="tk-feed" id="tkFeed"><header><small>이야기</small><h2>지금 이야기</h2><p>표를 준 이유와 캐스팅 토론이 모이는 곳이에요</p></header>
 ${L.length?L.slice(0,IATK.n||6).map(x=>{if(!x.poster){const tt=(TOPICS||[]).find(t=>t.id===x.tid);x.poster=tt&&typeof tPoster==='function'?tPoster(tt)||'':''}return x}).map(x=>`<a class="tk-it" href="#${esc(x.tid)}/talk"><span class="tk-po"${x.poster?` style="background-image:url('${esc(String(x.poster).replace(/\/w(92|154|185)\//,'/w342/'))}')"`:''}></span><span class="tk-tx"><small>《${esc(x.title)}》${x.ch?` ${esc(String(x.ch).replace(/\s*\(.*\)$/,''))} 역`:''}${x.cand?`, ${esc(dispName(x.cand).replace(/\s*\(.*\)$/,''))} 지지`:''}</small><b>${esc(x.body)}</b><i>${esc(x.nick||'익명')} ${ago(x.at)}${+x.up?`, 공감 ${fmt(+x.up)}`:''}${+x.replies?`, 답글 ${fmt(+x.replies)}`:''}</i></span></a>`).join(''):'<p class="hb-e">아직 이야기가 없어요. 투표한 판에서 이유를 한 줄 남겨 보세요</p>'}
 ${L.length>(IATK.n||6)?`<button class="tk-more" data-act="tkmore">이야기 더 보기</button>`:''}<a class="tk-go" href="#">배역 투표하고 이유 남기기 ›</a></section>`;
 const o=box.querySelector('#tkFeed');if(o)o.outerHTML=h;else box.insertAdjacentHTML('afterbegin',h)}
(function(){const f=hubRender;hubRender=function(){const r=f.apply(this,arguments);if(document.body.classList.contains('ia-talk'))talkMount();return r}})();
addEventListener('hashchange',()=>{const h=location.hash.slice(1);document.body.classList.toggle('ia-talk',h==='talk'||h==='hub');setTimeout(iaSeg,30)});
/* ---- 결과 화면: 다음 한 걸음, 딱 두 개 ---- */
(function(){const f=renderDoneC;renderDoneC=async function(box,t){const r=await f.apply(this,arguments);try{iaNext(box,t)}catch(e){}return r}})();
function iaNext(box,t){const hc=box.querySelector('.hc');if(!hc||hc.querySelector('.ia-next'))return;const at=hc.querySelector('.mp-type')||hc.querySelector('.mp-tt');if(!at)return;
 const rl=hc.querySelector('#hcRel .rl[data-i]'),nm=rl?(rl.querySelector('b')||{}).textContent||'':'';
 at.insertAdjacentHTML('afterend',`<div class="ia-next"><small>다음 한 걸음</small><div class="ia-nb">
 ${rl?`<a class="ia-h" href="#" data-act="dk-goto" data-i="${esc(rl.dataset.i)}"><em>옆으로</em><b>닮은 배역 하나 더</b><span>${esc(nm.slice(0,24))}</span></a>`:`<a class="ia-h" href="#types"><em>옆으로</em><b>닮은 배역 찾기</b><span>배역 지도에서</span></a>`}
 <a class="ia-v" href="#${esc(t.id)}/talk"><em>깊이</em><b>이 판 이야기 보기</b><span>왜 이 배우인지, 다른 사람의 이유</span></a></div></div>`);
 track&&track('ia_next_view',{t:t.id})}
document.addEventListener('click',e=>{const a=e.target.closest('.ia-next a');if(a&&track)track('ia_next',{m:{k:a.classList.contains('ia-h')?'h':'v'}})},true);
setTimeout(()=>{renderTabbar()},0);
document.addEventListener('click',e=>{if(e.target.closest('[data-act="tkmore"]')){e.preventDefault();IATK.n=(IATK.n||6)+8;talkMount()}});
