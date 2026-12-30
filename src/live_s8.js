/* @load 20261228-0700 사선 칸(12/28 David "a 안으로 하자. 나머지도 모두 추천안대로", 시안 52번). 데스크탑 화면만.
   화면을 8도 사선 칸으로 나누고, 칸을 누르면 그 칸이 넓어지고 옆 칸이 좁아짐. 글자는 똑바로 두고 줄의 시작 자리만 사선을 따라감.
   이 파일: 칸과 버튼의 공통 부분, 내 최애. 배역 투표는 live_s8a.js, 배우와 나는 live_s8b.js, 아카이브는 live_s8c.js.
   규칙은 docs/rules/2026-12-28-diagonal.md. 끄기 ?s8=0(기기에 기억), 모두 끄기 S8_ON=false */
var S8_ON=true;
const S8={open:{},ws:null,k:'',hot:0,over:false,on:(()=>{try{const q=/[?&]s8=([01])/.exec(location.search);if(q)localStorage.setItem('dc_s8',q[1]);return S8_ON&&localStorage.getItem('dc_s8')!=='0'}catch(e){return S8_ON}})()};
const S8_T=.1405;/* tan 8도 */
const s8Hh=()=>DT.H-(DT.hh||64),s8S=()=>s8Hh()*S8_T,s8U=()=>Math.min(DT.W/1440,s8Hh()/796);
const s8Calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const s8Attr=o=>Object.entries(o||{}).map(([k,v])=>v==null||v===''?'':` data-${k}="${esc(String(v))}"`).join('');
/* 버튼: m 주황 주 버튼, k 주황 바탕 위 검은 버튼. a는 S8A에 적은 동작 */
const s8B=(t,a,c,o)=>`<button type="button" class="s8-b${c?' '+c:''}" data-s8a="${a}"${s8Attr(o)}><span>${esc(t)}</span></button>`;
const s8L=(t,a,o)=>`<button type="button" class="s8-l" data-s8a="${a}"${s8Attr(o)}>${esc(t)}</button>`;
/* 예전 데스크탑 버튼(dt-b1, dt-b4) 글을 사선 버튼으로 */
const s8Re=h=>String(h||'').replace(/<button([^>]*?)class="dt-b([14])"([^>]*)>([^<]*)<\/button>/g,(m,a,n,b,t)=>`<button${a}class="s8-b${n==='1'?' m':''}"${b}><span>${t}</span></button>`);
/* 사진: 칸 폭이 바뀔 때마다 얼굴이 보이는 자리 가운데에 오도록 s8Fit이 자리를 정함. at 얼굴 가운데 높이(0~1), h 사진 칸 높이(0~1) */
function s8Ph(u,o){o=o||{};if(!u)return '';const p=pfPath(u),f=p&&PF.f[p];if(p&&!(p in PF.f))pfAsk(p);const fa=f&&f[0]?f[0]/f[1]:o.land?16/9:2/3,H=s8Hh()*(o.h||1),need=Math.max(H*fa,(o.w||600)*s8U())*Math.min(devicePixelRatio/DT.k||1,2);
 return `<img class="s8-im nc-keep${o.c?' '+o.c:''}" src="${esc(p?pfSized(hiRes(u),need,f&&f[0]||0,fa>1):u)}" alt="${esc(o.al||'')}" draggable="false" decoding="async"${o.fb?` onerror="this.onerror=null;delete this.dataset.f;this.src='${esc(o.fb)}'"`:''} data-h="${o.h||1}" data-at="${o.at||.36}"${o.ho?` data-ho="${o.ho}"`:''}${f&&f[5]>0?` data-f="${[fa.toFixed(4),f[2]+f[4]/2,f[3]+f[5]/2,f[5]].join()}"`:o.land?' data-f="1.7778,,,"':o.pst?' data-f="0.6667,0.5,0.27,"':''}>`}
