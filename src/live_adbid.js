/* ===== 12/19 David: 팬 광고판 (DB 373, 374, 시안 캔버스 16번, 문서 point-ad-auction-2026-12-19.md)
   - 팬이 번 포인트로 광고 자리(자리 x 날짜)를 봉인 입찰. 마감은 게재 전날 21:00 KST, 낙찰가는 2등 +1P, 낙찰 포인트는 소각
   - 팬 광고는 장사가 아니라 '광고인 척하는 놀이'. 꼬리표는 '팬 광고판'과 "광고 아님, 진심임", 낸 사람 닉네임과 등급을 늘 함께
   - 자리 세 곳: 배우 페이지 응원하기 칸 맨 위(actor), 작품 페이지 머리 아래(topic), 캐스팅 결과 화면 "다음엔" 아래아래(result, 판 종류별). 데스크탑은 다 고른 작품 화면 왼쪽 아래(adMountDesk)   - 빈 자리는 상상 CF 결과 카드, 그것도 없으면 "오디션 중" 카드. 첫 세션(body.fst-play)과 고르는 화면에는 광고 없음
   - 사진은 네 가지만: 공식 SNS 게시물 링크, 작품 포스터, 직접 그린 팬아트(실사 합성 금지), 실루엣
   - 검수: AI(vision {ads:true}) 뒤 관리자 승인(admin.html 팬 광고 탭). 신고 3건이면 숨김
   - 되돌리기: AD_ON=false (서버 스위치는 app_config ad_board) */
const AD_ON=true;
const AD={me:null,meAt:0,on:null,v:'home',slot:null,days:[],sel:new Set(),amt:0,floor:20,range:null,raise:null,cr:null,cid:null,edit:null,busy:false,seen:new Set(),n:0,ld:false,pk:{},L:null,Lk:'',tp:{},sw:0,dx:null};
const AD_BG=['linear-gradient(120deg,#33421a,#121608)','linear-gradient(120deg,#5a2a6e,#1b1030)','linear-gradient(120deg,#6e2a4a,#200d18)','linear-gradient(120deg,#23406e,#0d1526)','linear-gradient(120deg,#6e5520,#1f1808)','linear-gradient(120deg,#3d3b33,#141412)'];
const AD_KIND={celebrate:'축하',cheer:'응원',model:'모델 발탁 축하',imagine:'상상 광고'};
const AD_SLOT={actor:['배우 페이지',20],topic:['작품 페이지',30],result:['결과 화면',50]};/* 이름, 하루 최저가(서버 ad_slot_days floor와 같음) */
const AD_CAT={us2k:'한국판',k2us:'미국판',k2jp:'일본판',k2cn:'중국판',k2:'리메이크',jp2k:'일본 작품의 한국판',wn:'소설 실사화',bio:'실화',ip2live:'실사화'};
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
/* 12/31 운영팀 축하 광고(서버 ad_house, docs/rules/2026-12-31-award-ads.md): 연말 시상식 수상 축하. 누르면 수상 소식(있을 때만) */
function adHouseHTML(d,k,key){const n=!!d.news;return `<div class="adb adb-house${d.img?' has-im':''}" style="--adbg:${AD_BG[d.bg||0]}"${n?' data-act="adb-house" role="link"':''}>
 <i class="adb-wv" aria-hidden="true"></i>${d.img?adImgHTML({img_kind:'poster',img:d.img}):''}
 <div class="adb-h"><b class="adb-tag cf">캐스트버스 운영팀</b><span>축하 인사, 협찬 아님</span></div>
 <div class="adb-t"><span class="adb-oc">${esc(d.tag)}</span>${esc(d.txt)}</div>
 <div class="adb-f">${n?'<span>수상 소식 보기 ›</span>':''}<button class="adb-bid" data-act="adb-bidhere" data-k="${k}" data-key="${esc(key)}">나도 팬 광고 걸기 ›</button></div></div>`}
function adEmptyHTML(d,k,key){return `<div class="adb adb-emp" data-act="adb-bidhere" data-k="${k}" data-key="${esc(key)}" role="button" aria-label="이 자리에 팬 광고 걸기">
 <div class="adb-h"><b class="adb-tag">팬 광고판</b><span>오디션 중</span></div>
 <div class="adb-f"><span>이 자리에 팬 광고 걸기, 최저 ${adN(d.floor)}P</span><em class="adb-arr">›</em></div></div>`}
async function adServe(el,k,key){if(adOff()||!key)return;el._ad=[k,key];const pv=AD.pv&&AD.pv.k===k&&String(AD.pv.key)===String(key)?AD.pv:null;
 if(pv&&!pv.run){const id='pv:'+pv.d.id;if(el.dataset.ad!==id){el.dataset.ad=id;el.hidden=false;el.innerHTML=adPvHTML(pv)}return}
 const id=k+':'+key+(pv?':me':'');if(el.dataset.ad===id)return;el.dataset.ad=id;el._t='';
 let d=null;try{d=await rpc('ad_serve',{p_kind:k,p_key:String(key)})}catch(e){d=null}
 if(el.dataset.ad!==id)return;if(!d){el.innerHTML=pv?adPvHTML(pv):'';el.hidden=!pv;return}
 el._hn=d.news||null;el._t=d.t;el.hidden=false;el.innerHTML=d.t==='fan'?(pv?(d.run===pv.run?adFanHTML(d)+adPvBar(pv):adPvHTML(pv)):adFanHTML(d)):pv?adPvHTML(pv):d.t==='house'?adHouseHTML(d,k,key):d.t==='cf'?adCfHTML(d,k,key):adEmptyHTML(d,k,key);
 adWatch(el,id,k,d);if(el===AD.p6&&typeof p6Act==='function'){p6Act();adMountP6()}}
/* 노출은 광고가 실제로 눈에 보일 때만 한 번(12/28 David). 숨은 화면에 붙은 자리, 다른 화면이 덮은 자리는 세지 않음 */
const AD_IO=typeof IntersectionObserver==='function'?new IntersectionObserver(L=>L.forEach(x=>{const s=x.target;clearInterval(s._vt);s._vt=0;if(x.isIntersecting&&s._vw)s._vt=setInterval(()=>adSeen(s),500)}),{threshold:.5}):null;
function adWatch(el,id,k,d){el._vw={id,k,t:d.t,run:d.run};if(AD_IO){AD_IO.unobserve(el);AD_IO.observe(el)}}
function adSeen(s){const w=s._vw,end=()=>{clearInterval(s._vt);s._vt=0;s._vw=null;AD_IO.unobserve(s)};if(!w||!s.isConnected||s.dataset.ad!==w.id){end();return}
 if(document.hidden)return;const b=s.firstElementChild,r=b&&b.getBoundingClientRect(),e=r&&r.width&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!e||!s.contains(e))return;end();
 if(w.t==='fan'&&!AD.seen.has(w.run)){AD.seen.add(w.run);rpc('ad_hit',{p_run:w.run,p_tap:false}).catch(()=>{})}
 track('ad_view',{m:{k:w.k,t:w.t}})}
function adSlotEl(cls){const s=document.createElement('div');s.className='adslot '+cls;s.hidden=true;return s}

/* 만든 광고를 누르면 실제 자리로(12/22 David). 걸려 있으면 진짜 광고를, 아니면 그 자리에 나만 보는 미리보기를 보여 줌. 서버에 쓰지 않고 이 화면에서만(AD.pv) */
function adCrShow(c){return {...c,img:c.img_kind==='poster'?(((TOPICS.find(t=>t.id===c.img_ref)||{}).work||{}).poster||'').replace('/w342/','/w500/'):c.img_ref,nick:(PROF&&PROF.nickname)||'나',tier:AD.me&&AD.me.tier}}
function adPvBar(p){return `<div class="adb-pv"><span>${esc(p.note)}</span><button data-act="ad-open">내 광고판 ›</button></div>`}
function adPvHTML(p){return adFanHTML(adCrShow(p.d),true)+adPvBar(p)}
/* 목록 한 줄(adRows)이 걸리는 자리와 안내 글. 입찰한 적이 없으면 연결한 배우나 판 */
function adWhere(r){const c=r.c||{},L=r.day?adDayLb(r.day):null,d=L?`${L.m}월 ${L.d}일`:'',at=note=>({k:r.k,key:r.key,n:r.n,note,run:r.live&&!r.hidden&&c.status==='approved'?r.run:0}),pv='나만 보는 미리보기, ';
 if(!r.k)return null;if(r.hidden)return at('신고가 모여 숨긴 광고예요. 나에게만 보여요');if(c.status==='rejected'&&r.g===0)return at(pv+'반려돼서 고쳐야 걸려요');
 if(r.live)return at(c.status==='approved'?'오늘 걸려 있는 내 광고예요':pv+'승인되면 걸려요');
 if(r.st==='open')return at(pv+`${c.status==='approved'?'낙찰되면':'승인과 낙찰 뒤'} ${d}에 걸려요`);
 if(r.run)return at(pv+`${d}에 ${r.g===1?'걸렸던 광고예요':'걸려요'}`);
 return at(pv+(r.g===1?'걸리지 않은 광고예요':'아직 걸리지 않은 광고예요'))}
