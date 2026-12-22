/* @load 20261222-2000 VS 한판 작품 광고 고르기 버튼, 사선 무대(12/22 David C안)
   사선 카드 두 장의 바탕을 그림(글자와 누르기는 기존 .xk-o 버튼 그대로). 모양과 색은 live_vsad.css */
const VSAD_BG='<svg class="va-bg" viewBox="0 0 354 142" preserveAspectRatio="none" aria-hidden="true"><path class="va-a" d="M20 1H199Q205 1 203.5 6L149 137Q147 141 142 141H20Q1 141 1 122V20Q1 1 20 1Z"/><path class="va-b" d="M334 141H155Q149 141 150.5 136L205 5Q207 1 212 1H334Q353 1 353 20V122Q353 141 334 141Z"/></svg>';
(function(){const f=xkRender;xkRender=function(box){const r=f.apply(this,arguments);
 const o=box&&box.querySelector('.xk-ad .xk-ops');if(o&&!o.querySelector('.va-bg')){o.insertAdjacentHTML('afterbegin',VSAD_BG);o.querySelectorAll('.xk-o').forEach(b=>{b.dataset.noprs='1';b.setAttribute('aria-pressed',b.matches('.hi,.win'))})}
 /* 처음 열 때 화면이 가려진 채 그려지면 포스터 높이가 맞춰지지 않아 연속 기록 줄이 아래 버튼과 겹쳤음. 칸이 보이게 되면 다시 맞춤 */
 if(o&&typeof ResizeObserver==='function'){new ResizeObserver((e,ob)=>{if(!o.isConnected)return ob.disconnect();if(o.offsetParent)vsBarLater()}).observe(o);[400,1200].forEach(t=>setTimeout(()=>{if(o.isConnected)vsBarLater()},t))}
 return r}})();
