/* ===== 12/19 David: 팬 광고판 (DB 373, 374, 시안 캔버스 16번, 문서 point-ad-auction-2026-12-19.md)
   - 팬이 번 포인트로 광고 자리(자리 x 날짜)를 봉인 입찰. 마감은 게재 전날 21:00 KST, 낙찰가는 2등 +1P, 낙찰 포인트는 소각
   - 팬 광고는 장사가 아니라 '광고인 척하는 놀이'. 꼬리표는 '팬 광고판'과 "광고 아님, 진심임", 낸 사람 닉네임과 등급을 늘 함께
   - 자리 세 곳: 배우 페이지 응원하기 칸 맨 위(actor), 판 페이지 머리 아래(topic), 캐스팅 결과 화면 "다음엔" 아래(result, 판 종류별)
   - 빈 자리는 상상 CF 결과 카드, 그것도 없으면 "오디션 중" 카드. 첫 세션(body.fst-play)과 고르는 화면에는 광고 없음
   - 사진은 네 가지만: 공식 SNS 게시물 링크, 작품 포스터, 직접 그린 팬아트(실사 합성 금지), 실루엣
   - 검수: AI(vision {ads:true}) 뒤 관리자 승인(admin.html 팬 광고 탭). 신고 3건이면 숨김
   - 되돌리기: AD_ON=false (서버 스위치는 app_config ad_board) */
const AD_ON=true;
const AD={me:null,meAt:0,on:null,v:'home',slot:null,days:[],sel:new Set(),amt:0,floor:20,range:null,raise:null,cr:null,cid:null,edit:null,busy:false,seen:new Set(),q:'',res:[]};
const AD_BG=['linear-gradient(120deg,#33421a,#121608)','linear-gradient(120deg,#5a2a6e,#1b1030)','linear-gradient(120deg,#6e2a4a,#200d18)','linear-gradient(120deg,#23406e,#0d1526)','linear-gradient(120deg,#6e5520,#1f1808)','linear-gradient(120deg,#3d3b33,#141412)'];
const AD_KIND={celebrate:'축하',cheer:'응원',model:'모델 발탁 축하',imagine:'상상 광고'};
const AD_SLOT={actor:['배우 페이지','응원하기 칸 맨 위, 배우별 하루'],topic:['판 페이지','작품 머리 아래, 판별 하루'],result:['결과 화면','캐스팅 결과 아래, 판 종류별 하루']};
const AD_CAT={us2k:'한국판',k2us:'미국판',k2jp:'일본판',k2cn:'중국판',k2:'리메이크',jp2k:'한국판',wn:'소설 실사화',bio:'실화',ip2live:'실사화'};
const adWk=['일','월','화','수','목','금','토'];
function adDayLb(d){const x=new Date(d+'T00:00:00');return {w:adWk[x.getDay()],d:x.getDate(),m:x.getMonth()+1}}
function adN(n){return (+n||0).toLocaleString('ko-KR')}
function adOff(){return !AD_ON||fqOn()||document.body.classList.contains('fst-play')}

/* ---- 광고 띠 한 칸 ---- */
const AD_SIL='<svg viewBox="0 0 100 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="50" cy="40" r="19" fill="#000"/><path d="M10 120c4-32 20-46 40-46s36 14 40 46z" fill="#000"/></svg>';
function adImgHTML(d){if(!d.img_kind)return '';
 if(d.img_kind==='silhouette')return `<span class="adb-im sil">${AD_SIL}</span>`;
 if(d.img_kind==='poster'&&d.img)return `<span class="adb-im"><img src="${esc(d.img)}" alt="" loading="lazy"></span>`;
 if(d.img_kind==='fanart'&&d.img)return `<span class="adb-im"><img src="${esc(SB_URL+'/storage/v1/object/public/fanart/'+String(d.img).split('/').map(encodeURIComponent).join('/'))}" alt="팬아트" loading="lazy"><em>팬아트</em></span>`;
 if(d.img_kind==='embed'&&d.img)return `<a class="adb-emb" data-act="adb-emb" href="${esc(SB_URL+'/functions/v1/go?p=adembed&k=ad&u='+encodeURIComponent(d.img)+'&s='+encodeURIComponent(SID)+'&pg=ad')}" target="_blank" rel="noopener">공식 게시물 보기 ›</a>`;
 return ''}
function adFanHTML(d,prev){const t=d.kind==='model'&&d.brand?`<span class="adb-oc">${esc(d.brand)} 모델 발탁</span>`:d.occasion?`<span class="adb-oc">${esc(d.occasion)}</span>`:'';
 return `<div class="adb adb-fan${d.img_kind&&d.img_kind!=='embed'?' has-im':''}" style="--adbg:${AD_BG[d.bg||0]}" ${prev?'':`data-act="adb-go" data-run="${d.run}" data-lk="${esc(d.link_kind||'')}" data-lr="${esc(d.link_ref||'')}" data-ln="${esc(d.link_name||'')}"`} role="${prev?'img':'link'}" aria-label="팬 광고, ${esc(d.txt)}, ${esc(d.nick)} 님이 낸 자리">
 <i class="adb-wv" aria-hidden="true"></i>${adImgHTML(d)}
 <div class="adb-h"><b class="adb-tag">팬 광고판</b><span>광고 아님, 진심임</span>${prev?'':`<button class="adb-more" data-act="adb-menu" data-run="${d.run}" aria-label="이 팬 광고 신고하기">⋯</button>`}</div>
 <div class="adb-t">${t}${esc(d.txt)}</div>
 <div class="adb-f"><span>${esc(d.nick)} 님이 낸 자리</span>${d.tier?`<em class="adb-tr t-${esc(d.tier)}">${esc(d.tier)}</em>`:''}</div></div>`}
function adCfHTML(d,k,key){const nm=d.name?esc(d.name):'';
 return `<div class="adb adb-cf" data-act="adb-cf" data-tg="${esc(d.tg)}" data-nm="${esc(d.name||'')}" role="link" aria-label="상상 CF 결과">
 <i class="adb-wv" aria-hidden="true"></i><div class="adb-h"><b class="adb-tag cf">상상 CF</b><span>팬들이 고른 어울리는 광고</span></div>
 <div class="adb-t">${nm?nm+'에게 어울리는 광고, ':''}<span class="adb-cat">${esc(d.cat)}</span></div>
 <div class="adb-f"><span>${d.copy?'“'+esc(d.copy)+'”':`팬 표 ${adN(d.votes)}개`}</span><button class="adb-bid" data-act="adb-bidhere" data-k="${k}" data-key="${esc(key)}">이 자리에 팬 광고 걸기 ›</button></div></div>`}
