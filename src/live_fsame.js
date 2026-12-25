/* @load 20261225-1210 로그인해도 첫 방문 동선 똑같이(12/25 David)
   처음 온 사람은 게스트든 구글, 카카오 로그인이든 같은 길: 누구부터 캐스팅해 볼까요 → 여섯 표(표마다 결과, 저절로 다음 판) → 리포트 → 모두 열림.
   1) 로그인한 사람은 이 기기에서 첫 리포트를 본 적이 없으면(dc_unlocked 없음) 계정 표를 한 번 확인(faJudge).
      새 사람: 가입 FA_DAYS일 안이고 계정 표가 0. 고르다 새로 고친 사람(dc_lock): 계정 표가 6개 미만이거나 이 기기에서 고른 표뿐.
      그 밖은 이미 쓰던 회원이라 잠그지 않고 평소 화면. 확인이 안 되면(연결 실패) 이번에는 평소 화면, 다음에 들어올 때 다시 확인.
   2) 공유 주소로 온 사람은 그 화면 그대로, 홈으로 오면 그때 시작 화면(게스트와 같음)
   3) 첫 여섯 표 동안 로그인한 사람의 표도 결과 시트를 보여 줌(faPick, live_deck.js deckPick이 부름)
   잠금은 live_onepath.js(opLocked, opSync, opTokWait), 첫 화면이 번쩍이지 않게 기다리는 곳은 live_root.js 부팅과 live_entry.js enLand.
   규칙: docs/rules/2026-12-25-same-first-visit.md. 되돌리기 FA_ON=false */
/* var: 앞 파일(live_root.js 부팅)이 이 줄보다 먼저 faWait를 부름 */
var FA_ON=true,FA_DAYS=14;
/* st: '' 확인 전, new 새 사람, old 이미 쓰던 회원, err 확인 실패 */
var FVS={st:'',uid:null,busy:false,land:false,okAt:0};
function faMember(){return typeof USER!=='undefined'&&!!USER&&!USER.is_anonymous}
function faSt(){return faMember()&&FVS.uid===USER.id?FVS.st:''}
function faNew(){return FA_ON&&!!PROF&&faSt()==='new'}
/* 아직 누구인지 모르는 동안: 첫 화면, 최애 페이지로 먼저 보내지 않음 */
function faWait(){if(!FA_ON||!FIRST_ON||!OP_ON)return false;try{if(localStorage.getItem('dc_unlocked'))return false}catch(e){return false}return faMember()&&!faSt()}
async function faJudge(){const id=USER.id;let lock=false;try{lock=!!localStorage.getItem('dc_lock')}catch(e){}
 let n=null;for(let i=0;i<2&&n==null;i++){try{const {count,error}=await sb.from('votes').select('role_id',{count:'exact',head:true}).eq('user_id',id);if(error)throw error;n=count||0}catch(e){if(!i)await new Promise(r=>setTimeout(r,900))}}
 if(!faMember()||USER.id!==id||!PROF)return;
 const born=Date.parse(PROF.created_at||'')||0,fresh=Date.now()-born<FA_DAYS*864e5;
 FVS.uid=id;FVS.st=n==null?'err':lock?(n<Math.max(FST_N,fstVotes()+1)?'new':'old'):n===0&&!fstVotes()&&fresh?'new':'old';
 track('fst_acct',{m:{st:FVS.st,n,lock:lock?1:0}})}
function faTick(){if(document.hidden||FVS.busy)return;
 if(faWait()){
  /* 닉네임과 약관 창이 닫히고, 로그인 전에 고른 표가 계정으로 옮겨지고, 덱이 준비된 뒤에 확인 */
  const ready=!!PROF&&!document.querySelector('#gate,.modal.on')&&!pend().length&&DECK.length;if(!ready){FVS.okAt=PROF&&!document.querySelector('#gate,.modal.on')?FVS.okAt||Date.now():0;if(!FVS.okAt||Date.now()-FVS.okAt<8000)return}
  FVS.busy=true;faJudge().catch(()=>{}).then(()=>{FVS.busy=false;faGo()});return}
 faGo()}
function faGo(){const s=faSt();if(!s)return;
 if(s!=='new'){opSync();if(FVS.land){FVS.land=false;enLand()}return}
 if(!PROF||!enAtHome()||FST.on||FST.busy||document.querySelector('#gate,.modal.on,#fstov,#dna,#shLand'))return;
 let lock=false;try{if(localStorage.getItem('dc_unlocked'))return;lock=!!localStorage.getItem('dc_lock')}catch(e){return}
 if(lock){opResume();return}
 if(fstVotes()){/* 공유 주소에서 이미 자유롭게 고른 사람 */FVS.st='old';return}
 if(typeof rtHide==='function'&&RT.k)rtHide();fstOpen()}
if(FA_ON)setInterval(faTick,250);
/* 첫 여섯 표의 한 표(로그인한 사람): 결과 시트는 내 표가 빠진 집계에 한 표를 더해 그리므로 집계를 먼저 받고 표를 냄 */
async function faPick(t,r,cid){if(FVS.pk)return;FVS.pk=true;
 try{const pk=await Promise.race([rpc('role_peek',{rid:r.id,cid}).catch(()=>null),new Promise(k=>setTimeout(()=>k(null),2000))]);
  await castPick(r.id,cid);const cs=hcCands(r);r.mine=cid;t.seen=true;castStamp();
  track('vote_done',{t:t.id,r:r.id,c:cid,m:{pos:cs.findIndex(c=>+c.id===+cid),n:(r.cands||[]).length,fst:1}});
  if(curView()!=='deck'||document.body.classList.contains('rt-on')){const q=curRole();if(q&&q.id===r.id)nextRole();return}
  showPeek(r,(r.cands.find(c=>+c.id===+cid)||{}).name||'',pk,0,t)}
 catch(e){toast(errMsg(e))}finally{FVS.pk=false}}
