/* @load 20261229-0700 이야기 포럼의 첨부: 사진 네 장과 PDF, 바깥 링크, 크게 보기, 광고 한 자리 */
/* 12/29 David(시안 62번): 서버는 491(forum_post, forum_att). 원본은 비공개 상자(forumin)에 올리고, 자동 검사를 통과하면 공개 상자(forum)에 복사됨
   통과 전에는 올린 사람에게만 보임. 데스크탑은 글 카드에 댓글이 늘 열려 있음(내 최애의 가로 소식 줄은 제외) */
Object.assign(FO,{v:null,vo:0,dr:{},lb:{},sg:{},ad:null});
const FO_WD=1180,foAuto=()=>!!FO.wd&&!FO.mb&&!foFav2(),foOp=c=>!!c&&c.k==='t'&&(FO.open||foAuto())&&!(c.x.fold&&!FO.fold.has(c.x.id));
const foDr=id=>FO.dr[id]||(FO.dr[id]={im:[]}),foHas=A=>!!(A&&((A.im||[]).length||A.pdf||A.link));
const foAk=x=>(x.att||[]).map(a=>a.id+(a.st||'')+(a.t?1:0)).join('.');
const foOnlyAt=c=>c.att&&c.att.length&&(c.body==='사진'||c.body==='링크');
/* 붙은 파일의 주소: 통과한 것은 공개 주소, 검사 중인 내 것은 이 기기에 있는 사진이나 잠깐 쓰는 주소 */
function foAu(a){if(!a.p)return '';if(!a.st)return `${SB_URL}/storage/v1/object/public/forum/${a.p}`;if(FO.lb[a.p])return FO.lb[a.p];
 if(!FO.sg[a.p]){FO.sg[a.p]=1;sb.storage.from('forumin').createSignedUrl(a.p,3600).then(({data})=>{if(data&&data.signedUrl){FO.lb[a.p]=data.signedUrl;foBuild();if(FO.on)foPaint(FO.ci,1)}}).catch(()=>{})}return ''}
const foIms=x=>(x.att||[]).filter(a=>a.k==='img'&&a.st!=='hidden').map(a=>({u:foAu(a),w:a.w,h:a.h})).filter(a=>a.u);
function foImg(L){for(const c of L){c.im=null;if(c.k!=='t')continue;const im=c.x.fold&&!FO.fold.has(c.x.id)?[]:foIms(c.x);if(im.length){c.im=im;c.ph=im[0].u;c.po=false}}return L}
/* 사진 한 장부터 네 장까지: 데스크탑은 사선 띠를 위아래로 나누고, 휴대폰은 옆으로 나눔. 얇은 막대가 되면 첫 사진만 남음 */
function foTiles(p,c,la,ra,y1,mb,W,HP,full){const T=[...p.children],n=T.length,g=n>1?5:0;let y=0;
 T.forEach((im,k)=>{if(!im._s){im._s=1;im.decoding='async';im.src=c.im[k].u}im.tabIndex=full>.9?0:-1;
  if(mb){const sl=HP*FO_TAN,w=(W+sl)/n,x=k*w,q=g/2;im.style.cssText=full<.5&&k?'display:none':`left:${full<.5?0:x-sl-1}px;top:0;width:${full<.5?W:w+sl+2}px;height:${Math.max(y1,1)}px;clip-path:${full<.5||n<2?'none':`polygon(${sl+(k?q:0)}px 0,${w+sl-q}px 0,${w-q}px 100%,${k?q:0}px 100%)`}`;return}
  const e=(y1-g*(n-1))/n,h=k?e*full:foM(y1,e,full),l=la-(y+h)*FO_TAN-1,r=ra-y*FO_TAN+1;im.style.cssText=h<2?'display:none':`left:${l}px;top:${y}px;width:${r-l}px;height:${h}px`;y+=h+g*(k?full:1)})}
