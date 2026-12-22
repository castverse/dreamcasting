/* @load 20261222-1530 파격 연출 "작품으로 그린 얼굴"(12/22 David 승인: 1순위. 단 지인 초대 뒤 인기 배우 몇 명에게만 시험)
   배우 얼굴이 그 배우의 출연작 포스터 조각으로 이루어지고, 얼굴 아무 데나 누르면 그 자리의 작품까지 들어감. 한 번 더 누르거나 "얼굴 보기"면 얼굴로.
   지금은 꺼져 있음. 켜는 조건(docs/rules/2026-12-22-photo-direction.md): TMDB 이용 조건과 초상권 확인, 지인 초대 시작, David 확인. 켤 때 MOS_ON=true와 MOS_IDS에 배우 번호(people.id)만 넣음.
   원칙: 얼굴을 먼저 온전히 보여 준 뒤에 조각으로, 표정과 생김새를 만들지 않음, 이미지로 저장하거나 공유하지 않음(버튼도 캔버스 내보내기도 없음), 움직임 줄이기 설정이나 WebGL2가 없는 기기에는 입구를 보이지 않음.
   누르기 전에는 아무것도 받지 않음 */
const MOS_ON=false,MOS_IDS=[];
const MOS={id:0,gl:null,q:0};
const mosOk=()=>MOS_ON&&PAGE&&PAGE.kind==='a'&&MOS_IDS.includes(+PAGE.pid)&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!!window.WebGL2RenderingContext;
/* TMDB 주소만, 크기를 바꾸고 캔버스에서 읽을 수 있는 주소로(화면 사진과 캐시가 섞이지 않게 뒤에 표시) */
function mosUrl(u,sz){const m=String(u||'').match(/^(?:https:\/\/image\.tmdb\.org\/t\/p\/\w+)?(\/[\w-]+\.(?:jpg|png))/);return m?`https://image.tmdb.org/t/p/${sz}${m[1]}?cvc=1`:''}
function mosWorks(){const seen=new Set();return ((PAGE&&PAGE.works)||[]).filter(w=>{const u=w&&w.id&&mosUrl(w.poster,'w342');if(!u||seen.has(u))return false;seen.add(u);return true}).sort((a,b)=>(+b.n||0)-(+a.n||0)).slice(0,24)}
const mosImg=u=>new Promise((ok,no)=>{const m=new Image();m.crossOrigin='anonymous';m.onload=()=>ok(m);m.onerror=no;m.src=u});
const MOS_V=`#version 300 es
in vec2 p;out vec2 u;void main(){u=p;gl_Position=vec4(p*2.-1.,0,1);}`;
/* ph 얼굴, at 포스터 묶음(6x4), ix 칸마다 어느 포스터인지, N 칸 수, s 확대, m 조각이 나타난 정도 */
const MOS_F=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D ph,at,ix;uniform vec2 c,v,N;uniform float s,m,px;
float r(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}
void main(){vec2 q=c+(vec2(u.x,1.-u.y)-.5)*v/s;vec3 P=texture(ph,q).rgb;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.){o=vec4(.043,.035,.031,1);return;}
vec2 g=floor(q*N),f=fract(q*N);float i=floor(texelFetch(ix,ivec2(g),0).r*255.+.5);float w=px*s/(v.x*N.x);float l=log2(256./w);vec2 h=vec2(.5)/vec2(256,384)*exp2(max(l,0.));f=clamp(f,h,1.-h);
vec3 t=textureLod(at,(vec2(mod(i,6.),floor(i/6.))+f)/vec2(6,4),max(l,0.)).rgb;vec3 a=textureLod(ph,(g+.5)/N,3.2).rgb;float L=dot(t,vec3(.3,.59,.11));
float k=clamp(log2(s)/4.6,0.,1.);vec3 B=mix(a,P,.6*(1.-k));vec3 col=mix(B*(.55+.95*L),t,smoothstep(.15,.85,k)*.94+.06);
float e=smoothstep(r(g)*.7,r(g)*.7+.3,m);o=vec4(mix(P,col,e),1);}`;
function mosPix(m,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const k=c.getContext('2d',{willReadFrequently:true});k.imageSmoothingQuality='high';k.drawImage(m,0,0,w,h);const d=k.getImageData(0,0,w,h).data;return Array.from({length:w*h},(_,i)=>d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)}
/* 칸마다 밝기가 비슷한 포스터를 고름. 이웃 칸과 같은 포스터는 피함 */
function mosIndex(face,atlas,C,R,n){const A=mosPix(atlas,6,4).slice(0,n).map((v,i)=>[v,i]),v=mosPix(face,C,R),o=new Uint8Array(C*R),lo=Math.min(...A.map(a=>a[0])),hi=Math.max(...A.map(a=>a[0])),rank=new Uint32Array(v.length);
 [...v.keys()].sort((a,b)=>v[a]-v[b]).forEach((i,k)=>{rank[i]=k});let sd=7;const rn=()=>(sd=sd*16807%2147483647)/2147483647,near=Math.min(7,n);
 for(let i=0;i<o.length;i++){const t=lo+(hi-lo)*rank[i]/o.length,L=[...A].sort((x,y)=>Math.abs(x[0]-t)-Math.abs(y[0]-t)).slice(0,near),F=L.filter(z=>!((i%C&&z[1]===o[i-1])||(i>=C&&z[1]===o[i-C]))),P=F.length?F:L;o[i]=P[Math.floor(rn()*P.length)][1]}
 return o}
function mosClose(){MOS.q++;if(MOS.gl){try{MOS.gl.getExtension('WEBGL_lose_context').loseContext()}catch(e){}MOS.gl=null}const d=document.getElementById('mos');if(d)d.remove()}
async function mosOpen(){if(!mosOk())return;mosClose();const id=++MOS.q,pid=+PAGE.pid,nm=dnS(PAGE.name),W=mosWorks(),fu=mosUrl(PAGE.photo,'h632');if(!fu||W.length<8){toast&&toast('이 배우는 아직 준비 중이에요');return}
 document.body.insertAdjacentHTML('beforeend',`<section id="mos" role="dialog" aria-modal="true" aria-label="${esc(nm)}, 작품으로 그린 얼굴"><canvas></canvas><button type="button" class="mos-x" data-act="mos-x" aria-label="닫기">✕</button><div class="mos-b" aria-live="polite"><span><b>${esc(nm)}</b>출연작을 모으는 중이에요</span></div></section>`);
 const box=document.getElementById('mos'),cv=box.querySelector('canvas'),bar=box.querySelector('.mos-b');box.querySelector('.mos-x').focus();
 const fail=()=>{if(id===MOS.q){mosClose();toast&&toast('지금은 열 수 없어요')}};
 try{const [face,...P]=await Promise.all([mosImg(fu),...W.map(w=>mosImg(mosUrl(w.poster,'w342')).catch(()=>null))]);if(id!==MOS.q)return;
  const G=P.map((m,i)=>m&&[m,W[i]]).filter(Boolean);if(G.length<8)return fail();
  const at=document.createElement('canvas');at.width=at.height=1536;const k=at.getContext('2d');G.forEach(([m],i)=>k.drawImage(m,i%6*256,Math.floor(i/6)*384,256,384));
  const a=face.naturalWidth/face.naturalHeight,C=72,R=Math.round(48/a),ix=mosIndex(face,at,C,R,G.length);
  const gl=MOS.gl=cv.getContext('webgl2',{antialias:false,alpha:false});if(!gl)return fail();
  const pr=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,MOS_V],[gl.FRAGMENT_SHADER,MOS_F]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))return fail();gl.attachShader(pr,h)}
  gl.bindAttribLocation(pr,0,'p');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return fail();gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const un=n=>gl.getUniformLocation(pr,n),tex=(u,n,up,mip)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());up();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mip?gl.LINEAR:gl.NEAREST);for(const w of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(un(n),u)};
  const pic=m=>()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);tex(0,'ph',pic(face),true);tex(1,'at',pic(at),true);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);tex(2,'ix',()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,C,R,0,gl.RED,gl.UNSIGNED_BYTE,ix),false);
  const uc=un('c'),uv=un('v'),us=un('s'),um=un('m'),up=un('px');gl.uniform2f(un('N'),C,R);
  const V=()=>[cv.clientWidth/cv.clientHeight/a,1],full=()=>({c:[.5,.5],s:Math.max(1,V()[0])}),ez=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,lp=(x,y,t)=>x+(y-x)*t;let A=full(),B=A,ta=0,du=1,cur=-1;const t0=performance.now()+700;
  const S=t=>{const p=ez(Math.min(1,Math.max(0,(t-ta)/du))),s=Math.exp(lp(Math.log(A.s),Math.log(B.s),p)),q=Math.abs(A.s-B.s)<1e-6?p:(1/A.s-1/s)/(1/A.s-1/B.s);return {s,c:[lp(A.c[0],B.c[0],q),lp(A.c[1],B.c[1],q)]}};
  const fly=(b,d)=>{const n=performance.now();A=S(n);B=b;ta=n;du=d},say=()=>{const w=cur>=0&&G[ix[cur]][1];bar.innerHTML=w?`<span><b>《${esc(w.title)}》</b>${esc([w.y?w.y+'년':'',w.ch?chS(crClean(w.ch))+' 역':''].filter(Boolean).join(', '))}</span><button type="button" class="ds-btn" data-act="mos-w">작품 보기</button><button type="button" class="ds-btn sec" data-act="mos-f">얼굴 보기</button>`:`<span><b>${esc(nm)}</b>얼굴 어디든 눌러 출연작으로 들어가 보세요</span>`};
  MOS.out=()=>{cur=-1;fly(full(),1100);say()};MOS.work=()=>cur>=0?G[ix[cur]][1]:null;say();
  cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect(),s=S(performance.now()),v=V(),x=s.c[0]+((e.clientX-r.left)/r.width-.5)*v[0]/s.s,y=s.c[1]+((e.clientY-r.top)/r.height-.5)/s.s,i=Math.floor(x*C),j=Math.floor(y*R);if(i<0||j<0||i>=C||j>=R)return;if(cur===j*C+i)return MOS.out();cur=j*C+i;fly({c:[(i+.5)/C,(j+.5)/R],s:V()[0]*C*.7},s.s>4?700:1700);say();try{track('mos_in',{m:{pid}})}catch(x){}});
  try{track('mos_open',{m:{pid}})}catch(x){}
  let last='';(function f(t){if(id!==MOS.q||!box.isConnected)return;if(PAGE&&+PAGE.pid!==pid){mosClose();return}
   if(!document.hidden){const dp=Math.min(2,devicePixelRatio||1),w=Math.round(cv.clientWidth*dp),h=Math.round(cv.clientHeight*dp);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;if(cur<0)A=B=full()}
    const s=S(t),m=Math.min(1,Math.max(0,(t-t0)/1500)),key=[w,h,s.s,s.c[0],s.c[1],m].join();
    if(key!==last){last=key;gl.viewport(0,0,w,h);gl.uniform2fv(uc,s.c);gl.uniform2fv(uv,V());gl.uniform1f(us,s.s);gl.uniform1f(um,m);gl.uniform1f(up,w);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}
   requestAnimationFrame(f)})(performance.now())}catch(e){fail()}}
if(MOS_ON){const f=ap2HeroHTML;ap2HeroHTML=function(){const h=f.apply(this,arguments);return mosOk()?h.replace('<div class="ap2-low">','<div class="ap2-low"><button type="button" class="mos-go" data-act="mos-go">작품으로 보기</button>'):h};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="mos-"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act;if(a==='mos-go')mosOpen();else if(a==='mos-x')mosClose();else if(a==='mos-f')MOS.out&&MOS.out();else if(a==='mos-w'){const w=MOS.work&&MOS.work();if(w){mosClose();openWork(w.type==='영화'?'movie':'tv',+w.id)}}},true);
 addEventListener('keydown',e=>{if(e.key==='Escape')mosClose()});addEventListener('hashchange',()=>mosClose())}
