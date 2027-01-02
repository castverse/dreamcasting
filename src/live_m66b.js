/* @load 20261230-1201 휴대폰 사선 배치 2(시안 66번): 내 최애, 나, 아카이브, 배우, 작품, 이야기. 규칙 docs/rules/2026-12-30-mobile-diagonal.md, 끄고 켜기는 live_m66.js */
/* 가로 띠: 위아래가 8도로 만나고 한 칸만 열림. 돌려주는 값은 띠마다 위치와 높이 */
const p6Sl=()=>Math.round(p6W()*P6T);
function p6Bands(L,open,y0,H,fold,oh,last){const S=p6Sl();let y=y0;L.forEach((e,i)=>{const h=i===open?oh:fold,hh=i===L.length-1?H-y:h+S+(last||0),st=`${Math.round(y)}px|${Math.round(hh)}px|${i+1}`;if(e._p6!==st){e._p6=st;e.style.setProperty('--by',Math.round(y)+'px');e.style.setProperty('--bh',Math.round(hh)+'px');e.style.zIndex=i+1}e.classList.toggle('op',i===open);y+=h})}

/* ---------- 내 최애: 큰 사진과 이름, 그 아래 지금, 상상, 함께, 깊이, 간직 띠. 내용과 누르기는 live_fav5.js 그대로 ---------- */
const P6_FN={now:'지금',if:'상상',with:'함께',deep:'깊이',keep:'간직',near:'닮은 최애'};
const p6FavEl=()=>p6On()?f5El():null;
function p6Fav(){const el=p6FavEl(),x=F5.cur,sc=el&&el.querySelector('.f5-sc');if(!sc)return;const L=[...sc.querySelectorAll(':scope>.f5-s[data-s]')];el.classList.toggle('p6f',!!L.length);if(!L.length)return;sc.scrollTop=0;
 let o=L.findIndex(e=>e.dataset.s===P6.fk);if(o<0){o=Math.max(0,L.findIndex(e=>e.dataset.s==='if'));P6.fk=L[o].dataset.s}
 L.forEach((e,i)=>{if(!e.querySelector(':scope>.p6-bh'))e.insertAdjacentHTML('afterbegin',`<button type="button" class="p6-bh" data-p6s="${e.dataset.s}">${P6_FN[e.dataset.s]||''}</button>`);e.querySelector(':scope>.p6-bh').setAttribute('aria-expanded',i===o)});
 const W=p6W(),H=p6H(),big=H>640,S=p6Sl(),fold=big?40:36,c=L[o];L.forEach((e,i)=>e.classList.toggle('op',i===o));
 const ct=[...c.children].filter(q=>q.matches('.f5-t,.f5-bs,.f5-rs')).reduce((a,q)=>a+q.offsetHeight,0),oh=Math.round(Math.min(Math.max(big?200:176,ct+30),H*.56)),y0=H-Math.max(54,S)-(L.length-1)*fold-oh;
 p6Bands(L,o,y0,H,fold,oh);
 /* 위 사진: 열린 띠의 사진을 크게 */
 let hd=el.querySelector(':scope>.p6-fh');if(!hd){hd=document.createElement('div');hd.className='p6-fh';el.insertBefore(hd,sc)}const HH=y0+S+4,src=c.querySelector('.f5-h').innerHTML;hd.style.height=HH+'px';
 if(hd._s!==src){hd._s=src;hd.innerHTML=src+'<b class="p6-fn"></b>'}
 const im=hd.querySelector(':scope>img');if(im&&!im.classList.contains('po')&&!im.classList.contains('pic')){const u=im.dataset.u||im.getAttribute('src');im.classList.add('p6-im');p6Put(im,u,W,HH,{fh:.52,fy:big?.42:.46})}
 const b=hd.querySelector('.p6-fn'),n=f5Nm(x.label);b.style.fontSize=p6Fs(n,W-60,big?46:38,24).toFixed(1)+'px';if(b.textContent!==n)b.textContent=n;if(typeof pglSet==='function')pglSet(b,x.k==='a'?pglA(x.label,x.ref):pglW(x.ref,x.label),1)}
