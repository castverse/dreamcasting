/* ===== 배우 화력 시세판(11/28): 주식 앱처럼 순위 등락, 14일 흐름, 오르내린 이유(광장 신호와 외부 뉴스) =====
   등락 색은 한국 증시 관례대로 오름 빨강, 내림 파랑. 결집 신호는 누가 했는지 밝히지 않고 움직임만 보여 줌 */
const FIRE={list:null,sig:[],f:'all',busy:false,at:0,det:{},open:null,mode:'score',hi:-1};
const FK={rally:['결집','fk-r'],surge:['표 급증','fk-s'],fans:['팬 유입','fk-f'],cand:['새 후보','fk-c'],news:['뉴스','fk-n']};
const fireNm=n=>dispName(n).replace(/\s*\(.*\)$/,'');
const fireUrl=u=>`${SB_URL}/functions/v1/go?p=gnews&k=fire_news&u=${encodeURIComponent(u)}&s=${encodeURIComponent(typeof SID!=='undefined'?SID:'')}&pg=fire`;
function firePct(r){return r.s7?((r.score-r.s7)/r.s7*100):null}
function fireChg(v,suf){if(v==null||isNaN(v)||(!suf&&v===0))return '<span class="fcz">-</span>';const c=v>0?'fcu':v<0?'fcd':'fcz',a=v>0?'▲':v<0?'▼':'';return `<span class="${c}">${a}${Math.abs(v).toFixed(suf==='%'?1:0)}${suf||''}</span>`}
function fireSpark(a,w,h){a=(a||[]).map(Number);if(a.length<2)return '';const mn=Math.min(...a),mx=Math.max(...a),r=mx-mn||1,st=w/(a.length-1);
 const pts=a.map((v,i)=>[i*st,h-2-(v-mn)/r*(h-4)]),d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' '),up=a[a.length-1]>=a[0];
 return `<svg class="fsp ${up?'up':'dn'}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="ar" d="${d} L${w} ${h} L0 ${h}Z"/><path class="ln" d="${d}"/></svg>`}
async function fireNews(pids){try{await fetch(SB_URL+'/functions/v1/firenews',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({pids})})}catch(e){}}
async function fireLoad(force){if(FIRE.busy||(!force&&FIRE.list&&Date.now()-FIRE.at<120000))return;FIRE.busy=true;
 try{const [L,S]=await Promise.all([rpc('fire_board',{lim:40}).catch(()=>[]),rpc('fire_signals',{lim:10}).catch(()=>[])]);FIRE.list=L||[];FIRE.sig=S||[];FIRE.at=Date.now();
  await loadNames(FIRE.list.map(x=>x.name)).catch(()=>{});
  const mv=FIRE.list.slice().sort((a,b)=>Math.abs(b.d1||0)-Math.abs(a.d1||0)||a.rank-b.rank).slice(0,3).map(x=>x.id);fireNews(mv)}
 finally{FIRE.busy=false}if(curView()==='actors')fireRender()}
function fireRow(r){const p=firePct(r),ev=r.ev,k=ev&&FK[ev.kind];
 return `<button class="fr-row" data-act="fireopen" data-id="${r.id}"><span class="fr-rk"><b class="num">${r.rank}</b>${fireChg(r.d1)}</span>${vsFace(r.name)}
 <span class="fr-nm"><b>${esc(fireNm(r.name))}</b><small>${k?`<i class="fk ${k[1]}">${k[0]}</i>${esc(ev.title)}`:`팬 ${fmt(r.fans)}, 표 ${fmt(r.votes)}`}</small></span>
 ${fireSpark(r.spark,64,26)}<span class="fr-v"><b class="num">${fmt(r.score)}</b>${fireChg(p,'%')}</span></button>`}
