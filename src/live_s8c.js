/* @load 20261228-0702 사선 칸 3: 아카이브 첫 화면 네 칸(작품, 배우, 배역, 내 도감). 자료와 이동은 예전 도감(live_wcover, live_amap, live_rmap, live_shelf) 그대로
   가나다 배우 목록, 결마다 배역 목록, 배우 지도 전체, 배역 페이지는 예전 화면으로 넘어감. 규칙은 docs/rules/2026-12-28-diagonal.md */
const S8R={list:'',ac:0,q:new Set(),bk:null,wi:-1,raf:0};
const S8_ARC=[['explore','작품'],['actors','배우'],['types','배역'],['mydex','내 도감']];
function s8ArcI(){return ARC.v==='works'?1:ARC.v==='people'||ARC.v==='map'&&!ARC.id&&!ARC.to?2:ARC.v==='roles'&&S8R.list!=='types'?3:ARC.v==='mine'?4:0}
S8V.arc={key:()=>'arc',op:()=>s8ArcI()-1,ws(o){const L=[];for(let i=0;i<4;i++)L.push(i===o?1164:92);return L},go(i){S8R.list='';hashGo(S8_ARC[i-1][0])},then(){if(s8ArcI()===1)s8Rail()}};
const s8Tl=l=>`<b>${l}</b>`;
/* 작품: 표지가 사선으로 이어지는 줄. 자리는 도감의 줄(WC.i)을 그대로 따름 */
function s8Works1(){const c=WC.c;if(!c)return s8Fl(330,500,['<p class="s8-k">도감을 펼치는 중이에요</p>']);const a=c.S[0].y,z=c.S[c.S.length-1].y;
 return `<div class="s8-rl" id="s8Rl" role="group" aria-label="작품 표지"></div><div class="s8-yr"><b class="s8-y" id="s8Y"></b><div class="s8-yt"><strong id="s8Tt"></strong><span id="s8Tn"></span><div class="s8-bt">${s8B('작품 열기','wopen')}${s8L(ARC.gen||'장르 전체','wgen')}</div></div><div class="s8-rg"><div class="s8-tk" aria-hidden="true">${c.S.map((s,i)=>`<i${s.y%10===0||i===0&&s.y%10<6?' class="d"':''}>${s.y%10===0&&s.y<z-2?`<u${s.y%20?' class="o"':""}>${s.y}</u>`:''}</i>`).join('')}</div><input type="range" id="s8Rg" min="0" max="${c.S.length-1}" step="1" aria-label="연도 고르기, ${a}년부터 ${z}년"></div></div>`}
/* 줄은 화면을 다시 그리지 않고 여기서만 바꿈(연도 막대를 끄는 손이 끊기지 않게) */
function s8Rail(){const b=document.getElementById('s8Rl'),c=WC.c;if(!b||!c||WC.i<0)return;b.style.height=s8Hh()-196*s8U()+'px';const i=WC.i,u=s8U(),W=1164*DT.W/1440,H=s8Hh()-196*u,t=H*S8_T,sm=66*u,bg=Math.min(H*.807,W*.56),mid=(W-bg)/2-t*.5,have=b._m||(b._m=new Map()),n=Math.ceil(mid/sm)+2;
 have.forEach((e,j)=>{if(Math.abs(j-i)>n){e.remove();have.delete(j)}});
 for(let j=Math.max(0,i-n);j<=Math.min(c.T-1,i+n);j++){const x=wcItem(c,j);let e=have.get(j);if(!e){e=document.createElement('button');e.type='button';e.dataset.s8a='wto';e.dataset.i=j;b.appendChild(e);have.set(j,e)}
  const on=j===i,d=j-i,l=on?mid:d<0?mid+d*sm:mid+bg+(d-1)*sm,key=(x?x.k:'')+on;e.style.left=l+'px';e.style.width=((on?bg:sm)+t-4*u)+'px';e.className=on?'on':'';e.tabIndex=on?0:-1;
  if(x&&e._k!==key){e._k=key;e.style.backgroundImage=wcBg(on?wcImg(x.p,'w780'):'',wcImg(x.p,'w342'));e.setAttribute('aria-label',x.t+(on?' 열기':''));e.textContent=x.p?'':x.t}else if(!x){const p=wcNeed(c,j);if(p)p.then(()=>s8RailSoon()).catch(()=>{})}}
 const s=wcSeg(c,i),x=wcItem(c,i),q=(id,v)=>{const e=document.getElementById(id);if(e&&e.textContent!==v)e.textContent=v};q('s8Y',String(s.y));q('s8Tt',x?x.t:'');q('s8Tn',x&&x.s?x.s:x&&x.l?String(x.l):'');const r=document.getElementById('s8Rg');if(r&&document.activeElement!==r||r&&!S8R.dr)r.value=c.S.indexOf(s)}