if(P6.on&&F5_ON){
 {const f=f5Paint;f5Paint=function(to){if(p6FavEl()&&F5.cur){const id=f5Id(F5.cur),s=f5S(F5.cur);if(to)P6.fk=to;else if(P6.fi!==id&&s.d)P6.fk=F5.pos[id]||f5First(s);if(s.d)P6.fi=id}const r=f.apply(this,arguments);p6Try(p6Fav);return r}}
 {const f=f5At;f5At=function(){return p6FavEl()&&document.querySelector('#rtRoot .f5-s[data-s]')?P6.fk||null:f.apply(this,arguments)}}
 {const f=f5Go;f5Go=function(s){if(!p6FavEl())return f.apply(this,arguments);if(!document.querySelector(`#rtRoot .f5-s[data-s="${s}"]`))return;P6.fk=s;p6Try(p6Fav);f5Dots()}}
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#rtRoot.p6f [data-p6s]');if(b)f5Go(b.dataset.p6s)});
}

/* ---------- 나: 이름과 숫자, 그 아래 네 띠. 누르면 예전 네 칸과 같은 곳(m3go) ---------- */
function p6MeOn(){const p=m3Pg();return p6On()&&ME3_ON&&!!p&&m3Own(p)&&M3.k==='home'&&document.documentElement.classList.contains('me3on')?p:null}
function p6MeHTML(pg){const g=m3Guest(pg),nm=((pg.querySelector('.c2me h1')||{}).textContent||'').trim()||(PROF&&PROF.nickname)||'게스트',H=p6H(),W=p6W(),big=H>640,S=p6Sl();
 if(!ARC.mine&&!P6.am){P6.am=1;arcMine().then(()=>p6Try(p6Me)).catch(()=>{})}
 const st=[...pg.querySelectorAll('.c2me .sts .st,#svCard .sv-st span')].map(e=>{const b=(e.querySelector('b')||{}).textContent||'';return [b.trim(),((e.querySelector('small')||{}).textContent||e.textContent.replace(b,'')).trim()]}).filter(x=>x[0]&&x[1]),un=PROF?ntUn():[],L=f5List(),gr=((pg.querySelector('.c2me .gr')||{}).textContent||'').trim();
 const M=(ARC.mine&&(ARC.mine.shelf||ARC.mine.works))||[],cs=M.flatMap(w=>(w.r||[]).filter(r=>r.n).map(r=>({ch:r.ch,n:r.n,p:r.p}))),c0=cs.find(x=>arcFace(x.n,x.p));
 const d=m4Duo(pg),ad=g?[]:adRows().filter(x=>x.g===0),aw=m4AdWork(pg),fa=L.find(x=>x.k==='a'&&c2Ph(x.label)),pk=(M4.lg&&M4.lg.picks)||[],pct=m3Num(/(\d+)\s*%/,pg.querySelector('#meCk'));
 const y0=(big?168:150)-(big?0:4),h=(H-y0-S)/4,PW=Math.round(W*.52),BH=Math.round(h+S);
 const ph=(u,al)=>u?p6Im(u,PW,BH,{fh:.74,fy:.5,cx:PW*.56},al):'';
 const T=[['cast','내 캐스팅',c0?`최근에 고른 배역은 ${esc(chS(c0.ch||''))}`:'첫 배역을 골라 보세요',ph(c0?arcFace(c0.n,c0.p):m3Bg('cast',pg))],
  ['fav','내 최애',L.length?esc(L.slice(0,3).map(x=>f5Nm(x.label)).join(', ')):'최애를 하나 정해 볼까요?',ph(fa?c2Ph(fa.label):'')],
  ['game','촉과 리그',pct?`적중률 ${pct}%`:pk.length?`우리 팀 ${esc(pk.slice(0,2).map(x=>dnS(x.name)).join(', '))}`:'누가 이길지 맞혀 볼까요?',d?`<i class="p6-du">${[0,1].map(i=>`<i>${p6Im(ckPhoto(d[i]),Math.round(PW/2+S*.3),BH,{fh:.62,fy:.5},'')}</i>`).join('')}</i>`:''],
  ['ad','내 광고판',ad.length?esc(ad[0].s||''):'최애에게 거는 하루 광고',ph(ad[0]&&ad[0].img||(aw?(m4Back(aw)||hubPoster(aw)):''))]];
 return `<header><small>${g?'이 기기에만 저장돼 있어요':esc(gr||'내 기록')}</small><h1 style="font-size:${p6Fs(nm,W-150,big?38:32,20).toFixed(1)}px">${esc(nm)}</h1><p>${st.slice(0,g?2:3).map(x=>`<span><b>${esc(x[0])}</b>${esc(x[1])}</span>`).join('')}</p><div class="r1">${p6B('설정',g?'data-act="ga-set"':'data-p6m=".me-gear"')}</div><div class="r2">${g?p6L('로그인','data-act="ga-login"')+p6L('계정 연동하기','data-act="sv-open"'):un.length?p6L(`알림 ${un.length}개`,'data-p6m="nt"'):''}</div></header>`+T.map((t,i)=>`<button type="button" class="p6-mb${i?'':' o'}" data-act="m3go" data-k="${t[0]}" style="top:${Math.round(y0+h*i)}px;height:${Math.ceil(i===3?H-y0-h*3:h+S)}px;z-index:${i+1}"><span class="ph" style="width:${PW}px">${t[3]}</span><span class="tx" style="height:${Math.round(h)}px"><b>${t[1]}</b><small>${t[2]}</small></span></button>`).join('')}
