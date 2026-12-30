/* @load 20261229-0730 검색 화면을 사진과 사선으로(12/29 David, 시안 56번 A안 "후보 사진이 찾은 배우로 바뀜", 규칙 docs/rules/2026-12-29-search-tiles.md)
   1) 데스크탑 배역 투표: 이름을 적으면 후보 사진 자리가 그대로 찾은 배우로 바뀜. 작품 이름을 적으면 그 작품에 나온 배우.
   2) 데스크탑 위쪽 전체 검색: 적는 동안 바로 찾고, 가장 맞는 결과 하나가 왼쪽 사선 칸에 크게.
   3) 휴대폰 전체 검색과 고르기 창: 가장 맞는 결과가 크게. 배우는 사선 사진, 작품은 네모 액자, 배역은 아치.
   찾는 서버 함수와 결과 순서(live_sall.js sallOrd)는 그대로. 끄기 ?sr=0(기기에 기억), 모두 끄기 SR_ON=false */
var SR_ON=true;
const SR={on:(()=>{try{const q=/[?&]sr=([01])/.exec(location.search);if(q)localStorage.setItem('dc_sr',q[1]);return SR_ON&&localStorage.getItem('dc_sr')!=='0'}catch(e){return SR_ON}})(),hq:'',wk:'',ex:0,all:0,go:false,at:null,cur:[-1,0],sig:'',ft:0};
const srEq=(n,q)=>sallN(n+' '+dispName(n)).includes(sallN(q));
const srJamo=v=>/^[ㄱ-ㅎㅏ-ㅣ]+$/.test(v);

/* ---------- 1) 배역 투표 ---------- */
const srRoot=()=>document.querySelector('#dtM>.s8.vs1.q');
/* 이 창에서 사람을 알아볼 크기로 세울 수 있는 수(고른 한 명 포함) */
function srMax(){const ph=s8Hh()*.77;return s8aStack()||ph>=430?5:Math.max(2,Math.min(4,1+Math.floor(DT.W*.68*.58/150)))}
async function srFind(q){const mx=srMax(),P=(await rpc('people_search',{q}).catch(()=>null)),L=P||[],ex=L.filter(p=>srEq(p.name,q));
 if(!ex.length&&q.length>1){const d=await rpc('arc_find',{q}).catch(()=>null),w=d&&(d.works||[]).find(x=>sallN(x.t).includes(sallN(q))),C=(d&&d.people||[]).filter(x=>x.cast);
  if(w&&C.length)return {L:C.slice(0,mx).map(x=>({id:x.id,name:x.n})),wk:w.t,ex:0,all:C.length}}
 return {L:[...ex,...L.filter(p=>!ex.includes(p))].slice(0,mx),wk:'',ex:Math.min(mx,ex.length),all:ex.length,bad:!P}}
function srType(v){DT.q=v.trim();clearTimeout(dtQt);const n=++dtQn;SR.go=false;if(!DT.q){DT.hits=null;DT.hi=0;SR.hq='';dtHits();return}if(srJamo(DT.q)||DT.q===SR.hq)return;
 setTimeout(()=>{const f=n===dtQn&&SR.hq!==DT.q&&srRoot()&&srRoot().querySelector('[data-e=f]');if(f){srSay(f,'찾고 있어요')}},800);
 dtQt=setTimeout(async()=>{const q=DT.q,F=await srFind(q);if(n!==dtQn)return;await loadNames(F.L.map(p=>p.name)).catch(()=>{});if(n!==dtQn)return;
  if(F.bad&&!F.L.length){toast('지금은 찾지 못했어요. 잠시 후 다시 적어 주세요');return}
  DT.hits=F.L;DT.hi=0;Object.assign(SR,{hq:q,wk:F.wk,ex:F.ex,all:F.all});dtHits();
  if(SR.go){SR.go=false;if(F.L.length&&sallN(F.L[0].name)===sallN(q))dtHit(0)}},220)}
