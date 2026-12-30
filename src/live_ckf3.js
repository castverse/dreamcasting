/* @load 20261223-0010 촉 A안(12/22 David, 시안 29): 사진을 한 번 누르면 예측 끝. 규칙은 docs/rules/2026-12-22-chok-one-tap.md
   - 한 화면(머리, 질문, 사진 두 장, 포인트 줄). 고르면 넓어지며 PICK!, 1.5초 뒤 다음 촉. 분홍 상세 화면은 열지 않음
   - 되돌리기 6초: 서버에는 6초 뒤에 검(C3.q). 그 전에 되돌리면 보내지 않음. 다음 촉을 고르거나 내 촉을 열거나 앱을 벗어나면 바로 보냄
   - 배우 사진 자리는 VS 한판과 같은 vfBox(얼굴이 사선과 이름에 가리지 않게), 작품은 포스터 액자, 예/아니오는 두 결과를 장면으로(c3Scn)
   되돌리기 CK3_ON=false(그러면 live_ckf2.js의 예전 카드와 상세 화면) */
const CK3_ON=true,CK3_AUTO=1500,CK3_UNDO=6000;
const C3={id:0,key:'',sel:null,st:0,fr:false,sway:0,q:[],undo:null,free:null,tk:null,tab:'live',busy:false,t:{}};
const c3Red=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
/* 아직 서버에 보내지 않은 예측까지 뺀 내 포인트. 계정이 없으면 null */
function c3Pts(){return PROF?Math.max(0,(+PROF.points||0)-C3.q.reduce((s,x)=>s+(x.fr?0:x.st),0)):null}
function c3Free(){const p=c3Pts();if(!C3.free||!C3.free.on||(p!=null&&p>=10))return 0;return Math.max(0,(+C3.free.left||0)-C3.q.filter(x=>x.fr).length)}
function c3Stake(){const p=c3Pts();if(p==null)return CK.stake;if(p<10)return 10;return Math.min(CK.stake,p>=50?50:p>=30?30:10)}
function c3Left(t){const ms=new Date(t)-Date.now(),h=Math.floor(ms/36e5);return ms<=0?'마감':h>=24?`마감 ${Math.floor(h/24)}일 전`:h>=1?`마감 ${h}시간 전`:`마감 ${Math.max(1,Math.ceil(ms/6e4))}분 전`}
function c3Nm(m,k){const n=String(ckLab(m,k)||'').trim(),h=/^[\u3040-\u30ff\u4e00-\u9fff].*\(([가-힣 ]+)\)$/.exec(n);return h?h[1].trim():n.replace(/\s*\([^)]*\)\s*$/,'').trim()}/* 한자나 가나 이름은 읽을 수 있게 한글 읽기로 */
function c3Q(m){return m.kind==='role'?`《${m.title}》 ${chS(m.ch||'')} 역, 누가 더 많은 표를 받을까?`:m.kind==='vs'?`《${m.title}》 ${chS(m.ch||'')} 역, VS 한판에서 누가 더 뽑힐까?`:ckQ(m)}
function c3Rule(t){t=String(t||'').trim().replace(/\.$/,'');return /정산$/.test(t)?t+'해요.':/값$/.test(t)?t+'이에요.':t+'.'}
function c3Cur(){const s=ckSorted();if(!s.length)return null;CK.i=Math.max(0,Math.min(CK.i,s.length-1));return s[CK.i]}
/* 12/23 David: 선택지마다 사진. 작품 촉은 포스터, 배우 촉은 배우 사진, 예/아니오 촉은 그 질문의 작품 포스터나 배우 사진을 두 칸에.
   서버가 준 그림이 없으면 제목이 정확히 같은 작품만 TMDB에서 찾고(극장 촉은 같은 제목 중 가장 최근 영화), 없으면 글자 표지 */
const C3P=(()=>{try{const o=JSON.parse(localStorage.getItem('dc_c3po')||'{}');for(const k in o)if(Date.now()-(o[k].t||0)>6048e5)delete o[k];return o}catch(e){return {}}})(),C3PQ={};
function c3Gen(t){return typeof c2GenPoster==='function'?c2GenPoster({id:'ck:'+t,title:String(t).slice(0,30)}):''}
/* 돌려주는 값: 주소, 못 찾으면 글자 표지, 찾는 중이면 null */
function c3Po(t,kind){t=String(t||'').trim();if(!t)return '';const key=(kind==='box'?'box:':'')+t;if(C3P[key])return C3P[key].u||c3Gen(t);if(C3PQ[key]==='x')return c3Gen(t);if(C3PQ[key])return null;C3PQ[key]=1;
 const n=x=>String(x||'').normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
 fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q:t})}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(L=>{
  let H=(L||[]).filter(x=>x.poster&&(n(x.title)===n(t)||n(x.orig)===n(t)));if(kind==='box')H=H.filter(x=>x.m==='movie').sort((a,b)=>(+b.year||0)-(+a.year||0));
  C3P[key]={u:H[0]?ckSz(H[0].poster,'w500'):'',t:Date.now()};try{localStorage.setItem('dc_c3po',JSON.stringify(C3P))}catch(e){}}).catch(()=>{C3PQ[key]='x'}).then(()=>{clearTimeout(C3PQ._t);C3PQ._t=setTimeout(()=>{const b=document.getElementById('duel');if(b&&VSMODE==='pm'&&b.querySelector('.ck3,.ck3p'))ckPaint(b)},120)});return null}
