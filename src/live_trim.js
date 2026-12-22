/* ================= 12/12 David 승인: 출시 전 화면 정리 (로드맵 feature-roadmap-2026-12-12.md 1장) =================
   핵심 네 가지(캐스팅 투표, VS 한판, 촉, 리그)를 앞세우고, 데이터 해자와 겹치는 집계 화면, 중복 입구를 접음.
   되돌릴 때는 TRIM의 해당 값을 false로. 지운 기능은 없고 숨기거나 입구만 닫음 */
const TRIM={fire1:1,rank:1,cf1:1,aiBattle:1,direct:1,fanwall:1,aggr:1,faCta:1};
(function(){
 const css=[];
 /* 1) 배우 탭 화력 모듈: "이번 주" 한 줄만(레이스, 화력 10위 탭과 랭킹 전체 링크 숨김) */
 if(TRIM.fire1){try{ACX.f='wk'}catch(e){}
  css.push('#acFire .am-tabs,#acFire .am-all,#acFire .am-more,#acFire [data-pane="race"],#acFire [data-pane="mk"],#acRace{display:none!important}');}
 /* 2) 랭킹: 탐색 칸에서 빼고(리그와 촉 순위로 대신), 남는 주소 #rank에서도 연간 메타 지수와 크로스 미디어 숨김 */
 if(TRIM.rank){try{IA_SEG.exp=IA_SEG.exp.filter(x=>x[2]!=='rank')}catch(e){}
  try{for(let i=RK_SUBS.length-1;i>=0;i--)if(['meta','media'].includes(RK_SUBS[i][0]))RK_SUBS.splice(i,1)}catch(e){}
  css.push('#hub .hb-rk{display:none!important}');}
 /* 3) 이야기 탭 상상 CF 광고판: 한 장만, 결과 한 줄(질문과 1위, 고르기는 캐스팅으로) */
 if(TRIM.cf1){css.push('.hb-cf .cfh-os,.hb-cf blockquote,.hb-cf .cfh-e{display:none!important}.hb-cf~.hb-cf{display:none!important}');}
 /* 4) AI끼리의 대결(스카우트 리그, 변론 대결, 소문 레이스)은 외부 AI를 연결한 사람에게만 */
 if(TRIM.aiBattle){css.push('body.no-ext a[href="#agent/league"],body.no-ext a[href="#agent/debate"],body.no-ext .ag-lg{display:none!important}');
  const chk=()=>{const L=(typeof AG!=='undefined'&&AG.list)||[];const ext=L.some(a=>a.provider!=='house');document.body.classList.toggle('no-ext',!ext);
   if(!ext&&/^#agent\/(league|debate)/.test(location.hash)&&typeof hashGo==='function')hashGo('#agent')};
  setInterval(chk,1500);document.addEventListener('DOMContentLoaded',chk);}
 /* 5) 작품 제안 입구 하나로: "바로 판 열기"는 운영자 승인 흐름이 생길 때까지 숨김 */
 if(TRIM.direct){css.push('.pp-direct,#propBox{display:none!important}');}
 /* 5-1) 결과 화면 "내 캐스팅으로 포스터를 만들었다면" 팬 포스터 올리기 칸(12/17 밤 David: 일단 숨김) */
 if(TRIM.faCta){css.push('.fa-cta{display:none!important}');}
 /* 6) 팬아트 벽: 운영자 승인 흐름을 갖출 때까지 숨김(올리기 기능과 신고 숨김은 그대로) */
 if(TRIM.fanwall){css.push('.fa-wall{display:none!important}');}
 /* 7) 데이터 해자: 연간 메타 지수, 매체 매트릭스는 불러오지도 않음 */
 if(TRIM.aggr){try{loadYearIndex=async function(){}}catch(e){}try{loadMatrix=async function(){}}catch(e){}}
 const st=document.createElement('style');st.id='trimCss';st.textContent=css.join('\n');(document.head||document.documentElement).appendChild(st);
})();
/* 12/12 David: 후보가 누군지 모르는 사람을 위해 VS 한판 사진 아래에 배우 페이지로 가는 작은 줄(고르기 전후 모두) */
function vsWhoNames(d){if(!d)return [];if(d.kind==='chem')return [d.a&&d.a.m,d.a&&d.a.f,d.b&&d.b.m,d.b&&d.b.f].filter(Boolean).map(x=>x.name);
 if(d.kind==='cf'&&d.cf)return [d.cf.a,d.cf.b].filter(Boolean).map(x=>x.name);
 if(d.kind==='ad')return [];
 if(d.a&&d.b&&d.a.name&&d.b.name)return [d.a.name,d.b.name];
 if(d.c&&d.orig)return [d.orig,d.c.name].filter(Boolean);return []}
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const box=document.getElementById('duel');if(!box)return r;
 const ns=[...new Set(vsWhoNames(DUEL))].filter(Boolean);const old=box.querySelector('.vs-who');if(old)old.remove();if(!ns.length)return r;
 const at=box.querySelector('.fight,.xk-pair,.cfd-pair');if(!at)return r;
 at.insertAdjacentHTML('afterend',`<nav class="vs-who" aria-label="후보 배우 알아보기"><small>누군지 궁금하면</small>${ns.map(n=>`<a href="#a/${encodeURIComponent(n)}">${esc(typeof dnS==='function'?dnS(n):n)} ›</a>`).join('')}</nav>`)}catch(e){}return r}})();
