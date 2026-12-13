/* ================= 12/12 David 승인: 출시 전 화면 정리 (로드맵 feature-roadmap-2026-12-12.md 1장) =================
   핵심 네 가지(캐스팅 투표, VS 한판, 촉, 리그)를 앞세우고, 데이터 해자와 겹치는 집계 화면, 중복 입구를 접음.
   되돌릴 때는 TRIM의 해당 값을 false로. 지운 기능은 없고 숨기거나 입구만 닫음 */
const TRIM={fire1:1,rank:1,cf1:1,aiBattle:1,direct:1,fanwall:1,aggr:1};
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
