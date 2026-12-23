/* @load 20261223-0930 작품 첫 화면의 "볼 수 있는 곳" 줄(12/23 David: 작품 페이지에서 시청 링크가 안 보임). live_wkwatch.css와 함께
   wdetail의 watch(스트리밍), buy(대여와 구매), trailer(유튜브 예고편)를 씀. 되돌리기 WW_ON=false. 규칙은 docs/rules/2026-12-23-work-watch.md */
const WW_ON=true;
const WW_PLAY='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
/* 우리가 아는 곳은 그 사이트의 작품 찾기로, 모르는 곳은 TMDB 시청 정보로. 아는 곳을 앞에 */
function wwList(L,d){const q=encodeURIComponent(d.title),seen=new Set(),out=[];(L||[]).forEach(p=>{const id=PROV[p.name],go=id&&STREAM_SEARCH[id],u=go?go(q):d.watch_link,k=id||p.name;if(!u||seen.has(k))return;seen.add(k);out.push({id:id||'justwatch',n:PNAME[id]||p.name,logo:p.logo,u,own:!!go})});return out.sort((a,b)=>b.own-a.own)}
const wwUrl=(p,k)=>esc(goURL('',p.id,k,p.u));
function wwRow(d){const S=wwList(d.watch,d),B=wwList(d.buy,d),L=S.length?S:B,k=S.length?'stream':'buy',tr=d.trailer,max=(tr?3:5)-(innerWidth<390?1:0);
 const soon=d._sn||d.year&&+d.year>NOW_Y;/* 대여와 구매를 아직 못 받았으면(예전 캐시) 없다고 단정하지 않음 */const known=Array.isArray(d.buy);if(!L.length&&!tr&&(soon||!known))return '';
 const more=S.length+B.length>Math.min(L.length,max),sh=L.slice(0,more&&L.length>=max?max-1:max),nm=sh.length===1&&!more;
 return `<div class="ww-row"><span class="ww-l">${L.length?S.length?'볼 수 있는 곳':'대여와 구매':soon||!known?'미리 보기':'볼 수 있는 곳<small>아직 정보가 없어요</small>'}</span><span class="ww-bs">${sh.map(p=>`<a class="ww-b${nm?' nm':''}" href="${wwUrl(p,k)}" target="_blank" rel="noopener" aria-label="${esc(p.n)}에서 찾기">${p.logo?`<img src="${esc(p.logo)}" alt="">`:''}${nm||!p.logo?`<b>${esc(p.n)}</b>`:''}</a>`).join('')}${more?`<button type="button" class="ww-b tx" data-act="wkp-pn" data-k="about" aria-label="볼 수 있는 곳 모두 보기">더 보기</button>`:''}${tr?`<button type="button" class="ww-b tx tr" data-act="ww-tr" aria-label="예고편 보기">${WW_PLAY}예고편</button>`:''}</span></div>`}
if(WW_ON&&typeof WP_ON!=='undefined'&&WP_ON&&typeof wpRootHTML==='function'){
 /* 사진 위의 "넷플릭스에서 볼 수 있어요" 한 줄은 이 줄로 옮김(두 번 적지 않음) */
 const wh=wpHero;wpHero=function(d){return wh.call(this,{...d,watch:[]})};
 const rh=wpRootHTML;wpRootHTML=function(d){return rh.apply(this,arguments).replace('<div class="wkp-rt">',()=>wwRow(d)+'<div class="wkp-rt">').replace('작품 정보와 사진: TMDB<',()=>(d.watch||[]).length||(d.buy||[]).length?'작품 정보와 사진: TMDB, 시청처: JustWatch<':'작품 정보와 사진: TMDB<')};
 /* 소개 칸: 스트리밍 아래에 대여와 구매 */
 const rs=renderWorkSheet;renderWorkSheet=function(){const r=rs.apply(this,arguments),d=WK,box=document.getElementById('wkBox'),at=box&&box.querySelector('.wk-top');if(!at||box.querySelector('.ww-buy'))return r;const B=wwList(d&&d.buy,d||{});if(!B.length)return r;
  (box.querySelector('.wk-watch')||at).insertAdjacentHTML('afterend',`<div class="wk-sec wk-watch ww-buy"><b>대여와 구매</b>${B.map(p=>`<a class="arc-wl" href="${wwUrl(p,'buy')}" target="_blank" rel="noopener">${p.logo?`<img src="${esc(p.logo)}" alt="">`:''}<b>${esc(p.n)}</b><small>${p.own?'에서 찾기':'시청 정보'}</small></a>`).join('')}<small class="arc-jw">국내 시청처 정보 JustWatch 제공</small></div>`);wpPaint();return r};
 document.addEventListener('click',e=>{const b=e.target.closest('#wkBox [data-act="ww-tr"]');if(!b||!WK||!WK.trailer)return;e.preventDefault();const u='https://www.youtube.com/watch?v='+WK.trailer.key;ytOpen([{id:WK.trailer.key,t:WK.title+' 예고편'}],'',goURL('','youtube','trailer',u)+'&nr=1')});
 /* 예고편이 열려 있으면 뒤로와 Esc는 예고편만 닫음 */
 const wb=wpBack;wpBack=function(){if(document.getElementById('ytSheet')){ytClose();return}return wb.apply(this,arguments)};
 addEventListener('keydown',e=>{if(e.key==='Escape'&&wpOn()&&document.getElementById('ytSheet')){e.stopImmediatePropagation();ytClose()}},true);
 if(typeof wpOn==='function'&&wpOn())wpPaint();
}