(function(){const st=document.createElement('style');st.textContent='.vs-who{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;margin:6px 0 2px;font-size:12px}.vs-who small{color:var(--mut,#9a9aab)}.vs-who a{color:#ddd;text-decoration:none;border:1px solid #3a3a46;border-radius:999px;padding:3px 9px;background:#1c1c25}';document.head.appendChild(st)})();
/* 12/12 David: 고르기 전과 후 사진 크기가 같게. 결과 한 줄이 생기면 vsBarFit이 사진을 줄였으므로, 고르기 전에도 같은 높이의 빈 자리를 미리 둠 */
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const box=document.getElementById('duel'),d=DUEL;if(!box||!d)return r;
 const vsf=box.querySelector('.vsf');if(!vsf)return r;const old=vsf.querySelector('.vs-ph');if(old)old.remove();
 const picked=!!(d.res||(d.r&&d.r.pick));if(picked||vsf.querySelector('.vsres,.xk-res'))return r;
 const at=vsf.querySelector('.vs-who')||vsf.querySelector('.fight,.xk-pair,.xk-ops,.cfd-pair');if(!at)return r;
 const xk=!!vsf.querySelector('.xk-pair,.xk-po');
 at.insertAdjacentHTML('afterend',xk?'<p class="xk-res vs-ph" aria-hidden="true" style="visibility:hidden">&nbsp;</p>':'<div class="vsres one vs-ph" aria-hidden="true" style="visibility:hidden"><p>&nbsp;</p></div>')}catch(e){}return r}})();
/* 12/12 David: 코호트 분석용 첫 이벤트. 세션마다 한 번 들어온 경로(utm_source, 외부 사이트, 링크로 바로 들어온 화면)와 계정 상태 */
(function(){try{if(sessionStorage.getItem('dc_appopen'))return;sessionStorage.setItem('dc_appopen','1')}catch(e){return}
 const q=new URLSearchParams(location.search),ref=(()=>{try{const h=new URL(document.referrer).hostname;return h&&!/castverse\.app$/.test(h)?h.replace(/^www\./,''):''}catch(e){return ''}})();
 const h=(location.hash||'').slice(1),src=(q.get('utm_source')||'').slice(0,30)||(ref?(/kakao/.test(ref)?'kakao':/(twitter|x)\.com|t\.co$/.test(ref)?'x':/instagram/.test(ref)?'instagram':/google/.test(ref)?'search':/claude|openai|chatgpt|gemini|grok/.test(ref)?'ai_app':'web'):(h&&h!=='cast'?'link':'direct'));
 setTimeout(()=>{try{track('app_open',{m:{src,ref:ref.slice(0,40),h:h.split('/')[0].slice(0,20),acct:typeof USER!=='undefined'&&USER?(USER.is_anonymous?'anon':'login'):'guest',pwa:matchMedia('(display-mode: standalone)').matches?1:0}})}catch(e){}},1500)})();