function adEmptyHTML(d,k,key){return `<div class="adb adb-emp" data-act="adb-bidhere" data-k="${k}" data-key="${esc(key)}" role="button" aria-label="이 자리에 팬 광고 걸기">
 <div class="adb-h"><b class="adb-tag">팬 광고판</b><span>오디션 중</span></div>
 <div class="adb-t">오늘 이 자리는 비어 있어요</div>
 <div class="adb-f"><span>포인트로 내 팬 광고를 걸어 보세요, 최저 ${adN(d.floor)}P</span><em class="adb-arr">›</em></div></div>`}
async function adServe(el,k,key){if(adOff()||!key)return;const id=k+':'+key;if(el.dataset.ad===id)return;el.dataset.ad=id;
 let d=null;try{d=await rpc('ad_serve',{p_kind:k,p_key:String(key)})}catch(e){d=null}
 if(el.dataset.ad!==id)return;if(!d){el.innerHTML='';el.hidden=true;return}
 el.hidden=false;el.innerHTML=d.t==='fan'?adFanHTML(d):d.t==='cf'?adCfHTML(d,k,key):adEmptyHTML(d,k,key);
 if(d.t==='fan'&&!AD.seen.has(d.run)){AD.seen.add(d.run);rpc('ad_hit',{p_run:d.run,p_tap:false}).catch(()=>{})}
 track('ad_view',{m:{k,t:d.t}})}
function adSlotEl(cls){const s=document.createElement('div');s.className='adslot '+cls;s.hidden=true;return s}

/* 배우 페이지: 응원하기 칸 맨 위 */
function adMountActor(){if(adOff()||typeof PAGE==='undefined'||!PAGE||PAGE.kind!=='a'||!PAGE.pid)return;const pn=document.querySelector('.ap2-pn[data-t="cheer"]');if(!pn)return;
 let s=pn.querySelector(':scope>.adslot.as-a');if(!s){s=adSlotEl('as-a')}if(pn.firstElementChild!==s)pn.prepend(s);adServe(s,'actor',PAGE.pid)}
/* 판 페이지: 머리 아래 */
function adMountTopic(){if(adOff()||!SEL||(typeof PAGE!=='undefined'&&PAGE))return;const th=document.querySelector('#topicView>.th');if(!th)return;
 let s=document.querySelector('#topicView>.adslot.as-t');if(!s){s=adSlotEl('as-t');th.insertAdjacentElement('afterend',s)}else if(th.nextElementSibling!==s)th.insertAdjacentElement('afterend',s);adServe(s,'topic',SEL)}
/* 결과 화면: "다음엔" 아래 */
function adMountResult(){if(adOff())return;document.querySelectorAll('.hc .ia-next').forEach(nx=>{const hc=nx.closest('.hc');if(!hc)return;let cat=null;
 try{const t=(typeof curTopic==='function'&&curTopic())||TOPICS.find(x=>x.id===SEL);cat=t&&t.cat}catch(e){}if(!cat)return;
 let s=nx.nextElementSibling;if(!s||!s.classList.contains('as-r')){s=adSlotEl('as-r');nx.insertAdjacentElement('afterend',s)}adServe(s,'result',cat)})}
if(AD_ON){let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;try{adMountActor();adMountTopic();adMountResult();adMeCard()}catch(e){}})}).observe(document.documentElement,{childList:true,subtree:true})}

/* 띠 누르기, 신고 */
if(AD_ON)document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="adb-"]');if(!b)return;const a=b.dataset.act;
 if(a==='adb-emb'){const r=b.closest('[data-run]');if(r)rpc('ad_hit',{p_run:+r.dataset.run,p_tap:true}).catch(()=>{});track('ad_tap',{m:{k:'embed'}});return}
 e.preventDefault();e.stopPropagation();
 if(a==='adb-menu'){const run=+b.dataset.run;dSheet('이 팬 광고',`<div class="adm"><p>팬 광고는 팬이 포인트로 하루 자리를 산 응원 메시지예요. 누군가를 깎아내리거나, 장사를 하거나, 사실이 아닌 공식 발표처럼 보이면 알려 주세요. 신고가 3건 모이면 바로 숨겨요.</p>
  <button class="adm-rp" data-act="adb-rep" data-run="${run}">신고하기</button><button class="lk" data-act="dshx">닫기</button></div>`);return}
 if(a==='adb-rep'){try{const r=await rpc('ad_report_put',{p_run:+b.dataset.run,p_sid:SID});dSheetClose();toast(r&&r.reports>=3?'신고해 주셔서 고마워요. 이 광고는 숨겼어요':'신고했어요. 운영진이 살펴볼게요');document.querySelectorAll('.adslot').forEach(s=>{s.dataset.ad=''})}catch(x){toast(errMsg?errMsg(x):'잠시 후 다시 시도해 주세요')}track('ad_report',{});return}
 if(a==='adb-go'){const run=+b.dataset.run;rpc('ad_hit',{p_run:run,p_tap:true}).catch(()=>{});track('ad_tap',{m:{k:b.dataset.lk}});
  const k=b.dataset.lk,r=b.dataset.lr,n=b.dataset.ln;if(k==='actor'&&n)hashGo('#a/'+encodeURIComponent(n));else if(k==='topic'&&r)hashGo('#'+r);else if(k==='cf'&&r)hashGo('#cf/'+r);return}
 if(a==='adb-cf'){track('ad_tap',{m:{k:'cf'}});hashGo('#cf/'+b.dataset.tg+(b.dataset.nm?'/'+encodeURIComponent(b.dataset.nm):''));return}
 if(a==='adb-bidhere'){track('ad_tap',{m:{k:'empty'}});adOpen('bid',{kind:b.dataset.k,key:b.dataset.key})}},true);

/* ---- 나 탭 카드 ---- */
async function adLoad(force){if(!USER)return null;if(!force&&AD.me&&Date.now()-AD.meAt<30000)return AD.me;try{AD.me=await rpc('my_ads',{});AD.meAt=Date.now();AD.on=!!(AD.me&&AD.me.on)}catch(e){AD.me=null}return AD.me}
function adCounts(m){const B=(m&&m.bids)||[],R=(m&&m.runs)||[],td=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
 return {live:R.filter(r=>r.day===td&&!r.hidden).length,open:B.filter(b=>b.status==='open').length,lose:B.filter(b=>b.status==='open'&&b.lead===false).length,soon:R.filter(r=>r.day>td).length}}