/* 휴대폰: 제목과 카드가 더 있는 글은 사진 띠를 그만큼 줄임 */
const foEx=x=>{const A=x&&x.att||[];return x&&x.hd?80+(A.some(a=>a.k==='link')?66:0)+(A.some(a=>a.k==='pdf')?58:0):(A.some(a=>a.k==='link')?66:0)+(A.some(a=>a.k==='pdf')?58:0)};
/* ---------- 링크와 PDF 카드 ---------- */
const foHost=a=>a.s||'';
const foLinkC=a=>`<a class="fo-card" href="${esc(`${SB_URL}/functions/v1/go?p=forum&k=forum&u=${encodeURIComponent(a.u)}&s=${encodeURIComponent(SID)}&pg=talk`)}" target="_blank" rel="noopener noreferrer nofollow ugc">${a.im?`<img src="${esc(a.im)}" alt="" referrerpolicy="no-referrer">`:''}<span><b>${esc(a.t||foHost(a))}</b><small>${esc(foHost(a))}${a.t&&a.d?', '+esc(a.d):''}</small></span>${foIc('out',18)}</a>`;
const foMb2=b=>b>=1e6?(b/1048576).toFixed(1)+'MB':Math.max(1,Math.round((b||0)/1024))+'KB';
const FO_NT={wait:'검사 중이라 아직 나에게만 보여요',review:'운영팀이 확인하는 동안 나에게만 보여요',hidden:'운영 기준에 맞지 않아 보이지 않게 했어요'};
function foNote(L){const s=['hidden','review','wait'].find(s=>L.some(a=>a.st===s));return s?`<p class="fo-nt" role="status">${L.some(a=>a.st===s&&a.k==='img')?'사진은':'PDF는'} ${FO_NT[s]}</p>`:''}
function foPAt(x){const A=x.att||[];if(!A.length)return '';return (A.some(a=>a.k==='img'&&a.ai)?'<p class="fo-nt">AI로 만든 그림</p>':'')+
 A.filter(a=>a.k==='link').map(foLinkC).join('')+A.filter(a=>a.k==='pdf'&&a.st!=='hidden').map(a=>`<button type="button" class="fo-card f" data-act="fopdf" data-id="${a.id}">${foIc('file',22)}<span><b>${esc(a.n||'문서.pdf')}</b><small>PDF, ${foMb2(a.b)}</small></span></button>`).join('')+foNote(A)}
function foCAt(c){const A=c.att||[];if(!A.length)return '';const im=foIms(c);return (im.length?`<button type="button" class="fo-cim" data-act="foim" data-id="${c.id}" aria-label="사진 크게 보기"><img src="${esc(im[0].u)}" alt=""></button>`:'')+A.filter(a=>a.k==='link').map(foLinkC).join('')+foNote(A)}
/* ---------- 크게 보기 ---------- */
function foView(v){if(!v&&!FO.v)return;const o=FO.v;FO.v=v||null;const e=foQ('.fo-vw');if(!e)return;e.hidden=!v;foEl().classList.toggle('vwo',!!v);FO.dirty=1;if(!v){e.innerHTML='';if(o&&o.bk&&o.bk.isConnected)o.bk.focus({preventScroll:true});return}
 if(!v.bk)v.bk=document.activeElement;foVwDraw();const x=e.querySelector('[data-act="fovx"]');if(x)x.focus({preventScroll:true});foLay();try{track('fo_view',{m:{k:v.pdf?'pdf':'img',n:v.im?v.im.length:1}})}catch(x){}}
function foVwDraw(){const v=FO.v,e=foQ('.fo-vw'),x=`<button type="button" class="fok" data-act="fovx">${foIc('x',15)}닫기</button>`;
 if(v.pdf){e.innerHTML=`<div class="im pdf"><iframe src="${esc(v.pdf)}" title="${esc(v.t)}"></iframe></div><div class="vb"><b>${esc(v.t)}</b>${x}</div>`;return}
 const m=v.im.length>1;e.innerHTML=`<div class="im"><img src="${esc(v.im[v.n].u)}" alt="사진 ${v.n+1}" draggable="false"></div><div class="vb">${m?`<button type="button" class="fok ico" data-act="fovs" data-k="-1" aria-label="이전 사진">${foIc('l',18)}</button><div class="vt">${v.im.map((s,k)=>`<button type="button" data-act="fovn" data-k="${k}"${k===v.n?' aria-current="true"':''} aria-label="사진 ${k+1}"><img src="${esc(s.u)}" alt=""></button>`).join('')}</div><button type="button" class="fok ico" data-act="fovs" data-k="1" aria-label="다음 사진">${foIc('r',18)}</button><small>${v.n+1} / ${v.im.length}</small>`:''}${x}</div>`}
