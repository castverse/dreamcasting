/* 1분 소개(시안 67번). src/live_intro.js가 켜졌을 때만 내려받음. window.cvIntro({mine:[포스터],sample:[포스터],track}) → 끝나면 'fav' 또는 'skip' */
window.cvIntro=o=>new Promise(done=>{o=o||{};
const $=(s)=>pl.querySelector(s),D=[5,9,8,8,8,8,9,5],RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const N=['광고 시작','투표 콘텐츠','먼저 알아본 기록','내 도감','최애 소식','다른 팬','팬 광고판','본편 시작'];
let i=0,t=0,run=false,dev=innerWidth/innerHeight<=1?1:0,o1=0,held=false,ad='이 배우, 제가 먼저 좋아했습니다';
const h=x=>`<div class="h">${x}</div>`,s=x=>`<p class="s">${x}</p>`;
const star=[[50,14],[90,42],[75,87],[25,87],[10,42]];
const V=[
()=>`<div class="sc cv"><div class="tx">${h('잠깐,<br>광고 하나<br>보고 가요.')}${s('저희 광고예요.')}</div><div class="pn or"><div class="in"><b class="num" id="cd">60</b><div class="go2"><button class="b k" data-a="play"><i>1분 보기</i></button><button class="ul" data-a="skip">건너뛰기</button></div></div></div></div>`,
()=>`<div class="sc"><div class="top1">${h('방금 여섯 표는<br>몸풀기였어요.')}</div><div class="tri">${[
['VS 한판','둘 중 하나. 고민은 3초만.','<div class="art vs"><i class="p"><b>V</b></i><i><b>S</b></i></div>'],
['촉','먼저 맞히면 포인트가 와요.',`<div class="art po">${(o.sample||[]).slice(0,2).map(u=>`<img src="${u}" alt="">`).join('')}</div>`],
['리그','내 배우 다섯이 한 팀.',`<div class="art star"><svg viewBox="0 0 100 100" fill="none" stroke="#777" stroke-width=".7" aria-hidden="true"><path d="M50 14L75 87 10 42H90L25 87Z"/></svg>${star.map((p,k)=>`<i class="${k?'':'me'}" style="left:${p[0]}%;top:${p[1]}%"></i>`).join('')}</div>`]].map((r,k)=>`<button data-a="o1:${k}" class="${o1===k?'on':''}"><span>${r[2]}<span class="nm">${r[0]}<small>${r[1]}</small></span></span></button>`).join('')}</div></div>`,
()=>`<div class="sc rec"><small class="eg">예시 화면</small><div class="tx">${h('“내가 먼저 알아봤다니까?”')}${s('이제 증거가 있어요.')}</div><div class="ln"></div><div class="d d1 pop" style="animation-delay:.5s"><span>내가 고른 날</span><b class="num">12.30</b></div><div class="gap pop" style="animation-delay:1.5s"><b class="num" id="cu">64</b>일 먼저</div><div class="d d2 pop" style="animation-delay:1s"><span>공식 발표</span><b class="num">03.04</b></div></div>`,
()=>`<div class="sc dex"><div class="tx">${h(o.mine&&o.mine.length?`${['','한','두','세','네','다섯','여섯'][Math.min(6,o.n||o.mine.length)]} 표,<br>벌써 꽂아 뒀어요.`:'고르면<br>바로 꽂혀요.')}${s('고를수록 두꺼워지는 내 도감이에요.')}</div><div class="fl"></div><div class="sh">${((o.mine&&o.mine.length?o.mine:o.sample)||[]).slice(0,6).map((p,k)=>`<button data-a="bk" aria-label="책 펼치기" style="animation-delay:${.3+k*.14}s"><img src="${p}" alt=""></button>`).join('')}<div class="or" style="animation-delay:1.4s" aria-label="다음 자리"><span style="transform:skewX(8deg)">+</span></div></div></div>`,
()=>`<div class="sc nws"><small class="eg">예시 화면</small><div class="tx">${h('최애 검색은<br>저희가 할게요.')}<span class="q">내 최애 근황</span>${s('자고 일어나면 와 있어요.')}</div><div class="bs">${[['오늘 아침','새 드라마 출연을 검토 중이에요'],['어제','인터뷰가 새로 올라왔어요'],['이번 주','출연작이 공개돼요']].map((r,k)=>`<button data-a="nw" class="${k?'':'on'}" style="animation-delay:${1.2+k*.25}s"><span><small>${r[0]}</small><b>${r[1]}</b></span></button>`).join('')}</div></div>`,
()=>{const f=dev?[[16,300,''],[120,412,'cm'],[24,524,'cm'],[150,636,'or']]:[[44,17,''],[63,38,'cm'],[34,56,'cm'],[56,76,'or']],q=[['장그래를 고른 팬','장그래는 역시 이 사람이죠.'],['같은 배우를 고른 팬','제 말이요.'],['또 다른 팬','제 말이요!'],['나','제 말이요!!']];return `<div class="sc fan"><small class="eg">예시 화면</small><div class="tx">${h('나만 그런 줄<br>알았죠?')}${s('똑같이 고른 팬이 기다려요.')}</div>${q.map((r,k)=>`<button data-a="me" class="v ${f[k][2]}" style="${dev?`left:${f[k][0]}px;top:${f[k][1]}px`:`left:${f[k][0]}%;top:${f[k][1]}%`};animation-delay:${.5+k*.6}s"><span><small>${r[0]}</small>${r[1]}</span></button>`).join('')}</div>`},
()=>`<div class="sc inad"><div class="lg"></div><div class="lg"></div><div class="bd"><p id="adp"></p><small>팬 광고판</small></div><div class="tx">${h('광고는<br>팬이 걸어요.')}${s('돈 말고 포인트로, 하루 동안 배우 페이지에요.')}<input id="adi" maxlength="24" aria-label="광고판에 걸 한 줄" placeholder="한 줄 적어 보기"></div></div>`,
()=>`<div class="sc cv"><div class="tx">${h('광고 끝.<br>이제<br>본편이에요.')}</div><div class="pn or"><div class="in" style="width:76%"><div class="h">내 최애가<br>기다려요.</div><div class="go2"><button class="b k" data-a="end"><i>내 최애 보러 가기</i></button><button class="ul" data-a="go:0">다시 보기</button></div></div></div></div>`];
const pl=document.createElement('div');pl.id='in67';pl.tabIndex=0;pl.setAttribute('role','dialog');pl.setAttribute('aria-label','1분 소개');document.body.appendChild(pl);const AC=new AbortController(),SG={signal:AC.signal};
pl.innerHTML=`<div id="sc"></div><div class="blade" id="bl"></div><div class="bar"><ol>${D.map((_,k)=>`<li><button data-a="go:${k}" aria-label="${N[k]}"><i><u></u></i></button></li>`).join('')}</ol><button class="c" data-a="pp" id="pp"></button><button class="c" data-a="skip">건너뛰기</button></div>`;
function draw(){$('#sc').innerHTML=V[i]();if(i===6){$('#adi').value='';$('#adp').textContent=ad}ui()}
function ui(){pl.querySelectorAll('.bar u').forEach((u,k)=>u.style.width=k<i?'100%':k>i?'0':Math.min(100,t/D[i]*100)+'%');$('#pp').innerHTML=run&&!held?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>';$('#pp').setAttribute('aria-label',run&&!held?'멈추기':'이어 보기');}
function go(k,q){k=Math.max(0,Math.min(7,k));i=k;t=0;held=false;o1=0;if(q||RM)return draw();const b=$('#bl');b.classList.remove('go');b.offsetWidth;b.classList.add('go');setTimeout(draw,270);ui()}
let last=performance.now();const iv=setInterval(()=>{const n=performance.now(),d=(n-last)/1000;last=n;if(!run||held||document.hidden)return;t+=d;if(i===1){const k=Math.min(2,Math.floor(t/3));if(k!==o1){o1=k;tri()}}if(i===0){const c=$('#cd');if(c)c.textContent=Math.ceil(60-t)}if(t>=D[i]){if(i<7)go(i+1);else{run=false;t=D[7]}}ui()},100);
const tri=()=>pl.querySelectorAll('.tri button').forEach((e,k)=>e.classList.toggle('on',k===o1));
pl.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-a]');if(!b)return;const [a,v]=b.dataset.a.split(':');
if(a==='play'){run=true;go(1)}else if(a==='skip'){if(i===7||i===0)end('skip');else{ev('intro_skip',i);skipped=1;run=false;go(7)}}else if(a==='go'){go(+v);if(+v===0)run=false}
else if(a==='pp'){if(held)held=false;else run=!run;if(run&&i===0)go(1);ui()}else if(a==='o1'){held=true;o1=+v;tri();ui()}
else if(a==='bk'){held=true;const c=b.classList.contains('big');pl.querySelectorAll('.sh .big').forEach(x=>x.classList.remove('big'));if(!c)b.classList.add('big');ui()}
else if(a==='nw'){held=true;pl.querySelectorAll('.bs button').forEach(x=>x.classList.toggle('on',x===b));ui()}
else if(a==='me'){held=true;pl.querySelectorAll('.fan .v').forEach(x=>{if(x.classList.contains('or')){x.classList.remove('or');x.classList.add('cm')}});b.classList.remove('cm');b.classList.add('or');ui()}
else if(a==='end')end('fav')});
pl.addEventListener('input',e=>{if(e.target.id==='adi')$('#adp').textContent=e.target.value||ad});
pl.addEventListener('focusin',e=>{if(e.target.id==='adi'){held=true;ui()}});
pl.addEventListener('keydown',e=>{if(e.target.id==='adi')return;if(e.key==='Escape')return end('skip');if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
addEventListener('resize',()=>{const d=innerWidth/innerHeight<=1?1:0;if(d!==dev){dev=d;if(i===5)draw()}},SG);
 let skipped=0;const ev=(k,n)=>{try{o.track&&o.track(k,{m:{s:n}})}catch(e){}};
 function end(w){run=false;clearInterval(iv);AC.abort();ev('intro_end',w+(skipped?'_skipped':''));pl.remove();done(w)}
 ev('intro_view',0);draw();pl.focus({preventScroll:true})

});
