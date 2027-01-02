/* @load 20261228-0701 배역 투표 맞대결(12/28 David 시안 57번 A안: "후보자 사진도 좀 더 키우고 이 사선 구도에 어울릴 수 있게"). 데스크탑 화면만.
   원작 배우 옆에 후보 한 명이 비슷한 크기로 서고 2.6초마다 다음 후보로 바뀜. 아래 주황 띠의 질문도 그 배우 이름으로 완성됨("언년이가 정호연이라면?").
   누르면 바로 그 배우로 정해지고, 원작 배우 사진은 그대로 있고 고른 배우가 나머지 자리를 채움. 세로로 긴 창은 작은 후보 둘을 아래 줄로.
   얼굴은 사선 두 줄 사이에 보이는 폭에 맞춰 사진 크기를 줄임(s8aPut). 규칙은 docs/rules/2026-12-28-diagonal.md. 끄기 S8_ASK=false */
var S8_ASK=true;
const S8A1={hot:0,over:false,role:0,n:0,last:null};
const s8aStack=()=>DT.W<DT.H*.8;
/* 글자 폭 어림: 한글 1, 영문 0.56 */
const s8aW=t=>[...String(t)].reduce((a,c)=>a+(c.charCodeAt(0)>0x24f?.93:c===' '?.28:.58),0);
const s8aFs=(L,w,mx)=>Math.max(17,Math.min(mx,w/Math.max(...L.map(s8aW),1)));
/* 후보 이름: 외국 이름은 두 줄로 */
const s8aNm=n=>{const s=dtNm(n),i=s.indexOf(' ');return /^[\x20-\u024f]+$/.test(s)&&i>0?[s.slice(0,i),s.slice(i+1)]:[s]};
function s8aIm(u,al,fb){if(!u)return '';const p=pfPath(u),f=p&&PF.f[p];if(p&&!(p in PF.f))pfAsk(p);const fa=f&&f[0]?f[0]/f[1]:0,need=Math.max(s8Hh()*(fa||2/3),DT.W*.46)*Math.min(devicePixelRatio/DT.k||1,2);
 return `<img class="s8-im nc-keep" src="${esc(p?pfSized(hiRes(u),need,f&&f[0]||0,fa>1):u)}" alt="${esc(al||'')}" draggable="false" decoding="async"${f&&f[5]>0?` data-g="${[fa,f[2]+f[4]/2,f[3]+f[5]/2,f[4],f[5]].map(x=>x.toFixed(4)).join()}"`:''}${fb&&fb!==u?` onerror="this.onerror=null;delete this.dataset.g;this.src='${esc(fb)}'"`:''}>`}
/* 칸 하나를 놓음. x는 화면 아래쪽에서 잰 왼쪽 선의 자리: 모든 선이 화면 전체에서 한 각도로 이어짐 */
function s8aPut(e,x,w,y,h,big){if(!e)return;const H=s8Hh(),W=DT.W,T=S8_T,sl=h*T,l=x+(H-y-h)*T,s=e.style;s.setProperty('--sl',sl+'px');s.left=l+'px';s.top=y+'px';s.width=w+sl+'px';s.height=h+'px';s.opacity=w<6?0:1;s.pointerEvents=w<6?'none':'';
 const g=e.querySelector('img');if(!g||w<6)return;const f=(g.dataset.g||'').split(',').map(Number),known=f.length===5,ar=known?f[0]:g.naturalWidth?g.naturalWidth/g.naturalHeight:2/3,cx=known?f[1]:.5,cy=known?f[2]:ar>1?.45:.36,fw=known?f[3]:.5*Math.min(1,.67/ar),fh=known?f[4]:.4,bw=w+sl;
 /* 얼굴 높이에서 사선 두 줄 사이에 실제로 보이는 폭 */
 const sy=y+Math.min(h,620)*.4,vl=Math.max(0,x+(H-sy)*T),vr=Math.min(W,x+w+(H-sy)*T),vis=vr-vl;let ih=Math.min(Math.max(h,bw/ar),vis*.94/fw/ar);ih=Math.max(Math.min(ih,h*.68/fh),(vis+70)/ar);
 /* 화면을 크게 채우는 칸은 모서리까지 빈틈없이 */const a0=Math.max(0,-l),b0=Math.min(bw,W-l);if(big)ih=Math.max(ih,h,(b0-a0)/ar);
 const iw=ih*ar,at=Math.min(Math.min(h,ih)*.4,Math.max(h-(e.dataset.e==='og'?0:84)-ih*fh*.55,ih*fh*.42)),mid=(vl+vr)/2-l,tl=vl-l+sl*.42,tr=vr-l+sl*.42;let L=mid-cx*iw;L=Math.max(Math.min(L,vl-l-sl*(ih<h?.25:.45)),tr-iw);
 if(big)L=Math.max(Math.min(mid-cx*iw,a0),b0-iw);
 const m=g.style;m.width=iw+'px';m.height=ih+'px';m.left=L+'px';m.top=Math.min(0,Math.max(Math.min(0,h-ih),at-cy*ih))+'px';m.maskImage=m.webkitMaskImage=ih<h-2?'linear-gradient(#000 72%,transparent)':'none'}