function s8RailSoon(){if(S8R.raf)return;S8R.raf=requestAnimationFrame(()=>{S8R.raf=0;if(DT.v==='arc'&&s8ArcI()===1)s8Rail()})}
S8A.wto=b=>{const i=+b.dataset.i;if(i===WC.i)S8A.wopen();else{wcTo(i);s8RailSoon()}};
S8A.wopen=()=>{const x=WC.c&&wcItem(WC.c,WC.i);if(!x)return;const q=String(x.k).split(':');openWork(q[0]==='movie'?'movie':'tv',+q[1])};
S8A.wgen=()=>{s8Clk('#arc [data-act="arc-gen"]')};
/* 배우: 가운데 배우와 함께한 여섯 명 */
const S8_POS=[[640,34,226],[944,96,206],[604,312,190],[918,346,186],[574,556,176],[884,582,164]];
function s8AcId(){return S8R.ac||amStart(0)}
function s8Actors(){const id=s8AcId();if(!id)return s8Fl(260,520,['<h2 class="s8-h">어떤 배우부터<br>만나 볼까요?</h2>','<p class="s8-s">한 명을 고르면 함께 연기한 배우들이 이어져요</p>',`<div class="s8-bt">${s8B('배우 고르기','apick','m')}</div>`]);
 const d=AM.m.get(id);if(!d||!d.n){if(!S8R.q.has(id)){S8R.q.add(id);amNet(id).then(()=>dtPaint()).catch(()=>{S8R.bk=id;dtPaint()}).finally(()=>setTimeout(()=>S8R.q.delete(id),8e3))}return s8Fl(330,500,[`<p class="s8-k">${S8R.bk===id?'지도를 불러오지 못했어요':'함께한 배우를 찾는 중이에요'}</p>`,S8R.bk===id?`<div class="s8-bt">${s8B('배우 찾기','apick')}</div>`:''])}
 const u=s8U(),c=d.n[0],ln=x=>d.l.find(l=>l[0]===c[0]&&l[1]===x||l[1]===c[0]&&l[0]===x),L=d.n.slice(1).filter(x=>x[2]&&+x[3]===1).slice(0,6),k=DT.W/1440,V=s8Hh()/796,nm=f5Nm(c[1]);
 const P=S8_POS.map(([x,y,h])=>[(x-92)*k,y*V,h*u*.84,h*u]);
 return `<div class="s8-ap"><div class="s8-a0">${s8Ph(arcFace(c[1],c[2]),{al:nm,w:560,at:.36,c:'fx'})}<i class="s8-sh"></i></div><svg class="s8-ln" width="${1164*k}" height="${s8Hh()}" aria-hidden="true">${L.map((x,i)=>{const p=P[i];return `<line x1="${330*k}" y1="${s8Hh()*.36}" x2="${p[0]+p[2]/2}" y2="${p[1]+p[3]/2}"/>`}).join('')}</svg>${L.map((x,i)=>{const p=P[i],w=ln(x[0]);return `<button type="button" class="s8-af" data-s8a="aco" data-id="${x[0]}" style="left:${p[0]}px;top:${p[1]}px;--w:${p[2]}px;--h:${p[3]}px"><span>${dtImg(arcFace(x[1],x[2]),p[2],p[3],'')}</span><b>${esc(f5Nm(x[1]))}</b>${w&&w[2]?`<small>${esc(w[2])}</small>`:''}</button>`}).join('')}</div>`
  +s8Fl(0,340,[`<h2 class="s8-n1 a" style="${dtFs(nm)}">${esc(nm)}</h2>`,`<div class="s8-bt">${s8B('배우 열기','aopen','m',{h:`a/${c[1]}~${c[0]}`})}${s8B('배우 찾기','apick')}</div>`,`<div class="s8-lk">${s8L('지도 넓게 보기','aopen',{h:'amap/'+c[0]})}</div>`],'',36)}
