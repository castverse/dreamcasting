/* ================= 12/2 화면 정리 묶음 =================
   배우 탭 검색창: 작품 탭과 같은 자리(맨 위 머리 영역), 같은 모양. 치는 대로 찾고, 결과는 탭 맨 위에 */
(function(){const ah=$('#acHub');if(!ah||$('#as'))return;
 ah.insertAdjacentHTML('beforebegin',`<form class="gsearch xsearch" id="as" data-act="acq" role="search"><label><span style="position:absolute;left:-9999px">배우 이름으로 찾기</span><input type="search" id="acQ" maxlength="20" placeholder="배우 이름으로 찾기" autocomplete="off"></label></form>`);
 let t=0;$('#acQ').addEventListener('input',e=>{clearTimeout(t);const v=e.target.value.trim();if(v.length===1)return;t=setTimeout(()=>{const f=$('#as');f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}))},350)})})();
(function(){const f=acRender;acRender=function(){const r=f.apply(this,arguments);const box=$('#acHub');if(!box)return r;
 box.querySelectorAll('form.ac-q').forEach(x=>x.remove());
 const res=[...box.querySelectorAll(':scope > .ac-sec')].find(s=>{const h=s.querySelector('h3');return h&&h.textContent==='찾은 배우'});if(res&&box.firstElementChild!==res)box.insertBefore(res,box.firstElementChild);
 const i=$('#acQ');if(i&&document.activeElement!==i&&i.value!==AC.q)i.value=AC.q||'';return r}})();
