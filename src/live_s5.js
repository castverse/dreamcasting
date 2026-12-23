/* ===== 게임 레이어: 판타지 캐스팅 리그(대표 칸) =====
   4주 한 라운드, 배우 5명, 캐스팅 비용 예산 100. 첫 팀을 완성할 때까지는 자유롭게, 완성 뒤 교체는 2주차부터 주 1회(385). 점수는 영입한 뒤에 생긴 것만(전체 표 2점, 1:1 대결 승리 1점, 새 팬 5점)
   거래, 포인트로 예산 사기, 내기는 없음. 가상 매니지먼트이며 실제 소속사와 관계없음 */
let FLG=null,FLGB=null,FLGM=null,FLGQ='',FLP=null;
const FL_TITLES=[[0,'신인 매니저'],[20,'캐스팅 실장'],[60,'매니지먼트 이사'],[150,'스타 메이커'],[400,'전설의 대표']];
const flTitle=p=>{let t=FL_TITLES[0];for(const x of FL_TITLES)if(p>=x[0])t=x;const i=FL_TITLES.indexOf(t),nx=FL_TITLES[i+1];return {t:t[1],next:nx?nx[1]:null,need:nx?nx[0]-p:0}};
let FLT=null;
async function flLoad(){try{const [m,b,pd,tr]=await Promise.all([rpc('fl_me'),rpc('fl_board',{lim:10}),rpc('fl_pod_me').catch(()=>null),rpc('fl_trend').catch(()=>null)]);FLG=m;FLGB=b||[];FLP=pd;FLT=tr;const ns=[...((FLG&&FLG.picks)||[]).map(x=>x.name)];if(ns.length)await loadNames(ns).catch(()=>{})}catch(e){}return FLG}
function flDays(iso){const ms=new Date(iso)-Date.now();return ms<=0?0:Math.ceil(ms/864e5)}
/* 12/22 David: 처음 5명을 채울 때까지는 몇 주차든 자유롭게, 완성한 뒤 교체만 한 주에 한 명(서버 _fl_add_state 385). adds_left가 0이면 이번 주는 더 못 모심(1주차는 null이고 제한 없음) */
function flWild(){return !!(FLP&&FLP.cards&&FLP.cards.wildcard&&FLP.cards.wildcard.now)}
function flLocked(){return !!(FLG&&+FLG.week>=2&&!FLG.free&&!FLG.adds_left&&!flWild())}
/* 라운드 마지막 주에는 다음 주가 새 라운드라 이번 팀의 빈자리를 채울 수 없음(12/22) */
function flLast(){return !!(FLG&&+FLG.week>=4)}
/* 아직 안 쓴 전원 교체 카드가 있으면 마지막 주에도 채울 길이 있음 */
function flWcLeft(){return !!(FLP&&FLP.on&&!(FLP.cards&&FLP.cards.wildcard))}
function flRuleTx(){const f=FLG,n=(f.picks||[]).length;
 if(flLocked()&&flLast())return n<5?flWcLeft()?`이번 주 영입을 썼어요. 전원 교체 카드를 쓰면 빈자리 ${5-n}곳을 바로 채울 수 있어요`:`빈자리 ${5-n}곳은 이번 라운드에 채울 수 없어요. 새 라운드는 다음 주 월요일에 시작해요`:'이번 주 교체를 썼어요. 새 라운드는 다음 주 월요일에 시작해요';
 if(flLocked())return n<5?`빈자리 ${5-n}곳, 다음 주 월요일부터 채울 수 있어요`:'이번 주 교체를 썼어요. 다음 주 월요일에 다시 생겨요';
 if(n<5)return f.week>=2&&!f.free&&!flWild()?`빈자리 ${5-n}곳, 이번 주에는 한 명 모실 수 있어요`:`빈자리 ${5-n}곳`;
 return f.week<=1?'1주차에는 자유롭게 영입하고 자리를 바꿀 수 있어요':flWild()?'이번 주는 전원 교체 카드로 영입 제한이 없어요':'이번 주에 한 명을 바꿀 수 있어요'}
function flDropTx(){return !FLG||FLG.week<=1||FLG.free||flWild()?'빈자리는 바로 다시 채울 수 있어요':flLocked()&&flLast()&&flWcLeft()?'이번 주 영입을 이미 써서 전원 교체 카드를 써야 다시 채울 수 있어요':flLocked()&&flLast()?'마지막 주라 이번 라운드에는 다시 채울 수 없고, 5명이 안 되면 순위와 보상에서 빠져요':flLocked()?'이번 주 영입을 이미 써서 빈자리는 다음 주 월요일부터 채울 수 있어요':'빈자리는 이번 주에 한 명만 새로 모실 수 있어요'}
function flHTML(){const f=FLG;if(!f)return `<section class="me-c" id="flBox"><header><h3>판타지 캐스팅 리그</h3></header><p class="me-e">불러오는 중</p></section>`;
 const left=100-(+f.used||0),picks=f.picks||[],tt=flTitle(+f.total||0),slots=[...picks,...Array(Math.max(0,5-picks.length)).fill(null)];
 const rule=flRuleTx();
 return `<section class="me-c" id="flBox"><header><h3>판타지 캐스팅 리그</h3><small>라운드 ${+f.round}, ${+f.week}주차 / 4주, ${flDays(f.ends)}일 남음</small></header>
 <div class="fl-sum"><div><b>${f.rank&&+f.teams>=LOWN?f.rank+'위':'-'}</b><span>${f.rank?(+f.teams>=LOWN?`5명 채운 ${+f.teams||0}팀 중`:'팀이 모이는 중'):'5명을 채우면 순위에'}</span></div><div><b>${left}</b><span>남은 예산</span></div></div>
 <p class="fl-title"><b>${esc(tt.t)}</b>${tt.next?` <small>${esc(tt.next)}까지 ${fmt(tt.need)}점</small>`:''}</p>
 ${flSpotHTML()}
 ${flStarHTML(picks,f)}
 <button class="lk fl-rules" data-act="flrules">규칙과 점수표</button>
 <p class="me-e">${esc(rule)}. 점수는 영입한 뒤에 그 배우가 받은 전체 표(2점), 1:1 대결 승리(1점, 한 사람이 같은 대결에 한 번만), 새 팬(5점)${FLP&&FLP.on?', 캐스팅 확정 보도(20점), 출연 검토 보도(5점)':''}이에요. 포인트를 걸거나 예산을 살 수 없어요. 가운데 그래프는 가산점을 뺀 기본 점수의 흐름을 전체 팀 평균과 견줘요</p>
 ${flPodHTML()}
 ${picks.length<5?`<button class="b buy fl-go" data-act="flmkt">영입 시장 열기</button>`:''}
 ${(FLGB||[]).length>=LOWN?`<h4 class="s3h4">${FLP&&FLP.on?'전체 순위':'리그 순위'}</h4><ol class="fl-board">${FLGB.map(x=>`<li class="${x.me?'me':''}"><b class="num">${+x.rank}</b><a${x.priv?'':` href="#u/${encodeURIComponent(x.nickname)}"`}>${esc(x.nickname)}</a><small>${fmt(+x.pts)}점, 새 팬 ${+x.fans||0}</small></li>`).join('')}</ol><p class="fl-note">순위는 5명을 채운 팀만 매겨요. 점수가 같으면 새 팬, 받은 표, 대결 승리가 많은 순, 그다음 5명을 먼저 채운 순이에요</p>`:''}
 <p class="fl-note">라운드가 끝나면 5명을 채운 팀에 보상을 드려요. 1위 300P, 상위 10% 150P, 완주 30P${FLP&&FLP.on?', 조 1위 100P(5명 채운 팀이 3팀 이상인 조)':''}. 포인트는 캐스트버스 안에서만 쓰는 점수예요</p>
 <p class="fl-note">가상 매니지먼트 게임</p></section>`}