function p6Me(){const pg=p6MeOn();document.documentElement.classList.toggle('p6me',!!pg);if(!pg)return;let e=pg.querySelector(':scope>#p6Me');if(!e){e=document.createElement('div');e.id='p6Me';e.dataset.m3='fix';pg.appendChild(e)}const h=p6MeHTML(pg);if(e._h!==h){e._h=h;e.innerHTML=h}}
if(P6.on&&ME3_ON){
 {const f=m3Sec;m3Sec=function(el){return el.id==='p6Me'?'fix':f(el)}}
 {const f=m3Tick;m3Tick=function(){const r=f.apply(this,arguments);p6Try(p6Me);return r}}
 {const f=m3Go;m3Go=function(){const r=f.apply(this,arguments);p6Try(p6Me);return r}}
 setInterval(()=>{if(!document.hidden&&(p6On()||document.documentElement.classList.contains('p6me')))p6Try(p6Me)},700);
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#p6Me [data-p6m]');if(!b)return;const k=b.dataset.p6m;if(k==='nt')ntSheet();else{const q=document.querySelector('.pg.m3pg '+k);if(q)q.click()}});
}

/* 가로 띠 묶음: 접힌 띠는 이름과 한 줄, 누르면 그 자리에서 열림 */
function p6Stack(B,y0,H,open,oh,at){const n=B.length,S=p6Sl(),W=p6W(),any=open>=0,fold=any?(H-y0-S-oh)/(n-1):(H-y0-S)/n,PW=Math.round(W*(any?.46:.5));let y=y0;return B.map((b,i)=>{const on=i===open,h=on?oh:fold,last=i===n-1,hh=Math.ceil(last?H-y:h+S),t=Math.round(y);y+=h;
 return `<div class="p6-mb v${b.c?' '+b.c:''}${on?' on':any?' f':''}" style="top:${t}px;height:${hh}px;z-index:${i+1}">${b.u&&!on?`<span class="ph" style="width:${PW}px">${p6Im(b.u,PW,hh,b.o||{fh:.74,fy:.5,cx:PW*.56},'')}</span>`:''}${on?`<div class="in" style="height:${Math.round(oh)}px">${b.in}</div>`:`<button type="button" class="hd" ${at(b,i)}><span class="tx" style="height:${Math.round(h)}px"><b>${b.nm}</b>${b.s&&(any||h>=66)?`<small>${b.s}</small>`:''}</span></button>`}</div>`}).join('')}

