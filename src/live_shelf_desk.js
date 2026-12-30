/* @load 20261228-0800 내 도감 데스크탑: 사선 층 책장(12/28 David "가로로 계속 늘리지 말고 서랍층을 추가하면 어떨까?"). 규칙은 docs/rules/2026-12-28-shelf-floors.md
   틀(live_s8.js, live_s8c.js)의 내 도감 칸에 S8V.arc.shelf로 얹음. 칸 왼쪽 경계와 같은 8도로 기운 책장이 층층이 쌓이고, 책을 누르면 그 층에서 펼쳐짐.
   글자와 포스터는 똑바로 세움. 펼친 책은 원작 포스터 옆에 주황색 내 캐스팅. 자료와 누르기는 live_shelf.js, live_shelf_pick.js와 같이 씀 */
const SHD={sig:'',G:null};
function shdSig(){return [DT.W,DT.H,SHF.k,SHF.f,...shfList(ARC.mine||{}).map(x=>[x.k,x.r.length,shfOpen(x).length,x.f?1:0].join())].join('|')}
/* 칸 크기를 재서 층 높이, 한 층 권수, 펼친 책 폭을 정함 */
/* 아래 서랍(live_shelf_drawer.js)이 있으면 그 앞판 높이만큼 층을 덜 씀 */
const shdDk=()=>typeof shwOk==='function'&&shwOk();
function shdGeo(b,L){const P=b.closest('.s8-p'),u=s8U(),H=s8Hh(),W=DT.W-(parseFloat(P.style.left)||0),hd=Math.round(Math.max(64,96*u)),hh=H-hd,dk=shdDk()?52:0,sh=hh-dk,pad=Math.round(28*u+6),S1=hh*S8_T,rw=W-S1-pad*2-16;
 const fit=(bh)=>{const pw=Math.round(bh*.64),cw=Math.round(Math.max(150,Math.min(230,bh*.92))),ow=pw+cw+10,sw0=Math.max(44,60*u),n=Math.max(4,Math.min(Math.floor(rw/sw0),Math.floor((rw-ow)/33)));return {bh,pw,cw,ow,n}};
 const mx=Math.max(2,Math.min(4,Math.round(sh/235)));let f=2,g;for(;;f++){g=fit(Math.floor(sh/f)-34);if(f>=mx||Math.ceil((L.length+1)/g.n)<=f)break}
 const R=Math.ceil((L.length+1)/g.n);if(R>f)g=fit(Math.floor(sh/(f+.28))-34);
 return {...g,u,H,W,hd,hh,sh,dk,pad,S1,rw,f,sw:Math.min(rw/g.n,Math.max(44,60*u)*1.35),s2:Math.min(rw/g.n,(rw-g.ow)/g.n)}}
function shdBook(x,on){const u=arcPo(x.p),hit=shfHit(x),fan=shfFan(x),n=[...shfT(x.t)].reduce((a,c)=>a+(c===' '?.42:1),0);
 return `<button type="button" class="shd-b${on?' on':''}${hit?' hit':''}" data-shd="b" data-k="${esc(x.k)}" aria-pressed="${on}" aria-label="${esc(x.t)}${x.y?', '+esc(x.y)+'년':''}${hit?', 적중':''}${fan?', 함께한 팬 있음':''}" style="--c:${shfClr(x)};--n:${n.toFixed(1)}">${fan?'<i class="shf-rb"></i>':''}<span class="shf-sp"><i class="shf-tx1"></i>${hit&&!u?shfSeal('n'):shfPlate(x)}${shfSpine(x.t)}${hit&&u?shfSeal('n'):`<em>${esc(x.y||'')}</em>`}</span></button>`}
