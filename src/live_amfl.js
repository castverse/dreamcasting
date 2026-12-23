/* @load 20261223-1200 리그와 배우 지도 잇기, "재회 선"(12/23 David 결정: 선과 지도 먼저, 점수는 1월 24일 PT 라운드부터). 규칙은 docs/rules/2026-12-23-league-reunion.md
   내 팀 별에서 함께한 작품이 있는 배우 사이에 선(fl_ties), 배우 지도 리그 모드에서 이어지는 내 배우를 보고 바로 모시기(fl_amap, fl_swap), 영입 시장 줄에 이유 한 줄(fl_reunion).
   점수에는 아직 영향이 없음. 되돌리기 AMFL_ON=false */
const AMFL_ON=true;
/* k 지금 팀, d 내 팀의 선, on 리그 모드, out 비울 자리, m 리그 모드 지도, i 배우별 비용과 작품, rm 영입 시장 줄, nw 방금 모신 배우 */
const RU={k:'',d:null,on:false,out:0,m:new Map(),m0:AM.m,i:new Map(),rm:new Map(),nw:0,bh:''};
const RU_AT=Date.parse('2027-01-24T15:00:00Z');
const ruP=()=>((typeof FLG!=='undefined'&&FLG&&FLG.picks)||[]),ruPk=id=>ruP().find(x=>+x.pid===+id),ruN=id=>{const p=ruPk(id);return p?esc(dnS(p.name)):''};
const ruOk=()=>AMFL_ON&&amOn&&ARC_ON&&!!USER;
const ruL=()=>((RU.d&&RU.d.l)||[]).filter(l=>ruPk(l[0])&&ruPk(l[1])),ruLit=()=>ruL().filter(l=>l[2]>0);
const ruWhen=()=>{if(Date.now()>=RU_AT)return '';const d=new Date(RU_AT);return `${d.getMonth()+1}월 ${d.getDate()}일 시작하는 라운드부터는 팀 점수도 함께 올라요`};
/* 팀이 바뀌면 한 번만 다시 받음 */
function ruLoad(){const id=ruP().map(x=>+x.pid).sort((a,b)=>a-b).join(),k=id&&USER?USER.id+':'+id:'';if(k===RU.k)return;RU.k=k;RU.d=null;RU.m.clear();RU.i.clear();RU.rm.clear();if(!k||!ruOk())return;
 rpc('fl_ties').then(d=>{if(RU.k!==k||!d)return;RU.d=d;if(curView()==='league')flPaint();else if(typeof c4Paint==='function')c4Paint();if(RU.nw)setTimeout(()=>{RU.nw=0},2500)}).catch(e=>{if(RU.k===k&&!/rate_limited/.test((e&&e.message)||''))RU.k=''})}
/* ---------- 내 팀 ---------- */
function ruLines(picks){const sp=FLG.boost?+FLG.boost:0,o=[...picks].sort((x,y)=>(+y.pid===sp)-(+x.pid===sp)).map(x=>+x.pid);
 return ruL().slice().sort((a,b)=>a[2]-b[2]).map(l=>{const p=FL_LN[o.indexOf(l[0])],q=FL_LN[o.indexOf(l[1])];if(!p||!q)return '';const xy=`x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"`;
  return `<line class="ru l${+l[2]}${RU.nw&&(l[0]===RU.nw||l[1]===RU.nw)?' nw':''}" ${xy}/><line class="hit" data-act="fltie" data-a="${l[0]}" data-b="${l[1]}" ${xy}/>`}).join('')}
function ruRow(){if(!ruOk()||!ruP().length||!RU.d)return '';const n=ruLit().length,on=RU.d.on.length;
 return `<div class="ru-row">${ruL().length?`<button type="button" data-act="ru-list"><b>재회 ${n}쌍</b></button>`:''}<button type="button" class="go" data-act="${on?'ru-map':'ru-kr'}">${n?'배우 지도에서 더 잇기':on?'배우 지도에서 이을 배우 찾기':'배우 지도에 있는 한국 배우 찾기'}<i aria-hidden="true">›</i></button></div>`}
