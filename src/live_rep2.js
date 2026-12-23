/* @load 20261223-1930 내 캐스팅 리포트 A안 "얼굴 무대"(12/23 David, 시안 45번)
   스크롤 없는 한 화면. 질문 다섯 개(최애, 짝, 원작, 장르, 세대)를 바꾸면 내가 고른 얼굴들이 자리를 옮겨 답이 됨. 얼굴을 훑으면 커지고 아래에 이름과 배역
   문장과 숫자는 모두 내 표(my_cast_graph)에서 계산. 다시 열린 투표에서 같은 배역을 또 고른 것은 하나로 셈
   예전 카드 16장(live_insight.js #insight)은 부르지 않음. 소식은 내 최애 칸 카드(#r2News)로. 규칙: docs/rules/2026-12-23-cast-report.md. 되돌리기 REP2_ON=false */
const REP2_ON=true;
const R2={V:null,k:'top',sub:0,st:null,res:null};
const r2By=(a,f)=>{const m=new Map;a.forEach(x=>{const k=f(x);m.has(k)?m.get(k).push(x):m.set(k,[x])});return [...m]};
const r2Desc=g=>g.sort((a,b)=>b[1].length-a[1].length),r2Pct=(a,b)=>b?Math.round(a/b*100):0;
const r2Nm=n=>esc(dnS(n)),r2Lead=v=>/lead$/.test(v.s);
const r2Big=(n,u)=>`${n}<small>${u}</small>`;
/* TMDB 장르 이름은 영화와 드라마가 달라 한 이름으로 모음 */
const R2_G={'SF':'SF, 판타지','판타지':'SF, 판타지','Sci-Fi & Fantasy':'SF, 판타지','공포':'미스터리, 공포','미스터리':'미스터리, 공포','스릴러':'범죄, 스릴러','범죄':'범죄, 스릴러','액션':'액션, 모험','모험':'액션, 모험','Action & Adventure':'액션, 모험','역사':'드라마, 로맨스','드라마':'드라마, 로맨스','로맨스':'드라마, 로맨스','Soap':'드라마, 로맨스','전쟁':'전쟁, 정치','War & Politics':'전쟁, 정치'};
function r2Genre(r){const g=r.g||'';if(!g)return r.cat==='ip2live'?'만화, 게임':r.cat==='wn'?'소설':'그 밖';return R2_G[g]||g}
function r2Rows(rows){const seen=new Set,out=[];
 for(let i=rows.length-1;i>=0;i--){const r=rows[i],run=String(r.tid).replace(/:\d+$/,''),k=run+'|'+r.ch+'|'+r.pick;if(!r.pick||seen.has(k))continue;seen.add(k);
  out.push({i:out.length,rd:r.tid,n:r.pick,o:r.orig||'',t:r.title||'',c:chS(r.ch),s:r.slot||'',y:+r.by||0,g:r2Genre(r)})}
 return out}
/* ---------- 배치: 모두 칸 폭 W, 높이 H 안에 ---------- */
const R2G=4;
/* 최애: 넓이가 배역 수 */
function r2Pack(V,W,H){const gr=r2Desc(r2By(V,v=>v.n)),mx=gr[0][1].length;let best=null;
 for(const B of mx===1?[2]:[6,5,4])for(let C=mx===1?2:mx===2?4:8;C<=48;C++){if(mx===1&&C%2)continue;const sz=n=>mx===1?2:n>=3?B:n===2?2:1;
  const u=(W-R2G*(C-1))/C,h=u*4/3+R2G/3/* 여러 칸짜리 얼굴도 3:4로 맞게 줄 간격을 더함 */,occ=[],out=[];let rows=0,cols=0;
  for(const [,vs] of gr){const s=sz(vs.length);let done=0;
   for(let r=0;!done;r++)for(let c=0;c+s<=C&&!done;c++){let ok=1;
    for(let a=r;a<r+s&&ok;a++)for(let b=c;b<c+s;b++)if((occ[a]||[])[b]){ok=0;break}
    if(ok){for(let a=r;a<r+s;a++){occ[a]=occ[a]||[];for(let b=c;b<c+s;b++)occ[a][b]=1}
     vs.forEach((v,j)=>out.push({v,x:c*(u+R2G),y:r*(h+R2G),w:u*s+R2G*(s-1),hide:j>0,z:s}));rows=Math.max(rows,r+s);cols=Math.max(cols,c+s);done=1}}}
  const TH=rows*(h+R2G)-R2G,sc=TH-3*C;if(TH<=H||C===48){const fit=TH<=H;/* 들어가는 배치를 먼저 */if(!best||fit&&!best.fit||fit===best.fit&&(fit?sc>best.sc:TH<best.TH))best={sc,out,TH,fit,TW:cols*(u+R2G)-R2G};break}}
 const dy=Math.max(0,(H-best.TH)/2),dx=(W-best.TW)/2;best.out.forEach(p=>{p.y+=dy;p.x+=dx});return{pos:best.out,lab:[]}}
