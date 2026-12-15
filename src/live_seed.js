/* ===== 12/15 David: 배우 하나, 배역 하나, 작품 하나로 시작 (329) =====
   두 갈래 시작(#fstart) 첫 화면의 주 버튼. 1 배우(fan_actor_suggest, people_search) 2 배역(16 결 대표 배역 RTREP) 3 작품(열린 판)
   → "캐스티가 읽은 내 취향" → seed_deck(배우 후보 배역 a, 고른 작품 배역 w, 같은 결 배역 r을 번갈아)으로 첫 덱.
   각 카드에는 왜 이 배역인지 캐스티 메모. 고른 세 개는 기기(dc_seed)에, 로그인했으면 taste_seed_set으로 계정 취향(src seed)에.
   배우와 작품은 내 최애(favAdd)에도. 공개 정보만 씀(득표 없음) */
const SD={on:false,pid:0,name:'',rt:'',tid:'',title:'',rows:null};
const SD_RT=['WLMG','WLMA','WLPG','WLPA','WDMG','WDMA','WDPG','WDPA','CLMG','CLMA','CLPG','CLPA','CDMG','CDMA','CDPG','CDPA'];
function sdLoad(){try{return JSON.parse(localStorage.getItem('dc_seed')||'null')}catch(e){return null}}
function sdSave(){try{localStorage.setItem('dc_seed',JSON.stringify({pid:SD.pid,name:SD.name,rt:SD.rt,tid:SD.tid,title:SD.title,at:Date.now()}))}catch(e){}}
function sdRep(c){try{return (typeof RTREP!=='undefined'&&RTREP[c])||null}catch(e){return null}}
function sdRtName(c){try{return (typeof RT16!=='undefined'&&RT16[c])||''}catch(e){return ''}}
function sdRtDesc(c){try{return (typeof RTDESC!=='undefined'&&RTDESC[c])||''}catch(e){return ''}}
function sdSteps(n){return `<div class="sd-steps" aria-label="세 개 중 ${n}번째">${[1,2,3].map(i=>`<i class="${i<n?'d':i===n?'on':''}"></i>`).join('')}</div>`}
/* 첫 화면: 세 개 고르기를 맨 위 주 버튼으로, 두 갈래는 아래 작은 줄로 */
function sdHome(ov){const sg=FS.sug||[],hot=fsHot().filter(t=>fsPo(t)).slice(0,1),rp=sdRep('WLMG');
 ov.innerHTML=`<div class="fs-in">${fsTop(false)}
 <h1>세 개만 골라 주세요</h1><p class="fs-sub">좋아하는 배우 하나, 끌리는 배역 하나, 아끼는 작품 하나. 캐스티가 그걸로 오늘의 대본을 골라 둘게요.</p>
 <button class="sd-main" data-act="sd-go"><span class="sd-3"><i${sg[0]?fsPh(sg[0].name):''}><em>배우</em></i><i${rp?fsBg('https://image.tmdb.org/t/p/w342/'+rp[2]+'.jpg'):''}><em>배역</em></i><i${hot[0]?fsBg(fsPo(hot[0])):''}><em>작품</em></i></span><b>세 개 골라 시작하기</b><small>1분이면 끝나요</small></button>
 <div class="sd-or"><span>바로 하나만으로</span></div>
 <div class="sd-two"><button data-act="fs-go" data-k="actor">좋아하는 배우로</button><button data-act="fs-go" data-k="work">좋아하는 작품으로</button></div>
 <div class="fs-sp"></div><button class="fs-browse" data-act="fs-x">아직 모르겠어요, 오늘의 배역 구경할게요</button></div>`;
 if(!FS.sug)fsSug().then(()=>{if(FS.k==='home'&&!SD.on&&document.getElementById('fstart'))fsPaint('home')})}
function sdRole(ov){ov.innerHTML=`<div class="fs-in">${fsTop(true,'끌리는 배역 하나')}${sdSteps(2)}
 <p class="fs-sub">이런 배역이라면 내가 캐스팅해 보고 싶다, 싶은 걸 하나 골라요.</p>
 <div class="sd-rg">${SD_RT.map(c=>{const p=sdRep(c);if(!p)return '';return `<button class="sd-rl${SD.rt===c?' on':''}" data-act="sd-rt" data-c="${c}"><span${fsBg('https://image.tmdb.org/t/p/w342/'+p[2]+'.jpg')}></span><b>${esc(p[1])}</b><small>《${esc(p[0])}》</small></button>`}).join('')}</div>
 <button class="fs-browse" data-act="sd-rt" data-c="">잘 모르겠어요, 넘길게요</button></div>`}
