/* ================= 12/13 밤 David 승인: VS 연출 상태 기계(시험판, 기본 꺼짐) =================
   한 곳에서 사선 위치(s, 0~100)를 그림: 고르기 전 와이퍼, 첫 탭으로 넓히기 모두 같은 함수가 같은 규칙으로.
   - 움직임은 두 단계: 먼저 톡 튀어(짧고 빠르게, 살짝 넘침) 거리의 35%를 가고, 이어서 나머지를 미끄러지듯
   - 색은 칸 폭으로 정함: 넓어지는 쪽은 컬러, 좁아지는 쪽은 흑백과 어둡게(와이퍼 중에도 같은 규칙)
   - 확정(win, lose)부터는 기존 CSS 연출에 넘김. 확정 모양(82/74, 83.5/75.5)과 첫 탭 모양을 맞춰 두어 넘어갈 때 튀지 않음
   켜기: 주소에 ?vsx=2 (이 기기에 기억, ?vsx=0으로 끔). 배역 대결(.fight, 커플 제외)과 CF 캐스팅(.xk-cf .xk-pair, 12/22 David: 사진이 미끄러지지 않고 깜빡이며 바뀌던 것). 커플은 위아래 두 카드, 작품 광고는 포스터 한 장이라 사선이 없음. 움직임 줄이기면 끔 */
