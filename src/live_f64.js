/* @load 20261230-0900 첫 방문 데스크탑 화면(12/29 David 시안 64번 A안): 입구, 들어오기, 작품 두 편, 배우 두 명, 여섯 칸, 리포트 다섯 장, 먼저 이것부터.
   주황 면은 비어 있는 내 자리: 입구에서 시작해 들어오기, 취향 고르기까지 같은 면이 줄었다 늘어남. 모든 사선은 8도(FD6T).
   원래 화면(#gate .gt-in, #dna .dns, #fstov .fs-in)은 그대로 두고 숨긴 채 그 위에 층(.f64)을 얹음. 누르면 원래 버튼이 눌리므로 코드 확인, 잠금, 기록, 이어지기는 예전과 같음.
   창이 휴대폰 폭이 되면 층을 걷고 원래 화면이 같은 상태로 보임. 규칙: docs/rules/2026-12-30-first-desktop.md. 되돌리기 F64_ON=false, 한 기기만 끄기 ?f64=0 */
var F64_ON=true;
const FD6T=.1405,FD6={c:{},need:new Set(),h:0,over:false,k:0,tp:[[],[]],q:'',hit:null,data:null,or:'',ans:0};
const FD6_OFF=(()=>{try{const m=/[?&]f64=([01])/.exec(location.search);if(m){if(m[1]==='0')localStorage.setItem('dc_f64','0');else localStorage.removeItem('dc_f64')}return localStorage.getItem('dc_f64')==='0'}catch(e){return false}})();
function f64Ok(){try{return F64_ON&&!FD6_OFF&&dtSize()}catch(e){return false}}
const f64Calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
/* 층의 크기: 넓은 창 1200x760, 반쪽 창 1000x900보다 작으면 통째로 줄이고 아주 크면 키움 */
function f64Size(){const k0=+document.documentElement.dataset.k||1,w=innerWidth*k0,h=innerHeight*k0;FD6.nar=w/h<1.42;let s=Math.min(1,w/(FD6.nar?1000:1200),h/(FD6.nar?900:760));if(s===1)s=Math.max(1,Math.min(w/1900,h/1060));FD6.z=s/k0;FD6.W=w/s;FD6.H0=h/s}
/* ---------- 그리기 도구 ---------- */
const f6q=n=>FD6.e&&FD6.e.querySelector(`[data-e="${n}"]`);
/* 글자 크기: 가장 긴 줄이 폭 m에 들어가는 만큼, 최대 mx */
const f6big=(t,m,mx)=>Math.min(mx,m/Math.max(1,...String(t).split('<br>').map(x=>[...x.replace(/&\w+;/g,'&')].reduce((a,c)=>a+(c.charCodeAt(0)>591?.93:c===' '?.28:.58),0))));
/* 외국 이름은 두 줄로 */
const f6two=n=>{const s=dtNm(n),i=s.indexOf(' ');return /^[\x20-\u024f]+$/.test(s)&&i>0?esc(s.slice(0,i))+'<br>'+esc(s.slice(i+1)):esc(s)};
const f6im=(u,big)=>{if(!u)return '';const p=pfPath(u);return `<img class="nc-keep" src="${esc(p?pfSized(String(u).replace(/\/t\/p\/(?:w\d+|h\d+|original)\//,'/t/p/w500/'),big||500):u)}" data-p="${esc(p||'')}" alt="" draggable="false" decoding="async"><i class="sh"></i>`};
const f6p=(n,c,u,a,big)=>{const b=/\bgo\b/.test(c||'');return `<${b?'button type="button"':'div'} class="p ${c||''}" data-e="${n}" data-noprs ${a||''}>${u?f6im(u,big):''}</${b?'button':'div'}>`};
const f6t=(n,h,c)=>`<div class="t ${c||''}" data-e="${n}">${h}</div>`;
const f6b=(t,c,a)=>`<button type="button" class="b ${c||''}" ${a||''}><i>${t}</i></button>`,f6u=(t,a)=>`<button type="button" class="ul" ${a||''}>${t}</button>`;
/* 사진 양옆 색: 사진이 칸을 다 덮지 못할 때 이어 칠함 */
function f6edge(p){if(p in FD6.c)return FD6.c[p];FD6.c[p]=null;if(!/^[A-Za-z0-9]+\.jpg$/.test(p))return null;const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const c=document.createElement('canvas');c.width=20;c.height=30;const x=c.getContext('2d');x.drawImage(im,0,0,20,30);const av=l=>{const d=x.getImageData(l,2,2,14).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}const n=d.length/4;return `rgb(${r/n|0},${g/n|0},${b/n|0})`};FD6.c[p]=[av(0),av(18)];FD6.dirty=true}catch(e){}};im.src='https://image.tmdb.org/t/p/w92/'+p;return null}
/* 얼굴 자리 [왼쪽, 위, 너비, 높이, 세로/가로]. 모르면 받아 두고 어림값으로 */
function f6f(g){const p=g.dataset.p,f=p&&PF.f[p],r=g.naturalWidth?g.naturalHeight/g.naturalWidth:1.5;if(p&&!(p in PF.f)){FD6.need.add(p);pfAsk(p)}if(!g.complete)g.addEventListener('load',()=>{FD6.dirty=true},{once:true});
 return f&&f[0]&&f[5]>0?[f[2],f[3],f[4],f[5],f[1]/f[0]]:[.24,.16,.52,.46,r]}
/* 사선 칸. x는 칸 아래 모서리의 왼쪽, w는 가로 폭(시안 64번의 셈 그대로). o.cv 꽉 채움, o.fy 얼굴 높이, o.fh 얼굴이 차지하는 최대 높이 */
function f6put(n,x,w,y,hh,o){o=o||{};const p=typeof n==='string'?f6q(n):n;if(!p)return;const W=FD6.W,sl=hh*FD6T,bw=Math.max(0,w+sl),s=p.style;s.setProperty('--f6',sl+'px');s.left=x+'px';s.top=FD6.oy+y+'px';s.width=(w<1?0:bw)+'px';s.height=hh+'px';s.opacity=w<4?0:1;s.pointerEvents=w<4?'none':'';
 const g=p.querySelector(':scope>img');if(!g||w<4)return;const f=f6f(g),cx=f[0]+f[2]/2,cy=f[1]+f[3]/2,fy=Math.min(hh*(o.fy||.4),430);
 const at=x+sl*(1-fy/hh),vl=Math.max(0,at)-x,vr=Math.min(W,at+w)-x,vis=Math.max(20,vr-vl),mid=(vl+vr)/2,l0=Math.max(0,-x),r0=Math.min(bw,W-x);
 const cov=Math.max((mid-l0)/cx,(r0-mid)/(1-cx),hh/f[4]),mx=Math.min(vis*.9/f[2],hh*(o.fh||.6)/(f[3]*f[4])),iw=o.cv?Math.max(vis+sl*.6,hh/f[4]):Math.max(Math.min(cov,mx),vis*1.02),ih=iw*f[4];
 let L=mid-cx*iw;L=Math.max(Math.min(L,vl),vr-iw);let T=Math.min(0,fy-cy*ih);if(ih>=hh)T=Math.max(T,hh-ih);
 const m=[],a=L>l0+1,b=L+iw<r0-1;if(a||b)m.push(`linear-gradient(90deg,${a?'transparent,#000 9%':'#000,#000 9%'},#000 91%,${b?'transparent':'#000'})`);if(T+ih<hh-1)m.push('linear-gradient(#000 70%,transparent)');
 const G=g.style;G.width=iw+'px';G.height=ih+'px';G.left=L+'px';G.top=T+'px';G.maskImage=G.webkitMaskImage=m.join(',')||'none';G.maskComposite='intersect';
 const c=g.dataset.p&&(a||b)?f6edge(g.dataset.p):null;s.background=c?`linear-gradient(transparent ${Math.max(0,Math.min(45,(T+ih)/hh*100-34))}%,#0b0b0b ${Math.min(96,(T+ih)/hh*100-3)}%),linear-gradient(90deg,${c[0]} 30%,${c[1]} 70%)`:''}
