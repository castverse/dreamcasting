/* @load 20261222-0101 캐스팅 첫 화면: 카드 네 장(12/21 David 승인, 시안 23 A안과 24-9)
   배역 투표, VS 한판, 촉, 리그를 큰 카드 한 장씩. 위 칸의 주황이 10초 동안 차오르면 다음 카드. 화면에 손을 대거나 직접 넘기면 멈춤, 움직임 줄이기면 넘기지 않음.
   배역 투표 순서: 고르다 만 판, 내 최애가 후보인 판, 내가 고른 배역과 같은 결(12/22), 마감 임박, 새로 열린 판, 나머지(덱 순서). 왜 나왔는지 이름표로 적음. "판 고르기" 시트는 예전 탐색 탭의 열린 판 목록을 옮긴 것
   되돌리기 C4_ON=false(예전 큰 그림과 네 칸) */
const C4_ON=true,C4_T=10000;
const C4={i:0,v:0,p:0,at:0,run:false,el:null,left:0,busy:false,vsP:null};
const C4_N=['배역 투표','VS 한판','촉','리그'],C4_K=['cast','vs','pm','league'];
const C4_IC={next:'<path d="M9 5l7 7-7 7"/>',grid:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',rank:'<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>'};
const c4Rnd=(a,ic,l)=>`<button type="button" class="ds-btn round" data-act="c4-${a}" aria-label="${l}">${arcIc(C4_IC[ic],20)}</button>`;
const c4Chip=(t,c)=>t?`<em class="${c||''}">${esc(t)}</em>`:'';
function c4Mine(r){return !!r.mine||pend().some(p=>+p.rid===+r.id)}
/* 같은 결(12/22 David): 최애 배역과 최근에 고른 배역 20개의 유형(rtype)에서 가장 많이 나온 두 유형. 공개된 배역 유형과 내 표만 씀(서버 함수 없음).
   보고 있는 카드가 갑자기 바뀌지 않게, 늦게 온 결과(C4G.nx)는 화면을 연 직후 손대기 전이나 다음에 카드를 넘길 때만 반영 */
const C4G={L:[],nx:null,rt:{},busy:false,shown:0,hit:false,uid:null},C4G_MAX=4;
function c4gApply(){if(C4G.nx){C4G.L=C4G.nx;C4G.nx=null}}
const c4gUid=()=>USER?USER.id:'';
async function c4gLoad(){if(C4G.busy)return;C4G.busy=true;const uid=c4gUid();let nx=null;try{
 const seen=new Map();let seed=null;try{seed=JSON.parse(localStorage.getItem('dc_seed')||'null')}catch(e){}
 const add=(r,at)=>{r=+r;if(r>0&&(seen.get(r)||0)<=at)seen.set(r,at)};
 if(USER){const {data,error}=await sb.from('votes').select('role_id,created_at').eq('user_id',USER.id).order('created_at',{ascending:false}).limit(20);if(error)throw error;(data||[]).forEach(v=>add(v.role_id,+new Date(v.created_at)))}
 else{try{JSON.parse(localStorage.getItem('dc_vlog')||'[]').forEach(v=>add(v.r,+v.at||0))}catch(e){}pend().forEach(v=>add(v.rid,+v.at||0))}
 const mine=[...seen].sort((a,b)=>b[1]-a[1]).slice(0,20).map(x=>x[0]),fr=seed&&seed.rt?+seed.rid||0:0;
 if(!mine.length&&!(seed&&seed.rt)){nx=[];return}
 const need=[...new Set([...mine,...(fr?[fr]:[]),...(DECK||[]).flatMap(t=>(t.roles||[]).map(r=>+r.id))])].filter(i=>!(i in C4G.rt));
 if(need.length){const {data,error}=await sb.from('roles').select('id,ch,rtype,topic_id').in('id',need);if(error)throw error;need.forEach(i=>{C4G.rt[i]=null});(data||[]).forEach(r=>{C4G.rt[+r.id]=r})}
 const G={},put=(k,r,w)=>{const g=G[k]||(G[k]={k,n:0,src:[]});g.n+=w;g.src.push(r)};
 if(seed&&seed.rt)put(seed.rt,C4G.rt[fr]||{ch:seed.rch||'',topic_id:''},3);
 mine.forEach(i=>{const r=C4G.rt[i];if(r&&r.rtype)put(r.rtype,r,1)});
 nx=Object.values(G).sort((a,b)=>b.n-a.n).slice(0,2);
}catch(e){}finally{C4G.busy=false;/* 받는 사이 로그인이 바뀌었으면 버리고 다시 */if(uid!==c4gUid())setTimeout(c4gLoad,300);else if(nx)C4G.nx=nx;if(C4G.nx&&!C4G.hit&&Date.now()-C4G.shown<2000){c4gApply();if(C4.i===0)c4Paint()}}}
/* 판 하나에서 같은 결인 배역과, 그 까닭이 된 내가 고른 배역. 같은 작품의 다른 판은 까닭으로 쓰지 않음 */
function c4Grain(t,T){for(let k=0;k<C4G.L.length;k++){const g=C4G.L[k],r=t.roles.find(q=>!c4Mine(q)&&(C4G.rt[+q.id]||{}).rtype===g.k);if(!r)continue;
  const src=g.src.find(q=>q.ch&&q.topic_id!==t.id&&((rtTopicOf(q.topic_id)||{}).title!==T.title));if(src)return {r,k,ch:chS(src.ch)}}return null}
/* 배역 투표에 낼 판과 이유 */
function c4Votes(){const fav=new Set(arcFavs('a').map(f=>f.label)),now=Date.now(),L=(typeof DECK!=='undefined'&&DECK||[]).filter(t=>t.roles&&t.roles.length);
 const O=L.map((t,i)=>{const n=t.roles.length,m=t.roles.filter(c4Mine).length;if(m>=n)return null;const T=rtTopicOf(t.id)||t,left=new Date(t.closes_at||T.closes_at||0)-now,f=t.roles.find(r=>!c4Mine(r)&&(r.cands||[]).some(c=>fav.has(c.name)));
  const fn=f&&(f.cands.find(c=>fav.has(c.name))||{}).name,soon=left>0&&left<3*864e5,fresh=T.opens_at&&now-new Date(T.opens_at)<3*864e5;
  const g=m||f?null:c4Grain(t,T),s=m?0:f?1:soon?3:fresh?4:5;return {t,T,n,m,s,i,g,soon:left>0?left:0,role:f&&!m?f:t.roles.find(r=>!c4Mine(r)),why:m?'고르다 만 판':f?`최애 ${dnS(fn)} 후보`:soon?'곧 마감':fresh?'새로 열린 판':'열린 판'}}).filter(Boolean).sort((a,b)=>a.s-b.s||a.i-b.i);
 /* 같은 결은 앞에서 최대 네 판만: 나머지는 마감 임박과 새 판이 묻히지 않게 제 자리에 */
 O.filter(x=>x.g).sort((a,b)=>a.g.k-b.g.k||a.i-b.i).slice(0,C4G_MAX).forEach(x=>{x.s=2;x.role=x.g.r;x.why=`${jj(x.g.ch,'과','와')} 같은 결`});
 tfRank(O);/* 고른 취향에 맞는 판을 앞으로(live_mypick.js) */
 return O.sort((a,b)=>a.s-b.s||(a.s===2?a.g.k-b.g.k:a.s===1.5?b.f-a.f:0)||a.i-b.i)}
function c4Left(ms){if(!ms)return '';const h=ms/36e5;return h<24?`${Math.max(1,Math.floor(h))}시간 남음`:`${Math.floor(h/24)}일 남음`}
function c4Po(T){return rtImg((typeof hubPoster==='function'&&hubPoster(T))||(typeof shPoster==='function'&&shPoster(T))||'')}
function c4Vote(){const L=c4Votes(),x=L.length?L[C4.v%L.length]:null;C4.cur=x;
 if(!x){const none=typeof DECK!=='undefined'&&DECK&&DECK.length;return {hero:'',chips:'',h:none?'지금 열린 배역을 모두 골랐어요':'판을 불러오는 중',p:none?'새 판이 열리면 여기에 먼저 보여요':'',btn:none?'VS 한판 하러 가기':'배역 투표 열기',go:none?'vs':'cast',rnd:c4Rnd('pick','grid','판 고르기')}}
 const ver=verLabel(x.T.cat)||'';return {hero:`<div class="c4-po"${arcBg(c4Po(x.T))}></div>`,chips:c4Chip(x.why)+c4Chip(x.soon&&x.soon<7*864e5?c4Left(x.soon):'','k'),h:`${chS(x.role.ch||'')} 역은 누구?`,p:`《${x.T.title}》${ver?' '+ver:''}, ${x.m?`배역 ${x.n}개 중 ${x.m}개 골랐어요`:`배역 ${x.n}개`}`,btn:x.m?'이어서 고르기':'고르러 가기',go:'vote',rnd:(L.length>1?c4Rnd('swap','next','다음 판 보기'):'')+c4Rnd('pick','grid','판 고르기')}}
/* VS: VS 화면에 뜰 대결을 그대로 */
function c4DuelOk(){return typeof DUEL!=='undefined'&&DUEL&&DUEL.vsf&&!DUEL.res&&!DUEL.kind&&DUEL.a&&DUEL.b}
async function c4Duel(force){if(c4DuelOk()&&!force)return;if(C4.vsP)return C4.vsP;C4.vsP=(async()=>{for(let k=0;k<12&&duelLoading;k++)await new Promise(r=>setTimeout(r,250));if(c4DuelOk()&&!force)return;const o=DUEL;if(force&&o&&o.rid)vsSkipAdd(o.rid);await newDuel(true)})().catch(()=>{}).finally(()=>{C4.vsP=null;C4.vsT=1;if(C4.i===1)c4Paint()});return C4.vsP}
function c4Vs(){if(!c4DuelOk()){if(!C4.vsT)c4Duel();return {hero:'<div class="c4-vs"><b class="c4-vsb">VS</b></div>',chips:c4Chip('배역 대결'),h:'둘 중 한 명만 고른다면?',p:'두 배우가 한 배역을 두고 마주 서요',btn:'둘 중 고르기',go:'vs',rnd:''}}
 const d=DUEL,ver=verLabel(d.cat)||'',s=(c,k)=>`<span class="${k}"><i class="ph" data-round="1"${arcBg(arcFace(c.name))}></i></span>`,an=String(d.a.name).replace(/\s*\(.*$/,''),bn=String(d.b.name).replace(/\s*\(.*$/,'');
 return {hero:`<div class="c4-vs">${s(d.a,'l')}${s(d.b,'r')}<b class="c4-vsb">VS</b></div>`,chips:c4Chip('배역 대결'),h:`${jj(an,'이냐','냐')}, ${jj(bn,'이냐','냐')}`,p:`《${d.title}》${ver?' '+ver:''}, ${chS(d.ch||'')} 역`,btn:'둘 중 고르기',go:'vs',rnd:c4Rnd('swap','next','다음 대결 보기')}}
/* 촉: 사진이 있는 두 갈래 촉 먼저 */
function c4Pms(){const L=(C4.pm||[]).filter(m=>new Date(m.closes_at)>Date.now());const g=m=>ckType(m)==='yn'?1:0;return L.sort((a,b)=>g(a)-g(b)||new Date(a.closes_at)-new Date(b.closes_at))}
async function c4PmLoad(){if(C4.pmAt&&Date.now()-C4.pmAt<12e4)return;C4.pmAt=Date.now();try{const L=await rpc('pm_feed',{lim:30})||[];C4.pm=L;C4.pn=L.length;const N=c4Pms().slice(0,8).filter(m=>ckType(m)==='duel').flatMap(m=>[m.a.name,m.b.name]);if(N.length)await loadNames([...new Set(N)]).catch(()=>{})}catch(e){C4.pm=C4.pm||[]}if(C4.i===2)c4Paint()}
function c4Pm(){const L=c4Pms(),m=L.length?L[C4.p%L.length]:null;C4.pc=m;if(!m)return {hero:'',chips:c4Chip('촉'),h:C4.pm?'지금 걸 수 있는 촉이 없어요':'다음 일을 먼저 맞혀 보세요',p:'맞히면 포인트가 쌓여요',btn:'촉 보러 가기',go:'pm',rnd:''};
 const yn=ckType(m)==='yn',pa=ckPa(m),n=+m.n>=LOWN&&(+m.sa+ +m.sb)>0,s=(k,c)=>`<span class="${c}"><i class="ph" data-round="1"${arcBg(ckImg(m,k))}></i></span>`,left=new Date(m.closes_at)-Date.now();
 return {hero:yn?`<div class="c4-po"${arcBg(ckImg(m,'a'))}></div>`:`<div class="c4-vs">${s('a','l')}${s('b','r')}</div>`,mid:`<div class="c4-od"><span>${esc(ckLab(m,'a'))}${n?`<b>${pa}%</b>`:''}</span><span>${esc(ckLab(m,'b'))}${n?`<b>${100-pa}%</b>`:''}</span></div>`,chips:c4Chip(ckSub(m))+c4Chip(c4Left(left),left<864e5?'h':'k'),h:ckQ(m),sm:1,p:`열린 촉 ${C4.pn}개`,btn:'촉 걸기',go:'pmone',rnd:L.length>1?c4Rnd('swap','next','다음 촉 보기'):''}}
/* 리그: 별 다섯 좌석 */
async function c4LgLoad(){if(C4.lgAt&&Date.now()-C4.lgAt<12e4)return;C4.lgAt=Date.now();try{await flLoad()}catch(e){}if(C4.i===3)c4Paint()}
function c4Lg(){const f=typeof FLG!=='undefined'?FLG:null,P=(f&&f.picks)||[],e=5-P.length;let st='';try{st=flStarHTML(P,f||{total:0})}catch(x){}
 return {hero:`<div class="c4-lg">${st}</div>`,chips:c4Chip(e?`빈자리 ${e}`:'다섯 자리 완성'),h:!P.length?'다섯 배우로 팀 꾸리기':e?`${['','한','두','세','네'][e]} 자리만 더 모시면 완성`:'우리 팀, 이번 라운드도 순항 중',p:f&&P.length?[f.rank&&+f.teams>=LOWN?`우리 팀 ${f.teams}팀 중 ${f.rank}위`:'',`남은 예산 ${Math.max(0,(f.budget||100)-(f.used||0))}`].filter(Boolean).join(', '):'좋아하는 배우를 모시면 점수가 쌓여요',btn:e?'배우 모시러 가기':'우리 팀 보기',go:'league',rnd:c4Rnd('swap','rank','리그 순위 보기')}}
function c4Data(){return [c4Vote,c4Vs,c4Pm,c4Lg][C4.i]()}
function c4Show(why){let el=document.getElementById('rtRoot');if(!el){document.body.insertAdjacentHTML('beforeend','<section id="rtRoot" aria-label="캐스팅 첫 화면"></section>');el=document.getElementById('rtRoot')}
 if(typeof arcHide==='function')arcHide();el.className='c4';el.dataset.k='cast';el._lines=[];RT.k='cast';clearInterval(RT.tk);document.documentElement.classList.add('rt-on');document.body.classList.add('rt-on');
 C4.i=0;C4.v=0;C4.vsT=0;C4.run=!matchMedia('(prefers-reduced-motion:reduce)').matches;C4.left=C4_T;C4.at=Date.now();
 el.innerHTML=`<nav class="c4-seg" aria-label="캐스팅 놀이 네 가지">${C4_N.map((n,i)=>`<button type="button" data-act="c4-tab" data-i="${i}"><i aria-hidden="true"></i><span>${n}</span></button>`).join('')}</nav><div class="c4-card" data-act="c4-hero" aria-live="off"></div>`;C4G.shown=Date.now();C4G.hit=false;C4.nd=(DECK||[]).length;if(C4G.uid!==c4gUid()){C4G.uid=c4gUid();C4G.L=[];C4G.nx=null}c4gApply();c4Paint(1);c4gLoad();c4PmLoad();c4LgLoad();
 try{track('root_view',{m:{k:'cast',why:why||''}})}catch(e){}return true}
function c4Paint(fresh){const el=document.getElementById('rtRoot');if(!el||RT.k!=='cast'||!el.classList.contains('c4'))return;const D=c4Data(),c=el.querySelector('.c4-card');
 const h=`<div class="c4-hero k${C4.i}">${D.hero}</div><i class="c4-fade" aria-hidden="true"></i><div class="c4-in">${D.mid||''}<div class="c4-chs">${D.chips}</div><h2${D.sm||D.h.length>17?' class="sm"':''}>${esc(D.h)}</h2>${D.p?`<p>${esc(D.p)}</p>`:''}<div class="c4-bt"><button type="button" class="ds-btn" data-act="c4-go" data-g="${D.go}">${esc(D.btn)}</button>${D.rnd}</div></div>`;
 if(c._h!==h){c.innerHTML=h;c._h=h}if(fresh){c.classList.remove('in');void c.offsetWidth;c.classList.add('in')}
 el.querySelectorAll('.c4-seg button').forEach((b,i)=>{const on=i===C4.i;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});c4Bar()}
function c4Bar(){const b=document.querySelector('#rtRoot .c4-seg .on i');if(b)b.style.transform=`scaleX(${C4.run?Math.min(1,1-C4.left/C4_T):1})`}
function c4To(i,auto){C4.i=(i+4)%4;C4.left=C4_T;c4gApply();c4Paint(1);try{if(!auto)track('c4_tab',{m:{i:C4.i}})}catch(e){}}
function c4Stop(){if(!C4.run)return;C4.run=false;c4Bar()}
/* 10초 채움. 화면이 가려져 있거나 시트가 떠 있으면 시간이 흐르지 않음 */
setInterval(()=>{const n=Date.now(),dt=Math.min(400,n-C4.at);C4.at=n;if(!C4.run||RT.k!=='cast'||document.hidden)return;const s=document.getElementById('dSheet');if((s&&!s.hidden)||document.querySelector('.modal.on,.mo.on,#gate,#onb'))return;C4.left-=dt;if(C4.left<=0)c4To(C4.i+1,true);else c4Bar()},100);
/* 판 화면이 늦게 준비되면 다시 그림 */
setInterval(()=>{if(RT.k==='cast'&&!document.hidden&&C4.i===0&&(!C4.cur||C4.nd!==(DECK||[]).length)){const n=(DECK||[]).length,ch=C4.nd!==n;C4.nd=n;c4Paint();if(ch)c4gLoad()/* 판이 하나도 안 남으면 이 조건이 계속 참이라 판 수가 바뀔 때만 */}},700);
(function(){let x0=0,y0=0,on=false,sw=0;const R=e=>e.target.closest&&e.target.closest('#rtRoot.c4');
 document.addEventListener('pointerdown',e=>{if(!R(e))return;on=true;x0=e.clientX;y0=e.clientY;C4G.hit=true;c4Stop()},{passive:true});
 document.addEventListener('touchend',e=>{if(!on)return;on=false;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.4&&RT.k==='cast'){sw=Date.now();c4To(C4.i+(dx<0?1:-1))}},{passive:true});
 addEventListener('keydown',e=>{if(RT.k==='cast'&&document.querySelector('#rtRoot.c4')&&(e.key==='Tab'||e.key==='Enter')){C4G.hit=true;c4Stop()}});
 window.addEventListener('click',e=>{if(!R(e))return;if(e.target.closest('.c4-my')){c4Stop();return}/* 내 픽 결과 한 줄은 제 버튼으로 */e.preventDefault();e.stopPropagation();c4Stop();if(Date.now()-sw<400)return;
  const b=e.target.closest('[data-act]'),a=b?b.dataset.act:'c4-hero';
  if(a==='c4-tab'){c4To(+b.dataset.i);return}
  if(a==='c4-pick'){c4Pick('');return}
  if(a==='c4-swap'){try{track('c4_swap',{m:{i:C4.i}})}catch(x){}if(C4.i===0){const id=C4.cur&&C4.cur.t.id;if(C4G.nx){c4gApply();const L=c4Votes();C4.v=L[0]&&L[0].t.id===id?1:0}else C4.v++;c4Paint(1)}else if(C4.i===1){b.disabled=true;c4Duel(true)}else if(C4.i===2){C4.p++;c4Paint(1)}else{rtHide();c4Nav('league');setTimeout(()=>{const t=document.createElement('button');t.dataset.act='fl2more';t.hidden=true;document.body.appendChild(t);t.click();t.remove()},700)}return}
  /* 큰 그림이나 좌석을 눌러도 주 버튼과 같은 곳으로 */
  const g=document.querySelector('#rtRoot [data-act="c4-go"]');if(!g)return;c4Go(g.dataset.g)},true)})();
function c4Nav(h){const c=decodeURIComponent(location.hash.slice(1));if(c===h||(h==='cast'&&c==='')){try{navSpecial(h);renderTabbar()}catch(x){hashGo(h)}}else hashGo(h);scrollTo({top:0})}
function c4Go(g){try{track('root_tile',{m:{root:'cast',k:g,...(g==='vote'&&C4.cur?{s:C4.cur.s}:{})}})}catch(x){}
 if(g==='vote'&&C4.cur){const x=C4.cur;rtHide();const i=DECK.findIndex(d=>d.id===x.t.id);if(i>=0){DI=i;const r=DECK[i].roles.findIndex(q=>q.id===x.role.id);DR=r>=0?r:firstOpenRole(DECK[i]);c4Nav('cast');try{renderDeck()}catch(e){}}else goDeck(x.t.id,x.role.id,null,'root');return}
 if(g==='pmone'&&C4.pc){PM.want=+C4.pc.id;PM.list=null;PM.done=null;PM.side=null;rtHide();c4Nav('pm');return}/* 주소를 pm/번호로 쓰면 위 칸 줄과 뒤로 칩이 겹침 */
 rtHide();c4Nav(g==='vote'?'cast':g==='pmone'?'pm':g)}
/* ---------- 판 고르기 시트(시안 24-9): 열린 판 모두, 마감이 가까운 순 ---------- */
const C4P={c:''};
function c4Open(){return (TOPICS||[]).filter(t=>isOpen(t)&&(!t.opens_at||new Date(t.opens_at)<=new Date())).sort((a,b)=>new Date(a.closes_at)-new Date(b.closes_at))}
function c4Card(t){const d=(DECK||[]).find(x=>x.id===t.id),n=d?d.roles.length:0,m=d?d.roles.filter(c4Mine).length:0,dd=c2Dd(t),p=shPoster(t);
 return `<button type="button" class="arc-c w" data-act="c4p" data-t="${esc(t.id)}" aria-label="${esc(t.title)} ${esc(verLabel(t.cat)||'')}, ${dd==='D-DAY'?'오늘 마감':dd}">${arcGlow(p?ckSz(p,'w342'):'')}<span class="ph"${arcBg(p?ckSz(p,'w342'):'')}>${p?'':`<i>${esc(t.title)}</i>`}</span>${uncIs(t)?'':`<em class="c4-dd${dd==='D-DAY'?' hot':''}">${dd==='D-DAY'?'오늘':dd}</em>`}${m?`<em class="arc-mk">${m>=n?'다 고름':m+'/'+n}</em>`:''}<span class="cap2"><b>${esc(t.title)}</b><small>${esc(verLabel(t.cat)||'')}</small></span></button>`}
function c4Pick(c){C4P.c=c||'';const A=c4Open(),cats=CATS.filter(k=>A.some(t=>t.cat===k.id)),U=uncOpen(A),un=C4P.c==='uncast',L=un?U:C4P.c?A.filter(t=>t.cat===C4P.c):A.filter(t=>!U.includes(t));
 dSheet('판 고르기',`<div class="c4-cts"><button type="button" class="ds-chip${C4P.c?'':' on'}" data-act="c4c" data-c="">전체 ${A.length}</button>${U.length?`<button type="button" class="ds-chip${un?' on':''}" data-act="c4c" data-c="uncast">배우 미정 ${U.length}</button>`:''}${cats.map(k=>`<button type="button" class="ds-chip${C4P.c===k.id?' on':''}" data-act="c4c" data-c="${esc(k.id)}">${esc(k.name)}</button>`).join('')}</div>${un||(!C4P.c&&U.length)?uncShelf(U):''}${un?'':L.length?`${!C4P.c&&U.length?'<h3 class="unc-h">지금 투표 중인 판</h3>':''}<div class="arc-sg">${L.map(c4Card).join('')}</div>`:'<p class="arc-e">지금 열린 판이 없어요</p>'}<button type="button" class="ds-btn sec wide c4-pp" data-act="c4prop">보고 싶은 작품이 없나요?</button>`);try{track('c4_pick',{m:{c:C4P.c}})}catch(e){}
 if(U.length&&!UNC.dead)uncLoad().then(ch=>{const s=document.getElementById('dSheet');if(ch&&s&&!s.hidden&&s.querySelector('.c4-cts'))c4Pick(C4P.c)})}
window.addEventListener('click',e=>{const b=e.target.closest('[data-act="c4c"],[data-act="c4p"],[data-act="c4prop"],[data-act="c4open"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act;
 if(a==='c4open'){c4Pick('');return}
 if(a==='c4c'){const w=document.querySelector('.c4-cts'),x=w?w.scrollLeft:0;c4Pick(b.dataset.c);const w2=document.querySelector('.c4-cts');if(w2)w2.scrollLeft=x;return}
 dSheetClose();rtHide();if(a==='c4prop'){hashGo('props');return}goDeck(b.dataset.t,null,null,'pick')},true);
/* 배역 투표 화면의 판 줄 맨 앞에도 "판 고르기" */
if(typeof todoRow==='function'){const f=todoRow;todoRow=function(){const h=f.apply(this,arguments);return ARC_ON&&!document.body.classList.contains('op-lock')?String(h).replace(/(<nav class="tdrow"[^>]*>)/,`$1<button type="button" class="td c4-all" data-act="c4open" aria-label="열린 판 모두 보기">${arcIc(C4_IC.grid,20)}</button>`):h}}
/* 판은 투표하는 곳이라 하단 탭은 캐스팅이 켜짐 */
if(ARC_ON){const i=IA_EXP.indexOf('topic');if(i>=0)IA_EXP.splice(i,1);IA_CAST.push('topic')}