const vsxL=f=>f.querySelector(':scope>.l,:scope>.xk-c[data-v="a"]'),vsxR=f=>f.querySelector(':scope>.r,:scope>.xk-c[data-v="b"]');
const VSX={s:50,from:50,to:50,t0:0,dur:0,key:'',start:0,raf:0};window.__vsx=VSX;
function vsxOn(){try{const q=location.search;if(/[?&]vsx=0\b/.test(q))localStorage.setItem('dc_vsx2','0');else if(/[?&]vsx=2\b/.test(q))localStorage.setItem('dc_vsx2','1');return localStorage.getItem('dc_vsx2')!=='0'&&/* 12/16 밤 David: 기본으로 켬 */!matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}}
const vsxSm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const vsxBack=t=>{const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const vsxIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
/* 톡 튀고(앞 14%) 미끄러짐(나머지) */
function vsxProg(t){if(t<=0)return 0;if(t>=1)return 1;return t<.14?.35*vsxBack(t/.14):.35+.65*vsxIO((t-.14)/.86)}
function vsxLook(w){const c=vsxSm(.56,.7,w),g=1-c,b=w<.5?.55+.35*vsxSm(.18,.5,w):.9+.1*c;return `grayscale(${g.toFixed(3)}) brightness(${b.toFixed(3)})${g>.5?' contrast(1.05)':''}`}
function vsxApply(f,s){const L=vsxL(f),R=vsxR(f);if(!L||!R)return;
 /* 멈춰 있는 동안은 같은 값을 장마다 다시 쓰지 않음 */const sg=s+'|'+!!f.querySelector(':scope>.hi');if(f._vx===sg&&L._vx===f&&R._vx===f&&L.style.getPropertyValue('--vf')&&R.style.getPropertyValue('--vf')&&f.style.getPropertyValue('--vsbx'))return;f._vx=sg;L._vx=R._vx=f;
 const k=8-4*Math.min(1,Math.abs(s-50)/28),p=x=>Math.max(-5,Math.min(105,x)).toFixed(2)+'%';
 L.style.setProperty('--vc',`polygon(0 0,${p(s+k-1)} 0,${p(s-k-1)} 100%,0 100%)`);R.style.setProperty('--vc',`polygon(${p(s+k+1)} 0,100% 0,100% 100%,${p(s-k+1)} 100%)`);
 L.style.setProperty('--vf',vsxLook(s/100));R.style.setProperty('--vf',vsxLook(1-s/100));
 L.style.setProperty('--vno',s<30?'0':'1');R.style.setProperty('--vno',s>70?'0':'1');
 const hi=!!f.querySelector(':scope>.hi');f.style.setProperty('--wlc',`polygon(${p(s+k-.4)} 0,${p(s+k+.4)} 0,${p(s-k+.4)} 100%,${p(s-k-.4)} 100%)`);f.style.setProperty('--wlo',hi?'1':'0');f.style.setProperty('--vsbx',s.toFixed(2)+'%')}
function vsxTick(now){VSX.raf=0;const v=document.querySelector('#duel .vsf');if(!v||!vsxOn()||document.hidden||(typeof curView==='function'&&curView()!=='vs')){if(v)v.classList.remove('vsx');return}
 const f=v.querySelector('.fight:not(.chem2),.xk-pair');if(!f){v.classList.remove('vsx');VSX.raf=requestAnimationFrame(vsxTick);return}
 const d=typeof DUEL!=='undefined'&&DUEL;
 v.classList.add('vsx');v.classList.remove('wp-l','wp-r');
 /* 다음 대결을 받는 동안(DUEL 없음)은 하던 움직임을 이어 감. 등장 연출이 옛 사진에서 다시 돌지 않게 */const key=d?[d.kind||'r',d.pk||'',d.tg||'',d.t0||''].join('|'):VSX.key;
 if(key!==VSX.key){VSX.key=key;VSX.s=VSX.from=VSX.to=50;VSX.t0=now;VSX.dur=0;VSX.start=now+2600;VSX.k0=now;f.classList.remove('vsxr')}
 /* 등장 연출(.intro, 2초 CSS)이 끝나면 이어받음 */ if(now-(VSX.k0||0)>2050)f.classList.add('vsxr');
 const L=vsxL(f),R=vsxR(f);
 if(!L||!R||f.querySelector(':scope>.win,:scope>.lose')){VSX.raf=requestAnimationFrame(vsxTick);return}
 let to,dur;if(L.classList.contains('hi')){to=78;dur=620}else if(R.classList.contains('hi')){to=22;dur=620}else if(now<VSX.start){to=50;dur=500}else{to=Math.floor((now-VSX.start)/2400)%2?24:76;dur=1150}
 if(to!==VSX.to){VSX.from=VSX.s;VSX.to=to;VSX.t0=now;VSX.dur=dur}
 VSX.s=VSX.dur?VSX.from+(VSX.to-VSX.from)*vsxProg((now-VSX.t0)/VSX.dur):VSX.to;vsxApply(f,VSX.s);
 VSX.raf=requestAnimationFrame(vsxTick)}
/* 12/22: 첫 탭으로 다시 그린 첫 한 장이 기본 모양으로 나와 사선이 튀던 것. 그리자마자 같은 자리에서 이어 그림 */
{const _rd=renderDuel;renderDuel=function(...a){const r=_rd.apply(this,a);if(VSX.raf){cancelAnimationFrame(VSX.raf);VSX.raf=0;try{vsxTick(performance.now())}catch(e){}}return r}}
setInterval(()=>{if(!VSX.raf&&vsxOn()&&document.querySelector('#duel .vsf .fight:not(.chem2),#duel .vsf.xk-cf .xk-pair'))VSX.raf=requestAnimationFrame(vsxTick)},300);
(function(){const st=document.createElement('style');st.textContent=`
.vsf.vsx .fight.vsxr:not(.chem2)>.l:not(.win):not(.lose),.vsf.vsx .fight.vsxr:not(.chem2)>.r:not(.win):not(.lose){clip-path:var(--vc)!important;filter:var(--vf)!important;animation:none!important;transition:none!important}
.vsf.vsx .fight.vsxr:not(.chem2)>.l:not(.win):not(.lose) .ph,.vsf.vsx .fight.vsxr:not(.chem2)>.r:not(.win):not(.lose) .ph{filter:none!important}
.vsf.vsx .fight.vsxr:not(.chem2)>.l:not(.win):not(.lose) .nm,.vsf.vsx .fight.vsxr:not(.chem2)>.r:not(.win):not(.lose) .nm{opacity:var(--vno)!important;transition:opacity .25s!important}
.vsf.vsx .fight.vsxr:not(.chem2):not(:has(.win)):not(:has(.lose)) .vsb{left:var(--vsbx)!important;transition:none!important}
.vsf.vsx .fight.vsxr:not(.chem2):not(:has(.win)):not(:has(.lose)) .wl{opacity:var(--wlo)!important;clip-path:var(--wlc)!important;animation:none!important;transition:opacity .2s!important}
#duel .vsf.vsx.xk-cf .vsxr>.xk-c:not(.win):not(.lose){clip-path:var(--vc)!important;filter:var(--vf)!important;animation:none!important;transition:none!important}
#duel .vsf.vsx.xk-cf .vsxr>.xk-c:not(.win):not(.lose) .xk-ph{filter:none!important}
#duel .vsf.vsx.xk-cf .vsxr>.xk-c:not(.win):not(.lose) .xk-nm{opacity:var(--vno)!important;transition:opacity .25s!important}
#duel .vsf.vsx.xk-cf .vsxr:not(:has(.win)) .xk-vs{left:var(--vsbx)!important;transition:none!important}
`;document.head.appendChild(st)})();