function ruPairs(){const L=ruL();dSheet('내 팀의 재회',`<div class="ru-s">${L.map(l=>`<button type="button" class="bmp-w" data-act="fltie" data-a="${l[0]}" data-b="${l[1]}"><b>${ruN(l[0])}, ${ruN(l[1])}</b><span>${esc(l[3])}</span></button>`).join('')}<p class="ru-n">둘 다 주요 배역으로 함께한 작품이 있으면 선이 밝게 켜져요. ${ruWhen()}</p></div>`)}
async function ruTie(a,b){const l=ruL().find(x=>x[0]===a&&x[1]===b);if(!l)return;const A=ruPk(a),B=ruPk(b),key=a+'-'+b;
 dSheet(l[2]?'다시 만난 두 배우':'함께 나온 두 배우',`<div class="ru-s" data-k="${key}"><div class="ru-2 l${+l[2]}">${flSeatPh(A.name)}<i></i>${flSeatPh(B.name)}</div><p class="ru-nm">${ruN(a)}, ${ruN(b)}</p><div class="ru-w"><p class="ru-n">함께한 작품을 찾는 중이에요</p></div><p class="ru-n">${l[2]?ruWhen():'둘 다 주요 배역으로 만난 작품이 있으면 선이 밝게 켜져요'}</p><button type="button" class="ds-btn sec wide" data-act="ru-map" data-id="${a}">배우 지도에서 보기</button></div>`);
 try{track('ru_tie',{m:{a,b,l:l[2]}})}catch(e){}
 let d=null;try{d=await amPair(a,b)}catch(e){}const w=document.querySelector(`#dSheet .ru-s[data-k="${key}"] .ru-w`);if(!w)return;
 const W=((d&&d.w)||[]).slice().sort((x,y)=>(y.t===l[3])-(x.t===l[3])).slice(0,3);
 w.innerHTML=W.length?W.map(x=>`<button type="button" class="bmp-w" data-act="arc-w" data-m="${x.m==='movie'?'movie':'tv'}" data-id="${+x.id}"><b>${esc(x.t)}</b><span>${x.y?+x.y+', ':''}${x.m==='movie'?'영화':'드라마'}</span></button>`).join('')+(d.n>W.length?`<p class="ru-n">이 밖에 ${d.n-W.length}편이 더 있어요</p>`:''):`<p class="ru-one">${esc(l[3])}</p>`}
/* 배우 팝업의 "배우 지도 보기": 그 배우를 가운데 둔 지도. 지도에 없는 배우(지금은 외국 배우)에게는 버튼을 두지 않음 */
const ruSeatBt=id=>ruOk()&&RU.d&&RU.d.on.includes(id)?`<button type="button" class="b" data-act="ru-map" data-id="${id}">배우 지도 보기</button>`:'';
/* ---------- 영입 시장 줄: 내 팀 누구와 어떤 작품으로 이어지는지 ---------- */
const ruWhy=T=>{const t=(T||[]).filter(x=>ruPk(x[0]));return t.length?`${t.length>1?`재회 ${t.length}쌍, `:''}${dnS(ruPk(t[0][0]).name)} 님과 ${t[0][2]}`:''};
function ruRows(part,done){if(!ruOk()||!ruP().length)return;ruLoad();const set=()=>part.filter(x=>RU.rm.has(+x.pid)&&!x.re).filter(x=>x.re=ruWhy(RU.rm.get(+x.pid)));set();
 const need=part.map(x=>+x.pid).filter(id=>!RU.rm.has(id)),k=RU.k;if(!need.length)return;
 rpc('fl_reunion',{p_ids:need}).then(d=>{if(!d||RU.k!==k)return;need.forEach(id=>RU.rm.set(id,(d[id]||{}).t||[]));const c=set();if(c.length)done(c)}).catch(()=>{})}
