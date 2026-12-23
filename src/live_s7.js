/* ===== 촉 탭 v2 (12/1 시안 반영): 예측 시장형 목록, 마켓 상세, 내 촉, 촉 순위 =====
   VS 한판처럼 한 대결을 크게 보여주는 대신, 여러 질문을 카드 목록으로 훑고 확률 숫자와 그래프로 흐름을 읽게 함
   질문 유형마다 카드 모양이 다름: 맞대결형(두 사진), 작품 비교형(두 포스터), 예 아니오형(한 장 이미지와 하나의 확률)
   포인트는 현금이나 상품으로 바꿀 수 없음. 걸 수 있는 포인트는 서버 규칙대로 10, 30, 50 */
PMK.award={tag:'시상식',res:'시상식 결과가 나오면 바로 정산'};
const CK={v:'list',f:'all',lim:12,cur:null,side:null,stake:30,recent:{},rank:null,mineAt:0,tick:null};
const CK_DUEL=['role','vs','pv','hx'],CK_WORK=['nf_kr','nf_gl','yt','box'];
const CK_F=[['all','전체',null],['plaza','팬 투표',['role','vs']],['buzz','화제성',['hx','pv','pvb']],['award','시상식',['award']],['nf','넷플릭스',['nf_kr','nf_gl','nfin']],['yt','유튜브',['yt']],['box','극장',['box']],['ev','사건',['ev']]];
function ckType(m){return CK_DUEL.includes(m.kind)?'duel':CK_WORK.includes(m.kind)?'work':'yn'}
function ckSz(u,s){return u?String(u).replace(/\/t\/p\/(?:w\d+|h\d+|original)\//,'/t/p/'+(s||'w500')+'/'):''}
function ckNm(n){return dnS(String(n||''))}
function ckPerson(m){if(m.kind==='award')return typeof m.now==='string'?m.now:null;if(m.kind==='pvb'){const x=/^(.+?),/.exec(m.q||'');return x?x[1].trim():null}return null}
function ckPhoto(n,s){if(!n)return '';const a=AMF[n];return a&&a.p?'https://image.tmdb.org/t/p/'+(s||'w500')+a.p:ckSz(IMG['p:'+n],s)}
function ckImg(m,k){if(ckType(m)==='duel')return ckPhoto(m[k].name);if(ckType(m)==='work')return ckSz(m[k].img);if(m.a&&m.a.img)return ckSz(m.a.img);return ckPhoto(ckPerson(m))}
function ckPh(u,label,cls){return u?`<span class="ck-ph ${cls||''}" style="--u:url('${esc(u)}');background-image:url('${esc(u)}')"></span>`:(typeof c2GenPoster==='function'&&label?`<span class="ck-ph ${cls||''}" style="background-image:url('${c2GenPoster({id:'ck:'+label,title:String(label).slice(0,24)})}')"></span>`:`<span class="ck-ph ck-ini ${cls||''}"><b>${esc(String(label||'').trim().slice(0,1)||'?')}</b></span>`)}
function ckPa(m){const sa=+m.sa||0,sb=+m.sb||0,t=sa+sb;return t?Math.round(sa/t*100):50}
function ckQ(m){return m.kind==='role'?'누가 더 많은 표를 받을까?':m.kind==='vs'?'VS 한판에서 누가 더 뽑힐까?':String(m.q||'')}
function ckSub(m){return m.kind==='role'||m.kind==='vs'?`《${m.title}》 ${chS(m.ch||'')} 역`:(PMK[m.kind]||PMK.role).tag}
function ckLab(m,k){return ckType(m)==='yn'?String(m[k].name):ckNm(m[k].name)}
function ckLeft(t){const ms=new Date(t)-Date.now();if(ms<=0)return '마감';if(ms<864e5){const h=Math.floor(ms/36e5),mi=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return `마감 ${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}:${String(s).padStart(2,'0')}`}return pmLeft(t)}
function ckNow(m,k){const i=k==='a'?0:1;if(!m.now||!Array.isArray(m.now))return '';if(m.kind==='yt')return `지금 ${fmt(Math.round(+m.now[i]/10000))}만 회`;if(m.kind==='hx'){/* 12/6: 화제성 숫자는 보이지 않음. 진행 중에는 앞섬, 뒤짐, 박빙만 */const a=+m.now[0],b=+m.now[1];if(!isFinite(a)||!isFinite(b))return '';const d=i?b-a:a-b;return Math.abs(d)<2?'지금 박빙':d>0?'지금 앞섬':'지금 뒤짐'}if(m.kind==='nf_kr'||m.kind==='nf_gl')return m.now[i]?`이번 주 ${m.now[i]}위`:'';return ''}
function ckPool(m){return (+m.sa||0)+(+m.sb||0)}
function ckList(){const L=(PM.list||[]).filter(m=>new Date(m.closes_at)>Date.now());const f=CK_F.find(x=>x[0]===CK.f);return f&&f[2]?L.filter(m=>f[2].includes(m.kind)):L}
/* 확률 흐름: A쪽 선(라임)과 B쪽 선(핑크) */
function ckChart(m){const h=(m.hist||[]).slice(),now=Date.now()/1000,cur=ckPa(m)/100;if(!h.length)h.push([now-3600,.5]);h.push([now,cur]);
 const t0=h[0][0],t1=Math.max(h[h.length-1][0],t0+1),W=340,H=120,y=p=>(H-10-(+p)*(H-20)).toFixed(1),x=t=>((t-t0)/(t1-t0)*W).toFixed(1);
 const la=h.map(([t,p],i)=>(i?'L':'M')+x(t)+' '+y(p)).join(' '),lb=h.map(([t,p],i)=>(i?'L':'M')+x(t)+' '+y(1-p)).join(' '),last=h[h.length-1];
 const d0=h.length>2?Math.round((cur-(+h[Math.max(0,h.length-6)][1]))*100):0;
 return {svg:`<svg class="ck-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(ckLab(m,'a'))} 확률 ${Math.round(cur*100)}%"><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" class="mid"/><path d="${lb}" class="lb"/><path d="${la}" class="la"/><circle cx="${x(last[0])}" cy="${y(last[1])}" r="5" class="dot"/></svg>`,d:d0}}

/* ---------- 목록 ---------- */
function ckTabs(){return `<div class="ck-seg" role="tablist">${[['list','열린 촉'],['mine','내 촉'],['rank','촉 순위']].map(([k,l])=>`<button role="tab" aria-selected="${CK.v===k||(k==='list'&&CK.v==='det')}" class="${CK.v===k||(k==='list'&&CK.v==='det')?'on':''}" data-act="ckview" data-v="${k}">${l}</button>`).join('')}</div>`}
function ckHead(){const pts=PROF?+PROF.points||0:null;return `<div class="ck-top"><div><h2>촉</h2><p>모두와 바깥 세상의 다음 일을 먼저 맞혀 보세요</p></div>${pts!=null?`<div class="ck-pts"><b>${fmt(pts)}</b><small>내 포인트</small></div>`:''}</div>${ckTabs()}`}
function ckOddsBtn(m,k,cls){const o=pmOdds(m,k,30);return `<button class="ck-bt ${cls}" data-act="ckopen" data-id="${+m.id}" data-k="${k}"><span>${esc(ckLab(m,k))}</span><em>${o.toFixed(1)}배</em></button>`}
function ckHero(m){const t=ckType(m),pa=ckPa(m);
 const bg=t==='yn'?ckPh(ckImg(m,'a'),ckPerson(m)||ckQ(m),'full'):`${ckPh(ckImg(m,'a'),ckLab(m,'a'),'half l')}${ckPh(ckImg(m,'b'),ckLab(m,'b'),'half r')}`;
 const ch=ckChart(m);
 return `<article class="ck-hero" data-act="ckopen" data-id="${+m.id}">${bg}<span class="ck-cd" data-cd="${esc(m.closes_at)}">${ckLeft(m.closes_at)}</span><span class="ck-kd">${esc(ckSub(m))}</span>
 <div class="ck-hb"><b class="ck-hq">${esc(ckQ(m))}</b><div class="ck-big"><span class="num">${pa}%</span><small>${esc(ckLab(m,'a'))} 쪽 확률${ch.d?`, 최근 <b class="${ch.d>0?'up':'dn'}">${ch.d>0?'+':''}${ch.d}%p</b>`:''}</small></div>
 <div class="ck-bts">${ckOddsBtn(m,'a','y')}${ckOddsBtn(m,'b','n')}</div></div></article>`}
function ckMeta(m){return `<div class="ck-ft"><span>${+m.n?`예측 ${fmt(+m.n)}명, ${fmt(ckPool(m))}P`:'아직 예측이 없어요'}</span><span>자세히 보기</span></div>`}
function ckCard(m){const t=ckType(m),pa=ckPa(m),K=PMK[m.kind]||PMK.role,top=`<div class="ck-mt"><span>${esc(m.kind==='role'||m.kind==='vs'?K.tag+', '+ckSub(m):K.tag)}</span><span data-cd="${esc(m.closes_at)}">${ckLeft(m.closes_at)}</span></div>`;
 if(t==='duel')return `<article class="ck-card" data-act="ckopen" data-id="${+m.id}">${top}<b class="ck-q">${esc(ckQ(m))}</b>
 <div class="ck-duo">${['a','b'].map(k=>`<div class="ck-p">${ckPh(ckImg(m,k),ckLab(m,k),'tall')}<div class="ck-pn"><b>${esc(ckLab(m,k))}</b><span class="num ${k==='a'?'y':'n'}">${k==='a'?pa:100-pa}%</span></div></div>`).join('')}</div>
 <div class="ck-split"><span style="width:${pa}%"></span><span style="width:${100-pa}%"></span></div>${ckMeta(m)}</article>`;
 if(t==='work')return `<article class="ck-card" data-act="ckopen" data-id="${+m.id}">${top}<b class="ck-q">${esc(ckQ(m))}</b>
 <div class="ck-rows">${['a','b'].map(k=>{const p=k==='a'?pa:100-pa;return `<div class="ck-row">${ckPh(ckImg(m,k),ckLab(m,k),'pst')}<div class="ck-rb"><div class="ck-rt"><b>${esc(ckLab(m,k))}</b><span class="num">${p}%</span></div><div class="ck-bar"><i class="${k==='a'?'y':'n'}" style="width:${p}%"></i></div>${ckNow(m,k)?`<small>${esc(ckNow(m,k))}</small>`:''}</div></div>`}).join('')}</div>${ckMeta(m)}</article>`;
 return `<article class="ck-card" data-act="ckopen" data-id="${+m.id}"><div class="ck-yn">${ckPh(ckImg(m,'a'),ckPerson(m)||ckQ(m),'pst big')}<div class="ck-ynb">${top}<b class="ck-q">${esc(ckQ(m))}</b><div class="ck-yp"><span class="num">${pa}%</span><small>${esc(ckLab(m,'a'))}</small></div></div></div>
 <div class="ck-bts soft">${['a','b'].map(k=>`<button class="ck-bt ${k==='a'?'y':'n'}" data-act="ckopen" data-id="${+m.id}" data-k="${k}">${esc(ckLab(m,k))}</button>`).join('')}</div>${ckMeta(m)}</article>`}
function ckListHTML(){const all=(PM.list||[]).filter(m=>new Date(m.closes_at)>Date.now()),L=ckList();
 const chips=CK_F.filter(f=>!f[2]||all.some(m=>f[2].includes(m.kind))).map(f=>`<button class="${CK.f===f[0]?'on':''}" data-act="ckf" data-f="${f[0]}">${f[1]}</button>`).join('');
 if(!L.length)return `<div class="ck-chips">${chips}</div><div class="ck-empty"><b>${all.length?'이 유형은 지금 열린 촉이 없어요':'열린 촉을 모두 예측했어요'}</b><span>결과가 나오면 정산 포인트가 들어와요. 내 촉에서 진행 상황을 볼 수 있어요</span></div>`;
 const s=L.slice().sort((x,y)=>new Date(x.closes_at)-new Date(y.closes_at)),hero=s[0],rest=L.filter(m=>m!==hero);
 return `<div class="ck-chips">${chips}</div>${ckHero(hero)}${rest.slice(0,CK.lim).map(ckCard).join('')}${rest.length>CK.lim?`<button class="ck-more" data-act="ckmore">열린 촉 ${rest.length-CK.lim}개 더 보기</button>`:''}`}

/* ---------- 상세 ---------- */
/* 12/3: 사진을 한 번 탭하면 고르고 그 위에 걸 포인트 칩, 같은 사진을 한 번 더 탭하면 예측 완료 */
function ckOvHTML(m,k){const pts=PROF?+PROF.points||0:null,o=pmOdds(m,k,CK.stake);
 return `<div class="ck-ov ${k==='a'?'y':'n'}"><span class="ck-ovl">${esc(ckLab(m,k))} 쪽에 걸기${pts!=null?`<small>내 포인트 ${fmt(pts)}</small>`:''}</span><span class="ck-ovs">${[10,30,50].map(v=>`<span role="button" tabindex="0" class="${CK.stake===v?'on':''}${pts!=null&&pts<v?' off':''}" data-act="ckstake" data-v="${v}">${v}P</span>`).join('')}</span><span class="ck-ovt"><b>사진을 한 번 더 탭하면 ${CK.stake}P 예측</b>${o?`<small>맞히면 +${Math.round(CK.stake*o)}P</small>`:''}</span></div>`}
function ckFind(id){return (PM.list||[]).find(m=>+m.id===+id)||(PM.done&&+PM.done.id===+id?PM.done:null)}
function ckDetHTML(m){const t=ckType(m),pa=ckPa(m),done=PM.done===m,sel=done?m.my:CK.side,K=PMK[m.kind]||PMK.role,pts=PROF?+PROF.points||0:null,ch=ckChart(m);
 const pick=k=>{const p=k==='a'?pa:100-pa,u=t==='yn'?'':ckImg(m,k);return `<button class="ck-pick ${k==='a'?'y':'n'} ${sel===k?'on':''} ${t==='yn'?'yn':''}" data-act="ckside" data-k="${k}" aria-pressed="${sel===k}"${done?' disabled':''}>${t==='yn'?'':ckPh(u,ckLab(m,k),'fill')}<span class="ck-pkb"><b>${esc(ckLab(m,k))}</b>${ckNow(m,k)?`<small>${esc(ckNow(m,k))}</small>`:''}<span class="num">${p}%</span></span>${sel===k?`<span class="ck-mine">${done?'예측 완료':'내 선택'}</span>`:''}</button>`};
 const odds=sel&&!done?pmOdds(m,sel,CK.stake):null,rc=CK.recent[m.id];
 const rule=m.kind==='role'?'판이 마감되면 실제 득표로 정산해요. 내 표는 빼고 계산하고, 10표 미만이거나 동점이면 포인트를 돌려드려요.':m.kind==='vs'?`${pmEnd(m.resolve_at)}까지 VS 한판에서 이 대결의 선택으로 정산해요. 내 VS 선택은 빼고, 5표 미만이거나 동점이면 포인트를 돌려드려요.`:m.kind==='ev'?`${pmEnd(m.resolve_at)}까지 관련 보도가 확인되면 예, 없으면 아니오로 정산해요.`:m.kind==='award'?'시상식에서 이 부문 수상자가 발표되면 바로 정산해요. 시상식이 미뤄지면 포인트를 돌려드려요.':`${esc(m.res||K.res)}. 동점이면 포인트를 돌려드려요.`;
 return `<div class="ck-det"><div class="ck-dh"><button class="ck-back" data-act="ckback"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>촉 목록</button><span data-cd="${esc(m.closes_at)}">${ckLeft(m.closes_at)}</span></div>
 <div class="ck-dt"><small>${m.kind==='role'||m.kind==='vs'?`<a href="#${esc(m.topic_id)}">${esc(ckSub(m))}</a>`:esc(ckSub(m))}</small><h3>${esc(ckQ(m))}</h3></div>
 ${t==='yn'?`<div class="ck-ynhero">${ckPh(ckImg(m,'a'),ckPerson(m)||ckQ(m),'fill')}</div>`:''}
 <div class="ck-picks ${t==='yn'?'yn':''}">${pick('a')}${pick('b')}</div>
 ${!done&&sel&&t!=='yn'?ckOvHTML(m,sel):''}${done?'':sel&&t!=='yn'?'':`<p class="ck-hint">${sel?'같은 쪽을 한 번 더 탭하면 예측돼요. 걸 포인트는 사진 위에서 바꿔요':''}${pts!=null?`${sel?', ':''}내 포인트 ${fmt(pts)}`:''}</p>`}
 ${ckRelHTML(m)}
 <section class="ck-box"><div class="ck-bh"><b>확률 흐름</b>${ch.d?`<span class="${ch.d>0?'up':'dn'}">${esc(ckLab(m,'a'))} 최근 ${ch.d>0?'+':''}${ch.d}%p</span>`:`<span>예측한 사람들이 건 포인트 비율</span>`}</div>${ch.svg}
 <div class="ck-lg"><span class="la">${esc(ckLab(m,'a'))} ${pa}%</span><span class="lb">${esc(ckLab(m,'b'))} ${100-pa}%</span><em>득표율이 아니라 예측 포인트 비율이에요</em></div></section>
 ${done?`<section class="ck-box ck-ok"><b>${esc(ckLab(m,m.my))} 쪽에 ${+m.stake}P 예측 완료</b><span>${esc(m.res||K.res)}되면 알림과 포인트로 알려드려요</span><button class="ck-go" data-act="ckback">다른 촉 보기</button></section>`:
 `<section class="ck-box ck-bet ${sel?'on':''}"><div class="ck-bh"><b>${sel?`${esc(ckLab(m,sel))} 쪽에 걸기`:'어느 쪽이 맞을까요?'}</b><span>${pts!=null?`내 포인트 ${fmt(pts)}`:'로그인 후 예측'}</span></div>
 <div class="ck-amt"><span class="num">${CK.stake}</span><small>P</small></div>
 <div class="ck-stk">${[10,30,50].map(v=>`<button class="${CK.stake===v?'on':''}" data-act="ckstake" data-v="${v}"${pts!=null&&pts<v?' disabled':''}>${v}P</button>`).join('')}</div>
 <div class="ck-win"><span>맞히면 받는 포인트</span><b>${odds?`+${Math.round(CK.stake*odds)}P (${odds.toFixed(1)}배)`:'쪽을 먼저 골라요'}</b></div>
 <button class="ck-go" data-act="ckgo"${sel?'':' disabled'}>${sel?`${CK.stake}P 예측하기`:'위에서 한쪽을 골라요'}</button></section>`}
 <section class="ck-recent"><b>방금 들어온 촉</b>${rc===undefined?'<p class="ck-mute">불러오는 중</p>':rc.length?rc.map(r=>`<div><span>${esc(r.nick||'익명')} <em class="${r.side==='a'?'y':'n'}">${esc(ckLab(m,r.side))}</em> ${+r.stake}P</span><small>${esc(ckAgo(r.at))}</small></div>`).join(''):'<p class="ck-mute">첫 촉의 주인공이 되어 보세요</p>'}</section>
 <details class="ck-rule"><summary>정산 기준</summary><p>${rule}</p></details>
 </div>`}
function ckAgo(t){const s=(Date.now()-new Date(t))/1000;return s<60?'방금':s<3600?`${Math.floor(s/60)}분 전`:s<86400?`${Math.floor(s/3600)}시간 전`:`${Math.floor(s/86400)}일 전`}

/* ---------- 내 촉, 촉 순위 ---------- */
function ckMineHTML(){if(!USER||!PROF)return `<div class="ck-empty"><b>로그인하면 내 촉을 모아 볼 수 있어요</b><button class="ck-go" data-act="cklogin">로그인</button></div>`;
 const M=PM.mine;if(!M)return '<p class="ck-mute pad">불러오는 중</p>';const B=M.bets||[],live=B.filter(b=>!b.result),past=B.filter(b=>b.result).slice(0,12);
 const rate=+M.done?Math.round(+M.hit/+M.done*100):null;
 const th=b=>{const u=b.img?ckSz(b.img,'w342'):CK_DUEL.includes(b.kind)?ckPhoto(b.pick,'w342'):'';return ckPh(u,b.pick,'th')};
 const lv=b=>{const est=Math.round(+b.stake*Math.min(5,Math.max(1.2,100/Math.max(1,+b.pa_now||50))));const up=+b.pa_now>=+b.pa_then;
  return `<div class="ck-mr">${th(b)}<div class="ck-mb"><small>${esc((PMK[b.kind]||PMK.role).tag)}, ${new Date(b.closes_at)>Date.now()?pmLeft(b.closes_at)+' 마감':pmEnd(b.resolve_at)+' 정산'}</small><b>${esc(b.title?`《${b.title}》 `:'')}${esc(ckNm(b.pick))} 쪽 ${+b.stake}P</b><span>걸 때 ${+b.pa_then}%, 지금 <b class="${up?'up':'dn'}">${+b.pa_now}%</b></span></div><span class="ck-mv ${up?'up':''}" title="지금 배당으로 맞히면 돌려받는 포인트(건 포인트 포함). 마감 때 배당으로 확정돼요"><small>맞히면</small><b class="num">${est}P</b></span></div>`};
  const ps=b=>{b.pick=b.pick||(b.side==='a'?b.na:b.nb);const w=b.result==='win',r=b.result==='refund'||b.result==='void',wn=b.win?(b.win==='a'?b.na:b.nb):null;
  const why=w?`${esc(ckNm(b.pick))} 쪽에 ${+b.stake}P, 맞혔어요`:r?`${ckVoidWhy(b)}, ${+b.stake}P 돌려받음`:`결과는 <b class="ck-wn">${esc(ckNm(wn)||'상대 쪽')}</b>, 내 픽은 ${esc(ckNm(b.pick))}`;
  return `<button class="ck-mr ck-pr" data-act="ckpast" data-id="${+b.id}"><span class="ck-res ${w?'w':r?'r':'l'}">${w?'적중':r?'무효':'빗나감'}</span><div class="ck-mb"><b>${esc(ckPastQ(b))}</b><span>${why}</span></div><span class="num ck-mv ${w?'up':''}">${w?'+'+(+b.payout||0):r?'±0':'-'+(+b.stake)}</span><svg class="ck-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`};
 return `<section class="ck-stats"><div><b class="num y">${rate!=null?rate+'%':'-'}</b><small>적중률</small></div><div><b class="num">${+M.hit}/${+M.done}</b><small>맞힌 촉</small></div><div><b class="num">+${fmt(+M.won||0)}</b><small>받은 포인트</small></div></section>
 <section class="ck-ms"><h4>진행 중 ${live.length}개</h4>${live.length?live.map(lv).join(''):'<p class="ck-mute">진행 중인 촉이 없어요. 열린 촉에서 골라 보세요</p>'}</section>
 ${past.length?`<section class="ck-ms"><h4>지난 결과 <small>눌러서 다시 보기</small></h4>${past.map(ps).join('')}</section>`:''}<p class="ck-foot">지금 비율로 계산한 예상 포인트예요</p>`}
function ckPastQ(b){return b.q||(b.title?`《${b.title}》 ${chS(b.ch||'')} 역`:'')}
function ckVoidWhy(b){return b.va!=null&&b.vb!=null&&+b.va===+b.vb?'동점이라 무효':b.kind==='role'?'10표가 모이지 않아 무효':b.kind==='vs'?'선택이 모자라 무효':'결과를 확정하지 못해 무효'}
function ckVal(b,v){if(v==null||v==='')return '';v=+v;const k=b.kind;
 if(k==='role'||k==='vs')return `${fmt(v)}표`;if(k==='box')return `관객 ${fmt(v)}명`;if(k==='nf_kr'||k==='nf_gl')return -v>=11?'10위 밖':`${-v}위`;
 if(k==='pv'||k==='yt')return `조회 ${fmt(v)}`;if(k==='hx'&&typeof hxIcon==='function')return hxIcon(v,true,26);return ''}
function ckPastHTML(b){b.pick=b.pick||(b.side==='a'?b.na:b.nb);const t=ckType(b),w=b.result==='win',r=b.result==='refund'||b.result==='void',duel=CK_DUEL.includes(b.kind);
 const lab=k=>{const n=k==='a'?b.na:b.nb;return t==='yn'?String(n||(k==='a'?'예':'아니오')):ckNm(n)};
 const img=k=>{const u=k==='a'?b.ia:b.ib;if(t==='yn')return c3YnImg(b,b.ia);return u?ckSz(u,'w500'):duel?ckPhoto(k==='a'?b.na:b.nb,'w500'):c3Po(k==='a'?b.na:b.nb,b.kind)};
 const card=k=>{const won=b.win===k&&!r,mine=b.side===k;return `<div class="ck-pick ck-pp ${k==='a'?'y':'n'} ${won?'won':''} ${mine?'on':''} ${t==='yn'&&!img(k)?'yn':''}">${t==='yn'&&!img(k)?'':ckPh(img(k),lab(k),'fill').replace('<span ',duel||t==='yn'&&c3Who(b)&&!b.ia?'<span ':'<span data-vfu="1" ')}<span class="ck-pkb"><b>${esc(lab(k))}</b>${ckVal(b,k==='a'?b.va:b.vb)?`<span class="num">${ckVal(b,k==='a'?b.va:b.vb)}</span>`:''}</span>${won?'<span class="ck-win-b">결과</span>':''}${mine?'<span class="ck-mine">내 픽</span>':''}</div>`};
 const head=r?`${ckVoidWhy(b)}였어요`:w?'맞혔어요':'빗나갔어요';
 const sub=r?`건 ${+b.stake}P는 그대로 돌려드렸어요`:w?`${+b.stake}P를 걸어 ${+b.payout||0}P를 받았어요${b.odds?` (${(+b.odds).toFixed(1)}배)`:''}`:`${esc(ckNm(b.pick))} 쪽에 건 ${+b.stake}P를 잃었어요. 결과는 ${esc(lab(b.win))} 쪽이었어요`;
 const then=`<p class="ck-mute">걸 때 내 쪽 예측 비율 ${+b.pa_then}%, 마감 때 ${+b.pa_now}%${b.settled_at?`, ${new Date(b.settled_at).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})} 정산`:''}</p>`;
 const note=b.kind==='role'?'<p class="ck-mute">배역 촉은 내 표를 빼고 정산해요. 위 숫자는 지금 전체 득표예요</p>':'';
 const go=b.topic_id&&(b.kind==='role'||b.kind==='vs')?`<a class="ck-go" href="#${esc(b.topic_id)}">이 판 투표 결과 보러 가기</a>`:'';
 return `<div class="ck-det ck-past"><div class="ck-dh"><button class="ck-back" data-act="ckview" data-v="mine"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>내 촉</button><span>정산 끝</span></div>
 <div class="ck-dt"><small>${b.kind==='role'||b.kind==='vs'?esc(ckSub(b)):esc((PMK[b.kind]||PMK.role).tag)}</small><h3>${esc(ckQ(b))}</h3></div>
 <div class="ck-picks ${t==='yn'&&!img('a')?'yn':''}">${card('a')}${card('b')}</div>
 <section class="ck-box ck-verdict ${w?'w':r?'r':'l'}"><b>${head}</b><span>${sub}</span>${then}${note}${go}</section></div>`}