/* ---------- 배우: 큰 사진과 이름, 네 띠. 누르면 그 자리에서 열리고, 자세한 것은 예전 네 칸 시트 ---------- */
const p6ActOn=()=>p6On()&&typeof s8ActOn==='function'&&s8ActOn();
function p6ActHTML(){const pg=document.querySelector('.pg.actor'),R=ap2R(),nm=dnS(PAGE.name),og=ORIG[PAGE.name],died=!!PAGE.died,T=ap2T(),ph=AP2.ph.length?AP2.ph:[PAGE.photo].filter(Boolean),fan=!!pg&&ap2Fan(pg),W=s8Works(),n=(PAGE.works||[]).filter(w=>w&&w.title).length,fn=ap2FanN(pg?ap2Stats(pg):{}),dd=ap2Dday(ap2Bd()),r=died?null:avNext(),r0=r||(PAGE.open||[]).filter(x=>x.open)[0],ch=r0?chS(r0.ch||''):'',posts=((typeof FT!=='undefined'&&FT.posts)||[]).filter(x=>!x.parent_id).length,WW=p6W(),H=p6H(),big=H>640,S=p6Sl(),op=died?-1:P6.ao&&P6.ao[0]===+PAGE.pid?P6.ao[1]:-1,life=died&&typeof memLife==='function'?memLife():'';
 const at=(k,o)=>`data-p6a="${k}"${Object.entries(o||{}).map(([a,b])=>` data-${a}="${esc(String(b))}"`).join('')}`,cheered=(()=>{const b=R.querySelector('[data-act="cheer"]');return !!b&&b.classList.contains('on')})();
 const po=W[0]?s8Pw(W[0].poster,'w780'):'',h2=t=>`<h2>${t}</h2>`,row=(...b)=>`<div class="r">${b.filter(Boolean).join('')}</div>`,sub=!og||og===nm?'':og;
 const ad=big&&typeof adP6On==='function'&&adP6On();
 const B=died?T.map((t,i)=>({nm:esc(t[1]),k:t[0],u:ph[i+1]||(W[i]?s8Pw(W[i].poster,'w780'):'')})):[
  {nm:'알아보기',s:n?`출연작 ${n}편과 수상`:'기록을 모으는 중',u:po,in:W.length?`<div class="po">${W.slice(0,big?4:4).map(w=>`<button type="button" data-act="wk-open" data-m="${w.type==='영화'?'movie':'tv'}" data-id="${+w.id}" data-i="${PAGE.works.indexOf(w)}" aria-label="${esc(w.title)} 자세히"><img class="nc-keep" src="${esc(s8Pw(w.poster,'w342'))}" alt="" draggable="false"></button>`).join('')}</div>`+row(p6B('필모 전체',at('film')),p6L('수상과 동료 배우',at('sub',{k:'hall'}))):h2('출연작 기록을<br>아직 모으고 있어요')+row(p6B('더 보기',at('sub',{k:'hall'})))},
  {nm:'캐스팅',c:'o',s:r?`${esc(ch)} 역 후보예요`:r0?'후보인 배역을 모두 골랐어요':'어울릴 배역 찾아 주기',in:r?`<small>《${esc(r.title)}》</small>`+h2(`${esc(ch)},<br>${esc(nm)}에게 한 표?`)+row(p6B('한 표 주기',at('vote',{rid:+r.role_id,tid:r.topic_id,cid:+r.cid}),'k'),p6L('다른 후보와 비교',at('cmp',{rid:+r.role_id,tid:r.topic_id}))):h2('다음엔 어떤 배역이<br>좋을까요?')+row(p6B('어울릴 배역 찾기',at('sub',{k:'cast'}),'k'))},
  {nm:'응원하기',s:dd!=null?(dd===0?'오늘 생일이에요':`생일까지 ${dd}일`):'오늘의 응원',u:ph[1]||'',in:h2(dd===0?(ad?'생일 축하해요':'오늘은 생일이에요<br>축하를 남겨 볼까요?'):ad?'오늘도 응원할게요':'오늘도<br>응원할게요')+row(p6B(cheered?'응원을 보냈어요':'응원 보내기',at('cheer')),p6L('소식과 기념일',at('sub',{k:'cheer'})))+(big?'<div class="p6-ad"></div>':'')},
  {nm:'팬 라운지',s:fan?(posts?`이야기 ${posts}개`:'첫 이야기를 남겨 주세요'):'팬이 되면 열려요',u:ph[2]||'',in:h2('같은 배우를<br>아끼는 사람들')+row(fan?p6B('라운지 들어가기',at('sub',{k:'lounge'})):p6B('팬이 되고 들어가기',at('fanin')))}];
 const oh=ad&&op===2?272:big?222:200,y0=Math.round(op<0?Math.min(H*.47,Math.max(H*.36,H-S-328)):H*(big?.37:.3)),HH=y0+S+4,ns=p6Fs(nm,WW-160,big?46:38,22);
 return `<div class="p6-fh" data-p6a="shut" style="height:${HH}px">${ph[0]?p6Im(ph[0],WW,HH,{fh:.56,fy:op<0?.42:.52},nm):''}</div><div class="p6-sn">${snsLinks('p6-b q p6-sns')}</div><div class="nm" style="top:${y0-(sub||fn>=LOWN||life?(big?66:54):(big?44:34))}px">${sub?`<small>${esc(sub)}</small>`:''}<h1 style="font-size:${ns.toFixed(1)}px">${esc(nm)}</h1>${life?`<small>${life}</small>`:!sub&&fn>=LOWN?`<small>팬 ${fmt(fn)}명이 응원해요</small>`:''}</div><div class="fb" style="top:${y0-46}px">${p6B(died?(fan?'기억하고 있어요':'기억하기'):fan?'팬이에요':'팬 되기',`${at('fan')} aria-pressed="${fan}"`)}</div>${p6Stack(B,y0,H,op,oh,(b,i)=>died?at('sub',{k:b.k}):at('op',{i}))}`}
