/* ===== 12/16 David: 첫 화면 "세 개만 골라 주세요" = 최애 배우, 최애 배역, 최애 작품 하나씩 (338) =====
   두 갈래 시작(#fstart)의 첫 화면은 이 흐름 하나만(좋아하는 배우로, 작품으로 버튼은 없앰). 단계마다 맨 위 검색, 그 아래 추천 5개(pick3_suggest:
   배우는 최근 7일 뉴스 언급, 배역은 판 화제 순위, 작품은 방영 중, 상영 중, 곧 공개(now_titles, Edge Function nowtitles) + 판 화제). 한 번 누르면 다음 단계.
   → 고른 세 개 확인 → seed_deck(배우 후보 배역 a, 고른 작품 배역 w, 같은 결 배역 r) 앞에 고른 배역(p)을 얹어 첫 덱.
   고른 세 개는 기기(dc_seed)에, 로그인했으면 taste_seed_set으로 계정 취향에. 배우와 작품(판이 있으면)은 내 최애(favAdd)에도. 공개 정보만 씀(득표 없음) */
/* 12/18 David: 유저 동선을 다시 짜는 동안 "세 개만 골라 주세요"(시작 화면 home, 세 단계, 확인 화면, 끝 화면 "세 개 다시 골라 볼래요")는 모두 숨김.
   시작 화면(fsOpen('home'))을 여는 자리는 덱(캐스팅)으로 보냄. 화제 판 이어 가기의 "좋아하는 배역으로"(배역 하나만, SD.solo)는 그대로. 되돌리기 SEED_ON=true */
const SEED_ON=false;
if(!SEED_ON){try{const st=document.createElement('style');st.textContent='[data-act="sd-again"],[data-act="sd-go"]{display:none!important}';document.head.appendChild(st)}catch(e){}}
const SD={full:{},fullBusy:{},pg:{},on:false,pid:0,name:'',aimg:'',rid:0,rch:'',rt:'',rtid:'',rtitle:'',rimg:'',tid:'',title:'',wkey:'',wimg:'',rows:null,rec:{},back:false};
function sdLoad(){try{return JSON.parse(localStorage.getItem('dc_seed')||'null')}catch(e){return null}}
function sdSave(){try{const o=SD.solo?(sdLoad()||{}):{};/* 배역 하나만 고른 때는 전에 고른 배우, 작품을 지우지 않음 */
 localStorage.setItem('dc_seed',JSON.stringify({pid:SD.pid||o.pid||0,name:SD.name||o.name||'',rt:SD.rt,rid:SD.rid,rch:SD.rch,tid:SD.tid||o.tid||'',title:SD.title||o.title||'',wkey:SD.wkey||o.wkey||'',at:Date.now()}))}catch(e){}}
function sdRep(c){try{return (typeof RTREP!=='undefined'&&RTREP[c])||null}catch(e){return null}}
function sdRtName(c){try{return (typeof RT16!=='undefined'&&RT16[c])||''}catch(e){return ''}}
function sdRtDesc(c){try{return (typeof RTDESC!=='undefined'&&RTDESC[c])||''}catch(e){return ''}}
const SD_K={'sd-a':['actor','최애 배우 하나','배우, 배역, 작품 이름','지금 뜨는 배우',1],'sd-r':['role','최애 배역 하나','배역, 배우, 작품 이름','지금 뜨거운 배역',2],'sd-w':['work','최애 작품 하나','작품, 배우, 배역 이름','지금 보는 작품',3]};
const sdRole=n=>String(n||'').trim();
function sdSteps(n){return `<div class="sd-dots" aria-label="세 개 중 ${n}번째">${[1,2,3].map(i=>`<i class="${i<n?'d':i===n?'on':''}"></i>`).join('')}</div>`}
function sdTopB(k,n){return `<header class="fs-top"><button class="fs-bk" data-act="sd-back" data-k="${k}" aria-label="이전으로">‹</button>${n?sdSteps(n):'<span></span>'}<button class="fs-x" data-act="fs-x" aria-label="닫기">✕</button></header>`}
/* 첫 화면: 세 개 고르기 하나만 */
function sdHome(ov){const a=(SD.rec.actor||[])[0],r=(SD.rec.role||[])[0],w=(SD.rec.work||[]).find(x=>!r||x.tid!==r.tid)||(SD.rec.work||[])[0];
 ov.innerHTML=`<div class="fs-in">${fsTop(false)}
 <h1>세 개만 골라 주세요</h1><p class="fs-sub">최애 배우 하나, 최애 배역 하나, 최애 작품 하나. 그걸로 오늘의 대본을 골라 둘게요.</p>
 <button class="sd-main" data-act="sd-go"><span class="sd-3"><i${a?fsBg(a.img):''}><em>배우</em></i><i${r?fsBg(r.img):''}><em>배역</em></i><i${w?fsBg(w.img):''}><em>작품</em></i></span><b>세 개 골라 시작하기</b><small>1분이면 끝나요</small></button>
 <div class="fs-sp"></div><button class="fs-browse" data-act="fs-x">아직 모르겠어요, 오늘의 배역 구경할게요</button></div>`;
 sdRecAll().then(()=>{if(FS.k==='home'&&!SD.on&&document.getElementById('fstart')&&!ov.dataset.sdr){ov.dataset.sdr=1;sdHome(ov)}})}