function ckRankHTML(){const R=CK.rank;if(!R)return '<p class="ck-mute pad">불러오는 중</p>';
 return `<section class="ck-box ck-rank"><div class="ck-bh"><b>이번 주 촉 순위</b><span>${R.me?`나는 ${+R.me.rk}위`:'2개 이상 정산되면 순위에 올라요'}</span></div>
 ${R.top.length?R.top.map(r=>`<div class="ck-rr ${+r.rk===1?'first':''}"><b class="num">${+r.rk}</b><span>${esc(r.nick||'익명')}</span><small>${+r.done}개 중 ${+r.hit}개</small></div>`).join(''):'<p class="ck-mute">이번 주 정산된 촉이 쌓이면 순위가 나와요</p>'}</section>
 <p class="ck-foot">지난 7일 동안 정산된 촉 기준이에요. 맞힌 개수, 적중률 순서로 매겨요</p>`}

/* ---------- 그리기 ---------- */
async function ckPaint(box){if(VSMODE!=='pm')return;let body='';
 if(CK.v==='det'){const m=ckFind(CK.cur);if(!m){CK.v='list';return ckPaint(box)}body=ckDetHTML(m)}
 else if(CK.v==='past'){const b=(PM.mine&&PM.mine.bets||[]).find(x=>+x.id===+CK.cur);if(!b){CK.v='mine';return ckPaint(box)}body=ckPastHTML(b)}
 else if(CK.v==='mine')body=(CK.auto?'<p class="ck-auto">열린 촉을 모두 예측해서 내 촉을 먼저 보여 드려요. 새 촉이 열리면 열린 촉으로 돌아가요</p>':'')+ckMineHTML();else if(CK.v==='rank')body=ckRankHTML();else body=ckListHTML();
 box.innerHTML=`<div class="ck">${ckHead()}${body}</div>`;ckTick()}