/* 12/12 David: 고를 때 한 프레임 동안 사진이 원래 크기로 그려졌다가 줄어드는 깜빡임을 없앰. vsBarFit은 두 프레임 뒤에 돌았으므로, 같은 대결을 다시 그릴 때는 직전에 맞춘 크기를 바로 넣고, 그리기 직후 같은 작업 안에서 맞춤(화면에 그려지기 전) */
const VSFIT={k:'',v:null};
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const d=DUEL,vsf=document.querySelector('#duel .vsf');if(!d||!vsf)return r;
 const key=[d.kind||'',d.pk||'',d.tg||'',d.t0||'',d.tid||'',d.rid||''].join('|');
 const fg=vsf.querySelector('.fight.chem2'),xp=vsf.querySelector('.xk-pair'),xo=vsf.querySelector('.xk-po'),fi=vsf.querySelector('.fight:not(.chem2)');
 if(VSFIT.k===key&&VSFIT.v){const v=VSFIT.v;if(fg&&v.chh)fg.style.setProperty('--chh',v.chh);if(xp&&v.xkh)xp.style.setProperty('--xkh',v.xkh);if(xo&&v.xo)xo.style.height=v.xo;if(fi&&v.f)fi.style.setProperty('height',v.f,'important')}
 const h0=fi?Math.round(fi.getBoundingClientRect().height):0;
 if(typeof vsBarFit==='function')vsBarFit();
 /* 12/12 David: 아래 버튼 줄까지 남는 자리가 있으면 사진(배역, 커플, CF)과 작품 광고 포스터를 그만큼 키움. 처음 그릴 때 한 번만 재고, 키운 높이로 다시 그려 얼굴 맞춤도 새 높이로 계산 */
 let grow=0;if(!(VSFIT.k===key&&VSFIT.v)){const bar=vsf.querySelector('.vsf-bar');if(bar){let b=0;for(const el of vsf.querySelectorAll(':scope>*:not(.vsf-bar)')){const q=el.getBoundingClientRect();if(q.height&&q.bottom>b)b=q.bottom}grow=Math.floor(bar.getBoundingClientRect().top-8-b)}}
 if(grow>6){if(xo)xo.style.height=Math.min(680,Math.round(xo.getBoundingClientRect().height+grow))+'px';
  else if(fg){const c=parseFloat(getComputedStyle(fg).getPropertyValue('--chh'))||fg.querySelector('.ch-pair')?.getBoundingClientRect().height||230;fg.style.setProperty('--chh',Math.min(340,Math.round(c+grow/2))+'px')}
  else if(xp){xp.style.setProperty('--xkh',Math.min(640,Math.round(xp.getBoundingClientRect().height+grow))+'px')}
  else if(fi){fi.style.setProperty('height',Math.min(720,Math.round(fi.getBoundingClientRect().height+grow))+'px','important')}}
 VSFIT.k=key;VSFIT.v={chh:fg&&fg.style.getPropertyValue('--chh'),xkh:xp&&xp.style.getPropertyValue('--xkh'),xo:xo&&xo.style.height,f:fi&&fi.style.height};
 if(!VSFIT.re&&((grow>6&&(fi||xp))||(fi&&Math.abs(Math.round(fi.getBoundingClientRect().height)-h0)>1))){VSFIT.re=1;try{renderDuel()}finally{VSFIT.re=0}}}catch(e){}return r}})();
/* 12/12 David: VS 한판 한 번 탭으로 확정, 확정하면 연속 기록 줄 왼쪽에(12/22) "되돌리기"를 6초 띄움(다음 판으로 넘어가도 남음, 화면을 가리지 않음). 되돌리기로만 다른 쪽으로 바꿀 수 있음: 방금 표를 지우고(vs_undo 297) 같은 대결을 고르기 전으로 */
const VSU={d:null,t:0,tm:null};
function vsUndoArgs(d){const dev=typeof CFD!=='undefined'?CFD:null;
 if(d.vsf)return {kind:'role',pk:d.pk,rid:d.rid,x:d.a&&d.a.candidate_id,y:d.b&&d.b.candidate_id,dev:SID||null};/* 게스트 표는 방문 번호로 남으므로 되돌릴 때도 보냄 */
 if(d.kind==='cf'&&d.cf)return {kind:'cf',cat:d.cf.cat,x:d.cf.a.id,y:d.cf.b.id,dev};
 if(d.kind==='ad')return {kind:'ad',tg:d.tg,dev};
 if(d.kind)return {kind:d.kind,pk:d.pk,dev:SID||null};return null}
