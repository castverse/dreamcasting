/* ================= 12/2 화면 정리 묶음 =================
   배우 탭 검색창: 작품 탭과 같은 자리(맨 위 머리 영역), 같은 모양. 치는 대로 찾고, 결과는 탭 맨 위에 */
(function(){const ah=$('#acHub');if(!ah||$('#as'))return;
 ah.insertAdjacentHTML('beforebegin',`<form class="gsearch xsearch" id="as" data-act="acq" role="search"><label><span style="position:absolute;left:-9999px">배우 이름으로 찾기</span><input type="search" id="acQ" maxlength="20" placeholder="배우 이름으로 찾기" autocomplete="off"></label></form>`);
 let t=0;$('#acQ').addEventListener('input',e=>{clearTimeout(t);const v=e.target.value.trim();if(v.length===1)return;t=setTimeout(()=>{const f=$('#as');f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}))},350)})})();
(function(){const f=acRender;acRender=function(){const r=f.apply(this,arguments);const box=$('#acHub');if(!box)return r;
 box.querySelectorAll('form.ac-q').forEach(x=>x.remove());
 const res=[...box.querySelectorAll(':scope > .ac-sec')].find(s=>{const h=s.querySelector('h3');return h&&h.textContent==='찾은 배우'});if(res&&box.firstElementChild!==res)box.insertBefore(res,box.firstElementChild);
 const i=$('#acQ');if(i&&document.activeElement!==i&&i.value!==AC.q)i.value=AC.q||'';return r}})();

/* ---------- 배우 사진과 포스터는 자르지 않고 통째로(남는 자리는 같은 사진을 흐리게). VS 한판, 캐스팅 팀 사진은 예외(지금처럼 꽉 채움) ---------- */
const NC_SKIP='#duel,#cfDuel,.vsx,.hb-duel,.vsf,.team,.tm,.dk-team,.c2team,.isl-pill,canvas';
const ncPseudo=el=>['::before','::after'].some(x=>{const c=getComputedStyle(el,x).content;return c&&c!=='none'&&c!=='normal'});
const ncTmdb=u=>/image\.tmdb\.org\/t\/p\//.test(u||'');
function ncImg(img){if(img.dataset.nc)return;img.dataset.nc='1';if(img.closest(NC_SKIP))return;if(!ncTmdb(img.currentSrc||img.src))return;
 const p=img.parentElement;if(!p)return;const r=img.getBoundingClientRect();if(r.width&&r.width<40)return;
 if(getComputedStyle(img).objectFit!=='cover')return;
 img.classList.add('nc-img');if(ncPseudo(p))return;
 if(getComputedStyle(p).position==='static')p.style.position='relative';p.classList.add('nc-box');p.style.setProperty('--nb',`url("${(img.currentSrc||img.src).replace(/"/g,'%22')}")`)}
function ncBg(el){if(el.dataset.nc)return;el.dataset.nc='1';if(el.closest(NC_SKIP))return;const m=/url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage||'');if(!m||!ncTmdb(m[1]))return;
 const cs=getComputedStyle(el);if(cs.backgroundSize!=='cover'&&!/cover/.test(cs.background))return;if(el.offsetWidth&&el.offsetWidth<40)return;
 if(ncPseudo(el)){el.style.setProperty('background-size','contain','important');el.style.setProperty('background-repeat','no-repeat','important');el.style.setProperty('background-position','center','important');el.style.setProperty('background-color','#141414');return}
 if(cs.position==='static')el.style.position='relative';el.classList.add('nc-bg');el.style.setProperty('--nb',`url("${m[1].replace(/"/g,'%22')}")`)}
function ncScan(root){(root||document).querySelectorAll('img:not([data-nc])').forEach(i=>{if(i.complete)ncImg(i);else i.addEventListener('load',()=>ncImg(i),{once:true})});
 (root||document).querySelectorAll('[style*="background-image"]:not([data-nc])').forEach(ncBg)}
let NC_T=0;new MutationObserver(()=>{clearTimeout(NC_T);NC_T=setTimeout(()=>ncScan(document.body),120)}).observe(document.body,{childList:true,subtree:true});
setTimeout(()=>ncScan(document.body),800);
