/* @load 20270102-2100 "얼마나 맞았나요" 답 뒤의 분석과 설명(1/1 David: 지금은 너무 형식적으로 준비된 것 같아) */
/* 답을 누르면 내가 고른 얼굴을 한 명씩 다시 훑고(FIT_L의 단계 글), 그 사람의 실제 선택으로 쓴 설명을 보여 줌.
   설명은 리포트를 계산한 값(DNA.res.ev.axis, live_pref.js)에서만 가져오고, 하지 않는 일("추천을 고치는 중" 등)은 적지 않음.
   휴대폰은 #dnFitA 안, 데스크탑은 live_f64.js 리포트 5장 안의 .fita. 규칙 docs/rules/2027-01-02-fit-answer.md */
const FIT={f:'',on:0,k:0,T:0,L:[]};
const fitNm=n=>/[가-힣]/.test(n)?n:dnS(n);/* 조사를 맞추려고 한글 이름 */
/* 이 분석에 쓰인 선택: 가장 강한 축에서 그쪽인 것(yes, 센 순서), 반대쪽인 것(no), 가장 갈리지 않은 축(weak) */
function fitEv(){const R=DNA.res;if(!R||!R.ev||!R.ev.axis)return null;const AX=RTAX,V=R.v,s=i=>V[i]>=0?1:-1,nm=i=>V[i]>=0?AX[i][2]:AX[i][4];let bi=0,wi=-1;V.forEach((x,i)=>{if(Math.abs(x)>Math.abs(V[bi]))bi=i});
 V.forEach((x,i)=>{if(i!==bi&&(R.an[i]||0)>1&&(wi<0||Math.abs(x)<Math.abs(V[wi])))wi=i});if(wi>=0&&Math.abs(V[wi])>.2)wi=-1;
 const E=(R.ev.axis[bi]||[]).filter(x=>x&&x.nm&&/ 역의 /.test(x.label)).map(x=>({v:x.v*s(bi),n:x.nm,ch:x.label.slice(0,x.label.lastIndexOf(' 역의 ')).replace(/^VS /,'')}));
 return {n:E.length,side:nm(bi),other:V[bi]>=0?AX[bi][4]:AX[bi][2],yes:E.filter(x=>x.v>.02).sort((a,b)=>b.v-a.v),no:E.filter(x=>x.v<-.02).sort((a,b)=>a.v-b.v),weak:wi<0?null:[AX[wi][2],AX[wi][4]]}}
const fitPk=x=>`${x.ch} 역에 ${jj(fitNm(x.n),'을','를')} 고른 것`;
const fitQ=(w,a,b)=>`'${w}'`+(a?jj(w,a,b).slice(w.length):'');/* 따옴표 뒤 조사 */
/* {t 한 줄, p 설명, w 근거로 짚은 배우} */
function fitSay(f){const e=fitEv();if(!e||!e.yes.length){const F=DNA_FIT[f]||['',''];return {t:F[0],p:'아직 한쪽으로 뚜렷하게 기울지 않아서 조심스럽게 읽었어요. 배역을 더 고르면 또렷해져요',w:[]}}
 const a=e.yes[0],b=e.no[0],cnt=e.yes.length===e.n?`${e.n}번 모두`:`${e.n}번 중 ${e.yes.length}번`,wk=e.weak?`${fitQ(e.weak[0],'과','와')} ${fitQ(e.weak[1])} 사이는 아직 반반이에요`:'',w=b?[a.n,b.n]:[a.n];
 if(f==='no')return {t:`${fitQ(e.side,'이라는','라는')} 말부터 다시 볼게요`,p:`${jj(fitPk(a),'을','를')} 보고 그렇게 읽었어요. ${b?`그런데 ${jj(fitPk(b),'은','는')} 정반대였으니, 이쪽이 진짜 취향일 수도 있겠네요`:'다른 이유로 고르셨다면 제가 헛다리를 짚은 거예요'}`,w};
 if(f==='bit')return b?{t:'엇갈린 선택이 있었네요',p:`${jj(fitPk(a),'은','는')} ${fitQ(e.side)}, ${jj(fitPk(b),'은','는')} ${fitQ(e.other)} 쪽이었어요. 점수는 더 많이 나온 쪽을 따라갔어요`,w}:{t:'반쪽은 아직 못 읽었네요',p:`${fitQ(e.side)} 쪽은 ${jj(cnt,'이라','라')} 꽤 분명했어요. ${wk||'첫 분석이라 나머지는 아직 흐릿해요'}`,w};
 if(f==='much')return {t:'큰 줄기는 잡았네요',p:`${fitQ(e.side)} 쪽이 ${jj(cnt,'이었어요','였어요')}. ${b?`다만 ${jj(fitPk(b),'은','는')} 반대쪽을 가리켰어요`:wk?`다만 ${wk}`:'첫 분석치고는 단서가 좋았어요'}`,w};
 return {t:e.yes.length<=e.n/2?'적은 단서로 맞혔네요':`${({3:'세',4:'네',5:'다섯',6:'여섯'})[Object.keys(DNA.pick||{}).length]||'몇'} 번 만에 들켰네요`,p:`${cnt} ${fitQ(e.side)} 쪽을 고르셨어요. 가장 큰 단서는 ${jj(fitPk(a),'이었어요','였어요')}`,w:[a.n]}}