/* 12/22: 되돌리기는 위 칸(배역 투표)을 가리지 않게 연속 기록 줄 왼쪽에 놓고, 연속 기록 알약은 그만큼 오른쪽으로 비켜 줌(--vuS). VS 한판이 아닌 화면에서는 감춤 */
function vsUndoAt(){const el=document.getElementById('vsUndo'),rt=document.documentElement;if(!el)return;const on=typeof curView!=='function'||curView()==='vs',k=on&&document.querySelector('#duel .vstk'),v=k&&k.closest('.vsf');el.hidden=!on;
 /* 짧은 휴대폰은 연속 기록 줄이 없으므로 사진(포스터) 칸의 오른쪽 위에. 위 탭을 가렸음(12/22) */
 if(on&&(!k||!k.getClientRects().length)){const b=document.querySelector('#duel .vsf'),p=b&&b.querySelector('.fight,.xk-pair,.xk-po');if(p&&p.getClientRects().length){const B=b.getBoundingClientRect();el.style.left=Math.round(B.right-el.offsetWidth-8)+'px';el.style.top=Math.round(p.getBoundingClientRect().top+8)+'px';rt.style.removeProperty('--vuS');rt.style.removeProperty('--vuO');return}}
 if(!on||!k||!v||!k.getClientRects().length){el.style.top=el.style.left='';rt.style.removeProperty('--vuS'),document.documentElement.style.removeProperty('--vuO');return}
 const V=v.getBoundingClientRect(),K=k.getBoundingClientRect(),L=V.left+(V.width-K.width)/2,l=V.left+8,s=Math.max(0,l+el.offsetWidth+8-L),br=v.querySelector('.vsf-bar'),mx=br?br.getBoundingClientRect().top-el.offsetHeight-4:1e4;/* 짧은 화면에서도 아래 버튼을 가리지 않게 */
 el.style.left=Math.round(l)+'px';el.style.top=Math.round(Math.min(mx,K.top+K.height/2-el.offsetHeight/2))+'px';rt.style.setProperty('--vuS',Math.round(s)+'px');rt.style.setProperty('--vuO',L+K.width+s>V.right+4?'0':'1')/* 좁은 화면에서 둘이 못 들어가면 연속 기록을 잠깐 감춤 */}