/* 화면 뼈대. A 원작, C 후보(고른 뒤에는 한 명) */
function s8aHTML(c,O,po,t,r,ch,C,on,q,f){const T=t.title;
 return s8Wrap('ask vs1 '+c,`<div class="s8-v og" data-e="og">${O.u?s8aIm(O.u,`원작 ${ch}, ${dtNm(r.orig)}`,r.orig&&c2Ph(r.orig)||dtPo(t)):`<img class="s8-im nc-keep" src="${esc(po)}" alt="${esc(T)} 그림" draggable="false">`}<i class="s8-sh" aria-hidden="true"></i></div>${C}<div class="s8-v o" data-e="or"></div><div class="s8-t1" data-e="on">${on}</div><div class="s8-t1 d" data-e="q">${q}</div><div class="s8-t1 d" data-e="f">${f}</div>${O.c?`<div class="s8-cr">${dtCredit(O.c)}</div>`:''}`)}
const s8aOn=(t,r,ch,mem,k)=>`<p class="s8-k0">${mem?'배우가 남긴 배역':'원작'} ${esc(ch)}</p><h2 class="s8-n3">${esc(r.orig?dtNm(r.orig):t.title)}</h2>${k||''}`;
function s8Ask(t,r){const ver=tpImag(t)?IMAG_VER:verLabel(t.cat)||'',ch=chS(r.ch),cs=hcCands(r),pg=ld4Page(ld4Ord(r,cs)),ki=cs.findIndex(c=>c.keep),mem=r.orig&&memOf(r.orig,r.orig_pid),lk=opLocked(),O=dtOrig(r),bz=LD4.busy===HC.key,wk=t.title+(ver?' '+ver:'');
 const sig=r.id+'|'+pg.map(i=>cs[i].id).join();if(S8A1.role!==sig){S8A1.role=sig;S8A1.hot=0}S8A1.n=pg.length;const my=myaPick(r,cs),mo=S8A1.ai=myaIs(r,my);S8A1.ch=ch;S8A1.nm=pg.map(i=>cs[i].name);
 const C=pg.map((i,n)=>{const c=cs[i],p=hcImg(c.name);return `<button type="button" class="s8-v s8-c" data-e="c${n}" data-p="${n}" data-dt="pick" data-i="${i}" aria-label="${esc(dtNm(c.name))} 고르기">${p?s8aIm(p):`<i class="s8-no">${esc(c.name[0])}</i>`}<i class="s8-sh" aria-hidden="true"></i></button><div class="s8-t1 s8-n3 nm" data-e="n${n}" aria-hidden="true">${mo&&+c.id===my.cid?'<i class="mya-c"><b>내 AI 추천</b></i>':''}${s8aNm(c.name).map(esc).join('<br>')}</div>`}).join('');
 const q=`<p class="s8-k0">${lk?esc(wk)+(typeof f64Ok==='function'&&f64Ok()?'':`, 취향 분석까지 ${Math.max(1,opLeft())}번`):`<button type="button" class="s8-wl" data-dt="work">《${esc(t.title)}》${ver?' '+esc(ver):''}</button>`}</p><h1 class="s8-q1"><span>${esc(jj(ch,'이','가'))}</span><br><span class="who"></span></h1>`;
 const f=mo?myaWhy(my):`${my?myaBtn():''}<form class="dt-f s8-f" autocomplete="off"><span class="s8-in"><input id="dtQ" placeholder="이름으로 찾기" aria-label="사진에 없는 배우 이름으로 찾기" maxlength="24" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="dtHit" enterkeyhint="done"></span><div id="dtHit" class="s8-hit" role="listbox" aria-label="찾은 배우" hidden></div></form><div class="s8-lk"><button type="button" class="s8-l" data-dt="more"${bz?' disabled':''}>${bz?'찾는 중이에요':'다른 배우 보기'}</button><button type="button" class="s8-l" data-dt="skip">건너뛰기</button><button type="button" class="s8-l" data-dt="next">다른 작품</button></div>`;
 return s8aHTML('q',O,O.u?'':dtPo(t),t,r,ch,C,s8aOn(t,r,ch,mem,ki>=0&&!mem?`<button type="button" class="s8-b" data-dt="keep" data-i="${ki}"><span>원작 그대로가 좋아요</span></button>`:''),q,f)}