function s8Fit(im,w,on){const H=s8Hh(),S=s8S(),hh=on&&im.dataset.ho||im.dataset.h,h=H*hh,F=(im.dataset.f||'').split(',').map(Number),ar=F[0]>0&&im.dataset.f?F[0]:im.naturalWidth?im.naturalWidth/im.naturalHeight:2/3,cx=F[1]||.5,cy=F[2]||(ar>1?.5:.3),fh=F[3]||0,at=+im.dataset.at;
 let ih=Math.max(h,w/ar);if(fh)ih=Math.max(ih,Math.min(h*1.3,h*.3/fh));const iw=ih*ar,mid=w/2+S*(.5-at*h/H),l=Math.min(0,Math.max(w-iw,mid-cx*iw)),t=Math.min(0,Math.max(h-ih,at*h-cy*ih));
 const s=im.style;s.width=iw+'px';s.height=ih+'px';s.left=l+'px';s.top=t+'px';if(im.classList.contains('tp'))s.clipPath=`inset(0 0 ${Math.max(0,t+ih-h).toFixed(1)}px 0)`}
/* 줄 묶음: 아이 하나하나의 시작 자리가 사선을 따라감. y 위에서, b 아래에서(796 기준) */
const s8Fl=(y,w,L,c,b)=>`<div class="s8-fl${c?' '+c:''}" style="width:calc(var(--q)*${w})"${b!=null?` data-b="${b}"`:` data-y="${y}"`}>${L.filter(Boolean).map(x=>/^<(div|h1|h2|p|ul|form|section)/.test(x)?x:`<div>${x}</div>`).join('')}</div>`;
function s8Slant(fl){const H=s8Hh(),S=s8S(),V=H/796,p=26*s8U(),P=fl.closest('.s8-p'),first=P.dataset.p==='0';const h=fl.offsetHeight,top=fl.dataset.b!=null?H-fl.dataset.b*V-h:fl.dataset.y*V;fl.style.top=top+'px';
 const x0=parseFloat(P.style.left)||0;for(const e of fl.children)e.style.transform=`translateX(${(first?S+p:Math.max(18-x0,S*(1-Math.min(H,top+e.offsetTop+e.offsetHeight/2)/H)+p)).toFixed(1)}px)`}
/* 닫힌 칸 글도 한 줄씩 사선을 따라감 */
function s8SlantC(b){const H=s8Hh(),S=s8S(),p=24*s8U(),y0=b.offsetTop;for(const e of b.children)if(e.offsetHeight)e.style.transform=`translateX(${(S*(1-(y0+e.offsetTop+e.offsetHeight/2)/H)+p).toFixed(1)}px)`}
/* 칸 하나: cl 닫혔을 때(칸 전체가 버튼), op 열렸을 때, ba 늘 보이는 바탕 */
const s8P=(i,o)=>`<section class="s8-p${o.c?' '+o.c:''}" data-p="${i}" aria-label="${esc(o.l||'')}">${o.ba||''}${o.cl!=null?`<button type="button" class="s8-cl" data-s8="${i}" aria-label="${esc((o.l||'')+' 열기')}">${o.cl}</button>`:''}${o.op!=null?`<div class="s8-op">${o.op}</div>`:''}${o.nk?'':'<i class="s8-bv" aria-hidden="true"></i>'}</section>`;
const s8Wrap=(c,h)=>`<div class="s8 ${c}">${h}</div>`;
/* 지금 열린 칸의 폭대로 놓음. 폭은 1440 기준, 마지막 칸은 화면 끝까지 */
function s8Lay(ws,op,still){const R=document.querySelector('#dtM>.s8');if(!R)return;const P=[...R.querySelectorAll(':scope>.s8-p')],W=DT.W,S=s8S(),k=W/1440;let x=0;R.classList.toggle('st',!!still);R.classList.toggle('opn',op>0);if(F6_ON&&R.classList.contains('fav'))s8FavLay(P,ws,op);
 P.forEach((e,i)=>{const last=i===P.length-1,w=last?W+S-x:ws[i]*k,o=Math.max(0,w+S-(last||w<8?0:5));e.style.left=(x-S)+'px';e.style.width=o+'px';e.style.visibility=w>1?'':'hidden';e.classList.toggle('in',i===op);const c=e.querySelector(':scope>.s8-cl');if(c){c.tabIndex=i===op?-1:0;c.setAttribute('aria-expanded',i===op)}e.querySelectorAll(':scope>.s8-im').forEach(m=>s8Fit(m,o,i===op));x+=w});R.querySelectorAll('.s8-im.fx').forEach(m=>s8Fit(m,m.parentNode.offsetWidth));
 R.querySelectorAll('.s8-fl').forEach(s8Slant);R.querySelectorAll('.s8-mt,.s8-ft,.s8-ct').forEach(s8SlantC);if(still){void R.offsetWidth;R.classList.remove('st')}}
