/* @load 20261222-2330 오늘의 도감 여러 장(12/22 David: 널리 알려진 작품, 배우, 배역을 돌아가며). live_today.css와 함께, 서버 arc_today_list(396)
   하루 아홉 장(작품, 배우, 배역 세 장씩). 아카이브 첫 화면을 열 때마다 다음 장부터, 7초마다 다음 장으로, 옆으로 밀거나 아래 막대를 누르면 직접 넘기고 그때부터는 멈춤.
   화면이 가려졌거나 작품 시트가 떠 있으면 시간이 흐르지 않음, 움직임 줄이기면 저절로 넘기지 않음. 규칙: docs/rules/2026-12-22-today-cards.md
   되돌리기 TD_ON=false(하루 한 장), 저절로 넘김만 끄기 TD_AUTO=false
   액자(12/22 David, 시안 34 A안 + 사진은 크게): 작품은 포스터 전체를 표지로, 배우는 크림 테두리 프로필, 배역은 아치와 후광. 끄기 TD_FRM=false */
const TD_ON=true,TD_AUTO=true,TD_T=7000,TD_FRM=true;
const TDY={L:[],i:0,run:false,left:TD_T,at:0,sw:0,busy:0};
if(TD_ON&&typeof rtRootHTML==='function'&&typeof arcToday==='function'){
 const kday=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10),one=arcToday,data=rtExpData,html=rtRootHTML,show=rtShow;
 const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 const keep=()=>{try{localStorage.setItem('dc_td_i',JSON.stringify({k:TDY.day,i:TDY.i}))}catch(e){}};
 const set=i=>{const n=TDY.L.length;TDY.i=((i%n)+n)%n;ARC.today=TDY.L[TDY.i];keep()};
 const put=L=>{TDY.L=L;TDY.day=kday();let i=0;try{const o=JSON.parse(localStorage.getItem('dc_td_i')||'null');if(o&&o.k===TDY.day)i=o.i+1}catch(e){}set(i);return ARC.today};
 /* 12/23 하루치로 받아 둔 카드에 작품 속 배역 사진(rp)이 없으면 다시 받음 */
 try{const o=JSON.parse(localStorage.getItem('dc_c_arctl')||'null');if(o&&(o.d||[]).some(x=>x.kind==='role'&&x.rp===undefined))localStorage.removeItem('dc_c_arctl')}catch(e){}
 let P=null;
 arcToday=async function(){if(TDY.L.length)return ARC.today;const k=kday();try{const o=JSON.parse(localStorage.getItem('dc_c_arctl')||'null');if(o&&o.k===k&&o.d&&o.d.length)return put(o.d)}catch(e){}
  if(!P)P=rpc('arc_today_list').then(d=>{if(!Array.isArray(d)||!d.length)return one();try{localStorage.setItem('dc_c_arctl',JSON.stringify({k,d}))}catch(e){}return put(d)},()=>one()).finally(()=>{P=null});return P};
 const bars=()=>`<div class="td-bar" role="group" aria-label="오늘의 도감 ${TDY.L.length}장">${TDY.L.map((x,i)=>`<button type="button" data-td="${i}" aria-label="${i+1}번째 장, ${esc(x.kind==='work'?x.t:x.kind==='actor'?x.n:x.ch)}"${i===TDY.i?' class="on" aria-current="true"':''}><i${i<TDY.i?' style="transform:scaleX(1)"':''}></i></button>`).join('')}</div>`;
 /* 액자: 원본 크기를 재서 고른 사진(d.img, d.p)을 그대로 씀. 작품 이름은 포스터에 늘 적혀 있으므로 따로 쓰지 않음(12/22 David). 포스터에 제목이 아예 없는 것(TD_NT)만 이름을 씀 */
 const pic=d=>{if(d.kind==='role'&&d.rp)return rolePic(d).replace('/t/p/w780/','/t/p/w1280/');const p=d.kind==='role'?d.img:d.p;return p&&p[0]==='/'?rtImg('https://image.tmdb.org/t/p/w500'+p):data().bg};
 const TD_NT=['/zVlPICh3R00zQ3QLshXlDWffGwg.jpg']; /* 오징어 게임 */
 const frame=(D,d)=>{const w=d.kind==='work',nt=w&&TD_NT.includes(d.p),tx=`<small>${esc(D.small)}</small>${w&&!nt?'':`<h2>${esc(D.name)}</h2>`}${D.sub?`<p>${esc(D.sub)}</p>`:''}${!d.sum&&D.tags&&D.tags.length?`<div class="arc-tg">${D.tags.slice(0,3).map(t=>`<em>${esc(t)}</em>`).join('')}</div>`:''}`,al=w?`《${D.name}》 포스터`:d.kind==='actor'?`${D.name} 프로필 사진`:`${D.name} 배역 사진`;
  return `<div class="rt-hd tdf td-${d.kind[0]==='w'?'w':d.kind[0]==='a'?'a':'r'}${nt?' nm':''}" data-act="rt-open" data-tid="${esc(D.tid||'')}" data-wk="${esc(D.wk||'')}"><div class="tdf-b"><span class="tdf-p">${d.kind==='role'&&d.rp?`<i class="tdf-i" role="img" aria-label="${esc(al)}" style="background-image:url('${esc(pic(d))}')"></i>`:`<img src="${esc(pic(d))}" alt="${esc(al)}" draggable="false">`}</span>${w?'':`<div class="tdf-t">${tx}</div>`}</div>${w?`<div class="tdf-t">${tx}</div>`:''}</div>`};
 rtRootHTML=function(D,k){let h=html.apply(this,arguments);if(k!=='exp')return h;const d=ARC.today;
  if(TD_FRM&&d&&d.kind&&D.bg){const t=document.createElement('div');t.innerHTML=h;t.querySelectorAll('.rt-bg,.rt-fade').forEach(x=>x.remove());t.querySelector('.rt-hd').outerHTML=frame(D,d);h=t.innerHTML}
  if(TDY.L.length>1)h=h.replace('<div class="rt-tk"',()=>bars()+'<div class="rt-tk"');return h};
 const long=()=>{const h=document.querySelector('#rtRoot[data-k="exp"] .rt-hd h2');if(h)h.classList.toggle('td-l',h.textContent.length>10)};
 const paint0=rtRepaint;rtRepaint=function(){const r=paint0.apply(this,arguments);long();return r};
 rtShow=function(k){if(k==='exp'&&TDY.L.length){if(TDY.day!==kday()){TDY.L=[];ARC.today=undefined}else set(TDY.i+1)}
  const r=show.apply(this,arguments);if(k==='exp'&&r){long();TDY.run=TD_AUTO&&!still();TDY.left=TD_T;TDY.at=Date.now()}return r};
 /* 사진을 먼저 받아 두고 겹쳐서 바꿈. 아래 네 칸은 다시 그리지 않음 */
 const go=async(i,auto)=>{const el=document.querySelector('#rtRoot[data-k="exp"]');if(!el||RT.k!=='exp'||TDY.L.length<2)return;const me=++TDY.busy;set(i);TDY.left=TD_T;
  const D=data(),b=el.querySelectorAll('.td-bar button');b.forEach((x,j)=>{const on=j===TDY.i;x.classList.toggle('on',on);const f=x.querySelector('i');if(f)f.style.transform=`scaleX(${j<TDY.i?1:0})`;if(on)x.setAttribute('aria-current','true');else x.removeAttribute('aria-current')});
  const src=TD_FRM?pic(TDY.L[TDY.i]):D.bg;if(src)await Promise.race([new Promise(r=>{const m=new Image();m.onload=m.onerror=r;m.src=src}),new Promise(r=>setTimeout(r,1500))]);
  if(me!==TDY.busy||!el.isConnected||RT.k!=='exp')return;
  const t=document.createElement('div');t.innerHTML=rtRootHTML(D,'exp');const bg=t.querySelector('.rt-bg'),hd=t.querySelector('.rt-hd'),old=[...el.querySelectorAll('.rt-bg')];
  if(bg&&old.length){bg.classList.add('td-in');old[old.length-1].after(bg);setTimeout(()=>old.forEach(x=>x.remove()),still()?0:520)}
  /* 앞 장은 제자리에서 흐려지고 새 장이 그 위로 */
  const o=el.querySelector('.rt-hd:not(.td-out)');el.querySelectorAll('.td-out').forEach(x=>x.remove());hd.classList.add('td-in');o.before(hd);
  if(TD_FRM&&!still()){o.classList.add('td-out');o.removeAttribute('data-act');o.setAttribute('aria-hidden','true');o.style.height=hd.offsetHeight+'px';setTimeout(()=>o.remove(),380)}else o.remove();
  long();TDY.left=TD_T;
  const nx=TDY.L[(TDY.i+1)%TDY.L.length],c=ARC.today;ARC.today=nx;try{const u=TD_FRM?pic(nx):data().bg;if(u)new Image().src=u}finally{ARC.today=c}
  if(!auto)try{track('today_card',{m:{i:TDY.i,k:c.kind}})}catch(e){}};
 const bar=()=>{const b=document.querySelector('#rtRoot .td-bar .on i');if(b)b.style.transform=`scaleX(${TDY.run?Math.max(0,Math.min(1,1-TDY.left/TD_T)):1})`};
 setInterval(()=>{const n=Date.now(),dt=Math.min(400,n-TDY.at);TDY.at=n;if(RT.k!=='exp'||document.hidden)return;if(TDY.run&&TDY.L.length>1){const s=document.getElementById('dSheet');if((s&&!s.hidden)||document.querySelector('.modal.on,.mo.on,#wkModal.on,#gate,#onb'))return;TDY.left-=dt;if(TDY.left<=0)go(TDY.i+1,true)}bar()},100);
 const inHero=e=>{const r=e.target.closest&&e.target.closest('#rtRoot[data-k="exp"]');return r&&!e.target.closest('.rt-tiles,.rt-tk,.arc-q')?r:null};
 let x0=0,y0=0,on=false;
 document.addEventListener('touchstart',e=>{on=!!inHero(e)&&e.touches.length===1;if(on){x0=e.touches[0].clientX;y0=e.touches[0].clientY}},{passive:true});
 document.addEventListener('touchend',e=>{if(!on)return;on=false;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.4){TDY.sw=Date.now();TDY.run=false;go(TDY.i+(dx<0?1:-1))}},{passive:true});
 /* live_root.js의 누름 처리(document)보다 먼저 받아야 막대를 눌렀을 때 첫 화면이 닫히지 않음 */
 window.addEventListener('click',e=>{const r=inHero(e);if(!r)return;const b=e.target.closest('[data-td]');if(b){e.preventDefault();e.stopPropagation();TDY.run=false;if(e.detail)b.blur();go(+b.dataset.td);return}
  if(e.target.closest('.td-bar')||Date.now()-TDY.sw<400){e.preventDefault();e.stopPropagation()}},true);
 /* 키보드로 훑는 동안에는 넘기지 않음 */
 document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches('#rtRoot[data-k="exp"] :focus-visible'))TDY.run=false});
}
