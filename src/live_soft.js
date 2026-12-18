/* 12/18 David: 말랑 위젯 스킨(src/live_soft.css). 기본 켬, ?soft=0이면 끄고 ?soft=1이면 다시 켬(기기에 기억) */
(()=>{try{const q=new URLSearchParams(location.search).get('soft');if(q==='0')localStorage.setItem('dc_soft','0');if(q==='1')localStorage.removeItem('dc_soft');if(localStorage.getItem('dc_soft')==='0')document.documentElement.classList.add('nosoft')}catch(e){}})();