function fireRender(){const box=$('#fireBox');if(!box)return;if(!FIRE.list){box.innerHTML='<p class="hb-e">시세를 불러오는 중</p>';fireLoad();return}
 const L=FIRE.list,mine=new Set((AC.mine||[]).map(x=>+x.id));
 let rows=L;if(FIRE.f==='up')rows=L.filter(r=>(r.d1||0)>0||(firePct(r)||0)>0).sort((a,b)=>(b.d1||0)-(a.d1||0)||(firePct(b)||0)-(firePct(a)||0));
 else if(FIRE.f==='dn')rows=L.filter(r=>(r.d1||0)<0||(firePct(r)||0)<0).sort((a,b)=>(a.d1||0)-(b.d1||0));else if(FIRE.f==='mine')rows=L.filter(r=>mine.has(+r.id));
 const movers=L.filter(r=>(r.d1||0)!==0).sort((a,b)=>Math.abs(b.d1)-Math.abs(a.d1)).slice(0,3);const mv=movers.length?movers:L.slice().sort((a,b)=>(firePct(b)||0)-(firePct(a)||0)).slice(0,3);
 const sig=FIRE.sig.length?`<div class="fsig" aria-label="광장 신호"><span class="fsig-l">광장 신호</span><div class="fsig-t"><div class="fsig-m">${[...FIRE.sig,...FIRE.sig].map(s=>`<button data-act="fireopen" data-id="${s.id}"><i class="fk ${FK[s.kind][1]}">${FK[s.kind][0]}</i><b>${esc(fireNm(s.name))}</b> ${esc(s.title)}</button>`).join('')}</div></div></div>`:'';
 const now=new Date();
 box.innerHTML=`<div class="fhd"><div><h3>화력 시세</h3><p>팬 수 x 5 + 받은 표. ${now.getMonth()+1}월 ${now.getDate()}일 ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')} 기준</p></div></div>${sig}
 <div class="fmv">${mv.map(r=>{const p=firePct(r),ev=r.ev;return `<button class="fmv-c ${(r.d1||0)<0?'dn':'up'}" data-act="fireopen" data-id="${r.id}">${vsFace(r.name)}<span class="fmv-t"><b>${esc(fireNm(r.name))}</b><em>${r.d1?`${r.d1>0?'▲':'▼'} ${Math.abs(r.d1)}계단`:p!=null?`${p>0?'▲':'▼'} ${Math.abs(p).toFixed(0)}% (7일)`:''}</em></span><small>${ev?esc(ev.title):`${r.rank}위, 화력 ${fmt(r.score)}`}</small></button>`}).join('')}</div>
 <div class="ftabs" role="tablist">${[['all','전체'],['up','급등'],['dn','급락'],['mine','내 팬']].map(([k,l])=>`<button role="tab" aria-selected="${FIRE.f===k}" class="${FIRE.f===k?'on':''}" data-act="firef" data-f="${k}">${l}</button>`).join('')}</div>
 <div class="fcols"><span>순위</span><span>배우</span><span>14일</span><span>화력, 7일</span></div>
 <div class="flist">${rows.map(fireRow).join('')||`<p class="hb-e">${FIRE.f==='mine'?'팬 채널에 들어간 배우가 여기에 모여요':'해당하는 배우가 없어요'}</p>`}</div>`}
/* 배우 상세: 30일 흐름(점수/순위), 이유 표시점, 날짜를 짚으면 그날 소식이 강조됨 */
async function fireOpen(id){id=+id;FIRE.open=id;FIRE.hi=-1;let s=$('#fireSheet');if(!s){s=document.createElement('div');s.id='fireSheet';s.className='fsh';document.body.appendChild(s)}
 s.innerHTML='<div class="fsh-bg" data-act="fireclose"></div><div class="fsh-in" role="dialog" aria-modal="true"><p class="hb-e">불러오는 중</p></div>';s.classList.add('on');document.body.style.overflow='hidden';
 const go=async()=>{try{FIRE.det[id]=await rpc('fire_detail',{pid:id})}catch(e){FIRE.det[id]={series:[],events:[]}}if(FIRE.open===id)fireSheet()};
 await Promise.all([go(),acLoop([{id}])]);track&&track('fire_open',{m:{pid:id}});
 const d=FIRE.det[id];if(!d.news_at||Date.now()-new Date(d.news_at)>12*36e5){await fireNews([id]);await go()}}