/* ---------- 배우 지도 리그 모드 ---------- */
const ruFull=()=>ruP().length>=5,ruLeft=()=>100-(+FLG.used||0),ruBud=()=>{const o=ruFull()&&ruPk(RU.out);return ruLeft()+(o?+o.cost:0)};
/* 비울 자리: 이어진 선이 적은 배우, 같으면 비용이 큰 배우. 주목 카드를 건 배우는 뒤로 */
function ruSeat0(){const L=ruLit(),n=id=>L.filter(l=>l[0]===id||l[1]===id).length,sp=+FLG.boost||0;const o=ruP().slice().sort((a,b)=>(+a.pid===sp)-(+b.pid===sp)||n(+a.pid)-n(+b.pid)||+b.cost-+a.cost)[0];return o?+o.pid:0}
function ruMode(on){if(RU.on===on)return;RU.on=on;AM.m=on?RU.m:RU.m0;AM.q=new Map();AM.G=null;RU.bh='';if(on)RU.out=ruSeat0()}
function ruEnter(id){if(!RU.d)return;const on=RU.d.on,c=id||(ruP().find(p=>on.includes(+p.pid))||{}).pid;dSheetClose();RU.nw=0;if(!c){hashGo('amap');return}ruMode(true);try{track('ru_map',{m:{n:ruLit().length}})}catch(e){}hashGo('amap/'+ +c)}
const ruT=id=>((RU.i.get(id)||{}).t||[]).filter(x=>ruPk(x[0])&&x[0]!==id&&!(ruFull()&&x[0]===RU.out&&!ruPk(id)));
const ruC=id=>{const x=RU.i.get(id);return x&&x.c!=null?+x.c:null};
function ruBar(){const e=document.getElementById('ruBar');if(!e)return;const o=ruFull()&&ruPk(RU.out);
 e.innerHTML=o?`<span><b>${esc(dnS(o.name))}</b> 님 자리, 예산 <b>${ruBud()}</b>까지</span><button type="button" class="ds-btn sec sm" data-act="ru-seat">자리 바꾸기</button>`:`<span>빈자리 <b>${5-ruP().length}</b>곳, 예산 <b>${ruBud()}</b>까지</span>`}
function ruMark(){const G=AM.G;if(!G||!RU.on)return;const bud=ruBud();G.n.forEach((o,id)=>{const c=ruC(id),my=!!ruPk(id),el=o.el;el.classList.toggle('my',my);el.classList.toggle('off',!my&&(c==null||c>bud));let b=el.querySelector('.bmp-c');/* 얼굴 옆에는 비용을 적지 않음(12/23 David). 비용은 아래 모시기 버튼에만 */const t=my?'내 팀':'';if(!t){if(b)b.remove();el.setAttribute('aria-label',dnS(o.t.n));return}if(!b){b=document.createElement('i');b.className='bmp-c';b.textContent=t;el.appendChild(b)}el.setAttribute('aria-label',`${dnS(o.t.n)}, 내 팀 배우`)})}
/* 리그 지도는 안내 줄 자리에 예산이 있어, 처음 한 번만 말로 알려 줌 */
function ruHint(){if(!amSel()||localStorage.getItem('dc_amtap'))return;try{localStorage.setItem('dc_amtap','1')}catch(e){}toast(AMHINT)}
function ruBtn(){const e=document.getElementById('ruGo');if(!e)return;const id=amSel()||AM.c,c=ruC(id),n=ruT(id).length,no=t=>`<button type="button" class="ds-btn" id="ruGo" disabled>${t}</button>`;
 const h=ruPk(id)?(RU.d&&RU.d.on.filter(x=>ruPk(x)).length>1?'<button type="button" class="ds-btn sec" id="ruGo" data-act="ru-next">내 팀 다음 배우</button>':'<button type="button" class="ds-btn sec" id="ruGo" data-act="bmp-pick" data-k="c">다른 배우 찾기</button>')
  :!RU.i.has(id)?no('찾는 중'):c==null?no('지금은 모실 수 없어요'):flLocked()?no(flLast()?'이번 라운드 영입 끝':'다음 주에 모실 수 있어요'):c>ruBud()?no(`비용 ${c}, 예산 초과`)
  :`<button type="button" class="ds-btn" id="ruGo" data-act="ru-add" data-id="${id}">비용 ${c}, ${n?`재회 ${n}쌍 `:''}모시기</button>`;
 if(RU.bh===h)return;RU.bh=h;e.outerHTML=h}
