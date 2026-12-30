/* @load 20261229-1530 데스크탑 통일 3(시안 63번, docs/rules/2026-12-29-desktop-unify.md): 배역 페이지(#role/번호)와 배역 목록(#types)
   자료는 도감(live_arc.js)이 받은 것을 그대로 씀. 끄기 ?u63=0, 이 묶음만 끄기 U6C_ON=false */
var U6C_ON=true;
const u6cOn=()=>U63&&U6C_ON&&U6B_ON&&S8.on&&DT.on;
/* 배역은 아치. 사진은 작품 속 모습(rolePic) */
function u6Ar(x,l,y,w,h,go){const o=(x.o||'').trim(),u=rolePic(x,()=>(o&&arcFace(o,x.img))||arcPo(x.po)),t=go?'a':'div',nm=chS(x.ch||'');return `<${t} class="u6-ar"${go?` href="#role/${+x.id}" aria-label="${esc(nm)} 배역 페이지"`:''} style="left:${l.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px"><span class="ph"${arcBg(u)}></span></${t}>`}
/* 내가 이 배역에 고른 배우 이름 */
function u6MyN(d){const D=(DECK||[]).find(x=>x.id===d.tid),q=D&&D.roles.find(x=>+x.id===+d.id);if(q&&q.mine)return q.mine.name||'';const p=pend().find(x=>+x.rid===+d.id),c=p&&q&&(q.cands||[]).find(x=>+x.id===+p.cid);if(p)return p.nm||c&&c.name||'';
 const w=((ARC.mine&&ARC.mine.shelf)||[]).find(x=>x.tid===d.tid),r=w&&(w.r||[]).find(x=>chS(x.ch||'')===chS(d.ch||''));return r&&r.n||''}