function ckTick(){clearInterval(CK.tick);CK.tick=setInterval(()=>{const els=document.querySelectorAll('#duel [data-cd]');if(!els.length||VSMODE!=='pm'){clearInterval(CK.tick);return}els.forEach(e=>{e.textContent=ckLeft(e.dataset.cd)})},1000)}
async function ckNames(L){const n=[];L.forEach(m=>{if(CK_DUEL.includes(m.kind))n.push(m.a.name,m.b.name);const p=ckPerson(m);if(p)n.push(p)});if(n.length){try{await loadNames(n.slice(0,60))}catch(e){}}}
pmRender=async function(box){if(!box)return;box.innerHTML=`<div class="ck">${ckHead()}<p class="ck-mute pad">촉을 불러오는 중</p></div>`;
 const want=PM.want;await pmLoad();if(VSMODE!=='pm')return;
 if(want){const m=ckFind(want);if(m){CK.v='det';CK.cur=+m.id;CK.side=null}}
 /* 12/6 David: 열린 촉을 모두 예측했으면 새 촉이 열릴 때까지 기본 화면은 내 촉(열린 촉 탭을 직접 누르면 그대로 열린 촉) */
 else if(CK.v==='list'&&!CK.pinList&&USER&&PROF&&!(PM.list||[]).some(m=>new Date(m.closes_at)>Date.now())){CK.v='mine';CK.auto=1;
  if(Date.now()-CK.mineAt>15000){CK.mineAt=Date.now();try{PM.mine=await rpc('pm_mine',{})}catch(x){}const L=(PM.mine&&PM.mine.bets||[]).filter(x=>CK_DUEL.includes(x.kind)).map(x=>x.pick);if(L.length){try{await loadNames(L.slice(0,30))}catch(x){}}}
  if(VSMODE!=='pm')return}
 await ckPaint(box);ckNames((PM.list||[]).slice(0,24)).then(()=>{if(VSMODE==='pm')ckPaint(box)});
 if(CK.v==='det')ckRecent(CK.cur,box)};
async function ckRecent(id,box){try{CK.recent[id]=await rpc('pm_recent',{mid:+id})||[]}catch(e){CK.recent[id]=[]}if(CK.v==='det'&&+CK.cur===+id)ckPaint(box)}
function ckSetIdx(id){const i=(PM.list||[]).findIndex(m=>+m.id===+id);if(i>=0)PM.i=i}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="ck"]');if(!b||VSMODE!=='pm')return;let a=b.dataset.act;const box=$('#duel');if(!box||!box.contains(b))return;e.preventDefault();e.stopPropagation();
 if(a==='ckview'){CK.v=b.dataset.v;CK.auto=0;if(CK.v==='list')CK.pinList=1;PM.done=null;track&&track('ck_view',{m:{v:CK.v}});
  if(CK.v==='mine'&&USER&&PROF&&Date.now()-CK.mineAt>15000){CK.mineAt=Date.now();ckPaint(box);try{PM.mine=await rpc('pm_mine',{})}catch(x){}const L=(PM.mine&&PM.mine.bets||[]).filter(x=>CK_DUEL.includes(x.kind)).map(x=>x.pick);if(L.length){try{await loadNames(L.slice(0,30))}catch(x){}}}
  if(CK.v==='rank'){ckPaint(box);try{CK.rank=await rpc('pm_rank',{days:7})}catch(x){CK.rank={top:[],me:null}}}
  if(CK.v==='list'&&PM.done){PM.list=null;await pmLoad(true)}
  ckPaint(box);scrollTo({top:0});return}
 if(a==='ckpast'){CK.v='past';CK.cur=+b.dataset.id;track&&track('ck_past',{m:{id:CK.cur}});const x=(PM.mine&&PM.mine.bets||[]).find(y=>+y.id===CK.cur);if(x&&CK_DUEL.includes(x.kind)){try{await loadNames([x.na,x.nb].filter(Boolean))}catch(y){}}ckPaint(box);scrollTo({top:0});return}
 if(a==='ckmore'){CK.lim+=12;ckPaint(box);return}
 if(a==='ckf'){CK.f=b.dataset.f;CK.lim=12;track&&track('ck_filter',{m:{f:CK.f}});ckPaint(box);return}
 if(a==='ckopen'){const id=+b.dataset.id;if(!id)return;const m=ckFind(id);if(!m)return;CK.v='det';CK.cur=id;PM.done=null;CK.side=b.dataset.k||null;ckSetIdx(id);track&&track('ck_open',{m:{id,k:m.kind,pre:CK.side?1:0}});ckPaint(box);scrollTo({top:0});ckRecent(id,box);return}
 if(a==='ckback'){const was=PM.done;CK.v='list';CK.side=null;PM.done=null;if(was){PM.list=(PM.list||[]).filter(m=>m!==was)}ckPaint(box);scrollTo({top:0});return}
 if(a==='ckside'&&!PM.done&&CK.side===b.dataset.k)a='ckgo';
 if(a==='ckside'){if(PM.done)return;CK.side=b.dataset.k;try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}ckPaint(box);return}
 if(a==='ckstake'){CK.stake=+b.dataset.v;ckPaint(box);return}
 if(a==='cklogin'){openLoginSheet();return}
 if(a==='ckgo'){const m=ckFind(CK.cur);if(!m||!CK.side||PM.busy)return;if(!USER||!PROF){track&&track('login_prompt',{m:{pm:true}});openLoginSheet();return}
  PM.busy=true;try{const r=await rpc('pm_bet_place',{mid:m.id,side:CK.side,stake:CK.stake});Object.assign(m,{sa:r.sa,sb:r.sb,n:(+m.n||0)+1,my:CK.side,stake:CK.stake});PROF.points=r.points;PM.done=m;PM.side=CK.side;ckSetIdx(m.id);CK.mineAt=0;
   track&&track('pm_bet',{t:m.topic_id,r:m.role_id,m:{stake:CK.stake,k:m.kind,v2:1}});try{navigator.vibrate&&navigator.vibrate([12,40,24])}catch(x){}ckPaint(box);ckRecent(m.id,box)}catch(err){toast(errMsg(err))}PM.busy=false}},true);
