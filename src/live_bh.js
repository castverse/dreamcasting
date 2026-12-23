/* ===== 12/20 David 결정: 고르는 과정 기록(결정 행동 분석) =====
   배역 카드 덱에서 한 배역마다 고르는 과정을 기기에 기록(localStorage dc_bh, 최근 80개)하고, 표 기반 리포트(live_dna9)의 DNA.bh로 넘겨
   dna_save로 저장한다(리포트 3장 결정 리플레이와 4장 고르는 방식, 리포트 뒤 먼저 제안할 콘텐츠의 근거).
   기록: 결정 시간(배역이 보인 뒤 확정까지, 다른 앱으로 나가 있던 시간은 뺌), 첫 반응 시간, 본 후보 수/전체, 되돌아가 보기, 후보별 머문 시간,
   고른 자리(처음 보인 순서), 마음 바꿈(확정 직전 단계에서 다른 후보로 옮긴 횟수), 넘김, 결과 시트에 머문 시간, 원작 칩과 배우 정보 열람.
   "고르진 않았지만 가장 오래 본 배우"(top)는 로직(추천 근거)에만 쓰고 화면에 밝히지 않음(12/20 David). 되돌리기 BH_ON=false */
const BH_ON=true,BH={k:'',rid:0,t0:0,vis:0,last:0,first:0,cur:0,seen:new Set(),order:[],dwell:{},revisit:0,flip:0,conf:0,info:0,peekAt:0};
/* 12/22 주연과 조연: 후보가 처음부터 한 화면에 다 보이므로 "넘겨 본 수"는 살펴본 정도가 아님(기록에 all 1). 전체를 훑은 시간이 쌓이는 첫 주연은 "가장 오래 본 배우"에서 뺌 */
const BH_ALL=()=>typeof LDK_ON!=='undefined'&&LDK_ON;
function bhLoad(){try{return JSON.parse(localStorage.getItem('dc_bh')||'[]')}catch(e){return []}}
function bhSave(a){try{localStorage.setItem('dc_bh',JSON.stringify(a.slice(-80)))}catch(e){}}
function bhStart(r,cs){Object.assign(BH,{k:HC.key,rid:+r.id,ch:r.ch||'',t0:performance.now(),vis:0,last:performance.now(),first:0,cur:0,seen:new Set(),order:cs.map(c=>+c.id),dwell:{},revisit:0,flip:0,conf:0,info:0,n:cs.length,l0:0})}
function bhTick(){if(!BH_ON)return;const now=performance.now();
 let r=null,cs=null;try{if(document.getElementById('hcArc')&&typeof curRole==='function'){r=curRole();cs=r?hcCands(r):null}}catch(e){}
 if(!r||!cs||!cs.length||HC.voted){BH.last=now;return}
 if(BH.k!==HC.key||BH.rid!==+r.id)bhStart(r,cs);
 const dt=Math.min(1000,now-BH.last);BH.last=now;if(document.hidden)return;BH.vis+=dt;
 if(HC.sel<0){BH.l0=-1;return}/* 12/23: 고르기 전 돌아가는 동안은 아무도 고른 상태가 아님 */
 const c=cs[HC.sel];if(!c)return;const id=+c.id;if(BH.l0===-1&&!BH.first)BH.first=BH.vis;
 if(BH.cur&&BH.cur!==id){if(!BH.first)BH.first=BH.vis;if(BH.seen.has(id))BH.revisit++;if(BH.conf)BH.flip++}
 if(!BH.l0)BH.l0=id;BH.cur=id;BH.seen.add(id);BH.dwell[id]=(BH.dwell[id]||0)+dt;BH.conf=HC.confirm?1:BH.conf&&BH.cur===id?BH.conf:0}
function bhDone(rid,cid,skip){if(!BH_ON||+rid!==BH.rid||!BH.t0)return;
 const pick=+cid,top=Object.entries(BH.dwell).filter(([k])=>+k!==pick&&!(BH_ALL()&&+k===BH.l0)).sort((a,b)=>b[1]-a[1])[0];
 const rec={r:+rid,c:pick||null,ms:Math.round(BH.vis),first:Math.round(BH.first||BH.vis),n:BH.n,seen:BH.seen.size,revisit:BH.revisit,flip:BH.flip,pos:pick?Math.max(0,BH.order.indexOf(pick)):null,
  top:top&&top[1]>Math.max(1500,(BH.dwell[pick]||0)*1.2)?{c:+top[0],ms:Math.round(top[1])}:null,pickMs:Math.round(BH.dwell[pick]||0),lead:pick&&BH.l0===pick?1:0,info:BH.info,skip:!!skip,...(skip?{ch:BH.ch}:{}),all:BH_ALL()?1:0,at:Date.now()};
 const a=bhLoad().filter(x=>!(x.r===rec.r&&!x.skip&&!rec.skip));a.push(rec);bhSave(a);BH.t0=0;BH.k=''}
