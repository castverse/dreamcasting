/* @load 20261228-0701 사선 칸 2: 배우 페이지 첫 화면(A안)과 나(live_s8.js 다음). 규칙은 docs/rules/2026-12-28-diagonal.md
   자료와 동작은 예전 화면 것을 그대로 씀(배우 ap2*, 나 m3*). 여기서는 첫 화면만 그리고, 자세한 내용은 예전 칸 화면을 엶 */
const s8Clk=q=>{const e=document.querySelector(q);if(e)e.click();return !!e};
S8A.clk=b=>{s8Clk(b.dataset.q)};

/* ---------- 배우 페이지: 사진, 알아보기, 캐스팅(주황), 응원하기, 팬 라운지 ---------- */
function s8ActOn(){const R=ap2R();if(!R||typeof PAGE==='undefined'||!PAGE||PAGE.kind!=='a'||!document.body.classList.contains('ap2on')||+R.dataset.pid!==+PAGE.pid)return false;const h=R.querySelector('.ap2-hero');return !!h&&!h.hidden}
const s8Key=()=>'act'+PAGE.pid;
S8V.act={key:()=>PAGE.pid,op:()=>S8.open[s8Key()]||0,ws(o){const c=[1,2,3],t=dtTall()?120:0;return o?[400+t,...c.map(i=>i===o?640-t:133.5)].concat(0):[560,220,220,220,0]},
 go(i){const k=ap2T()[i-1];if(PAGE.died&&i>1&&k){ap2Open(k[0]);return}S8.open[s8Key()]=i;if(i===3||i===4)s8Seen()}};
/* 마지막 칸(팬 라운지)을 열 때는 앞 칸들이 좁아짐 */
{const f=S8V.act.ws;S8V.act.ws=o=>o===4?[dtTall()?520:400,133.5,133.5,133.5,0]:f(o)}
function s8Seen(){try{ap2R().querySelector('.ap2-tiles')}catch(e){}}
/* 12/29 David: 알아보기 포스터는 주연작과 최근작 먼저. 출연 순서(0, 1이 주연)는 영화는 필모(ord), 드라마는 actor_ords(492). docs/rules/2026-12-29-actor-poster.md */
const S8O={};
function s8Ords(){const id=PAGE.pid;if(!id)return {};if(!S8O[id]){const o=S8O[id]={v:null},done=v=>{if(!o.v)o.v=v||{}};rpc('actor_ords',{p_pid:+id}).then(done,()=>done());setTimeout(done,2500)}return S8O[id].v}
function s8Works(){const O=s8Ords();if(!O)return [];const died=!!PAGE.died,
  ordOf=w=>{const a=O[(w.type==='영화'?'movie:':'tv:')+w.id];return a!=null?+a:w.ord!=null?+w.ord:null},
  /* 묶음: 최근 8년 주연작, 최근 4년 출연작, 예전 주연작, 나머지. 평가가 하나도 없는(아직 공개 전이거나 알려지지 않은) 작품은 뒤로. 평가가 두 개 이하인 작품은 올해와 지난해 것만 앞에 */
  tier=w=>{const o=ordOf(w),ld=o!=null&&o<=1,ago=NOW_Y-(+w.year||0);if(!(+w.votes>0))return 4;if(+w.votes<3&&ago>1)return 3;return died?(ld?0:1):ld&&ago<=8?0:ago<=4&&(o==null||o<=7)?1:ld?2:3};
  return (PAGE.works||[]).filter(w=>w&&w.title&&w.poster&&(w.type==='드라마'?(w.ep==null||+w.ep>=3):(w.ord==null||+w.ord<=15))&&(w.year?+w.year<=NOW_Y:+w.votes>0))
   .map(w=>({w,t:tier(w)})).sort((a,b)=>a.t-b.t||(died||a.t>2?0:(+b.w.year||0)-(+a.w.year||0))||(+b.w.votes||0)-(+a.w.votes||0)).map(x=>x.w)}