/* 묶음: 넓이가 비율. k는 한 묶음에 나란히 놓는 얼굴 수(커플은 2) */
function r2Tiles(groups,W,H,k=1,mn=12){const gs=groups.filter(g=>g.it.length);let best=null;
 for(const per of [1,2,3]){const c=gs.slice(),rows=[];while(c.length)rows.push(c.splice(0,per===2&&c.length===3?3:per));
 for(let w=best?best.w+.5:mn;w<=150;w+=.5){const cw=w*k+k-1,ch=w*4/3,out=[],lab=[];let y=0,ok=1;
  for(const r of rows){let n=r.map(g=>Math.max(1,Math.ceil(((g.nm.length+String(g.v).length*.7)*13+6)/(cw+R2G))));
   const free=W-14*(r.length-1),cap=Math.floor((free+R2G*r.length)/(cw+R2G));let used=n.reduce((a,b)=>a+b,0);if(used>cap){ok=0;break}
   for(;;){let j=-1,m=1;r.forEach((g,i)=>{const q=Math.ceil(g.it.length/n[i])+g.it.length/n[i]/99;if(q>m&&n[i]<g.it.length){m=q;j=i}});if(used>=cap||j<0)break;n[j]++;used++}
   const R=Math.max(...r.map((g,i)=>Math.ceil(g.it.length/n[i]))),gx=used>r.length?Math.min(R2G+7,(free-used*cw)/(used-r.length)):R2G;let x=0;
   r.forEach((g,i)=>{lab.push({x,y,g});g.it.forEach((it,j)=>[].concat(it).forEach((v,q)=>out.push({v,x:x+(j%n[i])*(cw+gx)+q*(w+1),y:y+22+(j/n[i]|0)*(ch+R2G),w,z:1})));x+=n[i]*(cw+gx)-gx+14});
   y+=22+R*(ch+R2G)+8}
  y-=8+R2G;if(ok&&y<=H)best={w,pos:out,lab,y,n:rows.length}}}
 if(!best)return mn>4?r2Tiles(groups,W,H,k,mn-4):{pos:[],lab:[]};
 const ys=[...new Set(best.lab.map(l=>l.y))],ex=Math.min(26,(H-best.y)/best.n),sh=q=>ys.filter(z=>z<=q+.1).length-1;
 best.pos.forEach(p=>p.y+=sh(p.y)*ex);best.lab.forEach(l=>l.y+=sh(l.y)*ex);return best}
/* 줄: 왼쪽에 이름, 오른쪽에 얼굴 */
function r2Bands(groups,W,H,k=1){const L=80,MN=36,mx=Math.max(2,Math.min(7,Math.floor((H+6)/(MN+6))));
 if(groups.length>mx&&groups[0].u){/* 낮은 화면: 작은 묶음을 '그 밖'으로 모아 줄 수를 맞춤 */const ot=groups.filter(g=>g.nm==='그 밖'),a=[...groups.filter(g=>g.nm!=='그 밖'),...ot],it=a.splice(mx-1).flatMap(g=>g.it);groups=[...a,{nm:'그 밖',it,v:groups[0].u(it)}]}
 for(let c=k>1?2:4;c<48;c++){const cw=Math.min(84*k+k-1,(W-L-R2G*(c-1))/c),w=(cw-k+1)/k,h=w*4/3,R=groups.map(g=>Math.ceil(g.it.length/c)),HT=R.map(n=>Math.max(MN,n*(h+R2G)-R2G)),gap=6;
  const T=HT.reduce((a,b)=>a+b,0)+gap*(groups.length-1);
  if(T<=H||c===47){const ex=Math.max(0,Math.min(34,(H-T)/Math.max(1,groups.length-1)));let y=0;const pos=[],lab=[];
   groups.forEach((g,i)=>{const one=R[i]===1,o=one?(HT[i]-h)/2:0;lab.push({y:y+(one?(HT[i]-36)/2:0),g,v:1});g.it.forEach((it,j)=>[].concat(it).forEach((v,q)=>pos.push({v,x:L+(j%c)*(cw+R2G)+q*(w+1),y:y+o+(j/c|0)*(h+R2G),w,z:1})));y+=HT[i]+gap+ex});return{pos,lab,w}}}}
