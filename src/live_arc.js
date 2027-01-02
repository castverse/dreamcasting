/* @load 20261222-0100 아카이브 = 도감(12/21 David 승인, 시안 24)
   투표, 마감, 득표, 순위가 없는 찾아보는 곳. 첫 화면(오늘의 도감, live_root.js), 작품(연도와 장르), 배우(이름 첫 글자), 배역(16 유형), 배역 페이지(#role/번호), 내 도감(#mydex), 찾기(#find).
   자료는 arc_* 읽기 함수(380). 열린 판 목록은 캐스팅의 "판 고르기" 시트로 옮김(live_cast4.js). 되돌리기는 이 작업 커밋을 되돌림(첫 화면과 작품 페이지가 함께 바뀌어 스위치만으로는 다 돌아가지 않음) */
const ARC_ON=true;
/* 작품 도감이 처음 펼쳐지는 해: 1월부터 3월까지는 올해 작품이 거의 공개 전이라 지난해부터(1/2) */
const arcY0=Y=>{const y=NOW_Y-(new Date().getMonth()<3?1:0);return Y.includes(y)?y:Y.includes(NOW_Y)?NOW_Y:Y[Y.length-1]};
const ARC={v:null,k:'',meta:null,mine:null,mineAt:0,today:undefined,year:0,gen:'',reg:'',ini:'ㄱ',sort:'name',type:'WDMG',q:'',find:null,role:null,L:{},pos:{},seq:0};
const ARC_SEG=[['explore','작품'],['actors','배우'],['types','배역'],['mydex','내 도감']];
/* 이름순(12/22 David, B안): ㄱ~ㅎ에는 한국 배우만, 외국 배우는 영문 이름으로 A~Z에. 보이는 큰 이름과 자리가 늘 같게 */
/* 배우 정렬(12/22 David): 인기 순서는 쓰지 않음. 최근 작품순과 내 취향순은 첫 글자 없이 전체로도 봄 */
const ARC_SORT=[['name','이름순'],['recent','최근 작품순'],['taste','내 취향순']];
const ARC_INI=['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const ARC_GEN=['드라마','로맨스','코미디','액션','스릴러','SF, 판타지','공포','가족','역사','음악','애니메이션'];
const arcPo=p=>!p?'':/^data:/.test(p)?p:/^https?:/.test(p)?ckSz(p,'w342'):'https://image.tmdb.org/t/p/w342'+p;
const arcFace=(n,p)=>{const u=n&&typeof hcImg==='function'?hcImg(n):'';return u||(p?'https://image.tmdb.org/t/p/w500'+p:'')};
const arcBg=u=>u?` style="background-image:url('${esc(String(u).replace(/'/g,'%27'))}')"`:'';
const arcIc=(p,s)=>`<svg width="${s||18}" height="${s||18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ARC_P={find:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',sort:'<path d="M4 7h16M7 12h10M10 17h4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'};
function arcParse(h){h=h||'';const m=/^role\/(\d+)$/.exec(h);if(m)return {v:'role',id:+m[1]};return ({explore:{v:'works'},actors:{v:'people'},types:{v:'roles'},mydex:{v:'mine'},find:{v:'find'},search:{v:'find'}})[h]||null}
function arcHash(){return decodeURIComponent(location.hash.slice(1))}
function arcTypeLine(c){return `${({WL:'다정하고 밝은 쪽이며',WD:'다정하지만 그늘이 있고',CL:'냉정하지만 밝은 쪽이며',CD:'냉정하고 그늘이 있으며'})[c.slice(0,2)]}, ${c[2]==='M'?'머리로':'몸으로'} ${c[3]==='G'?'누군가를 지키는':'원하는 것을 차지하는'} 결이에요`}
/* ---------- 자료 ---------- */
async function arcMeta(){if(ARC.meta)return ARC.meta;try{const o=JSON.parse(localStorage.getItem('dc_c_arc2')||'null');if(o&&Date.now()-o.t<864e5)return ARC.meta=o.d}catch(e){}
 if(!ARC.metaP)ARC.metaP=rpc('arc_meta').then(d=>{if(d&&d.years){ARC.meta=d;try{localStorage.setItem('dc_c_arc2',JSON.stringify({t:Date.now(),d}))}catch(e){}}return ARC.meta}).finally(()=>{ARC.metaP=null});return ARC.metaP}
async function arcToday(){if(ARC.today!==undefined)return ARC.today;const kd=new Date(Date.now()+9*36e5).toISOString().slice(0,10);try{const o=JSON.parse(localStorage.getItem('dc_c_arct')||'null');if(o&&o.k===kd&&o.d)return ARC.today=o.d}catch(e){}if(!ARC.todayP)ARC.todayP=rpc('arc_today').then(d=>{if(d)try{localStorage.setItem('dc_c_arct',JSON.stringify({k:kd,d}))}catch(e){}return ARC.today=d||null}).finally(()=>{ARC.todayP=null});return ARC.todayP}
function arcGuest(){try{return pend().filter(p=>p.rid&&p.cid)}catch(e){return []}}
/* 내 도감: 득표를 낸 배우와 작품, 별점. 게스트는 기기의 체험 표를 넘겨 이름과 사진만 받음 */
async function arcMine(force){if(ARC.mine&&!force&&Date.now()-ARC.mineAt<6e4)return ARC.mine;if(ARC.mineP)return ARC.mineP;const g=arcGuest();
 ARC.mineP=rpc('arc_mine',USER?{}:{p_rids:g.map(p=>+p.rid),p_cids:g.map(p=>+p.cid)}).then(d=>{if(d){ARC.mine=d;ARC.mineAt=Date.now();ARC.pset=new Set(d.people.map(x=>+x.id));ARC.wmap=new Map(d.works.map(x=>[x.k,x]))}return ARC.mine}).finally(()=>{ARC.mineP=null});return ARC.mineP}
function arcFavs(k){try{return favLocal().filter(x=>x.k===k)}catch(e){return []}}
/* ---------- 조각 ---------- */
/* 사진 모양 구분(12/22 David, live_frame.css): 작품은 액자와 번지는 빛, 배우는 테두리 없는 프로필, 배역은 아치와 뒤 후광 */
const arcGlow=u=>u?`<i class="fr-gw"${arcBg(u)} aria-hidden="true"></i>`:'';
function arcWork(x){const m=ARC.wmap&&ARC.wmap.get(x.k),km=String(x.k||'').split(':'),mk=m?(m.s?`<em class="arc-mk">★ ${(m.s/20).toFixed(1)}</em>`:m.c?'<em class="arc-mk">캐스팅함</em>':''):'';
 return `<button type="button" class="arc-c w" data-act="arc-w" data-m="${km[0]==='movie'?'movie':'tv'}" data-id="${+km[1]}" aria-label="${esc(x.t)}${x.y?', '+x.y+'년':''}${x.c?', '+esc(x.c)+' 역':''}">${arcGlow(arcPo(x.p))}<span class="ph"${arcBg(arcPo(x.p))}>${x.p?'':`<i>${esc(x.t)}</i>`}</span>${mk}</button>`}
function arcActor(x){const sm=(ARC.sort==='name'&&x.ko)||(x.w?(x.y?x.y+', ':'')+x.w:nmTag(x.n)?x.n.replace(/^.*\(([^()]*)\)$/,'$1'):'');const fav=arcFavs('a').some(f=>+f.ref===+x.id),mk=fav?'<em class="arc-mk fav">내 최애</em>':ARC.pset&&ARC.pset.has(+x.id)?'<em class="arc-mk">캐스팅함</em>':'';
 return `<a class="arc-c a" href="#a/${encodeURIComponent(x.n)}~${+x.id}"><span class="ph"${arcBg(arcFace(x.n,x.p))}></span><span class="cap"><b>${esc(x.en||(ARC.v==='people'?nmBase(x.n):dnS(x.n)))}</b>${sm?`<small>${esc(sm)}</small>`:''}</span>${mk}</a>`}
/* 12/23 배역 사진은 배우 프로필이 아니라 그 작품 속 모습(서버 role_pic, docs/rules/2026-12-23-role-photo.md). x.rp가 null이면 아직 고르지 못한 배역이라 작품 포스터,
   x.rp가 아예 없으면 서버 스위치(app_config role_pic)가 꺼진 것이라 예전처럼 배우 사진 */
function rolePic(x,old){if(!x||x.rp===undefined)return old();if(!x.rp)return arcPo(x.po);const p=pfPath(x.rp.u);if(p&&x.rp.f)PF.f[p]=x.rp.f;return x.rp.u}
/* 배역 카드에는 배우 이름을 쓰지 않음(12/22 David: 배역 자체에만 집중) */
function arcRole(x){const o=(x.o||'').trim(),u=rolePic(x,()=>(o&&arcFace(o,x.img))||arcPo(x.po));
 return `<a class="arc-c r" href="#role/${+x.id}"><span class="ph"${arcBg(u)}></span><span class="cap"><b>${esc(chS(x.ch||''))}</b><small>${esc(x.t||'')}</small></span></a>`}
/* 빈 칸도 들어올 사진과 같은 비율로(작품 2:3, 배우와 배역 3:4). 12/22 화면 밀림 */
const arcSkel=(n,k)=>Array.from({length:n},()=>`<span class="arc-c sk ${k||'w'}" aria-hidden="true"><span class="ph"></span>${k==='r'?'<span class="cap"></span>':''}</span>`).join('');
function arcSearch(){return `<a class="arc-q" href="#find" role="search">${arcIc(ARC_P.find)}배우, 작품, 배역 찾기</a>`}
function arcSegHTML(k){return `<nav class="ds-seg arc-seg" aria-label="도감 칸">${ARC_SEG.map(([h,n])=>`<button type="button" data-act="arc-go" data-h="${h}" class="${h===k?'on':''}"${h===k?' aria-current="page"':''}>${n}</button>`).join('')}</nav>`}
function arcHead(t,n,b,ic){return `<header class="arc-hd"><h1>${esc(t)} <small id="arcN">${n||''}</small></h1>${b?`<button type="button" class="ds-btn sec sm" data-act="${b[0]}">${ic?arcIc(ARC_P.sort,15):''}${esc(b[1])}</button>`:''}</header>`}
function arcDial(L,cur,lab){return `<nav class="arc-dial" aria-label="${lab}">${L.map(([k,n])=>`<button type="button" data-act="arc-dial" data-k="${esc(k)}" class="${String(k)===String(cur)?'on':''}"${String(k)===String(cur)?' aria-current="true"':''}>${esc(n)}</button>`).join('')}</nav>`}
/* 작품 도감 거르기: 장르와 권역(12/29 David). 서버에는 '장르|권역' 한 낱말로 보냄(484) */
const ARC_REG=[['kr','한국'],['cn','중국'],['jp','일본'],['en','영미권'],['etc','기타']];
const arcF=(g=ARC.gen,r=ARC.reg)=>r?g+'|'+r:g;
const arcFName=()=>[(ARC_REG.find(x=>x[0]===ARC.reg)||[])[1],ARC.gen].filter(Boolean).join(', ')||'장르와 권역';
/* 고르는 동안 창은 그대로 두고, 아래 버튼을 눌러야 도감이 바뀜 */
function arcFSheet(){const S={g:ARC.gen,r:ARC.reg,q:0},ch=(k,L)=>`<div class="arc-ch" role="group" aria-label="${k==='g'?'장르':'권역'}">${L.map(([v,n])=>`<button type="button" class="ds-chip" data-act="arc-f1" data-f="${k}" data-k="${esc(v)}">${esc(n)}</button>`).join('')}</div>`;ARC.fs=S;
 dSheet('장르와 권역',`<div class="arc-fs"><p class="arc-fl">권역</p>${ch('r',[['','전체'],...ARC_REG])}<p class="arc-fl">장르</p>${ch('g',[['','전체'],...ARC_GEN.map(g=>[g,g])])}<button type="button" class="ds-btn arc-fgo" data-act="arc-g1">작품 보기</button></div>`);arcFDraw()}
async function arcFDraw(){const S=ARC.fs,b=document.querySelector('#dSheet .arc-fgo');if(!S||!b)return;const q=++S.q;document.querySelectorAll('#dSheet .arc-fs .ds-chip').forEach(x=>{const on=S[x.dataset.f]===x.dataset.k;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
 b.disabled=false;b.textContent='작품 보기';let n=null;try{const c=await wcGet(arcF(S.g,S.r));n=c.T}catch(e){}if(q!==S.q||!b.isConnected||n==null)return;b.textContent=n?`작품 ${fmt(n)}편 보기`:'이 조건에 맞는 작품이 아직 없어요';b.disabled=!n}
/* ---------- 화면 ---------- */
function arcEl(){let e=document.getElementById('arc');if(!e){document.body.insertAdjacentHTML('beforeend','<section id="arc" aria-label="아카이브" hidden></section>');e=document.getElementById('arc');e.addEventListener('scroll',arcMore,true)}return e}
function arcShow(p){if(typeof rtLocked==='function'&&rtLocked()&&document.body.classList.contains('op-lock'))return;arcKeep();ARC.v=p.v;ARC.id=p.id||0;const e=arcEl();e.hidden=false;e.dataset.v=p.v;document.documentElement.classList.add('arc-on');document.body.classList.add('arc-on');document.body.classList.toggle('arc-ls',p.v!=='role');arcPaint();try{track('arc_view',{m:{v:p.v,id:p.id||undefined}})}catch(x){}}
function arcHide(){if(!ARC.v)return;arcKeep();ARC.v=null;ARC.seq++;const e=document.getElementById('arc');if(e){e.hidden=true;e.innerHTML=''}document.documentElement.classList.remove('arc-on');document.body.classList.remove('arc-on','arc-ls')}
function arcKey(){return ({works:'w'+ARC.year+arcF(),people:'p'+ARC.ini+'|'+ARC.sort,roles:'r'+ARC.type,mine:'m',find:'f'+ARC.q,role:'d'+ARC.id})[ARC.v]||''}
function arcKeep(){const g=document.querySelector('#arc .arc-g,#arc .arc-sc');if(g&&ARC.pk)ARC.pos[ARC.pk]=g.scrollTop}
async function arcPaint(){const e=arcEl(),s=++ARC.seq,v=ARC.v;
 if(v==='role')return arcRolePaint(e,s);if(v==='mine')return arcMinePaint(e,s);if(v==='find')return arcFindPaint(e,s);
 if(!ARC.meta){e.innerHTML=arcSearch()+arcSegHTML(v==='works'?'explore':v==='people'?'actors':'types')+`<header class="arc-hd"><h1>도감을 펼치는 중</h1></header>${v==='roles'?'<p class="arc-tl">&nbsp;</p>':''}<div class="arc-g${v==='roles'?' two':''}">${v==='roles'?arcSkel(4,'r'):arcSkel(9,v==='people'?'a':'w')}</div>`;let M=null;try{M=await arcMeta()}catch(x){}if(s!==ARC.seq)return;if(!M){e.querySelector('.arc-g').innerHTML=arcFail();return}}
 arcList(e)}
const arcFail=()=>'<p class="arc-e">자료를 불러오지 못했어요<button type="button" class="ds-btn sec sm" data-act="arc-re">다시 불러오기</button></p>';
function arcList(e){const M=ARC.meta,v=ARC.v;let h='';
 if(v==='works'){const Y=M.years.map(x=>+x[0]);if(!Y.includes(ARC.year))ARC.year=arcY0(Y);h=arcSearch()+arcSegHTML('explore')+arcHead(`${ARC.year}년 작품`,'',['arc-gen',arcFName()],1)+`<div class="arc-g">${arcSkel(9)}</div>`+arcDial(Y.map(y=>[y,y]),ARC.year,'연도 고르기')}
 else if(v==='people'){const I=ARC_INI.filter(i=>M.inis[i]);if(ARC.sort!=='name')I.unshift('all');if(!I.includes(ARC.ini))ARC.ini=I[0];h=arcSearch()+arcSegHTML('actors')+arcHead(ARC.ini==='all'?'모든 배우':`${ARC.ini}${/[A-LO-Zㄹ]/.test(ARC.ini)?'로':'으로'} 시작하는 배우`,'',['arc-sort',ARC_SORT.find(x=>x[0]===ARC.sort)[1]],1)+`<p class="arc-tl" id="arcNote" hidden>좋아하는 배우를 최애로 담거나 배역을 캐스팅하면, 이 순서가 내 취향에 맞춰져요.</p><div class="arc-g">${arcSkel(9,'a')}</div>`+arcDial(I.map(i=>[i,i==='all'?'전체':i]),ARC.ini,'이름 첫 글자 고르기')}
 else{const T=Object.keys(RT16).filter(c=>M.types[c]);if(!T.includes(ARC.type))ARC.type=T[0];h=arcSearch()+arcSegHTML('types')+arcHead(RT16[ARC.type],'',['arc-map','지도로 보기'],1)+`<p class="arc-tl">${esc(arcTypeLine(ARC.type))}</p><div class="arc-g two">${arcSkel(4,'r')}</div>`+arcDial(T.map(c=>[c,RT16[c]]),ARC.type,'배역 유형 고르기')}
 e.innerHTML=h;arcCenter(false);arcFill()}
function arcCenter(sm){const d=document.querySelector('#arc .arc-dial'),o=d&&d.querySelector('.on');if(!o)return;ARC.dialAt=Date.now();const x=o.offsetLeft-d.clientWidth/2+o.offsetWidth/2;if(sm&&!matchMedia('(prefers-reduced-motion:reduce)').matches)d.scrollTo({left:x,behavior:'smooth'});else d.scrollLeft=x}
/* 내 취향순: 로그인하면 서버가 계정 기록으로, 게스트는 기기에 있는 최애와 체험 표를 넘김 */
function arcMyArg(){if(ARC.sort!=='taste'||USER)return {};const g=arcGuest();return {p_fav:arcFavs('a').map(f=>+f.ref).filter(Boolean).slice(0,60),p_rids:g.map(p=>+p.rid),p_cids:g.map(p=>+p.cid)}}
function arcCall(off){return ARC.v==='works'?rpc('arc_works',{p_year:ARC.year,p_genre:arcF()||null,p_lim:30,p_off:off}):ARC.v==='people'?rpc('arc_people',{p_ini:ARC.ini==='all'?'':ARC.ini,p_sort:ARC.sort,p_lim:30,p_off:off,...arcMyArg()}):rpc('arc_roles',{p_type:ARC.type,p_lim:24,p_off:off})}
const arcItem=x=>ARC.v==='works'?arcWork(x):ARC.v==='people'?arcActor(x):arcRole(x);
async function arcFill(){const k=arcKey(),s=ARC.seq,g=document.querySelector('#arc .arc-g');ARC.pk=k;if(!ARC.mine)arcMine().then(()=>{if(s===ARC.seq&&arcKey()===k&&ARC.v!=='roles'&&ARC.L[k])arcItems(k)}).catch(()=>{});
 let c=ARC.L[k];if(!c){try{const d=await arcCall(0);if(!d)throw 0;c={n:d.n,it:d.items||[],t:d.t};if(s!==ARC.seq&&k.endsWith('|taste'))return;/* 떠난 뒤 온 취향 목록은 남기지 않음(그사이 기록이 바뀔 수 있음) */ARC.L[k]=c}catch(e){if(s===ARC.seq&&arcKey()===k&&g.isConnected)g.innerHTML=arcFail();return}}
 if(s!==ARC.seq||arcKey()!==k||!g.isConnected)return;arcItems(k);g.scrollTop=ARC.pos[k]||0}
function arcItems(k){const c=ARC.L[k],g=document.querySelector('#arc .arc-g'),n=document.getElementById('arcN');if(!g||!c)return;const st=g.scrollTop;g.innerHTML=c.it.length?c.it.map(arcItem).join(''):`<p class="arc-e">${ARC.v==='works'?'이 해에는 이 장르 작품이 없어요':'아직 비어 있어요'}</p>`;g.scrollTop=st;const nt=document.getElementById('arcNote');if(nt)nt.hidden=c.t!==false;if(n)n.textContent=ARC.v==='people'?`${fmt(c.n)}명`:ARC.v==='works'?`${fmt(c.n)}편`:`배역 ${fmt(c.n)}개`}
async function arcMore(ev){const g=ev.target;if(!g.classList)return;if(g.classList.contains('arc-dial')){clearTimeout(ARC.dt);ARC.dt=setTimeout(()=>arcSnap(g),170);return}if(!g.classList.contains('arc-g')||!ARC.pk||ARC.more)return;const k=ARC.pk,c=ARC.L[k];if(!c||c.it.length>=c.n||g.scrollTop+g.clientHeight<g.scrollHeight-500)return;
 ARC.more=1;try{const d=await arcCall(c.it.length);if(d&&d.items&&ARC.pk===k&&g.isConnected){const ids=new Set(c.it.map(x=>x.k||x.id)),A=d.items.filter(x=>!ids.has(x.k||x.id));if(!A.length)c.n=c.it.length;c.it.push(...A);g.insertAdjacentHTML('beforeend',A.map(arcItem).join(''))}}catch(e){}ARC.more=0}
/* 아래 줄을 밀다 멈추면 가운데 것을 고름 */
function arcSnap(d){if(!d.isConnected||Date.now()-(ARC.dialAt||0)<700||ARC.down)return;const m=d.getBoundingClientRect(),cx=m.left+m.width/2;let b=null,bd=1e9;d.querySelectorAll('button').forEach(x=>{const r=x.getBoundingClientRect(),v=Math.abs(r.left+r.width/2-cx);if(v<bd){bd=v;b=x}});if(b&&!b.classList.contains('on'))arcPick(b.dataset.k)}
document.addEventListener('touchstart',e=>{if(e.target.closest&&e.target.closest('.arc-dial'))ARC.down=1},{passive:true});
['touchend','touchcancel'].forEach(t=>document.addEventListener(t,()=>{if(ARC.down){ARC.down=0;const d=document.querySelector('#arc .arc-dial');clearTimeout(ARC.dt);if(d)ARC.dt=setTimeout(()=>arcSnap(d),260)}},{passive:true}));
function arcPick(k){arcKeep();if(ARC.v==='works')ARC.year=+k;else if(ARC.v==='people')ARC.ini=k;else ARC.type=k;ARC.seq++;arcSave();try{track('arc_dial',{m:{v:ARC.v,k}})}catch(e){}
 const e=arcEl(),d=e.querySelector('.arc-dial'),sl=d?d.scrollLeft:0;arcList(e);const d2=e.querySelector('.arc-dial');if(d2){d2.scrollLeft=sl;arcCenter(true)}}
function arcSave(){try{sessionStorage.setItem('dc_arc',JSON.stringify({y:ARC.year,g:ARC.gen,r:ARC.reg,i:ARC.ini,s:ARC.sort,t:ARC.type}))}catch(e){}}
(function(){try{const o=JSON.parse(sessionStorage.getItem('dc_arc')||'null');if(o){ARC.year=+o.y||0;ARC.gen=o.g||'';ARC.reg=ARC_REG.some(x=>x[0]===o.r)?o.r:'';ARC.ini=o.i||'ㄱ';ARC.sort=ARC_SORT.some(x=>x[0]===o.s)?o.s:'name';ARC.type=o.t||'WDMG'}}catch(e){}})();
/* ---------- 배역 페이지 ---------- */
const ARC_RC={};
async function arcRoleGet(id){if(ARC_RC[id])return ARC_RC[id];const d=await rpc('arc_role',{p_rid:id});if(d){const hp=x=>(x.rp===undefined?x.img:x.rp)?1:0;d.like.sort((a,b)=>hp(b)-hp(a));ARC_RC[id]=d}return d}
async function arcRolePaint(e,s){const id=ARC.id;ARC.pk=null;if(!ARC_RC[id])e.innerHTML='<p class="arc-e ld">배역을 펼치는 중</p>';let d=null,err=false;try{d=await arcRoleGet(id)}catch(x){err=true}if(s!==ARC.seq)return;
 if(!d&&!err&&typeof dtSize==='function'&&dtSize()){toast('이 배역은 아직 도감에 없어요');hashGo('types');return}
 if(!d){e.innerHTML=err?arcFail():'<p class="arc-e">이 배역은 아직 도감에 없어요<button type="button" class="ds-btn sec sm" data-act="arc-go" data-h="types">배역 도감으로</button></p>';return}ARC.role=d;
 const o=(d.o||'').trim(),u=rolePic(d,()=>(o&&arcFace(o,d.img))||arcPo(d.po)),sm=!!(d.rp&&d.rp.cw<480),cr=d.rp&&/^https:\/\/www\.tvmaze\.com\//.test(d.rp.c||'')?`<a class="rp-cr" href="${SB_URL}/functions/v1/go?p=tvmaze&k=photo_credit&u=${encodeURIComponent(d.rp.c)}" target="_blank" rel="noopener nofollow">사진 출처 TVmaze</a>`:'',nm=chS(d.ch||''),full=String(d.ch||'').trim(),T=[];
 if(o)T.push({k:'orig',t:'원작 배우',ic:'actor',a:dnS(o),b:d.other.length?`다른 배역 ${d.other.length}개`:'배우 페이지',act:'arc-r'});
 if(d.like.length)T.push({k:'like',t:'닮은 배역',ic:'role',a:d.like.slice(0,2).map(x=>chS(x.ch)).join(', '),b:'결이 같은 배역',act:'arc-r'});
 if(d.rt)T.push({k:'type',t:'배역의 결',ic:'star',a:RT16[d.rt]||'',b:'16가지 유형 중',act:'arc-r'});
 T.push({k:'work',t:d.mates.length?'작품과 상대역':'작품',ic:'work',a:`《${d.t}》`,b:d.mates.length?d.mates.slice(0,2).map(x=>chS(x.ch)).join(', '):'작품 도감에서 보기',act:'arc-r'});
 e.innerHTML=`${sm?`<div class="arc-hero rp-smh"><span class="rp-a"${arcBg(u)}></span></div>`:`<div class="arc-hero"${arcBg(u)}></div>`}<i class="arc-fade" aria-hidden="true"></i><div class="arc-rin"><div class="arc-rh"><span>《${esc(d.t)}》${d.y?' '+esc(d.y):''}${o?memOf(o,d.op)?`, ${memLeft(o)}`:`, 원작 ${esc(dnS(o))}`:''}</span><h1>${esc(nm)}</h1>${full&&full!==nm?`<small>${esc(full)}</small>`:''}${d.sum?`<p>${esc(d.sum)}</p>`:''}${d.tags.length?`<div class="arc-tg">${d.tags.slice(0,3).map(t=>`<em>${esc(t)}</em>`).join('')}</div>`:''}${cr}</div>${rtTiles(T)}
  <div class="arc-bt">${d.open?`<button type="button" class="ds-btn" data-act="arc-cast">캐스팅하기</button>`:'<button type="button" class="ds-btn" data-act="arc-prop">이 작품 판 제안하기</button>'}<button type="button" class="ds-btn sec" data-act="arc-talk">소식과 이야기</button></div></div>`;
 /* 작은 사진의 아치는 글자 바로 위까지만 */if(sm){const h=e.querySelector('.rp-smh'),t=e.querySelector('.arc-rin'),r=h&&h.firstElementChild;if(r&&t)r.style.height=Math.max(120,Math.min(300,t.offsetTop-r.offsetTop-18))+'px'}
 try{if(d.rp===undefined&&o&&!arcFace(o,d.img)&&typeof loadNames==='function')loadNames([o]).then(()=>{const u2=arcFace(o,null),h=document.querySelector('#arc .arc-hero');if(u2&&h&&s===ARC.seq)h.style.backgroundImage=`url('${u2.replace(/'/g,'%27')}')`}).catch(()=>{})}catch(x){}
 try{ui2Paint()}catch(x){}}