async function adMeCard(){if(adOff()||typeof PAGE==='undefined'||!PAGE||PAGE.kind!=='u'||!PROF||PAGE.nick!==PROF.nickname)return;const pg=document.querySelector('#page .pg.user');if(!pg||pg.dataset.adc==='1')return;pg.dataset.adc='1';
 const m=await adLoad();if(!m||!m.on){setTimeout(()=>{pg.dataset.adc=''},60000);return}
 if(pg.querySelector('#meAd'))return;const c=adCounts(m),ch=(n,t,cls)=>`<span class="adc-ch${cls?' '+cls:''}">${t} ${n}</span>`;
 const w=document.createElement('section');w.id='meAd';w.className='adc';
 w.innerHTML=`<div class="adc-h"><b>내 팬 광고판</b><span class="adc-p">${adN(m.points)}P</span></div>
 <p class="adc-s">번 포인트로 하루 자리를 사서 내가 만든 팬 광고를 걸어요</p>
 <div class="adc-chs">${ch(c.live,'게재 중','on')}${ch(c.open,'입찰 중')}${c.lose?ch(c.lose,'밀림','dn'):''}${m.tier?`<span class="adc-ch tr">${esc(m.tier)}</span>`:''}</div>
 <button class="adc-go" data-act="ad-open">광고판 열기 ›</button>`;pg.appendChild(w)}

