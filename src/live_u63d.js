/* @load 20261229-2200 데스크탑 통일 4(시안 63번, docs/rules/2026-12-29-desktop-unify.md): 작품 제안판(#props), 다른 사람 프로필(#u/이름), 상상 CF 판(#cf), 내 최애 빈 화면
   자료와 저장은 예전 화면의 함수를 그대로 부름. 끄기 ?u63=0, 이 묶음만 끄기 U6D_ON=false */
var U6D_ON=true;
const U6D={k:'remake',t:'',u:null,fv:null,fp:0};
const u6dOn=()=>U63&&U6D_ON&&U6B_ON&&S8.on&&DT.on;
const U6_Q='M9.2 9a2.9 2.9 0 1 1 4.3 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.6v.1',U6_H='M12 20s-7.5-4.6-7.5-10.200A4.3 4.3 0 0 1 12 7.200a4.3 4.3 0 0 1 7.5 2.6C19.500 15.400 12 20 12 20z';
const u6Ps=(t,at,on)=>m6B(t,at+` aria-pressed="${!!on}"`);

/* ---------- 1. 작품 제안판: 공감 수가 칸 높이 ---------- */
function u6Props(){const {W,H,nar}=S6,l=nar?290:360,L=PROPS||[],m=nar?4:5,P=u6PgN('props',L.length,m),S=L.slice(P.a,P.b),e=u6Cols(l,m),mx=Math.max(1,...L.map(p=>+p.likes||0));
 let h=u6Bg(l)+u6At(28,40,l,`<h1 class="n" ${m6S(nar?42:52)}>보고 싶은<br>작품은?</h1><form id="u6Pf" class="m6-pf"><input id="u6Pt" tabindex="0" maxlength="40" required autocomplete="off" placeholder="작품 이름" aria-label="작품 이름"><div class="m6-pk4" role="group" aria-label="종류">${Object.entries({remake:'리메이크',ip:'웹소설, 웹툰',hot:'화제작',etc:'기타'}).map(([k,v])=>u6Ps(v,m6D('u6pk',{k}),U6D.k===k)).join('')}</div><button type="submit" class="m6-b m"><i>제안하기</i></button></form>`);
 h+=u6Ab(28,30,`<div class="m6-bt">${L.length>1?u6Ps('공감순',m6D('u6po',{k:'hot'}),PROPS_SRT==='hot')+u6Ps('새 제안',m6D('u6po',{k:'new'}),PROPS_SRT==='new'):''}${u6I(m6D('u6pq'),'제안판 규칙',U6_Q)}${u6More('props',P)}</div>`,'m6-ft');
 for(let i=0;i<m;i++){const p=S[i],w=e[i+1]-e[i]-(i<m-1?3:-3),vw=Math.min(w,W-m6X(e[i],H*.4)-16);
  if(!p){const nx=i===S.length&&P.p===P.c-1;h+=m6P(e[i],w,H*.72,H*.28,nx?'o kp m6-go':'in','',nx?{at:m6D('u6pi'),al:'작품 제안하기'}:{});if(nx)h+=u6Lb(e[i],14,20,['<b class="num" style="font-size:150px;line-height:1.05">?</b>'],'k pe');continue}
  const v=+p.likes||0,pw=Math.min(nar?150:178,vw*.84,(H*.5)/1.5),bh=Math.round(150+(H-pw*1.5-(nar?230:200))*v/Math.max(mx,8)),y=H-bh,k=PPW[p.title],op=p.status==='accepted'&&p.tid,x=Math.min(m6X(e[i],y-pw*.7)+(w-pw)/2,W-pw-14);
  h+=m6P(e[i],w,y,bh,(p.liked?'o':'g')+' kp','',{at:op?m6D('u6tp',{t:p.tid}):m6D('u6pl',{id:p.id}),al:op?`《${p.title}》 투표하러 가기`:`${p.title} 공감, 지금 ${v}`});
  h+=k&&k.po?u6Fm(k.po,x,y-pw*1.5-18,pw,` data-act="wk-open" data-m="${k.m}" data-id="${k.id}"`,`《${p.title}》 작품 정보`):u6At(x,y-94,pw,`<b class="n" ${m6S(26)}>${esc(p.title)}</b>`);
  h+=u6Lb(e[i],22,20,[op?`<b class="nw" ${m6S(20)}>투표 열림</b>`:`<b class="num ${p.liked?'':'cr'}" ${m6S(nar?48:58)}>${fmt(v)}</b>`,op?'':`<span class="m6-hs"><svg class="m6-ht" viewBox="0 0 24 24" aria-hidden="true"><path d="${U6_H}"/></svg></span>`,!op&&!p.mine?`<button type="button" class="m6-rp" data-act="pprep" data-id="${+p.id}" aria-label="${esc(p.title)} 신고">신고</button>`:''],p.liked&&!op?'k pe':'pe')}
 return h}
