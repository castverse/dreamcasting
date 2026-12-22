/* @load 20261222-2010 화면을 옮긴 뒤 늦게 온 것과 알림 자리(12/22 재점검 3번, 7번) */
/* 배우나 유저 페이지를 받는 동안 다른 화면으로 옮기면 PAGE가 비는데, 늦게 온 페이지나 오류를 그 화면 위에 그려 "Cannot set properties of null"이 보였음. 페이지를 완전히 떠났으면(PAGE 없음) 그리지 않음 */
(function(){const f=showPage;showPage=function(){if(!PAGE)return;return f.apply(this,arguments)}})();
/* 리그: 알림이 주 버튼과 "한 번 더 누르면 자리를 비워요" 버튼을 덮지 않게 그 버튼 줄 바로 위로 올림 */
(function(){const f=toast;toast=function(){const r=f.apply(this,arguments);try{const e=document.getElementById('toast');e.style.removeProperty('bottom');
 /* 시트가 닫히는 중이면 뒤에 있는 주 버튼 줄이 곧 나오므로 두 줄을 모두 봄 */
 for(let k=0;k<2;k++){const T=e.getBoundingClientRect(),y=Math.min(...[...document.querySelectorAll('.fl-ss-b,#flView .fl2-row')].map(x=>x.getBoundingClientRect()).filter(q=>q.width&&q.top<T.bottom&&q.bottom>T.top).map(q=>q.top));
  if(!isFinite(y)||y<T.height+60)break;e.style.setProperty('bottom',Math.round(innerHeight-y+8)+'px','important')}}catch(x){}return r}})();
/* VS 한판: 화면이 아직 숨겨져 있거나 글꼴이 늦게 오면 사진 칸을 원래 크기(300)로 그려 짧은 휴대폰에서 아래 버튼을 덮고, 고르는 순간 줄어들었음. 고르기 전에 칸 크기가 달라지면 그때 다시 맞춤(고른 뒤에는 사진 크기를 바꾸지 않는 규칙 그대로) */
(function(){if(typeof ResizeObserver==='undefined')return;let on=null,w=0;const idle=v=>v.isConnected&&!v.querySelector('.hi,.win,.lose,.xk-res')&&DUEL&&!DUEL.res&&!DUEL.hi&&!DUEL.hi2;
 const fit=()=>{const v=on;if(!v||!idle(v)||!v.getClientRects().length)return;const c=v.querySelector('.fight,.xk-pair,.xk-po');if(!c)return;const h=c.getBoundingClientRect().height;vsBarFit();if(Math.abs(c.getBoundingClientRect().height-h)<2)return;VSFIT.k='';renderDuel()};
 const ro=new ResizeObserver(()=>{cancelAnimationFrame(w);w=requestAnimationFrame(fit)});
 const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const v=document.querySelector('#duel .vsf');if(v&&v!==on){if(on)ro.unobserve(on);on=v;ro.observe(v)}}catch(e){}return r}})();
/* VS 배역 대결: 첫 탭으로 다시 그린 순간 제목이 잘려 보이지 않게, 그리자마자 한 번 더 맞춤(공유 버튼이 붙은 뒤의 폭으로) */
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{vhFit(document.getElementById('duel'))}catch(e){}return r}})();
/* 되돌리기 알림은 표를 낸 화면에서만. 다른 탭으로 옮기면 그 화면 버튼을 덮지 않게 바로 닫음 */
(function(){const f=showUndo;showUndo=function(){const r=f.apply(this,arguments),v=curView();const el=document.getElementById('undoBar');if(!el)return r;
 if(UNDO_MO)UNDO_MO.disconnect();UNDO_MO=new MutationObserver(()=>{if(curView()===v&&!document.body.classList.contains('rt-on'))return;UNDO_MO.disconnect();clearTimeout(UNDO_T);el.classList.remove('on')});UNDO_MO.observe(document.body,{attributes:true,attributeFilter:['data-view','class']});return r}})();
var UNDO_MO,VSB_RE=0;
/* VS: 글꼴이 늦게 와 사진 칸이 한 번 더 줄었으면 그 크기를 기억함. 옛 크기를 다시 쓰면 고르는 순간 사진이 커졌음 */
(function(){const f=vsBarFit;vsBarFit=function(){const r=f.apply(this,arguments);try{const d=DUEL,v=document.querySelector('#duel .vsf');if(!d||!v||!VSFIT.v||d.res||v.querySelector('.win,.lose,.xk-res:not(.vs-ph)'))return r;
 if(VSFIT.k!==[d.kind||'',d.pk||'',d.tg||'',d.t0||'',d.tid||'',d.rid||''].join('|'))return r;const f0=VSFIT.v.f,q=s=>v.querySelector(s),fg=q('.fight.chem2'),xp=q('.xk-pair'),xo=q('.xk-po'),fi=q('.fight:not(.chem2)');
 VSFIT.v={chh:fg&&fg.style.getPropertyValue('--chh'),xkh:xp&&xp.style.getPropertyValue('--xkh'),xo:xo&&xo.style.height,f:fi&&fi.style.height};
 /* 배역 대결은 칸 높이로 사진 배율을 정하므로 높이가 바뀌면 고르기 전에 한 번 다시 그림 */
 if(fi&&f0&&f0!==VSFIT.v.f&&!v.querySelector('.hi')&&!VSB_RE){VSB_RE=1;requestAnimationFrame(()=>{try{if(DUEL===d&&!d.res&&!document.querySelector('#duel .hi,#duel .win'))renderDuel()}finally{setTimeout(()=>VSB_RE=0,400)}})}}catch(e){}return r}})();