function shdOpen(x,G){const R=x.r.filter(r=>r.n),op=shfOpen(x),km=/^(movie|tv):(\d+)$/.exec(x.k||''),mx=Math.max(1,Math.min(3,Math.floor((G.bh-(op.length?122:84))/38))),go=!!km||!!x.tid;
 const say=R.length?'내 캐스팅':x.s?`내 별점 ${(x.s/20).toFixed(1)}`:x.me?'직접 꽂은 작품':'';
 return `<div class="shd-o"><div class="shd-in"><button type="button" class="shd-po" data-shd="w" aria-label="${esc(x.t)} 작품 보기" style="--c:${shfClr(x)}">${x.p?`<img class="nc-keep" src="${esc(ckSz(arcPo(x.p),G.bh>230?'w500':'w342'))}" alt="" draggable="false">`:`<b>${esc(x.t)}</b>`}</button><div class="shd-ct"><p class="shd-k">${esc(say)}</p>${R.length?R.slice(0,mx).map(r=>`<div class="shd-r"><small>${esc(chS(r.ch||''))}${r.h!=null?' <em>적중</em>':r.f>0?` <em>함께한 팬 ${+r.f}</em>`:''}</small><b>${esc(dnS(r.n||''))}</b></div>`).join(''):`<div class="shd-r"><b>${esc(x.t)}</b></div>`}${R.length>mx?`<p class="shd-m">외 ${R.length-mx}개 배역</p>`:''}
  <div class="shd-bt">${op.length?s8B(`남은 ${op.length}개 고르기`,'mcast','k',{tid:op[0].g,id:+op[0].id}):''}<div>${go?`<button type="button" class="s8-l" data-shd="w">작품 보기</button>`:''}${shfPk()?`<button type="button" class="s8-l" data-act="shp-off" data-k="${esc(x.k)}">책장에서 빼기</button>`:''}</div></div></div></div></div>`}
/* 위 줄: 제목, 모아 보기, 책 정리 */
function shdHead(L){const A=SHF.L,c=k=>A.filter(SHF_F[k][1]).length,ch=[['hit','적중'],['fan','함께한 팬'],['left','남은 배역']].map(([k,t])=>[k,t,c(k)]).filter(x=>x[2]);
 return `<header class="shd-hd"><h2>${SHF.f?SHF_F[SHF.f][0]:'내 책장'} <b>${L.length}</b><small>편</small></h2><div class="shd-ch">${ch.map(([k,t,n])=>`<button type="button" class="s8-b shd-f" data-shd="f" data-k="${k}" aria-pressed="${SHF.f===k}"><span>${t} ${n}</span></button>`).join('')}</div>${shfPk()&&!shdDk()?`<div class="shd-ac"><button type="button" class="s8-b" data-act="shp-sheet"><span>책 정리</span></button></div>`:''}</header>`}
function shdDraw(force){const b=document.getElementById('shd');if(!b||!ARC.mine)return;SHF.L=shfList(ARC.mine);if(SHF.f&&!shfView().length)SHF.f=null;const L=shfView();if(!L.some(x=>x.k===SHF.k))SHF.k=L.length?L[0].k:null;const sig=shdSig();if(!force&&b.firstChild&&SHD.sig===sig)return;SHD.sig=sig;
 const G=SHD.G=shdGeo(b,L),old=b.querySelector('.shd-sc'),st=old?old.scrollTop:0,C=L.map(x=>shdBook(x,x.k===SHF.k));if(shfPk()&&!SHF.f)C.push(`<button type="button" class="shd-b shd-add" data-act="shp-find" aria-label="작품 꽂기"><span>${shfPlus}<b>작품 꽂기</b></span></button>`);
 const R=[];for(let i=0;i<C.length;i+=G.n)R.push(C.slice(i,i+G.n));while(R.length<Math.ceil(G.sh/(G.bh+34)))R.push([]);
 b.style.cssText=`--hd:${G.hd}px;--hh:${G.hh}px;--sh:${G.sh}px;--dk:${G.dk}px;--bh:${G.bh}px;--pw:${G.pw}px;--cw:${G.cw}px;--ow:${G.ow}px;--pd:${G.pad}px;--s1:${G.S1.toFixed(1)}px;--gw:${G.W}px;--rw:${G.rw}px`;
 b.querySelectorAll('.shd-hd,.shd-sc').forEach(e=>e.remove());b.insertAdjacentHTML('afterbegin',shdHead(L)+`<div class="shd-sc" tabindex="-1">${R.map(r=>`<section class="shd-fr"><div class="shd-row">${r.join('')}</div><i class="shd-bd" aria-hidden="true"></i></section>`).join('')}</div>`);
 const on=b.querySelector('.shd-b.on'),x=L.find(y=>y.k===SHF.k);if(on&&x){on.insertAdjacentHTML('afterend',shdOpen(x,G));on.nextElementSibling.classList.add('in')}b.querySelectorAll('.shd-row').forEach(shdSw);shfTtFit(b);if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>shfTtFit(b));b.querySelector('.shd-sc').scrollTop=st;if(!old)shdSee(true);if(shdDk())dtTry(shwDraw)}