/* 칸 수를 정해 두고 나누기 */
function u6PgN(k,n,m){const c=Math.max(1,Math.ceil(n/m)),p=(U6B.pg[k]||0)%c;return {a:p*m,b:Math.min(n,(p+1)*m),c,p}}

/* 밑줄 글자 한 줄에 들어가는 만큼 */
const u6Ch=(t,w)=>{if(s8aW(t)*17<=w)return t;const P=t.split(' ');while(P.length>1&&s8aW(P.join(' '))*17>w)P.pop();const r=P.join(' ');return r.length<2?t.replace(/ /g,'').slice(0,Math.max(3,Math.floor(w/17)-1))+'…':r};

/* ---------- 2. 다른 사람 프로필: 그 사람이 배역마다 올린 배우 ---------- */
function u6Usr(){const d=U6D.u,{W,H,nar}=S6;if(!d)return '';const p=d.profile,s=d.stats||{},l=nar?300:420,seen=new Set();
 let L=(d.proposals||[]).filter(x=>x.name&&!seen.has(x.name)&&seen.add(x.name)).map(x=>({n:x.name,ch:chS(x.ch||''),t:x.tid,tt:x.title}));if(!L.length)L=(d.follows||[]).filter(x=>x.name).map(x=>({n:x.name,p:x.id}));
 const m=Math.min(4,L.length),P=u6PgN('usr',L.length,4),S=L.slice(P.a,P.b),e=u6Cols(l,Math.max(1,m));u6Need(S.map(x=>x.n));if(S.some(x=>x.t)&&!U6D.my&&typeof ARC!=='undefined')U6D.my=1;
 const mine=x=>{if(!x.t)return false;const D=(DECK||[]).find(q=>q.id===x.t),r=D&&D.roles.find(q=>chS(q.ch||'')===x.ch);if(r&&r.mine)return r.mine.name===x.n;const w=((ARC.mine&&ARC.mine.shelf)||[]).find(q=>q.tid===x.t);return !!(w&&(w.r||[]).some(q=>q.n===x.n&&chS(q.ch||'')===x.ch))};
 const T=u6Nm(p.nickname,l-20,nar?46:60),fo=document.querySelector('#s3Fol [data-act="s3follow"]'),fn=document.querySelector('#s3Fol .s3c b'),on=fo&&fo.getAttribute('aria-pressed')==='true',bg=badgesOf(d);
 let h=u6Bg(l)+u6At(28,42,l,`<span class="mu">캐스팅 디렉터</span><h1 class="n" ${m6S(T.s)}>${T.L.map(esc).join('<br>')}</h1>${p.bio?`<p class="m6-sm" style="max-width:${l-30}px">${esc(p.bio)}</p>`:''}<div class="m6-nu">${[[s.votes,'고른 배역'],[fn?+fn.textContent:0,'팔로워']].map(q=>`<span><b class="num cr">${fmt(+q[0]||0)}</b><small>${q[1]}</small></span>`).join('')}</div>`);
 h+=u6Ab(28,30,`<div class="m6-lk">${(d.sheets||[]).length?m6U('캐스팅한 작품',m6D('u6us')):''}${bg?m6U('업적',m6D('u6ub')):''}</div><div class="m6-bt">${fo?m6B(on?'팔로잉':'안목 팔로우',m6D('u6uf')+` aria-pressed="${on}"`,on?'':'m'):''}${P.c>1?u6I(m6D('u6pg',{k:'usr'}),'다른 배우 보기',U6_NX):''}</div>`,'m6-ft');
 if(!m)return h+m6P(e[0],W-e[0]+3,0,H,'in');
 for(let i=0;i<m;i++){const x=S[i],w=e[i+1]-e[i]-(i<m-1?3:-3);if(!x){h+=m6P(e[i],w,0,H,'in');continue}
  const sm=mine(x),u=c2Ph(x.n),at=u6A(x.n,x.p),b=sm?64:0,ph=nar?Math.round(H*.52):H-(b?b+3:0),tw=Math.min(w,W-e[i])-38,wt=x.t&&(topicById(x.t)||{id:x.t,title:x.tt});
  if(nar)h+=m6P(e[i],w,ph+3,H-ph-3-(b?b+3:0),'g');h+=m6P(e[i],w,0,ph,'kp'+(u?'':' g'),u,{at,al:`${u6Ko(x.n)} 배우 페이지`,sh:nar?0:62,fy:.4});
  if(nar&&wt)h+=u6Fm(u6Po(wt),m6X(e[i],ph+170)+22,ph+24,Math.min(104,tw*.7,(e[1]-e[0])*.5),m6D('u6tp',{t:x.t}),`《${x.tt}》`);
  h+=u6Lb(e[i],36+b,18,[u6Ln(u6Ko(x.n),tw,nar?28:36,at,u6Ko(x.n)+' 배우 페이지'),x.ch?`<button type="button" class="m6-u"${m6D('u6tp',{t:x.t})} aria-label="《${esc(x.tt)}》 ${esc(x.ch)}">${esc(u6Ch(x.ch,tw))}</button>`:'']);
  if(b)h+=m6P(e[i],w,H-b,b,'o')+u6Lb(e[i],20,16,['<b class="nw" style="font-size:17px">나와 같아요</b>'],'k pe')}
 return h}