function arcRoleSheet(k){const d=ARC.role;if(!d)return;const g=(L,f)=>`<div class="arc-sg">${L.map(f).join('')}</div>`,o=(d.o||'').trim();
 if(k==='orig')dSheet(dnS(o),`<a class="ds-btn sec wide" href="#a/${encodeURIComponent(o)}${d.op?'~'+(+d.op):''}" data-act="arc-lk">배우 페이지 보기</a>${d.other.length?`<h4 class="arc-h4">이 배우의 다른 작품</h4>${g(d.other,x=>arcWork(x).replace('</button>',`<span class="cap2"><b>${esc(arcCh(x.c)||x.t)}</b><small>${esc(x.t)}${x.y?', '+x.y:''}</small></span></button>`))}`:''}`);
 if(k==='like')dSheet('닮은 배역',`<p class="arc-sp">${esc(chS(d.ch))}${jj(chS(d.ch),'과','와').slice(chS(d.ch).length)} 같은 '${esc(RT16[d.rt]||'')}' 결의 배역이에요</p>${g(d.like,arcRole)}`);
 if(k==='type')arcMapSheet(d.rt);
 if(k==='work')dSheet(`《${d.t}》`,`${d.wkey?`<button type="button" class="ds-btn sec wide" data-act="arc-w" data-m="${d.wkey.split(':')[0]}" data-id="${+d.wkey.split(':')[1]}">작품 페이지 보기</button>`:''}${d.mates.length?`<h4 class="arc-h4">함께 나오는 배역</h4>${g(d.mates,arcRole)}`:''}`);}
