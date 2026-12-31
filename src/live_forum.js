/* @load 20261228-0700 이야기 포럼: 위아래 캐러셀, 눈금 스크롤바, 댓글과 답글, 주제 찾기, 내 최애는 세로 최애와 가로 소식 */
/* 12/27 David(시안 53번): 팬 이야기와 팬 토론을 포럼으로. 규칙은 docs/rules/2026-12-28-forum.md
   화면 하나(#fo)를 두 곳에서 씀: talk(이야기 탭), work(작품 페이지 이야기 칸). 서버는 483(forum_*)
   줄(row) 하나 = 세로 한 칸. 줄 안의 카드가 여럿이면(내 최애) 옆으로 넘김. 카드가 하나면 예전 시안의 세로 캐러셀과 같음
   예전 카드 목록 만들기(tk2List, 숨기기, 소식 묶기)는 live_talk2.js 것을 그대로 씀. 되돌리기 FO_ON=false */
const FO_ON=TK2_ON;
const FO={on:'',pos:0,to:0,open:0,o:0,L:[],A:[],T:[],key:'',sort:{},flt:null,back:null,next:null,raw:null,rkey:'',rat:0,err:0,cm:{},more:new Set(),re:null,fold:new Set(),W:0,H:0,ar:{},fn:{},fnAt:0,fnK:'',fa:{},rows:[],hi:{},w:null,un:null,fan:false,raf:0,used:false};
const FO_TAN=Math.tan(8*Math.PI/180),foC=(v,a,b)=>Math.min(b,Math.max(a,v)),foM=(a,b,t)=>a+(b-a)*t;
const foStill=matchMedia('(prefers-reduced-motion:reduce)');
const FO_I={up:'<path d="M12 4 4 13h5v7h6v-7h5z"/>',pic:'<path d="M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5"/>',file:'<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5"/>',link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',out:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',talk:'<path d="M4 5h16v11H9l-5 4z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>',u:'<path d="M5 15l7-7 7 7"/>',d:'<path d="M5 9l7 7 7-7"/>',plus:'<path d="M12 5v14M5 12h14"/>'};
const foIc=(k,s)=>arcIc(FO_I[k],s||20),foMb=()=>!dt2On();
const foEl=()=>document.getElementById('fo'),foQ=s=>{const e=foEl();return e&&e.querySelector(s)};
const foS=()=>{const e=foEl();return e&&e.offsetWidth?e.getBoundingClientRect().width/e.offsetWidth:1};
const FO_SEG=[['all','전체'],['fav','내 최애'],['fan','팬 이야기']],FO_SORT=['맞춤순','최신순','추천순','가나다순'];
/* ---------- 어디에 떠 있는지 ---------- */
function foWant(){if(!FO_ON||document.hidden&&!FO.on)return '';const v=curView();if(v==='hub'&&document.getElementById('hub'))return 'talk';
 if(v==='topic'&&TTAB==='talk'&&RT.tp.panel&&!RT.k&&SEL&&D&&!FO.fan&&String(TF.f||'')[0]!=='c')return 'work';return ''}
const foFav2=()=>FO.on==='talk'&&!FO.flt&&TK2.f==='fav';
/* ---------- 받기 ---------- */
/* 지금 보는 주제의 글. 전체와 팬 이야기는 tk2Data가 받은 IATK.d를 씀 */
const foKey=()=>FO.on==='work'?'t:'+SEL:FO.flt?FO.flt.k+':'+FO.flt.ref:'';
async function foLoad(force){const k=foKey();if(!k)return;if(!force&&k===FO.rkey&&Date.now()-FO.rat<30e3)return;const nw=k!==FO.rkey;FO.rkey=k;FO.rat=Date.now();if(nw){FO.raw=null;FO.err=0}
 const f=FO.flt,a=FO.on==='work'?{p_tid:SEL}:f.k==='w'?{p_tid:f.ref}:f.k==='r'?{p_rid:+f.ref}:f.k==='a'?{p_pid:+f.ref}:{p_q:f.ref};
 try{const d=await rpc('forum_feed',{...a,lim:120});if(FO.rkey!==k)return;FO.raw=d||[];FO.err=0;await foNames(FO.raw)}catch(e){if(FO.rkey===k&&!FO.raw)FO.err=1}if(FO.rkey===k)foBuild()}
async function foNames(L){const nm=[...new Set(L.flatMap(x=>[x.cand,x.person]).filter(n=>n&&!(('p:'+n) in IMG)))];if(nm.length)try{await loadNames(nm)}catch(e){}}
async function foRe(){FO.rat=0;IATK.at=0;await Promise.all([foLoad(true),(async()=>{try{const d=await rpc('forum_feed',{lim:120});IATK.d=d||[];IATK.lim=120;IATK.at=Date.now()}catch(e){}})()]);foBuild(true)}
/* ---------- 내 최애: 세로 줄은 최애, 줄 안은 그 최애의 소식과 이야기(새 것부터) ---------- */
function foFavs(){const L=(typeof favAll==='function'?favAll():[]).map(x=>({k:x.k==='a'?'a':'w',ref:String(x.ref),n:x.label,pin:x.pinned}));
 (TK2.fan||[]).forEach(n=>{if(n&&!L.some(x=>x.k==='a'&&x.n===n))L.push({k:'a',ref:'',n})});return L.filter(x=>x.n).slice(0,30)}
function foNewsAdd(L){(L||[]).forEach(x=>{if(!FO.fn[x.id]){x.title=nwDec(x.title);x.summary=x.summary&&nwDec(x.summary);FO.fn[x.id]=x}})}
/* 최애 배우 모두의 소식을 한 번에 받고, 보고 있는 배우만 한 번 더 자세히 */
async function foFavLoad(){const a=foFavs().filter(x=>x.k==='a').map(x=>x.n),k=a.join();if(k===FO.fnK&&Date.now()-FO.fnAt<120e3)return;const nw=k!==FO.fnK;FO.fnK=k;FO.fnAt=Date.now();if(nw)FO.fnOk=false;
 try{const [d]=await Promise.all([a.length?rpc('news_feed',{lim:80,who:a.slice(0,30)}):[],a.length?loadNames(a.filter(n=>!(('p:'+n) in IMG))):0]);foNewsAdd(d)}catch(e){}FO.fnOk=true;foBuild()}
async function foFavMore(f){if(!f||f.k!=='a'||FO.fa[f.n])return;FO.fa[f.n]=1;try{foNewsAdd(await rpc('news_feed',{lim:20,who:[f.n]}));foBuild()}catch(e){delete FO.fa[f.n]}}
/* 12/29 David: 소식이 적은 최애는 출연작 이야기로 가로 줄을 이어 감(person_trivia, work_trivia 가운데 작품으로 이어지는 것만) */
async function foFactLoad(f){const K=f&&f.k+f.ref;if(!f||!f.ref||(FO.fc=FO.fc||{})[K])return;const t=f.k==='a'?null:foTopic(f.ref),w=t&&t.work;if(f.k!=='a'&&!(w&&w.tmdb_id))return;FO.fc[K]=[];
 try{const L=f.k==='a'?await rpc('person_trivia',{pid:+f.ref}):await rpc('work_trivia',{med:w.kind==='영화'?'movie':'tv',tid:+w.tmdb_id});FO.fc[K]=(L||[]).filter(x=>x.t&&(x.l||[]).some(l=>l.w)).slice(0,6);foBuild()}catch(e){delete FO.fc[K]}}
function foFacts(f,n){if(n>=5)return [];return ((FO.fc||{})[f.k+f.ref]||[]).slice(0,6-n).map((x,i)=>{const w=(x.l||[]).find(l=>l.w),u=w&&typeof c3Po==='function'?c3Po(w.n):'',po=!!(u&&!u.startsWith('data:'));return {k:'f',x:{id:f.ref+'_'+i,...x},ph:po?u:foFace(f),po:po||f.k!=='a'}})}
const foNm=s=>String(s||'').normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
function foRows(){const F=foFavs(),M=new Map();[...tk2NewsAll(),...Object.values(FO.fn)].forEach(x=>M.set(String(x.id),x));const N=[...M.values()],P=IATK.d||[];
 const R=F.map(f=>{const nw=f.k==='a'?N.filter(x=>(x.names||[]).includes(f.n)):N.filter(x=>(x.topics||[]).some(t=>t&&(t.id===f.ref||t.title===f.n))||tk2Lw(x).some(w=>foNm(w)===foNm(f.n))||(foNm(f.n).length>=4&&foNm(x.title).includes(foNm(f.n))));
  const keep=new Set(nwUniq(nw.slice().sort((a,b)=>(a.pub<b.pub?1:-1)).map(x=>({...x}))).map(x=>x.id));
  const pp=P.filter(x=>f.k==='a'?x.cand===f.n||x.person===f.n||(f.ref&&String(x.cpid||x.pid||'')===f.ref):x.tid===f.ref||x.title===f.n);
  const c=[...tk2Group(nw.filter(x=>keep.has(x.id)||tk2WkKey(x))),...pp.map(x=>({k:'t',x}))].filter(c=>!tk2Hid(c,TKH.s)).sort((a,b)=>foAt(b)-foAt(a)).slice(0,15);foImg(tk2Photos(c));
  const n=c.length;c.push(...foFacts(f,n));
  return {key:f.k+f.ref+f.n,f,n,c:c.length?c:[{k:'z',x:{id:'z'},ph:foFace(f),po:f.k!=='a'}]}});
 /* 들어올 때 한 번 정한 순서를 지킴: 고정한 최애, 볼 것이 있는 최애, 나머지 */
 if(FO.fnOk&&!FO.ord)FO.ord=R.map((r,i)=>({r,i})).sort((a,b)=>(b.r.f.pin?1:0)-(a.r.f.pin?1:0)||(b.r.n?1:0)-(a.r.n?1:0)||a.i-b.i).map(o=>o.r.key);
 if(FO.ord){const at=k=>{const i=FO.ord.indexOf(k);return i<0?1e3:i};R.sort((a,b)=>at(a.key)-at(b.key))}
 R.push({key:'s',c:[{k:'s',x:{id:'find'},ph:R.length?'':''}]});return R}
const foAt=c=>+new Date(c.k==='n'?c.x.pub:c.x.at)||0;
function foTopic(id){return (TOPICS||[]).find(t=>t.id===id)}
function foFace(f){if(!f)return '';if(f.k==='a')return c2Ph(f.n);const t=foTopic(f.ref);if(t)return tk2Po({poster:hubPoster(t)});const u=typeof c3Po==='function'?c3Po(f.n):'';return u&&!u.startsWith('data:')?u:''}
/* ---------- 목록 ---------- */
const foTitle=c=>c.k==='n'?tk2Line(c)||c.x.title:c.x.title||c.x.cand||c.x.person||'';
function foList(){if(foFav2())return foRows();let L;
 if(foKey()){L=(FO.raw||[]).map(x=>({k:'t',x}));const f=String(TF.f||'');if(FO.on==='work'&&f[0]==='r')L=L.filter(c=>+c.x.rid===+f.slice(1));foImg(tk2Photos(L))}
 else{if(!TK2.rdy)return [];L=tk2List();if(!FO.flt)L=foLtIn(L);foImg(tk2Photos(L))}
 const s=foSort(),end=L.filter(c=>c.k==='e');
 if(s!=='맞춤순'){L=L.filter(c=>c.k==='t'||c.k==='n').map((c,i)=>({c,i})).sort((a,b)=>(a.c.x.fold?1:0)-(b.c.x.fold?1:0)||(s==='최신순'?foAt(b.c)-foAt(a.c):s==='추천순'?(+b.c.x.up||0)-(+a.c.x.up||0):foTitle(a.c).localeCompare(foTitle(b.c),'ko'))||a.i-b.i).map(o=>o.c).concat(end)}
 else{const g=c=>c.k==='e'?2:c.k==='t'&&c.x.fold?1:0;L=[0,1,2].flatMap(k=>L.filter(c=>g(c)===k))}
 if(FO.on==='talk'&&!foKey())L=foLtOrd(L,s==='맞춤순');
 if(FO.on==='work'&&FO.raw)L.push({k:'p',x:{id:'fan',tid:SEL},ph:tk2Po({poster:hubPoster(foTopic(SEL)||{})}),po:true});
 return L.map(c=>({key:c.k+c.x.id,c:[c]}))}