/* dtPaint가 화면을 그린 뒤: 새로 그렸으면 바로, 열린 칸이 바뀌었으면 미끄러지며 */
function s8After(){const m=document.getElementById('dtM'),V=S8V[DT.v],R=m&&m.querySelector(':scope>.s8');if(R&&V&&V.lay){S8.ws=null;S8.k='';V.lay(R);return}if(!R||!V||!V.ws){S8.ws=null;S8.k='';return}
 const op=V.op?V.op():0,ws=V.ws(op),k=m.dataset.k,g=[ws.join(),op,DT.W,DT.H].join('|');if(R._g===g)return;const fresh=!R._g,was=S8.k===k&&S8.sz===DT.W+'x'+DT.H&&S8.ws;R._g=g;
 if(fresh){R.querySelectorAll('.s8-im').forEach(i=>{if(!i.complete&&!i.dataset.f)i.addEventListener('load',()=>s8Fit(i,i.parentNode.offsetWidth),{once:true})});if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>R.querySelectorAll('.s8-fl').forEach(s8Slant))}
 if(fresh&&was&&was.g!==ws.join()+op)s8Lay(was.ws,was.op,true);
 s8Lay(ws,op,fresh&&!(was&&was.g!==ws.join()+op));S8.ws={ws,op,g:ws.join()+op};S8.k=k;S8.sz=DT.W+'x'+DT.H;if(V.then)V.then(R,fresh)}
function s8Open(i){const V=S8V[DT.v];if(!V||!V.go)return;V.go(i);dtPaint();try{track('s8_open',{m:{v:DT.v,i}})}catch(e){}}
/* 고른 사진이 다른 칸으로 날아감 */
function s8Fly(u,from,to){if(!u||!from||!to||s8Calm())return;const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),f=document.createElement('i'),k=DT.k>1?DT.k:1;f.className='s8-fly';f.style.cssText=`background-image:url("${String(u).replace(/"/g,'%22')}");left:${a.left*k}px;top:${(a.top-0)*k}px;width:${a.width*k}px;height:${Math.min(a.height,a.width)*k}px`;dtEl().appendChild(f);void f.offsetWidth;
 f.style.transform=`translate(${(b.left+b.width/2-a.left-a.width/2)*k}px,${(b.top+b.height*.7-a.top-Math.min(a.height,a.width)/2)*k}px) skewX(-8deg) scale(.12)`;f.style.opacity='.2';setTimeout(()=>f.remove(),700)}
const S8A={};

/* ---------- 내 최애: 큰 사진 옆에 지금, 상상, 함께, 깊이, 간직(가끔). 글과 동작은 live_desk.js의 dtFavHTML 그대로 ---------- */
S8V.fav={L:[],op(){const L=S8V.fav.L,k=S8.open['fav'+f5Id(F5.cur)],i=L.findIndex(x=>x.id===k);return L.length?(i<0?(L.findIndex(x=>x.id==='if')+1||1):i+1):0},
 ws(op){const n=S8V.fav.L.length,a=dtTall()?500:470,c=F6_ON?86:100;return [a,...Array.from({length:n},(_,i)=>i+1===op?1440-a-c*(n-1):c)]},
 go(i){const x=S8V.fav.L[i-1];if(x)S8.open['fav'+f5Id(F5.cur)]=x.id}};