function sdRead(ov){const nm=SD.name?dnS(SD.name):'',p=sdRep(SD.rt),rows=SD.rows;
 const L=[];if(nm)L.push(`<li><span class="sd-mi"${fsPh(SD.name)}></span><p><b>${esc(nm)}</b> 팬이라면, ${esc(fsJo(nm,'이','가'))} 후보로 오른 배역부터 먼저 보여 드려요</p></li>`);
 if(p)L.push(`<li><span class="sd-mi po"${fsBg('https://image.tmdb.org/t/p/w185/'+p[2]+'.jpg')}></span><p><b>${esc(p[1])}</b>에 끌렸다면 <b>${esc(sdRtName(SD.rt))}</b> 결이에요. ${esc(sdRtDesc(SD.rt))}. 같은 결 배역을 다른 작품에서 골라 왔어요</p></li>`);
 if(SD.title)L.push(`<li><span class="sd-mi po"${fsBg(fsPo((TOPICS||[]).find(t=>t.id===SD.tid)||{}))}></span><p>《${esc(SD.title)}》의 빈자리부터 채워 봐요</p></li>`);
 ov.innerHTML=`<div class="fs-in">${fsTop(true,'캐스티가 읽은 내 취향')}${sdSteps(4)}
 <ul class="sd-read">${L.join('')||'<li><p>고른 게 없어서 오늘의 배역으로 시작할게요</p></li>'}</ul>
 ${rows==null?'<p class="fs-wait sd-wait">대본 더미에서 고르는 중이에요</p>':rows.length?`<p class="sd-cnt">이 세 가지로 고른 배역 <b>${rows.length}곳</b></p>`:'<p class="sd-cnt">지금 열린 판에는 딱 맞는 배역이 없어요. 오늘의 배역으로 시작할게요</p>'}
 <div class="fs-sp"></div><button class="b buy big sd-start" data-act="sd-start"${rows==null?' disabled':''}>${rows&&rows.length?'이 취향으로 캐스팅 시작':'오늘의 배역으로 시작'}</button>
 <p class="sd-note">고른 세 개는 언제든 나 탭에서 바꿀 수 있어요</p></div>`}
(function(){const fp=fsPaint;fsPaint=function(k){const ov=document.getElementById('fstart');const kk=k||FS.k;
  if(ov&&kk==='home'&&!SD.on){FS.k='home';sdHome(ov);return}
  if(ov&&kk==='sd-role'){FS.k=kk;sdRole(ov);return}
  if(ov&&kk==='sd-read'){FS.k=kk;sdRead(ov);return}
  const r=fp.apply(this,arguments);
  if(SD.on&&ov&&(kk==='actor'||kk==='work')){const b=ov.querySelector('.fs-top b');if(b)b.textContent=kk==='actor'?'좋아하는 배우 하나':'아끼는 작품 하나';
   const top=ov.querySelector('.fs-top');if(top&&!ov.querySelector('.sd-steps'))top.insertAdjacentHTML('afterend',sdSteps(kk==='actor'?1:3));
   if(!ov.querySelector('.sd-skip'))ov.querySelector('.fs-in').insertAdjacentHTML('beforeend',`<button class="fs-browse sd-skip" data-act="sd-skip" data-k="${kk}">잘 모르겠어요, 넘길게요</button>`);
   const bk=ov.querySelector('.fs-bk');if(bk){bk.dataset.act='sd-back';bk.dataset.k=kk}}
  return r}})();
async function sdFetch(){SD.rows=null;const rows=await rpc('seed_deck',{p_pid:SD.pid||null,p_rtype:SD.rt||null,p_tid:SD.tid||null,p_lim:8}).catch(()=>[])||[];
 const P=(typeof pend==='function'?pend():[]).map(p=>+p.rid);SD.rows=rows.filter(x=>!P.includes(+x.rid));if(FS.k==='sd-read')fsPaint('sd-read')}
