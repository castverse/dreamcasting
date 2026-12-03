/* ================= 12/2 화면 정리 묶음 =================
   배우 탭 검색창: 작품 탭과 같은 자리(맨 위 머리 영역), 같은 모양. 치는 대로 찾고, 결과는 탭 맨 위에 */
(function(){const ah=$('#acHub');if(!ah||$('#as'))return;
 ah.insertAdjacentHTML('beforebegin',`<form class="gsearch xsearch" id="as" data-act="acq" role="search"><label><span style="position:absolute;left:-9999px">배우 이름으로 찾기</span><input type="search" id="acQ" maxlength="20" placeholder="배우 이름으로 찾기" autocomplete="off"></label></form>`);
 let t=0;$('#acQ').addEventListener('input',e=>{clearTimeout(t);const v=e.target.value.trim();if(v.length===1)return;t=setTimeout(()=>{const f=$('#as');f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}))},350)})})();
(function(){const f=acRender;acRender=function(){const r=f.apply(this,arguments);const box=$('#acHub');if(!box)return r;
 box.querySelectorAll('form.ac-q').forEach(x=>x.remove());
 const res=[...box.querySelectorAll(':scope > .ac-sec')].find(s=>{const h=s.querySelector('h3');return h&&h.textContent==='찾은 배우'});if(res&&box.firstElementChild!==res)box.insertBefore(res,box.firstElementChild);
 const i=$('#acQ');if(i&&document.activeElement!==i&&i.value!==AC.q)i.value=AC.q||'';return r}})();

/* ---------- 배우 사진과 포스터는 자르지 않고 통째로(남는 자리는 같은 사진을 흐리게). VS 한판, 캐스팅 팀 사진은 예외(지금처럼 꽉 채움) ---------- */
const NC_SKIP='#duel,#cfDuel,.vsx,.hb-duel,.vsf,.team,.tm,.dk-team,.c2team,.isl-pill,.mp-row,canvas';
const ncPseudo=el=>['::before','::after'].some(x=>{const c=getComputedStyle(el,x).content;return c&&c!=='none'&&c!=='normal'});
const ncTmdb=u=>/image\.tmdb\.org\/t\/p\//.test(u||'');
function ncImg(img){if(img.dataset.nc)return;img.dataset.nc='1';if(img.closest(NC_SKIP))return;if(!ncTmdb(img.currentSrc||img.src))return;
 const p=img.parentElement;if(!p)return;const r=img.getBoundingClientRect();if(r.width&&r.width<40)return;
 if(getComputedStyle(img).objectFit!=='cover')return;
 img.classList.add('nc-img');if(ncPseudo(p))return;
 if(getComputedStyle(p).position==='static')p.style.position='relative';p.classList.add('nc-box');p.style.setProperty('--nb',`url("${(img.currentSrc||img.src).replace(/"/g,'%22')}")`)}
function ncBg(el){if(el.dataset.nc)return;el.dataset.nc='1';if(el.closest(NC_SKIP))return;const m=/url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage||'');if(!m||!ncTmdb(m[1]))return;
 const cs=getComputedStyle(el);if(cs.backgroundSize!=='cover'&&!/cover/.test(cs.background))return;if(el.offsetWidth&&el.offsetWidth<40)return;
 if(ncPseudo(el)){el.style.setProperty('background-size','contain','important');el.style.setProperty('background-repeat','no-repeat','important');el.style.setProperty('background-position','center','important');el.style.setProperty('background-color','#141414');return}
 if(cs.position==='static')el.style.position='relative';el.classList.add('nc-bg');el.style.setProperty('--nb',`url("${m[1].replace(/"/g,'%22')}")`)}
function ncScan(root){(root||document).querySelectorAll('img:not([data-nc])').forEach(i=>{if(i.complete)ncImg(i);else i.addEventListener('load',()=>ncImg(i),{once:true})});
 (root||document).querySelectorAll('[style*="background-image"]:not([data-nc])').forEach(ncBg)}
let NC_T=0;new MutationObserver(()=>{clearTimeout(NC_T);NC_T=setTimeout(()=>ncScan(document.body),120)}).observe(document.body,{childList:true,subtree:true});
setTimeout(()=>ncScan(document.body),800);