/* 12/11 David A안: 내 팀을 별 다섯 꼭짓점 좌석으로. 주목 배우는 맨 위 금색 자리, 가운데는 내 점수, 빈자리는 점선 금색 "모시기".
   좌석을 누르면 같은 화면 시트(큰 사진, 영입 비용, 모신 뒤 점수, 배우 페이지 보기, 자리 비우기). 존중 문구: 모시기, 자리 비우기 */
/* 12/11 David: 내 팀 점수 흐름과 전체 팀 평균(벤치마크)을 한 그래프에. 지수 대비 내 수익률처럼 "평균을 이기고 있나"를 봄.
   선: 내 팀 크림(핵심 정보), 전체 평균 회색 점선. 차이 숫자는 변화 색(핑크). 점수는 표, 대결, 새 팬 기준(가산점 제외, 서버 fl_trend 281) */
function flMidHTML(f){const tot=fmt(+f.total||0),t=FLT;
 if(!t||!t.mine||!(t.days||[]).length)return `<div class="fl-mid"><b>${tot}</b><small>내 팀 점수</small></div>`;
 const D=t.days,n=D.length,me=D.map(x=>+x.me||0),av=D.map(x=>+x.avg||0);
 /* 12/23 David: 평균선을 기준으로 앞서면 멀게, 뒤지면 가깝게(12/11 배율 방식은 점수가 커지면 반대로 보였음).
    점수 크기와 상관없이 앞선 폭은 12~22, 뒤진 폭은 4.5~7 칸 안에서만 그림. 숫자는 실제 값 그대로 */
 const W=120,H=44,df0=me.map((v,i)=>v-av[i]),up=Math.max(0,...df0),dn=Math.max(0,...df0.map(d=>-d)),ref=Math.max(4,av[n-1]*.5);
 const gu=up?12+10*Math.min(1,up/ref):0,gd=dn?4.5+2.5*Math.min(1,dn/ref):0,am=Math.max(4,...av),top=3+gu,bot=H-3-gd;
 const px=i=>n<2?W/2:2+i*(W-4)/(n-1),ya=av.map(v=>bot-(v/am)*(bot-top)),ym=df0.map((d,i)=>ya[i]-(d>0?gu*Math.sqrt(d/up):d<0?-gd*Math.sqrt(-d/dn):0));
 const ln=a=>a.map((y,i)=>`${px(i).toFixed(1)},${y.toFixed(1)}`).join(' ');
 const lm=me[n-1],la=av[n-1],df=Math.round((lm-la)*10)/10,solo=(+t.teams||0)<2;
 const dtx=solo?'팀이 모이면 평균과 비교돼요':df>0?`평균보다 <b>+${fmt(df)}</b>`:df<0?`평균보다 <b>${fmt(df)}</b>`:'평균과 같아요';
 return `<div class="fl-mid fl-mid2" aria-label="내 팀 ${tot}점, 전체 평균 ${fmt(la)}점, 라운드 ${n}일째 흐름">
 <b>${tot}</b><small>내 팀 점수</small>
 <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline class="bm" points="${ln(ya)}"/><polyline class="me" points="${ln(ym)}"/><circle class="me" cx="${px(n-1)}" cy="${ym[n-1].toFixed(1)}" r="2.6"/></svg>
 <span class="fl-mid-d">${dtx}</span>
 <span class="fl-mid-l"><i class="me"></i>내 팀 <i class="bm"></i>전체 평균</span></div>`}