/* 다른 곳에서 촉으로 들어올 때(#pm, #pm/ID, 광장 카드) 목록부터 */
(function(){const f=navSpecial;navSpecial=function(h){if(h==='pm'&&!PM.want){CK.v=CK.v==='det'?'list':CK.v;CK.side=null}return f(h)}})();
/* ---------- 배우 페이지: 수상 실적과 다가오는 시상식 후보 (152_awards) ---------- */
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);const pid=PAGE&&PAGE.pid;if(!pid)return r;
 try{const x=await rpc('person_awards',{pid});if(!PAGE||PAGE.pid!==pid)return r;const pg=document.querySelector('.pg.actor');if(!pg)return r;const o=pg.querySelector('#awBox');if(o)o.remove();
  const W=(x&&x.won)||[],N=(x&&x.next)||[];if(!W.length&&!N.length)return r;
  const nx=N.map(n=>`<div class="aw-nx"><div><small>${esc(pmEnd(n.at))} ${esc(n.award)}</small><b>${esc(n.cat)} 후보${n.work?`, 《${esc(n.work)}》`:''}</b></div>${n.mid?`<a class="aw-go" href="#pm/${+n.mid}">받을까? 촉 걸기</a>`:''}</div>`).join('');
  const wn=W.slice(0,8).map(w=>`<li><span class="num">${w.year||''}</span><div><b>${esc(w.award)}${w.cat?' '+esc(w.cat):''}</b>${w.work?`<small>《${esc(w.work)}》</small>`:''}</div></li>`).join('');
  const h=`<section class="aw-box" id="awBox"><header><small>시상식</small><h3>${W.length?`수상 ${W.length}회`:'다가오는 시상식'}</h3></header>${nx}${wn?`<ul>${wn}</ul>`:''}${W.length>8?`<p class="aw-more">외 ${W.length-8}회</p>`:''}</section>`;
  const at=pg.querySelector('#tfBox')||pg.querySelector('.ahero');if(at)at.insertAdjacentHTML('afterend',h)}catch(e){}return r}})();
/* ---------- 광장: "오늘 놓치면 안 돼요"는 모든 콘텐츠를 마감 순으로 한곳에 모으되, 촉은 한 줄로 묶음
   (촉이 같은 시각에 여러 개 마감되면 캐스팅 마감을 밀어내지 않게). 촉 칸은 마감 카운트다운과 현황 카드를 붙여서 ---------- */
hubUrgent=function(){const now=Date.now(),H=36e5,it=[];
 (HUB.dk||[]).forEach(d=>{if(!d.closes_at)return;const left=new Date(d.closes_at)-now;if(left<=0||left>72*H)return;const rs=d.roles||[],m=rs.filter(r=>r.mine).length;if(rs.length&&m>=rs.length)return;
  it.push({at:d.closes_at,k:'cast',tag:'투표 마감',href:'#'+d.id,t:`《${d.title}》`,s:m?`배역 ${rs.length-m}개 남았어요. 내 팀을 완성해요`:`배역 ${rs.length}개, 아직 한 표도 안 했어요`,img:d.vposter||d.poster||''})});
 const pm=(HUB.pm||[]).filter(m=>{const left=new Date(m.closes_at)-now;return left>0&&left<=24*H&&!m.my}).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at));
 if(pm.length){const m=pm[0];it.push({at:m.closes_at,k:'pm',tag:'촉 마감',href:'#pm',t:pm.length>1?`촉 ${pm.length}개가 곧 마감돼요`:ckQ(m),s:pm.length>1?`${ckSub(m)}: ${ckQ(m)}`:(m.n?`${m.n}명이 예측했어요. 맞히면 포인트`:'맞히면 포인트'),img:ckImg(m,'a')})}
 TOPICS.filter(t=>t.closed_at&&now-new Date(t.closed_at)<48*H).forEach(t=>it.push({at:null,res:1,k:'res',tag:'결과 발표',href:'#'+t.id,t:`《${t.title}》`,s:'모두가 고른 캐스팅이 나왔어요. 내 픽과 비교해요',img:hubPoster(t)}));
 TOPICS.filter(t=>hubOpen(t)&&t.opens_at&&now-new Date(t.opens_at)<24*H).forEach(t=>it.push({at:null,k:'new',tag:'오늘 열림',href:'#'+t.id,t:`《${t.title}》`,s:'새로 열린 판이에요. 첫 표의 주인공이 되어 보세요',img:hubPoster(t)}));
 it.sort((a,b)=>(a.at?new Date(a.at):9e15)-(b.at?new Date(b.at):9e15)||(b.res||0)-(a.res||0));
 const top=it.slice(0,5),hi=PROF?`<b>${esc(PROF.nickname)}</b>님, 오늘 놓치면 안 돼요`:'오늘 놓치면 안 돼요';
 const cd=x=>x?`<span class="ug-cd" data-cd="${esc(x)}"></span>`:'';const first=top[0],rest=top.slice(1);
 return `<section class="hb-ug"><header><h1>${hi}</h1>${PROF?`<a class="ug-pt" href="#u/${encodeURIComponent(PROF.nickname)}"><b class="num">${fmt(PROF.points)}</b>P</a>`:''}</header>
 ${first?`<a class="ug-hero" href="${first.href}"${first.img?` style="--bg:url('${esc(first.img)}')"`:''}><span class="ug-tag">${esc(first.tag)}</span>${cd(first.at)}<b>${esc(first.t)}</b><small>${esc(first.s)}</small><em>바로 가기</em></a>`
  :`<a class="ug-hero" href="#cast"><span class="ug-tag">오늘의 캐스팅</span><b>급한 마감은 없어요</b><small>여유 있게 배역 하나씩 골라 봐요</small><em>투표하러 가기</em></a>`}
 ${rest.length?`<ul class="ug-list">${rest.map(x=>`<li><a href="${x.href}">${x.img?`<span class="ug-po"><img src="${esc(String(x.img).replace(/\/t\/p\/w(92|154|185)\//,'/t/p/w342/'))}" alt="" loading="lazy"></span>`:''}<span class="ug-tag">${esc(x.tag)}</span><span class="ug-tx"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.at?cd(x.at):'<span class="ug-cd n">NEW</span>'}</a></li>`).join('')}</ul>`:''}</section>`};
function hubCkCard(m){const t=ckType(m),pa=ckPa(m);
 const img=t==='yn'?ckPh(ckImg(m,'a'),ckPerson(m)||ckQ(m),'one'):`${ckPh(ckImg(m,'a'),ckLab(m,'a'),'two')}${ckPh(ckImg(m,'b'),ckLab(m,'b'),'two')}`;
 return `<a class="hbck" href="#pm" data-act="hubpm" data-id="${+m.id}"><div class="hbck-im">${img}<span class="hbck-cd" data-cd="${esc(m.closes_at)}"></span></div><small>${esc((PMK[m.kind]||PMK.role).tag)}</small><b>${esc(m.kind==='role'||m.kind==='vs'?ckSub(m)+', '+ckQ(m):ckQ(m))}</b>
 <div class="hbck-p"><span class="num y">${pa}%</span><em>${esc(ckLab(m,'a'))}</em><span class="num n">${100-pa}%</span></div><div class="ck-split"><span style="width:${pa}%"></span><span style="width:${100-pa}%"></span></div><small>${+m.n?`${fmt(+m.n)}명 예측`:''}</small></a>`}
function hubCkPaint(){const sec=document.querySelector('#hub .hb-pm-s');if(!sec)return;const now=Date.now();
 const L=(HUB.pm||[]).filter(m=>new Date(m.closes_at)>now).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at));
 sec.querySelectorAll('.hb-pm,.hbck-due,.hbck-row,.hb-e').forEach(e=>e.remove());if(!L.length){sec.insertAdjacentHTML('beforeend','<p class="hb-e">열린 촉이 없어요</p>');return}
 const due=L.filter(m=>new Date(m.closes_at)-now<=864e5);
 sec.insertAdjacentHTML('beforeend',`${due.length?`<div class="hbck-due"><span>오늘 마감 촉 <b>${due.length}개</b></span><span class="ug-cd" data-cd="${esc(due[0].closes_at)}"></span></div>`:''}<div class="hbck-row">${L.slice(0,6).map(hubCkCard).join('')}</div>`)}
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);if(curView()!=='hub')return;hubCkPaint();
 const n=[];(HUB.pm||[]).forEach(m=>{if(CK_DUEL.includes(m.kind))n.push(m.a.name,m.b.name);const p=ckPerson(m);if(p)n.push(p)});
 if(n.length&&!hubRender._ck){hubRender._ck=1;loadNames(n.slice(0,30)).then(()=>{if(curView()==='hub')hubCkPaint()}).catch(()=>{})}}})();
/* ---------- 유튜브는 우리 화면 안 팝업에서 재생(12/1): 세션 중 이탈을 줄임
   유튜브 영상 링크(watch, youtu.be, shorts)는 그 영상을, "유튜브에서 찾기"는 작품 예고편과 대표 영상을 팝업으로 보여줌
   클릭 기록은 그대로 go 함수에 남김(nr=1: 기록만). 넷플릭스, 티빙 같은 스트리밍은 다른 사이트 안에 넣을 수 없어 새 탭으로 열림 */
function ytId(u){try{const x=new URL(u);if(/(^|\.)youtu\.be$/.test(x.hostname))return x.pathname.slice(1,12);if(/youtube\.com$/.test(x.hostname)){if(x.searchParams.get('v'))return x.searchParams.get('v');const m=/^\/(?:shorts|embed|live)\/([\w-]{11})/.exec(x.pathname);if(m)return m[1]}}catch(e){}return null}
const YTS={list:[],i:0,more:'',beacon:''};
function ytPaint(){let s=$('#ytSheet');if(!s){s=document.createElement('div');s.id='ytSheet';s.className='yt-sheet';s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.setAttribute('aria-label','영상 보기');document.body.appendChild(s)}
 const v=YTS.list[YTS.i];if(!v){s.remove();return}
 s.innerHTML=`<div class="yt-bg" data-act="ytclose"></div><div class="yt-card"><div class="yt-hd"><b>${esc(v.t||'영상')}</b><button class="yt-x" data-act="ytclose" aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
 <div class="yt-pl"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&playsinline=1&rel=0" title="${esc(v.t||'영상')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
 ${v.ch?`<p class="yt-ch">${esc(v.ch)}</p>`:''}
 ${YTS.list.length>1?`<div class="yt-ls">${YTS.list.map((x,k)=>`<button class="${k===YTS.i?'on':''}" data-act="ytpick" data-i="${k}"><span style="background-image:url('https://i.ytimg.com/vi/${encodeURIComponent(x.id)}/hqdefault.jpg')"></span><small>${esc(x.t||'영상')}</small></button>`).join('')}</div>`:''}
 <div class="yt-ft">${YTS.more?`<a href="${esc(YTS.more)}" target="_blank" rel="noopener">유튜브에서 더 찾기</a>`:''}<button class="ck-go" data-act="ytclose">닫고 계속 보기</button></div></div>`;
 document.documentElement.classList.add('yt-open')}
