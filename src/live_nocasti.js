/* ===== 12/17 David: 캐스티(AI 짝꿍) 추천은 사이트에서 모두 끄고 숨김 =====
   끄는 것: 배역 카드와 판 배역의 "<짝꿍>에게 추천받아 볼까요?"와 추천 말풍선(ahScan0, ahAsk), 고른 뒤 "내 픽 / 팬들 픽 / 짝꿍 픽" 비교(ahCmp3),
   게스트 캐스티 맛보기(ghScan), 덱의 짝꿍 픽 배지와 줄, 미리 고르기와 덱 순서 바꾸기(pkScan0, pkPrefetch, pkOrder),
   후보 추가 시트의 "짝꿍이 찾은 새 후보"(pkAddLoad), 덱 위 캐스티 메모(.anc-hint), 로그인 직후 짝꿍 추천 깨우기(buddy_now 호출 없음).
   서버 작업(buddy cron)은 그대로 둠. 되돌리기 CASTI_ON=true */
const CASTI_ON=false;
(function(){if(CASTI_ON)return;const no=function(){};
 ['ahScan0','ghScan','pkScan0','pkPrefetch','pkOrder'].forEach(n=>{try{if(typeof window[n]==='function')window[n]=no}catch(e){}});
 try{if(typeof ahScan0==='function')ahScan0=no}catch(e){}try{if(typeof ghScan==='function')ghScan=no}catch(e){}
 try{if(typeof pkScan0==='function')pkScan0=no}catch(e){}try{if(typeof pkPrefetch==='function')pkPrefetch=async function(){}}catch(e){}
 try{if(typeof pkOrder==='function')pkOrder=async function(){}}catch(e){}
 try{if(typeof ahAsk==='function')ahAsk=async function(){}}catch(e){}
 try{if(typeof ahCmp3==='function')ahCmp3=function(){return ''}}catch(e){}
 try{if(typeof pkAddLoad==='function')pkAddLoad=async function(rid,box){if(box&&box.remove)box.remove()}}catch(e){}
 try{if(typeof ancDeckHint==='function'){const f=ancDeckHint;ancDeckHint=function(){const r=f.apply(this,arguments);document.querySelectorAll('#deck .anc-hint').forEach(x=>x.remove());return r}}}catch(e){}
 /* 로그인 직후 짝꿍 추천 깨우기(buddy_now, buddy_prefetch)는 부르지 않음 */
 try{if(typeof rpc==='function'){const r0=rpc;rpc=function(fn){if(fn==='buddy_now'||fn==='buddy_prefetch'||fn==='my_ai_hints'||fn==='my_addcands'||fn==='public_role_pick')return Promise.resolve(fn==='my_ai_hints'?[]:null);return r0.apply(this,arguments)}}}catch(e){}
 document.documentElement.classList.add('nocasti');
 const sweep=()=>{document.querySelectorAll('.aih,.aih-g,.aih-cmp,.cpk-b,.cpk-row,.cpk-add,#deck .anc-hint').forEach(x=>x.remove())};
 setInterval(()=>{if(!document.hidden)sweep()},800);setTimeout(sweep,300)})();
