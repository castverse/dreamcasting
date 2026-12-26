/* @load 20261226-1000 배역 투표: 왼쪽 큰 자리는 원작 배우, 오른쪽은 후보 셋과 "다른 배우 찾기"(12/26 David, 지인 테스트 의견 "원작 캐스팅 사진이 너무 작다")
   1) 큰 자리는 늘 원작 배우. 고르기 전과 후에 바뀌지 않음. "대체 불가" 카드가 있는 배역은 큰 사진을 누르면 원작 그대로에 한 표(따로 있던 대체 불가 카드는 여기로 합침)
      원작 배우가 없는 배역(만화, 게임, 웹소설)은 원작 작품 그림
   2) 오른쪽 네 칸은 모두 같은 크기: 후보 셋, 마지막 칸은 "다른 배우 찾기". 누르면 셋이 새 후보로 바뀜.
      판 후보를 다 보여 준 뒤에는 후보 풀(role_pool_more)에서 배역에 맞는 배우를 더 받음. 고르기 전에는 후보가 아니고, 고르면 live_easy.js의 길(게스트는 기기에, 로그인은 후보로 올리며 한 표)
   3) 이름을 아는 배우를 찾는 아래 왼쪽 버튼은 "이름으로 찾기"
   칸 자리와 크기는 고르기 전, 고른 뒤, 투표 뒤가 같음(live_lead3.js). 규칙: docs/rules/2026-12-26-original-big.md. 되돌리기 LD4_ON=false(돌아가는 주연) */
var LD4_ON=true;
const LD4_N=3,LD4={key:'',pg:0,pin:0,busy:'',px:{},end:{}};
/* 후보 목록 뒤에 풀에서 받은 배우를 이어 붙임. 앞 순서(번호)는 그대로 */
{const f=hcCands;hcCands=function(r){if(!LD4_ON||!r)return f.apply(this,arguments);
 const a=f.call(this,(r.cands||[]).some(c=>c.pool)?{...r,cands:r.cands.filter(c=>!c.pool)}:r),nm=new Set(a.filter(c=>!c.keep).map(c=>c.name)),L=(LD4.px[r.id]||[]).slice();
 /* 게스트가 전에 풀에서 고른 배우: 기기에 이름이 남아 있음 */
 const p=pend().find(x=>+x.rid===+r.id);if(p&&p.cid<0&&p.pid&&p.nm&&!L.some(c=>c.name===p.nm))L.push({id:+p.cid,name:p.nm,votes:0,pool:1});
 return a.concat(L.filter(c=>!nm.has(c.name)))}}
/* 보여 줄 후보 번호(대체 불가는 큰 자리에 있으므로 뺌). 미리 골라진 배우나 직접 찾은 배우(pin)는 첫 묶음에 */
function ld4Ord(r,cs){const S=cs.map((c,i)=>i).filter(i=>!cs[i].keep),k=LD4.pin?S.findIndex(i=>+cs[i].id===LD4.pin):-1;if(k<0)return S;const [x]=S.splice(k,1);S.splice(r._re?hcSeed(HC.key)%LD4_N:0,0,x);return S}
function ld4Page(S){const a=Math.min(LD4.pg*LD4_N,Math.max(0,S.length-LD4_N));return S.slice(a,a+LD4_N)}
/* 큰 자리: 원작 배우 사진, 없으면 원작 작품 그림 */
function ld4Big(t,r,keep){const T=(TOPICS||[]).find(x=>x.id===t.id)||t,u=r.orig?c2Ph(r.orig):'';if(r.orig&&!u&&!LD4.end['o'+r.id]){LD4.end['o'+r.id]=1;loadNames([r.orig]).then(()=>{if(c2Ph(r.orig))ldkLay()}).catch(()=>{})}
 /* 만화, 게임, 웹소설: 작품 그림이 없으면 글자 포스터. 애니메이션으로 나온 작품(aua)은 판 화면과 같은 길로 그림을 한 번 찾음 */
 const re=u?'':[hubPoster(T),t.vposter,t.poster].find(x=>x&&!/^data:/.test(x))||'',po=u?'':re||c2GenPoster(T),gen=!u&&!re,mem=!!r.orig&&memOf(r.orig,r.orig_pid);if(gen)ld4Art(T);
 return {u:u?hiRes(u):String(po).replace('/w342/','/w500/'),po:!u,gen,mem,h:mem?`<b>${esc(dnS(r.orig))}</b><small>배우가 남긴 배역</small>`:`<b>${r.orig?dispHTML(r.orig):esc(t.title)}</b>${keep?'<small>그대로가 좋다면 누르기</small>':''}`,
  lab:r.orig?`원작 배우 ${dispName(r.orig)}${keep?', 원작 그대로에 투표하기':''}`:`원작 《${t.title}》`}}
