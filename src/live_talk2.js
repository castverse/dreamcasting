/* ================= 12/20 David 승인 시안 20-3, 20-4: 이야기 탭을 한 장씩 넘기는 피드로 =================
   위: 칸 전환(전체, 내 최애, 소식). 가운데: 카드 한 장이 한 화면(위로 밀면 다음 장, scroll-snap). 아래: 이야기 남기기 한 곳
   카드: 판 이야기(talk_feed, IATK.d), 소식(news_feed, NW.d). 전체는 이야기 둘에 소식 하나씩 섞음
   상상 CF 광고판과 작품 제안판은 이 탭에서 뺌(상상 CF는 캐스팅 탭 VS 한판에, 제안판은 탐색으로: #props 화면은 그대로, 탐색 탭 소속)
   되돌리기 TK2_ON=false */
const TK2_ON=true;
/* 12/22 #100: 같은 작품, 같은 종류 기사를 3일 안에서 한 장으로 묶음(docs/rules/2026-12-22-news-group.md). 되돌리기 TK2_GRP=false */
const TK2_GRP=true;
/* 12/22 David: 내가 고른 배역과 배우의 이야기 먼저, 이유만 고른 글은 맨 뒤(docs/rules/2026-12-22-talk-order.md). 되돌리기 TK2_MINE=false */
const TK2_MINE=true;
const TK2={bad:new Set(),seen:new Set(),me:[],mt:[],mtOk:false,sig:null,meAt:0,rdy:false,ids:[],raw:null,f:(()=>{try{const f=sessionStorage.getItem('dc_tk2f');return ['all','fav','fan'].includes(f)?f:'all'}catch(e){return 'all'}})(),key:'',i:0,fav:null,favAt:0};
/* 12/23 David: 관심 없는 카드는 옆으로 밀어 숨기면 다시 나오지 않음(docs/rules/2026-12-23-talk-swipe.md). 되돌리기 TK2_SW=false
   열쇠: t:글번호, n:기사번호(묶음은 속한 기사 모두), m:배역번호. 기기(dc_tk2hide)에 두고 로그인했으면 계정에도(talk_hide 456) */
