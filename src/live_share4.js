/* @load 20261230-0640 링크로 온 사람의 첫 화면을 사선으로(12/29 PT David: "너무 임팩이 없는데? 이 디자인 말고 사선 컨셉의 다른 디자인").
   live_share2.js의 slRender(고르기)와 slResult(고른 뒤)만 바꿈. 누르는 곳의 data-act, 기록, 후보 섞기, 나가는 길은 그대로.
   고르기 전: 원작 배우 옆에 후보 한 명이 크게 서고 2.6초마다 바뀜. 주황 띠의 질문이 그 이름으로 완성됨. 나머지 후보는 세로로 긴 창이면 아래 줄, 가로로 긴 창이면 오른쪽에 세 칸.
   고른 뒤: 고른 배우가 넓어지고 주황 면에 결과와 다음 할 일. 규칙 docs/rules/2026-12-30-share-diagonal.md. 끄기 SL4_ON=false, 한 기기 ?sl4=0 */
var SL4_ON=!(SL.q&&SL.q.o4);
const S4={hot:0,over:false,at:0,n:0,nm:[],W:0,H:0,ro:null,op:null,cr:'',kd:'',t:0};
const S4_T=.1405;/* tan 8도 */
const s4Calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const s4Ln=y=>(S4.H-y)*S4_T;
const s4Tall=()=>S4.W<S4.H*1.02;
const s4Len=t=>[...String(t)].reduce((a,c)=>a+(c.charCodeAt(0)>0x24f?.93:c===' '?.28:.58),0);
const s4Fs=(L,w,mx,mn)=>Math.max(mn||15,Math.min(mx,w/Math.max(...L.map(s4Len),1)));
const s4Nm=n=>{const s=dnS(n),i=s.indexOf(' ');return i>0&&s4Len(s)>4?[s.slice(0,i),s.slice(i+1)]:[s]};
/* 후보 사진과 원작 배우(작품 속 모습이 크면 그것, 아니면 배우 사진)를 함께 받음 */
async function s4Load(d){const L=d.cands.map(c=>c.name),o=SL4_ON&&d.orig;S4.op=null;S4.cr='';
 const [,R]=await Promise.all([duelImgs(o?L.concat(o):L),o?rpc('role_pics',{p_rids:[+d.rid]}).catch(()=>null):null]);
 if(!o)return;const x=R&&R[d.rid],p=x&&x.u&&+x.cw>=560&&pfPath(x.u);if(p&&x.f){if(!PF.f[p])PF.f[p]=x.f;S4.op=x.u;S4.cr=/^https:\/\/www\.tvmaze\.com\//.test(x.c||'')?x.c:''}else S4.op=hcImg(o)||null}
function s4Im(u,al,need){const p=pfPath(u),f=p&&PF.f[p],fa=f&&f[0]?f[0]/f[1]:0;
 return `<img class="s4-im nc-keep" src="${esc(p?pfSized(hiRes(u),Math.max(need*(fa||2/3),S4.W*.4)*Math.min(devicePixelRatio||1,2),f&&f[0]||0,fa>1):u)}" alt="${esc(al||'')}" draggable="false" decoding="async"${f&&f[5]>0?` data-g="${[fa,f[2]+f[4]/2,f[3]+f[5]/2,f[4],f[5]].map(x=>x.toFixed(4)).join()}"`:''}>`}
const s4Ph=(n,h)=>{const u=hcImg(n);return u?s4Im(u,'',h):`<i class="s4-no">${esc(dnS(n)[0]||'?')}</i>`};
/* 칸 하나를 놓음. x는 화면 맨 아래에서 잰 왼쪽 선의 자리라 모든 선이 화면 전체에서 한 각도로 이어짐(live_s8a.js s8aPut과 같은 셈) */
function s4Put(e,x,w,y,h,big){if(!e)return;const H=S4.H,W=S4.W,T=S4_T,sl=h*T,l=x+(H-y-h)*T,s=e.style;s.setProperty('--sl',sl+'px');s.left=l+'px';s.top=y+'px';s.width=w+sl+'px';s.height=h+'px';
 const g=e.querySelector('img');if(!g)return;const f=(g.dataset.g||'').split(',').map(Number),k=f.length===5,ar=k?f[0]:g.naturalWidth?g.naturalWidth/g.naturalHeight:2/3,cx=k?f[1]:.5,cy=k?f[2]:ar>1?.45:.36,fw=k?f[3]:.5*Math.min(1,.67/ar),fh=k?f[4]:.4,bw=w+sl;
 const sy=y+Math.min(h,620)*.4,vl=Math.max(0,x+(H-sy)*T),vr=Math.min(W,x+w+(H-sy)*T),vis=vr-vl;let ih=Math.min(Math.max(h,bw/ar),vis*.94/fw/ar);ih=Math.max(Math.min(ih,h*.68/fh),(vis+sl*.6)/ar);
 const a0=Math.max(0,-l),b0=Math.min(bw,W-l);if(big)ih=Math.max(ih,h,(b0-a0)/ar);
 const iw=ih*ar,at=Math.min(Math.min(h,ih)*.42,Math.max(h-54-ih*fh*.55,ih*fh*.42)),mid=(vl+vr)/2-l;
 const L=Math.max(Math.min(mid-cx*iw,a0),b0-iw),m=g.style;m.width=iw+'px';m.height=ih+'px';m.left=(b0-a0>iw?mid-cx*iw:L)+'px';m.top=Math.min(0,Math.max(Math.min(0,h-ih),at-cy*ih))+'px';m.maskImage=m.webkitMaskImage=ih<h-2?'linear-gradient(#000 72%,transparent)':'none'}
/* 사진이 도착한 뒤에 엶(늦어도 1.8초). 까만 칸이 먼저 보이지 않게 */
const s4Pre=h=>Promise.race([Promise.all([...h.matchAll(/ src="([^"]+)"/g)].map(m=>new Promise(o=>{const i=new Image();i.onload=i.onerror=o;i.src=m[1].replace(/&amp;/g,'&')}))),new Promise(o=>setTimeout(o,1800))]);
S4.gone=()=>!!document.getElementById('gate')&&!slHeld();
const s4V=(k,c,h,tag)=>`<${tag||'div'} class="s4-v ${c||''}" data-e="${k}">${h}<i class="s4-sh" aria-hidden="true"></i></${(tag||'div').split(' ')[0]}>`;
const s4Head=()=>'<header class="s4-hd"><b>CASTVERSE</b><button type="button" data-act="slx">닫기</button></header>';
const s4Og=()=>{const d=SL.d;if(!d.orig||!S4.op)return '';const mem=typeof memOf==='function'&&memOf(d.orig,d.orig_pid);
 return s4V('og','og',s4Im(S4.op,`원작 배우 ${dnS(d.orig)}`,S4.H*.6))+`<div class="s4-t on" data-e="on"><small>${mem?'배우가 남긴 배역':'원작'}</small><b>${s4Nm(d.orig).map(esc).join('<br>')}</b></div>`};
function s4Size(el){const r=el.getBoundingClientRect();S4.W=el.clientWidth||r.width||innerWidth;S4.H=el.clientHeight||r.height||innerHeight}
function s4Box(html,kd){const el=slBox();el.classList.add('s4');s4Size(el);const fresh=S4.kd!==kd;S4.kd=kd;el.innerHTML=`<div class="s4-w ${kd}${fresh&&kd==='ask'?' new':''} st" data-act="slin">${html()}${s4Head()}</div>`;
 el.querySelectorAll('.s4-im').forEach(i=>{if(!i.complete&&!i.dataset.g)i.addEventListener('load',()=>s4Lay(1),{once:true})});
 s4Lay(1);if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>s4Lay(1));
 if(!S4.ro&&window.ResizeObserver){S4.ro=new ResizeObserver(()=>{const e=document.querySelector('#shLand.s4');if(!e){S4.ro.disconnect();S4.ro=null;return}const w=S4.W,h=S4.H;s4Size(e);if(w!==S4.W||h!==S4.H)s4Lay(1)});S4.ro.observe(el)}return el}
function s4Lay(now){const R=document.querySelector('#shLand .s4-w');if(!R)return;if(now)R.classList.add('st');R.classList.toggle('tall',s4Tall());R.classList.contains('ask')?s4LayAsk(R):s4LayRes(R);if(now){void R.offsetWidth;R.classList.remove('st')}}
const s4El=(R,k)=>R.querySelector(`[data-e="${k}"]`);
/* 사진 위 이름: 칸 아래쪽, 왼쪽 선을 따라 */
function s4Name(e,x,w,y,mx){if(!e)return;const b=e.querySelector('b')||e,L=b.innerHTML.split('<br>').map(t=>t.replace(/&\w+;/g,'x'));const fs=s4Fs(L,w*.8,mx);b.style.fontSize=fs+'px';const t=y-e.offsetHeight-12;e.style.left=Math.max(14,x+s4Ln(t+e.offsetHeight*.75)+13)+'px';e.style.top=t+'px'}
function s4Who(i){const w=document.querySelector('#shLand .s4-w.ask .who'),n=S4.nm[i];if(w&&n)w.textContent=n+jj(n,'이라면','라면').slice(n.length)+'?'}
function s4LayAsk(R){const {W,H,n}=S4,T=S4_T,h=S4.hot%n,og=!!s4El(R,'og'),TL=s4Tall(),band=s4El(R,'or'),q=s4El(R,'q'),q1=q.querySelector('h2');
 const bh=Math.round(TL?Math.max(172,H*.25):Math.max(168,H*.25)),ph=H-bh,o=og?Math.round(W*(TL?.42:W<1240?.31:.32)):0,x0=o||-H*T,rest=W-x0;
 s4Who(h);
 if(TL){const h1=n<2?ph:Math.round(ph*.58);if(og){s4Put(s4El(R,'og'),-H*T,o+H*T,0,h1);s4Name(s4El(R,'on'),-1e4,o-6,h1,W>=700?40:28)}
  const m=n-1,cw=W/Math.max(1,m);let k=0;for(let i=0;i<n;i++){const e=s4El(R,'c'+i),t=s4El(R,'n'+i);if(i===h){s4Put(e,x0+(o?3:0),rest+H*T,0,h1-(n<2?0:3),1);s4Name(t,o||-1e4,W-o,h1,W>=700?64:44)}
   else{const x=k*cw,l=s4Ln((h1+ph)/2),a=k?x-l+3:-H*T,z=k===m-1?W+H*T:(k+1)*cw-l;s4Put(e,a,z-a,h1,ph-h1);s4Name(t,k?x-l:-1e4,cw,ph,W>=700?32:23);k++}}}
 else{if(og){s4Put(s4El(R,'og'),-H*T,o+H*T,0,H);s4Name(s4El(R,'on'),-1e4,o,H-6,W<1240?40:54)}
  /* 오른쪽 칸: 세 명을 위아래로. 사선은 위에서 아래까지 이어짐 */
  const m=n-1,xr=m?Math.round(W-(W-o)*(m>2?.33:.36)-H*T*.45):W+H*T,rh=m?ph/m:0;let k=0;for(let i=0;i<n;i++){const e=s4El(R,'c'+i),t=s4El(R,'n'+i);if(i===h){const a=o?o+3:-H*T;s4Put(e,a,xr-a,0,ph-3,1);s4Name(t,o||-1e4,xr-o,ph,W<1240?46:64)}
   else{const y=Math.round(k*rh);s4Put(e,xr+3,W+H*T-xr,y,Math.round(rh)-3,1);s4Name(t,xr,W-xr-s4Ln(y+rh),y+rh,W<1240?22:28);k++}}}
 for(let i=0;i<n;i++)s4El(R,'c'+i).classList.toggle('hot',i===h);
 const bx=TL||!o?-H*T:o+3;s4Put(band,bx,W+H*T-bx,ph,bh);
 /* 띠의 글자: 후보가 바뀌어도 크기는 그대로(가장 긴 이름에 맞춤) */
 const xl=TL||!o?20:o+s4Ln(ph+bh*.3)+22,w=W-xl-20;q.style.left=xl+'px';q.style.width=w+'px';R.classList.toggle('row',W>=700);
 const L=[q1.firstElementChild.textContent].concat(S4.nm.map(x=>x+'이라면?'));q1.style.fontSize=s4Fs(L,W<700?w:w*.62,Math.min(W<700?40:60,bh*(W<700?.21:.27)))+'px';q.style.top=ph+Math.max(10,(bh-q.offsetHeight)/2)+'px'}
function s4LayRes(R){const {W,H}=S4,T=S4_T,p=s4El(R,'p'),sd=W>H*1.1,og=s4El(R,'og'),on=s4El(R,'on'),q1=p.querySelector('h2'),L=[...q1.children].map(x=>x.textContent),C=[...p.children];
 R.classList.toggle('side',sd);R.classList.toggle('two',!sd&&W>=700);C.forEach(e=>e.style.transform='');const wide=W>=1200;if(og){og.hidden=sd&&!wide;on.hidden=og.hidden}const O=og&&!og.hidden;
 if(sd){const o=O?Math.round(W*.25):0,x=Math.round(W*(O?.6:.5)),cw=W-x-26;if(O){s4Put(og,-H*T,o+H*T,0,H);s4Name(on,-1e4,o,H-6,44)}const a=O?o+3:-H*T;s4Put(s4El(R,'me'),a,x-a,0,H,1);s4Put(s4El(R,'or'),x+3,W+H*T-x,0,H);
  p.style.width=Math.max(230,cw-H*T*.86)+'px';q1.style.fontSize=s4Fs(L,cw-H*T*.86,54)+'px';const y=Math.max(58,(H-p.offsetHeight)/2),mid=y+p.offsetHeight/2;p.style.top=y+'px';p.style.width=Math.max(230,cw-s4Ln(y)-10)+'px';p.style.left=x+s4Ln(y)+24+'px';
  C.forEach(e=>e.style.transform=`translateX(${-(e.offsetTop+e.offsetHeight*.5)*T}px)`);s4Cast(R,x,H)}
 else{p.style.left='20px';p.style.width=W-40+'px';q1.style.fontSize=s4Fs(L,(W-40)*(W>=700?.48:1),W>=700?54:36)+'px';const bh=Math.min(p.offsetHeight+38,H*.68),ph=Math.round(H-bh),o=O?Math.round(W*.36):0;
  if(O){s4Put(og,-H*T,o+H*T,0,ph);s4Name(on,-1e4,o-6,ph,W>=700?40:28)}const a=O?o+3:-H*T;s4Put(s4El(R,'me'),a,W+H*T-a,0,ph-3,1);s4Put(s4El(R,'or'),-H*T,W+2*H*T,ph,H-ph);p.style.top=ph+20+'px';s4Cast(R,W,ph)}}
const s4Cast=(R,x,y)=>{const c=s4El(R,'cs');c.style.left=Math.min(S4.W-c.offsetWidth-18,x+s4Ln(y-60)-c.offsetWidth-24)+'px';c.style.top=y-c.offsetHeight-20+'px'};
if(SL4_ON&&typeof slRender==='function'){
slRender=async function(){const d=SL.d,q=SL.q;if(!d)return;const N=d.cands.length,L=N>4?[0,1,2,3].map(i=>d.cands[(SL.pg*4+i)%N]):d.cands,ch=chS(d.ch||''),ver=tpImag({id:d.tid})?IMAG_VER:verLabel(d.cat)||'';
 S4.n=L.length;S4.nm=L.map(c=>dnS(c.name));S4.hot=0;S4.t=Date.now();S4.over=false;
 const pk=d.cands.find(c=>+c.id===(+d.pick||q.c)),nk=slWho(),is=q.r?'은':'는',ty=q.dn&&typeof RT16!=='undefined'&&RT16[q.dn];
 const k0=slSns()?`《${esc(d.title)}》${ver?' '+esc(ver):''}`:ty?`${nk}${q.r?'이':'가'} 끌리는 유형은 ${esc(ty)}. 당신은?`:pk?`《${esc(d.title)}》, ${nk}${is} ${esc(jj(dnS(pk.name),'을','를'))} 골랐어요`:`${nk}${q.r?'이':'가'} 보낸 《${esc(d.title)}》${ver?' '+esc(ver):''}`;
 s4Size(document.getElementById('shLand')||document.documentElement);const tk=S4.tk=(S4.tk||0)+1;await s4Pre(s4Og()+L.map(c=>s4Ph(c.name,S4.H*.6)).join(''));if(tk!==S4.tk||SL.done||S4.gone())return;S4.t=Date.now();
 s4Box(()=>s4Og()+L.map((c,i)=>s4V('c'+i,'c',s4Ph(c.name,S4.H*.6),`button type="button" data-act="slpick" data-i="${i}" data-c="${+c.id}" aria-label="${esc(dnS(c.name))}, 이 배우로 한 표"`)).join('')
  +L.map((c,i)=>`<div class="s4-t nm" data-e="n${i}" aria-hidden="true"><b>${s4Nm(c.name).map(esc).join('<br>')}</b></div>`).join('')
  +`<div class="s4-v or" data-e="or"></div><div class="s4-q" data-e="q"><div><p class="s4-k">${k0}</p><h2 tabindex="-1"><span>${esc(jj(ch,'이','가'))}</span><br><span class="who"></span></h2></div><div class="s4-do"><p>사진을 누르면 한 표${USER?'':', 가입 없이'}</p>${N>4?'<button type="button" class="s4-l" data-act="slmore">다른 후보 보기</button>':''}</div></div>`
  +(S4.cr&&typeof dtCredit==='function'?`<div class="s4-cr">${dtCredit(S4.cr)}</div>`:''),'ask')};
slResult=async function(cid){const d=SL.d,q=SL.q,me=d.cands.find(c=>+c.id===cid),R0=document.querySelector('#shLand .s4-w.ask');
 /* 답을 기다리는 동안 고른 배우를 바로 크게 */
 if(R0){const b=R0.querySelector(`[data-c="${cid}"]`);S4.over=true;R0.classList.add('done');if(b&&S4.hot!==+b.dataset.i){S4.hot=+b.dataset.i;s4Lay()}}
 const [ans,pk]=await Promise.all([rpc('share_answer',{p_ref:q.r,p_rid:d.rid,p_cid:cid,p_sid:SID}).catch(()=>null),rpc('role_peek',{rid:d.rid,cid}).catch(()=>null)]);
 if(!document.getElementById('shLand'))return;
 const sid=+(ans&&ans.pick)||+d.pick||q.c,sp=d.cands.find(c=>+c.id===sid),nk=slWho(),is=q.r?'은':'는',mn=me?me.name:'';
 const k0=!sp?(q.r?`${nk}에게도 알려 둘게요`:'내 캐스팅'):+sp.id===cid?`${nk}${q.r?'과':'와'} 같은 배우를 골랐어요`:`${nk}${is} ${esc(jj(dnS(sp.name),'을','를'))} 골랐어요`;
 /* 게스트 표는 서버 집계에 아직 없으므로 화면에서만 한 표 더함. 5표가 모이기 전에는 표 수로 */
 const add=USER?0:1,tot=(pk?+pk.total||0:0)+add,few=tot<LOWN;let rows=((pk&&pk.top)||[]).map(x=>({name:x.name,v:+x.v+(me&&x.name===mn?add:0)}));
 if(me&&!rows.some(x=>x.name===mn))rows.push({name:mn,v:(pk?+pk.mine||0:0)+add});rows=rows.filter(x=>x.v>0).sort((x,y)=>y.v-x.v||(y.name===mn)-(x.name===mn)).slice(0,4);
 const g=slHeld()&&!SL.off,pc=v=>tot?Math.round(v/tot*100):0;
 await s4Pre(s4Ph(mn,S4.H));if(!document.getElementById('shLand'))return;
 const el=s4Box(()=>s4Og()+s4V('me','me',s4Ph(mn,S4.H))+`<div class="s4-v or" data-e="or"></div><i class="s4-cs" data-e="cs">CAST!</i>
 <div class="s4-p" data-e="p"><p class="s4-k">${k0}</p><h2 tabindex="-1"><span>내 ${esc(jj(chS(d.ch||''),'은','는'))}</span><br><span class="who">${esc(dnS(mn))}</span></h2>
 ${pk?`<div class="s4-b"><small>${tot<=1?'이 배역의 첫 캐스팅이에요':few?'모두의 선택, 표가 모이는 중':`모두의 선택, 지금까지 ${fmt(tot)}표`}</small>${tot>1?rows.map(x=>`<div class="${x.name===mn?'me':''}"><span>${esc(dnS(x.name))}</span><i style="--p:${pc(x.v)}%"></i><b>${few?'':pc(x.v)+'%'}</b></div>`).join(''):''}</div>`:''}
 <div class="s4-go"><button type="button" class="s4-btn" data-act="${g?'slcode':'slgo'}"><span>${g?'초대 코드로 계속 캐스팅하기':'나도 캐스팅하기'}</span></button></div>
 <div class="s4-ls"><button type="button" class="s4-l" data-act="slfwd">${slSns()?'친구에게':'다른 친구에게'} 물어보기</button>${g?'<button type="button" class="s4-l" data-act="slwait">코드가 없어요, 대기 명단 신청하기</button>':''}</div></div>`,'res');
 try{el.querySelector('h2').focus({preventScroll:true})}catch(e){}track('share_result',{t:d.tid,r:d.rid,c:cid,m:{s:q.s,g:g?1:0}});try{flushUx()}catch(e){}};
/* 큰 자리 돌리기. 손을 대거나 올리면 멈춤. 자리가 막 바뀐 순간의 누름은 엉뚱한 배우가 될 수 있어 표로 치지 않고 멈추기만 */
const c4=e=>e.target.closest&&e.target.closest('#shLand .s4-w.ask .s4-v.c');
document.addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('#shLand .s4-w.ask'))return;S4.sk=c4(e)&&Date.now()-S4.at<320;S4.over=true;S4.t=Date.now()},true);
document.addEventListener('click',e=>{if(S4.sk&&c4(e)&&e.detail){S4.sk=false;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||!document.querySelector('#shLand .s4-w.ask'))return;const c=c4(e);S4.over=!!c;s4Who(c?+c.dataset.i:S4.hot)});
document.addEventListener('focusin',e=>{const c=c4(e);if(c&&c.matches(':focus-visible')){S4.over=true;if(S4.hot!==+c.dataset.i){S4.hot=+c.dataset.i;s4Lay()}}});
setInterval(()=>{if(document.hidden||SL.done||S4.n<2||s4Calm()||!document.querySelector('#shLand .s4-w.ask')||S4.over&&Date.now()-S4.t<6000||S4.over&&matchMedia('(hover:hover)').matches||Date.now()-S4.t<2500&&!S4.at||document.activeElement&&document.activeElement.matches('#shLand .s4-v.c:focus-visible'))return;S4.over=false;S4.hot=(S4.hot+1)%S4.n;S4.at=Date.now();s4Lay()},2600)}
