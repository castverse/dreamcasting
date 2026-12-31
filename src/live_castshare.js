/* @load 20261229-0700 완성한 캐스팅 공유(12/29 David, 시안 54번 A안): "내 캐스팅 올리기"와 "친구에게 물어보기"를 나눔
   올리기: 고른 배우의 공개 라이선스 사진과 회색 포스터(사진이 없으면 이름만, 득표와 원작 배우 이름 없음) 이미지를 피드용, 스토리용으로 만들어 Threads, X, 인스타그램, 저장으로.
   친구에게: 내 답은 넣지 않고 질문과 링크만. 휴대폰은 공유 목록, 노트북은 복사하고 버튼 아래 한 줄로 알림(배우 이름을 덮는 토스트를 쓰지 않음).
   규칙은 docs/rules/2026-12-29-cast-share.md. 되돌리기 CS_ON=false */
var CS_ON=true;const CS={card:'',d:null,f:'feed',b:{},u:{},n:0,asked:null,t:0};
const csTouch=()=>matchMedia('(pointer:coarse)').matches;
/* 판 종류를 풀어 쓴 한 줄. 노트북 작품 화면과 이미지가 같은 말을 씀 */
function csVer(cat){const v=verLabel(cat)||'';return v==='리메이크판'?'지금 다시 만든다면':v==='실사판'?'실사로 만든다면':/판$/.test(v)?v.replace(/판$/,'')+'에서 다시 만든다면':'지금 다시 캐스팅한다면'}
/* 공유할 자료를 한 모양으로. 원작 배우를 그대로 둔 배역은 배우 이름 대신 "원작 그대로" */
function csNorm(d){const t=(DECK||[]).find(x=>x.id===d.tid)||(TOPICS||[]).find(x=>x.id===d.tid)||{},rs=t.roles||[];
 /* 12/31: 이미지와 링크 카드에는 우리 자료의 한글 이름(raw)을 같이 씀. raw와 배역 번호로 서버가 링크 카드를 그림 */
 const rows=(d.rows||[]).map(r=>{const o=rs.find(x=>+r.rid?+x.id===+r.rid:chS(x.ch||'')===r.ch),nm=dnS(r.name||''),og=r.orig||(o&&o.orig),keep=!!(r.keep||(og&&shNm(og)===r.name)),
  c=o&&[o.mine,...(o.cands||[])].find(x=>x&&x.name&&shNm(x.name)===r.name),raw=r.raw||(c?c.name:r.name||''),ko=raw.replace(/\s*\(.*\)$/,'');
  return {ch:r.ch,rid:+r.rid||(o?+o.id:0),raw,keep,name:keep?'원작 그대로':/[가-힣]/.test(ko)?ko:nm}});
 return {...d,ver:csVer(d.cat||t.cat),rows}}
function csLink(tid,kind,d){return shRefUrl(location.origin+location.pathname.replace(/index\.html$/,'')+'#'+tid,kind,d)}
/* 링크 카드(12/31): 고른 배우가 담긴 미리보기 주소 castverse.app/c/<코드>. 코드는 고른 내용으로 정해져 서버 답을 기다리지 않고 앎. 규칙은 docs/rules/2026-12-31-share-link-card.md, 되돌리기 CS_CARD=false */
const CS_CARD=true;
async function csCard(d){CS.card='';if(!CS_CARD||!d.rows.length||d.rows.some(r=>!r.rid)||!window.crypto||!crypto.subtle||location.hostname!=='castverse.app')return;const n=CS.n,url=CS.url;
 const rows=d.rows.slice(0,20).map(r=>({rid:r.rid,name:r.keep?'':r.raw,keep:r.keep})),h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(['2',d.tid,...rows.map(r=>`${r.rid}:${r.keep?'=':r.name}`)].join('|')));
 const code=[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16),u=new URL(url);u.pathname='/c/'+code;if(n!==CS.n)return;CS.card=u.toString();
 let ok=false;try{const r=await fetch(`${SB_URL}/functions/v1/sharecard`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({tid:d.tid,rows})});ok=r.ok&&(await r.json()).code===code}catch(e){}
 if(!ok&&n===CS.n){CS.card='';document.querySelectorAll('#csSh .cs-r[data-k="threads"] small,#csSh .cs-r[data-k="x"] small').forEach(e=>e.textContent='글과 링크가 채워진 창이 열려요')}}