const arcCh=c=>/[가-힣]/.test(c||'')?chS(c):'';
function arcMapSheet(cur){const has=(ARC.mine&&ARC.mine.types)||{};dSheet('배역 지도',`${cur?`<p class="arc-sp"><b>${esc(RT16[cur])}</b> ${esc(arcTypeLine(cur))}</p>`:'<p class="arc-sp">배역을 네 가지 질문으로 나눈 16가지 결이에요</p>'}<div class="arc-mp">${Object.keys(RT16).map(c=>{const r=RTREP[c]||[];return `<button type="button" data-act="arc-type" data-k="${c}" class="${c===cur?'on':''}"><span class="ph"${r[2]?arcBg('https://image.tmdb.org/t/p/w342/'+r[2]+'.jpg'):''}></span><b>${esc(RT16[c])}</b><small>${esc(r[1]||'')}</small>${has[c]?'<em class="arc-mk">모음</em>':''}</button>`}).join('')}</div>`)}
/* ---------- 내 도감 ---------- */
async function arcMinePaint(e,s){ARC.pk=null;const head=arcSearch()+arcSegHTML('mydex');if(!ARC.mine)e.innerHTML=head+`<div class="arc-sc"><p class="arc-e ld">내 도감을 펼치는 중</p></div>`;let d=null;try{d=await arcMine(true)}catch(x){}if(s!==ARC.seq)return;if(!d){e.innerHTML=head+`<div class="arc-sc">${arcFail()}</div>`;return}
 const fa=arcFavs('a'),em=n=>Array.from({length:Math.max(0,n)},()=>'<span class="arc-em" aria-hidden="true">?</span>').join(''),T=Object.keys(RT16),got=T.filter(c=>d.types[c]),no=T.find(c=>!d.types[c]);
 const sec=(k,t,n,u,L)=>`<section class="ds-card arc-my"><header><h2>${t}</h2><span><b class="ds-num">${n}</b> ${u}</span></header><div class="arc-r5">${L}</div>${n>5?`<button type="button" class="ds-link" data-act="arc-all" data-k="${k}">모두 보기</button>`:''}</section>`;
 e.innerHTML=head+`<div class="arc-sc">${sec('people','만난 배우',d.pn,`명${fa.length?`, 최애 ${fa.length}명`:''}`,d.people.slice(0,5).map(arcActor).join('')+em(5-d.people.length))}${sec('works','만난 작품',d.wn,`편${d.sn?`, 별점 ${d.sn}개`:''}`,d.works.slice(0,5).map(arcWork).join('')+em(5-d.works.length))}
  ${sec('types','모은 배역의 결',got.length,'/ 16가지',got.slice(0,5).map(arcTypeChip).join('')+em(5-got.length))}${!d.pn&&!d.wn?'<p class="arc-sp">배역 투표를 하거나 작품에 별점을 남기면 한 칸씩 채워져요</p>':''}</div>
  <div class="arc-bt one">${no?`<button type="button" class="ds-btn wide" data-act="arc-type" data-k="${no}">아직 못 만난 결 보기</button>`:'<button type="button" class="ds-btn wide" data-act="arc-go" data-h="types">배역 도감 보기</button>'}</div>`;ARC.pk='m'}