const f6at=(n,x,y,c)=>{const q=f6q(n);if(q)q.style.cssText=`left:${x}px;top:${FD6.oy+y}px;${c||''}`};
/* ---------- 층 ---------- */
function f64Show(host,k,V){if(!host||!f64Ok()){f64Hide(host);return false}f64Size();let e=host.querySelector(':scope>.f64');
 if(!e){e=document.createElement('div');e.className='f64 no-xl nc-keep';host.appendChild(e)}host.classList.add('f6h');if(host.scrollTop)host.scrollTop=0;
 let st=e.firstElementChild;const key=k+'|'+(FD6.nar?1:0),fresh=!st||e._k!==key;FD6.host=host;FD6.V=V;FD6.k=k;FD6.H=FD6.H0-(V.bar?88:0);FD6.oy=V.top||0;FD6.H-=FD6.oy;
 if(fresh){const a=document.activeElement,fid=a&&e.contains(a)&&a.id,sel=fid&&a.selectionStart;e._k=key;e.innerHTML=`<div class="f6s now">${V.html()}</div>`;st=e.firstElementChild;
  FD6.e=st;if(fid){const i=document.getElementById(fid);if(i){i.focus({preventScroll:true});try{i.setSelectionRange(sel,sel)}catch(x){}}}}
 FD6.e=st;st.style.width=FD6.W+'px';st.style.height=FD6.H0+'px';st.style.zoom=FD6.z;if(!fresh)st.classList.add('now');V.lay();
 const or=f6q('or'),sz=FD6.W+'x'+FD6.H0;if(fresh&&or&&FD6.or&&FD6.orS===sz&&!f64Calm()){const nw=or.style.cssText;or.style.cssText=FD6.or;void st.offsetWidth;st.classList.remove('now');or.style.cssText=nw}else{void st.offsetWidth;requestAnimationFrame(()=>st.classList.remove('now'))}
 FD6.or=or?or.style.cssText:'';FD6.orS=sz;return true}
function f64Hide(host){if(!host)return;const e=host.querySelector(':scope>.f64');if(e)e.remove();host.classList.remove('f6h');if(FD6.host===host){FD6.host=FD6.V=FD6.e=null}}
/* 움직이며 다시 놓기(마우스, 번갈아 보여 주기, 얼굴 위치 도착) */
function f64Lay(){if(FD6.V&&FD6.e&&FD6.e.isConnected)FD6.V.lay()}
/* 창 크기가 바뀌면 지금 떠 있는 화면에 맞춰 다시. 휴대폰 폭이면 원래 화면으로 */
function f64Sync(){const g=document.getElementById('gate'),d=document.getElementById('dna'),o=document.getElementById('fstov');
 if(d&&d.querySelector('.dns'))f64Rep();else if(d&&d.querySelector('#dnCalc'))f64CalcOn();else if(o){if(!f64Ok()){const had=o.querySelector(':scope>.f64');f64Hide(o);if(had&&!FST.busy&&!document.body.classList.contains('r5-open'))fstOpen()}else if(document.body.classList.contains('r5-open'))f64Anc();else if(FST.busy)f64Load();else fstPaint()}else if(g)f64Gate()}
{let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(f64Sync,90)})}
setInterval(()=>{if(document.hidden||!FD6.e||!FD6.e.isConnected)return;for(const p of FD6.need)if(p in PF.f){FD6.need.delete(p);FD6.dirty=true}if(FD6.dirty){FD6.dirty=false;f64Lay()}},200);
/* 번갈아 보여 주기: 입구의 작품 */
setInterval(()=>{if(document.hidden||FD6.k!==FD6.gk||!FD6.e||!FD6.e.isConnected||FD6.over||f64Calm())return;FD6.h++;f64Lay()},2800);
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||!FD6.e||FD6.k!==FD6.gk)return;const g=e.target.closest&&e.target.closest('.f64 [data-g]');FD6.over=!!g;if(g&&+g.dataset.g!==FD6.h){FD6.h=+g.dataset.g;f64Lay()}});

/* ---------- 1. 입구와 들어오기 ---------- */
/* 입구에 흐르는 작품: 지금 투표 중인 유명한 최신작과 배역 하나. 투표가 끝난 작품은 저절로 빠짐 */
const FD6_GW=[['rhh','재혼 황후','나비에','9mVhSAIZERTDw7dWbbGuJegCDjl'],['aum1170608','듄: 파트 3','폴 아트레이데스','f1VpJjOuOhN6pHLL3axX58zFSFB'],['aum1003596','어벤져스: 둠스데이','닥터 둠','mD8CgHNL2T3jRyUJcHnRqUCrW1l'],['aut256726','천천히 강렬하게','박동구','uRU07zZ0UtyJLXMRej5OPH07cXe'],['aut119769','모범택시','김도기','qDLhCBbl7eUSesMSV9rYqHR8qwW']];
function f6gw(){const L=FD6_GW.filter(g=>{const t=(typeof TOPICS!=='undefined'&&TOPICS||[]).find(x=>x.id===g[0]);return !t||fstLive(t)});return (L.length>2?L:FD6_GW).slice(0,FD6.nar?4:5)}
const FD6_IC={g:'<svg viewBox="0 0 48 48" width="64" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.500c0-1.600-.2-3.100-.4-4.500H24v9h12.900c-.6 3-2.200 5.500-4.700 7.200l7.700 6C44.400 38 47 31.900 47 24.500z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>',k:'<svg viewBox="0 0 48 48" width="64" aria-hidden="true"><path fill="#FEE500" d="M24 5C12.400 5 3 12.300 3 21.300c0 5.800 3.900 10.900 9.700 13.800l-2 7.600c-.2.8.6 1.300 1.200.9l9-6c1 .1 2 .2 3.100.2 11.600 0 21-7.300 21-16.500S35.600 5 24 5z"/></svg>'};
const f6g=s=>document.querySelector('#gate '+s);
function f6cells(){const v=(f6g('#gtIn')||{}).value||'',n=Math.max(8,v.length);return Array.from({length:n},(_,i)=>`<i class="${v[i]?'on':i===v.length?'cu':''}"><b>${esc(v[i]||'')}</b></i>`).join('')}
const FD6V={
 gate:{html(){const L=FD6.gl=f6gw(),nar=FD6.nar,wl=!f6g('#gtWl').hidden;return L.map((g,i)=>f6p('g'+i,'gt','https://image.tmdb.org/t/p/w500/'+g[3]+'.jpg',`data-g="${i}"`,780)).join('')+f6p('or','o')
  +`<button type="button" class="t k num" data-e="lg" data-act="gt-qnew" aria-label="캐스트버스 로고">CASTVERSE</button>`+f6t('q',`<h1 class="n" style="font-size:${nar?84:128}px;line-height:1.04">캐스팅은<br>팬이 한다</h1>`,'k')+(wl?'':f6t('s',gateSayHTML(nar?'s':''),'k'))
  +f6t('f',wl?`<form data-f6s="wait"><p class="n" style="font-size:28px">자리가 나면 메일로 불러 드릴게요</p><label class="in ip"><input id="f6E" type="email" maxlength="200" autocomplete="email" placeholder="이메일 주소" aria-label="이메일 주소" value="${esc(f6g('#gtWlE').value)}"></label><label class="ck"><input type="checkbox" id="f6A"${f6g('#gtWlA').checked?' checked':''}><span>(필수) 출시와 초대 소식 알림을 위해 이메일을 받는 데 동의해요. 알림을 보낸 뒤 또는 신청 1년 뒤에 지워요.</span></label><div class="row">${f6b('대기 명단 신청하기','k','data-f6="wait"')}${f6u('초대 코드 넣기','data-act="gt-wl"')}</div><p class="gm" id="f6M" role="status"></p><div class="gw"><p>이미 계정이 있나요? ${f6u('로그인','data-act="gt-have"')}</p></div></form>`
   :`<form data-f6s="code"><label class="cd"><span class="k0">초대 코드</span><span class="ce" id="f6C">${f6cells()}</span><input id="f6I" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="초대 코드 8자리" value="${esc(f6g('#gtIn').value)}"></label><p class="gm" id="f6M" role="status"></p><div class="row">${f6b('초대 코드로 계속 &gt;','k','data-f6="code"')}</div><div class="gw"><p>초대 코드가 없나요? ${f6u('대기 명단 신청하기','data-act="gt-wl"')}</p><p>이미 계정이 있나요? ${f6u('로그인','data-act="gt-have"')}</p></div></form>`,'k')
  +L.map((g,i)=>f6t('m'+i,`<div class="k0">《${esc(g[1])}》</div><div class="n" style="font-size:${nar?34:44}px;margin-top:4px">${esc(g[2])},<br>나라면 누구?</div>`,'n0')).join('')},
  lay(){const {W,H,nar}=FD6,n=FD6.gl.length,a=FD6.h%n,ow=W*(nar?.45:.37),u=nar?64:96,aw=W-ow-u*(n-1);f6put('or',-H*FD6T,ow+H*FD6T,0,H);let x=ow;
   for(let i=0;i<n;i++){const on=i===a,w=on?aw:u,p=f6q('g'+i);p.classList.toggle('bw',!on);f6put(p,x+3,w-3+(i===n-1?H*FD6T:0),0,H,{cv:1});f6at('m'+i,x+(nar?170:176)*FD6T+26,H-(nar?164:190),`opacity:${on?1:0}`);x+=w}
   f6at('lg',nar?36:56,30,'font-size:34px');/* 1/1 David: 대기 명단과 로그인이 창 아래로 밀리면 안 됨. 높이를 재서 넘치면 제목을 올리고, 줄이고, 그래도 넘치면 소개 줄을 접음 */
   const q1=f6q('q').firstElementChild,sy=f6q('s'),fm=f6q('f'),x0=nar?36:56,g1=nar?18:22,fw=`width:${nar?ow-40:ow-70}px`,bt=H-(nar?28:22);f6at('f',x0,0,fw);if(sy)f6at('s',x0,0,fw);const fh=fm.offsetHeight,sh=sy?sy.offsetHeight:0;
   let qy=H*(nar?.15:.17),fs=Math.min(nar?84:128,(ow+(H-qy-240)*FD6T-(nar?34:52)-16)/4.35),say=sh>0;const need=()=>fs*2.08+(say?g1+sh:0)+26+fh;
   if(qy+need()>bt)qy=Math.max(80,bt-need());if(qy+need()>bt)fs=Math.max(64,fs-(qy+need()-bt)/2.08);if(say&&qy+need()>bt+1){say=false;fs=Math.min(fs+(g1+sh)/2.08,Math.max(48,(bt-qy-26-fh)/2.08))}
   q1.style.fontSize=fs+'px';f6at('q',nar?34:52,qy);if(sy)f6at('s',x0,qy+fs*2.08+g1,fw+(say?'':';visibility:hidden'));f6at('f',x0,Math.max(qy+need()-fh,Math.min(H*(nar?.46:.54),bt-fh)),fw)}},
 login:{html(){const nar=FD6.nar,gu=!f6g('#gtGuest').hidden,has=!f6g('#gtHas').hidden,ch=f6g('#gtChip'),kk=!f6g('[data-act="kakao"]').hidden,by=ch.hidden?'':ch.textContent.trim();FD6.kk=kk;
  const pn=(n,c,act,nm,ic)=>f6p(n,c+' go','',`data-act="${act}" data-nokko="1" aria-label="${nm}로 이어 가기"`);
  return f6p('or','o'+(gu?' go':''),'',gu?'data-act="gt-guest" aria-label="게스트로 둘러보기"':'')+pn('w1','d','google','구글')+(kk?pn('w2','g','kakao','카카오'):'')+`<div class="t k num n0" data-e="lg">CASTVERSE</div>`
  +f6t('q',gu?`${by?`<p class="k0" style="margin-bottom:10px">${esc(by)}</p>`:''}<h1 class="n" style="font-size:${nar?84:128}px;line-height:1.05">게스트로<br>둘러보기</h1><div style="margin-top:36px">${f6b('바로 시작 &gt;','k','data-act="gt-guest"')}</div>`
   :`<h1 class="n" style="font-size:${nar?66:100}px">다시<br>오셨네요</h1><p class="k0" style="margin-top:18px">${has?'이 초대 코드로 만든 계정이 있어요. 처음과 같은 방법으로 로그인해 주세요':'기록을 남긴 계정으로 이어 가요'}</p>`,'k')
  +f6t('bk',`<div class="lk">${f6u(gu?'코드 다시 넣기':'초대 코드로 돌아가기','data-act="gt-back"')}${f6u('게스트 계정 로그인','data-act="sv-restore"')}</div>`,'k')
  +[['l1','구글','g'],['l2','카카오','k']].slice(0,kk?2:1).map(z=>f6t(z[0],`${FD6_IC[z[2]]}<div class="n" style="font-size:${nar?34:46}px;margin-top:22px">${z[1]}로<br>이어 가기</div>`,'n0')).join('')},
  lay(){const {W,H,nar,kk}=FD6,ow=W*(kk?nar?.46:.48:.6),r=kk?(W-ow)/2-H*FD6T*.12:W-ow+H*FD6T;f6put('or',-H*FD6T,ow+H*FD6T,0,H);f6put('w1',ow+3,r-3,0,H);f6put('w2',ow+r+3,W-ow-r+H*FD6T,0,H);f6at('lg',nar?36:56,30,'font-size:34px');f6at('q',nar?36:56,H*.27,`max-width:${ow-40}px`);f6at('bk',nar?36:56,H-76);const y=H*.42,m=(H-y)*FD6T-24;f6at('l1',ow+m+(nar?20:50),y);f6at('l2',ow+r+m+(nar?20:50),y)}}};