async function sdRec(kind){if(SD.rec[kind])return SD.rec[kind];const L=await rpc('pick3_suggest',{p_kind:kind,p_lim:5}).catch(()=>null)||[];
 if(kind==='actor'){try{await loadNames(L.map(x=>x.name))}catch(e){}}SD.rec[kind]=L;return L}
function sdRecAll(){return Promise.all(['actor','role','work'].map(sdRec)).catch(()=>null)}
function sdCard(k,x,big){const kind=SD_K[k][0];let img='',nm='',sub='',d='';
 if(kind==='actor'){img=x.img||(IMG['p:'+x.name]||'');nm=typeof dnS==='function'?dnS(x.name):x.name;d=`data-act="sd-pa" data-pid="${+x.pid}" data-n="${esc(x.name)}" data-img="${esc(img)}"`}
 else if(kind==='role'){img=x.img||'';nm=sdRole(x.ch);sub='《'+x.title+'》';d=`data-act="sd-pr" data-rid="${+x.rid}" data-n="${esc(sdRole(x.ch))}" data-rt="${esc(x.rt||'')}" data-tid="${esc(x.tid)}" data-t="${esc(x.title)}" data-img="${esc(img)}"`}
 else{img=x.img||'';nm=x.title;d=`data-act="sd-pw" data-key="${esc(x.key||'')}" data-tid="${esc(x.tid||'')}" data-t="${esc(x.title)}" data-img="${esc(img)}"`}
 const on=(kind==='actor'&&SD.pid&&+x.pid===SD.pid)||(kind==='role'&&SD.rid&&+x.rid===SD.rid)||(kind==='work'&&SD.wkey&&x.key===SD.wkey);
 return `<button class="sd-c${big?' big':''}${on?' on':''}" ${d}><span class="sd-ci"${fsBg(img)}></span>${x.chip?`<em class="sd-chip ${esc(x.cc||'')}">${esc(x.chip)}</em>`:''}<span class="sd-ct"><b>${esc(nm)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></button>`}
function sdStep(ov,k){let [kind,title,ph,lab,n]=SD_K[k];const solo=!!SD.solo;if(solo)title='끌리는 배역 하나';
 if(SD.wait){ov.innerHTML=`<div class="fs-in fs-c">${sdTopB(k,0)}<div class="fs-load"><p>《${esc(SD.rtitle)}》 ${esc(typeof fsJo==='function'?fsJo(SD.rch,'과','와'):SD.rch)} 닮은 배역을 고르는 중이에요</p></div></div>`;return}
 /* 12/18 David: "한 번 누르면 다음으로" 글 없앰. 타일 바꾸기와 넘기기는 같은 모양 버튼 두 개, 한 화면에 스크롤 없이 */
 const full=SD.full&&SD.full[kind],pg=SD.pg[kind]||0;let L=null;
 if(full&&full.length){const o=(pg*5)%full.length;L=full.slice(o).concat(full.slice(0,o)).slice(0,5)}
 if(!L)L=SD.rec[kind];
 const more=full&&full.length>5,mw={actor:'배우',role:'배역',work:'작품'}[kind];
 ov.innerHTML=`<div class="fs-in sd-st">${sdTopB(k,solo?0:n)}
 ${solo?'':`<p class="sd-n">${n} / 3</p>`}<h1>${title}</h1>${solo?'<p class="fs-sub">고르면 이 배역과 닮은 배역들로 바로 시작해요</p>':''}
 <p class="sd-lab"><b>${lab}</b></p>
 ${L?`<div class="sd-g">${L.slice(0,5).map((x,i)=>sdCard(k,x,i===0)).join('')}</div>`:'<p class="fs-wait">불러오는 중이에요</p>'}
 <div class="sd-acts">${more?`<button class="sd-ab" data-act="sd-more" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h11l-3-3M20 17H9l3 3"/></svg>다른 ${mw} 보기</button>`:''}<button class="sd-ab" data-act="sd-skip" data-k="${k}">넘길게요</button>${fbMag('sd-find',ph,`data-k="${k}"`)}</div></div>`;
 if(!full&&!SD.fullBusy[kind]){SD.fullBusy[kind]=1;rpc('pick3_suggest',{p_kind:kind,p_lim:12}).then(R=>{SD.full[kind]=(R||[]).filter(x=>kind!=='actor'||x.img||IMG['p:'+x.name]);if(FS.k===k)fsPaint(k)}).catch(()=>{SD.fullBusy[kind]=0})}
 else if(!L)sdRec(kind).then(()=>{if(FS.k===k)fsPaint(k)})}