async function ld4Art(T){const k='w:'+T.id;if(!/^aua/.test(T.id)||k in IMG||LD4.end[k])return;LD4.end[k]=1;
 try{const x=await fetch(SB_URL+'/functions/v1/tmdb',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({names:[],titles:[T.title]})});if(!x.ok)return;IMG[k]=((await x.json()).w||{})[T.title]||'';if(IMG[k])ldkLay()}catch(e){}}
function ld4Lay(){const arc=document.getElementById('hcArc'),t=curTopic(),r=curRole();if(!arc||!r)return;const cs=hcCands(r);clearTimeout(LD2.t);
 if(LD4.key!==HC.key&&HC.key){LD4.key=HC.key;LD4.pg=0;LD4.busy='';LD4.pin=r._re&&r._first?+r._first.cid:0}
 let S=ld4Ord(r,cs),pg=ld4Page(S);const ki=cs.findIndex(c=>c.keep),sel=HC.sel;
 if(sel>=0&&cs[sel]&&!cs[sel].keep&&!pg.includes(sel)){LD4.pin=+cs[sel].id;LD4.pg=0;S=ld4Ord(r,cs);pg=ld4Page(S)}
 const H=arc.clientHeight,sm=H>0&&H<330,bw=50,aw=arc.clientWidth;/* 아주 긴 칸에서는 얼굴 양옆이 잘리지 않게 사진 높이를 폭에 맞춰 멈춤 */arc.style.setProperty('--l4b',Math.round((aw*bw/100-3)/.42)+'px');arc.style.setProperty('--l4s',Math.round((aw*(100-bw)/100-3)/2/.4)+'px');arc.classList.add('lead','ld2','ld4');arc.classList.remove('ld-low');arc.classList.toggle('ld2-idle',sel<0);arc.classList.toggle('ld2-sm',sm);
 let b=arc.querySelector('.ld4-o');if(!b){b=document.createElement('button');b.type='button';b.className='card ld4-o';b.dataset.act='ld4-o';arc.prepend(b)}
 const g=ld4Big(t,r,ki>=0),sig=g.u+'|'+g.h;if(b._s!==sig){b._s=sig;b.classList.toggle('po',g.po);b.classList.toggle('gen',g.gen);b.classList.toggle('mm',g.mem);b.setAttribute('aria-label',g.lab);
  b.innerHTML=`<span class="ph${g.po?' nc-keep':''}" style="background-image:url('${esc(g.u)}')"></span><span class="ld4-t">원작</span><span class="nm">${g.h}</span>`}
 b.style.width=`calc(${bw}% - 3px)`;const on=ki>=0&&sel===ki;b.classList.toggle('ld2-s',on);if(ki>=0)b.setAttribute('aria-pressed',on);ld4Ask(b,on&&HC.confirm);
 /* 오른쪽 네 칸: 틈 3px을 뺀 나머지를 똑같이 나눔 */
 const W=`(${100-bw}% - 3px)/2`,T='(100% - 3px)/2',put=(el,k)=>{const s=el.style;s.left=`calc(${bw}% + (${W} + 3px)*${k%2})`;s.top=`calc((${T} + 3px)*${k>>1})`;s.width=`calc(${W})`;s.height=`calc(${T})`};
 let at=on?b:null;arc.querySelectorAll('.card[data-hc]').forEach(el=>{const i=+el.dataset.hc,k=pg.indexOf(i),s=i===sel;el.classList.remove('on','ask-on');el.classList.toggle('ld-off',k<0);el.classList.toggle('ld2-s',s);el.setAttribute('aria-pressed',s);ld4Ask(el,s&&HC.confirm);if(k>=0){put(el,k);if(s)at=el}});
 let m=arc.querySelector('.ld4-m');if(!m){m=document.createElement('button');m.type='button';m.className='ld4-m';m.dataset.act='ld4-more';arc.appendChild(m)}
 put(m,LD4_N);const bz=LD4.busy===HC.key;if(m._b!==bz){m._b=bz;m.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h11l-3-3M20 17H9l3 3"/></svg><span>${bz?'찾는<br>중이에요':'다른 배우<br>찾기'}</span>`;m.classList.toggle('bz',bz)}
 m.disabled=!!HC.voted||!!r.mine||bz;
 /* CAST! 도장은 고른 사진 아래쪽(얼굴을 가리지 않게, 이름 위) */
 const c=arc.querySelector('.cast');if(c&&at){const big=at===b,s=at.style;c.style.left=big?'12px':`calc(${s.left} + 4px)`;c.style.top='auto';c.style.bottom=big?'132px':`calc(100% - ${s.top} - ${s.height} + ${sm?22:26}px)`}}
function ld4Ask(el,on){const a=el.querySelector('.ask');if(on&&!a)el.insertAdjacentHTML('beforeend','<span class="ask"><b>확정할까요?</b><small>한 번 더 탭</small></span>');else if(!on&&a)a.remove()}
/* 풀에서 새 배우를 받아 카드로 붙임. 사진 없는 배우와 원작 배우는 뺌 */
async function ld4Fill(r){const L=LD4.px[r.id]=LD4.px[r.id]||[];
 const skip=[...new Set([...(r.cands||[]).map(c=>c.name),...L.map(c=>c.name),...(LD4.end['x'+r.id]||[]),r.orig].filter(Boolean))];
 const got=await Promise.race([rpc('role_pool_more',{p_rid:r.id,p_skip:skip,p_lim:9}),new Promise((k,no)=>setTimeout(()=>no(new Error('slow')),8000))])||[];if(!got.length){LD4.end[r.id]=1;return}
 try{await loadNames(got.map(x=>x.name))}catch(e){}
 got.forEach(x=>{if(!hcImg(x.name)||+x.pid===+r.id/* 대체 불가 카드 번호(-배역)와 겹치지 않게 */){(LD4.end['x'+r.id]=LD4.end['x'+r.id]||[]).push(x.name);return}if(!L.some(c=>c.name===x.name))L.push({id:-x.pid,name:x.name,votes:0,pool:1})})}
function ld4Cards(r){const arc=document.getElementById('hcArc');if(!arc)return;hcCands(r).forEach((c,i)=>{if(arc.querySelector(`.card[data-hc="${i}"]`))return;const u=hcImg(c.name);
 arc.insertAdjacentHTML('beforeend',`<button class="card" data-hc="${i}" aria-label="${esc(dispName(c.name))}"><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc(c.name[0])}</span><span class="nm"><b>${dispHTML(c.name)}</b></span></button>`)})}
async function ld4More(){const t=curTopic(),r=curRole(),key=HC.key;if(!r||HC.voted||r.mine||LD4.busy===key)return;const len=()=>ld4Ord(r,hcCands(r)).length,need=(LD4.pg+2)*LD4_N;let bad=false;
 if(len()<need&&!r._re&&!LD4.end[r.id]){LD4.busy=key;ld4Lay();
  try{for(let k=0;k<2&&len()<need&&!LD4.end[r.id];k++)await ld4Fill(r)}catch(e){bad=true}
  if(LD4.busy===key)LD4.busy='';if(HC.key!==key||curRole()!==r)return;if(HC.voted||r.mine){ld4Lay();return}ld4Cards(r)}
 /* 묶음이 바뀌면 고른 것은 풀림(보이지 않는 배우가 골라져 있지 않게). 원작을 고른 것은 그대로 */
 const n=len();if(n>(LD4.pg+1)*LD4_N)LD4.pg++;else{LD4.pg=0;toast(bad?'지금은 새 배우를 불러오지 못했어요. 앞의 후보를 다시 보여 드릴게요':'새 후보를 다 봤어요. 처음 후보부터 다시 보여 드릴게요')}
 const cs=hcCands(r);if(HC.sel>=0&&!(cs[HC.sel]||{}).keep)HC.sel=-1;HC.confirm=false;
 /* 고르는 과정 기록(live_bh.js)에 새로 나온 배우의 자리를 더함 */
 if(BH.rid===+r.id){cs.forEach(c=>{if(!BH.order.includes(+c.id))BH.order.push(+c.id)});BH.n=cs.length}
 hcUpdate();const arc=document.getElementById('hcArc');if(arc){arc.classList.remove('ld-in');void arc.offsetWidth;arc.classList.add('ld-in')}
 try{track('ld_more',{t:t.id,r:r.id,m:{pg:LD4.pg,n,shown:ld4Page(ld4Ord(r,cs)).map(i=>cs[i].pool?'p'+-cs[i].id:'c'+cs[i].id)}})}catch(x){}}
if(LD4_ON){
 const on=ld2On;ld2On=function(n){return n>0||on(n)};ld2Lay=ld4Lay;ld2More=function(){};
 /* 옆으로 밀기와 방향키: 다음 후보 묶음 */
 const mv=hcMove;hcMove=function(k){if(!document.querySelector('#hcArc.ld4'))return mv.apply(this,arguments);if(k>0)ld4More();else if(LD4.pg>0&&!HC.voted&&LD4.busy!==HC.key){LD4.pg--;const cs=hcCands(curRole());if(!(cs[HC.sel]||{}).keep)HC.sel=-1;HC.confirm=false;hcUpdate()}};
 /* 풀에서 온 배우에게 표를 낼 때만 후보 목록에 넣음(그 전에는 후보 수에 세지 않음) */
 const dp=deckPick;deckPick=async function(rid,cid){const r=curRole();if(cid<0&&r&&+r.id===+rid&&!(r.cands||[]).some(c=>+c.id===+cid)){const c=hcCands(r).find(x=>+x.id===+cid&&x.pool);if(c)r.cands=[...(r.cands||[]),c]}return dp.apply(this,arguments)};
 const hh=hcHint;hcHint=function(r,cs){const c=cs&&cs[HC.sel];return c&&c.keep&&!HC.voted&&!r.mine?`<a class="hc-fan" href="#a/${encodeURIComponent(r.orig||c.name)}${r.orig_pid?'~'+(+r.orig_pid):''}">${esc(dnS(r.orig||c.name))} 배우 페이지 보기</a>`:hh.apply(this,arguments)};
 document.addEventListener('click',e=>{const m=e.target.closest('[data-act="ld4-more"],[data-act="ld4-o"]');if(!m)return;e.preventDefault();e.stopPropagation();if(HC.swiped&&Date.now()-HC.swiped<300)return;
  if(m.dataset.act==='ld4-more'){ld4More();return}
  const r=curRole();if(!r||HC.voted)return;const i=hcCands(r).findIndex(c=>c.keep);if(i>=0)hcTap(i);else if(!r.mine)toast(r.orig?'원작 배우예요. 새 얼굴은 오른쪽에서 골라 주세요':'오른쪽에서 배우를 골라 주세요')},true)}
