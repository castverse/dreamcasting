/* @load 20261230-1200 휴대폰 사선 배치 1(시안 66번, 12/29 David "모바일 시안으로 적용해줘", docs/rules/2026-12-30-mobile-diagonal.md)
   데스크탑이 아닌 화면에서만 html.m66이 켜짐. 자료, 누르기, 기록은 예전 화면 그대로 쓰고 자리와 모양만 바꿈.
   이 파일: 켜고 끄기, 얼굴 자리 셈, 아래 메뉴, 배역 투표, VS 한판, 촉, 리그. 나머지 화면은 live_m66b.js
   끄기 ?m66=0(기기에 기억), 켜기 ?m66=1, 모두 끄기 M66_ON=false */
const M66_ON=true,P6T=.1405;/* 8도 */
const P6={on:(()=>{try{const q=/[?&]m66=([01])/.exec(location.search);if(q)localStorage.setItem('dc_m66',q[1]);return M66_ON&&localStorage.getItem('dc_m66')!=='0'&&CSS.supports('selector(&)')}catch(e){return false}})(),st:{}};
const p6On=()=>P6.on&&document.documentElement.classList.contains('m66');
function p6Tick(){const h=document.documentElement,on=P6.on&&!h.classList.contains('dt');if(h.classList.contains('m66')!==on){h.classList.toggle('m66',on);return true}return false}
const p6Try=(f,d)=>{try{return f()}catch(e){console.error(e);return d}};
/* 앱 폭(태블릿에서는 가운데 칸)과 아래 메뉴를 뺀 높이 */
const p6W=()=>{const t=document.getElementById('tabbar'),w=t&&t.offsetWidth;return w>200?w:innerWidth},p6H=()=>innerHeight-62;
/* 얼굴 자리: [왼쪽, 위, 폭, 높이] 비율. 모르면 TMDB 프로필의 흔한 자리 */
function p6F(u){const p=pfPath(u),f=p&&PF.f[p];if(p&&!(p in PF.f))pfAsk(p);return f&&f[5]>0?{ar:f[0]&&f[1]?f[0]/f[1]:2/3,x:f[2],y:f[3],w:f[4],h:f[5],o:f[0]||0,k:1}:{ar:f&&f[0]&&f[1]?f[0]/f[1]:2/3,x:.26,y:.15,w:.48,h:.4,o:f&&f[0]||0,k:0}}
/* 사진을 W x H 칸에 덮음. fh: 얼굴 높이가 칸 높이에서 차지할 몫, fy: 얼굴 가운데 높이, cx: 얼굴 가운데 자리(px), mw: 얼굴이 들어가야 할 폭 */
function p6Pos(u,W,H,o){o=o||{};const f=p6F(u);let ih=Math.max(H,W/f.ar,Math.min((o.fh||.6)*H/f.h,1.9*H));if(o.mw)ih=Math.max(H,W/f.ar,Math.min(ih,o.mw/f.w/f.ar));const iw=ih*f.ar,cx=o.cx==null?W/2:o.cx,l=Math.min(0,Math.max(W-iw,cx-(f.x+f.w/2)*iw)),t=Math.min(0,Math.max(H-ih,H*(o.fy||.42)-(f.y+f.h/2)*ih));return {iw,ih,l,t,o:f.o}}
const p6Px=v=>v.toFixed(1)+'px';
const p6Src=(u,w,o)=>/image\.tmdb\.org/.test(u)?pfSized(hiRes(u),w*Math.min(devicePixelRatio||1,2),o||0):u;
function p6Css(u,W,H,o){const b=p6Pos(u,W,H,o);return {b,css:`left:${p6Px(b.l)};top:${p6Px(b.t)};width:${p6Px(b.iw)};height:${p6Px(b.ih)}`}}
/* 사진 한 장. 얼굴 자리를 나중에 받으면 p6Re가 다시 맞춤 */
function p6Im(u,W,H,o,al){if(!u)return '';const x=p6Css(u,W,H,o);return `<img class="p6-im nc-keep" src="${esc(p6Src(u,x.b.iw,x.b.o))}" alt="${esc(al||'')}" draggable="false" decoding="async" style="${x.css}" data-p6i="${esc([W,H,o&&o.fh||'',o&&o.fy||'',o&&o.cx!=null?o.cx:'',o&&o.mw||''].join())}" data-u="${esc(u)}" data-k="${p6F(u).k}">`}
function p6Put(im,u,W,H,o){const x=p6Css(u,W,H,o),s=p6Src(u,x.b.iw,x.b.o);if(im.dataset.u!==u){im.dataset.u=u;im.src=s}if(im.style.cssText!==x.css)im.style.cssText=x.css;im.dataset.p6i=[W,H,o&&o.fh||'',o&&o.fy||'',o&&o.cx!=null?o.cx:'',o&&o.mw||''].join();im.dataset.k=p6F(u).k}
function p6Re(){for(const im of document.querySelectorAll('img[data-p6i][data-k="0"]')){const u=im.dataset.u;if(!p6F(u).k)continue;const [W,H,fh,fy,cx,mw]=im.dataset.p6i.split(',').map(v=>v===''?undefined:+v);p6Put(im,u,W,H,{fh,fy,cx,mw})}}
/* 버튼: 바탕은 기울고 글자는 똑바로 */
const p6B=(t,at,c)=>`<button type="button" class="p6-b ${c||''}" ${at||''}><span>${t}</span></button>`;
const p6L=(t,at,href)=>href?`<a class="p6-l" href="${href}" ${at||''}>${t}</a>`:`<button type="button" class="p6-l" ${at||''}>${t}</button>`;
const P6_NX='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const p6Nx=(at,l,c)=>`<button type="button" class="p6-b q ${c||''}" ${at} aria-label="${l}"><span>${P6_NX}</span></button>`;
const p6Ko=n=>typeof u6Ko==='function'?u6Ko(n):dnS(n);
/* 글자 수에 맞춰 크기를 줄임(한글 1, 영문 .56) */
const p6Fs=(t,w,mx,mn)=>Math.max(mn||15,Math.min(mx,w/Math.max(1,[...String(t||'')].reduce((a,c)=>a+(/[ -~\u00c0-\u024f]/.test(c)?.58:1),0)*.97)));