/* 12/18 #83: 작품, 배역 찾기는 열린 판만 나옴(덱으로 이어지므로). 0건이면 오타로 오해하지 않게 이유와 작품 제안판 길을 보여 줌 */
function sdNone(kind,q){if(kind==='actor')return '';q=q.slice(0,40);
 return `<div class="sd-none"><p>${kind==='work'?`《${esc(q)}》${typeof fsJo==='function'?esc(fsJo(q,'은','는').slice(q.length)):'은'} 아직 판이 열리지 않은 작품일 수 있어요. 판이 열린 작품만 고를 수 있어요`:'판이 열린 작품의 배역만 고를 수 있어요. 아직 판이 없는 작품의 배역일 수 있어요'}</p>${kind==='work'?`<button class="sd-prop" data-fb data-act="sd-prop" data-q="${esc(q)}">《${esc(q)}》 판 제안하기</button>`:''}</div>`}
function sdRead(ov){const rows=SD.rows,L=[];
 const li=(k,img,lab,nm,sub)=>`<li><span class="sd-mi${k==='sd-a'?'':' po'}"${fsBg(img)}></span><div><em>${lab}</em><b>${esc(nm)}</b><small>${sub}</small></div><button data-act="sd-chg" data-k="${k}">바꾸기</button></li>`;
 L.push(SD.name?li('sd-a',SD.aimg||IMG['p:'+SD.name]||'','최애 배우',dnS(SD.name),esc(fsJo(dnS(SD.name),'이','가'))+' 후보로 오른 배역부터'):li('sd-a','','최애 배우','넘겼어요','언제든 골라도 돼요'));
 L.push(SD.rid?li('sd-r',SD.rimg,'최애 배역',SD.rch,'《'+esc(SD.rtitle)+'》'+(SD.rt&&sdRtName(SD.rt)?` 같은 ${esc(sdRtName(SD.rt))} 결 배역도 다른 판에서`:'')):li('sd-r','','최애 배역','넘겼어요','언제든 골라도 돼요'));
 L.push(SD.title?li('sd-w',SD.wimg,'최애 작품',SD.title,SD.tid?'이 작품의 빈자리부터':'이 작품을 좋아하는 팬들의 판을 골라 둘게요'):li('sd-w','','최애 작품','넘겼어요','언제든 골라도 돼요'));
 ov.innerHTML=`<div class="fs-in">${sdTopB('sd-read',0)}
 <h1>고른 세 개</h1><p class="fs-sub">이걸로 오늘의 대본을 골라 뒀어요.</p>
 <ul class="sd-read">${L.join('')}</ul>
 ${rows==null?'<p class="fs-wait sd-wait">대본 더미에서 고르는 중이에요</p>':rows.length?`<p class="sd-cnt">이 세 가지로 고른 배역 <b>${rows.length}곳</b></p>`:'<p class="sd-cnt">지금 열린 판에는 딱 맞는 배역이 없어요. 오늘의 배역으로 시작할게요</p>'}
 <div class="fs-sp"></div><button class="b buy big sd-start" data-act="sd-start"${rows==null?' disabled':''}>이 최애들로 캐스트버스 시작</button>
 <p class="sd-note">고른 세 개는 나 탭에서 언제든 바꿀 수 있어요</p></div>`}
