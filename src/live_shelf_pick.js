/* @load 20261228-0600 내 도감 책 꽂기와 빼기(12/28 David "유저가 작품 중 자유롭게 취사선택 및 삭제할 수 있는 기능을 추가해줘"). 규칙은 docs/rules/2026-12-28-shelf-floors.md
   arc_mine이 준 책(투표하거나 별점을 남긴 작품)에서 뺀 책을 거르고 직접 꽂은 책을 더함. 빼도 투표와 별점은 그대로.
   회원은 서버 user_shelf(482 shelf_mine, shelf_put), 비로그인은 이 기기(dc_shelf {번호:0 꽂음|1 뺌}), 로그인하면 계정으로 올림. 되돌리기 SHP_ON=false */
const SHP_ON=true;
const SHP={u:null,m:new Map(),p:null,ok:false,q:{},b:{},t:0,L:[],R:new Map(),un:null,ut:0};
const shwIn=()=>typeof shwOk==='function'&&shwOk()&&!!document.getElementById('shd');
const shpU=()=>USER?USER.id:'';
const shpLs=()=>{try{const o=JSON.parse(localStorage.getItem('dc_shelf')||'{}');return o&&typeof o==='object'?o:{}}catch(e){return {}}};
function shpLw(o){try{if(Object.keys(o).length)localStorage.setItem('dc_shelf',JSON.stringify(o));else localStorage.removeItem('dc_shelf')}catch(e){}}
async function shpSend(o,keep){const K=Object.keys(o);for(let i=0;i<K.length;i+=300)await rpc('shelf_put',{p:Object.fromEntries(K.slice(i,i+300).map(k=>[k,o[k]])),p_keep:!!keep})}
/* 비로그인의 뺀 책은 서버를 기다리지 않고 바로 거름 */
function shpUser(){const u=shpU();if(SHP.u===u)return;clearTimeout(SHP.t);SHP.u=u;SHP.ok=false;SHP.p=null;SHP.q={};SHP.b={};SHP.m=new Map();SHP.o=u?[]:shoLs();if(!u)for(const [k,v] of Object.entries(shpLs()))if(v)SHP.m.set(k,{k,off:true})}
function shpLoad(force){shpUser();if(SHP.p)return SHP.p;if(SHP.ok&&!force)return Promise.resolve();const u=SHP.u;
 const p=(async()=>{const o=shpLs(),K=Object.keys(o),A=K.filter(k=>!o[k]);if(u&&K.length){await shpSend(o,true);shpLw({})}
  const L=u?await rpc('shelf_mine',{}):A.length?await rpc('shelf_mine',{p_ks:A}):[];if(shpU()!==u)return;
  const M=new Map();(L||[]).slice().reverse().forEach(x=>M.set(x.k,x));if(!u)K.forEach(k=>{if(o[k])M.set(k,{k,...(SHP.m.get(k)||{}),off:true})});
  Object.keys(SHP.q).forEach(k=>{const x=SHP.m.get(k);if(x)M.set(k,{...(M.get(k)||{}),...x})});SHP.m=M;SHP.ok=true;await shoLoad(u)})().catch(()=>{}).finally(()=>{if(SHP.p===p)SHP.p=null});
 return SHP.p=p}
const shpJ=t=>`《${t}》${jj(t,'을','를').slice(t.length)}`;
const shpOn=k=>shfList(ARC.mine||{}).some(x=>x.k===k);
/* 책 여러 권을 한 번에 꽂거나(off 0) 뺌(off 1). 화면은 바로 바뀌고 서버에는 모아서 보냄 */
function shpPut(X,off){shpUser();const u=SHP.u,B=new Set(shpBase(ARC.mine||{}).map(x=>x.k)),o=u?null:shpLs();
 X.forEach(x=>{const was=SHP.m.get(x.k);if(u&&!(x.k in SHP.b))SHP.b[x.k]=was||null;SHP.m.set(x.k,{k:x.k,t:x.t,y:x.y,p:x.p,f:x.f,tid:x.tid,at:was&&was.at||(u?Math.floor(Date.now()/1000):undefined),off:!!off});
  if(u)SHP.q[x.k]=off?1:0;else if(B.has(x.k)===!off)delete o[x.k];else o[x.k]=off?1:0});
 if(!u){shpLw(o);if(!off&&X.some(x=>!x.f))shpFresh();return}clearTimeout(SHP.t);SHP.t=setTimeout(shpFlush,400)}