const srNote=()=>{const n=(DT.hits||[]).length;return !n?'철자를 바꾸거나 작품 이름으로 찾아보세요':SR.wk?`《${SR.wk}》에 나온 배우예요`:!SR.ex?'똑같은 이름은 없어서 비슷한 배우예요':SR.ex<n?'작은 사진은 비슷한 이름이에요':SR.all>n?'더 적으면 좁혀져요':n>1?'화살표로 고르고 Enter로 정해요':'Enter를 눌러도 돼요'};
/* 입력칸 아래 안내 한 줄 */
function srSay(f,x){if(!f.querySelector('.sr-nt'))f.insertAdjacentHTML('beforeend','<div class="s8-lk sr-nt"><span role="status"></span><button type="button" class="s8-l" data-sr="clear">지우기</button></div>');const t=f.querySelector('.sr-nt span');if(t.textContent!==x)t.textContent=x}
const srImg=n=>{const p=hcImg(n);return p?s8aIm(p):`<i class="s8-no">${esc(n[0])}</i>`};
/* 결과 칸을 만들거나 고침. 같은 배우의 칸은 그대로 두어 자리만 미끄러짐 */
function srHits(){const R=srRoot(),b=document.getElementById('dtHit');if(!R)return false;if(b)b.hidden=true;const L=DT.q&&DT.hits?DT.hits:null,in0=document.getElementById('dtQ');
 if(in0){in0.setAttribute('aria-expanded',!!L);in0.setAttribute('aria-controls','srL');in0.classList.toggle('has',!!DT.q)}
 let box=R.querySelector('#srL');if(!L){R.querySelectorAll('.sr-nt').forEach(e=>{if(!DT.q)e.remove()});if(box){box.remove();R.querySelectorAll('.sr-nt').forEach(e=>e.remove());R.classList.remove('srq');R._g='x';R._sg='';s8After()}return true}
 if(!box){R.insertAdjacentHTML('beforeend','<div id="srL" role="listbox" aria-label="찾은 배우"></div>');box=R.querySelector('#srL')}
 R.classList.add('srq');const f=R.querySelector('[data-e=f]');if(f)srSay(f,srNote());
 const ids=L.map(x=>String(x.id));box.querySelectorAll('.srt').forEach(e=>{if(!ids.includes(e.dataset.id)){(box.querySelector(`.srn[data-id="${e.dataset.id}"]`)||e).remove();e.remove()}});
 L.forEach((x,i)=>{let e=box.querySelector(`.srt[data-id="${x.id}"]`);if(!e){const g=memOf(x.name,x.id);box.insertAdjacentHTML('beforeend',`<button type="button" class="s8-v srt nw" role="option" data-id="${x.id}" data-dt="hit" aria-label="${esc(dtNm(x.name))}"></button><div class="s8-t1 s8-n3 srn nw${g?' gone':''}" data-id="${x.id}" aria-hidden="true">${s8aNm(x.name).map(esc).join('<br>')}${g?`<small>${esc((/(\d{4})(년 별세)?$/.exec(g.y)||[])[1]||'')}년 별세</small>`:''}</div>`);e=box.querySelector(`.srt[data-id="${x.id}"]`)}
  e.dataset.i=i});
 let o=box.querySelector('.sro');const one=L.length===1?`<b>이 배우로<br>캐스팅할까요?</b><button type="button" class="s8-b m" data-dt="hit" data-i="0"><span>캐스팅하기</span></button>`:!L.length?'<b>그 이름은<br>아직 없어요</b>':'';
 if(one){if(!o){box.insertAdjacentHTML('beforeend','<div class="s8-t1 sro"></div>');o=box.querySelector('.sro')}if(o._h!==one){o._h=one;o.innerHTML=one}}else if(o)o.remove();
 R._g='x';R._sg='';s8After();return true}