/* ---------- 12/2 화제성 지수 배지: VS 한판 1:1 대결 사진 왼쪽 위에 "화제성 87 ▲5" (서버 161_hype, hype_get) ---------- */
const HX={p:{},w:{},ask:new Set(),t:0};
(function(){if(typeof vsFace!=='function')return;const f=vsFace;vsFace=function(n){return f.apply(this,arguments).replace('<span class="face">',`<span class="face" data-hn="${esc(n||'')}">`)}})();
function hxBadge(n){const h=HX.p[n];if(!h||h.i==null)return '';const d=h.d;return `<span class="hx-b" title="화제성 지수: 최근 7일 뉴스 언급, TMDB 인기도, 위키 조회수를 합친 0~100 점수">화제성 <b>${Math.round(h.i)}</b>${d!=null&&Math.abs(d)>=1?`<i class="${d>0?'up':'dn'}">${d>0?'▲':'▼'}${Math.round(Math.abs(d))}</i>`:''}</span>`}
function hxPaint(){document.querySelectorAll('#duel .face[data-hn]').forEach(f=>{const n=f.dataset.hn;if(!(n in HX.p)){HX.ask.add(n);return}if(f.querySelector('.hx-b'))return;const b=hxBadge(n);if(b){if(getComputedStyle(f).position==='static')f.style.position='relative';f.insertAdjacentHTML('beforeend',b)}});
 /* 1:1 대결 큰 화면(.fight): 이름 바로 위에 작은 알약으로 */
 document.querySelectorAll('#duel .fight button[aria-label] .nm').forEach(nm=>{const n=nm.parentElement.getAttribute('aria-label').replace(/ 고르기$/,'');if(!(n in HX.p)){HX.ask.add(n);return}if(nm.querySelector('.hx-b'))return;const b=hxBadge(n);if(b)nm.insertAdjacentHTML('afterbegin',b.replace('class="hx-b"','class="hx-b in"'))});
 if(HX.ask.size){clearTimeout(HX.t);HX.t=setTimeout(async()=>{const names=[...HX.ask];HX.ask.clear();try{const r=await rpc('hype_get',{names,keys:[]});for(const n of names)HX.p[n]=(r&&r.p&&r.p[n])||{};hxPaint()}catch(e){}},150)}}
setInterval(()=>{if(curView()==='vs')hxPaint()},1200);

/* ---------- 12/2 기기 정보(163_device): 기기 종류, OS, 브라우저, 화면 크기, 홈 화면 앱 여부. 원본 User-Agent는 보내지 않음 ---------- */
function devInfo(){const ua=navigator.userAgent||'',uad=navigator.userAgentData;
 const ipad=/iPad/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
 const mob=(uad&&uad.mobile)||/iPhone|iPod|Android.+Mobile|Mobile Safari|Windows Phone/.test(ua);
 const tab=ipad||(/Android/.test(ua)&&!/Mobile/.test(ua))||/Tablet/.test(ua);
 const os=/iPhone|iPad|iPod/.test(ua)||ipad?'iOS':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac OS X|Macintosh/.test(ua)?'macOS':/CrOS/.test(ua)?'ChromeOS':/Linux/.test(ua)?'Linux':'기타';
 const br=/KAKAOTALK/i.test(ua)?'카카오톡':/NAVER\(inapp|NAVER/.test(ua)?'네이버앱':/Instagram/.test(ua)?'인스타그램':/FBAN|FBAV/.test(ua)?'페이스북':/SamsungBrowser/.test(ua)?'삼성 인터넷':/Edg\//.test(ua)?'Edge':/Whale/.test(ua)?'웨일':/CriOS|Chrome\//.test(ua)?'Chrome':/FxiOS|Firefox/.test(ua)?'Firefox':/Safari/.test(ua)?'Safari':'기타';
 let pwa=false;try{pwa=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){}
 let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
 return {dev:tab?'tablet':mob?'mobile':'desktop',os,br,w:Math.round(innerWidth),h:Math.round(innerHeight),dpr:Math.round((devicePixelRatio||1)*10)/10,pwa,lang:(navigator.language||'').slice(0,12),tz}}
let DEV_U='x';function devSend(){const u=USER&&USER.id||'';if(u===DEV_U)return;DEV_U=u;if(!SID)return;try{rpc('log_device',{sid:SID,d:devInfo()}).catch(()=>{})}catch(e){}}
setTimeout(devSend,2500);setInterval(devSend,15000);
/* 결과 화면 내 캐스팅 띠: 롤오버(마우스)나 탭하면 그 배우 사진을 칸 전체로 (12/2) */
(function(){const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
 const show=(row,s)=>{row.classList.add('fx');row.querySelectorAll('.mp-s').forEach(x=>x.classList.toggle('on',x===s))};
 const hide=row=>{row.classList.remove('fx');row.querySelectorAll('.mp-s.on').forEach(x=>x.classList.remove('on'))};
 if(fine){document.addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.mp-row .mp-s');if(s&&!s.classList.contains('on'))show(s.parentElement,s)});
  document.addEventListener('mouseout',e=>{const row=e.target.closest&&e.target.closest('.mp-row');if(row&&!row.contains(e.relatedTarget))hide(row)})}
 document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('.mp-row .mp-s');
  document.querySelectorAll('.mp-row.fx').forEach(r=>{if(!s||r!==s.parentElement)hide(r)});if(!s||fine)return;
  const row=s.parentElement;if(s.classList.contains('on')){const all=[...row.querySelectorAll('.mp-s')],nx=all[all.indexOf(s)+1];nx?show(row,nx):hide(row)}else show(row,s)})})();