const csText=d=>`《${d.title}》 ${d.ver}, 내 캐스팅은 이래요. 너라면 누구를 캐스팅할래?`;

/* ---------- 이미지 ---------- */
const CS_F="'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif",CS_T=Math.tan(8*Math.PI/180);
let CS_LG=null;
/* 이미지에 넣을 배우 사진과 포스터(12/30 PT David "응": 링크 카드와 같은 모양). 써도 되는 사진인지는 서버가 정함. 못 받으면 이름만 */
async function csPhotos(d){if(!CS_CARD||d.rows.some(r=>!r.rid)||location.hostname!=='castverse.app')return null;
 const L=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
 try{const r=await fetch(`${SB_URL}/functions/v1/sharecard`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({photos:true,tid:d.tid,rows:d.rows.slice(0,20).map(r=>({rid:r.rid,name:r.keep?'':r.raw,keep:r.keep}))}),signal:AbortSignal.timeout(7000)});if(!r.ok)return null;const j=await r.json();
  return {po:j.poster?await L(j.poster.data):null,ph:await Promise.all((j.ph||[]).map(async p=>{const im=p&&await L(p.data);return im?{...p,im}:null}))}}catch(e){return null}}
/* 회색으로 낮춘 포스터를 x0~x1, 0~y1에 */
function csPoster(c,im,W,y1){const o=document.createElement('canvas');o.width=W;o.height=y1;const g=o.getContext('2d'),k=Math.max(W/im.width,y1/im.height),w=im.width*k,h=im.height*k;g.drawImage(im,(W-w)/2,(y1-h)*.22,w,h);g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,y1);g.globalCompositeOperation='source-over';
 g.fillStyle='rgba(11,11,11,.5)';g.fillRect(0,0,W,y1);const q=g.createLinearGradient(0,0,W,0);q.addColorStop(0,'rgba(11,11,11,.5)');q.addColorStop(.75,'rgba(11,11,11,0)');g.fillStyle=q;g.fillRect(0,0,W,y1);c.drawImage(o,0,0)}