const foVwStep=d=>{const v=FO.v;if(!v||!v.im||v.im.length<2)return;v.n=(v.n+d+v.im.length)%v.im.length;foVwDraw()};
function foVwKey(e){if(e.key==='Escape'){foView();return 1}const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];if(d){if(e.target.closest&&e.target.closest('textarea,input'))return 0;e.preventDefault();foVwStep(d);return 1}return 0}
/* 넓은 창은 댓글을 옆에 둔 채, 좁은 창과 휴대폰은 화면 가득 */
function foVwLay(W,H,xb,wd){const e=foQ('.fo-vw');if(!e||!FO.v)return;foEl().classList.toggle('vwn',!wd);const w=FO.mb?'':(wd?W*.66-H*FO_TAN/2-12:foQ('.fo-st').clientWidth)+'px';if(e.style.width!==w)e.style.width=w}
/* ---------- 붙이기 ---------- */
const foSv=()=>typeof USER!=='undefined'&&USER&&(!USER.is_anonymous||BUD_SAVED!==false);
function foCan(){if(foSv())return true;toast('사진과 PDF는 게스트 계정을 받거나 로그인하면 붙일 수 있어요');gaAccount('att');return false}
const foTg=k=>{if(k==='w')return FO.w;const o=foCur();return o&&foDr(o.c.x.id)};
const foRp=k=>{if(k==='w')foComp();else{foPaint(FO.ci,1);FO.dirty=1}};
const foAtH=(A,k)=>(foHas(A)?`<div class="fo-ats">${(A.im||[]).map((a,i)=>`<div class="fo-at"><img src="${esc(a.u)}" alt="붙인 사진 ${i+1}"><button type="button" class="fok ico" data-act="forma" data-k="${k}" data-n="${i}" aria-label="사진 ${i+1} 빼기">${foIc('x',13)}</button></div>`).join('')}${['pdf','link'].filter(t=>A[t]).map(t=>`<div class="fo-at"><span>${foIc(t==='pdf'?'file':'link',16)}<b>${esc(t==='pdf'?A.pdf.n:foUrlH(A.link))}</b></span><button type="button" class="fok ico" data-act="forma" data-k="${k}" data-n="${t}" aria-label="${t==='pdf'?'PDF':'링크'} 빼기">${foIc('x',13)}</button></div>`).join('')}</div>`:'')+
 (A.ask?`<div class="fo-lk"><input type="url" inputmode="url" placeholder="링크 주소 붙여 넣기" aria-label="링크 주소" data-lk="${k}" maxlength="1000"><button type="button" class="fok" data-act="folo" data-k="${k}">붙이기</button></div>`:'');
const foDrop=w=>`<div class="fo-drop">${foAtH(w,'w')}${foHas(w)||FO.mb?'':'<span>사진이나 PDF를 여기에 끌어다 놓아도 돼요</span>'}<div><button type="button" class="fok" data-act="fopk" data-k="w">${foIc('pic',18)}사진</button><button type="button" class="fok" data-act="fopk" data-k="w" data-t="pdf">${foIc('file',18)}PDF</button><button type="button" class="fok" data-act="folk" data-k="w">${foIc('link',18)}링크</button></div></div>${(w.im||[]).length?`<label class="fo-aic"><input type="checkbox" id="foAi"${w.ai?' checked':''}>AI로 만든 그림이에요</label>`:''}`;
function foUrl(t){t=String(t||'').trim();if(!t||/\s/.test(t)||t.length>1000)return '';try{const u=new URL(/^https?:\/\//i.test(t)?t.replace(/^http:/i,'https:'):'https://'+t);return u.protocol==='https:'&&!u.username&&!u.port&&/\.[a-z][a-z0-9-]+$/i.test(u.hostname)?u.href:''}catch(e){return ''}}
const foUrlH=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return u}};
/* 사진은 다시 그려서 올림: 찍은 곳 같은 숨은 정보가 빠지고 크기도 줄어듦 */
const foShr=f=>new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(f),bad=()=>{URL.revokeObjectURL(u);no(new Error('이 사진은 읽지 못했어요'))};im.onload=()=>{const k=Math.min(1,2000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok({b,w:c.width,h:c.height,u:URL.createObjectURL(b)}):no(new Error('이 사진은 읽지 못했어요')),'image/jpeg',.87)};im.onerror=bad;im.src=u});
async function foAdd2(fs,k){const A=foTg(k),L=[...fs];if(!A||!L.length||!foCan())return;if(k==='w'&&A.why){toast('이유에는 글만 적을 수 있어요');return}A.im=A.im||[];const mx=k==='c'?1:4;
 for(const f of L){if(f.type==='application/pdf'){if(k==='c')toast('댓글에는 사진과 링크만 붙일 수 있어요');else if(f.size>10485760)toast('PDF는 10MB까지 붙일 수 있어요');else A.pdf={f,n:f.name.slice(0,80)};continue}
  if(!/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/.test(f.type)){toast('사진과 PDF만 붙일 수 있어요');continue}if(A.im.length>=mx){toast(mx===1?'댓글에는 사진을 한 장만 붙여요':'사진은 네 장까지 붙여요');break}
  try{const p=await foShr(f);if(A.im.length<mx)A.im.push(p)}catch(e){toast(e.message)}}
 if(foTg(k)===A)foRp(k)}