/* 원작: 사진이 있는 배역만, 주연 먼저, 같은 원작 배우는 한 번 */
function r2Cells(V,W,H){const seen={},a=V.filter(v=>v.o&&v.o!==v.n&&r2Ph(v.o,'w185')&&r2Ph(v.n,'w185')).sort((p,q)=>(r2Lead(p)?0:1)-(r2Lead(q)?0:1)).filter(v=>(seen[v.o]=(seen[v.o]||0)+1)<2);
 if(!a.length)return{pos:[],lab:[]};let best=null;
 for(let c=1;c<9;c++){const w=Math.min(170,(W-6*(c-1))/c,H*.75),h=w*4/3,r=Math.max(1,Math.floor((H+6)/(h+6)));let n=Math.min(a.length,r*c);if(a.length>=6&&n%c)n-=n%c;
  if(n>=Math.min(14,a.length*.7)&&(!best||n*w*w>best.s))best={s:n*w*w,c,w,h,n}}
 if(!best)best={c:6,w:(W-30)/6,h:(W-30)/6*4/3,n:Math.min(a.length,6*Math.max(1,Math.floor((H+6)/((W-30)/6*4/3+6))))};
 const {c,w,h,n}=best,rr=Math.ceil(n/c),gy=rr>1?Math.min(16,(H-rr*h)/(rr-1)):0,x0=(W-c*(w+6)+6)/2,y0=Math.max(0,(H-rr*h-gy*(rr-1))/2);
 return{pos:a.slice(0,n).map((v,i)=>({v,x:x0+(i%c)*(w+6),y:y0+(i/c|0)*(h+gy),w,z:1})),lab:[],orig:1}}
