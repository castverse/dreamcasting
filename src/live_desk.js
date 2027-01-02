/* @load 20261228-0010 데스크탑 화면(12/27 David: "데스크탑 버전을 반영해줘", 시안 50번 사진 안, docs/rules/2026-12-28-desktop.md)
   마우스를 쓰는 PC 브라우저에서만(창 폭 600px 이상, 좁으면 통째로 줄여 보임) 켜짐. 휴대폰과 태블릿 화면은 그대로.
   위쪽 메뉴는 모든 화면에, 창 전체를 쓰는 화면은 배역 질문, 고른 뒤, 작품, 내 최애 넷. 나머지는 가운데 앱 폭 그대로.
   표를 내는 길은 새로 만들지 않고 덱의 것(hcTap, ezAdd, nextRole)을 그대로 부름. 끄기 ?dt=0(기기에 기억), 켜기 ?dt=1, 모두 끄기 DT_ON=false */
var DT_ON=true;
const DT={on:false,fav:false,a:null,v:'',sig:'',q:'',hits:null,hi:0,rp:{},th:{},said:{},W:0,H:0,k:1,hh:64,add:null};
const dtOff=(()=>{try{const q=/[?&]dt=([01])/.exec(location.search);if(q)localStorage.setItem('dc_dt',q[1]);return localStorage.getItem('dc_dt')==='0'}catch(e){return false}})();
const dtTouch=!!(window.matchMedia&&matchMedia('(hover:none) and (pointer:coarse)').matches);
const dtEl=()=>document.getElementById('dt');
/* 사선 칸 화면(live_s8.js)이 자기 화면을 더하는 곳: S8V[이름]={h(),key()} */
const S8V={};
const dtTry=(f,d)=>{try{return f()}catch(e){return d}};
/* 배율(live_scale.js)을 걷어 낸 실제 창 크기 */
/* 창이 좁거나 낮으면(폭 900, 높이 560 아래) 데스크탑 화면을 통째로 줄여 그림. DT.k = 화면 배율 / 줄인 비율, DT.W와 DT.H는 줄이기 전 크기(항상 900x560 이상) */
const DT_W0=900,DT_H0=560,DT_MINW=600,DT_MINH=400;
function dtSize(){const k0=+document.documentElement.dataset.k||1,rw=innerWidth*k0,rh=innerHeight*k0,sc=Math.max(.6,Math.min(1,rw/DT_W0,rh/DT_H0)),k=k0/sc;DT.k=k;DT.W=Math.round(innerWidth*k);DT.H=Math.round(innerHeight*k);return DT_ON&&!dtOff&&!dtTouch&&rw>=DT_MINW&&rh>=DT_MINH&&!document.documentElement.dataset.nw}