async function shpFlush(){clearTimeout(SHP.t);const q=SHP.q,b=SHP.b,u=SHP.u;if(!Object.keys(q).length)return;SHP.q={};SHP.b={};
 try{await shpSend(q);if(Object.keys(q).some(k=>!q[k]&&!(SHP.m.get(k)||{}).f))shpFresh()}
 catch(e){if(shpU()!==u)return;for(const k in b)if(!(k in SHP.q)){if(b[k])SHP.m.set(k,b[k]);else SHP.m.delete(k)}shpBarX();toast(/300권|1000권/.test(e.message||'')?e.message:'저장하지 못했어요. 잠시 후 다시 해 주세요');shpDraw();shpGrid()}}
/* 새로 꽂은 책의 천 색과 포스터 조각 자리를 받아 다시 그림 */
function shpFresh(){shpLoad(true).then(()=>shpDraw())}
document.addEventListener('visibilitychange',()=>{if(document.hidden)shpFlush()});
/* ---------- 책 순서(12/29 David, 시안 60 A안): 끌어서 놓은 순서. 뺀 책의 자리도 기억하고, 순서에 없는 새 책은 맨 앞에 섬.
   회원은 서버 user_shelf_order(489 shelf_order_get, shelf_order_put), 비로그인은 이 기기 dc_shelf_ord. 로그인할 때 계정에 순서가 없으면 기기 것을 올림 ---------- */
const shoLs=()=>{try{const a=JSON.parse(localStorage.getItem('dc_shelf_ord')||'[]');return Array.isArray(a)?a.filter(k=>typeof k==='string'):[]}catch(e){return []}};
function shoLw(a){try{if(a.length)localStorage.setItem('dc_shelf_ord',JSON.stringify(a));else localStorage.removeItem('dc_shelf_ord')}catch(e){}}
function shoSort(L){const o=SHP.o;if(!o||!o.length)return L;const m=new Map(o.map((k,i)=>[k,i]));return L.filter(x=>!m.has(x.k)).concat(L.filter(x=>m.has(x.k)).sort((a,b)=>m.get(a.k)-m.get(b.k)))}
async function shoLoad(u){if(!u){SHP.o=shoLs();return}if(SHP.oq)return;try{const s=await rpc('shelf_order_get',{});if(shpU()!==u||SHP.oq)return;SHP.o=Array.isArray(s)?s:[];const l=shoLs();if(l.length){if(!SHP.o.length){SHP.o=l;await rpc('shelf_order_put',{p_ks:l})}shoLw([])}}catch(e){}}
/* k를 n번 책 앞(null이면 맨 뒤)에 놓음 */
function shoMove(k,n){const A=shpAll().map(x=>x.k).filter(x=>x!==k),i=n?A.indexOf(n):-1;let j=i;if(i<0){const h=new Set(shfList(ARC.mine||{}).map(x=>x.k));j=A.reduce((a,x,t)=>h.has(x)?t+1:a,0)}A.splice(j,0,k);SHP.o=A.slice(0,1200);const u=SHP.u;if(!u){shoLw(SHP.o);return}SHP.oq=1;clearTimeout(SHP.ot);SHP.ot=setTimeout(shoFlush,500)}
async function shoFlush(){clearTimeout(SHP.ot);if(!SHP.oq)return;const u=SHP.u;try{await shpFlush();await rpc('shelf_order_put',{p_ks:SHP.o})}catch(e){if(shpU()===u)toast('책 순서를 저장하지 못했어요. 잠시 후 다시 해 주세요')}SHP.oq=0}
document.addEventListener('visibilitychange',()=>{if(document.hidden)shoFlush()});
/* ---------- 목록 합치기 ---------- */
const shpBase=shfList;
const shpSort=(A,L)=>A.every(x=>x.at)&&L.every(x=>x.at)?A.concat(L).sort((a,b)=>b.at-a.at):A.concat(L);
function shpAll(){const L=shpBase(ARC.mine||{}),h=new Set(L.map(x=>x.k));return shoSort(shpSort([...SHP.m.values()].reverse().filter(x=>x.t&&!h.has(x.k)).map(x=>({...x,r:[],q:[],me:true})),L))}
if(SHP_ON){
 shfList=function(d){const L=shpBase(d);if(!SHP.m.size)return shoSort(L);const h=new Set(L.map(x=>x.k)),A=[...SHP.m.values()].reverse().filter(x=>!x.off&&x.t&&!h.has(x.k)).map(x=>({...x,r:[],q:[],me:true}));return shoSort(shpSort(A,L.filter(x=>!(SHP.m.get(x.k)||{}).off)))};
 const f=arcMine;arcMine=function(force){return Promise.all([f.apply(this,arguments),shpLoad(force)]).then(([d])=>d)}}