const foSortK=()=>foKey()?'f':'a',foSortL=()=>foKey()?FO_SORT.slice(1):FO_SORT;
function foSort(){return FO.sort[foSortK()]||foSortL()[0]}
/* 스크롤바 눈금의 갈래 이름 */
function foGrp(c){const s=foSort();if(c.k!=='t'&&c.k!=='n')return '';if(s==='최신순'){const d=Math.floor((new Date().setHours(24,0,0,0)-foAt(c))/864e5);return d<1?'오늘':d<2?'어제':d<7?d+'일 전':d<31?Math.floor(d/7)+'주 전':Math.floor(d/30)+'달 전'}
 if(s==='추천순'){const u=+c.x.up||0;return u>=50?'50+':u>=30?'30+':u>=10?'10+':u?'1+':'0'}if(s!=='가나다순')return '';
 const t=foTitle(c).replace(/^[《\s]+/,''),k=t.charCodeAt(0);return k>=44032&&k<=55203?'ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ'[(k-44032)/588|0]:'A'}
/* ---------- 틀 ---------- */
function foMake(){const w=document.querySelector('main.wrap')||document.querySelector('.wrap');w.insertAdjacentHTML('beforeend',`<section id="fo" class="no-xl" hidden><div class="fo-bar"></div><div class="fo-st" tabindex="0" aria-label="위아래로 넘기는 이야기"></div>
 <div class="fo-rl"><button type="button" class="fo-srt" data-act="foss"></button><div class="fo-tk" role="slider" tabindex="0" aria-label="빠르게 훑기" aria-valuemin="1"></div></div><div class="fo-ln" hidden></div><div class="fo-pad" hidden></div><button type="button" class="fok fo-wr" data-act="fow">이야기 쓰기</button><button type="button" class="fok fo-un" data-act="foun" hidden><span role="status">숨겼어요</span><b>되돌리기</b></button><div class="fo-vw" hidden></div><div class="fo-comp" hidden></div></section>`);
 foBind(foEl())}
function foBar(){const b=foQ('.fo-bar');let h='';const wr='<button type="button" class="fok fo-w2" data-act="fow">이야기 쓰기</button>';
 if(FO.on==='work'){const f=String(TF.f||''),r=f[0]==='r'&&(D.roles||[]).find(r=>+r.id===+f.slice(1));
  h=`<button type="button" class="fok ico" data-act="tp-root" aria-label="${esc((foTopic(SEL)||{}).title||'작품')} 첫 화면으로">${foIc('l')}</button><span class="fo-ti">${esc((foTopic(SEL)||{}).title||'')}<small>${esc(nwVer({id:SEL})||'')}</small></span><nav class="fo-seg" role="tablist">${TTABS.map(([k,,l])=>`<button type="button" class="fok${k==='talk'?' on':''}" role="tab" aria-selected="${k==='talk'}" data-act="ttab" data-k="${k}">${l}</button>`).join('')}</nav>${r?`<button type="button" class="fok on fo-chip" data-act="foclr">${esc(chS(r.ch))} 역${foIc('x',15)}</button>`:''}${wr}`}
 else{const f=FO.flt,s=f?'':TK2.f;h=(FO.back?`<button type="button" class="fok fo-bk" data-act="fobk">${foIc('l',16)}<span>${esc(FO.back.label)}</span></button>`:'')+`<nav class="fo-seg" role="tablist">${FO_SEG.map(([k,l])=>`<button type="button" class="fok${s===k?' on':''}" role="tab" aria-selected="${s===k}" data-act="fos" data-k="${k}">${l}</button>`).join('')}</nav>`+
  (f?`<span class="fo-fl"><button type="button" class="fok on fo-chip" data-act="foclr" aria-label="${esc(f.n)} 풀기"><span>${esc(f.k==='w'?`《${f.n}》`:f.k==='q'?`"${f.n}"`:f.k==='r'?chS(f.n)+' 역':dnS(f.n))}</span>${foIc('x',15)}</button>${f.k==='q'?'':`<button type="button" class="fo-pgo" data-act="fopg">${f.k==='a'?'배우':'작품'} 보기 ›</button>`}</span>`:'')+wr}
 if(b._h!==h){b.innerHTML=h;b._h=h}const e=foEl();e.classList.toggle('flt',!!FO.flt&&FO.on==='talk');e.classList.toggle('bk',!!FO.back&&FO.on==='talk')}
const foTag=(k,ref,n,t)=>`<button type="button" data-act="fot" data-k="${k}" data-id="${esc(ref)}" data-n="${esc(n)}">${esc(t)}</button>`;
/* 제목 위 한 줄: 작품, 배역, 배우. 누르면 그 주제의 이야기만 */
function foLn(c){const x=c.x;if(c.k==='n')return [tk2Kind(c),tk2Line(c)].filter(Boolean).map(t=>`<span>${esc(t)}</span>`).join(' ');const v=x.tid&&nwVer({id:x.tid}),who=x.cand||x.person,pid=x.cpid||x.pid,work=FO.on==='work';
 return [x.tid&&x.title&&!work?foTag('w',x.tid,x.title,`《${x.title}》${v?' '+v:''}`):'',x.rid&&x.ch?foTag('r',x.rid,x.ch,chS(x.ch)+' 역'):x.ch&&c.k!=='t'?`<span>${esc(chS(x.ch))} 역</span>`:'',who?(pid?foTag('a',pid,who,dnS(who)):`<span>${esc(dnS(who))}</span>`):''].filter(Boolean).join(' ')||(work?'<span>작품 전체 이야기</span>':'')}
function foMiniT(r,c){const x=c.x;if(r.f)return {a:r.f.k==='a'?dnS(r.f.n):`《${r.f.n}》`,b:c.k==='z'?'아직 새 소식이 없어요':c.k==='f'?x.t:c.k==='n'?x.title:x.body,i:r.n?r.n+'개':''};
 if(c.k==='s')return {a:'내 최애',b:'최애 더 담기',i:''};if(c.k==='e')return {a:'',b:'내 이야기 남기기',i:''};if(c.k==='p')return {a:'',b:'팬 포스터와 링크',i:''};
 if(c.k==='m')return {a:tk2Line(c),b:'왜 골랐는지 한 줄 남기기',i:''};if(c.k==='n')return {a:tk2Line(c)||tk2Kind(c),b:x.title,i:x.pub?tk2Ago(x.pub):''};
 return {a:tk2Line({k:'t',x:{...x,cand:x.cand||x.person}})||(x.title?`《${x.title}》`:''),b:foTx(x).h,i:`추천 ${fmt(+x.up||0)}, 댓글 ${fmt(+x.replies||0)}`}}
/* 이유 칩만 누른 글은 누가 누구를 골랐는지로 */
function foTx(x){const w=!x.hd&&tk2Why(x),nk=x.nick||'익명';return x.hd?{h:x.hd,s:'',p:x.body}:w?{h:`${nk} 님이 ${jj(dnS(x.cand),'을','를')} 골랐어요`,s:w}:{h:x.body,s:''}}
const foVote=(x,s)=>`<button type="button" class="fok${+x.my===1?' on':''}" data-act="fov" data-id="${x.id}" data-k="1" aria-pressed="${+x.my===1}"${x.mine?' disabled':''}>${foIc('up',s)}추천 <b>${fmt(+x.up||0)}</b></button>${x.mem?'':`<button type="button" class="fok dn${s?' ico':''}${+x.my===-1?' on':''}" data-act="fov" data-id="${x.id}" data-k="-1" aria-label="비추천" aria-pressed="${+x.my===-1}"${x.mine?' disabled':''}>${foIc('up',s)}${s?'':'비추천'}</button>`}`;
const foSmall=(x,hide)=>`<span class="fo-sm">${hide&&foSwOn()?foSwH():hide?`<button type="button" data-act="fohide">숨기기</button>`:''}${!x?'':x.mine?`<button type="button" data-act="fodel" data-id="${x.id}">삭제</button>`:`<button type="button" data-act="forep" data-id="${x.id}">신고</button>`}</span>`;
function foFull(r,c){const x=c.x,ln=foLn(c),hd=(t,cls)=>`<h2 class="fo-h${cls||''}">${esc(t)}</h2>`,LN=ln||c.lt?`<div class="fo-tg">${c.lt?'<span class="lt">다시 볼 이야기</span>':''}${ln}</div>`:'';
 if(c.k==='z')return hd('아직 새 소식이 없어요')+`<div class="fo-act"><button type="button" class="fok" data-act="foface">${r.f.k==='a'?'배우 페이지':'작품 페이지'} 보기</button>${r.f.k==='a'&&r.f.ref||foTopic(r.f.ref)?'<button type="button" class="fok" data-act="fow">이야기 쓰기</button>':''}</div>`;
 if(c.k==='f')return `<div class="fo-tg"><span>출연작 이야기</span></div>`.replace('출연작',r.f.k==='a'?'출연작':'작품')+hd(x.t)+`<div class="fo-act">${(x.l||[]).slice(0,3).map(l=>l.w?`<button type="button" class="fok" data-act="wk-open" data-m="${esc(l.w[0])}" data-id="${+l.w[1]}">《${esc(l.n||'')}》 보기</button>`:l.a?`<button type="button" class="fok" data-act="fot" data-k="q" data-id="${esc(l.a)}" data-n="${esc(l.a)}">${esc(dnS(l.n||l.a))} 이야기</button>`:'').join('')||'<button type="button" class="fok" data-act="foface">배우 페이지 보기</button>'.replace('배우',r.f.k==='a'?'배우':'작품')}</div>`;
 if(c.k==='s'){const F=foFavs(),sg=TK2.me.filter(v=>v.pid&&!F.some(f=>f.k==='a'&&(f.ref===String(v.pid)||f.n===v.nm))).filter((v,i,a)=>a.findIndex(o=>o.nm===v.nm)===i).slice(0,4);
  return hd(F.length?'최애를 더 담아 볼까요?':'좋아하는 배우나 작품이 있나요?')+`<div class="fo-act"><button type="button" class="fok" data-act="fofind">${foIc('plus',18)}배우나 작품 찾기</button></div>`+
  (sg.length?`<p class="fo-by">최근에 캐스팅한 배우</p><div class="fo-act">${sg.map(v=>`<button type="button" class="fok" data-tk2s="a" data-ref="${+v.pid}" data-l="${esc(v.nm)}">${foIc('plus',15)}${esc(dnS(v.nm))}</button>`).join('')}</div>`:'')+
  (F.some(f=>f.ref)?`<p class="fo-by">담아 둔 최애</p><div class="fo-act">${F.filter(f=>f.ref&&!(f.k==='a'&&(TK2.fan||[]).includes(f.n))).map(f=>`<button type="button" class="fok" data-act="tk2del" data-k="${favAll().find(o=>String(o.ref)===f.ref)?.k||f.k}" data-ref="${esc(f.ref)}" aria-label="${esc(f.n)} 빼기">${esc(f.k==='a'?dnS(f.n):`《${f.n}》`)}${foIc('x',14)}</button>`).join('')}</div>`:'')}
 if(c.k==='p'){const n=(FO.raw||[]).length;return hd(n?'이 작품 이야기는 여기까지예요':'첫 이야기를 남겨 보세요')+`<div class="fo-act">${n?'':'<button type="button" class="fok" data-act="fow">이야기 쓰기</button>'}<button type="button" class="fok" data-act="ttab" data-k="fan">팬 포스터와 링크 보기</button></div>`}
 if(c.k==='e'){const nick=typeof PROF!=='undefined'&&PROF&&PROF.nickname,L=[];for(const v of TK2.me){if(L.length>=3)break;if(!TK2.mt.some(m=>+m.rid===v.r&&(m.own||(nick&&m.nick===nick)))&&!(IATK.d||[]).some(m=>m.mine&&+m.rid===v.r))L.push(v)}
  return hd('다음 이야기를 남겨 볼까요?')+`<div class="fo-act v">${L.map(v=>`<button type="button" class="fok" data-act="fowhy" data-id="${+v.r}"><b>${esc(dnS(v.nm))}</b><span>《${esc(v.title)}》 ${esc(chS(v.ch))} 역</span></button>`).join('')||'<button type="button" class="fok" data-act="fow">이야기 쓰기</button>'}</div>`}
 if(c.k==='m')return LN+hd(`내가 ${jj(dnS(x.nm),'을','를')} 골랐어요`)+`<div class="fo-act"><button type="button" class="fok" data-act="fowhy" data-id="${+x.r}">왜 골랐는지 쓰기</button></div>`+foSmall(null,1);
 if(c.k==='n')return LN+hd(x.title)+`<p class="fo-by">${esc(tk2Src(x.source))}${x.pub?`, ${tk2Ago(x.pub)}`:''}</p><div class="fo-act"><button type="button" class="fok" data-act="fonw" data-id="${x.id}">소식 자세히 보기</button></div>`+foSmall(null,1);
 const t=foTx(x),fd=x.fold&&!FO.fold.has(x.id);
 return LN+(fd?`<h2 class="fo-h fd">비추천이 많아 접은 이야기예요</h2><div class="fo-act"><button type="button" class="fok" data-act="fofd" data-id="${x.id}">펼쳐 보기</button></div>`:hd(t.h)+(t.p?`<p class="fo-bd">${esc(t.p)}</p>`:'')+(t.s?`<p class="fo-rs">${esc(t.s)}</p>`:'')+foPAt(x))+`<p class="fo-by">${esc(x.nick||'익명')}${tk2Ops(x)?x.hd?' 캐스팅 예시':' 질문':''}, ${tk2Ago(x.at)}</p>`+
 (fd?'':`<div class="fo-act">${foVote(x)}${foAuto()?'':`<button type="button" class="fok${FO.open?' on':''}" data-act="foc" data-id="${x.id}" aria-expanded="${!!FO.open}">${foIc('talk')}댓글 <b>${fmt(+x.replies||0)}</b></button>`}</div>`)+foSmall(x,FO.on==='talk')}
