/* 12/12 VS 한판 고정 대결(QA 전용). 평소에는 아무 일도 하지 않음.
   ?vsfx=cap  : 실제 대결 그대로, window.__vsGet()으로 지금 대결 데이터를 읽고 window.__vsKind('chem')으로 그 종류 대결을 뽑음(고정 대결 데이터 만들 때)
   ?vsfx=role|chem|cf|ad : qa/vs_fx.json의 고정 대결만 번갈아 냄. 표, 기록, 로그를 서버에 보내지 않고 정해진 득표로 답함(결과 화면이 늘 같게)
   리팩터링 전후 연출 비교(tools/vs_check.py)에 씀 */
(function(){const K=new URLSearchParams(location.search).get('vsfx');if(!K)return;
 window.__vsGet=()=>{try{return JSON.parse(JSON.stringify(DUEL,(k,v)=>k==='_t'||k==='auto'?undefined:v))}catch(e){return null}};
 if(K==='cap'){window.__vsKind=async k=>{for(let i=0;i<12;i++){DUEL=null;if(k==='role'){VS_N=VSROT.length-1}else{VS_N=VSROT.indexOf(k)-1}await newDuel(false);const d=DUEL;if(d&&((k==='role'&&d.vsf)||d.kind===k)){renderDuel();return window.__vsGet()}}return null};return}
 const W=/(_add|_set|_vote|_put|_place|_claim|_undo|_submit|_mark|_use|^log_|_redeem|_post|_like|_report|_remove|_buy)/;
 const r0=rpc,STUB={vs_log_add:()=>({tot:12,same:7}),cf_duel_vote:()=>({n:12,a_pct:58}),vs_undo:()=>({n:1}),vs_streak_claim:()=>0,
  cf_vote_set:()=>{const d=DUEL||{};return{opts:[{id:d.a&&d.a.id,pct:40,n:5},{id:d.b&&d.b.id,pct:25,n:3},{id:'_x',pct:35,n:4}]}}};
 rpc=function(fn,a){if(STUB[fn])return Promise.resolve(STUB[fn](a));if(W.test(fn))return Promise.resolve(null);return r0(fn,a)};
 track=function(){};window.__vsfx={kind:K,n:0,ready:false};
 let FX=null;const load=async()=>{if(FX)return FX;try{FX=(await (await fetch('qa/vs_fx.json',{cache:'no-store'})).json())[K]||[]}catch(e){FX=[]}return FX};
 let P=null;newDuel=function(){if(P)return P;if(DUEL&&DUEL._fx&&!DUEL.res&&!DUEL.bad)return Promise.resolve();P=fxNext().finally(()=>{P=null});return P};/* 첫 화면에서 여러 곳이 동시에 부르므로 한 번만 뽑음 */
 async function fxNext(){const L=await load();if(!L.length){DUEL=null;return}const s=JSON.parse(JSON.stringify(L[window.__vsfx.n++%L.length]));
  if(s.kind==='chem')await duelImgs([s.a.m.name,s.a.f.name,s.b.m.name,s.b.f.name]);
  else if(s.kind==='cf'){try{await loadNames([s.cf.a.name,s.cf.b.name])}catch(e){}}
  else if(s.kind==='ad'){const t=(TOPICS||[]).find(x=>x.id===s.tid);if(t)s.t=t}
  else await duelImgs([s.a.name,s.b.name]);
  DUEL=Object.assign(s,{res:null,hi:null,hi2:null,busy:false,_at:0,stay:false,t0:performance.now(),_fx:1});window.__vsfx.ready=true}})();