const topicById=t=>(TOPICS||[]).find(x=>x.id===t);
const badgesOf=()=>{const e=document.querySelector('.pg.user .dpg[data-pg="badge"]');return !!(e&&e.children.length)};

/* ---------- 3. 상상 CF 판: 광고마다 사선 버튼, 고르면 표가 칸을 채움 ---------- */
function u6Cf(){const {W,H,nar}=S6,tg=PAGE.tg,k=tg[0],el=document.querySelector('.pg.cfv .cfx'),nm=el?el.dataset.name:'',b=CF.b[tg],O=(b&&b.opts)||[],l=nar?330:430,vt=!!(b&&b.mine),tot=b&&b.total||0,few=tot<LOWN;
 let h='',at='',u='';if(k==='p'){u6Need([nm]);u=c2Ph(nm);at=u6A(nm,tg.slice(2));h+=m6P(-H*S8_T,l+H*S8_T-3,0,H,'kp'+(u?'':' g'),u,{at,al:`${u6Ko(nm)} 배우 페이지`,sh:58,fy:.36})+u6Lb(-H*S8_T,120,0,[]);
  h+=u6Ab(28,118,u6Ln(u6Ko(nm),l-60,nar?42:52,at,u6Ko(nm)+' 배우 페이지'))}
 else{const [,m,id]=tg.split(':'),po=u6CfP(tg),pw=Math.min(l-70,(H-330)/1.5);h+=u6Bg(l)+u6Fm(po,28,36,pw,` data-act="wk-open" data-m="${esc(m)}" data-id="${+id}"`,`《${nm}》 작품 정보`)+u6At(28,36+pw*1.5+22,l,`<h1>${u6Tx(nm,l-40,40)}</h1>`)}
 h+=u6Ab(28,30,`<div class="m6-lk">${m6U(`팬이 쓴 카피${b&&(b.copies||[]).length?' '+b.copies.length:''}`,m6D('u6cc'))}</div><div class="m6-cn"><b class="cr">상상 CF</b><span class="mu">실제 광고가 아니에요</span></div>`,'m6-ft m6-sd');
 if(!b)return h;const n=O.length+(b.fan_left>0&&!b.my_prop?1:0),rw=nar||n>7?2:1,m=Math.ceil(n/rw),cw=(W-l-H*S8_T*(rw>1?1:.7))/m,e=Array.from({length:m+1},(_,i)=>i<m?l+cw*i:W+2),rh=H/rw,mx=Math.max(1,...O.map(o=>+o.pct||0));
 for(let i=0;i<m*rw;i++){const o=O[i],r=Math.floor(i/m),c=i%m,w=e[c+1]-e[c]-(c<m-1?3:-3),y=r*rh,hh=rh-(r<rw-1?3:0),vw=Math.min(w,W-m6X(e[c],y+34))-26,mn=o&&b.mine===o.id;
  if(!o){const ad=i===O.length&&n>O.length;h+=m6P(e[c],w,y,hh,ad?'g kp':'in','',ad?{at:m6D('u6cp'),al:'찾는 광고 직접 제안하기'}:{});if(ad)h+=m6L(e[c],y+34,18,['<b class="num mu" style="font-size:72px;line-height:1">+</b>'],'pe');continue}
  h+=m6P(e[c],w,y,hh,(mn?'o':'g')+' kp','',{at:m6D('u6cv',{c:o.id})+` aria-pressed="${mn}"`,al:`${o.label} 고르기`});
  if(vt&&!mn&&o.pct){const f=Math.max(6,hh*.62*o.pct/mx);h+=m6P(e[c],w,y+hh-f,f,'m6-fil')}
  h+=m6L(e[c],y+34,18,[u6Tx(o.label,vw,nar?30:32),o.fan?`<span class="${mn?'':'mu'}">${o.myp?'내 제안':'팬 제안'}</span>`:'',o.sponsor?`<span>${esc(o.sponsor)}</span>`:''],mn?'k pe':'pe');
  if(vt)h+=u6Lb(e[c],H-y-hh+24,18,[`<b class="num${mn?'':' cr'}" ${m6S(nar?46:58)}>${few?fmt(+o.n||0)+'표':o.pct+'%'}</b>`],mn?'k pe':'pe')}
 return h}
