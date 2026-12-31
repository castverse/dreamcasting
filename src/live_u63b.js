/* @load 20261229-0800 데스크탑 통일 2(시안 63번, 12/28 David "전부 맞추기", docs/rules/2026-12-29-desktop-unify.md): 작품 고르기, 판 첫 화면, 시즌, 작품 정보
   창 전체를 새로 그리는 화면(dtView)이라 휴대폰 화면은 건드리지 않음. 자리 셈과 칸, 글 묶음은 live_me6.js의 m6P, m6L, m6B를 빌려 씀(기준 창 넓은 1440x836, 반쪽 1098x946)
   끄기 ?u63=0, 이 묶음만 끄기 U6B_ON=false */
var U6B_ON=true;
const U6B={ro:{},rq:new Set(),pg:{},sel:'',p:0,cat:'',ge:'',sn:'',sh:''};
const u6bOn=()=>U63&&U6B_ON&&S8.on&&DT.on;
/* 앱의 짧은 클래스 이름과 겹치지 않게 m6_를 앞에 붙임(live_me6.js와 같은 방식). m6-, u6-, on은 그대로 */
const u6C=h=>h.replace(/class="([^"]*)"/g,(m,c)=>`class="${c.split(' ').filter(Boolean).map(x=>/^(m6-|nc-|u6-|rs-|on$|ph$|tl$|tlove$|life$)/.test(x)?x:'m6_'+x).join(' ')}"`);
const u6At=(x,y,w,h,c='')=>`<div class="${c}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px${w?`;width:${w.toFixed(1)}px`:''}">${h}</div>`;
/* 아래에서 잰 자리에 놓는 것 */
const u6Ab=(x,b,h,c='')=>`<div class="${c}" data-ab="${b}" style="left:${x.toFixed(1)}px">${h}</div>`;
const u6Lb=(l,b,p,rows,c)=>m6L(l,0,p,rows,c).replace('<div ',`<div data-b="${b}" `);
const u6G=n=>`<i style="height:${n}px"></i>`;
const u6I=(at,l,d)=>`<button type="button" class="m6-b m6-ic"${at} aria-label="${l}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></i></button>`;
const U6_NX='M9 5l7 7-7 7',U6_FL='M4 7h16M7 12h10M10 17h4',U6_SH='M12 15V4M8 8l4-4 4 4M5 13v7h14v-7';
/* 이름 한 줄 또는 두 줄. 칸 폭 w에 맞는 가장 큰 글자 */
const u6Fs=(L,w,mx)=>Math.max(12,Math.min(mx,w/Math.max(...L.map(s8aW),1)));
function u6Nm(n,w,mx){n=String(n||'');const one=u6Fs([n],w,mx),P=n.split(' ');let L=[n],s=one;if(P.length>1&&one<mx*.86)for(let i=1;i<P.length;i++){const T=[P.slice(0,i).join(' '),P.slice(i).join(' ')],z=u6Fs(T,w,mx);if(z>s*1.06){L=T;s=z}}return {L,s:Math.floor(s)}}
const u6Tx=(n,w,mx)=>{const q=u6Nm(n,w,mx);return `<b class="n nw" ${m6S(q.s)}>${q.L.map(esc).join('<br>')}</b>`};
const u6Ln=(n,w,mx,at,l)=>{const q=u6Nm(n,w,mx);return `<button type="button" class="n nw m6-nl" ${m6S(q.s)}${at} aria-label="${esc(l||n)}">${q.L.map(esc).join('<br>')}</button>`};
const u6A=(n,p)=>m6D('u6act',{n,p});
/* 그리기: 기준 창 크기를 정하고, 달라졌을 때만 다시 그린 뒤 줄을 사선에 맞춤 */
const u6Sk=(v,k)=>`<div class="s8 me6 u6-pg" data-u6="${v}" data-k="${esc(k||'')}"><div id="m6c" class="u6-c"></div></div>`;
function u6Lay(R,view){const C=R.querySelector('#m6c');if(!C)return;const hh=s8Hh(),nar=DT.W/hh<1.42,u=nar?Math.max(.88,Math.min(DT.W/1098,hh/860,1.25)):Math.max(.72,Math.min(DT.W/1300,hh/836,1.5));
 S6.u=u;S6.W=Math.round(DT.W/u);S6.H=Math.round(hh/u);S6.nar=nar;const {W,H}=S6,z=[W,H,u].join();if(C._z!==z){C._z=z;document.documentElement.style.setProperty('--u6l',Math.round((nar?232:360)*u)+'px');C.style.cssText=`width:${W}px;height:${H}px;transform:scale(${u})`}
 let h='';try{h=u6C(view())}catch(x){console.warn('u63b',x);DT.err=String(x)}if(C._h===h)return;C._h=h;
 const f=document.activeElement,k=f&&C.contains(f)?[...C.querySelectorAll('button,a,[tabindex]')].indexOf(f):-1;C.innerHTML=h;
 C.querySelectorAll('[data-b],[data-ab]').forEach(e=>{const y=H-(+(e.dataset.b||e.dataset.ab))-e.offsetHeight;e.style.top=y.toFixed(1)+'px';if(e.dataset.b)e.dataset.y=y.toFixed(1)});m6Slant(C);
 if(k>=0){const e=C.querySelectorAll('button,a,[tabindex]')[k];if(e)e.focus({preventScroll:true})}
 if(document.fonts&&document.fonts.status!=='loaded'&&!C._f){C._f=1;document.fonts.ready.then(()=>{C._h='';if(C.isConnected)u6Lay(R,view)})}}