function ytOpen(list,more,beacon){YTS.list=list;YTS.i=0;YTS.more=more||'';if(beacon){try{navigator.sendBeacon?navigator.sendBeacon(beacon):fetch(beacon,{mode:'no-cors',keepalive:true})}catch(e){}}ytPaint();track&&track('yt_inapp',{m:{n:list.length}})}
function ytClose(){const s=$('#ytSheet');if(s)s.remove();document.documentElement.classList.remove('yt-open')}
document.addEventListener('click',async e=>{
 const c=e.target.closest('[data-act="ytclose"],[data-act="ytpick"]');if(c){e.preventDefault();if(c.dataset.act==='ytpick'){YTS.i=+c.dataset.i;ytPaint()}else ytClose();return}
 const a=e.target.closest('a[href*="/functions/v1/go?"]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;
 let g;try{g=new URL(a.href)}catch(x){return}const u=g.searchParams.get('u')||'';let host='';try{host=new URL(u).hostname}catch(x){return}if(!/youtube\.com$|youtu\.be$/.test(host))return;
 const id=ytId(u),bc=a.href+'&nr=1';
 if(id){e.preventDefault();ytOpen([{id,t:a.textContent.trim()}],a.href,bc);return}
 /* 검색 링크: 작품 예고편(TMDB)과 최근 30일 대표 영상 */
 const t=typeof topic==='function'?topic():null;const tid=g.searchParams.get('t')||(t&&t.id);if(!tid)return;
 e.preventDefault();const w=(typeof WORK!=='undefined'&&WORK[tid])||{};const L=(w.videos||[]).filter(v=>v&&v.key).map(v=>({id:v.key,t:v.name}));
 try{const x=await rpc('topic_videos',{tid})||[];x.forEach(v=>{if(v&&v.id&&!L.some(y=>y.id===v.id))L.push({id:v.id,t:v.t,ch:v.ch})})}catch(x){}
 if(!L.length){window.open(a.href,'_blank','noopener');return}ytOpen(L.slice(0,6),a.href,bc)},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#ytSheet'))ytClose()});
/* ---------- 광장 칸 접기(12/1): 칸마다 오른쪽 위 x. 누르면 그 칸이 빠지고 나머지가 위로 붙음
   칸의 제목까지 키로 삼아서, 내용이 바뀌면(시즌 1에서 시즌 2로 등) 다시 나타남. 7일이 지나도 다시 나타남. 맨 아래에서 되돌리기 ---------- */
const HBX_K='dc_hbx',HBX_TTL=7*864e5;
function hbxGet(){try{const o=JSON.parse(localStorage.getItem(HBX_K)||'{}'),n=Date.now(),r={};for(const k in o)if(n-o[k]<HBX_TTL)r[k]=o[k];return r}catch(e){return {}}}
function hbxSet(o){try{localStorage.setItem(HBX_K,JSON.stringify(o))}catch(e){}}
function hbxKey(el){const c=(String(el.className||el.id).split(/\s+/).filter(x=>x&&x!=='hb-sec')[0])||el.id||'sec',h=el.querySelector('h1,h2,h3');return c+'|'+(h?h.textContent.replace(/\s+/g,' ').trim().slice(0,40):'')}

function hbxPaint(){const box=$('#hub');if(!box||curView()!=='hub')return;const H=hbxGet();let n=0;
 [...box.children].forEach(el=>{if(el.matches('.hb-ug,.hbx-bar,script,style'))return;const k=hbxKey(el);el.dataset.hbx=k;
  if(H[k]){el.classList.add('hbx-off');n++;return}el.classList.remove('hbx-off');
  if(!el.querySelector(':scope > .hbx-x')){el.classList.add('hbx-on');el.insertAdjacentHTML('beforeend',`<button class="hbx-x" data-act="hbx" aria-label="이 칸 숨기기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`)}});
 let bar=box.querySelector('.hbx-bar');if(!n){if(bar)bar.remove();return}
 const html=`<button data-act="hbxall">숨긴 칸 ${n}개 다시 보기</button>`;if(!bar){bar=document.createElement('div');bar.className='hbx-bar';box.appendChild(bar)}else if(bar!==box.lastElementChild)box.appendChild(bar);if(bar.innerHTML!==html)bar.innerHTML=html}
let HBX_MO=null;
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);hbxPaint();const box=$('#hub');if(box&&!HBX_MO){HBX_MO=new MutationObserver(()=>{clearTimeout(HBX_MO.t);HBX_MO.t=setTimeout(hbxPaint,60)});HBX_MO.observe(box,{childList:true})}}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="hbx"],[data-act="hbxall"]');if(!b)return;e.preventDefault();e.stopPropagation();
 if(b.dataset.act==='hbxall'){hbxSet({});track&&track('hub_unhide',{});hbxPaint();return}
 const el=b.parentElement,k=el&&el.dataset.hbx;if(!k)return;const H=hbxGet();H[k]=Date.now();hbxSet(H);track&&track('hub_hide',{m:{k}});
 el.classList.add('hbx-going');setTimeout(()=>{el.classList.remove('hbx-going');hbxPaint()},220);
 toast&&toast('이 칸을 숨겼어요. 맨 아래에서 다시 볼 수 있어요')},true);
/* ---------- 배우 탭: 내 배우의 배역 유형 분석(12/1 시안 반영). 데이터는 155_film_types, 분석은 Edge Function rtype ---------- */
const RT16={WLMG:'햇살 천재',WLMA:'능글 책사',WLPG:'직진 수호자',WLPA:'열혈 주인공',WDMG:'상처 품은 치유자',WDMA:'미소 뒤 복수자',WDPG:'희생하는 방패',WDPA:'벼랑 끝 생존자',CLMG:'츤데레 천재',CLMA:'차가운 승부사',CLPG:'무뚝뚝 보디가드',CLPA:'오만한 챔피언',CDMG:'외로운 감시자',CDMA:'냉혹한 흑막',CDPG:'고독한 늑대',CDPA:'폭주하는 악역'};
/* 엠블럼: 원(다정)과 사각(냉정), 꽉 찬 면(밝음)과 반만 찬 일식(그늘), 라임 삼각(머리)과 막대(몸), 안에 품음(지킨다)과 밖으로 솟음(차지한다) */
function rtEmb(c,s){const col=c[0]==='W'?'#FF4F7B':'#F2F2F0',l=c[1]==='L',w=c[0]==='W';
 const main=w?'M44 24a28 28 0 1 1-.01 0z':'M16 24h56v56H16z',half=w?'M44 24a28 28 0 0 0 0 56z':'M16 24h28v56H16z';
 const acc={MG:'M44 38l13 22H31z',PG:'M30 46h28v12H30z',MA:'M70 2l22 38H48z',PA:'M58 32L80 4l11 9-22 28z'}[c[2]+c[3]];
 return `<svg class="rt-em" viewBox="0 0 96 96" width="${s}" height="${s}" aria-hidden="true"><path d="${main}" style="fill:${l?col:'#141414'};stroke:${col};stroke-width:${l?0:3}"/>${l?'':`<path d="${half}" style="fill:${col}"/>`}<path d="${acc}" style="fill:#FF7A1A;stroke:#0A0A0A;stroke-width:${c[3]==='A'?4:0};stroke-linejoin:round"/></svg>`}
const RTA={cur:null,data:{},asked:{}};
async function rtLoad(pid){if(RTA.data[pid]!==undefined)return;RTA.data[pid]='x';
 try{let d=await rpc('actor_types',{pid})||{n:0};
  if(!+d.n&&!RTA.asked[pid]&&!(d.run&&d.run.note)){RTA.asked[pid]=1;try{const r=await fetch(SB_URL+'/functions/v1/rtype',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({pid})}).then(x=>x.json());
   if(r&&r.error==='no_key')d.wait='key';else if(r&&+r.n>0)d=await rpc('actor_types',{pid})||d;else d.wait='none'}catch(e){d.wait='key'}}
  RTA.data[pid]=d}catch(e){RTA.data[pid]={n:0,wait:'err'}}if(curView()==='actors')rtPaint()}
function rtJ(n){const c=String(n).charCodeAt(String(n).length-1);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?'은':'는'}
function rtHTML(a,d){const nm=esc(dnS(a.name)),ph=ckPhoto(a.name,'h632');
 const chips=(AC.mine||[]).length>1?`<div class="ck-chips">${AC.mine.map(x=>`<button class="${+x.id===+a.id?'on':''}" data-act="rtpick" data-id="${+x.id}">${esc(dnS(x.name))}</button>`).join('')}</div>`:'';
 const head=`<header class="rt-hd"><small>최애 배우</small><h3>${nm}${rtJ(nm)} 어떤 배역을 많이 했을까</h3>${+d.n?`<p>필모 ${+d.n}편의 배역을 16개 유형으로 나눴어요</p>`:''}</header>${chips}`;
 if(d==='x')return head+'<p class="ck-mute pad">불러오는 중</p>';
 if(!+d.n)return head+`<div class="rt-wait">${['WDMA','CLMG','WLPG','CDPA'].map(c=>rtEmb(c,56)).join('')}<b>${d.wait==='none'?'아직 나눌 수 있는 출연작 정보가 부족해요':'배역 유형 분석을 준비하고 있어요'}</b><span>${d.wait==='none'?'출연작 소개가 쌓이면 다시 나눠 볼게요':`곧 ${nm}의 필모를 16개 유형으로 나눠 보여드려요`}</span><a href="#types">배역 유형 둘러보기</a></div>`;
 const by=d.by||{},top=d.top,tn=+(by[top]||0),pct=Math.round(tn/+d.n*100),ax=d.axes||[];const weak=!!d.tie||+d.n<4||pct<34;
 const AX=[['온도','다정','냉정','#FF4F7B','#F2F2F0'],['빛','밝음','그늘','#F5F3FA','#555'],['무기','머리','몸','#FF7A1A','#777'],['향하는 곳','지킨다','차지한다','#FF7A1A','#FF4F7B']];
 const miss=Object.keys(RT16).filter(c=>!by[c]),pick=miss.find(c=>c.slice(1)===top.slice(1))||miss.find(c=>c[1]!==top[1])||miss[0];
 return head+`<div class="rt-hero"${ph?` style="background-image:url('${esc(ph)}')"`:''}>${ph?'':`<span class="ck-ini"><b>${nm.slice(0,1)}</b></span>`}<div class="rt-hb">${rtEmb(top,96)}${weak?`<div><small>아직 한 유형으로 기울지 않았어요</small><b>${d.tie?'여러 유형이 비슷해요':RT16[top]}</b><small>분석한 출연작 ${+d.n}편${d.tie?', 유형마다 '+tn+'편씩':' 중 '+tn+'편'}이라 단정하기 일러요</small></div>`:`<div><small>가장 많이 한 유형</small><b>${RT16[top]}</b><span class="num">${pct}%</span><small>분석한 출연작 ${+d.n}편 중 ${tn}편</small></div>`}</div></div>
 <section class="rt-box"><b>네 가지 축으로 본 연기 결</b>${AX.map(([l,a,b,ca,cb],i)=>{const p=+ax[i]||0;return `<div class="rt-ax"><div><span class="${p>=50?'on':''}">${a} ${p}%</span><small>${l}</small><span class="${p<50?'on':''}">${100-p}% ${b}</span></div><i><em style="width:${p}%;background:${ca}"></em><em style="width:${100-p}%;background:${cb}"></em></i></div>`}).join('')}</section>
 <section><div class="rt-st"><b>유형 분포</b><small>숫자는 그 유형으로 나눈 필모 편수</small></div><div class="rt-grid">${Object.keys(RT16).map(c=>`<div class="${by[c]?(c===top?'top':''):'z'}">${rtEmb(c,40)}<small>${RT16[c]}</small><b class="num">${by[c]||''}</b></div>`).join('')}</div></section>
 ${(d.roles||[]).length&&!weak?`<section><div class="rt-st"><b>${esc(nm)}${typeof jg==='function'?'':''} 배우가 "${RT16[top]}"로 연기한 작품</b><small class="rt-sub">지난 출연작 가운데 이 유형으로 나뉜 배역이에요</small></div><div class="rt-roles">${d.roles.slice(0,8).map(r=>{const w=rtWk(r);return `<div role="button" tabindex="0" ${w?`data-act="wk-open" data-m="${w.type==='영화'?'movie':'tv'}" data-id="${+w.id}"`:`data-act="rt-wk" data-t="${esc(r.title||'')}"`} aria-label="${esc(r.title||'')} 작품 정보">${r.poster?`<span style="background-image:url('${esc(r.poster)}')"></span>`:`<span class="ck-ini"><b>${esc(String(r.title||'?').slice(0,1))}</b></span>`}<small>《${esc(r.title||'')}》${r.year?' '+(+r.year):''}</small><b>${esc(rtCh(r,w))} 역</b></div>`}).join('')}</div></section>`:''}
 ${(d.all||[]).length?`<details class="rt-ev"${weak?' open':''}><summary>근거: 분석한 출연작 ${(d.all||[]).length}편과 나뉜 유형</summary><ul>${d.all.map(r=>`<li><span>《${esc(r.title||'')}》${r.year?' '+(+r.year):''}<small>${esc(rtCh(r,rtWk(r)))} 역</small></span><b>${RT16[r.code]||''}</b></li>`).join('')}</ul><p>출연작 줄거리와 배역 소개를 보고 나눴어요. 소개가 부족한 출연작은 세지 않았어요</p></details>`:''}
 ${pick?`<section class="rt-cta"><small>아직 맡지 못했던 배역 유형</small><b>${nm}의 ${RT16[pick]}, 보고 싶지 않나요?</b><span>지금 캐스팅 중인 배역에 이 배우를 후보로 올려 보세요</span><a href="#types">배역 보러 가기</a></section>`:''}
 <p class="ck-foot">출연작 줄거리를 보고 AI가 나눈 결과예요. 정보가 부족한 배역은 빼고 셌어요</p>`}
