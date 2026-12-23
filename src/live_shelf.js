/* @load 20261222-2330 내 도감 = 소장 선반(12/22 David, 시안 28 C안). 규칙은 docs/rules/2026-12-22-my-shelf.md
   내가 캐스팅한 작품이 책등으로 꽂히고, 누르면 표지로 돌아 나오며 그 작품에서 캐스팅한 배역이 아래에 섬. 예전 화면은 live_arc.js arcMinePaint. 되돌리기 SHF_ON=false */
const SHF_ON=true;
const SHF={k:null,L:[],h:0,w:50};
/* 서버가 shelf를 주지 않으면(함수 반영 전) 작품만 꽂음 */
function shfList(d){return (d.shelf||(d.works||[]).map(x=>({k:x.k,t:x.t,p:x.p,y:'',s:x.s,r:[]}))).map(x=>({...x,r:x.r||[]}))}
const shfT=t=>String(t||'').replace(/\s*[:(].*$/,'').trim()||String(t||'');
/* 한글은 한 글자씩 세워 쓰고, 영어와 긴 제목은 책등처럼 눕혀 씀 */
function shfSpine(t){const s=shfT(t);return /^[가-힣0-9\s]+$/.test(s)&&s.length<=8?`<b class="v">${s.split('').map(c=>`<i>${c===' '?'':esc(c)}</i>`).join('')}</b>`:`<b class="h">${esc(s)}</b>`}
/* 책 한 권(12/22 David, 시안 32 B안): 천 책등(금박 줄, 포스터 조각, 금박 제목, 연도)과 표지. 누르면 책장에서 돌아 나와 표지가 보임
   f(서버 poster_face): x, y, w 얼굴 가운데와 폭(포스터 비율), c 천 색, r 포스터 가로/세로. 얼굴이 없으면 포스터 전체를 작게, f가 없으면 제목으로 정한 색 */
const SHF_C=['#24402f','#27343f','#5c2048','#6b2a24','#3a2b18','#1f3f58'];
const SHF_PW=34,SHF_PH=46;
const SHF_LEAF='<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 32V8M12 2c3 1 3 4 2 5 3 0 4 3 2 5 3 1 3 4 1 5 2 2 1 5-1 5-1 2-3 2-4 2s-3 0-4-2c-2 0-3-3-1-5-2-1-2-4 1-5-2-2-1-5 2-5-1-1-1-4 2-5zM12 14l3-2M12 18l-3-2"/></svg>';
function shfClr(x){const c=x.f&&x.f.c;if(/^#[0-9a-f]{6}$/i.test(c||''))return c;let h=0;for(const ch of String(x.t||''))h=(h*31+ch.charCodeAt(0))>>>0;return SHF_C[h%SHF_C.length]}
/* 얼굴이 칸 폭의 56%가 되게 맞추되, 포스터가 칸을 꼭 덮고 밖으로 나가지 않게 */
function shfPlate(x){const u=arcPo(x.p);if(!u)return `<i class="shf-lf">${SHF_LEAF}</i>`;const f=x.f||{},r=+f.r||2/3;let W=SHF_PW,H=W/r,l=0,t=0,ph=Math.round(Math.min(H,SHF_PH+6));
 if(f.w>0){ph=SHF_PH;W=Math.max(SHF_PW,ph*r,Math.min(SHF_PW*.56/f.w,SHF_PW*5));H=W/r;l=Math.min(0,Math.max(SHF_PW-W,SHF_PW/2-W*f.x));t=Math.min(0,Math.max(ph-H,ph*.47-H*f.y))}
 return `<i class="shf-pl" style="height:${ph}px"><i class="nc-keep" style="background-image:url('${esc(u.replace(/'/g,'%27'))}');background-size:${W.toFixed(1)}px ${H.toFixed(1)}px;background-position:${l.toFixed(1)}px ${t.toFixed(1)}px"></i></i>`}
function shfBook(x,on,i){const u=arcPo(x.p),s=shfT(x.t),n=[...s].reduce((a,c)=>a+(c===' '?.42:1),0),r=(x.f&&+x.f.r)||2/3;
 return `<button type="button" class="shf-b${on?' on':''}${x.p?'':' np'}" data-act="shf-b" data-k="${esc(x.k)}" aria-pressed="${on}" aria-label="${esc(x.t)}${x.y?', '+esc(x.y)+'년':''}" style="--c:${shfClr(x)};--r:${r};--n:${n.toFixed(1)};--dh:${[0,4,1,7,2,5][i%6]}px"><span class="shf-bx"><span class="shf-sp"><i class="shf-tx1"></i>${shfPlate(x)}${shfSpine(x.t)}<em>${esc(x.y||'')}</em></span><span class="shf-cv"><i class="shf-tx2"></i>${u?`<i class="shf-po nc-keep"${arcBg(ckSz(u,'w500'))}></i>`:`<span class="shf-np">${SHF_LEAF}<b>${esc(x.t)}</b></span>`}</span></span></button>`}
function shfNow(x){const n=x.r.length,km=/^(movie|tv):(\d+)$/.exec(x.k||''),go=km?`data-act="arc-w" data-m="${km[1]}" data-id="${km[2]}"`:x.tid?`data-act="arc-go" data-h="${esc(x.tid)}"`:'';
 const say=n?`배역 ${n}개를 캐스팅했어요`:x.s?'별점을 남긴 작품이에요':'캐스팅한 작품이에요';
 return `<div class="shf-now${n>2?' many':''}">${n?`<div class="shf-rs">${x.r.map(r=>`<a class="shf-r" href="#role/${+r.id}"><span class="shf-ar"><i class="ph"${arcBg(arcFace(r.n,r.p))}></i></span><b>${esc(chS(r.ch||''))}</b></a>`).join('')}</div>`:''}<div class="shf-tx"><b>${esc(x.t)}</b><span>${say}${x.s?`<br>내 별점 <em class="ds-num">${(x.s/20).toFixed(1)}</em>`:''}</span>${go?`<button type="button" ${go}>작품 보기 ›</button>`:''}</div></div>`}
function shfGrain(d){const T=Object.keys(RT16),n=T.filter(c=>d.types[c]).length,no=T.find(c=>!d.types[c]);
 return `<button type="button" class="shf-gr" ${no?`data-act="arc-type" data-k="${no}"`:'data-act="arc-all" data-k="types"'}><span><span>배역의 결 <b class="ds-num">${n}</b><small> / 16</small></span><small class="go">${no?'아직 못 만난 결 보기':'배역 지도 보기'} ›</small></span><span class="shf-br" aria-hidden="true">${T.map((_,i)=>`<i${i<n?' class="on"':''}></i>`).join('')}</span></button>`}
function shfHTML(d){const L=SHF.L,cur=L.find(x=>x.k===SHF.k)||L[0],cast=L.every(x=>x.r.length);
 if(!cur)return `<header class="shf-hd"><h1>내 선반 <b class="ds-num">0</b><small> 편</small></h1></header><div class="shf-row none"><span class="shf-e big"><b>첫 작품이<br>꽂힐 자리</b></span>${'<span class="shf-e"></span>'.repeat(3)}</div><i class="shf-bd" aria-hidden="true"></i><div class="shf-now none"><p>배역을 캐스팅하면 그 작품이 선반에 꽂히고, 캐스팅한 배역이 여기에 서요</p><button type="button" class="ds-btn wide" data-act="shf-go">첫 배역 캐스팅하기</button></div>${shfGrain(d)}`;
 return `<header class="shf-hd"><h1>${cast?'내가 캐스팅한 작품':'내가 만난 작품'} <b class="ds-num">${L.length}</b><small> 편</small></h1>${d.pn?`<button type="button" data-act="arc-all" data-k="people">배우 ${d.pn}명 ›</button>`:''}</header><div class="shf-row">${L.map((x,i)=>shfBook(x,x===cur,i)).join('')}${L.length<4?'<span class="shf-e" aria-hidden="true"></span>'.repeat(4-L.length):''}</div><i class="shf-bd" aria-hidden="true"></i>${shfNow(cur)}${shfGrain(d)}`}
/* 선반 높이를 재서 책 높이(--bh)와 책등 폭(--sw)을 정함. 펼친 표지는 포스터 비율 그대로라 어느 기기에서도 잘리지 않음 */
function shfFit(){const r=document.querySelector('#arc .shf-row');if(!r)return;const h=r.clientHeight,w=r.clientWidth;if(!h||!w)return;const H=Math.min(h-22,Math.round((w-40)*.58*1.5));if(H!==SHF.h||!r.style.getPropertyValue('--bh')){SHF.h=H;const n=Math.max(4,SHF.L.length)-1;SHF.w=Math.round(Math.min(62,Math.max(50,(w-28-H*.63-32)/n-1)));r.style.setProperty('--bh',H+'px');r.style.setProperty('--sw',SHF.w+'px')}}
function shfSee(sm){const r=document.querySelector('#arc .shf-row'),b=r&&r.querySelector('.on');if(!b)return;const w=Math.round(SHF.h*.63+32),bs=[...r.querySelectorAll('.shf-b')],i=bs.indexOf(b),x=Math.max(0,i*(SHF.w+1)-Math.max(0,(r.clientWidth-w-28)/2));if(sm&&!matchMedia('(prefers-reduced-motion:reduce)').matches)r.scrollTo({left:x,behavior:'smooth'});else r.scrollLeft=x}
function shfPick(k){const x=SHF.L.find(v=>v.k===k),r=document.querySelector('#arc .shf-row');if(!x||!r)return;if(SHF.k===k){const o=document.querySelector('#arc .shf-tx button');if(o)o.click();return}
 SHF.k=k;r.querySelectorAll('.shf-b').forEach(b=>{const on=b.dataset.k===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});const n=document.querySelector('#arc .shf-now');if(n)n.outerHTML=shfNow(x);shfNames(x);shfSee(true);try{track('shelf_pick',{m:{k}})}catch(e){}}
/* 사진이 없는 배우는 이름으로 한 번 더 찾음 */
function shfNames(x){const L=x.r.filter(r=>r.n&&!arcFace(r.n,r.p)).map(r=>r.n);if(!L.length||x._nm||typeof loadNames!=='function')return;x._nm=1;loadNames(L).then(()=>{const n=document.querySelector('#arc .shf-now');if(n&&SHF.k===x.k&&ARC.v==='mine')n.outerHTML=shfNow(x)}).catch(()=>{})}
function shfDraw(e,d){const old=e.querySelector('.shf-row'),sl=old?old.scrollLeft:null;SHF.L=shfList(d);if(!SHF.L.some(x=>x.k===SHF.k))SHF.k=SHF.L.length?SHF.L[0].k:null;
 e.innerHTML=arcSearch()+arcSegHTML('mydex')+`<main class="shf">${shfHTML(d)}</main>`;SHF.h=0;shfFit();if(sl!=null)e.querySelector('.shf-row').scrollLeft=sl;else shfSee(false);const c=SHF.L.find(x=>x.k===SHF.k);if(c)shfNames(c)}
if(SHF_ON&&typeof arcMinePaint==='function'){
 arcMinePaint=async function(e,s){ARC.pk=null;if(ARC.mine)shfDraw(e,ARC.mine);else e.innerHTML=arcSearch()+arcSegHTML('mydex')+'<main class="shf"><p class="arc-e ld">선반을 꺼내는 중</p></main>';
  const was=ARC.mine&&JSON.stringify(ARC.mine);let d=null;try{d=await arcMine(true)}catch(x){}if(s!==ARC.seq)return;if(!d){if(!was)e.innerHTML=arcSearch()+arcSegHTML('mydex')+`<main class="shf">${arcFail()}</main>`;return}
  if(JSON.stringify(d)!==was)shfDraw(e,d)};
 addEventListener('resize',()=>{if(ARC.v==='mine')shfFit()});
 document.addEventListener('click',e=>{const b=e.target.closest('#arc [data-act="shf-b"],#arc [data-act="shf-go"]');if(!b)return;e.preventDefault();e.stopPropagation();if(b.dataset.act==='shf-b')shfPick(b.dataset.k);else hashGo('cast')},true)}
