#!/usr/bin/env node
/* 쓰지 않는 옛 화면 코드 찾기(docs/rules/2026-12-31-code-review.md). 고치지 않고 목록만 보여 줌.
   쓰는 법: npm i --prefix /tmp/ac acorn eslint-scope 뒤 저장소 맨 위에서 node tools/dead_code.js. 기본은 스위치와 상관없이 늘 안 쓰는 것만. --switch는 켜 둔 스위치(X_ON=true)가 갈아 끼운 옛 본문까지(되돌리기 스위치가 깨지므로 배포 14일 뒤에만), --off는 꺼 둔 스위치(X_ON=false) 안쪽까지 셈(보관 대상이라 지우지 말 것).
   A 갈아 끼운 함수: 뒤 파일이 늘 새 본문으로 바꾸고 그 사이에 옛 본문을 붙잡아 두거나 부르는 곳이 없는 것
   B 닿지 않는 함수: 살아 있는 코드 어디에서도 부르지 않는 것
   문자열에 이름이 나오면 (str)로 표시하니 직접 볼 것 */
const M=process.env.DC_NM||'/tmp/ac/node_modules/',fs=require('fs'),acorn=require(M+'acorn'),es=require(M+'eslint-scope');
const OFF=process.argv.includes('--off'),SW=process.argv.includes('--switch');
/* 번들 순서는 tools/build.py와 같음: js= 줄의 목록, 그다음 @load 표시 순서 */
const B=fs.readFileSync('tools/build.py','utf8').split('\n').filter(l=>/^(css|js)=/.test(l)),rd=f=>fs.readFileSync('src/'+f,'utf8');
const all=(B.join('\n').match(/live_\w+\.(js|css)/g)||[]),lst=(B.filter(l=>l.startsWith('js=')).join('').match(/live_\w+\.js/g)||[]);
const auto=fs.readdirSync('src').filter(f=>/^live_\w+\.js$/.test(f)&&!all.includes(f)).map(f=>[(rd(f).match(/^\s*\/\*\s*@load\s+(off|\d{8}-\d{4})/)||[])[1],f]).filter(x=>x[0]&&x[0]!=='off').sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]<b[1]?-1:1).map(x=>x[1]);
const body=rd('live_body.html'),a0=body.lastIndexOf('<script>\n{')+8,k0=body.lastIndexOf('}\n</script>');
const PARTS=[];let src='';const add=(f,t,o)=>{PARTS.push({f,s:src.length,e:src.length+t.length,o,t:rd(f)});src+=t};
add('live_body.html',body.slice(a0,k0),a0);[...lst,...auto].forEach(f=>{src+='\n';add(f,rd(f),0)});src+='\n}';
const ast=acorn.parse(src,{ecmaVersion:2022,sourceType:'script',ranges:true,locations:true});
(function par(n,p){if(!n||typeof n.type!=='string')return;n.parent=p;for(const k in n){if(k==='parent')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&par(x,n));else if(v&&typeof v.type==='string')par(v,n)}})(ast,null);
const sm=es.analyze(ast,{ecmaVersion:2022,sourceType:'script'});
const blk=ast.body.find(x=>x.type==='BlockStatement'),bs=sm.acquire(blk);
const isF=n=>/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
const V=new Map();bs.variables.forEach(v=>V.set(v.name,v));
/* 전역(global) 몫: 블록 안 함수 선언은 블록 변수로 잡힘 */
const ON={};for(const v of bs.variables){const d=v.defs[0];if(d&&d.type==='Variable'&&d.node.init&&d.node.init.type==='Literal'&&typeof d.node.init.value==='boolean'&&v.references.filter(r=>r.isWrite()).length===1&&(d.node.init.value?SW||OFF:OFF))ON[v.name]=d.node.init.value}
for(const v of bs.variables){const i=v.defs[0]&&v.defs[0].type==='Variable'&&v.defs[0].node.init;if(i&&i.type==='Identifier'&&i.name in ON&&v.references.filter(r=>r.isWrite()).length===1)ON[v.name]=ON[i.name]}
const isGlob=id=>{const r=refAt.get(id);return r&&r.resolved&&r.resolved.scope===bs};
const refAt=new Map();sm.scopes.forEach(s=>s.references.forEach(r=>refAt.set(r.identifier,r)));
function val(n){/* true, false, undefined(모름) */
 if(n.type==='Literal')return !!n.value;
 if(n.type==='Identifier')return isGlob(n)&&n.name in ON?ON[n.name]:undefined;
 if(n.type==='UnaryExpression'&&n.operator==='!'){const v=val(n.argument);return v===undefined?v:!v}
 if(n.type==='LogicalExpression'){const a=val(n.left),b=val(n.right);if(n.operator==='&&')return a===false||b===false?false:a&&b?true:undefined;if(n.operator==='||')return a||b?true:a===false&&b===false?false:undefined}
 if(n.type==='BinaryExpression'&&/^[!=]==?$/.test(n.operator)&&n.left.type==='UnaryExpression'&&n.left.operator==='typeof'&&n.left.argument.type==='Identifier'&&isGlob(n.left.argument)){
  const v=V.get(n.left.argument.name),fn=v&&v.defs[0]&&(v.defs[0].type==='FunctionName'||(v.defs[0].node.init&&isF(v.defs[0].node.init)));const eq=n.operator[0]==='=';
  if(n.right.value==='undefined')return v?!eq:undefined;if(n.right.value==='function'&&fn)return eq}
 return undefined}