/* 고른 뒤: 원작 사진은 그 자리, 고른 배우가 나머지를 채움. 원작 그대로를 골랐으면 원작 배우가 화면을 채움 */
function s8Aft(){const {t,r,me,keep}=DT.a,ch=chS(r.ch),O=dtOrig(r),mem=r.orig&&memOf(r.orig,r.orig_pid),u=hcImg(me),lk=opLocked(),left=lk?Math.max(0,opLeft()):0,L=lk?[]:(dtSame(t,r)||[]).filter(x=>!x.mine).slice(0,5),said=DT.said[r.id];
 const C=keep?'':`<div class="s8-v s8-c hot" data-e="c0">${u?s8aIm(u,dtNm(me)):`<i class="s8-no">${esc(me[0])}</i>`}<i class="s8-sh" aria-hidden="true"></i></div>`;
 S8A1.ch=ch;const q=`<p class="s8-k0">${lk?(left?`취향 분석까지 ${left}번 남았어요`:'취향 분석이 준비됐어요'):keep?'원작 그대로':'내 캐스팅'}</p><h1 class="s8-q1"><span>내 ${esc(jj(ch,'은','는'))}</span><br><span class="who">${esc(dtNm(me))}</span></h1>`;
 const f=(lk?'':said?`<p class="s8-sd">${esc(said)}</p>`:`<form class="dt-sf s8-f"><span class="s8-in"><input id="dtSay" maxlength="80" autocomplete="off" aria-label="고른 이유 한 줄" placeholder="왜 이 배우예요?"></span><button type="submit" class="s8-b k" data-act="dt-say"><span>남기기</span></button></form>`)
  +`<div class="s8-bs"><button type="button" class="s8-b k" data-dt="go"><span>${lk&&!left?'내 취향 분석 보기':'다음 배역'}</span></button>${lk?'':'<button type="button" class="s8-b k" data-dt="ask"><span>친구에게 물어보기</span></button>'}</div><div class="s8-lk"><button type="button" class="s8-l" data-dt="undo">다시 고르기</button>${L.length?s8L('다른 팬의 대답','fans'):''}</div>`;
 return s8aHTML('af'+(keep?' kp':''),O,O.u?'':dtPo(t),t,r,ch,C,s8aOn(t,r,ch,mem),q,f)}
