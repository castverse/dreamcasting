/* @load 20261229-2330 내 최애 다듬기(12/29 David): 칸마다 다른 고화질 사진, 함께 칸에서 캐스팅하러 갔다가 돌아와 비교 보기, 빈 칸 안내.
   사진은 TMDB에서만: 배우의 인물 사진(가로 1200px 이상)과 출연작 장면 사진(글자 없는 것, 가로 1280px 이상). 같은 사진을 두 번 올린 것도 작은 그림으로 견줘서 뺌.
   규칙은 docs/rules/2026-12-29-fav-photos.md. 끄기 F6_ON=false */
var F6_ON=true;
const F6={ph:{},nm:{},st:{},sg:{},w:{},ret:null,MINW:1200};
const f6U=(p,s)=>'https://image.tmdb.org/t/p/'+(s||'w780')+p;
const f6Fn=(n,b)=>sb.functions.invoke(n,{body:b}).then(r=>r.data||null,()=>null);
/* 이 기기에 7일 기억 */
function f6Get(k){try{const o=JSON.parse(localStorage.getItem('dc_f6')||'{}')[k];return o&&Date.now()-o.at<7*864e5?o.v:null}catch(e){return null}}
function f6Set(k,v){try{const o=JSON.parse(localStorage.getItem('dc_f6')||'{}');o[k]={at:Date.now(),v};const L=Object.entries(o).sort((a,b)=>b[1].at-a[1].at).slice(0,40);localStorage.setItem('dc_f6',JSON.stringify(Object.fromEntries(L)))}catch(e){}}
/* 사진을 16x16 흑백으로 줄여 견줌. 조금 옮겨 자른 같은 사진도 찾게 두 칸까지 밀어 봄 */
const F6_N=16;
function f6Sig(p){if(F6.sg[p])return F6.sg[p];return F6.sg[p]=new Promise(ok=>{const im=new Image(),t=setTimeout(()=>ok(null),6000);im.crossOrigin='anonymous';im.onerror=()=>{clearTimeout(t);ok(null)};
 im.onload=()=>{clearTimeout(t);try{const c=document.createElement('canvas');c.width=c.height=F6_N;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,F6_N,F6_N);const d=x.getImageData(0,0,F6_N,F6_N).data,g=[];let col=0;for(let i=0;i<d.length;i+=4){g.push(d[i]*.3+d[i+1]*.59+d[i+2]*.11);col+=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])}ok({g,col:col/g.length})}catch(e){ok(null)}};im.src=f6U(p,'w300')})}
function f6Same(a,b){if(!a||!b)return false;let best=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){let n=0,A=0,B=0,AA=0,BB=0,AB=0;for(let y=Math.max(0,dy);y<Math.min(F6_N,F6_N+dy);y++)for(let x=Math.max(0,dx);x<Math.min(F6_N,F6_N+dx);x++){const p=a.g[y*F6_N+x],q=b.g[(y-dy)*F6_N+x-dx];n++;A+=p;B+=q;AA+=p*p;BB+=q*q;AB+=p*q}
  const v=(AB-A*B/n)/Math.sqrt(Math.max(1e-6,(AA-A*A/n)*(BB-B*B/n)));if(v>best)best=v}return best>.86}