/* ---------- 다섯 질문 ---------- */
const r2Pairs=(V,a,b,f)=>r2By(V,v=>v.rd)/* 같은 회차에서 함께 고른 두 사람만 */.map(([,x])=>{const m=x.find(v=>v.s===a),w=x.find(v=>v.s===b);return m&&w&&m!==w&&(!f||f(m,w))?[m,w]:null}).filter(Boolean);
const r2None=(h,s)=>({L:{pos:[],lab:[]},h,n:'',s:s||''});
const R2_L={
 top:{nm:'최애',f(V,W,H){const g=r2Desc(r2By(V,v=>v.n)),m=g[0][1].length,t=g.filter(x=>x[1].length===m),tw=g.filter(x=>x[1].length>1);
  if(m<2)return{L:r2Pack(V,W,H),h:'같은 배우를 두 번 부른 적이 없어요',n:r2Big(g.length,'명'),s:`배역 ${V.length}개를 모두 다른 배우에게`};
  return{L:r2Pack(V,W,H),h:t.slice(0,2).map(x=>r2Nm(x[0])).join(', ')+(t.length>2?` 외 ${t.length-2}명`:'')+'에게 가장 많은 배역을 맡겼어요',n:r2Big(tw.length,'명'),s:`두 배역 이상 맡긴 배우<br>모두 ${g.length}명을 불렀어요`}}},
 duo:{nm:'짝',sub:['커플','라이벌','주연과 서브'],f(V,W,H,k){
  if(k===1){const p=[...r2Pairs(V,'male_lead','male_sub'),...r2Pairs(V,'female_lead','female_sub')];if(!p.length)return r2None('아직 라이벌 구도가 없어요','한 작품에서 주연과 서브를 함께 고르면 생겨요');
   const g=r2Desc(r2By(p,x=>x[0].g)),t=g.filter(x=>x[1].length===g[0][1].length);
   return{L:r2Bands(g.map(x=>({nm:x[0],it:x[1],v:x[1].length+'쌍',u:it=>it.length+'쌍'})),W,H,2),h:g[0][1].length>1&&t.length<3?`라이벌은 ${t.map(x=>x[0].split(',')[0]).join(', ')}에서 가장 많이 붙였어요`:'여러 장르에서 라이벌을 붙였어요',n:r2Big(p.length,'쌍'),s:'한 작품에서 함께 고른<br>같은 성별의 주연과 서브'}}
  if(k===2){const b=V.filter(v=>!r2Lead(v)),a=V.filter(r2Lead),s=r2Pct(b.length,V.length);
   return{L:r2Tiles([{nm:'주연',it:a,v:100-s+'%'},{nm:'서브',it:b,v:s+'%'}],W,H),h:s>=45?'서브에게도 주연만큼 마음을 써요':s>=25?'주연을 고르고 서브도 챙겨요':'주연 자리에 진심이에요',n:r2Big(s,'%'),s:'고른 배역 가운데 서브의 몫'}}
  const c=r2Pairs(V,'male_lead','female_lead',(m,w)=>m.y&&w.y).map(p=>({p,d:p[1].y-p[0].y}));if(!c.length)return r2None('아직 맺어 준 커플이 없어요','한 작품에서 두 주인공을 함께 고르면 생겨요');
  const g=[['또래',d=>Math.abs(d)<=2],['남자가 연상',d=>d>2],['여자가 연상',d=>d<-2]].map(([nm,t])=>({nm,it:c.filter(x=>t(x.d)).map(x=>x.p)})).filter(x=>x.it.length).sort((a,b)=>b.it.length-a.it.length);g.forEach(x=>x.v=x.it.length+'쌍');
  const clear=c.length>4&&(!g[1]||g[0].it.length>g[1].it.length),far=Math.max(...c.map(x=>Math.abs(x.d)));
  const A=r2Tiles(g,W,H,2),B=r2Bands(g,W,H,2);return{L:B.w>(A.w||0)?B:A,h:clear?`${g[0].nm==='또래'?'또래':g[0].nm+'인'} 커플이 가장 많아요`:`주인공 커플 ${c.length}쌍을 맺어 줬어요`,n:r2Big(c.length,'쌍'),s:clear?`내가 맺어 준 주인공 커플<br>${jj(g[0].nm,'이','가')} ${r2Pct(g[0].it.length,c.length)}%`:far?`가장 큰 나이 차이는 ${far}살`:'모두 동갑이에요'}}},
 org:{nm:'원작',f(V,W,H){const o=V.filter(v=>v.o),s=o.filter(v=>v.o===v.n).length,p=r2Pct(o.length-s,o.length);if(!o.length)return r2None('원작 배우와 견줄 배역이 아직 없어요');
  const L=r2Cells(V,W,H);return{L,h:!s?'원작 배우를 그대로 둔 적이 없어요':s===o.length?'원작 배우를 모두 지켰어요':p>=50?`원작 배우는 ${100-p}%만 남겼어요`:`원작 배우를 ${100-p}% 지켰어요`,n:r2Big(p,'%'),s:'새 얼굴로 바꾼 비율'+(L.pos.length?'<br>흑백은 원작, 컬러는 내 캐스팅':'')}}},
 gen:{nm:'장르',f(V,W,H){const g=r2Desc(r2By(V,v=>v.g)),a=g[0],b=g[1],p=x=>r2Pct(x[1].length,V.length),tie=b&&b[1].length===a[1].length;
  return{L:r2Bands(g.map(x=>({nm:x[0],it:x[1],v:p(x)+'%',u:it=>r2Pct(it.length,V.length)+'%'})),W,H),h:!b?`모두 ${esc(a[0])} 작품이에요`:tie?`${jj(esc(a[0].split(',')[0]),'과','와')} ${esc(b[0].split(',')[0])}, 둘 다 놓지 못해요`:p(a)<30?`${jj(esc(a[0]),'이','가')} 맨 앞, 그래도 골고루 골라요`:`${esc(a[0])}에 유난히 끌려요`,n:r2Big(p(a),'%'),s:`${esc(a[0])} 작품의 배역${b?`<br>그다음은 ${esc(b[0])} ${p(b)}%`:''}`}}},
 age:{nm:'세대',f(V,W,H){const seen={},U=V.filter(v=>v.y&&!seen[v.n]&&(seen[v.n]=1));if(!U.length)return r2None('아직 나이를 아는 배우가 없어요');
  const g=r2By(U,v=>v.y<1970?1960:(v.y/10|0)*10).sort((a,b)=>a[0]-b[0]).map(([d,it])=>({nm:d===1960?'60년대 이전':d>=2000?d+'년대':String(d).slice(2)+'년대',d,it,v:it.length+'명'}));
  const m=g.slice().sort((a,b)=>b.it.length-a.it.length)[0],t=g.filter(x=>x.it.length===m.it.length),p=r2Pct(m.it.length,U.length),dn=x=>x.d===1960?'1960년대 이전 출생':x.d+'년대생',ys=U.map(v=>v.y),lo=Math.min(...ys),hi=Math.max(...ys);
  return{L:r2Bands(g,W,H),h:t.length>2?'여러 세대를 고르게 불러요':t.length>1?`${t.map(dn).join(', ')}을 가장 자주 불러요`:p>55?`주로 ${dn(m)}을 불러요`:p>=45?`절반이 ${dn(m)}이에요`:`${dn(m)}을 가장 자주 불러요`,n:r2Big(hi-lo,'살'),s:`막내와 최고참의 나이 차이<br>${lo}년생부터 ${hi}년생까지`}}}
};
/* ---------- 사진: 작은 것 위에 큰 것을 겹쳐 받아 바뀔 때 비지 않게. 얼굴 위치(img_face)로 세로 자리를 맞춤 ---------- */
const r2Ph=(n,s)=>ckPhoto(n,s)||'';
function r2Pos(n){const f=PF.f[pfPath(r2Ph(n,'w185'))];if(!f||!f[0])return '50% 20%';const a=f[0]/f[1]/.75,c=(z,v)=>v>=.999?50:Math.max(0,Math.min(1,(z-v/2)/(1-v)))*100;
 return a<1?`50% ${c(f[3]+f[5]*.45,a).toFixed(1)}%`:`${c(f[2]+f[4]/2,1/a).toFixed(1)}% 50%`}
