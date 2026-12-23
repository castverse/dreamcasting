/* @load 20261222-2310 리포트 점수를 실제 선택으로(12/22 David): 고른 배우를 같은 배역의 다른 후보와 견준 점수.
   예전에는 배역 유형(rtype)도 점수에 넣어, 누구를 골라도 같은 점수가 나왔음("지킨다 99").
   축마다 d = 고른 배우의 연기 결 - 그때 보인 후보들의 평균. 점수 v(-1~1) = d의 합 / 그쪽으로 갈 수 있었던 최대.
   z = d의 합 / 아무나 골랐을 때의 흔들림. z가 작으면(표가 적거나 고르게 고름) 점수도 50 쪽으로 당김. 말은 크기가 아니라 z로 말의 세기를 정함(표가 적거나 고르게 골랐으면 단정하지 않음).
   좋아하는 배역으로 시작한 사람은 그 배역도 직접 고른 것이라 한 번의 선택으로 셈.
   표 기반 리포트(DNA.mode 'votes')만. 규칙은 docs/rules/2026-12-22-report-real-choice.md */
const PREF_MIN=.15;/* 후보끼리 이만큼도 다르지 않은 축은 견주지 않음 */
const PREF_Z=[1.65,2.3];/* 네 축 중 가장 강한 축의 z: 앞보다 작으면 "아직 뚜렷하지 않음", 뒤보다 크면 "확실히" */
/* 표를 낼 때 화면에 있던 후보 id. 화제 판은 이벤트의 shown, 덱은 그 배역 카드의 후보 */
function prefShown(o){try{const s=o&&o.m&&o.m.shown;if(Array.isArray(s)){const a=s.filter(x=>/^c\d+$/.test(x)).map(x=>+x.slice(1));if(a.length>1)return a}
  for(const t of(typeof DECK!=='undefined'&&DECK)||[]){const r=(t&&t.roles||[]).find(x=>+x.id===+o.r);if(r)return ((typeof hcCands==='function'&&hcCands(r))||r.cands||[]).map(c=>+c.id).filter(Boolean)}}catch(e){}return null}
function prefSet(r,L){const x=L.find(y=>+y.r===+r.rid),s=x&&Array.isArray(x.s)?new Set(x.s.map(Number)):null;if(!s)return r.cands;const a=r.cands.filter(c=>s.has(+c.id)||c.name===r.pick);return a.length>1?a:r.cands}
/* P: [{x 고른 값, a 그때 보인 값들}] → {v, z, n, d} */
function prefAxis(P){let s=0,up=0,dn=0,va=0;const d=[];P.forEach(({x,a})=>{const mx=Math.max(...a),mn=Math.min(...a);if(x==null||a.length<2||mx-mn<PREF_MIN){d.push(null);return}
  const m=a.reduce((p,q)=>p+q,0)/a.length,e=x-m;s+=e;up+=mx-m;dn+=m-mn;va+=a.reduce((p,q)=>p+(q-m)*(q-m),0)/a.length;d.push(e>=0?e/(mx-m):e/(m-mn))});
 const n=d.filter(e=>e!=null).length,z=va?s/Math.sqrt(va):0,v=s>=0?(up?s/up:0):s/dn;return {v:v*Math.min(1,Math.abs(z)/PREF_Z[1])*Math.min(1,n/3)/* 견준 선택이 세 번 안 되면 더 당김 */,z,n,d}}
/* 직접 고른 배역(좋아하는 배역으로 시작): 그 배역의 유형을 배우 한 번 고른 것과 같은 무게로 */
function prefRole(){try{const o=typeof fstSaved==='function'?fstSaved():null;return o&&o.k==='r'&&/^[WC][LD][MP][GA]$/.test(o.key||'')?o:null}catch(e){return null}}
function prefCalc(){const d=DNA.d,L=typeof dn9Log==='function'?dn9Log():[],role=prefRole(),num=x=>x==null||x===''||isNaN(+x)?null:+x;
 const rows=(d.roles||[]).map((r,i)=>{const n=DNA.pick['r'+i],C=prefSet({...r,pick:n},L);return {r,n,C,c:C.find(x=>x.name===n)}}).filter(x=>x.c);
 const ax=[0,1,2,3].map(i=>{const P=rows.map(({c,C})=>({x:c.ft?num(c.ft[i]):null,a:C.filter(x=>x.ft&&x.ft[i]!=null).map(x=>+x.ft[i])}));if(role)P.push({x:'WLMG'.includes(role.key[i])?.5:-.5,a:[.5,-.5]});return prefAxis(P)});
 const gp=c=>c.gap==='가까움'?1:c.gap==='보통'?0:c.gap?-1:null;
 const og=prefAxis(rows.map(({c,C})=>({x:gp(c),a:C.map(gp).filter(x=>x!=null)})));
 /* 인지도는 값 차이가 너무 커서 그때 보인 후보 안의 순서로 */
 const st=prefAxis(rows.map(({c,C})=>{const a=C.map(x=>+x.pop||0),rk=p=>a.length<2?0:(a.filter(q=>q<p).length+(a.filter(q=>q===p).length-1)/2)/(a.length-1)*2-1;return {x:rk(+c.pop||0),a:a.map(rk)}}));
 const lab=({r,n})=>`${typeof chS==='function'?chS(r.ch):r.ch} 역의 ${n}`;
 const ev={orig:[],star:[],axis:ax.map(a=>rows.map((x,k)=>a.d[k]==null?null:{v:a.d[k],label:lab(x),nm:x.n}).filter(Boolean))};
 const F=rows.filter(x=>x.c.ft).map(x=>x.c.ft),v=ax.map(a=>a.v);
 return {code:['WC','LD','MP','GA'].map((p,i)=>v[i]>=0?p[0]:p[1]).join(''),v,z:ax.map(a=>a.z),an:ax.map((a,i)=>ev.axis[i].length),ev,orig:og.v,on:og.n,star:st.v,sn:st.n,team:[],tcost:0,
  rel:1,role,seen:rows.reduce((a,x)=>a+x.C.length,0),pf:F.length?[0,1,2,3].map(i=>F.reduce((a,f)=>a+(+f[i]||0),0)/F.length):null}}
/* 가장 강한 축의 말의 세기: 0 아직 뚜렷하지 않음, 1 많이, 2 확실히 */
function prefSure(R,i){const z=Math.abs(R.z[i]);return R.an[i]<3||z<PREF_Z[0]?0:z<PREF_Z[1]?1:2}
function prefSay(R,bi,name){const E=R.ev.axis[bi],p=R.v[bi]>=0,k=E.filter(x=>p?x.v>.02:x.v<-.02).length;
 if(!E.length||!k)return '아직 한쪽으로<br>기울지 않았어요';
 return `배우를 고른 ${E.length}번 중 ${k}번,<br>다른 후보보다 ${name} 쪽이었어요`}
function prefWit(R,bi,k){const t=DNA_WIT[k],s=prefSure(R,bi);if(!t)return '';
 if(!s)return ''/* 같은 말은 1장(live_rep5.js r5Cover)에만 */;
 return `${t}에 어울리는 배우에게 ${s>1?'확실히':'많이'} 끌리는 편이에요`}
