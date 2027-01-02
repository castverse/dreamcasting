/* @load 20261229-0600 필모 전체 보기, 데스크탑(12/29 David "A안 배역 이름 목록", 시안 61번). 팝업 없이 배우 페이지 자리에서 열림.
   왼쪽 배우 사진과 고른 작품의 포스터, 오른쪽에 배역 이름을 크게 적은 목록. 줄에 마우스를 올리면 포스터가 바뀌고 누르면 작품 페이지로.
   휴대폰은 예전 팝업 시트 그대로(live_ap2.js ap2FilmSheet). 규칙은 docs/rules/2026-12-29-film-desktop.md. 끄기 FM_ON=false */
var FM_ON=true;
const FM={pid:0,k:'all',cur:'',top:0,L:[],G:null,raf:0,ht:0,at:0};
const fmOn=()=>FM_ON&&!!FM.pid&&typeof PAGE!=='undefined'&&!!PAGE&&+PAGE.pid===FM.pid;
const FM_KD={'영화':'movie','드라마':'tv'},FM_NF={music:'공연 실황',doc:'다큐'};
const fmKey=w=>(FM_KD[w.type]||'tv')+':'+w.id;
/* 배역 이름: 한글 이름, 없으면 한국어 읽기, 그래도 없으면 원래 이름 */
const FM_SELF=/^(출연|게스트|진행|진행자|MC|호스트)$/;
function fmRole(w){const c=crClean(w.ch);return !c||FM_SELF.test(c)||w.ol==='ko'&&/[\u4e00-\u9fff]/.test(c)&&!/[가-힣]/.test(c)?'':w.chk&&!/[가-힣]/.test(c)?w.chk:chS(c)||c}
/* 기사로만 확인된 출연 보도는 credRoll이 거른 줄을 그대로 씀 */
function fmUp(){return [...document.querySelectorAll('#cred .cr-pg:first-child .cr-up')].map((e,i)=>{const a=e.querySelector('a'),b=e.querySelector('b'),s=e.querySelector('span');return {up:1,key:'up:'+i,y:9999,t:b?b.textContent:'',r:s?s.textContent.replace(/ 역$/,''):'',u:a?a.href:'',src:a?a.textContent:''}})}
function fmAll(){const f=(w,e)=>{const y=+w.year||0;return {w,key:fmKey(w),y:y||(+w.votes>0?0:9999),t:w.title,r:e?'':fmRole(w),kd:e?'etc':FM_KD[w.type]||'tv',nf:e||FM_SELF.test(crClean(w.ch))?FM_NF[w.nf]||'본인 출연':''}},s=L=>L.sort((a,b)=>b.y-a.y),ok=w=>w&&w.title;
 return {W:s((PAGE.works||[]).filter(ok).map(w=>f(w))),E:s((PAGE.etcWorks||[]).filter(ok).map(w=>f(w,1))),U:fmUp()}}