/* 원래 입구의 상태(단계, 대기 명단, 카카오, 오류 글)를 따라 그림 */
function f64Gate(){const g=document.getElementById('gate');if(!g||g.classList.contains('back')||!g.querySelector('#gtSt1'))return;if(!f64Ok()){f64Hide(g);return}
 const two=g.querySelector('#gtSt1').hidden,h=s=>g.querySelector(s).hidden?1:0,k=two?['l',h('#gtGuest'),h('#gtHas'),h('#gtChip'),h('[data-act="kakao"]')].join(''):'g'+h('#gtWl');FD6.gk=two?'':k;
 if(FD6.k!==k||FD6.host!==g||!FD6.e||!FD6.e.isConnected||FD6.rs)f64Show(g,k,two?FD6V.login:FD6V.gate);
 const m=document.getElementById('f6M'),s=g.querySelector(h('#gtWl')?'#gtMsg':'#gtWlM');if(m&&s&&m.textContent!==s.textContent){m.textContent=s.textContent;m.classList.toggle('ok',s.classList.contains('ok'));FD6.dirty=true}
 if(m&&!h('#gtWl')){const d=g.querySelector('#gtWl button').disabled;m.closest('form').classList.toggle('dn',d)}}
try{document.fonts.ready.then(()=>{FD6.dirty=true})}catch(e){}
{const hook=()=>{const g=document.getElementById('gate'),i=g&&g.querySelector('.gt-in');if(!i||g._f6||g.classList.contains('back'))return;g._f6=1;new MutationObserver(()=>f64Gate()).observe(i,{subtree:true,childList:true,attributes:true,characterData:true});f64Gate()};
 const go=gateOpen;gateOpen=function(){const r=go.apply(this,arguments);hook();return r};hook();
 const re=f64Sync;f64Sync=function(){FD6.rs=1;try{re()}finally{FD6.rs=0}}}
document.addEventListener('input',e=>{const t=e.target,g=document.getElementById('gate');if(!t.closest||!t.closest('.f64'))return;
 if(t.id==='f6I'&&g){g.querySelector('#gtIn').value=t.value.toUpperCase();document.getElementById('f6C').innerHTML=f6cells();if(g.querySelector('#gtMsg').textContent)gateMsg('')}
 else if(t.id==='f6E'&&g)g.querySelector('#gtWlE').value=t.value;else if(t.id==='f6A'&&g)g.querySelector('#gtWlA').checked=t.checked;
 else if(t.id==='f6Q')f64Find(t.value)});
document.addEventListener('submit',e=>{const k=e.target.dataset&&e.target.dataset.f6s;if(!k)return;e.preventDefault();if(k==='code')f6code();else if(k==='wait')gateWait()});
function f6code(){const i=document.getElementById('f6I');if(!i)return;if(!i.value.trim()){i.focus();return}gateTry()}

/* ---------- 2. 작품 두 편, 배우 두 명 ---------- */
const f6id=x=>x.a?+x.pid:x.tid||x.key,f6on=x=>FD6.tp[x.a?1:0].some(y=>f6id(y)===f6id(x)||!x.a&&y.key&&y.key===x.key);
const f6nm=x=>x.a?dtNm(x.name):x.title,f6src=x=>x.a?c2Ph(x.name):String(x.img||'').startsWith('/')?'https://image.tmdb.org/t/p/w500'+x.img:x.img||'';
async function f64Data(){if(FD6.data||FD6.dp)return FD6.dp;FD6.dp=(async()=>{for(let i=0;i<3&&!FD6.data;i++){try{const d=await rpc('first_taste',{p_lim:12});if(d&&d.w&&d.w.length){await loadNames((d.a||[]).map(x=>x.name)).catch(()=>{});FD6.data={w:d.w,a:(d.a||[]).map(x=>({...x,a:1})).filter(x=>c2Ph(x.name))}}}catch(e){}if(!FD6.data)await new Promise(r=>setTimeout(r,i?1800:700))}
 FD6.dp=null;if(FD6.data)f6grid();else FD6.fail=true;if(FD6.fail&&document.getElementById('fstov')){toast('연결이 불안정해요. 요즘 화제 작품부터 보여 드릴게요');fstGo({k:'h'})}})();return FD6.dp}
