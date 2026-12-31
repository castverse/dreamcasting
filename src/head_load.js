/* 배포가 퍼지는 몇 초 동안 새 index.html이 부르는 파일을 아직 옛 버전인 서버가 404로 답하는 일이 있음(12/27, 글자만 나온 화면).
   그 404는 브라우저에 1년 캐시되므로(_headers) 새로 고침으로도 낫지 않음. 주소에 ?r=를 붙여 받을 때까지 다시 부름. build.py가 <head>에 넣음 */
(function(){var D=document,R=D.documentElement,msg=null,t0=0;
 function say(on){if(on&&!msg){msg=D.createElement('div');msg.setAttribute('role','status');msg.style.cssText='position:fixed;left:0;right:0;top:45%;text-align:center;color:#fff;font:700 16px sans-serif;z-index:2147483647;visibility:visible';msg.textContent='새 버전을 받는 중이에요';R.appendChild(msg)}else if(!on&&msg){msg.remove();msg=null}}
 function again(url,css,n,at){var e=D.createElement(css?'link':'script');url=url.split('?')[0];
  if(css){e.rel='stylesheet';e.href=url+'?r='+Date.now()}else e.src=url+'?r='+Date.now();e.setAttribute('data-r',n);
  e.onload=function(){if(css){R.style.visibility='';R.style.background=''}say(false)};
  /* 실패한 자리 바로 뒤에: 스타일 순서가 바뀌지 않게 */if(at&&at.isConnected)at.after(e);else D.head.appendChild(e)}
 addEventListener('error',function(ev){var e=ev.target,css=e&&e.tagName==='LINK',url=e&&(css?e.href:e.tagName==='SCRIPT'?e.src:'');
  if(!url||url.indexOf('/assets/app/app.')<0)return;var n=+(e.getAttribute('data-r')||0)+1;
  if(css){R.style.visibility='hidden';R.style.background='#000'}
  if(!t0)t0=Date.now();if(Date.now()-t0>3000)say(true);
  if(n>90){if(msg)msg.textContent='화면을 받지 못했어요. 잠시 뒤 다시 열어 주세요';return}
  setTimeout(function(){again(url,css,n,e)},n===1?0:Math.min(300*n,2000))},true)})();