/* 노드의 처지: dead(닿지 않음), cond(조건부), fn(가장 가까운 불러야 도는 함수, 없으면 바로 실행) */
const exits=n=>{let r=false;(function w(x){if(r||!x||typeof x.type!=='string'||isF(x))return;if(x.type==='ReturnStatement'||x.type==='ThrowStatement'){r=true;return}for(const k in x){if(k==='parent')continue;const v=x[k];if(Array.isArray(v))v.forEach(w);else if(v&&typeof v==='object')w(v)}})(n);return r};
function ctx(n){let cond=false,dead=false,c=n,p=n.parent;
 while(p){
  if((p.type==='IfStatement'||p.type==='ConditionalExpression')&&c!==p.test){const v=val(p.test),want=c===p.consequent;if(v===undefined)cond=true;else if(v!==want)dead=true}
  else if(p.type==='LogicalExpression'&&c===p.right){const v=val(p.left);if(v===undefined)cond=true;else if(p.operator==='&&'?!v:v)dead=true}
  else if(p.type==='CatchClause'||p.type==='SwitchCase'||/^(For|While)/.test(p.type))cond=true;
  else if(p.type==='BlockStatement'&&!cond){/* 앞줄의 if(..)return */const i=p.body.indexOf(c);for(let k=0;k<i;k++){const s=p.body[k];if(s.type==='IfStatement'&&exits(s)){const v=val(s.test);if(v===true&&/^(ReturnStatement|ThrowStatement)$/.test(s.consequent.type))dead=true;else if(v!==false)cond=true}}}
  if(isF(p)){const iife=p.parent.type==='CallExpression'&&p.parent.callee===p&&!p.async;if(!iife)return{dead,cond,fn:p}}
  c=p;p=p.parent}
 return{dead,cond,fn:null}}