function rtPaint(){const box=$('#acHub');if(!box||curView()!=='actors')return;const M=AC.mine||[];const o=box.querySelector('#rtBox');if(!M.length){if(o)o.remove();return}
 if(!RTA.cur||!M.some(x=>+x.id===+RTA.cur))RTA.cur=+M[0].id;const a=M.find(x=>+x.id===+RTA.cur),d=RTA.data[a.id];if(d===undefined)rtLoad(a.id);
 const html=`<section class="ac-sec rt" id="rtBox">${rtHTML(a,d===undefined?'x':d)}</section>`;
 if(o){o.outerHTML=html;return}const mine=[...box.querySelectorAll('.ac-sec')].find(s=>/내 최애 배우/.test((s.querySelector('h3')||{}).textContent||''));
 if(mine)mine.insertAdjacentHTML('afterend',html);else{const hd=box.querySelector('.ac-hd');if(hd)hd.insertAdjacentHTML('afterend',html)}}
(function(){const f=acRender;acRender=function(){f.apply(this,arguments);rtPaint()}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rtpick"]');if(!b)return;e.preventDefault();RTA.cur=+b.dataset.id;track&&track('rt_pick',{m:{pid:RTA.cur}});rtPaint()});
/* ---------- 배역 탭 v2(12/1): 배역 유형 16. 4축 필터, 유형 지도(엠블럼), 고른 유형의 대표 배역 포스터, 배역은 1위 배우 사진 카드 ---------- */
const RTREP={WLMG:['슬기로운 의사생활','이익준','zy0FJYPsKkfOrZG5r5lFtTIx1up'],WLMA:['캐치 미 이프 유 캔','프랭크 애버그네일','1q4rV06m6PginBB4nAgYcG48Oik'],WLPG:['캡틴 아메리카','스티브 로저스','b1bdTrFrKq487IscyRI5LH7cv17'],WLPA:['탑건: 매버릭','매버릭','jeqXUwNilvNqNXqAHsdwm5pEfae'],
 WDMG:['나의 아저씨','박동훈','aPjpO3UBZ8v4rmj1RmMS1CkypDq'],WDMA:['이태원 클라쓰','박새로이','2tTMci6Hq99gkagpYe19RulNXRr'],WDPG:['부산행','상화','6XvEZVBFFjybvb1yQd1qfOC6F2S'],WDPA:['오징어 게임','성기훈','yACIAqAkSLkX4coHafpyLWAtQjw'],
 CLMG:['아이언맨','토니 스타크','ziReGUV3xURsWmcmsn2GOunPc0L'],CLMA:['셜록','셜록 홈즈','7eR5mEjNqAWaznTdYfb8JfVpUPp'],CLPG:['터미네이터 2','T-800','nDVUiEqoeXaDQuM81KkUVNviYIm'],CLPA:['슬램덩크','서태웅','jabve6ukmlej2TQu2Q7DOm01DUk'],
 CDMG:['다크 나이트','배트맨','xQPgyZOBhaz1GdCQIPf5A5VeFzO'],CDMA:['올드보이','이우진','xpa9ybm6tYGna5LseqSXvKpSSJn'],CDPG:['아저씨','차태식','14QbjXp8m3LN9l1U4SoBWy441kr'],CDPA:['노인을 위한 나라는 없다','안톤 시거','2SU078qZf8ZTNfl6XlqgYiQohhG']};
const RTDESC={WLMG:'밝고 다정한 머리로 곁의 사람을 지키는 인물',WLMA:'웃는 얼굴로 판을 읽고 원하는 것을 챙기는 인물',WLPG:'계산 없이 몸부터 나가 지켜 주는 인물',WLPA:'뜨겁게 부딪혀 정상까지 올라가는 인물',
 WDMG:'상처를 품고도 남을 먼저 돌보는 인물',WDMA:'다정한 얼굴 아래 오래 품은 상처로 판을 짜는 인물',WDPG:'자신을 깎아 누군가의 방패가 되는 인물',WDPA:'벼랑 끝에서 살아남으려 몸으로 버티는 인물',
 CLMG:'차갑게 굴어도 결국 머리로 사람을 지키는 인물',CLMA:'감정 없이 수를 읽고 이기러 드는 인물',CLPG:'말없이 몸으로 지켜 주는 인물',CLPA:'최고가 되려는 자신감이 넘치는 인물',
 CDMG:'어둠 속에서 혼자 지켜보며 지키는 인물',CDMA:'차갑게 뒤에서 모든 판을 설계하는 인물',CDPG:'상처투성이로 홀로 싸우며 지키는 인물',CDPA:'어둠이 폭주해 거침없이 부수는 인물'};
const RTAX=[['온도','W','다정','C','냉정'],['빛','L','밝음','D','그늘'],['무기','M','머리','P','몸'],['향하는 곳','G','지킨다','A','차지한다']];
const RTF={f:[null,null,null,null]};
function rtCard(r){const t=r.top&&r.top.name?r.top:null,u=t?ckPhoto(t.name,'h632'):'',dk=r.stage==='dream'||r.stage==='rumor';
 const img=u?`<span class="rr-ph" style="background-image:url('${esc(u)}')"></span>`:(r.poster?`<span class="rr-ph po" style="background-image:url('${esc(String(r.poster).replace('/w342/','/w500/'))}')"></span>`:`<span class="rr-ph ck-ini"><b>${esc((r.ch||'?')[0])}</b></span>`);
 return `<a class="rr" href="#${esc(r.tid)}" ${dk?`data-act="s1go" data-tid="${esc(r.tid)}" data-rid="${+r.id}" data-from="types"`:''}>${img}${r.closes_at?`<em class="rr-d">${esc(rcLeft(r.closes_at))}</em>`:''}${r.mine?'<em class="rr-m">내 표</em>':''}
 <span class="rr-b"><small>《${esc(r.title)}》</small><b>${esc(chS(r.ch||''))} 역</b><i>${t?`지금 1위 ${esc(dnS(t.name))}`:dk?`후보 ${fmt(r.cands||0)}명, 아직 표 없음`:'캐스팅 확정'}</i></span></a>`}
rcRender=function(){const box=$('#rcHub');if(!box)return;const all=RC.data['']||null,tc=(all&&all.tcounts)||{},sel=RC.tag&&/^[WC][LD][MP][GA]$/.test(RC.tag)?RC.tag:null,f=RTF.f;
 const hit=c=>f.every((v,i)=>!v||c[i]===v);const codes=Object.keys(RT16);
 const axes=RTAX.map(([l,a,al,b,bl],i)=>`<div class="rt-fr"><small>${l}</small><button class="${f[i]===a?'on':''}" data-act="rtf" data-i="${i}" data-v="${a}">${al}</button><button class="${f[i]===b?'on':''}" data-act="rtf" data-i="${i}" data-v="${b}">${bl}</button></div>`).join('');
 const map=codes.map(c=>`<button class="rt-cell${sel===c?' on':''}${hit(c)?'':' z'}" data-act="rctag" data-t="${c}" aria-pressed="${sel===c}">${rtEmb(c,48)}<b>${RT16[c]}</b><small class="num">${tc[c]||0}</small></button>`).join('');
 const shown=codes.filter(hit),list=sel?RC.data[sel]:null;
 let roles='';
 if(sel){const rep=RTREP[sel];roles=`<section class="rt-sel" id="rtSel">${rtEmb(sel,88)}<img src="https://image.tmdb.org/t/p/w342/${rep[2]}.jpg" alt="${esc(rep[0])} 포스터" loading="lazy"><div><span class="num">${sel.split('').join(' ')}</span><b>${RT16[sel]}</b><p>${RTDESC[sel]}</p><small>대표 배역 《${esc(rep[0])}》 ${esc(rep[1])}</small></div></section>
  <div class="rt-st"><b>${RT16[sel]} 배역 ${tc[sel]||0}개</b><button class="rt-all" data-act="rctag" data-t="">전체 유형</button></div>
  <div class="rr-grid">${list?((list.roles||[]).map(rtCard).join('')||'<p class="hb-e">이 유형으로 열린 배역이 지금은 없어요</p>'):'<p class="hb-e">배역을 불러오는 중</p>'}</div>`}
 else{const L=((all&&all.roles)||[]).filter(r=>r.rtype&&hit(r.rtype));roles=`<div class="rt-st"><b>${f.some(Boolean)?`고른 축에 맞는 배역 ${L.length}개`:'지금 캐스팅 중인 배역'}</b><small>마감 가까운 순</small></div><div class="rr-grid">${all?(L.slice(0,40).map(rtCard).join('')||'<p class="hb-e">맞는 배역이 없어요. 축을 하나 풀어 보세요</p>'):'<p class="hb-e">배역을 불러오는 중</p>'}</div>`}
 box.innerHTML=`<div class="rt-tab"><div class="ac-hd"><h2>배역</h2><p>16가지 인물 유형으로 지금 캐스팅 중인 배역을 찾아요. 내 판타지에 맞는 유형을 골라 보세요</p></div>
 <section class="rt-box"><div class="rt-st"><b>네 가지 축으로 고르기</b>${f.some(Boolean)?'<button class="rt-all" data-act="rtf" data-i="-1">축 풀기</button>':''}</div>${axes}</section>
 <div class="rt-st"><b>유형 지도</b><small>${shown.length}개 유형, 숫자는 열린 배역 수</small></div><div class="rt-map">${map}</div>${roles}
 <details class="rt-help"><summary>유형은 어떻게 읽어요?</summary><p>원은 다정, 사각은 냉정. 꽉 찬 면은 밝음, 반만 찬 일식 모양은 그늘. 라임 삼각은 머리, 라임 막대는 몸. 라임 조각이 안에 품기면 지킨다, 밖으로 솟으면 차지한다. 배역 유형은 작품 소개와 원작을 보고 운영자가 정했어요</p></details></div>`;
 if(!all)rcLoad(null);if(sel&&!list)rcLoad(sel)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rtf"]');if(!b)return;e.preventDefault();const i=+b.dataset.i;if(i<0)RTF.f=[null,null,null,null];else RTF.f[i]=RTF.f[i]===b.dataset.v?null:b.dataset.v;
 if(RC.tag&&/^[WC]/.test(RC.tag)&&!RTF.f.every((v,k)=>!v||RC.tag[k]===v))RC.tag=null;track&&track('rt_filter',{m:{f:RTF.f.join('')}});rcRender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rctag"][data-t^="W"],[data-act="rctag"][data-t^="C"]');if(!b||!/^[WC][LD][MP][GA]$/.test(b.dataset.t))return;setTimeout(()=>{const s=$('#rtSel');if(s)s.scrollIntoView({behavior:'smooth',block:'start'})},60)});
/* 광장 배역 칸: 옛 태그 대신 유형 이름 */
(function(){const f=hbRoleCard;hbRoleCard=function(r){const h=f(r);if(!r.rtype)return h;return h.replace(/<i class="tg">[^<]*<\/i>/,'').replace('<span><small>',`<i class="tg rt">${RT16[r.rtype]}</i><span><small>`)}})();

/* ---- 12/1 배우 페이지 아일랜드: 아래로 내려도 지금 어느 배우의 무엇을 보는지 위에 떠 있음. 누르면 펼쳐져 섹션 이동 ---- */
const ISL={io:null,on:false,open:false};
function islSecs(pg){return [...pg.querySelectorAll('h2,h3.sec-h,.ac-sec>h3')].filter(h=>h.offsetParent&&!h.closest('.ahero')&&h.textContent.trim()).map(h=>({h,t:h.textContent.trim().replace(/\s+/g,' ').slice(0,18)}))}
function islKill(){const el=$('#isl');if(el)el.remove();if(ISL.io){ISL.io.disconnect();ISL.io=null}ISL.on=false;ISL.open=false}
function islMount(){islKill();const pg=document.querySelector('.pg.actor');if(!pg)return;const hero=pg.querySelector('.ahero');if(!hero)return;
 const img=pg.querySelector('.ahero img.aph'),src=img?img.src:'',name=(pg.querySelector('.ahero h1')||{}).textContent||'';
 const fb=pg.querySelector('.ahero [data-act="follow"]'),fan=fb&&/그만/.test(fb.textContent);
 const el=document.createElement('div');el.id='isl';el.setAttribute('role','navigation');el.setAttribute('aria-label',name+' 배우 페이지 바로가기');
 el.innerHTML=`<button class="isl-pill" aria-expanded="false">${src?`<img src="${esc(src)}" alt="">`:`<span class="isl-ph">${esc(name[0]||'')}</span>`}<span class="isl-tx"><b>${esc(name)}</b><small class="isl-sec">배우 페이지</small></span><span class="isl-dot${fan?' on':''}" aria-hidden="true"></span></button>
 <div class="isl-card" hidden>${src?`<img class="isl-big" src="${esc(src)}" alt="${esc(name)}">`:''}<div class="isl-in"><span class="sub">지금 보는 배우</span><b class="isl-nm">${esc(name)}</b><small class="isl-now"></small>
 <div class="isl-act"><button class="b sm" data-isl="top">맨 위로</button>${fb?`<button class="b sm ${fan?'':'buy'}" data-isl="fan">${fan?'팬이에요':'팬 되기'}</button>`:''}</div></div><div class="isl-go" aria-label="섹션 바로가기"></div></div>`;
 document.body.appendChild(el);
 const pill=el.querySelector('.isl-pill'),card=el.querySelector('.isl-card');
 const set=o=>{ISL.open=o;el.classList.toggle('open',o);card.hidden=!o;pill.setAttribute('aria-expanded',o);if(o){const g=el.querySelector('.isl-go'),cur=(el.querySelector('.isl-sec')||{}).textContent;g.innerHTML=islSecs(pg).map((s,i)=>`<button data-isl="s" data-i="${i}"${s.t===cur?' class="on"':''}>${esc(s.t)}</button>`).join('');el.querySelector('.isl-now').textContent=cur&&cur!=='배우 페이지'?'지금 보는 곳: '+cur:'';const on=g.querySelector('.on');if(on)g.scrollLeft=on.offsetLeft-12}};
 pill.addEventListener('click',()=>set(!ISL.open));
 el.addEventListener('click',e=>{const b=e.target.closest('[data-isl]');if(!b)return;const k=b.dataset.isl;
  if(k==='top')scrollTo({top:Math.max(0,pg.offsetTop-10),behavior:'smooth'});
  else if(k==='fan'){const f=pg.querySelector('.ahero [data-act="follow"]');if(f)f.click()}
  else if(k==='s'){const s=islSecs(pg)[+b.dataset.i];if(s)scrollTo({top:s.h.getBoundingClientRect().top+scrollY-84,behavior:'smooth'})}
  set(false)});
 ISL.io=new IntersectionObserver(es=>{for(const e of es){ISL.on=!e.isIntersecting&&e.boundingClientRect.top<0;el.classList.toggle('show',ISL.on);if(!ISL.on)set(false);else islSec()}},{threshold:0});
 ISL.io.observe(hero);islSec()}
function islSec(){const el=$('#isl');if(!el||!ISL.on)return;const pg=document.querySelector('.pg.actor');if(!pg||$('#page').hidden){islKill();return}
 let cur='배우 페이지';for(const s of islSecs(pg)){if(s.h.getBoundingClientRect().top<110)cur=s.t;else break}
 const sm=el.querySelector('.isl-sec');if(sm&&sm.textContent!==cur){sm.textContent=cur;sm.classList.remove('flip');void sm.offsetWidth;sm.classList.add('flip')}}
addEventListener('scroll',()=>{if($('#isl'))requestAnimationFrame(islSec)},{passive:true});
document.addEventListener('click',e=>{if(ISL.open&&!e.target.closest('#isl')){const el=$('#isl');if(el){el.classList.remove('open');el.querySelector('.isl-card').hidden=true;ISL.open=false}}});
(function(){const f=renderActor;renderActor=async function(){await f.apply(this,arguments);try{islMount()}catch(e){console.error(e)}}})();
(function(){const f=showPage;showPage=function(){islKill();return f.apply(this,arguments)}})();
setInterval(()=>{if($('#isl')&&(!document.querySelector('.pg.actor')||$('#page').hidden))islKill()},800);

/* 12/3 이탈 점검: 촉 상세에서 관련 배우, 작품 페이지로 바로 */
function ckRelHTML(m){const t=ckType(m),L=[];const ppl=t==='duel'?[m.a&&m.a.name,m.b&&m.b.name]:[ckPerson(m)];
 ppl.filter(Boolean).forEach(n=>{const nm=ckNm(n);L.push(`<a href="#a/${encodeURIComponent(n)}">${esc(nm)} 배우 페이지</a>`)});
 if(m.topic_id)L.push(`<a href="#${esc(m.topic_id)}">${m.kind==='role'||m.kind==='vs'?'이 배역 판':'관련 판'}</a>`);
 return L.length?`<nav class="ck-rel" aria-label="관련 페이지">${L.join('')}</nav>`:''}

/* ---------- 12/3 촉 목록을 카드 한 장으로: 스크롤 대신 넘기며 둘러보고, 관심 있는 촉에서 바로 고름 ----------
   한 화면에 촉 하나(큰 카드), 아래 "다음 촉" 버튼과 몇 번째인지, 다음에 올 촉 제목 미리보기. 옆으로 밀어도 넘어감
   예전처럼 훑어보고 싶은 사람을 위해 "목록으로 보기"를 남김 */
CK.i=0;CK.listMode=false;CK.f='all';
const _ckListHTML=ckListHTML;
/* 12/11 David: 종류 칩(전체, 팬 투표, 화제성, 극장 등)과 다음에 올 촉 미리보기를 뺌. 종류는 우리가 돌려 가며 섞어 보여 줌(종류마다 마감 순, 한 장씩 번갈아) */
function ckSorted(){const L=ckList().slice().sort((x,y)=>new Date(x.closes_at)-new Date(y.closes_at)),G=new Map();
 for(const m of L){const f=CK_F.find(f=>f[2]&&f[2].includes(m.kind)),k=f?f[0]:'etc';if(!G.has(k))G.set(k,[]);G.get(k).push(m)}
 const Q=[...G.values()],out=[];while(Q.some(q=>q.length))for(const q of Q)if(q.length)out.push(q.shift());return out}
ckListHTML=function(){CK.listMode=false;/* 12/11 David: 목록 보기 없앰. 한 장씩 고르거나 넘겨야 다음 촉 */if(CK.listMode)return _ckListHTML().replace('<p class="ck-foot">','<button class="ck-lm" data-act="cklist">카드로 넘겨 보기</button><p class="ck-foot">');
 const all=(PM.list||[]).filter(m=>new Date(m.closes_at)>Date.now()),s=ckSorted();
 if(!s.length)return _ckListHTML();
 const chips=CK_F.filter(f=>!f[2]||all.some(m=>f[2].includes(m.kind))).map(f=>`<button class="${CK.f===f[0]?'on':''}" data-act="ckf" data-f="${f[0]}">${f[1]}</button>`).join('');
 CK.i=Math.max(0,Math.min(CK.i,s.length-1));const m=s[CK.i],nx=s.slice(CK.i+1,CK.i+4);
 return `<div class="ck-deck" data-i="${CK.i}">${ckHero(m)}
  <div class="ck-nav"><button class="ck-pv" data-act="ckprev" aria-label="이전 촉"${CK.i?'':' disabled'}>‹</button><span class="ck-cnt"><b class="num">${CK.i+1}</b> / ${s.length}</span><button class="ck-nx" data-act="cknext">${CK.i<s.length-1?'관심 없어요, 다음 촉 ›':'처음 촉으로 ›'}</button></div>
</div>
  `};
function ckGo(d,abs){const box=$('#duel');const n=ckSorted().length;if(!box||!n)return;const prev=CK.i;CK.i=abs!=null?abs:(CK.i+d+n)%n;ckPaint(box);
 const dk=box.querySelector('.ck-deck');if(dk){dk.classList.add(abs!=null||d>0?'in-r':'in-l');setTimeout(()=>dk.classList.remove('in-r','in-l'),400);const top=box.querySelector('.ck-chips');if(top&&top.getBoundingClientRect().top<0)top.scrollIntoView({block:'start'})}
 track&&track('ck_swipe',{m:{from:prev,to:CK.i}})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="cknext"],[data-act="ckprev"],[data-act="ckjump"],[data-act="cklist"],[data-act="ckf"]');if(!b||VSMODE!=='pm')return;const a=b.dataset.act;
 if(a==='ckf'){CK.i=0;return}/* 위 처리기가 다시 그림 */
 if(a==='cklist'){CK.listMode=!CK.listMode;const box=$('#duel');if(box)ckPaint(box);return}
 if(a==='cknext')ckGo(1);else if(a==='ckprev')ckGo(-1);else ckGo(0,+b.dataset.i)},true);
/* 옆으로 밀어 넘기기 */
(function(){let x0=null,y0=0,t0=0;document.addEventListener('pointerdown',e=>{const d=e.target.closest('.ck-deck .ck-hero');if(!d||VSMODE!=='pm'){x0=null;return}x0=e.clientX;y0=e.clientY;t0=Date.now()},{passive:true});
 document.addEventListener('pointerup',e=>{if(x0==null)return;const dx=e.clientX-x0,dy=e.clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5&&Date.now()-t0<700){CK.swiped=Date.now();ckGo(dx<0?1:-1)}},{passive:true});
 document.addEventListener('click',e=>{if(CK.swiped&&Date.now()-CK.swiped<300&&e.target.closest('.ck-deck .ck-hero')){e.preventDefault();e.stopImmediatePropagation()}},true)})();