/* ---- 콘솔 ---- */
function adEl(){let o=document.getElementById('adCon');if(!o){o=document.createElement('div');o.id='adCon';o.className='adcon';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','내 팬 광고판');document.body.appendChild(o);requestAnimationFrame(()=>o.classList.add('on'))}return o}
function adClose(){const o=document.getElementById('adCon');if(!o)return;o.removeAttribute('id');o.classList.remove('on');setTimeout(()=>o.remove(),260);document.documentElement.classList.remove('adcon-lock')}
async function adOpen(v,pre){if(!AD_ON)return;
 if(!USER||!PROF){if(typeof gaAccount==='function')gaAccount('ad');else if(typeof needLogin==='function')needLogin();return}
 document.documentElement.classList.add('adcon-lock');const o=adEl();o.innerHTML='<div class="adc-ld">불러오는 중</div>';
 await adLoad(true);const m=AD.me;if(!m){o.innerHTML=adShell('home','<p class="adc-msg">잠시 후 다시 열어 주세요</p>');return}
 if(!m.on){o.innerHTML=adShell('home','<p class="adc-msg">팬 광고판은 곧 열려요</p>');return}
 if(pre){AD.slot=null;AD.sel=new Set();AD.raise=null;AD.cid=null;AD.edit=null;await adPickSlot(pre.kind,pre.key,pre.label)}
 AD.v=v||'home';adPaint();track('ad_console',{m:{v:AD.v}})}
function adShell(v,body,foot){const back=v==='home'?['adc-x','닫기']:v==='bid'?['adc-home','내 광고판']:['adc-bid','자리와 날짜'];
 return `<div class="adc-in" data-act="adcon"><header class="adc-top"><button class="adc-bk" data-act="${back[0]}"><span aria-hidden="true">‹</span>${back[1]}</button>${v!=='home'?`<em class="adc-st">${v==='bid'?'1 / 2':'2 / 2'}</em>`:''}<span class="adc-pt">${adN(AD.me&&AD.me.points)}P</span></header>
 <div class="adc-body">${body}</div>${foot?`<footer class="adc-ft">${foot}</footer>`:''}</div>`}
function adPaint(){const o=document.getElementById('adCon');if(!o)return;o.innerHTML=AD.v==='bid'?adBidV():AD.v==='make'?adMakeV():adHomeV();
 if(AD.v==='make')adPrev()}

/* 홈 */
function adStatus(b){if(b.status==='open')return b.lead?['지금 1위 예상','on']:['밀렸어요, 마감 전에 올릴 수 있어요','dn'];
 return {won:[`낙찰, ${adN(b.price)}P 냈어요`,'win'],lost:['다른 팬에게 갔어요, 전부 돌려받음',''],refused:['검수가 끝나지 않아 돌려받음',''],withdrawn:['거둠, 돌려받음','']}[b.status]||['','']}
function adSlotName(k,key,label){return k==='result'?`${AD_CAT[key]||key} 결과 화면`:k==='actor'?(label?`${label} 배우 페이지`:'배우 페이지'):label?`《${label}》 판 페이지`:'판 페이지'}
function adHomeV(){const m=AD.me,c=adCounts(m),B=m.bids||[],C=m.creatives||[],R=m.runs||[];
 const next=m.next?`<div class="adc-tier"><div><b>${m.tier?esc(m.tier)+' 서포터':'아직 첫 광고 전'}</b><small>누적 소각 ${adN(m.burned)}P${m.next?`, ${adN(m.next-m.burned)}P 더 쓰면 다음 등급`:''}</small></div><i style="--p:${Math.min(100,Math.round(m.burned/m.next*100))}%"></i></div>`:`<div class="adc-tier"><div><b>${esc(m.tier)} 서포터</b><small>누적 소각 ${adN(m.burned)}P, 가장 높은 등급이에요</small></div><i style="--p:100%"></i></div>`;
 const saved=true?'':`<div class="adc-warn"><b>기록을 저장하면 입찰할 수 있어요</b><p>저장 코드, 구글, 카카오, 내 AI 중 하나로 저장해 두면 포인트와 광고가 계정에 남아요</p><button class="adc-go sm" data-act="adc-save">기록 저장하기</button></div>`;
 const bids=B.slice(0,12).map(b=>{const [s,cl]=adStatus(b),d=adDayLb(b.day);return `<li class="adc-it"><span class="adc-d"><b>${d.m}/${d.d}</b><small>${d.w}</small></span><span class="adc-tx"><b>${esc(adSlotName(b.kind,b.key,b.label))}</b><small class="${cl}">${s}</small></span>
  ${b.status==='open'?`<span class="adc-ac"><button data-act="adc-raise" data-id="${b.id}">${adN(b.amount)}P 올리기</button><button class="lk" data-act="adc-wd" data-id="${b.id}">거두기</button></span>`:`<span class="adc-am">${adN(b.price||b.amount)}P</span>`}</li>`}).join('');
 const runs=R.slice(0,6).map(r=>{const d=adDayLb(r.day);return `<li class="adc-it"><span class="adc-d"><b>${d.m}/${d.d}</b><small>${d.w}</small></span><span class="adc-tx"><b>${esc(adSlotName(r.kind,r.key,((B.find(b=>b.kind===r.kind&&b.key===r.key)||{}).label)||''))}</b><small>${r.hidden?'신고로 숨김':`노출 ${adN(r.imp)}, 누름 ${adN(r.tap)}`}</small></span><span class="adc-am">${adN(r.price)}P</span></li>`}).join('');
 const st={ai_wait:'AI가 보는 중',admin_wait:'운영진 승인 대기',approved:'승인됨',rejected:'반려'};
 const crs=C.slice(0,8).map(c=>`<li class="adc-it cr"><span class="adc-sw" style="background:${AD_BG[c.bg||0]}"></span><span class="adc-tx"><b>${esc(c.txt)}</b><small class="${c.status==='approved'?'on':c.status==='rejected'?'dn':''}">${AD_KIND[c.kind]||''}, ${st[c.status]||''}${c.status==='rejected'&&c.why?', '+esc(c.why):''}</small></span><button class="lk" data-act="adc-edit" data-id="${c.id}">고치기</button></li>`).join('');
 return adShell('home',`<h1 class="adc-h1">내 팬 광고판</h1><p class="adc-sub">포인트로 하루 자리를 사서 내가 만든 팬 광고를 걸어요. 장사가 아니라 마음을 거는 놀이예요</p>
  <div class="adc-sts"><span><b>${c.live}</b><small>오늘 게재</small></span><span><b>${c.open}</b><small>입찰 중</small></span><span><b>${adN(m.burned)}</b><small>누적 소각 P</small></span></div>
  ${next}${saved}
  ${bids?`<h2 class="adc-h2">내 입찰</h2><ul class="adc-ls">${bids}</ul><p class="adc-fine">마감은 게재 전날 밤 9시(한국 시간)예요. 떨어진 입찰과 차액은 마감 뒤 바로 돌려받아요</p>`:''}
  ${runs?`<h2 class="adc-h2">걸었던 광고</h2><ul class="adc-ls">${runs}</ul>`:''}
  ${crs?`<h2 class="adc-h2">만든 광고</h2><ul class="adc-ls">${crs}</ul>`:''}
  ${!bids&&!runs?`<div class="adc-empty"><b>아직 건 광고가 없어요</b><p>최애 배우 생일, 수상, 광고 모델 발탁을 축하하거나 그냥 응원해 보세요. 이기면 2등보다 1P만 더 내요</p></div>`:''}
  <details class="adc-perk"><summary>서포터 등급 혜택</summary><ul><li><b>신인</b> 첫 낙찰부터, 명예의 광고판에 이름이 남아요</li><li><b>단골</b> 누적 300P, 광고에 단골 표시</li><li><b>큰손</b> 누적 1,500P, 60일 앞까지 예약, 하루 새 입찰 10건</li><li><b>전설</b> 누적 5,000P, 전설 표시와 올해의 서포터 후보</li></ul><p>등급은 경매에서 유리하지 않아요. 같은 금액이면 먼저 낸 사람이 이겨요</p></details>`,
  `<button class="adc-go" data-act="adc-new">새 광고 입찰하기</button>`)}

/* 자리와 날짜 */
async function adPickSlot(kind,key,label){AD.slot={kind,key:key?String(key):'',label:label||''};AD.days=[];AD.sel=new Set();AD.range=null;
 if(kind==='actor'&&key&&!label){try{if(typeof PAGE!=='undefined'&&PAGE&&String(PAGE.pid)===String(key))AD.slot.label=PAGE.name}catch(e){}}
 if(kind==='topic'&&key&&!label){const t=TOPICS.find(x=>x.id===key);if(t)AD.slot.label=t.title}
 if(kind==='result'&&key)AD.slot.label=AD_CAT[key]||key;
 if(!AD.slot.key)return;try{const r=await rpc('ad_slot_days',{p_kind:kind,p_key:AD.slot.key,p_n:60});AD.days=(r&&r.days)||[];AD.floor=(r&&r.floor)||20}catch(e){AD.days=[]}
 const pt=+(AD.me&&AD.me.points)||0,df=Math.ceil(AD.floor*1.5/10)*10;/* 가진 포인트로 최저가를 낼 수 있으면 기본값이 그 위로 넘지 않게 */
 if(!AD.amt||AD.amt<AD.floor||(AD.amt>pt&&pt>=AD.floor))AD.amt=Math.max(AD.floor,pt>=AD.floor?Math.min(df,Math.floor(pt/10)*10):df)}
/* 다음으로 못 넘어가는 이유: b 버튼 글, m 알림, q 데려갈 자리. 다 골랐으면 null (12/22 David: 눌러도 아무 반응이 없던 것) */
/* 쓸 수 있는 포인트. 입찰가를 바꿀 때는 이미 맡긴 포인트도 셈(서버는 차액만 더 받음) */
function adPts(){return (+(AD.me&&AD.me.points)||0)+(AD.raise?+AD.raise.amount||0:0)}
function adNeed(){const s=AD.slot||{},n=AD.sel.size,pt=adPts();
 if(!s.key)return s.kind==='result'?{b:'판 종류를 골라 주세요',m:'어떤 판의 결과 화면에 걸지 먼저 골라 주세요',q:'.adc-chips'}:s.kind==='topic'?{b:'작품을 골라 주세요',m:'어떤 작품에 걸지 먼저 찾아 골라 주세요',q:'#adQ'}:{b:'배우를 골라 주세요',m:'어떤 배우 페이지에 걸지 먼저 찾아 골라 주세요',q:'#adQ'};
 if(!AD.days.length)return {b:'날짜 다시 불러오기',m:'날짜를 불러오지 못했어요. 다시 불러올게요',re:1};
 if(!n)return {b:'날짜를 골라 주세요',m:'걸고 싶은 날짜를 하루 이상 골라 주세요',q:'.adc-days'};
 if(pt<AD.floor)return {b:'포인트가 모자라요',m:`이 자리는 ${adN(AD.floor)}P부터예요. 지금은 ${adN(pt)}P 있어요`,q:'.adc-sgs'};
 if(AD.amt<AD.floor)return {b:`${adN(AD.floor)}P부터 낼 수 있어요`,m:`이 자리는 ${adN(AD.floor)}P부터예요`,q:'.adc-amt'};
 if(n*AD.amt>pt)return {b:'포인트가 모자라요',m:`${n>1?'날짜를 줄이거나 ':''}금액을 낮춰 주세요. 지금은 ${adN(pt)}P 있어요`,q:'.adc-amt'};
 return null}
function adGoLb(){const x=adNeed();return x?x.b:AD.raise?`${adN(AD.amt)}P로 바꾸기`:'광고 만들러 가기'}
async function adNeedGo(){const x=adNeed();if(!x)return false;toast(x.m);track('ad_need',{m:{b:x.b}});
 if(x.re){await adPickSlot(AD.slot.kind,AD.slot.key,AD.slot.label);if(AD.raise)AD.sel=new Set([AD.raise.day]);adPaint();return true}
 const o=document.getElementById('adCon'),e=o&&o.querySelector(x.q);if(e){e.scrollIntoView({block:'center',behavior:'smooth'});if(e.tagName==='INPUT')e.focus({preventScroll:true});e.classList.remove('adc-look');void e.offsetWidth;e.classList.add('adc-look')}return true}
function adRange(){let lo=null,hi=null;AD.days.forEach(d=>{if(AD.sel.has(d.day)&&d.hi){lo=Math.max(lo||0,d.lo);hi=Math.max(hi||0,d.hi)}});return lo?[lo,hi]:null}
function adBidV(){const s=AD.slot||{kind:'actor',key:''},m=AD.me;
 const kinds=Object.keys(AD_SLOT).map(k=>`<button class="adc-sg${s.kind===k?' on':''}" data-act="adc-kind" data-k="${k}"><b>${AD_SLOT[k][0]}</b><small>${AD_SLOT[k][1]}</small></button>`).join('');
 let pick='';if(s.kind==='result'){const cats=[...new Set(TOPICS.map(t=>t.cat).filter(c=>AD_CAT[c]))];pick=`<div class="adc-chips">${cats.map(c=>`<button class="adc-chip${s.key===c?' on':''}" data-act="adc-cat" data-c="${c}">${AD_CAT[c]}</button>`).join('')}</div>`}
 else pick=s.key?`<div class="adc-cur"><b>${esc(s.kind==='actor'?s.label:'《'+s.label+'》')}</b><button class="lk" data-act="adc-chg">${s.kind==='actor'?'배우':'판'} 바꾸기 ›</button></div>`
  :`<input class="adc-in1" id="adQ" type="search" placeholder="${s.kind==='actor'?'배우 이름':'작품 제목'}으로 찾기" value="${esc(AD.q)}" autocomplete="off"><div class="adc-chips" id="adRes">${adResHTML()}</div>`;
 const td=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
 const days=s.key?AD.days.map(d=>{const L=adDayLb(d.day),dis=d.closed||d.taken;return `<button class="adc-day${AD.sel.has(d.day)?' on':''}${d.mine?' mine':''}" data-act="adc-day" data-d="${d.day}"${dis?' disabled':''} aria-pressed="${AD.sel.has(d.day)}"><small>${L.w}</small><b>${L.d}</b><i class="h${d.heat}" aria-label="경쟁 ${['없음','조금','보통','많음'][d.heat]}"><s></s><s></s><s></s></i>${d.mine?`<em>${adN(d.mine.amount)}P</em>`:dis?'<em>마감</em>':''}</button>`}).join(''):'';
 const rg=adRange(),n=AD.sel.size,tot=n*AD.amt;
 const amt=s.key?`<div class="adc-amt"><button data-act="adc-dn" aria-label="10P 내리기">−</button><label><input id="adAmt" type="number" inputmode="numeric" min="${AD.floor}" step="10" value="${AD.amt}"><span>P</span></label><button data-act="adc-up" aria-label="10P 올리기">+</button></div>
  <p class="adc-rg">${rg?`낙찰 예상 <b>${adN(rg[0])}~${adN(rg[1])}P</b>`:n?'아직 경쟁이 거의 없어요':'날짜를 고르면 예상 범위가 보여요'}, 최저 ${adN(AD.floor)}P</p>
  <p class="adc-fine">이기면 2등 입찰보다 1P만 더 내요. 떨어지면 맡긴 포인트를 전부 돌려받아요. 낸 포인트는 사라지고(소각) 누구에게도 가지 않아요</p>`:'';
 const sum=s.key&&n?`<p class="adc-sum">${n}일 x ${adN(AD.amt)}P = 최대 ${adN(tot)}P 맡김, 남는 포인트 ${adN(adPts()-tot)}P</p>`:'';
 return adShell('bid',`<h1 class="adc-h1">${AD.raise?'입찰가 바꾸기':'어디에, 언제 걸까요?'}</h1><p class="adc-sub">자리마다 날짜별로 한 명만 걸려요</p>
  ${AD.raise?'':`<div class="adc-sgs">${kinds}</div>`}${AD.raise?`<div class="adc-cur"><b>${esc(adSlotName(s.kind,s.key,s.label))}</b></div>`:pick}
  ${s.key?`<h2 class="adc-h2">날짜 <small>${AD.raise?'':'여러 날 고를 수 있어요, 막대가 밝을수록 경쟁이 많아요'}</small></h2><div class="adc-days">${days}</div>`:''}
  ${amt}${sum}${s.key?`<button class="adc-hall lk" data-act="adc-hall">이 자리 명예의 광고판 보기 ›</button>`:''}`,
  `<button class="adc-go${adNeed()?' off':''}" data-act="${AD.raise?'adc-raiseok':'adc-tomake'}">${adGoLb()}</button>`)}
function adResHTML(){return (AD.res||[]).map(r=>`<button class="adc-chip" data-act="adc-res" data-id="${esc(r.id)}" data-nm="${esc(r.name)}">${esc(r.name)}</button>`).join('')||(AD.q?'<small class="adc-fine">찾는 중이거나 결과가 없어요</small>':'')}
let adQT=0;
document.addEventListener('input',e=>{if(e.target.id==='adQ'){AD.q=e.target.value.trim();clearTimeout(adQT);adQT=setTimeout(async()=>{const q=AD.q,k=AD.slot&&AD.slot.kind;if(!q){AD.res=[];}
  else if(k==='actor'){try{AD.res=((await rpc('people_search',{q}))||[]).slice(0,8).map(x=>({id:x.id,name:x.name}))}catch(x){AD.res=[]}}
  else {const lq=q.toLowerCase();AD.res=TOPICS.filter(t=>String(t.title||'').toLowerCase().includes(lq)).slice(0,8).map(t=>({id:t.id,name:t.title}))}
  if(q!==AD.q)return;const r=document.getElementById('adRes');if(r)r.innerHTML=adResHTML()},250)}
 if(e.target.id==='adAmt'){AD.amt=Math.max(0,parseInt(e.target.value||'0',10)||0);adFootSum()}
 if(e.target.closest&&e.target.closest('#adMk'))adFormRead()});
function adFootSum(){const o=document.getElementById('adCon');if(!o||AD.v!=='bid')return;const n=AD.sel.size,tot=n*AD.amt,m=AD.me,s=o.querySelector('.adc-sum'),g=o.querySelector('.adc-ft .adc-go');
 if(s)s.textContent=`${n}일 x ${adN(AD.amt)}P = 최대 ${adN(tot)}P 맡김, 남는 포인트 ${adN(adPts()-tot)}P`;
 if(g){g.classList.toggle('off',!!adNeed());g.textContent=adGoLb()}}

/* 광고 만들기 */
function adDefCr(){const s=AD.slot||{};const a=s.kind==='actor'?{id:s.key,name:s.label}:null,t=s.kind==='topic'?{id:s.key,name:s.label}:null;
 return {kind:'cheer',txt:'',occasion:'',brand:'',bg:1,img_kind:'',img_ref:'',link_kind:a?'actor':t?'topic':'',link_ref:a?a.id:t?t.id:'',link_name:a?a.name:t?t.name:'',person_id:a?+a.id:null,poster_tid:t?t.id:''}}
function adMakeV(){const c=AD.cr||(AD.cr=adDefCr()),m=AD.me,s=AD.slot||{};
 const reuse=AD.edit?'':(m.creatives||[]).filter(x=>x.status!=='rejected').slice(0,6);
 const kinds=Object.entries(AD_KIND).map(([k,t])=>`<button class="adc-chip${c.kind===k?' on':''}" data-act="adc-ck" data-k="${k}">${t}</button>`).join('');
 const bgs=AD_BG.map((g,i)=>`<button class="adc-bg${c.bg===i?' on':''}" data-act="adc-cbg" data-i="${i}" style="background:${g}" aria-label="배경 ${i+1}"></button>`).join('');
 const ims=[['','없음'],['silhouette','실루엣'],['poster','작품 포스터'],['fanart','내 팬아트'],['embed','공식 SNS 게시물']].map(([k,t])=>`<button class="adc-chip${c.img_kind===k?' on':''}" data-act="adc-cim" data-k="${k}">${t}</button>`).join('');
 const lk=[];if(c.link_kind)lk.push(`<span class="adc-chip on">${c.link_kind==='actor'?'배우 페이지':'판'}: ${esc(c.link_name||'')}</span>`);
 const n=AD.sel.size,tot=n*AD.amt;
 return adShell('make',`<h1 class="adc-h1">${AD.edit?'팬 광고 고치기':'팬 광고 만들기'}</h1><p class="adc-sub">${AD.edit?'고치면 다시 검수를 받아요':`보이는 그대로 걸려요, ${esc(adSlotName(s.kind,s.key,s.label))}`}</p>
  <div class="adc-pv" id="adPv"></div>
  ${reuse&&reuse.length?`<h2 class="adc-h2">전에 만든 광고 다시 쓰기</h2><div class="adc-chips">${reuse.map(x=>`<button class="adc-chip${AD.cid===x.id?' on':''}" data-act="adc-reuse" data-id="${x.id}">${esc(x.txt.slice(0,14))}</button>`).join('')}${AD.cid?'<button class="adc-chip" data-act="adc-reuse" data-id="">새로 만들기</button>':''}</div>`:''}
  <div id="adMk"${AD.cid?' hidden':''}>
  <h2 class="adc-h2">어떤 광고인가요?</h2><div class="adc-chips">${kinds}</div>
  ${c.kind==='celebrate'?`<input class="adc-in1" id="adOc" maxlength="16" placeholder="계기, 예: 생일, 데뷔 10주년, 백상 수상" value="${esc(c.occasion)}">`:''}
  ${c.kind==='model'?`<input class="adc-in1" id="adBr" maxlength="20" placeholder="광고 모델이 된 브랜드 이름(글자만)" value="${esc(c.brand)}"><p class="adc-fine">브랜드 로고와 광고 사진은 쓰지 않아요. 누르면 캐스트버스 안 화면으로만 가요</p>`:''}
  ${c.kind==='imagine'?'<p class="adc-fine">상상 광고는 "이 배우가 이런 광고를 찍는다면" 놀이예요. 실제 광고처럼 보이지 않게 실루엣이나 글자로 만들어요</p>':''}
  <h2 class="adc-h2">한 줄 문구 <small id="adCnt">${c.txt.length}/30</small></h2><input class="adc-in1" id="adTx" maxlength="30" placeholder="예: 오늘도 빛나는 우리 배우, 생일 축하해요" value="${esc(c.txt)}">
  <h2 class="adc-h2">배경</h2><div class="adc-bgs">${bgs}</div>
  <h2 class="adc-h2">사진 <small>선택</small></h2><div class="adc-chips">${ims}</div>
  ${c.img_kind==='poster'?`<input class="adc-in1" id="adPq" type="search" placeholder="포스터를 쓸 작품 제목" autocomplete="off"><div class="adc-chips" id="adPr">${c.poster_tid?`<span class="adc-chip on">《${esc((TOPICS.find(t=>t.id===c.poster_tid)||{}).title||c.poster_tid)}》</span>`:''}</div>`:''}
  ${c.img_kind==='fanart'?`<label class="adc-up"><input id="adFa" type="file" accept="image/jpeg,image/png,image/webp" hidden><span>${c.img_ref?'팬아트를 올렸어요, 바꾸려면 누르기':'팬아트 고르기'}</span></label><p class="adc-fine">직접 그린 그림만 올려 주세요. 실존 인물 사진을 합성하거나 AI로 만든 실사는 걸 수 없어요</p>`:''}
  ${c.img_kind==='embed'?`<input class="adc-in1" id="adEm" type="url" placeholder="배우 공식 X, 인스타그램, 유튜브 게시물 주소" value="${esc(c.img_ref)}"><p class="adc-fine">사진을 가져오지 않고 "공식 게시물 보기" 버튼으로만 이어 줘요</p>`:''}
  <h2 class="adc-h2">누르면 갈 곳 <small>캐스트버스 안만</small></h2><div class="adc-chips">${lk.join('')}<button class="adc-chip" data-act="adc-lchg">${c.link_kind?'바꾸기':'고르기'}</button></div>
  <div id="adLk" hidden><input class="adc-in1" id="adLq" type="search" placeholder="배우 이름이나 작품 제목" autocomplete="off"><div class="adc-chips" id="adLr"></div></div>
  </div>
  <ul class="adc-rules"><li>AI가 먼저 보고, 운영진이 승인해야 걸려요</li><li>가게, 판매, 연락처, 바깥 링크는 넣을 수 없어요</li><li>누구도 깎아내리지 않아요, 사생활과 소문은 다루지 않아요</li></ul>`,
  `<button class="adc-go" data-act="adc-submit">${AD.edit?'고쳐서 다시 검수 받기':`${adN(tot)}P 맡기고 입찰`}</button>`)}
function adFormRead(){const c=AD.cr;if(!c)return;const v=id=>{const e=document.getElementById(id);return e?e.value:null};
 const t=v('adTx');if(t!=null)c.txt=t;const oc=v('adOc');if(oc!=null)c.occasion=oc;const br=v('adBr');if(br!=null)c.brand=br;const em=v('adEm');if(em!=null&&c.img_kind==='embed')c.img_ref=em.trim();
 const k=document.getElementById('adCnt');if(k)k.textContent=c.txt.length+'/30';adPrev()}
function adPrev(){const p=document.getElementById('adPv');if(!p)return;let d;
 if(AD.cid){const x=(AD.me.creatives||[]).find(y=>y.id===AD.cid);if(x)d={...x};}
 if(!d){const c=AD.cr;d={...c,img:c.img_kind==='poster'?(((TOPICS.find(t=>t.id===c.poster_tid)||{}).work||{}).poster||'').replace('/w342/','/w500/'):c.img_ref}}
 else if(d.img_kind==='poster')d.img=(((TOPICS.find(t=>t.id===d.img_ref)||{}).work||{}).poster||'').replace('/w342/','/w500/');else d.img=d.img_ref;
 d.txt=d.txt||'여기에 한 줄 문구가 보여요';d.nick=PROF.nickname;d.tier=AD.me.tier;p.innerHTML=adFanHTML(d,true)}

/* 콘솔 클릭 */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="adc-"],[data-act="ad-open"]');if(!b)return;const a=b.dataset.act;e.preventDefault();
 if(a==='ad-open'){adOpen('home');return}
 if(a==='adc-x'){adClose();return}
 if(a==='adc-home'){AD.v='home';AD.raise=null;adPaint();return}
 if(a==='adc-save'){adClose();if(typeof gaAccount==='function')gaAccount('ad');return}
 if(a==='adc-new'){AD.raise=null;AD.cid=null;AD.edit=null;AD.cr=null;if(!AD.slot){let k='actor',key='';try{if(PAGE&&PAGE.kind==='a'){key=PAGE.pid}else if(SEL&&!PAGE){k='topic';key=SEL}}catch(x){}await adPickSlot(k,key)}AD.v='bid';adPaint();return}
 if(a==='adc-kind'){await adPickSlot(b.dataset.k,'');AD.q='';AD.res=[];AD.cr=null;adPaint();return}
 if(a==='adc-cat'){await adPickSlot('result',b.dataset.c);AD.cr=null;adPaint();return}
 if(a==='adc-chg'){AD.slot.key='';AD.days=[];AD.sel=new Set();AD.cr=null;adPaint();setTimeout(()=>{const q=document.getElementById('adQ');if(q)q.focus()},50);return}
 if(a==='adc-res'){await adPickSlot(AD.slot.kind,b.dataset.id,b.dataset.nm);AD.q='';AD.res=[];AD.cr=null;adPaint();return}
 if(a==='adc-day'){const d=b.dataset.d;if(AD.raise)AD.sel=new Set([d]);else if(AD.sel.has(d))AD.sel.delete(d);else AD.sel.add(d);adPaint();return}
 if(a==='adc-up'||a==='adc-dn'){AD.amt=Math.max(AD.floor,(AD.amt||0)+(a==='adc-up'?10:-10));adPaint();return}
 if(a==='adc-hall'){let L=[];try{L=await rpc('ad_hall',{p_kind:AD.slot.kind,p_key:AD.slot.key,p_lim:30})||[]}catch(x){}
  dSheet('명예의 광고판',L.length?`<ul class="adh">${L.map(h=>{const d=adDayLb(h.day);return `<li style="--adbg:${AD_BG[h.bg||0]}"><small>${d.m}/${d.d} ${esc(AD_KIND[h.kind]||'')}</small><b>${h.occasion?esc(h.occasion)+', ':''}${esc(h.txt)}</b><em>${esc(h.nick||'팬')} 님${h.tier?', '+esc(h.tier):''}</em></li>`}).join('')}</ul>`:'<p class="adm">아직 이 자리에 걸린 팬 광고가 없어요. 첫 이름을 남겨 보세요</p>');return}
 if(a==='adc-tomake'){if(await adNeedGo())return;AD.v='make';adPaint();return}
 if(a==='adc-bid'){AD.v='bid';adPaint();return}
 if(a==='adc-raise'){const bd=(AD.me.bids||[]).find(x=>x.id===+b.dataset.id);if(!bd)return;await adPickSlot(bd.kind,bd.key,bd.label);AD.raise=bd;AD.sel=new Set([bd.day]);AD.amt=bd.amount+10;AD.v='bid';adPaint();return}
 if(a==='adc-raiseok'){if(AD.busy||await adNeedGo())return;AD.busy=true;b.disabled=true;try{await rpc('ad_bid_put',{p_kind:AD.raise.kind,p_key:AD.raise.key,p_day:AD.raise.day,p_amount:AD.amt,p_creative:AD.raise.creative});toast(`입찰가를 ${adN(AD.amt)}P로 바꿨어요`);track('ad_raise',{});AD.raise=null;await adLoad(true);AD.v='home';adPaint()}catch(x){toast(errMsg?errMsg(x):'바꾸지 못했어요');b.disabled=false}AD.busy=false;return}
 if(a==='adc-wd'){if(!confirm('이 입찰을 거둘까요? 맡긴 포인트는 바로 돌려받아요'))return;try{await rpc('ad_bid_withdraw',{p_id:+b.dataset.id});toast('거뒀어요, 포인트를 돌려받았어요');track('ad_withdraw',{});await adLoad(true);adPaint()}catch(x){toast(errMsg?errMsg(x):'거두지 못했어요')}return}
 if(a==='adc-edit'){const x=(AD.me.creatives||[]).find(y=>y.id===+b.dataset.id);if(!x)return;AD.edit=x.id;AD.cid=null;
  AD.cr={kind:x.kind,txt:x.txt,occasion:x.occasion||'',brand:x.brand||'',bg:x.bg||0,img_kind:x.img_kind||'',img_ref:x.img_kind==='poster'?'':(x.img_ref||''),poster_tid:x.img_kind==='poster'?x.img_ref:'',link_kind:x.link_kind,link_ref:x.link_ref,link_name:x.link_kind==='topic'?((TOPICS.find(t=>t.id===x.link_ref)||{}).title||''):'',person_id:x.person_id};
  if(x.link_kind==='actor')AD.cr.link_name='연결한 배우';AD.v='make';adPaint();return}
 if(a==='adc-reuse'){AD.cid=b.dataset.id?+b.dataset.id:null;adPaint();return}
 if(a==='adc-ck'){adFormRead();AD.cr.kind=b.dataset.k;if(b.dataset.k!=='model')AD.cr.brand='';adPaint();return}
 if(a==='adc-cbg'){adFormRead();AD.cr.bg=+b.dataset.i;adPaint();return}
 if(a==='adc-cim'){adFormRead();AD.cr.img_kind=b.dataset.k;AD.cr.img_ref='';if(b.dataset.k==='poster'&&!AD.cr.poster_tid&&AD.slot&&AD.slot.kind==='topic')AD.cr.poster_tid=AD.slot.key;adPaint();return}
 if(a==='adc-lchg'){const w=document.getElementById('adLk');if(w){w.hidden=!w.hidden;if(!w.hidden)setTimeout(()=>document.getElementById('adLq').focus(),30)}return}
 if(a==='adc-lpick'){adFormRead();const c=AD.cr;c.link_kind=b.dataset.k;c.link_ref=b.dataset.id;c.link_name=b.dataset.nm;if(c.link_kind==='actor')c.person_id=+b.dataset.id;adPaint();return}
 if(a==='adc-ppick'){adFormRead();AD.cr.poster_tid=b.dataset.id;adPaint();return}
 if(a==='adc-submit'){adFormRead();adSubmit(b)}});