function s8FavIm(id,x,s,d){const a=x.k==='a',M=d.mine||[],po=o=>o?f5Po(o.pic||o.po):'';
 if(id==='now'){const n=s.nw&&s.nw[s.n%s.nw.length],w=n&&(n.names||[])[0];return n&&w&&!(a&&w===d.label)?c2Ph(w):a?f5Face(x,d,1):f5Po(d.po)}
 if(id==='if'){const r=(d.today||[])[s.r];if(!r||!r.rp)return '';if(a)return po(r);const c=s.pick&&s.pick.rp===r.rp?s.pick:(r.cands||[])[(s.c[r.rp]||0)%Math.max(1,(r.cands||[]).length)];return c?c2Ph(c.name):''}
 if(id==='with'){const O=d.others||[],o=O[s.o%Math.max(1,O.length)];return (M.length||s.ans)&&o?(a?po(o):c2Ph((o[0]||{}).name)):''}
 if(id==='deep'){const r=(d.roles||[])[s.f]||(d.roles||[])[0];return po(r)}
 if(id==='near'&&d.near)return a?c2Ph(d.near.name):f5Po(d.near.po);return ''}
/* 글과 버튼의 높이를 먼저 재고 남는 자리에 사진을 놓음: 버튼은 늘 화면 아래에서 32px 넘게 떨어짐(12/29 David) */
function s8FavLay(P,ws,op){const H=s8Hh(),S=s8S(),V=H/796,w=(ws[op]||ws[1])*DT.W/1440+S,bot=Math.max(46*(DT.k||1),50*V),gap=Math.max(30*V,28*(DT.k||1));
 P.forEach((e,i)=>{const f=i&&e.querySelector('.s8-fl');if(!f)return;const im=e.querySelector(':scope>.s8-im.tp'),kp=e.querySelector('.s8-kp'),h=f.offsetHeight,mx=H-bot-h;
  if(im){const ph=Math.max(H*.2,Math.min(mx-gap,Math.max(H*.44,/^1\.[2-9]/.test(im.dataset.f||'')?w/1.5:/^0\.6667,0\.5,0\.27,$/.test(im.dataset.f||'')?w/1.05:H*.6)));im.dataset.h=(ph/H).toFixed(4);f.dataset.y=(ph+gap)/V;e.style.setProperty('--ph',ph+'px');e.style.setProperty('--cy',Math.min(1,ph/H).toFixed(3))}
  else f.dataset.y=Math.max(0,Math.min(mx,kp?kp.offsetTop+kp.offsetHeight+gap:150*V))/V})}