/* 장면 사진이 포스터와 같은 그림인지: 장면의 가운데를 크기를 바꿔 가며 포스터 위에서 찾음 */
function f6Gray(p,w,h,cut){return new Promise(ok=>{const im=new Image(),t=setTimeout(()=>ok(null),6000);im.crossOrigin='anonymous';im.onerror=()=>{clearTimeout(t);ok(null)};im.onload=()=>{clearTimeout(t);try{const mk=(W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true}),k=cut||[0,0,1,1];x.drawImage(im,im.naturalWidth*k[0],im.naturalHeight*k[1],im.naturalWidth*k[2],im.naturalHeight*k[3],0,0,W,H);const d=x.getImageData(0,0,W,H).data,g=[];for(let i=0;i<d.length;i+=4)g.push(d[i]*.3+d[i+1]*.59+d[i+2]*.11);return g};ok(w?mk(w,h):{mk,r:im.naturalWidth*(cut||[0,0,1])[2]/(im.naturalHeight*(cut||[0,0,1,1])[3])})}catch(e){ok(null)}};im.src=f6U(p,'w300')})}
async function f6InPo(po,p,H=90){const W=60,P=await f6Gray(po,W,H),T=await f6Gray(p,0,0,[.3,.2,.4,.6]);if(!P||!T)return 0;let best=0;
 for(let w=14;w<=48;w+=2){const h=Math.round(w/T.r);if(h>H||h<8)continue;const f=T.mk(w,h),t=[];for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2)t.push(f[j*w+i]);const m=t.length,mt=t.reduce((a,b)=>a+b)/m;let vt=0;for(const v of t)vt+=(v-mt)**2;if(vt<m*80)continue;
  for(let y=0;y+h<=H;y+=1)for(let x=0;x+w<=W;x+=1){let s=0,ss=0,c=0,q=0;for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2){const v=P[(y+j)*W+x+i];s+=v;ss+=v*v;c+=v*(t[q++]-mt)}const va=ss-s*s/m;if(va<m*80)continue;const r=c/Math.sqrt(va*vt);if(r>best)best=r}}return best}
async function f6Uniq(L,seed,n){const S=await Promise.all([...seed,...L].map(f6Sig)),keep=S.slice(0,seed.length),out=[];L.forEach((p,i)=>{const s=S[seed.length+i];if(out.length>=n||keep.some(k=>f6Same(k,s)))return;if(s)keep.push(s);out.push(p)});return out}
/* 작품 하나의 장면 사진 */
function f6Still(key){if(!/^(tv|movie):\d+$/.test(key||''))return Promise.resolve([]);if(F6.st[key])return F6.st[key].p;const o=F6.st[key]={L:null};
 return o.p=(async()=>{const c=f6Get('s'+key);if(c)return o.L=c;const d=await f6Fn('tmdb',{imgs:key});if(!d||!d.backdrops)return o.L=[];
  const L=d.backdrops.filter(b=>b.p&&!b.l&&b.w>=1280&&b.w>b.h).slice(0,8);let u=await f6Uniq(L.map(b=>b.p),[],8);
  /* 크게 잘라 다시 올린 같은 장면도 뺌 */const v=[];for(const p of u){let same=0;for(const q of v){const r=Math.max(await f6InPo(q,p,34),await f6InPo(p,q,34));if(window.__f6dbg)console.log('po pair',q,p,r.toFixed(2));if(r>.9){same=1;break}await new Promise(z=>setTimeout(z,0))}if(!same)v.push(p);if(v.length>5)break}u=v;o.L=u;f6Set('s'+key,u);return u})().catch(()=>o.L=[])}