function foHead(r){const nx=foNow(r);return `<button type="button" class="fo-who" data-act="foface">${esc(r.f.k==='a'?dnS(r.f.n):`《${r.f.n}》`)}<i>${foIc('r',20)}</i></button>${r.c.length>1?`<div class="fo-sgm" role="tablist" aria-label="소식">${r.c.map((c,i)=>`<button type="button" role="tab" data-act="foh" data-k="${i}" aria-selected="${i===nx}" class="${i===nx?'on':''}" aria-label="${i+1}번째"></button>`).join('')}</div>`:''}`}
/* ---------- 그리기 ---------- */
const foNow=r=>foC(Math.round(r.ht||0),0,r.c.length-1),foCur=()=>{const r=FO.L[foC(Math.round(FO.to),0,FO.L.length-1)];return r?{r,c:r.c[foNow(r)]}:null};
function foBuild(keep){const el=foEl();if(!el||!FO.on)return;if(FO.dg&&FO.dg.on||FO.v)return;
 const f2=foFav2(),wait=foKey()?!FO.raw&&!FO.err:f2?!FO.fnOk||!TK2.rdy:!TK2.rdy;let L=wait?[]:foList();
 const sk=FO.on+foKey()+(FO.flt?'':TK2.f)+(FO.on==='work'?TF.f:'')+foSort(),key=sk+(wait?'~':'')+'|'+L.map(r=>r.key+':'+r.c.map(c=>c.k+c.x.id+(c.ph||'')+(c.im?c.im.length:'')+(c.x.fold||'')+foAk(c.x)).join()).join('|')+TK2.me.length+FO.mb;
 foBar();
 if(key===FO.key){/* 순서는 그대로, 숫자만 새로 */FO.L.forEach((r,i)=>{L[i].c.forEach((c,j)=>{r.c[j].x=c.x});r.n=L[i].n});if(!FO.typing())foPaintAll();return}
 if((FO.open||FO.typing())&&sk===FO.sk&&!keep)return;/* 댓글을 읽거나 쓰는 동안에는 줄을 바꾸지 않음 */
 const o=FO.L[foC(Math.round(FO.to),0,FO.L.length-1)],same=sk===FO.sk,H=new Map(FO.L.map(r=>[r.key,r]));FO.key=key;if(!same){FO.open=0;FO.re=null}FO.sk=sk;
 L.forEach(r=>{const p=same&&H.get(r.key);r.ht=0;if(p){const c=p.c[foNow(p)],i=r.c.findIndex(d=>d.k===c.k&&d.x.id===c.x.id);r.ht=i>=0?i:foC(foNow(p),0,r.c.length-1)}r.hp=r.ht});
 let i=FO.goId?L.findIndex(r=>r.c.some(c=>c.k+c.x.id===FO.goId)):-1;if(i>=0){const j=L[i].c.findIndex(c=>c.k+c.x.id===FO.goId);L[i].ht=L[i].hp=j;FO.goId=null}
 else{i=same&&o&&!FO.stay?L.findIndex(r=>r.key===o.key):same&&FO.stay?-1:0;if(i<0)i=foC(Math.round(FO.to),0,Math.max(0,L.length-1))}
 FO.stay=0;FO.L=L;FO.pos=FO.to=i;FO.ci=null;if(!same)FO.o=L[i]&&foOp(L[i].c[foNow(L[i])])?1:0;el.classList.toggle('f2',f2);el.classList.toggle('fwk',FO.on==='work');
 const st=foQ('.fo-st');
 if(!L.length||(L.length===1&&L[0].c[0].k==='p'&&FO.err)){FO.L=[];FO.A=[];FO.T=[];const er=foKey()?FO.err:TK2.err;st.innerHTML=`<div class="fo-em"><h2 class="fo-h">${wait?'불러오고 있어요':er?'이야기를 불러오지 못했어요':FO.flt?'아직 이야기가 없어요':TKH.s.size?'지금 올라온 이야기는 다 봤어요':'첫 이야기를 남겨 보세요'}</h2>${wait?'':er?'<button type="button" class="fok" data-act="fore">다시 불러오기</button>':''}</div>`;foQ('.fo-tk').innerHTML='';foPad();foQ('.fo-srt').textContent='';FO.dirty=1;return}
 st.innerHTML=L.map((r,i)=>`<article data-i="${i}" class="k-${r.c[0].k}"><div class="fo-phs">${r.c.map((c,j)=>`<div class="fo-ph${c.ph?'':' no'}${j?' nx':''}">${c.im?c.im.map((a,n)=>`<img alt="붙인 사진 ${n+1} 크게 보기" role="button" tabindex="0" data-fv="${n}" draggable="false">`).join(''):c.ph?`<img alt="" draggable="false">`:''}</div>`).join('')}</div>${r.c.length>1?`<button type="button" class="fo-pk" data-act="foh" data-k="+1" aria-label="다음 소식">${foIc('r',22)}</button><button type="button" class="fo-pk l" data-act="foh" data-k="-1" aria-label="이전 소식">${foIc('l',22)}</button>`:''}<button type="button" class="fo-mi" data-act="fogo" data-k="${i}"><small></small><span><em></em><b></b></span><i></i></button><div class="fo-tx">${r.f?'<div class="fo-hd"></div>':''}<div class="fo-fu"></div></div><div class="fo-cm"></div><div class="fo-pv"></div></article>`).join('');
 FO.A=[...st.children];FO.A.forEach(a=>{a.$={phs:[...a.querySelector('.fo-phs').children],mi:a.querySelector('.fo-mi'),tx:a.querySelector('.fo-tx'),hd:a.querySelector('.fo-hd'),fu:a.querySelector('.fo-fu'),cm:a.querySelector('.fo-cm'),pv:a.querySelector('.fo-pv'),pk:[...a.querySelectorAll('.fo-pk')]}});
 let g='';foQ('.fo-tk').innerHTML=L.map((r,i)=>{if(r.f)return `<div class="t f" data-i="${i}"><i style="${foFace(r.f)?`background-image:url('${esc(foFace(r.f))}')`:''}">${foFace(r.f)?'':esc(dnS(r.f.n)[0]||'')}</i><small>${esc(r.f.k==='a'?dnS(r.f.n):r.f.n)}</small></div>`;if(f2)return `<div class="t f" data-i="${i}"><i class="pl">${foIc('plus',20)}</i></div>`;
  const c=r.c[0],n=foGrp(c),h=n&&n!==g;if(h)g=n;return `<div class="t${h?' g':''}" data-i="${i}">${h?`<small>${n}</small>`:''}<i style="--w:${foC(.25+Math.log2(1+(+c.x.up||0)+(+c.x.replies||0)*4)/8,.3,1).toFixed(2)}"></i></div>`}).join('');
 FO.T=[...foQ('.fo-tk').children];foQ('.fo-srt').textContent=f2?'최애':foSort();foQ('.fo-srt').disabled=f2;foQ('.fo-tk').setAttribute('aria-valuemax',L.length);
 const all=L.flatMap(r=>r.c);tk2Probe(all.filter(c=>c.ph));all.forEach(c=>{const p=pfPath(c.ph);if(p)pfAsk(p)});FO.until=Date.now()+6e3;foMini();FO.dirty=1;foLay()}
FO.typing=()=>{const a=document.activeElement;return !!(a&&a.closest&&a.closest('#fo :is(textarea,input)'))};
function foMini(){const put=(el,v)=>{v=v==null?'':String(v);if(el.textContent!==v)el.textContent=v};FO.L.forEach((r,i)=>{const m=FO.A[i].$.mi,t=foMiniT(r,r.c[foNow(r)]),e=m.children[1];put(e.children[0],t.a);put(e.children[1],t.b);put(m.children[2],t.i)})}
function foPaintAll(){foMini();[-1,0,1].forEach(d=>foPaint((FO.ci||0)+d,1));foPad()}
function foPaint(i,force){const r=FO.L[i],a=FO.A[i];if(!r||!a)return;const j=foNow(r),c=r.c[j],k=j+'|'+(i===FO.ci?foOp(c)?1:0:0);if(!force&&a._k===k)return;a._k=k;a._hk=0;
 if(a.$.hd){const h=foHead(r);if(a.$.hd._h!==h){a.$.hd.innerHTML=h;a.$.hd._h=h}}const h=foFull(r,c);if(a.$.fu._h!==h){a.$.fu.innerHTML=h;a.$.fu._h=h;a._fit=0}a.classList.toggle('at',foAuto()&&c.k==='t');foAdPut(i,a,c);
 {const v=c.k==='t'?foTx(c.x).h||'':'';if(a.$.pv.textContent!==v)a.$.pv.textContent=v}foCm(i)}