/* 아래 칸: 누른 배우는 가운데 배우와 함께한 작품이 먼저(amSay, 12/23 David), 내 팀과 이어지면 그 아래 한 줄. 이어지는 작품이 없다는 말은 하지 않음 */
function ruCard(){const c=document.getElementById('amCd'),H=AM.hot;if(!c||(H&&H.x))return false;const id=H?H.sub.id:AM.c,t=amBy(id)||(H&&H.sub);if(!t)return false;const T=ruT(id).filter(x=>!H||x[0]!==H.ot.id);if(!H&&!T.length)return false;
 const tm=T.slice(0,H?1:2).map((x,i,a)=>`<p class="ru-t">${H?'내 팀 ':''}${ruN(x[0])} 님과 <b class="ru-i">${esc(x[2])}</b>${i===a.length-1&&T.length>a.length?` 외 ${T.length-a.length}쌍`:''}</p>`).join('');
 const [a,b]=H?amSay(H):['',''];
 c.innerHTML=`<div${H&&tm?' class="ru-c3"':''}><strong>${esc(dnS(t.n))}</strong>${H?`<p>${a}</p>${b?`<p class="w">${b}</p>`:''}`:''}${tm}</div>${H&&H.mine?'<button type="button" class="ds-btn sec sm" data-act="bmp-o">자세히</button>':''}`;
 H&&H.mine&&!(AM.G&&AM.G.drag)?c.setAttribute('aria-live','polite'):c.removeAttribute('aria-live');return true}