const U6CP={};
function u6CfP(tg){const k=tg.slice(2);if(k in U6CP)return U6CP[k];U6CP[k]='';fetch(SB_URL+'/functions/v1/tmdb',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({works:[k]})}).then(r=>r.json()).then(d=>{U6CP[k]=String((d.k||{})[k]||'').replace(/\/t\/p\/w\d+\//,'/t/p/w780/');dtTry(dtPaint)}).catch(()=>{});return ''}
/* 카피와 직접 제안은 옆 칸. 예전 칸(.cfx)을 그대로 넣어 저장과 신고가 같은 길로 */
const u6CfS=(t,c)=>{const e=document.querySelector('.pg.cfv .cfx');if(e)dSheet(t,`<div class="u6-cfs ${c}">${cfHolder(e.dataset.tg,e.dataset.kind,e.dataset.name)}</div>`)};

/* ---------- 4. 내 최애가 비었을 때: 배우와 작품에서 바로 고르기 ---------- */
async function u6FvLoad(){if(U6D.fv||U6D.fq)return;U6D.fq=1;try{const [A,B]=await Promise.all([fsSug(),rpc('pick3_suggest',{p_kind:'work',p_lim:12})]);U6D.fv={a:(A||[]).filter(x=>c2Ph(x.name)),w:(B||[]).filter(x=>x.key&&x.img)}}catch(e){setTimeout(()=>{U6D.fq=0},8000)}dtTry(dtPaint)}
function u6Fav(){const {W,H,nar}=S6,l=nar?300:430,m=nar?3:4,e=u6Cols(l,m),D=U6D.fv,p=U6D.fp;u6FvLoad();const ph=Math.round(H*.56);
 let h=u6Bg(l)+u6At(28,42,l,`<h1 class="n" ${m6S(nar?44:58)}>누구를<br>가장<br>좋아하세요?</h1>`)+u6Ab(28,30,`<div class="m6-bt">${m6B('이름으로 찾기',' data-dt="fadd"','m')}${D&&D.a.length>m?u6I(m6D('u6fn'),'다른 배우와 작품',U6_NX):''}</div>`,'m6-ft');
 for(let i=0;i<m;i++){const w=e[i+1]-e[i]-(i<m-1?3:-3),a=D&&D.a[(p*m+i)%Math.max(1,D.a.length)],k=D&&D.w[(p*m+i)%Math.max(1,D.w.length)],tw=Math.min(w,W-m6X(e[i],ph))-34;
  h+=m6P(e[i],w,0,ph,'kp'+(a?'':' g'),a?c2Ph(a.name):'',a?{at:m6D('u6fa',{k:'a',ref:a.pid,l:a.name}),al:`${u6Ko(a.name)}, 내 최애로`,sh:58,fy:.42}:{});h+=m6P(e[i],w,ph+3,H-ph-3,'dk');
  if(a)h+=m6L(e[i],ph-(nar?58:64),18,[u6Tx(u6Ko(a.name),tw,nar?30:34).replace(/<br>/g,' ')],'pe');
  if(k){const fh=H-ph-62,fw=Math.min(fh/1.5,(e[1]-e[0])*.72,W-m6X(e[m-1],ph+31+fh/2)-20),y=ph+31;h+=u6Fm(k.img,Math.min(m6X(e[i],y+fh/2)+(w-fw)/2,W-fw-14),y+(fh-fw*1.5)/2,fw,m6D('u6fa',{k:'w',ref:k.key,l:k.title}),`《${k.title}》, 내 최애로`)}}
 return h}

Object.assign(S8A,{
 u6pk:b=>{U6D.k=b.dataset.k},u6pi:()=>{const i=document.getElementById('u6Pt');if(i)i.focus()},
 u6po:async b=>{PROPS_SRT=b.dataset.k;U6B.pg.props=0;dtPaint();await propsLoad(true)},
 u6pq:()=>dSheet('제안판',`<ol class="u6-ol"><li><b class="num">3</b>하루에 세 작품까지</li><li><b class="num">♥</b>공감이 모이면 투표가 열려요</li><li><b class="num">3</b>신고 세 건이면 숨겨져요</li></ol><p style="margin-top:26px"><button type="button" class="u6-u" data-act="rulesOpen">커뮤니티 규칙</button></p>`),
 u6pl:async b=>{if(needLogin())return;const id=+b.dataset.id;try{const r=await rpc('prop_like',{pid:id});(PROPS||[]).forEach(p=>{if(+p.id===id){p.liked=r.liked;p.likes=r.likes}});track('prop_like',{m:{on:r.liked?1:0}})}catch(x){toast(s6Err(x))}},
 u6uf:async()=>{const b=document.querySelector('#s3Fol [data-act="s3follow"]');if(!b)return;b.click();for(let i=0;i<20&&b.disabled;i++)await new Promise(r=>setTimeout(r,150))},
 u6us:()=>{const s=new Set(),L=(U6D.u.sheets||[]).filter(x=>x.tid&&!s.has(x.tid)&&s.add(x.tid)).slice(0,24);dSheet('캐스팅한 작품',`<div class="u6-re">${L.map(x=>{const t=topicById(x.tid)||{id:x.tid,title:x.title,poster:x.poster};return `<div><button type="button" class="u6-fr nc-keep" data-u6t="${esc(x.tid)}" aria-label="《${esc(x.title)}》"><i style="background-image:url('${esc(u6Po(t)).replace(/'/g,'%27')}')"></i></button><b>${esc(x.title)}</b></div>`}).join('')}</div>`)},
 u6ub:()=>{const e=document.querySelector('.pg.user .dpg[data-pg="badge"]');if(e)dSheet('업적',`<div class="u6-bdg">${e.innerHTML}</div>`)},
 u6cv:b=>{const x=[...document.querySelectorAll('.pg.cfv .cfx [data-cf="v"]')].find(y=>y.dataset.c===b.dataset.c);if(x)x.click()},
 u6cc:()=>u6CfS('팬이 쓴 카피','cp'),u6cp:()=>{if(needLogin())return;CF.open['p'+PAGE.tg]=1;u6CfS('찾는 광고가 없나요?','pr')},
 u6fn:()=>{U6D.fp++},u6fa:b=>{const y={k:b.dataset.k,ref:String(b.dataset.ref),label:b.dataset.l};f5Add(y);toast(`${f5Nm(y.label)}, 내 최애에 담았어요`);dtFavGo(y)}});

if(U63&&U6D_ON&&U6B_ON){
 const V=(k,f,n)=>{S8V[k]={key:()=>k==='u6pp'||k==='u6fe'?k:location.hash,h:()=>u6Sk(n),lay:R=>{u6Lay(R,f);if(k==='u6pp'){const i=R.querySelector('#u6Pt');if(i&&!i.value&&U6D.t)i.value=U6D.t}}}};
 V('u6pp',u6Props,'pp');V('u6us',u6Usr,'us');V('u6cf',u6Cf,'cf');V('u6fe',u6Fav,'fe');
 {const f=dtView;dtView=function(){const v=f.apply(this,arguments);if(!u6dOn()||RT.k||opLocked()||dtTry(()=>wpOn(),false))return v;
  if(v==='fav')return !F5.cur&&!f5List().length?'u6fe':v;if(v!=='col')return v;
  if(curView()==='props')return PROPS?'u6pp':PROPS_ERR?v:'load';
  if(PAGE&&PAGE.kind==='cfv'){const b=CF.b[PAGE.tg];return b&&b.ok===false?v:'u6cf'}
  if(PAGE&&PAGE.kind==='u'&&U6D.u&&!U6D.u.me&&U6D.u.profile&&U6D.u.profile.nickname===PAGE.nick)return 'u6us';return v}}
 {const f=dtOnTab;dtOnTab=function(){return DT.v==='u6fe'?'fav':f.apply(this,arguments)}}
 const re=()=>{if(DT.on)setTimeout(()=>dtTry(dtPaint),0)};
 {const f=ppRender;ppRender=function(){const r=f.apply(this,arguments);re();return r}}
 {const f=propsLoad;propsLoad=async function(){const r=await f.apply(this,arguments);re();return r}}
 {const f=renderUser;renderUser=function(d){U6D.u=d;U6B.pg.usr=0;const r=f.apply(this,arguments);re();return r}}
 {const f=s3FollowBar;s3FollowBar=async function(){const r=await f.apply(this,arguments);re();return r}}
 {const f=cfPaint;cfPaint=function(){const r=f.apply(this,arguments);re();return r}}
 document.addEventListener('input',e=>{if(e.target.id==='u6Pt')U6D.t=e.target.value});
 document.addEventListener('submit',async e=>{if(e.target.id!=='u6Pf')return;e.preventDefault();const i=document.getElementById('u6Pt'),t=i.value.trim();if(!t||U6D.b||needLogin())return;U6D.b=1;
  try{const r=await rpc('prop_add',{t,k:U6D.k,n:''});toast(r.dup?`이미 있는 제안 《${r.title}》에 공감을 보탰어요`:'제안했어요');track('prop_add',{m:{dup:r.dup?1:0}});U6D.t=i.value='';U6B.pg.props=0;if(!r.dup)PROPS_SRT='new';await propsLoad(true)}catch(x){toast(s6Err(x))}U6D.b=0});
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#dSheet [data-u6t]');if(b){dSheetClose();S8A.u6tp(b)}},true);
 {const f=amPick;amPick=function(){const r=f.apply(this,arguments);const s=document.getElementById('fbSh');if(s&&u63On())s.classList.add('u6-am');return r}}
}