function arcTypeChip(c){const r=RTREP[c]||[];return `<button type="button" class="arc-c a" data-act="arc-type" data-k="${c}" aria-label="${esc(RT16[c])}"><span class="ph"${r[2]?arcBg('https://image.tmdb.org/t/p/w342/'+r[2]+'.jpg'):''}></span><span class="cap"><small>${esc(RT16[c])}</small></span></button>`}
/* ---------- 찾기 ---------- */
function arcFindPaint(e,s){ARC.pk=null;e.innerHTML=`<form class="arc-qi" id="arcF" role="search">${arcIc(ARC_P.find)}<input id="arcQ" type="search" enterkeyhint="search" autocomplete="off" maxlength="40" placeholder="배우, 작품, 배역 이름" aria-label="배우, 작품, 배역 찾기" value="${esc(ARC.q)}"><button type="button" data-act="arc-qx" aria-label="지우기"${ARC.q?'':' hidden'}>${arcIc(ARC_P.x,15)}</button></form><div class="arc-sc" id="arcFr"></div>`;
 if(ARC.find)arcFindOut();else if(ARC.q)arcFindRun(ARC.q);else{document.getElementById('arcFr').innerHTML='<p class="arc-sp">한 번에 세 가지를 모두 찾아요. 배역 이름이나 원작 배우 이름으로도 찾을 수 있어요</p>'}if(!ARC.q)document.getElementById('arcQ').focus({preventScroll:true})}