function ruSeats(){dSheet('어느 자리에 모실까요?',`<div class="ru-s">${ruP().map(p=>{const n=ruLit().filter(l=>l[0]===+p.pid||l[1]===+p.pid).length;return `<button type="button" class="ru-st${+p.pid===RU.out?' on':''}" data-act="ru-out" data-id="${+p.pid}">${flSeatPh(p.name)}<span><b>${esc(dnS(p.name))}</b><small>비용 ${+p.cost}, 모신 뒤 ${fmt(+p.pts||0)}점${n?`, 재회 ${n}쌍`:''}</small></span></button>`}).join('')}<p class="ru-n">고른 배우의 자리를 비우고 새 배우를 모셔요. 지금까지 번 점수는 팀에 남아요</p></div>`)}
async function ruAdd(b){const id=+b.dataset.id,t=amBy(id),o=ruFull()?ruPk(RU.out):null;if(!t||RU.busy)return;
 if(o&&!confirmSoft(b,`${dnS(o.name)} 님 자리를 비우고 ${dnS(t.n)} 님을 모실까요?${+FLG.week>=2&&!FLG.free&&!flWild()?' 이번 주 교체 한 번을 써요':''}`,'한 번 더 누르면 모셔요'))return;
 RU.busy=1;b.disabled=true;try{const n=ruT(id).length;FLG=o?await rpc('fl_swap',{p_out:+o.pid,p_in:id}):await rpc('fl_add',{pid:id});RU.nw=id;toast(`${dnS(t.n)} 님을 모셨어요${n?`. 재회 ${n}쌍이 켜졌어요`:''}`);try{track('fl_add',{m:{via:'amap',n}})}catch(e){}
  if(RU.on&&/^#amap/.test(location.hash)){ruMode(false);hashGo('league')}}
 catch(x){toast(errMsg?errMsg(x):x.message);try{const m=await rpc('fl_me');if(m)FLG=m}catch(e){}if(ruFull()&&!ruPk(RU.out))RU.out=ruSeat0();RU.bh='';ruBar();ruMark();ruBtn()}finally{RU.busy=0}}
/* ---------- 잇기 ---------- */
if(AMFL_ON&&amOn&&ARC_ON){
 const s0=flStarHTML;flStarHTML=function(picks){const h=s0.apply(this,arguments);if(!USER||!FLG||picks!==FLG.picks)return h;ruLoad();const l=ruLines(picks);return l?h.replace('</svg>',()=>`</svg><svg class="ru-sv" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${l}</svg>`):h};
 const h0=flHTML;flHTML=function(){return h0.apply(this,arguments).replace('<p class="fl2-hint">',()=>ruRow()+'<p class="fl2-hint">')};
 const n0=amNet;amNet=function(c,keep){if(!RU.on)return n0.apply(this,arguments);const d=AM.m.get(c),re=!!(keep&&keep.length&&!(d&&d.n.some(n=>n[0]===keep[0])));
  return amGet(AM.m,c,'fl_amap',re?{p_center:c,p_keep:keep}:{p_center:c},re).then(d=>{if(d&&d.n)d.n.forEach(n=>RU.i.set(n[0],{c:d.c[n[0]],t:d.t[n[0]]||[]}));return d})};
 const t0=amNetHTML;amNetHTML=function(e){t0.apply(this,arguments);if(!RU.on)return;const p=e.querySelector('.bmp-hd button'),l=e.querySelector('.arc-tl'),b=e.querySelector('.bmp-bt [data-act="bmp-pick"]');
  if(p)p.outerHTML='<button type="button" class="ds-btn sec sm" data-act="ru-back">내 팀으로</button>';if(l)l.outerHTML='<div class="ru-bar no-xl" id="ruBar"></div>';if(b)b.outerHTML='<button type="button" class="ds-btn" id="ruGo" disabled></button>';RU.bh='';ruBar()};
 const b0=amBegin;amBegin=function(){b0.apply(this,arguments);if(RU.on&&AM.G)AM.G.tour=0};
 const p0=amPlace;amPlace=function(){p0.apply(this,arguments);if(RU.on){ruMark();ruBtn()}};
 const c0=amCard;amCard=function(){if(RU.on&&!AM.to){ruBtn();ruHint();if(ruCard())return}c0.apply(this,arguments)};
 /* 배우나 작품 화면에 다녀오는 동안은 리그 모드 그대로, 다른 화면으로 가면 끝 */
 addEventListener('hashchange',()=>{if(RU.on&&!/^#(amap|a\/|w\/)/.test(location.hash))ruMode(false)});
 addEventListener('dc:auth',()=>{if(!USER){ruMode(false);RU.k='';RU.d=null}});
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act^="ru-"],[data-act="fltie"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
  if(a==='fltie')ruTie(+b.dataset.a,+b.dataset.b);
  else if(a==='ru-list')ruPairs();
  else if(a==='ru-map')ruEnter(+b.dataset.id||0);
  else if(a==='ru-kr'){FLM.reg='kr';flSheet()}
  else if(a==='ru-back'){ruMode(false);hashGo('league')}
  else if(a==='ru-seat')ruSeats();
  else if(a==='ru-out'){RU.out=+b.dataset.id;RU.bh='';dSheetClose();ruBar();ruMark();amCard()}
  else if(a==='ru-next'){const L=RU.d.on.filter(x=>ruPk(x)),i=L.indexOf(AM.c);amMove(L[(i+1)%L.length],'next')}
  else if(a==='ru-add')ruAdd(b)})}