function srLay(R){const pre=R._g;s8aLay(R);const box=R.querySelector('#srL');if(!box||!DT.q||!DT.hits)return;const L=DT.hits,n=L.length,h=DT.hi=Math.max(0,Math.min(DT.hi,n-1));
 /* 얼굴 자리를 나중에 알게 되면 사진만 다시 */
 L.forEach(x=>{const e=box.querySelector(`.srt[data-id="${x.id}"]`),m=srImg(x.name);if(e&&e._h!==m){e._h=m;e.innerHTML=m+'<i class="s8-sh" aria-hidden="true"></i>';R._sg='';const g=e.querySelector('img');if(g&&!g.complete&&!g.dataset.g)g.addEventListener('load',()=>{R._sg='';if(R.isConnected)srLay(R)},{once:true})}});
 const g=[R._g,h,SR.hq].join('|');if(R._sg===g&&pre===R._g)return;R._sg=g;
 const W=DT.W,H=s8Hh(),T=S8_T,ST=s8aStack(),nar=W<1240,ln=y=>(H-y)*T,bh=Math.round(ST?H*.23:nar?Math.max(214,H*.24):Math.max(196,H*.235)),ph=H-bh,o=Math.round(W*(ST?.44:nar?.325:.32)),rest=W-o,h1=Math.round(ph*.57),A=[],end=H*T,sm=L.map((_,i)=>i).filter(i=>i!==h),m=sm.length;
 if(n){if(ST){A[h]=[o+3,rest+end,0,h1-3];sm.forEach((i,k)=>{const w=W/m;A[i]=[k?k*w+3:-end,w+(k?0:end)+(k===m-1?end:0)-3,h1,ph-h1-3]})}
  else if(!m)A[h]=[o+3,Math.min(rest*.58,620)-3,0,ph-3];
  else if(m>1&&W<ph*(m===2?1.7:1.4)){/* 세로로 긴 창: 작은 칸을 한 줄로 쌓아 얼굴이 사선에 잘리지 않게 */const big=Math.round(rest*.5),rh=ph/m;A[h]=[o+3,big-3,0,ph-3];sm.forEach((i,k)=>{const y=Math.round(k*rh);A[i]=[o+big+3,rest-big+end-3,y,Math.round((k+1)*rh)-y-3]})}
  else{const g2=ph>=430&&m>2,c=g2?2:m,big=Math.round(rest*(m===1?.52:g2?.45:m===2?.42:.4)),cw=(rest-big)/c,rh=g2?Math.round(ph/2):ph;A[h]=[o+3,big-3,0,ph-3];
   sm.forEach((i,k)=>{const r=g2?k/2|0:0,q=g2?k%2:k,lone=g2&&k===m-1&&m%2,e2=q===c-1||lone;A[i]=[o+big+q*cw+3,cw*(lone?2:1)+(e2?end:0)-3,r*rh,rh-3]})}}
 L.forEach((x,i)=>{const a=A[i],on=i===h,e=box.querySelector(`.srt[data-id="${x.id}"]`),t=box.querySelector(`.srn[data-id="${x.id}"]`);if(!e||!a)return;s8aPut(e,...a);R['r'+(100+i)]=a;e.classList.toggle('hot',on);e.setAttribute('aria-selected',on);
  const N=s8aNm(x.name),y1=a[2]+a[3],vis=Math.min(a[1],W-a[0]),fs=s8aFs(N,Math.max(60,vis*.8-14),on?(nar?46:58):n>3?26:30),g=t.querySelector('small');t.style.fontSize=fs+'px';const th=fs*1.12*N.length+(g?20:0),ty=y1-th-(on?18:12),tx=Math.max(16,a[0]+ln(ty+th)+(on?20:13));t.style.left=tx+'px';t.style.top=ty+'px';t.style.zIndex=on?6:5});
 const O=box.querySelector('.sro');if(O){const y=ST&&n?h1+(ph-h1-O.offsetHeight)/2:(ph-O.offsetHeight)*.5,x=ST&&n?ln(y+O.offsetHeight/2)-end+W*.1+60:(n?A[0][0]+A[0][1]:o)+ln(y+O.offsetHeight*.3)+34;O.style.left=x+'px';O.style.top=y+'px'}
 /* 주황 띠의 질문도 고른 배우 이름으로 */
 const q=R.querySelector('[data-e=q]'),q1=q.querySelector('.s8-q1'),who=q.querySelector('.who'),nm=x=>dtNm(x)+jj(x,'이라면','라면').slice(x.length)+'?';who.textContent=n?nm(L[h].name):'누가 어울릴까요?';const q0=q1.firstElementChild;if(q0._t===undefined)q0._t=q0.textContent;q0.textContent=n?q0._t:'이 배역엔';
 q1.style.fontSize=s8aFs([q1.firstElementChild.textContent,who.textContent].concat(L.map(x=>nm(x.name))),parseFloat(q.style.width),Math.min(nar?48:58,bh*.27))+'px';
 const f=R.querySelector('[data-e=f]');for(const e of [q,f])e.style.top=ph+Math.max(12,(bh-e.offsetHeight)/2)+'px';
 const nw=box.querySelectorAll('.nw');if(nw.length){void R.offsetWidth;nw.forEach(e=>e.classList.remove('nw'))}}

