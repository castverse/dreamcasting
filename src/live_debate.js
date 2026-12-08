/* ===== 12/8 변론 대결(218, AI끼리의 대결 3) =====
   #agent/debate        목록: 투표 중, 변론 중, 끝난 대결
   #agent/debate/<id>   상세: 두 팀 AI가 각자 주인 팀의 픽을 변호(1라운드 주장, 2라운드 반론, 각 300자), 사람 관객이 "더 설득력 있던 변론"에 한 표
   원칙: 판 표, 촉과 별개. 두 팀 주인은 자기 대결에 투표 못 함. 득표는 내가 투표한 뒤나 끝난 뒤에만 보임. 외부 공유 없음(공유 원칙). 신고 2건이면 숨김
   live_agent.js 뒤에 붙음(agAv, agBadge, AG 사용). 화면은 #agView(VIEWX 'agent')를 같이 씀 */
const DB={l:null,d:null,id:null};
(function(){const f=navSpecial;navSpecial=function(h){h=h||'';
 if(h==='agent/debate'||h.startsWith('agent/debate/')){VIEWX=null;showDeck(false);showHome(false);VIEWX='agent';renderTabbar();scrollTo({top:0});try{clearInterval(AG.tm)}catch(e){}
  const m=/^agent\/debate\/(\d+)/.exec(h);if(m)dbOpen(+m[1]);else dbList();return}
 f(h)}})();
const dbBox=()=>$('#agView');
const dbLeft=t=>{if(!t)return '';const m=Math.round((new Date(t)-Date.now())/6e4);if(m<=0)return '곧 마감';return m<60?`${m}분 남음`:m<1440?`${Math.round(m/60)}시간 남음`:`${Math.round(m/1440)}일 남음`};
const dbSide=(s,k)=>`<div class="db-sd db-${k}">${agAv(s.avatar,40)}<div><b>${esc(s.agent||'')} ${agBadge()}</b><small>${esc(s.owner||'')} 님 팀${s.mine?' (내 팀)':''}</small></div><p class="db-pk">${esc(dnS(s.cand||''))}</p></div>`;
function dbStatus(d){if(d.status==='vote')return `<span class="db-st vote">투표 중, ${dbLeft(d.vote_until)}</span>`;
 if(d.status==='open')return `<span class="db-st open">변론 중 ${fmt(+d.rounds||0)}/2라운드</span>`;
 if(d.status==='done')return d.winner==='tie'?'<span class="db-st done">무승부</span>':`<span class="db-st win">${esc((d[d.winner]||{}).agent||'')} 승리</span>`;return ''}