/* 자리를 다시 그림: 미리보기를 켜거나 끌 때 */
function adRe(){document.querySelectorAll('.adslot').forEach(s=>{s.dataset.ad='';if(s._ad)adServe(s,s._ad[0],s._ad[1])})}
async function adSee(id){const r=adRows().find(x=>x.id===id),c=r&&r.c,w=c&&adWhere(r),z=ms=>new Promise(r=>setTimeout(r,ms));if(!w){toast('이 광고가 걸릴 자리를 찾지 못했어요');return}
 const pv=AD.pv={k:w.k,key:w.key,d:c,note:w.note,run:w.run||0};track('ad_see',{m:{k:w.k,live:w.run?1:0}});
 const fail=()=>{if(AD.pv===pv)AD.pv=null;toast('광고 자리를 열지 못했어요. 잠시 후 다시 눌러 주세요')};
 /* 배우와 판은 그 칸을 열고, 결과 화면은 그 종류의 판(다 고른 판 먼저) 결과에서 "다음" 칸을 엶. 표는 건드리지 않음 */
 let open,sel,nb=0;
 try{if(w.k==='actor'){let n=w.n;if(!n){const {data}=await sb.from('people').select('name').eq('id',+w.key).maybeSingle();n=data&&data.name}if(!n){fail();return}
   adClose();rtHide();hashGo('#a/'+encodeURIComponent(n)+'~'+w.key);sel='.ap2-pn[data-t="cheer"]>.adslot';open=()=>{if(!PAGE||String(PAGE.pid)!==String(w.key))return;const sb=ap2R()&&ap2R().querySelector('.ap2-sub');
    /* 데스크탑은 넓어진 응원하기 칸. 새 화면이 그려질 때까지 잠깐 기다리고, 이미 칸 안을 보고 있으면 그 화면의 자리로 */
    if(adDt()&&S8.on&&!PAGE.died&&!(sb&&!sb.hidden)&&nb++<25){sel='#dtM .dt-s8';if(document.querySelector('#dtM>.s8.act')){if(!adBand()){S8V.act.go(3);dtPaint()}adMountBand()}return}sel='.ap2-pn[data-t="cheer"]>.adslot';if(PAGE&&String(PAGE.pid)===String(w.key)&&ap2R()&&(AP2.tab!=='cheer'||ap2R().querySelector('.ap2-sub').hidden))ap2Open('cheer',true)}}
  else if(w.k==='topic'){if(!TOPICS.some(t=>t.id===w.key)){fail();return}adClose();rtHide();hashGo('#'+w.key);sel='#topicView>.adslot.as-t';open=()=>{if(!PAGE&&SEL===w.key&&curView()==='topic'&&!RT.tp.panel){setTTab('vote');RT.tp.tid=SEL;RT.tp.panel=true;rtTpPaint()}}}
  else{if(!DECK.length)await loadDeck();const t=DECK.find(d=>d.cat===w.key&&firstOpenRole(d)>=d.roles.length)||fsHot().find(x=>x.cat===w.key);if(!t){fail();return}
   adClose();rtHide();await goDeck(t.id,null,null,'ad');sel=adDt()?'#dtM .dt-ad':'.d4-ad';open=()=>{const c=curTopic();if(adDt()){if(c&&c.id===t.id&&DR<c.roles.length){DR=c.roles.length;renderDeck()}adMountDesk();return}if(DECKV&&c&&c.id===t.id&&!document.querySelector('.d4-ad')){DR=c.roles.length;renderDeck();D4.pane='next';d4Paint()}}}}
 catch(e){fail();return}
 for(let i=0;i<60&&AD.pv===pv;i++){open();const s=document.querySelector(sel);if(s&&s.offsetHeight&&s._ad&&String(s._ad[1])===String(w.key)){adRe();pv.ok=1;await z(60);s.scrollIntoView({block:'center'});s.classList.remove('adc-look');void s.offsetWidth;s.classList.add('adc-look');return}await z(150)}
 if(AD.pv===pv)fail()}
addEventListener('hashchange',()=>{if(AD.pv&&AD.pv.ok){AD.pv=null;adRe()}});

/* 배우 페이지: 응원하기 칸 맨 위 */
function adMountActor(){if(adOff()||typeof PAGE==='undefined'||!PAGE||PAGE.kind!=='a'||!PAGE.pid||PAGE.died)return;const pn=document.querySelector('.ap2-pn[data-t="cheer"]');if(!pn)return;
 let s=pn.querySelector(':scope>.adslot.as-a');if(!s){s=adSlotEl('as-a');pn.prepend(s)}adServe(s,'actor',PAGE.pid)}
/* 데스크탑 배우 페이지(12/28 사선 칸, live_s8b.js): 응원하기 칸이 넓어지면 버튼 바로 아래. 소식과 기념일로 들어간 화면의 자리는 위 adMountActor 그대로.
   줄 자리는 s8Slant가 사선을 따라 놓고, 칸 아래로 넘치면 날짜 글자를 줄이고(.adc-tg), 그래도 넘치면 묶음을 그만큼 올림 */
const adBand=()=>adDt()&&document.querySelector('#dtM>.s8.act>.s8-p.in[data-p="3"] .s8-fl');
function adMountBand(){const f=adBand();if(!f||adOff()||!PAGE||PAGE.kind!=='a'||!PAGE.pid||PAGE.died)return;let s=f.querySelector(':scope>.dt-s8');
 if(!s){s=AD.ds8||(AD.ds8=adSlotEl('dt-ad dt-s8'));f.appendChild(s)}adServe(s,'actor',PAGE.pid);const P=f.closest('.s8-p');s.style.width=Math.max(240,Math.min(590*s8U(),parseFloat(P.style.width)-s8S()-46*s8U()))+'px';const k=[f.offsetTop,s.style.width,s.offsetHeight,s.dataset.ad].join();if(s._k===k&&s._f===f)return;
 const ov=()=>{s8Slant(f);return f.offsetTop+f.offsetHeight-s8Hh()+12};f._y=f._y||f.dataset.y;f.dataset.y=f._y;f.classList.remove('adc-tg');if(ov()>0){f.classList.add('adc-tg');const o=ov();if(o>0){f.dataset.y=f._y-o*796/s8Hh();s8Slant(f)}}s._f=f;s._k=[f.offsetTop,s.style.width,s.offsetHeight,s.dataset.ad].join()}
/* 칸은 클래스만 바뀌며 넓어져서 아래 감시(칸 추가)가 모를 수 있으므로 누른 뒤에도 한 번 붙임 */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#dtM [data-s8]'))setTimeout(()=>{try{adMountBand()}catch(e){}},30)});
/* 휴대폰 배우 페이지(12/31, live_m66b.js): 응원하기 띠가 열리면 버튼 아래. 자리가 좁아 팬 광고와 운영팀 축하만, 빈 자리 안내와 상상 CF는 "소식과 기념일" 화면에만 */
const adP6On=()=>!!(AD.p6&&PAGE&&AD.p6._ad&&String(AD.p6._ad[1])===String(PAGE.pid)&&/^(fan|house)$/.test(AD.p6._t||''));
function adMountP6(){const b=document.querySelector('#p6Act .p6-ad');if(!b||adOff()||!PAGE||PAGE.kind!=='a'||!PAGE.pid||PAGE.died)return;const s=AD.p6||(AD.p6=adSlotEl('as-p6'));adServe(s,'actor',PAGE.pid);if(adP6On()&&s.parentElement!==b)b.appendChild(s)}
/* 작품 페이지: 머리 아래 */
function adMountTopic(){if(adOff()||!SEL||(typeof PAGE!=='undefined'&&PAGE))return;const th=document.querySelector('#topicView>.th');if(!th)return;
 let s=document.querySelector('#topicView>.adslot.as-t');if(tpImag(TOPICS.find(t=>t.id===SEL))){if(s)s.remove();return}/* 상상 캐스팅(실존 인물): 광고 없음 */if(!s){s=adSlotEl('as-t');th.insertAdjacentElement('afterend',s)}tpHeadOrder();adServe(s,'topic',SEL)}