function flRkOn(){return !!(FLP&&FLP.cards&&FLP.cards.rookie&&FLP.cards.rookie.now)}
function flRkNames(){return ((FLG&&FLG.picks)||[]).filter(x=>+x.cost<=8).map(x=>dnS(x.name))}
function flWkEnd(){const b=Date.parse('2026-11-29T15:00:00Z'),w=6048e5,n=Date.now();return new Date(b+Math.ceil((n-b+1)/w)*w)}
function flWkEndTx(){const d=flWkEnd();return `${d.getMonth()+1}월 ${d.getDate()}일 ${['일','월','화','수','목','금','토'][d.getDay()]}요일 ${d.getHours()<12?'오전':'오후'} ${d.getHours()%12||12}시`}
const FL_SEAT=[[50,0],[15,30],[85,30],[28,66],[72,66]],FL_LN=[[50,20],[15,42],[85,42],[28,78],[72,78]];
function flSeatPh(n){const u=hcImg(n);return `<span class="ph" data-n="${esc(n)}"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':`<i class="ini">${esc(dispName(n).slice(0,1))}</i>`}</span>`}
function flStarHTML(picks,f){const rk=flRkOn();const sp=FLG&&FLG.boost?+FLG.boost:0;const ord=[...picks].sort((x,y)=>(+y.pid===sp)-(+x.pid===sp));
 const pts=FL_LN.map(([x,y])=>`${x},${y}`);const line=[0,3,2,1,4,0].map(i=>pts[i]).join(' ');
 return `<div class="fl-star5" role="list" aria-label="내 팀 좌석 5개"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${line}"/></svg>
 ${flMidHTML(f)}
 ${FL_SEAT.map(([x,y],i)=>{const p=ord[i];const st=`style="left:${x}%;top:${y}%"`;
  if(!p)return `<button class="fl-seat empty" role="listitem" ${st} data-act="flmkt" aria-label="빈자리, 배우 모시기"><span class="ph"><i>+</i></span><em>모시기</em></button>`;
  const on=+p.pid===sp;return `<button class="fl-seat${on?' spot':''}" role="listitem" ${st} data-act="flseat" data-pid="${+p.pid}" aria-label="${esc(dnS(p.name))} 좌석${on?', 이번 주 주목 카드':''}">${flSeatPh(p.name)}${on?'<i class="fl-spb">주목</i>':''}${flSeatNm(p.name)}<small>${fmt(+p.pts||0)}점${rk&&+p.cost<=8?' <b class="fl-x2">x2</b>':''}</small></button>`}).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="flseat"]');if(!b)return;e.preventDefault();const p=((FLG&&FLG.picks)||[]).find(x=>+x.pid===+b.dataset.pid);if(!p)return;flSeatOpen(p)});
(function(){const f=flPaint;flPaint=function(){f.apply(this,arguments);const s=document.querySelector('#dSheet:not([hidden]) .fl-seatsh');if(s&&!((FLG&&FLG.picks)||[]).some(x=>+x.pid===+s.dataset.pid))dSheetClose()}})();
document.addEventListener('click',e=>{if(e.target.closest('#dSheet .fl-seatsh a[href^="#a/"]'))setTimeout(dSheetClose,0)},true);
/* 12/11 #55: 자동 조(최대 10명), 주목 배우(그 주 점수 2배), 라운드 카드(신인 발굴, 전원 교체), 조 한 줄 대화(신고 3건이면 숨김).
   서버 스위치 app_config fl_league가 꺼져 있으면 fl_pod_me가 {on:false}를 돌려줘 아무것도 그리지 않음. 존중 문구: 자리 비우기, 영입 비용(급 이름은 원석만) */
function flSpotHTML(){const f=FLG;if(!f||!(f.picks||[]).length)return '';const b=f.boost?(f.picks||[]).find(x=>+x.pid===+f.boost):null;
 return b?`<p class="fl-boostl on"><b>주목 카드</b> 이번 주 ${esc(dnS(b.name))} 점수 2배</p>`:`<p class="fl-boostl"><b>주목 카드</b> 이번 주 한 번, 내 팀 배우 한 명의 점수를 2배로. 좌석을 눌러 걸어요</p>`}
function flCardNow(k,ex){const t=flWkEndTx();if(k==='wildcard')return `사용 중: ${t}까지 영입 횟수 제한 없음`;
 const ns=flRkNames();return `사용 중: ${ns.length?esc(ns.join(', '))+' 점수 2배':'지금 팀에 원석 배우가 없어요'}, ${t}까지${+ex.rookie?`<br>지금까지 더 받은 점수 +${fmt(+ex.rookie)}점`:'<br>새로 받는 점수부터 2배로 쌓여요'}`}
/* 12/22: 중화권 이름은 한자와 한글 읽기를 두 줄로(한 줄이면 읽기가 잘렸음) */
function flSeatNm(n){const d=dnS(n),m=/^(.+?)\s*\(([^()]+)\)$/.exec(d);return m?`<em>${esc(m[1])}</em><em class="rd">${esc(m[2])}</em>`:`<em>${esc(d)}</em>`}
function flPodHTML(){const p=FLP;if(!p||!p.on)return '';const c=p.cards||{},ex=p.extra||{};
 /* 12/22: 서버가 거절할 카드는 누르기 전에 이유를 보여 줌(fl_card_use와 같은 조건) */
 const no=k=>!(FLG&&(FLG.picks||[]).length)?'배우를 모신 뒤에 쓸 수 있어요':k==='wildcard'&&FLG.free?'팀을 완성하고 2주차부터 써요':'';
 const card=(k,t,d)=>{const u=c[k];return `<li><b>${t}</b><small>${d}</small>${u?`<span class="fl-used${u.now?' on':''}">${u.now?flCardNow(k,ex):'이번 라운드에 썼어요'}</span>`:no(k)?`<span class="fl-used">${no(k)}</span>`:`<button class="b sm" data-act="flcard" data-k="${k}">쓰기</button>`}</li>`};
 const ms=p.members||[],mg=p.msgs||[];
 return `<h4 class="s3h4">라운드 카드</h4><ul class="fl-cards">${card('rookie','신인 발굴','쓴 때부터 이번 주 끝까지 원석 배우 점수 2배')}${card('wildcard','전원 교체','팀을 완성한 뒤, 쓴 주에 영입 횟수 제한 없음')}</ul>
 ${+ex.total?`<p class="fl-note">새 규칙 점수 ${fmt(+ex.total)}점(주목 배우 ${fmt(+ex.spot||0)}, 신인 발굴 ${fmt(+ex.rookie||0)}, 캐스팅 소식 ${fmt(+ex.news||0)})이 내 점수에 들어 있어요</p>`:''}
 <h4 class="s3h4">내 조</h4>${!p.pod?`<p class="me-e">배우를 한 명 이상 영입하면 최대 10팀이 모인 조에 들어가요</p>`:`
 <ol class="fl-board fl-pod">${ms.map((x,i)=>`<li class="${x.me?'me':''}"><b class="num">${i+1}</b><span class="fl-pn"><a${x.priv?'':` href="#u/${encodeURIComponent(x.nickname)}"`}>${esc(x.nickname)}</a>${(x.adds||[]).length?`<small>이번 주 영입 ${x.adds.map(n=>esc(dnS(n))).join(', ')}</small>`:''}</span><small>${fmt(+x.pts||0)}점${x.full?'':', 5명 채우는 중'}</small></li>`).join('')}</ol>
 <div class="fl-chat"><ul>${mg.length?mg.map(m=>`<li class="${m.me?'me':''}"><b>${esc(m.nickname)}</b> <span>${esc(m.body)}</span>${m.me?'':`<button class="fl-rep" data-act="flrep" data-id="${+m.id}" aria-label="이 글 신고">신고</button>`}</li>`).join(''):'<li class="me-e">조원에게 한 줄 인사를 남겨 보세요</li>'}</ul>
 <form class="fl-say" data-act="flsay"><input maxlength="120" placeholder="조원에게 한 줄(120자까지)" aria-label="조원에게 한 줄"><button class="b sm">보내기</button></form>
 <p class="fl-note">배우를 깎아내리거나 사생활을 이야기하는 글은 올리지 말아 주세요. 신고 3건이면 숨겨져요</p></div>`}`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="flcard"],[data-act="flrep"]');if(!b)return;e.preventDefault();if(needLogin())return;
 const a=b.dataset.act;
 if(a==='flcard'){const k=b.dataset.k,nm=k==='rookie'?'신인 발굴':'전원 교체';if(!confirmSoft(b,`${nm} 카드는 라운드에 한 번만 쓸 수 있어요. 이번 주에 쓸까요?`,'한 번 더 누르면 써요'))return;
  b.disabled=true;try{FLP=await rpc('fl_card_use',{p_kind:k});toast(k==='rookie'?(flRkNames().length?`${flRkNames().join(', ')} 점수 2배 시작, ${flWkEndTx()}까지`:'신인 발굴 카드를 썼어요. 원석 배우를 모시면 점수가 2배예요'):`전원 교체 시작, ${flWkEndTx()}까지 영입 횟수 제한 없음`);track('fl_card',{m:{k}});try{FLG=await rpc('fl_me')}catch(x){}flPaint()}catch(x){toast(errMsg?errMsg(x):x.message);b.disabled=false}return}
 if(!confirmSoft(b,'이 글을 신고할까요?','한 번 더 누르면 신고해요'))return;b.disabled=true;
 try{const r=await rpc('fl_pod_report',{p_id:+b.dataset.id});toast(r&&r.hidden?'신고했어요. 글이 숨겨졌어요':'신고했어요. 3건이 모이면 숨겨져요');FLP=await rpc('fl_pod_me');flPaint()}catch(x){toast(errMsg?errMsg(x):x.message);b.disabled=false}});
document.addEventListener('submit',async e=>{const f=e.target.closest('form[data-act="flsay"]');if(!f)return;e.preventDefault();if(needLogin())return;
 const i=f.querySelector('input'),v=(i.value||'').trim();if(!v)return;const bt=f.querySelector('button');bt.disabled=true;
 try{FLP=await rpc('fl_pod_say',{p_body:v});track('fl_say',{});flPaint()}catch(x){toast(errMsg?errMsg(x):x.message);bt.disabled=false}});
/* 12/10 David 결정: 판타지 리그는 캐스팅 유형 콘텐츠라 나 탭(매니지먼트 대표)에서 캐스팅 탭 위 유리 칸 네 번째(#league, 20표부터)로 옮김 */
(function(){const d=$('#deck');if(!d)return;const s=document.createElement('section');s.id='flView';s.className='s6view';s.setAttribute('aria-label','판타지 캐스팅 리그');d.parentNode.insertBefore(s,d)})();
(function(){const f=navSpecial;navSpecial=function(h){if(h==='league'){VIEWX=null;showDeck(false);showHome(false);VIEWX='league';renderTabbar();scrollTo({top:0});flOpen();track('league_view');return}return f(h)}})();
function flPaint(){const box=$('#flView');if(!box||curView()!=='league')return;
 if(!USER){box.innerHTML=`<section class="me-c" id="flBox"><header><h3>판타지 캐스팅 리그</h3></header><p class="me-e">배우 5명을 영입해 4주 동안 키우는 가상 매니지먼트 게임이에요. 로그인하면 내 팀을 꾸릴 수 있어요</p><button class="b buy fl-go" data-act="fllogin">로그인하고 시작</button></section>`;return}
 const o=box.querySelector('#flBox'),h=flHTML();if(o)o.outerHTML=h;else box.innerHTML=h}
function flOpen(){flPaint();if(USER)flLoad().then(flPaint)}
document.addEventListener('click',e=>{if(!e.target.closest('[data-act="fllogin"]'))return;e.preventDefault();openLoginSheet()});
addEventListener('dc:auth',()=>{if(curView()==='league')flOpen()});

/* 최근 4개 시즌 점수(시즌 1 전은 그 주 월요일 날짜로 표시). 이번 시즌은 진행 중 */
function flHist(h,gm){if(!h||!h.length)return '';const mx=Math.max(1,gm||0,...h.map(x=>+x.pts||0));
 const lb=x=>+x.no>=1?`시즌 ${+x.no}`:`${String(x.from).slice(5).replace('-','/')} 주`;
 return `<span class="fl-hist" role="img" aria-label="최근 4개 시즌 점수: ${h.map(x=>`${lb(x)} ${+x.pts||0}점`).join(', ')}">${h.map((x,i)=>`<i class="${i===h.length-1?'cur':''}" style="height:${Math.max(2,Math.round((+x.pts||0)/mx*22))}px" title="${esc(lb(x))} ${+x.pts||0}점"></i>`).join('')}</span>`}
/* 영입 시장 시트 */
/* 12/6 David 결정: 영입 시장을 판타지 스포츠 게임(FPL 등)처럼. 보기 탭(추천, 지금 뜨는, 많이 영입, 전체)으로 정렬하고,
   칩(비용 단계, 권역, 지금 물망 중, 관심)으로 거름. 전체는 비용 단계별로 묶음. 한 줄에 비용, 최근 7일 점수, 영입률, 물망 배역 수.
   fl_market(192)이 sel, adds, races, reg를 돌려줌. 관심 배우는 이 기기에만 저장(localStorage dc_flstar) */
const FLM={v:'hot',reg:null};
const FL_REG={kr:'한국',intl:'영미권',cn:'중국',jp:'일본'},FL_TIER={8:'원석'};
function flStars(){try{return new Set(JSON.parse(localStorage.getItem('dc_flstar')||'[]'))}catch(e){return new Set()}}
async function flMarket(q){const el=$('#flSheet');if(!el)return;const list=el.querySelector('.fl-mk');list.innerHTML='<li class="me-e">불러오는 중</li>';
 const sq=FLM.sq=(FLM.sq||0)+1;let d=[];try{d=await rpc('fl_market',{q:q||null,lim:500})||[]}catch(e){}if(sq!==FLM.sq)return;FLGM=d;
 const by=FLM.reg?FLGM.filter(x=>x.reg===FLM.reg):FLGM;await loadNames(by.slice(0,FLM_N).map(x=>x.name)).catch(()=>{});flMkPaint()}
/* 12/22: 권역마다 영입할 수 있는 배우를 모두 보여 줌(전엔 점수 높은 200명만 받고 화면에는 60명까지라 중국 55명 중 2명만 나왔음). 목록은 30명씩 이어 붙이고, 사진과 원어 이름도 보이는 만큼만 받아 그 줄만 바꿈(줄 높이가 같아 자리는 그대로) */
const FLM_N=30;
function flMkMore(){const list=document.querySelector('#flSheet .fl-mk'),L=FLM.L;if(!list||!L||FLM.n>=L.length)return;const part=L.slice(FLM.n,FLM.n+FLM_N),row=FLM.row;FLM.n+=part.length;list.insertAdjacentHTML('beforeend',part.map(row).join(''));
 const again=A=>{if(FLM.L!==L)return;A.forEach(x=>{const b=list.querySelector(`[data-act="fladd"][data-pid="${+x.pid}"]`),li=b&&b.closest('li');if(li)li.outerHTML=row(x)})};if(typeof ruRows==='function')ruRows(part,again);
 const need=part.filter(x=>!(('p:'+x.name) in IMG)||!(x.name in ORIG));if(!need.length)return;
 loadNames(need.map(x=>x.name)).catch(()=>{}).then(()=>again(need))}
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('fl-mk')&&t.scrollTop+t.clientHeight>t.scrollHeight-600)flMkMore()},{capture:true,passive:true});
/* 12/12 David 2번안: 영입 비용 주간 조정. 지난주 순영입이 많으면 +1, 많이 빠지면 -1(라운드 기준값 ±3). trend는 이번 주에 바뀐 방향, nxt는 지금 흐름이면 다음 주 예상. 이미 모신 팀은 모실 때 비용 그대로 */
function flMv(x){const t=+x.trend||0;return t?`<em class="fl-tr ${t>0?'up':'dn'}" aria-label="이번 주 ${t>0?'1 올랐어요':'1 내렸어요'}">${t>0?'▲':'▼'}</em>`:''}
function flMkPaint(){const el=$('#flSheet');if(!el||!FLGM)return;const list=el.querySelector('.fl-mk');
 const left=100-((FLG&&+FLG.used)||0),n=(FLG&&(FLG.picks||[]).length)||0,full=n>=5,st=flStars();
 const top=el.querySelector('.fl-top');if(top)top.innerHTML=`<span>남은 예산 <b class="num">${left}</b></span><span>빈자리 <b class="num">${5-n}</b>/5</span>`+(flLocked()?`<small class="fl-lock">이번 주 영입을 썼어요. ${flLast()?'새 라운드는 다음 주 월요일에 시작해요':'다음 주 월요일에 다시 영입할 수 있어요'}</small>`:'');
 /* 보기 탭과 칩 */
 const regs=Object.keys(FL_REG);
 const vt=el.querySelector('.fl-vt');if(vt)vt.innerHTML=[['hot','지금 뜨는'],['pop','많이 영입'],['gem','원석']].map(([k,l])=>`<button class="${FLM.v===k?'on':''}" data-act="flv" data-v="${k}">${l}</button>`).join('');
 const ch=el.querySelector('.fl-ch');if(ch)ch.innerHTML=`${regs.map(r=>`<button class="${FLM.reg===r?'on':''}" data-act="flc" data-k="reg" data-r="${r}">${FL_REG[r]}</button>`).join('')}`;
 let L=FLGM.filter(x=>!FLM.reg||x.reg===FLM.reg);
 const val=x=>(+x.pts7||0)/Math.max(1,+x.cost);
 if(FLM.v==='gem')L=L.filter(x=>+x.cost<=8).sort((a,b)=>(+b.pts7-+a.pts7)||(+b.races-+a.races));
 else if(FLM.v==='hot')L=L.slice().sort((a,b)=>(+b.pts7-+a.pts7)||(+b.races-+a.races));
 else if(FLM.v==='pop')L=L.slice().sort((a,b)=>(+b.adds-+a.adds)||(+b.sel-+a.sel)||(+b.pts7-+a.pts7));
 else L=L.slice().sort((a,b)=>(+b.pts7-+a.pts7));
 const HM=Math.max(1,...L.flatMap(x=>(x.hist||[]).map(y=>+y.pts||0)));
 /* 12/10 David: 2주차부터 이번 주 영입을 이미 썼으면 영입 버튼을 처음부터 막고 이유를 보여 줌(전엔 눌러도 오류 안내가 시트 뒤에 가려져 아무 반응이 없어 보였음) */
 const wkLock=flLocked();
 /* 12/22 David: 모든 줄을 같은 세 줄(이름 / 읽는 이름과 권역 / 물망, 영입률 또는 찾은 이유)과 막대로. 높이와 숫자 자리가 배우마다 달라지지 않게 */
 const row=x=>{const dm=/^([^가-힣]+?)\s*\(([가-힣][가-힣 .·]*)\)$/.exec(dispName(x.name)),nm=dm?dm[1]:dnS(x.name),no=x.mine||full||x.cost>left||wkLock,sub=[dm&&dm[2],FL_REG[x.reg]].filter(Boolean).join(', '),meta=x.why||x.re||[FLM.v==='pop'?`이번 주 영입 ${+x.adds||0}`:`투표 후보 ${+x.races||0}`,`영입률 ${+x.sel||0}%`].join(', ');
  return `<li><a class="nm" href="#a/${encodeURIComponent(x.name)}">${vsFace(x.name)}<span><b${/^[\x00-\u024f]+$/.test(nm)&&nm.length>12?' class="flnm-l"':''}>${esc(nm)}</b><small class="fl-sub">${esc(sub)||'&nbsp;'}</small><small class="fl-meta${x.why||x.re?' why':''}">${esc(meta)}</small>${flHist(x.hist,HM)}</span></a>
   <span class="fl-num"><b class="num">${+x.pts7||0}</b><small>7일 점수</small></span><span class="fl-num c"><b><i class="num">${+x.cost}</i>${flMv(x)}</b><small>${+x.cost<=8?'<em class="fl-gem">원석</em>':'영입 비용'}</small>${+x.nxt?`<small class="fl-nx">다음 주 ${+x.nxt>0?'+1':'-1'} 예상</small>`:''}</span>
   <button class="b sm${no?'':' buy'}" data-act="fladd" data-pid="${+x.pid}" ${no?'disabled':''}>${x.mine?'내 팀':full?'자리 없음':wkLock?(flLast()?'영입 끝':'다음 주에'):x.cost>left?'예산 초과':'영입'}</button></li>`};
 FLM.L=L;FLM.row=row;FLM.n=0;list.scrollTop=0;list.innerHTML=L.length?'':`<li class="me-e">조건에 맞는 배우가 없어요. 지금 열린 판의 후보 배우만 영입할 수 있어요</li>`;flMkMore()}
function flSheet(){if(needLogin())return;let el=$('#flSheet');if(!el){el=document.createElement('div');el.id='flSheet';el.className='s1sh';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','영입 시장');document.body.appendChild(el)}
 el.innerHTML=`<div class="s1sh-in"><header><h3>영입 시장</h3><button data-act="flx" aria-label="닫기">닫기</button></header>
 <div class="fl-top"></div>
 <div class="fl-vt" role="tablist"></div><div class="fl-ch"></div>
 <details class="fl-help"><summary>숫자 읽는 법</summary><ul class="fl-l3"><li><b>영입 비용</b>모실 때 쓰는 예산(8은 원석), 매주 월요일 바뀌어요</li><li><b>7일 점수</b>받은 표 2점, 1:1 대결 승리 1점, 새 팬 5점</li><li><b>영입률</b>이번 라운드에 이 배우를 모신 팀 비율</li></ul></details>
 <ul class="fl-mk"></ul>
 <div class="fl-find"><input class="fl-q" id="flQ" enterkeyhint="search" autocomplete="off" placeholder="배우 이름, 배역, 출연작으로 찾기" aria-label="배우 이름, 배역, 출연작으로 찾기" value="${esc(FLGQ)}"><button data-act="flqb"></button></div></div>`;flFindBtn();
 el.classList.add('on');flMarket(FLGQ);track('fl_market',{})}
document.addEventListener('click',e=>{const b=e.target.closest('#flSheet [data-act="flv"],#flSheet [data-act="flc"],#flSheet [data-act="flstar"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='flv')FLM.v=b.dataset.v;
 else if(a==='flc'){const k=b.dataset.k;if(k==='race')FLM.race=!FLM.race;else if(k==='star')FLM.star=!FLM.star;else if(k==='cost'){const c=+b.dataset.c;FLM.cost=FLM.cost===c?null:c}else if(k==='reg'){FLM.reg=FLM.reg===b.dataset.r?null:b.dataset.r}}
 else{const st=flStars(),id=+b.dataset.pid;st.has(id)?st.delete(id):st.add(id);try{localStorage.setItem('dc_flstar',JSON.stringify([...st]))}catch(x){}}
 try{track('fl_filter',{m:{a,v:FLM.v}})}catch(x){}flMkPaint()},true);
let FLGQT=0;document.addEventListener('input',e=>{if(e.target.id!=='flQ')return;clearTimeout(FLGQT);FLGQ=e.target.value;flFindBtn();FLGQT=setTimeout(()=>flMarket(FLGQ),300)});
/* 12/22 David: 검색은 오른쪽 엄지 자리. 검색 줄은 창 맨 아래, 오른쪽 둥근 버튼은 비어 있으면 돋보기(누르면 자판), 글이 있으면 지우기.
   자판이 올라오면(visualViewport) 창을 자판 위 남은 자리에 맞춰 검색 줄이 가려지지 않게 하고, 그동안 예산, 탭, 안내는 접어 결과를 더 보여 줌 */
function flFindBtn(){const b=document.querySelector('#flSheet [data-act="flqb"]');if(!b)return;const x=!!FLGQ;b.setAttribute('aria-label',x?'검색어 지우기':'배우 찾기');b.innerHTML=x?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>'}
document.addEventListener('click',e=>{if(!e.target.closest('#flSheet [data-act="flqb"]'))return;const q=$('#flQ');if(!q)return;if(FLGQ){clearTimeout(FLGQT);FLGQ=q.value='';flFindBtn();flMarket('')}q.focus()});
document.addEventListener('keydown',e=>{if(e.target.id==='flQ'&&e.key==='Enter'&&!e.isComposing)e.target.blur()});
let FLKH=0;function flKb(){const el=$('#flSheet'),v=window.visualViewport;if(!el||!v)return;const f=el.classList.contains('on')&&document.activeElement&&document.activeElement.id==='flQ';if(!f)FLKH=Math.max(innerHeight,v.height);
 const up=f&&v.height<FLKH-120;el.classList.toggle('kb',up);el.style.top=up?v.offsetTop+'px':'';el.style.height=up?v.height+'px':''}
try{visualViewport.addEventListener('resize',flKb);visualViewport.addEventListener('scroll',flKb)}catch(e){}
document.addEventListener('focusin',e=>{if(e.target.id==='flQ'){FLKH=Math.max(FLKH,innerHeight);flKb()}});document.addEventListener('focusout',e=>{if(e.target.id==='flQ')setTimeout(flKb,60)});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="flmkt"],[data-act="fladd"],[data-act="fldrop"],[data-act="flx"]');const sh=$('#flSheet');
 if(!b){if(sh&&e.target===sh)sh.classList.remove('on');return}e.preventDefault();const a=b.dataset.act;
 if(a==='flx'){sh&&sh.classList.remove('on');return}
 if(a==='flmkt'){flSheet();return}
 if(needLogin())return;b.disabled=true;
 try{if(a==='fladd'){FLG=await rpc('fl_add',{pid:+b.dataset.pid});toast('영입했어요');track('fl_add',{});if((FLG.picks||[]).length>=5&&sh)sh.classList.remove('on');else flMarket(FLGQ)}
  else{if(!confirmSoft(b,`${b.dataset.n} 배우의 자리를 비울까요? ${flDropTx()}`,'한 번 더 누르면 자리를 비워요')){b.disabled=false;return}FLG=await rpc('fl_drop',{pid:+b.dataset.pid});toast('자리를 비웠어요');track('fl_drop',{})}
  try{[FLGB,FLP]=await Promise.all([rpc('fl_board',{lim:10}),rpc('fl_pod_me').catch(()=>FLP)])}catch(x){}await loadNames((FLG.picks||[]).map(x=>x.name)).catch(()=>{});flPaint()}
 catch(x){toast(errMsg?errMsg(x):x.message);b.disabled=false}});
addEventListener('hashchange',()=>{const el=$('#flSheet');if(el)el.classList.remove('on')});

/* ===== 감독 등급과 시즌 퀘스트 =====
   감독 점수 = 시즌 적중 x10 + 고른 배역 + 촉 적중 x5. 퀘스트는 매주 월요일에 새로 생기고, 다 하면 포인트(현금 가치 없음) */
const DIR_TITLES=[[0,'견습 감독'],[50,'조감독'],[150,'캐스팅 감독'],[400,'명감독'],[1000,'거장']];
function dirScore(x){const d=(x&&x.director)||{},hits=(d.seasons||[]).reduce((a,s)=>a+(+s.hits||0),0),eye=(d.eye&&+d.eye.hits)||0;return hits*10+(+d.votes||0)+eye*5}
function dirTitle(p){let i=0;DIR_TITLES.forEach((t,j)=>{if(p>=t[0])i=j});const nx=DIR_TITLES[i+1];return {t:DIR_TITLES[i][1],next:nx&&nx[1],need:nx?nx[0]-p:0,pct:nx?Math.round((p-DIR_TITLES[i][0])/(nx[0]-DIR_TITLES[i][0])*100):100}}
let QST=null;
async function qLoad(){try{QST=await rpc('quest_list')}catch(e){}return QST}
function qDone(q,k){return (q.done||[]).includes(`quest:${q.no}:${k}`)}
function qHTML(q){if(!q)return '';const its=q.items||[],ok=its.filter(i=>qDone(q,i.k)).length;
 return `<section class="me-c" id="qBox"><header><h3>이번 주 퀘스트</h3><small>시즌 ${+q.no}, 다음 주 월요일에 새로 생겨요</small></header>
 <ul class="q-list">${its.map(i=>{const done=qDone(q,i.k),full=+i.cur>=+i.goal,pct=Math.min(100,Math.round(+i.cur/Math.max(1,+i.goal)*100));
  return `<li class="${done?'done':''}"><span class="q-t"><b>${esc(i.title)}</b><small>${+i.cur}/${+i.goal}, 보상 ${+i.reward}P</small><span class="q-bar"><i style="width:${pct}%"></i></span></span>
  ${done?'<em>받음</em>':full?`<button class="b sm buy" data-act="qclaim" data-k="${esc(i.k)}">받기</button>`:`<button class="b sm" data-act="qgo" data-go="${esc(i.go)}">하러 가기</button>`}</li>`}).join('')}</ul>
 <p class="me-e">${ok}/${its.length} 완료</p></section>`}
function dirHead(x){const p=dirScore(x),t=dirTitle(p);
 return `<section class="me-c" id="dirHead"><header><h3>감독 등급</h3><small>시즌 적중 x10, 고른 배역 x1, 촉 적중 x5</small></header>
 <p class="fl-title"><b>${esc(t.t)}</b> <small>감독 점수 ${fmt(p)}${t.next?`, ${esc(t.next)}까지 ${fmt(t.need)}점`:''}</small></p><div class="sn-prog"><span><i style="width:${t.pct}%"></i></span></div></section>`}
function qPaint(){const d=$('#meDir');if(!d)return;const put=(id,h,first)=>{const o=$('#'+id);if(o)o.outerHTML=h||'';else if(h)first?d.insertAdjacentHTML('afterbegin',h):d.insertAdjacentHTML('afterbegin',h)};
 put('qBox',qHTML(QST));put('dirHead',MEID?dirHead(MEID):'')}
(function(){const f=meDirHTML;meDirHTML=function(x){const h=f.apply(this,arguments);setTimeout(()=>{qPaint();qLoad().then(qPaint)},0);return h}})();
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="qclaim"],[data-act="qgo"]');if(!b)return;e.preventDefault();
 if(b.dataset.act==='qgo'){const g=b.dataset.go;if(typeof ME3_ON!=='undefined'&&ME3_ON&&(g==='mgr'||g==='dir')){if(g==='mgr')hashGo('league');else m3Go('game');return}if(g==='mgr'||g==='dir'){try{localStorage.setItem('meTab',g)}catch(x){}if(curView()==='hub'){hashGo(PROF?'u/'+encodeURIComponent(PROF.nickname):'me');return}meApply();scrollTo({top:0,behavior:'smooth'})}else hashGo(g);return}
 b.disabled=true;try{const r=await rpc('quest_claim',{k:b.dataset.k});toast(`${+r.got}P를 받았어요`);if(PROF)PROF.points=r.points;track('quest_claim',{m:{k:b.dataset.k}});await qLoad();qPaint();hubQPaint()}catch(x){toast(errMsg?errMsg(x):x.message);b.disabled=false}});
/* 광장: 시즌 카드 아래 한 줄 */
function hubQPaint(){if(curView()!=='hub'||!QST)return;const sn=$('#hbSeason');if(!sn)return;const its=QST.items||[],ok=its.filter(i=>qDone(QST,i.k)).length,ready=its.filter(i=>!qDone(QST,i.k)&&+i.cur>=+i.goal).length;
 const o=$('#hbQuest');const me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me';const h=`<section class="hb-q hb-q2" id="hbQuest"><header><div><b>이번 주 퀘스트 ${ok}/${its.length}</b><small>${ready?`받을 보상 ${ready}개가 있어요`:'시즌 판, 1:1 대결, 촉, 판타지 리그'}</small></div><a class="hb-more" href="${me}" data-act="qhub">내 기록</a></header>
 <ul class="q-list">${its.map(i=>{const done=qDone(QST,i.k),full=+i.cur>=+i.goal,pct=Math.min(100,Math.round(+i.cur/Math.max(1,+i.goal)*100));
  return `<li class="${done?'done':''}"><span class="q-t"><b>${esc(i.title)}</b><small>${+i.cur}/${+i.goal}, 보상 ${+i.reward}P</small><span class="q-bar"><i style="width:${pct}%"></i></span></span>${done?'<em>받음</em>':full?`<button class="b sm buy" data-act="qclaim" data-k="${esc(i.k)}">받기</button>`:`<button class="b sm" data-act="qgo" data-go="${esc(i.go)}">하러 가기</button>`}</li>`}).join('')}</ul></section>`;
 if(o)o.outerHTML=h;else sn.insertAdjacentHTML('afterend',h)}
document.addEventListener('click',e=>{if(e.target.closest('[data-act="qhub"]')){try{localStorage.setItem('meTab','dir')}catch(x){}}},true);
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);if(!USER||!PROF)return;setTimeout(()=>{hubQPaint();qLoad().then(hubQPaint)},400)}})();
/* 시즌 카드가 늦게 그려지거나 로그인이 늦게 끝나도 퀘스트 줄이 붙게 */
setInterval(()=>{if(curView()!=='hub'||!USER||!PROF||$('#hbQuest')||!$('#hbSeason'))return;if(QST)hubQPaint();else qLoad().then(hubQPaint)},1500);

/* ===== 12/12 David: 리그는 시장처럼. 플랫폼은 규칙, 소식, 리포트를 제때 주고 결정은 유저가 ===== */
/* 좌석 시트: 내 배우의 점수 흐름, 이번 주 성과, 다가오는 일정(우리 소식 + TMDB), 캐스트버스 투표 중인 배역, 리포트 의견, 주목 카드 */
const FLS={};
const FL_OP={buy:['영입 추천','buy'],hold:['영입 유지','hold'],watch:['모니터링','watch']};
/* 12/23 David: 스크롤 없이 버튼까지 한 화면. 사진 옆에 숫자와 주간 점수, 소식은 한 줄씩. 넘치면 flSeatFit이 data-o가 큰 줄부터 접음(live_seat1.css) */
function flSeatBody(p,d){const z=d||{},wk=z.weeks||[],mx=Math.max(1,...wk.map(x=>+x.pts||0)),tw=z.this_week||{},hold=+z.hold_days||0;
 const sc=z.sched||{},pj=z.projects||[],up=(sc.upcoming||[]).filter(x=>!pj.some(y=>y.work===x.t)),air=sc.airing||[];
 const md=s=>{if(!s)return '미정';const t=new Date(s);return `${t.getMonth()+1}월 ${t.getDate()}일`};
 const op=z.report&&FL_OP[z.report.opinion];
 const boost=!d?'':z.boost?`<p class="fl-bo on">이번 주 주목 카드 사용 중, 점수 2배</p>`:z.boost_left?`<button class="b buy fl-bo" data-act="flboost" data-pid="${+p.pid}">주목 카드 걸기</button><small class="fl-bon">이번 주 한 번, 지금부터 이번 주 끝까지 이 배우 점수 2배</small>`:`<p class="fl-bo">이번 주 주목 카드는 다른 배우에게 썼어요</p>`;
 const row=(o,c,k,t,a)=>`<li data-o="${o}"><em class="${c}">${k}</em>${a?`<a ${a}>${t}</a>`:`<span>${t}</span>`}</li>`;
 const rows=[...pj.map((x,i)=>row(i*4,x.stage==='confirmed'?'ok':'',x.stage==='confirmed'?'출연 확정':'출연 검토',`《${esc(x.work)}》${x.ch?` ${esc(chS(x.ch))} 역`:''}`)),
  ...air.map((x,i)=>row(i*4+1,'on','방영 중',`《${esc(x.t)}》${x.next?` 다음 회 ${md(x.next)}`:''}`)),
  ...up.map((x,i)=>row(i*4+1,'on',x.kind==='movie'?'개봉':'첫 방송',`${md(x.date)} 《${esc(x.t)}》`)),
  ...(z.roles||[]).map((r,i)=>row(i*4+2,r.first?'top':'',r.first?'투표 1위':'투표 후보',`《${esc(r.title)}》 ${esc(chS(r.role))}`,`href="#${encodeURIComponent(r.tid)}"`)),
  ...(z.news||[]).map((n,i)=>row(i*4+3,'','소식',esc(n.title),`href="#talk" data-act="flnews" data-id="${+n.id}"`))];
 return `<div class="fl-seatsh" data-pid="${+p.pid}"><div class="fl-ss-h">${flSeatPh(p.name)}<div class="fl-ss-i">
 <dl class="fl-ss-t"><div><dt>영입 비용</dt><dd>${+p.cost}${+p.cost<=8?' <em class="fl-gem">원석</em>':''}</dd></div><div><dt>모신 뒤</dt><dd>${fmt(+(d?z.pts:p.pts)||0)}점</dd></div>${d?`<div><dt>함께한 날</dt><dd>${hold}일${hold>=14?'<em class="fl-hold">장기 보유 가산</em>':''}</dd></div>`:''}</dl>
 ${wk.length?`<h4>주간 점수</h4><div class="fl-wk">${wk.map(x=>`<div><b class="num">${fmt(+x.pts||0)}</b><span><i style="height:${Math.round(100*(+x.pts||0)/mx)}%"></i></span><small>${+x.w}주</small></div>`).join('')}</div>`:''}</div></div>
 ${d?`<p class="fl-tw">이번 주 받은 표 <b>${fmt(+tw.votes||0)}</b>, 대결 승리 <b>${fmt(+tw.wins||0)}</b>, 새 팬 <b>${fmt(+tw.fans||0)}</b></p>`:'<p class="fl-tw">불러오는 중</p>'}
 ${boost}
 ${op?`<div class="fl-rp"><span class="op ${op[1]}">${op[0]}</span><p>${esc(z.report.summary||'')}</p></div>`:''}
 ${rows.length?`<ul class="fl-ss-l">${rows.join('')}</ul><p class="fl-ss-m" hidden></p>`:''}
 <div class="fl-ss-b"><a class="b" href="#a/${encodeURIComponent(p.name)}~${+p.pid}">배우 페이지 보기</a>${typeof ruSeatBt==='function'?ruSeatBt(+p.pid):''}<button class="b" data-act="fldrop" data-pid="${+p.pid}" data-n="${esc(dispName(p.name))}">자리 비우기</button></div>
 <p class="fl-ss-n">자리를 비우면 모실 때 비용 ${+p.cost}이 예산으로 돌아와요. ${flDropTx()}</p></div>`}
function flSeatFit(){const el=document.querySelector('#dSheet:not([hidden]) .fl-seatsh');if(!el)return;const b=el.closest('.dsh-b'),m=el.querySelector('.fl-ss-m'),li=[...el.querySelectorAll('.fl-ss-l li')];if(!li.length)return;
 li.forEach(x=>x.hidden=false);m.hidden=true;let n=0;const q=[...li].sort((x,y)=>+y.dataset.o-+x.dataset.o);
 while(q.length&&b.scrollHeight>b.clientHeight+1){q.shift().hidden=true;n++;m.hidden=false;m.textContent=`${n}개는 배우 페이지에서 더 볼 수 있어요`}}
addEventListener('resize',()=>requestAnimationFrame(flSeatFit));
async function flSeatOpen(p){const pid=+p.pid;dSheet(dnS(p.name),flSeatBody(p,FLS[pid]));flSeatFit();
 const paint=d=>{FLS[pid]=d;const el=document.querySelector(`#dSheet:not([hidden]) .fl-seatsh[data-pid="${pid}"]`);if(el){el.outerHTML=flSeatBody(p,d);flSeatFit()}};
 try{const d=await rpc('fl_seat',{pid});paint(d);
  if(!d.sched){try{await fetch(SB_URL+'/functions/v1/sched',{method:'POST',headers:{'Content-Type':'application/json',apikey:ANON,Authorization:"Bearer "+ANON},body:JSON.stringify({name:p.name})});paint(await rpc('fl_seat',{pid}))}catch(e){}}}
 catch(e){toast(errMsg(e))}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="flboost"]');if(!b)return;e.preventDefault();if(needLogin())return;
 if(!confirmSoft(b,'주목 카드는 한 주에 한 번이에요. 이 배우에게 걸까요?','한 번 더 누르면 걸어요'))return;b.disabled=true;
 try{await rpc('fl_boost_use',{pid:+b.dataset.pid});toast('주목 카드를 걸었어요. 이번 주 끝까지 점수 2배');track('fl_boost',{});await flLoad();const p=((FLG&&FLG.picks)||[]).find(x=>+x.pid===+b.dataset.pid);if(p){delete FLS[+p.pid];flSeatOpen(p)}}
 catch(x){toast(errMsg(x));b.disabled=false}});