(function(){const fp=fsPaint;fsPaint=function(k){const ov=document.getElementById('fstart');const kk=k||FS.k;
  if(ov&&kk==='home'&&!SD.on&&!SEED_ON){FS.k='home';fsClose();fsToDeck();try{track('sd_off',{})}catch(e){}return}
  if(ov&&kk==='home'&&!SD.on){FS.k='home';delete ov.dataset.sdr;sdHome(ov);return}
  if(ov&&SD_K[kk]){FS.k=kk;sdStep(ov,kk);return}
  if(ov&&kk==='sd-read'){FS.k=kk;sdRead(ov);return}
  return fp.apply(this,arguments)}})();
async function sdFetch(){SD.rows=null;let rows=await rpc('seed_deck',{p_pid:SD.pid||null,p_rtype:SD.rt||null,p_tid:SD.tid||null,p_lim:8}).catch(()=>[])||[];
 if(SD.rid&&SD.rtid)rows=[{tid:SD.rtid,rid:SD.rid,cid:null,why:'p'}].concat(rows.filter(x=>+x.rid!==SD.rid));
 const P=(typeof pend==='function'?pend():[]).map(p=>+p.rid);SD.rows=rows.filter(x=>!P.includes(+x.rid));if(FS.k==='sd-read')fsPaint('sd-read')}