/* 왼쪽 칸 바탕. 오른쪽 칸들의 왼쪽 선 */
const u6Bg=l=>m6P(-S6.H*S8_T,l+S6.H*S8_T-3,0,S6.H,'dk');
const u6Cols=(l,n)=>{const w=(S6.W+2-l-(n>1?S6.H*S8_T*(S6.nar?.78:.6):0))/n;return Array.from({length:n+1},(_,i)=>i<n?l+w*i:S6.W+2)};
/* 작품 액자 */
function u6Fm(u,x,y,w,at,l,c=''){const s=u?(/image\.tmdb\.org/.test(u)?ckSz(u,w*S6.u*Math.min(devicePixelRatio||1,2)>340?'w780':'w500'):u):'';return `<button type="button" class="u6-fr nc-keep ${c}"${at} aria-label="${esc(l)}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--fw:${w.toFixed(1)}px"><i${s?` style="background-image:url('${esc(s).replace(/'/g,'%27')}')"`:''}></i></button>`}
const u6Po=t=>{const T=rtTopicOf(t.id)||t;return hubPoster(T)||shPoster(T)||t.vposter||t.poster||c2GenPoster(T)};
const u6Tk=(n,m)=>`<p class="u6-tk" role="img" aria-label="${m}개 배역 중 ${n}개를 골랐어요">${Array.from({length:m},(_,i)=>`<i${i<n?' class="on"':''}></i>`).join('')}</p>`;

/* ---------- 배역 자료: 판마다 한 번 ---------- */
function u6Ro(ids){const L=ids.filter(i=>i&&!(i in U6B.ro)&&!U6B.rq.has(i));if(L.length){L.forEach(i=>U6B.rq.add(i));sb.from('roles').select('id,ch,topic_id,stage,slot,kind,orig,orig_pid,actor').in('topic_id',L).order('id').then(({data,error})=>{if(error)throw error;L.forEach(i=>{U6B.ro[i]=[]});(data||[]).filter(r=>!isOpt(r)).forEach(r=>U6B.ro[r.topic_id].push(r))}).catch(()=>{setTimeout(()=>L.forEach(i=>U6B.rq.delete(i)),8000)}).then(()=>dtTry(dtPaint))}return ids.length===1?U6B.ro[ids[0]]:null}
/* 내가 고른 배역: 덱, 기기의 표, 내 도감(로그인) */
function u6My(tid,r){const d=(DECK||[]).find(x=>x.id===tid),q=d&&d.roles.find(x=>+x.id===+r.id);if(q&&q.mine)return true;if(pend().some(p=>+p.rid===+r.id))return true;
 const w=((ARC.mine&&(ARC.mine.shelf||ARC.mine.works))||[]).find(x=>x.tid===tid);return !!(w&&(w.r||[]).some(x=>x.n&&chS(x.ch||'')===chS(r.ch||'')))}
const u6Op=r=>!r.stage||r.stage==='dream'||r.stage==='rumor';
const U6_LD=new Set();
function u6Need(L){const N=L.filter(n=>n&&!c2Ph(n)&&!U6_LD.has(n));if(!N.length)return;N.forEach(n=>U6_LD.add(n));loadNames(N).then(()=>dtTry(dtPaint)).catch(()=>{})}

/* ---------- 배역 기둥: 위는 원작 배우 흑백, 아래는 비어 있는 내 자리(주황). 고른 배역은 고른 배우가 기둥을 채움 ----------
   x: {ch, go(고르기 버튼 속성), og:{u,n,p}, me:{n,u,keep,k:'cast'|'win'...}, end} */
