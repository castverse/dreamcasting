/* ================= 작품 탭: 넷플릭스식 선반 (히어로 한 장 + 가로 줄) ================= */
var EXCAT=null;
function shPoster(t){return t.work&&(t.work.poster||t.work.backdrop)||tPoster(t)||''}
function renderShelves(){}/* 본문은 live_c2.js */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="excat"]');if(!b)return;EXCAT=b.dataset.c||null;renderShelves();scrollTo({top:0})});

/* 작품 상세 헤더를 포스터 히어로로 */
function topicHero(){const th=document.querySelector('#topicView .th'),t=typeof topic==='function'&&topic();if(!th||!t)return;const b=tBack(t);th.classList.add('hero');if(b)th.style.setProperty('--hb',`url('${b}')`);else th.style.removeProperty('--hb');const pp=tPoster(t);if(pp)th.style.setProperty('--hp',`url('${pp}')`);else th.style.removeProperty('--hp')}
