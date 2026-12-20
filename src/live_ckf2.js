/* 12/19 촉 틀 개편(시안 15-3): 사진 위 버튼을 없애고, 고르기와 걸기를 사진 아래 고정 줄로.
   카드 사진의 반쪽을 한 번 누르면 그쪽을 고름(넓어지며 컬러, 다른 쪽 흑백), 같은 쪽을 한 번 더 누르거나 주 버튼으로 걸기.
   줄: 걸 포인트 칩과 "맞히면 +NP", 둥근 ✕(관심 없어요, 다음 촉), 주 버튼 "<이름>에 30P", 둥근 ›(자세히 보기).
   예/아니오 촉은 사진이 한 장이라 두 답을 칩으로 고름. 걸기는 상세 화면과 같은 처리(ckgo)를 부르고 결과 화면으로. 되돌리기 CKF2_ON=false */
const CKF2_ON=true,CK2={id:0,k:null};
function ck2Cur(){try{const s=ckSorted();return s[Math.max(0,Math.min(CK.i,s.length-1))]||null}catch(e){return null}}
function ck2Nm(m,k){return String(ckLab(m,k)||'').replace(/\s*\([^)]*\)\s*$/,'').trim()}
function ck2Act(m){if(CK2.id!==+m.id){CK2.id=+m.id;CK2.k=null}
 const t=ckType(m),k=CK2.k,pts=PROF?+PROF.points||0:null,s=CK.stake||30,o=k?pmOdds(m,k,s):0,n=ckSorted().length;
 const chips=[10,30,50].map(v=>`<button class="ds-chip${s===v?' on':''}" data-act="ckstake" data-v="${v}"${pts!=null&&pts<v?' disabled':''}>${v}P</button>`).join('');
 const yn=t==='yn'?`<div class="ck2-yn">${['a','b'].map(x=>`<button class="ds-chip${k===x?' on':''}" data-act="ck2pick" data-k="${x}">${esc(ck2Nm(m,x))}</button>`).join('')}</div>`:'';
 const main=k?`<button class="ds-btn wide ck2-go" data-act="ck2go">${esc(ck2Nm(m,k))}${t==='yn'?'':'에'} ${s}P</button>`:`<button class="ds-btn wide ck2-go" disabled>${t==='yn'?'답을 골라 주세요':'한 쪽을 골라 주세요'}</button>`;
 return `<div class="ck-nav ck2">${yn}<div class="ck2-st">${chips}<span class="ck2-o">${k?`맞히면 +${Math.round(s*o)}P`:`<b class="num">${CK.i+1}</b> / ${n}`}</span></div>
 <div class="ck2-row"><button class="ds-btn round sec" data-act="cknext" aria-label="관심 없어요, 다음 촉">✕</button>${main}<button class="ds-btn round sec" data-act="ckopen" data-id="${+m.id}" aria-label="자세히 보기">›</button></div></div>`}
if(CKF2_ON){const f=ckListHTML;ckListHTML=function(){let h=f.apply(this,arguments);const m=ck2Cur();if(!m||h.indexOf('ck-deck')<0)return h;
  h=h.replace(/<div class="ck-bts">[\s\S]*?<\/div><\/div><\/article>/,'</div></article>').replace(/<div class="ck-nav">[\s\S]*?<\/div>\s*<\/div>\s*$/,ck2Act(m)+'</div>');
  if(CK2.k)h=h.replace('<article class="ck-hero"',`<article class="ck-hero pk pk-${CK2.k}"`);return h};
 document.addEventListener('click',e=>{if(VSMODE!=='pm')return;
  const hero=e.target.closest('.ck-deck .ck-hero');const b=e.target.closest('[data-act="ck2pick"],[data-act="ck2go"]');
  const box=document.getElementById('duel');if(!box)return;
  if(hero&&!b){const m=ck2Cur();if(!m||ckType(m)==='yn')return;e.preventDefault();e.stopImmediatePropagation();
   const r=hero.getBoundingClientRect(),k=(e.clientX-r.left)<r.width/2?'a':'b';
   if(CK2.id===+m.id&&CK2.k===k){ck2Go(m,box);return}CK2.id=+m.id;CK2.k=k;try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}ckPaint(box);track&&track('ck2_pick',{m:{id:+m.id}});return}
  if(!b)return;e.preventDefault();e.stopImmediatePropagation();const m=ck2Cur();if(!m)return;
  if(b.dataset.act==='ck2pick'){CK2.id=+m.id;CK2.k=b.dataset.k;ckPaint(box);return}
  ck2Go(m,box)},true);
 function ck2Go(m,box){if(!CK2.k)return;CK.v='det';CK.cur=+m.id;CK.side=CK2.k;PM.done=null;const t=document.createElement('button');t.dataset.act='ckgo';t.hidden=true;box.appendChild(t);t.click();t.remove();CK2.k=null;CK2.id=0;track&&track('ck2_go',{m:{id:+m.id}})}
}