/* ---------- 12/3 배역 탭: 추상 축 대신 유명 배역으로 읽는 4x4 지도 (시안 "배역 탭 개편") ----------
   세로 줄은 온도와 빛, 가로 줄은 무기와 향하는 곳. 줄 이름도 대표 배역과 작품명, 아래에 쉬운 보조 설명만
   칸을 누르면 같은 화면 시트로: 그 배역 설명, 옆 칸 배역, 지금 캐스팅 중인 배역 목록 */
const RTSN={WLMA:'프랭크',CLMA:'셜록'};
const rtName=c=>RTSN[c]||RTREP[c][1];
/* 12/3: 줄 이름 배역은 16칸 배역과 겹치지 않게 따로 고름(줄과 칸에 같은 인물이 나오면 교차점이 말이 안 되므로) */
const RTROW=[['WL',['덕선','응답하라 1988','lZo7G1kEU70PHP1dCe46I0cUKiF'],'따뜻하고 밝은'],['WD',['동백','동백꽃 필 무렵','HAbVZnRaPu4dm9LkTsIYs6JAnc'],'따뜻한데 상처 있는'],['CL',['미란다','악마는 프라다를 입는다','lxjGbkRnY9d2j8cxIHxX57NNvRH'],'차갑고 당당한'],['CD',['다스 베이더','스타워즈','icaO5w8uLVm4JxMew71JJrQE2YX'],'차갑고 어두운']];
const RTCOL=[['MG',['김사부','낭만닥터 김사부','dmVgWSrtEj39DUv1QEjT6nGpX3L'],'머리 써서 지키는'],['MA',['대니 오션','오션스 일레븐','hl9dkOnNCR4adxDTVISjkkC0JQj'],'머리 써서 차지하는'],['PG',['마석도','범죄도시','sVwbHA4nhw389PwpDzkJam4WMoB'],'몸 던져 지키는'],['PA',['록키','록키','vpo99XjnIdkM9QDlQRTj5XEuUOH'],'몸 던져 차지하는']];
const RTV={mode:'map',open:null};
const rtPo=(c,w)=>`https://image.tmdb.org/t/p/${w||'w342'}/${RTREP[c][2]}.jpg`;
function rtHead(a,hint,suf){return `<span class="rm-hp" style="background-image:url('https://image.tmdb.org/t/p/w185/${a[2]}.jpg')"></span><b>${esc(a[0])}${suf||''}</b><small>《${esc(a[1])}》</small><em>${hint}</em>`}
function rtSheetHTML(c){const L=RC.data[c],tc=((RC.data['']||{}).tcounts)||{},n=tc[c]||0;
 const nb=[c.slice(0,3)+(c[3]==='G'?'A':'G'),c.slice(0,2)+(c[2]==='M'?'P':'M')+c[3],c[0]+(c[1]==='L'?'D':'L')+c.slice(2)];
 const row=RTROW.find(r=>r[0]===c.slice(0,2)),col=RTCOL.find(x=>x[0]===c.slice(2));
 return `<div class="rs-hd"><img src="${rtPo(c,'w500')}" alt="《${esc(RTREP[c][0])}》 포스터"><div><small>《${esc(RTREP[c][0])}》</small><b>${esc(rtName(c))} 같은 배역</b><p>${esc(row[2])}, ${esc(col[2])} 쪽. ${esc(RTDESC[c])}</p></div></div>
 <div class="rs-nb"><small>옆 칸</small>${nb.map(k=>`<button data-act="rtcell" data-t="${k}">${esc(rtName(k))}<i>《${esc(RTREP[k][0])}》</i></button>`).join('')}</div>
 <div class="rt-st"><b>지금 캐스팅 중 <span class="num">${n}</span>개</b><small>마감 가까운 순</small></div>
 <div class="rr-grid">${L?((L.roles||[]).map(rtCard).join('')||'<p class="hb-e">이 쪽으로 열린 배역이 지금은 없어요. 옆 칸도 둘러보세요</p>'):'<p class="hb-e">배역을 불러오는 중</p>'}</div>`}