async function sdStart(){const rows=SD.rows||[];sdSave();
 try{if(SD.pid&&typeof favAdd==='function')favAdd('a',SD.pid,SD.name);if(SD.tid&&typeof favAdd==='function')favAdd('w',SD.tid,SD.title)}catch(e){}
 sdPush();try{track('sd_start',{m:{pid:SD.pid||0,rid:SD.rid||0,rt:SD.rt,t:SD.tid,wk:SD.wkey,n:rows.length}})}catch(e){}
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
/* 찾기: 공통 부품(live_fbar.js). 배역은 배역 이름, 작품뿐 아니라 배우 이름으로도 */
function sdSearch(k){const kind=SD_K[k][0];fbOpen({k:'sd_'+kind,t:SD_K[k][1].replace('하나','찾기'),ph:SD_K[k][2],hint:`<p class="fb-e">${kind==='actor'?'이름이 생각나지 않으면 맡았던 배역이나 작품으로 찾아 보세요':'배우 이름으로도 찾을 수 있어요. 지금 투표가 열린 작품이 나와요'}</p>`,run:async q=>{let L;
 if(kind==='actor')L=(await fbFind(q,'a')).filter(x=>x.img).map(x=>({pid:x.id,name:x.n,img:x.img}));
 else if(kind==='role'){const no=()=>null,[r,m,d]=await Promise.all([rpc('pick3_role_search',{q}).catch(no),rpc('find_more',{q}).catch(no),rpc('arc_find',{q}).catch(no)]);if(!r&&!m&&!d)throw 0;
  /* 배우 이름으로 찾은 배역(원작에서 맡은 배역, 후보인 배역)은 판 번호와 결(rtype)을 채우고 열린 판 것만 */
  const M=[...((d&&d.roles)||[]).map(x=>({rid:x.id,ch:x.ch,title:x.t,img:arcFace(x.o,x.img)||arcPo(x.po)})),...((m&&m.vote)||[]).filter(x=>x.rid&&x.ch).map(x=>({rid:x.rid,ch:x.ch,title:x.t,img:arcPo(x.p)}))].slice(0,24);
  if(M.length)try{const {data}=await sb.from('roles').select('id,rtype,topic_id').in('id',M.map(x=>+x.rid)),R=new Map((data||[]).map(y=>[+y.id,y])),O=new Set(fsHot().map(t=>t.id));M.forEach(x=>{const y=R.get(+x.rid);if(y&&O.has(y.topic_id)){x.tid=y.topic_id;x.rt=y.rtype||''}})}catch(e){}
  const seen=new Set();L=[...(r||[]),...M.filter(x=>x.tid)].filter(x=>{const s=sdRole(x.ch)+'|'+x.title;if(seen.has(s))return false;seen.add(s);return true}).slice(0,12)}
 else L=await rpc('pick3_work_search',{q})||[];
 try{track('sd_search',{m:{k:kind,n:L.length}})}catch(e){}return L.length?`<div class="fb-g sd-fb">${L.slice(0,12).map(x=>sdCard(k,x).replace('<button ','<button data-fb ')).join('')}</div>`:sdNone(kind,q)}})}
/* 12/18 David: 화제 판 이어 가기의 "좋아하는 배역으로"는 배역 하나만 고르고 바로 덱으로 */
async function sdSolo(){SD.wait=true;fsPaint('sd-r');try{await sdFetch()}catch(e){SD.rows=[]}SD.wait=false;try{await sdStart()}finally{SD.solo=''}}
function sdSoloOff(){SD.solo='';SD.wait=false}
function sdNext(cur){if(SD.solo&&cur==='sd-r'){if(SD.rid){sdSolo();return}sdSoloOff();SD.on=false;fsClose();fsToDeck();return}if(SD.back){SD.back=false;fsPaint('sd-read');sdFetch();return}
 const nx={'sd-a':'sd-r','sd-r':'sd-w','sd-w':'sd-read'}[cur];fsPaint(nx);if(nx==='sd-read')sdFetch()}
/* 계정 취향으로: 로그인했으면 바로, 아니면 로그인한 뒤 한 번 */
function sdPush(){const s=sdLoad();if(!s||typeof USER==='undefined'||!USER||!USER.id)return;const key='dc_seed_up_'+USER.id;try{if(localStorage.getItem(key)===String(s.at))return}catch(e){}
 rpc('taste_seed_set',{p_pid:s.pid||null,p_rtype:s.rt||null,p_tid:s.tid||null}).then(r=>{if(r&&(r.ok||r.skip))try{localStorage.setItem(key,String(s.at))}catch(e){}}).catch(()=>{})}
setInterval(()=>{if(!document.hidden)try{sdPush()}catch(e){}},8000);
/* 덱 위 진행 줄과 캐스티 메모: 이 카드가 왜 왔는지 */
function sdWhy(t){if(!t||!t._sd)return '';const nm=SD_last().name?dnS(SD_last().name):'';
 if(t._sd==='p')return `고른 최애 배역이에요. 이 자리엔 누가 좋을까요`;
 if(t._sd==='a')return nm?`${esc(fsJo(nm,'이','가'))} 후보로 오른 배역이에요. 가운데 카드가 ${esc(fsJo(nm,'이에요','예요'))}`:'';
 if(t._sd==='w')return `최애 작품 《${esc(t.title)}》의 빈자리예요`;
 if(t._sd==='r'){const s=SD_last(),rp=(sdRep(s.rt)||[])[1]||'',r=(t.roles||[])[0]||{};if(rp&&String(r.ch||'').includes(rp))return `고른 ${esc(rp)}, 이번엔 이 판에서 새 얼굴을 앉혀 봐요`;return `고른 ${esc(rp)}처럼 ${esc(sdRtName(s.rt))} 결 배역이에요`}return ''}
function SD_last(){return sdLoad()||{}}
(function(){const fh=fsHud;fsHud=function(){const r=fh.apply(this,arguments);if(!FS.on||!FS.seed)return r;const h=document.getElementById('fsHud');if(!h)return r;const me=h.querySelector('.fs-me');
  if(me){const ph=FS.name?`<span class="fs-mp"${fsPh(FS.name)}></span>`:'<span class="fs-mp sd-mp">3</span>';const html=ph+'<b>내 최애 덱</b>';if(me.dataset.sd!==html){me.dataset.sd=html;me.innerHTML=html}}return r}})();
(function(){const fe=fsEnd;fsEnd=function(){FS.seed=false;return fe.apply(this,arguments)}})();
(function(){if(typeof ancDeckHint!=='function')return;const f=ancDeckHint;ancDeckHint=function(){const r=f.apply(this,arguments);try{if(!(FS.on&&FS.seed))return r;const t=curTopic();const el=document.querySelector('#deck .hc .anc-hint');
  let w=sdWhy(t);
  if(el&&w){const p=el.querySelector('p');const html=`왜 이 배역? ${w}`;if(p&&p.dataset.sd!==html){p.dataset.sd=html;p.innerHTML=html}}
  if(t&&t._sd!=='a')document.body.classList.remove('anc-noai')}catch(e){}return r}})();
/* 끝 화면: 세 개로 고른 덱이면 문구를 바꿈 */
(function(){const fd=fsDone;fsDone=function(box){const r=fd.apply(this,arguments);try{if(FS.seed){const h=box.querySelector('h2');if(h)h.innerHTML=`내 최애 덱,<br>${FS.n}곳을 다 둘러봤어요`;const m=box.querySelector('[data-act="fs-more"]');if(m){m.dataset.act='sd-again';m.textContent='최애 다시 골라 볼래요'}}}catch(e){}return r}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="sd-"]');if(!b)return;const a=b.dataset.act;
 e.preventDefault();e.stopImmediatePropagation();
 if((a==='sd-go'||a==='sd-again')&&!SEED_ON){e.preventDefault();return}
 if(a==='sd-go'||a==='sd-again'){if(a==='sd-again'){try{fsEnd()}catch(x){}fsOpen('home')}Object.assign(SD,{on:true,pid:0,name:'',aimg:'',rid:0,rch:'',rt:'',rtid:'',rtitle:'',rimg:'',tid:'',title:'',wkey:'',wimg:'',rows:null,back:false});fsPaint('sd-a');try{track('sd_open')}catch(x){}return}
 if(a==='sd-find'){sdSearch(b.dataset.k);return}
 if(a==='sd-pa'){SD.pid=+b.dataset.pid;SD.name=b.dataset.n||'';SD.aimg=b.dataset.img||'';sdNext('sd-a');return}
 if(a==='sd-pr'){SD.rid=+b.dataset.rid;SD.rch=b.dataset.n||'';SD.rt=b.dataset.rt||'';SD.rtid=b.dataset.tid||'';SD.rtitle=b.dataset.t||'';SD.rimg=b.dataset.img||'';sdNext('sd-r');return}
 if(a==='sd-pw'){SD.wkey=b.dataset.key||'';SD.tid=b.dataset.tid||'';SD.title=b.dataset.t||'';SD.wimg=b.dataset.img||'';sdNext('sd-w');return}
 if(a==='sd-skip'){const k=b.dataset.k;if(k==='sd-a'){SD.pid=0;SD.name='';SD.aimg=''}else if(k==='sd-r'){SD.rid=0;SD.rch='';SD.rt='';SD.rtid='';SD.rtitle='';SD.rimg=''}else{SD.tid='';SD.title='';SD.wkey='';SD.wimg=''}sdNext(k);return}
 if(a==='sd-more'){const k=b.dataset.k,kind=SD_K[k][0];SD.pg[kind]=(SD.pg[kind]||0)+1;try{track('sd_more',{m:{k:kind,pg:SD.pg[kind]}})}catch(x){}fsPaint(k);return}
 if(a==='sd-prop'){const q=b.dataset.q||'';SD.on=false;fsClose();try{track('sd_prop',{m:{n:q.length}})}catch(x){}hashGo('props');
  let n=0;const fill=()=>{const i=document.getElementById('ppT');if(i&&!i.value&&document.activeElement!==i){i.value=q;i.dispatchEvent(new Event('input',{bubbles:true}))}if(++n<34)setTimeout(fill,300)};setTimeout(fill,300);return}/* 제안판은 목록을 받으면 다시 그려 칸이 비므로 10초 동안(목록 제한 8초보다 길게) 빈 칸이면 다시 채움 */
 if(a==='sd-chg'){SD.back=true;fsPaint(b.dataset.k);return}
 if(a==='sd-back'&&SD.solo){sdSoloOff();SD.on=false;fsClose();try{if(typeof hotEl==='function'&&typeof hotPaint==='function'&&typeof hotT==='function'&&hotT()){hotEl();document.documentElement.classList.add('fs-lock');hotPaint('next');return}}catch(x){}fsToDeck();return}
 if(a==='sd-back'){const k=b.dataset.k;if(SD.back&&k!=='sd-read'){SD.back=false;fsPaint('sd-read');return}
  const pv={'sd-a':'home','sd-r':'sd-a','sd-w':'sd-r','sd-read':'sd-w'}[k];if(pv==='home')SD.on=false;fsPaint(pv);return}
 if(a==='sd-start'){if(b.disabled)return;b.disabled=true;sdStart();return}},true);
/* 창을 닫으면 세 개 고르기도 끝 */
document.addEventListener('click',e=>{if(e.target.closest('#fstart [data-act="fs-x"]')){SD.on=false;SD.solo='';SD.wait=false}},true);