/* 작품 속 모습 사진을 못 받으면 포스터로 */
function s8FavFb(id,s,d){const r=id==='if'?(d.today||[])[s.r]:id==='deep'?(d.roles||[])[s.f]||(d.roles||[])[0]:null;return r&&r.pic&&r.po?f5Po(r.po):''}
function s8Fav(F){const x=F5.cur;if(!x)return F();const s=f5S(x),d=s.d||{},a=x.k==='a',nm=f5Nm(x.label),L=[],rw=dtRow;
 let h='';dtRow=(k,t,p,b,id)=>{L.push({k,t,p,b,id:id||'now'});return ''};try{h=F()}finally{dtRow=rw}
 S8V.fav.L=L;if(DT.at){if(L.some(y=>y.id===DT.at))S8.open['fav'+f5Id(x)]=DT.at;DT.at=''}else if(!S8.open['fav'+f5Id(x)]&&s.d&&typeof f5First==='function')S8.open['fav'+f5Id(x)]=f5First(s);
 const G=F6_ON&&s.d?f6Pics(x,s,s.d):null;
 const nav=((h.match(/<nav class="dt-fl"[\s\S]*?<\/nav>/)||[''])[0]).replace('dt-fl','s8-fv'),u=G?G.left:s.d?(a?f5Face(x,d,0):f5Po(d.po)):a?c2Ph(x.label):'',M=d.mine||[],bk=/aria-label="온 길"/.test(nav);
 const p0=s8P(0,{c:'z',l:nm,ba:(u?s8Ph(u,{al:x.label,w:470,at:a?.38:.45}):'')+'<i class="s8-sh" aria-hidden="true"></i>',nk:1,op:s8Fl(0,350,[`<p class="s8-k">${bk?(a?'이어진 배우':'이어진 작품'):'내 최애'}</p>`,`<h1 class="s8-n1" style="${dtFs(nm)}">${esc(nm)}</h1>`,nav],'',22)});
 const pn=L.map((y,i)=>{const g=G&&G[y.id],im=g?g.u:G&&y.id!=='near'&&(a||y.id!=='if')?'':s8FavIm(y.id,x,s,d),keep=y.id==='keep',deep=y.id==='deep';let top='';
  if(keep&&M.length){const n=Math.min(8,M.length),rw=n>4?2:1;top=`<div class="s8-kp r${rw}">${M.slice(0,8).map(m=>`<span><img class="nc-keep" src="${esc(a?f5Po(m.po,'w500'):c2Ph(m.name))}" alt="" loading="lazy">${''}</span>`).join('')}</div>`}
  else if(im)top=s8Ph(im,{h:.58,w:g&&g.land?1100:680,at:.42,c:'tp',al:g&&g.t?`《${g.t}》 ${g.w||'장면'}`:g&&g.nm?f5Nm(g.nm):'',fb:g?'':s8FavFb(y.id,s,d),land:g&&g.land,pst:g&&g.w==='포스터'})+(g&&g.t?`<small class="s8-cp">《${esc(g.t)}》${g.w?' '+g.w:''}</small>`:g&&g.nm?`<small class="s8-cp">${esc(f5Nm(g.nm))}</small>`:'');
  const bt=s8Re(y.b),sub=s8Re(y.p);
  return s8P(i+1,{c:'key'+(im||top?'':' nt'),l:y.k,ba:keep&&M.length?'':top,cl:`<b>${esc(y.k)}</b>${keep&&M.length?`<em>${M.length}</em>`:''}`,op:(keep&&M.length?top:'')+s8Fl(im||top?484:150,430,[im||top?'':`<p class="s8-k">${esc(y.k)}</p>`,`<h2 class="s8-h${String(y.t).replace(/<[^>]+>/g,'').length>22?' sm':''}">${y.t}</h2>`,...(deep?s8Sp(sub):[sub?`<div class="s8-s">${sub}</div>`:'']),bt?`<div class="s8-bt">${bt}</div>`:''])})}).join('');
 return s8Wrap('fav',p0+pn)}
/* 깊이 칸: 배역 고르는 줄과 설명을 따로 한 줄씩 */
function s8Sp(h){const m=/^(<nav[\s\S]*?<\/nav>)([\s\S]*)$/.exec(h);return m?[m[2]?`<div class="s8-s">${m[2]}</div>`:'',`<div class="s8-ro">${m[1]}</div>`]:[`<div class="s8-s">${h}</div>`]}

if(S8.on){
 {const f=dtFavHTML;dtFavHTML=function(){return s8Fav(f)}}
 {const f=dtPaint;dtPaint=function(){f.apply(this,arguments);if(!DT.on)return;try{s8After()}catch(e){console.warn('s8',e)}}}
 /* 어울려요를 누르면 사진이 간직 칸으로 날아가고, 다른 팬 칸이 열림 */
 {const f=dtFavAct;dtFavAct=async function(a,b){const x=F5.cur;if(a!=='fyes'||!x)return f.apply(this,arguments);const m=document.getElementById('dtM'),L=S8V.fav.L,at=id=>m.querySelector(`.s8-p[data-p="${L.findIndex(y=>y.id===id)+1}"]`),i=at('if'),im=i&&i.querySelector('.s8-im'),n=((f5S(x).d||{}).mine||[]).length;s8Fly(im&&im.src,i,at('keep'));
   await f.apply(this,arguments);if(f5Id(F5.cur)===f5Id(x)&&((f5S(x).d||{}).mine||[]).length>=n&&L.some(y=>y.id==='with'))setTimeout(()=>{if(DT.v==='fav'&&f5Id(F5.cur)===f5Id(x)){S8.open['fav'+f5Id(x)]='with';dtPaint()}},620)}}
 document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('#dt [data-s8],#dt [data-s8a]');if(!c)return;e.preventDefault();if(c.dataset.s8!=null){s8Open(+c.dataset.s8);return}const f=S8A[c.dataset.s8a];if(f)Promise.resolve(f(c)).then(()=>dtPaint()).catch(x=>console.warn('s8',x))});}