function foPick(k,pdf){if(!foCan())return;const i=document.createElement('input');i.type='file';i.accept=pdf?'application/pdf':'image/jpeg,image/png,image/webp,image/gif';i.multiple=k==='w'&&!pdf;i.onchange=()=>foAdd2(i.files,k);FO.fi=i;i.click()}
function foLinkAdd(k){const i=foEl().querySelector(`[data-lk="${k}"]`),u=foUrl(i&&i.value),A=foTg(k);if(!A)return;if(!u){toast('링크 주소를 다시 확인해 주세요');return}A.link=u;A.ask=0;foRp(k)}
async function foUp(A){const at=[];if(!foHas(A))return at;const F=[...(A.im||[]).map(a=>({a,k:'img',x:'jpg',b:a.b,t:'image/jpeg'})),...(A.pdf?[{a:A.pdf,k:'pdf',x:'pdf',b:A.pdf.f,t:'application/pdf'}]:[])];
 if(F.length){const dir=await rpc('forum_dir');await Promise.all(F.map(async f=>{if(f.a.p)return;const p=`${dir}/${crypto.randomUUID()}.${f.x}`,{error}=await sb.storage.from('forumin').upload(p,f.b,{contentType:f.t,upsert:false});if(error)throw new Error('파일을 올리지 못했어요. 잠시 후 다시 해 주세요');f.a.p=p;FO.lb[p]=f.a.u||URL.createObjectURL(f.b)}));
  F.forEach(f=>at.push({k:f.k,p:f.a.p,n:f.k==='pdf'?A.pdf.n:null,w:f.a.w||null,h:f.a.h||null}))}
 if(A.link)at.push({k:'link',u:A.link});return at}
/* 올린 뒤: 링크 제목을 읽고 파일 검사를 부른 다음 다시 받음. 검사가 밀려 있으면 예약 작업이 10분 안에 마저 함 */
async function foAfter(id,par){const get=()=>par?(Array.isArray(FO.cm[par])?FO.cm[par]:[]).find(c=>+c.id===+id):[...(FO.raw||[]),...(IATK.d||[])].find(c=>+c.id===+id),x=get();if(!x||!x.att)return;const J=[];
 x.att.filter(a=>a.k==='link'&&!a.t).forEach(a=>J.push(sb.functions.invoke('linkmeta',{body:{att:a.id}}).catch(()=>{})));const w=x.att.some(a=>a.st==='wait');if(w)J.push(sb.functions.invoke('vision',{body:{forum:true}}).catch(()=>{}));if(!J.length)return;
 await Promise.all(J);if(!FO.on)return;if(par)await foCmLoad(par,true);else await foRe();const y=get();if(w&&y&&y.att&&!y.att.some(a=>a.st))toast('검사가 끝나 모두에게 보여요')}