/* 포스터와 갈 곳 찾기 */
let adLT=0;document.addEventListener('input',e=>{const id=e.target.id;if(id!=='adLq'&&id!=='adPq')return;const q=e.target.value.trim();clearTimeout(adLT);adLT=setTimeout(async()=>{
 const lq=q.toLowerCase(),T=q?TOPICS.filter(t=>String(t.title||'').toLowerCase().includes(lq)).slice(0,6):[];
 if(id==='adPq'){const r=document.getElementById('adPr');if(r)r.innerHTML=T.filter(t=>t.work&&t.work.poster).map(t=>`<button class="adc-chip" data-act="adc-ppick" data-id="${esc(t.id)}">《${esc(t.title)}》</button>`).join('')||(q?'<small class="adc-fine">포스터가 있는 판이 없어요</small>':'');return}
 let P=[];if(q){try{P=((await rpc('people_search',{q}))||[]).slice(0,5)}catch(x){}}
 const r=document.getElementById('adLr');if(r)r.innerHTML=P.map(p=>`<button class="adc-chip" data-act="adc-lpick" data-k="actor" data-id="${p.id}" data-nm="${esc(p.name)}">배우 ${esc(p.name)}</button>`).join('')+T.map(t=>`<button class="adc-chip" data-act="adc-lpick" data-k="topic" data-id="${esc(t.id)}" data-nm="${esc(t.title)}">판 《${esc(t.title)}》</button>`).join('')},250)});