function u6Col(x,l,w,bw){const {W,H,nar}=S6,tw=Math.min(w,W-l)-34,ch=x.ch;let h='';
 if(x.me){const m=x.me,at=x.go||(m.n?u6A(m.n,m.p):'');const mh=nar?Math.round(H*(H>W*1.05?.72:.62)):H;if(nar)h+=m6P(l,w,mh+3,H-mh-3,'in');h+=m6P(l,w,0,mh,'kp'+(m.u?'':' g'),m.u,{at,al:x.go?`${ch}, 내가 고른 배우 ${m.nm}. 다시 고르기`:`${m.nm} 배우 페이지`,sh:nar?0:62,fy:.4});
  return h+(nar?(a,b,...z)=>m6L(a,mh+24,...z):u6Lb)(l,36,18,[m.t?`<span class="nw k0 ${m.tc||'cr'}">${m.t}</span>`:'',`<span class="nw k0">${esc(ch)}</span>`,u6G(4),m.n?u6Ln(m.nm,tw,nar?32:38,u6A(m.n,m.p),m.nm+' 배우 페이지'):u6Tx(m.nm,tw,nar?32:38)])}
 /* 끝난 판에서 내가 고르지 않은 배역은 원작 배우가 기둥을 채움(빈 아래 칸 없음) */
 if(!x.go&&x.og&&x.og.u){const o=x.og;return h+m6P(l,w,0,H,'kp m6-bw',o.u,{at:o.n?u6A(o.n,o.p):'',al:`원작 배우 ${o.nm} 페이지`,sh:62,fy:.4})+u6Lb(l,30,18,['<span class="mu nw">투표 끝</span>',u6Tx(ch,tw,nar?32:40),o.nm?`<span class="nw k0">원작 ${esc(o.nm)}</span>`:''],'pe')}
 const sd=w>H*.72,ph=sd?H:Math.round(H*(nar?.42:.52)),w1=sd?Math.round(w/2):w,l2=sd?l+w1:l,y2=sd?0:ph,ow=sd?w-w1:w,o=x.og||{};
 if(o.u)h+=m6P(l,w1-3,0,ph-(sd?0:3),'kp m6-bw',o.u,{at:o.n?u6A(o.n,o.p):'',al:`원작 배우 ${o.nm} 페이지`,fy:.46});else h+=m6P(l,w1-3,0,ph-(sd?0:3),'g','',{in:x.po?`<img class="nc-keep m6-pi" src="${esc(x.po)}" alt="">`:''});
 h+=m6P(l2,ow-3,y2,H-y2,x.go?'o kp m6-go':'in','',x.go?{at:x.go,al:`${ch} 캐스팅하기`}:{});
 const tw2=Math.min(ow,W-l2)-34;h+=m6L(l2,y2+(sd?H*.42:nar?24:26),18,[u6Tx(ch,tw2,nar?32:sd?54:40)],x.go?'k pe':'pe');
 return h+u6Lb(l2,sd?28:20,18,[x.go?`<b class="num" style="font-size:${Math.round(Math.min(nar?140:160,tw2*.95,(H-y2)*.42,((bw||w)-34)*.95))}px">?</b>`:`<b class="n nw mu" ${m6S(20)}>투표 끝</b>`],x.go?'k pe':'pe')}
/* 기둥이 너무 많으면 나눠서 */
function u6Page(k,n){const m=S6.nar?5:7,pp=n<=m?n:m,c=Math.max(1,Math.ceil(n/Math.max(1,pp)));let p=(U6B.pg[k]||0)%c;return {a:p*pp,b:Math.min(n,(p+1)*pp),c,p}}
const u6More=(k,P)=>P.c>1?u6I(m6D('u6pg',{k}),'다른 배역 보기',U6_NX):'';

/* ---------- 1. 판 첫 화면 ---------- */
function u6Board(){const X=dtWkData(),t=X.t,{W,H,nar}=S6,l=nar?232:360,n=X.R.length,op=X.R.filter(x=>!x.cast),left=X.open?op.filter(x=>!x.me):[],done=X.open&&op.length&&!left.length;
 u6Need(X.R.flatMap(x=>[x.r.orig,x.cast?x.r.actor:x.me&&x.me.name]));
 const pw=Math.max(120,Math.min(nar?204:250,(H-(nar?470:440))/1.5)),w=tlWork(t),wa=w?` data-act="wk-open" data-m="${w.m}" data-id="${w.id}"`:' data-dt="tab" data-k="info"',po=u6Po(t),ver=tpImag(t)?'팬들의 상상, 본인 참여 없음':verLabel(t.cat)||'',P=u6Page(t.id,n),T=u6Nm(t.title,l-(nar?24:56),nar?36:42);
 let h=u6Bg(l)+u6Fm(po,28,34,pw,wa,`《${t.title}》 작품 정보`);
 h+=u6At(28,34+pw*1.5+20,l+30,`<h1 class="n" ${m6S(T.s)}>${T.L.map(esc).join('<br>')}</h1>${ver?`<span class="mu m6-vr">${esc(ver)}</span>`:''}${X.open?u6Tk(op.length-left.length,op.length):'<span class="mu m6-vr">투표가 끝났어요</span>'}<div class="m6-lk">${w||!X.deck?m6U('작품 정보',wa):''}${m6U('이야기',m6D('u6talk',{t:t.id}))}</div>`);
 const nx=left[0],b=[];if(nx){const s=chS(nx.r.ch),q=`${s}부터 채우기`;b.push(m6B(s8aW(q)*18>l-60?'빈 배역 채우기':q,` data-dt="role" data-r="${nx.r.id}"`,'m'))}else if(done)b.push(CS_ON?m6B(nar?'캐스팅 올리기':'내 캐스팅 올리기',` data-dt="csup" aria-expanded="${csOpenNow()}"`,'m'):'');
 else b.push(m6B('다른 작품',m6D('u6wk'),'m'));
 h+=u6Ab(28,30,`${CS_ON&&CS.asked===t.id?`<p class="cr m6-ms" role="status">질문을 복사했어요. 대화창에 붙여 넣어 보세요.</p>`:''}<div class="m6-lk m6-v">${X.open?m6U('친구에게 물어보기',' data-dt="wask"'):''}${X.open?m6U('다른 작품',m6D('u6wk')):''}</div><div class="m6-bt">${b.join('')}${u6More(t.id,P)}</div>`,'m6-ft');
 const e=u6Cols(l,P.b-P.a);X.R.slice(P.a,P.b).forEach((x,i)=>{const r=x.r,O=dtOrig(r),un=x.cast?r.actor:x.me&&(x.me.keep?r.orig||x.me.name:x.me.name),go=X.open&&!x.cast?` data-dt="role" data-r="${r.id}"`:'';
  h+=u6Col({ch:chS(r.ch),go,po:/^data:/.test(po)?'':po,og:{u:O.u,n:r.orig,nm:r.orig?u6Ko(r.orig):'',p:r.orig_pid},me:un?{n:un,nm:u6Ko(un),u:x.me&&x.me.keep&&O.u||c2Ph(un),t:x.cast?'캐스팅 확정':x.me.keep?'원작 그대로':'',tc:x.cast?'gd':'cr'}:x.cast?{nm:'캐스팅 확정',u:O.u}:null},e[i],e[i+1]-e[i]-(i<P.b-P.a-1?0:-3),e[1]-e[0])});return h}