/* 예/아니오 촉이 다루는 배우. 열린 촉은 now, 내 촉은 ref.now */
function c3Who(m){return ckPerson(m.now===undefined&&m.ref?{...m,now:m.ref.now}:m)}
function c3YnImg(m,ia){if(ia)return ckSz(ia,'w500');const p=c3Who(m);if(p)return ckPhoto(p)||'';const w=/《([^》]+)》/.exec(m.q||'');if(w)return c3Po(w[1],m.kind);const b=/『([^』]+)』/.exec(m.q||'');return b?c3Gen(b[1]):''}
function c3Img(m,k){const t=ckType(m);return t==='duel'?ckPhoto(m[k].name):t==='work'?(m[k].img?ckSz(m[k].img,'w500'):c3Po(m[k].name,m.kind)):c3YnImg(m,m.a&&m.a.img)}
function c3Type(m){const t=ckType(m);if(t==='duel')return c3Img(m,'a')||c3Img(m,'b')?'duel':'yn';if(t==='work')return 'work';const u=c3Img(m,'a');return u===''?'yn':'scn'}
/* 예/아니오 촉(12/23 David, 시안 47 C안): 같은 그림 두 장을 겨루게 하지 않고 두 결과를 장면으로. 위는 걸려 있는 포스터, 아래는 액자에서 떨어진 포스터.
   배우 질문은 사람을 떨어뜨리지 않고 컬러와 흑백으로만 나눔 */
function c3Say(m,k){const a=k==='a';return m.kind==='nfin'?(a?'Top 10에 그대로 있어요':'Top 10에서 내려와요'):m.kind==='pvb'?(a?'지난 7일보다 많이 찾아봐요':'지난 7일보다 덜 찾아봐요'):m.kind==='ev'&&/보도가 나올까\?$/.test(m.q||'')?(a?'보도가 나와요':'보도 없이 지나가요'):''}
function c3Scn(m){const who=!!c3Who(m)&&!(m.a&&m.a.img);
 return `<div class="c3-st c3-scn${who?' who':''}">${['a','b'].map(k=>{const y=c3Say(m,k);return `<button class="c3-s" data-act="c3pick" data-k="${k}" aria-label="${esc(c3Nm(m,k))} 쪽으로 예측"><span class="c3-f"><i class="c3-hg"${who?'':' data-vfu="1"'}></i></span><span class="c3-w"><b>${esc(c3Nm(m,k))}</b>${y?`<em>${esc(y)}</em>`:''}<small></small></span></button>`}).join('')}<span class="c3-pk" aria-hidden="true">PICK!</span></div>`}