const f6step=()=>FD6.step?1:0;
FD6V.taste={html(){const k=f6step(),nar=FD6.nar,T=FD6.tp,full=T[0].length>1&&T[1].length>1;return `<div data-e="grid" class="gr"></div>`+f6p('or','o')+`<div class="t k num n0" data-e="lg">CASTVERSE</div>`+f6t('q',`<h1 class="n" style="font-size:${nar?52:66}px;line-height:1.08">${k?'좋아하는<br>배우 두 명':'재밌게 본<br>작품 두 편'}</h1>`,'k')
 +f6t('f',`<label class="in ip"><input id="f6Q" type="search" autocomplete="off" maxlength="30" placeholder="다른 ${k?'배우':'작품'} 찾기" aria-label="작품이나 배우 이름으로 찾기" value="${esc(FD6.q)}"></label><p class="k0" id="f6N" role="status" style="margin-top:12px;min-height:26px"></p>`,'k')
 +[0,1].map(i=>{const x=T[0][i];return x?`<button type="button" class="seat fr" data-e="s${i}" data-f6="un" data-k="0" data-i="${i}" aria-label="${esc(f6nm(x))} 빼기"><img class="nc-keep" src="${esc(f6src(x))}" alt=""></button>`:`<span class="seat fr" data-e="s${i}"></span>`}).join('')
 +[0,1].map(i=>{const x=T[1][i];return x?f6p('s'+(i+2),'seat go',f6src(x),`data-f6="un" data-k="1" data-i="${i}" aria-label="${esc(f6nm(x))} 빼기"`):f6p('s'+(i+2),'seat')}).join('')
 +f6t('sl','<span>작품</span><span>배우</span>','k k0')+f6t('bt',full?f6b('캐스팅 시작 &gt;','k','data-f6="start"'):`<div class="lk">${k?f6u('작품 다시 고르기','data-f6="tw"'):''}${f6u('건너뛰기',k?'data-f6="start"':'data-f6="ta"')}</div>`,'k')},
 lay(){const {W,H,nar}=FD6,ow=W*(nar?.36:.27),x=nar?30:40;f6put('or',-H*FD6T,ow+H*FD6T,0,H);f6at('lg',x,26,'font-size:34px');f6at('q',x,H*.14);f6at('f',x,H*.34,`width:${Math.min(ow+(nar?20:30),ow+(H*.66-110)*FD6T-x-14)}px`);
  const sw=(ow-x-24)/4-8,sh=sw*1.5,sy=H-sh-(nar?150:142);[0,1].forEach(i=>f6at('s'+i,x+i*(sw+8),sy,`width:${sw}px;height:${sh}px`));[2,3].forEach(i=>f6put('s'+i,x+i*(sw+8)-6,sw-4,sy,sh,{fy:.46,fh:.8}));
  f6at('sl',x,sy-34,`width:${ow-x-24}px`);f6at('bt',x,H-(nar?100:96));f6grid()}};
/* 격자: 찾은 것이 앞, 나머지는 어둡게. 같은 목록이면 자리만 다시 */
function f6grid(){const g=f6q('grid');if(!g||FD6.V!==FD6V.taste)return;const {W,H,nar}=FD6,k=f6step(),D=FD6.data,ow=W*(nar?.36:.27),n=nar?12:10,cols=nar?4:5,rows=n/cols,rh=H/rows,hit=FD6.q&&FD6.hit||[],base=D?D[k?'a':'w']:[],same=(a,b)=>!a.a===!b.a&&f6id(a)===f6id(b),
  L=D?[...hit,...base.filter(z=>!hit.some(y=>same(y,z)))].slice(0,n):Array(n).fill(null),nt=document.getElementById('f6N');
 if(nt){const s=FD6.q&&FD6.hit&&!hit.length?'아직 없는 이름이에요':FD6.q&&!FD6.hit?'찾는 중이에요':'';if(nt.textContent!==s)nt.textContent=s}
 const sig=L.map(z=>z?(z.a?'a':'w')+f6id(z)+(f6on(z)?1:0)+(FD6.q&&!hit.includes(z)?'d':''):'-').join();FD6.gL=L;
 if(g._s!==sig){g._s=sig;g.innerHTML=L.map((z,i)=>{if(!z)return `<div class="p wt" data-e="t${i}"></div>`;const on=f6on(z),dm=FD6.q&&!hit.includes(z),a=`data-f6="tk" data-i="${i}" aria-pressed="${on}" aria-label="${esc(f6nm(z))}"`,c=`tc${on?' on':''}${dm?' dm':''}`;
   return z.a?f6p('t'+i,c+' go'+(on?'':' bw'),f6src(z),a)+f6t('tn'+i,f6two(z.name),'n0 n'+(dm?' dm':'')+(on?' k':'')):`<button type="button" class="fr ${c}" data-e="t${i}" data-noprs ${a}>${f6src(z)?`<img class="nc-keep" src="${esc(f6src(z))}" alt="">`:`<span class="n">${esc(z.title)}</span>`}${on?`<b class="n">${esc(z.title)}</b>`:''}</button>`}).join('')}
 L.forEach((z,i)=>{const r=i/cols|0,j=i%cols,y=r*rh,x0=ow+(H-y-rh)*FD6T;if(!z||z.a){const w=(W-x0-rh*FD6T*.45)/cols,x=x0+j*w;f6put('t'+i,x+3,w-3+(j===cols-1?H*FD6T:0),y,rh-(r<rows-1?3:0),{fh:.66,fy:.42});if(z){const nm=f6two(z.name),two=nm.includes('<br>'),fs=f6big(nm,w*.8,nar?22:27);f6at('tn'+i,x+(two?74:50)*FD6T+18,y+rh-(two?fs*2.24+18:fs+24),`font-size:${fs}px`)}}
  else{const w=(W-x0)/cols;f6at('t'+i,x0+j*w+3,y,`width:${w-3}px;height:${rh-3}px`)}})}
let f6tt=0,f6qn=0;
function f64Find(v){FD6.q=v.trim();FD6.hit=null;clearTimeout(f6tt);const n=++f6qn;f6grid();if(!FD6.q)return;
 f6tt=setTimeout(async()=>{const q=FD6.q,no=()=>[];const [w,p]=await Promise.all([rpc('pick3_work_search',{q}).catch(no),rpc('people_search',{q}).catch(no)]);if(n!==f6qn)return;
  let W=(w||[]).filter(x=>x.img&&(x.tid||x.key)).slice(0,6).map(x=>({key:x.key||'',tid:x.tid||null,title:x.title,img:x.img}));const P=(p||[]).slice(0,6);await loadNames(P.map(x=>x.name)).catch(()=>{});
  let A=P.filter(x=>c2Ph(x.name)).map(x=>({a:1,pid:+x.id,name:x.name}));if(!W.length&&!A.length&&q.length>1)W=(await fstTmdb(q)).map(x=>({key:x.key,tid:null,title:x.title,img:x.img}));if(n!==f6qn)return;
  FD6.hit=f6step()?[...A,...W]:[...W,...A];try{track('fst_search',{m:{n:FD6.hit.length,f6:1}})}catch(e){}f6grid()},260)}
let f6nx=0;
function f64Pick(x){const l=FD6.tp[x.a?1:0],i=l.findIndex(y=>f6id(y)===f6id(x));clearTimeout(f6nx);if(i>=0)l.splice(i,1);else{if(l.length>1)l.shift();l.push(x)}FD6.q='';FD6.hit=null;f6qn++;
 if(i<0)try{track('fst_taste',{m:{k:x.a?'a':'w',key:String(f6id(x)).slice(0,24)}})}catch(e){}
 f64Taste(1);if(!FD6.step&&FD6.tp[0].length>1&&FD6.tp[1].length<2)f6nx=setTimeout(()=>{if(FD6.V===FD6V.taste&&!FD6.step&&!FST.busy){FD6.step=1;f64Taste(1)}},650)}
function f64Taste(re){if(re)FD6.tr=(FD6.tr||0)+1;f64Data();const o=fstEl();o.setAttribute('aria-label','재밌게 본 작품과 좋아하는 배우 고르기');return f64Show(o,'taste'+(FD6.tr||0),FD6V.taste)}
function f64Start(){const [w,a]=FD6.tp;if(!w.length&&!a.length)return fstGo({k:'h'});try{w.forEach(x=>{if(x.tid)favAdd('w',x.tid,x.title)});a.forEach(x=>favAdd('a',+x.pid,x.name))}catch(e){}
 return fstGo({k:'m',key:w.map(f6id).join()+'|'+a.map(f6id).join(),n:''})}
