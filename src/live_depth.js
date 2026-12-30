/* @load 20261230-1530 취향 깊이(12/30 David: "좋아. 준비만 해둬."). 첫 방문에서 고른 작품 두 편, 배우 두 명과 여섯 표를 서버에 한 번 보내 가볍게, 즐겨 보는, 깊이를 짐작(506).
   화면에는 아무것도 보이지 않음. 지금은 꺼 둠. 켜는 법: docs/rules/2026-12-30-taste-depth.md */
var DEPTH_ON=false;
if(DEPTH_ON){const T=track;track=function(k,o){const r=T.apply(this,arguments);try{if((k==='guest_vote'||k==='vote_done')&&FST.on&&FST.kind==='m')setTimeout(()=>{const L=dn9Log().slice(-FST_N);if(L.length<FST_N||localStorage.getItem('dc_depth'))return;localStorage.setItem('dc_depth','1');const [w,a]=String(FST.key).split('|').map(x=>x.split(',').filter(Boolean));rpc('taste_depth_put',{p_sid:SID,p_w:w,p_a:(a||[]).map(Number),p_c:L.map(x=>+x.c)}).catch(()=>{})},900)}catch(e){}return r}}