function c3Names(m){if(ckType(m)==='duel')return [m.a.name,m.b.name];const p=ckType(m)==='yn'&&c3Who(m);return p?[p]:[]}
/* 질문 아래 작은 이름: 배우 페이지나 작품 페이지로. 사진은 예측 버튼이라 따로 둠(12/29) */
function c3Lk(m){if(opLocked())return '';const w=/《([^》]+)》/.exec(m.kind==='role'||m.kind==='vs'?`《${m.title}》`:m.q||''),A=[...new Set(c3Names(m))].map(n=>`<a href="#a/${encodeURIComponent(n)}">${esc(dnS(n))} ›</a>`),W=[...new Set(ckType(m)==='work'?[m.a.name,m.b.name]:w?[w[1]]:[])].map(t=>`<a href="#" data-act="xl-w" class="xl-w" data-t="${esc(t)}">《${esc(t)}》 ›</a>`);return A.length+W.length?`<nav class="c3-lk" aria-label="배우와 작품 보기">${A.concat(W).slice(0,3).join('')}</nav>`:''}
/* 같은 화면을 다시 만들어야 하는지: 모양과 그림이 있는 쪽 */
function c3Sig(m){const t=c3Type(m);return t+(t==='duel'?(c3Img(m,'a')?1:0)+''+(c3Img(m,'b')?1:0):'')}
const C3I={next:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'};
function c3Wait(){return PM.mine?(PM.mine.bets||[]).filter(b=>!b.result).length+C3.q.length:C3.q.length}
function c3HTML(m){const t=c3Type(m);
 const side=k=>`<button class="c3-s" data-act="c3pick" data-k="${k}" data-noprs aria-label="${esc(c3Nm(m,k))} 쪽으로 예측">${t==='yn'||t==='duel'&&!c3Img(m,k)?`<b class="c3-tx">${esc(c3Nm(m,k))}</b>`:'<span class="c3-ph" data-vfu="1"></span>'}</button>`;
 return `<div class="ck3 no-xl t-${t}"><div class="c3-top"><span class="c3-k">${esc(m.kind==='role'||m.kind==='vs'?(PMK[m.kind]||PMK.role).tag:ckSub(m))}</span><span class="c3-cd"></span><button class="c3-my" data-act="c3my">내 촉 <b></b></button><span class="c3-pt num" aria-label="내 포인트"></span></div>
 <div class="c3-q"><div><h1>${esc(c3Q(m))}</h1><div class="c3-pl"><p></p>${c3Lk(m)}</div></div><button class="c3-r" data-act="c3rule" aria-label="결과가 정해지는 기준"><i>?</i></button></div>
 ${t==='scn'?c3Scn(m):`<div class="c3-st">${side('a')}${side('b')}<i class="c3-sl" aria-hidden="true"></i><i class="c3-sh" aria-hidden="true"></i><div class="c3-nm" aria-hidden="true">${['a','b'].map(k=>`<span data-k="${k}" data-act="c3pick">${t==='yn'||t==='duel'&&!c3Img(m,k)?'':`<b${c3Nm(m,k).length>11?' class="c3-lg"':''}>${esc(c3Nm(m,k))}</b>`}<small></small></span>`).join('')}</div><span class="c3-pk" aria-hidden="true">PICK!</span></div>`}
 <div class="c3-bar"></div><span class="c3-live" role="status"></span></div>`}
/* 사진 자리: 배우는 vfBox, 작품은 액자. 고른 쪽은 칸 가운데로 */
function c3Place(root,m){const st=root.querySelector('.c3-st'),W=st.clientWidth,H=st.clientHeight,t=c3Type(m);if(!W||!H||t==='yn')return;
 if(t==='scn'){const u=c3Img(m,'a');if(u)st.querySelectorAll('.c3-hg').forEach(e=>{if(e._u!==u){e._u=u;e.style.backgroundImage=`url('${esc(u)}')`}});return}
 for(const k of ['a','b']){const el=root.querySelector(`.c3-s[data-k="${k}"] .c3-ph`),u=c3Img(m,k),A=k==='a';if(!el||!u&&t==='duel')continue;
  if(t==='duel'){const p=pfPath(u),f=p&&PF.f[p],b=vfBox(W,H,f,A?'l':'r'),x2=b.x;
   el.style.cssText=`left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;background-image:url('${esc(pfSized(hiRes(u),b.w*Math.min(devicePixelRatio||1,3),f&&f[0]||0))}');--x1:${(b.x1-x2).toFixed(1)}px;--x2:${b.t2.toFixed(1)}px;--y2:${b.u2.toFixed(1)}px;--z:${b.z.toFixed(4)}`;const bt=b.y+b.h;el.parentNode.style.setProperty('--mb',bt<H-1?bt+'px':'9999px')}
  /* 작품: 높은 화면은 두 액자를 어긋나게 겹쳐 꽉 채우고(.stk), 낮은 화면은 나란히 */
  else{const stk=root.classList.contains('stk'),w=stk?Math.min(W*.62,(H-142)/1.5):Math.min(W*.455,(H-66)/1.5),h=w*1.5,x=stk?(A?12:W-w-14):(A?.25:.75)*W-w/2,y=stk?(A?12:H-h-14):Math.max(8,(H-58-h)/2),z=Math.min((W-28)/w,(H-116)/h);
   el.style.cssText=`left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;${u?`background-image:url('${esc(u)}');`:''}--x2:${((W-w)/2-x).toFixed(1)}px;--y2:${((H-74-h)/2+4-y).toFixed(1)}px;--z:${z.toFixed(3)}`;
   if(stk){root.style.setProperty('--nw',Math.max(96,W-w-38)+'px');root.style.setProperty('--nh',Math.max(60,H-h-46)+'px')}}}}
/* 사선과 색, 글자. T는 위쪽 끝 위치(%), 아래쪽 끝은 T-16 */
function c3Upd(root,m){const s=C3.sel,t=c3Type(m),T=s==='a'?86:s==='b'?30:58+C3.sway*9,D=16,G=.9,st=root.querySelector('.c3-st'),pts=c3Pts(),left=c3Free(),sk=s?C3.st:c3Stake();
 root.classList.toggle('c3on',!!s);root.classList.toggle('c3b',s==='b');
 for(const k of ['a','b']){const A=k==='a',el=root.querySelector(`.c3-s[data-k="${k}"]`),nm=root.querySelector(`.c3-nm [data-k="${k}"]`)||el.querySelector('.c3-w'),on=s===k,off=s&&!on,wide=s?on:C3.sway===0||(A?C3.sway>0:C3.sway<0);
  if(t!=='scn')el.style.clipPath=A?`polygon(0 0,${T-G}% 0,${T-D-G}% 100%,0 100%)`:`polygon(${T+G}% 0,100% 0,100% 100%,${T-D+G}% 100%)`;
  el.classList.toggle('pk',on);el.classList.toggle('off',!!off);el.classList.toggle('dim',!s&&!wide);el.style.setProperty('--vk',!s&&C3.sway&&wide?'.34':'0');
  nm.classList.toggle('pk',on);nm.classList.toggle('off',!!off);
  const w=Math.round(sk*pmOdds(m,k,sk));nm.querySelector('small').textContent=on?(C3.fr?`무료 촉. 맞히면 ${w}P`:`${sk}P 걸었어요. 맞히면 ${w}P`):`맞히면 ${w}P`}
 if(t!=='scn')root.querySelector('.c3-sl').style.clipPath=`polygon(${T-G}% 0,${T+G}% 0,${T-D+G}% 100%,${T-D-G}% 100%)`;
 root.querySelector('.c3-cd').textContent=c3Left(m.closes_at);root.querySelector('.c3-my b').textContent=c3Wait()||'';
 root.querySelector('.c3-pt').innerHTML=pts!=null?`${fmt(pts)}<small>P</small>`:'';
 const poor=pts!=null&&pts<10&&!left&&!s;root.querySelector('.c3-q p').textContent=poor?'포인트가 모이면 바로 예측할 수 있어요':+m.n?`지금까지 ${fmt(+m.n)}명 예측`:'';
 const undo=C3.undo?`<button class="c3-un" data-act="c3undo" aria-label="${s?'':'이전 촉 '}되돌리기">되돌리기<i style="animation-delay:${Math.min(0,C3.undo.t0-Date.now())}ms"></i></button>`:'';
 const lead=poor?`<span class="c3-no">배역 한 표에 5P</span>`:pts!=null&&(C3.fr&&s||!s&&left)?`<span class="c3-no">오늘 무료 촉 <b class="num">${left}</b>번</span>`:`<div class="c3-seg" role="group" aria-label="한 번에 걸 포인트">${[10,30,50].map(v=>`<button data-act="c3stake" data-v="${v}" aria-pressed="${sk===v}"${pts!=null&&!s&&pts<v?' disabled':''}>${v}P</button>`).join('')}</div>`;
 const h=lead+undo+(poor?'<button class="ds-btn c3-go" data-act="c3vote">투표하러 가기</button>':'')+`<button class="c3-nx" data-act="c3next">${s?'다음':'건너뛰기'}${C3I.next}</button>`;
 const bar=root.querySelector('.c3-bar');if(bar._h!==h){bar._h=h;bar.innerHTML=h}}
/* 사진 칸 높이를 탭바 위까지, 질문은 두 줄까지 */
function c3Fit(root){const st=root.querySelector('.c3-st'),bar=root.querySelector('.c3-bar'),h1=root.querySelector('h1');if(!st||!root.getClientRects().length)return;
 for(let f=23;f>=16;f--){h1.style.fontSize=f+'px';if(h1.scrollHeight<=f*1.26*2+2)break}
 const vh=(window.visualViewport&&visualViewport.height)||innerHeight,tops=['#tabbar','#tabbar .tb-ind'].map(q=>document.querySelector(q)).filter(e=>e&&e.getClientRects().length).map(e=>e.getBoundingClientRect().top).filter(y=>y>vh*.5),lim=Math.min(vh,...tops)-8;
 const h=lim-(st.getBoundingClientRect().top+scrollY)-10-bar.offsetHeight;const H=Math.max(200,Math.round(h));st.style.height=H+'px';root.classList.toggle('stk',root.classList.contains('t-work')&&H>=400)}
function c3Root(){return document.querySelector('#duel .ck3:not(.mine)')}
function c3Paint(box){const m=c3Cur();
 if(!m&&PM.err){box.innerHTML='<div class="ck3 mine no-xl"><div class="ck-empty"><b>촉을 불러오지 못했어요</b><button class="ds-btn" data-act="c3re">다시 불러오기</button></div></div>';C3.key='';const rb=box.querySelector('[data-act="c3re"]');rb.onclick=async()=>{rb.disabled=true;await pmLoad(true);ckPaint(box)};return}
 if(!m){box.innerHTML='<div class="ck3 mine no-xl"><div class="ck-empty"><b>지금 열린 촉이 없어요</b><p class="ck-mute">새 촉은 매일 열려요</p><button class="ds-btn" data-act="c3my">내 촉 보기</button></div></div>';C3.key='';return}
 let root=c3Root();const key=[m.id,c3Type(m),C3.sel?'s':''].join('|');
 if(!root||C3.id!==+m.id||root.dataset.t!==c3Sig(m)){const sel=C3.id===+m.id?C3.sel:null;C3.sel=sel;C3.id=+m.id;C3.sway=0;clearInterval(CK.tick);
  box.innerHTML=c3HTML(m);root=c3Root();root.dataset.t=c3Sig(m);C3.nt=Date.now()+2600}
 c3Upd(root,m);c3Fit(root);c3Place(root,m);C3.key=key;
 const s=ckSorted(),nx=[m,s[(CK.i+1)%s.length]].filter(Boolean);
 for(const x of nx)if(!c3Names(x).length){for(const k of ['a','b']){const u=c3Img(x,k);if(u&&!x['_i'+k]){x['_i'+k]=1;new Image().src=u}}}else if(!x._f){x._f=1;Promise.resolve(loadNames(c3Names(x))).catch(()=>{}).then(()=>vfFaces(c3Names(x))).then(()=>{for(const k of ['a','b']){const u=c3Img(x,k);if(u)new Image().src=u}
  if(C3.id===+x.id&&VSMODE==='pm'&&c3Root())c3Paint(box)}).catch(()=>{})}}
/* ---------- 걸기와 되돌리기 ---------- */
/* 12/29 David "이 질문이 왜 계속 나와?": 이 기기에서 이미 고른 촉(계정별). 목록을 다시 받거나 화면을 다시 그려도 다음 질문으로 나오지 않게 */
const C3D=new Set(),c3Dk=id=>`${USER&&USER.id||''}:${+id}`;
async function c3Send(it,keep){if(it.sent)return it.sent;clearTimeout(it.tm);if(C3.undo===it)C3.undo=null;const body={mid:it.m.id,side:it.k,stake:it.st};
 it.sent=(async()=>{try{let r;
   if(keep&&C3.tk){const x=await fetch(SB_URL+'/rest/v1/rpc/pm_bet_place',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:ANON,Authorization:'Bearer '+C3.tk},body:JSON.stringify(body)});r=await x.json();if(!x.ok)throw r}
   else r=await rpc('pm_bet_place',body);
   C3.q=C3.q.filter(x=>x!==it);if(PROF)PROF.points=r.points;if(C3.free&&r.free_left!=null)C3.free.left=r.free_left;CK.mineAt=0;if(PM.mine)PM.mine.bets=[{result:null},...(PM.mine.bets||[])];
   track&&track('pm_bet',{t:it.m.topic_id,r:it.m.role_id,m:{stake:it.st,k:it.m.kind,v2:1,v3:1,free:r.free?1:0}});return true}
  catch(e){C3.q=C3.q.filter(x=>x!==it);/* 다른 기기에서 이미 고른 촉이면 다시 묻지 않음 */if(/이미 (예측|마감)/.test(e&&e.message||'')){toast(errMsg(e));return false}
   C3D.delete(it.dk);toast(`방금 촉은 걸리지 않았어요. ${errMsg(e)}`);c3Back(it.m);return false}
  finally{const root=c3Root(),m=c3Cur();if(root&&m&&+m.id===C3.id)c3Upd(root,m)}})();return it.sent}