/* 첫 배역을 부르는 동안: 주황 면이 화면을 채움 */
FD6V.load={html:()=>f6p('or','o')+`<div class="t k num n0" data-e="lg">CASTVERSE</div>`+f6t('q',`<h1 class="n" style="font-size:${FD6.nar?84:120}px;line-height:1.05">첫 배역을<br>부르고 있어요</h1><span class="ld" aria-hidden="true"><i></i></span>`,'k'),lay(){const {W,H,nar}=FD6;f6put('or',-H*FD6T,W+2*H*FD6T,0,H);f6at('lg',nar?36:56,30,'font-size:34px');f6at('q',nar?36:56,H*.3)}};
function f64Load(){const o=document.getElementById('fstov');if(o)f64Show(o,'load',FD6V.load)}
{const fp=fstPaint;fstPaint=function(){if(f64Ok()){if(FD6.V===FD6V.load||FD6.host!==document.getElementById('fstov')||!FD6.host){FD6.step=0;FD6.q='';FD6.tr=(FD6.tr||0)+1}f64Taste();return}return fp.apply(this,arguments)};
 const fr=fstRec;fstRec=function(k){return f64Ok()?Promise.resolve(FST.rec[k]||[]):fr.apply(this,arguments)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.f64 [data-f6]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.f6;
 if(a==='code')f6code();else if(a==='wait')gateWait();
 else if(a==='tk'){const x=FD6.gL&&FD6.gL[+b.dataset.i];if(x&&!FST.busy)f64Pick(x)}
 else if(a==='un'){clearTimeout(f6nx);FD6.tp[+b.dataset.k].splice(+b.dataset.i,1);f64Taste(1)}
 else if(a==='tw'){FD6.step=0;FD6.q='';f64Taste(1)}else if(a==='ta'){clearTimeout(f6nx);FD6.step=1;FD6.q='';f64Taste(1)}
 else if(a==='start'){if(!FST.busy)f64Start()}
 else if(a==='next'||a==='prev'){const c=document.querySelector('#dna .dns-c.on'),o=c&&c.querySelector(`[data-act="dna-sn"][data-d="${a==='next'?1:-1}"]`);if(o){o.click();f64Rep()}}
 else if(a==='ans'){const o=document.querySelector(`#dna .dns [data-act="r5-ans"][data-r="${b.dataset.r}"]`);if(o){o.click();f64Rep()}}
 else if(a==='fit'){const o=document.querySelector(`#dna .dns [data-act="dna-fit"][data-k="${b.dataset.k}"]`);if(o){o.click();f64Rep(1);fitMark()}}
 else if(a==='menu'){try{track('fst_anchor',{m:{k:'menu_'+b.dataset.k}})}catch(x){}fstClose();try{FS.on&&fsEnd(false)}catch(x){}setTimeout(()=>dtMenu(b.dataset.k),30)}});

/* ---------- 3. 여섯 칸: 첫 리포트 전에는 메뉴 자리에 내가 고른 얼굴 ---------- */
function f6votes(){let S={};try{S=JSON.parse(sessionStorage.getItem('dc_f6n')||'{}')}catch(e){}const P=pend(),L=dn9Log().slice(-FST_N).map(v=>{let n=S[v.c]||'';if(!n)for(const t of DECK||[])for(const r of t.roles||[])if(+r.id===+v.r){const c=(r.cands||[]).find(x=>+x.id===+v.c);if(c)n=c.name}
  if(!n){const p=P.find(x=>+x.rid===+v.r);if(p&&p.nm)n=p.nm}if(n)S[v.c]=n;return {c:v.c,n}});try{sessionStorage.setItem('dc_f6n',JSON.stringify(S))}catch(e){}return L}
const f6bg=(u,w,h)=>{const p=pfPath(u),f=p&&PF.f[p];if(p&&!(p in PF.f))pfAsk(p);const q=f&&f[0]&&f[5]>0?[f[2],f[3],f[4],f[5],f[1]/f[0]]:[.24,.16,.52,.46,1.5],iw=Math.max(w*1.02,w*.86/q[2]),ih=iw*q[4];return `<img class="nc-keep" alt="" src="${esc(u)}" style="width:${iw.toFixed(1)}px;left:${Math.max(w-iw,Math.min(0,w/2-(q[0]+q[2]/2)*iw)).toFixed(1)}px;top:${Math.max(h-ih,Math.min(0,h*.46-(q[1]+q[3]/2)*ih)).toFixed(1)}px">`};
{const hd=dtHead;dtHead=function(){const h=dtEl().querySelector('.dt-hd'),lk=f64Ok()&&opLocked();if(h)h.classList.toggle('f6t',lk);if(!lk)return hd.apply(this,arguments);
  h.classList.remove('two');const V=f6votes(),n=V.length,miss=V.map(v=>v.n).filter(x=>x&&!c2Ph(x)&&!FD6['n'+x]);if(miss.length){miss.forEach(x=>FD6['n'+x]=1);loadNames(miss).then(()=>dtPaint()).catch(()=>{})}
  const l=`<span class="f6lg">CASTVERSE</span><span class="f6tx">${n>=FST_N?'<b>분석이 준비됐어요</b><small>내가 어떤 배우와 배역에 끌리는지 볼까요?</small>':`<b>${n?`${['','한','두','세','네','다섯'][FST_N-n]} 번만 더 골라 보세요`:'어울리는 배우를 여섯 번 골라 보세요'}</b><small>내가 어떤 배우와 배역에 끌리는지 분석해 드려요</small>`}</span><span class="f6sl" role="img" aria-label="여섯 번 중 ${Math.min(n,FST_N)}번 골랐어요">${Array.from({length:FST_N},(_,i)=>{const v=V[i],u=v&&v.n&&c2Ph(v.n);return `<i class="${v?u?'':'nf':i===n?'nx':''}${v&&i===n-1&&FD6.pop!==v.c&&DT.a?' pop':''}">${u?f6bg(u,62,72):''}</i>`}).join('')}</span>`;
  const L=h.querySelector('.dt-l');if(L._f!==l||L._h!=='f6'){const t=L._f&&l.replace(/ pop/g,'')===L._f.replace(/ pop/g,'');L._h='f6';L._f=l;if(!t||!L.querySelector('.f6sl')){L.innerHTML=l;const v=V[n-1];if(v&&/ pop/.test(l))FD6.pop=v.c}}}}

/* ---------- 4. 리포트 다섯 장 ---------- */
{const ds=dnaStory;dnaStory=function(R,code,nm,rep,AX,bi){FD6.r={R,code,nm:nm||code,AX,bi};return ds.apply(this,arguments)};
 const dp=dnaPaint;dnaPaint=function(){const r=dp.apply(this,arguments);if(document.querySelector('#dna .dns')){FD6.fw=0;f64Rep()}else{const h=document.getElementById('dna');if(h&&h.querySelector('#dnCalc'))f64CalcOn();else if(h)f64Hide(h)}return r}}
/* 여섯 표를 읽는 동안: 내가 고른 여섯 얼굴이 화면을 채우고 차례로 색이 돌아옴. 글과 막대는 원래 화면의 것을 따라감 */
FD6V.calc={html:()=>(FD6.cs=f6votes().map(v=>v.n).filter(n=>n&&dnaPh(n)),FD6.cs.map((n,i)=>f6p('k'+i,'bw',dnaPh(n),'',780)).join(''))+f6p('or','o')+f6t('q',`<h1 class="n" style="font-size:${FD6.nar?52:64}px">내 여섯 선택을<br>읽고 있어요</h1>`,'k')+f6t('g','<p id="f6cT" role="status" style="font-weight:700;font-size:20px;min-height:58px"></p><span class="ld cb" aria-hidden="true"><i></i></span>','k'),
 lay(){const {W,H,nar}=FD6,bh=nar?250:200,n=FD6.cs.length;if(n>4&&nar){/* 세로로 긴 창은 세 명씩 두 줄 */const hh=(H-bh)/2,tl=hh*FD6T;for(let j=0;j<n;j++){const c=j%3,r=j/3|0,w=(W-tl*.5)/3,x=c*w-tl*.25;f6put('k'+j,c?x+3:-tl,(c?w-3:w+x+tl)+(c===2?tl:0),r*hh,hh-3,{fh:.66})}}else if(n)f6row('k',n,0,H-bh-3,{fh:.62});f6put('or',-H*FD6T,W+2*H*FD6T,H-bh,bh);f6at('q',36,H-bh+(nar?48:26));f6at('g',W*(nar?.55:.56),H-bh+(nar?62:52),`width:${W*(nar?.4:.36)}px`);f64Calc()}};