/* 화면 다시 그리기: 휴대폰은 제자리에서, 데스크탑은 틀(live_s8.js)이 다시 그림 */
function shpDraw(see){if(ARC.v!=='mine'||!ARC.mine)return;const e=document.querySelector('#arc');if(e&&e.querySelector('.shf')){shfDraw(e,ARC.mine);if(see)shfSee(true)}if(typeof DT!=='undefined'&&DT.on)dtPaint();if(see&&typeof shdSee==='function')shdSee()}
/* ---------- 빼기와 되돌리기 ---------- */
function shpBar(t,fn){shpBarX();if(shwIn()){shwPut(t);return}SHP.un=fn;document.body.insertAdjacentHTML('beforeend',`<div id="shU" role="status"><span>${esc(t)}</span><button type="button" class="ds-btn sec" data-act="shp-undo">다시 꽂기</button></div>`);SHP.ut=setTimeout(shpBarX,6500)}
function shpBarX(){clearTimeout(SHP.ut);SHP.un=null;const e=document.getElementById('shU');if(e)e.remove()}
function shpOff(k){const L=SHF.L,i=L.findIndex(x=>x.k===k),x=L[i];if(!x)return;const V=shfView(),j=V.findIndex(y=>y.k===k),n=V[j+1]||V[j-1];if(SHF.k===k)SHF.k=n?n.k:null;shpPut([x],1);shpDraw();
 shpBar(`${shpJ(x.t)} 책장에서 뺐어요`,()=>{shpPut([x],0);SHF.k=x.k;SHF.f=null;shpDraw(true)});try{track('shelf_off',{m:{k,w:x.me?'me':'cast'}})}catch(e){}}
