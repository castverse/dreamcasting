/* @load 20261223-1000 게스트 표 옮기기와 리그 첫 화면 (12/23 David 승인, 6개월 봇 시험에서 찾은 두 가지, docs/rules/2026-12-23-keep-guest-votes.md)
   1) 게스트가 기기에 모아 둔 표를 계정으로 옮길 때, 예전에는 기기 기록을 먼저 비우고 오류를 삼켜서 투표가 끝난 배역의 표가 말없이 사라졌음.
      이제 한 표씩 결과를 보고 지움: 반영됨 / 이미 고른 배역 / 투표가 끝나 못 넣음(이유와 내 픽을 안내) / 연결 문제(기기에 남겨 다음에 다시)
   2) 리그 첫 화면은 점수 흐름 그래프(fl_trend)를 기다리지 않고 먼저 열고, 그래프는 도착하면 가운데 칸만 바꿈 */
const KP={busy:null,late:false,seq:0,uid:null};
/* 서버 함수가 이유를 적어 거절한 것(P0001)만 끝난 일로 봄. 하루 상한, 로그인 확인, 연결 문제는 다시 해 볼 일 */
function kpWhy(e){const m=String((e&&e.message)||''),c=e&&e.code;if(/이미 투표/.test(m))return 'dup';if(c!=='P0001'||/하루|로그인/.test(m))return 'later';return 'lost'}
function kpDrop(p){setPend(pend().filter(x=>!(+x.rid===+p.rid&&+x.cid===+p.cid)))}
async function kpFlush(){if(!USER||!PROF)return;const a=pend();if(!a.length)return;let ok=0,dup=0,later=0;const lost=[];KP.oth=false;
 /* 배우 페이지에서 되돌리기를 기다리거나 보내는 중인 표는 그쪽이 보냄(live_isl.js) */const av=x=>[AV.w,AV.fly].some(w=>w&&w.uid&&w.rid===+x.rid);
 for(const p of a){if(av(p))continue;try{
   if(p.cid<0&&p.pid&&p.nm){const cid=await rpc('add_candidate',{rid:p.rid,nm:p.nm,pitch:null,pid:p.pid});track('cand_add',{t:p.tid,r:p.rid,c:cid,m:{from:'hot_pool',pid:p.pid,after_login:true}})}
   else{await castPick(p.rid,p.cid);track('vote_done',{t:p.tid,r:p.rid,c:p.cid,m:{after_login:true}})}
   ok++;kpDrop(p)}
  catch(e){const w=kpWhy(e);if(w==='later'){later++;continue}kpDrop(p);if(w==='dup')dup++;else{lost.push(p);if(!/마감|투표할 수 없는|올릴 수 없는 배역/.test(String((e&&e.message)||'')))KP.oth=true}}}
 if(ok){toast(`이 기기에 담아 둔 ${ok}표를 반영했어요`);track('login_done',{m:{flushed:ok}})}
 if(dup||later||lost.length)track('flush_miss',{m:{ok,dup,later,lost:lost.length}});
 if(lost.length)kpNote(lost,ok,dup).catch(()=>{});
 else if(!ok&&later&&!KP.late){KP.late=true;toast(`${later}표를 아직 옮기지 못했어요. 이 기기에 남겨 두고 다시 해 볼게요`)}
 else if(!ok&&dup)toast('이미 고른 배역이라 먼저 고른 표를 그대로 뒀어요');
 if(ok||dup||lost.length){await loadDeck();const t=curTopic();if(t)DR=Math.min(DR,t.roles.length)}}
/* 못 넣은 표 안내: 무엇을 골랐고 왜 못 넣었는지. 누르던 화면을 막지 않게 탭바 위 작은 카드로, 닫을 때까지 둠 */
async function kpNote(lost,ok,dup){const L=lost.slice(0,3),R=new Map(),C=new Map();
 try{const cs=L.map(p=>+p.cid).filter(c=>c>0),[r,c]=await Promise.all([sb.from('roles').select('id,ch,topic_id').in('id',L.map(p=>+p.rid)),cs.length?sb.from('candidates').select('id,name').in('id',cs):{data:[]}]);
  (r.data||[]).forEach(x=>R.set(+x.id,x));(c.data||[]).forEach(x=>C.set(+x.id,x.name))}catch(e){}
 const row=p=>{const r=R.get(+p.rid),t=TOPICS.find(x=>x.id===((r&&r.topic_id)||p.tid)),n=p.nm||C.get(+p.cid)||'';if(!r&&!t)return '';
  return `<li><span>${t?`《${esc(t.title)}》 `:''}${r?esc(chS(r.ch||'')):''}${n?`<b>내 픽 ${esc(dnS(n))}</b>`:''}</span>${t?`<a href="#${esc(t.id)}" class="ds-link">보러 가기</a>`:''}</li>`};
 let el=document.getElementById('kpNote');if(!el){el=document.createElement('section');el.id='kpNote';el.className='ds-card';el.setAttribute('role','status');document.body.appendChild(el)}
 el.innerHTML=`<header><h3 class="ds-h2">${lost.length}표는 넣지 못했어요</h3><button class="ds-link" data-act="kp-x" aria-label="안내 닫기">닫기</button></header>
 <p class="ds-sub">${KP.oth?'그사이 투표가 끝났거나 후보가 바뀐 배역이에요.':'저장하기 전에 투표가 끝난 배역이에요.'}${ok?` 다른 ${ok}표는 잘 반영했어요.`:''}</p><ul>${L.map(row).join('')}</ul>${lost.length>3?`<p class="ds-sub">그 밖에 ${lost.length-3}표</p>`:''}`;
 track('flush_note',{m:{n:lost.length}})}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#kpNote [data-act="kp-x"],#kpNote a')){const el=document.getElementById('kpNote');if(el)setTimeout(()=>el.remove(),0)}});
{const f=typeof d4Hold==='function'&&D4_ON?d4Hold(kpFlush):kpFlush;
 flushPending=function(){if(KP.busy)return KP.busy;KP.busy=f().finally(()=>{KP.busy=null});return KP.busy}}

/* ---- 리그 ---- */
function kpMid(){if(!FLG)return;document.querySelectorAll('#flView .fl-mid,.c4-lg .fl-mid').forEach(x=>{x.outerHTML=flMidHTML(FLG)})}
function kpTrend(){const s=++KP.seq,u=USER&&USER.id;if(KP.uid!==u){KP.uid=u;FLT=null}rpc('fl_trend').then(t=>{if(s!==KP.seq||!USER||USER.id!==u)return;FLT=t;kpMid()}).catch(()=>{})}
flLoad=async function(){try{kpTrend();const [m,b,pd]=await Promise.all([rpc('fl_me'),rpc('fl_board',{lim:10}),(USER?rpc('fl_pod_me'):Promise.resolve({on:true})).catch(()=>null)]);FLG=m;FLGB=b||[];FLP=pd;
 const ns=((FLG&&FLG.picks)||[]).map(x=>x.name);if(ns.length)await loadNames(ns).catch(()=>{})}catch(e){}return FLG};
