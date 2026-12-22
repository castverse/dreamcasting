/* ================= 12/2 화면 정리 묶음 =================
   배우 탭 검색창: 작품 탭과 같은 자리(맨 위 머리 영역), 같은 모양. 치는 대로 찾고, 결과는 탭 맨 위에 */
(function(){const ah=$('#acHub');if(!ah||$('#as'))return;
 ah.insertAdjacentHTML('beforebegin',`<form class="gsearch xsearch" id="as" data-act="acq" role="search"><label><span style="position:absolute;left:-9999px">배우 이름으로 찾기</span><input type="search" id="acQ" maxlength="20" placeholder="배우 이름으로 찾기" autocomplete="off"></label></form>`);
 let t=0;$('#acQ').addEventListener('input',e=>{clearTimeout(t);const v=e.target.value.trim();if(v.length===1)return;t=setTimeout(()=>{const f=$('#as');f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}))},350)})})();
(function(){const f=acRender;acRender=function(){const r=f.apply(this,arguments);const box=$('#acHub');if(!box)return r;
 box.querySelectorAll('form.ac-q').forEach(x=>x.remove());
 const res=[...box.querySelectorAll(':scope > .ac-sec')].find(s=>{const h=s.querySelector('h3');return h&&h.textContent==='찾은 배우'});if(res&&box.firstElementChild!==res)box.insertBefore(res,box.firstElementChild);
 const i=$('#acQ');if(i&&document.activeElement!==i&&i.value!==AC.q)i.value=AC.q||'';return r}})();

/* 사진 자르기와 크기는 live_photo.js(12/2 사진 연출 원칙)가 맡음 */

/* ---------- 12/2 화제성 지수 배지: VS 한판 1:1 대결 사진 왼쪽 위에 "화제성 87 ▲5" (서버 161_hype, hype_get) ---------- */
const HX={p:{},w:{},ask:new Set(),t:0};
(function(){if(typeof vsFace!=='function')return;const f=vsFace;vsFace=function(n){return f.apply(this,arguments).replace('<span class="face">',`<span class="face" data-hn="${esc(n||'')}">`)}})();
/* 12/6 결정(시안 "캐스트버스 화제성 아이콘 시안" E): 화제성은 숫자 대신 5단계 아이콘만(글자 없음, 화면 읽기용 aria-label만). 숫자는 내부 집계와 순위에만 씀
   0~19 얼음(눈꽃), 20~44 휴화산, 45~69 연기, 70~89 용암, 90~100 폭발. 목록에서는 still로 멈춤 */
/* 12/6 David 결정(시안 C): 화제성은 온도 막대 아이콘 5단계. 숫자와 글자 없이 막대가 차오르고 색이 차가운 하늘색에서 주황, 빨강, 핑크로. 맨 위 단계는 막대 끝에 불꽃 */
const HXT=[[20,'ice','차가움'],[45,'dor','미지근함'],[70,'smk','따뜻함'],[90,'lava','뜨거움'],[1e9,'boom','펄펄 끓음']];
const HXC={ice:'#9FD8FF',dor:'#FFB067',smk:'#FF8A3D',lava:'#FF4F2B',boom:'#FF4F7B'},HXF={ice:4,dor:9,smk:14,lava:19,boom:20};
function hxSvg(k){const c=HXC[k],h=HXF[k],top=29-h;return `<rect x="16" y="6" width="8" height="22" rx="4" class="hx-tube"/>${k==='boom'?`<rect x="16" y="8" width="8" height="20" rx="4" fill="${c}"/>`:`<rect x="18" y="${top}" width="4" height="${h}" rx="2" fill="${c}" class="hx-fill"/>`}<circle cx="20" cy="30" r="6" fill="${c}"/>${k==='boom'?`<path class="hx-fl" d="M20 0.5c-2 2-3.5 3.6-3.5 5.6a3.5 3.5 0 0 0 7 0c0-2-1.5-3.6-3.5-5.6z" fill="#FFD43A"/>`:''}`}
const HXS={};
function hxTier(i){const v=+i;if(!isFinite(v))return null;return HXT.find(t=>v<t[0])}
function hxIcon(i,still,sz){const t=hxTier(i);if(!t)return '';return `<span class="hxi hx-${t[1]}${still?' still':''}"${sz?` style="--hs:${sz}px"`:''} role="img" aria-label="화제성 ${t[2]}"><svg viewBox="0 0 40 40" aria-hidden="true">${hxSvg(t[1])}</svg></span>`}
function hxBadge(n){const h=HX.p[n];if(!h||h.i==null)return '';return `<span class="hx-b">${hxIcon(h.i)}</span>`}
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
 const SK=+document.documentElement.dataset.k||1;/* live_scale.js 배율을 되돌려 실제 창 크기로 */
 return {dev:tab?'tablet':mob?'mobile':'desktop',os,br,w:Math.round(innerWidth*SK),h:Math.round(innerHeight*SK),dpr:Math.round((devicePixelRatio||1)/(tab||mob?1:SK)*10)/10,pwa,lang:(navigator.language||'').slice(0,12),tz}}
let DEV_U='x';function devSend(){const u=USER&&USER.id||'';if(u===DEV_U)return;DEV_U=u;if(!SID)return;try{rpc('log_device',{sid:SID,d:devInfo()}).catch(()=>{})}catch(e){}}
setTimeout(devSend,2500);setInterval(devSend,15000);
/* 결과 화면 내 캐스팅 띠: 롤오버(마우스)나 탭하면 그 배우 사진을 칸 전체로 (12/2) */
(function(){const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
 const show=(row,s)=>{row.classList.add('fx');row.querySelectorAll('.mp-s').forEach(x=>x.classList.toggle('on',x===s))};
 const hide=row=>{row.classList.remove('fx');row.querySelectorAll('.mp-s.on').forEach(x=>x.classList.remove('on'))};
 if(fine){document.addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.mp-row .mp-s');if(s&&!s.classList.contains('on'))show(s.parentElement,s)});
  document.addEventListener('mouseout',e=>{const row=e.target.closest&&e.target.closest('.mp-row');if(row&&!row.contains(e.relatedTarget))hide(row)})}
 /* 12/21 David: 사진을 누르면 이름을 누른 것과 같이 그 배우 페이지로(예전엔 누르면 사진만 커졌음). 배역 줄의 사진도 같음 */
 const go=e=>{const s=e.target.closest&&e.target.closest('.mp-row .mp-s[data-n],.mp-roles .mr .ph[data-n]');if(!s)return;e.preventDefault();e.stopPropagation();if(typeof opLocked==='function'&&opLocked()){e.stopImmediatePropagation();if(typeof opToast==='function')opToast('배우 페이지');return}track&&track('result_actor',{m:{k:s.classList.contains('mp-s')?'strip':'row'}});hashGo('a/'+encodeURIComponent(s.dataset.n+(s.dataset.p?'~'+s.dataset.p:'')))};
 addEventListener('click',go,true);addEventListener('keydown',e=>{if(e.key==='Enter')go(e)},true)})();
