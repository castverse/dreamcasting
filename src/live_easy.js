/* @load 20261226-0100 첫 방문을 쉽게(12/25 David, 지인 테스트 피드백): 유명한 작품과 배우부터, 첫 여섯 표에도 다른 배우 찾기
   1) 첫 화면 작품 카드는 first_works(유명한 열린 판), 배역 카드도 그 판의 배역을 먼저. 덱과 배우 카드는 서버(first_deck, first_actors)가 고름
   2) VS 첫 EZ_VS판: 배역 대결은 서버(vs_pair)가, 커플과 작품 광고는 여기서 유명한 판으로. 아무 배우나 나오는 CF 캐스팅은 쉼
   3) 첫 여섯 표(FST.on) 중 "다른 배우 찾기": 창에서 배우를 고르면 후보 자리에 들어가고 "누구로 캐스팅"으로 확정.
      게스트는 기기에만 두었다가(cid = -사람 번호) 로그인할 때 후보로 올라감(live_keep.js kpFlush), 로그인한 사람은 바로 후보로 올리고 한 표
   유명작 목록을 바꾸거나 끄는 곳: 서버 app_config first_fame. 규칙: docs/rules/2026-12-26-easy-start.md */
var EZ_VS=5,EZ={w:null};
/* 유명한 열린 판. 꺼져 있거나 실패하면 null(부르는 쪽이 예전 방식으로) */
function ezWorks(){return EZ.w||(EZ.w=rpc('first_works',{p_lim:20}).then(L=>L&&L.length>1?L.map(x=>({...x,chip:verLabel(x.cat)||''})):null).catch(()=>null).then(L=>{if(!L)EZ.w=null;return L}))}
async function ezRoles(L){const W=await ezWorks();if(!W)return L;const t=new Set(W.map(x=>x.tid));return [...L.filter(x=>t.has(x.tid)),...L.filter(x=>!t.has(x.tid))]}
/* 이 기기에서 고른 VS 판 수 */
function ezVsN(){try{return +localStorage.getItem('dc_vsn')||0}catch(e){return 0}}
function ezVs(){return ezVsN()<EZ_VS}
{const f=renderDuel;renderDuel=function(){const d=DUEL;if(d&&d.res&&!d._ezn&&!window.__vsfx){d._ezn=1;try{localStorage.setItem('dc_vsn',Math.min(99,ezVsN()+1))}catch(e){}}return f.apply(this,arguments)}}
/* 게스트가 직접 찾은 배우의 표에 붙일 사람 번호와 이름 */
function ezPend(r,cid){const c=cid<0&&(r.cands||[]).find(x=>+x.id===+cid);return c&&!c.keep/* 12/26: 대체 불가(번호가 -배역)는 사람이 아님 */?{pid:-cid,nm:c.name}:{}}
{const f=openHcAdd;openHcAdd=function(rid){const r=curRole();if(!FST.on||!r||+r.id!==+rid)return f.apply(this,arguments);if(HC.voted||r.mine)return;
  try{track('hc_add_open',{t:curTopic().id,r:r.id,m:{fst:1}})}catch(x){}
  fbOpen({k:'first_cand',t:`${chS(r.ch)} 역, 이름으로 찾기`,ph:'배우, 배역, 작품 이름',
   run:async q=>fbGrid(await fbFind(q,'a'),x=>fbCard(x,`data-pid="${x.id}" data-n="${esc(x.n)}"`)),pick:c=>ezAdd(r,+c.dataset.pid,c.dataset.n)})}}
async function ezAdd(r,pid,nm){let k=null;try{k=await rpc('cand_check',{p_rid:r.id,p_pid:pid})}catch(e){}
 if(!k){toast('지금은 확인하지 못했어요. 잠시 후 다시 해 주세요');return}if(!k.ok){toast(k.why);return}
 if(curRole()!==r||HC.voted||r.mine)return;const id=k.cid?+k.cid:-pid;nm=k.name||nm;
 if(!IMG['p:'+nm])try{await loadNames([nm])}catch(e){}if(curRole()!==r||HC.voted)return;
 if(!(r.cands||[]).some(c=>+c.id===id))r.cands=[{id,name:nm,votes:0},...(r.cands||[])];
 HC.key=curTopic().id+'|'+r.id;HC.sel=hcCands(r).findIndex(c=>+c.id===id);HC.confirm=false;HC.voted=false;renderDeck();
 try{track('fst_cand',{t:curTopic().id,r:r.id,m:{pid,has:!!k.cid}})}catch(e){}}
/* 로그인한 사람의 첫 여섯 표: 아직 후보가 아닌 배우는 후보로 올리면서 한 표 */
{const f=deckPick;deckPick=async function(rid,cid){const r=curRole(),t=curTopic();if(!(cid<0)||!USER||!PROF||!r||+r.id!==+rid||r.mine||FVS.pk)return f.apply(this,arguments);
  const c=(r.cands||[]).find(x=>+x.id===+cid);if(!c)return;if(c.keep)return f.apply(this,arguments);/* 12/26: 대체 불가는 예전 길(cast_keep)로 */FVS.pk=true;
  try{const pk=await Promise.race([rpc('role_peek',{rid:r.id,cid}).catch(()=>null),new Promise(k=>setTimeout(()=>k(null),2000))]);
   const id=await rpc('add_candidate',{rid:r.id,nm:c.name,pitch:null,pid:-cid}),n=(r.cands||[]).length,pos=hcCands(r).indexOf(c);c.id=id;r.mine=id;t.seen=true;castStamp();
   track('cand_add',{t:t.id,r:r.id,c:id,m:{from:FST.on?'first':'deck_pool',pid:-cid}});track('vote_done',{t:t.id,r:r.id,c:id,m:{pos,n,fst:FST.on?1:0}});if(!FST.on)showUndo(r.id,`${r.ch} 역 한 표 반영`);
   if(curView()!=='deck'||document.body.classList.contains('rt-on')){const q=curRole();if(q&&q.id===r.id)nextRole();return}
   showPeek(r,c.name,pk,0,t)}
  catch(e){HC.voted=false;HC.confirm=false;toast(errMsg(e));renderDeck()}finally{FVS.pk=false}}}