const fmDec=x=>x.y>1900&&x.y<9999?Math.floor(x.y/10)*10:0;
function fmList(A){return FM.k==='etc'?A.E:FM.k==='all'?A.U.concat(A.W):A.W.filter(x=>x.kd===FM.k)}
const fmYr=x=>x.y===9999?'예정':x.y||'';
const fmBig=x=>x.r||x.t,fmSub=x=>x.up?`${x.r?`《${x.t}》, `:''}출연 보도`:x.nf||(x.r?x.t:'배역 이름 확인 중');
function fmHTML(){const nm=dnS(PAGE.name),died=!!PAGE.died,life=died&&typeof memLife==='function'?memLife():'',ph=(AP2.ph.length?AP2.ph:[PAGE.photo].filter(Boolean))[0],A=fmAll(),L=FM.L=fmList(A),ys=A.W.map(x=>x.y).filter(y=>y>1900&&y<=NOW_Y),ds=[...new Set(L.map(fmDec))].filter(Boolean),tl=dtTall(),n=k=>A.W.filter(x=>x.kd===k).length;
 const fs=[['all','전체',1],['tv','드라마',n('tv')],['movie','영화',n('movie')],['etc','그 밖의 출연',A.E.length]].filter(x=>x[2]),bt=(a,o,t,on)=>`<button type="button" class="s8-b fm-k" data-s8a="${a}"${s8Attr(o)} aria-pressed="${on}"><span>${esc(t)}</span></button>`;
 return `<div class="s8 fm${died?' mem':''}">`+s8P(0,{c:'z',l:nm+' 사진',nk:1,ba:(ph?s8Ph(ph,{al:nm,w:560,at:.36,h:tl?.52:1}):'')+'<i class="fm-sh" aria-hidden="true"></i>',op:s8Fl(0,300,[`<h1 class="s8-n1 fm-n" style="${dtFs(nm)}">${esc(nm)}</h1>`,life?`<p class="s8-s">${life}</p>`:'',`<div class="s8-bt">${s8B('배우 페이지로','filmx')}</div>`],'',tl?796*.48+16:28)})
  +`<div class="fm-m" aria-hidden="true"></div><div class="fm-po" role="img"></div><div class="fm-i" aria-live="polite"><h2></h2><p></p><p class="aw"></p><div class="s8-bt"><button type="button" class="s8-b m" data-act="wk-open" id="fmGo"><span>작품 보기</span></button>${died?'':`<button type="button" class="s8-b cr-rate" data-act="wk-open" id="fmRt"><span>연기 평가</span></button>`}</div></div>`
  +`<header class="fm-h"><h2>필모그래피</h2><b>${A.W.length}편</b>${ys.length?`<span>${Math.min(...ys)}${Math.max(...ys)>Math.min(...ys)?` ~ ${Math.max(...ys)}`:''}</span>`:''}</header>`
  +`<div class="fm-f" role="group" aria-label="종류">${fs.length>2?fs.map(x=>bt('filmk',{k:x[0]},x[1],FM.k===x[0])).join(''):''}</div><div class="fm-d" role="group" aria-label="연대">${ds.length>1?ds.map(d=>bt('filmd',{d},String(d),false)).join(''):''}</div>`
  +`<div class="fm-l" id="fmL" role="list" aria-label="출연작 ${L.length}편">${L.map((x,i)=>{const w=x.w,pi=w&&!x.nf?PAGE.works.indexOf(w):-1,at=x.up?`data-fmu="${esc(x.u)}"`:`data-act="wk-open" data-m="${FM_KD[w.type]||'tv'}" data-id="${+w.id}"${pi>=0?` data-i="${pi}"`:''}`;return `<div role="listitem"><button type="button" class="fm-r" data-n="${i}" tabindex="-1" ${at} aria-label="${esc([fmYr(x),fmBig(x),fmSub(x)].filter(Boolean).join(', '))}"><em>${fmYr(x)}</em><span><b>${esc(fmBig(x))}</b><small>${esc(fmSub(x))}</small></span></button></div>`}).join('')}</div></div>`}
/* 자리: 1440x836(넓은 창), 940x1057(반쪽 창) 기준. 오른쪽 목록은 줄마다 사선을 따라 시작 자리가 옮겨짐 */
function fmGeo(){const W=DT.W,H=s8Hh(),tl=dtTall(),u=tl?Math.min(W/940,H/1057):Math.min(W/1440,H/836),T=S8_T,b=(tl?270:330)*u,m=tl?0:400*u,g=(tl?24:32)*u,X=y=>b+(H-y)*T,ly=Math.round(Math.max(tl?184:176,(tl?204:204)*u));
 const w0=W-X(ly)-m-g,two=tl||w0<560;return {W,H,tl,u,T,b,m,g,X,ly,two,rh:Math.round(two?Math.max(56,74*u):Math.max(46,62*u))}}
