/* @load 20261222-1900 새로 열린 투표 안내(12/22 David: "N번째 캐스팅" 횟수 대신)
   판이 다시 열리면 이전 표는 보관소(votes_archive)로 가고 0표부터 시작함. 지난번에 이 판에 표를 냈고
   이번에는 아직 안 고른 로그인 유저에게만 "새로 열린 투표예요"를 보여 줌. my_cast_graph의 tid는 지난 표면 "판id:회차" */
const AGAIN={uid:null,ids:new Set(),p:null};
function againVoted(t){const mine=(t.roles||[]).some(r=>r.mine);
 if(mine)return true;const d=(typeof DECK!=='undefined'&&DECK||[]).find(x=>x.id===t.id);if(d&&d!==t&&(d.roles||[]).some(r=>r.mine))return true;
 return typeof SEL!=='undefined'&&SEL===t.id&&typeof D!=='undefined'&&!!D&&(D.roles||[]).some(r=>(D.myVote||{})[r.id]||(D.mySync||{})[r.id])}
function againT(t){try{return !!(t&&+t.season>1&&USER&&AGAIN.uid===USER.id&&AGAIN.ids.has(t.id)&&isOpen(t)&&!againVoted(t))}catch(e){return false}}
function againTxt(t){return againT(t)?'<span class="ag-new" style="margin-left:-4px">, 새로 열린 투표예요</span>':''}
/* 늦게 온 결과는 화면을 다시 그리지 않고 글자만 끼움(고르던 카드가 움직이지 않게) */
function againPaint(){const t=typeof curTopic==='function'?curTopic():null,a=document.querySelector('.hc-ti');
 if(a&&t&&a.getAttribute('href')==='#'+t.id&&!a.querySelector('.ag-new')&&againT(t)){const s=a.querySelector('svg');if(s)s.insertAdjacentHTML('beforebegin',againTxt(t))}
 const p=typeof topic==='function'?topic():null,l=document.getElementById('tClockL');if(p&&l&&l.textContent==='투표 마감까지'&&againT(p))l.textContent='새로 열린 투표예요, 마감까지'}
function againLoad(){if(!USER||AGAIN.uid===USER.id)return Promise.resolve();if(AGAIN.p)return AGAIN.p;const uid=USER.id;
 return AGAIN.p=rpc('my_cast_graph',{}).then(L=>{if(!USER||USER.id!==uid)return;AGAIN.ids=new Set((L||[]).map(x=>/^(.+):\d+$/.exec(x.tid||'')).filter(Boolean).map(m=>m[1]));AGAIN.uid=uid;againPaint()}).catch(()=>{AGAIN.no=Date.now()}).finally(()=>{AGAIN.p=null})}
setInterval(()=>{if(document.hidden||!USER||AGAIN.uid===USER.id||fqOn()||Date.now()-(AGAIN.no||0)<6e4)return;againLoad()},1500);