function f64Calc(){const a=document.getElementById('dnCalc'),b=document.getElementById('dnCalcB'),t=document.getElementById('f6cT');if(!a||!t)return;if(t.textContent!==a.textContent)t.textContent=a.textContent;const p=parseFloat(b&&b.style.width)||4,i=FD6.e.querySelector('.cb i');if(i)i.style.width=p+'%';FD6.cs.forEach((_,j)=>f6q('k'+j).classList.toggle('bw',p<(j+1)*95/FD6.cs.length))}
function f64CalcOn(){const h=document.getElementById('dna');if(h&&h.querySelector('#dnCalc'))f64Show(h,'calc',FD6V.calc)}
setInterval(()=>{if(FD6.V===FD6V.calc&&FD6.e&&FD6.e.isConnected&&!document.hidden)f64Calc()},160);
const f6sc=v=>Math.round(50+50*Math.min(1,Math.abs(v))),f6side=i=>FD6.r.R.v[i]>=0?FD6.r.AX[i][2]:FD6.r.AX[i][4];
const f6rs=()=>(DNA.d.roles||[]).map((r,i)=>({rid:+(r.rid||r.id),tid:r.tid,ch:chS(r.ch),title:r.title,n:DNA.pick['r'+i],cands:r.cands||[]})).filter(x=>x.n&&dnaPh(x.n)).slice(-6);
const f6q1=s=>document.querySelector('#dna .dns-c.on '+s),f6tx=e=>e?e.textContent.trim():'';
const f6ax=(i,one)=>{const {R,AX}=FD6.r,A=AX[i],l=R.v[i]>=0,s=f6sc(R.v[i]),on=i===FD6.r.bi;return `<div>${l?`<b class="${on?'gd':''}">${esc(A[2])}${one?'':' '+s}</b><u>${esc(A[4])}</u>`:`<u>${esc(A[2])}</u><b class="${on?'gd':''}">${esc(A[4])}${one?'':' '+s}</b>`}<span class="ab${on?' on':''}"><i style="${l?'right':'left'}:50%;width:${Math.max(1,s-50)}%"></i></span></div>`};
function f6bar(){const S=document.querySelectorAll('#dna .dns-c'),n=[...S].findIndex(x=>x.classList.contains('on')),z=n===S.length-1,q=!!f6q1('.r5-q'),nx={b:'가장 강하게 끌린 결 &gt;',r:'고른 순간 다시 보기 &gt;',m:'내 캐스팅 스타일 &gt;',z:'감독 명함 받기 &gt;'};
 return `<div class="bar">${n?f6b('&lt; 이전','','data-f6="prev"'):'<span></span>'}<div class="pg" role="img" aria-label="${S.length}장 가운데 ${n+1}장">${[...S].map((_,i)=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div>${z?f6b('캐스팅 이어 가기 &gt;','m'+(DNA.fit?'':' dns-sk'),'data-act="fst-anchor"'):q?f6b('정답 바로 보기','','data-f6="next"'):f6b(nx[S[n+1].dataset.p],'m','data-f6="next"')}</div>`}