function fmLay(R){const L=document.getElementById('fmL');if(!L)return;const g=[DT.W,DT.H,DT.hh].join();if(R._fg!==g){R._fg=g;const G=FM.G=fmGeo(),{H,W,u,T,b,m,X,tl}=G,q=s=>R.querySelector(s),st=(e,o)=>{for(const k in o)e.style[k]=typeof o[k]==='number'?o[k].toFixed(1)+'px':o[k]};
  R.classList.toggle('two',G.two);R.style.setProperty('--u',u);
  const P=q('.s8-p'),im=P.querySelector('.s8-im'),S=H*T;st(P,{left:-S,width:b+2*S});if(im){s8Fit(im,b+2*S);if(!im.complete&&!im.dataset.f)im.addEventListener('load',()=>s8Fit(im,b+2*S),{once:true})}
  P.querySelectorAll('.s8-fl').forEach(s8Slant);const sh=q('.fm-sh');st(sh,{top:(tl?H*.52:H)-270*u,height:270*u});
  const py=tl?H*.52+26*u:64*u,ph=tl?H*.325:489*u,pw=ph*2/3,ip=py+ph+(tl?14:22)*u;
  st(q('.fm-m'),tl?{left:0,top:H*.52,width:X(H*.52),height:H*.48,clipPath:`polygon(0 0,100% 0,${b}px 100%,0 100%)`}:{left:b,top:0,width:m+S,height:H,clipPath:`polygon(${S+5}px 0,100% 0,${m}px 100%,5px 100%)`});
  st(q('.fm-po'),{left:tl?30*u:X(py)+6*u,top:py,width:pw,height:ph});
  const I=q('.fm-i');st(I,{left:tl?30*u:X(ip+90*u)+24*u,top:ip,width:tl?b-40*u:m-50*u});
  const hx=y=>X(y)+m+G.g;st(q('.fm-h'),{left:hx(26*u),top:22*u,width:W-hx(26*u)-20*u});const f=q('.fm-f'),d=q('.fm-d'),fy=Math.max(74,86*u),dy=G.ly-58*Math.max(u,.8);
  st(f,{left:hx(fy+20)-4,top:fy,width:W-hx(fy+20)-10});st(d,{left:hx(dy+20)-4,top:dy,width:W-hx(dy+20)-10});for(const e of [f,d]){e.classList.remove('t1');if(e.scrollWidth>e.clientWidth+1)e.classList.add('t1')}
  st(L,{top:G.ly,height:H-G.ly,width:W});L.style.setProperty('--rh',G.rh+'px');L.style.setProperty('--rs',(G.rh*T).toFixed(1)+'px');for(const r of L.querySelectorAll('.fm-r'))r._x=null;
  L.onscroll=()=>{FM.top=L.scrollTop;if(!FM.raf)FM.raf=requestAnimationFrame(()=>{FM.raf=0;fmRows()})}}
 if(!R._fi){R._fi=1;if(FM.top)L.scrollTop=FM.top;const i=FM.L.findIndex(x=>x.key===FM.cur);fmPick(i>=0?i:Math.max(0,FM.L.slice(0,8).findIndex(x=>x.w&&x.w.poster)),true)}fmRows()}
/* 보이는 줄만 사선에 맞춤 */
function fmRows(){const L=document.getElementById('fmL'),G=FM.G;if(!L||!G)return;const t=L.scrollTop,a=Math.max(0,Math.floor(t/G.rh)-3),z=Math.min(FM.L.length,Math.ceil((t+G.H-G.ly)/G.rh)+3);
 for(let i=a;i<z;i++){const e=L.children[i]&&L.children[i].firstChild;if(!e)continue;const y=G.ly+i*G.rh-t+G.rh/2,x=(G.X(Math.max(G.ly-60,Math.min(G.H+60,y)))+G.m+G.g-14).toFixed(1);if(e._x!==x){e._x=x;e.style.marginLeft=x+'px'}}
 const last=t>1&&t+L.clientHeight>=L.scrollHeight-2,x=FM.L[last?FM.L.length-1:Math.min(FM.L.length-1,Math.round(t/G.rh))],cd=x?fmDec(x):0,w=FM.goto&&Date.now()<FM.gt?FM.goto:cd||0;for(const b of document.querySelectorAll('#dt .fm-d [data-d]')){const on=String(+b.dataset.d===w);if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)}}
function fmPick(i,q){const L=document.getElementById('fmL'),R=L&&L.closest('.s8'),x=FM.L[i];if(!x)return;const o=L.querySelector('.fm-r.on'),e=L.children[i].firstChild;if(o===e)return;if(o){o.classList.remove('on');o.tabIndex=-1}e.classList.add('on');e.tabIndex=0;FM.cur=x.key;FM.at=q?0:Date.now();
 const w=x.w,p=R.querySelector('.fm-po'),po=w&&w.poster;p.style.backgroundImage=po?`url("${s8Pw(po,'w780')}"),url("${s8Pw(po,'w342')}")`:'none';p.textContent=po?'':x.t;p.setAttribute('aria-label',x.t+(po?' 포스터':''));
 const I=R.querySelector('.fm-i'),k=w?FM_KD[w.type]||'tv':'',aw=w&&PAGE.hon&&PAGE.hon.p?PAGE.hon.p.filter(a=>+a.id===+w.id&&a.m===k):[];
 I.querySelector('h2').textContent=x.t;I.querySelector('p').textContent=x.up?`기사 기준이에요, ${x.src}`:[w.year?w.year+'년':x.y===9999?'공개 예정':'',w.type,x.nf||(w.type==='드라마'&&+w.ep>1?w.ep+'회 출연':'')].filter(Boolean).join(', ');
 I.querySelector('.aw').textContent=aw.length?`${aw[0].n}${aw.length>1?` 외 ${aw.length-1}개`:''} 수상`:'';
 const go=document.getElementById('fmGo'),rt=document.getElementById('fmRt'),pi=w&&!x.nf?PAGE.works.indexOf(w):-1;for(const b of [go,rt]){if(!b)continue;b.hidden=!w||(b===rt&&(pi<0||!wAired(w)));if(w){b.dataset.m=k;b.dataset.id=+w.id;if(pi>=0)b.dataset.i=pi;else delete b.dataset.i}}}
