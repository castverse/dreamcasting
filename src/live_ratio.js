/* @load 20261222-1500 사진 칸 비율 고정(12/22 David: 화면 밀림 해결). live_ratio.css와 함께 */
/* 주소로 바로 들어온 화면(배우, 판)은 뒤로 칩이 1초쯤 뒤에 붙으며 본문이 38px 밀렸음. 첫 화면을 덮은 빈 틀(#bootCv)이 걷히기 전에 미리 자리를 잡음 */
(function(){let n=0;const iv=setInterval(()=>{const cv=document.getElementById('bootCv');if(!cv||cv.classList.contains('off')||++n>60){clearInterval(iv);return}try{ui2Paint()}catch(e){}},120)})();
try{if(localStorage.getItem('dc_ap2')!=='0')document.documentElement.classList.add('r-ap2')}catch(e){}