function c3Flush(keep){return Promise.all(C3.q.map(x=>c3Send(x,keep)))}
/* 목록에서 뺀 촉을 다시 넣음 */
function c3Back(m){if(!(PM.list||[]).some(x=>+x.id===+m.id))PM.list=[m,...(PM.list||[])]}
async function c3Pick(k,box){const m=c3Cur();if(!m||C3.sel||C3.busy||+m.id!==C3.id)return;
 if(!PROF){if(typeof gaNoAcct==='function'&&gaNoAcct()&&typeof gaEnsure==='function'){C3.busy=true;toast('시작할게요');const ok=await gaEnsure('pm');if(ok)await c3FreeLoad();C3.busy=false;
   if(!ok){if(typeof svOpen==='function')svOpen('need');return}if(VSMODE!=='pm')return;const i=ckSorted().findIndex(x=>+x.id===+m.id);if(i<0)return;CK.v='list';CK.i=i;c3Paint(document.getElementById('duel'));return c3Pick(k,document.getElementById('duel'))}
  needLogin();return}
 const p=c3Pts(),fr=p<10;if(fr&&!c3Free()){toast('포인트가 모자라요. 배역 두 번 고르면 10P가 모여요');track&&track('ck3_poor',{});return}
 for(const x of C3.q)c3Send(x);
 try{sb.auth.getSession().then(r=>{C3.tk=r&&r.data&&r.data.session&&r.data.session.access_token||null}).catch(()=>{})}catch(e){}
 const it={m,k,st:fr?10:c3Stake(),fr,t0:Date.now(),i:CK.i,dk:c3Dk(m.id)};C3D.add(it.dk);it.tm=setTimeout(()=>c3Send(it),CK3_UNDO);
 C3.q.push(it);C3.undo=it;C3.sel=k;C3.st=it.st;C3.fr=fr;C3.sway=0;try{navigator.vibrate&&navigator.vibrate([12,40,24])}catch(x){}
 c3Upd(c3Root(),m);c3Root().querySelector('.c3-live').textContent=`${c3Nm(m,k)} 쪽으로 예측했어요`;
 clearTimeout(C3.t.next);C3.t.next=setTimeout(()=>c3Next(box),CK3_AUTO)}