function p6Act(){const on=p6ActOn(),R=typeof ap2R==='function'&&ap2R();if(R)R.classList.toggle('p6a',!!on);if(!on)return;let e=R.querySelector(':scope>#p6Act');if(!e){e=document.createElement('div');e.id='p6Act';R.appendChild(e)}const h=p6ActHTML();if(e._h!==h){e._h=h;e.innerHTML=h}}
if(P6.on&&typeof S8A!=='undefined'){
 setInterval(()=>{if(!document.hidden&&document.body.classList.contains('ap2on'))p6Try(p6Act)},700);
 {const f=ap2Open;ap2Open=function(){const r=f.apply(this,arguments);p6Try(p6Act);return r}}
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#p6Act [data-p6a]');if(!b)return;const k=b.dataset.p6a;
  if(k==='op'||k==='shut'){const i=k==='op'?+b.dataset.i:-1;P6.ao=[+PAGE.pid,i];p6Try(p6Act);try{track('ap2_band',{m:{i}})}catch(x){}return}
  if(k==='fan'){s8Clk('.pg.actor .ahero [data-act="follow"]');setTimeout(()=>p6Try(p6Act),400);return}
  const f=S8A[k];if(f)Promise.resolve(f(b)).then(()=>p6Try(p6Act)).catch(()=>{})});
}