/* 각 이름의 본문 버전 */
const fnv=[];const byNode=new Map();
for(const v of bs.variables){const vs=[];
 for(const d of v.defs){if(d.type==='FunctionName')vs.push({name:v.name,node:d.node,pos:-1,at:d.node,cond:false});else if(d.type==='Variable'&&d.node.init&&isF(d.node.init))vs.push({name:v.name,node:d.node.init,pos:d.node.start,at:d.node,cond:false})}
 const W=v.references.filter(r=>r.isWrite()&&!r.init),R=v.references.filter(r=>r.isRead());
 const wr=[];for(const r of W){const a=r.identifier.parent;const c=ctx(a);if(c.dead)continue;
  let rhs=a.right,q=rhs;while(q&&q.type==='AssignmentExpression')q=q.right;
  wr.push({pos:a.start,cond:c.cond,fn:c.fn,node:q&&isF(q)?q:null,at:a});if(q&&isF(q)&&!c.fn)vs.push({name:v.name,node:q,pos:a.start,at:a,cond:c.cond})}
 vs.sort((a,b)=>a.pos-b.pos);
 for(const x of vs){/* 뒤에서 늘 갈아 끼우는 곳, 그 전에 읽는 곳 */
  const w=wr.filter(w=>!w.fn&&!w.cond&&w.pos>x.pos).sort((a,b)=>a.pos-b.pos)[0];
  x.rep=w&&!R.some(r=>{const c=ctx(r.identifier);const p=r.identifier.parent;if(p.type==='UnaryExpression'&&p.operator==='typeof')return false;return !c.dead&&!c.fn&&r.identifier.start>x.pos&&r.identifier.start<=w.at.end})?w:null;
  x.v=v;fnv.push(x);byNode.set(x.node,x)}
}
/* 닿는 함수: 바로 실행되는 코드에서 시작 */
const owner=n=>{let p=n.parent;while(p){if(byNode.has(p))return byNode.get(p);p=p.parent}return null};
const users=new Map();for(const v of bs.variables)users.set(v.name,v.references.filter(r=>r.isRead()&&!(r.identifier.parent.type==='UnaryExpression'&&r.identifier.parent.operator==='typeof')).map(r=>({o:owner(r.identifier),d:ctx(r.identifier).dead,t:r.identifier})));
/* 태그 속 onerror="이름(..)", window.이름, self.이름처럼 글자로 부르는 것은 살아 있는 것으로 봄 */
const HOOK=new Set([...(src.match(/\bon[a-z]+=\\?["'][^"'>]*/g)||[]).flatMap(s=>s.match(/[A-Za-z_$][\w$]*(?=\()/g)||[]),...[...src.matchAll(/\b(?:window|self|globalThis)(?:\.|\[['"])([A-Za-z_$][\w$]*)/g)].map(m=>m[1])]);
const live=new Set();let ch=true;const gone=new Set();
const deadChain=t=>{let n=t;while(n){const c=ctx(n);if(c.dead)return true;n=c.fn}return false};
while(ch){ch=false;for(const x of fnv){if(live.has(x)||x.rep)continue;const u=users.get(x.name);if(HOOK.has(x.name)||u.some(k=>(k.o===null||(live.has(k.o)))&&!deadChain(k.t))){live.add(x);ch=true}}}
const loc=p=>{const q=PARTS.find(q=>p>=q.s&&p<q.e);return q?{f:q.f,p:p-q.s+q.o,l:q.t.slice(0,p-q.s+q.o).split('\n').length}:null};
const where=n=>{const x=loc(n.start);return x?x.f+':'+x.l:'?'};
const strs=src.match(/'[A-Za-z_$][\w$]*'/g)||[],SS=new Set(strs.map(s=>s.slice(1,-1)));
const out=(t,L)=>{console.log(`\n== ${t}: ${L.length}개, ${L.reduce((a,x)=>a+x.node.end-x.node.start,0)}자`);L.sort((a,b)=>(b.node.end-b.node.start)-(a.node.end-a.node.start)).forEach(x=>console.log(`${x.node.end-x.node.start}\t${x.name}\t${where(x.pos<0?x.node:x.at)}${x.rep?'\t→ '+where(x.rep.at):''}${SS.has(x.name)?'\t(str)':''}`))};
out('A 갈아 끼운 함수',fnv.filter(x=>x.rep&&x.node.end-x.node.start>40));
out('B 닿지 않는 함수',fnv.filter(x=>!x.rep&&!live.has(x)));
const vs=bs.variables.filter(v=>!byNode.has(v.defs[0]&&v.defs[0].node)&&!(v.defs[0]&&v.defs[0].node.init&&isF(v.defs[0].node.init))&&!users.get(v.name).some(k=>(k.o===null||live.has(k.o))&&!deadChain(k.t)));
console.log(`\n== C 읽지 않는 값: ${vs.length}개`);vs.forEach(v=>{const d=v.defs[0];d&&console.log(`${d.node.end-d.node.start}\t${v.name}\t${where(d.node)}`)});
if(process.argv.includes('--json'))fs.writeFileSync('/tmp/dead_code.json',JSON.stringify(fnv.filter(x=>x.rep||!live.has(x)).map(x=>{const st=x.at.type==='FunctionDeclaration'?x.at:x.at.parent;return{name:x.name,kind:x.rep?'A':'B',type:x.at.type,ptype:x.at.parent.type,async:x.node.async,...loc(st.start),e:loc(st.end-1).p+1,by:x.rep&&where(x.rep.at)}})));