async function c3Next(box){clearTimeout(C3.t.next);const was=C3.sel,s=ckSorted();
 if(was){PM.list=(PM.list||[]).filter(x=>+x.id!==C3.id);C3.sel=null;C3.fr=false;if(CK.i>=s.length-1)CK.i=0}else{CK.i=(CK.i+1)%Math.max(1,s.length);track&&track('ck3_skip',{m:{id:C3.id}})}
 C3.id=0;if(!ckSorted().length){await c3Flush();await pmLoad(true)}
 if(VSMODE==='pm'&&CK.v==='list'){ckPaint(box);const r=c3Root();if(r)r.classList.add('in')}}
function c3Undo(box){const it=C3.undo;if(!it||it.sent)return;clearTimeout(it.tm);clearTimeout(C3.t.next);C3.q=C3.q.filter(x=>x!==it);C3D.delete(it.dk);C3.undo=null;C3.sel=null;C3.fr=false;c3Back(it.m);
 CK.i=Math.max(0,ckSorted().findIndex(x=>+x.id===+it.m.id));if(C3.id!==+it.m.id)C3.id=0;track&&track('ck3_undo',{m:{id:+it.m.id}});ckPaint(box)}
async function c3FreeLoad(){try{C3.free=await rpc('pm_free_state',{})}catch(e){C3.free=null}}
/* ---------- 내 촉, 지난 결과, 순위 ---------- */
function c3MineHTML(){const M=PM.mine,none=typeof gaNoAcct==='function'&&gaNoAcct(),B=M&&M.bets||[],live=B.filter(b=>!b.result&&b.id),past=B.filter(b=>b.result),tab=CK.v==='rank'?'rank':C3.tab,pts=c3Pts();
 const pic=b=>{const t=ckType(b),yn=t==='yn',u=yn?c3YnImg(b,b.ia):b.img?ckSz(b.img,'w342'):t==='duel'?ckPhoto(b.pick,'w342'):c3Po(b.pick,b.kind),po=t==='work'||yn&&(b.ia||!c3Who(b));return u===''?`<span class="c3-th tx">${esc(yn?b.pick:String(b.pick||'').slice(0,4))}</span>`:`<span data-vfu="1" class="c3-th${po?' po':''}"${u?` style="background-image:url('${esc(u)}')"`:''}></span>`};
 const nm=b=>esc(ckType(b)==='yn'?b.pick:ckNm(b.pick)),stk=b=>b.free?'무료 촉':`${+b.stake}P 걸었어요`,qs=b=>esc(b.kind==='role'||b.kind==='vs'?`《${b.title}》 ${chS(b.ch||'')} 역`:ckPastQ(b));
 const lv=b=>`<li>${pic(b)}<div><small>${qs(b)}</small><b>${nm(b)}</b><small>${stk(b)}, ${new Date(b.closes_at)>Date.now()?c3Left(b.closes_at):pmEnd(b.resolve_at)+' 결과'}</small></div><span class="c3-v"><small>맞히면</small><b class="num">${Math.round(+b.stake*Math.min(5,Math.max(1.2,100/Math.max(1,+b.pa_now||50))))}P</b></span></li>`;
 const ps=b=>{b.pick=b.pick||(b.side==='a'?b.na:b.nb);const w=b.result==='win',r=b.result==='void'||b.result==='refund';return `<li><button data-act="ckpast" data-id="${+b.id}">${pic(b)}<div><small>${qs(b)}</small><b>${nm(b)}</b><small>${w?'맞혔어요':r?ckVoidWhy(b):'빗나갔어요'}, ${r&&!b.free&&+b.stake?`건 ${+b.stake}P는 돌려받았어요`:stk(b)}</small></div><b class="num c3-v${w?' up':''}">${w?'+'+(+b.payout||0):r||b.free?'0':'-'+(+b.stake)}P</b></button></li>`};
 const R=CK.rank,me=R&&R.me;
 const body=tab==='rank'?(!R?'<p class="c3-e">불러오는 중</p>':`${R.top&&R.top.length&&+R.n>=LOWN?`<ol class="c3-rk">${R.top.map(r=>`<li class="${me&&me.rk!=null&&+me.rk===+r.rk&&PROF&&r.nick===PROF.nickname?'me':''}"><b class="num">${+r.rk}</b><span>${esc(r.nick||'익명')}</span><small>${+r.done}개 중 ${+r.hit}개</small></li>`).join('')}</ol>`:`<p class="c3-e">${+R.n?`${LOWN}명이 모이면 순위가 열려요`:'아직 이번 주 순위가 없어요'}</p>`}
   <p class="c3-f">${me&&me.saved===false?'<button class="ga-lk" data-act="ga-acct" data-k="rank">계정을 연동하면 순위에 올라가요</button>':me&&me.rk!=null?`나는 ${+R.n>=LOWN?+me.rk+'위, ':''}${+me.done}개 중 ${+me.hit}개`:'지난 7일 동안 결과가 두 개 나오면 순위에 올라요'}</p>`)
  :none?'<p class="c3-e">아직 건 촉이 없어요</p>':!M||C3.mb?'<p class="c3-e">불러오는 중</p>':tab==='past'?(past.length?`<ul>${past.map(ps).join('')}</ul>`:'<p class="c3-e">결과가 나온 촉이 아직 없어요</p>'):live.length?`<ul>${live.map(lv).join('')}</ul>`:'<p class="c3-e">진행 중인 촉이 없어요</p>';
 const tb=(k,l)=>`<button role="tab" aria-selected="${tab===k}" data-act="c3tab" data-k="${k}">${l}</button>`;
 return `<div class="ck3 mine no-xl"><div class="c3-mh"><button data-act="c3list">${C3I.back}촉 하러 가기</button><span class="c3-pt num">${pts!=null?`${fmt(pts)}<small>P</small>`:''}</span></div><h1>내 촉</h1>
 <div class="c3-n"><div><b class="num">${M&&+M.done?Math.round(+M.hit/+M.done*100)+'%':'-'}</b><small>적중률</small></div><div><b class="num">${M?`${+M.hit||0} / ${+M.done||0}`:'-'}</b><small>맞힌 촉</small></div><div><b class="num">${M?'+'+fmt(+M.won||0):'-'}</b><small>받은 포인트</small></div></div>
 <div class="c3-tabs" role="tablist">${tb('live',live.length?`진행 중 ${live.length}`:'진행 중')}${tb('past','지난 결과')}${tb('rank','촉 순위')}</div>${body}</div>`}