function r2Skin(el,n,w){const u=r2Ph(n,'w185'),z=w>125?'w500':w>62?'w342':'',b=z&&u?r2Ph(n,z):'',s=u?(b&&b!==u?`url("${b}"),`:'')+`url("${u}")`:'';
 if(el._u===s)return;el._u=s;el.style.backgroundImage=s||'none';el.style.backgroundPosition=u?r2Pos(n):'';if(!u&&!el.firstChild)el.innerHTML=`<em>${r2Nm(n)}</em>`;else if(u&&el.firstChild)el.textContent=''}
async function r2Photos(names){const L=[...new Set(names)].filter(Boolean),jobs=[];for(let i=0;i<L.length;i+=38)jobs.push(loadNames(L.slice(i,i+38)));await Promise.all(jobs);
 const ps=[...new Set(L.map(n=>pfPath(r2Ph(n,'w185'))).filter(p=>p&&!(p in PF.f)))];for(let i=0;i<ps.length;i+=110)try{const q=ps.slice(i,i+110),r=await rpc('face_get',{paths:q})||{};q.forEach(x=>PF.f[x]=r[x]||0)}catch(e){}}
/* ---------- 무대 ---------- */
class R2Stage{
 constructor(el,V,onHot){this.el=el;this.onHot=onHot;this.V=V;this.rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  el.innerHTML=V.map(()=>'<div class="r2-f"></div>').join('')+'<div class="r2-og"></div><div class="r2-lbs"></div>';
  this.nd=new Map(V.map((v,j)=>[v.i,el.children[j]]));this.og=el.querySelector('.r2-og');this.lb=el.querySelector('.r2-lbs');
  const mv=e=>{if(e.target.closest&&e.target.closest('.r2-hd'))return;const r=el.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=null,bd=500;
   for(const p of this.P||[]){if(p.hide)continue;const h=p.w*4/3,dx=Math.max(p.x-x,0,x-p.x-p.w),dy=Math.max(p.y-y,0,y-p.y-h),d=dx*dx+dy*dy;if(d<bd){bd=d;b=p}}if(b)this.hot(b)};
  let dn=0;el.onpointerdown=e=>{dn=1;mv(e)};el.onpointermove=e=>{if(dn||e.pointerType==='mouse')mv(e)};el.onpointerup=el.onpointercancel=()=>dn=0}
 put(n,p,w,x,y,r){n.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(w/60).toFixed(4)})`;n.style.borderRadius=(r||Math.min(12,Math.max(3,w*.13)))/(w/60)+'px'}
 cloud(){const W=this.el.clientWidth,H=this.el.clientHeight,n=this.V.length;let c=3;for(;c<40;c++){const w=(W-R2G*(c-1))/c;if(Math.ceil(n/c)*(w*4/3+R2G)-R2G<=H)break}
  const w=(W-R2G*(c-1))/c;this.show({pos:this.V.map((v,i)=>({v,x:(i%c)*(w+R2G),y:(i/c|0)*(w*4/3+R2G),w,z:1})),lab:[]},.55)}
 show(L,op=1){this.hot(null);this.P=L.pos;const on=new Set;
  L.pos.forEach((p,j)=>{const n=this.nd.get(p.v.i);on.add(p.v.i);if(!p.hide)r2Skin(n,p.v.n,p.w);n.style.transitionDelay=this.rm||p.hide?'0s':(j%40)*7+'ms';n.style.opacity=p.hide?0:op;n.style.zIndex=p.z||1;this.put(n,p,p.w,p.x,p.y)});
  this.nd.forEach((n,i)=>{if(!on.has(i)){n.style.opacity=0;n.style.transitionDelay='0s'}});
  this.lb.innerHTML=L.lab.map(l=>l.v?`<div class="r2-lb v" style="top:${l.y}px">${esc(l.g.nm)}<i>${l.g.v}</i></div>`:`<div class="r2-lb" style="left:${l.x}px;top:${l.y}px">${esc(l.g.nm)}<i>${l.g.v}</i></div>`).join('');
  this.orig(L)}
 reskin(){(this.P||[]).forEach(p=>{if(!p.hide){const n=this.nd.get(p.v.i);n._u=null;r2Skin(n,p.v.n,p.w)}})}
 orig(L){cancelAnimationFrame(this.ra);this.isO=!!(L.orig&&L.pos.length);if(!this.isO){this.og.style.opacity=0;if(this.hd)this.hd.remove();this.hd=null;return}
  this.og.innerHTML=L.pos.map(()=>'<div class="r2-f"></div>').join('');L.pos.forEach((p,j)=>{const n=this.og.children[j];r2Skin(n,p.v.o,p.w);this.put(n,p,p.w,p.x,p.y)});this.og.style.opacity=1;
  if(!this.hd){const h=this.hd=document.createElement('div');h.className='r2-hd';h.tabIndex=0;h.setAttribute('role','slider');h.setAttribute('aria-label','원작과 내 캐스팅 비교');h.setAttribute('aria-valuemin',0);h.setAttribute('aria-valuemax',100);this.el.append(h);let d=0;
   h.onpointerdown=e=>{cancelAnimationFrame(this.ra);d=this.dg=1;h.setPointerCapture(e.pointerId);this.hot(null);e.stopPropagation()};
   h.onpointermove=e=>{if(d){e.stopPropagation();this.wipe((e.clientX-this.el.getBoundingClientRect().left)/this.el.clientWidth)}};h.onpointerup=h.onpointercancel=()=>d=0;
   h.onkeydown=e=>{const k={ArrowLeft:-.08,ArrowRight:.08}[e.key];if(k){this.wipe(this.hx+k);e.preventDefault()}}}
  if(this.rm)return this.wipe(.5);const t0=performance.now();this.wipe(1);const st=()=>{const t=Math.max(0,Math.min(1,(performance.now()-t0-900)/1300)),e=1-Math.pow(1-t,3);this.wipe(1-.5*e);if(t<1&&this.el.isConnected)this.ra=requestAnimationFrame(st)};this.ra=requestAnimationFrame(st)}
 wipe(x){this.hx=x=Math.max(0,Math.min(1,x));this.og.style.clipPath=`inset(-4px ${(1-x)*100}% -4px -4px)`;if(this.hd){this.hd.style.left=x*100+'%';this.hd.setAttribute('aria-valuenow',Math.round(x*100))}}
 hot(p){if(this.H===p)return;const o=this.H;if(o){const n=this.nd.get(o.v.i);n.classList.remove('hot');n.style.zIndex=o.z||1;n.style.transitionDelay='0s';this.put(n,o,o.w,o.x,o.y)}
  this.H=p;if(p&&!this.isO){const n=this.nd.get(p.v.i),w=Math.max(p.w*1.12,86),h=w*4/3,W=this.el.clientWidth,H=this.el.clientHeight;r2Skin(n,p.v.n,w);
   n.style.transitionDelay='0s';n.classList.add('hot');n.style.zIndex=9;this.put(n,p,w,Math.max(0,Math.min(W-w,p.x+p.w/2-w/2)),Math.max(0,Math.min(H-h,p.y+p.w*2/3-h/2)),11)}
  this.onHot&&this.onHot(p&&p.v)}
}
/* ---------- 화면 ---------- */
const r2Box=()=>document.querySelector('#dSheet .rp2');
function r2Cap(v){const b=r2Box(),c=b&&b.querySelector('.r2-cp'),r=R2.res;if(!c||!r)return;
 if(!v){c.innerHTML=`${r.n?`<div class="r2-n">${r.n}</div>`:''}<div>${r.s}</div>`;return}
 const a=R2.V.filter(q=>q.n===v.n),two=a.length>1;
 c.innerHTML=`<a class="r2-go" href="#a/${encodeURIComponent(v.n)}"><i class="r2-im"></i><span><b>${r2Nm(v.n)}</b><small>${two?a.slice(0,3).map(q=>esc(q.t+' '+q.c)).join('</small><small>'):esc(v.t+' '+v.c)+(v.o&&v.o!==v.n?`</small><small>원작은 ${r2Nm(v.o)}`:'')}</small></span><u aria-hidden="true">›</u></a>`;
 r2Skin(c.querySelector('.r2-im'),v.n,60)}
function r2Lens(k,sub){const b=r2Box();if(!b||!R2.st)return;R2.st.asked=1;R2.k=k;R2.sub=sub||0;const L=R2_L[k],sw=b.querySelector('.r2-sw');
 sw.hidden=!L.sub;sw.innerHTML=L.sub?L.sub.map((n,i)=>`<button data-act="r2s" data-k="${i}" class="${i===R2.sub?'on':''}" aria-pressed="${i===R2.sub}">${n}</button>`).join(''):'';
 const st=b.querySelector('.r2-st');R2.res=L.f(R2.V,st.clientWidth,st.clientHeight,R2.sub);b.querySelector('.r2-h').innerHTML=R2.res.h;R2.st.show(R2.res.L);r2Cap(null);
 b.querySelectorAll('.r2-ln button').forEach(x=>{const on=x.dataset.k===k;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)})}
async function r2Open(){dSheet('내 캐스팅 리포트','<div class="rp2 no-xl"><p class="r2-w">내가 고른 얼굴을 모으는 중이에요</p></div>');const b=r2Box();try{track('me_report',{m:{v:2}})}catch(e){}
 let rows=null;try{rows=await rpc('my_cast_graph',{})}catch(e){}if(!b.isConnected)return;
 if(!rows){b.innerHTML='<p class="r2-w">리포트를 불러오지 못했어요</p><button class="ds-btn sec" data-act="mtrep">다시 불러오기</button>';return}
 const V=R2.V=r2Rows(rows);
 if(V.length<3){b.innerHTML=`<p class="r2-w">배역 세 개부터 리포트가 그려져요</p><a class="ds-btn" href="#cast">배역 투표하기</a>`;return}
 await Promise.race([r2Photos(V.map(v=>v.n)),new Promise(r=>setTimeout(r,6000))]);if(!b.isConnected)return;
 b.innerHTML=`<h3 class="r2-h" aria-live="polite"></h3><div class="r2-sw ds-seg" hidden></div><div class="r2-st"></div><div class="r2-cp"></div><div class="r2-ln">${Object.entries(R2_L).map(([k,l])=>`<button data-act="r2l" data-k="${k}">${l.nm}</button>`).join('')}</div>`;
 const S=R2.st=new R2Stage(b.querySelector('.r2-st'),V,r2Cap);if(S.rm)r2Lens('top');else{S.cloud();setTimeout(()=>{if(S===R2.st&&S.el.isConnected&&!S.asked)r2Lens('top')},420)}
 r2Photos(V.map(v=>v.o)).then(()=>{if(S!==R2.st||!S.el.isConnected)return;S.reskin();if(R2.k==='org'){const x=S.dg&&S.hx;r2Lens('org');if(x!==undefined&&x!==false){cancelAnimationFrame(S.ra);S.wipe(x)}}})}
if(REP2_ON){
 {const f=loadInsights;loadInsights=function(){return ME3_ON?Promise.resolve():f.apply(this,arguments)}}
 addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-act="mtrep"],[data-act="r2l"],[data-act="r2s"]');if(!a||(a.dataset.act==='mtrep'&&!ME3_ON))return;e.preventDefault();e.stopPropagation();
  if(a.dataset.act==='mtrep')r2Open();else if(a.dataset.act==='r2l'){r2Lens(a.dataset.k);try{track('me_report_q',{m:{k:a.dataset.k}})}catch(x){}}else r2Lens(R2.k,+a.dataset.k)},true);
 addEventListener('resize',()=>{clearTimeout(R2.rt);R2.rt=setTimeout(()=>{const b=r2Box();if(b&&b.querySelector('.r2-st'))r2Lens(R2.k,R2.sub)},200)});
}
/* ---------- 내 최애 칸: 최애 소식(신작, 행사, 굿즈). 예전 리포트 아래에 있던 소식 카드. 칸을 열 때만 부름 ---------- */
const R2N={k:'',h:''};
async function r2News(){const L=favAll().filter(x=>x.k==='a').map(x=>x.label),names=[...new Set([...L,...(M3.fo||[])])].slice(0,4),k=names.join('|');if(R2N.k===k)return;R2N.k=k;R2N.h='';if(!k)return;
 let F=null;try{const r=await fetch(SB_URL+'/functions/v1/fanfeed',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({names,works:[],region:'KR'})});if(r.ok)F=await r.json()}catch(e){}
 if(R2N.k!==k)return;if(!F){setTimeout(()=>{if(R2N.k===k)R2N.k=''},60000);return}/* 못 받았으면 1분 뒤 다시 */const P=(F&&F.per)||[],all=q=>P.flatMap(p=>(p[q]||[]).map(x=>({...x,who:p.name}))),rec=a=>a.sort((x,y)=>(y.at||'').localeCompare(x.at||''));
 const up=all('up').sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(0,3),ev=rec(all('ev')).slice(0,3),gd=rec(all('gd')).slice(0,2);
 const row=(e,l)=>`<li><a href="${goExt('news','news',e.u)}" target="_blank" rel="noopener"><span><b>${esc(e.t)}</b><small>${l}, ${r2Nm(e.who)}${e.at?', '+fmtDate(e.at):''}</small></span></a></li>`;
 const h=up.map(u=>`<li><button data-act="wk-open" data-m="${esc(u.media)}" data-id="${+u.id}"><span><b>${esc(u.title)}</b><small>신작, ${r2Nm(u.who)}, ${esc(u.date)}</small></span></button></li>`).join('')+ev.map(e=>row(e,'행사')).join('')+gd.map(e=>row(e,'굿즈')).join('');
 R2N.h=h?`<header><h3>최애 소식</h3></header><ul class="r2-nl">${h}</ul>`:''}
if(REP2_ON&&ME3_ON){const s=m3Sec;m3Sec=function(el){return el.id==='r2News'?'fav':s(el)};
 const f=m3Tag;m3Tag=function(pg){if(USER&&PROF&&!m3Guest(pg)&&M3.k==='fav'){r2News();let b=pg.querySelector('#r2News');if(!R2N.h){if(b)b.remove()}else{if(!b){pg.insertAdjacentHTML('beforeend','<section id="r2News" class="me-c"></section>');b=pg.querySelector('#r2News')}if(b._h!==R2N.h){b.innerHTML=R2N.h;b._h=R2N.h}}}
  return f.apply(this,arguments)}}
