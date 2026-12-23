/* @load 20261223-0730 누를 수 있는 것과 없는 것의 모양(src/live_press.css). 기본 켬, ?press=0이면 끄고 ?press=1이면 다시 켬(기기에 기억) */
const PRESS_ON=true; /* 모두에게 끄려면 false */
(()=>{try{const q=new URLSearchParams(location.search).get('press');if(q==='0')localStorage.setItem('dc_press','0');if(q==='1')localStorage.removeItem('dc_press');if(!PRESS_ON||localStorage.getItem('dc_press')==='0')document.documentElement.classList.add('nopress')}catch(e){}})();