/* 글이 길면 글자를 줄이고, 그래도 넘치면 광고 자리를 빼고, 마지막에는 글 칸을 스크롤 */
function foFit(a,av,w){const k=av+'|'+(w||'')+(FO.ad&&FO.ad.parentElement===a.$.tx?FO.ad.hidden:'');if(a._fit===k||!av)return;a._fit=k;const h=a.$.fu.querySelector('.fo-h'),tx=a.$.tx,ad=tx.querySelector('.fo-ad');if(!h)return;h.style.maxHeight='';h.classList.remove('sc');tx.classList.remove('scr','noad');tx.style.height='';
 const at=a.classList.contains('at')||a.$.fu.querySelector('.fo-bd,.fo-card'),fit=L=>{for(const s of L){h.classList.remove('s1','s2','s3');if(s)h.classList.add(s);if(tx.scrollHeight<=av)return 1}};
 const full=()=>{if(ad)tx.style.height=av+'px'};
 if(ad&&!ad.hidden){if(fit(['','s1','s2']))return full();tx.classList.add('noad')}if(fit(['','s1','s2','s3']))return;
 if(at){tx.classList.add('scr');tx.style.height=av+'px';return}
 const over=tx.scrollHeight-av;h.style.maxHeight=Math.max(66,h.offsetHeight-over)+'px';h.classList.add('sc')}
/* ---------- 댓글 ---------- */
async function foCmLoad(id,force){if(FO.cm[id]&&!force)return;try{FO.cm[id]=await rpc('forum_comments',{p_id:id})||[]}catch(e){if(!FO.cm[id])FO.cm[id]='x'}const r=FO.L[FO.ci],c=r&&r.c[foNow(r)];if(c&&c.x.id===id){if(Array.isArray(FO.cm[id]))c.x.replies=FO.cm[id].filter(c=>!c.gone).length;foPaint(FO.ci,1);foMini()}}
function foCm(i){const a=FO.A[i],r=FO.L[i],c=r.c[foNow(r)],box=a.$.cm,on=i===FO.ci&&foOp(c);if(!on){if(box.innerHTML){box.innerHTML='';box._id=0}return}
 const x=c.x,C=FO.cm[x.id],au=foAuto();
 /* 빠르게 넘기는 동안에는 받지 않고, 멈춘 글의 댓글만 */if(!C){clearTimeout(FO.cmT);FO.cmT=setTimeout(()=>{const o=foCur();if(FO.on&&o&&o.c.x.id===x.id)foCmLoad(x.id)},au?250:0)}
 if(box._id!==x.id){box._id=x.id;box.innerHTML='<div class="fo-ch"></div><div class="fo-cl"></div><form class="fo-cf"></form>'}
 const [ch,cl,cf]=box.children,set=(e,h)=>{if(e._h===h)return 0;e.innerHTML=h;e._h=h;return 1};
 const row=(c,sub)=>c.gone?`<div class="fo-c"><p class="none">지워진 댓글이에요</p></div>`:`<div class="fo-c${sub?' sub':''}"><small><b>${esc(c.nick||'익명')}</b> ${tk2Ago(c.at)}</small>${c.fold?`<details><summary>비추천이 많아 접은 댓글이에요</summary>${esc(c.body)}</details>`:foOnlyAt(c)?'':`<p>${c.re_nick&&sub?`<em>@${esc(c.re_nick)}</em> `:''}${esc(c.body)}</p>`}${c.fold?'':foCAt(c)}<div>${foVote(c,16)}<button type="button" class="fok" data-act="fore2" data-id="${c.id}">답글</button>${foSmall(c)}</div></div>`;
 const A=Array.isArray(C)?C:[],T=A.filter(c=>!c.thr).sort((a,b)=>(a.fold?1:0)-(b.fold?1:0)||b.up-a.up||(a.at<b.at?-1:1));
 set(cl,T.map(c=>{const K=A.filter(x=>+x.thr===+c.id),S=FO.more.has(c.id)?K:K.slice(0,2);return row(c)+S.map(x=>row({...x,re_nick:+x.re===+c.id?'':x.re_nick},1)).join('')+(K.length>S.length?`<div class="fo-c sub"><button type="button" class="fok" data-act="fomo" data-id="${c.id}">답글 ${K.length-S.length}개 더 보기</button></div>`:'')}).join('')||`<div class="fo-c"><p class="none">${!C?'댓글을 불러오고 있어요':C==='x'?'댓글을 불러오지 못했어요':'첫 댓글을 남겨 보세요'}</p></div>`);
 if(FO.mb&&FO.on==='work'&&typeof adServe==='function'){const s=foAdEl();if(cl.lastChild!==s)cl.appendChild(s)}
 set(ch,`<h3>댓글 ${fmt(Array.isArray(C)?A.filter(c=>!c.gone).length:+x.replies||0)}</h3>${au?'':`<button type="button" class="fok ico" data-act="foc" data-id="${x.id}" aria-label="댓글 닫기">${foIc('x',18)}</button>`}`);
 const D=foDr(x.id),ta=cf.querySelector('textarea'),fc=ta&&document.activeElement===ta;
 if(set(cf,`${FO.re?`<span>@${esc(FO.re.nick||'익명')}에게 답글 <button type="button" data-act="forex" aria-label="답글 취소">${foIc('x',14)}</button></span>`:''}${foAtH(D,'c')}<button type="button" class="fok ico" data-act="fopk" data-k="c" aria-label="사진 붙이기">${foIc('pic',18)}</button><button type="button" class="fok ico" data-act="folk" data-k="c" aria-label="링크 붙이기">${foIc('link',18)}</button><textarea id="foCt" rows="1" maxlength="500" placeholder="${FO.re?'답글 쓰기':'댓글 쓰기'}" aria-label="댓글"></textarea><button class="fok" type="submit" data-act="foput" data-id="${x.id}">올리기</button>`)){const t=cf.querySelector('textarea');t.value=D.t||'';foGrow(t);if(fc){t.focus({preventScroll:true});t.setSelectionRange(t.value.length,t.value.length)}}
 foSlant(box)}
const foGrow=t=>{t.style.height='';t.style.height=Math.min(120,Math.max(44,t.scrollHeight))+'px'};
/* 줄은 수평, 시작 자리만 8도 선을 따라감 */
function foSlant(box){if(FO.mb||!box||!box.firstChild)return;const l=box.querySelector('.fo-cl'),H=box.offsetHeight;if(!l)return;[...box.children].forEach(e=>{if(e!==l)e.style.marginLeft=(H-e.offsetTop-e.offsetHeight)*FO_TAN+'px'});
 const mx=H*FO_TAN;if(l._mx!==mx){l._mx=mx;l.style.setProperty('--mx',mx+'px')}for(const r of l.children)r.style.transform=`translateX(${foC((H-(r.offsetTop-l.scrollTop)-Math.min(r.offsetHeight,28))*FO_TAN,0,mx)}px)`}
/* ---------- 움직임 ---------- */
function foGo(i,fast){const n=FO.L.length;if(!n)return;if(FO.v)foView();FO.to=foC(i,0,n-1);FO.fast=fast;if(FO.re)FO.re=null;FO.dirty=1}
function foSide(j){const r=FO.L[Math.round(FO.to)];if(!r)return;r.ht=foC(j,0,r.c.length-1);foMini();foPaint(Math.round(FO.to));foPad();FO.dirty=1}
function foOpen(v){FO.open=v==null?(FO.open?0:1):v;FO.re=null;foPaint(FO.ci,1);FO.dirty=1}
const foStep=(v,t,f)=>Math.abs(t-v)<.001?t:v+(t-v)*f;
function foLoop(){FO.raf=0;if(!FO.on||document.hidden)return;let mv=FO.dirty||(FO.dg&&FO.dg.on);const st=foStill.matches,dg=FO.dg&&FO.dg.on;
 const c=FO.L[FO.ci]&&FO.L[FO.ci].c[foNow(FO.L[FO.ci])],ot=foOp(c)?1:0,vt=FO.v&&!FO.mb?1:0;
 if(FO.pos!==FO.to&&dg!=='y'){mv=1;if(st)FO.pos=FO.to;else{if(Math.abs(FO.to-FO.pos)>4)FO.pos=FO.to-Math.sign(FO.to-FO.pos)*4;FO.pos=foStep(FO.pos,FO.to,FO.fast?.3:.15)}}
 if(FO.o!==ot){mv=1;FO.o=st||Math.abs(ot-FO.o)<.003?ot:FO.o+(ot-FO.o)*.16}
 if((FO.vo||0)!==vt){mv=1;FO.vo=st||Math.abs(vt-(FO.vo||0))<.003?vt:(FO.vo||0)+(vt-(FO.vo||0))*.2}
 FO.L.forEach(r=>{if(r.hp!==r.ht&&!(dg==='x'&&FO.L[FO.ci]===r)){mv=1;r.hp=st?r.ht:foStep(r.hp,r.ht,.16)}});
 if(mv){FO.dirty=0;foLay()}FO.raf=requestAnimationFrame(foLoop)}