function vsUndoHide(){clearInterval(VSU.tm);VSU.d=null;document.documentElement.style.removeProperty('--vuS'),document.documentElement.style.removeProperty('--vuO');const el=document.getElementById('vsUndo');if(el)el.remove()}
function vsUndoShow(d){if(!vsUndoArgs(d))return;VSU.d=d;VSU.t=Date.now();clearInterval(VSU.tm);let el=document.getElementById('vsUndo');
 if(!el){el=document.createElement('button');el.id='vsUndo';el.type='button';el.setAttribute('aria-label','방금 고른 표 되돌리기');document.body.appendChild(el)}
 const paint=()=>{const s=6-Math.floor((Date.now()-VSU.t)/1000);if(s<=0){vsUndoHide();return}if(!el.firstChild)el.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg><span>되돌리기</span><i></i>`;
  /* 12/22: 다음 대결로 넘어간 뒤에는 지금 대결이 아니라 앞에서 고른 표를 되돌린다는 것을 글자로 */const w=DUEL===VSU.d?'되돌리기':'이전 표 되돌리기',sp=el.querySelector('span');if(sp.textContent!==w)sp.textContent=w;vsUndoAt()};el.innerHTML='';paint();VSU.tm=setInterval(paint,250)}
document.addEventListener('click',async e=>{const el=e.target.closest('#vsUndo');if(!el)return;e.preventDefault();e.stopPropagation();const d=VSU.d;if(!d)return vsUndoHide();if(DUEL&&DUEL!==d&&DUEL.busy)return;/* 다음 표가 저장되는 중이면 섞이지 않게 */const a=vsUndoArgs(d);vsUndoHide();clearTimeout(d._t);clearTimeout(d.auto);
 try{await rpc('vs_undo',a)}catch(x){typeof toast==='function'&&toast('되돌리지 못했어요. 잠시 후 다시 눌러 주세요');return}
 for(let i=0;i<60&&duelLoading;i++)await new Promise(z=>setTimeout(z,100));/* 다음 대결을 받는 중이면 끝난 뒤에 되돌림. 먼저 되돌리면 늦게 온 다음 대결이 덮었음 */
 clearTimeout(d._t);d._t=null;d._at=null;clearTimeout(d.auto);d.auto=null;d.at=null;d.stay=false;/* 12/13: 배역 대결의 자동 다음 판 타이머(d.auto)도 지움. 남아 있으면 되돌린 뒤 다시 고르는 중에 다음 판으로 넘어갔음 */d.res=null;d.hi=null;d.hi2=null;d.busy=false;d._undoSeen=false;
 try{if(typeof STREAK!=='undefined'&&STREAK>0)STREAK--}catch(x){}
 try{if(d.pk&&typeof VS_SKIP!=='undefined'){const i=VS_SKIP.lastIndexOf(d.pk);if(i>=0)VS_SKIP.splice(i,1);typeof vsSaveSkip==='function'&&vsSaveSkip()}}catch(x){}
 try{if(d.kind==='ad'&&typeof VSAD_DONE!=='undefined'){const i=VSAD_DONE.lastIndexOf(d.tg);if(i>=0)VSAD_DONE.splice(i,1);localStorage.setItem('vsAdDone',JSON.stringify(VSAD_DONE))}}catch(x){}
 vsPreKeep(d);DUEL=d;if(typeof curView==='function'&&curView()!=='vs'&&typeof hashGo==='function')hashGo('vs');renderDuel();track&&track('vs_undo',{m:{k:a.kind}})},true);
/* 12/22 David: 고르면 1.5초 만에 다음 대결로. 다음 대결은 결과를 보여 주는 동안 미리 받아 두고(VSPRE), 넘어갈 때 바로 냄. 되돌리면 보고 있던 다음 대결은 버리지 않고 이전 대결 다음에 다시 냄 */
let VSPRE=null,VSLAST=null;
const vsKey=d=>d?(d.pk||(d.cf?[d.cf.cat,d.cf.a.id,d.cf.b.id].join(':'):'')||d.tg||''):'';
const VS_NEW0=newDuel;
function vsPreLoad(d){if(window.__vsfx||(typeof DNP!=='undefined'&&DNP.phase)||VSF_FROMT||VSF_PREF||duelLoading||DUEL!==d||curView()!=='vs'||(VSPRE&&VSPRE.d===d))return;
 const q=VSPRE={d,at:Date.now(),used:false,back:false};
 q.p=VS_NEW0(false).then(()=>{const n=DUEL;if(n===d)return null;DUEL=q.used&&!q.back?null:d;return n&&vsKey(n)!==vsKey(d)?n:null}).catch(()=>null)}
function vsPreKeep(d){const n=DUEL;if(n&&n!==d&&!n.res){n.hi=n.hi2=null;VSPRE={d,at:Date.now(),p:Promise.resolve(n)}}else if(VSPRE&&VSPRE.d===d)VSPRE.back=true}
newDuel=async function(first){if(VSPRE&&VSPRE.d!==VSLAST)VSPRE=null;/* 방금 보던 대결 다음에만 씀 */const q=VSPRE;
 if(q&&!DUEL&&curView()==='vs'&&!VSF_PREF&&Date.now()-q.at<60000){q.used=true;q.back=false;const n=await q.p;
  if(q.back||DUEL){q.p=Promise.resolve(n);return}/* 받는 사이 되돌리기를 눌렀으면 그 대결을 지킴 */
  VSPRE=null;if(n){n.t0=performance.now();DUEL=n;return}}
 else if(q&&duelLoading)await q.p;
 return VS_NEW0.apply(this,arguments)};
(function(){const f=renderDuel;renderDuel=function(){const r=f.apply(this,arguments);try{const d=DUEL;if(d)VSLAST=d;if(d&&d.res&&!d.res.bad&&!d._undoSeen){d._undoSeen=true;vsUndoShow(d);setTimeout(()=>{try{vsPreLoad(d)}catch(e){}},500);/* 방금 표가 서버에 남은 뒤에 받아야 같은 대결이 안 나옴 */const f=document.querySelector('#duel .fight,#duel .xk-pair,#duel .xk-ops');if(f)f.classList.add('vjw')}if(VSU.d){vsUndoAt();requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(vsUndoAt)))}}catch(e){}return r}})();
(function(){const st=document.createElement('style');st.textContent=`#vsUndo{position:fixed;z-index:70;top:calc(env(safe-area-inset-top) + 12px);left:calc((100vw - min(var(--appw,480px),100vw))/2 + 10px);display:flex;align-items:center;gap:4px;height:36px;padding:0 10px;white-space:nowrap;border-radius:999px;border:1px solid #3a3a46;background:rgba(20,20,26,.92);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#eee;font-family:inherit;font-weight:800;font-size:12px;line-height:1;cursor:pointer;animation:vuIn .25s ease-out both}#vsUndo svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}#vsUndo{overflow:hidden}#vsUndo[hidden]{display:none}#duel .vstk{transform:translateX(var(--vuS,0px));opacity:var(--vuO,1);transition:transform .25s ease-out,opacity .2s}#vsUndo i{position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--cta,#FF7A1A);transform-origin:left;animation:vuBar 6s linear both}@keyframes vuBar{to{transform:scaleX(0)}}@keyframes vuIn{from{opacity:0;transform:translateY(-6px)}}
/* 12/12 David: 등장은 양쪽 사진이 바깥에서 안쪽으로 1초 동안 미끄러져 들어와 사선에서 만나고 흑백으로 */
@keyframes vfInL{0%{clip-path:polygon(0 0,0 0,0 100%,0 100%);filter:none}100%{clip-path:polygon(0 0,57% 0,41% 100%,0 100%);filter:grayscale(1) contrast(1.05) brightness(.9)}}
@keyframes vfInR{0%{clip-path:polygon(100% 0,100% 0,100% 100%,100% 100%);filter:none}100%{clip-path:polygon(59% 0,100% 0,100% 100%,43% 100%);filter:grayscale(1) contrast(1.05) brightness(.9)}}
@keyframes vfInN{0%,70%{opacity:0}100%{opacity:1}}
.vsf .fight.intro .l,.vsf .fight.intro .r,.vsf.xk-cf .xk-c[data-v="a"],.vsf.xk-cf .xk-c[data-v="b"]{animation-duration:1s!important}
.vsf .fight.intro .vsb,.vsf .fight.intro .nm{animation-duration:1s!important}
/* 확정 순간(처음 한 번만): 고른 쪽이 사선에서 칸 전체로 넓어지고 다른 쪽은 사라짐 */
@keyframes vjL{from{clip-path:polygon(0 0,57% 0,41% 100%,0 100%)}to{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}}
@keyframes vjR{from{clip-path:polygon(59% 0,100% 0,100% 100%,43% 100%)}to{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}}
@keyframes vjOut{from{opacity:1}to{opacity:0}}
#duel .vsf .fight.vjw>.l.win,#duel .vsf.xk-cf .xk-pair.vjw>.xk-c[data-v="a"].win{animation:vjL .45s cubic-bezier(.7,0,.25,1) both!important}
#duel .vsf .fight.vjw>.r.win,#duel .vsf.xk-cf .xk-pair.vjw>.xk-c[data-v="b"].win{animation:vjR .45s cubic-bezier(.7,0,.25,1) both!important}
#duel .vsf .fight.vjw>.lose{animation:vjOut .35s ease-out both!important}
@media (prefers-reduced-motion:reduce){#duel *,#duel *::before,#duel *::after,#vsUndo{animation:none!important;transition:none!important}}`;document.head.appendChild(st)})();

/* 12/13 David: VS 한판 와이퍼. 고르기 전(idle) 사선이 자동차 와이퍼처럼 좌우로 쓸며 한 배우를 크게 보여 주고 다른 배우 얼굴은 대부분 가림. 등장 연출 뒤 시작, 첫 탭(고른 쪽 넓힘) 뒤에는 멈춤, 움직임 줄이기 설정이면 끔 */
(function(){const st=document.createElement('style');st.textContent=`
.vsf .fight:not(.chem2)>.l.idle,.vsf .fight:not(.chem2)>.r.idle,.vsf.xk-cf .xk-c[data-v]{transition:clip-path .8s cubic-bezier(.65,0,.35,1)}
.vsf.wp-l .fight:not(.chem2)>.l.idle{clip-path:polygon(0 0,90% 0,74% 100%,0 100%)!important}
.vsf.wp-l .fight:not(.chem2)>.r.idle{clip-path:polygon(92% 0,100% 0,100% 100%,76% 100%)!important}
.vsf.wp-r .fight:not(.chem2)>.l.idle{clip-path:polygon(0 0,24% 0,8% 100%,0 100%)!important}
.vsf.wp-r .fight:not(.chem2)>.r.idle{clip-path:polygon(26% 0,100% 0,100% 100%,10% 100%)!important}
.vsf.xk-cf.wp-l .xk-c[data-v="a"]:not(.hi):not(.win):not(.lose):not(.dim){clip-path:polygon(0 0,90% 0,74% 100%,0 100%)!important}
.vsf.xk-cf.wp-l .xk-c[data-v="b"]:not(.hi):not(.win):not(.lose):not(.dim){clip-path:polygon(92% 0,100% 0,100% 100%,76% 100%)!important}
.vsf.xk-cf.wp-r .xk-c[data-v="a"]:not(.hi):not(.win):not(.lose):not(.dim){clip-path:polygon(0 0,24% 0,8% 100%,0 100%)!important}
.vsf.xk-cf.wp-r .xk-c[data-v="b"]:not(.hi):not(.win):not(.lose):not(.dim){clip-path:polygon(26% 0,100% 0,100% 100%,10% 100%)!important}
.vsf .fight:not(.chem2) .vsb{transition:left .8s cubic-bezier(.65,0,.35,1),opacity .3s}
.vsf.wp-l .fight:not(.chem2) .vsb{left:82%!important}.vsf.wp-r .fight:not(.chem2) .vsb{left:18%!important}
.vsf.wp-l .fight:not(.chem2)>.r.idle .nm,.vsf.wp-r .fight:not(.chem2)>.l.idle .nm{opacity:0!important;transition:opacity .3s}
`;document.head.appendChild(st)})();
const VSW={k:'',t:0,i:0};
setInterval(()=>{try{const v=document.querySelector('#duel .vsf');if(!v||v.classList.contains('vsx'))return;
 const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const busy=document.hidden||(typeof curView==='function'&&curView()!=='vs')||red||v.querySelector('.hi,.win,.lose,.dim')||!v.querySelector('.fight:not(.chem2)>.l.idle,.xk-cf .xk-c[data-v]');
 if(busy){v.classList.remove('wp-l','wp-r');return}
 const d=typeof DUEL!=='undefined'&&DUEL,key=d?[d.kind||'r',d.pk||'',d.tg||'',d.t0||''].join('|'):'';
 if(VSW.k!==key){VSW.k=key;VSW.t=performance.now();VSW.i=0;v.classList.remove('wp-l','wp-r');return}
 const age=performance.now()-VSW.t;if(age<2600)return;
 const ph=Math.floor((age-2600)/2400)%2;const want=ph===0?'wp-l':'wp-r';
 if(!v.classList.contains(want)){v.classList.remove('wp-l','wp-r');v.classList.add(want)}}catch(e){}},200);

/* 12/13 David: 사람이 첫 탭으로 고를 때도 와이퍼처럼 사선이 미끄러져 고른 쪽이 넓어지게. 다시 그리기 전 두 칸의 지금 모양(와이퍼 중간이어도)을 재고, 다시 그린 뒤 그 모양에서 고른 모양으로 옮겨 감 */
function vsMorph(go){const sel='#duel .fight:not(.chem2)>.l,#duel .fight:not(.chem2)>.r,#duel .xk-cf .xk-c[data-v]',key=e=>e.classList.contains('l')?'l':e.classList.contains('r')?'r':e.dataset.v;
 if(document.querySelector('#duel .vsf.vsx .fight:not(.chem2)')){go();return}
 const old={};document.querySelectorAll(sel).forEach(e=>{const s=getComputedStyle(e);old[key(e)]=[s.clipPath,s.filter]});go();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 document.querySelectorAll(sel).forEach(e=>{const o=old[key(e)];if(!o||o[0]==='none')return;e.style.animation='none';e.style.transition='none';const s=getComputedStyle(e),tc=s.clipPath,tf=s.filter;
  e.style.clipPath=o[0];e.style.filter=o[1];void e.offsetWidth;e.style.transition='clip-path .6s cubic-bezier(.65,0,.35,1),filter .6s ease';e.style.clipPath=tc;e.style.filter=tf;
  setTimeout(()=>{if(!e.isConnected)return;e.style.transition='';e.style.clipPath='';e.style.filter=''},700)})}