S8A.fans=()=>{const {t,r}=DT.a||{};if(!r)return;const L=(dtSame(t,r)||[]).filter(x=>!x.mine).slice(0,5);dSheet('다른 팬의 대답',`<ul class="s8-fa">${L.map(x=>`<li>${c2Ph(x.cand_name)?`<span>${dtImg(c2Ph(x.cand_name),96,128,'')}</span>`:''}<div><b>${esc(dtNm(x.cand_name))}</b><p>${esc(x.body)}</p></div></li>`).join('')}</ul>`)};
/* 자리: 처음 그리거나 창이 바뀌면 바로, 큰 후보가 바뀌거나 고르면 미끄러지며 */
function s8aLay(R){const af=R.classList.contains('af'),keep=R.classList.contains('kp'),n=af?1:S8A1.n,h=af?0:n?S8A1.hot%n:0,g=[h,DT.W,DT.H,DT.hh].join('|');if(R._g===g)return;const fresh=!R._g;R._g=g;
 if(fresh)R.querySelectorAll('img').forEach(i=>{if(!i.complete&&!i.dataset.g)i.addEventListener('load',()=>{R._g='x';s8aLay(R)},{once:true})});
 const el=k=>R.querySelector(`[data-e=${k}]`),was=S8A1.last,W=DT.W,H=s8Hh(),T=S8_T,ST=s8aStack(),nar=W<1240,ln=y=>(H-y)*T;
 const bh=Math.round(ST?H*.23:nar?Math.max(214,H*.24):Math.max(196,H*.235)),ph=H-bh,o=Math.round(W*(ST?.44:nar?.325:.32)),rest=W-o,h1=ST?Math.round(ph*.57):ph,slide=fresh&&af&&!keep&&was&&was.k===(DT.a&&DT.a.r.id)&&!s8Calm();
 /* 넓은 창에서 고른 뒤: 주황이 오른쪽 사선 칸으로 서서 얼굴 둘이 온전히 큼 */
 const sd=af&&!ST&&W>DT.H*1.25,pw=Math.round(rest*(keep?.22:nar?.48:.56));
 R.classList.toggle('stk',ST);if(fresh)R.classList.add('st');
 const at=(k,x,y,w)=>{const e=el(k);if(e){e.style.left=x+'px';e.style.top=y+'px';if(w)e.style.width=w+'px'}};
 const nm=(i,x,w,y,z,big)=>{const e=el('n'+i);if(!e)return;const L=s8aNm(S8A1.nm[i]),fs=s8aFs(L,w*.8,z),t=y-fs*1.12*L.length-(big?18:16);e.style.fontSize=fs+'px';at('n'+i,x+ln(t+fs*L.length)+20,t);e.style.opacity=w<80?0:1};
 if(keep)s8aPut(el('og'),-H*T,sd?o+pw+H*T:W+2*H*T,0,sd?H:ph+4,1);else s8aPut(el('og'),-H*T,o+H*T,0,ST?(af?ph:h1):H);
 if(af){if(!keep){if(slide&&was.r){s8aPut(el('c0'),...was.r);void R.offsetWidth;R.classList.remove('st')}if(sd)s8aPut(el('c0'),o+3,pw-6,0,H,1);else s8aPut(el('c0'),o+3,rest+H*T,0,ph-3,1)}}
 else if(ST){let k=0;const half=W/Math.max(1,n-1);for(let i=0;i<n;i++){if(i===h){const a=[o+3,rest+H*T,0,h1-3];s8aPut(el('c'+i),...a);R['r'+i]=a;nm(i,o,rest,h1,46,1)}else{const x=k*half,a=[k?x+3:-H*T,half+(k?0:H*T)+(k===n-2?H*T:0)-3,h1,ph-h1-3];s8aPut(el('c'+i),...a);R['r'+i]=a;nm(i,k?x:-ln(ph)+8,half,ph,28);k++}}}
 else{const ex=H*T*.55,base=rest-ex,hw=n<2?rest:n<3?base*.6:base*.44,sw=n<2?0:(base-hw)/(n-1);let x=o;for(let i=0;i<n;i++){const l=i===n-1,w=(i===h?hw:sw)+(l?ex:0),a=[x+3,w-3+(l?H*T:0),0,ph-3];s8aPut(el('c'+i),...a);R['r'+i]=a;nm(i,x,i===h?hw:sw,ph,i===h?46:27,i===h);x+=i===h?hw:sw}}
 R.querySelectorAll('.s8-c').forEach((e,i)=>e.classList.toggle('hot',af||i===h));
 const bx=ST||keep&&!sd?0:o;if(sd)s8aPut(el('or'),o+pw,rest-pw+H*T,0,H);else s8aPut(el('or'),bx?o+3:-H*T,bx?rest+H*T:W+2*H*T,ph,bh);
 /* 원작 이름은 원작 칸 아래 왼쪽 */
 const on=el('on'),oh=ST?(af?ph:h1):keep&&!sd?ph:H,ow=(keep?W*.4:o)-(ST?20:30)+(ST?ln(oh):0)*.6,o3=on.querySelector('.s8-n3');o3.style.fontSize=s8aFs([o3.textContent],ow*.82,nar?46:60)+'px';on.style.width=ow+'px';at('on',26,oh-on.offsetHeight-(ST?16:24));
 /* 주황 띠: 왼쪽 질문, 오른쪽 찾기와 다음 할 일 */
 const q=el('q'),f=el('f'),q1=q.querySelector('.s8-q1'),who=q.querySelector('.who'),bw=W-bx,x0=bx+(!bx?26:ln(H-14)+22),fw=Math.min(af?450:390,bw*(af?.5:.42)),qw=W-28-fw-x0-24;
 if(!af&&n)who.textContent=dtNm(S8A1.nm[h])+jj(S8A1.nm[h],'이라면','라면').slice(S8A1.nm[h].length)+'?';
 /* 후보가 바뀌어도 글자 크기는 그대로: 가장 긴 이름에 맞춤 */
 const LL=[q1.firstElementChild.textContent].concat(af?[who.textContent]:S8A1.nm.map(x=>dtNm(x)+'이라면?'));q1.style.fontSize=s8aFs(LL,qw,Math.min(nar?48:58,bh*.27))+'px';q.style.width=qw+'px';f.style.width=fw+'px';
 if(sd){const wp=af?dtNm(DT.a.me).split(/ (?=[A-Za-z])/):[];if(wp.length>1){who.innerHTML=esc(wp[0])+'<br>'+esc(wp.slice(1).join(' '));LL.splice(1,1,wp[0],wp.slice(1).join(' '))}const X=o+pw,cw=W-X-26-24,y0=H*.16;q1.style.fontSize=s8aFs(LL,cw-ln(H*.36)*.9,56)+'px';q.style.width=cw+'px';at('q',X+ln(y0+q.offsetHeight*.7)+24,y0);const y1=Math.max(y0+q.offsetHeight+16,Math.min(H-300,y0+q.offsetHeight+Math.max(24,H*.07)));for(const e of f.children)e.style.transform='';f.style.width=Math.min(400,cw-ln(y1+60))+'px';const x1=X+ln(y1+60)+24;at('f',x1,y1);for(const e of f.children)e.style.transform=`translateX(${-(e.offsetTop+e.offsetHeight/2-60)*T}px)`;if(fresh){void R.offsetWidth;R.classList.remove('st')}return}
 const mid=e=>ph+Math.max(12,(bh-e.offsetHeight)/2);const qy=mid(q);at('q',!bx?26:bx+ln(qy+q.offsetHeight*.6)+22,qy);at('f',W-28-fw,mid(f));
 if(!af)S8A1.last={k:curRole()&&curRole().id,R};
 if(fresh){void R.offsetWidth;R.classList.remove('st')}}