const foRun=()=>{if(!FO.raf&&FO.on)FO.raf=requestAnimationFrame(foLoop)};
/* 사진 비율과 얼굴 자리 */
function foPic(c){const p=pfPath(c.ph),f=p&&PF.f[p];return {ar:FO.ar[c.ph]||(f&&f[0]&&f[1]?f[0]/f[1]:0)||.67,x:f&&f[4]?f[2]+f[4]/2:.5,y:f&&f[5]?f[3]+f[5]/2:c.po?.42:.34,e:f&&f[5]?f[3]+f[5]*.3:c.po?.3:.28,face:!!(f&&f[5])}}
function foLay(){const st=foQ('.fo-st'),W=st.clientWidth,H=st.clientHeight,n=FO.L.length,mb=FO.mb;if(!W||!H||!n)return;const sh=mb&&foEl().classList.contains('sh'),B=mb?(sh?48:58):72,o=FO.o,nw=sh||mb&&document.documentElement.dataset.nw,T0=sh?0:B*foC(FO.pos,0,1),B1=B*foC(n-1-FO.pos,0,1),F=H-T0-B1,TAN=FO_TAN;
 const top=d=>d<=0?T0+d*B:d<=1?T0+d*F:T0+F+(d-1)*B;
 /* 데스크탑: 위아래 막대와 본문을 한 줄의 사선이 이어서 지나감 */
 const wd=W>=FO_WD,LT=wd?W*.34:W*.42,X0=foM(W*.49,LT,o)+H*TAN/2,X=y=>X0-y*TAN,BW=wd?W*.32:W*.2,two=foFav2(),cc=FO.L[foC(Math.round(FO.pos),0,n-1)],ot=cc&&foOp(cc.c[foNow(cc)])?1:0,XT=foM(W*.49,LT,ot)+H*TAN/2;
 const ci=foC(Math.round(FO.pos),0,n-1);if(ci!==FO.ci){FO.ci=ci;[ci-1,ci,ci+1].forEach(i=>foPaint(i));foQ('.fo-tk').setAttribute('aria-valuenow',ci+1);foPad();if(two){foFavMore(FO.L[ci].f);[ci,ci+1].forEach(i=>foFactLoad((FO.L[i]||{}).f))}}
 FO.A.forEach((a,i)=>{const d=i-FO.pos,E=a.$;a.classList.toggle('cur',i===ci);if(Math.abs(d)>2.02){if(a.style.display!=='none')a.style.display='none';return}a.style.display='';
  const r=FO.L[i],m=r.c.length,t=top(d),h=top(d+1)-t,full=1-foC(Math.abs(d),0,1);a.style.top=t+'px';a.style.height=h+'px';/* 좁은 창: 글이 짧으면 남는 자리를 사진에 줌 */if(nw&&!a._hk&&a._k){a._hk=1;a._fh=E.fu.offsetTop+E.fu.offsetHeight+(E.tx.querySelector('.fo-ad:not([hidden])')?99:0)}a.classList.toggle('op',i===ci&&o>.4);
  /* 옆 칸: 다음 소식은 오른쪽에, 지나온 소식은 왼쪽에 조금 보임 */
  const hf=mb?full:1,PK=(mb?46:foC(W*.1,84,140))*hf*(1-o),PL=(mb?20:34)*hf*(1-o)*foC(r.hp,0,1),ex=mb?foEx(r.c[foNow(r)].x):0,HP=mb?foM(Math.max(F*(sh?.36:.24),Math.min(F*.56,F-(nw&&a._fh?Math.min(a._fh+34,(two?292:270)+ex):(two?292:270)+ex))),F*.3,o):h;
  const base=mb?foM(W*.68,W*.42*o,full):X0,right=mb?W+h*TAN+2:foM(W+H*TAN,X0+BW,o),nxr=mb?W+HP*TAN/2-PK:foM(W+H*TAN/2-PK,right,o),rest=foM(right,nxr,foC(m-1-r.hp,0,1)),bl=base+PL;
  const bd=e=>e<=-1?base:e<=0?foM(base,bl,e+1):e<=1?foM(bl,rest,e):e<=2?foM(rest,right,e-1):right;
  const y0=mb?0:t,y1=mb?foM(h,HP,full):h,sl=mb?W*TAN*full:0,yb=x=>y1-foC(x/W,-.3,1.2)*sl;
  E.phs.forEach((p,j)=>{const l=bd(j-r.hp),q=bd(j+1-r.hp);if(q-l<.5){p.style.display='none';return}p.style.display='';const la=l-y0*TAN,ra=q-y0*TAN,yl=yb(la-y1*TAN),yr=yb(ra-y1*TAN);
   p.style.clipPath=`polygon(${la}px 0,${ra}px 0,${ra-yr*TAN}px ${yr}px,${la-yl*TAN}px ${yl}px)`;p.classList.toggle('nx',Math.abs(j-r.hp)>.5);
   if(r.c[j].im){foTiles(p,r.c[j],la,ra,y1,mb,W,HP,full);return}
   const im=p.firstChild;if(!im)return;const c=r.c[j],P=foPic(c),lo=Math.max(0,la-Math.max(yl,1)*TAN),hi=Math.min(W,ra),ph=mb?foM(HP,HP,full):F,main=Math.min(W,rest-y0*TAN)-(bl-(y0+y1)*TAN);
   if(!im._s){im._s=1;const u=/image\.tmdb\.org/.test(c.ph)?pfSized(c.ph,Math.round(Math.max(main,ph*P.ar)*Math.min(2,devicePixelRatio||1)),0,P.ar>1):c.ph;im.onload=()=>{FO.ar[c.ph]=im.naturalWidth/im.naturalHeight;FO.dirty=1};im.onerror=()=>{if(im.src!==c.ph)im.src=c.ph};im.referrerPolicy='no-referrer';im.src=u}
   const iw=mb?W+2:Math.max(main,1),w2=Math.max(iw,(ph*1.04)*P.ar),ih=w2/P.ar,cx=(Math.max(lo,la-(y1*TAN)/2)+hi-(j-r.hp<.5?(y1*TAN)/2:0))/2,vh=mb?y1-sl/2:h;
   im.style.cssText=`width:${w2}px;height:${ih}px;left:${foC(cx-w2*P.x,hi-w2,lo)}px;top:${foC(-(ih*foM(P.e,P.y,full)-vh*(P.face?.44:.42)),-(ih-y1),0)}px`});
  if(E.pk.length){const v=full*(1-o),nx=foC(m-1-r.hp,0,1),pv=foC(r.hp,0,1),y=mb?HP*.5:h*.5;E.pk[0].style.cssText=`left:${(mb?W-PK/2-22:W-PK/2-24)}px;top:${y-24}px;opacity:${v*nx};visibility:${v*nx>.5?'':'hidden'}`;E.pk[1].style.cssText=mb?`left:2px;top:${y-24}px;opacity:${v*pv};visibility:${v*pv>.5?'':'hidden'}`:'display:none'}
  const mi=E.mi,fo=foC(full*2-1,0,1);mi.style.opacity=foC(1-full*2.2,0,1);mi.style.pointerEvents=full>.4?'none':'';mi.tabIndex=full>.4?-1:0;const tt=d<0?'이전':'다음';if(mi.firstChild.textContent!==tt)mi.firstChild.textContent=tt;if(!mb)mi.style.width=X(t+h)-36+'px';
  E.tx.style.opacity=fo;E.tx.style.transform=`translateY(${(1-fo)*Math.sign(d)*30}px)`;E.tx.style.visibility=fo?'':'hidden';const fr=r.hp-Math.round(r.hp);E.fu.style.opacity=foC(1-Math.abs(fr)*2.4,0,1);E.fu.style.transform=fr?`translateX(${-fr*70}px)`:'';
  if(i===ci&&full>.98){const av=mb?F-HP-14-8:F-56;if(mb)E.tx.style.top=HP+12+'px';else{const at=a.classList.contains('at'),tp=at?22:foC(F*.09,22,84),w=Math.round(Math.min(600,XT-(T0+F)*TAN-(at?50:64)));E.tx.style.width=w+'px';E.tx.style.top=tp+'px';foFit(a,Math.round(F-tp-16),w);/* 창이 낮으면 글과 버튼을 가리는 방향 키는 접음 */if(two)foEl().classList.toggle('npd',T0+tp+E.fu.offsetTop+E.fu.offsetHeight>H-300)}if(mb&&o<.02)foFit(a,av)}
  else if(mb)E.tx.style.top=HP+12+'px';
  E.pv.style.cssText=mb&&o*full>.02?`width:${W*.42-26}px;max-height:${F*.3-24}px;opacity:${o*full}`:'display:none';
  E.cm.style.opacity=fo*o;E.cm.style.visibility=fo*o>.02?'':'hidden';if(!mb){E.cm.style.left=X(T0+F)+BW+(W>=FO_WD?36:28)+'px';E.cm.style.height=F+'px'}else E.cm.style.top=F*.3+2+'px'});
 if(o>.02)foSlant(FO.A[ci]&&FO.A[ci].$.cm);foVwLay(W,H,X(H)+BW,wd);foRail()}
function foRail(){const two=foFav2(),tk=foQ('.fo-tk'),n=FO.T.length;
 if(two){/* 최애 얼굴 필름: 많으면 보고 있는 최애를 가운데로 */const H=tk.clientHeight,b=FO.mb?46:62,big=FO.mb?26:34,h=Math.min(b,Math.max(34,(H-big)/Math.max(n,1))),all=h*n+big,off=all>H?foC(FO.pos*h+(h+big)/2-H/2,0,all-H):0;FO.T.forEach((t,i)=>{const w=foC(1-Math.abs(i-FO.pos),0,1);let y=i*h-off+(i>FO.pos?big*foC(i-FO.pos,0,1):0);t.style.cssText=`top:${y}px;height:${h+big*w-4}px`;t.classList.toggle('on',i===FO.ci)});return}
 FO.T.forEach((t,i)=>{const near=FO.hy==null?0:Math.exp(-((i-FO.hy)**2)/3),now=Math.max(0,1-Math.abs(i-FO.pos));t.style.cssText='';t.lastElementChild.style.setProperty('--s',(1+near*.9+now*.5).toFixed(2));t.classList.toggle('on',i===FO.ci)})}
/* ---------- 방향 키(데스크탑 내 최애): 위아래는 앞뒤 최애의 얼굴, 옆은 소식. 갈 곳이 없는 쪽은 납작 ---------- */
function foPad(){const p=foQ('.fo-pad');if(!p)return;const i=foC(Math.round(FO.to),0,Math.max(0,FO.L.length-1)),r=FO.L[i],on=foFav2()&&!FO.mb&&!!r&&FO.L.length>1&&!FO.open;p.hidden=!on;if(!on)return;const j=foNow(r);
 const ky=(c,ic,ok,lb,f)=>`<button type="button" class="fok ${c}" data-act="fopad" data-k="${c}"${ok?'':' disabled'} aria-label="${esc(lb)}">${f?`<i style="background-image:url('${esc(f)}')"></i>`:''}${foIc(ic,18)}</button>`,F=k=>{const o=FO.L[i+k];return o&&o.f?foFace(o.f):''},N=k=>{const o=FO.L[i+k];return o?(o.f?dnS(o.f.n):'최애 더 담기'):''};
 const h=ky('u','u',i>0,N(-1)||'이전 최애',F(-1))+ky('l','l',j>0,'이전 소식')+`<span>${r.n>1?`${j+1}/${r.n}`:''}</span>`+ky('r','r',j<r.c.length-1,'다음 소식')+ky('d','d',i<FO.L.length-1,N(1)||'다음 최애',F(1));if(p._h!==h){p.innerHTML=h;p._h=h}}
/* 처음 한 번: 옆과 아래를 살짝 당겨 두 방향을 보여 줌 */
function foNudge(){if(FO.used||FO.ng||!foFav2()||foStill.matches||FO.L.length<2||document.querySelector('#gate,#fbSh,.nw-sheet'))return;try{if(localStorage.getItem('dc_fo2d'))return}catch(e){return}
 let i=FO.L.findIndex(r=>r.c.length>1);if(i!==Math.round(FO.to))return;FO.ng=1;const r=FO.L[i],k=(c,on)=>{const b=foQ('.fo-pad .'+c);if(b)b.classList.toggle('hit',on)},ok=()=>FO.on&&foFav2()&&!FO.used&&FO.L[i]===r;
 const S=[[900,()=>{r.ht=.32;k('r',1)}],[620,()=>{r.ht=0;k('r',0)}],[500,()=>{FO.to=i+.24;k('d',1)}],[620,()=>{FO.to=i;k('d',0);try{localStorage.setItem('dc_fo2d','1')}catch(e){}}]];
 (function run(q){if(!S[q])return;setTimeout(()=>{if(!ok()){k('r',0);k('d',0);FO.ng=0;if(!FO.used&&FO.L[i]===r){r.ht=Math.round(r.ht);FO.to=Math.round(FO.to)}return}S[q][1]();FO.dirty=1;run(q+1)},S[q][0])})(0)}