function foAtClick(a,b,d,x){
 if(a==='fopk'){foPick(d.k,d.t==='pdf');return 1}if(a==='folk'){const A=foTg(d.k);A.ask=!A.ask;foRp(d.k);const i=foEl().querySelector(`[data-lk="${d.k}"]`);if(i)i.focus({preventScroll:true});return 1}
 if(a==='folo'){foLinkAdd(d.k);return 1}if(a==='forma'){const A=foTg(d.k);if(d.n==='pdf'||d.n==='link')delete A[d.n];else A.im.splice(+d.n,1);if(!(A.im||[]).length)A.ai=false;foRp(d.k);return 1}
 if(a==='fovx'){foView();return 1}if(a==='fovs'){foVwStep(+d.k);return 1}if(a==='fovn'){FO.v.n=+d.k;foVwDraw();return 1}
 if(a==='foim'){const c=(FO.cm[x.id]||[]).find(c=>+c.id===+d.id),im=c&&foIms(c);if(im&&im.length)foView({im,n:0,bk:b});return 1}
 if(a==='fopdf'){const p=(x.att||[]).find(a=>+a.id===+d.id),u=p&&foAu(p);if(!u){toast('파일을 여는 중이에요. 잠시 후 다시 눌러 주세요');return 1}if(FO.mb)window.open(u,'_blank','noopener');else foView({pdf:u,t:p.n||'문서.pdf',bk:b});return 1}
 return 0}