const TK2_SW=true;
const TKH={s:new Set((()=>{try{const a=JSON.parse(localStorage.getItem('dc_tk2hide')||'[]');return Array.isArray(a)?a:[]}catch(e){return []}})()),h0:new Set(),uid:'',last:null,tm:0,g:null,at:0};TKH.h0=new Set(TKH.s);
const TK2_IC={talk:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',news:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',pan:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="6" width="11" height="14" rx="2"/><path d="M9 3h9a2 2 0 0 1 2 2v11"/></svg>'};
const TK2_F=[['all','전체'],['fav','내 최애'],['fan','팬 이야기']];
if(TK2_ON){try{const i=IA_TALK.indexOf('props');if(i>=0)IA_TALK.splice(i,1);if(!IA_EXP.includes('props'))IA_EXP.push('props')}catch(e){}}
/* 이야기 화면(hub)이면 주소와 상관없이 늘 이 피드만: 예전 이야기 화면(주간 시즌, 지금 소식 목록)이 드러나지 않게(12/22 David 신고) */
function tk2On(){return TK2_ON&&!!document.getElementById('hub')&&typeof curView==='function'&&curView()==='hub'}
function tk2Ago(a){const m=(Date.now()-new Date(a))/6e4;return m<60?Math.max(1,Math.round(m))+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전'}
/* 이 기기(게스트 체험 표 pend, 표 기록 dc_vlog)와 계정(votes)에서 최근에 고른 배역 12개. 이름은 공개 표(roles, candidates)에서 */
function tk2Loc(){const m=new Map(),add=(r,c,at,nm,pid)=>{r=+r;if(!(r>0))return;const o=m.get(r);if(!o||o.at<=at)m.set(r,{r,c:+c||0,at,nm:nm||'',pid:+pid||0})};
 try{JSON.parse(localStorage.getItem('dc_vlog')||'[]').forEach(v=>add(v.r,v.c,+v.at||0))}catch(e){}try{pend().forEach(v=>add(v.rid,v.cid,+v.at||0,v.nm,v.pid))}catch(e){}return m}
function tk2Sig(){return (typeof USER!=='undefined'&&USER?USER.id:'')+'|'+[...tk2Loc().values()].map(v=>v.r+':'+v.c).sort().join(',')}
async function tk2Mine(){if(!TK2_MINE)return;const sig=tk2Sig();if(sig===TK2.sig&&Date.now()-TK2.meAt<60e3)return;
 try{const m=tk2Loc();
  if(typeof USER!=='undefined'&&USER){const {data,error}=await sb.from('votes').select('role_id,candidate_id,created_at').eq('user_id',USER.id).order('created_at',{ascending:false}).limit(12);
   if(error)throw error;/* 서버에 있는 표가 기기 기록보다 먼저 */(data||[]).forEach(v=>{const at=+new Date(v.created_at);m.set(+v.role_id,{r:+v.role_id,c:+v.candidate_id,at,nm:'',pid:0})})}
  const L=[...m.values()].sort((a,b)=>b.at-a.at).slice(0,12);
  if(!L.length){TK2.me=[];TK2.mt=[];TK2.mtOk=false}else{
   const cs=L.filter(v=>!v.nm&&v.c>0).map(v=>v.c);
   const [ro,ca]=await Promise.all([sb.from('roles').select('id,ch,topic_id').in('id',L.map(v=>v.r)),cs.length?sb.from('candidates').select('id,name,person_id').in('id',cs):{data:[]}]);
   if(ro.error||ca.error)throw ro.error||ca.error;
   const RO=Object.fromEntries((ro.data||[]).map(x=>[x.id,x])),CA=Object.fromEntries((ca.data||[]).map(x=>[x.id,x]));
   const me=L.map(v=>{const o=RO[v.r],t=o&&(TOPICS||[]).find(t=>t.id===o.topic_id);return t?{...v,tid:t.id,ch:o.ch,nm:v.nm||(CA[v.c]||{}).name||'',pid:v.pid||(CA[v.c]||{}).person_id||0,title:t.title,poster:(t.work&&t.work.poster)||''}:null}).filter(v=>v&&v.nm);
   let mt=[],ok=false;
   if(me.length){const q=await sb.from('v_thread').select('id,topic_id,role_id,body,up,created_at,nickname,mine,cand_name,role_ch').in('topic_id',[...new Set(me.map(v=>v.tid))]).is('parent_id',null).is('ckey',null).eq('hidden',false).order('created_at',{ascending:false}).limit(40);
    ok=!q.error&&(q.data||[]).length<40;/* 40개가 꽉 차면 더 있을 수 있어 '아직 없음'을 말하지 않음 */mt=(q.data||[]).map(x=>{const t=me.find(v=>v.tid===x.topic_id);return {id:x.id,tid:x.topic_id,rid:x.role_id,title:t.title,poster:t.poster,ch:x.role_ch,cand:x.cand_name,body:String(x.body||'').slice(0,200),up:x.up,nick:x.nickname,at:x.created_at,own:!!x.mine}})}
   TK2.me=me;TK2.mt=mt;TK2.mtOk=ok}
  TK2.sig=sig;TK2.meAt=Date.now()}catch(e){TK2.sig=sig;TK2.meAt=Date.now()-45e3}}
/* 고른 이유 칩만 누른 글("한효주, 원작 이미지와 닮아서"): 이유 부분만 돌려줌. 직접 쓴 글은 빈 값 */
function tk2Why(x){if(!x.cand)return '';const w=IA_WHY.find(([,l])=>String(x.body||'').endsWith(', '+l));return w&&String(x.body).length<=w[1].length+2+Math.max(String(x.cand).length,40)?w[1]:''}
/* 12/22 David: 왼쪽 위 태그는 모든 카드에서 글 종류 하나만. 작품, 배역, 배우는 제목 위 한 줄에 늘 이 순서로 */
const TK2_KIND={cast:'캐스팅 소식',decline:'캐스팅 소식',replace:'캐스팅 소식',press:'제작 소식',shoot:'제작 소식',release:'공개 소식',award:'수상 소식',variety:'예능 소식',incident:'사건 사고'};
/* 12/24 David: 지인 초대 전 채우는 글은 운영팀 이름을 밝히고 팬 이야기라고 부르지 않음(docs/rules/2026-12-24-ops-posts.md) */
const TK2_OPS='캐스트버스 운영팀',tk2Ops=x=>x.nick===TK2_OPS;
function tk2Kind(c){const x=c.x;return c.k==='m'?'내 캐스팅':c.k==='t'?(tk2Ops(x)?(x.hd?'운영팀 캐스팅 예시':'운영팀 질문'):tk2Why(x)?'팬 캐스팅':'팬 이야기'):/youtube\.com|youtu\.be/.test(x.url||'')?'영상':TK2_KIND[x.kind]||'연예 소식'}
function tk2Works(c){const G=c.g||[c.x];return c.k==='n'?[...new Set(G.flatMap(y=>[...(y.topics||[]).map(t=>t&&t.title),...tk2Lw(y)]).filter(Boolean))]:[c.x.title].filter(Boolean)}
/* AI가 뽑은 작품 이름은 기사 제목이나 요약에 실제로 나올 때만(듄 기사에 《도깨비》가 붙던 것) */
function tk2Lw(y){const n=t=>String(t||'').normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase(),b=n(y.title+' '+(y.summary||''));return ((y.lc&&y.lc.works)||[]).filter(w=>n(w)&&b.includes(n(w)))}
function tk2Line(c){const x=c.x,w=tk2Works(c).slice(0,1).map(t=>`《${t}》${c.k!=='n'&&nwVer({id:x.tid})?' '+nwVer({id:x.tid}):''}`)[0]||'',r=c.k!=='n'&&x.ch?chS(x.ch)+' 역':'';
 const N=c.k==='n'?tk2Who(c):[c.k==='m'?x.nm:x.cand||x.person].filter(Boolean),n=N.slice(0,3).map(dnS).join(', ')+(N.length>3?` 외 ${N.length-3}명`:'');return [[w,r].filter(Boolean).join(' '),n].filter(Boolean).join(', ')}
const tk2Head=c=>{const l=tk2Line(c);return l?`<small class="tk2-ln">${esc(l)}</small>`:''};
/* 같은 작품이 연달아 나오지 않게: 앞 두 장과 겹치면 뒤에서 겹치지 않는 카드를 당겨 오고, 끝에 몰리면 앞쪽 빈틈에 끼움. 기사는 제목 속 작은따옴표 이름도 봄(보여 주지는 않음) */
function tk2Keys(c){const n=t=>String(t||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase(),K=tk2Works(c);if(c.k==='n')(c.g||[c.x]).forEach(y=>{for(const m of String(y.title||'').matchAll(/['\u2018〈《]([^'\u2018\u2019〈〉《》]{2,20})['\u2019〉》]/g))K.push(m[1])});return new Set(K.map(n).filter(Boolean))}
function tk2Space(L){const K=new Map(L.map(c=>[c,tk2Keys(c)])),hit=(a,b)=>!!a&&!!b&&[...K.get(a)].some(k=>K.get(b).has(k)),R=L.slice(),out=[];
 while(R.length){const p=out.length,ok=c=>!hit(c,out[p-1])&&!hit(c,out[p-2]);let i=R.findIndex(ok);if(i<0)break;out.push(R.splice(i,1)[0])}
 for(const c of R.reverse()){let at=-1;for(const g of [2,1]){for(let i=out.length;i>0&&at<0;i--){let ok=true;for(let d=1;d<=g;d++)if(hit(c,out[i-d])||hit(c,out[i+d-1]))ok=false;if(ok)at=i}if(at>=0)break}if(at<0)out.push(c);else out.splice(at,0,c)}
 return out}
/* 전체 순서: ① 내가 고른 배역, 배우, 작품의 이야기(최대 3) ② 내가 고른 배우나 작품의 소식(최대 2, 사건 사고 제외) ③ 아직 이야기가 없는 내 배역 한 장(한 시간 안에 골랐으면 ②보다 앞) ④ 직접 쓴 글 둘에 소식 하나 ⑤ 이유만 고른 글 */
function tk2Ks(c){return c.k==='n'?(c.g||[c.x]).map(y=>'n:'+y.id):c.k==='t'?['t:'+c.x.id]:c.k==='m'?['m:'+c.x.r]:[]}
/* 숨긴 카드인지. 묶음은 숨긴 기사가 하나라도 있으면(같은 일의 후속 기사), 작품을 모르는 기사는 숨긴 기사와 제목이 비슷해도(nwUniq와 같은 기준) */
function tk2Hid(c,S){if(!TK2_SW||!S.size)return false;if(tk2Ks(c).some(k=>S.has(k)))return true;if(c.k!=='n'||tk2WkKey(c.x))return false;
 const H=(TK2.raw||NW.d||[]).filter(y=>S.has('n:'+y.id));return H.length>0&&H.some(y=>nwUniq([{title:y.title},{title:c.x.title}]).length<2)}
function tk2HideSave(){try{localStorage.setItem('dc_tk2hide',JSON.stringify([...TKH.s].slice(-1000)))}catch(e){}}
/* 로그인하면 한 번: 계정에 숨긴 것을 받아 합치고, 게스트로(또는 같은 계정으로) 이 기기에서 숨긴 것은 계정에 올림. 다른 계정이 숨긴 것은 비움(dc_tk2hu 주인)
   서버에서 되돌리지 못한 것은 dc_tk2hd에 남겨 두었다가 합치기 전에 다시 지움 */
const tk2Hd=(L)=>{try{if(L)localStorage.setItem('dc_tk2hd',JSON.stringify(L.slice(-200)));return JSON.parse(localStorage.getItem('dc_tk2hd')||'[]')}catch(e){return L||[]}};
function tk2HideOff(ks){tk2Hd([...new Set([...tk2Hd(),...ks])]);const L=ks.slice(0,100);return rpc('talk_hide_set',{p_ks:L,p_on:false}).then(()=>{tk2Hd(tk2Hd().filter(k=>!L.includes(k)))})}
async function tk2HideLoad(){const u=typeof USER!=='undefined'&&USER?USER.id:'';if(!TK2_SW)return;if(!u){TKH.uid='';return}if(TKH.uid===u||Date.now()<(TKH.rt||0))return;TKH.uid=u;
 try{let o='';try{o=localStorage.getItem('dc_tk2hu')||''}catch(e){}if(o&&o!==u){TKH.s=new Set();TKH.h0=new Set();tk2Hd([]);tk2HideSave()}try{localStorage.setItem('dc_tk2hu',u)}catch(e){}
  const d=tk2Hd();if(d.length)await tk2HideOff(d);const A=new Set(await rpc('my_talk_hide',{})||[]);if(TKH.uid!==u)return;tk2Hd().forEach(k=>A.delete(k));
  const up=[...TKH.s].filter(k=>!A.has(k)).slice(-300);A.forEach(k=>{TKH.s.add(k);TKH.h0.add(k)});tk2HideSave();for(let i=0;i<up.length;i+=100)rpc('talk_hide_set',{p_ks:up.slice(i,i+100),p_on:true}).catch(()=>{});if(tk2On())tk2Paint()
 }catch(e){if(TKH.uid===u)TKH.uid='';TKH.rt=Date.now()+30e3}}
function tk2HideSet(ks,on){ks.forEach(k=>{if(on)TKH.s.add(k);else{TKH.s.delete(k);TKH.h0.delete(k)}});tk2HideSave();if(typeof USER==='undefined'||!USER)return;
 if(!on){tk2HideOff(ks).catch(()=>{});return}tk2Hd(tk2Hd().filter(k=>!ks.includes(k)));for(let i=0;i<ks.length;i+=100)rpc('talk_hide_set',{p_ks:ks.slice(i,i+100),p_on:true}).catch(()=>{})}
function tk2Un(on){const w=document.getElementById('tk2');if(!w)return;let b=w.querySelector('.tk2-un');clearTimeout(TKH.tm);
 if(!on){if(b)b.remove();TKH.last=null;return}
 if(!b){w.insertAdjacentHTML('beforeend','<button type="button" class="tk2-un" data-act="tk2un"><span role="status">숨겼어요</span><b>되돌리기</b></button>');b=w.querySelector('.tk2-un')}
 b.style.top=w.querySelector('.tk2-pg').offsetTop+10+'px';TKH.tm=setTimeout(()=>tk2Un(false),6000)}
function tk2Drop(id){const c=(TK2.L||[]).find(c=>c.k+c.x.id===id);if(!c){tk2Paint();return}const ks=tk2Ks(c);tk2HideSet(ks,true);TKH.last={ks,id};tk2Paint();
 const n=document.querySelector(`#tk2 .tk2-c[data-i="${TK2.i}"]`);if(n)n.classList.add('tk2-in');tk2Un(true);try{track('tk2_hide',{m:{k:c.k,id:c.x.id,f:TK2.f}})}catch(e){}}
/* 옆으로 밀기: 위아래 넘기기는 브라우저가(touch-action pan-y), 옆 움직임만 받음. 너비의 3분의 1을 넘기거나 빠르게 튕기면 숨김 */
if(TK2_ON&&TK2_SW){
 const lab=(g,dx)=>{const w=document.getElementById('tk2'),pg=w.querySelector('.tk2-pg');let l=w.querySelector('.tk2-hd');if(!l){w.insertAdjacentHTML('beforeend','<div class="tk2-hd" aria-hidden="true"></div>');l=w.querySelector('.tk2-hd')}
  const ok=Math.abs(dx)>g.w*.33;l.style.top=pg.offsetTop+'px';l.style.height=pg.clientHeight+'px';l.className='tk2-hd'+(dx<0?' r':'')+(ok?' on':'');const t=ok?'놓으면 숨겨요':'관심 없어요';if(l.textContent!==t)l.textContent=t};
 const bye=()=>{const l=document.querySelector('#tk2 .tk2-hd');if(l)l.remove()};
 const end=(e,cancel)=>{const g=TKH.g;if(!g||e.pointerId!==g.id||g.out)return;if(!g.on){TKH.g=null;return}TKH.at=Date.now();
  const dx=e.type==='pointerup'?e.clientX-g.x:g.dx,v=Date.now()-g.t<90?g.v:0,go=!cancel&&(Math.abs(dx)>g.w*.33||(Math.abs(dx)>40&&Math.abs(v)>.5&&v*dx>0)),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  g.out=1;g.c.style.transition=still?'none':'transform .22s ease-out';g.c.style.transform=go?`translateX(${dx<0?-110:110}%)`:'';
  setTimeout(()=>{TKH.g=null;bye();g.c.style.transition='';g.c.classList.remove('tk2-dg');if(go)tk2Drop(g.key)},still?0:230)};
 addEventListener('pointerdown',e=>{if(TKH.g||e.isPrimary===false||e.button>0||e.ctrlKey)return;const c=e.target.closest&&e.target.closest('#tk2 .tk2-c:not(.tk2-s)');if(!c||(e.pointerType==='touch'&&e.clientX<20))return;
  TKH.g={id:e.pointerId,c,key:TK2.ids[+c.dataset.i],x:e.clientX,y:e.clientY,lx:e.clientX,t:Date.now(),w:c.clientWidth,dx:0,v:0}});
 addEventListener('pointermove',e=>{const g=TKH.g;if(!g||g.out||e.pointerId!==g.id)return;if(e.pointerType==='mouse'&&!e.buttons){end(e,true);return}const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.on){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){TKH.g=null;return}if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.2)return;g.on=1;g.c.classList.add('tk2-dg');try{g.c.setPointerCapture(e.pointerId)}catch(x){}}
  const n=Date.now(),d=n-g.t;if(d>0){g.v=(e.clientX-g.lx)/d;g.lx=e.clientX;g.t=n}g.dx=dx;g.c.style.transform=`translateX(${dx}px) rotate(${(dx/g.w*4).toFixed(2)}deg)`;lab(g,dx)});
 addEventListener('pointerup',e=>end(e,false));addEventListener('pointercancel',e=>end(e,true));
 addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest('#tk2 .tk2-c'))e.preventDefault()});
 /* 밀고 나서 손을 뗄 때 카드가 눌린 것으로 받지 않음 */
 addEventListener('click',e=>{if(!e.target.closest)return;if(Date.now()-TKH.at<350&&e.target.closest('#tk2')){e.preventDefault();e.stopImmediatePropagation();return}
  if(e.target.closest('#tk2 [data-act="tk2un"]')){e.preventDefault();e.stopImmediatePropagation();const l=TKH.last;if(l){tk2HideSet(l.ks,false);TK2.go=l.id;try{track('tk2_unhide',{m:{id:l.id}})}catch(x){}}tk2Un(false);tk2Paint()}},true)}
function tk2All(T,N){const me=TK2.me,nick=typeof PROF!=='undefined'&&PROF&&PROF.nickname;
 const ids=new Set(T.map(c=>c.x.id));T=T.concat(TK2.mt.filter(x=>!ids.has(x.id)).map(x=>({k:'t',x})));const mt=new Map(TK2.mt.map(x=>[x.id,x])),T0=T;/* 숨긴 글도 '아직 이야기가 없어요' 판단에는 셈 */T=T.filter(c=>!tk2Hid(c,TKH.h0));
 const onRole=(x,v)=>{const z=mt.get(x.id)||x;return z.rid?+z.rid===v.r:x.tid===v.tid&&!!x.ch&&x.ch===v.ch};
 const own=x=>(mt.get(x.id)||x).own||(nick&&x.nick===nick);
 const S=c=>{const x=c.x,why=!!tk2Why(x);if(own(x))return 0;const a=me.find(v=>x.cand&&v.nm===x.cand);
  if(me.some(v=>onRole(x,v))){c.w='내가 고른 배역';return why?5:6}if(a){c.w='내가 고른 배우';return why?3:4}if(!why&&me.some(v=>v.tid===x.tid)){c.w='내가 캐스팅한 작품';return 2}return 0};
 const lt=T.map(c=>({c,s:S(c)})).filter(o=>o.s).sort((a,b)=>b.s-a.s||(a.c.x.at<b.c.x.at?1:-1)).slice(0,3).map(o=>o.c);
 const ln=N.filter(c=>{if(c.x.kind==='incident')return false;const n=tk2Names(c),a=me.find(v=>n.includes(v.nm));if(a){c.w='내가 고른 배우';return true}
  if((c.g||[c.x]).some(y=>(y.topics||[]).some(t=>t&&me.some(v=>v.tid===t.id)))){c.w='내가 캐스팅한 작품';return true}return false}).slice(0,2);
 const inv=TK2.mtOk?me.find(v=>!(TK2_SW&&TKH.h0.has('m:'+v.r))&&!T0.some(c=>onRole(c.x,v)||(c.x.tid===v.tid&&own(c.x)))):null,li=inv?[{k:'m',x:{...inv,id:'r'+inv.r}}]:[];
 const lead=inv&&Date.now()-inv.at<36e5?[...lt,...li,...ln]:[...lt,...ln,...li],used=new Set(lead);
 const rt=T.filter(c=>!used.has(c)),A=rt.filter(c=>!tk2Why(c.x)),B=rt.filter(c=>tk2Why(c.x)),M=N.filter(c=>!used.has(c));rt.concat(M).forEach(c=>{c.w=''});
 const out=lead;let ti=0,ni=0;while(ti<A.length||ni<M.length){for(let j=0;j<2&&ti<A.length;j++)out.push(A[ti++]);if(ni<M.length)out.push(M[ni++])}return tk2Space(out.concat(B))}
/* 12/22 David: "내 최애"에서 배우나 작품을 바로 찾아 누르면 내 최애에 담고 그 페이지로. 비었을 때는 이 칸만, 이야기가 있으면 맨 뒤 한 장. 되돌리기 TK2_FIND=false */
const TK2_FIND=true;
/* 작품 최애는 판이 있으면 판 번호, 없으면 작품 페이지 주소(w/tv:번호)로 담음. 둘 다 hashGo로 열림 */
function tk2WRef(k){const m=/^(tv|movie):(\d+)$/.exec(k||'');if(!m)return '';const re=new RegExp('/'+m[1]+'/'+m[2]+'(?:\\D|$)');const t=(TOPICS||[]).find(t=>t.work&&re.test(String(t.work.tmdb||'')));return t?t.id:'w/'+m[0]}
function tk2Tile(k,x){const h=k==='a'?arcActor(x):arcWork(x).replace('</button>',`<span class="cap2"><b>${esc(x.t)}</b><small>${esc(x.y||'')}</small></span></button>`);
 return h.replace('class="arc-c',`data-tk2s="${k}" data-ref="${esc(k==='a'?x.id:tk2WRef(x.k))}" data-l="${esc(k==='a'?x.n:x.t)}" data-w="${esc(k==='a'?'':x.k)}" class="arc-c`)}
function tk2SOut(){const sec=(t,L,k)=>L.length?`<section><h3>${t}</h3><div class="arc-sg">${L.map(x=>tk2Tile(k,x)).join('')}</div></section>`:'';
 const F=(typeof favAll==='function'?favAll():[]).slice(0,12),has=new Set(F.filter(x=>x.k==='a').map(x=>+x.ref)),sg=[];TK2.me.forEach(v=>{if(v.pid&&!has.has(+v.pid)&&!sg.some(x=>x.id===+v.pid))sg.push({id:+v.pid,n:v.nm})});
 return (F.length?`<section><h3>담아 둔 최애</h3><div class="tk2-fv">${F.map(x=>`<span><button type="button" data-tk2s="${x.k}" data-ref="${esc(x.ref)}" data-l="${esc(x.label)}">${esc(x.k==='a'?dnS(x.label):'《'+x.label+'》')}</button><button type="button" data-act="tk2del" data-k="${x.k}" data-ref="${esc(x.ref)}" aria-label="${esc(x.label)} 빼기"${x.k==='a'&&(TK2.fan||[]).includes(x.label)?' hidden':''}>×</button></span>`).join('')}</div></section>`:'')+sec('최근에 캐스팅한 배우',sg.slice(0,6),'a')}
function tk2SHTML(i){const n=typeof favAll==='function'?favAll().length:0;return `<article class="tk2-c tk2-s" data-i="${i}" data-k="s"><h2>${n?'최애를 더 담아 볼까요?':'좋아하는 배우나 작품이 있나요?'}</h2>${i||!n?'':'<p>담아 둔 최애의 새 이야기는 아직 없어요</p>'}
 <div class="tk2-sr" id="tk2R" aria-live="polite">${tk2SOut()}</div><button type="button" class="ds-btn sec" data-act="tk2find">배우나 작품 찾기</button></article>`}
function tk2SPut(){const b=document.getElementById('tk2R');if(b)b.innerHTML=tk2SOut()}
/* 찾기: 공통 부품(live_fbar.js). 배역 이름으로 찾아도 그 배역의 배우가 나옴 */
function tk2SFind(){fbOpen({k:'fav',t:'내 최애 찾기',ph:'배우, 작품, 배역 이름',hint:'',pick:tk2SGo,run:async q=>{const [A,d]=await Promise.all([fbFind(q,'a'),rpc('arc_find',{q}).catch(()=>null)]),W=((d&&d.works)||[]).slice(0,6),P=A.slice(0,9),at=(k,ref,l,w)=>`data-tk2s="${k}" data-ref="${esc(ref)}" data-l="${esc(l)}" data-w="${esc(w)}"`;
 try{track('tk2_find',{m:{q,p:P.length,w:W.length}})}catch(e){}const s=(t,h)=>h?`<section class="fb-s"><h3>${t}</h3>${h}</section>`:'',a=s('배우',fbGrid(P,x=>fbCard(x,at('a',x.id,x.n,'')))),w=s('작품',fbGrid(W,x=>fbCard({n:x.t,img:arcPo(x.p),sub:x.y},at('w',tk2WRef(x.k),x.t,x.k),1)));return ((d&&d.people)||[]).some(x=>x.cast)?w+a:a+w}})}
function tk2SGo(b){const k=b.dataset.tk2s,ref=b.dataset.ref,l=b.dataset.l;if(!ref)return;const nw=!favAll().some(x=>x.k===k&&x.ref===ref);if(nw){favAdd(k,ref,l);toast(k==='a'?jj(dnS(l),'을','를')+' 내 최애에 담았어요':`《${l}》 내 최애에 담았어요`)}TK2.favAt=0;TK2_LD=0;try{track('tk2_find_go',{m:{k,ref,nw}})}catch(e){}
 TK2.key='';if(k==='a'){hashGo('a/'+encodeURIComponent(l)+'~'+ref);return}const w=/^(tv|movie):(\d+)$/.exec(b.dataset.w||'');if(w)openWork(w[1],+w[2]);else hashGo(ref)}
function tk2SDel(b){const k=b.dataset.k,ref=b.dataset.ref;favSaveLocal(favLocal().filter(x=>!(x.k===k&&String(x.ref)===ref)));if(ANC.fav)ANC.fav=ANC.fav.filter(x=>!(x.k===k&&String(x.ref)===ref));
 if(typeof USER!=='undefined'&&USER)rpc('fav_set',{p_kind:k,p_ref:ref,p_on:false}).catch(()=>{});TK2.favAt=0;TK2_LD=0;tk2SPut();toast('내 최애에서 뺐어요')}
async function tk2Data(){
 /* 12/23: 이야기, 소식, 내 표, 내 최애를 한꺼번에 받음(예전에는 차례로) */
 const mine=tk2Mine(),fav=tk2Fav();
 await Promise.all([(async()=>{if(!IATK.d||(IATK.lim||20)<40||Date.now()-IATK.at>60e3){try{/* 12/28 포럼(483): 배우 팬 토론 글과 내 좋아요까지. 서버가 예전이면 talk_feed */IATK.d=await (typeof FO_ON!=='undefined'&&FO_ON?rpc('forum_feed',{lim:120}).catch(()=>rpc('talk_feed',{lim:40})):rpc('talk_feed',{lim:40}))||[];IATK.lim=120;IATK.at=Date.now();IATK.err=0}catch(e){IATK.d=IATK.d||[];IATK.err=1}}
 TK2.err=IATK.err?1:0;/* 이야기 탭의 다른 칸(live_ia.js talkMount)이 먼저 받다가 실패해도 빈 목록으로 보이지 않게 */})(),(async()=>{
 if(!NW.d||Date.now()-NW.at>120e3||(TK2_GRP&&!TK2.raw)){try{const raw=await rpc('news_feed',{lim:40})||[];raw.forEach(x=>{x.title=nwDec(x.title);x.summary=x.summary&&nwDec(x.summary)});TK2.raw=raw.slice();NW.d=nwUniq(raw);NW.at=Date.now()}catch(e){NW.d=NW.d||[]}}})()]);
 /* 사진 없는 기사 배우: 모든 기사의 첫 배우를 먼저, 그다음 2~4번째. 이미 물어본 이름은 빼서 loadNames 한 번(38명)에 새 이름만 */
 try{const L=tk2NewsAll().filter(x=>!x.thumb),nm=[];for(let k=0;k<(TK2_GRP?4:1);k++)L.forEach(x=>{const n=(x.names||[])[k];if(n&&!(('p:'+n) in IMG)&&!nm.includes(n))nm.push(n)});if(nm.length&&typeof loadNames==='function')await loadNames(nm)}catch(e){}
 await mine;/* 고른 배우 사진: 이야기 카드와 내 배역 카드 */
 try{const nm=[...new Set([...TK2.me.map(v=>v.nm),...TK2.mt.map(x=>x.cand),...(IATK.d||[]).flatMap(x=>[x.cand,x.person])].filter(n=>n&&!(('p:'+n) in IMG)))];if(nm.length)await loadNames(nm)}catch(e){}
 await fav}
async function tk2Fav(){if(Date.now()-TK2.favAt>120e3){TK2.favAt=Date.now();const L=typeof favAll==='function'?favAll():[];let a=L.filter(x=>x.k==='a').map(x=>x.label),w=L.filter(x=>x.k!=='a').map(x=>x.label);
  if(typeof USER!=='undefined'&&USER){try{TK2.fan=((await rpc('my_fan_actors',{}))||[]).map(x=>x.name);a=a.concat(TK2.fan)}catch(e){}}
  TK2.fav={a:[...new Set(a.filter(Boolean))],w:[...new Set(w.filter(Boolean))]}}}
/* 묶는 기준: 같은 작품(topics의 wk, 없으면 lc.works의 정확히 같은 제목)이고 kind가 같고 pub이 서로 3일 안. 작품을 모르는 기사, 제목만 비슷한 기사는 묶지 않음 */
function tk2WkKey(x){const w=[...new Set((x.topics||[]).map(t=>t&&t.wk).filter(Boolean))].sort();if(w.length)return 'w:'+w.join('|');
 const t=[...new Set(((x.lc&&x.lc.works)||[]).map(v=>String(v||'').normalize('NFKC').trim()).filter(Boolean))].sort();return t.length?'t:'+t.join('|'):''}
/* 묶을 수 있는 기사(작품을 아는 기사)는 제목 중복 제거(nwUniq) 전 원본에서 가져와 언론사별로 모두 남기고, 작품을 모르는 기사는 지금처럼 nwUniq 결과만 */
function tk2NewsAll(){if(!TK2_GRP||!TK2.raw)return NW.d||[];const keep=new Set((NW.d||[]).map(x=>x.id));return TK2.raw.filter(x=>keep.has(x.id)||tk2WkKey(x))}
function tk2Src(s){return String(s||'').replace(/\s+on MSN$/i,'').trim()}
function tk2Group(L){const tm=x=>{const v=Date.parse(x.pub||'');return isNaN(v)?0:v};const S=L.map((x,i)=>({x,i})).sort((a,b)=>tm(b.x)-tm(a.x)||a.i-b.i);const G=[],open={};
 for(const {x} of S){const wk=TK2_GRP?tk2WkKey(x):'';const key=wk&&tm(x)?(x.kind||'')+'#'+wk:'';const g=key&&open[key];
  if(g&&tm(g.x)-tm(x)<=3*864e5){g.g.push(x);continue}
  const n={k:'n',x,g:[x]};G.push(n);if(key)open[key]=n}
 return G}
function tk2Names(c){return [...new Set((c.g||[c.x]).flatMap(y=>y.names||[]))]}
/* 12/29 David(《어벤져스: 둠스데이》 흥행 소식에 엉뚱한 사람 사진): 카드에 보이는 제목의 소식에 나온 배우만 이름과 사진으로. 묶음 속 다른 기사에만 나온 배우는 내가 고른 배우나 내 최애일 때만. pic은 서버가 확인한 그 소식의 주인공. 규칙 docs/rules/2026-12-29-news-photo.md */
const tk2My=n=>TK2.me.some(v=>v.nm===n)||((TK2.fav||{}).a||[]).includes(n);
function tk2Who(c){const L=c.x.names||[];return [...new Set([...(TK2_MINE&&c.x.kind!=='incident'?tk2Names(c).filter(tk2My):[]),...L])]}
function tk2Pic(c){const P=x=>(x.pic||[]).filter(n=>(x.names||[]).includes(n)),G=c.g||[c.x],a=P(c.x),all=[...new Set(G.flatMap(P))];return {a:[...new Set([...(TK2_MINE&&c.x.kind!=='incident'?all.filter(tk2My):[]),...a])].slice(0,4),b:all.filter(n=>!a.includes(n)).slice(0,4)}}
/* 보는 동안 숨긴 카드는 정해진 순서에서 빼기만 하고(다른 카드가 뒤섞이지 않게), 다음에 들어올 때부터 빼고 순서를 정함 */
function tk2List(){return tk2List0().filter(c=>!tk2Hid(c,TKH.s))}
function tk2List0(){const T0=(IATK.d||[]).map(x=>({k:'t',x})),T=[...T0.filter(c=>!tk2Ops(c.x)),...T0.filter(c=>tk2Ops(c.x))],/* 사람이 쓴 글이 늘 운영팀 글보다 앞 */N=tk2Group(tk2NewsAll()).filter(c=>!tk2Hid(c,TKH.h0));const F=TK2.fav||{a:[],w:[]};
 const hasA=s=>F.a.some(n=>n&&String(s||'').includes(n)),hasW=s=>F.w.some(n=>n&&String(s||'').includes(n));
 /* 팬 이야기(12/22 David: 소식 칸 대신): 사람들이 남긴 글만. 내가 고른 배역과 배우, 직접 쓴 글, 이유만 고른 글 순. 끝에는 내 글을 남기는 카드 */
 if(TK2.f==='fan'){const g=c=>c.w?0:tk2Ops(c.x)?3:tk2Why(c.x)?2:1;return [...tk2Space(tk2All(T,[]).filter(c=>c.k==='t').sort((a,b)=>g(a)-g(b))),{k:'e',x:{id:'end'}}]}
 if(TK2.f==='fav'){const seen=new Set();const ft=T.filter(c=>!tk2Hid(c,TKH.h0)).filter(({x})=>hasA(x.cand)||hasA(x.body)||hasW(x.title)).filter(({x})=>{if(seen.has(x.tid))return false;seen.add(x.tid);return true});
  const fn=N.filter(c=>tk2Names(c).some(n=>F.a.includes(n))||(c.g||[c.x]).some(y=>hasW(y.title)));const out=[];let a=0,b=0;while(a<fn.length||b<ft.length){if(a<fn.length)out.push(fn[a++]);if(b<ft.length)out.push(ft[b++])}const sp=tk2Space(out);if(TK2_FIND&&sp.length)sp.push({k:'s',x:{id:'find'}});return sp}
 if(TK2_MINE)return tk2All(T,N);
 const out=[];let ti=0,ni=0;while(ti<T.length||ni<N.length){for(let j=0;j<2&&ti<T.length;j++)out.push(T[ti++]);if(ni<N.length)out.push(N[ni++])}return out}
/* 팬 이야기 끝(비었으면 첫 장): 최근에 고른 배역 가운데 아직 내 글이 없는 배역 세 개. 고른 배역이 없으면 캐스팅으로 */
function tk2EHTML(i){const nick=typeof PROF!=='undefined'&&PROF&&PROF.nickname,L=[];for(const v of TK2.me){if(L.length>=3)break;if(!TK2.mt.some(x=>+x.rid===v.r&&(x.own||(nick&&x.nick===nick))))L.push(v)}
 return `<article class="tk2-c tk2-s" data-i="${i}" data-k="e"><h2>${i||TKH.s.size?'다음 이야기를 남겨 볼까요?':'첫 이야기를 남겨 볼까요?'}</h2>
 ${L.length?`<div class="tk2-el">${L.map(v=>{const p=c2Ph(v.nm);return `<button type="button" data-act="tk2ew" data-rid="${+v.r}" data-go="#${esc(v.tid)}/talk"><span class="ph"${p?` style="background-image:url('${esc(p)}')"`:''}>${p?'':esc(v.nm[0]||'')}</span><span><b>${esc(dnS(v.nm))}</b><small>《${esc(v.title)}》 ${esc([nwVer({id:v.tid}),chS(v.ch)+' 역'].filter(Boolean).join(' '))}</small></span><em>이유 남기기 ›</em></button>`}).join('')}</div>`:'<a class="ds-btn" href="#cast">배역 고르러 가기</a>'}</article>`}
function tk2Card(c,i){if(c.k==='s')return tk2SHTML(i);if(c.k==='e')return tk2EHTML(i);const {k,x}=c,G=c.g||[x],bg=c.ph?`<i class="tk2-bg${c.po?' tk2-po':''}" style="background-image:url('${esc(c.ph)}')"></i>`:`<i class="tk2-bg tk2-nob">${TK2_IC[k==='n'?'news':'talk']}</i>`;
 const top=`${bg}<span class="tk2-ch">${esc(tk2Kind(c))}</span>`,my=c.w?`<i class="tk2-my">${esc(c.w)}</i>`:'',pan=k==='n'?'':`<a href="#${esc(x.tid)}" aria-label="《${esc(x.title)}》 판으로"><span>${TK2_IC.pan}</span>판 보기</a>`;
 if(k==='m')return `<article class="tk2-c" data-act="tk2card" data-i="${i}" data-k="m" data-rid="${+x.r}" data-go="#${esc(x.tid)}/talk">${top}
  <div class="tk2-tx">${tk2Head(c)}<b>내가 ${esc(jj(dnS(x.nm),'을','를'))} 골랐어요</b><i>이 배역에는 아직 이야기가 없어요. 왜 골랐는지 첫 한 줄을 남겨 보세요</i></div>
  <nav class="tk2-side">${pan}</nav></article>`;
 if(k==='t'){const why=tk2Why(x),nk=x.nick||'익명';
  return `<article class="tk2-c" data-act="tk2card" data-i="${i}" data-k="t" data-go="#${esc(x.tid)}/talk">${top}
  <div class="tk2-tx">${tk2Head(c)}${why?`<b>${esc(nk)} 님이 ${esc(jj(dnS(x.cand),'을','를'))} 골랐어요</b><small class="tk2-rs">${esc(why)}</small>`:`<b>${esc(x.body)}</b>`}<i>${why?'':esc(nk)+(tk2Ops(x)?', ':' 님, ')}${tk2Ago(x.at)}${+x.up?`, 공감 ${fmt(+x.up)}`:''}${+x.replies?`, 답글 ${fmt(+x.replies)}`:''}</i>${my}</div>
  <nav class="tk2-side"><a href="#${esc(x.tid)}/talk" aria-label="이 이야기 열기"><span>${TK2_IC.talk}</span>${+x.replies?fmt(+x.replies):'답글'}</a>${pan}</nav></article>`}
 const src=tk2Src(x.source);/* 12/22 David: 언론사와 기사 수는 사진 위에 쓰지 않음(누르면 뜨는 창의 원문 목록에만) */
 return `<article class="tk2-c tk2-n" data-act="tk2card" data-i="${i}" data-k="n" data-id="${x.id}">${top}
  <div class="tk2-tx">${tk2Head(c)}<b>${esc(x.title)}</b><i>${esc(src)}${x.pub?`, ${tk2Ago(x.pub)}`:''}</i>${my}</div>
  <nav class="tk2-side"><button data-act="tk2nw" data-id="${x.id}" aria-label="소식 보기"><span>${TK2_IC.news}</span>보기</button></nav></article>`}
/* 사진: 바로 앞 카드와 같은 사진이 이어지지 않게. 대표 기사 사진, 묶음 속 다른 기사 사진, 그 소식의 주인공 배우(내가 고른 배우와 내 최애 먼저), 작품 포스터, 묶음 속 다른 기사의 주인공 순 */
function tk2Po(x){return x.poster?String(x.poster).replace(/\/w(92|154|185|342)\//,'/w500/'):''}
/* 12/23 David(《듄: 파트 3》 소식의 그림이 비어 있음): 기사 사진도 배우 사진도 없으면 그 작품 포스터. 열린 판, 제목에 이름이 든 판, 제목이 정확히 같은 TMDB 작품(c3Po, 이 기기에 7일) 순. 찾는 중이면 다음 그리기 때 채워짐 */
function tk2WkPo(c){const n=t=>String(t||'').normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase(),T=(TOPICS||[]).filter(t=>hubPoster(t)),G=c.g||[c.x],ttl=G.map(y=>n(y.title)).join('|');
 const ids=new Set(G.flatMap(y=>[y.tid,...(y.topics||[]).map(t=>t&&t.id)])),o=T.find(t=>ids.has(t.id))||T.filter(t=>n(t.title).length>=4&&ttl.includes(n(t.title))).sort((a,b)=>n(b.title).length-n(a.title).length)[0];
 if(o)return tk2Po({poster:hubPoster(o)});
 const W=tk2Works(c);G.forEach(y=>{for(const m of String(y.title||'').matchAll(/['\u2018〈《]([^'\u2018\u2019〈〉《》]{2,20})['\u2019〉》]/g))W.push(m[1])});
 for(const w of [...new Set(W)].slice(0,3)){const u=typeof c3Po==='function'?c3Po(w):'';if(u===null)return '';if(u&&!u.startsWith('data:')&&!TK2.bad.has(u))return u}return ''}
/* 열리지 않는 사진(지워졌거나 막힌 기사 사진)은 기억해 두고 다음 후보로 */
function tk2Probe(L){for(const {ph:u} of L)if(u&&!TK2.seen.has(u)){TK2.seen.add(u);const go=n=>{const im=new Image();im.onerror=()=>{/* 잠깐 끊긴 것과 구분: 1.5초 뒤 한 번 더, 오프라인이면 나중에 다시 */if(navigator.onLine===false){TK2.seen.delete(u);return}if(n)TK2.bad.add(u);else setTimeout(()=>go(1),1500)};im.src=u};go(0)}}
function tk2Photos(L){let prev='';const ok=u=>u&&!TK2.bad.has(u);for(const c of L){if(c.k==='s'||c.k==='e')continue;let cand,wp='';
  if(c.k!=='n'){/* 배우를 고른 글은 그 배우 사진, 없거나 바로 앞과 같으면 포스터 */const n=c.k==='m'?c.x.nm:TK2_MINE&&(c.x.cand||c.x.person);cand=[n?c2Ph(n):'',tk2Po(c.x)].filter(ok);if(!cand.length)cand=[wp=tk2WkPo(c)].filter(ok)}
  else{const G=c.g||[c.x];cand=[...new Set([c.x.thumb,...G.map(y=>y.thumb),...tk2Pic(c).a.map(n=>c2Ph(n))])].filter(ok);if(!cand.some(p=>p!==prev))cand.push(...[wp=tk2WkPo(c)].filter(ok));if(!cand.some(p=>p!==prev))cand.push(...tk2Pic(c).b.map(n=>c2Ph(n)).filter(ok))}
  /* 바로 앞 장과 같은 사진은 피하되, 그것뿐이면 비워 두지 않고 씀 */c.ph=cand.find(p=>p!==prev)||cand[0]||'';/* 포스터는 얼굴을 당겨 자르지 않고 전체(live_photo.js PF_SKIP .tk2-po) */c.po=!!c.ph&&(c.ph===tk2Po(c.x)||c.ph===wp);prev=c.ph}
 return L}
function tk2Paint(){const hub=document.getElementById('hub');if(!hub)return;/* 카드를 미는 동안에는 다시 그리지 않음 */if(TKH.g&&TKH.g.on){if(TKH.g.c.isConnected)return;TKH.g=null}let w=document.getElementById('tk2');
 if(!w){hub.insertAdjacentHTML('afterbegin',`<section id="tk2" class="tk2"><nav class="tk2-seg ds-well" role="tablist"></nav><div class="tk2-pg" tabindex="0"></div><div class="tk2-cnt"></div><button class="tk2-w" data-act="tk2w">이야기 남기기</button></section>`);w=document.getElementById('tk2');
  w.querySelector('.tk2-pg').addEventListener('scroll',tk2Idx,{passive:true});TK2.key=''}
 const seg=TK2_F.map(([k,l])=>`<button role="tab" data-act="tk2f" data-k="${k}" class="${k===TK2.f?'on':''}" aria-selected="${k===TK2.f}">${l}</button>`).join('');const s=w.querySelector('.tk2-seg');if(s.innerHTML!==seg)s.innerHTML=seg;
 const pgx=w.querySelector('.tk2-pg');if(pgx&&!pgx.firstElementChild)TK2.key='';/* 허브가 다시 그려져 새 칸이 비었으면 다시 채움 */
 const L=TK2.L=TK2.rdy?tk2Photos(tk2List()):[];const key=TK2.f+'|'+(TK2.f==='fan'?TK2.me.map(v=>v.r+v.nm+(c2Ph(v.nm)?1:0)).join()+TK2.mt.length:'')+'|'+(TK2.rdy?'':'wait')+L.map(c=>c.k+(c.x.id||c.x.tid+c.x.at)+(c.g&&c.g.length>1?'x'+c.g.length:'')+'@'+(c.ph||'')+(c.w||'')).join(',');
 if(key!==TK2.key){TK2.key=key;const ids=L.map(c=>c.k+c.x.id),cur=TK2.go||TK2.ids[TK2.i];/* 읽던 카드가 있으면 순서가 바뀌어도 그 카드에 머묾 */if((TK2.i>0||TK2.go)&&TK2.f===TK2.lf&&cur){const at=ids.indexOf(cur);if(at>=0)TK2.i=at}TK2.go=null;TK2.ids=ids;const pg=w.querySelector('.tk2-pg');
  pg.innerHTML=L.length?L.map(tk2Card).join(''):!TK2.rdy?'<div class="tk2-e"><p>이야기를 불러오고 있어요</p></div>':TK2_FIND&&TK2.f==='fav'?tk2SHTML(0):TK2.err?'<div class="tk2-e"><b>이야기를 불러오지 못했어요</b><button type="button" class="ds-btn" data-act="tk2re">다시 불러오기</button></div>':TKH.s.size&&((IATK.d||[]).length||(NW.d||[]).length)?'<div class="tk2-e"><b>지금 올라온 이야기는 다 봤어요</b><a class="ds-btn" href="#cast">캐스팅하러 가기</a></div>':`<div class="tk2-e"><b>첫 이야기를 남겨 볼까요?</b><a class="ds-btn" href="#cast">캐스팅하러 가기</a></div>`;
  if(TK2.f!==TK2.lf){pg.scrollTop=0;TK2.i=0;TK2.lf=TK2.f}else pg.scrollTop=TK2.i*(pg.clientHeight||0);TK2.n=L.length;tk2Probe(L)}
 tk2Idx();tk2Fit()}
/* 판 이야기로. 내 캐스팅 카드면 판이 다 열린 뒤 글 주제를 그 배역으로 맞춤 */
function tk2Go(c){const h=c.dataset.go.replace(/^#/,''),rid=+c.dataset.rid||0,tid=h.replace(/\/talk$/,'');hashGo(h);if(!rid)return;const t0=Date.now();
 (function w(){if(SEL===tid&&D&&TTAB==='talk'&&document.querySelector(`#tfTag option[value="r${rid}"]`)){setTTab('talk','r'+rid);return}if(Date.now()-t0<12e3&&location.hash.includes(tid))setTimeout(w,250)})()}
function tk2Idx(){const w=document.getElementById('tk2');if(!w)return;const pg=w.querySelector('.tk2-pg');if(!pg.clientHeight)return;/* 다른 화면으로 가려진 동안에는 읽던 자리를 지움 없이 둠 */const h=pg.clientHeight;TK2.i=Math.round(pg.scrollTop/h);
 const t=TK2.n?`${Math.min(TK2.i+1,TK2.n)} / ${TK2.n}${TK2.i===0&&TK2.n>1?(typeof dt2On==='function'&&dt2On()?', 아래로 내리면 다음 이야기':', 위로 밀면 다음 장')+(TK2_SW&&!(typeof dt2On==='function'&&dt2On())?', 옆으로 밀면 숨기기':''):''}`:'';const n=w.querySelector('.tk2-cnt');if(n.textContent!==t)n.textContent=t;
 const c=pg.querySelector(`.tk2-c[data-i="${TK2.i}"]`);const b=w.querySelector('.tk2-w');/* 빈 화면은 가운데 버튼 하나만, 찾기 칸은 버튼 없음 */const hd=!c||c.dataset.k==='s'||c.dataset.k==='e';if(b.hidden!==hd){b.hidden=hd;setTimeout(tk2Fit,0)}if(hd)return;let l=!c?'캐스팅하러 가기':c.dataset.k==='m'?'고른 이유 남기기':'이 판에 이야기 남기기';if(c&&c.dataset.k==='n'){const g=tk2NewsGo(c.dataset.id);l=g?g.l:'소식 자세히 보기'}if(b.textContent!==l)b.textContent=l}
function tk2Fit(){const w=document.getElementById('tk2');if(!w)return;const pg=w.querySelector('.tk2-pg');const tb=document.getElementById('tabbar');
 const r=tb&&tb.getBoundingClientRect();const bot=r&&r.height?Math.max(innerHeight-r.top,r.height)+26:108;const top=pg.getBoundingClientRect().top;const below=(w.querySelector('.tk2-cnt').offsetHeight||0)+(w.querySelector('.tk2-w').offsetHeight||0)+(w.querySelector('.tk2-w').hidden?8:16);
 const h=Math.max(260,Math.round(innerHeight-top-bot-below));if(pg.style.height!==h+'px')pg.style.height=h+'px'}
function tk2NewsGo(id){const x=tk2NewsAll().find(y=>String(y.id)===String(id));if(!x)return null;const t=(x.topics||[]).find(t=>t&&(TOPICS||[]).some(o=>o.id===t.id));if(t)return {h:t.id+'/talk',l:nwVer(t)?`《${t.title}》 ${nwVer(t)}에 이야기 남기기`:'이 작품 판에 이야기 남기기'};const ns=x.names||[],n=ns.find(n=>TK2.me.some(v=>v.nm===n))||ns.find(n=>((TK2.fav||{}).a||[]).includes(n))||ns[0];if(n)return {h:'a/'+encodeURIComponent(n),l:jj(n,'이','가')+' 나온 소식, 팬들과 이야기하기'};return null}
function tk2News(id,cc){const x=(cc&&cc.x)||tk2NewsAll().find(y=>String(y.id)===String(id));if(!x||typeof nwSheet!=='function')return;nwSheet(x);
 const c=cc||tk2Group(tk2NewsAll()).find(c=>c.x===x);if(!c||!c.g||c.g.length<2)return;const pan=document.querySelector('.nw-sheet .nw-pan');if(!pan)return;
 /* 묶인 기사는 언론사별 원문(반드시 go 경유, 클릭 기록) */
 const gu=y=>`${SB_URL}/functions/v1/go?p=news&k=news&u=${encodeURIComponent(y.url)}&s=${encodeURIComponent(SID)}&pg=talk`;
 const o=pan.querySelector('.nw-orig');const h=`<div class="nw-acts tk2-srcs"><small>언론사별 원문 ${fmt(c.g.length)}건</small>${c.g.filter(y=>y.url).map(y=>`<a class="tk2-sl" href="${esc(gu(y))}" target="_blank" rel="noopener"><b>${esc(tk2Src(y.source)||'외부 사이트')}</b><span>${esc(y.title)}</span></a>`).join('')}</div>`;
 if(o)o.outerHTML=h;else pan.insertAdjacentHTML('beforeend',h);try{track('tk2_grp_open',{m:{id:x.id,n:c.g.length}})}catch(e){}}
let TK2_LD=0;
document.addEventListener('click',e=>{if(e.target.closest('[data-act="tk2re"]')){e.preventDefault();TK2.rdy=false;TK2.err=0;IATK.at=0;TK2_LD=0;tk2Paint()}});
function tk2Tick(){const on=tk2On();document.documentElement.classList.toggle('tk2on',on);if(!on){TK2.was=false;return}
 /* 다른 화면에서 돌아오면 새로 받고 다시 그림(방금 쓴 글, 새 최애) */tk2HideLoad();if(!TK2.was){TK2.was=true;TKH.h0=new Set(TKH.s);tk2Un(false);const pg=document.querySelector('#tk2 .tk2-pg');if(pg&&TK2.i)pg.scrollTop=TK2.i*pg.clientHeight;if(TK2.rdy){TK2_LD=0;TK2.meAt=0;TK2.favAt=0;IATK.at=0;}}
 if(Date.now()-TK2_LD>30e3||(TK2_MINE&&TK2.rdy&&TK2.sig!==null&&tk2Sig()!==TK2.sig&&Date.now()-TK2_LD>2e3)){TK2_LD=Date.now();/* 받기가 늦으면 6초 뒤에는 받은 것만으로 */setTimeout(()=>{TK2.rdy=true},6e3);const wid=TK2.wid;tk2Data().catch(()=>{}).then(()=>{if(wid&&wid===TK2.wid)TK2.wd=1;TK2.rdy=true;if(tk2On())tk2Paint()})}
 tk2Paint();tk2Open()}
/* 배우 페이지나 리그에서 누른 소식(NW.open)은 이 화면이 뜬 뒤 바로 시트로 */
function tk2Open(){const id=NW.open;if(!id)return;const x=[NW.d,NW.ac,NW.acf,TK2.raw].flatMap(l=>l||[]).find(y=>String(y.id)===String(id));if(!x){/* 받아 둔 목록에 없으면 소식을 한 번 새로 받아 본 뒤에 포기 */if(TK2.wid!==id){TK2.wid=id;TK2.wd=0;NW.at=0;TK2_LD=0}else if(TK2.wd){NW.open=null;TK2.wid=null}return}NW.open=null;TK2.wid=null;setTimeout(()=>{if(tk2On())nwSheet(x)},60)}
/* 12/23 David(탭을 누르면 옛 화면이 잠깐 보임): 예전 이야기 화면은 그리지도, 그 데이터를 받지도 않음. 탭을 누른 그 순간 새 피드를 그리고, 떠날 때도 바로 표시를 지움(docs/rules/2026-12-23-talk-no-old.md) */
if(TK2_ON){hubRender=function(){if(tk2On())tk2Tick()};talkMount=async function(){if(tk2On())tk2Tick()};newsMount=async function(){};
 const f=applyView;applyView=function(){const r=f.apply(this,arguments);document.documentElement.classList.toggle('tk2on',tk2On());return r}}
if(TK2_ON){setInterval(()=>{if(!document.hidden)tk2Tick()},700);addEventListener('resize',()=>tk2On()&&tk2Fit())}
addEventListener('click',e=>{if(!TK2_ON)return;
 const sg=e.target.closest('#tk2 [data-tk2s]');if(sg){e.preventDefault();e.stopPropagation();tk2SGo(sg);return}
 const sd=e.target.closest('#tk2 [data-act="tk2del"]');if(sd){e.preventDefault();e.stopPropagation();tk2SDel(sd);return}
 if(e.target.closest('#tk2 [data-act="tk2find"]')){e.preventDefault();e.stopPropagation();tk2SFind();return}
 const ew=e.target.closest('#tk2 [data-act="tk2ew"]');if(ew){e.preventDefault();e.stopPropagation();try{track('tk2_write',{m:{k:'end'}})}catch(x){}tk2Go(ew);return}
 if(e.target.closest('#tk2 .tk2-s'))return;
 const f=e.target.closest('[data-act="tk2f"]');if(f){e.preventDefault();TK2.f=f.dataset.k;TKH.h0=new Set(TKH.s);tk2Un(false);try{sessionStorage.setItem('dc_tk2f',TK2.f)}catch(x){}tk2Paint();try{track('tk2_f',{m:{k:TK2.f}})}catch(x){}return}
 const wb=e.target.closest('[data-act="tk2w"]');if(wb){e.preventDefault();const c=document.querySelector(`#tk2 .tk2-c[data-i="${TK2.i}"]`);try{track('tk2_write',{m:{k:c?c.dataset.k:'none'}})}catch(x){}
  if(!c){hashGo('cast');return}if(c.dataset.k==='n'){const g=tk2NewsGo(c.dataset.id);if(g){hashGo(g.h)}else tk2News(c.dataset.id);return}tk2Go(c);return}
 const nb=e.target.closest('#tk2 [data-act="tk2nw"]');if(nb){e.preventDefault();tk2News(nb.dataset.id);return}
 const card=e.target.closest('#tk2 .tk2-c');if(card&&!e.target.closest('a,button')){e.preventDefault();if(card.dataset.k==='n'){tk2News(card.dataset.id)}else tk2Go(card);try{track('tk2_open',{m:{k:card.dataset.k}})}catch(x){}}},true);
/* 작품 제안판은 탐색으로: "열린 판 모두 보기" 시트 맨 아래 입구 */
document.addEventListener('click',e=>{if(!TK2_ON||!e.target.closest('[data-act="c2allsh"]'))return;
 setTimeout(()=>{const b=document.querySelector('#dSheet .dsh-b');if(b&&!b.querySelector('.tk2-pp'))b.insertAdjacentHTML('beforeend','<a class="tk2-pp" href="#props" data-act="dshx"><b>보고 싶은 작품이 없나요?</b><span>작품 제안판에 올리면 공감이 모인 작품부터 판이 열려요 ›</span></a>')},60)});
