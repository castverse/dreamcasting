/* @load 20261222-2300 작품 액자(live_frame.css): 화면에서 먼 카드는 입체와 번지는 빛을 쉬게 함(.fo). 긴 목록에서 휴대폰이 버벅이지 않게 */
(function(){if(typeof IntersectionObserver!=='function')return;
 const io=new IntersectionObserver(L=>L.forEach(e=>e.target.classList.toggle('fo',!e.isIntersecting)),{scrollMargin:'240px',rootMargin:'240px'});
 const see=n=>{if(n.nodeType!==1)return;if(n.matches('.arc-c.w'))io.observe(n);else if(n.firstElementChild)n.querySelectorAll('.arc-c.w').forEach(c=>io.observe(c))};
 new MutationObserver(M=>M.forEach(m=>{m.addedNodes.forEach(see);m.removedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches('.arc-c.w'))io.unobserve(n);else if(n.firstElementChild)n.querySelectorAll('.arc-c.w').forEach(c=>io.unobserve(c))}})})).observe(document.body,{childList:true,subtree:true})})();