function foAtBind(el){const vw=foQ('.fo-vw'),box=t=>t.closest&&t.closest('.fo-comp')?'w':t.closest&&t.closest('.fo-cm')?'c':'';let lk=0;
 el.addEventListener('change',e=>{if(e.target.id==='foAi'&&FO.w)FO.w.ai=e.target.checked});
 el.addEventListener('keydown',e=>{if(e.target.dataset&&e.target.dataset.lk&&e.key==='Enter'&&!e.isComposing){e.preventDefault();foLinkAdd(e.target.dataset.lk)}});
 el.addEventListener('paste',e=>{const k=box(e.target);if(!k||e.target.dataset.lk||(k==='w'&&FO.w&&FO.w.why))return;const f=[...((e.clipboardData||{}).files||[])];if(f.length){e.preventDefault();foAdd2(f,k);return}
  const t=((e.clipboardData&&e.clipboardData.getData('text'))||'').trim(),A=foTg(k);if(A&&!A.link&&/^https?:\/\//i.test(t)&&foUrl(t)){e.preventDefault();A.link=foUrl(t);A.ask=0;const id=e.target.id;foRp(k);const i=document.getElementById(id);if(i)i.focus({preventScroll:true})}});
 const kd=()=>FO.w?'w':(foCur()&&foOp(foCur().c))?'c':'';
 el.addEventListener('dragover',e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();el.classList.add('ov')});el.addEventListener('dragleave',e=>{if(!el.contains(e.relatedTarget))el.classList.remove('ov')});
 el.addEventListener('drop',e=>{el.classList.remove('ov');if(!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();const k=kd();if(k)foAdd2(e.dataTransfer.files,k)});
 vw.addEventListener('wheel',e=>{if(!FO.v||FO.v.pdf)return;e.preventDefault();const n=Date.now(),z=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(n<lk||Math.abs(z)<12)return;lk=n+430;foVwStep(Math.sign(z))},{passive:false});
 /* 누르면 그 자리를 두 배로, 다시 누르면 처음 크기. 휴대폰은 옆으로 밀어 넘김 */
 const org=(e,z)=>{const r=z.getBoundingClientRect();z.firstElementChild.style.transformOrigin=`${(e.clientX-r.left)/r.width*100}% ${(e.clientY-r.top)/r.height*100}%`};let sx=null;
 vw.addEventListener('click',e=>{const z=e.target.closest('.im:not(.pdf)');if(!z||Date.now()-(vw._sw||0)<300)return;org(e,z);z.firstElementChild.style.transform=z.classList.toggle('z')?'scale(2.2)':''});
 vw.addEventListener('pointermove',e=>{const z=e.target.closest('.im.z');if(z)org(e,z)});
 vw.addEventListener('pointerdown',e=>{sx=e.pointerType==='touch'&&e.target.closest('.im:not(.z)')?e.clientX:null});vw.addEventListener('pointerup',e=>{if(sx!=null&&Math.abs(e.clientX-sx)>40){vw._sw=Date.now();foVwStep(e.clientX<sx?1:-1)}sx=null})}
/* ---------- 광고: 작품 이야기 글 칸 맨 아래 한 자리만(휴대폰은 댓글 끝) ---------- */
function foAdEl(){if(!FO.ad)FO.ad=adSlotEl('fo-ad');adServe(FO.ad,'topic',SEL);return FO.ad}
function foAdPut(i,a,c){if(FO.mb||i!==FO.ci||FO.on!=='work'||typeof adServe!=='function')return;if(c.k!=='t'){if(FO.ad&&FO.ad.parentElement===a.$.tx)FO.ad.remove();return}const s=foAdEl();if(s.parentElement!==a.$.tx){a.$.tx.appendChild(s);a._fit=0}}

/* ---------- 옆으로 넘기기(12/29 David): 오른쪽은 그만 보기, 왼쪽은 다음에 보기. 내 최애에서는 옆이 다음 소식이라 쓰지 않음 ----------
   다음에 보기는 기기에(dc_fo_lt): 지금은 맨 뒤로, 다음에 들어오면 맨 앞에. 그때 보고 나면 목록에서 빠짐. 소식은 모으는 기간이 지나도 남게 내용을 함께 둠(30일, 40개) */
const foSwOn=()=>foCanHide()&&!foFav2();
const foSwH=()=>`<span class="fo-sw"><button type="button" data-act="fosw" data-k="-1" aria-label="다음에 보기">${foIc('l',17)}다음에 보기</button><i></i><button type="button" data-act="fosw" data-k="1" aria-label="그만 보기">그만 보기${foIc('r',17)}</button></span>`;
const foLtGet=()=>{try{const L=JSON.parse(localStorage.getItem('dc_fo_lt')||'[]');return (Array.isArray(L)?L:[]).filter(o=>o&&Array.isArray(o.ks)&&o.at>Date.now()-2592e6)}catch(e){return []}};
const foLtPut=L=>{try{localStorage.setItem('dc_fo_lt',JSON.stringify(L.slice(-40)))}catch(e){}};
const foLtDel=ks=>{const L=foLtGet(),N=L.filter(o=>!o.ks.some(k=>ks.includes(k)));if(N.length!==L.length)foLtPut(N);FO.due=(FO.due||[]).filter(o=>!o.ks.some(k=>ks.includes(k)))};
/* 들어온 순간에 이번에 앞에 둘 것을 정함: 다른 때 미뤄 둔 것만 */
function foLtNew(){let v='';try{v=sessionStorage.getItem('dc_fo_v')||'';if(!v)sessionStorage.setItem('dc_fo_v',v=Math.random().toString(36).slice(2))}catch(e){}FO.vis=v;FO.due=foLtGet().filter(o=>o.v!==v||o.at<Date.now()-18e5)}
const foLtHas=(c,D)=>{const k=tk2Ks(c);return D.some(o=>o.ks.some(x=>k.includes(x)))};
function foLtIn(L){const D=FO.due||[];if(!D.length||TK2.f==='fan')return L;return D.filter(o=>o.x&&!L.some(c=>foLtHas(c,[o]))).map(o=>({k:'n',x:o.x})).filter(c=>!tk2Hid(c,TKH.s)).concat(L)}
function foLtOrd(L,top){const D=FO.due||[],N=foLtGet().filter(o=>!D.some(d=>d.ks[0]===o.ks[0]));L.forEach(c=>{c.lt=foLtHas(c,D)});const z=c=>c.k==='e'?3:N.length&&foLtHas(c,N)?2:top&&c.lt?0:1;return [0,1,2,3].flatMap(k=>L.filter(c=>z(c)===k))}
function foLtSeen(){const o=FO.on==='talk'&&!FO.flt&&foCur(),id=o&&o.c.lt?o.c.k+o.c.x.id:'';if(!id){FO.ls=null;return}if(!FO.ls||FO.ls.id!==id){FO.ls={id,t:Date.now()};return}if(FO.ls.t&&Date.now()-FO.ls.t>1500){FO.ls.t=0;const ks=tk2Ks(o.c);foLtPut(foLtGet().filter(o=>!o.ks.some(k=>ks.includes(k))))}}
function foLater(){const o=foCur();if(!o)return;const ks=tk2Ks(o.c);if(!ks.length)return;const id=o.c.k+o.c.x.id;foLtDel(ks);foLtPut(foLtGet().concat({ks,id,at:Date.now(),v:FO.vis,x:o.c.k==='n'?o.c.x:undefined}));FO.un={ks,id,lt:1};FO.open=0;FO.stay=1;foBuild(true);FO.stay=0;foUn(true);try{track('fo_later',{m:{k:o.c.k,id:o.c.x.id,f:TK2.f}})}catch(e){}}
/* 카드가 손을 따라 움직이고, 드러난 자리에 어느 쪽인지 적음 */
function foSwMv(dx){const st=foQ('.fo-st'),a=FO.A[FO.ci],on=Math.abs(dx)>st.clientWidth*.33;if(!a)return;a.style.transition='';a.style.transform=dx?`translateX(${dx}px)`:'';let h=foQ('.fo-hdl');if(!dx){if(h)h.remove();foSwK(a,0);return}
 if(!h){st.insertAdjacentHTML('beforeend','<div class="fo-hdl"></div>');h=foQ('.fo-hdl')}const k=dx<0?'r':'';if(h._k!==k){h._k=k;h.innerHTML=dx<0?foIc('l',24)+'<b>다음에 보기</b>':'<b>그만 보기</b>'+foIc('r',24)}h.className='fo-hdl '+k+(on?' on':'');foSwK(a,foC(dx/(st.clientWidth*.33),-1,1))}
const foSwK=(a,v)=>{const s=a.querySelector('.fo-sw');if(!s)return;s.style.setProperty('--k',v);s.classList.toggle('l',v<-.25);s.classList.toggle('g',v>.25)};
function foSwEnd(dir){const a=FO.A[FO.ci],h=foQ('.fo-hdl'),q=foStill.matches;if(h)h.remove();if(!a||FO.sg1)return;foSwK(a,dir);FO.sg1=1;a.style.transition=q?'none':'transform .2s ease-out';a.style.transform=dir?`translateX(${dir*110}%)`:'';
 setTimeout(()=>{FO.sg1=0;a.style.transition='';a.style.transform='';if(dir>0)foHideGo();else if(dir<0)foLater();else foSwK(a,0)},q?0:210)}
/* 트랙패드 두 손가락 넘기기. 한 번 넘긴 뒤 남은 미끄러짐은 손을 뗄 때까지 무시 */
function foSwWh(e,k){const W=FO.wh,x=Math.abs(e.deltaX)>Math.abs(e.deltaY);if(!foSwOn()||(!x&&!W.hx&&!W.hl))return false;const o=foCur();if(!o||!tk2Ks(o.c).length||FO.sg1||(FO.dg&&FO.dg.on))return x;clearTimeout(W.ht);W.ht=setTimeout(()=>{const go=W.hl?null:0;W.hx=0;W.hl=0;if(go===0)foSwEnd(0)},140);
 if(W.hl)return x;W.hx=(W.hx||0)-e.deltaX*k;foSwMv(W.hx);if(Math.abs(W.hx)>Math.min(foQ('.fo-st').clientWidth*.33,300)){const d=Math.sign(W.hx);W.hx=0;W.hl=1;foSwEnd(d)}return true}
/* 처음 한 번: 카드를 양옆으로 살짝 움직여 두 방향을 보여 줌 */
function foSwHint(){if(FO.sh||FO.used||!foSwOn()||foStill.matches||!FO.L.length||document.querySelector('#gate,#fbSh,.nw-sheet'))return;try{if(localStorage.getItem('dc_fo_sw'))return}catch(e){return}const o=foCur();if(!o||!tk2Ks(o.c).length)return;FO.sh=1;const t0=performance.now()+1100,w=FO.mb?74:150,a=FO.A[FO.ci];
 const f=()=>{const p=(performance.now()-t0)/2600,ok=FO.on&&foSwOn()&&!FO.used&&FO.A[FO.ci]===a&&!FO.sg1;if(!ok||p>=1){if(!FO.sg1&&!(FO.dg&&FO.dg.on)&&!(FO.wh&&FO.wh.hx))foSwMv(0);if(p>=1)try{localStorage.setItem('dc_fo_sw','1')}catch(e){}else if(!FO.used)FO.sh=0;return}
  if(p>0)foSwMv(p<.5?-w*Math.sin(p*2*Math.PI)**2||0:w*Math.sin((p-.5)*2*Math.PI)**2);requestAnimationFrame(f)};requestAnimationFrame(f)}