S8A.aco=b=>{S8R.ac=+b.dataset.id};S8A.aopen=b=>rtOpenHash(b.dataset.h);S8A.apick=()=>amPick('c');
/* 배역: 네 번 고르면 한 명. RMAP_IMG의 배율과 위치는 3:4 칸 기준이라, 같은 높이의 3:4 칸을 가운데 두고 넓은 칸을 덮음 */
function s8RmBg(c){const [,z,s,x,y0]=RMAP_IMG[c],y=z==='w780'?44:y0,H=s8Hh(),W=DT.W*.555+s8S(),w0=H*.75;let w=w0*s/100,h=w/(z==='w780'?2/3:16/9),l=(W-w0)/2+(w0-w)*x/100;const k=Math.max(1,W/w);if(k>1){w*=k;h*=k;l=(W-w)/2}l=Math.min(0,Math.max(W-w,l));const t=Math.min(0,Math.max(H-h,(H-h)*y/100));return rmapBg(c).replace(/background-size[\s\S]*$/,`background-size:${w.toFixed(1)}px ${h.toFixed(1)}px;background-position:${l.toFixed(1)}px ${t.toFixed(1)}px`)}
function s8Roles1(){if(!RT16[RMAP.c])RMAP.c=RT16[ARC.type]?ARC.type:'WDMG';const c=RMAP.c,r=RTREP[c],n=((ARC.meta||{}).types||{})[c];
 return `<div class="s8-rp"><i class="nc-keep" style="${esc(s8RmBg(c))}"></i><i class="s8-sh"></i></div>`+s8Fl(0,440,[`<h2 class="s8-h">${esc(RT16[c])}</h2>`,`<p class="s8-s">${esc(r[1])} 《${esc(r[0])}》</p>`],'',40)
  +`<div class="s8-sws">${RTAX.map(([l,a,al,b,bl],i)=>`<div class="s8-sw" role="group" aria-label="${esc(l)}">${[[a,al],[b,bl]].map(([v,t])=>`<button type="button" data-s8a="rsw" data-i="${i}" data-v="${v}" aria-pressed="${c[i]===v}"><span>${esc(t)}</span></button>`).join('')}</div>`).join('')}<div class="s8-bt">${s8B(n?`이 결의 배역 ${fmt(n)}개 보기`:'이 결의 배역 보기','rgo','m')}</div></div>`}
S8A.rsw=b=>{RMAP.c=rmapTurn(+b.dataset.i,b.dataset.v);dtTry(rmapWarm)};
S8A.rgo=()=>{ARC.type=RMAP.c;S8R.list='types';arcPaint()};
/* 내 도감: 책 한 권을 펼치고 나머지는 책등으로. 다른 파일이 S8V.arc.shelf=()=>HTML을 두면 그것을 대신 그림 */
function s8Mine1(){if(typeof S8V.arc.shelf==='function')return S8V.arc.shelf();const d=ARC.mine;if(!d)return s8Fl(330,500,['<p class="s8-k">선반을 꺼내는 중이에요</p>']);const L=shfList(d);if(!L.length)return s8Fl(230,560,['<h2 class="s8-h">첫 작품이<br>꽂힐 자리예요</h2>','<p class="s8-s">배역을 캐스팅하면 그 작품이 여기에 책으로 꽂혀요</p>',`<div class="s8-bt">${s8B('첫 배역 캐스팅하기','mgo','m')}</div>`]);
 const x=L.find(y=>y.k===SHF.k)||L[0];SHF.k=x.k;if(!x._n8){x._n8=1;const N=x.r.filter(r=>r.n&&!arcFace(r.n,r.p)).map(r=>r.n);if(N.length)loadNames(N).then(()=>dtPaint()).catch(()=>{})}
 const op=shfOpen(x)[0],km=/^(movie|tv):(\d+)$/.exec(x.k||''),R=x.r.filter(r=>r.n).slice(0,3),i0=Math.max(0,Math.min(L.length-7,L.indexOf(x)-3)),B=L.slice(i0,i0+7).filter(y=>y!==x);
 return `<div class="s8-bk"><div class="s8-bc">${x.p?`<img class="nc-keep" src="${esc(ckSz(arcPo(x.p),'w780'))}" alt="${esc(x.t)} 포스터" draggable="false">`:`<b>${esc(x.t)}</b>`}</div><div class="s8-bp"></div>${B.map((y,i)=>`<button type="button" class="s8-bs" data-s8a="mbk" data-k="${esc(y.k)}" style="--i:${i};--c:${shfClr(y)}" aria-label="${esc(y.t)}"><b>${esc(shfT(y.t))}</b><em>${esc(y.y||'')}</em></button>`).join('')}</div>`
  +`<div class="s8-bm">${s8Fl(50,240,[`<p class="s8-k">내 캐스팅</p>`,...R.map(r=>`<div class="s8-br"><small>${esc(chS(r.ch||''))}</small><b>${esc(dnS(r.n||''))}</b></div>`),!R.length?`<div class="s8-br"><b>${esc(x.t)}</b></div>`:'',op?`<div class="s8-br"><small>${esc(chS(op.ch||''))}</small>${s8B('고르기','mcast','k',{tid:op.g,id:+op.id})}</div>`:'',km?`<div class="s8-lk">${s8L('작품 보기','mwk',{m:km[1],id:km[2]})}</div>`:''])}</div>`+(i0>0||i0+7<L.length?`<div class="s8-bn">${i0>0?s8B('앞 책','mpg','',{i:Math.max(0,L.indexOf(x)-6)}):''}${i0+7<L.length?s8B('다음 책','mpg','',{i:Math.min(L.length-1,L.indexOf(x)+6)}):''}</div>`:'')}