function fireClose(){const s=$('#fireSheet');if(s)s.classList.remove('on');document.body.style.overflow='';FIRE.open=null}
function fireChart(S,ev,mode){const W=340,H=170,P=[28,12,14,22];if(S.length<2)return '<p class="hb-e fch-e">기록이 이틀 이상 쌓이면 흐름이 보여요</p>';
 const val=x=>mode==='rank'?+x[2]:+x[1],vs=S.map(val),mn=Math.min(...vs),mx=Math.max(...vs),rg=mx-mn||1,iw=W-P[0]-P[1],ih=H-P[2]-P[3];
 const X=i=>P[0]+i/(S.length-1)*iw,Y=v=>mode==='rank'?P[2]+(v-mn)/rg*ih:P[2]+ih-(v-mn)/rg*ih;
 const d=S.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(val(x)).toFixed(1)).join(' '),days=new Map();ev.forEach(e=>{const k=e.day;if(!days.has(k))days.set(k,[]);days.get(k).push(e)});
 const mk=S.map((x,i)=>{const es=days.get(x[0]);if(!es)return '';const k=es.find(e=>e.kind==='rally')?'fk-r':es.find(e=>e.kind==='surge')?'fk-s':es.find(e=>e.kind==='news')?'fk-n':es.find(e=>e.kind==='fans')?'fk-f':'fk-c';return `<circle class="mk ${k}" cx="${X(i).toFixed(1)}" cy="${Y(val(x)).toFixed(1)}" r="4.5"/>`}).join('');
 const md=x=>{const [,m,dd]=String(x).split('-');return `${+m}/${+dd}`},top=mode==='rank'?`${mn}위`:fmt(mx),bot=mode==='rank'?`${mx}위`:fmt(mn);
 const up=mode==='rank'?vs[vs.length-1]<=vs[0]:vs[vs.length-1]>=vs[0];
 return `<svg class="fch ${up?'up':'dn'}" viewBox="0 0 ${W} ${H}" data-n="${S.length}" data-x0="${P[0]}" data-iw="${iw}"><defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g0"/><stop offset="1" class="g1"/></linearGradient></defs>
 <line class="gl" x1="${P[0]}" x2="${W-P[1]}" y1="${P[2]}" y2="${P[2]}"/><line class="gl" x1="${P[0]}" x2="${W-P[1]}" y1="${P[2]+ih}" y2="${P[2]+ih}"/>
 <text class="ax" x="${P[0]-4}" y="${P[2]+4}" text-anchor="end">${top}</text><text class="ax" x="${P[0]-4}" y="${P[2]+ih+4}" text-anchor="end">${bot}</text>
 <text class="ax" x="${P[0]}" y="${H-4}">${md(S[0][0])}</text><text class="ax" x="${W-P[1]}" y="${H-4}" text-anchor="end">${md(S[S.length-1][0])}</text>
 ${mode==='rank'?'':`<path class="ar" d="${d} L${X(S.length-1)} ${P[2]+ih} L${P[0]} ${P[2]+ih}Z"/>`}<path class="ln" d="${d}"/>${mk}
 <line class="cur" id="fchCur" x1="0" x2="0" y1="${P[2]}" y2="${P[2]+ih}" style="display:none"/><rect class="hit" x="${P[0]}" y="0" width="${iw}" height="${H}"/></svg>`}
