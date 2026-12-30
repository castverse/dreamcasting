/* @load 20261230-0800 배역 투표의 "내 AI의 추천 보기"(시안 65번, 12/30 David "준비만 해둬"). 데스크탑 맞대결 화면(live_s8a.js)에만.
   모두에게 꺼 둠. 켜기 MYAI_ON=true. 한 기기만 보기: ?myai=1(진짜 연결), 끄기 ?myai=0. 모양만 보기: ?myai=demo(서버를 부르지 않는 보기용 글, 그 탭에서만)
   - 직접 연결한 바깥 AI(Claude 등)의 추천만. 우리 짝꿍(house) 추천은 쓰지 않음. 연결하지 않았거나 이 배역 추천이 없으면 지금 화면 그대로
   - 누를 때만 보임. 보기 전에 ai_seen_mark로 기록해(실패하면 열지 않음) 그 뒤의 표가 "AI 추천을 보고 고른 표"로 나뉨
   - 확정은 늘 사람이 사진을 눌러서. 첫 여섯 표와 같은 질문 다시 묻기에는 나오지 않음. 규칙 docs/rules/2026-12-30-my-ai-pick.md */
var MYAI_ON=false;
const MYA={r:{},at:{},open:{},no:{},ids:null,idAt:0,uid:'',busy:0,wait:0,demo:/[?&]myai=demo\b/.test(location.search),
 on:(()=>{try{const q=/[?&]myai=([01])\b/.exec(location.search);if(q)localStorage.setItem('dc_myai',q[1]);const v=localStorage.getItem('dc_myai');return v==='1'||MYAI_ON&&v!=='0'}catch(e){return MYAI_ON}})()};
/* 지금 배역에 보여 줄 추천. 없으면 null */
function myaPick(r,cs){if(!r||r._re||opLocked()||MYA.no[r.id])return null;
 if(MYA.demo){const c=cs.filter(x=>!x.keep&&!x.pool&&hcImg(x.name))[1];return c?{cid:+c.id,why:'보기용 예시예요. 연결하면 내 AI가 적은 추천 이유가 이 자리에 두세 줄로 나와요.'}:null}
 if(!MYA.on||!USER)return null;if(MYA.uid!==USER.id){MYA.uid=USER.id;MYA.r={};MYA.at={};MYA.open={};MYA.no={};MYA.ids=null;MYA.idAt=0}
 myaLoad(r);const h=MYA.r[r.id];return h&&cs.some(c=>+c.id===+h.cid&&!c.pool)?h:null}
async function myaLoad(r){const now=Date.now();if(MYA.busy||now-(MYA.at[r.id]||0)<12e4)return;MYA.busy=1;const u=MYA.uid,t=curTopic(),L=[...new Set([r.id,...((t&&t.roles)||[]).filter(x=>!rolePicked(x)).map(x=>x.id)])];L.forEach(i=>MYA.at[i]=now);
 try{if(!MYA.ids||now-MYA.idAt>3e5){const A=await rpc('my_agents',{})||[];if(u!==MYA.uid)return;MYA.ids=A.filter(a=>a.provider!=='house'&&a.connected&&!a.paused).map(a=>+a.id);MYA.idAt=now}
  let H=[];/* rpc()는 짝꿍 추천을 끄면서 my_ai_hints를 막으므로(live_nocasti.js) 바로 부름 */
  if(MYA.ids.length){const q=await sb.rpc('my_ai_hints',{rids:L,mids:[]});if(q.error)throw q.error;H=(q.data&&q.data.roles)||[]}
  if(u!==MYA.uid)return;L.forEach(i=>{const h=H.find(x=>+x.rid===+i&&MYA.ids.includes(+x.aid));MYA.r[i]=h?{cid:+h.cid,aid:+h.aid,why:String(h.why||'').trim()}:null});dtPaint()}catch(e){}finally{MYA.busy=0}}
/* 펼친 상태: 추천한 후보가 첫 자리에 있을 때만(다른 배역에 갔다 오면 다시 접힘) */
const myaIs=(r,h)=>!!(h&&MYA.open[r.id]&&LD4.pin===h.cid&&!LD4.pg);
/* live_s8a.js가 주황 띠 오른쪽을 그릴 때 부름 */
const myaBtn=()=>'<button type="button" class="s8-b k mya-b" data-dt="myai" aria-expanded="false"><span>내 AI의 추천 보기</span></button>';
const myaWhy=h=>`<div class="mya-w" role="status" tabindex="0"><p>${esc(h.why||'이 배역에 가장 어울린다고 봤어요. 이유는 적지 않았어요.')}</p></div><div class="s8-lk"><button type="button" class="s8-l" data-dt="myai" aria-expanded="true">추천 접기</button><button type="button" class="s8-l" data-dt="myaino">이 배역은 됐어요</button></div>`;
async function myaShow(r){const h=myaPick(r,hcCands(r));if(!h)return;if(myaIs(r,h)){delete MYA.open[r.id];dtPaint();return}if(MYA.wait)return;
 if(!MYA.demo){MYA.wait=1;let bad=false;try{const q=await sb.rpc('ai_seen_mark',{p_rid:r.id});bad=!!q.error}catch(e){bad=true}MYA.wait=0;if(bad){toast('지금은 추천을 열 수 없어요. 잠시 뒤 다시 눌러 주세요');return}if(curRole()!==r||rolePicked(r))return;try{track('myai_open',{r:r.id})}catch(e){}}
 MYA.open[r.id]=1;LD4.pin=h.cid;LD4.pg=0;S8A1.hot=0;dtPaint()}
async function myaNo(r){const h=myaPick(r,hcCands(r));if(!h||MYA.wait)return;
 if(!MYA.demo){MYA.wait=1;try{await rpc('agent_decide_aid',{p_aid:h.aid,p_kind:'pick',p_ref:r.id,p_decision:'rejected',p_reason:null})}catch(e){toast(errMsg(e));return}finally{MYA.wait=0}try{track('myai_no',{r:r.id})}catch(e){}}
 MYA.no[r.id]=1;delete MYA.open[r.id];dtPaint();toast('이 배역은 추천을 접어 둘게요')}
if(MYA.on||MYA.demo){document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#dt [data-dt="myai"],#dt [data-dt="myaino"]');if(!b)return;const r=curRole();if(r)(b.dataset.dt==='myai'?myaShow:myaNo)(r)});
 /* AI 앱에서 추천을 받고 돌아오면 바로 보이게 */document.addEventListener('visibilitychange',()=>{if(!document.hidden){MYA.at={};MYA.idAt=0;if(DT.on)dtPaint()}})}