/* ---------- 2. 시즌 ---------- */
let u6SnA=0;
/* 로그인 전에 고른 표(이 기기에만 있는 것)도 내 선택으로 */
function u6Pd(r){const p=pend().find(x=>+x.rid===+r.id);if(!p)return null;for(const t of DECK||[])for(const q of t.roles||[])if(+q.id===+r.id){const m=crMine(q);if(m&&m.name)return {cid:p.cid,name:m.name}}return p.nm?{cid:p.cid,name:p.nm}:null}
function u6SnS(){const m=/^#season(?:\/(\d+))?$/.exec(location.hash),n=m&&m[1]?+m[1]:0,s=!n||SEASON&&+SEASON.no===n?SEASON:SEASON_PAST[n];if(!s&&Date.now()-u6SnA>4000){u6SnA=Date.now();(n?seasonLoad().then(c=>c&&+c.no===n?c:snPast(n)):seasonLoad()).then(()=>dtTry(dtPaint)).catch(()=>{})}return s}
function u6Season(){const s=u6SnS(),{W,H,nar}=S6,l=nar?232:360;if(!s)return u6Bg(l)+u6At(28,30,0,`<h1 class="n" ${m6S(40)}>시즌</h1>`);const A0=s.topics||[],open=s.phase==='open',A=open?A0.map(x=>({...x,roles:(x.roles||[]).map(r=>r.mine?r:{...r,mine:u6Pd(r)})})):A0,me=s.me||{},no=+s.no;
 let i=A.findIndex(t=>t.id===U6B.sn);if(i<0)i=Math.max(0,open?A.findIndex(t=>(t.roles||[]).some(r=>!r.mine)):0);const t=A[i];if(!t)return u6Bg(l)+u6At(28,30,l,`<h1 class="n" ${m6S(40)}>시즌 ${no}</h1><p class="mu">이 시즌에는 판이 없어요</p>`);
 u6Ro(A.map(x=>x.id));const R0=U6B.ro[t.id]||[],R=t.roles||[],dn=R.filter(r=>r.mine).length;u6Need([...R0.map(r=>r.orig),...R.flatMap(r=>[r.mine&&r.mine.name,r.win&&r.win.name])]);
 const pw=Math.max(96,Math.min(nar?168:200,(H-(nar?560:520))/1.5)),T=u6Nm(t.title,l-(nar?24:56),nar?32:36),y=nar?150:150,P=u6Page('s'+t.id,R.length);
 let h=u6Bg(l)+u6At(28,28,l+20,`<h1 class="n" ${m6S(nar?40:46)}>시즌 ${no}</h1>${open?`<b class="m6-pk">${esc(snLeft(s.closes))} 남음</b>`:+me.picked?`<span class="row m6-hit"><b class="num gd" ${m6S(44)}>${+me.hits||0}</b><span class="mu">${+me.picked}개 중 적중</span></span>`:'<span class="mu m6-vr">끝난 시즌</span>'}`);
 h+=u6Fm(snPoster(t)||u6Po(t),28,y,pw,m6D('u6tp',{t:t.id}),`《${t.title}》 판 보기`)+u6At(28,y+pw*1.5+18,l+20,`<b class="n" ${m6S(T.s)}>${T.L.map(esc).join('<br>')}</b>${open?u6Tk(dn,R.length):''}`);
 const nx=open&&(R.find(r=>!r.mine)?{t,r:R.find(r=>!r.mine)}:(()=>{for(const x of A){const r=(x.roles||[]).find(q=>!q.mine);if(r)return {t:x,r}}})());
 const tw=nar?42:52;h+=u6Ab(28,30,`<div class="m6-sth" role="group" aria-label="이번 시즌 작품">${A.map((x,j)=>`<button type="button" class="u6-fr nc-keep m6-st${j===i?' on':''}"${m6D('u6sn',{t:x.id})} aria-pressed="${j===i}" aria-label="${esc(x.title)}" style="--fw:${tw}px"><i style="background-image:url('${esc(snPoster(x)||u6Po(x)).replace(/'/g,'%27')}')"></i></button>`).join('')}</div><div class="m6-lk m6-v">${!open&&(s.board||[]).length?m6U('안목 순위',m6D('u6sb')):''}${no>1?m6U(`시즌 ${no-1} 결과`,m6D('u6sp',{n:no-1})):''}${SEASON&&no<+SEASON.no?m6U('이번 시즌',m6D('u6sp',{n:''})):''}</div><div class="m6-bt">${nx?m6B(nar||s8aW(chS(nx.r.ch))>6?'빈 배역 채우기':`${chS(nx.r.ch)}부터 채우기`,m6D('m6deck',{t:nx.t.id,r:nx.r.id}),'m'):''}${u6More('s'+t.id,P)}</div>`,'m6-ft');
 const e=u6Cols(l,Math.max(1,P.b-P.a));R.slice(P.a,P.b).forEach((r,j)=>{const q=R0.find(x=>+x.id===+r.id)||{},O=q.orig!==undefined?dtOrig(q):{},m=r.mine,v=r.win,hit=m&&v&&+m.cid===+v.cid,sh=!open&&v?v:m,go=open?m6D('m6deck',{t:t.id,r:r.id}):'';
  h+=u6Col({ch:chS(r.ch||''),go,og:{u:O.u,n:q.orig,nm:q.orig?u6Ko(q.orig):'',p:q.orig_pid},me:sh?{n:sh.name,nm:u6Ko(sh.name),u:c2Ph(sh.name),t:open?'':hit?`적중 ${+v.share||0}%`:`1위 ${+v.share||0}%${m?`, 내 픽 ${esc(u6Ko(m.name))}`:''}`,tc:hit?'gd':'cr'}:null},e[j],e[j+1]-e[j]-(j<P.b-P.a-1?0:-3),e[1]-e[0])});return h}

/* ---------- 3. 작품 고르기(#works) ---------- */
const u6Ge=t=>((t.work&&t.work.genres)||[]).map(g=>/sci-?fi|fantasy|SF|판타지/i.test(g)?'판타지':/action|adventure|액션|모험/i.test(g)?'액션':g).filter(g=>/^[가-힣]+$/.test(g)&&g!=='드라마');
function u6WkL(){const A=c4Open(),U=uncOpen(A);return A.filter(t=>(!U6B.cat||(U6B.cat==='uncast'?U.includes(t):t.cat===U6B.cat))&&(!U6B.ge||u6Ge(t).includes(U6B.ge)))}
function u6Works(){const {W,H,nar}=S6,L=u6WkL(),l=nar?240:316,m=nar?3:4,rw=nar?4:2,n=m*rw,c=Math.max(1,Math.ceil(L.length/n));U6B.p%=c;const A=L.slice(U6B.p*n,U6B.p*n+n);if(!A.some(t=>t.id===U6B.sel))U6B.sel=(A[0]||{}).id||'';
 if(c4Open().length)u6Ro(c4Open().map(t=>t.id));const t=A.find(x=>x.id===U6B.sel);let h=u6Bg(l);
 const x0=l+H*S8_T+26,av=W-26-x0,rh=(H-(nar?14:26))/rw,fw=Math.min(av/m-20,(rh-58)/1.5),fh=fw*1.5,gp=m>1?(av-m*fw)/(m-1):0;
 A.forEach((x,i)=>{const y=(nar?20:28)+Math.floor(i/m)*rh,px=m6X(l,y)+26+(i%m)*(fw+Math.min(gp,64)),R=U6B.ro[x.id],k=R&&R.filter(r=>u6Op(r)&&!u6My(x.id,r)).length,d=c2Dd(x),z=d==='D-DAY'?'오늘 마감':/^D-[1-4]$/.test(d)?d.slice(2)+'일 남음':'';
  h+=u6Fm(u6Po(x),px,y,fw,m6D('u6sel',{t:x.id})+` aria-pressed="${x.id===U6B.sel}"`,x.title,x.id===U6B.sel?'on':'')+u6At(px,y+fh+12,0,`<span class="m6-cn">${R?k?`<i></i><b>${k}</b>`:'<b class="cr">다 골랐어요</b>':''}${z?`<b class="m6-pk">${z}</b>`:''}</span>`,'m6-cnw')});
 if(!A.length)h+=m6L(l,H*.3,60,[`<b class="n" ${m6S(38)}>여기에 맞는 작품이 없어요</b>`,u6G(20),m6B('모든 작품 보기',m6D('u6all'))]);
 const ft=`<div class="m6-bt m6-v">${u6I(m6D('u6fl'),'작품 거르기',U6_FL)}${c>1?u6I(m6D('u6nx'),`다음 작품들, ${U6B.p+1}/${c}`,U6_NX):''}</div><div class="m6-bt">${t?m6B('캐스팅 시작',m6D('m6deck',{t:t.id}),'m'):''}</div>`;
 if(t){const R=(U6B.ro[t.id]||[]).filter(u6Op),pw=Math.max(130,Math.min(nar?200:252,(H-(nar?540:470))/1.5)),T=u6Nm(t.title,l-20,nar?32:36),mx=nar?6:5,w=tlWork(t);
  h+=u6Fm(u6Po(t),28,30,pw,w?` data-act="wk-open" data-m="${w.m}" data-id="${w.id}"`:m6D('u6tp',{t:t.id}),`《${t.title}》 작품 정보`)+u6At(28,30+pw*1.5+20,l+24,`<h1 class="n" ${m6S(T.s)}>${T.L.map(esc).join('<br>')}</h1><span class="mu m6-vr">${esc(verLabel(t.cat)||'')}</span><div class="m6-sl">${R.slice(0,R.length>mx?mx-1:mx).map(r=>`<button type="button" class="m6-so${u6My(t.id,r)?' off':''}"${m6D('m6deck',{t:t.id,r:r.id})} aria-label="${esc(chS(r.ch))} 캐스팅하기"><i>${esc(chS(r.ch))}</i></button>`).join('')}${R.length>mx?`<button type="button" class="m6-so off"${m6D('u6tp',{t:t.id})}><i>+${R.length-mx+1}</i></button>`:''}</div>`)}
 return h+u6Ab(28,30,ft,'m6-ft')}
/* 거르기 옆 칸: 누르면 뒤의 책장이 바로 바뀜 */
function u6Fl(){const A=c4Open(),C=CATS.filter(k=>A.some(t=>t.cat===k.id)).map(k=>[k.id,k.name]),G={};if(uncOpen(A).length)C.unshift(['uncast','배우 미정']);A.forEach(t=>new Set(u6Ge(t)).forEach(g=>{G[g]=(G[g]||0)+1}));
 const ge=Object.entries(G).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,9).map(x=>[x[0],x[0]]),b=(k,L)=>`<div class="u6-fg">${[['','전체'],...L].map(([v,n])=>u6B(esc(n),`data-u6f="${k}" data-v="${esc(v)}" aria-pressed="${U6B[k]===v}"`,'t')).join('')}</div>`;
 dSheet('어떤 작품',`<h3 class="u6-h3">만드는 방식</h3>${b('cat',C)}<h3 class="u6-h3">장르</h3>${b('ge',ge)}<div class="u6-fg u6-fe">${u6B(`작품 ${u6WkL().length}편 보기`,'data-act="dshx"','m')}<button type="button" class="u6-u" data-u6f="prop">찾는 작품이 없어요</button></div>`)}