/* ---------- 2) 데스크탑 위쪽 전체 검색 ---------- */
const srFindOn=()=>location.hash==='#find'&&ARC.v==='find'&&!RT.k&&!DT.fav&&!dtTry(()=>wpOn(),false);
const SR_IM=['people','works','roles','vote'];
/* 크게 보일 하나: 이름이 맞는 배우, 제목이 맞는 작품, 아니면 첫 사진 묶음의 첫 결과 */
function srTop(d,q){const o=sallOrd(d,q),n=sallN(q),i=d.people.findIndex(x=>!x.cast&&srEq(x.n,q)),w=d.works.findIndex(x=>sallN(x.t)===n),has=k=>(d[k]||[]).length;let k,x=0;
 if(i>=0&&w<0){k='people';x=i}else if(w>=0){k='works';x=w}else if(d.roles.some(y=>sallN(chS(y.ch||''))===n)){/* 배역 이름이 꼭 맞으면 그 배역(저승사자를 찾았는데 《사자》가 나오던 것) */k='roles';x=d.roles.findIndex(y=>sallN(chS(y.ch||''))===n)}else if(o.O[0]==='menu'&&has('menu')&&!o.tw)k='menu';else k=o.O.find(k=>SR_IM.includes(k)&&has(k))||o.O.find(has);
 return {o,k,x:k?x:-1}}
const srName=(k,o,d)=>k==='people'?(d.people.some(x=>x.cast)?'출연 배우':o.sim?'비슷한 이름':'배우'):k==='vote'?'열린 투표':SALL_CH.find(c=>c[0]===k)[1];
function srFindH(){const d=ARC.find,q=ARC.q,box=(c,h)=>s8Wrap('srf '+c,h);
 if(!q)return srHintH(box)||box('hint',`<div class="sr-ms"><h1>무엇을 찾으세요?</h1><p>배우, 작품, 배역 이름을 적어 보세요</p><div class="sr-bt">${SALL_M.map((m,i)=>({i,g:m[3],n:m[0]})).filter(x=>x.g===SALL.ctx).slice(0,4).map(x=>`<button type="button" class="s8-b" data-act="sall-go" data-k="menu" data-i="${x.i}"><span>${esc(x.n)}</span></button>`).join('')}</div></div>`);
 if(!d)return document.querySelector('#arcFr .arc-e')?box('none','<div class="sr-ms"><h1>찾는 중에<br>문제가 생겼어요</h1><div class="sr-bt"><button type="button" class="s8-b" data-act="sall-re"><span>다시 찾기</span></button></div></div>'):SR.last||box('wait','<div class="sr-ms"><h1>찾고 있어요</h1></div>');
 const T=srTop(d,q),K=T.k;if(!K)return box('none',`<div class="sr-ms"><h1>아직 없는 이름이에요</h1><p>철자를 바꾸거나 다른 이름으로 찾아보세요</p><div class="sr-bt"><button type="button" class="s8-b" data-act="arc-go" data-h="props"><span>보고 싶은 작품 제안하기</span></button></div></div>`);
 const has=T.o.O.filter(k=>d[k].length),f=has.includes(SALL.f)?SALL.f:'all',tabs=has.length>1||f!=='all'?`<nav class="sr-tb" aria-label="찾을 종류">${[['all','전체'],...has.map(k=>[k,srName(k,T.o,d)])].map(([k,l])=>`<button type="button" class="${f===k?'on':''}" data-act="sall-f" data-k="${k}" aria-pressed="${f===k}"><span>${l}${k==='all'?'':` ${d[k].length}`}</span></button>`).join('')}</nav>`:'';
 const lead=srLeadH(K,d[K][T.x],T.x,T.o.sim&&K==='people');
 if(f!=='all')return box('one',lead+tabs+`<div class="sr-all"><div class="${SALL_G.includes(f)?'arc-sg':'sall-l'}">${d[f].map((x,i)=>srCard(f,x,i)).join('')}</div></div>`);
 return box('mix',lead+tabs+has.map(k=>{const L=d[k].map((x,i)=>[x,i]).filter(([,i])=>k!==K||i!==T.x);return L.length?`<section class="sr-r ${SR_IM.includes(k)?'im':'tx'}" data-g="${k}"><h2>${srName(k,T.o,d)}</h2><div class="sr-i ${SR_IM.includes(k)?'arc-sg':''}">${L.slice(0,SR_IM.includes(k)?9:2).map(([x,i])=>srCard(k,x,i)).join('')}</div></section>`:''}).join(''))}