/* ---------- 작품: 액자에 넣은 포스터, 사선으로 선 출연진 ---------- */
if(P6.on&&typeof wpRootHTML==='function'){
 const f=wpRootHTML;wpRootHTML=function(d){const s=f.apply(this,arguments);if(!p6On())return s;
  const C=wpCast(d),R=wpRe(d)||[],W=p6W(),ww=(s.match(/<div class="ww-row">[\s\S]*?<\/div>/)||[''])[0],T=[C.length>4?p6L(`출연진 ${C.length}명`,'data-act="wkp-pn" data-k="cast"'):'',R.length?p6L('함께 나온 작품','data-act="wkp-pn" data-k="re"'):'',p6L('소개','data-act="wkp-pn" data-k="about"'),wpActor(d)?p6L('연기 별점','data-act="wkp-pn" data-k="rate"'):''].filter(Boolean),k=d.media==='movie'?'영화':'드라마',y=d._sn&&d._sn.y||d.year,g=(d.genres||[]).filter(x=>x!==k&&!/[A-Za-z&]/.test(x)).slice(0,1),src=(s.match(/<p class="wkp-src">[\s\S]*?<\/p>/)||[''])[0];
  return `<div class="wkp-s wkp-root p6wk${C.length?'':' nocast'}"><div class="p6-wt">${wpBackHTML()}<button type="button" class="wkp-sh" data-act="wk-share" aria-label="이 작품 공유">${wpSvg('share')}</button></div>
  <div class="p6-wh"><span class="po nc-keep"${wpBg(rtImg(d.poster||WP.pre||d.backdrop))} data-act="wkp-pn" data-k="about"></span><div><h1 style="font-size:${p6Fs(d.title,(W-190)*1.9,38,22).toFixed(1)}px">${esc(d.title)}</h1><small>${esc([k,y,...g].filter(Boolean).join(', '))}</small>${d.votes>=20?`<b>${(+d.rating).toFixed(1)}</b><small>TMDB 평점</small>`:''}</div></div>
  ${ww}${wpRate(d)}${C.length?`<div class="p6-wc" data-n="${Math.min(4,C.length)}">${C.slice(0,4).map(c=>{const ch=chS(wkChName(d,c)||''),n=wpNm(c.name);return `<a href="#a/${encodeURIComponent(c.name)}${c.pid?'~'+(+c.pid):''}" data-act="wk-go" data-p="${esc(c.photo?ckSz(c.photo,'h632'):'')}"><i></i><span><b>${esc(n)}</b>${ch?`<small>${esc(ch)}</small>`:''}</span></a>`}).join('')}</div>`:`<p class="p6-wo">${esc(d.overview||'아직 한국어 소개가 없어요.')}</p>`}
  <div class="p6-wl">${T.join('')}</div>${wpBtns(d)}${src}</div>`}
 const p=wpPaint;wpPaint=function(){const r=p.apply(this,arguments);p6Try(p6Wk);return r}
}
function p6Wk(){if(!p6On())return;const e=document.querySelector('#wkBox .p6wk .p6-wc');if(!e)return;const H=e.clientHeight,W=e.clientWidth,n=+e.dataset.n,S=Math.round(H*P6T),w=(W+S)/n,k=H+'|'+W;if(!H||e._k===k)return;e._k=k;
 [...e.children].forEach((a,i)=>{const pw=Math.round(w+S-3),x=Math.round(i*w-S);a.style.cssText=`left:${x}px;width:${pw}px;clip-path:polygon(${S}px 0,100% 0,${pw-S}px 100%,0 100%)`;a.querySelector('span').style.left=Math.max(10,-x+10)*(i===0)+(i?12:0)+'px';a.querySelector('i').innerHTML=a.dataset.p?p6Im(a.dataset.p,pw,H,{fh:.5,fy:.4,cx:pw/2,mw:w*.92},''):''})}

/* ---------- 아카이브: 큰 포스터가 사선으로 서고, 아래에 연도와 작품 열기 ---------- */
function p6Arc(){if(!p6On())return;const a=document.querySelector('#arc[data-v="works"]:not([hidden])');if(!a||!a.querySelector('.wc-cp'))return;const h=a.querySelector('.arc-hd h1');if(h){const y=(h.textContent.match(/\d{4}/)||[])[0];if(y&&h.dataset.y!==y)h.dataset.y=y}
 if(!a.querySelector('.p6-ao')&&a.querySelector('.arc-hd'))a.querySelector('.arc-hd').insertAdjacentHTML('beforeend',p6B('작품 열기','data-p6o="1"').replace('p6-b ','p6-b p6-ao '))}
const p6Pk=()=>document.querySelectorAll('#dkPeek [data-act="pk2-actor"]').forEach(b=>{const t=p6Ko(b.dataset.n||'')+' 다른 배역';if(b.dataset.n&&b.textContent!==t)b.textContent=t});
if(P6.on){setInterval(()=>{if(!document.hidden){p6Try(p6Arc);p6Try(p6Pk)}},300);document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-p6o]');if(!b)return;const q=[...document.querySelectorAll('#arc .wc-st .wc-c')].sort((x,y)=>Math.abs(parseFloat(x.style.getPropertyValue('--d')))-Math.abs(parseFloat(y.style.getPropertyValue('--d'))))[0];if(q)q.click()})}
P6.all=[p6Fav,p6Me,p6Act,()=>{const e=document.querySelector('.p6-wc');if(e)e._k='';p6Wk()},p6Arc];