function fmOpen(){const R=ap2R();if(!R||!PAGE||PAGE.kind!=='a')return false;const h=R.querySelector('.ap2-hero');if(h&&h.hidden)ap2Home();Object.assign(FM,{pid:+PAGE.pid,k:'all',cur:'',top:0});dtPaint();try{track('film_open',{m:{n:FM.L.length}})}catch(e){}const L=document.getElementById('fmL'),r=L&&L.querySelector('.fm-r.on');if(r)r.focus({preventScroll:true});return true}
function fmClose(){FM.pid=0;dtPaint();const b=document.querySelector('#dt [data-s8a="film"]');if(b)b.focus({preventScroll:true})}
if(FM_ON&&typeof S8!=='undefined'&&S8.on&&S8V.act){
 {const h=S8V.act.h,k=S8V.act.key;S8V.act.h=()=>fmOn()?fmHTML():h();S8V.act.key=()=>k()+(fmOn()?'f'+FM.k:'')}
 Object.defineProperty(S8V.act,'lay',{configurable:true,get:()=>fmOn()?fmLay:undefined});
 {const f=ap2FilmSheet;ap2FilmSheet=function(){if(DT.on&&FM_ON&&dtTry(fmOpen,false))return;return f.apply(this,arguments)}}
 S8A.film=()=>ap2FilmSheet();S8A.filmx=()=>fmClose();
 S8A.filmk=b=>{if(FM.k===b.dataset.k)return;Object.assign(FM,{k:b.dataset.k,cur:'',top:0,goto:0})};
 S8A.filmd=b=>{const d=+b.dataset.d,i=FM.L.findIndex(x=>fmDec(x)===d),L=document.getElementById('fmL');if(i<0||!L)return;FM.goto=d;FM.gt=Date.now()+900;L.scrollTo({top:i*FM.G.rh,behavior:s8Calm()?'auto':'smooth'});fmPick(i);fmRows()};
 /* 다른 배우나 다른 화면으로 옮기면 닫음(작품 페이지에 다녀오는 동안은 지킴) */
 addEventListener('hashchange',()=>{if(!FM.pid)return;const h=(()=>{try{return decodeURIComponent(location.hash.slice(1))}catch(e){return ''}})();if(/^w\//.test(h)||(PAGE&&+PAGE.pid===FM.pid&&h.startsWith('a/'+PAGE.name)))return;FM.pid=0});
 const row=e=>e.target.closest&&e.target.closest('#dt .fm-r');
 /* 마우스를 올리면 고름. 왼쪽 버튼으로 가는 길에 스친 줄은 고르지 않게 잠깐 기다림 */
 document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'||!fmOn())return;clearTimeout(FM.ht);const r=row(e);if(r)FM.ht=setTimeout(()=>{if(r.isConnected)fmPick(+r.dataset.n)},90)});
 document.addEventListener('focusin',e=>{const r=row(e);if(r&&!FM.pd)fmPick(+r.dataset.n)});
 document.addEventListener('pointerdown',e=>{FM.pd=1;FM.pt=e.pointerType;setTimeout(()=>{FM.pd=0},0)},true);
 /* 손가락으로는 첫 번에 고르고 두 번째에 작품으로. 출연 보도는 기사로 */
 window.addEventListener('click',e=>{const r=row(e);if(!r)return;clearTimeout(FM.ht);const on=r.classList.contains('on');if(!on)fmPick(+r.dataset.n);const u=r.dataset.fmu;if(u||(!on&&e.detail>0&&FM.pt!=='mouse')){e.preventDefault();e.stopPropagation();if(u&&(on||FM.pt==='mouse'))window.open(u,'_blank','noopener')}},true);
 document.addEventListener('keydown',e=>{if(!fmOn()||DT.v!=='act'||document.querySelector('#dSheet.in,.modal.on'))return;if(e.key==='Escape'&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)){e.preventDefault();fmClose();return}
  const r=row(e),d={ArrowDown:1,ArrowUp:-1}[e.key];if(!r||!d)return;e.preventDefault();const L=document.getElementById('fmL'),i=Math.max(0,Math.min(FM.L.length-1,+r.dataset.n+d));L.children[i].firstChild.focus({preventScroll:true});const y=i*FM.G.rh;if(y<L.scrollTop)L.scrollTop=y;else if(y+FM.G.rh>L.scrollTop+L.clientHeight)L.scrollTop=y+FM.G.rh-L.clientHeight});
}