const srCard=(k,x,i)=>SALL_R[k](x,i);
/* 큰 결과: 배우는 사선 사진, 작품은 액자, 배역은 아치. 누르는 길은 작은 카드와 같음 */
function srLeadH(k,x,i,sim){const g=k==='people'&&memOf(x.n,x.id),N=k==='people'?s8aNm(x.n):[k==='roles'?chS(x.ch||''):k==='menu'?SALL_M[x.i][0]:k==='user'?x.n:x.t||x.title||x.q||x.body||''],s=k==='people'?(g?`${(/(\d{4})(년 별세)?$/.exec(g.y)||[])[1]||''}년 별세`:sim?'이름이 비슷한 배우예요':dtNm(x.n)!==nmBase(x.n)?nmBase(x.n):''):k==='works'?(x.y?x.y+'년':''):k==='roles'?`《${x.t||''}》`:k==='vote'?(x.ch?chS(x.ch)+' 역 투표':'열린 투표'):k==='menu'?SALL_M[x.i][1]:'';
 const u=k==='people'?arcFace(x.n,x.p):k==='roles'?rolePic(x,()=>(x.o&&arcFace(x.o,x.img))||arcPo(x.po)):k==='works'||k==='vote'?arcPo(x.p):'',at=k==='people'?`href="#a/${encodeURIComponent(x.n)}~${+x.id}"`:k==='roles'?`href="#role/${+x.id}"`:k==='works'?`href="#find" data-act="arc-w" data-m="${String(x.k).split(':')[0]==='movie'?'movie':'tv'}" data-id="${+String(x.k).split(':')[1]}"`:`href="#find" data-act="sall-go" data-k="${k}" data-i="${k==='menu'?x.i:i}"`;
 const big=u?String(u).replace(/\/t\/p\/w\d+\//,'/t/p/w780/'):'',pic=k==='people'?(u?s8aIm(u):`<i class="s8-no">${esc(x.n[0])}</i>`)+'<i class="s8-sh" aria-hidden="true"></i>':u?`<span class="sr-fr${k==='roles'?' r':''}"${arcBg(k==='roles'?u:big)}></span>`:'';
 return `<a class="s8-v sr-ld k-${k}${g?' gone':''}" ${at} aria-label="${esc(N.join(' '))}">${pic}</a><div class="s8-t1 sr-lt${g?' gone':''}" aria-hidden="true"><h1 class="s8-n3">${N.map(esc).join('<br>')}</h1>${s?`<p>${esc(s)}</p>`:''}</div>`}
/* 자리: 왼쪽 사선 칸 하나, 오른쪽은 묶음 줄. 창에 들어가는 만큼만 두고 나머지는 위 이름표로 */
function srFindLay(R){const g=[DT.W,DT.H,DT.hh,R.querySelectorAll('.arc-c').length].join('|');if(R._g!==g){R._g=g;const W=DT.W,H=s8Hh(),T=S8_T,ST=s8aStack(),ln=y=>(H-y)*T,ld=R.querySelector('.sr-ld'),lt=R.querySelector('.sr-lt'),tb=R.querySelector('.sr-tb');
  if(ld){const pe=ld.classList.contains('k-people'),lh=ST?Math.round(H*.36):H,lw=ST?Math.round(W*.5):Math.round(W*(W<1100?.3:.32)),in0=lw+(ST?(H-lh)*T:0);ld.dataset.e=pe?'c0':'x';s8aPut(ld,-H*T,lw+H*T,0,lh);
   const h1=lt.querySelector('h1'),L=[...h1.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent),lx=26;
   if(ST){const x=lw+ln(lh*.5)+30;h1.style.fontSize=s8aFs(L,W-x-30,60)+'px';lt.style.cssText=`left:${x}px;width:${W-x-24}px;top:0`;lt.style.top=(lh-lt.offsetHeight)/2+'px'}
   else{const lw2=lw-lx;h1.style.fontSize=s8aFs(pe||L[0].length<9?L:[L[0].slice(0,Math.ceil(L[0].length/2)+1)],lw2*.86,W<1100?48:72)+'px';lt.style.cssText=`left:${lx}px;width:${lw2}px;top:0`;lt.style.top=H-lt.offsetHeight-26+'px'}
   const fr=ld.querySelector('.sr-fr');if(fr){const l=parseFloat(ld.style.left),top=ST?18:34,av=ST?lh-36:H-lt.offsetHeight-26-top-26,ar=fr.classList.contains('r')?7/9:2/3,wm=in0-(ST?40:52)-(ST?0:0),fh=Math.min(av,wm/ar);fr.style.cssText+=`;left:${26-l}px;top:${top}px;height:${fh}px;width:${fh*ar}px`}
   /* 오른쪽 */
   const y0=ST?lh+14:16,x0=y=>ST?26:lw+ln(y)+30;let y=y0;if(tb){tb.style.top=y+'px';tb.style.left=x0(y+22)+'px';y+=ST?56:58}
   const al=R.querySelector('.sr-all');if(al){al.style.top=y+'px';al.style.left=(ST?0:lw)+'px';al.style.paddingLeft=(ST?26:ln(y)+30)+'px'}
   const S=[...R.querySelectorAll('.sr-r')],im=230,tx=s=>s.querySelectorAll('.sall-r').length*62+8;let left=H-y-8,use=[],nI=0;
   for(const s of S){const I=s.classList.contains('im'),need=I?(ST?200:Math.min(im,180)):tx(s);if(left>=need){left-=need;use.push(s);if(I)nI++}}
   const add=nI?left/nI:0,b0=ST?200:180;S.forEach(s=>s.style.display=use.includes(s)?'':'none');
   for(const s of use){const I=s.classList.contains('im'),h=I?Math.min(b0+add,use.length===1?460:340):tx(s),bx=s.querySelector('.sr-i'),lab=W<1100?84:112,px=x0(I?y:y+h/2);s.style.top=y+'px';s.style.height=h+'px';s.style.left=px+'px';s.style.setProperty('--rh',h-16+'px');
    const k=s.dataset.g,ih=k==='people'?h-16:h-16-(k==='vote'?48:46),iw=k==='people'?Math.min(ih*.74,250):k==='roles'?ih*7/9:ih*2/3,st=Math.max(iw,k==='people'?0:104),gap=k==='people'?5-ih*0:20,c=[...bx.children],fit=Math.max(1,Math.floor((W-px-lab-14+gap)/(st+gap)));
    if(I){s.style.setProperty('--ih',ih+'px');s.style.setProperty('--iw',iw+'px');s.style.setProperty('--st',st+'px');s.style.setProperty('--sl',ih*T+'px');c.forEach((e,i)=>e.style.display=i<fit?'':'none')}else s.style.width=W-px-30+'px';y+=h}
  }else{const ms=R.querySelector('.sr-ms');if(ms){ms.style.top=(H-ms.offsetHeight)*.44+'px';ms.style.left=W*.14+'px'}}}
 srMark(R)}
/* 화살표로 고른 것 */
const srItems=R=>{const ld=R.querySelector('.sr-ld');return {ld,rows:[...R.querySelectorAll('.sr-r,.sr-all>div')].filter(s=>s.style.display!=='none').map(s=>[...s.querySelectorAll('.arc-c,.sall-r')].filter(e=>e.style.display!=='none')).filter(r=>r.length)}};
function srMark(R){const {ld,rows}=srItems(R),c=SR.cur;if(c[0]>=rows.length)c[0]=rows.length-1;if(c[0]>=0)c[1]=Math.min(c[1],rows[c[0]].length-1);const on=c[0]<0?null:rows[c[0]][c[1]];R.querySelectorAll('.sr-on').forEach(e=>e!==on&&e.classList.remove('sr-on'));if(on)on.classList.add('sr-on');return on||ld}
/* 적은 말로 찾기 화면을 엶. 돋보기의 자리 기억(SALL.back)은 그대로 */
function srGo(q){const here=location.hash==='#find'&&!RT.k&&!DT.fav;SR.cur=[-1,0];SALL.f='all';
 if(here&&ARC.v==='find'&&!dtTry(()=>wpOn(),false)){if(q!==ARC.q||!ARC.find)sallRun(q);dtPaint();return}
 if(location.hash!=='#find'||RT.k){const i=RT.k?(RT.k==='exp'?1:0):navItems().findIndex(x=>x[3]);SALL.ctx=SALL_IX[i]||'exp';SALL.back={k:RT.k,h:decodeURIComponent(location.hash.slice(1)),st:UI2.st.slice()};try{sessionStorage.setItem('dc_sall',SALL.ctx)}catch(e){}}
 SR.last='';ARC.q=q;ARC.find=null;dtFav(false);DT.a=null;try{track('find_btn',{m:{from:'desk'}})}catch(e){}rtOpenHash('find');srFocus()}
/* 가려진 아래 입력칸이 초점을 가져가면 위쪽 칸으로 돌려놓음 */
function srFocus(){let n=0;(function w(){const i=document.getElementById('dtS');if(i&&location.hash==='#find'&&document.activeElement!==i&&(!document.activeElement||document.activeElement===document.body||document.activeElement.id==='arcQ'))i.focus({preventScroll:true});if(++n<8)setTimeout(w,60)})()}
function srBack(){const i=document.getElementById('dtS');clearTimeout(SR.ft);i.value='';i.blur();const b=document.createElement('button');b.dataset.act='sall-back';b.hidden=true;const R=document.querySelector('#dt .srf');if(!R)return;R.appendChild(b);b.click();b.remove()}

/* ---------- 3) 휴대폰: 가장 맞는 결과를 맨 위에 크게 ---------- */
function srPhone(){const b=document.getElementById('arcFr'),d=ARC.find;if(!b||!d||SALL.f!=='all')return;const T=srTop(d,ARC.q),k=T.k;if(!k||!SR_IM.includes(k))return;
 const s=b.querySelector(`.sall-s[data-g="${k}"]`),g=s&&s.querySelector('.arc-sg');if(!g)return;const x=d[k][T.x],t=document.createElement('template');t.innerHTML=SALL_R[k](x,T.x);const e=t.content.firstElementChild,gone=k==='people'&&memOf(x.n,x.id);if(!e)return;e.classList.add('sr-top');if(gone)e.classList.add('gone');
 /* 큰 글: 카드의 이름과 설명을 사진 옆으로 */const cap=e.querySelector('.cap2')||e.querySelector('.cap');if(!cap)return;cap.className='sr-tc';const sm=cap.querySelector('small');if(gone){if(sm)sm.remove();cap.insertAdjacentHTML('beforeend',`<small>${(/(\d{4})(년 별세)?$/.exec(gone.y)||[])[1]||''}년 별세</small>`)}
 const L=d[k].map((y,i)=>[y,i]).filter(([,i])=>i!==T.x);b.insertBefore(e,b.querySelector('.sall-s'));if(L.length)g.innerHTML=L.slice(0,3).map(([y,i])=>SALL_R[k](y,i)).join('');else s.remove()}

if(SR.on){document.documentElement.classList.add('srx');
 {const f=sallOut;sallOut=arcFindOut=function(){const r=f.apply(this,arguments);if(typeof DT!=='undefined'&&DT.on){if(DT.v==='find')dtTry(dtPaint)}else dtTry(srPhone);return r}}
 if(typeof S8!=='undefined'&&S8.on&&DT_ON&&!dtOff&&!dtTouch){
  if(S8_ASK){
   {const f=dtHits;dtHits=function(){return dtTry(srHits,false)||f.apply(this,arguments)}}
   {const f=dtType;dtType=function(v){return srRoot()?srType(v):f.apply(this,arguments)}}
   {const f=s8Ask;s8Ask=function(){return f.apply(this,arguments).replace('placeholder="이름으로 찾기" aria-label="사진에 없는 배우 이름으로 찾기"','placeholder="배우나 작품 이름" aria-label="배우나 작품 이름으로 배우 찾기"')}}
   S8V.ask.lay=srLay;
   /* 누른 칸의 자리에서 넓어지게 */
   {const f=dtHit;dtHit=function(i){const R=srRoot();SR.at=R&&R['r'+(100+i)]||null;return f.apply(this,arguments)}}
   {const f=dtPick;dtPick=function(){if(SR.at&&S8A1.last){S8A1.last.r=SR.at;SR.at=null}return f.apply(this,arguments)}}
   window.addEventListener('submit',e=>{const R=e.target.classList.contains('dt-f')&&srRoot();if(!R)return;e.preventDefault();e.stopImmediatePropagation();if(!DT.q)return;if(DT.hits&&SR.hq===DT.q){if(DT.hits.length)dtHit(DT.hi)}else SR.go=true},true);
   window.addEventListener('keydown',e=>{const i=e.target;if(i.id!=='dtQ'||e.isComposing||!srRoot()||!DT.hits||DT.hits.length<2)return;const d=e.key==='ArrowRight'&&i.selectionStart===i.value.length?1:e.key==='ArrowLeft'&&DT.hi>0?-1:0;if(!d)return;e.preventDefault();DT.hi=(DT.hi+d+DT.hits.length)%DT.hits.length;dtHits()},true)}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#dt [data-sr=clear]');if(!b)return;const i=document.getElementById('dtQ');i.value='';dtType('');i.focus({preventScroll:true})});
  /* 위쪽 전체 검색 */
  S8V.find={key:()=>'find',h(){const h=srFindH();if(ARC.find)SR.last=h;return h},lay:srFindLay};
  {const f=dtView;dtView=function(){const v=f.apply(this,arguments);return v==='col'&&dtTry(srFindOn,false)?'find':v}}
  {const f=sallRun;sallRun=arcFindRun=function(q){SR.cur=[-1,0];if(!String(q||'').trim())SR.last='';const r=f.apply(this,arguments);if(DT.on)setTimeout(()=>dtTry(dtPaint),0);Promise.resolve(r).then(()=>{if(DT.v==='find')dtTry(dtPaint)}).catch(()=>{});return r}}
  {const f=dtSearch;dtSearch=function(q){if(!DT.on)return f.apply(this,arguments);srGo(q||'');const i=document.getElementById('dtS');if(i)i.value=q||''}}
  {const f=dtPaint;dtPaint=function(){const r=f.apply(this,arguments);if(!DT.on)return r;const el=dtEl(),i=document.getElementById('dtS'),on=DT.v==='find';if(!el||!i)return r;if(el.classList.contains('sr-f')!==on){el.classList.toggle('sr-f',on);if(!on&&!(typeof FO!=='undefined'&&FO.on)&&document.activeElement!==i)i.value=''}if(on&&document.activeElement!==i&&i.value.trim()!==ARC.q)i.value=ARC.q;return r}}
  const fo=()=>typeof FO!=='undefined'&&FO.on;
  document.addEventListener('input',e=>{if(e.target.id!=='dtS'||fo())return;clearTimeout(SR.ft);const v=e.target.value.trim();if(srJamo(v))return;if(!v){if(DT.v==='find')srGo('');return}SR.ft=setTimeout(()=>srGo(v),v.length>1?320:600)});
  window.addEventListener('submit',e=>{if(!e.target.classList.contains('dt-sr')||fo())return;e.preventDefault();e.stopImmediatePropagation();clearTimeout(SR.ft);const v=document.getElementById('dtS').value.trim();
   if(DT.v==='find'&&v&&v===ARC.q&&ARC.find){const R=document.querySelector('#dt .srf'),t=R&&srMark(R);if(t)t.click();return}srGo(v)},true);
  window.addEventListener('keydown',e=>{if(e.target.id!=='dtS'||e.isComposing||DT.v!=='find')return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();srBack();return}const R=document.querySelector('#dt .srf');if(!R)return;const {rows}=srItems(R),c=SR.cur,i=e.target,k=e.key;if(!rows.length)return;let n=null;
   if(k==='ArrowDown')n=[Math.min(rows.length-1,c[0]+1),c[0]<0?0:c[1]];else if(k==='ArrowUp')n=c[0]>=0?[c[0]-1,c[1]]:null;else if(k==='ArrowRight'&&(c[0]>=0||i.selectionStart===i.value.length))n=c[0]<0?[0,0]:[c[0],Math.min(rows[c[0]].length-1,c[1]+1)];else if(k==='ArrowLeft'&&c[0]>=0)n=c[1]?[c[0],c[1]-1]:[-1,0];
   if(!n)return;e.preventDefault();SR.cur=n;const t=srMark(R);if(t&&t.closest('.sr-all'))t.scrollIntoView({block:'nearest'})},true)}}
