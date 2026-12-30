/* @load 20261230-0500 데스크탑 여섯 유형 전체 검수(12/29 David): 옛 화면으로 떨어지던 주소와 VS 첫 대결, 검색 빈 화면
   규칙은 docs/rules/2026-12-30-desktop-six-check.md */
/* 1) 휴대폰 화면만 있던 주소를 데스크탑의 같은 뜻 화면으로. 판 주소 뒤의 vote, team, info는 그 판으로 */
function u64Hash(h){if(!dtTry(dtSize,false))return '';const m=/^([a-z0-9_-]+)\/(vote|team|info)$/i.exec(h);if(m&&!/^(a|u|w|f|s|hit|role|cf|agent|season|save|open)$/.test(m[1]))return m[1];
 return {cf:'vs',rank:'actors',fad:'works'}[h]||''}
{const h=u64Hash(location.hash.slice(1));if(h)history.replaceState(history.state,'','#'+h);
 window.addEventListener('hashchange',e=>{const t=u64Hash(location.hash.slice(1));if(t){e.stopImmediatePropagation();hashGo(t)}},true)}
/* 2) VS 한판 첫 대결이 옛 배치로 그려지던 것: 데스크탑이 켜지기 전에 그린 대결도 새 배치로 */
function u64Vs(){try{const v=document.querySelector('#duel>.vsf:not(.u6v):not(.pm)');if(v&&DUEL&&VSMODE!=='pm'&&u6St())u6Vs()}catch(e){console.warn('u64',e)}}
if(U63){const d=document.getElementById('duel');if(d)new MutationObserver(u64Vs).observe(d,{childList:true});
 {const f=dtPaint;dtPaint=function(){const r=f.apply(this,arguments);u64Vs();dtTry(u64Fv);return r}}}
/* 3) 내 최애 이름 줄: 왼쪽 사진 칸의 사선에 잘리지 않는 폭까지만 쓰고 다음 줄로 */
function u64Fv(){const R=document.querySelector('#dtM>.s8.fav'),n=R&&R.querySelector('.s8-fv'),q=R&&R.querySelector('.s8-p[data-p="1"]');if(!n||!q)return;
 const H=s8Hh(),k=[DT.W,H,n.childElementCount,q.style.left].join();if(n._k===k)return;n._k=k;const w=Math.max(120,parseFloat(q.style.left)-26);if(w<n.scrollWidth+200){n.style.maxWidth=w+'px';s8Slant(n.closest('.s8-fl'))}}
/* 4) 검색어가 없을 때: 요즘 소식이 많은 배우와 작품 */
const U64={s:null,q:0};
async function u64Sug(){if(U64.q)return;U64.q=1;const [A,C,B]=await Promise.all([fsSug().catch(()=>[]),rpc('pick3_suggest',{p_kind:'role',p_lim:12}).catch(()=>[]),rpc('pick3_suggest',{p_kind:'work',p_lim:12}).catch(()=>[])]);U64.s={people:(A||[]).filter(x=>c2Ph(x.name)).map(x=>({n:x.name,id:x.pid,p:c2Ph(x.name)})),works:(B||[]).filter(x=>x.key&&x.img).map(x=>({k:x.key,t:x.title,p:x.img})),roles:(C||[]).filter(x=>x.rid&&x.img).map(x=>({id:x.rid,ch:x.ch,t:x.title,po:x.img}))};dtTry(dtPaint)}
function srHintH(box){u64Sug();const d=U64.s;if(!d||!d.people.length)return '';
 const sec=(k,l)=>d[k].length?`<section class="sr-r im" data-g="${k}"><h2>${l}</h2><div class="sr-i arc-sg">${d[k].slice(0,9).map((x,i)=>srCard(k,x,i)).join('')}</div></section>`:'';
 return box('mix hint',`<div class="s8-v sr-ld k-menu" aria-hidden="true"></div><div class="s8-t1 sr-lt"><h1 class="s8-n3">무엇을<br>찾으세요?</h1><p>배우, 작품, 배역</p></div>`+sec('people','배우')+sec('works','작품')+sec('roles','배역'))}
/* 5) 빈 책장: 지금 많이 고르는 작품 넷을 꽂힐 책처럼. 누르면 그 작품 배역 투표로 */
function u64Shf(){const L=[...TOPICS].filter(t=>hubPoster(t)).sort((p,q)=>c2Heat(q)-c2Heat(p)).slice(0,4);return L.length<4?'':`<div class="u64-bk"><h2>요즘 많이 고르는 작품</h2><div>${L.map(t=>`<button type="button" data-u64="${esc(t.id)}"><img src="${esc(hubPoster(t))}" alt=""><b>${esc(t.title)}</b></button>`).join('')}</div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-u64]');if(b)hashGo(b.dataset.u64)})