async function arcFindRun(q){q=q.trim();ARC.q=q;const n=ARC.fn=(ARC.fn||0)+1,b=()=>document.getElementById('arcFr');if(!q){ARC.find=null;if(ARC.v==='find')arcFindPaint(arcEl());return}ARC.find=null;const b0=b();if(b0)b0.innerHTML=`<div class="arc-sg">${arcSkel(6)}</div>`;
 let d=null;try{d=await rpc('arc_find',{q})}catch(x){}if(n!==ARC.fn)return;if(!d){if(b())b().innerHTML=arcFail();return}ARC.find=d;arcFindOut();try{track('arc_find',{m:{q,w:d.works.length,r:d.roles.length,p:d.people.length}})}catch(x){}
 if(!d.works.length&&q.length>1)try{const r=await fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q})});const j=await r.json(),L=(j.results||j.items||j.list||(Array.isArray(j)?j:[])).slice(0,6).map(x=>({k:((x.m||x.media)==='movie'?'movie':'tv')+':'+(x.id||x.tmdb_id),t:x.title,y:x.year,p:x.poster||''})).filter(x=>/\d$/.test(x.k));if(n===ARC.fn&&L.length&&ARC.find){ARC.find.works=L;arcFindOut()}}catch(x){}}
function arcFindOut(){const b=document.getElementById('arcFr'),d=ARC.find;if(!b||!d)return;const s=(t,L,f)=>L.length?`<section><h2>${t}</h2><div class="arc-sg">${L.map(f).join('')}</div></section>`:'';
 /* 12/22: 이름이 정확히 들어간 결과가 하나도 없고 비슷한 이름의 배우만 있으면(길라임을 찾으면 일라이) 없다는 말을 먼저 */
 const nq=x=>String(x||'').replace(/\s+/g,'').toLowerCase(),sim=!d.works.length&&!d.roles.length&&d.people.length&&!d.people.some(x=>x.cast||nq(x.n+' '+dispName(x.n)).includes(nq(ARC.q)));
 b.innerHTML=(sim?`<p class="arc-sp">'${esc(ARC.q)}'${jj(ARC.q,'과','와').slice(ARC.q.length)} 똑같은 이름은 없어요</p>`:'')+s('작품',d.works,x=>arcWork(x).replace('</button>',`<span class="cap2"><b>${esc(x.t)}</b><small>${esc(x.y||'')}</small></span></button>`))+s('배역',d.roles,arcRole)+s(d.people.some(x=>x.cast)?'이 작품에 나온 배우':sim?'혹시 이 배우를 찾으셨나요?':'배우',d.people,arcActor)+(sim?'<p class="arc-e"><button type="button" class="ds-btn sec sm" data-act="arc-go" data-h="props">보고 싶은 작품 제안하기</button></p>':'')||`<p class="arc-e">'${esc(ARC.q)}'${jj(ARC.q,'은','는').slice(ARC.q.length)} 아직 도감에 없어요<button type="button" class="ds-btn sec sm" data-act="arc-go" data-h="props">보고 싶은 작품 제안하기</button></p>`;
 const L=d.people.filter(x=>!arcFace(x.n,x.p)).map(x=>x.n);if(L.length&&typeof loadNames==='function'&&!d._nm){d._nm=1;loadNames(L).then(()=>{if(ARC.find===d&&ARC.v==='find')arcFindOut()}).catch(()=>{})}}