/* 결과 화면: "다음엔" 아래 */
function adMountResult(){if(adOff())return;document.querySelectorAll('.hc .ia-next').forEach(nx=>{const hc=nx.closest('.hc');if(!hc)return;let cat=null;
 try{const t=(typeof curTopic==='function'&&curTopic())||TOPICS.find(x=>x.id===SEL);cat=t&&t.cat}catch(e){}if(!cat)return;
 let s=nx.nextElementSibling;if(!s||!s.classList.contains('as-r')){s=adSlotEl('as-r');nx.insertAdjacentElement('afterend',s)}adServe(s,'result',cat)})}
/* 데스크탑 결과 화면(12/28 David): 배역을 다 고른 작품 화면(live_desk.js dtWork)이 휴대폰 결과 화면을 덮으므로 왼쪽 글 묶음 맨 아래에 따로 붙임.
   화면이 다시 그려져도 같은 자리를 다시 붙여 광고가 깜빡이지 않음. 덜 고른 작품에는 내 광고를 보러 왔을 때(AD.pv)만 */
const adDt=()=>typeof DT!=='undefined'&&DT.on;
function adMountDesk(){if(!adDt())return;const w=document.querySelector('#dtM.v-work .dt-wt'),t=w&&curView()==='deck'&&curTopic();if(!t||!t.cat)return;
 const on=!adOff()&&(!!w.querySelector('[data-dt="wnext"]')||!!(AD.pv&&AD.pv.k==='result'&&AD.pv.key===t.cat));let s=w.querySelector('.dt-ad');if(!on){if(s)s.remove();return}
 if(!s){s=AD.dts||(AD.dts=adSlotEl('dt-ad'));w.appendChild(s)}adServe(s,'result',t.cat)}
if(AD_ON){let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;try{adMountActor();adMountTopic();adMountResult();adMountDesk();adMountBand();adMountP6();adMeCard()}catch(e){}})}).observe(document.documentElement,{childList:true,subtree:true})}

