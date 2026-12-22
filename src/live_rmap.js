/* @load 20261223-0030 배역 지도 = 네 번 고르면 한 명(12/22 David, 시안 30 B안). 규칙은 docs/rules/2026-12-22-role-map.md
   포스터 16장 목록 대신 큰 배역 사진 하나와 두 갈래 고르기 네 줄. 예전 화면은 live_arc.js arcMapSheet. 되돌리기 RMAP_ON=false */
const RMAP_ON=true;
/* 유형마다 사람이 고른 장면 사진: TMDB 경로, 받을 크기, 3:4 칸에서 얼굴이 온전히 보이게 하는 배율과 위치(%) */
const RMAP_IMG={WLMG:['q7fap5KqA3AAQ6d9mOXIQWuHEDY','w1920_and_h1080_bestv2',295,53,0],
 WLMA:['sfW8gtA6Bz2F4zK1FoCKbMqTF8Z','w1920_and_h1080_bestv2',301,46,15],
 WLPG:['ryf1UaxSxwKV0gshQOkLgdmcF7M','w1920_and_h1080_bestv2',237,75,0],
 WLPA:['ue6dwxpFxxcJXRC6TSEXhljD3yr','w1920_and_h1080_bestv2',237,67,0],
 WDMG:['fm7pwYx0UlMDGteM0OUSCI4aEAV','w780',100,50,72],
 WDMA:['6Ko7gcoWADEmYAXUVfvWq6iXKa5','w1920_and_h1080_bestv2',266,46,0],
 WDPG:['uSFYJPsXdtja7k6MmtyyAyJgT1k','w1920_and_h1080_bestv2',237,100,0],
 WDPA:['pYAYIJKgB9scHF1DOyNjCiGNBjh','w1920_and_h1080_bestv2',237,48,0],
 CLMG:['qbozjOW2txxIbscWfakaq8suPow','w1920_and_h1080_bestv2',237,51,0],
 CLMA:['kPU5mNLcqRyzWeNVTK5UIq6pWdB','w1920_and_h1080_bestv2',295,23,0],
 CLPG:['lhnR5tDuUL5w4UzDEBwAq0P73vD','w1920_and_h1080_bestv2',237,64,0],
 CLPA:['huc9nWBWgGgpohocwkHUoEm6kUe','w1280',237,100,0],
 CDMG:['gCXqGU0TpsLr6NJrCPU5J3rmxRs','w1920_and_h1080_bestv2',316,100,0],
 CDMA:['l74cSTq4fnqTR2RmyO7tJ0r684o','w1920_and_h1080_bestv2',237,47,0],
 CDPG:['pjzI1H6F7S6WqyBNnK3xjemdtQy','w1920_and_h1080_bestv2',238,77,0],
 CDPA:['7T9e6yS8SQ0EAWLQHrhLSyCtTz7','w1920_and_h1080_bestv2',237,75,0]};
const RMAP={c:'',w:{}};
/* 앞은 선명한 사진, 뒤는 먼저 뜨는 작은 사진 */
function rmapBg(c){const [p,z,s,x,y]=RMAP_IMG[c],u=k=>`url('https://image.tmdb.org/t/p/${k}/${p}.jpg')`;return `background-image:${u(z)},${u('w300')};background-size:${s}% auto;background-position:${x}% ${y}%`}
function rmapWarm(){RTAX.forEach((a,i)=>{const c=rmapTurn(i,RMAP.c[i]===a[1]?a[3]:a[1]),p=RMAP_IMG[c][0];if(!RMAP.w[p]){RMAP.w[p]=new Image();RMAP.w[p].src=`https://image.tmdb.org/t/p/w300/${p}.jpg`}})}
const rmapTurn=(i,v)=>RMAP.c.slice(0,i)+v+RMAP.c.slice(i+1);
/* 버튼은 그대로 두고 값만 바꿔 자리와 초점이 움직이지 않음 */
function rmapPaint(){const e=document.getElementById('rmap');if(!e)return;const c=RMAP.c,r=RTREP[c],q=s=>e.querySelector(s),n=((ARC.meta||{}).types||{})[c];
 const ph=q('.rm-ph');ph.style.cssText=rmapBg(c);ph.setAttribute('aria-label',r[1]);ph.classList.remove('in');void ph.offsetWidth;ph.classList.add('in');
 q('h3').textContent=RT16[c];q('.rm-who').textContent=`${r[1]} 《${r[0]}》`;
 e.querySelectorAll('[data-act="rmap"]').forEach(b=>{const on=c[+b.dataset.i]===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 const go=q('.ds-btn');go.dataset.k=c;go.textContent=n?`배역 ${fmt(n)}개 보기`:'이 결의 배역 보기';rmapWarm()}
if(RMAP_ON){arcMapSheet=function(cur){RMAP.c=RT16[cur]?cur:RT16[ARC.type]?ARC.type:'WDMG';
 dSheet('배역 지도',`<div id="rmap"><div class="rm-st"><div class="rm-ar"><span class="rm-ph nc-keep" role="img"></span><div class="rm-nm" aria-live="polite"><h3></h3><p class="rm-who no-xl"></p></div></div></div>${RTAX.map(([l,a,al,b,bl],i)=>`<div class="rm-tg" role="group" aria-label="${l}">${[[a,al],[b,bl]].map(([v,t])=>`<button type="button" data-act="rmap" data-i="${i}" data-v="${v}">${t}</button>`).join('')}</div>`).join('')}<button type="button" class="ds-btn wide" data-act="arc-type"></button></div>`);
 rmapPaint();if(!ARC.meta)arcMeta().then(rmapPaint).catch(()=>{})};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rmap"]');if(!b)return;const c=rmapTurn(+b.dataset.i,b.dataset.v);if(c===RMAP.c)return;RMAP.c=c;rmapPaint();try{track('arc_map',{m:{c}})}catch(x){}})}
