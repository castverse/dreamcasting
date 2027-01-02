/* ================= 12/2 사진 연출 원칙 (디자인 시안 "캐스트버스 사진과 포스터 연출 시안") =================
   1) 이목구비 전부: 배우 사진마다 저장된 얼굴 위치(img_face, 165_img_face)로 자름. 눈높이를 칸의 40% 선에,
      얼굴(이마~턱)은 칸 안에, 같은 칸 크기면 얼굴 크기도 비슷하게(칸 높이의 40% 안팎)
   2) 원형 사진 없앰: 사람 사진이 동그란 칸이면 3:4 세로 칸(모서리 8~14)으로
   3) 사진과 틀: 사진 아래쪽 색을 뽑아 --tc로 넘김(카드 바탕, 그라데이션이 이 색을 씀)
   4) 고해상도만: 화면 표시 크기 x 기기 배율보다 작은 크기를 쓰지 않음. 원본이 모자라면 확대하지 않고 블러 확장
   포스터처럼 얼굴 정보가 없는 사진은 칸 비율이 사진과 다를 때만 같은 사진 블러로 넓힘 */
const PF={f:{},ask:new Set(),t:0,nat:{},tc:{},ro:null};
const PF_SZ=[['w185',185],['w342',342],['h632',421],['w500',500],['w780',780],['w1280',1280],['original',1e9]];
/* 12/23 위키미디어 배우 사진(컬러 우선, 282)의 얼굴 위치 키. 같은 규칙이 tools/face_batch.py wmkey, tools/face_check.py에 있으므로 함께 고칠 것(docs/rules/2026-12-23-wiki-face.md) */
const pfWm=u=>{const m=/(?:upload|thumb)\.wikimedia\.org\/[^?#]*?\/[0-9a-f]\/([0-9a-f]{2})\/(?:[^?#]*\/)?([^\/?#]+)\.(jpe?g|png)(?:[\"')?#]|$)/i.exec(u||'');return m&&'wm_'+m[1]+'_'+m[2].replace(/[^A-Za-z0-9_-]/g,'').slice(-30)+'.'+m[3].toLowerCase().replace('jpeg','jpg')};
/* 12/23 배역 사진(role_pic) 일부는 TVmaze 사진이라 'tvm_번호.jpg'로 얼굴 위치를 찾음 */
const pfPath=u=>{const m=/image\.tmdb\.org\/t\/p\/[a-z0-9]+\/([A-Za-z0-9_-]+\.(?:jpg|png))/.exec(u||'');if(m)return m[1];const v=/static\.tvmaze\.com\/uploads\/images\/\w+\/\d+\/(\d+\.(?:jpg|png))/.exec(u||'');return v?'tvm_'+v[1]:pfWm(u)};
const pfSrc=el=>el.tagName==='IMG'?(el.currentSrc||el.src):((/url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage||'')||[])[1]||'');
const PF_SKIP='.sr-fr:not(.r),#fo,.rp2,.tk2-po,.gta,.bmp-g.net,.zm,.arc-c.w,.arc-mp,.c4-po,.fst-w,#rtRoot,.ap2,.abk,canvas,.sh-card,#shareBox,.nc-keep,.vsf .fight .ph.bgc,.vsf .fight .ph.al';/* 12/12: VS 눈 맞춤 사진(.al)은 vsfAl이 자리를 정하므로 여기서 다시 맞추지 않음(오른쪽 사진만 탭할 때마다 움직였음) */
function pfAsk(p){if(p in PF.f||PF.ask.has(p))return;PF.ask.add(p);pfFlush()}
function pfFlush(){clearTimeout(PF.t);PF.t=setTimeout(async()=>{const ps=[...PF.ask].slice(0,120);ps.forEach(x=>PF.ask.delete(x));
 try{const r=await rpc('face_get',{paths:ps})||{};ps.forEach(x=>PF.f[x]=r[x]||0)}catch(e){ps.forEach(x=>PF.f[x]=0)}pfScan(document.body,true);if(PF.ask.size)pfFlush()},160)}
/* 크기 이름 바꾸기: 지금보다 작게는 바꾸지 않음 */
function pfSized(u,need,origW,land){const m=/\/t\/p\/([a-z0-9]+)\//.exec(u);if(!m)return u;const cur=PF_SZ.findIndex(x=>x[0]===m[1]);
 /* 12/23: 세로 사진은 780의 1.2배까지는 w780 그대로(눈에 안 띄고, 다음 크기는 두 배 넘게 큼) */if(!land&&need>780&&need<=940)need=780;let i=PF_SZ.findIndex(x=>x[1]>=need);if(i<0)i=PF_SZ.length-1;if(origW&&PF_SZ[i][1]>=origW)i=PF_SZ.length-1;
 /* 가로 장면 사진은 w1280이 있으므로 원본(3840)까지 받지 않음 */if(land&&PF_SZ[i][1]>1280&&need<2600&&origW>1280)i=PF_SZ.findIndex(x=>x[0]==='w1280');
 /* 12/23: 세로 사진도 w1280이 있음(2000x3000 원본의 3분의 1 용량). 1.25배까지는 w1280로 충분 */if(PF_SZ[i][0]==='original'&&!land&&need<=1600&&(!origW||origW>1280)&&need>780)i=PF_SZ.findIndex(x=>x[0]==='w1280');
 return i>cur?u.replace(`/t/p/${m[1]}/`,`/t/p/${PF_SZ[i][0]}/`):u}
/* 12/23: 이미 보이는 사진을 더 큰 것으로 바꿀 때는 다 받은 뒤 바꿔 칸이 비지 않게. 막 붙은 칸은 작은 것을 받기 전에 바로 바꿈 */
function pfSetSrc(el,u){const now=performance.now();if(!el._pft)el._pft=now;if(now-el._pft<200){pfPut(el,u);return}
 if(el._pfu===u)return;el._pfu=u;const from=pfSrc(el),im=new Image(),end=ok=>{if(el._pfu!==u)return;if(ok){el._pfu='';if(pfSrc(el)===from){if(el.tagName==='IMG')pfPut(el,u);else el.style.backgroundImage=el.style.backgroundImage.replace(from,u.replace(/'/g,'%27'))}}};
 im.onload=()=>end(true);im.src=u}
function pfPut(el,u){if(el.tagName==='IMG'){if(el.src!==u){el.removeAttribute('srcset');el.src=u}}else el.style.backgroundImage=`url('${u.replace(/'/g,'%27')}')`}
/* 사진 아래쪽 평균색(어둡게) */
function pfTint(el,u,p){if(/^(tvm|wm)_/.test(p))return;/* 원본을 색 읽기로 한 번 더 받지 않음 */const set=c=>{el.style.setProperty('--tc',c);const card=el.closest('.pf-card');if(card)card.style.setProperty('--tc',c)};
 if(PF.tc[p]){set(PF.tc[p]);return}if(PF.tc[p]===0)return;PF.tc[p]=0;const im=new Image();im.crossOrigin='anonymous';
 im.onload=()=>{try{const c=document.createElement('canvas');c.width=8;c.height=8;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,8,8);pfStat(p,x.getImageData(0,0,8,8).data);const d=x.getImageData(0,6,8,2).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}const n=d.length/4;r/=n;g/=n;b/=n;const k=Math.min(.55,46/Math.max(1,r,g,b));
  PF.tc[p]=`rgb(${Math.round(r*k)},${Math.round(g*k)},${Math.round(b*k)})`;document.querySelectorAll('[data-pf="'+p+'"]').forEach(e=>{e.style.setProperty('--tc',PF.tc[p]);pfGrade(e,p);const cd=e.closest('.pf-card');if(cd)cd.style.setProperty('--tc',PF.tc[p])})}catch(e){}};
 im.src=u.replace(/\/t\/p\/[a-z0-9]+\//,'/t/p/w185/')+(u.includes('?')?'&':'?')+'cvc=1'}/* 12/11 점검: 같은 w185 주소를 CORS 없이 먼저 받아 둔 캐시와 섞이면 색 읽기가 CORS 오류로 실패해 따로 받음 */
/* 12/3 배우 사진 보정 규칙(시안 "사진 톤과 색"): 원본은 그대로, 화면에서만
   1) 노출: 평균 밝기를 목표(0.42)에 맞춰 0.85~1.15배  2) 색 기울기: 채도를 0.8~0.95로, 기운 만큼 더 낮춤
   3) 인물 강조: 얼굴 중심 둥근 어둠(배경이 밝을수록 강하게, 최대 0.6). 포스터, 팬 이미지는 보정하지 않음
   끄기: PF_GRADE=false 또는 localStorage dc_nograde=1 */
let PF_GRADE=true;try{if(localStorage.getItem('dc_nograde'))PF_GRADE=false}catch(e){}
PF.st={};
function pfStat(p,d){let L=0,R=0,G=0,B=0,E=0,ne=0;for(let i=0;i<64;i++){const r=d[i*4]/255,g=d[i*4+1]/255,b=d[i*4+2]/255,l=.2126*r+.7152*g+.0722*b;L+=l;R+=r;G+=g;B+=b;const x=i%8,y=i>>3;if(x<2||x>5||y<1){E+=l;ne++}}
 L/=64;R/=64;G/=64;B/=64;const cast=Math.hypot(R-G,B-G);PF.st[p]={b:Math.max(.85,Math.min(1.15,.42/Math.max(.05,L))),s:Math.max(.8,.95-Math.min(.15,cast*1.2)),v:Math.max(.22,Math.min(.6,(E/ne)*.9))}}
function pfGrade(el,p){if(!PF_GRADE)return;const st=PF.st[p],f=PF.f[p];if(!st||!f||!(f[8]>0))return;/* 12/12 David: VS 한판과 촉은 흑백, 컬러 규칙을 따로 쓰므로 보정 filter를 붙이지 않음(사진 안 filter가 흑백 규칙을 덮어 일부 배우만 컬러로 남았음) */if(el.closest('#duel,.ck-hero,.ck-picks,.vsf .fight .ph.bgc,.mp-row'))return;
 const filt=`brightness(${st.b.toFixed(3)}) saturate(${st.s.toFixed(3)}) contrast(1.04)`;
 if(el.tagName==='IMG'){el.style.filter=filt;return}
 if(!el.childElementCount&&!el.textContent.trim())el.style.filter=filt;
 /* 비네트: 배경 칸에 얼굴 중심 radial-gradient를 사진 위 층으로 */
 const W=el.clientWidth,H=el.clientHeight;if(W<90||H<90)return;const bs=el.style.backgroundSize,bp=el.style.backgroundPosition;if(!bs||/,/.test(bs))return;
 const m=/^(-?[\d.]+)px (-?[\d.]+)px$/.exec(bp),z=/^([\d.]+)px ([\d.]+)px$/.exec(bs);if(!m||!z)return;
 const cx=((+m[1]+(f[2]+f[4]/2)*+z[1])/W*100).toFixed(1),cy=((+m[2]+(f[3]+f[5]*.45)*+z[2])/H*100).toFixed(1);
 const u=pfSrc(el);if(!u)return;el.style.backgroundImage=`radial-gradient(ellipse 75% 70% at ${cx}% ${cy}%,rgba(0,0,0,0) 45%,rgba(0,0,0,${st.v.toFixed(2)}) 100%),url('${u.replace(/'/g,'%27')}')`;
 el.style.backgroundSize=`100% 100%,${bs}`;el.style.backgroundPosition=`0 0,${bp}`;el.style.backgroundRepeat='no-repeat';el.dataset.pbs=el.style.backgroundSize}
/* 동그란 사람 사진 칸 → 3:4 세로 칸 */
/* 12/10: 판 원형 링(캐스팅 맨 위 .tdrow .ring)처럼 원형이 디자인인 자리는 3:4로 바꾸지 않음(얼굴 정보가 채워지면서 링 밖으로 튀어나왔음) */
/* 이름으로 받은 배우 사진(IMG, 검수 사진 AMF)의 경로인지 */
let PF_PS=null,PF_PN='';function pfPerson(p){const n=Object.keys(IMG).length+'|'+(typeof AMF!=='undefined'?Object.keys(AMF).length:0);if(n!==PF_PN){PF_PN=n;PF_PS=new Set();for(const k in IMG)if(k.startsWith('p:')){const q=pfPath(IMG[k]);if(q)PF_PS.add(q)}if(typeof AMF!=='undefined')for(const k in AMF){const q=AMF[k]&&(AMF[k].p?String(AMF[k].p).replace(/^\//,''):pfPath(AMF[k].u));if(q)PF_PS.add(q)}}return PF_PS.has(p)}
function pfUncircle(box){if(box.dataset.pfc||box.closest('.ring,.tdrow,[data-round]'))return;const cs=getComputedStyle(box),W=box.offsetWidth,H=box.offsetHeight;if(!W||W>140||Math.abs(W-H)>2)return;
 const rad=parseFloat(cs.borderTopLeftRadius)||0;if(!(rad>=W/2-1||/50%/.test(cs.borderTopLeftRadius)))return;
 box.dataset.pfc='1';/* 이미 동그라미로 보인 칸은 크기를 바꾸지 않고 모서리만(12/22) */if(box.dataset.pflate){delete box.dataset.pflate;box.style.borderRadius=(W<=40?8:W<=72?10:14)+'px';box.querySelectorAll('img').forEach(i=>{i.style.borderRadius='inherit'});return}box.style.height=Math.round(W*4/3)+'px';box.style.minHeight=box.style.height;box.style.borderRadius=(W<=40?8:W<=72?10:14)+'px';box.style.flexShrink='0';
 box.querySelectorAll('img').forEach(i=>{i.style.borderRadius='inherit';i.style.height='100%'})}
/* 얼굴 맞춤 배치. f=[w,h,fx,fy,fw,fh,ex,ey,n] */
function pfFit(el,box,f,u){const W=box.clientWidth,H=box.clientHeight;if(W<8||H<8)return false;
 const ar=(f[0]&&f[1])?f[0]/f[1]:2/3,cs=getComputedStyle(el);
 const ax=parseFloat(cs.getPropertyValue('--fx'))||.5,ay=parseFloat(cs.getPropertyValue('--fy'))||.4,share=parseFloat(cs.getPropertyValue('--fs'))||.4;
 const top=Math.max(0,f[3]-f[5]*.32),bot=Math.min(1,f[3]+f[5]*1.06),left=Math.max(0,f[2]-f[4]*.08),right=Math.min(1,f[2]+f[4]*1.08);
 /* --fmin: 칸이 사진보다 훨씬 세로로 길 때(촉 맞대결 반쪽) 사진을 조금 작게 아래에 붙이고 위는 --tc로 이어 칠함 */
 const fmin=parseFloat(cs.getPropertyValue('--fmin'))||1;const s0=Math.max(W/ar,H*fmin,W/ar);let s=Math.max(s0,Math.min(s0*2.2,share*H/f[5]));
 s=Math.min(s,Math.max(s0,.94*H/(bot-top)),Math.max(s0,.94*W/((right-left)*ar)));
 /* 12/6 --nocover:1(VS 반반): 칸 전체 폭을 덮느라 클로즈업 사진만 크게 확대되던 문제. 폭은 덮지 않고 두 얼굴이 같은 크기(칸 높이의 --fs)가 되게 맞춤 */
 const nc=cs.getPropertyValue('--nocover').trim()==='1',c0=parseFloat(cs.getPropertyValue('--cov0')),c1=parseFloat(cs.getPropertyValue('--cov1')),hasC=nc&&!isNaN(c0)&&!isNaN(c1);
 if(nc)s=Math.min(H*2.6,Math.max(H,share*H/f[5],hasC?(c1-c0)*W/ar:0));
 const dpr=Math.min(window.devicePixelRatio||1,3),orig=f[0]||0;
 if(orig&&ar*s*dpr>orig*1.15)s=Math.max(s0,orig*1.15/(ar*dpr));
 if(hasC&&cs.getPropertyValue('--fxfill').trim()==='1'&&f[6]>.05&&f[6]<.95)s=Math.max(s,(ax*W-c0*W)/f[6]/ar,(c1*W-ax*W)/(1-f[6])/ar);/* 12/12 David: 얼굴을 자기 쪽 가운데(--fx)에 두면서도 칸 전체를 덮는 배율. 고르기 전후 같은 배율이라 사진 크기가 그대로 */
 if(hasC)s=Math.max(s,(c1-c0)*W/ar);/* 12/11: 해상도 상한으로 줄여도 덮어야 할 폭은 지킴(VS 칸 옆 검은 띠) */
 if(el.tagName==='IMG'&&getComputedStyle(el).objectFit!=='none')s=s0;/* img는 cover 배율 고정, 위치만 */
 /* 12/14 David: 얼굴이 사진의 절반을 넘는 클로즈업(TMDB 프로필 대부분)은 VS와 촉 칸을 덮으려다 이마부터 입까지만 보였음. 얼굴(이마~턱)이 칸 높이의 44%를 넘지 않게 줄이고, 덮지 못한 가장자리는 검정으로 부드럽게 사라지게 */
 let cap=false;if(!PF_FIT&&hasC&&f[5]>0&&el.tagName!=='IMG'&&el.closest('#duel,.ck-hero,.ck-picks')){const sc=.44*H/f[5];const s2=Math.min(s,Math.max(sc,H*.78));if(s2<s-.5){s=s2;cap=true}}
 const dw=ar*s,dh=s,land=ar>1.2;
 if(cap){let ox=ax*W-f[6]*dw;/* 12/18 #81: 오른쪽 사진(--fx>.5)은 바깥쪽 오른쪽 끝에 붙임. 왼쪽 끝으로만 당기면 CF처럼 --cov0이 0인 오른쪽 사진이 칸 왼쪽으로 끌려가 오른쪽이 비었음 */ox=ax>.5?Math.max(c1*W-W*.04-dw,ox):Math.min(c0*W+W*.04,ox);let oy=dh<H?H-dh:Math.min(0,Math.max(H-dh,ay*H-f[7]*dh));
  const fd=Math.round(Math.min(48,dw*.18)),x0=Math.round(ox),x1=Math.round(ox+dw),y0=Math.round(oy),mk=[];
  if(x0>-1)mk.push(`linear-gradient(to right,transparent ${x0}px,#000 ${x0+fd}px)`);if(x1<W+1)mk.push(`linear-gradient(to left,transparent ${Math.round(W-x1)}px,#000 ${Math.round(W-x1)+fd}px)`);if(y0>0)mk.push(`linear-gradient(to bottom,transparent ${y0}px,#000 ${y0+fd}px)`);
  const need=dw*dpr;const nu=pfSized(u,need,orig,land);if(nu!==u)pfSetSrc(el,nu);
  if(/radial-gradient/.test(el.style.backgroundImage))el.style.backgroundImage=`url('${pfSrc(el).replace(/'/g,'%27')}')`;
  el.style.backgroundSize=`${dw.toFixed(1)}px ${dh.toFixed(1)}px`;el.style.backgroundPosition=`${ox.toFixed(1)}px ${oy.toFixed(1)}px`;el.style.backgroundRepeat='no-repeat';el.style.setProperty('--pfgap','0px');
  const m=mk.join(',');el.style.webkitMaskImage=m;el.style.maskImage=m;el.style.webkitMaskComposite=mk.length>1?'source-in':'';el.style.maskComposite=mk.length>1?'intersect':'';el.dataset.pfcap='1';return true}
 if(el.dataset.pfcap){delete el.dataset.pfcap;el.style.webkitMaskImage='';el.style.maskImage='';el.style.webkitMaskComposite='';el.style.maskComposite=''}
 let oy=ay*H-f[7]*dh;oy=dh<H?Math.min(H-dh,Math.max(H*.08,oy)):Math.min(0,Math.max(H-dh,oy));el.style.setProperty('--pfgap',Math.max(0,oy).toFixed(0)+'px');if(dh>=H){if(top*dh+oy<0)oy=Math.min(0,-top*dh+H*.02);if(bot*dh+oy>H)oy=Math.max(H-dh,H-bot*dh)}
 let ox=ax*W-f[6]*dw;if(cs.getPropertyValue('--free').trim()!=='1')ox=Math.min(0,Math.max(W-dw,ox));
 /* 12/6 VS: 한쪽을 골라 칸이 넓어져도 사진이 --cov0~--cov1(칸 폭 비율) 구간을 덮게 해서 사진 옆이 검게 갈라지지 않게 */
 if(hasC){ox=Math.min(ox,c0*W);ox=Math.max(ox,c1*W-dw)}
 const need=dw*dpr;const nu=pfSized(u,need,orig,land);if(nu!==u)pfSetSrc(el,nu);
 if(el.tagName==='IMG'){el.style.objectFit='cover';el.style.objectPosition=`${(ox/(W-dw||1)*100).toFixed(1)}% ${(oy/(H-dh||1)*100).toFixed(1)}%`}
 else{if(/radial-gradient/.test(el.style.backgroundImage))el.style.backgroundImage=`url('${pfSrc(el).replace(/'/g,'%27')}')`;el.style.backgroundSize=`${dw.toFixed(1)}px ${dh.toFixed(1)}px`;el.style.backgroundPosition=`${ox.toFixed(1)}px ${oy.toFixed(1)}px`;el.style.backgroundRepeat='no-repeat'}
 /* 원본이 칸보다 작아 흐려질 사진: 확대하지 않고 블러 확장 */
 if(orig&&orig*1.15<W*dpr*.75&&W>=150){el.classList.add('pf-low')}
 return true}
/* 얼굴 없는 사진(포스터, 배경): 해상도만 맞추고, 칸 비율이 사진과 크게 다르면 블러 확장 */
const PF_FIT=true;/* 12/20 David: 꼭 맞게 채우기. 얼굴 줄이기(가장자리 검정 녹임)와 포스터 양옆 흐림을 끔. 되돌리기 false */
function pfPoster(el,box,u,p){const W=box.clientWidth,H=box.clientHeight;if(W<8||H<8)return false;const dpr=Math.min(window.devicePixelRatio||1,3);
 const nat=PF.nat[p];if(!nat){if(nat===0)return true;PF.nat[p]=0;const im=new Image();im.onload=()=>{PF.nat[p]=im.naturalWidth/im.naturalHeight;delete el.dataset.pk;pfScan(el.parentElement||document.body,true)};im.src=u;return true}
 const s=Math.max(W/nat,H);const nu=pfSized(u,nat*s*dpr,0);if(nu!==u)pfSetSrc(el,nu);
 /* 12/11 David: VS 한판(배역, 커플, CF)은 얼굴 정보가 없어도 포스터처럼 가운데 두고 양옆을 흐리게 하지 않고 칸을 꽉 채움(다른 배우 사진과 같은 모양) */
 const vsC=!!el.closest('#duel .vsf');if(vsC&&el.tagName!=='IMG'){el.classList.remove('pf-ext');el.style.backgroundSize='cover';el.style.backgroundPosition=el.closest('.l,[data-v="a"]')?'35% 22%':el.closest('.r,[data-v="b"]')?'65% 22%':'center 22%';el.style.backgroundRepeat='no-repeat';return true}
 const mis=nat<.8&&Math.abs(Math.log((W/H)/nat))>.18&&!el.closest('.mp-row');
 /* 12/20 David: 사진과 포스터는 칸에 꼭 맞게(cover). 비율이 달라도 남는 칸을 흐린 사진이나 바탕색으로 채우거나 틀 안에 작게 넣지 않음 */
 if(PF_FIT&&mis&&el.tagName!=='IMG'){el.classList.remove('pf-ext');el.style.removeProperty('--nb');el.style.backgroundSize='cover';el.style.backgroundPosition='center 20%';el.style.backgroundRepeat='no-repeat';el.style.backgroundColor='';return true}
 if(PF_FIT&&mis&&el.tagName==='IMG'){el.style.objectFit='cover';el.style.objectPosition='center 20%';return true}
 if(mis&&el.tagName!=='IMG'){const busy=['::before','::after'].some(x=>{const c=getComputedStyle(el,x).content;return c&&c!=='none'&&c!=='normal'})&&!el.classList.contains('pf-ext');
  if(busy){el.style.backgroundSize='contain';el.style.backgroundPosition='center';el.style.backgroundRepeat='no-repeat';el.style.backgroundColor='var(--tc,#141414)'}
  else{if(getComputedStyle(el).position==='static')el.style.position='relative';el.classList.add('pf-ext');el.style.setProperty('--nb',`url("${(nu||u).replace(/"/g,'%22')}")`)}}
 if(mis&&el.tagName==='IMG'&&el.parentElement){const pp=el.parentElement;if(getComputedStyle(pp).position==='static')pp.style.position='relative';pp.classList.add('pf-extbox');pp.style.setProperty('--nb',`url("${(nu||u).replace(/"/g,'%22')}")`)}
 return true}
function pfOne(el,force){if(el.closest(PF_SKIP)&&!el.classList.contains('tdf-i'))return;if(!el._pft)el._pft=performance.now();let u=pfSrc(el),p=pfPath(u);
 if(!p&&el.tagName!=='IMG'){/* 배경을 CSS 변수(--ab 등)로 넘기는 칸: 색 이음만 */const m=/--[a-z]+\s*:\s*url\(["']?([^"')]+)/.exec(el.getAttribute('style')||'');const q=m&&pfPath(m[1]);if(q&&el.dataset.pk!==q){el.dataset.pk=q;el.dataset.pf=q;pfTint(el,m[1],q)}return}
 if(!p)return;
 if(el.tagName==='IMG'&&!el.dataset.pbx)el.dataset.pbx=getComputedStyle(el).objectFit!=='cover'&&el.parentElement?'p':'s';
 const box=el.dataset.pbx==='p'?el.parentElement:el;
 const key=p+'|'+box.clientWidth+'x'+box.clientHeight;if(!force&&el.dataset.pk===key&&(el.tagName==='IMG'||el.style.backgroundSize===el.dataset.pbs)&&!(/,/.test(el.style.backgroundSize)&&!/radial-gradient/.test(el.style.backgroundImage)))return;
 if(!(p in PF.f)){/* 12/22 화면 밀림: 배우 사진인 줄 이미 아는 동그란 칸은 처음 그릴 때 바로 3:4로(얼굴 위치를 받은 뒤 칸이 커지며 아래가 밀렸음) */const cb=el.tagName==='IMG'?el.parentElement:el;if(cb&&cb.offsetWidth<=140){if(pfPerson(p))pfUncircle(cb);else if(!cb.dataset.pfc)cb.dataset.pflate='1'}pfAsk(p);return}
 const f=PF.f[p];el.dataset.pf=p;
 if(f&&f[8]>0&&f[5]>0){if(el.tagName==='IMG'){const par=el.parentElement;if(par&&par.offsetWidth<=140)pfUncircle(par)}else pfUncircle(el);
  if(!pfFit(el,box,f,u))return;pfTint(el,u,p);pfGrade(el,p)}
 else{if(!pfPoster(el,box,u,p))return;pfTint(el,u,p)}
 el.dataset.pk=p+'|'+box.clientWidth+'x'+box.clientHeight;el.dataset.pbs=el.style.backgroundSize;if(PF.ro&&!el.dataset.pro){el.dataset.pro='1';PF.ro.observe(box)}}
/* 12/23: 입구나 최애 고르기 화면이 덮고 있는 동안 뒤 화면 사진은 받지 않음(live_gate.js CSS와 짝) */
const pfCov=()=>document.documentElement.classList.contains('gt-on')||!!document.getElementById('fstov');
function pfScan(root,force){const cov=pfCov();(root||document).querySelectorAll('img[src*="image.tmdb.org"],[style*="image.tmdb.org"],[style*="static.tvmaze.com"],img[src*=".wikimedia.org"],[style*=".wikimedia.org"]').forEach(el=>{if(cov&&el.closest('.wrap'))return;if(el.tagName==='IMG'&&!el.complete){if(!el.dataset.pfl){el.dataset.pfl='1';el.addEventListener('load',()=>pfOne(el,true),{once:true})}return}try{pfOne(el,force)}catch(e){}})}
PF.ro=typeof ResizeObserver==='function'?new ResizeObserver(es=>{for(const e of es){const t=e.target;const els=t.matches('[data-pf]')?[t]:t.querySelectorAll(':scope > img[data-pf]');els.forEach(x=>pfOne(x,false))}}):null;
/* 12/31: 움직임(VS 사선, 배우 카드)이 style을 장마다 바꾸면 문서 전체를 장마다 다시 훑어 가만히 있어도 CPU를 썼음. 사진 주소와 크기 규칙이 그대로인 style 바뀜은 넘김(칸 크기는 ResizeObserver, 놓친 것은 아래 1.5초 타이머) */
const PF_SEEN=new WeakMap(),pfSty=e=>{const s=e.getAttribute('style')||'';return s.includes('url(')?(s.match(/url\([^)]*\)/g)||[]).join()+'|'+e.style.backgroundSize:''};
const pfNews=M=>{let y=false;for(const m of M){if(m.type!=='attributes'||m.attributeName!=='style'){y=true;continue}const e=m.target,k=pfSty(e);if(k!==(PF_SEEN.get(e)||'')){PF_SEEN.set(e,k);y=true}}return y};
let PF_T=0;new MutationObserver(M=>{if(!pfNews(M)||PF_T)return;PF_T=requestAnimationFrame(()=>{PF_T=0;pfScan(document.body)})}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src','style','class']});
setTimeout(()=>pfScan(document.body),600);setInterval(()=>{if(!document.hidden)pfScan(document.body)},1500);
/* 작품 페이지 머리: 가로 배경 사진이 있으면 화면 폭 전체로 깔고 포스터를 왼쪽 아래에 띄움(시안 "작품 페이지") */
(function(){if(typeof topicHero!=='function')return;const f=topicHero;topicHero=function(){f.apply(this,arguments);const th=document.querySelector('#topicView .th'),t=typeof topic==='function'&&topic();if(!th||!t)return;
 const bd=t.work&&t.work.backdrop,ok=bd&&/\.(jpg|png)$/.test(bd)&&tPoster(t);th.classList.toggle('bd',!!ok);if(ok)th.style.setProperty('--hb',`url('${String(bd).replace(/\/t\/p\/w\d+\//,'/t/p/w1280/')}')`)}})();