/* 작품 최애: 왼쪽 포스터와 같은 그림인 장면은 뺌 */
async function f6PoCut(d,L){const k=d.key||(d.roles&&d.roles[0]||{}).key,po=(/\/[^/]+\.jpg$/.exec(d.po||'')||[])[0];if(!po||!L||L.length<4)return;const c=f6Get('c'+k+po);let bad=c;if(!bad){bad=[];for(const p of L){const r=await f6InPo(po,p);if(window.__f6dbg)console.log('po',p,r.toFixed(2));if(r>.88)bad.push(p);await new Promise(z=>setTimeout(z,0))}f6Set('c'+k+po,bad)}F6.st[k].L=L.filter(p=>!bad.includes(p))}
/* 얼굴 위치를 한꺼번에 받아 둠. 아직 없는 사진은 서버가 적어 두었다가 매일 채움(face_todo) */
async function f6Faces(L){const q=L.map(p=>String(p).replace(/^\//,'')).filter(p=>!(p in PF.f));if(!q.length)return;const v=await rpc('face_get',{paths:q}).catch(()=>null);if(v)q.forEach(p=>PF.f[p]=v[p]||0)}
/* 얼굴 위치를 아는 사진 먼저, 얼굴이 없거나 아주 작은 전신 사진은 맨 뒤 */
const f6Fk=u=>{const f=PF.f[pfPath(u)];return !f?1:f[8]>0&&f[5]>=.12?0:2};
/* 배우의 인물 사진: 왼쪽 큰 사진(m)과 나머지(P) */
async function f6Port(x,d){const id=String(x.ref);if(F6.ph[id])return F6.ph[id];const m=pfPath(c2Ph(d.label)),pid=d.roles&&d.roles[0]&&d.roles[0].rp,c=f6Get('q'+id);if(c&&c.src===m){await f6Faces([...c.P,...(c.N||[])]);return F6.ph[id]=c}
 const r=pid?await f6Fn('pimg',{ids:[+pid]}):null,A=(r&&r[String(pid)])||[],big=A.filter(p=>p.p&&p.w>=F6.MINW&&p.h>p.w).map(p=>p.p.replace(/^\//,'')),me=A.find(p=>p.p==='/'+m);
 const col=(await Promise.all(big.map(async p=>[p,await f6Sig('/'+p)]))).filter(([p,s])=>p===m||!s||s.col>7).map(y=>y[0]);
 /* 대표 사진이 1200px보다 작다고 확인됐을 때만 큰 사진으로 바꿈 */const main=me&&me.w<F6.MINW&&col[0]?col[0]:m;
 const P=await f6Uniq(col.filter(p=>p!==main).map(p=>'/'+p),main?['/'+main]:[],5);
 /* 소식 칸에만 쓰는 조금 작은 인물 사진(가로 500px 이상): 상관없는 포스터보다 그 배우 얼굴이 맞음 */const sm=(await Promise.all(A.filter(p=>p.p&&p.w>=500&&p.w<F6.MINW&&p.h>p.w&&p.p!=='/'+main).slice(0,6).map(async p=>[p.p,await f6Sig(p.p)]))).filter(([p,g])=>!g||g.col>7).map(y=>y[0]),N=await f6Uniq(sm,[...(main?['/'+main]:[]),...P],5);
 const o={src:m,m:main,P,N};if(r)f6Set('q'+id,o);await f6Faces([...P,...N]);return F6.ph[id]=o}
/* 배역 사진(작품 속 모습): 원본 가로를 재서 1200px이 안 되면 쓰지 않음 */
function f6Wide(u){if(!u)return false;if(u in F6.w)return F6.w[u]>=F6.MINW;F6.w[u]=0;const c=f6Get('w'+u);if(c){F6.w[u]=c;return c>=F6.MINW}
 const im=new Image();im.onload=()=>{F6.w[u]=im.naturalWidth;f6Set('w'+u,im.naturalWidth);if(im.naturalWidth>=F6.MINW)f6Paint()};im.src=u.replace(/\/t\/p\/(w|h)\d+\//,'/t/p/original/');return false}
function f6Paint(){try{if(DT.on){if(DT.v==='fav')dtPaint()}else f5Paint()}catch(e){}}
async function f6Load(x,d){if(!F6_ON)return;const s=f5S(x),R=f6Lead3(d).map(r=>r.key),T=(d.today||[]).slice(s.r,s.r+2).map(r=>r&&r.key);
 const J=[f6Nms([...new Set((s.nw||[]).flatMap(n=>n.pic||[]))].filter(n=>n!==d.label)).catch(()=>{}),...(x.k==='a'?[f6Port(x,d),...[...new Set([...R,...T])].map(f6Still)]:[f6Still(d.key||(d.roles&&d.roles[0]||{}).key).then(L=>f6PoCut(d,L))])];
 await Promise.all(J);s.f6=1;f6Paint();f6Mine(x,d)}
/* 주연으로 나온 최근 작품부터 네 편 */
const f6Lead3=d=>[...(d.roles||[])].filter(r=>r.key).sort((a,b)=>(+a.ord>1)-(+b.ord>1)||(+b.y||0)-(+a.y||0)).filter((r,i,L)=>L.findIndex(y=>y.key===r.key)===i).slice(0,4);
/* 소식마다 그 소식에 맞는 사진(12/29 David: 다른 소식을 누르면 사진도 그 소식에 맞게).
   기사 속 작품에 최애가 나왔으면 그 배역 사진이나 포스터, 소식의 주인공(news_feed의 pic)이 다른 배우면 그 배우, 최애가 주인공이면 최애의 다른 사진. 소식끼리 같은 사진을 피함.
   장면 사진은 누가 찍혔는지 알 수 없고, 기사와 상관없는 작품 포스터는 엉뚱해 보이므로 쓰지 않음(인물 사진이 하나도 없을 때만 주연작) */
const f6NwWk=n=>[...((n.lc||{}).works||[]).map(w=>typeof w==='string'?w:w&&(w.t||w.title)||''),...(n.topics||[]).map(t=>t&&t.title||''),...[...String(n.title||'').matchAll(/['\u2018〈《<]([^'\u2018\u2019〈〉《》<>]{2,24})['\u2019〉》>]/g)].map(m=>m[1])].filter(Boolean);
function f6NwPics(x,s,d,st,ph){const a=x.k==='a',O=a&&F6.ph[String(x.ref)]||{m:'',P:[]},R=[...(d.roles||[])].filter(r=>r.key),used=new Set(),
  P=[...(ph?[O.m?f6U('/'+O.m):c2Ph(d.label)]:[]),...O.P.map(p=>f6U(p)),...(O.N||[]).map(p=>f6U(p))].filter(Boolean).map((u,i)=>[u,ph&&!i?-1:f6Fk(u)]).sort((a,b)=>a[1]-b[1]).map(y=>y[0]).map(u=>({u,t:'',w:''})),
  wk=r=>[r.pic&&f6Wide(r.pic)?{u:r.pic,t:r.t,w:''}:null,r.po&&f6Wide(f6U(r.po))?{u:f6U(r.po,'w1280'),t:r.t,w:'포스터'}:null].filter(Boolean);let i=0;
 return (s.nw||[]).map(n=>{const T=f6NwWk(n),M=n.pic||[],own=a&&(!M.length||M.includes(d.label)),W=a?R.filter(r=>T.some(q=>nwMatch(q,r.t)>1)).flatMap(wk):T.some(q=>nwMatch(q,d.label)>1)?(st||[]).map(p=>({u:f6U(p,'w1280'),t:d.label,w:'',land:1})):[],
   Q=M.filter(m=>!a||m!==d.label).map(m=>({u:F6.nm[m]||c2Ph(m),nm:m,t:'',w:''})).filter(y=>y.u),B=a?P:(st||[]).map(p=>({u:f6U(p,'w1280'),t:d.label,w:'',land:1})),
   byT=!a&&f6NwWk({...n,topics:[]}).some(q=>nwMatch(q,d.label)>1),Q2=!a&&!Q.length?(d.roles||[]).filter(r=>r.o&&f5Nm(r.o).length>1&&String(n.title||'').includes(f5Nm(r.o))).map(r=>({u:c2Ph(r.o),nm:r.o,t:'',w:''})).filter(y=>y.u):[],C=!a&&Q2.length&&!byT?[...Q2,...B]:!a?(byT||!Q.length?[...W,...Q,...B]:[...Q,...W,...B]):own?[...W,...(a?P:Q),...B]:[...Q,...W,...P];
  let g=C.find(y=>!used.has(y.u));if(!g&&C.length)g=C[i++%C.length];if(!g&&a)g=f6Lead3(d).flatMap(wk)[0];if(g)used.add(g.u);return g||null})}
function f6Now(x,s,d,st){const Z=f6NwPics(x,s,d,st),n=Z.length;if(!n)return f6Now0(x,s,d,st);const nx=Z[(s.n+1)%n];if(nx&&nx.u!==F6.pre){F6.pre=nx.u;setTimeout(()=>{const c=document.querySelector('#dt .s8-p.in .s8-im.tp'),k=/\/t\/p\/\w+\//,m=c&&k.exec(c.src||'');new Image().src=m?nx.u.replace(k,m[0]):nx.u},900)}return Z[s.n%n]}
/* 소식 주인공(다른 배우)의 사진: 지금 쓰는 사진이 작으면 같은 사람의 더 큰 사진으로. 같은 이름의 다른 사람을 막으려고, 지금 사진이 그 사람의 TMDB 목록에 있을 때만 */
async function f6Nms(L){if(!L.length)return;await loadNames(L).catch(()=>{});const {data}=await sb.from('people').select('name,tmdb_id').in('name',L).not('tmdb_id','is',null),D=data||[];if(!D.length)return;
 const r=await f6Fn('pimg',{ids:[...new Set(D.map(y=>+y.tmdb_id))].slice(0,12)});if(!r)return;
 await Promise.all(D.map(async y=>{const A=(r[String(y.tmdb_id)]||[]).filter(p=>p.p&&p.h>p.w),m='/'+pfPath(c2Ph(y.name)),me=A.find(p=>p.p===m);if(!me||me.w>=780)return;const G=A.filter(p=>p.w>=Math.max(500,me.w*1.2)).sort((a,b)=>b.w-a.w).slice(0,4);await f6Faces(G.map(p=>p.p));for(const p of G.sort((a,b)=>f6Fk(f6U(a.p))-f6Fk(f6U(b.p)))){const g=await f6Sig(p.p);if(!g||g.col>7){F6.nm[y.name]=f6U(p.p);return}}}))}
/* 소식이 없을 때 */
function f6Now0(x,s,d,st){if(x.k==='w')return st&&st.length?{u:f6U(st[0],'w1280'),t:d.label,land:1}:null;const p=(F6.ph[String(x.ref)]||{P:[]}).P[0]||(F6.ph[String(x.ref)]||{N:[]}).N?.[0];return p?{u:f6U(p),t:'',w:''}:null}
/* 칸마다 쓸 사진을 겹치지 않게 나눔: {u, t(작품 이름), land} */
function f6Pics(x,s,d){const a=x.k==='a',O=F6.ph[String(x.ref)]||{m:'',P:[]},used=new Set(),still=(k,t,w)=>{const o=F6.st[k];if(!o){if(k&&d.label)f6Still(k).then(f6Paint);return null}for(const p of o.L||[])if(!used.has(p)){if(!w)used.add(p);return {u:f6U(p,'w1280'),t,land:1}}return null};
 const R=f6Lead3(d),out={},T=d.today||[],r=T[s.r],M=d.mine||[],q=(d.others||[])[s.o%Math.max(1,(d.others||[]).length)],fr=(d.roles||[])[s.f]||(d.roles||[])[0],pic=y=>y&&y.pic&&f6Wide(y.pic)&&!used.has(y.pic)?(used.add(y.pic),{u:y.pic,t:y.t}):null;
 if(a){out.left=O.m?f6U('/'+O.m):c2Ph(d.label||x.label);
  if(r&&r.key)out['if']=pic(r)||still(r.key,r.t);
  if(fr)out.deep=pic(fr)||still(fr.key,fr.t);
  const w=s.f6v&&s.f6v[s.f6i%s.f6v.length];if(w){const k=f6Key(w.tid);out['with']=k&&still(k,w.t)}else if(q&&(M.length||s.ans)&&!Array.isArray(q))out['with']=pic(q)||still(q.key,q.t);
  for(const id of ['with','keep'])if(!out[id])for(const y of R){if(out[id]=still(y.key,y.t))break}
  out.now=f6Now(x,s,d)}
 else{const k=d.key||(R[0]||{}).key,t=d.label;out.left=f5Po(d.po);const st=F6.st[k];out.keep=still(k,t);out['with']=still(k,t);out.deep=fr&&pic(fr)||still(k,t);const L=((st||{}).L||[]).filter(p=>!used.has(p));out.now=f6Now(x,s,d,L)}
 return out}

/* ---------- 함께: 진짜 캐스팅으로 갔다가 돌아와 비교 ---------- */
const f6Topic=id=>(TOPICS||[]).find(t=>t.id===id);
const f6Key=id=>{const t=f6Topic(id),w=t&&t.work;return w&&w.tmdb&&(/(tv|movie)\/(\d+)/.exec(w.tmdb)||[]).slice(1,3).join(':')||''};
/* 내가 고른 배역 가운데 이 최애가 나오는 것과, 아직 안 고른 배역 하나 */
async function f6Mine(x,d,force){const s=f5S(x);if(s.f6m&&!force)return s.f6m;return s.f6m=(async()=>{try{
  const P=(await mpPicks()).filter(p=>p.c>0&&p.r>0);let open=[],V=[];
  if(x.k==='a'){open=(await rpc('fan_roles',{p_pid:+x.ref,p_lim:10}).catch(()=>[])||[]);const ids=P.map(p=>p.r);
   if(ids.length){const {data}=await sb.from('candidates').select('id,role_id,name').eq('person_id',+x.ref).eq('in_set',true).in('role_id',ids);V=(data||[]).map(c=>({...P.find(p=>p.r===+c.role_id),fav:+c.id})).filter(v=>v.c===v.fav)}/* 내 최애를 고른 배역만(12/29 David: 내 최애를 보는데 다른 배우가 나옴) */
   open=open.filter(o=>!P.some(p=>p.r===+o.rid)).map(o=>({tid:o.tid,rid:+o.rid,cid:+o.cid}))}
  else{const t=(TOPICS||[]).find(z=>z.id===x.ref||f6Key(z.id)===x.ref&&s1Open(z))||null;if(t){const {data}=await sb.from('roles').select('id').eq('topic_id',t.id).in('stage',['dream','rumor']);const R=(data||[]).map(r=>+r.id);V=P.filter(p=>R.includes(p.r));if(s1Open(t)){const o=R.find(r=>!P.some(p=>p.r===r));if(o)open=[{tid:t.id,rid:o,cid:0}]}}}
  s.f6o=open;const L=V.slice(0,6);if(!L.length)s.f6v=[];
  if(L.length){const [{data:R},{data:C}]=await Promise.all([sb.from('roles').select('id,ch,topic_id').in('id',L.map(v=>v.r)),sb.from('candidates').select('id,name').in('id',L.map(v=>v.c))]);
   const W=(await Promise.all(L.map(async v=>{const r=(R||[]).find(z=>+z.id===v.r),c=(C||[]).find(z=>+z.id===v.c),t=r&&f6Topic(r.topic_id);if(!r||!c||!t)return null;const k=await rpc('role_peek',{rid:v.r,cid:v.c}).catch(()=>null);if(!k)return null;
    /* 게스트 표는 서버에 없으므로 내 한 표를 더함 */const ad=pend().some(p=>+p.rid===v.r)?1:0;return {rid:v.r,tid:t.id,t:t.title,ch:r.ch,nm:c.name,isFav:x.k==='a'&&v.c===v.fav,tot:Math.round(+k.total||0)+ad,mine:Math.round(+k.mine||0)+ad,top:(k.top||[]).filter(z=>z.name)}}))).filter(Boolean);
   await loadNames(W.flatMap(w=>[w.nm,...w.top.slice(0,1).map(z=>z.name)])).catch(()=>{});s.f6v=W;if(s.f6i==null)s.f6i=0;const j=s.f6j?W.findIndex(w=>w.rid===s.f6j):-1;if(j>=0){s.f6i=j;s.f6j=0}W.forEach(w=>{const k=f6Key(w.tid);if(k)f6Still(k).then(f6Paint)})}
  }catch(e){console.warn('f6',e)}f6Paint();return 1})()}
/* 비교 한 장: 제목, 설명 */
function f6Cmp(w){const n=f5Nm(w.nm),ch=f5Ch(w),o=w.top.find(z=>z.name!==w.nm&&+z.v>0),few=w.tot<LOWN,al=w.mine-1;
 const h=`나는 ${esc(ch)} 역에 <br>${esc(n)}`;let p=`《${esc(w.t)}》 `;
 if(w.tot<=1)p+='이 배역의 첫 캐스팅이에요. 다른 팬이 고르면 여기에서 비교해 드려요.';
 else if(few)p+=`다른 팬 ${w.tot-1}명 가운데 ${al>0?`${al}명이 나와 같은 배우를 골랐어요`:'나와 같은 배우를 고른 사람은 아직 없어요'}.`;
 else p+=`나와 같은 선택 ${Math.round(w.mine/w.tot*100)}%.${o?+o.v>w.mine?` 다른 팬은 ${esc(jj(f5Nm(o.name),'을','를'))} 가장 많이 골랐어요.`:' 가장 많은 팬이 나와 같은 배우를 골랐어요.':''}`;
 return {h,p}}
const f6Who=(x,d)=>x.k==='a'?f5Nm(d.label||x.label):`《${d.label||x.label}》`;
/* 아직 안 골랐을 때의 안내 */
const f6Ask=(x,d)=>`캐스팅에서 ${esc(f6Who(x,d))} 배역을 한 번 골라 보세요. 고르고 나면 다른 팬들의 선택과 비교 결과를 여기서 보여 드려요.`;
async function f6Go(x,why){const s=f5S(x);try{track('fav6_go',{m:{k:x.k,w:why||''}})}catch(e){}if(!s.d)return;await f6Mine(x,s.d);const L=(s.f6o||[]).filter(y=>s1Open(f6Topic(y.tid))).slice(0,6);
 /* 돌아와서 비교할 거리가 있게, 다른 팬이 많이 고른 배역부터 */const V=x.k==='a'&&L.length>1?await Promise.all(L.map(y=>rpc('role_peek',{rid:y.rid,cid:y.cid}).then(k=>+k.total||0,()=>0))):[],o=L[V.indexOf(Math.max(...V))]||L[0];
 /* 열린 투표가 없으면 같은 화면의 상상 칸에서 고름 */if(!o){f6Tab(x,'if');toast(`지금 투표가 열린 배역이 없어서 상상 배역을 가져왔어요`);return}
 F6.ret={x,rid:o.rid,cid:+o.cid||0,at:Date.now(),done:0};if(DT.on){DT.fav=false;DT.a=null}else rtHide();await goDeck(o.tid,o.rid,o.cid||null,'fav');if(DT.on)f6Lead(o);try{dtPaint()}catch(e){}}
/* 데스크탑 배역 투표: 내 최애가 큰 자리에 먼저 서게 */
function f6Lead(o){if(!o.cid)return;try{const r=curRole();if(!r||+r.id!==o.rid)return;const cs=hcCands(r),n=ld4Page(ld4Ord(r,cs)).findIndex(i=>+cs[i].id===o.cid);dtPaint();if(n>0){S8A1.hot=n;dtPaint()}}catch(e){}}
function f6Tab(x,id){if(DT.on){S8.open['fav'+f5Id(x)]=id;dtPaint()}else f5Go(id)}
/* 고르고 나면 결과를 잠깐 보여 준 뒤 함께 칸으로 */
async function f6Back(){const q=F6.ret;F6.ret=null;if(!q)return;
 /* 최애가 아닌 다른 배우를 골랐으면 비교할 것이 없으니 캐스팅을 그대로 이어 감 */if(q.x.k==='a'&&q.cid){const m=(await mpPicks().catch(()=>[])).find(p=>p.r===q.rid);if(m&&m.c!==q.cid){f5S(q.x).f6m=null;return}}const p=document.getElementById('dkPeek');if(p){const b=p.querySelector('[data-act="peek-x"]');if(b)b.click();else p.remove()}
 const s=f5S(q.x);s.f6j=q.rid;s.f6m=null;if(s.d)await Promise.race([f6Mine(q.x,s.d,true),new Promise(r=>setTimeout(r,2500))]);S8.open['fav'+f5Id(q.x)]='with';F5.pos[f5Id(q.x)]='with';
 if(DT.on){DT.a=null;DT.fav=true;rtHide();F5.home=F5.cur=q.x;F5.back=null;dtPaint();if(!s.d)await f5Load(q.x)}else{F5.cur=F5.home=q.x;F5.back=null;f5Show('cast')}
 await f6Mine(q.x,s.d);if(DT.on)dtPaint();else f5Paint('with');try{track('fav6_back',{m:{k:q.x.k}})}catch(e){}}
if(F6_ON){
 setInterval(()=>{const q=F6.ret;if(!q||document.hidden)return;if(Date.now()-q.at>20*6e4){F6.ret=null;return}
  let r=null;for(const t of DECK||[])for(const y of t.roles||[])if(+y.id===q.rid)r=y;if(!r)return;
  if(!rolePicked(r)){q.done=0;/* 다른 배역으로 넘어갔거나 다른 화면으로 갔으면 돌아오지 않음 */if(Date.now()-q.at>4000){const c=curRole();if(curView()!=='deck'||DT.fav||c&&+c.id!==q.rid)F6.ret=null}return}
  if(!q.done){q.done=Date.now();return}const say=document.getElementById('dtSay');if(say&&(say===document.activeElement||say.value)){q.done=Date.now();return}
  if(curView()!=='deck'||DT.fav){F6.ret=null;return}if(Date.now()-q.done>2600)f6Back()},300)}