const fitLn=f=>{const e=fitEv(),n=FIT.L.length;return [`고른 배우 ${n}명을 다시 보고 있어요`,e&&e.yes.length?`'${e.side}' 점수의 근거를 찾고 있어요`:'점수의 근거를 찾고 있어요',f==='no'||f==='bit'?'잘못 읽은 선택을 찾고 있어요':'가장 큰 단서를 고르고 있어요']};
function fitFaces(){return `<span class="ft-f" aria-hidden="true">${FIT.L.map(n=>`<i data-n="${esc(n)}">${f6bg(c2Ph(n),58,66)}</i>`).join('')}</span>`}
function fitHTML(){if(!FIT.f)return '';if(FIT.on)return `${fitFaces()}<p class="ft-s"></p><span class="ft-b" aria-hidden="true"><i></i></span>`;const S=fitSay(FIT.f);return `${fitFaces()}<b class="ft-t">${esc(S.t)}</b><p class="ft-p">${esc(S.p)}</p>`}
/* 지금 단계를 화면에: 훑은 얼굴은 색, 끝나면 근거로 짚은 얼굴만 색 */
function fitMark(){const w=FIT.on?null:fitSay(FIT.f).w,n=FIT.L.length||1,S=fitLn(FIT.f);document.querySelectorAll('.fita').forEach(e=>{e.querySelectorAll('.ft-f>i').forEach((i,k)=>{i.classList.toggle('on',w?w.includes(i.dataset.n):k<FIT.k);i.classList.toggle('at',!w&&k===FIT.k-1)});if(w)return;
 const s=e.querySelector('.ft-s'),b=e.querySelector('.ft-b i'),t=S[Math.min(S.length-1,Math.floor(FIT.k/(n+1)*S.length))];if(s&&s.textContent!==t)s.textContent=t;if(b)b.style.width=Math.min(100,(FIT.k+.5)/(n+1)*100)+'%'})}
function fitPaint(){document.querySelectorAll('.fita').forEach(e=>{e.innerHTML=fitHTML()});fitMark()}
function fitRun(f,ch){const w=document.getElementById('dnFitA');if(!w)return;clearTimeout(FIT.T);const L=[];Object.values(DNA.pick||{}).forEach(n=>{if(typeof n==='string'&&!L.includes(n)&&c2Ph(n))L.push(n)});
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;FIT.f=f;FIT.L=L.slice(-6);FIT.on=1;FIT.k=0;w.innerHTML='<div class="fita" role="status"></div>';fitPaint();/* 설명 글자의 글꼴을 분석하는 동안 미리 받음(늦으면 제목 줄이 잠깐 빔) */try{const S=fitSay(f),ff=getComputedStyle(w).fontFamily;document.fonts.load(`900 20px ${ff}`,S.t);document.fonts.load(`500 16px ${ff}`,S.p)}catch(x){}const st=calm?0:ch?230:470;
 const end=()=>{FIT.on=0;fitPaint();w.insertAdjacentHTML('beforeend','<button class="b buy big dn-fnx" data-act="dna-next">이 분석, 어떻게 이어 갈지 보기 ›</button>');try{w.scrollIntoView({block:'nearest',behavior:calm?'auto':'smooth'})}catch(x){}};
 const tick=()=>{if(!document.getElementById('dna'))return;FIT.k++;if(FIT.k>FIT.L.length+1){end();return}fitMark();FIT.T=setTimeout(tick,st)};
 try{w.scrollIntoView({block:'nearest',behavior:calm?'auto':'smooth'})}catch(x){}FIT.T=setTimeout(calm?end:tick,calm?700:250)}
/* 새 리포트를 열면 지난 답을 비움 */
{const ds=dnaStory;dnaStory=function(){clearTimeout(FIT.T);FIT.f='';FIT.on=0;return ds.apply(this,arguments)}}