/* ---------- 배역 투표: 원작 사진, 후보 셋, 주황 내 자리가 위에서 아래로 ---------- */
function p6Vote(){const hc=document.querySelector('#deck .hc'),arc=document.getElementById('hcArc'),t=curTopic(),r=curRole();if(!p6On()||!hc||!arc||!t||!r||!arc.classList.contains('ld4'))return;
 const W=hc.clientWidth,H=hc.clientHeight;if(W<200||H<300)return;
 /* 이미 넓어진 후보를 한 번 더 누르면 확정 */
 if(HC.confirm&&!HC.voted&&!P6.st.go){P6.st.go=1;setTimeout(()=>{P6.st.go=0;const b=hc.querySelector('.p6-v [data-act="hc-go"]');if(b&&HC.confirm&&!HC.voted)b.click()},0)}
 const big=H>640,oh=big?196:168,yo=H-oh,sl=W*P6T,ch=Math.round(Math.max(170,Math.min(264,H*.298))),yc=Math.round(yo+sl*.68-ch),S=ch*P6T,cs=hcCands(r),pg=ld4Page(ld4Ord(r,cs)),sel=HC.sel,c=cs[sel],k=pg.indexOf(sel),keep=!!(c&&c.keep);
 const o=arc.querySelector('.ld4-o'),g=ld4Big(t,r,cs.some(x=>x.keep));
 const put=(el,n,v)=>{if(el.style.getPropertyValue(n)!==v)el.style.setProperty(n,v)};
 put(hc,'--yc',yc+'px');put(hc,'--yo',yo+'px');put(hc,'--ch',ch+'px');put(hc,'--sl',sl.toFixed(1)+'px');put(hc,'--s',S.toFixed(1)+'px');hc.classList.toggle('p6-lo',!big);
 /* 원작 */
 if(o){let im=o.querySelector('img.p6-im');const HH=yc+12;if(g.po){if(im)im.remove();o.classList.add('p6-po');put(o,'--po',`url('${g.u.replace(/'/g,'%27')}')`)}else{o.classList.remove('p6-po');if(!im){im=document.createElement('img');im.className='p6-im nc-keep';im.alt='';im.draggable=false;o.prepend(im)}p6Put(im,g.u,W,HH,{fh:.6,fy:big?.45:.47})}}
 /* 후보 셋 */
 const w=[0,1,2].map(i=>k<0?1:i===k?1.9:.75),sum=w.reduce((a,b)=>a+b),tw=W+S;let x=-S;const nm=[];
 arc.querySelectorAll('.card[data-hc]').forEach(el=>{const i=pg.indexOf(+el.dataset.hc);el.classList.toggle('p6-off',i<0);if(i<0)return;const x0=-S+tw*w.slice(0,i).reduce((a,b)=>a+b,0)/sum,wd=tw*w[i]/sum+(i<pg.length-1?S-3:S),cd=cs[+el.dataset.hc];
  put(el,'--x',x0.toFixed(1)+'px');put(el,'--w',wd.toFixed(1)+'px');el.classList.toggle('p6-s',i===k);
  let im=el.querySelector('img.p6-im');const u=hcImg(cd.name);if(u){if(!im){im=document.createElement('img');im.className='p6-im nc-keep';im.alt='';im.draggable=false;el.prepend(im)}p6Put(im,u,wd,ch,{fh:i===k?.66:.6,fy:.42,cx:wd/2,mw:(wd-S)*1.02})}
  const vis=i?x0+S*.12+10:14;nm.push(`<b class="p6-cn${i===k?' on':''}" style="left:${p6Px(Math.max(14,vis))};width:${p6Px(Math.max(40,wd-S-(i?14:8)))};bottom:${p6Px(H-yo-sl*.9+(Math.max(14,vis)+20)*P6T+10)};font-size:${p6Fs(p6Ko(cd.name),wd-S-14,i===k?22:16,11).toFixed(1)}px">${esc(p6Ko(cd.name))}</b>`)});
 /* 글과 버튼 */
 const role=chS(r.ch||''),who=c?p6Ko(c.keep?(r.orig||c.name):c.name):'',ver=verLabel(t.cat)||'',lock=document.body.classList.contains('op-lock'),done=HC.voted||r.mine,ln=(a,b,z)=>`<h1 style="font-size:${p6Fs(a.length>b.length?a:b,W-52,z,19).toFixed(1)}px">${esc(a)}<br>${esc(b)}</h1>`;
 const q=done&&!who?ln(role+',','이미 골랐어요',big?30:26):who?ln(jj(role,done?'은':'이',done?'는':'가'),done?who:jj(who,'이라면?','라면?'),big?30:26):ln(role+',','누가 어울릴까?',big?30:26);
 const nx=hc.querySelector('.hc-bar [data-act="dk-skip"],.hc-bar [data-act="dk-nexttopic"]'),nxa=nx?nx.dataset.act:'dk-skip',go=document.getElementById('hcGo'),bz=LD4.busy===HC.key;
 const bt=done?(go&&!go.disabled&&r.mine?p6B(esc(go.textContent.trim()),'data-act="hc-go"','k'):''):who?p6B('확정','data-act="hc-go"','k')+p6L('다시','data-p6="undo"')+p6L('배우 보기','',`#a/${encodeURIComponent(c.keep?(r.orig||c.name):c.name)}${c.keep&&r.orig_pid?'~'+(+r.orig_pid):''}`)
  :p6L(bz?'찾는 중':'다른 배우',`data-act="ld4-more"${bz?' disabled':''}`)+p6L('이름 찾기',`data-act="hc-add" data-rid="${+r.id}"`)+(lock?'':p6L('다른 작품','data-act="c4open"'));
 const cl=hc.querySelector('.clk>:first-child'),dd=cl&&cl.tagName!=='SMALL'?cl.textContent.trim():'';
 const h=`<div class="p6-og"><small><a href="#${esc(t.id)}">${esc(t.title)}${ver?' '+esc(ver):''}</a>${/^D/i.test(dd)?`<em>${esc(dd)}</em>`:''}<span>배역 ${Math.min(DR+1,t.roles.length)}/${t.roles.length}</span></small><div>${g.mem?`<b class="mem" style="font-size:${p6Fs(p6Ko(r.orig),W-150,36,22).toFixed(1)}px">${esc(p6Ko(r.orig))}</b>`:r.orig?`<b style="font-size:${p6Fs(p6Ko(r.orig),W-150,big?36:30,20).toFixed(1)}px">${esc(p6Ko(r.orig))}</b>`:`<b style="font-size:${p6Fs(t.title,W-150,big?32:27,18).toFixed(1)}px">${esc(t.title)}</b>`}${cs.some(y=>y.keep)&&!done?p6B('그대로',`data-act="ld4-o" aria-pressed="${keep}" aria-label="${esc(g.lab)}"`):''}</div></div>${nm.join('')}<div class="p6-or"><div class="p6-q">${q}</div><div class="p6-bt">${bt}${done||who?'':`<i></i>${p6Nx(`data-act="${nxa}"`,nxa==='dk-skip'?'다음 배역':'다음 작품','k')}`}</div></div>`;
 let v=hc.querySelector(':scope>.p6-v');if(!v){v=document.createElement('div');v.className='p6-v no-xl';hc.appendChild(v)}if(v._h!==h){v._h=h;v.innerHTML=h}}