document.addEventListener('submit',e=>{if(e.target.id!=='arcF')return;e.preventDefault();const i=document.getElementById('arcQ');clearTimeout(ARC.ft);i.blur();if(i.value.trim()!==ARC.q||!ARC.find)arcFindRun(i.value)});
document.addEventListener('input',e=>{if(e.target.id!=='arcQ')return;const v=e.target.value,x=document.querySelector('#arcF [data-act="arc-qx"]');if(x)x.hidden=!v;clearTimeout(ARC.ft);if(e.isComposing&&v.length<2)return;ARC.ft=setTimeout(()=>{if(v.trim().length>=2&&v.trim()!==ARC.q)arcFindRun(v)},450)});
/* ---------- 누르기 ---------- */
function arcTalk(tid){if(typeof dSheetClose==='function')dSheetClose();if((TOPICS||[]).some(t=>t.id===tid))hashGo(tid+'/talk');else hashGo('talk')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="arc-"]');if(!b){if(e.target.closest('#dSheet .arc-c[href]')&&typeof dSheetClose==='function')setTimeout(dSheetClose,0);return}const a=b.dataset.act;if(a!=='arc-lk'){e.preventDefault();e.stopPropagation()}
 const go=h=>{if(typeof dSheetClose==='function')dSheetClose();if(arcHash()===h)arcShow(arcParse(h)||{v:'works'});else hashGo(h)};
 if(a==='arc-lk'){dSheetClose();return}if(a==='arc-go')return go(b.dataset.h);if(a==='arc-re'){ARC.metaP=null;arcPaint();return}
 if(a==='arc-w'){if(typeof dSheetClose==='function')dSheetClose();openWork(b.dataset.m,+b.dataset.id);return}
 if(a==='arc-dial'){arcPick(b.dataset.k);return}
 if(a==='arc-sort'){dSheet('배우 순서',`<div class="arc-ch">${ARC_SORT.map(([k,n])=>`<button type="button" class="ds-chip${ARC.sort===k?' on':''}" data-act="arc-s1" data-k="${k}">${n}</button>`).join('')}</div>`);return}
 if(a==='arc-s1'){dSheetClose();if(ARC.sort===b.dataset.k)return;ARC.sort=b.dataset.k;try{track('arc_sort',{m:{k:ARC.sort}})}catch(x){}arcPick(ARC.sort==='name'?(ARC.ini==='all'?ARC.ini0||'ㄱ':ARC.ini):(ARC.ini0=ARC.ini,'all'));return}
 if(a==='arc-gen'){arcFSheet();return}
 if(a==='arc-f1'){if(ARC.fs){ARC.fs[b.dataset.f]=b.dataset.k;arcFDraw()}return}
 if(a==='arc-g1'){const S=ARC.fs;dSheetClose();if(!S||S.g===ARC.gen&&S.r===ARC.reg)return;ARC.gen=S.g;ARC.reg=S.r;try{track('arc_filter',{m:{g:S.g,r:S.r}})}catch(x){}arcPick(ARC.year);return}
 if(a==='arc-map'){arcMapSheet(ARC.type);return}
 if(a==='arc-type'){ARC.type=b.dataset.k;arcSave();go('types');return}
 if(a==='arc-r'){try{track('arc_role_tile',{r:ARC.id,m:{k:b.dataset.k}})}catch(x){}arcRoleSheet(b.dataset.k);return}
 if(a==='arc-cast'){const d=ARC.role;try{track('arc_cast',{t:d.tid,r:d.id})}catch(x){}goDeck(d.tid,+d.id,null,'arc');return}
 if(a==='arc-prop'){const d=ARC.role;if(d&&d.wkey){openWork(d.wkey.split(':')[0],+d.wkey.split(':')[1]);return}go('props');return}
 if(a==='arc-talk'){arcTalk(ARC.role&&ARC.role.tid);return}
 if(a==='arc-qx'){ARC.q='';ARC.find=null;ARC.fn=(ARC.fn||0)+1;arcFindPaint(arcEl());return}
 if(a==='arc-all'){const d=ARC.mine,k=b.dataset.k;if(!d)return;if(k==='types'){arcMapSheet();return}dSheet(k==='people'?`만난 배우 ${d.pn}명`:`만난 작품 ${d.wn}편`,`<div class="arc-sg">${d[k].map(k==='people'?arcActor:arcWork).join('')}</div>`);return}},true);