/* 띠 누르기, 신고 */
if(AD_ON)document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="adb-"]');if(!b)return;const a=b.dataset.act;
 if(a==='adb-emb'){const r=b.closest('[data-run]');if(r)rpc('ad_hit',{p_run:+r.dataset.run,p_tap:true}).catch(()=>{});track('ad_tap',{m:{k:'embed'}});return}
 e.preventDefault();e.stopPropagation();
 if(a==='adb-menu'){const run=+b.dataset.run;dSheet('이 팬 광고',`<div class="adm"><p>팬 광고는 팬이 포인트로 하루 자리를 산 응원 메시지예요. 누군가를 깎아내리거나, 장사를 하거나, 사실이 아닌 공식 발표처럼 보이면 알려 주세요. 신고가 3건 모이면 바로 숨겨요.</p>
  <button class="adm-rp" data-act="adb-rep" data-run="${run}">신고하기</button><button class="lk" data-act="dshx">닫기</button></div>`);return}
 if(a==='adb-rep'){try{const r=await rpc('ad_report_put',{p_run:+b.dataset.run,p_sid:SID});dSheetClose();toast(r&&r.reports>=3?'신고해 주셔서 고마워요. 이 광고는 숨겼어요':'신고했어요. 운영진이 살펴볼게요');document.querySelectorAll('.adslot').forEach(s=>{s.dataset.ad=''})}catch(x){toast(errMsg?errMsg(x):'잠시 후 다시 시도해 주세요')}track('ad_report',{});return}
 if(a==='adb-go'){const run=+b.dataset.run;rpc('ad_hit',{p_run:run,p_tap:true}).catch(()=>{});track('ad_tap',{m:{k:b.dataset.lk}});
  const k=b.dataset.lk,r=b.dataset.lr,n=b.dataset.ln;if(k==='actor'&&n)hashGo('#a/'+encodeURIComponent(n));else if(k==='topic'&&r)hashGo('#'+r);else if(k==='cf'&&r)hashGo('#cf/'+r);return}
 if(a==='adb-house'){const s=b.closest('.adslot'),x=s&&s._hn;if(x){track('ad_tap',{m:{k:'house'}});nwSheet(x)}return}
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
/* 큰 화면에서 앱 전체를 키우는 배율(live_scale.js)은 데스크탑 창에는 쓰지 않음 */
const adEz=o=>{o.dataset.dt=adDt()?'1':'';o.style.zoom=adDt()&&DT.k>1?1/DT.k:''};
function adEl(){let o=document.getElementById('adCon');if(!o){o=document.createElement('div');o.id='adCon';o.className='adcon';adEz(o);o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','내 팬 광고판');document.body.appendChild(o);requestAnimationFrame(()=>o.classList.add('on'))}return o}
function adClose(){const o=document.getElementById('adCon');if(!o)return;o.removeAttribute('id');o.classList.remove('on');setTimeout(()=>o.remove(),260);document.documentElement.classList.remove('adcon-lock')}
async function adOpen(v,pre){if(!AD_ON)return;
 if(!USER||!PROF){if(typeof gaAccount==='function')gaAccount('ad');else if(typeof needLogin==='function')needLogin();return}
 document.documentElement.classList.add('adcon-lock');const o=adEl();o.innerHTML='<div class="adc-ld">불러오는 중</div>';
 await adLoad(true);const m=AD.me;if(!m){o.innerHTML=adShell('home','<p class="adc-msg">잠시 후 다시 열어 주세요</p>');return}
 if(!m.on){o.innerHTML=adShell('home','<p class="adc-msg">팬 광고판은 곧 열려요</p>');return}
 if(pre){AD.slot=null;AD.sel=new Set();AD.raise=null;AD.cid=null;AD.edit=null;await adPickSlot(pre.kind,pre.key,pre.label)}
 AD.v=v||'home';adPaint();track('ad_console',{m:{v:AD.v}})}
function adShell(v,body,foot){const back=v==='home'?['adc-x','닫기']:v==='bid'||AD.edit?['adc-home','내 광고판']:['adc-bid','자리와 날짜'];
 return `<div class="adc-in ${v}" data-act="adcon"><header class="adc-top"><button class="adc-bk" data-act="${back[0]}"><span aria-hidden="true">‹</span>${back[1]}</button>${v!=='home'&&!AD.edit?`<em class="adc-st">${v==='bid'?'1 / 2':'2 / 2'}</em>`:''}<span class="adc-pt">${adN(AD.me&&AD.me.points)}P</span></header>
 <div class="adc-body">${body}</div>${foot?`<footer class="adc-ft">${foot}</footer>`:''}</div>`}
function adPaint(){const o=document.getElementById('adCon');if(!o)return;if(AD.v==='bid'&&o.querySelector('.adp-st')){adBidSync(o);return}o.innerHTML=AD.v==='bid'?adBidV():AD.v==='make'?adMakeV():adHomeV();
 if(AD.v==='make')adPrev();if(AD.v==='bid'){adBidFit();adPicks()}}

/* 홈 */
/* 내 입찰과 그 결과, 만든 광고를 한 목록으로(12/22 David, 시안 38번 A안): 광고 하나의 하루가 한 줄, 상태 낱말은 하나.
   g 0 진행 중, 1 지난 결과, 2 아직 입찰 전. st 입찰 상태, s 보여 줄 상태, cl 색, note 셋째 줄 */
function adRows(){const m=AD.me||{},B=m.bids||[],R=m.runs||[],C=m.creatives||[],now=Date.now(),td=new Date(now+9*3600e3).toISOString().slice(0,10),same=(a,b)=>a.kind===b.kind&&a.key===b.key&&a.day===b.day;
 const won=(o,r,price)=>{const w=o.c&&o.c.status;o.run=r?r.id:0;o.hidden=!!(r&&r.hidden);o.live=o.day===td;o.g=o.day<td?1:0;
   if(o.g)return [o.hidden?'숨김':'게시 끝',o.hidden?'bad':'',`${adN(price)}P 냄${r?`, ${adN(r.imp)}명 봄, ${adN(r.tap)}명 누름`:''}`];
   if(o.hidden)return ['숨김','bad','신고가 모여 숨겼어요'];if(w==='rejected')return ['반려','bad',(o.c.why?o.c.why+', ':'')+'고쳐야 걸려요'];if(w&&w!=='approved')return ['검수 중','',`${adN(price)}P 냄, 승인되면 걸려요`];
   return o.live?['게시 중','live',`지금까지 ${adN(r&&r.imp)}명이 봤어요`]:['낙찰','win',`${adN(price)}P 냄, 이날 하루 걸려요`]};
 const L=B.map(b=>{const c=C.find(x=>x.id===b.creative),o={id:'b'+b.id,b,c,k:b.kind,key:b.key,n:b.label||'',day:b.day,st:b.status,g:1},am=adN(b.amount),w=c&&c.status;let v;
  if(b.status==='open'){o.g=0;o.shut=now>=Date.parse(b.day+'T00:00:00+09:00')-3*3600e3;const rk=b.lead?`지금 1위 예상, ${am}P`:`밀렸어요, 지금 ${am}P`;
   v=o.shut?['마감','','결과를 정리하고 있어요']:w==='rejected'?['반려','bad',(c.why?c.why+', ':'')+'고치면 다시 봐요']:w&&w!=='approved'?['검수 중','',rk]:['입찰 중',b.lead?'bid':'bad',rk]}
  else if(b.status==='won')v=won(o,R.find(r=>same(r,b)),b.price||b.amount);
  else v={lost:['유찰','',`다른 팬에게 감, ${am}P 돌려받음`],refused:['미승인','',`마감까지 승인 안 됨, ${am}P 돌려받음`],withdrawn:['거둠','',`${am}P 돌려받음`]}[b.status]||['','',''];
  [o.s,o.cl,o.note]=v;return o});
 R.filter(r=>!B.some(b=>b.status==='won'&&same(r,b))).forEach(r=>{const o={id:'r'+r.id,c:C.find(x=>x.id===r.creative),k:r.kind,key:r.key,n:(B.find(b=>b.kind===r.kind&&b.key===r.key)||{}).label||'',day:r.day,st:'won'};[o.s,o.cl,o.note]=won(o,r,r.price);L.push(o)});
 C.filter(c=>!L.some(o=>o.c===c)).forEach(c=>{const k=c.link_kind==='topic'?'topic':c.person_id||c.link_kind==='actor'?'actor':'',key=k==='topic'?c.link_ref:String((c.link_kind==='actor'?c.link_ref:c.person_id)||'');
  L.push({id:'c'+c.id,c,k,key,n:k==='topic'?((TOPICS.find(t=>t.id===key)||{}).title||''):'',day:'',g:2,s:c.status==='rejected'?'반려':c.status==='approved'?'승인':'검수 중',cl:c.status==='rejected'?'bad':'',note:c.status==='rejected'?(c.why?c.why+', ':'')+'고치면 다시 봐요':'아직 입찰하지 않았어요'})});
 return L.sort((a,b)=>a.g-b.g||(a.g===1?(a.day<b.day?1:-1):a.day<b.day?-1:1))}
function adSlotName(k,key,label){return k==='result'?`${AD_CAT[key]||key} 결과 화면`:k==='actor'?(label?`${label} 배우 페이지`:'배우 페이지'):label?`《${label}》 작품 페이지`:'작품 페이지'}
function adRowHTML(r){const L=r.day?adDayLb(r.day):null,t=(r.c&&r.c.txt)||'내 팬 광고',p=adSlotName(r.k,r.key,r.n);
 return `<li class="adr"><button class="adr-m" data-act="adc-see" data-id="${r.id}" aria-label="${L?`${L.m}월 ${L.d}일, `:''}${esc(t)}, ${r.s}, 실제 자리에서 보기"><span class="adr-d" style="background:${AD_BG[(r.c&&r.c.bg)||0]}">${L?`<b>${L.m}/${L.d}</b><small>${L.w}</small>`:'<small>날짜<br>없음</small>'}</span><span class="adr-t"><b>${esc(t)}</b><small>${esc(p)}</small><small>${esc(r.note)}</small></span></button><span class="adr-p ${r.cl}">${r.s}</span><button class="adr-o" data-act="adc-more" data-id="${r.id}" aria-label="${esc(t)}, 더 보기">⋯</button></li>`}
/* ⋯ 시트: 이 줄에서 할 수 있는 것만 */
function adMore(id){const r=adRows().find(x=>x.id===id);if(!r)return;const c=r.c,bt=(a,i,t,s)=>`<button class="adr-a" data-act="${a}" data-id="${i}">${t}<small>${esc(s)}</small></button>`,open=r.st==='open'&&!r.shut,rej=c&&c.status==='rejected',
  U=c?adRows().filter(x=>x.c===c&&x.g===0):[],uses=U.length,wonU=U.some(x=>x.st==='won'),e=r.day?adDayLb(new Date(Date.parse(r.day+'T00:00:00Z')-864e5).toISOString().slice(0,10)):null;
 dSheet((c&&c.txt)||'내 팬 광고',`<div class="adr-s"><p>${open?`${rej?esc(r.note)+'<br>':''}${e.m}월 ${e.d}일 밤 9시(한국 시간)에 마감해요. 떨어지면 전부 돌려받아요`:esc(r.note)}</p>
  ${c&&r.k?bt('adc-see',r.id,'실제 자리에서 보기',adSlotName(r.k,r.key,r.n)):''}${open&&!rej?bt('adc-raise',r.b.id,'입찰가 올리기',`지금 ${adN(r.b.amount)}P`):''}${c&&(open||r.g===2||rej&&r.g===0)?bt('adc-edit',c.id,'문구와 그림 고치기',wonU?'낙찰된 날도 다시 검수':uses>1?`${uses}일 모두 다시 검수`:'다시 검수 받아요'):''}${c&&!rej&&r.k&&r.g?bt('adc-again',r.id,r.g===2?'이 광고로 입찰하기':'같은 광고로 다시 입찰','날짜 고르기'):''}${open?bt('adc-wd',r.b.id,'입찰 거두기',`${adN(r.b.amount)}P 돌려받아요`):''}</div>`)}
function adHomeV(){const m=AD.me,L=adRows(),g=(i,t)=>{const x=L.filter(r=>r.g===i);return x.length?`<h2 class="adr-h">${t} <small>${x.length}</small></h2><ul class="adr-l">${x.map(adRowHTML).join('')}</ul>`:''};
 return adShell('home',`<h1 class="adc-h1">내 팬 광고판</h1>
  ${L.length?g(0,'진행 중')+g(2,'아직 입찰 전')+g(1,'지난 결과'):`<p class="adc-sub">포인트로 하루 자리를 사서 내가 만든 팬 광고를 걸어요. 장사가 아니라 마음을 거는 놀이예요</p><div class="adc-empty"><b>아직 건 광고가 없어요</b><p>최애 배우 생일, 수상, 광고 모델 발탁을 축하하거나 그냥 응원해 보세요. 이기면 2등보다 1P만 더 내요</p></div>`}`,
  `<button class="adr-tr" data-act="adc-tier" aria-label="서포터 등급 혜택 보기"><b>${m.tier?esc(m.tier):'첫 광고 전'}</b><i style="--p:${m.next?Math.min(100,Math.round(m.burned/m.next*100)):100}%"></i><span>${m.next?`다음 등급까지 ${adN(m.next-m.burned)}P`:'가장 높은 등급이에요'} ›</span></button><button class="adc-go" data-act="adc-new">새 광고 입찰하기</button>`)}
function adTierSheet(){dSheet('서포터 등급',`<div class="adc-perk"><p>지금까지 광고에 ${adN(AD.me.burned)}P를 썼어요</p><ul><li><b>신인</b> 첫 낙찰부터, 명예의 광고판에 이름이 남아요</li><li><b>단골</b> 누적 300P, 광고에 단골 표시</li><li><b>큰손</b> 누적 1,500P, 60일 앞까지 예약, 하루 새 입찰 10건</li><li><b>전설</b> 누적 5,000P, 전설 표시와 올해의 서포터 후보</li></ul><p>등급은 경매에서 유리하지 않아요. 같은 금액이면 먼저 낸 사람이 이겨요</p></div>`)}

/* 자리와 날짜 */
async function adPickSlot(kind,key,label){const no=++AD.n;AD.ld=!!key;AD.slot={kind,key:key?String(key):'',label:label||''};AD.days=[];AD.sel=new Set();AD.range=null;
 if(kind==='actor'&&key&&!label){try{if(typeof PAGE!=='undefined'&&PAGE&&String(PAGE.pid)===String(key))AD.slot.label=PAGE.name}catch(e){}}
 if(kind==='topic'&&key&&!label){const t=TOPICS.find(x=>x.id===key);if(t)AD.slot.label=t.title}
 if(kind==='result'&&key)AD.slot.label=AD_CAT[key]||key;
 if(key)AD.pk[kind]={key:AD.slot.key,label:AD.slot.label};else AD.floor=AD_SLOT[kind][1];
 if(AD.v==='bid'&&!AD.raise)adPaint();
 if(kind==='actor'&&AD.slot.label&&!arcFace(AD.slot.label,''))loadNames([AD.slot.label]).then(()=>{if(AD.v==='bid'&&AD.slot)adPaint()}).catch(()=>{});/* 추천 줄 밖에서 온 배우의 사진 */
 if(key){let r=null;try{r=await rpc('ad_slot_days',{p_kind:kind,p_key:AD.slot.key,p_n:60})}catch(e){}if(no!==AD.n)return;AD.ld=false;AD.days=(r&&r.days)||[];AD.floor=(r&&r.floor)||AD_SLOT[kind][1]}
 const pt=+(AD.me&&AD.me.points)||0,df=Math.ceil(AD.floor*1.5/10)*10;/* 가진 포인트로 최저가를 낼 수 있으면 기본값이 그 위로 넘지 않게 */
 if(!AD.amt||AD.amt<AD.floor||(AD.amt>pt&&pt>=AD.floor))AD.amt=Math.max(AD.floor,pt>=AD.floor?Math.min(df,Math.floor(pt/10)*10):df);
 if(AD.v==='bid'&&!AD.raise)adPaint()}
/* 다음으로 못 넘어가는 이유: b 버튼 글, m 알림, q 데려갈 자리. 다 골랐으면 null (12/22 David: 눌러도 아무 반응이 없던 것) */
/* 쓸 수 있는 포인트. 입찰가를 바꿀 때는 이미 맡긴 포인트도 셈(서버는 차액만 더 받음) */
function adPts(){return (+(AD.me&&AD.me.points)||0)+(AD.raise?+AD.raise.amount||0:0)}
function adNeed(){const s=AD.slot||{},n=AD.sel.size,pt=adPts();
 if(!s.key)return s.kind==='result'?{b:'작품 종류를 골라 주세요',m:'어떤 종류의 작품에 걸지 먼저 골라 주세요',q:'.adp-pk'}:s.kind==='topic'?{b:'작품을 골라 주세요',m:'어떤 작품에 걸지 먼저 골라 주세요',q:'.adp-pk'}:{b:'배우를 골라 주세요',m:'어떤 배우 페이지에 걸지 먼저 골라 주세요',q:'.adp-pk'};
 if(AD.ld)return {b:'날짜 불러오는 중',m:'날짜를 불러오고 있어요. 잠시만요',q:'.adc-days'};
 if(!AD.days.length)return {b:'날짜 다시 불러오기',m:'날짜를 불러오지 못했어요. 다시 불러올게요',re:1};
 if(!n)return {b:'날짜를 골라 주세요',m:'걸고 싶은 날짜를 하루 이상 골라 주세요',q:'.adc-days'};
 if(pt<AD.floor)return {b:'포인트가 모자라요',m:`이 자리는 ${adN(AD.floor)}P부터예요. 지금은 ${adN(pt)}P 있어요`,q:'.adc-amt'};
 if(AD.amt<AD.floor)return {b:`${adN(AD.floor)}P부터 낼 수 있어요`,m:`이 자리는 ${adN(AD.floor)}P부터예요`,q:'.adc-amt'};
 if(n*AD.amt>pt)return {b:'포인트가 모자라요',m:`${n>1?'날짜를 줄이거나 ':''}금액을 낮춰 주세요. 지금은 ${adN(pt)}P 있어요`,q:'.adc-amt'};
 return null}
function adGoLb(){const x=adNeed();return x?x.b:AD.raise?`${adN(AD.amt)}P로 바꾸기`:'광고 만들러 가기'}
async function adNeedGo(){const x=adNeed();if(!x)return false;toast(x.m);track('ad_need',{m:{b:x.b}});
 if(x.re){await adPickSlot(AD.slot.kind,AD.slot.key,AD.slot.label);if(AD.raise)AD.sel=new Set([AD.raise.day]);adPaint();return true}
 const o=document.getElementById('adCon'),e=o&&o.querySelector(x.q);if(e){e.classList.remove('adc-look');void e.offsetWidth;e.classList.add('adc-look')}return true}
function adRange(){let lo=null,hi=null;AD.days.forEach(d=>{if(AD.sel.has(d.day)&&d.hi){lo=Math.max(lo||0,d.lo);hi=Math.max(hi||0,d.hi)}});return lo?[lo,hi]:null}
/* 자리와 날짜(12/22 David, 시안 35번 B안): 고른 자리 하나를 실제 화면 모양으로 크게, 옆으로 밀거나 옆 화면을 눌러 바꿈.
   스크롤 없는 한 화면. 찾기는 오른쪽 아래 돋보기 하나(live_fbar.js)로 배우, 배역, 작품 어느 이름이든, 고르면 걸리는 자리까지 정해짐 */
const adKs=()=>AD.raise?[AD.slot.kind]:Object.keys(AD_SLOT);
const adTd=(d,i)=>`<button class="adc-day dim" data-act="adc-dim" tabindex="${i?-1:0}"><small>${d.w}</small><b>${d.d}</b><i class="h0" aria-hidden="true"><s></s><s></s><s></s></i></button>`;
/* 미리보기에 넣을 대상: 고른 것, 없으면 추천 줄의 첫 번째 */
function adPvKey(k){const p=AD.slot&&AD.slot.kind===k&&AD.slot.key?AD.slot:AD.pk[k];if(p&&p.key)return {key:String(p.key),n:p.label};const x=((AD.L&&AD.L[k])||[])[0];return x?{key:x.key,n:x.n}:{key:'',n:''}}
function adImg(k,key,n){if(k==='actor')return n?arcFace(n,''):'';const t=TOPICS.find(x=>x.id===key);return t?arcPo(fsPo(t)):''}
/* 작은 화면 그림: 실제 화면과 같은 폭 393px로 그리고 통째로 줄임(--z). 광고 띠는 진짜 띠와 같은 부품 */
function adMini(k){if(adDt())return adMiniDt(k);const p=adPvKey(k),ad=(txt,occ,bg,im)=>adFanHTML({txt,occasion:occ,bg,img_kind:im||'',nick:(PROF&&PROF.nickname)||'내 닉네임',tier:(AD.me&&AD.me.tier)||'신인'},true);
 const tb='<div class="am-tb"><i></i><i></i><i></i><i></i></div>',ln='<div class="am-l"><i></i><i></i></div>',tabs=(L,on,c)=>`<div class="am-t ${c}">${L.map(x=>`<span${x===on?' class="on"':''}>${x}</span>`).join('')}</div>`;
 if(k==='actor'){const u=adImg(k,p.key,p.n);return `<div class="am-ph"${arcBg(u)}></div><div class="am-sh"><b class="am-n">${esc(p.n?dnS(p.n):'배우 이름')}</b>${tabs(['알아보기','캐스팅','응원하기','팬 라운지'],'응원하기','u')}${ad('오래오래 좋아할게요','응원',1,'silhouette')}<div class="am-b">${ln}${ln}</div></div>${tb}`}
 if(k==='topic'){const u=adImg(k,p.key),c=AD.tp[p.key]||{r:['','',''],c:['','']};return `<div class="am-in">${ad('다시 봐도 최고예요','응원',3)}<div class="am-hd"><span${arcBg(u)}></span><b>${esc(p.n||'작품 이름')}</b></div>${tabs(['배역 투표','팀','이야기','작품 정보'],'배역 투표','p')}<b class="am-n">${esc(c.r[0]||'배역')}</b><div class="am-c">${c.c.map(n=>`<span${arcBg(n?arcFace(n,''):'')}><b>${esc(n?dnS(n):'')}</b></span>`).join('')}</div></div>${tb}`}
 const L=fsHot().filter(t=>!p.key||t.cat===p.key).slice(0,3);return `<div class="am-in r">${tabs(['내 선택','모두의 선택','이야기','다음'],'다음','s')}${['이 배우의 다른 배역','닮은 배역','비슷한 작품'].map((h,i)=>`<div class="am-r"><span${L[i]?arcBg(arcPo(fsPo(L[i]))):''}></span><p><small>${h}</small><b>${esc(L[i]?`《${L[i].title}》`:'')}</b></p></div>`).join('')}${ad('오늘도 즐겁게 캐스팅해요','응원',2)}<div class="am-go">다음 판 고르기</div></div>${tb}`}
/* 데스크탑에서 보는 중이면(12/28 David) 데스크탑 화면을 1440 x 900으로 그려 줄임. 띠가 걸리는 곳은 실제 데스크탑 화면과 같게(docs/rules/2026-12-28-ad-desktop.md). ad 넣을 띠 */
const AD_WHERE={actor:'배우 페이지에서 응원하기를 누르면 나와요',topic:'작품 페이지의 이야기와 작품 정보 맨 위에 나와요',result:'배역을 다 고른 화면의 왼쪽 아래에 나와요'};
function adMiniDt(k,ad){const p=adPvKey(k),nm=n=>esc(n?dnS(n):''),hd=on=>`<div class="wm-hd"><b>CASTVERSE</b>${['내 최애','캐스팅','나','아카이브','이야기'].map(x=>`<span${x===on?' class="on"':''}>${x}</span>`).join('')}<i></i></div>`,tabs=(L,on)=>`<div class="wm-tb">${L.map(x=>`<span${x===on?' class="on"':''}>${x}</span>`).join('')}</div>`,ln='<div class="wm-bx"><i></i><i></i></div>';
 if(k==='actor')return `${hd('아카이브')}<div class="wm-s8"><div class="p0"${arcBg(adImg(k,p.key,p.n))}><b class="wm-n">${nm(p.n)||'배우 이름'}</b></div><div class="p1"><em>알아보기</em></div><div class="p2"><em>캐스팅</em></div><div class="p3"><span${arcBg(adImg(k,p.key,p.n))}></span><div class="l0">오늘의 응원</div><b class="l1">응원</b><div class="l2"><i class="m">오늘의 응원 보내기</i><i>소식과 기념일</i></div><div class="l3">${ad||adDemo('오래오래 좋아할게요',1,'silhouette')}</div></div><div class="p4"><em>팬 라운지</em></div></div>`;
 if(k==='topic')return `${hd('캐스팅')}<div class="wm-md">${ad||adDemo('다시 봐도 최고예요',3)}<div class="wm-tt"><span${arcBg(adImg(k,p.key))}></span><b>${esc(p.n||'작품 이름')}</b></div>${tabs(['배역 투표','팀','이야기','작품 정보'],'이야기')}${ln}${ln}${ln}</div>`;
 const t=adResT(p.key),c=t&&AD.tp['r:'+t.id],R=(c&&c.length?c:[{},{},{},{}]);
 return `${hd('캐스팅')}<div class="wm-po"${t?arcBg(arcPo(fsPo(t))):''}></div><div class="wm-wt"><b class="wm-n">${esc(t?t.title:'작품 이름')}</b><p>모든 배역을 채웠어요</p><u>다음 작품 고르기</u><u>친구에게 물어보기</u>${ad||adDemo('오늘도 즐겁게 캐스팅해요',2)}</div><div class="wm-rl">${R.map(x=>`<div><span${arcBg(x.o?arcFace(x.o,''):'')}><b>${nm(x.o)}</b></span><span${arcBg(x.c?arcFace(x.c,''):'')}><b>${x.c?'대신<br>'+nm(x.c):''}</b></span></div>`).join('')}</div>`}
const adDemo=(txt,bg,im)=>adFanHTML({txt,occasion:'응원',bg,img_kind:im||'',nick:(PROF&&PROF.nickname)||'내 닉네임',tier:(AD.me&&AD.me.tier)||'신인'},true);
/* 결과 화면 그림에 쓸 작품 하나: 그 종류에서 요즘 뜨는 것 */
function adResT(cat){return fsHot().find(t=>(!cat||t.cat===cat)&&fsPo(t))}
async function adResPv(cat){const t=adResT(cat),id=t&&'r:'+t.id;if(!t||AD.tp[id])return;AD.tp[id]=[];try{const {data:R}=await sb.from('roles').select('id,ch,orig').eq('topic_id',t.id).order('id').limit(4);if(!R||!R.length)return;
 const {data:C}=await sb.from('candidates').select('role_id,name').in('role_id',R.map(x=>x.id)).eq('in_set',true).order('id').limit(60),u=[],L=R.map(x=>{const c=(C||[]).find(y=>y.role_id===x.id&&!u.includes(y.name)&&y.name!==x.orig);if(c)u.push(c.name);return {o:x.orig||'',c:c?c.name:''}});
 await loadNames(L.flatMap(x=>[x.o,x.c]).filter(Boolean)).catch(()=>{});AD.tp[id]=L;if(document.getElementById('adCon'))AD.v==='make'?adPrev():adPaint()}catch(e){}}
/* 판 미리보기에 쓸 배역 이름과 후보 두 명(공개 정보, 한 번만) */
async function adTopicPv(id){if(!id||AD.tp[id])return;AD.tp[id]={r:['','',''],c:['','']};try{const {data:R}=await sb.from('roles').select('id,ch').eq('topic_id',id).order('id').limit(1);if(!R||!R.length)return;
 const {data:C}=await sb.from('candidates').select('name').eq('role_id',R[0].id).eq('in_set',true).order('id').limit(2),c=(C||[]).map(x=>x.name);if(c.length)await loadNames(c).catch(()=>{});
 AD.tp[id]={r:[chS(R[0].ch)],c:[c[0]||'',c[1]||'']};if(AD.v==='bid')adPaint()}catch(e){}}
/* 추천 줄: 내 최애와 최근 캐스팅, 셋보다 적으면 요즘 배우와 열린 작품으로 채움 */
async function adPicks(){const u=USER?USER.id:'';if(AD.L&&AD.Lk===u)return;AD.Lk=u;const A=[],T=[],put=(L,key,n)=>{key=String(key||'');if(key&&n&&!L.some(x=>x.key===key))L.push({key,n})};
 try{await Promise.all([favLoad(),tk2Mine()])}catch(e){}
 const O=fsHot();try{favAll().forEach(x=>{if(x.k==='a')put(A,x.ref,x.label);else{const t=O.find(y=>y.id===x.ref);if(t)put(T,t.id,t.title)}});(TK2.me||[]).forEach(v=>{put(A,v.pid,v.nm);const t=O.find(y=>y.id===v.tid);if(t)put(T,t.id,t.title)})}catch(e){}
 const own={actor:A.length>2,topic:T.length>2};if(!own.actor)try{(await fsSug()).forEach(x=>put(A,x.pid||x.id,x.name))}catch(e){}if(!own.topic)O.slice(0,8).forEach(t=>put(T,t.id,t.title));
 AD.L={actor:A.slice(0,10),topic:T.slice(0,10),own};if(AD.v==='bid')adPaint();try{await loadNames(AD.L.actor.map(x=>x.n))}catch(e){}if(AD.v==='bid')adPaint()}
function adPkHTML(){const s=AD.slot;if(s.kind==='result'){const cats=[...new Set(fsHot().map(t=>t.cat).filter(c=>AD_CAT[c]))];
  return cats.map(c=>`<button class="adp-ch${s.key===c?' on':''}" data-act="adc-pk" data-k="result" data-key="${c}" data-n="${AD_CAT[c]}" aria-pressed="${s.key===c}">${AD_CAT[c]}</button>`).join('')}
 let L=(AD.L&&AD.L[s.kind])||[];if(s.key&&!L.some(x=>x.key===String(s.key)))L=[{key:String(s.key),n:s.label},...L];
 if(!L.length)return '<span class="adp-tg sk"><span class="ph"></span></span>'.repeat(5);
 return L.map(x=>{const u=adImg(s.kind,x.key,x.n),n=s.kind==='actor'?dnS(x.n):x.n;return `<button class="adp-tg${x.key===String(s.key)?' on':''}" data-act="adc-pk" data-k="${s.kind}" data-key="${esc(x.key)}" data-n="${esc(x.n)}" aria-pressed="${x.key===String(s.key)}"><span class="ph"${arcBg(u)}>${u?'':`<i>${esc(n)}</i>`}</span><small>${esc(n)}</small></button>`}).join('')}
function adSum(){const n=AD.sel.size,r=adRange();return `<b>${n?`${n}일, 최대 ${adN(n*AD.amt)}P`:'하루에 낼 포인트'}</b><small>${r?`낙찰 예상 ${adN(r[0])}~${adN(r[1])}P`:n?'떨어지면 돌려받아요':`${adN(AD.floor)}P부터`}</small>`}
function adLowHTML(){const s=AD.slot,own=AD.L&&AD.L.own&&AD.L.own[s.kind];
 const lb=s.kind==='result'?'어떤 종류의 작품에 걸까요?':own?'내 최애와 최근 캐스팅':s.kind==='actor'?'어떤 배우에게 걸까요?':'어떤 작품에 걸까요?';
 const days=s.key&&AD.days.length?AD.days.map(d=>{const L=adDayLb(d.day),dis=d.closed||d.taken,on=AD.sel.has(d.day);return `<button class="adc-day${on?' on':''}${d.mine?' mine':''}" data-act="adc-day" data-d="${d.day}"${dis?' disabled':''} aria-pressed="${on}" aria-label="${L.m}월 ${L.d}일 ${L.w}요일, 경쟁 ${['없음','조금','보통','많음'][d.heat]}${dis?', 마감':''}"><small>${L.d===1?L.m+'월':L.w}</small><b>${L.d}</b>${d.mine?`<em>${adN(d.mine.amount)}P</em>`:dis?'<em>마감</em>':`<i class="h${d.heat}"><s></s><s></s><s></s></i>`}</button>`}).join('')
  :Array.from({length:10},(_,i)=>adTd(adDayLb(new Date(Date.now()+(33+i*24)*3600e3).toISOString().slice(0,10)),i)).join('');
 return `${adDt()?`<p class="adp-wh">${AD_WHERE[s.kind]}</p>`:''}${AD.raise?'':`<div class="adp-lb"><span>${lb}</span>${s.key?'<button data-act="adc-hall">명예의 광고판 ›</button>':''}</div><div class="adp-pk">${adPkHTML()}</div>`}
 <div class="adc-days">${days}</div>
 <div class="adc-amt${s.key?'':' dim'}"><button data-act="adc-dn" aria-label="10P 내리기">−</button><label><input id="adAmt" type="number" inputmode="numeric" min="${AD.floor}" step="10" value="${AD.amt}" aria-label="하루에 낼 포인트"><span>P</span></label><button data-act="adc-up" aria-label="10P 올리기">+</button><p class="adc-sum">${adSum()}</p></div>`}
function adBidFt(){return `<button class="adc-go${adNeed()?' off':''}" data-act="${AD.raise?'adc-raiseok':'adc-tomake'}">${adGoLb()}</button>${AD.raise?'':fbMag('adc-find','배우, 배역, 작품 찾기')}`}
function adBidV(){if(!AD.slot)AD.slot={kind:'actor',key:'',label:''};
 return adShell('bid',`<div class="adp-st" role="group" aria-label="${AD.raise?'입찰가 바꾸기':'광고를 걸 자리'}">${adKs().map(k=>`<button class="adp-c" data-act="adc-kind" data-k="${k}"><span class="adp-f"><span class="adp-m nc-keep" aria-hidden="true"></span></span><b>${AD.raise?esc(adSlotName(k,AD.slot.key,AD.slot.label)):AD_SLOT[k][0]}</b><small></small></button>`).join('')}</div><div class="adp-lo"></div>`,' ')}
/* 바뀐 곳만 다시 그림: 큰 화면은 자리에 둔 채 미끄러지고, 줄들의 옆 스크롤도 그대로 */
function adBidSync(o){const K=adKs(),i=K.indexOf(AD.slot.kind);
 o.querySelectorAll('.adp-c').forEach((c,j)=>{const k=c.dataset.k,off=K.length<2?0:((j-i+4)%3)-1,p=adPvKey(k),on=k===AD.slot.kind;c.style.setProperty('--o',off);c.classList.toggle('on',on);c.setAttribute('aria-pressed',on);
  c.querySelector(':scope>small').textContent=`하루 ${adN(on&&AD.days.length?AD.floor:AD_SLOT[k][1])}P부터`;const h=adMini(k),m=c.querySelector('.adp-m');if(c._h!==h){c._h=h;m.innerHTML=h}if(k==='topic'&&on&&!adDt())adTopicPv(p.key);if(k==='result'&&on&&adDt())adResPv(p.key)});
 const lo=o.querySelector('.adp-lo'),ft=o.querySelector('.adc-ft'),h=adLowHTML(),f=adBidFt();
 if(lo._h!==h){const k=AD.slot.kind,q=['.adp-pk','.adc-days'],x=lo._k===k?q.map(c=>(lo.querySelector(c)||{}).scrollLeft||0):[0,0];lo._h=h;lo._k=k;lo.innerHTML=h;q.forEach((c,n)=>{const e=lo.querySelector(c);if(e)e.scrollLeft=x[n]})}
 if(ft._h!==f){ft._h=f;ft.innerHTML=f}}
/* 미리보기 크기: 남는 높이에 맞춤 */
function adBidFit(){const o=document.getElementById('adCon'),st=o&&o.querySelector('.adp-st');if(!st)return;adBidSync(o);const f=()=>{if(adDt()){const W=Math.max(200,Math.min(st.clientWidth,(st.clientHeight-72)*1.6));st.style.setProperty('--w',W+'px');st.style.setProperty('--h',W/1.6+'px');st.style.setProperty('--z',W/1440);return}const H=Math.max(120,Math.min(st.clientHeight-54,st.clientWidth*1.12));st.style.setProperty('--h',H+'px');st.style.setProperty('--z',H/852)};f();new ResizeObserver(f).observe(st)}
function adKind(k){if(!k||AD.raise||AD.slot.kind===k)return;AD.cr=null;AD.amt=0;const p=AD.pk[k]||{};track('ad_place',{m:{k}});return adPickSlot(k,p.key||'',p.label)}
function adPick(k,key,n){if(AD.slot.kind===k&&String(AD.slot.key)===String(key))return;if(AD.slot.kind!==k)AD.amt=0;AD.cr=null;return adPickSlot(k,key,n)}
/* 옆으로 밀어 자리 바꾸기 */
document.addEventListener('pointerdown',e=>{const st=e.target.closest&&e.target.closest('.adp-st');AD.dx=st&&!AD.raise&&!adDt()?{st,x:e.clientX,y:e.clientY,d:0}:null});
document.addEventListener('pointermove',e=>{const m=AD.dx;if(!m)return;m.d=e.clientX-m.x;if(Math.abs(m.d)<6)return;m.st.classList.add('drag');m.st.style.setProperty('--dx',m.d+'px')});
for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{const m=AD.dx;AD.dx=null;if(!m)return;m.st.classList.remove('drag');m.st.style.removeProperty('--dx');if(Math.abs(m.d)<10)return;AD.sw=Date.now();if(Math.abs(m.d)<36)return;const K=adKs(),i=K.indexOf(AD.slot.kind);adKind(K[(i+(m.d<0?1:2))%3])});
/* 찾기: 배우는 배우 페이지에, 작품과 배역은 그 작품의 작품 페이지에 */
function adFind(){const g=(t,L,k,po)=>L&&L.length?`<div class="fb-s"><h3>${t}</h3>${fbGrid(L.slice(0,9),x=>fbCard(x,`data-k="${k}" data-key="${esc(String(x.id))}" data-n="${esc(x.n)}"`,po))}</div>`:'';
 fbOpen({k:'ad',t:'어디에 걸까요?',ph:'배우, 배역, 작품 이름',hint:'<p class="fb-e">배우를 고르면 배우 페이지에, 배역이나 작품을 고르면 그 작품 페이지에 걸려요</p>',
  run:async q=>{const [A,T]=await Promise.all([fbFind(q,'a').catch(()=>null),fbFind(q,'t').catch(()=>null)]);if(!A&&!T)throw 0;const a=g('배우 페이지',A,'actor',0),t=g('작품 페이지',T,'topic',1);
   /* 찾은 말이 배우 이름이면 배우 먼저, 작품이나 배역 이름과 꼭 같으면 판 먼저 */const n=fbN(q),nm=x=>fbN(x.n+' '+dispName(x.n));
   return !(A||[]).some(x=>nm(x).includes(n))||(!A.some(x=>fbN(x.n)===n)&&(T||[]).some(x=>fbN(x.n)===n||fbN(x.sub).startsWith(n+'역')))?t+a:a+t},
  pick:c=>adPick(c.dataset.k,c.dataset.key,c.dataset.n)})}
document.addEventListener('input',e=>{if(e.target.id==='adAmt'){AD.amt=Math.max(0,parseInt(e.target.value||'0',10)||0);adFootSum()}
 if(e.target.closest&&e.target.closest('#adMk'))adFormRead()});
function adFootSum(){const o=document.getElementById('adCon');if(!o||AD.v!=='bid')return;const s=o.querySelector('.adc-sum'),g=o.querySelector('.adc-ft .adc-go');if(s)s.innerHTML=adSum();if(g){g.classList.toggle('off',!!adNeed());g.textContent=adGoLb()}
 /* 적는 중인 칸을 다시 그리지 않게, 다음 그리기 때는 꼭 다시 */const lo=o.querySelector('.adp-lo');if(lo)lo._h='';o.querySelector('.adc-ft')._h=''}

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
  <ul class="adc-rules">${AD.edit?'':'<li>이기면 2등보다 1P만 더 내고, 낸 포인트는 사라져요. 떨어지면 전부 돌려받아요</li>'}<li>AI가 먼저 보고, 운영진이 승인해야 걸려요</li><li>가게, 판매, 연락처, 바깥 링크는 넣을 수 없어요</li><li>누구도 깎아내리지 않아요, 사생활과 소문은 다루지 않아요</li></ul>`,
  `<button class="adc-go" data-act="adc-submit">${AD.edit?'고쳐서 다시 검수 받기':`${adN(tot)}P 맡기고 입찰`}</button>`)}
function adFormRead(){const c=AD.cr;if(!c)return;const v=id=>{const e=document.getElementById(id);return e?e.value:null};
 const t=v('adTx');if(t!=null)c.txt=t;const oc=v('adOc');if(oc!=null)c.occasion=oc;const br=v('adBr');if(br!=null)c.brand=br;const em=v('adEm');if(em!=null&&c.img_kind==='embed')c.img_ref=em.trim();
 const k=document.getElementById('adCnt');if(k)k.textContent=c.txt.length+'/30';adPrev()}
function adPrev(){const p=document.getElementById('adPv');if(!p)return;let d;
 if(AD.cid){const x=(AD.me.creatives||[]).find(y=>y.id===AD.cid);if(x)d={...x};}
 if(!d){const c=AD.cr;d={...c,img:c.img_kind==='poster'?(((TOPICS.find(t=>t.id===c.poster_tid)||{}).work||{}).poster||'').replace('/w342/','/w500/'):c.img_ref}}
 else d=adCrShow(d);
 d.txt=d.txt||'여기에 한 줄 문구가 보여요';d.nick=PROF.nickname;d.tier=AD.me.tier;const k=adDt()&&!AD.edit&&AD.slot&&AD.slot.key?AD.slot.kind:'',h=adFanHTML(d,true);p.innerHTML=h+(k?`<div class="adp-f"><div class="adp-m nc-keep" aria-hidden="true">${adMiniDt(k,h)}</div></div><p class="adc-fine">${AD_WHERE[k]}</p>`:'')}

/* 콘솔 클릭 */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="adc-"],[data-act="ad-open"]');if(!b)return;const a=b.dataset.act;e.preventDefault();
 if(a==='ad-open'){adOpen('home');return}
 if(a==='adc-x'){adClose();return}
 if(a==='adc-home'){AD.v='home';AD.edit=null;AD.cr=null;if(AD.raise){AD.raise=null;AD.sel=new Set();AD.amt=0;if(AD.slot)AD.slot=null}adPaint();return}
 if(a==='adc-save'){adClose();if(typeof gaAccount==='function')gaAccount('ad');return}
 if(a==='adc-new'){AD.raise=null;AD.cid=null;AD.edit=null;AD.cr=null;if(!AD.slot){let k='actor',key='';try{if(PAGE&&PAGE.kind==='a'){key=PAGE.pid}else if(SEL&&!PAGE){k='topic';key=SEL}}catch(x){}await adPickSlot(k,key)}AD.v='bid';adPaint();return}
 if(a==='adc-kind'){if(Date.now()-AD.sw>350)adKind(b.dataset.k);return}
 if(a==='adc-pk'){adPick(b.dataset.k,b.dataset.key,b.dataset.n);return}
 if(a==='adc-find'){adFind();return}
 if(a==='adc-dim'){adNeedGo();return}
 if(a==='adc-day'){const d=b.dataset.d;if(AD.raise)AD.sel=new Set([d]);else if(AD.sel.has(d))AD.sel.delete(d);else AD.sel.add(d);adPaint();return}
 if(a==='adc-up'||a==='adc-dn'){AD.amt=Math.max(AD.floor,(AD.amt||0)+(a==='adc-up'?10:-10));adPaint();return}
 if(a==='adc-hall'){let L=[];try{L=await rpc('ad_hall',{p_kind:AD.slot.kind,p_key:AD.slot.key,p_lim:30})||[]}catch(x){}
  dSheet('명예의 광고판',L.length?`<ul class="adh">${L.map(h=>{const d=adDayLb(h.day);return `<li style="--adbg:${AD_BG[h.bg||0]}"><small>${d.m}/${d.d} ${esc(AD_KIND[h.kind]||'')}</small><b>${h.occasion?esc(h.occasion)+', ':''}${esc(h.txt)}</b><em>${esc(h.nick||'팬')} 님${h.tier?', '+esc(h.tier):''}</em></li>`}).join('')}</ul>`:'<p class="adm">아직 이 자리에 걸린 팬 광고가 없어요. 첫 이름을 남겨 보세요</p>');return}
 if(a==='adc-tomake'){if(await adNeedGo())return;AD.v='make';adPaint();return}
 if(a==='adc-bid'){AD.v='bid';adPaint();return}
 if(a==='adc-more'){adMore(b.dataset.id);return}
 if(a==='adc-tier'){adTierSheet();return}
 if(a==='adc-again'){const r=adRows().find(x=>x.id===b.dataset.id);if(!r)return;dSheetClose();AD.raise=null;AD.edit=null;AD.cr=null;AD.cid=r.c.id;AD.amt=0;let n=r.n;if(!n&&r.k==='actor')try{n=((await sb.from('people').select('name').eq('id',+r.key).maybeSingle()).data||{}).name||''}catch(x){}await adPickSlot(r.k,r.key,n);AD.v='bid';adPaint();return}
 if(a==='adc-raise'){dSheetClose();const bd=(AD.me.bids||[]).find(x=>x.id===+b.dataset.id);if(!bd)return;await adPickSlot(bd.kind,bd.key,bd.label);AD.raise=bd;AD.sel=new Set([bd.day]);AD.amt=bd.amount+10;AD.v='bid';adPaint();return}
 if(a==='adc-raiseok'){if(AD.busy||await adNeedGo())return;AD.busy=true;b.disabled=true;try{await rpc('ad_bid_put',{p_kind:AD.raise.kind,p_key:AD.raise.key,p_day:AD.raise.day,p_amount:AD.amt,p_creative:AD.raise.creative});toast(`입찰가를 ${adN(AD.amt)}P로 바꿨어요`);track('ad_raise',{});AD.raise=null;await adLoad(true);AD.v='home';adPaint()}catch(x){toast(errMsg?errMsg(x):'바꾸지 못했어요');b.disabled=false}AD.busy=false;return}
 if(a==='adc-wd'){if(!confirm('이 입찰을 거둘까요? 맡긴 포인트는 바로 돌려받아요'))return;try{await rpc('ad_bid_withdraw',{p_id:+b.dataset.id});dSheetClose();toast('거뒀어요, 포인트를 돌려받았어요');track('ad_withdraw',{});await adLoad(true);adPaint()}catch(x){toast(errMsg?errMsg(x):'거두지 못했어요')}return}
 if(a==='adc-see'){dSheetClose();adSee(b.dataset.id);return}
 if(a==='adc-edit'){dSheetClose();const x=(AD.me.creatives||[]).find(y=>y.id===+b.dataset.id);if(!x)return;AD.edit=x.id;AD.cid=null;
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
/* 데스크탑 창: 바깥의 어두운 곳을 누르면 닫힘(적던 글이 있는 만들기 화면은 빼고). 창 크기를 바꿔 휴대폰 화면과 오가면 다시 그림 */
document.addEventListener('click',e=>{if(e.target.id==='adCon'&&adDt()&&AD.v!=='make')adClose()});
addEventListener('resize',()=>setTimeout(()=>{const n=adDt()?'1':'',o=document.getElementById('adCon');if(!o)return;const w=o.dataset.dt;adEz(o);if(w===n||!o.querySelector('.adc-in'))return;if(AD.v==='make')adFormRead();o.innerHTML='';adPaint()},80));
/* 알림 링크 #adboard: 나 탭으로 가서 콘솔을 엶 */
(function(){if(!AD_ON)return;const f=navSpecial;navSpecial=function(h){if(h==='adboard'){const me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me';setTimeout(()=>adOpen('home'),300);hashGo(me);return}return f(h)}})();
/* 화면 점검용(?adqa=1): 서버에 아무것도 쓰지 않고 콘솔을 가짜 기록으로 그려 봄 */
if(/[?&]adqa=1/.test(location.search))window.__adqa=async(me,v,slot,cr)=>{AD.me=me;AD.meAt=Date.now()+1e9;if(!PROF)PROF={nickname:'QA 팬'};document.documentElement.classList.add('adcon-lock');adEl();
 if(slot){await adPickSlot(slot.kind,slot.key,slot.label);if(slot.day!=null&&AD.days[slot.day])AD.sel=new Set([AD.days[slot.day].day])}if(cr)AD.cr={...adDefCr(),...cr};AD.v=v;adPaint();return AD.days.length};