function foUse(){if(FO.used)return;FO.used=true;try{if(foFav2())localStorage.setItem('dc_fo2d','1')}catch(e){}FO.L.forEach(r=>{r.ht=Math.round(r.ht)});FO.to=Math.round(FO.to)}
/* ---------- 손과 휠과 자판 ---------- */
function foHideGo(){const o=foCur();if(!o)return;const ks=tk2Ks(o.c);if(!ks.length)return;const id=o.c.k+o.c.x.id;tk2HideSet(ks,true);foLtDel(ks);FO.un={ks,id};FO.open=0;foBuild(true);foUn(true);try{track('tk2_hide',{m:{k:o.c.k,id:o.c.x.id,f:TK2.f}})}catch(e){}}
function foUn(on){const b=foQ('.fo-un');clearTimeout(FO.ut);if(b){b.hidden=!on;b.firstChild.textContent=FO.un&&FO.un.lt?'다음에 오면 맨 앞에 보여 줄게요':'이제 보이지 않아요'}if(on)FO.ut=setTimeout(()=>foUn(false),6000);else FO.un=null}
const foCanHide=()=>FO.on==='talk'&&!FO.flt;
function foBind(el){const st=foQ('.fo-st'),tk=foQ('.fo-tk'),W=FO.wh={a:0,x:0,lock:0,last:0};
 st.addEventListener('wheel',e=>{const c=e.target.closest('.fo-cl,.fo-h.sc,.fo-tx.scr');if(c&&c.scrollHeight>c.clientHeight+1)return;e.preventDefault();foUse();const two=foFav2(),k=e.deltaMode===1?30:1;if(!two&&foSwWh(e,k))return;const side=two&&(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)),d=(side&&!e.deltaX?e.deltaY:side?e.deltaX:e.deltaY)*k,n=Date.now(),ab=Math.abs(d),dec=ab<W.last;W.last=ab;
  if(n<W.lock||(dec&&n<W.lock+700)||(!two&&Math.abs(e.deltaX)>Math.abs(e.deltaY)))return;if(W.side!==side)W.a=0;W.side=side;W.a+=d;clearTimeout(W.t);W.t=setTimeout(()=>{W.a=0},160);
  if(Math.abs(W.a)>28){const s=Math.sign(W.a);W.a=0;W.lock=n+430;if(side)foSide(foNow(FO.L[Math.round(FO.to)])+s);else foGo(Math.round(FO.to)+s)}},{passive:false});
 st.addEventListener('pointerdown',e=>{if(e.button||e.isPrimary===false||e.target.closest('.fo-cl>*,.fo-cf,textarea,input,.fo-h.sc,.fo-tx.scr')||!FO.L.length||(e.pointerType==='touch'&&e.clientX<16))return;const r=FO.L[FO.ci];if(!r)return;foUse();FO.dg={x:e.clientX,y:e.clientY,p:Math.round(FO.to),h:foNow(r),t:Date.now(),id:e.pointerId,on:'',r}});
 addEventListener('pointermove',e=>{const g=FO.dg;if(!g||e.pointerId!==g.id)return;if(e.pointerType==='mouse'&&!e.buttons){foEnd(e,true);return}const s=foS(),dx=(e.clientX-g.x)/s,dy=(e.clientY-g.y)/s;
  if(!g.on){if(Math.abs(dy)>7&&Math.abs(dy)>=Math.abs(dx))g.on='y';else if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(dy)*1.2){if(foFav2())g.on='x';else if(foCanHide()&&tk2Ks(g.r.c[0]).length)g.on='h';else{FO.dg=null;return}}else return;try{st.setPointerCapture(g.id)}catch(x){}}
  if(g.on==='y')FO.pos=foC(g.p-dy/(st.clientHeight*.75),-.12,FO.L.length-.88);else if(g.on==='x')g.r.hp=foC(g.h-dx/(st.clientWidth*.7),-.08,g.r.c.length-.92);
  else{g.dx=dx;foSwMv(dx)}
  FO.dirty=1;foRun()});
 const foEnd=(e,cancel)=>{const g=FO.dg;if(!g||e.pointerId!==g.id)return;FO.dg=null;if(!g.on)return;FO.skip=Date.now();const step=(m,dt)=>!cancel&&(Math.abs(m)>.2||Math.abs(m/dt)>.0006)?Math.sign(m)*Math.max(1,Math.round(Math.abs(m))):0,dt=Date.now()-g.t;
  if(g.on==='y')foGo(g.p+step(FO.pos-g.p,dt));else if(g.on==='x'){g.r.ht=g.h;foSide(g.h+foC(step(g.r.hp-g.h,dt),-1,1))}
  else{const dx=g.dx||0,w=st.clientWidth;foSwEnd(!cancel&&(Math.abs(dx)>w*.33||(Math.abs(dx)>60&&Math.abs(dx)/dt>.6))?Math.sign(dx):0)}
  FO.dirty=1};
 addEventListener('pointerup',e=>foEnd(e,false));addEventListener('pointercancel',e=>foEnd(e,true));
 el.addEventListener('dragstart',e=>e.preventDefault());
 /* 눈금 스크롤바(내 최애에서는 최애 얼굴 필름) */
 const at=e=>{let k=0,b=1e9;FO.T.forEach((t,i)=>{const q=(t.classList.contains('f')?t:t.lastElementChild).getBoundingClientRect(),m=Math.abs(q.top+q.height/2-e.clientY);if(m<b){b=m;k=i}});return k};
 const show=i=>{FO.hy=i;const r=FO.L[i],l=foQ('.fo-ln');if(!r)return;const c=r.c[foNow(r)],t=foMiniT(r,c),P=foPic(c);l.hidden=false;l.innerHTML=`${c.ph?`<img src="${esc(c.ph)}" alt="" style="object-position:${P.x*100}% ${P.y*100}%">`:''}<span><em>${esc(t.a)}</em><b>${esc(t.b)}</b><small>${esc([foGrp(c),t.i].filter(Boolean).join(', '))}</small></span>`;
  const R=el.getBoundingClientRect(),q=FO.T[i].getBoundingClientRect();l.style.top=foC((q.top+q.height/2-R.top)/foS()-58,4,el.offsetHeight-124)+'px';FO.dirty=1},hide=()=>{FO.hy=null;foQ('.fo-ln').hidden=true;FO.dirty=1};
 let sb=0;tk.addEventListener('pointerdown',e=>{if(!FO.T.length)return;e.preventDefault();foUse();sb=1;try{tk.setPointerCapture(e.pointerId)}catch(x){}const i=at(e);show(i);if(e.pointerType==='mouse'){foGo(i,1);sb=foFav2()?0:1}});
 tk.addEventListener('pointermove',e=>{if(!FO.T.length||(!sb&&e.pointerType!=='mouse'))return;const i=at(e);show(i);if(sb&&!foFav2())foGo(i,1)});
 const up=e=>{if(sb){sb=0;foGo(FO.hy==null?FO.to:FO.hy,1)}if(e.pointerType!=='mouse')hide()};tk.addEventListener('pointerup',up);tk.addEventListener('pointercancel',up);tk.addEventListener('pointerleave',()=>{if(!sb)hide()});
 addEventListener('keydown',e=>{if(!FO.on||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;const a=document.activeElement;
  if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.fv!=null){e.target.click();return}if(FO.v&&foVwKey(e))return;if(e.key==='Escape'&&!foQ('.fo-comp').hidden){foShut();return}if(!foQ('.fo-comp').hidden||document.querySelector('#fbSh,.nw-sheet,#dSheet.in,.modal.on,#gate')||(a&&a!==document.body&&!a.closest('#fo'))||e.target.closest('textarea,input,select'))return;
  if(e.key==='Escape'&&FO.open){foOpen(0);return}const v={ArrowDown:1,ArrowUp:-1,PageDown:5,PageUp:-5}[e.key],h={ArrowRight:1,ArrowLeft:-1}[e.key];
  if(v){e.preventDefault();foUse();foGo(Math.round(FO.to)+v)}else if(h&&foFav2()){const r=FO.L[Math.round(FO.to)];if(r){e.preventDefault();foUse();foSide(foNow(r)+h)}}});
 el.addEventListener('scroll',e=>{if(e.target.classList&&e.target.classList.contains('fo-cl'))foSlant(e.target.parentElement)},true);
 el.addEventListener('submit',e=>e.preventDefault());
 el.addEventListener('input',e=>{const t=e.target;if(t.id==='foCt'){const o=foCur();if(o)foDr(o.c.x.id).t=t.value;foGrow(t);foSlant(t.closest('.fo-cm'))}if(FO.w&&t.id==='foWt')FO.w.body=t.value;if(FO.w&&t.id==='foWh')FO.w.hd=t.value});foAtBind(el)}
