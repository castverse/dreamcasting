#!/usr/bin/env node
/* 첫 화면에 안 쓰는 함수의 속을 둘째 파일로 빼기(docs/rules/2027-01-02-split-load.md). tools/build.py가 부름.
   node tools/split.js app.js out_main.js out_rest.js   : tools/cold.txt에 적힌 함수만 뺌
   node tools/split.js --profile app.js cov1.json ...   : 실행 기록으로 tools/cold.txt를 다시 씀(tools/split_profile.js가 부름)
   함수 이름과 자리는 첫 파일에 그대로 남고, 속만 둘째 파일에서 꺼내 같은 자리의 변수로 실행함. 목록이 낡아도 동작은 같고 받는 때만 달라짐 */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),M=process.env.DC_NM?process.env.DC_NM+'/':'';
const acorn=require(M+'acorn'),es=require(M+'eslint-scope');
const LIST=path.join(__dirname,'cold.txt'),MIN=120,
/* 늘 첫 파일에 두는 함수: 시작할 때 저장값이나 주소에 따라 바로 불리는 것, 누른 순간 공유 창으로 이어지는 것 */
KEEP=new Set('nmApply gatePass gateBack gateBackNeed rtShow loadYearIndex loadMatrix exmOpen flPaint shfFit csClick csAsk dtAskFriend qzShare shOpen igSend openWeekStory'.split(' ')),MK='/*\u00a7';
const isF=n=>n.type==='FunctionDeclaration'||n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression';
function scan(src){
 const ast=acorn.parse(src,{ecmaVersion:2022,sourceType:'script',ranges:true});
 const blk=ast.body.filter(x=>x.type==='BlockStatement');if(blk.length!==1)throw Error('바깥 블록을 찾지 못함');
 const sm=es.analyze(ast,{ecmaVersion:2022,sourceType:'script'}),top=new Set([null,sm.globalScope,sm.acquire(blk[0])]);
 const out=[],cnt={};
 const own=n=>{/* this, arguments, super, new.target을 바깥에서 받는지 */let bad=false;(function w(x,arrow){if(bad||!x||typeof x.type!=='string')return;
   if(x.type==='ThisExpression'||x.type==='Super'||x.type==='MetaProperty'||x.type==='Identifier'&&x.name==='arguments'){bad=true;return}
   for(const k in x){const v=x[k];for(const y of Array.isArray(v)?v:[v])if(y&&typeof y.type==='string'&&!(isF(y)&&y.type!=='ArrowFunctionExpression'))w(y)}})(n);return bad};
 const name=(n,p)=>n.id?n.id.name:p&&p.type==='AssignmentExpression'&&p.right===n?src.slice(p.left.start,p.left.end):p&&p.type==='VariableDeclarator'&&p.id.type==='Identifier'?p.id.name:p&&p.type==='Property'&&p.key.type==='Identifier'?'.'+p.key.name:'~'+crypto.createHash('sha1').update(src.slice(n.start,n.end)).digest('hex').slice(0,8);
 (function w(n,p){if(isF(n)){
   const meth=p&&(p.type==='MethodDefinition'||p.type==='PropertyDefinition'||p.type==='Property'&&(p.method||p.kind!=='init'));
   let nm=name(n,p).replace(/\s+/g,'');if(nm.length>60)nm='~'+crypto.createHash('sha1').update(nm).digest('hex').slice(0,8);const k=nm+'#'+(cnt[nm]=(cnt[nm]||0)+1);
   if(!meth&&!n.generator&&n.end-n.start>=MIN&&!/\*\/|\u00a7/.test(k)){
    const s=sm.acquire(n,true)||sm.acquire(n);let f=sm.acquire(n);/* 이름 있는 함수식은 이름 칸이 따로 */
    const thr=f.through.concat(s!==f?s.through:[]);
    const ok=thr.every(r=>!r.resolved||top.has(r.resolved.scope))&&!/\beval\b|navigator\.(share|clipboard)|window\.open|showPicker/.test(src.slice(n.start,n.end))/* 누른 순간에만 되는 공유, 복사, 새 창은 첫 파일에 */&&!(n.type==='ArrowFunctionExpression'&&own(n));
    if(ok)out.push({k,n})}}
  for(const q in n){if(q==='range')continue;const v=n[q];for(const y of Array.isArray(v)?v:[v])if(y&&typeof y.type==='string')w(y,n)}})(ast,null);
 return {out,blk:blk[0]}}
const A=process.argv.slice(2);
if(A[0]==='--profile'){const src=fs.readFileSync(A[1],'utf8'),{out}=scan(src),U=new Uint8Array(src.length);
 for(const f of A.slice(2)){const d=JSON.parse(fs.readFileSync(f));if(d.src.some(n=>n!==src.length))throw Error(f+': 다른 빌드의 기록');
  for(const one of d.js){const a=new Uint8Array(src.length),R=[];for(const x of one)for(const r of x.ranges)R.push(r);R.sort((x,y)=>x.startOffset-y.startOffset||y.endOffset-x.endOffset);
  for(const r of R)a.fill(r.count?1:0,r.startOffset,r.endOffset);for(let i=0;i<a.length;i++)if(a[i])U[i]=1}}
 const cold=out.filter(({n})=>{for(let i=n.start+1;i<n.end;i++)if(U[i])return false;return true}).map(x=>x.k);
 fs.writeFileSync(LIST,'첫 화면과 첫 방문에서 실행되지 않은 함수(자동으로 만듦: node tools/split_profile.js). 줄이 합쳐지지 않으면 어느 쪽을 골라도 됨\n'+cold.sort().join('\n')+'\n');console.log('함수',out.length,'나중에 받을 함수',cold.length);process.exit(0)}
const [fin,fm,fr]=A,src=fs.readFileSync(fin,'utf8');
if(src.includes('\u00a7')||/\$cv[A-Z]/.test(src))throw Error('가름 표시나 $cv 이름이 이미 쓰임');
const want=new Set(fs.readFileSync(LIST,'utf8').split('\n').slice(1).filter(Boolean)),{out,blk}=scan(src);
let m='',r='',at=0,N=0;for(const {k,n} of out){if(!want.has(k)||KEEP.has(k.split('#')[0])||/^(fl|exm)[A-Z]/.test(k)||n.start<at)continue;/* 이미 뺀 함수 안쪽은 건너뜀 */
 const K=JSON.stringify(k),L=(n.async?'$cvA(':'$cvL(')+K+',',t=src.slice(n.start,n.end);
 m+=src.slice(at,n.start)+(n.type==='FunctionDeclaration'?`function ${n.id.name}(){return ${L}this,arguments)}`:n.type==='FunctionExpression'?`function(){return ${L}this,arguments)}`:`(...a)=>${L}void 0,a)`);
 at=n.end;r+=MK+k+'*/('+(n.type==='FunctionDeclaration'?t.replace(/^(async\s+)?function\s+[^\s(]+/,'$1function'):t)+');\n';N++}
m+=src.slice(at);
const RT=fs.readFileSync(path.join(__dirname,'split_runtime.js'),'utf8').replace(/^\/\*.*\*\/\n/,'').replace(/\n/g,';').replace(/;+/g,';');
if(src.slice(0,blk.start).trim())throw Error('블록 앞에 코드가 있음');
m=m.replace('{',()=>'{'+RT);fs.writeFileSync(fm,m);fs.writeFileSync(fr,r);console.log('나눔',N,'첫 파일',m.length,'둘째 파일',r.length);