document.addEventListener('click',e=>{const a=e.target.closest('[data-act="flnews"]');if(!a)return;e.preventDefault();dSheetClose();try{NW.f='';NW.open=a.dataset.id}catch(x){}hashGo('talk')});
/* 규칙과 점수표 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="flrules"]');if(!b)return;e.preventDefault();
 dSheet('리그 규칙과 점수표',`<div class="fl-rules-sh">
 <h4>점수, 모신 뒤에 생긴 것만</h4><div class="fl-pts">${[[2,'캐스팅 표'],[1,'1:1 대결 승리'],[5,'새 팬'],[5,'출연 검토 보도'],[20,'출연 확정 보도']].map(([n,t])=>`<span><b class="num">${n}</b>${t}</span>`).join('')}</div>
 <h4>카드와 가산</h4><ul class="fl-cd">${[['주목 카드','매주 한 번, 내 팀 배우 한 명','그 주 2배'],['신인 발굴','라운드에 한 번, 원석(비용 8) 배우','그 주 2배'],['전원 교체','라운드에 한 번, 팀을 완성한 뒤','그 주 영입 무제한'],['장기 보유','같은 배우를 14일 넘게','그 뒤 +20%']].map(([a,t,v])=>`<li><b>${a}</b><span>${t}</span><em>${v}</em></li>`).join('')}</ul>
 <h4>영입 비용</h4><p>30, 24, 18, 12, 8. 월요일마다 모신 팀 수에 따라 1씩 움직여요. 이미 모신 배우는 그대로예요</p>
 <h4>팀</h4><p>예산 100으로 5명, 4주. 팀을 완성하면 한 주에 한 명만 바꿔요(1주차 제외). 예산은 살 수 없어요</p>
 <h4>소식 반영</h4><p>오보면 점수를 되돌려요. 카드와 가산은 쉬는 기간이 있을 수 있어요</p>
 </div>`)});