if(BH_ON){setInterval(bhTick,150);document.addEventListener('visibilitychange',()=>{BH.last=performance.now()});
 const tr0=track;track=function(k,o){try{if((k==='vote_done'||k==='guest_vote')&&o&&o.r&&o.c)bhDone(o.r,o.c,false);else if((k==='skip'||k==='topic_skip')&&BH.rid)bhDone(BH.rid,0,true)}catch(e){}return tr0.apply(this,arguments)};
 document.addEventListener('click',e=>{if(!BH.t0)return;if(e.target.closest('.hc-og,[data-act="hc-og"],a[href^="#a/"],[data-act="rinfo"]'))BH.info++},true);
 /* 결과 시트에 머문 시간: 덱 결과 시트가 열려 있던 시간 */
 setInterval(()=>{if(document.hidden)return;const p=document.getElementById('dkPeek');const on=!!(p&&p.offsetParent!==null);
  if(on&&!BH.peekAt)BH.peekAt=performance.now();else if(!on&&BH.peekAt){const ms=Math.round(performance.now()-BH.peekAt);BH.peekAt=0;const a=bhLoad();const x=a.filter(y=>!y.skip).pop();if(x&&!x.peek){x.peek=ms;bhSave(a)}}},250);
 /* 표 기반 리포트에 넘김: DNA.bh는 dnaExplore와 dna_save가 씀 */
 if(typeof dnaPaint==='function'){const dp=dnaPaint;dnaPaint=function(){try{if(typeof DNA!=='undefined'&&DNA.mode==='votes'&&DNA.d&&!DNA._bh){DNA._bh=1;const L=bhLoad().filter(x=>!x.skip);
   (DNA.d.roles||[]).forEach((r,i)=>{const x=L.filter(y=>y.r===+r.rid||y.r===+r.id).pop();if(x)DNA.bh['r'+i]={ms:x.ms,first:x.first,n:x.n,seen:x.seen,flip:x.flip,revisit:x.revisit,pos:x.pos,peek:x.peek||0,info:x.info,all:x.all,top:x.top,pickMs:x.pickMs}});
   DNA.bh.skips=bhLoad().filter(x=>x.skip).length}}catch(e){}return dp.apply(this,arguments)}}
}
/* 리포트용 요약(결정 리플레이와 리포트 뒤 제안이 씀) */
function bhSummary(){const B=typeof DNA!=='undefined'&&DNA.bh?DNA.bh:{};const R=(DNA&&DNA.d&&DNA.d.roles)||[];
 const rows=R.map((r,i)=>({i,r,b:B['r'+i]})).filter(x=>x.b&&x.b.ms);if(!rows.length)return null;
 const ms=rows.map(x=>x.b.ms).sort((a,b)=>a-b),med=ms[Math.floor(ms.length/2)];
 const fast=rows.reduce((a,x)=>x.b.ms<a.b.ms?x:a),slow=rows.reduce((a,x)=>x.b.ms>a.b.ms?x:a);
 const firstPick=rows.filter(x=>x.b.pos===0).length,allSeen=rows.filter(x=>x.b.n>1&&x.b.seen>=x.b.n).length,flips=rows.filter(x=>x.b.flip>0).length;
 const orig=rows.filter(x=>x.r.orig),noOrig=rows.filter(x=>!x.r.orig),avg=a=>a.length?a.reduce((s,x)=>s+x.b.ms,0)/a.length:0;
 const tops=rows.filter(x=>x.b.top).map(x=>x.b.top.c),peek=rows.reduce((s,x)=>s+(x.b.peek||0),0)/rows.length,info=rows.reduce((s,x)=>s+(x.b.info||0),0);
 return {rows,med,fast,slow,firstPick,allSeen,flips,origRatio:orig.length&&noOrig.length?avg(orig)/Math.max(1,avg(noOrig)):0,tops,peek,info,skips:B.skips||0,n:rows.length}}