/* ---------- 쓰기: 주황 면은 쓰는 자리에만 ---------- */
const foFanOf=(pid,n)=>(TK2.fan||[]).includes(n)||(typeof gFanHas==='function'&&gFanHas(pid));
function foWrite(o){o=o||{};const cur=foCur(),x=cur&&cur.c.k==='t'?cur.c.x:null,T=[],add=(k,ref,n,on,tid)=>{if(ref&&n&&!T.some(t=>t.k===k))T.push({k,ref:String(ref),n,on,tid})};
 if(o.why)FO.w={why:o.why,body:'',T};
 else{if(FO.on==='work'){const t=foTopic(SEL)||{},f=String(TF.f||''),rid=f[0]==='r'?+f.slice(1):0;add('w',SEL,t.title||'이 작품',true);FO.w={work:1,rid,body:'',T}}
  else{const f=o.a?{k:'a',ref:o.a.pid,n:o.a.n}:FO.flt;if(f&&f.k==='a')add('a',f.ref,f.n,true);else if(f&&f.k==='w')add('w',f.ref,f.n,true);else if(cur&&cur.r.f){const g=cur.r.f;if(g.k==='a')add('a',g.ref,g.n,true);else if(foTopic(g.ref))add('w',g.ref,g.n,true)}
   if(x&&!(f&&f.k==='a')){if(x.tid)add('w',x.tid,x.title,true);if(x.rid)add('r',x.rid,x.ch,true,x.tid);const p=x.cpid||x.pid,n=x.cand||x.person;if(p)add('a',p,n,!x.tid||foFanOf(p,n))}
   if(cur&&cur.c.k==='n'&&!T.length){const y=cur.c.x,t=(y.topics||[]).find(t=>t&&foTopic(t.id));if(t)add('w',t.id,t.title,true)}
   FO.w={body:'',T,tp:o.tp||null}}}
 foComp();const c=foQ('.fo-comp');c.hidden=false;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');const t=document.getElementById('foWh')||document.getElementById('foWt');if(t&&!FO.mb)t.focus({preventScroll:true});try{track('fo_write',{m:{on:FO.on,k:o.why?'why':''}})}catch(e){}}
function foShut(){foView();const c=foQ('.fo-comp');if(c){c.hidden=true;c.innerHTML=''}FO.w=null}
const foOnT=k=>FO.w.T.find(t=>t.k===k&&t.on);
function foComp(){const w=FO.w,c=foQ('.fo-comp');if(!w)return;const a=foOnT('a'),nf=a&&!foFanOf(a.ref,a.n),v=w.why;
 const tag=t=>`<button type="button" class="fok${t.on?' on':''}" data-act="fotg" data-k="${t.k}" aria-pressed="${!!t.on}">${esc(t.k==='w'?`《${t.n}》`:t.k==='r'?chS(t.n)+' 역':dnS(t.n))}</button>`;
 const where=['팬 이야기',...(foOnT('w')?[`《${foOnT('w').n}》 이야기`]:foOnT('r')?['작품 이야기']:[]),...(a?[dnS(a.n)+' 팬 토론']:[])].join(', ');
 const mid=v?`<p class="fo-wq">《${esc(v.title)}》 ${esc(chS(v.ch))} 역, ${esc(dnS(v.nm))}</p>`:w.work?`<h3>어느 배역 이야기인가요?</h3><div class="fo-tgs">${[{id:0,ch:'작품 전체'},...(D.roles||[]).filter(r=>!isSync(r))].map(r=>`<button type="button" class="fok${+w.rid===+r.id?' on':''}" data-act="forl" data-id="${+r.id}" aria-pressed="${+w.rid===+r.id}">${esc(r.id?chS(r.ch):r.ch)}</button>`).join('')}</div>`:
  `<h3>무엇에 대한 이야기예요?</h3><div class="fo-tgs">${w.T.map(tag).join('')}<button type="button" class="fok" data-act="foadd">${foIc('plus',16)}${w.T.length?'더하기':'작품, 배역, 배우 고르기'}</button></div><p class="fo-wh">보이는 곳: ${esc(where)}</p>`;
 c.innerHTML=`<form class="fo-wf"><div class="fo-wt"><h2>${v?'고른 이유':w.work?'이야기 남기기':'이야기 쓰기'}</h2><button type="button" class="fok ico" data-act="fowx" aria-label="닫기">${foIc('x',18)}</button></div>${v?'':mid+`<input id="foWh" maxlength="60" placeholder="제목" aria-label="제목" value="${esc(w.hd||'')}">`}<textarea id="foWt" maxlength="500" placeholder="${v||w.work?'이 캐스팅, 왜 어울릴까요?':'하고 싶은 이야기'}" aria-label="이야기">${esc(w.body)}</textarea>${v?mid:foDrop(w)}<button type="button" class="fok fo-put" data-act="fopost" data-id="1">${nf?esc(dnS(a.n))+' 팬 되고 올리기':'올리기'}</button><p class="fo-ru">욕설, 혐오 표현, 사생활 루머는 올릴 수 없어요. <button type="button" data-act="rulesOpen">커뮤니티 규칙</button></p></form>`}
async function foPost(b){const w=FO.w;if(!w)return;const tx=(document.getElementById('foWt')||{}).value?.trim()||'';w.body=tx;if(!tx&&!(w.hd||'').trim()){toast('제목이나 내용을 적어 주세요');return}const W=foOnT('w'),R=foOnT('r'),A=foOnT('a');if(!w.why&&!W&&!R&&!A){toast('작품이나 배우를 하나 골라 주세요');return}
 if(needLogin())return;b.disabled=true;const bt=b.textContent;let at=[];
 const put=()=>w.why?rpc('post_talk',{tid:w.why.tid,ck:null,rid:w.why.r,cid:w.why.c>0?w.why.c:null,parent:null,txt:tx}):rpc('forum_post',{p_body:tx,p_title:(w.hd||'').trim()||null,p_att:at,p_ai:!!w.ai,p_tid:w.work?SEL:W?W.ref:R?R.tid||null:null,p_rid:w.work?w.rid||null:R?+R.ref:null,p_pid:A?+A.ref:null,p_tp:A?w.tp||(R?'role':'free'):null});
 try{if(!w.why){if(foHas(w))b.textContent='올리는 중이에요';at=await foUp(w)}let id;try{id=await put()}catch(e){if(!A||!/팬만 쓸 수/.test(String(e&&e.message||e)))throw e;await rpc('follow_person',{pid:+A.ref});favAdd('a',A.ref,A.n);TK2.fan=[...(TK2.fan||[]),A.n];TK2.favAt=0;id=await put()}
  foShut();toast('올렸어요');FO.goId=typeof id==='number'||typeof id==='string'?'t'+id:null;if(FO.on==='talk'){const f=FO.flt;if(f&&!(f.k==='a'&&A&&A.ref===String(f.ref)||f.k==='w'&&W&&W.ref===f.ref||f.k==='r'&&R&&R.ref===String(f.ref)))FO.flt=null;if(!FO.flt&&TK2.f==='fav'){TK2.f='fan'}}else if(w.work&&String(TF.f)[0]==='r'&&+String(TF.f).slice(1)!==+w.rid)TF.f='all';
  TK2.meAt=0;await foRe();if(at.length)foAfter(id);if(typeof loadTopic==='function'&&FO.on==='work')loadTopic().catch(()=>{})}catch(e){toast(errMsg(e));b.disabled=false;b.textContent=bt}}
/* 작품, 배역, 배우 더하기는 공통 찾기 창으로 */
function foAdd(){foSh({k:'fotag',t:'무엇에 대한 이야기예요?',ph:'작품, 배역, 배우 이름',hint:'',run:async q=>{const [A,T,R]=await Promise.all([fbFind(q,'a'),fbFind(q,'t'),rpc('forum_topics',{p_q:q,lim:12}).catch(()=>[])]);const s=(t,h)=>h?`<section class="fb-s"><h3>${t}</h3>${h}</section>`:'';
   return s('배역',(R||[]).filter(x=>x.k==='r').map(x=>foTopRow(x)).join(''))+s('작품',fbGrid(T.slice(0,6),x=>fbCard(x,`data-k="w" data-ref="${esc(x.id)}" data-n="${esc(x.n)}"`,1)))+s('배우',fbGrid(A.slice(0,9),x=>fbCard(x,`data-k="a" data-ref="${x.id}" data-n="${esc(x.n)}"`)))},
  pick:b=>{const w=FO.w;if(!w)return;const {k,ref,n}=b.dataset;w.T=w.T.filter(t=>t.k!==k&&!(k==='w'&&t.k==='r'));w.T.push({k,ref,n,on:true,tid:b.dataset.tid||null});if(k==='r'&&b.dataset.tid){const t=foTopic(b.dataset.tid);if(t){w.T=w.T.filter(t=>t.k!=='w');w.T.unshift({k:'w',ref:t.id,n:t.title,on:true})}}foComp()}})}
/* ---------- 찾기 ---------- */
function foSh(o){fbOpen(o);document.getElementById('fbSh').classList.add('fo-fs')}
const FO_KN={w:'작품',r:'배역',a:'배우'};
function foTopRow(x){const im=x.k==='a'?c2Ph(x.n):tk2Po(x),t=x.k==='r'?((TOPICS||[]).find(t=>t.title===x.s)||{}).id||'':'';return `<button type="button" class="fo-rt" data-fb data-k="${x.k}" data-ref="${esc(x.ref)}" data-n="${esc(x.n)}" data-tid="${esc(t)}"><i${im?` style="background-image:url('${esc(im)}')"`:''}></i><span><b>${esc(x.k==='w'?`《${x.n}》`:x.k==='r'?chS(x.n)+' 역':dnS(x.n))}</b><small>${esc(x.k==='r'&&x.s?`《${x.s}》`:FO_KN[x.k])}</small></span><em>${fmt(x.c)}</em></button>`}
async function foTopics(q,lim){const L=await rpc('forum_topics',{p_q:q||null,lim});await foNames((L||[]).filter(x=>x.k==='a').map(x=>({cand:x.n})));return L||[]}
function foSearch(q0){foSh({k:'story',t:'이야기 찾기',ph:'작품, 배역, 배우, 이야기',hint:'',
  run:async q=>{const [T,P]=await Promise.all([foTopics(q,5),rpc('forum_feed',{p_q:q,lim:80})]),n=q.split(/\s+/).filter(Boolean),hl=s=>{s=String(s||'');const i=n.length===1?s.toLowerCase().indexOf(q.toLowerCase()):-1;return i<0?esc(s):esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length))};try{track('fo_find',{m:{q,t:T.length,p:(P||[]).length}})}catch(e){}
   const all=`<button type="button" class="fok fo-all" data-fb data-k="all" data-q="${esc(q)}">앱 전체에서 찾기</button>`;if(!T.length&&!(P||[]).length)return `<p class="fb-e">맞는 이야기가 없어요</p>${all}`;
   return (T.length?`<section class="fb-s"><h3>주제</h3>${T.map(foTopRow).join('')}</section>`:'')+(P.length?`<section class="fb-s"><h3>이야기 ${P.length}</h3>${P.slice(0,5).map(x=>`<button type="button" class="fo-rp" data-fb data-k="p" data-id="${x.id}" data-q="${esc(q)}"><small>${esc(foMiniT({},{k:'t',x}).a)}</small><b>${hl((x.hd?x.hd+' ':'')+x.body)}</b>${x.hit?`<em>댓글: ${hl(x.hit)}</em>`:''}</button>`).join('')}<button type="button" class="fok fo-all" data-fb data-k="q" data-q="${esc(q)}">이야기 ${P.length}개 넘겨 보기</button></section>`:'')+all},
  pick:b=>{const d=b.dataset;if(d.k==='all'){foAll(d.q);return}if(d.k==='q'||d.k==='p')foFlt({k:'q',ref:d.q,n:d.q},d.k==='p'?'t'+d.id:null);else foFlt({k:d.k,ref:d.ref,n:d.n})}});
 if(q0){const i=document.getElementById('fbQ');i.value=q0;fbBtn(i);fbRun(q0)}
 foTopics('',7).then(L=>{const o=FBR.o;if(!o||o.k!=='story'||!L.length)return;o.hint=`<section class="fb-s"><h3>이야기가 많은 주제</h3>${L.map(foTopRow).join('')}</section>`;if(!o.q&&!document.getElementById('fbQ').value)fbHint()}).catch(()=>{})}
function foAll(q){FO.pass=1;try{if(DT.on)dtSearch(q);else{fndGo();let n=0;(function w(){const i=document.getElementById('arcQ');if(i&&i.offsetParent!==null){i.value=q;i.dispatchEvent(new Event('input',{bubbles:true}));return}if(++n<30)setTimeout(w,100)})()}}finally{FO.pass=0}}
/* 주제로 거르기. 작품 페이지나 배우 페이지에서 오면 돌아갈 곳을 기억 */
function foFlt(f,goId){if(FO.on!=='talk'){FO.next={flt:f,goId,back:{h:FO.on==='work'?SEL+'/talk':location.hash.slice(1),label:(foTopic(SEL)||{}).title||'이전 화면'}};hashGo('talk');return}FO.flt=f;FO.goId=goId||null;FO.open=0;FO.raw=null;foLoad(true);foBuild(true);try{track('fo_flt',{m:{k:f?f.k:''}})}catch(e){}}
/* 배우 페이지에서: 그 배우의 이야기만 펼치고, 돌아가기 버튼을 둠 */
function foActor(pid,n,write,tp){FO.next={flt:{k:'a',ref:String(pid),n},back:{h:location.hash.slice(1),label:dnS(n)},write:write?{a:{pid,n},tp}:null};hashGo('talk')}
/* ---------- 켜고 끄기 ---------- */
function foBox(){const el=foEl();if(FO.mb){const tb=document.getElementById('tabbar'),r=tb&&tb.getBoundingClientRect(),s=foS(),b=r&&r.height&&r.top>innerHeight*.5?Math.round((innerHeight-r.top)/s)+8:12;if(el.style.bottom!==b+'px')el.style.bottom=b+'px'}else if(el.style.bottom)el.style.bottom=''}
function foTick(){if(!FO_ON)return;const w=foWant(),h=document.documentElement;if(w&&!foEl())foMake();const el=foEl();if(!el)return;
 if(w!==FO.on){const was=FO.on;FO.on=w;FO.key='';FO.sk='';FO.open=0;FO.o=0;FO.re=null;FO.dg=null;foShut();foUn(false);foQ('.fo-ln').hidden=true;if(was==='talk'){FO.flt=null;FO.back=null;FO.ord=null;FO.fa={}}if(w){FO.L=[];FO.pos=FO.to=0}
  if(w==='talk'){foLtNew();const n=FO.next;if(n){FO.next=null;FO.flt=n.flt||null;FO.back=n.back||null;FO.goId=n.goId||null;FO.wr=n.write||null}}
  if(w){scrollTo(0,0);foRun()}}
 /* 이야기에서 작품을 열면 작품 화면(#w/)이 앞에. 돌아오면 보던 자리 그대로 */const pw=w&&h.classList.contains('wkp-on');if(el.hidden!==(!w||pw)){el.hidden=!w||pw;FO.dirty=1}h.classList.toggle('fo-on',!!w&&!pw);if(pw)return;
 h.classList.toggle('fo-fan',!w&&FO.fan&&curView()==='topic');const i=document.getElementById('dtS');if(i){const p=w?'작품, 배역, 배우, 이야기':'작품, 배역, 배우';if(i.placeholder!==p)i.placeholder=p}
 if(!w)return;const mb=foMb();if(mb!==FO.mb){FO.mb=mb;FO.key='';el.classList.toggle('mb',mb);el.classList.toggle('dk',!mb)}/* 낮은 창: 이전 줄과 아래 쓰기 줄을 접어 사진과 글에 자리를 줌 */{const v=mb&&w==='talk'&&!FO.flt&&innerHeight<700;if(el.classList.contains('sh')!==v){el.classList.toggle('sh',v);FO.A.forEach(a=>{a._fit=0});FO.dirty=1}}foBox();
 /* 배우 페이지에서 왔으면 얼굴 섬 대신 위 줄의 돌아가기 버튼 */if(w==='talk'&&!FO.back&&ABK.el){const I=abkGet();if(I)FO.back={h:'a/'+encodeURIComponent(I.nm),label:dnS(I.nm)}}
 if(foKey())foLoad();if(foFav2())foFavLoad();{const v=!mb&&foQ('.fo-st').clientWidth>=FO_WD;if(v!==FO.wd){FO.wd=v;if(FO.L.length)foPaintAll()}}foBuild();foLtSeen();foSwHint();if(Date.now()<(FO.until||0))FO.dirty=1;foRun();foNudge();
 if(FO.wr&&(FO.raw||FO.err)){const x=FO.wr;FO.wr=null;foWrite(x)}}
