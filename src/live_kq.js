/* ===== 12/14 David: 같은 질문 다시 묻기(k-질문, 일관성 검사) =====
   로그인한 유저가 덱에서 고른 배역을 몇 장 뒤에 후보 순서를 바꿔 한 번 더 물음(세션 6번째 표 뒤, 그다음 8표마다 한 번).
   다시 고른 답은 표를 바꾸지 않고 서버 vote_recheck에만(recheck_log). 같은 답 비율은 mart.user_reliability로 데이터 신뢰도 판정에 씀.
   다시 묻는 카드(r._re)에는 AI 추천, 득표, 캐스티 픽을 보이지 않음(앞의 답이나 추천에 끌리지 않게). 화면 문구로 "다시 묻는다"고 알리지 않음 */
const KQ={first:6,every:8,gap:4,ret:null,at:0};
function kqLog(){try{return JSON.parse(sessionStorage.getItem('dc_kq')||'{"n":0,"L":[],"done":[]}')}catch(e){return {n:0,L:[],done:[]}}}
function kqSave(s){try{sessionStorage.setItem('dc_kq',JSON.stringify(s))}catch(e){}}
function kqNote(t,r,cid){try{if(!USER||!r||r._re)return;const s=kqLog();s.n++;const pos=hcCands(r).findIndex(c=>+c.id===+cid);s.L.push({tid:t.id,rid:r.id,cid,pos,at:Date.now(),n:s.n});if(s.L.length>40)s.L=s.L.slice(-40);kqSave(s)}catch(e){}}
function kqDue(){const s=kqLog();if(s.n<KQ.first)return null;if((s.n-KQ.first)%KQ.every!==0||s.last===s.n)return null;
 const pool=s.L.filter(x=>s.n-x.n>=KQ.gap&&!s.done.includes(x.rid));for(let i=pool.length-1;i>=0;i--){const x=pool[i],di=DECK.findIndex(d=>d.id===x.tid);if(di<0)continue;const r=(DECK[di].roles||[]).find(y=>+y.id===+x.rid);if(r&&(r.cands||[]).filter(c=>!c.keep).length>=3)return {x,di,r}}
 return null}
function kqStart(){try{if(!USER||KQ.ret||typeof DNP!=='undefined'&&DNP.phase)return false;const d=kqDue();if(!d)return false;const s=kqLog();s.last=s.n;s.done.push(d.x.rid);kqSave(s);
  const t=DECK[d.di],clone=Object.assign({},d.r,{mine:null,_re:true,_first:d.x,cands:(d.r.cands||[]).map(c=>Object.assign({},c,{votes:undefined}))});
  KQ.ret={DI,DR,tid:t.id};t.roles.push(clone);DI=d.di;DR=t.roles.length-1;KQ.at=Date.now();track('kq_show',{t:t.id,r:d.r.id});return true}catch(e){return false}}
function kqEnd(){const R=KQ.ret;if(!R)return;const t=DECK.find(d=>d.id===R.tid);if(t)t.roles=t.roles.filter(r=>!r._re);DI=R.DI;DR=R.DR;KQ.ret=null}
async function kqAnswer(r,cid){const f=r._first||{},pos=hcCands(r).findIndex(c=>+c.id===+cid);
 try{const d=await rpc('recheck_log',{p_rid:+r.id,p_cid:+cid,p_pos:pos,p_first_pos:f.pos!=null?f.pos:null,p_gap:f.at?Math.round((Date.now()-f.at)/1000):null});track('kq_done',{r:r.id,m:{same:!!(d&&d.same)}})}catch(e){}
 const card=$('#dkCard')||document.querySelector('#hcArc .card.on');if(card){card.classList.add('fly-r');await new Promise(o=>setTimeout(o,220))}
 kqEnd();renderDeck()}
/* 표를 낸 뒤 다음 카드로 넘어가는 순간에 다시 묻기 카드를 끼움 */
(function(){if(typeof nextRole!=='function'||typeof deckPick!=='function')return;
 const nr=nextRole;nextRole=function(){const r=curRole();if(r&&r._re){kqEnd();return renderDeck()}nr.apply(this,arguments);if(kqStart())renderDeck()};
 const dp=deckPick;deckPick=async function(rid,cid){const t=curTopic(),r=curRole();if(r&&r._re&&+r.id===+rid){track('cand_tap',{t:t&&t.id,r:rid,c:cid,m:{re:1}});return kqAnswer(r,cid)}
  const before=r&&r.mine;const out=await dp.apply(this,arguments);try{if(r&&!before&&r.mine&&+r.mine===+cid)kqNote(t,r,cid)}catch(e){}return out}})();