async function sdStart(){const rows=SD.rows||[];sdSave();
 try{if(SD.pid&&typeof favAdd==='function')favAdd('a',SD.pid,SD.name);if(SD.tid&&typeof favAdd==='function')favAdd('w',SD.tid,SD.title)}catch(e){}
 sdPush();try{track('sd_start',{m:{pid:SD.pid||0,rt:SD.rt,t:SD.tid,n:rows.length}})}catch(e){}
 if(!rows.length){SD.on=false;fsClose();fsToDeck();return}
 const L=await Promise.all(rows.map(x=>rpc('vote_deck',{lim:1,want:x.tid}).then(d=>(d||[]).find(t=>t.id===x.tid)).catch(()=>null)));
 const deck=L.map((t,i)=>{const x=rows[i];if(!t)return null;const rr=(t.roles||[]).filter(r=>+r.id===+x.rid&&!r.mine);if(!rr.length)return null;
  const cid=x.cid&&(rr[0].cands||[]).some(c=>+c.id===+x.cid)?+x.cid:null;if(x.why==='a'&&!cid)return null;
  if(!t.poster&&!t.vposter&&typeof c2GenPoster==='function'){const tt=(TOPICS||[]).find(y=>y.id===t.id)||t;t.vposter=t.poster=c2GenPoster(tt)}
  return Object.assign({},t,{roles:rr,_fs:1,_sd:x.why,_rid:+x.rid,_cid:cid})}).filter(Boolean);
 if(!deck.length){SD.on=false;fsClose();fsToDeck();return}
 try{await loadNames(deck.flatMap(t=>t.roles.flatMap(r=>[...(r.orig?[r.orig]:[]),...(r.cands||[]).map(c=>c.name)])))}catch(e){}
 if(!FS.on)FS.keep={deck:DECK,di:DI,dr:DR};FS.on=true;FS.seed=true;FS.pid=SD.pid||0;FS.name=SD.name||'';FS.n=deck.length;DECK=deck;DI=0;DR=0;if(typeof HC!=='undefined'){HC.key='';HC.voted=false;HC.confirm=false}
 try{if(SD.pid&&typeof ancSet==='function')ancSet('a',SD.pid,SD.name);else if(SD.tid&&typeof ancSet==='function')ancSet('w',SD.tid,SD.title)}catch(e){}
 SD.on=false;fsClose();document.body.classList.add('fs-play');fsHud();fsToDeck();setTimeout(()=>{try{if(DECKV)renderDeck()}catch(e){}},60)}
/* 계정 취향으로: 로그인했으면 바로, 아니면 로그인한 뒤 한 번 */
function sdPush(){const s=sdLoad();if(!s||typeof USER==='undefined'||!USER||!USER.id)return;const key='dc_seed_up_'+USER.id;try{if(localStorage.getItem(key)===String(s.at))return}catch(e){}
 rpc('taste_seed_set',{p_pid:s.pid||null,p_rtype:s.rt||null,p_tid:s.tid||null}).then(r=>{if(r&&(r.ok||r.skip))try{localStorage.setItem(key,String(s.at))}catch(e){}}).catch(()=>{})}
setInterval(()=>{if(!document.hidden)try{sdPush()}catch(e){}},8000);
/* 덱 위 진행 줄과 캐스티 메모: 이 카드가 왜 왔는지 */
function sdWhy(t){if(!t||!t._sd)return '';const nm=SD_last().name?dnS(SD_last().name):'';
 if(t._sd==='a')return nm?`${esc(fsJo(nm,'이','가'))} 후보로 오른 배역이에요. 가운데 카드가 ${esc(fsJo(nm,'이에요','예요'))}`:'';
 if(t._sd==='w')return `아끼는 작품 《${esc(t.title)}》의 빈자리예요`;
 if(t._sd==='r'){const s=SD_last(),rp=(sdRep(s.rt)||[])[1]||'',r=(t.roles||[])[0]||{};if(rp&&String(r.ch||'').includes(rp))return `고른 ${esc(rp)}, 이번엔 이 판에서 새 얼굴을 앉혀 봐요`;return `고른 ${esc(rp)}처럼 ${esc(sdRtName(s.rt))} 결 배역이에요`}return ''}