const f6del=(k,i,d)=>{const q=f6q(k);if(q)q.style.animationDelay=i*d+'ms'};
/* 나란한 사선 사진 n장을 왼쪽 끝부터 오른쪽 끝까지 */
function f6row(pre,n,y,ph,o,x0,x1){const {W}=FD6,tl=ph*FD6T;x0=x0||0;x1=x1||W;const w=(x1-x0-tl*.5)/n;for(let j=0;j<n;j++){const x=x0+j*w-tl*.25;f6put(pre+j,j||x0?x+3:-tl,(j||x0?w-3:w+x+tl)+(j===n-1&&x1===W?tl:0),y,ph,o);f6del(pre+j,j,80)}return j=>j||x0?x0+j*w-tl*.25:0}
const FD6R={
 a:{html(){const {R,code,nm,bi}=FD6.r,L=FD6.rs=f6rs(),n=Object.keys(DNA.pick).length+(R.role?1:0),two=nm.length>7;return L.map((r,i)=>f6p('k'+i,'grow',dnaPh(r.n))+f6t('r'+i,`<div style="font-size:15px;font-weight:700">${esc(r.ch)}</div>`,'n0')).join('')
  +f6t('q',`<p class="k1">${n}번의 선택으로 읽어 낸 당신은</p><h1 class="n gd" style="font-size:${f6big(nm,FD6.W*(FD6.nar?.56:.6),FD6.nar?104:118)}px;margin-top:4px">${esc(nm)}</h1><p style="font-size:20px;font-weight:700;margin-top:14px">${prefSure(R,bi)?'이런 배역에 어울리는 배우에게 끌려요':'아직은 살짝 기운 정도라,<br>표가 쌓이면 바뀔 수 있어요'}</p>`)
  +f6t('ax',`<div class="num" style="font-size:58px;letter-spacing:.06em;margin-bottom:14px" aria-label="유형 코드 ${esc(code)}">${[...code].map((c,i)=>i===bi?`<span class="gd">${esc(c)}</span>`:esc(c)).join('')}</div><div class="ax">${[0,1,2,3].map(i=>f6ax(i)).join('')}</div>`)},
  lay(){const {W,H,nar}=FD6,ph=H*(nar?.55:.5),n=FD6.rs.length;if(n){const X=f6row('k',n,0,ph,{fh:.62});FD6.rs.forEach((r,i)=>{f6at('r'+i,(i?X(i):0)+44*FD6T+16,ph-38)})}f6at('q',36,ph+(nar?36:26));f6at('ax',W-(nar?376:470),ph+(nar?34:20),`width:${nar?330:420}px`)}},
 b:{html(){const {R,bi}=FD6.r,E=[];R.ev.axis[bi].filter(x=>(R.v[bi]>=0?x.v>.02:x.v<-.02)&&x.nm&&dnaPh(x.nm)).sort((x,y)=>Math.abs(y.v)-Math.abs(x.v)).forEach(x=>{if(!E.some(y=>y.nm===x.nm))E.push(x)});FD6.ev=E.slice(0,3);if(!FD6.ev.length)FD6.ev=f6rs().slice(0,3).map(r=>({nm:r.n,label:r.ch+' 역의 '}));const w=prefWit(R,bi,R.v[bi]>=0?FD6.r.AX[bi][1]:FD6.r.AX[bi][3]),nar=FD6.nar;
   return FD6.ev.map((x,j)=>f6p('k'+j,'grow',dnaPh(x.nm),'',780)+f6t('n'+j,`<div class="k0">${esc(x.label.slice(0,x.label.lastIndexOf('의 ')).replace(/ 역$/,''))}</div><div class="n" style="font-size:${f6big(f6two(x.nm),FD6.W*.24,40)}px">${f6two(x.nm)}</div>`,'n0')).join('')
   +f6t('q',`<div class="row" style="align-items:flex-end;gap:16px;flex-wrap:nowrap"><span class="num cr" style="font-size:${nar?250:230}px">${f6sc(R.v[bi])}</span><b class="gd n" style="font-size:${f6big(f6side(bi),nar?170:240,nar?84:88)}px;padding-bottom:${nar?14:10}px">${esc(f6side(bi))}</b></div>`)
   +f6t('g',`<p style="font-weight:700;font-size:19px" class="gd">가장 강하게 끌린 결</p><p class="n" style="font-size:${nar?29:34}px;line-height:1.3;margin-top:8px">${prefSay(R,bi,esc(f6side(bi)))}</p>${w&&!nar?`<p style="font-weight:700;margin-top:10px">${esc(w)}</p>`:''}<div class="ax" style="margin-top:20px">${f6ax(bi,1)}</div>`)},
  lay(){const {W,H,nar}=FD6,hd=nar?320:290,n=FD6.ev.length,X=f6row('k',n,hd,H-hd,{fh:n<3?.6:.74});FD6.ev.forEach((_,j)=>{const q=f6q('n'+j),h=q.offsetHeight;f6at('n'+j,X(j)+(j?(h+24)*FD6T:0)+(j?26:36),H-h-28)});f6at('q',36,nar?34:26);f6at('g',nar?520:640,nar?42:32,`width:${nar?W-560:Math.min(660,W-680)}px`)}},
 r:{html(){const q=f6q1('.r5-q'),V=r5Votes().slice(-6),slow=r5Slow(),nar=FD6.nar;FD6.ra=!q;if(q){FD6.op=[...q.querySelectorAll('[data-r]')].map(b=>V.find(x=>x.rid===+b.dataset.r)||r5Votes().find(x=>x.rid===+b.dataset.r)).filter(Boolean);
    return f6t('q',`<h1 class="n" style="font-size:${nar?42:50}px">가장 오래 고민한 배역은 누구였을까요?</h1>`)+FD6.op.map((x,j)=>f6p('k'+j,'go grow',dnaPh(x.pick),`data-f6="ans" data-r="${x.rid}" aria-label="${esc(x.ch)}"`,780)+f6t('n'+j,`<div class="k0">《${esc(x.title)}》</div><div class="n" style="font-size:${f6big(x.ch,FD6.W*.25,nar?40:50)}px">${esc(x.ch)}</div>`,'n0')).join('')}
   FD6.op=V;FD6.slow=slow;const d=document.createElement('div');d.innerHTML=r5Fact();const num=f6tx(d.querySelector('.r5-fx>b')),say=f6tx(d.lastElementChild);
   return f6t('q',`<p style="font-weight:700;font-size:19px">${esc(f6tx(f6q1('.r5-v')))}</p><h1 class="n" style="font-size:${f6big(`${slow.ch} 앞에서 ${r5Long(slow.b.ms)}`,FD6.W-(nar?380:420),nar?50:58)}px;margin-top:4px">${esc(slow.ch)} 앞에서 <span class="cr">${esc(r5Long(slow.b.ms))}</span></h1>`)
    +f6t('g',`<div class="num cr" style="font-size:52px">${esc(num).replace('/',' / ').replace('배','<span class="n" style="font-size:34px">배</span>')}</div><p style="font-weight:700;margin-top:6px">${esc(say)}</p>`)
    +V.map((x,i)=>{const s=x===slow;return f6p('b'+i,(s?'cr':'g')+' grow')+f6p('k'+i,'grow',dnaPh(x.pick))+f6t('s'+i,`<span class="num" style="font-size:${s?46:30}px">${r5Sec(x.b.ms)}</span>`,'n0 grow'+(s?' k':''))+f6t('n'+i,`<b>${esc(x.ch)}</b>`,'n0'+(s?' k':''))}).join('')},
  lay(){const {W,H,nar}=FD6;if(!FD6.ra){const hd=nar?112:104,X=f6row('k',FD6.op.length,hd,H-hd,{});f6at('q',36,nar?28:18);FD6.op.forEach((_,j)=>f6at('n'+j,X(j)+(j?70*FD6T+26:36),H-(nar?100:112)));return}
   f6at('q',36,24);f6at('g',W-(nar?300:330),24,`width:${nar?270:300}px`);const V=FD6.op,n=V.length,w=(W-H*FD6T*.3-20)/n,fh=Math.min(w*(nar?1.32:1.02),H*.34),mx=H-160,f=FD6.slow.b.ms;
   V.forEach((x,i)=>{const s=x===FD6.slow,h=fh+50+(mx-fh-50)*Math.pow(x.b.ms/f,1.05),y=H-h,X=10+i*w;f6put('b'+i,X,w-8,y+fh,h-fh);f6put('k'+i,X+(h-fh)*FD6T,w-8,y,fh,{fy:.46,fh:.8});f6at('s'+i,s?X+(h-fh-40)*FD6T+18:X+h*FD6T+8,s?y+fh+18:y-42);f6at('n'+i,X+30*FD6T+16,H-42,`max-width:${w-40}px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`);['b','k','s'].forEach(q=>f6del(q+i,i,70))})}},
 m:{html(){const {R}=FD6.r,XP=R.xp||{e:0,n:0},nar=FD6.nar,L=FD6.rs=f6rs(),t=f6tx(f6q1('.dns-h2')),p=Math.max(5,Math.min(95,50+45*XP.e)),N=[...document.querySelectorAll('#dna .dns-c.on .r5-n3>div')].map(d=>[f6tx(d.querySelector('b')),[...d.childNodes].filter(x=>x.nodeType===3).map(x=>x.data).join('').trim(),f6tx(d.querySelector('small'))]);
   FD6.qd=(R.orig>0?'O':'N')+(R.star>0?'S':'G');const Q=k=>`<b style="font-size:19px">${esc(DNA_QD[k][1])}</b><br>${k[0]==='O'?'원작 그대로':'새 해석'}, ${k[1]==='S'?'알려진 배우':'숨은 원석'}`;
   return f6p('mp','g')+f6p('qd','')+f6p('v','')+f6p('hz','')+f6t('q',`<p class="k1">캐스팅 감독으로서 당신은</p><h1 class="n" style="font-size:${nar?39:48}px;margin-top:10px">${esc(t)}</h1>${N.length?`<div class="ax" style="margin-top:${nar?50:36}px"><div>${p<50?'<b>첫눈에</b><u>끝까지 살펴</u>':'<u>첫눈에</u><b>끝까지 살펴</b>'}<span class="ab"><i style="left:${Math.min(p,50)}%;width:${Math.max(1,Math.abs(50-p))}%;background:var(--ds-info)"></i></span></div></div><div class="row" style="gap:${nar?14:20}px 38px;margin-top:${nar?40:30}px">${N.map(x=>`<div><span class="num cr" style="font-size:${nar?50:58}px">${esc(x[0])}</span> ${esc(x[1])}<p style="font-weight:700">${esc(x[2])}</p></div>`).join('')}</div>`:''}`)
   +L.map((r,i)=>f6p('k'+i,'grow',dnaPh(r.n))+f6t('n'+i,`<b>${esc(r.ch)}</b>`,'n0')).join('')+['OS','NS','OG','NG'].map(k=>f6t('c'+k,Q(k),'n0')).join('')+'<div class="dot" data-e="me"></div>'+f6t('mt','<b>나</b>','n0')},
  lay(){const {W,H,nar}=FD6,o=W*(nar?.36:.38),L=y=>o+(H-y)*FD6T,V=y=>L(y)+(W-L(y))/2,my=H*.5,top=70,bot=H-74,rh=(bot-top)/3,phh=Math.min(rh-34,nar?180:220),pw=phh/1.38;f6put('mp',o,W-o+H*FD6T,0,H);
   const up=FD6.qd[1]==='S',l=FD6.qd[0]==='O',y0=up?0:my,b=y0+my;f6put('qd',l?L(b):V(b),l?V(b)-L(b):W-V(b)+my*FD6T,y0,my);f6q('qd').style.background='#282828';f6put('v',V(H),3,0,H);f6q('v').style.background='#555';f6put('hz',L(my),W-L(my),my-1,2);f6q('hz').style.background='#555';
   /* 고른 배우를 원작과의 거리와 인지도 자리에. 가로 넷, 세로 셋 칸에서 가장 가까운 빈칸으로 */
   const C=[];for(let r=0;r<3;r++)for(let c=0;c<4;c++)C.push([r,c]);FD6.rs.forEach((r,i)=>{const a=r.cands.map(c=>+c.pop||0).sort((x,y)=>y-x),c=r.cands.find(x=>x.name===r.n)||{},x=c.gap==='가까움'?.3:c.gap==='보통'?1.5:c.gap?2.7:1.5,y=a.length>1?a.indexOf(+c.pop||0)/(a.length-1)*2:1;
    C.sort((p,q)=>Math.hypot(p[1]-x,(p[0]-y)*1.2)-Math.hypot(q[1]-x,(q[0]-y)*1.2));const [ry,cx]=C.shift(),Y=top+ry*rh+(rh-phh-28)/2,x0=L(Y+phh)+24,cw=(W-x0-30)/4,X=x0+cx*cw+(cw-pw-phh*FD6T)/2;f6put('k'+i,X,pw,Y,phh,{fy:.46,fh:.8});f6del('k'+i,i,70);f6at('n'+i,X+2,Y+phh+4,`font-size:15px;white-space:nowrap;max-width:${cw-6}px;overflow:hidden;text-overflow:ellipsis`)});
   const {R}=FD6.r;let Y=top+(bot-top)*(.5-R.star*.42);const X=L(Y)+(W-L(Y))*(.5-R.orig*.42);/* 얼굴을 가리면 같은 칸 안에서 사진 바로 위로 */{for(let i=0;i<FD6.rs.length;i++){const s=f6q('k'+i).style,l=parseFloat(s.left),t=parseFloat(s.top)-FD6.oy;if(X>l-10&&X<l+parseFloat(s.width)+10&&Y>t-10&&Y<t+phh+10){const u=t-20;if((u<my)===(Y<my)&&u>top-30)Y=u;break}}}f6at('me',X,Y);f6at('mt',X+28,Y-13,'text-shadow:0 0 8px #000,0 0 4px #000');
   const g=k=>`font-size:15px;line-height:1.5;color:${k===FD6.qd?'#fff':'#a9a59d'};`,rr='left:auto;right:24px;text-align:right';f6at('cOS',L(30)+20,12,g('OS'));f6at('cNS',0,12,g('NS')+rr);f6at('cOG',L(H-36)+22,H-60,g('OG'));f6at('cNG',0,H-60,g('NG')+rr);f6at('q',36,nar?90:48,`width:${o-(nar?40:20)}px`)}},
 z:{html(){let C={};try{C=JSON.parse(localStorage.getItem('dc_dna')||'{}').card||{}}catch(e){}const {nar,W,H}=FD6,cw=Math.min(W*(nar?.5:.4),H*.82),me=typeof PROF!=='undefined'&&PROF&&PROF.nickname&&!(USER&&USER.is_anonymous)?PROF.nickname:'게스트',F=DNA.fit;
   return f6p('bg','g')+f6t('cd',`<div class="card r" style="--w:${cw}px;left:${cw*.06}px;top:${cw*.48}px"><div class="num" style="font-size:${cw*.075}px">CASTING DNA</div><div><div class="num gd" style="font-size:${cw*.17}px;letter-spacing:.06em">${esc(C.code||FD6.r.code)}</div><b style="font-size:${cw*.042}px">${esc(C.nm||FD6.r.nm)} 배역에 끌리는 캐스팅 디렉터</b></div></div><div class="card f" style="--w:${cw}px;left:0;top:0"><b class="num" style="font-size:${cw*.05}px">CASTVERSE</b><div><div class="n" style="font-size:${f6big(me,cw*.8,cw*.12)}px">${esc(me)}</div><b style="font-size:${cw*.042}px">캐스팅 디렉터</b><p style="font-size:${cw*.03}px;margin-top:4px">${esc(C.dir||'')}${C.spec?', '+esc(C.spec):''}</p></div></div>`)
   +f6t('q',`<h1 class="n" style="font-size:${nar?40:50}px">이 분석,<br>얼마나 맞았나요?</h1><div class="fitb two" style="margin-top:28px">${[['no','전혀'],['bit','조금'],['much','상당히'],['all','완전히']].map(([k,l])=>f6b(l,'',`data-f6="fit" data-k="${k}" aria-pressed="${F===k}"`)).join('')}</div><div class="fita" role="status">${fitHTML()}</div>${typeof dnaShBtn==='function'&&dnaShBtn()?f6u('내 유형 공유하기','data-act="dna-share"'):''}`)},
  lay(){const {W,H,nar}=FD6,o=W*.62;f6put('bg',o,W-o+H*FD6T,0,H);f6at('cd',nar?50:90,H*(nar?.24:.12));const x=o+H*FD6T*.75+(nar?6:30);f6at('q',x,H*(nar?.2:.08),`width:${Math.min(nar?270:360,W-x-34)}px`)}}};