/* ---------- 책 정리: 모든 책을 표지로 펼쳐 놓고 눌러서 꽂고 뺌. 누르는 동안 자리는 바뀌지 않음 ---------- */
const shpIs=x=>{const m=SHP.m.get(x.k);return m?!m.off:!x.me};
const shpCard=x=>{const u=arcPo(x.p),on=shpIs(x);return `<button type="button" class="shk-c" data-act="shp-t" data-k="${esc(x.k)}" aria-pressed="${on}" aria-label="${esc(x.t)}${on?', 꽂혀 있음':', 뺀 책'}"><span class="shk-p" style="--c:${shfClr(x)}">${u?`<img class="nc-keep" src="${esc(u)}" alt="" loading="lazy" draggable="false">`:`<b>${esc(x.t)}</b>`}</span><i class="shk-v" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></button>`};
function shpFoot(){const n=SHP.L.filter(shpIs).length,all=n===SHP.L.length;return `<button type="button" class="ds-btn sec" data-act="shp-all" data-v="${all?1:0}">${all?'모두 빼기':'모두 꽂기'}</button>${fbMag('shp-find','꽂을 작품 찾기')}`}
function shpGrid(){const b=document.querySelector('#dSheet:not([hidden]) .shk');if(!b)return;const n=SHP.L.filter(shpIs).length;b.querySelector('.shk-n').textContent=n;b.querySelectorAll('.shk-c').forEach(c=>{const x=SHP.L.find(y=>y.k===c.dataset.k);if(x)c.setAttribute('aria-pressed',shpIs(x))});b.querySelector('.shk-ft').innerHTML=shpFoot()}
function shpSheet(){SHP.L=shpAll();dSheet('책 정리',`<div class="shk"><p>누르면 꽂고 빼요. 빼도 투표와 별점은 그대로예요.<br>책장에 <b class="shk-n ds-num">0</b>편 꽂혀 있어요.</p><div class="shk-g">${SHP.L.map(shpCard).join('')}</div><div class="fb-ft shk-ft"></div></div>`);shpGrid();try{track('shelf_sort',{m:{n:SHP.L.length}})}catch(e){}}
/* ---------- 작품 찾아 꽂기: 투표하거나 별점을 남기지 않은 작품도 ---------- */
const shpTk=t=>{const w=t.work||{},m=/\/(tv|movie)\/(\d+)/.exec(w.tmdb||'');return m?m[1]+':'+m[2]:/^\d+$/.test(w.tmdb_id||'')&&(w.kind==='드라마'||w.kind==='영화')?(w.kind==='영화'?'movie:':'tv:')+w.tmdb_id:''};
async function shpSeek(q){const d=await rpc('arc_find',{q}),n=fbN(q),L=((d&&d.works)||[]).slice(0,18);(TOPICS||[]).forEach(t=>{if(fbN(t.title).includes(n)&&!shpTk(t))L.push({k:'t:'+t.id,tid:t.id,t:t.title,y:(t.work||{}).year||'',p:(t.work||{}).poster||''})});return L}
function shpFind(){if(shwIn()){shwOpen(true);return}fbOpen({k:'shelf',t:'책장에 꽂을 작품',ph:'작품 이름',hint:'<p class="fb-e">좋아하는 드라마나 영화를 찾아 꽂아 보세요</p>',
 run:async q=>{const L=await shpSeek(q),h=new Set(SHF.L.map(x=>x.k));
  SHP.R=new Map(L.map(x=>[x.k,x]));return fbGrid(L,x=>fbCard({n:x.t,img:arcPo(x.p),sub:h.has(x.k)?'꽂혀 있어요':String(x.y||'')},`data-k="${esc(x.k)}"`,1))},
 pick:c=>{const x=SHP.R.get(c.dataset.k);if(!x)return;const had=shpOn(x.k),a=shpAll().find(y=>y.k===x.k);SHF.f=null;SHF.k=x.k;if(!had)shpPut([a||{...x,y:String(x.y||'')}],0);
  if(document.querySelector('#dSheet.in .shk'))shpSheet();shpDraw(true);toast(had?'이미 꽂혀 있는 작품이에요':`${shpJ(x.t)} 꽂았어요`);if(!had)try{track('shelf_add',{m:{k:x.k}})}catch(e){}}})}
/* window에서 먼저 받음: 데스크탑 틀과 시트가 저마다 누르기를 처리하므로 */
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act^="shp-"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act,k=b.dataset.k;
 if(a==='shp-off')shpOff(k);
 else if(a==='shp-undo'){const f=SHP.un;shpBarX();if(f)f()}
 else if(a==='shp-sheet')shpSheet();
 else if(a==='shp-find')shpFind();
 else if(a==='shp-t'){const x=SHP.L.find(y=>y.k===k);if(x){shpPut([x],shpIs(x)?1:0);shpGrid();shpDraw()}}
 else if(a==='shp-all'){const off=b.dataset.v==='1',X=SHP.L.filter(x=>shpIs(x)===off);shpPut(X,off?1:0);shpGrid();shpDraw();if(off)shpBar(`책 ${X.length}편을 모두 뺐어요`,()=>{shpPut(X,0);shpGrid();shpDraw()});try{track('shelf_all',{m:{off,n:X.length}})}catch(x){}}},true);
addEventListener('hashchange',shpBarX);