function fireSheet(){const s=$('#fireSheet'),id=FIRE.open;if(!s||!id)return;const r=(FIRE.list||[]).find(x=>+x.id===id)||{id,name:'',rank:'-',score:0},d=FIRE.det[id]||{series:[],events:[]};
 const S=d.series||[],E=d.events||[],p=firePct(r),L=AC.loop[id],h=`#a/${encodeURIComponent(r.name)}~${id}`,hi=FIRE.hi>=0&&S[FIRE.hi]?S[FIRE.hi]:null;
 const by=new Map();E.forEach(e=>{if(!by.has(e.day))by.set(e.day,[]);by.get(e.day).push(e)});
 const dl=x=>{const [,m,dd]=String(x).split('-');return `${+m}월 ${+dd}일`};
 const tl=[...by.entries()].map(([day,es])=>`<li class="${hi&&hi[0]===day?'hi':''}" data-day="${day}"><b class="fd-d">${dl(day)}</b><ul>${es.map(e=>{const k=FK[e.kind]||FK.cand;
  const body=e.kind==='news'&&e.url?`<a href="${fireUrl(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a><small>${esc(e.src||'')}</small>`:e.kind==='cand'&&e.detail&&e.detail.tid?`<a href="#${esc(e.detail.tid)}" data-act="fireclose">${esc(e.title)}</a>`:`<span>${esc(e.title)}</span>`;
  return `<li class="fe${e.kind==='rally'?' fe-r':''}"><i class="fk ${k[1]}">${k[0]}</i><div>${body}${e.kind==='rally'?'<em>경쟁 배우 팬이라면 지금이 맞불 놓을 때예요</em>':''}</div></li>`}).join('')}</ul></li>`).join('');
 s.querySelector('.fsh-in').innerHTML=`<button class="fsh-x" data-act="fireclose" aria-label="닫기">×</button>
 <div class="fsh-hd">${vsFace(r.name)}<div><small>화력 ${r.rank}위 ${r.d1?fireChg(r.d1)+' 어제보다':''}</small><h3>${esc(fireNm(r.name))}</h3></div><div class="fsh-v"><b class="num">${fmt(r.score)}</b>${fireChg(p,'%')}<small>7일</small></div></div>
 <div class="fsh-tg" role="tablist">${[['score','화력'],['rank','순위']].map(([k,l])=>`<button class="${FIRE.mode===k?'on':''}" data-act="firemode" data-m="${k}">${l}</button>`).join('')}<span class="fsh-tip">${hi?`${dl(hi[0])}, 화력 ${fmt(hi[1])}, ${hi[2]}위`:'그래프를 짚으면 그날 소식을 보여 줘요'}</span></div>
 ${fireChart(S,E,FIRE.mode)}
 <div class="fsh-lg"><span><i class="fk fk-r">결집</i>초대 회원 표 몰림</span><span><i class="fk fk-s">표 급증</i></span><span><i class="fk fk-n">뉴스</i></span><span><i class="fk fk-f">팬 유입</i></span></div>
 <div class="fsh-act"><a class="b" href="${h}" data-act="fireclose">팬 페이지</a>${L?`<a class="b" href="${h}" data-act="acjump" data-to="races">투표할 배역 ${L.vote}</a><a class="b buy" href="${h}" data-act="acjump" data-to="dream">추천할 배역 ${L.rec}</a>`:''}</div>
 <h4 class="fsh-h">오르내린 이유</h4><ol class="fsh-tl">${tl||'<li class="hb-e">최근 30일 소식이 아직 없어요</li>'}</ol>
 <p class="fsh-note">결집 신호는 한 회원이 초대한 새 회원들이 같은 날 같은 배우에게 표를 모은 경우예요. 누가 했는지는 공개하지 않아요. 뉴스는 Google 뉴스 검색 결과이고 내용은 각 언론사 책임이에요.</p>`;
 const sv=s.querySelector('.fch');if(sv){const pick=ev=>{const b=sv.getBoundingClientRect(),n=+sv.dataset.n,x0=+sv.dataset.x0,iw=+sv.dataset.iw,x=(ev.clientX-b.left)/b.width*340,i=Math.max(0,Math.min(n-1,Math.round((x-x0)/iw*(n-1))));if(i!==FIRE.hi){FIRE.hi=i;fireSheet()}};
  sv.addEventListener('pointerdown',ev=>{pick(ev);sv.setPointerCapture&&sv.setPointerCapture(ev.pointerId)});sv.addEventListener('pointermove',ev=>{if(ev.buttons||ev.pointerType==='mouse')pick(ev)});
  if(FIRE.hi>=0){const c=sv.querySelector('#fchCur'),n=+sv.dataset.n,x=+sv.dataset.x0+FIRE.hi/(n-1)*(+sv.dataset.iw);c.setAttribute('x1',x);c.setAttribute('x2',x);c.style.display='';const li=s.querySelector('.fsh-tl>li.hi');if(li)li.scrollIntoView({block:'nearest',behavior:'smooth'})}}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="fireopen"],[data-act="fireclose"],[data-act="firef"],[data-act="firemode"]');if(!b)return;const a=b.dataset.act;
 if(a==='fireopen'){e.preventDefault();fireOpen(b.dataset.id);return}
 if(a==='fireclose'){if(b.tagName!=='A')e.preventDefault();fireClose();return}
 if(a==='firef'){FIRE.f=b.dataset.f;track&&track('fire_filter',{m:{f:FIRE.f}});fireRender();return}
 if(a==='firemode'){FIRE.mode=b.dataset.m;fireSheet()}});
document.addEventListener('click',e=>{if(e.target.closest('#fireSheet [data-act="acjump"]'))fireClose()},true);
addEventListener('hashchange',()=>{if(FIRE.open)fireClose()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&FIRE.open)fireClose()});
/* 배우 탭: 화력 순위 격자 대신 시세판 */
(function(){const f=acRender;acRender=function(){f();const box=$('#acHub');if(!box)return;const secs=[...box.querySelectorAll('.ac-sec')],last=secs.find(x=>/배우 화력 순위/.test(x.querySelector('h3')&&x.querySelector('h3').textContent));
 const fb=document.createElement('section');fb.className='ac-sec fire';fb.id='fireBox';if(last)last.replaceWith(fb);else box.appendChild(fb);fireRender()}})();