if(FO_ON){tk2Paint=function(){foTick()};tk2Idx=tk2Fit=function(){};
 {const f=applyView;applyView=function(){const r=f.apply(this,arguments);foTick();return r}}
 {const f=setTTab;setTTab=function(k){FO.fan=k==='fan';const r=f.apply(this,arguments);setTimeout(foTick,0);return r}}
 {const f=fndGo;fndGo=function(){if(FO.on&&!FO.pass&&!RT.k){foSearch('');return}return f.apply(this,arguments)}}
 {const f=rtTpPaint;rtTpPaint=function(){const r=f.apply(this,arguments);if(!!foWant()!==!!FO.on)foTick();return r}}
 setInterval(()=>{if(!document.hidden&&!(TK2_ON&&tk2On()))foTick()},700);/* 이야기 탭에서는 live_talk2.js의 tk2Tick이 부르므로 두 번 돌지 않게 */
 addEventListener('resize',()=>{if(FO.on){FO.A.forEach(a=>{a._fit=a._hk=0;a.querySelectorAll('img').forEach(i=>{i._s=i._s})});foTick();FO.dirty=1}});document.addEventListener('visibilitychange',foRun);
 window.addEventListener('submit',e=>{if(!FO.on||!e.target.classList.contains('dt-sr'))return;e.preventDefault();e.stopImmediatePropagation();const i=document.getElementById('dtS'),q=i.value.trim();i.value='';i.blur();foSearch(q)},true);
 addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('#fo');if(!el)return;if(Date.now()-(FO.skip||0)<260){e.preventDefault();e.stopImmediatePropagation();return}
  const b=e.target.closest('button');if(!b){const v=e.target.closest('[data-fv]'),o=v&&foCur();if(o&&o.c.im&&v.closest('article.cur')&&!FO.v)foView({im:o.c.im,n:+v.dataset.fv});return}if(b.disabled)return;const d=b.dataset,a=d.act,own=()=>{e.preventDefault();e.stopPropagation()};
  if(d.tk2s){own();tk2SGo(b);return}if(a==='tk2del'){own();tk2SDel(b);FO.ord=null;foBuild(true);return}
  if(!a||!/^fo/.test(a))return;own();foUse();foClick(a,b,d)},true)}
async function foClick(a,b,d){const o=foCur(),x=o&&o.c.x;
 if(a==='fos'){if(TK2.f!==d.k||FO.flt){TK2.f=d.k;FO.flt=null;FO.goId=null;TKH.h0=new Set(TKH.s);foUn(false);FO.open=0;try{sessionStorage.setItem('dc_tk2f',TK2.f)}catch(e){}if(foFav2())foFavLoad();foBuild(true);try{track('tk2_f',{m:{k:d.k}})}catch(e){}}return}
 if(a==='foss'){const L=foSortL();FO.sort[foSortK()]=L[(L.indexOf(foSort())+1)%L.length];FO.open=0;const k=o&&o.c.k+o.c.x.id;foBuild(true);if(FO.L.length){FO.pos=FO.to=0;FO.dirty=1;foMini()}toast(foSort());return}
 if(a==='fogo'){foGo(+d.k);return}
 if(a==='foh'){const r=FO.L[Math.round(FO.to)];foSide(/^[+-]/.test(d.k)?foNow(r)+ +d.k:+d.k);return}
 if(a==='fopad'){const r=FO.L[Math.round(FO.to)];if(d.k==='u'||d.k==='d')foGo(Math.round(FO.to)+(d.k==='u'?-1:1));else foSide(foNow(r)+(d.k==='l'?-1:1));foPad();return}
 if(foAtClick(a,b,d,x))return;if(a==='foc'){foOpen();return}if(a==='fow'){foWrite();return}if(a==='fowx'){foShut();return}
 if(a==='fowhy'){const v=TK2.me.find(v=>+v.r===+d.id);if(v)foWrite({why:v});return}
 if(a==='fohide'){foHideGo();return}if(a==='fosw'){foSwEnd(+d.k);return}if(a==='foun'){const u=FO.un;foUn(false);if(u){if(u.lt)foLtDel(u.ks);else tk2HideSet(u.ks,false);TKH.h0=new Set(TKH.s);FO.goId=u.id;foBuild(true)}return}
 if(a==='fonw'){tk2News(d.id,o&&o.c.k==='n'?o.c:null);return}if(a==='fofind'){tk2SFind();return}if(a==='fore'){FO.err=0;TK2.err=0;TK2_LD=0;IATK.at=0;foLoad(true);foBuild(true);return}
 if(a==='foface'){const f=o&&o.r.f;if(f)hashGo(f.k==='a'?'a/'+encodeURIComponent(f.n)+(f.ref?'~'+f.ref:''):f.ref);return}
 if(a==='fopg'){const f=FO.flt;if(f.k==='a')hashGo('a/'+encodeURIComponent(f.n)+'~'+f.ref);else hashGo(f.k==='w'?f.ref:((FO.raw||[])[0]||{}).tid||'talk');return}
 if(a==='fobk'){const g=ABK.el&&ABK.el.querySelector('[data-act="abk-go"]');if(FO.back&&/^a\//.test(FO.back.h)&&g)g.click();else if(FO.back)hashGo(FO.back.h);return}
 if(a==='foclr'){if(FO.on==='work'){TF.f='all';foBuild(true)}else foFlt(null);return}
 if(a==='fot'){if(FO.on==='work'&&d.k==='r'){TF.f='r'+d.id;foBuild(true)}else foFlt({k:d.k,ref:d.id,n:d.n});return}
 if(a==='fofd'){FO.fold.add(+d.id);foPaint(FO.ci,1);return}if(a==='fomo'){FO.more.add(+d.id);foPaint(FO.ci,1);return}
 if(a==='fore2'){const c=(FO.cm[x.id]||[]).find(c=>+c.id===+d.id);FO.re=c||null;foPaint(FO.ci,1);const t=document.getElementById('foCt');if(t)t.focus({preventScroll:true});return}if(a==='forex'){FO.re=null;foPaint(FO.ci,1);return}
 if(a==='fotg'){const t=FO.w.T.find(t=>t.k===d.k);t.on=!t.on;foComp();return}if(a==='forl'){FO.w.rid=+d.id;foComp();return}if(a==='foadd'){foAdd();return}if(a==='fopost'){foPost(b);return}
 /* 서버에 남기는 것 */
 if(a==='fov'){if(needLogin())return;const id=+d.id,v=+d.k,all=[...FO.L.flatMap(r=>r.c.filter(c=>c.k==='t').map(c=>c.x)),...Object.values(FO.cm).flatMap(L=>Array.isArray(L)?L:[])].filter(y=>+y.id===id);if(b.dataset.busy)return;b.dataset.busy=1;
  try{const r=await rpc('vote_thread',{cid:id,val:v});all.forEach(y=>{y.up=r.up;y.my=r.my;if(r.hidden!=null)y.fold=r.hidden});[...(IATK.d||[]),...(FO.raw||[])].forEach(y=>{if(+y.id===id){y.up=r.up;y.my=r.my}});if(+r.my===1&&typeof ui2Hap==='function')ui2Hap()}catch(e){toast(errMsg(e))}delete b.dataset.busy;foPaint(FO.ci,1);foMini();return}
 if(a==='foput'){const t=document.getElementById('foCt'),tx=t?t.value.trim():'',D=foDr(x.id);if(!tx&&!foHas(D)){if(t)t.focus({preventScroll:true});return}if(needLogin())return;b.disabled=true;const id=+x.id,re=FO.re;
  try{const at=await foUp(D),nid=await rpc('forum_post',{p_body:tx,p_parent:id,p_re:re?+re.id:null,p_att:at});if(re)FO.more.add(+(re.thr||re.id));FO.re=null;delete FO.dr[id];const q=foQ('article.cur .fo-cf');if(q)q._h='';await foCmLoad(id,true);if(at.length)foAfter(nid,id);const l=foQ('article.cur .fo-cl');if(l&&!re)l.scrollTop=l.scrollHeight}catch(e){b.disabled=false;toast(errMsg(e))}return}
 if(a==='fodel'){if(!confirmSoft(b,'한 번 더 누르면 삭제해요','정말 삭제'))return;try{await rpc('delete_thread',{cid:+d.id});toast('삭제했어요');if(x&&+x.id!==+d.id)foCmLoad(+x.id,true);else{FO.open=0;await foRe()}}catch(e){toast(errMsg(e))}return}
 if(a==='forep'){if(needLogin())return;if(!confirmSoft(b,'한 번 더 누르면 신고해요','정말 신고'))return;try{await rpc('post_report',{p_kind:'talk',p_id:+d.id,p_why:null});toast('신고했어요. 운영팀이 확인해요')}catch(e){toast(errMsg(e))}return}}
/* ---------- 배우 페이지의 팬 토론: 최근 글 셋과 여는 버튼. 읽고 쓰는 것은 이야기 탭의 같은 화면에서 ---------- */
if(FO_ON){fanTalkHTML=function(pid,name){const P=(FT.posts||[]).filter(x=>!x.parent_id).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)),d=PAGE&&PAGE.died;
  return `<section id="fanTalk"><div class="sh"><h2>${d?'기억의 글':'팬 토론'}</h2><span class="sub">${fmt(P.length)}개</span></div>${P.length?`<ul class="cm fo-ap">${P.slice(0,3).map(x=>`<li><p>${esc(x.body)}</p><small>${esc(x.nickname||'익명')}, ${tk2Ago(x.created_at)}</small></li>`).join('')}</ul>`:''}<div class="fo-apb"><button type="button" class="b" data-act="foa">${d?'기억의 글':'팬 토론'} 열기</button><button type="button" class="b" data-act="foa" data-w="1">${d?'기억하는 글 남기기':'이야기 쓰기'}</button></div></section>`};
 window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act="foa"],[data-act="ap2-talk"]');if(!b||!PAGE||PAGE.kind!=='a')return;e.preventDefault();e.stopImmediatePropagation();const tk=b.dataset.act==='ap2-talk';foActor(PAGE.pid,PAGE.name,tk||!!b.dataset.w,tk?b.dataset.k:null)},true)}