S8A.mbk=b=>{SHF.k=b.dataset.k};S8A.mpg=b=>{const y=shfList(ARC.mine)[+b.dataset.i];if(y)SHF.k=y.k};S8A.mgo=()=>dtCast();
S8A.mcast=b=>goDeck(b.dataset.tid,+b.dataset.id,null,'shelf');S8A.mwk=b=>openWork(b.dataset.m,+b.dataset.id);
S8V.arc.h=()=>{const o=s8ArcI(),F=[s8Works1,s8Actors,s8Roles1,s8Mine1];return s8Wrap('arc a'+o,S8_ARC.map(([,l],i)=>s8P(i+1,{c:'key',l,cl:s8Tl(l),op:i+1===o?F[i]():''})).join(''))};

if(S8.on){const f=dtView;dtView=function(){const v=f.apply(this,arguments);return v==='col'&&!RT.k&&!dtTry(()=>wpOn(),false)&&document.body.classList.contains('arc-on')&&dtTry(s8ArcI,0)?'arc':v};
 for(const n of ['arcPaint','wcDraw']){const g=eval(n),h=function(){const r=g.apply(this,arguments);if(DT.on){if(n==='wcDraw'&&DT.v==='arc'&&document.getElementById('s8Rl'))s8RailSoon();else setTimeout(()=>dtTry(dtPaint),0)}return r};if(n==='arcPaint')arcPaint=h;else wcDraw=h}
 {const g=arcMine;arcMine=function(){const p=g.apply(this,arguments);if(DT.on&&DT.v==='arc')Promise.resolve(p).then(()=>dtTry(dtPaint)).catch(()=>{});return p}}
 addEventListener('hashchange',()=>{if(arcHash()!=='types')S8R.list=''});
 /* 배역 목록에서 배역 칸을 다시 누르면 네 갈래 화면으로 */
 document.addEventListener('click',e=>{const b=S8R.list&&e.target.closest&&e.target.closest('#arc [data-act="arc-go"][data-h="types"],#arc [data-act="arc-map"]');if(!b||!DT.on)return;e.preventDefault();e.stopPropagation();S8R.list='';dtPaint()},true);
 document.addEventListener('input',e=>{if(e.target.id!=='s8Rg'||!WC.c)return;const s=WC.c.S[+e.target.value];if(s){S8R.dr=1;wcTo(s.b);clearTimeout(S8R.dt);S8R.dt=setTimeout(()=>{S8R.dr=0;s8RailSoon()},400);const y=document.getElementById('s8Y');if(y)y.textContent=s.y}});
 let wh=0;document.addEventListener('wheel',e=>{if(DT.v!=='arc'||!e.target.closest||!e.target.closest('#s8Rl'))return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,n=Date.now();if(Math.abs(d)<8||n-wh<220)return;wh=n;wcTo(WC.i+(d>0?1:-1));s8RailSoon()},{passive:true})}