S8V.ask={lay:s8aLay};S8V.after={lay:s8aLay};
if(S8.on&&S8_ASK){
 {const f=dtAsk;dtAsk=function(t,r){return s8Ask(t,r)||f(t,r)}}dtAfter=function(){return s8Aft()};
 /* 누른 칸의 자리에서 넓어지게, 누르는 순간의 자리를 적어 둠 */
 document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('#dt .s8.vs1 .s8-c[data-dt=pick]');if(c&&S8A1.last)S8A1.last.r=S8A1.last.R['r'+c.dataset.p]},true);
 /* 손을 올린 후보가 커지고 거기서 멈춤. 세로로 긴 창은 자리가 바뀌지 않게 멈추기만 */
 const hot=e=>{const c=DT.v==='ask'&&e.target.closest&&e.target.closest('#dt .s8.vs1 .s8-c');if(c){S8A1.over=true;const i=+c.dataset.p;if(S8A1.hot!==i&&!s8aStack()){S8A1.hot=i;s8After()}}else if(e.type==='pointerover')S8A1.over=false};
 document.addEventListener('pointerover',hot);document.addEventListener('focusin',hot);
 setInterval(()=>{if(document.hidden||!DT.on||DT.v!=='ask'||S8A1.over||S8A1.ai||S8A1.n<2||s8Calm()||DT.q||document.querySelector('#dSheet.in,.modal.on')||(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#dt .s8-c')))return;S8A1.hot=(S8A1.hot+1)%S8A1.n;s8After()},2600)}