/* ---------- 주소와 잇기 ---------- */
if(ARC_ON){IA_EXP.push('arc');
 const ns=navSpecial;navSpecial=function(h){const p=arcParse(h);if(!p){arcHide();return ns.apply(this,arguments)}
  if(document.body.classList.contains('op-lock'))return ns('');document.body.classList.remove('ia-talk');showDeck(false);showHome(false);VIEWX='arc';renderTabbar();arcShow(p)};
 /* 배우 페이지, 유저 페이지, 판으로 가면 도감을 걷음 */
 const sync=()=>{if(ARC.v&&(!arcParse(arcHash())&&!(typeof wkParse==='function'&&wkParse(location.hash))))arcHide()};
 addEventListener('hashchange',sync);
 goSearch=function(q){ARC.q=String(q||'').trim();ARC.find=null;if(arcHash()==='find')arcShow({v:'find'});else hashGo('find')};
 const un=ui2Name;ui2Name=function(h){h=h||'';if(h==='mydex')return '내 도감';if(h==='find'||h==='search')return '찾기';const m=/^role\/(\d+)$/.exec(h);if(m){const d=ARC_RC[+m[1]];return d?chS(d.ch):'배역'}return un.apply(this,arguments)};
 /* 화면 사이 이동으로 새 표나 별점이 생겼을 수 있어 표시를 새로 받음 */
 addEventListener('hashchange',()=>{if(ARC.v)ARC.mineAt=0;for(const k in ARC.L)if(k.endsWith('|taste')){delete ARC.L[k];delete ARC.pos[k]}});
 /* 예전 배역 탭 고르기(첫 리포트 끝 "배역 지도 내 유형")를 새 배역 도감으로 */
 if(typeof rtOpen==='function')rtOpen=function(c){if(RT16[c]){ARC.type=c;arcSave();if(arcHash()==='types')arcShow({v:'roles'});else hashGo('types')}}}