/* 팬아트 올리기 */
document.addEventListener('change',async e=>{if(e.target.id!=='adFa')return;const f=e.target.files&&e.target.files[0];if(!f||!USER)return;
 if(f.size>8e6){toast('8MB보다 작은 그림을 올려 주세요');return}
 const lb=e.target.parentNode.querySelector('span');if(lb)lb.textContent='올리는 중';
 try{const blob=typeof faPrep==='function'?await faPrep(f):f;const path=`${USER.id}/ad-${Date.now()}.jpg`;const up=await sb.storage.from('fanart').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(up.error)throw up.error;
  AD.cr.img_ref=path;adPaint();toast('팬아트를 올렸어요')}catch(x){if(lb)lb.textContent='팬아트 고르기';toast(x.message||'올리지 못했어요')}});
async function adSubmit(b){if(AD.busy)return;const c=AD.cr,s=AD.slot;
 if(!AD.cid){if((c.txt||'').trim().length<2){toast('한 줄 문구를 2자 이상 써 주세요');return}
  if(c.kind==='model'&&!(c.brand||'').trim()){toast('브랜드 이름을 써 주세요');return}
  if(!c.link_kind){toast('누르면 갈 곳을 골라 주세요');return}
  if(c.img_kind==='poster'&&!c.poster_tid){toast('포스터를 쓸 작품을 골라 주세요');return}
  if(c.img_kind==='fanart'&&!c.img_ref){toast('팬아트를 올려 주세요');return}
  if(c.img_kind==='embed'&&!/^https:\/\/(www\.)?(x\.com|twitter\.com|instagram\.com|youtube\.com|youtu\.be)\//i.test(c.img_ref||'')){toast('공식 X, 인스타그램, 유튜브 게시물 주소를 넣어 주세요');return}}
 AD.busy=true;b.disabled=true;b.textContent='보내는 중';let cid=AD.cid;
 try{if(!cid){cid=await rpc('ad_creative_put',{p_id:AD.edit||null,p_kind:c.kind,p_txt:c.txt.trim(),p_occasion:c.kind==='celebrate'?c.occasion:null,p_brand:c.kind==='model'?c.brand:null,p_bg:c.bg||0,
   p_img_kind:c.img_kind||null,p_img_ref:c.img_kind==='poster'?c.poster_tid:(c.img_ref||null),p_link_kind:c.link_kind,p_link_ref:String(c.link_ref),p_person:c.person_id||(s&&s.kind==='actor'?+s.key:null)})}
  try{sb.functions.invoke('vision',{body:{ads:true,n:3}}).catch(()=>{})}catch(x){}
  if(AD.edit){toast('고쳤어요. 다시 검수를 받아요');track('ad_edit',{});AD.edit=null;AD.cr=null;await adLoad(true);AD.v='home';adPaint();AD.busy=false;return}
  let ok=0,err='';for(const d of [...AD.sel].sort()){try{await rpc('ad_bid_put',{p_kind:s.kind,p_key:s.key,p_day:d,p_amount:AD.amt,p_creative:cid});ok++}catch(x){err=errMsg?errMsg(x):String(x.message||x)}}
  track('ad_bid',{m:{k:s.kind,n:ok,amt:AD.amt}});
  if(ok)toast(`${ok}일 입찰했어요. 검수를 통과하고 마감 때 1등이면 걸려요`+(err?`, 일부 실패: ${err}`:''));else toast(err||'입찰하지 못했어요');
  AD.sel=new Set();AD.cr=null;AD.cid=null;await adLoad(true);AD.v='home';adPaint();try{const pg=document.querySelector('#page .pg.user');if(pg){pg.dataset.adc='';const o=pg.querySelector('#meAd');if(o)o.remove()}}catch(x){}}
 catch(x){toast(errMsg?errMsg(x):'보내지 못했어요');b.disabled=false;b.textContent=AD.edit?'고쳐서 다시 검수 받기':'다시 시도'}AD.busy=false}
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('adCon')&&!document.querySelector('#dSheet.in'))adClose()});
addEventListener('hashchange',()=>{if(location.hash!=='#adboard')adClose()});
/* 알림 링크 #adboard: 나 탭으로 가서 콘솔을 엶 */
(function(){if(!AD_ON)return;const f=navSpecial;navSpecial=function(h){if(h==='adboard'){const me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me';setTimeout(()=>adOpen('home'),300);hashGo(me);return}return f(h)}})();
/* 화면 점검용(?adqa=1): 서버에 아무것도 쓰지 않고 콘솔을 가짜 기록으로 그려 봄 */
if(/[?&]adqa=1/.test(location.search))window.__adqa=async(me,v,slot,cr)=>{AD.me=me;AD.meAt=Date.now()+1e9;if(!PROF)PROF={nickname:'QA 팬'};document.documentElement.classList.add('adcon-lock');adEl();
 if(slot){await adPickSlot(slot.kind,slot.key,slot.label);if(slot.day!=null&&AD.days[slot.day])AD.sel=new Set([AD.days[slot.day].day])}if(cr)AD.cr={...adDefCr(),...cr};AD.v=v;adPaint();return AD.days.length};