/* ---------- 배역 페이지 ---------- */
function u6Role(){const d=ARC.role,{W,H,nar}=S6;if(!d||+d.id!==+ARC.id&&d!==ARC_RC[ARC.id])return '';const nm=chS(d.ch||''),o=(d.o||'').trim(),mn=u6MyN(d),l=nar?410:640,my=d.open?mn:'',n=d.open||d.mates.length?3:2,e=u6Cols(l,n),x0=nar?36:64,aw0=nar?270:330,ah=Math.min(H-(nar?400:380),aw0*1.45),aw=Math.min(aw0,ah/1.2);
 u6Need([o,my]);const w=/^(movie|tv):(\d+)$/.exec(d.wkey||''),wa=w?` data-act="wk-open" data-m="${w[1]}" data-id="${w[2]}"`:m6D('u6tp',{t:d.tid}),pw=nar?96:140,T=u6Nm(nm,l-20,nar?50:60),cr=d.rp&&/^https:\/\/www\.tvmaze\.com\//.test(d.rp.c||'')?`<a class="m6-cr" href="${SB_URL}/functions/v1/go?p=tvmaze&k=photo_credit&u=${encodeURIComponent(d.rp.c)}" target="_blank" rel="noopener nofollow">사진 출처 TVmaze</a>`:'';
 let h=u6Ar(d,x0,40,aw,ah)+u6Fm(arcPo(d.po),x0+aw+28,40,pw,wa,`《${d.t}》 작품 정보`);
 h+=u6At(28,40+ah+20,l-10,`<h1 class="n" ${m6S(T.s)}>${T.L.map(esc).join('<br>')}</h1><p class="m6-sm">${esc(d.sum||`《${d.t}》`)}</p>`);
 h+=u6Ab(28,30,`${cr?`<p class="m6-crp">${cr}</p>`:''}<div class="m6-lk">${d.rt&&RT16[d.rt]?m6U(RT16[d.rt],m6D('u6rt',{c:d.rt})):''}${d.open&&d.mates.length?m6U('함께 나오는 배역',m6D('u6rm')):''}${m6U('이야기',' data-act="arc-talk"')}</div>${d.open?'':`<div class="m6-bt">${m6B('이 작품 판 제안하기',' data-act="arc-prop"','m')}</div>`}`,'m6-ft');
 /* 원작 배우 */const ow=e[1]-e[0]-3,ou=o?arcFace(o,d.img)||c2Ph(o):'',tw=Math.min(ow,W-e[0])-38,ph=nar?Math.round(H*.6):H,mem=o&&memOf(o,d.op);
 if(nar)h+=m6P(e[0],ow,ph+3,H-ph-3,'g');h+=m6P(e[0],ow,0,ph,'kp'+(ou?'':' g'),ou,o?{at:u6A(o,d.op),al:`원작 배우 ${u6Ko(o)} 페이지`,sh:nar?0:62,fy:.4}:{});h+=(nar?(f,b,...z)=>m6L(f,ph+26,...z):u6Lb)(e[0],36,18,[`<span class="cr nw k0">원작</span>`,o?u6Ln(u6Ko(o),tw,nar?32:38,u6A(o,d.op)):'<b class="n nw">배우 미정</b>',mem?`<span class="mu nw">${memLeft(o)}</span>`:'']);
 /* 내 캐스팅 자리 */if(d.open){const w1=e[2]-e[1]-3,u=my?c2Ph(my):'',at=m6D('u6rc'),t2=w1-38;
  if(my){if(nar)h+=m6P(e[1],w1,ph+3,H-ph-3,'g');h+=m6P(e[1],w1,0,ph,'kp'+(u?'':' g'),u,{at,al:`내가 고른 배우 ${u6Ko(my)}. 다시 고르기`,sh:nar?0:62,fy:.4})+(nar?(f,b,...z)=>m6L(f,ph+26,...z):u6Lb)(e[1],36,18,['<span class="nw k0">내 캐스팅</span>',u6Ln(u6Ko(my),t2,nar?32:38,u6A(my,''))])}
  else h+=m6P(e[1],w1,0,H,'o kp m6-go','',{at,al:`${nm} 캐스팅하기`})+u6Lb(e[1],28,18,['<b class="nw" style="font-size:19px">내 캐스팅</b>',`<b class="num" style="font-size:${Math.round(Math.min(nar?170:200,t2*.95))}px">?</b>`],'k pe')}
 else if(d.mates.length)h+=m6P(e[1],e[2]-e[1]-3,0,H,'dk')+u6Arn(d.mates,e[1],e[2]-e[1]-3,'함께 나오는 배역','work');
 if(d.like.length)h+=m6P(e[n-1],e[n]-e[n-1]+3,0,H,'dk')+u6Arn(d.like,e[n-1],nar?e[1]-e[0]+16:Math.min(e[n],W)-e[n-1],'닮은 배역','like');return h}
/* 세로로 선 작은 아치 셋. 사선 칸 가운데를 따라감 */
function u6Arn(L,l,w,t,k){const {H}=S6,m=3,rh=(H-110)/m,ah=Math.min(rh-62,(w-50)*1.22),aw=ah/1.22;return L.slice(0,m).map((x,i)=>{const y=30+i*rh,px=Math.min(S6.W-aw-18,m6X(l,y+ah)+Math.max(24,(Math.min(w,S6.W-m6X(l,y))-aw)/2+4)),nm=chS(x.ch||'');return u6Ar(x,px,y,aw,ah,1)+u6At(px,y+ah+8,aw+30,`<b class="nw" ${m6S(Math.floor(u6Fs([nm],aw+20,17)))}>${esc(nm)}</b>`)}).join('')+u6Lb(l,28,20,[m6U(t,m6D(k==='work'?'u6rm':'u6rk'))])}
Object.assign(S8A,{u6rc:()=>{const d=ARC.role;if(d){try{track('arc_cast',{t:d.tid,r:d.id})}catch(x){}goDeck(d.tid,+d.id,null,'arc')}},u6rm:()=>arcRoleSheet('work'),u6rk:()=>arcRoleSheet('like'),
 u6rt:b=>{ARC.type=RMAP.c=b.dataset.c;U6B.rp=0;hashGo('types');S8R.list='types'},
 u6ax:b=>{const c=ARC.type,i=+b.dataset.i;if(c[i]===b.dataset.v)return;RMAP.c=c;const z=rmapTurn(i,b.dataset.v);U6B.rp=0;RMAP.c=z;arcPick(z)},
 u6rn:async()=>{const k='r'+ARC.type,c=ARC.L[k],n=u6RoN();if(!c)return;let p=(U6B.rp||0)+1;if(p*n>=c.n)p=0;const need=Math.min(c.n,(p+1)*n);if(c.it.length<need){const d=await arcCall(c.it.length).catch(()=>null);if(d&&d.items&&ARC.L[k]===c){const s=new Set(c.it.map(x=>x.id));c.it.push(...d.items.filter(x=>!s.has(x.id)));if(!d.items.length)c.n=c.it.length}}U6B.rp=p*n<c.it.length?p:0},
 u6rq:()=>{S8R.list='';RMAP.c=ARC.type}});