/* ---------- 작품 페이지: 볼 수 있는 곳(wdetail watch, JustWatch 제공) ---------- */
if(ARC_ON&&typeof renderWorkSheet==='function'){const f=renderWorkSheet;renderWorkSheet=function(){const r=f.apply(this,arguments);const d=WK,box=document.getElementById('wkBox'),L=(d&&d.watch)||[];if(!box||!L.length||box.querySelector('.wk-watch'))return r;const q=encodeURIComponent(d.title),seen=new Set();
 const h=L.map(p=>{const id=PROV[p.name],u=id&&STREAM_SEARCH[id]?STREAM_SEARCH[id](q):d.watch_link;if(!u||seen.has(id||p.name))return '';seen.add(id||p.name);return `<a class="arc-wl" href="${esc(goURL('',id||'justwatch','stream',u))}" target="_blank" rel="noopener">${p.logo?`<img src="${esc(p.logo)}" alt="">`:''}<b>${esc(PNAME[id]||p.name)}</b><small>${id?'에서 찾기':'시청 정보'}</small></a>`}).join('');
 if(h){const at=box.querySelector('.wk-top');at.insertAdjacentHTML('afterend',`<div class="wk-sec wk-watch"><b>볼 수 있는 곳</b>${h}<small class="arc-jw">국내 시청처 정보 JustWatch 제공</small></div>`);if(typeof rtWkPaint==='function')rtWkPaint()}return r}}