/* 굵은 글자(900)는 휴대폰에서 평소 받지 않으므로 이미지를 만들 때 받음. 4초 안에 못 받으면 있는 글꼴로 */
async function csReady(d,P){const s=[d.title,d.ver,'너라면누구를캐스팅할래?가상실제이에요아니원작그대로외역사진잘라씀',...((P&&P.ph)||[]).map(p=>p?p.by+p.lic:''),...d.rows.flatMap(r=>[r.ch,r.name])].join('');
 if(!document.getElementById('csFont')){const l=document.createElement('link');l.id='csFont';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700;900&display=swap';l._p=new Promise(r=>{l.onload=l.onerror=r});document.head.appendChild(l)}
 if(!CS_LG){CS_LG=new Image();CS_LG.src='brand/icon-512.png?v=2'}
 const w=(async()=>{await document.getElementById('csFont')._p;await Promise.all([900,700].map(k=>document.fonts.load(`${k} 100px 'Noto Sans KR'`,s)).concat(CS_LG.decode().catch(()=>{})))})();
 await Promise.race([w.catch(()=>{}),new Promise(r=>setTimeout(r,4000))])}
function csDraw(d,story,P){if(P&&P.ph.some(Boolean))return csDrawPh(d,story,P);const W=1080,H=story?1920:1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d'),K='#0B0B0B';
 const G=story?{sy:281,ss:48,ty:318,py:560,px:360,ry:574,rh:762,qs:50,q:1405,u:0,ws:26,w:1588,ls:104,lx:56,ly:1440}:{sy:90,ss:46,ty:128,py:390,px:350,ry:402,rh:752,qs:42,q:1210,u:1265,ws:24,w:1310,ls:92,lx:64,ly:1204};
 const xl=y=>G.px-(y-G.py)*CS_T,font=(s,w)=>{c.font=`${w} ${s}px ${CS_F}`;try{c.letterSpacing=(w===900?-.045*s:0)+'px'}catch(e){}},wd=t=>c.measureText(t).width;
 const fit=(t,w,max,wt,min)=>{let s=max;font(s,wt);const m=wd(t);if(m>w)s=Math.max(min||20,Math.floor(s*w/m));font(s,wt);return s},cut=(t,w)=>{if(wd(t)<=w)return t;let a=[...t];while(a.length>1&&wd(a.join('')+'…')>w)a.pop();return a.join('').trim()+'…'};
 /* 두 줄이 더 크게 들어가면 띄어쓰기에서 나눔 */
 const two=(t,w,max1,max2,wt,min)=>{const s1=fit(t,w,max1,wt,min);let b={s:s1,L:[t]};const p=t.split(' ');for(let i=1;i<p.length;i++){const L=[p.slice(0,i).join(' '),p.slice(i).join(' ')],s=Math.min(...L.map(x=>fit(x,w,max2,wt,min)));if(s>b.s*1.08)b={s,L}}font(b.s,wt);return b};
 c.fillStyle=K;c.fillRect(0,0,W,H);c.textBaseline='middle';c.textAlign='left';
 if(P&&P.po)csPoster(c,P.po,W,G.py);
 c.fillStyle='#F4EBD0';fit(d.ver,W-128,G.ss,700);c.fillText(d.ver,64,G.sy);
 c.fillStyle='#fff';{const b=two(d.title,W-118,190,104,900,56),n=b.L.length,lh=b.s*1.06,mid=G.ty+(n>1?124:112);b.L.forEach((x,i)=>c.fillText(cut(x,W-100),58,mid+(i-(n-1)/2)*lh))}
 c.fillStyle='#FF7A1A';c.beginPath();c.moveTo(G.px,G.py);c.lineTo(W,G.py);c.lineTo(W,H);c.lineTo(xl(H),H);c.closePath();c.fill();
 let R=d.rows,more=0;if(R.length>6){more=R.length-5;R=R.slice(0,5)}const N=R.length+(more?1:0),row=Math.min(236,G.rh/N),y0=G.ry+(G.rh-row*N)/2;
 R.concat(more?[{ch:'',name:`외 ${more}역`}]:[]).forEach((r,i)=>{const y=y0+row*(i+.5),x=xl(y);
  c.textAlign='right';c.fillStyle='#fff';{const w=x-26-36,b=two(r.ch,w,36,34,700,20),n=b.L.length;b.L.forEach((t,j)=>c.fillText(cut(t,w),x-26,y+(j-(n-1)/2)*b.s*1.2))}
  c.textAlign='left';c.fillStyle=K;{const w=W-x-40-36,b=two(r.name,w,Math.min(178,row*.92),row*.45,900,40),n=b.L.length;b.L.forEach((t,j)=>c.fillText(cut(t,w),x+40,y+(j-(n-1)/2)*b.s*1.04))}});
 const ln=(t,s,wt,y)=>{c.fillStyle=K;font(s,wt);c.fillText(t,xl(y)+40,y)};
 ln('너라면 누구를 캐스팅할래?',G.qs,900,G.q);if(G.u)ln('castverse.app',34,700,G.u);ln('가상 캐스팅이에요. 실제 캐스팅이 아니에요.',G.ws,700,G.w);
 if(CS_LG&&CS_LG.naturalWidth)c.drawImage(CS_LG,G.lx,G.ly,G.ls,G.ls);return cv}

/* 사진이 한 장이라도 있을 때: 위는 회색 포스터와 제목, 가운데 사선 칸에 배우, 아래 질문과 사진 출처(라이선스 조건이라 빼지 말 것). 모양은 supabase/functions/sharecard/draw.js와 맞춤 */
function csDrawPh(d,story,P){const W=1080,H=story?1920:1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d'),K='#0B0B0B',O='#FF7A1A',GAP=8;
 const font=(s,w)=>{c.font=`${w} ${s}px ${CS_F}`;try{c.letterSpacing=(w===900?-.045*s:0)+'px'}catch(e){}},wd=(t,s,w)=>{font(s,w);return c.measureText(t).width},tx=(t,x,y,s,w,f)=>{font(s,w);c.fillStyle=f;c.fillText(t,x,y)},cut=(t,s,w,m)=>{if(wd(t,s,w)<=m)return t;const a=[...t];while(a.length>1&&wd(a.join('')+'…',s,w)>m)a.pop();return a.join('').trim()+'…'};
 /* 띄어쓰기에서만 나눠 칸에 들어가는 가장 큰 크기 */
 const block=(t,wt,max,w,h,min)=>{for(let s=max;s>=min;s-=2){const L=[];for(const p of t.split(' ')){const l=L[L.length-1];if(l&&wd(l+' '+p,s,wt)<=w)L[L.length-1]=l+' '+p;else L.push(p)}if(L.length*s*1.06<=h&&L.every(x=>wd(x,s,wt)<=w))return {s,L}}return {s:min,L:[cut(t,min,wt,w)]}};
 c.textBaseline='alphabetic';c.fillStyle=K;c.fillRect(0,0,W,H);
 let R=d.rows.map((r,i)=>({...r,ph:P.ph[i]||null}));if(R.length>6)R=[...R.slice(0,5),{ch:'',name:`외 ${R.length-5}역`,ph:null}];
 const cr=[...new Set(R.filter(r=>r.ph).map(r=>`${r.ph.by} (${r.ph.lic})`))].map((t,i,A)=>(i?'':'사진 ')+t+(i<A.length-1?',':', 잘라 씀')),CL=[];for(const t of cr){const l=CL[CL.length-1];if(l&&wd(l+' '+t,18,700)<=W-112)CL[CL.length-1]=l+' '+t;else CL.push(t)}
 const by=story?1550:H-62-CL.length*24,y0=story?610:380,y1=by-(story?120:116);
 if(P.po)csPoster(c,P.po,W,y0);
 {let s=story?48:44;while(s>24&&wd(d.ver,s,700)>W-128)s--;tx(d.ver,64,story?300:88,s,700,'#F4EBD0');const top=story?326:112,b=block(d.title,900,story?150:140,W-124,y0-top-(story?30:26),44);b.L.forEach((t,i)=>tx(t,58,top+b.s*(.95+i*1.06),b.s,900,'#fff'))}
 const one=R.length===1,L=one?[{...R[0],ph:null},{ph:R[0].ph,ch:'',name:''}]:R,two=L.length>3,m=L.length===4?2:3,lines=two?[L.slice(0,m),L.slice(m)]:[L],hh=(y1-y0)/lines.length;
 lines.forEach((cs,li)=>{const a0=y0+li*hh+(li?GAP/2:0),a1=y0+(li+1)*hh-(li<lines.length-1?GAP/2:0),h=a1-a0,n=cs.length,md=(a0+a1)/2,X=(i,y)=>i<=0?0:i>=n?W:W*i/n-(y-md)*CS_T;
  cs.forEach((r,i)=>{const l=y=>X(i,y)+(i?GAP/2:0),z=y=>X(i+1,y)-(i<n-1?GAP/2:0),x0=l(a1),x1=z(a0),bw=x1-x0;c.save();c.beginPath();c.moveTo(l(a0),a0);c.lineTo(z(a0),a0);c.lineTo(z(a1),a1);c.lineTo(l(a1),a1);c.closePath();c.clip();
   if(r.ph){const p=r.ph,ty=a0+h*(two?.35:.36),tc=(l(ty)+z(ty))/2,cx=(p.fx+p.fw/2)*p.w,cy=(p.fy+p.fh/2)*p.h,k=Math.max(bw/p.w,h/p.h,Math.min((two?.5:.36)*h/(p.fh*p.h),2.4)),ix=Math.min(x0,Math.max(x1-p.w*k,tc-cx*k)),iy=Math.min(a0,Math.max(a1-p.h*k,ty-cy*k));c.drawImage(p.im,ix,iy,p.w*k,p.h*k);
    if(r.name){const g=c.createLinearGradient(0,a0,0,a1);g.addColorStop(.45,'rgba(0,0,0,0)');g.addColorStop(.8,'rgba(0,0,0,.78)');g.addColorStop(1,'rgba(0,0,0,.92)');c.fillStyle=g;c.fillRect(x0,a0,bw,h)}}else{c.fillStyle=O;c.fillRect(x0,a0,bw,h)}c.restore();
   if(!r.name)return;const f=r.ph?'#fff':K,x=l(a1-110)+(i?26:40),w=z(a1-20)-x-14,s0=one?120:n===2?(two?78:96):two?60:72,b=block(r.name,900,s0,w,s0*2.2,28),yb=a1-(two?20:28),yt=yb-b.L.length*b.s*1.06;
   b.L.forEach((t,j)=>tx(t,x-2,yt+b.s*(.93+j*1.06),b.s,900,f));if(r.ch){const s=two?28:32;tx(cut(r.ch+' 역',s,700,w),x,yt-8,s,700,f)}})});
 const q=y1+(by-y1)/2;if(CS_LG&&CS_LG.naturalWidth)c.drawImage(CS_LG,48,q-38,76,76);tx('너라면 누구를 캐스팅할래?',144,q+15,42,900,'#fff');{const t='castverse.app',w=wd(t,28,700);tx(t,W-56-w,q+10,28,700,'#F4EBD0')}
 c.fillStyle=O;c.fillRect(0,by,W,story?62+CL.length*24:H-by);tx('가상 캐스팅이에요. 실제 캐스팅이 아니에요.',56,by+36,24,700,K);CL.forEach((t,i)=>{let s=18;while(s>11&&wd(t,s,700)>W-112)s--;tx(t,56,by+64+i*24,s,700,K)});
 return cv}

/* ---------- 올리기 화면 ---------- */
const csI=k=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${k==='x'?'M6 6l12 12M18 6L6 18':k==='ok'?'M5 13l4.5 4.5L19 7':'M9 5l7 7-7 7'}"/></svg>`;
const csOpenNow=()=>!!document.querySelector('#csSh.on');
/* 작품 화면(노트북) 오른쪽을 쓰는 중인지 */
const csDesk=()=>typeof DT!=='undefined'&&DT.on&&DT.v==='work';
function csRows(){const T=csTouch(),L=T?[['ig','사진으로 올리기','인스타그램 등 앱을 골라요'],['threads','Threads','내 캐스팅 카드가 붙어요'],['x','X','내 캐스팅 카드가 붙어요'],['save','이미지만 저장','고른 크기로 저장해요']]:[['threads','Threads','내 캐스팅 카드가 붙어요'],['x','X','내 캐스팅 카드가 붙어요'],['ig','인스타그램','이미지를 저장하고 문구를 복사해요'],['save','이미지만 저장','고른 크기로 내려받아요']];
 return L.map(([k,n,s],i)=>`<button type="button" class="cs-r${i?'':' on'}" data-cs="to" data-k="${k}"><span><b>${n}</b><small>${s}</small></span>${csI('go')}</button>`).join('')}
async function csOpen(d0){if(!d0||!(d0.rows||[]).length)return;const d=csNorm(d0),desk=csDesk(),n=++CS.n;CS.d=d;CS.b={};Object.values(CS.u).forEach(u=>URL.revokeObjectURL(u));CS.u={};CS.f='feed';CS.url=csLink(d.tid,'team',d);csCard(d).catch(()=>{CS.card=''});
 let el=document.getElementById('csSh');if(el)el.remove();el=document.createElement('div');el.id='csSh';el.className=(desk?'dk':'s1sh')+' cs on';el.setAttribute('role','dialog');el.setAttribute('aria-label','내 캐스팅 올리기');if(!desk)el.setAttribute('aria-modal','true');
 el.innerHTML=`<div class="${desk?'':'s1sh-in '}cs-in"><header><h2>어디에 올릴까요?</h2><button type="button" class="cs-x" data-cs="x" aria-label="닫기">${csI('x')}</button></header>
 <div class="cs-pv"><div class="cs-im" role="status">이미지를 만들고 있어요</div><div class="cs-sg" role="group" aria-label="이미지 크기"><button type="button" data-cs="f" data-f="feed">피드용</button><button type="button" data-cs="f" data-f="story">스토리용</button></div></div>
 <div class="cs-ls">${csRows()}<p class="cs-ms" role="status"></p><div class="cs-tx"><small>함께 올라가는 글</small><p>${esc(csText(d))}<br>castverse.app</p></div></div></div>`;
 (desk?dtEl():document.body).appendChild(el);el.addEventListener('click',csClick);csSeg();if(desk)dtPaint();el.querySelector('.cs-x').focus({preventScroll:true});
 try{track('share_card_open',{m:{k:'team'}});track('share_view',{t:d.tid,r:+d.rid||null,m:{s:'team'}})}catch(e){}
 try{const P=await csPhotos(d);if(n!==CS.n)return;await csReady(d,P);for(const f of ['feed','story']){const cv=csDraw(d,f==='story',P),b=await new Promise(r=>cv.toBlob(r,'image/png'));if(n!==CS.n)return;CS.b[f]=b;CS.u[f]=URL.createObjectURL(b)}csSeg()}catch(e){console.warn('castshare',e);csSay('이미지를 만들지 못했어요. 글과 링크는 올릴 수 있어요')}}
function csClose(){const el=document.getElementById('csSh');if(!el)return;const dk=el.classList.contains('dk');el.remove();CS.n++;CS.d=null;if(dk&&typeof dtPaint==='function'){dtPaint();const b=document.querySelector('#dt [data-dt="csup"]');if(b)b.focus({preventScroll:true})}}
function csSeg(){const el=document.getElementById('csSh');if(!el)return;el.classList.toggle('cs-9',CS.f==='story');el.querySelectorAll('.cs-sg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===CS.f));const u=CS.u[CS.f];if(u)el.querySelector('.cs-im').innerHTML=`<img class="nc-keep" src="${u}" alt="${esc(`${CS.d.title}, 내 캐스팅 ${CS.d.rows.map(r=>r.ch+' '+r.name).join(', ')}`)}">`}
const csSay=(t,h)=>{const e=document.querySelector('#csSh .cs-ms');if(e){e.innerHTML=esc(t)+(h||'');e.scrollIntoView({block:'nearest'})}};
const csGo=(p,u)=>`${SB_URL}/functions/v1/go?p=${p}&k=share_team&u=${encodeURIComponent(u)}&s=${encodeURIComponent(SID)}`;
function csDown(){const u=CS.u[CS.f];if(!u)return false;const a=document.createElement('a');a.href=u;a.download=`castverse-${CS.f}.png`;a.click();return true}
const csFile=()=>{const b=CS.b[CS.f];if(!b)return null;const f=new File([b],`castverse-${CS.f}.png`,{type:'image/png'});return navigator.canShare&&navigator.canShare({files:[f]})?f:null};
async function csClick(e){const el=document.getElementById('csSh');if(e.target===el&&!el.classList.contains('dk')){csClose();return}const b=e.target.closest('[data-cs]');if(!b)return;const a=b.dataset.cs,d=CS.d;
 if(a==='x'){csClose();return}if(a==='f'){CS.f=b.dataset.f;csSeg();return}if(a!=='to'||!d)return;
 const k=b.dataset.k,txt=csText(d),cd=CS.card,url=cd||CS.url,T=csTouch();try{track('share_card',{m:{k:'team',via:k}});track('share_done',{t:d.tid,m:{s:'team',via:k,f:CS.f}})}catch(x){}
 if(k==='threads'||k==='x'){const s=k==='x'?`${txt}\n#캐스트버스 #가상캐스팅 @castverse_app`:txt,u=k==='x'?`https://x.com/intent/post?text=${encodeURIComponent(s)}&url=${encodeURIComponent(url)}`:`https://www.threads.com/intent/post?text=${encodeURIComponent(s)}&url=${encodeURIComponent(url)}`;
  /* 글쓰기 창은 글과 링크만 받으므로, 링크 카드를 못 만들었을 때 노트북에서는 이미지를 복사해 두고 붙여 넣게 함. 복사는 창이 열려 초점을 잃기 전에 시작 */
  let cp=null;if(!cd&&!T&&CS.b[CS.f]&&navigator.clipboard&&window.ClipboardItem)try{cp=navigator.clipboard.write([new ClipboardItem({'image/png':CS.b[CS.f]})])}catch(x){}
  let ok=false;if(cp)try{await Promise.race([cp,new Promise((_,r)=>setTimeout(r,900))]);ok=true}catch(x){}
  window.open(csGo(k==='x'?'xcom':'threads',u),'_blank','noopener');csSay(ok?'이미지도 복사해 뒀어요. 열린 글 창에 붙여 넣으면 함께 올라가요.':cd?'내 캐스팅 카드가 붙어 있어요. 새 창에서 글을 확인하고 올려 주세요.':'새 창에서 글을 확인하고 올려 주세요.');return}
 if(k==='ig'){const f=T&&csFile();if(f){try{navigator.clipboard.writeText(url).catch(()=>{})}catch(x){}try{await navigator.share({files:[f]});csSay('링크도 복사해 뒀어요. 글이나 스토리 링크 스티커에 붙여 넣을 수 있어요.')}catch(x){}return}
  if(!csDown()){csSay('이미지를 만드는 중이에요. 잠시 뒤 다시 눌러 주세요.');return}let ok=true;try{await navigator.clipboard.writeText(`${txt}\n${url}\n@${IG_HANDLE} #캐스트버스 #가상캐스팅`)}catch(x){ok=false}
  csSay(ok?'이미지를 저장하고 문구를 복사했어요. ':'이미지를 저장했어요. ',`<a href="${esc(csGo('instagram','https://www.instagram.com/'))}" target="_blank" rel="noopener">인스타그램 열기</a>`);return}
 if(k==='save'){const f=T&&/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&csFile();if(f){/* 아이폰은 공유 목록의 "이미지 저장"이라야 사진첩에 들어감 */try{await navigator.share({files:[f]})}catch(x){}return}csSay(csDown()?'이미지를 저장했어요.':'이미지를 만드는 중이에요. 잠시 뒤 다시 눌러 주세요.')}}

/* ---------- 친구에게 물어보기 ---------- */
/* 배역 번호가 없는 링크는 초대 코드 입구로 가므로(docs/rules/2026-12-23-one-role-link.md) 첫 배역을 붙임. 내가 고른 배우는 넣지 않음 */
async function csAsk(t,r){r=r||(t.roles||[]).find(x=>!x._re);const v=verLabel(t.cat)||'',q=`《${t.title}》${v?' '+v:''}, 너라면 누구를 캐스팅할래?`,url=csLink(t.id,'ask',r?{rid:r.id}:null),say=via=>{try{track('share_done',{t:t.id,r:r?r.id:null,m:{s:'ask',via}})}catch(e){}};
 if(csTouch()&&navigator.share){try{await navigator.share({text:q,url});say('list')}catch(e){}return}
 try{await navigator.clipboard.writeText(`${q}\n${url}`)}catch(e){dSheet('친구에게 물어보기',`<p class="dt-url">${esc(q)}<br>${esc(url)}</p>`);return}
 say('copy');CS.asked=t.id;clearTimeout(CS.t);const re=()=>{if(typeof DT!=='undefined'&&DT.on)dtPaint();if(typeof d4Paint==='function'&&D4.box)d4Paint()};CS.t=setTimeout(()=>{CS.asked=null;re()},12000);re()}
const csAskTx=t=>CS.asked===t.id?`${csI('ok')}질문을 복사했어요`:'친구에게 물어보기';
const csAskMs=t=>CS.asked===t.id?'<p class="cs-am" role="status">카카오톡이나 DM 대화창에 붙여 넣어 보세요.</p>':'';

/* ---------- 노트북 작품 화면과 휴대폰 결과 화면 ---------- */
/* 노트북: X는 live_desk.js dtWkData */
function csFromWork(X){const R=X.R.filter(x=>x.me&&!x.cast);return R.length?{tid:X.t.id,rid:+R[0].r.id,cid:+R[0].me.id>0?+R[0].me.id:0,title:X.t.title,cat:X.t.cat,rows:R.map(x=>({ch:chS(x.r.ch||''),name:shNm(x.me.name||x.r.orig||''),keep:!!x.me.keep,rid:+x.r.id,raw:x.me.name||''}))}:null}
function csWorkBtns(X,done){const t=X.t,up=done&&csFromWork(X);
 return (up?`<button type="button" class="dt-b1${csOpenNow()?' cs-of':''}" data-dt="csup" aria-expanded="${csOpenNow()}">내 캐스팅 올리기</button>`:'')+`<button type="button" class="dt-b2 cs-ab" data-dt="wask">${csAskTx(t)}</button>${csAskMs(t)}`}
function csPhoneBtns(t){return `<div class="d4-bt cs-bt"><button type="button" class="ds-btn" data-act="hcshare">내 캐스팅 올리기</button><button type="button" class="ds-btn cs-sec" data-act="cs-ask">${csAskTx(t)}</button>${csAskMs(t)}</div>`}
if(CS_ON){
 {const f=shOpen;shOpen=async function(kind,d){if(kind==='team')return csOpen(d);return f.apply(this,arguments)}}
 /* 다른 화면으로 가거나 다른 작품으로 넘기면 닫음 */
 {const f=dtPaint;dtPaint=function(){const r=f.apply(this,arguments);const el=document.getElementById('csSh');if(el&&el.classList.contains('dk')&&CS.d&&(!DT.on||DT.v!=='work'||dtTry(()=>dtWkData().t.id,'')!==CS.d.tid))csClose();return r}}
 addEventListener('hashchange',()=>{const el=document.getElementById('csSh');if(el&&!el.classList.contains('dk'))csClose()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&csOpenNow()){e.preventDefault();csClose()}});
 document.addEventListener('click',e=>{if(!e.target.closest('[data-act="cs-ask"]'))return;e.preventDefault();const t=curTopic();if(t)csAsk(t)})}