/* ---------- 4. 작품 정보 ---------- */
const u6WpOk=()=>{const b=document.getElementById('wkBox');return !WP.panel&&!!WK&&!!b&&!b.dataset.fail&&!!b.querySelector('.wk-top')};
function u6WpRole(d,c){const nm=dnS(c.name);for(const t of (d.topics||[])){const r=(U6B.ro[t.id]||[]).find(x=>x.orig&&dnS(x.orig)===nm);if(r)return r.id}return 0}
function u6Work(){const d=WK,{W,H,nar}=S6,k=d.media+':'+(+d.id),C=wpCast(d),RE=wpRe(d)||[],tps=wpOpenTopics(d),ws=WSC[k]||{},l=nar?250:400,has=C.length>0;if((d.topics||[]).length)u6Ro(d.topics.map(t=>t.id));
 const soon=d._sn||d.year&&+d.year>NOW_Y,L=has?l:Math.round(W*.42),pw=Math.max(130,Math.min(nar?214:has?250:380,(H-(nar?600:500))/1.5)),T=u6Nm(d.title,(has?l:L)-(nar?22:60),nar?36:44),tr=d.trailer,wt=(d.watch||[]).length+(d.buy||[]).length;
 const avg=+ws.n>=RT_MIN?rsStar(ws.avg).toFixed(1):'',tm=!avg&&+d.votes>=20?(+d.rating).toFixed(1):'',kd=d.media==='movie'?'영화':'드라마',yr=d._sn&&d._sn.y||d.year||'';
 let h=u6Bg(L)+u6Fm(d.poster||WP.pre||d.backdrop||'',28,34,pw,m6D('u6po'),`${d.title} 포스터 크게 보기`);
 h+=u6At(28+pw+22,34,0,loveBar({m:d.media,id:d.id,title:d.title,y:d.year,p:/^https:\/\/image\.tmdb\.org\/t\/p\//.test(d.poster||'')?d.poster:''},'work'));
 h+=u6At(28,34+pw*1.5+18,(has?l:L)+20,`<h1 class="n" ${m6S(T.s)}>${T.L.map(esc).join('<br>')}</h1><div class="m6-rt">${avg||tm?`<b class="num cr" ${m6S(nar?50:56)}>${avg||tm}</b>`:''}<span class="mu">${avg?'팬 별점':tm?'TMDB 평점':''}${avg||tm?'<br>':''}${esc(kd)} ${esc(yr)}</span></div>${soon?`<b class="m6-pk">${esc(d._sn&&d._sn.line||'아직 공개 전이에요')}</b>`:`<div class="m6-my"><span>내 별점</span>${rsInput('work',ws.my,`${d.title} 작품 평점`)}</div>`}<div class="m6-lk m6-wr">${m6U('소개',m6D('u6ab'))}${RE.length?m6U('함께 나온 작품',m6D('u6re')):''}${tps[0]||rtTop0(d)?m6U('이야기',m6D('u6tk')):''}</div>`);
 const w=d._want,main=tps.length?m6B(nar?'캐스팅하기':'내가 캐스팅하기',' data-act="rtw-cast"','m'):m6B(w&&w.on?'제안했어요':nar?'판 제안하기':'이 작품 판 제안하기',m6D('u6wn')+(w&&w.on?' aria-pressed="true"':''),w&&w.on?'':'m');
 h+=u6Ab(28,30,`<div class="m6-bt m6-v">${tr?m6B('예고편',m6D('u6tr')):''}${wt?m6B('볼 곳',m6D('u6wh')):''}${u6I(' data-act="wk-share"','이 작품 공유',U6_SH)}</div><div class="m6-bt">${main}</div>`,'m6-ft');
 if(!has){const ov=String(d.overview||'');h+=m6P(L,W-L+3,0,H,'g')+m6L(L,nar?60:80,50,[`<b class="n" ${m6S(nar?30:36)}>${wpAni(d)?'애니메이션':'출연진 소식을 기다리고 있어요'}</b>`])+(ov?u6At(m6X(L,nar?130:160)+50,nar?130:160,W-m6X(L,130)-90,`<p class="m6-ov">${esc(ov)}</p>`):'');return h+u6Src(d)}
 /* 반쪽 창은 세로로 길어 두 줄로: 얼굴이 잘리지 않고 배우도 두 배로 보임 */
 const m=nar?4:6,rw=nar&&C.length>=6?2:1,cl=C.length<=(m+1)*rw?Math.ceil(C.length/rw):m,n=Math.min(C.length,cl*rw),pc=Math.ceil(C.length/n),p=(U6B.pg['w'+k]||0)%pc,a=Math.min(p*n,C.length-n),e=u6Cols(l,cl),rh=H/rw,ih=nar?Math.round(rh*(rw>1?.72:.56)):H;
 C.slice(a,a+n).forEach((c,x)=>{const i=x%cl,y=Math.round(Math.floor(x/cl)*rh),w=e[i+1]-e[i]-(i<cl-1?3:0),tw=Math.min(w,W-m6X(e[i],nar?y+ih:H-90))-38,nm=wpNm(c.name),ch=chS(wkChName(d,c)||'').split(' / ')[0],rid=u6WpRole(d,c),at=u6A(c.name,c.pid),u=c.photo||c2Ph(c.name),q=ch&&u6Nm(ch,tw,18);
  h+=m6P(e[i],w,y,ih,'kp'+(u?'':' g'),u,{at,al:`${nm} 배우 페이지`,sh:nar?0:60,fy:nar?.44:.38})+(nar?m6P(e[i],w,y+ih,Math.round(rh-ih)-(y?0:rw>1?3:0),'g'):'')+(nar?(f,b,...z)=>m6L(f,y+ih+16,...z):u6Lb)(e[i],36,18,[u6Ln(nm,tw,nar?28:36,at,`${nm} 배우 페이지`),ch?u6G(nar?2:6):'',ch?rid?`<button type="button" class="m6-u"${m6D('m6tp',{t:'role/'+rid})} ${m6S(Math.min(17,q.s))}>${q.L.map(esc).join('<br>')}</button>`:`<span class="nw" ${m6S(Math.min(17,q.s))}>${q.L.map(esc).join('<br>')}</span>`:''])});
 if(pc>1)h+=u6At(W-84,24,0,u6I(m6D('u6pg',{k:'w'+k}),`다른 출연진 보기, 모두 ${C.length}명`,U6_NX));return h+u6Src(d)}
const u6Src=d=>`<small class="m6-src">${(d.watch||[]).length||(d.buy||[]).length?'TMDB, JustWatch':'TMDB'}</small>`;

/* ---------- 누르기 ---------- */
const u6Leave=()=>{if(wpOn())hideWork()};
Object.assign(S8A,{
 u6act:b=>{const n=b.dataset.n;if(!n)return;if(wpOn()){hideWork();hashGo('a/'+n+(b.dataset.p?'~'+b.dataset.p:''))}else rtOpenHash('a/'+n+(b.dataset.p?'~'+b.dataset.p:''))},
 u6talk:b=>hashGo(b.dataset.t+'/talk'),u6tp:b=>rtOpenHash(b.dataset.t),u6wk:()=>hashGo('works'),
 u6pg:b=>{U6B.pg[b.dataset.k]=(U6B.pg[b.dataset.k]||0)+1},
 u6sel:b=>{const t=b.dataset.t;if(U6B.sel===t)return goDeck(t,null,null,'pick');U6B.sel=t},u6nx:()=>{U6B.p++;U6B.sel=''},u6all:()=>{U6B.cat=U6B.ge='';U6B.p=0},u6fl:()=>u6Fl(),
 u6sn:b=>{U6B.sn=b.dataset.t},u6sp:b=>{U6B.sn='';hashGo('season'+(b.dataset.n?'/'+b.dataset.n:''))},
 u6sb:()=>{const s=u6SnS();if(s)dSheet(`시즌 ${+s.no} 안목 순위`,`<ol class="u6-ol">${(s.board||[]).map((x,i)=>`<li><b class="num">${i+1}</b>${x.priv?`<span>${esc(x.nickname)}</span>`:`<a href="#u/${encodeURIComponent(x.nickname)}">${esc(x.nickname)}</a>`}<small>${+x.picked}개 중 ${+x.hits}개 적중</small></li>`).join('')}</ol>`)},
 u6po:()=>{const d=WK;if(d&&d.poster)dSheet(esc(d.title),`<img class="u6-big nc-keep" src="${esc(ckSz(d.poster,'w780'))}" alt="${esc(d.title)} 포스터">`)},
 u6ab:()=>{const d=WK,tv=document.querySelector('#wkBox .wk-tv');if(d)dSheet(esc(d.title),`<p class="u6-mt">${esc(wpMeta(d))}</p><p class="u6-ov">${esc(d.overview||'아직 한국어 소개가 없어요.')}</p>${tv?`<div class="u6-tv">${tv.innerHTML}</div>`:''}`)},
 u6wh:()=>{const d=WK;if(!d)return;const li=(L,k)=>L.map(p=>`<a class="u6-wh" href="${wwUrl(p,k)}" target="_blank" rel="noopener">${p.logo?`<img src="${esc(p.logo)}" alt="">`:''}<b>${esc(p.n)}</b></a>`).join(''),S=wwList(d.watch,d),B=wwList(d.buy,d);dSheet('볼 곳',`${S.length?`<h3 class="u6-h3">보기</h3>${li(S,'stream')}`:''}${B.length?`<h3 class="u6-h3">대여와 구매</h3>${li(B,'buy')}`:''}<p class="u6-mt">국내 시청처 정보 JustWatch 제공</p>`)},
 u6re:()=>{const d=WK;if(d)dSheet('함께 나온 작품',`<div class="u6-re">${(wpRe(d)||[]).map(x=>{const[m,id]=String(x.k).split(':');return `<div><button type="button" class="u6-fr nc-keep" data-act="wk-open" data-m="${esc(m)}" data-id="${+id}" aria-label="${esc(x.t)}"><i style="background-image:url('${esc(arcPo(x.p)).replace(/'/g,'%27')}')"></i></button><b>${esc(x.t)}</b><small>${esc((x.n||[]).map(wpNm).slice(0,3).join(', '))}</small></div>`}).join('')}</div>`)},
 u6tk:()=>{const t=wpOpenTopics(WK)[0]||rtTop0(WK);if(!t)return;WK_NAV=null;hideWork();hashGo(t.id+'/talk')},
 u6tr:()=>{const d=WK;if(d&&d.trailer)ytOpen([{id:d.trailer.key,t:d.title+' 예고편'}],'',goURL('','youtube','trailer','https://www.youtube.com/watch?v='+d.trailer.key)+'&nr=1')},
 u6wn:()=>{const b=document.querySelector('#wkBox [data-act="wkp-want"]');if(b)b.click()}});
const u6Go=()=>U63&&U6B_ON&&S8.on;
if(U63&&U6B_ON){
 S8V.work={lay:R=>u6Lay(R,u6Board)};const dw=dtWork;dtWork=function(){return u6bOn()?u6Sk('work',dtWkData().t.id):dw.apply(this,arguments)};
 S8V.u6sn={key:()=>location.hash,h:()=>u6Sk('sn'),lay:R=>u6Lay(R,u6Season)};
 S8V.u6wk={key:()=>'works',h:()=>u6Sk('wk'),lay:R=>u6Lay(R,u6Works)};
 S8V.u6wp={key:()=>WP.k,h:()=>u6Sk('wp',WP.k),lay:R=>u6Lay(R,u6Work)};
 {const f=dtView;dtView=function(){const v=f.apply(this,arguments);if(v!=='col'||!u6bOn())return v;if(dtTry(()=>wpOn(),false))return u6WpOk()?'u6wp':v;
  if(DT.fav||RT.k||document.body.classList.contains('arc-on')||document.body.classList.contains('ap2on'))return v;const c=curView();return c==='works'?'u6wk':c==='season'?'u6sn':v}}
 /* 작품 고르기 주소. 휴대폰과 첫 리포트 전에는 예전 판 고르기로 */
 {const f=navSpecial;navSpecial=function(h){if(h!=='works')return f.apply(this,arguments);if(opLocked()||!u6Go()||!dtSize()){f.call(this,'cast');if(!opLocked())setTimeout(()=>c4Pick(''),60);return true}
  VIEWX=null;showDeck(false);showHome(false);VIEWX='works';U6B.sel='';renderTabbar();scrollTo({top:0});try{track('works_view',{})}catch(e){}if(USER)arcMine().then(()=>dtTry(dtPaint)).catch(()=>{});if(typeof uncLoad==='function')uncLoad().then(()=>dtTry(dtPaint));return true}}
 {const f=navItems;navItems=function(){const a=f.apply(this,arguments);if(curView()==='works')a.forEach(x=>{x[3]=x[0]==='#cast'});return a}}
 addEventListener('resize',()=>setTimeout(()=>{if(!DT.on&&curView()==='works')hashGo('cast')},400));
 {const f=c4Pick;c4Pick=function(c){if(!u6bOn()||opLocked())return f.apply(this,arguments);U6B.cat=c||'';U6B.p=0;hashGo('works')}}
 addEventListener('click',e=>{if(!u6bOn()||opLocked()||!e.target.closest)return;
  /* 배역 질문의 "다른 작품", 옛 화면의 "열린 판 모두 보기" */
  if(e.target.closest('#dt .v-ask [data-dt="next"],[data-act="c2allsh"]')){e.preventDefault();e.stopImmediatePropagation();U6B.cat='';U6B.p=0;dSheetClose();hashGo('works');dtPaint();return}
  const b=e.target.closest('#dSheet [data-u6f]');if(b){e.preventDefault();e.stopImmediatePropagation();const k=b.dataset.u6f;if(k==='prop'){dSheetClose();hashGo('props');return}U6B[k]=b.dataset.v;U6B.p=0;U6B.sel='';u6Fl();dtPaint();return}
  if(e.target.closest('#dSheet .u6-re [data-act="wk-open"]'))dSheetClose()},true);
 /* 데스크탑에는 작품 정보가 한 곳뿐: 판의 "작품 정보" 주소도 작품 화면으로 */
 {const f=setTTab;setTTab=function(k){if(k==='info'&&u6bOn()&&!opLocked()){const w=dtTry(()=>tlWork(topic()));if(w){openWork(w.m,w.id);return}}return f.apply(this,arguments)}}}