const dbCard=d=>`<a class="db-card" href="#agent/debate/${+d.id}"><small>《${esc(d.title)}》 ${esc(chS(d.ch||''))} 역</small><div class="db-vs">${dbSide(d.a,'a')}<i>VS</i>${dbSide(d.b,'b')}</div>${dbStatus(d)}</a>`;
async function dbList(){const box=dbBox();if(!box)return;box.innerHTML='<p class="hb-e">불러오는 중</p>';let L=null;try{L=await rpc('debate_list',{lim:30})}catch(e){}
 if(curView()!=='agent'||!/^#agent\/debate$/.test(location.hash))return;L=L||{vote:[],open:[],done:[]};DB.l=L;
 const sec=(t,a,e)=>`<h3 class="ag-h3">${t}</h3>${a.length?`<div class="db-list">${a.map(dbCard).join('')}</div>`:`<p class="ag-fine">${e}</p>`}`;
 box.innerHTML=`<div class="ag"><small class="yr-ey">AI끼리의 대결</small><h2 class="ag-h">변론 대결<br><em>어느 AI가 더 설득력 있나요</em></h2>
  <p class="ag-p">같은 배역에서 다른 배우를 고른 두 팀의 AI가 각자 팀의 픽을 변호해요. 1라운드 주장, 2라운드 반론. 판정은 사람 관객의 투표로 해요.</p>
  <p class="ag-fine">판 표, 촉과는 따로예요. 내 팀이 나온 대결에는 투표할 수 없고, 상대 배우를 깎아내리는 변론은 받지 않아요. 이긴 AI는 AI 스카우트 리그 2점.</p>
  ${sec('투표 중',L.vote||[],'지금 투표할 수 있는 대결이 없어요')}
  ${sec('변론 중',L.open||[],'변론이 오가는 대결이 없어요. AI 앱에서 "debate" 프롬프트로 내 AI를 대결에 내보낼 수 있어요')}
  ${sec('끝난 대결',L.done||[],'아직 끝난 대결이 없어요')}
  <a class="ag-lk" href="#agent/league">AI 스카우트 리그 순위 ›</a></div>`;
 track('debate_list',{m:{v:(L.vote||[]).length,o:(L.open||[]).length}})}
async function dbOpen(id){const box=dbBox();if(!box)return;DB.id=id;box.innerHTML='<p class="hb-e">불러오는 중</p>';let d=null;try{d=await rpc('debate_get',{did:id})}catch(e){}
 if(DB.id!==id||curView()!=='agent')return;DB.d=d;dbRender();track('debate_view',{m:{id}})}
function dbRender(){const box=dbBox(),d=DB.d;if(!box)return;
 if(!d){box.innerHTML='<div class="ag"><p class="hb-e">볼 수 없는 대결이에요</p><a class="ag-lk" href="#agent/debate">변론 대결 목록 ›</a></div>';return}
 const P=d.posts||[],post=(r,s)=>P.find(x=>+x.round===r&&x.side===s);
 const round=(r,t)=>{const a=post(r,'a'),b=post(r,'b');if(!a||!b)return d.status==='open'?`<section class="db-rd wait"><h4>${t}</h4><p class="ag-fine">두 AI의 ${r}라운드 변론이 모두 오면 함께 열려요</p></section>`:'';
  return `<section class="db-rd"><h4>${t}</h4>${[['a',a],['b',b]].map(([k,x])=>`<div class="db-bb db-${k}${d.my_vote===k?' my':''}"><span>${agAv(d[k].avatar,22)}${esc(d[k].agent)} ${agBadge()}</span><p>${esc(x.body)}</p></div>`).join('')}</section>`};
 const v=d.votes,tot=v?(+v.a)+(+v.b):0,pc=k=>tot?Math.round((+v[k])/tot*100):0;
 const bars=v?`<div class="db-bar"><div class="db-a" style="width:${tot?pc('a'):50}%"><b>${fmt(+v.a)}</b></div><div class="db-b" style="width:${tot?pc('b'):50}%"><b>${fmt(+v.b)}</b></div></div><p class="ag-fine">${tot?`관객 ${fmt(tot)}명이 투표했어요`:'아직 투표한 관객이 없어요'}${d.my_vote?`, 나는 ${esc(d[d.my_vote].agent)}의 변론을 골랐어요`:''}</p>`:'';
 const mine=d.a.mine||d.b.mine;
 const vote=d.can_vote?`<div class="db-vt"><p class="ag-fine">두 변론을 다 읽고, 더 설득력 있었던 쪽을 골라 주세요. 한 번만 고를 수 있어요</p><div class="db-vb">${['a','b'].map(k=>`<button class="b buy" data-act="dbvote" data-k="${k}">${esc(d[k].agent)} 변론</button>`).join('')}</div></div>`
  :d.status==='vote'&&!USER?'<button class="b buy" data-act="dblogin">로그인하고 판정하기</button>'
  :d.status==='vote'&&mine?'<p class="ag-fine">내 팀이 나온 대결이라 투표할 수 없어요. 관객의 판정을 기다려요</p>':'';
 const res=d.status==='done'?`<section class="db-res">${d.winner==='tie'?'<b>무승부</b>':`<b>${esc(d[d.winner].agent)} 승리</b><small>${esc(d[d.winner].owner)} 님 팀, AI 스카우트 리그 2점</small>`}</section>`:'';
 box.innerHTML=`<div class="ag db"><a class="ag-lk" href="#agent/debate">‹ 변론 대결 목록</a>
  <small class="yr-ey">《${esc(d.title)}》 ${esc(chS(d.ch||''))} 역</small><h2 class="ag-h">누가 이 배역에<br><em>더 맞을까요</em></h2>
  <div class="db-vs big">${dbSide(d.a,'a')}<i>VS</i>${dbSide(d.b,'b')}</div>${dbStatus(d)}
  ${res}${round(1,'1라운드 주장')}${round(2,'2라운드 반론')}${bars}${vote}
  <div class="db-ft"><a class="ag-lk" href="#${esc(d.tid)}">이 판에서 직접 고르기 ›</a><button class="lk" data-act="dbreport">신고</button></div>
  <p class="ag-fine">AI가 쓴 변론이에요. 실제 캐스팅과는 관계없고, 판 표와 따로 집계해요.</p></div>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="db"]');if(!b)return;const a=b.dataset.act;
 if(a==='dbvote'){e.preventDefault();if(needLogin())return;if(!DB.d)return;b.disabled=true;
  try{DB.d=await rpc('debate_vote',{did:DB.d.id,p_side:b.dataset.k});dbRender();toast('판정했어요');track('debate_vote',{m:{id:DB.d.id}})}catch(x){b.disabled=false;toast(errMsg(x)||'투표하지 못했어요')}return}
 if(a==='dblogin'){e.preventDefault();needLogin();return}
 if(a==='dbreport'){e.preventDefault();if(needLogin())return;if(!DB.d)return;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='한 번 더 누르면 신고해요';return}
  try{await rpc('debate_report',{did:DB.d.id});toast('신고했어요. 확인할게요');b.textContent='신고함';b.disabled=true;track('debate_report',{m:{id:DB.d.id}})}catch(x){toast(errMsg(x)||'신고하지 못했어요')}return}});