if(P6.on){
 p6Tick();new MutationObserver(()=>{if(p6Tick())p6All()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 {const f=ld2Lay;ld2Lay=function(){const r=f.apply(this,arguments);p6Try(p6Vote);return r}}
 {const f=hcUpdate;hcUpdate=function(){const r=f.apply(this,arguments);p6Try(p6Vote);return r}}
 {const f=ldkLay;ldkLay=function(){const r=f.apply(this,arguments);p6Try(p6Vote);return r}}
 addEventListener('resize',()=>requestAnimationFrame(p6All));
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-p6="undo"]');if(!b)return;e.preventDefault();e.stopPropagation();HC.sel=-1;HC.confirm=false;hcUpdate()},true);
 setInterval(()=>{if(!document.hidden&&p6On())p6Try(p6Re)},500)}

/* ---------- VS 한판: 사진 둘이 화면 끝까지. 원래 조작 줄은 숨겨 두고 같은 이름의 버튼이 대신 눌러 줌(live_u63.js u6Vs와 같은 자료) ---------- */
function p6Vs(){const box=document.getElementById('duel'),v=box&&box.querySelector(':scope>.vsf'),d=DUEL;if(!p6On()||!v||!d||VSMODE==='pm')return;
 const k=d.kind||'role',R=d.res,done=R&&!R.bad,pick=done?(R.k||R.pick):null,hi=d.hi||d.hi2||null,bar=v.querySelector('.vsf-bar'),W=p6W();v.classList.add('p6d');v.dataset.k=k;let L='',nm=[];
 const fr=t=>{if(!t)return '';const u=(typeof hubPoster==='function'&&hubPoster(t))||shPoster(t)||c2GenPoster(t),m=vhMedia(t),s=/image\.tmdb\.org/.test(u)?ckSz(u,'w185'):u;return `<${m?`button type="button" data-act="wk-open" data-m="${m.m}" data-id="${m.id}"`:`a href="#${esc(t.id)}"`} class="p6-fr" aria-label="《${esc(t.title)}》 작품 페이지"><i class="nc-keep" style="background-image:url('${esc(s)}')"></i></${m?'button':'a'}>`};
 if(k==='cf'){const c=d.cf;L=`<div><b style="font-size:${p6Fs(c.cat_label,W-150,23,16)}px">${esc(c.cat_label)}</b><small>${esc(cfdBrief(c))}</small></div>`;nm=[['a',c.a.name],['b',c.b.name]]}
 else{const t=d.t||u6Topic(d.tid)||(d.title?{id:d.tid,title:d.title}:null),vr=t&&verLabel(d.cat||t.cat),tt=`<small>${esc(t?t.title:'')}${vr?' '+esc(vr):''}</small>`;
  if(k==='ad')L=`${fr(t)}<div><b style="font-size:21px">어울리는 광고</b>${tt}</div>`;else if(k==='chem')L=`${fr(t)}<div><b style="font-size:21px">주연 커플</b>${tt}</div>`;
  else{const c=chS(d.ch);L=`${fr(t)}<div>${d.rid?`<a href="#role/${+d.rid}">`:''}<b style="font-size:${p6Fs(c,W-190,23,15)}px">${esc(c)}</b>${d.rid?'</a>':''}${tt}</div>`;nm=[['a',d.a.name],['b',d.b.name]]}}
 const pct=q=>{if(!done)return '';const e=v.querySelector(`[data-v="${q}"] :is(.pct,.xk-pc)`);return e&&e.style.visibility!=='hidden'?e.textContent.trim():''};
 const el=hi&&!R?v.querySelector('.hi[data-act]'):null,ok=hi&&!R&&(nm.length||el),sh=v.querySelector('.vsf-hd .xhd,.vsf-hd [data-act="vsshare"]'),bad=bar&&bar.querySelector('[data-act$="Bad"]'),nx=bar&&bar.querySelector('[data-act="vsNext"],[data-act="vsfSkip"],[data-act="vsfGo"]');
 const row=nm.map(([q,n])=>{const w=p6Ko(n),on=(hi||pick)===q;return `<div class="p6-nm ${q}${on?' on':''}"${done&&pick!==q?' hidden':''}>${pct(q)?`<em>${esc(pct(q))}</em>`:''}<a href="#a/${encodeURIComponent(n)}" style="font-size:${p6Fs(w,on?W-60:W*.42,on?34:hi?19:26,14).toFixed(1)}px">${esc(w)}</a></div>`}).join('');
 const h=`<div class="p6-tl">${L}</div>${done?'':u6Ticks().replace('u6-tk','p6-tk')}${row}<div class="p6-ft">${ok?p6B('확정','data-act="vsf2-ok"','m'):!R&&bad?p6L('둘 다 별로','data-p6v="bad"'):done&&sh?p6L('공유','data-p6v="sh"'):'<span></span>'}${nx?p6Nx('data-p6v="nx"','다음 대결'):''}</div>`;
 let w=v.querySelector(':scope>.p6-w');if(!w){w=document.createElement('div');w.className='p6-w no-xl';v.appendChild(w)}if(w._h!==h){w._h=h;w.innerHTML=h}
 v.querySelectorAll('.chem2 .ch-nm>b').forEach(b=>{const n=p6Ko(b.title||b.textContent),z=p6Fs(n,v.clientWidth*.42,22,13).toFixed(1)+'px';if(b.textContent!==n)b.textContent=n;if(b.style.fontSize!==z)b.style.fontSize=z});
 const f=v.querySelector(':scope>.fight:not(.chem2),:scope>.xk-pair');if(f)p6Cut(f,VSX.s)}
/* 사선 각도 8도로 */
function p6Cut(f,s){const W=f.clientWidth,H=f.clientHeight,L=vsxL(f),R=vsxR(f);if(!W||!H||!L||!R)return;const k=H*P6T/W*50,p=x=>x.toFixed(2)+'%';
 L.style.setProperty('--vc',`polygon(0 0,${p(s+k-.4)} 0,${p(s-k-.4)} 100%,0 100%)`);R.style.setProperty('--vc',`polygon(${p(s+k+.4)} 0,100% 0,100% 100%,${p(s-k+.4)} 100%)`);
 f.style.setProperty('--wlc',`polygon(${p(s+k-.4)} 0,${p(s+k+.4)} 0,${p(s-k+.4)} 100%,${p(s-k-.4)} 100%)`)}
if(P6.on){
 {const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);p6Try(p6Vs);return r}}
 {const f=vsxApply;vsxApply=function(pr,s){f(pr,s);if(p6On())p6Cut(pr,s)}}
 /* 아래 이름과 버튼 자리를 비우고 얼굴을 그 위에 */
 {const f=vfBox;vfBox=function(W,H,g,side){return p6On()&&H>380?f(W,H,g,side):f(W,H,g,side)}}
 {const f=vsUndoAt;vsUndoAt=function(){f.apply(this,arguments);const el=document.getElementById('vsUndo'),b=p6On()&&document.querySelector('#duel .p6-ft');if(!el||!b||el.hidden)return;const r=b.getBoundingClientRect();el.style.left=Math.round(r.left)+'px';el.style.top=Math.round(r.top-el.offsetHeight-58)+'px'}}
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#duel [data-p6v]');if(!b)return;e.preventDefault();e.stopPropagation();const v=b.closest('.vsf'),q={bad:'.vsf-bar [data-act$="Bad"]',nx:'.vsf-bar :is([data-act="vsNext"],[data-act="vsfSkip"],[data-act="vsfGo"])',sh:'.vsf-hd .xhd,.vsf-hd [data-act="vsshare"]'}[b.dataset.p6v],o=v&&v.querySelector(q);if(o)o.click()},true)}
/* ---------- 촉: 위에 마감과 질문, 그 아래 사선으로 나눈 두 칸이 화면 끝까지. 한 번 누르면 예측이 끝나는 것(12/22 결정)과 되돌리기 6초는 그대로 ---------- */
if(P6.on&&CK3_ON){
 {const f=c3Fit;c3Fit=function(root){if(!p6On())return f(root);const h=root.querySelector('h1'),st=root.querySelector('.c3-st');if(!h||!st||!root.getClientRects().length)return;st.style.height='';root.classList.remove('stk');for(let z=p6H()>700?28:25;z>=18;z--){h.style.fontSize=z+'px';if(h.scrollHeight<=z*1.3*2+2)break}}}
 {const f=c3Upd;c3Upd=function(root,m){f(root,m);if(!p6On())return;const st=root.querySelector('.c3-st'),W=st.clientWidth,H=st.clientHeight,s=C3.sel;if(!W||!H)return;
  if(c3Type(m)!=='scn'){const c=s==='a'?82:s==='b'?18:50+C3.sway*10,k=H*P6T/W*50,p=x=>x.toFixed(2)+'%',A=root.querySelector('.c3-s[data-k="a"]'),B=root.querySelector('.c3-s[data-k="b"]');
   A.style.clipPath=`polygon(0 0,${p(c+k-.4)} 0,${p(c-k-.4)} 100%,0 100%)`;B.style.clipPath=`polygon(${p(c+k+.4)} 0,100% 0,100% 100%,${p(c-k+.4)} 100%)`;root.querySelector('.c3-sl').style.clipPath=`polygon(${p(c+k-.4)} 0,${p(c+k+.4)} 0,${p(c-k+.4)} 100%,${p(c-k-.4)} 100%)`}
  for(const b of root.querySelectorAll('.c3-nx')){const l=s?'다음 촉':'건너뛰기';if(b.getAttribute('aria-label')!==l)b.setAttribute('aria-label',l)}
  root.querySelector('.c3-cd').textContent=c3Left(m.closes_at).replace(/^마감 (.*) 전$/,'$1 남음')}}
 {const f=c3Place;c3Place=function(root,m){f(root,m);if(!p6On()||c3Type(m)!=='work')return;const st=root.querySelector('.c3-st'),W=st.clientWidth,H=st.clientHeight,S=H*P6T;if(!W||!H)return;
  const w=Math.min((W/2-22)/(1+1.5*P6T/2),(H-150)/1.5),h=w*1.5,y=Math.max(16,(H-128-h)/2);
  for(const q of ['a','b']){const e=root.querySelector(`.c3-s[data-k="${q}"] .c3-ph`);if(!e)continue;const mid=W/2+S*(.5-(y+h/2)/H),x=q==='a'?Math.max(14,(mid-w)/2-2):Math.min(W-w-14,(mid+W-w)/2+2),z=Math.min(1.3,(H-150)/h);
   for(const [n,v] of [['left',x],['top',y],['width',w],['height',h]])e.style[n]=v.toFixed(1)+'px';e.style.setProperty('--x2',((W-w)/2-x).toFixed(1)+'px');e.style.setProperty('--y2',Math.max(0,(H-130-h)/2-y).toFixed(1)+'px');e.style.setProperty('--z',z.toFixed(3))}}}
}
/* ---------- 리그: 데스크탑과 같은 화면(live_desk_lg.js)을 위아래로. 아래 영입 시장은 "넓게 보기"나 찾기, 배우 설명 때 위로 커짐 ---------- */
function p6Up(on){const b=document.querySelector('#flBox.dlg');if(!b)return;b.classList.toggle('p6up',!!on);const t=b.querySelector('[data-p6g]');if(t)t.textContent=on?'접기':'넓게 보기'}
if(P6.on&&DLG_ON){
 {const f=dlgMkHTML;dlgMkHTML=function(){return f().replace('</h2>','</h2>'+(p6On()?'<button type="button" class="p6-l p6-up" data-p6g="1">넓게 보기</button>':''))}}
 {const f=dlgSide;dlgSide=function(){const r=f.apply(this,arguments);if(p6On()){const b=document.querySelector('#flBox.dlg'),d=!!DLG.det;if(b&&d!==b.classList.contains('p6det')){b.classList.toggle('p6det',d);p6Up(false)}}return r}}
 {const f=dlgAdd;dlgAdd=async function(){const r=await f.apply(this,arguments);if(p6On()&&(dlgP().length>=5||DLG.sw===0))p6Up(false);return r}}
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-p6g]');if(b)p6Up(!b.closest('.dlg').classList.contains('p6up'))});
 document.addEventListener('focusin',e=>{if(e.target.id==='dlgQ'&&p6On())p6Up(true)});
}
function p6All(){if(!p6On())return;p6Try(p6Vote);p6Try(p6Vs);for(const f of P6.all||[])p6Try(f)}