/* ---------- 배역 목록: 아치가 사선을 따라 섬 ---------- */
const u6RoN=()=>S6.nar?9:10;
function u6Roles(){const {W,H,nar}=S6,m=nar?3:5,n=u6RoN(),rw=n/m,c=ARC.L['r'+ARC.type],T=ARC.type,rh=(H-104)/rw,av=W-H*S8_T-70,ah=Math.min(rh-78,(av/m-34)*1.24),aw=ah/1.24,gp=Math.min((av-m*aw)/(m-1),nar?90:80);let h='';
 if(c&&c.it.length){const p=U6B.rp||0;c.it.slice(p*n,p*n+n).forEach((x,i)=>{const y=24+Math.floor(i/m)*rh,px=m6X(0,y+ah)+34+(i%m)*(aw+gp)+(W-H*S8_T-68-m*aw-(m-1)*gp)/2;h+=u6Ar(x,px,y,aw,ah,1)+u6At(px,y+ah+9,aw+gp-10,`${u6Tx(chS(x.ch||''),aw+gp-14,21).replace(/<br>/g,' ')}<span class="mu nw m6-wt">${esc(x.t||'')}</span>`)})}
 else if(c)h+=u6At(40,60,500,`<b class="n" ${m6S(34)}>아직 비어 있어요</b>`);
 return h+u6Ab(28,24,`${RTAX.map(([l,a,al,b,bl],i)=>`<div class="m6-ax" role="group" aria-label="${esc(l)}">${[[a,al],[b,bl]].map(([v,t])=>m6B(esc(t),m6D('u6ax',{i,v})+` aria-pressed="${T[i]===v}"`)).join('')}</div>`).join('')}${c&&c.n>n?u6I(m6D('u6rn'),`다음 배역들, ${(U6B.rp||0)+1}/${Math.ceil(c.n/n)}`,U6_NX):''}<div class="m6-tn"><b>${esc(RT16[T]||'')}</b>${c?`<b class="num cr">${fmt(c.n)}</b>`:''}</div>`,'m6-axs')}

if(U63&&U6C_ON&&U6B_ON){
 S8V.u6rl={key:()=>location.hash,h:()=>u6Sk('rl'),lay:R=>u6Lay(R,u6Role)};S8V.u6ro={key:()=>'types',h:()=>u6Sk('ro'),lay:R=>u6Lay(R,u6Roles)};
 {const f=dtView;dtView=function(){const v=f.apply(this,arguments);if(v!=='col'||!u6cOn()||RT.k||dtTry(()=>wpOn(),false)||!document.body.classList.contains('arc-on'))return v;
  if(ARC.v==='role')return ARC.role&&(+ARC.role.id===+ARC.id||ARC.role===ARC_RC[ARC.id])?'u6rl':document.querySelector('#arc .arc-e:not(.ld)')?v:'load';return ARC.v==='roles'&&S8R.list==='types'?'u6ro':v}}
 {const f=arcRolePaint;arcRolePaint=function(){const p=f.apply(this,arguments);if(DT.on)Promise.resolve(p).then(()=>dtTry(dtPaint));return p}}
 {const f=arcItems;arcItems=function(){const r=f.apply(this,arguments);if(DT.on&&ARC.v==='roles')setTimeout(()=>dtTry(dtPaint),0);return r}}
}