async function c3Mine(box,tab){const n=C3.mn=(C3.mn||0)+1;await c3Flush();if(tab)C3.tab=tab==='rank'?C3.tab:tab;CK.v=tab==='rank'?'rank':'mine';C3.sel=null;C3.id=0;clearTimeout(C3.t.next);C3.mb=!PM.mine;ckPaint(box);
 if(PROF){try{PM.mine=await rpc('pm_mine',{})}catch(e){}}if(CK.v==='rank'){try{CK.rank=await rpc('pm_rank',{days:7})}catch(e){CK.rank={top:[],me:null}}}
 C3.mb=false;CK.mineAt=Date.now();const L=(PM.mine&&PM.mine.bets||[]).filter(x=>CK_DUEL.includes(x.kind)).map(x=>x.pick).filter(Boolean);
 if(n!==C3.mn||VSMODE!=='pm')return;ckPaint(box);if(L.length)Promise.resolve(loadNames(L.slice(0,30))).then(()=>{if(n===C3.mn&&VSMODE==='pm'&&(CK.v==='mine'||CK.v==='rank'))ckPaint(box)}).catch(()=>{})}
if(CK3_ON){
 try{const v=+localStorage.getItem('dc_ckst');if([10,30,50].includes(v))CK.stake=v}catch(e){}
 {const f=ckList;ckList=function(){return f().filter(m=>!C3D.has(c3Dk(m.id))||C3.sel&&+m.id===C3.id)}}
 {const f=pmLoad;pmLoad=async function(){const r=await f.apply(this,arguments);if(C3D.size&&PM.list)PM.list=PM.list.filter(m=>!C3D.has(c3Dk(m.id))||C3.sel&&+m.id===C3.id);return r}}
 const past=ckPaint;ckPaint=async function(box){if(VSMODE!=='pm'||!box)return;
  if(CK.v==='past'&&(PM.mine&&PM.mine.bets||[]).some(x=>+x.id===+CK.cur)){const b=PM.mine.bets.find(x=>+x.id===+CK.cur);clearInterval(CK.tick);box.innerHTML=`<div class="ck ck3p no-xl">${ckPastHTML(b)}</div>`;return}
  if(CK.v==='past')CK.v='mine';
  if(CK.v==='mine'||CK.v==='rank'){C3.id=0;clearInterval(CK.tick);box.innerHTML=c3MineHTML();return}
  if(CK.v==='det'){const i=ckSorted().findIndex(m=>+m.id===+CK.cur);if(i>=0&&!C3.sel)CK.i=i}
  CK.v='list';c3Paint(box)};
 {const f=pmRender;pmRender=async function(box){/* 30초 새로 고침이 고른 직후나 되돌리기 6초를 끊지 않게 */if(box&&VSMODE==='pm'&&CK.v==='list'&&!PM.want&&(C3.sel||C3.undo)&&c3Root())return;
   C3.sel=null;C3.id=0;clearTimeout(C3.t.next);await c3Flush();if(box&&VSMODE==='pm'&&PM.list)PM.done=null;const L=PROF?c3FreeLoad():Promise.resolve();
   ckHead=()=>'';await f.apply(this,arguments);await L;if(VSMODE==='pm'&&CK.v==='list'&&c3Root())ckPaint(box);if(VSMODE==='pm'&&(CK.v==='mine'||CK.v==='rank'))c3Mine(box,CK.v==='rank'?'rank':'live')}}
 window.addEventListener('click',e=>{if(VSMODE!=='pm')return;const b=e.target.closest&&e.target.closest('#duel [data-act^="c3"],#duel .ck3p [data-act="ckview"]');if(!b)return;const box=document.getElementById('duel'),a=b.dataset.act;e.preventDefault();e.stopImmediatePropagation();if(b.disabled)return;
  if(a==='c3pick')c3Pick(b.dataset.k,box);
  else if(a==='c3next')c3Next(box);
  else if(a==='c3undo')c3Undo(box);
  else if(a==='c3stake'){CK.stake=+b.dataset.v;try{localStorage.setItem('dc_ckst',CK.stake)}catch(x){}if(!C3.sel)ckPaint(box)}
  else if(a==='c3my'){CK.auto=0;track&&track('ck_view',{m:{v:'mine'}});c3Mine(box,'live');scrollTo(0,0)}
  else if(a==='c3tab')c3Mine(box,b.dataset.k);
  else if(a==='ckview')c3Mine(box,'past');
  else if(a==='c3list'){CK.v='list';CK.pinList=1;C3.mn=(C3.mn||0)+1;C3.id=0;ckPaint(box);scrollTo(0,0)}
  else if(a==='c3vote')hashGo('#cast');
  else if(a==='c3rule'){const m=c3Cur();if(!m)return;const K=PMK[m.kind]||PMK.role;clearTimeout(C3.t.next);if(C3.sel)C3.t.next=setTimeout(()=>c3Next(box),4000);
   dSheet('결과가 정해지는 기준',`<ul class="c3-ru"><li>${m.kind==='hx'?'최근 7일 뉴스 45%, TMDB 인기 40%, 위키백과 조회 15%로 정해요':esc(c3Rule(m.res||K.res))}${m.kind==='role'?' 내 표는 빼고 세요.':''}</li><li>맞히면 적힌 포인트를 받고, 틀리면 건 포인트를 잃어요. 무료 촉은 잃지 않아요</li><li>다른 사람이 더 걸면 받는 포인트가 바뀌어요. 비기거나 표가 모자라면 돌려받아요</li></ul>`);track&&track('ck3_rule',{})}},true);
 /* 고르기 전에는 사선이 좌우로 움직이며 한 배우씩 크게(VS 한판과 같은 문법) */
 setInterval(()=>{if(document.hidden||VSMODE!=='pm'||CK.v!=='list')return;const root=c3Root(),m=root&&c3Cur();if(!m||+m.id!==C3.id||!root.getClientRects().length)return;
  if(new Date(m.closes_at)<=Date.now()&&!C3.sel){C3.id=0;ckPaint(document.getElementById('duel'));return}
  if(C3.sel||c3Type(m)!=='duel'&&!root.classList.contains('stk')||c3Red()||Date.now()<(C3.nt||0))return;C3.nt=Date.now()+2600;C3.sway=C3.sway===1?-1:1;c3Upd(root,m)},300);
 /* 6초가 지나면 되돌리기를 거둠은 c3Send가 함. 앱을 벗어나면 바로 보냄 */
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&C3.q.length)c3Flush(true)});addEventListener('pagehide',()=>{if(C3.q.length)c3Flush(true)});
 const rf=()=>{const r=c3Root(),m=r&&c3Cur();if(m&&VSMODE==='pm'){c3Fit(r);c3Place(r,m)}};addEventListener('resize',rf);try{visualViewport.addEventListener('resize',rf)}catch(e){}}
