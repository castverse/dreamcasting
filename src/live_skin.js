/* @load 20261223-0600 모든 탭 나 탭 재질(src/live_skin.css). 기본 켬, ?skin=0이면 끄고 ?skin=1이면 다시 켬(기기에 기억) */
const SKIN_ON=true; /* 모두에게 끄려면 false */
(()=>{try{const q=new URLSearchParams(location.search).get('skin');if(q==='0')localStorage.setItem('dc_skin','0');if(q==='1')localStorage.removeItem('dc_skin');if(!SKIN_ON||localStorage.getItem('dc_skin')==='0')document.documentElement.classList.add('nosk')}catch(e){}})();