for(const k in FD6R){const v=FD6R[k],h=v.html;v.bar=1;v.html=()=>h()+f6bar()}
function f64Rep(re){const h=document.getElementById('dna'),c=h&&h.querySelector('.dns-c.on');if(!c)return;if(!f64Ok()){f64Hide(h);return}if(re)FD6.fw=(FD6.fw||0)+1;const p=c.dataset.p;f64Show(h,'rep'+p+(p==='r'?c.querySelector('.r5-q')?'q':'a':'')+(p==='z'?FD6.fw||0:''),FD6R[p])}

/* ---------- 5. 먼저 이것부터: 제안 하나만 ---------- */
FD6V.anc={html(){const s=R5.pick||{k:'vs'},C=r5Copy(s),nar=FD6.nar,rs=f6rs(),sv=(typeof BUD_SAVED!=='undefined'&&BUD_SAVED===true)||(USER&&!USER.is_anonymous),rem=s.k==='rem',mn=(k,n)=>`<button type="button" data-f6="menu" data-k="${k}">${n}</button>`;
  let P=[],R=[];if(rem){P=rs.filter(x=>x.tid===s.tid).slice(0,2);R=(s.nm||[]).filter(dnaPh).slice(0,3)}else if(s.k==='a')R=[s.x.n];else if(s.k==='lg')R=rs.slice().sort((a,b)=>{const f=x=>+((x.cands.find(c=>c.name===x.n)||{}).pop)||0;return f(a)-f(b)}).map(x=>x.n).filter((x,i,a)=>a.indexOf(x)===i).slice(0,4);else R=r5Pair();FD6.an={rem,P,R};
  const c0=rem&&s.ch,q=rem?`내 《${esc(s.title)}》에 ${s.n===1?'한':s.n===2?'두':s.n===3?'세':s.n===4?'네':s.n} 자리 남았어요`:s.k==='a'?esc(C[1]):esc(C[1]),ti=c0?`${esc(c0)}${s.orig?'<br>대신 누구?':',<br>나라면 누구?'}`:s.k==='a'?f6two(s.x.n):esc(C[0]);
  return `<div class="t mnu" data-e="mn"><span class="num">CASTVERSE</span>${mn('cast','캐스팅')}${mn('explore','아카이브')}${mn('talk','이야기')}${mn('me','나')}</div>`+f6t('q',`<p class="k1">모든 메뉴가 열렸어요</p><h1 class="n" style="font-size:${f6big(q,FD6.W-(sv?80:nar?300:430),nar?44:50)}px">${q}</h1>`)
   +P.map((x,j)=>f6p('k'+j,'grow',dnaPh(x.n),'',780)+f6t('n'+j,`<div class="k0">${esc(x.ch)}</div><div class="n" style="font-size:${f6big(f6two(x.n),FD6.W*.15,30)}px">${f6two(x.n)}</div>`,'n0')).join('')+f6p('m0','o')
   +f6t('t0',`<div class="k0">${rem?'다음 배역':s.k==='a'?'이 배우의 자리':'이번엔'}</div><div class="n" style="font-size:${f6big(ti,FD6.W*(rem?.3:.33),nar?64:84)}px;margin-top:6px">${ti}</div>`,'k')+R.map((n,j)=>f6p('c'+j,'go'+(rem?'':' grow'),dnaPh(n),`${C[4]} aria-label="${esc(dtNm(n))}, ${esc(C[2])}"`,rem?500:780)).join('')+f6t('t1',f6b(esc(C[2])+' &gt;','k',C[4]),'k')
   +(sv?'':f6t('ac',`<div class="row" style="justify-content:flex-end;flex-wrap:nowrap">${nar?'':'<span style="font-weight:700;text-align:right;font-size:15px">기록이 이 기기에만 있어요</span>'}${f6b('계정 받기','','data-act="op-save"')}</div>`))},
 top:72,lay(){const {W,H,nar}=FD6,{rem,P,R}=FD6.an,hd=nar?116:112,ph=H-hd,tl=ph*FD6T,n=P.length;f6at('mn',0,-72);f6at('q',36,nar?18:14);f6at('ac',0,nar?32:28,'left:auto;right:32px');
  if(rem){const w=W*(n?nar?.2:.19:0);P.forEach((x,j)=>{f6put('k'+j,j?j*w:-tl,j?w-3:w+tl-3,hd,ph,{});f6at('n'+j,j?j*w+90*FD6T+16:28,H-f6q('n'+j).offsetHeight-26)});const x=n?n*w:-tl,L=y=>(n?x:0)+(H-y)*FD6T*(n?1:0);f6put('m0',x,W-x+tl,hd,ph);f6at('t0',L(hd+130)+34,hd+(nar?46:40));const y=hd+(nar?270:270),ch=Math.min(H-116-y,(W-L(y)-80)/3*1.7),c=Math.min((W-L(y+ch)-110)/3,ch*.95);R.forEach((_,j)=>f6put('c'+j,L(y+ch)+34+j*c,c-8,y,ch,{fy:.45,fh:.7}));f6at('t1',L(H-70)+36,H-94);return}
  if(nar&&R.length>1){/* 세로로 긴 창: 사진이 위를 다 채우고 내 자리는 아래 주황 띠 */const pp=Math.round(ph*.6),y=hd+pp;f6row('c',Math.max(1,R.length),hd,pp-3,{fh:R.length>1?.66:.72});f6put('m0',-H*FD6T,W+2*H*FD6T,y,H-y);f6at('t0',36,y+(H-y)*.14);f6at('t1',36,H-112);return}
  const ow=W*(nar?.46:.42);f6put('m0',-tl,ow+tl,hd,ph);f6at('t0',36,hd+ph*.18);f6at('t1',36,hd+ph*.62);f6row('c',Math.max(1,R.length),hd,ph,{fh:R.length>1?.62:.5},ow+tl*.25+0,W)}};
function f64Anc(){const o=document.getElementById('fstov');if(o)f64Show(o,'anc',FD6V.anc)}
{const fa=fstAnchor;fstAnchor=async function(){const p=fa.apply(this,arguments);if(f64Ok()&&typeof DNA!=='undefined'&&DNA.d&&DNA.res){const o=document.getElementById('fstov');if(o)f64Show(o,'ancw',{html:()=>f6p('or','o')+f6t('q',`<h1 class="n" style="font-size:${FD6.nar?84:120}px;line-height:1.05">먼저<br>이것부터</h1><span class="ld" aria-hidden="true"><i></i></span>`,'k'),lay(){const {W,H,nar}=FD6;f6put('or',-H*FD6T,W+2*H*FD6T,0,H);f6at('q',nar?36:56,H*.3)}})}
  const r=await p;if(document.body.classList.contains('r5-open'))f64Anc();return r}}