const s8Pw=(u,s)=>String(u||'').replace(/\/t\/p\/w\d+\//,`/t/p/${s}/`);
function s8Act(){const pg=document.querySelector('.pg.actor'),nm=dnS(PAGE.name),og=ORIG[PAGE.name],died=!!PAGE.died,T=ap2T(),ph=AP2.ph.length?AP2.ph:[PAGE.photo].filter(Boolean),fan=!!pg&&ap2Fan(pg),W=s8Works(),all=(PAGE.works||[]).filter(w=>w&&w.title),y0=Math.min(...all.map(w=>+w.year||9999)),R=ap2R();
 const st=pg?ap2Stats(pg):{},fn=ap2FanN(st),dd=ap2Dday(ap2Bd()),r=died?null:avNext(),op0=(PAGE.open||[]).filter(x=>x.open),r0=r||op0[0],ch=r0?chS(r0.ch||''):'',nw=(AP2.items||[]).find(x=>x.a==='acnw'),posts=((typeof FT!=='undefined'&&FT.posts)||[]).filter(x=>!x.parent_id).length,lab=i=>T[i][1];
 const sub=og&&og!==nm?og:'',life=died&&typeof memLife==='function'?memLife():'';
 const p0=s8P(0,{c:'z',l:nm+' 사진',nk:1,ba:(ph[0]?s8Ph(ph[0],{al:nm,w:560,at:.36}):'')+`<i class="s8-sh" aria-hidden="true"></i>`,op:s8Fl(0,440,[sub?`<p class="s8-k">${esc(sub)}</p>`:'',`<h1 class="s8-n1" style="${dtFs(nm)}">${esc(nm)}</h1>`,life?`<p class="s8-s">${life}</p>`:fn>=LOWN?`<p class="s8-s">팬 ${fmt(fn)}명이 응원해요</p>`:'',`<div class="s8-bt">${s8B(died?(fan?'기억하고 있어요':'기억하기'):fan?'팬이에요':'팬 되기','fan',fan?'':'','')
   .replace('<button',`<button aria-pressed="${fan}"`)}${snsLinks('s8-sns')}</div>`],'',28)});
 const ft=(l,s)=>`<span class="s8-ft"><b>${esc(l)}</b><small>${esc(s)}</small></span>`;
 /* 알아보기 */
 const po=W[0]?s8Pw(W[0].poster,'w780'):'',hall=s8P(1,{c:'key',l:lab(0),ba:po?s8Ph(po,{h:.73,at:.5,w:300,c:'cv'}):'',cl:ft(lab(0),all.length?`출연작 ${all.length}편`:'기록을 모으는 중'),op:s8Fl(40,500,[`<h2 class="s8-h">${esc(lab(0))}</h2>`,`<p class="s8-s">${all.length?`출연작 ${all.length}편${y0<9999?`, ${y0}년부터`:''}`:'출연작 기록을 아직 모으고 있어요'}</p>`,
   ...[0,3].slice(0,dtTall()?2:1).map(o=>W.length>o+(o?2:0)?`<div class="s8-ps">${W.slice(o,o+3).map(w=>`<button type="button" data-act="wk-open" data-m="${w.type==='영화'?'movie':'tv'}" data-id="${+w.id}" data-i="${PAGE.works.indexOf(w)}" aria-label="${esc(w.title)} 자세히"><img class="nc-keep" src="${esc(s8Pw(w.poster,'w500'))}" alt="" draggable="false"></button>`).join('')}</div>`:''),
   W.length?`<h3 class="s8-h3">${esc([...new Set(W.slice(0,dtTall()&&W.length>5?6:3).map(w=>chS(crClean(w.ch||'')||'')).filter(Boolean))].join(', '))}</h3><p class="s8-s">주요 출연작에서 맡은 배역</p>`.replace(/^<h3 class="s8-h3"><\/h3><p.*$/,''):'',
   `<div class="s8-bt">${W.length?s8B('필모 전체','film'):''}${s8B(died?'더 보기':'수상과 동료 배우','sub','',{k:T[0][0]})}</div>`])});
 /* 고인: 다른 사진이 없으면 남긴 작품으로 칸을 채움 */
 const memB=i=>ph[i]?s8Ph(ph[i],{h:.73,at:.4,w:300,c:'cv'}):W[i]?s8Ph(s8Pw(W[i].poster,'w780'),{h:.73,at:.5,w:300,c:'cv'}):'';
 /* 캐스팅 */
 let cast;if(died)cast=s8P(2,{c:'key',l:lab(1),ba:memB(1),cl:ft(lab(1),'')});
 else{const mine=r0&&!r&&r0.mine;cast=s8P(2,{c:'o key',l:lab(1),cl:r0?`<span class="s8-ct"><b style="--n:${Math.max(2,...ch.split(/\s+/).map(x=>[...x].length))}">${esc(ch)}</b><small>《${esc(r0.title)}》<br>${mine&&mine.name&&nmBase(mine.name)===nmBase(PAGE.name)?'내 한 표를 줬어요':'배역 후보예요'}</small></span>${ft(lab(1),r?'한 표 주기':'다음 배역 기다리기')}`:`<span class="s8-ct g"><b>어떤<br>배역이<br>좋을까요?</b></span>${ft(lab(1),'배역 찾아 주기')}`,
   op:r?s8Fl(90,520,[`<p class="s8-k2">《${esc(r.title)}》</p>`,`<h2 class="s8-hx" style="${dtFs(ch+'이')}">${esc(jj(ch,'이','가'))}<br>${esc(nm)}${jj(nm,'이라면','라면').slice(nm.length)}?</h2>`,`<div class="s8-bt">${s8B(`${nm}에게 한 표`,'vote','k big',{rid:+r.role_id,tid:r.topic_id,cid:+r.cid})}</div>`,`<div class="s8-lk">${s8L('다른 후보와 비교하기','cmp',{rid:+r.role_id,tid:r.topic_id})}${s8L('어울릴 배역 더 찾기','sub',{k:'cast'})}</div>`])
    :s8Fl(90,520,[r0?`<p class="s8-k2">지금 후보인 배역은 모두 골랐어요</p>`:'<p class="s8-k2">지금 후보인 배역이 없어요</p>',`<h2 class="s8-hx" style="--n:6">다음엔<br>어떤 배역이<br>좋을까요?</h2>`,`<div class="s8-bt">${s8B('어울릴 배역 찾기','sub','k big',{k:'cast'})}</div>`])})}
 /* 응원하기 */
 const cheered=(()=>{const b=R.querySelector('[data-act="cheer"]');return !!b&&b.classList.contains('on')})();
 const l1=died?'':ph[1]||'',l2=died?'':ph[2]||ph[3]||'',tp=u=>u?s8Ph(u,{h:.73,ho:.53,at:.4,w:700}):'';
 const cheer=s8P(3,{c:'key',l:lab(2),ba:died?memB(2):tp(l1),cl:ft(lab(2),died?'':dd!=null?(dd===0?'오늘 생일이에요':`생일까지 ${dd}일`):'오늘의 응원'),op:died?null:s8Fl(l1?440:150,500,[`<p class="s8-k">${dd==null?'오늘의 응원':dd===0?'오늘은 생일':`${esc(ap2Md(ap2Bd()))} 생일까지`}</p>`,`<h2 class="s8-dd">${dd==null?'응원':dd===0?'D-day':'D-'+dd}</h2>`,`<div class="s8-bt">${s8B(cheered?'오늘 응원을 보냈어요':'오늘의 응원 보내기','cheer',cheered?'':'m')}${s8B('소식과 기념일','sub','',{k:'cheer'})}</div>`,nw?`<button type="button" class="s8-nw" data-s8a="news" data-id="${esc(String(nw.id))}">${esc(nw.t)}</button>`:''])});
 /* 팬 라운지 */
 const lounge=s8P(4,{c:'key',l:lab(3),ba:died?memB(3):tp(l2),cl:ft(lab(3),died?'':fan?(posts?`이야기 ${posts}개`:'첫 이야기 남기기'):'팬이 되면 열려요'),op:died?null:s8Fl(l2?450:150,480,[`<h2 class="s8-h">팬끼리만<br>나누는 이야기</h2>`,`<p class="s8-s">${fan?(posts?`지금까지 ${posts}개의 이야기가 있어요`:'아직 첫 이야기를 기다리고 있어요'):'연기 결, 대표작 투표, 팬 토론이 열려요'}</p>`,`<div class="s8-bt">${fan?s8B('라운지 들어가기','sub','m',{k:'lounge'}):s8B('팬이 되고 들어가기','fanin','m')}</div>`])});
 return s8Wrap('act'+(died?' mem':''),p0+hall+cast+cheer+lounge)}
S8V.act.h=s8Act;
S8A.fan=()=>{if(S8.open[s8Key()]){S8.open[s8Key()]=0;return}s8Clk('.pg.actor .ahero [data-act="follow"]')};
S8A.fanin=()=>{AP2.resume='lounge';s8Clk('.pg.actor .ahero [data-act="follow"]')};
S8A.film=()=>ap2FilmSheet();S8A.sub=b=>{ap2Open(b.dataset.k)};
S8A.cmp=b=>abkVote(+b.dataset.rid,b.dataset.tid);
/* 이 배우에게 바로 한 표. 5초 안에는 되돌릴 수 있음(live_isl.js avPick 그대로) */
S8A.vote=async b=>{const rid=+b.dataset.rid,cid=+b.dataset.cid;await abkVote(rid,b.dataset.tid);if(!IV.d||+IV.d.rid!==rid||IV.done||!IV.d.cands.some(c=>+c.id===cid))return;IV.d.at=performance.now()-400;avPick(cid)};
S8A.cheer=()=>{if(!s8Clk('.ap2 [data-act="cheer"]'))ap2Open('cheer')};
S8A.news=b=>{if(!s8Clk(`.ap2-pn [data-act="acnw"][data-id="${CSS.escape(b.dataset.id)}"]`))ap2Open('cheer')};

/* ---------- 나: 명함, 내 캐스팅(주황), 내 최애, 촉과 리그, 내 광고판 ---------- */
const S8_ME=['cast','fav','game','ad'];
function s8MeOn(){const p=m3Pg();return ME3_ON&&!!p&&m3Own(p)&&M3.k==='home'&&document.documentElement.classList.contains('me3on')}
S8V.me={key:()=>'me',op:()=>S8.open.me||0,ws(o){const t=dtTall()?90:0,b=(o?173:259)-t/3,L=[404+t];for(let i=1;i<=3;i++)L.push(i===o?518:b);return L.concat(0)},go(i){S8.open.me=i;if(!ARC.mine)arcMine().then(()=>dtPaint()).catch(()=>{})}};
const s8Li=L=>L.length?`<ul class="s8-li">${L.map(x=>`<li>${x}</li>`).join('')}</ul>`:'';
function s8Me(){const pg=m3Pg(),g=m3Guest(pg),nm=((pg.querySelector('.c2me h1')||{}).textContent||'').trim()||(PROF&&PROF.nickname)||'게스트',S=[...pg.querySelectorAll('.c2me .sts .st,#svCard .sv-st span')].map(e=>[(e.querySelector('b')||{}).textContent||'',(e.querySelector('small')||{}).textContent||e.textContent.replace((e.querySelector('b')||{}).textContent||'','')]).map(x=>x.map(y=>y.trim())).filter(x=>x[0]&&x[1]),un=PROF?ntUn():[],L=f5List();
 if(!ARC.mine&&!S8.am){S8.am=1;arcMine().then(()=>dtPaint()).catch(()=>{})}
 const gr=((pg.querySelector('.c2me .gr')||{}).textContent||'').trim(),card=s8P(0,{c:'z',l:'내 명함',nk:1,op:s8Fl(48,300,[`<p class="s8-k">${esc(g?'이 기기에만 저장돼 있어요':gr)}</p>`,`<h1 class="s8-n2" style="${dtFs(nm)}">${esc(nm)}</h1>`,S.length?`<div class="s8-ns">${S.slice(0,2).map(x=>`<span><b>${esc(x[0])}</b><small>${esc(x[1])}</small></span>`).join('')}</div>`:'',...un.slice(0,3).map(x=>{const [t,s]=ntInfo(x);return `<button type="button" class="s8-nt" data-s8a="nt" data-id="${+x.id}"><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}</button>`})])+s8Fl(0,300,[g?`<div class="s8-bt v">${s8B('계정 연동하기','clk','m',{q:'#svCard [data-act="sv-open"]'})}</div>`:'',`<div class="s8-bt">${g?s8L('로그인','clk',{q:'#svCard [data-act="ga-login"]'})+s8L('설정','clk',{q:'#svCard [data-act="ga-set"]'}):s8B(un.length?`알림 ${un.length}개`:'알림','ntl')+s8B('설정','clk','',{q:'.me-gear'})}</div>`],'',44)});
 const M=(ARC.mine&&(ARC.mine.shelf||ARC.mine.works))||[],cs=M.flatMap(w=>(w.r||[]).filter(r=>r.n).map(r=>({t:w.t,ch:r.ch,n:r.n,p:r.p}))),c0=cs.find(x=>arcFace(x.n,x.p)),n0=cs.length,vt=(S.find(x=>/표/.test(x[1]))||['0'])[0];
 const d=m4Duo(pg),ad=g?[]:adRows().filter(x=>x.g===0),aw=m4AdWork(pg),fa=L.find(x=>x.k==='a'),fw=L.find(x=>x.k==='w'),fu=fa?c2Ph(fa.label):fw&&f5S(fw).d?f5Po(f5S(fw).d.po):'',pct=m3Num(/(\d+)\s*%/,pg.querySelector('#meCk')),pk=(M4.lg&&M4.lg.picks)||[];
 const pan=(i,c,l,im,big,un2,line,list,b,q)=>s8P(i,{c,l,ba:im,cl:`<span class="s8-mt"><b>${l}</b>${big?`<em>${esc(big)}${un2?`<small>${un2}</small>`:''}</em>`:'<br>'}<small>${line}</small></span>`,op:s8Fl(488,400,[`<h2 class="s8-h2">${l}</h2>`,list||`<p class="s8-s">${line}</p>`,`<div class="s8-bt">${s8B(b,'me',i===1?'k':'',{k:q})}</div>`])});
 const im=(u,w)=>u?s8Ph(u,{h:.59,at:.42,w:w||518,c:'cv'}):'',word=(a)=>a;
 const p1=pan(1,'o key','내 캐스팅',im(c0?arcFace(c0.n,c0.p):m3Bg('cast',pg)),vt,'표',c0?`가장 최근엔<br><b>${esc(chS(c0.ch||''))}</b>`:'첫 배역을<br>골라 보세요',s8Li(cs.slice(0,3).map(x=>`<b>${esc(chS(x.ch||''))}</b> ${esc(dnS(x.n||''))}`)),n0||+vt?'내 캐스팅 열기':'첫 배역 고르기','cast');
 const p2=pan(2,'key','내 최애',im(fu),String(L.length||0),'명',L.length?esc(L.slice(0,3).map(x=>f5Nm(x.label)).join(', ')):'최애를 하나<br>정해 볼까요?',s8Li(L.slice(0,4).map((x,i)=>`<button type="button" class="s8-l" data-s8a="fv" data-i="${i}">${esc(f5Nm(x.label))}</button>`)),L.length?'내 최애로 가기':'최애 고르기','fav');
 const du=(c,w,h)=>`<span class="s8-du ${c}">${[d[0],d[1]].map(n=>`<span>${dtImg(ckPhoto(n),w*s8U(),h*s8U(),dnS(n),c==='a'?.27:undefined)}</span>`).join('')}</span>`,duo=d?du('a',300,234)+du('b',330,470):'';
 const p3=pan(3,'key','촉과 리그',duo,pct||(pk.length?String(pk.length):''),pct?'% 적중':'명 영입',pk.length?`우리 팀 ${esc(pk.slice(0,2).map(x=>dnS(x.name)).join(', '))}`:'누가 이길지<br>맞혀 볼까요?','','촉과 리그 열기','game');
 const p4=pan(4,'key','내 광고판',im(ad[0]&&ad[0].img||(aw?(m4Back(aw)||s8Pw(hubPoster(aw),'w780')):''),380),String(ad.length),'개',ad.length?esc(ad[0].s||''):'최애에게 거는<br>하루 광고',s8Li(ad.slice(0,3).map(x=>esc(x.s||''))),ad.length?'내 광고판 열기':'첫 광고 걸기','ad');
 return s8Wrap('me',card+p1+p2+p3+p4)}
S8V.me.h=s8Me;
S8A.me=b=>{const k=b.dataset.k,pg=m3Pg();if(k==='fav'){const L=f5List();dtFav(true);if(!L.length){DT.add=1;f5Find(null)}return}if(k==='cast'&&/첫/.test(b.textContent)){dtCast();return}s8Clk(`#m3Grid [data-k="${k}"]`)};
S8A.fv=b=>{const y=f5List()[+b.dataset.i];dtFav(true);if(y)dtFavGo(y)};
S8A.nt=b=>ntGo(+b.dataset.id);S8A.ntl=()=>ntSheet();

if(S8.on){const f=dtView;dtView=function(){const v=f.apply(this,arguments);if(v!=='col'||RT.k||document.body.classList.contains('arc-on')||dtTry(()=>wpOn(),false))return v;
  if(document.body.classList.contains('ap2on'))return dtTry(s8ActOn,false)?'act':v;
  if(curView()==='page'&&dtTry(s8MeOn,false))return 'me';return v};
 setInterval(()=>{if(DT.on&&!document.hidden&&(DT.v==='act'||DT.v==='me'))dtTry(dtPaint)},900)}