function SD_last(){return sdLoad()||{}}
(function(){const fh=fsHud;fsHud=function(){const r=fh.apply(this,arguments);if(!FS.on||!FS.seed)return r;const h=document.getElementById('fsHud');if(!h)return r;const me=h.querySelector('.fs-me');
  if(me){const ph=FS.name?`<span class="fs-mp"${fsPh(FS.name)}></span>`:'<span class="fs-mp sd-mp">3</span>';const html=ph+'<b>내 취향 덱</b>';if(me.dataset.sd!==html){me.dataset.sd=html;me.innerHTML=html}}return r}})();
(function(){const fe=fsEnd;fsEnd=function(){FS.seed=false;return fe.apply(this,arguments)}})();
(function(){if(typeof ancDeckHint!=='function')return;const f=ancDeckHint;ancDeckHint=function(){const r=f.apply(this,arguments);try{if(!(FS.on&&FS.seed))return r;const t=curTopic();const el=document.querySelector('#deck .hc .anc-hint');
  let w=sdWhy(t);
  if(el&&w){const p=el.querySelector('p');const html=`왜 이 배역? ${w}`;if(p&&p.dataset.sd!==html){p.dataset.sd=html;p.innerHTML=html}}
  if(t&&t._sd!=='a')document.body.classList.remove('anc-noai')}catch(e){}return r}})();
/* 끝 화면: 세 개로 고른 덱이면 문구를 바꿈 */
(function(){const fd=fsDone;fsDone=function(box){const r=fd.apply(this,arguments);try{if(FS.seed){const h=box.querySelector('h2');if(h)h.innerHTML=`내 취향 덱,<br>${FS.n}곳을 다 둘러봤어요`;const m=box.querySelector('[data-act="fs-more"]');if(m){m.dataset.act='sd-again';m.textContent='세 개 다시 골라 볼래요'}}}catch(e){}return r}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="sd-"],#fstart [data-act="fs-actor"],#fstart [data-act="fs-work"]');if(!b)return;const a=b.dataset.act;
 if((a==='fs-actor'||a==='fs-work')&&!SD.on)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(a==='sd-go'||a==='sd-again'){if(a==='sd-again'){try{fsEnd()}catch(x){}fsOpen('home')}SD.on=true;SD.pid=0;SD.name='';SD.rt='';SD.tid='';SD.title='';SD.rows=null;FS.q='';FS.res=null;fsPaint('actor');try{track('sd_open')}catch(x){}return}
 if(a==='fs-actor'){SD.pid=+b.dataset.pid;SD.name=b.dataset.n||'';FS.q='';FS.res=null;fsPaint('sd-role');return}
 if(a==='sd-rt'){SD.rt=b.dataset.c||'';FS.q='';FS.res=null;fsPaint('work');return}
 if(a==='fs-work'){SD.tid=b.dataset.id;const t=(TOPICS||[]).find(x=>x.id===SD.tid);SD.title=t?t.title:(b.querySelector('b')||{}).textContent||'';fsPaint('sd-read');sdFetch();return}
 if(a==='sd-skip'){FS.q='';FS.res=null;if(b.dataset.k==='actor'){SD.pid=0;SD.name='';fsPaint('sd-role')}else{SD.tid='';SD.title='';fsPaint('sd-read');sdFetch()}return}
 if(a==='sd-back'){const k=b.dataset.k;FS.q='';FS.res=null;if(k==='actor'){SD.on=false;fsPaint('home')}else fsPaint('sd-role');return}
 if(a==='sd-start'){if(b.disabled)return;b.disabled=true;sdStart();return}},true);
/* 끌리는 배역과 읽은 취향 화면의 뒤로 */
document.addEventListener('click',e=>{const b=e.target.closest('#fstart .fs-bk');if(!b||!SD.on||b.dataset.act==='sd-back')return;e.preventDefault();e.stopImmediatePropagation();FS.q='';FS.res=null;
 if(FS.k==='sd-role')fsPaint('actor');else if(FS.k==='sd-read')fsPaint('work');else{SD.on=false;fsPaint('home')}},true);
/* 창을 닫으면 세 개 고르기도 끝 */
document.addEventListener('click',e=>{if(e.target.closest('#fstart [data-act="fs-x"]'))SD.on=false},true);