function shdSw(r){const G=SHD.G;r.style.setProperty('--sw',(r.querySelector('.shd-b.on')?G.s2:G.sw).toFixed(1)+'px')}
function shdSee(now){const on=document.querySelector('#shd .shd-b.on'),c=on&&on.closest('.shd-sc'),f=on&&on.closest('.shd-fr');if(!f)return;const t=Math.min(f.offsetTop,Math.max(c.scrollTop,f.offsetTop+f.offsetHeight-c.clientHeight));if(Math.abs(t-c.scrollTop)>1)c.scrollTo({top:t,behavior:now===true||s8Calm()?'auto':'smooth'})}
/* 펼치기: 책장을 다시 그리지 않고 그 층에서만 바꿈 */
function shdPick(k){const b=document.getElementById('shd'),x=SHF.L.find(y=>y.k===k),nb=b&&[...b.querySelectorAll('.shd-b[data-k]')].find(e=>e.dataset.k===k);if(!nb||!x)return;if(SHF.k===k){shdWork(x);return}SHF.k=k;
 b.querySelectorAll('.shd-b.on').forEach(e=>{e.classList.remove('on');e.setAttribute('aria-pressed','false');shdSw(e.parentNode)});b.querySelectorAll('.shd-o').forEach(o=>{if(s8Calm())o.remove();else{o.classList.remove('in');o.inert=true;setTimeout(()=>o.remove(),420)}});
 nb.classList.add('on');nb.setAttribute('aria-pressed','true');nb.insertAdjacentHTML('afterend',shdOpen(x,SHD.G));const o=nb.nextElementSibling;void o.offsetWidth;o.classList.add('in');shdSw(nb.parentNode);SHD.sig=shdSig();shdSee();try{track('shelf_pick',{m:{k}})}catch(e){}}
function shdWork(x){const m=/^(movie|tv):(\d+)$/.exec(x.k||'');if(m)openWork(m[1],+m[2]);else if(x.tid)hashGo(x.tid)}
if(SHF_ON&&typeof S8!=='undefined'&&S8.on&&S8V.arc){
 S8V.arc.shelf=()=>{const d=ARC.mine;if(!d)return s8Fl(330,500,['<p class="s8-k">책장을 여는 중이에요</p>']);if(shfList(d).length||shdDk()&&shpAll().length)return '<div id="shd"></div>';const back=shfPk()&&shpAll().length;
  return s8Fl(innerHeight>innerWidth?230:96,560,['<h2 class="s8-h">첫 작품이<br>꽂힐 자리예요</h2>','<p class="s8-s">배역을 캐스팅하면 그 작품이 여기에 책으로 꽂혀요</p>',`<div class="s8-bt">${s8B('첫 배역 캐스팅하기','mgo','m')}${shfPk()?'<button type="button" class="s8-b" data-act="shp-find"><span>작품 꽂기</span></button>':''}${back?'<button type="button" class="s8-b" data-act="shp-sheet"><span>책 정리</span></button>':''}</div>`,typeof u64Shf==='function'?u64Shf():''])};
 {const f=S8V.arc.then;S8V.arc.then=function(){f.apply(this,arguments);dtTry(()=>shdDraw(true))}}
 {const f=dtPaint;dtPaint=function(){f.apply(this,arguments);if(DT.on&&DT.v==='arc')dtTry(()=>shdDraw(false))}}
 window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#shd [data-shd]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.shd,k=b.dataset.k;if(a==='b')shdPick(k);else if(a==='w'&&SHF.k){const x=SHF.L.find(y=>y.k===SHF.k);if(x)shdWork(x)}else if(a==='f'){SHF.f=SHF.f===k?null:k;const c=document.querySelector('#shd .shd-sc');if(c)c.scrollTop=0;shdDraw(true)}},true)}
