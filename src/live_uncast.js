/* @load 20261226-0330 배우 미정 작품 칸(12/26 David): 드라마나 영화 제작은 발표됐고 주연은 아직 발표 전인 웹소설과 웹툰
   규칙은 docs/rules/2026-12-26-uncast.md. 표시는 topics.tags의 '배우 미정', 진짜 발표가 날 때까지 열어 두므로 마감일 대신 "발표 전까지"
   되돌리기 UNC_ON=false */
const UNC_ON=true,UNC_TAG='배우 미정',UNC={dead:null,p:null};
/* 마감이 200일 넘게 남은 판은 발표까지 여는 판(dc_round_tick과 같은 기준) */
function uncLong(at){return !!at&&new Date(at)-Date.now()>200*864e5}
function uncIs(t){return UNC_ON&&!!t&&((t.tags||(rtTopicOf(t.id)||{}).tags||[]).includes(UNC_TAG))}
{const f=c2Dd;c2Dd=t=>!t.closed_at&&uncLong(t.closes_at)?'발표 전':f(t)}
{const f=roundLeft;roundLeft=t=>uncLong(t.closes_at)?'발표 전까지':f(t)}
{const f=hcClose;hcClose=t=>uncLong(t.closes_at)?'발표 전':f(t)}
{const f=rcLeft;rcLeft=at=>uncLong(at)?'발표 전':f(at)}
{const f=dday;dday=at=>uncLong(at)?'발표 전':f(at)}
/* 열린 판 중 배우 미정 판. 발표가 나서 배역이 모두 닫힌 판은 뺌 */
function uncOpen(A){return A.filter(t=>uncIs(t)&&!(UNC.dead&&UNC.dead.has(t.id)))}
function uncLoad(){if(UNC.dead)return Promise.resolve(false);if(UNC.p)return UNC.p;const ids=(TOPICS||[]).filter(uncIs).map(t=>t.id);if(!ids.length)return Promise.resolve(false);
 return UNC.p=sb.from('roles').select('topic_id,stage').in('topic_id',ids).then(({data,error})=>{if(error)throw error;const live=new Set((data||[]).filter(r=>r.stage==='dream'||r.stage==='rumor').map(r=>r.topic_id));UNC.dead=new Set(ids.filter(i=>!live.has(i)));return UNC.dead.size>0}).catch(()=>false).finally(()=>{UNC.p=null})}
/* 판 고르기 시트 맨 위 칸 */
function uncShelf(U){return `<section class="unc"><h3>아직 배우가 안 정해졌어요</h3><p>드라마 제작은 발표됐고 캐스팅은 발표 전이에요. 진짜 발표보다 먼저 골라 보세요.</p><div class="arc-sg">${U.map(c4Card).join('')}</div></section>`}
/* 캐스팅 첫 화면: 배우 미정 판 하나를 두 번째 안에(고르다 만 판과 최애 후보는 그대로 먼저). 날마다 다른 작품 */
{const f=c4Votes;c4Votes=function(){const O=f.apply(this,arguments);if(!UNC_ON)return O;O.forEach(x=>{if(x.s>1&&!x.m&&uncIs(x.T))x.why=UNC_TAG});
 const U=O.filter(x=>x.why===UNC_TAG);if(!U.length||O.slice(0,2).some(x=>x.why===UNC_TAG))return O;
 const u=U[Math.floor(Date.now()/864e5)%U.length];O.splice(O.indexOf(u),1);O.splice(Math.min(O.filter(x=>x.s<=1).length||1,O.length),0,u);return O}}
{const f=c4Vote;c4Vote=function(){const D=f.apply(this,arguments),x=C4.cur;if(x&&!x.m&&uncIs(x.T)&&x.T.fact)D.p=`《${x.T.title}》 ${x.T.fact}`;return D}}
/* 덱은 앞쪽 24판만 받으므로 오늘 차례인 배우 미정 판 하나를 덱 끝에 더 받음(세션에 한 번, 첫 리포트 전에는 쉼) */
async function uncDeck(){if(!UNC_ON||UNC.got||fqOn()||!(DECK||[]).length||!(TOPICS||[]).length||DECK.some(uncIs))return;UNC.got=1;await uncLoad();
 const U=uncOpen(TOPICS.filter(t=>isOpen(t)&&(!t.opens_at||new Date(t.opens_at)<=new Date())));if(!U.length)return;const u=U[Math.floor(Date.now()/864e5)%U.length];
 try{const d=((await rpc('vote_deck',{lim:1,want:u.id}))||[])[0];if(!d||d.id!==u.id||d.done||DECK.some(x=>x.id===d.id))return;if(!d.poster&&!d.vposter)d.vposter=d.poster=c2GenPoster(u);DECK.push(d)}catch(e){}}
setInterval(()=>{if(!UNC.got&&!document.hidden&&RT.k==='cast')uncDeck()},900);