/* 12/30 David "현재 모바일 웹에서는 아카이브랑 이야기 탭이 안보여": 휴대폰 아래 메뉴에도 데스크탑 위 메뉴의 다섯 곳을 모두.
   "나"가 마지막 a라고 믿는 코드(live_save, live_me3, live_c2)가 있어 나를 끝에 둠(12/30 David: 나 탭은 검색 바로 왼쪽) */
if(P6.on&&typeof F5!=='undefined'){
 const f=navItems;navItems=function(){const L=f.apply(this,arguments),fd=location.hash==='#find'&&!RT.k;document.documentElement.classList.toggle('p6find',fd);
  if(!p6On()||F5.raw||L.length!==3)return L;let R;const w=F5.raw;F5.raw=1;try{R=f.apply(this,arguments)}finally{F5.raw=w}if(R.length<4)return L;
  const [a,c]=L.map(x=>x.slice()),m=L[2].slice(),x=R[1].slice(),t=R[2].slice();
  if(fd)[a,c,m,x,t].forEach(q=>{q[3]=false});
  else if(RT.k)x[3]=RT.k==='exp',t[3]=false;
  else{const b=document.body.classList;x[3]=!!(x[3]||b.contains('arc-on')||(typeof wpOn==='function'&&wpOn()));if(x[3])t[3]=false;if(x[3]||t[3])a[3]=c[3]=m[3]=false}
  return [a,c,x,t,m]};
 /* 아카이브는 화면이 열린 뒤에야 알 수 있어 한 번 더 그림 */
 const again=()=>{if(p6On())setTimeout(renderTabbar,0)};
 if(typeof arcShow==='function'){const g=arcShow;arcShow=function(){const r=g.apply(this,arguments);again();return r}}
 if(typeof arcHide==='function'){const g=arcHide;arcHide=function(){const o=ARC.v,r=g.apply(this,arguments);if(o)again();return r}}
 if(p6On())setTimeout(renderTabbar,0);
 /* 12/31: 열어 둔 창을 줄이거나 늘려 배치가 바뀌는 순간에도 메뉴를 다시 그림(아카이브, 이야기가 빠져 있었음) */
 let was=p6On();new MutationObserver(()=>{const n=p6On();if(n!==was){was=n;setTimeout(renderTabbar,0)}}).observe(document.documentElement,{attributes:true,attributeFilter:['class']})}