function rtOpen(c){RTV.open=c;RC.tag=c;dSheet("배역",rtSheetHTML(c));if(!RC.data[c]){const go=()=>{if(RC.data[c]||RTV.open!==c)return;if(RC.busy){setTimeout(go,300);return}rcLoad(c)};go()}track&&track('rt_cell',{m:{t:c}})}
rcRender=function(){const box=$('#rcHub');if(!box)return;const all=RC.data['']||null,tc=(all&&all.tcounts)||{},R=(all&&all.roles)||[];
 const mine=new Set(R.filter(r=>r.mine&&r.rtype).map(r=>r.rtype));
 const head=`<div class="rm-c rm-corner"></div>`+RTCOL.map(([k,a,h])=>`<div class="rm-c rm-ch">${rtHead(a,h,'처럼')}</div>`).join('');
 const body=RTROW.map(([rk,a,h])=>`<div class="rm-c rm-rh">${rtHead(a,h,'')}</div>`+RTCOL.map(([ck])=>{const c=rk+ck;return `<button class="rm-cell${mine.has(c)?' mine':''}${RTV.open===c?' on':''}" data-act="rtcell" data-t="${c}" aria-label="《${esc(RTREP[c][0])}》 ${esc(rtName(c))} 같은 배역, 열린 배역 ${tc[c]||0}개"><span class="rm-po" style="background-image:url('${rtPo(c)}')">${tc[c]?`<em class="num">${tc[c]}</em>`:''}</span><b>${esc(rtName(c))}</b><small>《${esc(RTREP[c][0])}》</small></button>`}).join('')).join('');
 box.innerHTML=`<div class="rt-tab rt-v2"><div class="ac-hd"><h2>배역</h2><p>좋아하는 배역을 하나 고르면, 닮은 배역이 지금 어디서 캐스팅 중인지 보여 줘요</p></div>
 <div class="rm-grid">${head}${body}</div><div class="rm-leg">${mine.size?'<span><i></i>내가 표를 준 쪽</span>':''}<span class="r">숫자는 지금 열린 배역</span></div>
 <p class="rm-note">세로 줄은 인물의 온도, 가로 줄은 싸우는 방식이에요. 배역 유형은 작품 소개와 원작을 보고 운영자가 정했어요</p></div>`;
 if(!all)rcLoad(null);
 const s=document.getElementById('dSheet');if(RTV.open&&s&&!s.hidden){const b=s.querySelector('.dsh-b');if(b)b.innerHTML=rtSheetHTML(RTV.open)}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rtcell"],[data-act="rtmode"]');if(!b)return;e.preventDefault();
 if(b.dataset.act==='rtmode'){RTV.mode=b.dataset.m;rcRender();track&&track('rt_mode',{m:{m:RTV.mode}});return}
 const c=b.dataset.t;if(/^[WC][LD][MP][GA]$/.test(c)){rtOpen(c);document.querySelectorAll('#rcHub .rm-cell').forEach(x=>x.classList.toggle('on',x.dataset.t===c))}});
addEventListener('hashchange',()=>{RTV.open=null});

/* 12/6: 연기 결 작품 포스터를 누르면 작품 상세로. 배역 이름은 필모(meta가 한국 작품은 한글로 바꿔 둠)에서 가져와 원작 언어로 */
function rtWk(r){const ws=(typeof PAGE!=='undefined'&&PAGE&&PAGE.works)||[];if(r&&r.id){const w=ws.find(x=>+x.id===+r.id);if(w)return w}return typeof crFind==='function'?crFind(ws,r&&r.title):null}
function rtCh(r,w){const c=String((r&&r.ch)||'');if(w&&/[가-힣]/.test(w.ch||'')&&!/[가-힣]/.test(c))return w.ch;if(w&&w.chk&&c&&!/[가-힣]/.test(c))return `${c} (${w.chk})`;return c}
/* 필모 목록에 없는 작품이면 제목으로 TMDB에서 같은 제목 작품을 찾아 작품 상세를 엶 */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="rt-wk"]');if(!b)return;e.preventDefault();const q=b.dataset.t||'',nt=v=>String(v||'').toLowerCase().replace(/[\s:\-'".,!?~]/g,'');
 try{const L=await fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q})}).then(r=>r.ok?r.json():[]);
  const w=(Array.isArray(L)?L:[]).find(x=>nt(x.title)===nt(q)||nt(x.orig)===nt(q))||(Array.isArray(L)?L[0]:null);
  if(w&&typeof openWork==='function'){openWork(w.m,+w.id);return}toast&&toast(`《${q}》 작품 정보를 찾지 못했어요`)}catch(x){}});

/* 12/11 David: 촉 카드 화면은 스크롤 없이 한 화면에(기기 높이와 상관없이). 실제 보이는 높이에서 탭바 위까지 카드(.ck-hero) 높이를 맞추고,
   모자라면 .ck.tight(설명 줄 숨김, 머리와 탭 줄을 낮춤). 카드 최소 230px, 최대 620px(12/22). 상세, 내 촉, 촉 순위 화면은 그대로 스크롤 */
function ckFit(){const ck=document.querySelector('#duel .ck'),dk=ck&&ck.querySelector('.ck-deck'),hero=dk&&dk.querySelector('.ck-hero'),nav=dk&&dk.querySelector('.ck-nav');
 if(!hero||!nav||VSMODE!=='pm'||!hero.getClientRects().length){if(ck&&hero&&hero.getClientRects().length)ck.classList.remove('tight');return}
 const tb=document.getElementById('tabbar'),tr=tb&&tb.getClientRects().length?tb.getBoundingClientRect():null,vh=(window.visualViewport&&visualViewport.height)||innerHeight,ind=document.querySelector('#tabbar .tb-ind'),it=ind&&ind.getClientRects().length?ind.getBoundingClientRect().top:1e9,top0=Math.min(tr?tr.top:vh,it),lim=(top0>vh*.5?top0:vh)-8;/* 솟은 탭 원에 이전 버튼이 가리지 않게 */
 const put=()=>{hero.style.minHeight='0';hero.style.height='auto';const top=hero.getBoundingClientRect().top+scrollY,gap=nav.getBoundingClientRect().top-hero.getBoundingClientRect().bottom;
  const h=Math.round(lim-top-gap-nav.offsetHeight);hero.style.height=Math.max(230,Math.min(620,h))+'px';return h};
 ck.classList.remove('tight');if(put()<380){ck.classList.add('tight');put()}
}
(function(){const f=ckPaint;ckPaint=async function(){const r=await f.apply(this,arguments);try{requestAnimationFrame(ckFit)}catch(e){}return r}})();
addEventListener('resize',()=>{if(VSMODE==='pm')ckFit()});try{visualViewport.addEventListener('resize',()=>{if(VSMODE==='pm')ckFit()})}catch(e){}
/* 12/11 점검: 극장 관객 수, 넷플릭스 순위 촉은 작품 포스터가 비어 글자 포스터(큰 회색 제목)로 보였음.
   이미지가 없는 작품 칸은 제목으로 TMDB를 찾아(wsearch) 포스터를 채우고 이 기기에 7일 기억(dc_ckpo2). 지금 순위와 관객 수를 겨루는 작품이라 제목이 같으면 가장 최근 작품(2019년 영화 폭설이 2026년 폭설 자리에 붙었음) */
const CKPO=(()=>{try{const o=JSON.parse(localStorage.getItem('dc_ckpo2')||'{}');const now=Date.now();for(const k in o)if(now-(o[k].t||0)>6048e5)delete o[k];return o}catch(e){return {}}})(),CKPQ={};
function ckPoLook(t){t=String(t||'').trim();if(!t||CKPO[t]||CKPQ[t])return;CKPQ[t]=1;
 fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q:t})}).then(r=>r.ok?r.json():[]).then(L=>{
  const n=s=>String(s||'').normalize('NFKC').replace(/[\s:,.\-\u00b7!?'"]/g,'').toLowerCase(),hit=(L||[]).filter(x=>x.poster&&(n(x.title)===n(t)||n(x.orig)===n(t))).sort((x,y)=>(+y.year||0)-(+x.year||0))[0]||(L||[]).find(x=>x.poster);
  CKPO[t]={u:hit?hit.poster.replace('/w342/','/w500/'):'',t:Date.now()};try{localStorage.setItem('dc_ckpo2',JSON.stringify(CKPO))}catch(e){}
  if(hit&&document.querySelector('#duel .ck')){clearTimeout(CKPQ._t);CKPQ._t=setTimeout(()=>{try{const b=document.getElementById('duel');if(b)ckPaint(b)}catch(e){}},200)}
  if(hit&&typeof c4Paint==='function'&&C4.i===2){clearTimeout(CKPQ._r);CKPQ._r=setTimeout(()=>c4Paint(),200)}/* 캐스팅 첫 화면의 촉 칸도 찾은 포스터로 다시 그림(12/23) */}).catch(()=>{})}
(function(){const f=ckImg;ckImg=function(m,k){const u=f.apply(this,arguments);if(u||ckType(m)!=='work')return u;const t=(m[k]&&m[k].name)||ckLab(m,k);const c=CKPO[String(t||'').trim()];if(c)return c.u;ckPoLook(t);return u}})();