/* ---------- 지금 보여 줄 화면 ---------- */
const DT_COVER='#gate,#onb,#fstov,#dna,#fstBr,#hotov,.hot-ov,#dn9,.exm-on #exmOv';
function dtView(){
 if(document.querySelector(DT_COVER)||document.body.classList.contains('r5-open'))return 'off';
 if(dtTry(()=>wpOn(),false))return 'col';
 if(DT.fav)return 'fav';
 if(RT.k||document.body.classList.contains('arc-on')||document.body.classList.contains('ap2on'))return 'col';
 const v=curView();
 if(v==='deck'){if(DT.a)return 'after';if(!DECK.length)return deckErr?'col':'load';const t=curTopic(),r=curRole();if(!t)return 'col';
  if(r)return 'ask';return opLocked()?'load':'work'}
 /* 처음 여는 동안: 주소가 다른 화면인데 기본 판이 잠깐 그려져 있으면 보여 주지 않음 */if(v==='topic'&&performance.now()<12000&&/^#(vs|pm|league|cast|talk|me|explore|find|actors)?$/.test(location.hash))return 'load';
 if(v==='topic'&&dtTry(()=>rtTpOn(),false)&&!document.body.classList.contains('tp-pn')&&topic())return 'work';
 return 'col'}

/* ---------- 사진: 얼굴 위치를 알면 칸 안에서 얼굴이 가운데 위에 오게 ---------- */
function dtPos(u,ar,at){const f=PF.f[pfPath(u)];if(!f||!f[0]||!(f[5]>0))return '50% 18%';const a=f[0]/f[1],c=v=>Math.max(0,Math.min(1,v));
 if(a<ar){const v=a/ar,top=Math.min(Math.max(0,f[3]-f[5]*.16),f[3]+f[5]/2-v*(at||.44));return `50% ${v>.995?50:(c(top/(1-v))*100).toFixed(1)}%`}
 const v=ar/a;return `${v>.995?50:(c((f[2]+f[4]/2-v*.47)/(1-v))*100).toFixed(1)}% 50%`}
function dtImg(u,w,h,al,at,cut){if(!u)return '';const p=pfPath(u),f=p&&PF.f[p];if(p&&!(p in PF.f))pfAsk(p);const ar=w/h,fa=f&&f[0]?f[0]/f[1]:2/3,need=Math.max(w,h*fa)*Math.min(devicePixelRatio/DT.k||1,2);
 return `<img class="nc-keep" src="${esc(pfSized(hiRes(u),need,f&&f[0]||0,fa>1))}" alt="${esc(al||'')}" draggable="false" style="object-position:${dtPos(u,ar,at)}${cut?dtShift(f,ar):''}">`}
/* 사선이 왼쪽을 자르는 칸: 얼굴이 사진 왼쪽에 치우쳤으면 조금 키워 오른쪽으로 비킴 */
function dtShift(f,ar){if(!f||!f[0]||!(f[4]>0)||f[0]/f[1]>ar)return '';const z=Math.min(1.3,.21/Math.max(.05,f[2]));return z>1.02?`;transform:scale(${z.toFixed(3)});transform-origin:0 ${((f[3]+f[5]*.4)*100).toFixed(1)}%`:''}
/* 원작 배우: 작품 속 모습 사진이 충분히 크면 그것을, 아니면 배우 사진 */
function dtOrig(r){const x=DT.rp[r.id];if(x===undefined){DT.rp[r.id]=0;clearTimeout(DT.rt);DT.rt=setTimeout(dtRp,30)}
 if(x&&x.u&&+x.cw>=560){const p=pfPath(x.u);if(p&&x.f&&!PF.f[p])PF.f[p]=x.f;return {u:x.u,c:/^https:\/\/www\.tvmaze\.com\//.test(x.c||'')?x.c:''}}
 const u=r.orig?c2Ph(r.orig):'';if(r.orig&&!u&&!DT.th['n'+r.orig]){DT.th['n'+r.orig]=1;loadNames([r.orig]).then(()=>dtPaint()).catch(()=>{})}return {u}}
async function dtRp(){const L=Object.keys(DT.rp).filter(k=>DT.rp[k]===0).map(Number);if(!L.length)return;L.forEach(i=>DT.rp[i]=null);const R=await rpc('role_pics',{p_rids:L}).catch(()=>null);if(R)L.forEach(i=>{DT.rp[i]=R[i]||null});dtPaint()}
const dtCredit=c=>c?`<a class="dt-cr" href="${SB_URL}/functions/v1/go?p=tvmaze&k=photo_credit&u=${encodeURIComponent(c)}" target="_blank" rel="noopener nofollow">사진 출처 TVmaze</a>`:'';
/* 이름이 길면 글자를 줄여 한 줄에 */
const dtFs=n=>{const s=String(n||''),w=[...s].reduce((a,c)=>a+(/[ -~\u00c0-\u024f]/.test(c)?.56:1),0);return `--n:${Math.max(4.6,w).toFixed(1)}`};
const dtNm=n=>dnS(n);

/* ---------- 위쪽 메뉴 ---------- */
const DT_SUB=[['cast','배역 투표'],['vs','VS 한판'],['pm','촉'],['league','리그']];
function dtOnTab(){if(DT.v==='fav')return 'fav';if(RT.k==='exp'||document.body.classList.contains('arc-on')||document.body.classList.contains('ap2on')||dtTry(()=>wpOn(),false))return 'explore';const o=document.querySelector('#tabbar a.on'),oh=o&&o.getAttribute('href');if(oh==='#talk'||location.hash==='#talk')return 'talk';if(oh==='#me'||location.hash==='#me')return 'me';if(RT.k==='cast'||['deck','topic','vs','pm','league','cf'].includes(curView()))return 'cast';return dtTry(()=>rtTabRoot().h,'cast')}
/* 위쪽 메뉴 두 줄(12/28 David: 최상위와 하위의 위계가 보이게). 첫 줄 64px은 다섯 메뉴가 늘 같은 자리, 둘째 줄 44px은 캐스팅일 때만. 메뉴 높이는 DT.hh, CSS는 --hh(#dt 안)와 --dth */
const dtHasSub=()=>dtOnTab()==='cast'&&!opLocked();
function dtHead(){const h=dtEl().querySelector('.dt-hd'),on=dtOnTab(),full=dtEl().classList.contains('full'),b=(k,n)=>`<button type="button" data-dt-m="${k}"${on===k?' class="on" aria-current="page"':''}>${n}</button>`;
 const cv=RT.k?'':curView(),so=full?'cast':cv==='deck'?'cast':cv,sub=dtHasSub()?`<nav class="dt-sub" aria-label="캐스팅 놀이">${DT_SUB.map(([k,n])=>`<button type="button" data-dt-m="s-${k}"${k===so?' class="on" aria-current="page"':''}>${n}</button>`).join('')}</nav>`:'';
 const l=`<button type="button" class="dt-logo" data-dt-m="cast" aria-label="캐스트버스 첫 화면">CASTVERSE</button><nav class="dt-nav" aria-label="주 메뉴">${b('fav','내 최애')}<span class="dt-cw${sub?' dt-ov':''}">${b('cast','캐스팅<i aria-hidden="true"></i>')}${sub}</span>${b('me','나')}${b('explore','아카이브')}${b('talk','이야기')}</nav>`;
 h.classList.toggle('two',!!sub);const L=h.querySelector('.dt-l');if(L._h!==l){L._h=l;L.innerHTML=l}}
const dtTab=(m,h)=>{const a=m==='me'?[...document.querySelectorAll('#tabbar a')].pop():document.querySelector(`#tabbar a[href="#${h}"]`);if(a)a.click();else rtOpenHash(h)};
function dtMenu(k){if(k==='fav'&&dtTry(()=>wpOn(),false)){WP.st=[];WP.panel=null;WK_NAV=null;hideWork()}dtFav(false);if(k==='fav'){dtFav(true);return}try{track('dt_menu',{m:{k}})}catch(e){}
 if(k==='cast'||k==='s-cast'){dtCast();return}if(k[1]==='-'){DT.a=null;rtOpenHash(k.slice(2));return}DT.a=null;dtTab(k,k)}
function dtCast(){rtHide();if(curView()!=='deck'){DT.a=null;rtOpenHash('cast')}else if(k0()){DT.a=null;nextTopic()}dtPaint();function k0(){return !DT.a&&curTopic()&&!curRole()}}

/* ---------- 1. 배역 질문 ---------- */
function dtAsk(t,r){const ver=verLabel(t.cat)||'',ch=chS(r.ch),cs=hcCands(r),pg=ld4Page(ld4Ord(r,cs)),ki=cs.findIndex(c=>c.keep),mem=r.orig&&memOf(r.orig,r.orig_pid),lk=opLocked();
 const O=dtOrig(r),W=DT.W*.56,H=DT.H-DT.hh,T=(TOPICS||[]).find(x=>x.id===t.id)||t,po=O.u?'':(ld4Big(t,r,ki>=0).u||''),cw=(DT.W*.44-92)/3,hot=HC.confirm||HC.voted?HC.sel:-1,bz=LD4.busy===HC.key;
 const left=`<div class="dt-org${O.u?'':' po'}">${O.u?dtImg(O.u,W,H,`원작 ${ch}, ${dtNm(r.orig)}`):`<img class="nc-keep" src="${esc(po)}" alt="${esc(t.title)} 그림" draggable="false">`}</div>
  <div class="dt-on"><p>${mem?'배우가 남긴 배역':'원작'} ${esc(ch)}</p><h2 style="${dtFs(r.orig?dtNm(r.orig):t.title)}">${esc(r.orig?dtNm(r.orig):t.title)}</h2>${ki>=0&&!mem?`<button type="button" class="dt-keep" data-dt="keep" data-i="${ki}">원작 그대로가 좋아요</button>`:''}${dtCredit(O.c)}</div>`;
 const n=lk?`<p class="dt-left">취향 분석까지 ${Math.max(1,opLeft())}번 남았어요</p>`:'';
 return `${left}<section class="dt-q">${n}<h1>${lk?esc(t.title):`<button type="button" data-dt="work">${esc(t.title)}</button>`}${ver?' '+esc(ver):''},<br>${esc(jj(ch,'은','는'))} 누가 어울릴까요?</h1>
  <div class="dt-mid"><ul class="dt-c${hot>=0?' hot':''}">${pg.map(i=>{const c=cs[i],u=hcImg(c.name);return `<li><button type="button" data-dt="pick" data-i="${i}"${i===hot?' class="on"':''} aria-label="${esc(dtNm(c.name))} 고르기"><span class="dt-ph">${u?dtImg(u,cw,cw*4/3,''):`<i>${esc(c.name[0])}</i>`}</span><b>${esc(dtNm(c.name))}</b></button></li>`}).join('')}</ul>
  <div class="dt-lk"><button type="button" data-dt="more"${bz?' disabled':''}>${bz?'찾는 중이에요':'다른 배우 보기'}</button><button type="button" data-dt="skip">이 배역 건너뛰기</button><button type="button" data-dt="next">다른 작품</button></div></div>
  <form class="dt-f" autocomplete="off"><label for="dtQ">사진에 없으면 이름을 적어 주세요</label><div class="dt-w"><span>대신</span><input id="dtQ" placeholder="누구?" maxlength="24" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="dtHit" enterkeyhint="done"></div><div id="dtHit" role="listbox" aria-label="찾은 배우" hidden></div></form></section>`}
function dtHits(){const b=document.getElementById('dtHit'),q=document.getElementById('dtQ');if(!b||!q)return;const L=DT.hits,on=!!DT.q&&!!L;b.hidden=!on;q.setAttribute('aria-expanded',on);q.style.setProperty('--n',Math.max(4.6,[...DT.q].length+.5));if(!on){b.innerHTML='';return}
 b.innerHTML=L.length?L.map((x,i)=>`<button type="button" role="option" aria-selected="${i===DT.hi}" data-dt="hit" data-i="${i}"${i===DT.hi?' class="on"':''}><span class="dt-ph">${c2Ph(x.name)?dtImg(c2Ph(x.name),48,64,''):''}</span>${esc(dtNm(x.name))}</button>`).join(''):'<p>찾지 못했어요. 다른 이름으로 적어 보세요</p>'}
let dtQt=0,dtQn=0;
function dtType(v){DT.q=v.trim();DT.hi=0;clearTimeout(dtQt);const n=++dtQn;if(!DT.q){DT.hits=null;dtHits();return}dtHits();
 dtQt=setTimeout(async()=>{const q=DT.q,P=(await rpc('people_search',{q}).catch(()=>[])||[]).slice(0,5);if(n!==dtQn)return;DT.hits=P;dtHits();await loadNames(P.map(p=>p.name)).catch(()=>{});if(n===dtQn)dtHits()},260)}
async function dtHit(i){const x=(DT.hits||[])[i],r=curRole();if(!x||!r||HC.voted||DT.busy)return;DT.busy=true;
 try{const j=hcCands(r).findIndex(c=>c.name===x.name||+c.pid===+x.id);if(j>=0)dtPick(j);else{await ezAdd(r,+x.id,x.name);if(curRole()===r&&HC.sel>=0&&!HC.voted&&(hcCands(r)[HC.sel]||{}).name)dtPick(HC.sel,x)}}finally{DT.busy=false}}
/* 데스크탑은 한 번 누르면 바로 고름(고른 뒤 화면에 다시 고르기가 있음). 덱의 두 번째 탭과 같은 자리로 들어감 */
function dtPick(i){if(HC.voted||curRole()&&rolePicked(curRole()))return;HC.sel=i;HC.confirm=true;hcTap(i);dtPaint()}

/* ---------- 2. 고른 뒤 ---------- */
function dtSame(t,r){const k='q'+r.id;if(DT.th[k]===undefined){DT.th[k]=null;sb.from('v_thread').select('id,body,nickname,mine,cand_name').eq('role_id',r.id).is('parent_id',null).eq('hidden',false).order('up',{ascending:false}).order('created_at',{ascending:false}).limit(8).then(async q=>{const L=(q.data||[]).filter(x=>x.cand_name&&x.body);await loadNames([...new Set(L.map(x=>x.cand_name))]).catch(()=>{});DT.th[k]=L;dtPaint()},()=>{DT.th[k]=[];dtPaint()})}
 return DT.th[k]}
/* 세로로 긴 창(노트북 화면 나눠 보기): 옆 칸을 아래로 내려 얼굴 둘이 잘리지 않게 */
const dtTall=()=>DT.W<DT.H*1.05;
function dtAfter(){const {t,r,me,keep}=DT.a,ver=verLabel(t.cat)||'',ch=chS(r.ch),O=dtOrig(r),tl=dtTall(),A=DT.W-(tl?0:DT.W<1180?320:380),H=DT.H-DT.hh-(tl?330:0),u=hcImg(me),lk=opLocked(),mem=r.orig&&memOf(r.orig,r.orig_pid),L=(dtSame(t,r)||[]).filter(x=>!x.mine).slice(0,5),said=DT.said[r.id];
 const po=O.u?'':(ld4Big(t,r,false).u||''),nm=dtNm(me),left=opLocked()?Math.max(0,opLeft()):0;
 const pics=keep?`<div class="dt-one">${dtImg(O.u||u,A,H,nm)}</div><div class="dt-on"><p>원작 그대로, ${esc(ch)}</p><h2 style="${dtFs(nm)}">${esc(nm)}</h2>${dtCredit(O.c)}</div>`
  :`<div class="dt-b">${u?dtImg(u,A*.55,H,nm,0,1):`<i>${esc(nm[0])}</i>`}</div><div class="dt-ln"></div><div class="dt-a${O.u?'':' po'}">${O.u?dtImg(O.u,A*.56,H,`원작 ${ch}, ${dtNm(r.orig)}`):`<img class="nc-keep" src="${esc(po)}" alt="" draggable="false">`}</div>
  <div class="dt-on"><p>${mem?'배우가 남긴 배역':'원작'} ${esc(ch)}</p><h2 style="${dtFs(r.orig?dtNm(r.orig):t.title)}">${esc(r.orig?dtNm(r.orig):t.title)}</h2>${dtCredit(O.c)}</div><div class="dt-on r"><p>${esc(ver)} ${esc(ch)}</p><h2 style="${dtFs('대신 '+nm)}">대신 ${esc(nm)}</h2></div>`;
 return `<div class="dt-pr">${pics}</div><aside class="dt-s">${lk?`<h1>${left?`취향 분석까지 ${left}번`:'취향 분석이 준비됐어요'}</h1><button type="button" class="dt-b1" data-dt="go">${left?'다음 배역':'내 취향 분석 보기'}</button><button type="button" class="dt-b3" data-dt="undo">다시 고르기</button>`
  :`<h1>왜 이 배우예요?</h1>${said?`<p class="dt-said">${esc(said)}</p>`:`<form class="dt-sf"><input id="dtSay" maxlength="80" autocomplete="off" aria-label="고른 이유 한 줄" placeholder="한 줄이면 충분해요"><button type="submit" data-act="dt-say">남기기</button></form>`}
  <button type="button" class="dt-b1" data-dt="ask">친구에게 물어보기</button><button type="button" class="dt-b2" data-dt="go">다음 배역</button><button type="button" class="dt-b3" data-dt="undo">다시 고르기</button>`}
  <h2>다른 팬의 대답</h2>${L.length?`<ul>${L.map(x=>`<li><span class="dt-ph">${c2Ph(x.cand_name)?dtImg(c2Ph(x.cand_name),72,96,''):''}</span><div><b>${esc(dtNm(x.cand_name))}</b><p>${esc(x.body)}</p></div></li>`).join('')}</ul>`:`<p class="dt-e">${dtSame(t,r)?'아직 대답이 없어요':'불러오는 중이에요'}</p>`}</aside>`}
function dtGo(){const p=document.getElementById('dkPeek'),a=DT.a;DT.a=null;const b=p&&p.querySelector('[data-act="peek-x"]');if(b)b.click();else if(p){p.remove();nextRole()}else{const r=curRole();if(r&&a&&+r.id===+a.r.id)nextRole();else renderDeck()}dtPaint()}
async function dtUndo(){const {r}=DT.a;try{if(USER&&PROF){await rpc('undo_vote',{rid:r.id});track('vote_undo',{r:r.id});const u=document.getElementById('undoBar');if(u)u.classList.remove('on')}else setPend(pend().filter(p=>+p.rid!==+r.id))}catch(e){toast(errMsg(e));return}
 const p=document.getElementById('dkPeek');if(p)p.remove();for(const t of DECK)for(const x of t.roles||[])if(+x.id===+r.id)x.mine=null;DT.a=null;HC.key='';HC.sel=-1;HC.voted=HC.confirm=false;renderDeck();dtPaint()}
async function dtSay(){const a=DT.a,i=document.getElementById('dtSay'),v=i&&i.value.trim();if(!a)return;if(!v){i&&i.focus();return}if(needLogin())return;if(DT.busy)return;DT.busy=true;
 try{await rpc('post_talk',{tid:a.t.id,ck:null,rid:a.r.id,cid:a.cid>0?a.cid:null,parent:null,txt:v});DT.said[a.r.id]=v;try{track('why_pick',{t:a.t.id,r:a.r.id,m:{from:'desk'}})}catch(e){}toast('이야기에 남겼어요')}catch(e){toast(errMsg(e))}DT.busy=false;dtPaint()}
/* 친구에게: 질문 한 줄과 그 배역이 바로 열리는 주소를 복사 */
async function dtAskFriend(t,r){const base=location.origin+location.pathname.replace(/index\.html$/,''),url=shRefUrl(base+'#'+t.id,'ask',r?{rid:r.id}:null),ver=verLabel(t.cat)||'',ch=r&&chS(r.ch);
 const s=`${t.title}${ver?' '+ver:''}, ${r?`${jj(ch,'은','는')} 누가 어울릴까?`:'너라면 누구를 캐스팅할래?'}\n${url}`;let ok=true;try{await navigator.clipboard.writeText(s)}catch(e){ok=false}
 try{track('share_done',{t:t.id,r:r?r.id:null,m:{s:'ask',via:'copy'}})}catch(e){}if(ok)toast('질문을 복사했어요. 카카오톡이나 DM 대화창에 붙여 넣어 보세요');else dSheet('친구에게 물어보기',`<p class="dt-url">${esc(s).replace('\n','<br>')}</p>`)}

/* ---------- 3. 작품 ---------- */
function dtWkData(){if(curView()==='deck'){const t=curTopic();return {t,deck:true,open:true,R:t.roles.filter(r=>!r._re).map(r=>({r,me:crMine(r)}))}}
 const t=topic(),d=D&&D.tid===t.id?D:null,P=pend(),R=(d?d.roles:t.roles||[]).filter(r=>!isOpt(r));
 return {t,open:isOpen(t),R:R.map(r=>{const v=d&&d.myVote[r.id],p=P.find(x=>+x.rid===+r.id),id=v?v.candidate_id:p&&p.cid,c=id&&d&&(d.cands[r.id]||[]).find(x=>+x.candidate_id===+id||+x.id===+id);return {r,cast:isSync(r),me:c?{name:c.name}:p&&p.nm?{name:p.nm}:id<0?{name:r.orig,keep:1}:null}})}}
const dtPo=t=>{const T=(TOPICS||[]).find(x=>x.id===t.id)||t;return String(hubPoster(T)||t.vposter||t.poster||c2GenPoster(T)).replace(/\/t\/p\/w\d+\//,'/t/p/w780/')};
function dtWork(){const X=dtWkData(),t=X.t,ver=verLabel(t.cat)||'',n=X.R.length,W=Math.max(200,(DT.W-Math.max(340,DT.W*.28))/Math.min(n,Math.max(2,Math.floor(DT.W*.72/230)))),H=(DT.H-DT.hh)/2,ld=X.R.flatMap(x=>[x.r.orig,x.cast?x.r.actor:x.me&&x.me.name]).filter(y=>y&&!c2Ph(y)),lk=ld.join();
 if(lk&&!DT.th[lk]){DT.th[lk]=1;loadNames(ld).then(()=>dtPaint()).catch(()=>{})}
 const left=X.open?X.R.filter(x=>!x.me&&!x.cast).length:0,done=X.open&&n&&!left;
 const col=X.R.map(x=>{const r=x.r,O=dtOrig(r),nm=x.me&&dtNm(x.me.name),un=x.cast?r.actor:x.me&&x.me.name,u=un&&c2Ph(un),po=O.u?'':dtPo(t),rp=/^data:/.test(po)?'':po,go=X.open&&!x.cast;
  return `<li><button type="button" class="dt-t${u?' me':''}${!go&&!u&&!x.cast?' off':''}" data-dt="${go?'role':'orig'}" data-r="${r.id}" data-n="${esc(r.orig||'')}" data-p="${+r.orig_pid||''}" aria-label="${esc(chS(r.ch))}, 원작 ${esc(r.orig?dtNm(r.orig):t.title)}, ${nm?'내가 고른 배우 '+esc(nm):go?'대신 누구?':'투표가 끝났어요'}">
   <span class="dt-lo">${u?dtImg(u,W,H,'',.4):''}</span><span class="dt-li"></span><span class="dt-up">${O.u?dtImg(O.u,W,H+48,'',.4):rp?`<img class="nc-keep" src="${esc(rp)}" alt="">`:''}</span>
   <span class="dt-x">${r.orig?`<small>${esc(chS(r.ch))}</small>`:''}<b style="${dtFs(r.orig?dtNm(r.orig):chS(r.ch))}">${esc(r.orig?dtNm(r.orig):chS(r.ch))}</b></span><span class="dt-y"><b style="${dtFs(nm||(x.cast||!X.open?'투표 끝':'누구?'))}">${x.cast?(r.actor?'캐스팅<br>'+esc(dtNm(r.actor)):'캐스팅<br>확정'):nm?(x.me.keep||nm===dtNm(r.orig||'')?'원작<br>그대로':'대신<br>'+esc(nm)):go?'대신<br>누구?':'투표가<br>끝났어요'}</b></span></button></li>`}).join('');
 const say=done?'내 캐스팅이 완성됐어요.':X.open?'주황 자리가 아직 빈 배역이에요. 하나씩 채우면 내 캐스팅이 완성돼요.':'투표가 끝난 작품이에요. 이야기는 계속 볼 수 있어요.',next=X.open&&X.R.find(x=>!x.me&&!x.cast);
 return `<section class="dt-wl">${/^data:/.test(dtPo(t))?'':`<img class="nc-keep" src="${esc(dtPo(t))}" alt="${esc(t.title)} 포스터" draggable="false">`}<div class="dt-wt"><h1 style="${dtFs(t.title)}">${esc(t.title)}</h1><p class="v">${ver==='리메이크판'?'지금 다시 만든다면':ver&&/판$/.test(ver)?`${esc(ver.replace('실사판','실사').replace(/판$/,''))}${ver==='실사판'?'로 만든다면':'에서 다시 만든다면'}`:esc(ver)}</p><p>${say}</p>
  ${CS_ON?(done?'':next?`<button type="button" class="dt-b1" data-dt="role" data-r="${next.r.id}">빈 배역 채우기</button>`:'')+(X.open?csWorkBtns(X,done):''):done&&X.deck?'<button type="button" class="dt-b2" data-dt="wnext">다음 작품 고르기</button>':next?`<button type="button" class="dt-b1" data-dt="role" data-r="${next.r.id}">빈 배역 채우기</button>`:''}${!CS_ON&&X.open?'<button type="button" class="dt-b2" data-dt="wask">이 배역들로 친구에게 물어보기</button>':''}
  <nav class="dt-lk" aria-label="이 작품 더 보기">${CS_ON&&done&&X.deck?'<button type="button" data-dt="wnext">다음 작품 고르기</button>':''}${X.deck?'<button type="button" data-dt="wtp">작품 페이지</button>':[['talk','이야기'],['info','작품 정보']].map(([k,l])=>`<button type="button" data-dt="tab" data-k="${k}">${l}</button>`).join('')}</nav></div></section><ul class="dt-wr" tabindex="0" aria-label="배역">${col}</ul>`}

/* ---------- 4. 내 최애 ---------- */
function dtFav(on){if(DT.fav===on){if(on)dtPaint();return}DT.fav=on;if(on){rtHide();if(!F5.cur){const L=f5List();F5.home=F5.cur=L[0]||null}F5.back=null;try{track('root_view',{m:{k:'fav',why:'desk'}})}catch(e){}if(F5.cur)dtFavGo(F5.cur)}dtPaint()}
function dtFavGo(x){F5.home=F5.cur=x;F5.back=null;DT.at='';F5.nm[f5Id(x)]=x;dtPaint();f5Load(x).then(()=>dtPaint())}
function dtRow(k,h,p,b,id){return `<li${id?` data-s="${id}"${DT.at===id?' class="at"':''}`:''}><h2>${k}</h2><div><div class="h">${h}</div>${p?`<div class="p">${p}</div>`:''}</div>${b?`<span class="bt">${b}</span>`:''}</li>`}
const dtB=(a,t,m)=>`<button type="button" class="${m?'dt-b1':'dt-b4'}" data-dt="${a}">${esc(t)}</button>`;
/* 휴대폰 다섯 화면과 같은 일을 하는 버튼(live_fav5.js f5Click). c가 있으면 글 속 링크: 작품, 배역, 배우로 옆으로 넓혀 가는 길 */
const dtF=(a,t,o,c)=>`<button type="button" class="${c||'dt-b4'}" data-dt="f5" data-f5="${a}"${Object.entries(o||{}).filter(e=>e[1]!=null&&e[1]!=='').map(([k,v])=>` data-${k}="${esc(String(v))}"`).join('')}>${esc(t)}</button>`;
const dtTo=(k,ref,l,t,s,rp)=>ref?dtF('side',t+' ›',{k,ref,l,to:s,rp},'dt-ls'):esc(t);
/* 배역 옆 배우 이름은 그 배우로 가는 링크 */
const dtPairs=(L,s)=>L.map(m=>`${esc(f5Ch(m))} ${dtTo('a',m.pid,m.name,f5Nm(m.name),s)}`).join(' ');
/* 깊이: 배역 하나를 고르고, 무엇이 좋았는지 답하면 이어질 작품이나 배우 */
function dtDeep(x,d,s){const R=(d.roles||[]).slice(0,6);if(!R.length)return '';const w=x.k==='w',r=(d.roles||[])[s.f]||R[0],ch=f5Ch(r),onm=f5Nm(r.o),v=s.v[r.key+r.rp],L=v&&v.l||[],y=L[0],re=dtF('relike','다르게 답하기',null,'dt-ls');
 const tabs=`<nav class="dt-rl" aria-label="배역 고르기">${R.map((z,i)=>dtF('role',f5Ch(z),{i},z===r?'on':'of')).join('')}</nav>`,lead=w?dtTo('a',r.op,r.o,onm,'deep'):dtTo('w',r.key,r.t,`《${r.t}》`,'deep',r.rp),row=(h,p,b)=>dtRow('깊이',h,tabs+(p?`<p>${p}</p>`:''),b,'deep');
 if(!v||v.wait)return row(`${esc(ch)}의 무엇이 가장 좋았어요?`,lead,dtF('like','인물',{v:'ch'})+dtF('like','연기',{v:'act'})+dtF('like','호흡',{v:'duo'}));
 if(v.v==='act'){const a={k:'a',ref:String(r.op||''),label:r.o};return row(`그럼 ${esc(jj(onm,'을','를'))} 더 볼까요?`,L.slice(0,2).map(z=>dtTo('w',z.key,z.t,`《${z.t}》 ${f5Ch(z)}`,'deep',z.rp)).join('')+re,!w?dtF('page','출연작 모두 보기'):r.op?dtF('side',`${onm} 보러 가기`,{k:'a',ref:a.ref,l:a.label,to:'deep'}):'')}
 if(v.v==='ch')return y?row(`${esc(jj(ch,'이','가'))} 좋다면 ${esc(f5Ch(y))}도 만나 봐요`,`《${esc(y.t)}》, ${esc(f5Nm(y.o))} ${re}`,dtF('side',`${f5Ch(y)} 만나기`,{k:'w',ref:y.key,l:y.t,rp:y.rp,to:'deep'})):row(`${esc(ch)}, 기억해 둘게요`,re,'');
 const o=v.o||{};return y?row(`${esc(f5Nm(o.o))}, ${esc(jj(onm,'이','가'))} 또 만난 작품이 있어요`,`${dtTo('w',y.key,y.t,`《${y.t}》`,'deep')}${re}`,dtF('work','작품 보기',{key:y.key})):row(`${esc(jj(f5Ch(o),'과','와'))} ${esc(ch)}, 새로 짝지어 봐요`,re,dtF(w?'pair':'side','새 짝 찾기',w?{rp:o.rp}:{k:'w',ref:r.key,l:r.t,rp:o.rp,to:'if'}))}
function dtFavHTML(){const x=F5.cur,L=f5List(),bk=F5.back&&x&&f5Id(F5.back)!==f5Id(x)?F5.back:null,tabs=bk?`<nav class="dt-fl" aria-label="온 길">${dtF('back','‹ '+f5Nm(bk.label),null,'on')}${f5Has({...x,key:x.ref})?'':dtF('addcur','내 최애로 담기',null,'ad')}</nav>`:`<nav class="dt-fl" aria-label="내 최애 목록">${L.map((y,i)=>`<button type="button" data-dt="fsel" data-i="${i}"${x&&f5Id(x)===f5Id(y)?' class="on" aria-current="true"':''}>${esc(f5Nm(y.label))}</button>`).join('')}<button type="button" data-dt="fadd">최애 더하기</button></nav>`;
 if(!x)return `<div class="dt-f0"><h1>누구를, 어떤 작품을<br>가장 좋아하세요?</h1><p>하나만 알려 주시면 그 최애로 이 화면을 채워요.</p><button type="button" class="dt-b2" data-dt="fadd">내 최애 고르기</button></div>`;
 const s=f5S(x),d=s.d,a=x.k==='a',nm=f5Nm(x.label),u=d?(a?f5Face(x,d,0):f5Po(d.po)):a?c2Ph(x.label):'';let R='';
 if(!d)R=dtRow('지금',s.err?'아직 준비하지 못했어요':'불러오는 중이에요',s.err?'다른 최애를 먼저 볼까요?':'',s.err?dtB('fadd','다른 최애 찾기'):'');
 else{const n=s.nw&&s.nw[s.n%s.nw.length],M=d.mine||[],T=d.today||[];
  R+=n?dtRow('지금',esc(n.title),esc([n.source||'',n.pub?tk2Ago(n.pub):''].filter(Boolean).join(', ')),dtB('fnews','소식 보기')+(s.nw.length>1?dtF('newsnx','다른 소식'):''),'now'):dtRow('지금','새 소식을 기다리고 있어요','소식이 오면 여기에 가장 먼저 띄워 드려요. 그동안 배역을 하나 상상해 볼까요?',d.died?'':dtB('f6if','상상하러 가기'),'now');
  if(!d.died){let r=T[s.r];if(r&&!Object.keys(r).length)r=null;const C=r&&r.cands||[],c=a?null:r&&(s.pick&&s.pick.rp===r.rp?s.pick:C[(s.c[r.rp]||0)%Math.max(1,C.length)]),redo=s.last?dtF('redo','방금 답 바꾸기',null,'dt-ls'):'';
   R+=r&&(a||c)?dtRow('상상',`${esc(jj(f5Nm(a?d.label:c.name),'이','가'))} ${esc(f5Ch(r))}${jj(f5Ch(r),'이라면','라면').slice(f5Ch(r).length)}?`,(a?dtTo('w',r.key,r.t,`《${r.t}》`,'if',r.rp)+' ':'')+(r.op?dtTo('a',r.op,r.o,`원작은 ${f5Nm(r.o)}`,'if'):`원작은 ${esc(f5Nm(r.o))}`)+(a?'':dtF('find','직접 찾기',null,'dt-ls'))+redo,dtB('fyes','어울려요',1)+dtB(a?'fno':'fnope',a?'글쎄요':'다른 배우'),'if'):dtRow('상상',T.length?'오늘 배역은 모두 골랐어요':'맡길 배역을 찾는 중이에요',(T.length?(a?'내일 새 배역이 여기로 와요. 지금 더 고르고 싶으면 캐스팅에서 이어 가 보세요. ':'배역마다 언제든 다시 고를 수 있어요. '):'어울릴 배역을 찾으면 여기에 올려 드려요. 그동안 캐스팅에서 배역을 골라 보세요. ')+redo,(!a&&M.length?dtF('more','다시 고르기'):'')+dtB('f6go','캐스팅하러 가기'),'if');
   const O=d.others||[],o=O[s.o%Math.max(1,O.length)],nx=O.length>1?dtF('onx','다른 팬 보기'):'';
   const V=s.f6v||[],w=V.length&&V[s.f6i%V.length],wc=w&&f6Cmp(w);
   R+=w?dtRow('함께',wc.h,wc.p,(V.length>1?dtB('f6nx','다른 배역 비교'):'')+((s.f6o||[]).length?dtB('f6go','다른 배역 고르기'):''),'with'):!M.length&&!s.ans?dtRow('함께','다른 팬은 어떻게 골랐을까요?',f6Ask(x,d),dtB('f6go','캐스팅하러 가기',1),'with'):!o?dtRow('함께',`${esc(jj(nm,'을','를'))} 가장 먼저 상상한 팬이에요`,`아직 비교할 다른 팬이 없어요. ${f6Ask(x,d)}`,dtB('f6go','캐스팅하러 가기',1),'with'):a?dtRow('함께',`다른 팬은 ${esc(jj(f5Ch(o),'을','를'))} 맡겼어요`,dtTo('w',o.key,o.t,`《${o.t}》`,'with',o.rp),dtF('me2','나도 맡기기')+nx,'with'):dtRow('함께',`다른 팬이 만든 ${esc(d.label)}`,dtPairs(o.slice(0,4),'with'),nx,'with')}
  R+=dtDeep(x,d,s);
  if(!d.died||M.length)R+=dtRow('간직',M.length?(a?`맡긴 배역 ${M.length}개`:`내가 고른 배역 ${M.length}개`):'첫 배역을 고르면 여기에 모여요',M.length?(a?esc(M.slice(0,4).map(m=>`${m.t}의 ${f5Ch(m)}`).join(', ')):dtPairs(M.slice(0,4),'if')):`상상 칸에서 ${a?`${esc(nm)}에게 어울리는 배역`:'배역마다 어울리는 배우'}${a?'을':'를'} 골라 보세요. 고른 것이 여기에 차곡차곡 모여요.`,(M.length||d.died?'':dtB('f6if','배역 고르러 가기',1))+(a?dtB('fpage','배우 페이지'):dtB('fwork','작품 정보')),'keep');
  if(f5NearOk(x,d)){const q=d.near;R+=dtRow('가끔',`${esc(jj(nm,'을','를'))} 좋아하면 ${esc(a?f5Nm(q.name):q.t)}도 잠깐`,a?'맡아 온 배역의 결이 비슷해요':'같은 결의 작품이에요',dtF('side','만나 볼래요',{k:x.k,ref:a?q.id:q.key,l:a?q.name:q.t,to:'if'})+dtF('later','다음에요'),'near')}}
 return `<section class="dt-fp"><i class="dt-fo"></i><div class="dt-fi${a?'':' po'}">${u?dtImg(u,DT.W*.5,DT.H-DT.hh,x.label):''}</div>${tabs}<div class="dt-on"><p>${bk?(a?'이어진 배우':'이어진 작품'):'내 최애'}</p><h1 style="${dtFs(nm)}">${esc(nm)}</h1></div></section><ul class="dt-fr">${R}</ul>`}
async function dtFavAct(a,b){const x=F5.cur,s=x&&f5S(x),d=s&&s.d;
 if(a==='f5'){const k=b.dataset.f5;DT.at=k==='side'?b.dataset.to||'':'';await f5Click(b);dtPaint();if(k==='side'||k==='pair'){DT.at=b.dataset.to||'if';dtPaint();const e=dtEl().querySelector('.dt-fr .at');if(e)e.scrollIntoView({block:'nearest'})}return}
 if(a==='fsel'){const y=f5List()[+b.dataset.i];if(y)dtFavGo(y);return}if(a==='fadd'){DT.add=1;f5Find(null);return}if(!d)return;
 if(a==='f6go'){f6Go(x,b.dataset.w);return}if(a==='f6nx'){s.f6i++;dtPaint();return}if(a==='f6if'){f6Tab(x,'if');return}
 if(a==='fnews'){nwSheet(s.nw[s.n%s.nw.length]);return}
 if(a==='fyes'||a==='fno'){await f5Answer(a==='fyes');dtPaint();return}
 if(a==='fnope'){const r=d.today[s.r],C=r.cands||[];s.pick=null;s.c[r.rp]=(s.c[r.rp]||0)+1;await loadNames(C.map(c=>c.name)).catch(()=>{});dtPaint();return}
 if(a==='fonx'){s.o++;dtPaint();return}
 if(a==='fpage'){DT.fav=false;rtOpenHash('a/'+d.label+'~'+d.ref);return}
 if(a==='fwork'){if(!/^(tv|movie):/.test(x.ref)){DT.fav=false;rtOpenHash(x.ref);return}const [m,i]=String(x.ref).split(':');openWork(m,+i)}}

/* ---------- 그리기 ---------- */
function dtPaint(){if(!DT.on)return;const el=dtEl();if(!el)return;
 /* 방금 고른 배역을 기억해 두고, 다음을 누를 때까지 고른 뒤 화면을 지킴 */
 if(curView()!=='deck')DT.a=null;else if(!DT.a&&!RT.k){const t=curTopic(),r=curRole();if(t&&r&&!r._re&&rolePicked(r)){const c=crMine(r);if(c)DT.a={t,r,me:c.name||r.orig,cid:+c.id||0,keep:!!c.keep||c.name===r.orig}}}
 const v=dtView(),full=v!=='off'&&v!=='col';DT.v=v;document.documentElement.classList.toggle('dt-full',full);el.hidden=v==='off';el.classList.toggle('full',full);
 el.style.zoom=Math.abs(DT.k-1)>.001?1/DT.k:'';el.classList.toggle('sm',DT.W<1180);el.classList.toggle('tall',dtTall());DT.hh=v!=='off'&&dtHasSub()?108:64;el.style.setProperty('--hh',DT.hh+'px');dt2Wide(v);if(v==='off')return;dtHead();
 const m=document.getElementById('dtM');m.hidden=!full;if(!full){if(DT.sig){DT.sig='';m.innerHTML=''}return}
 let h='';try{h=v==='ask'?dtAsk(curTopic(),curRole()):v==='after'?dtAfter():v==='work'?dtWork():v==='fav'?dtFavHTML():S8V[v]&&S8V[v].h?S8V[v].h():'<p class="dt-ld" role="status">다음 배역을 준비하고 있어요</p>'}catch(e){console.warn('desk',e);DT.err=String(e);document.documentElement.classList.remove('dt-full');el.classList.remove('full');m.hidden=true;return}
 if(DT.sig===h)return;const key=v+'|'+(v==='ask'?curRole().id:v==='after'?DT.a.r.id:v==='work'?dtWkData().t.id:v==='fav'?f5Id(F5.cur):S8V[v]&&S8V[v].key?S8V[v].key():''),same=m.dataset.k===key,f=document.activeElement,fi=same&&f&&m.contains(f)&&f.id,sq=same&&document.getElementById('dtSay')?document.getElementById('dtSay').value:'',sc=m.querySelector('.dt-wr,.dt-s,.dt-fr'),sx=same&&sc?[sc.scrollLeft,sc.scrollTop]:null,fd=same&&f&&m.contains(f)&&f.dataset.dt?`[data-dt="${f.dataset.dt}"]${f.dataset.i?`[data-i="${f.dataset.i}"]`:''}`:'';
 if(!same){DT.q='';DT.hits=null;dtQn++}DT.sig=h;m.className='dt-m v-'+v+(same?'':' in');m.dataset.k=key;m.innerHTML=h;
 const q=document.getElementById('dtQ');if(q&&DT.q){q.value=DT.q;dtHits()}const y=document.getElementById('dtSay');if(y&&sq)y.value=sq;const s2=m.querySelector('.dt-wr,.dt-s,.dt-fr');if(sx&&s2){s2.scrollLeft=sx[0];s2.scrollTop=sx[1]}
 const g=fi?document.getElementById(fi):fd?m.querySelector(fd):null;if(g){g.focus({preventScroll:true});if(g.setSelectionRange&&g.value)g.setSelectionRange(g.value.length,g.value.length)}}
function dtFit(){const on=dtSize();if(on!==DT.on){DT.on=on;document.documentElement.classList.toggle('dt',on);let el=dtEl();if(on&&!el){document.body.insertAdjacentHTML('beforeend','<div id="dt" class="no-xl" hidden><header class="dt-hd"><div class="dt-l"></div><form class="dt-sr" role="search"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input type="search" id="dtS" placeholder="작품, 배역, 배우" aria-label="작품, 배역, 배우 찾기" autocomplete="off"></form></header><main id="dtM" hidden></main></div>');dtBind();
   /* 굵은 글자(900)는 데스크탑에서만 받음 */const f=document.createElement('link');f.rel='stylesheet';f.href='https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@900&display=swap';document.head.appendChild(f)}
  if(!on){document.documentElement.classList.remove('dt-full');typeof dt2Off==='function'&&dt2Off();if(el)el.hidden=true;DT.fav=false;DT.a=null;DT.sig=''}}
 if(on)dtPaint()}
/* 위쪽 찾기: 앱 전체 검색 화면으로 넘기고 적은 말을 그대로 넣음 */
function dtSearch(q){dtFav(false);DT.a=null;fndGo();if(!q)return;let n=0;(function w(){const i=document.getElementById('arcQ');if(i&&i.offsetParent!==null){i.value=q;i.dispatchEvent(new Event('input',{bubbles:true}));return}if(++n<30)setTimeout(w,100)})()}
function dtBind(){const el=dtEl();
 el.addEventListener('click',e=>{const m=e.target.closest('[data-dt-m]');if(m){e.preventDefault();dtMenu(m.dataset.dtM);return}
  if(e.target.closest('[data-act="dt-say"]')){e.preventDefault();dtSay();return}
  const b=e.target.closest('[data-dt]');if(!b)return;e.preventDefault();const a=b.dataset.dt,t=curTopic(),r=curRole();
  if(a==='pick'||a==='keep')dtPick(+b.dataset.i);else if(a==='more')ld4More().then(()=>dtPaint());
  else if(a==='skip'){track('skip',{t:t&&t.id,r:r&&r.id});nextRole()}else if(a==='next'){track('topic_skip',{t:t&&t.id});if(t&&!t.done)markPass(t.id);nextTopic()}
  else if(a==='work')rtOpenHash(t.id);else if(a==='hit')dtHit(+b.dataset.i);
  else if(a==='go')dtGo();else if(a==='undo')dtUndo();else if(a==='ask')dtAskFriend(DT.a.t,DT.a.r);
  else if(a==='role'){const id=+b.dataset.r,w=dtWkData();if(w.deck){DR=w.t.roles.findIndex(x=>+x.id===id);HC.key='';renderDeck()}else goDeck(w.t.id,id,null,'desk')}
  else if(a==='orig'){if(b.dataset.n)rtOpenHash('a/'+b.dataset.n+(b.dataset.p?'~'+b.dataset.p:''))}
  else if(a==='wnext')nextTopic();else if(a==='wask'){const w=dtWkData();if(CS_ON)csAsk(w.t,w.R[0]&&w.R[0].r);else dtAskFriend(w.t,null)}else if(a==='csup'){if(csOpenNow())csClose();else csOpen(csFromWork(dtWkData()))}else if(a==='wtp')rtOpenHash(t.id);
  else if(a==='tab'){setTTab(b.dataset.k);RT.tp.panel=true;rtTpPaint();scrollTo(0,0)}
  else if(a[0]==='f')dtFavAct(a,b);
  dtPaint()});
 el.addEventListener('input',e=>{if(e.target.id==='dtQ'){if(!e.isComposing||e.target.value)dtType(e.target.value)}});
 el.addEventListener('keydown',e=>{if(e.target.id!=='dtQ'||e.isComposing)return;const L=DT.hits||[];if((e.key==='ArrowDown'||e.key==='ArrowUp')&&L.length){e.preventDefault();DT.hi=(DT.hi+(e.key==='ArrowDown'?1:-1)+L.length)%L.length;dtHits()}else if(e.key==='Escape'){e.target.value='';dtType('')}});
 el.addEventListener('submit',e=>{e.preventDefault();if(e.target.classList.contains('dt-sr')){const i=document.getElementById('dtS'),q=i.value.trim();i.value='';i.blur();dtSearch(q)}else if(e.target.classList.contains('dt-f')){if(DT.hits&&DT.hits.length)dtHit(DT.hi);else if(DT.q&&!DT.hits)toast('이름을 찾고 있어요. 잠깐만요')}else if(e.target.classList.contains('dt-sf')&&!e.submitter)dtSay()})}
if(DT_ON&&!dtOff&&!dtTouch){
 /* 데스크탑에는 캐스팅 첫 화면(카드 네 장) 대신 바로 배역 질문. 나머지 놀이는 위쪽 메뉴에 */
 {const f=rtShow;rtShow=function(k){if(DT.on&&k==='cast'&&!rtLocked()){rtHide();if(curView()!=='deck'&&!/^(cast)?$/.test(location.hash.slice(1)))return false;dtPaint();return true}if(DT.on)DT.fav=false;return f.apply(this,arguments)}}
 {const f=f5Show;f5Show=function(){if(DT.on&&!rtLocked()){dtFav(true);return true}return f.apply(this,arguments)}}
 for(const n of ['renderDeck','hcUpdate']){const f=eval(n),g=function(){const r=f.apply(this,arguments);if(DT.on)dtTry(dtPaint);return r};if(n==='renderDeck')renderDeck=g;else hcUpdate=g}
 /* 내 최애는 휴대폰의 다섯 화면과 같은 상태(F5)를 쓰므로, 그쪽이 다시 그릴 때 이 화면도 다시 그림 */
 {const f=f5Paint;f5Paint=function(){if(DT.on&&DT.fav){dtTry(dtPaint);return}return f.apply(this,arguments)}}
 /* 내 최애 더하기: ?fav=0으로 끈 기기에서는 여기서 받음 */
 if(!F5.on){let tm=0;document.addEventListener('input',e=>{if(e.target.id!=='f5Q')return;clearTimeout(tm);const v=e.target.value.trim();tm=setTimeout(()=>f5Run(v),350)});
  addEventListener('click',e=>{const p=DT.on&&e.target.closest&&e.target.closest('#dSheet [data-f5p]');if(!p)return;e.preventDefault();e.stopImmediatePropagation();dSheetClose();const y={k:p.dataset.f5p,ref:p.dataset.ref,label:p.dataset.l};f5Add(y);dtFavGo(y)},true)}
 addEventListener('hashchange',()=>{if(DT.on){DT.fav=false;dtTry(dtPaint);setTimeout(dtPaint,0)}});
 addEventListener('resize',()=>setTimeout(dtFit,0));
 setInterval(()=>{if(document.hidden)return;if(!DT.on){return}
  /* 데스크탑의 고른 뒤 화면은 저절로 넘어가지 않음(한 줄을 적는 동안 바뀌지 않게) */const p=document.querySelector('#dkPeek .fst-tm');if(p&&DT.a){const i=document.querySelector('#dkPeek .peek-in');if(i)i.dispatchEvent(new Event('pointerdown',{bubbles:true}))}
  dtPaint()},300);
 dtFit();window.__dt=()=>({v:DT.v,W:DT.W,H:DT.H,k:DT.k,err:DT.err,a:DT.a&&DT.a.me,tid:dtTry(()=>curTopic().id),rid:dtTry(()=>curRole().id)})}
