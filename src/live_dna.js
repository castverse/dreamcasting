/* ================= 12/13 David: 첫 온보딩 "캐스팅 DNA 분석" =================
   로그인 없이 누구나. 배역 투표 3, VS 3, 촉 1, 판타지 캐스팅 미니(예산 50으로 3명) 뒤 분석 리포트, 얼마나 맞았는지 4지선다, 맛보기 카드, 계정 연결(강요 없음).
   말투: 점술 느낌 금지, 데이터와 근거로. 데이터는 RPC onb_set(공개 데이터만). 고른 것은 기기에만(localStorage dc_dna). 프로젝트 문서 dreamcasting/onboarding-analysis-2026-12-13.md */
const DNA={d:null,p:null,i:0,steps:[],pick:{},team:[],fit:null,busy:false};
const DNA_BUDGET=50;window.__dna=DNA;
/* 12/13 David: 질문에 어떤 판(한국판, 미국판, 리메이크 등)인지와 원작 배우를 꼭 밝힘. "오펜하이머 로버트 오펜하이머 역"처럼 이미 연기한 배우가 있는 작품을 그냥 물으면 어색함 */
const DNA_VER={us2k:['한국판','한국 배우로 다시 만든다면'],jp2k:['한국판','한국 배우로 다시 만든다면'],k2us:['미국판','할리우드 배우로 다시 만든다면'],k2jp:['일본판','일본 배우로 다시 만든다면'],k2cn:['중국판','중화권 배우로 다시 만든다면'],k2tw:['대만판','대만 배우로 다시 만든다면'],k2hk:['홍콩판','홍콩 배우로 다시 만든다면'],k2:['리메이크판','지금 배우들로 새로 만든다면'],wn:['실사판','실제 배우가 연기한다면'],ip2live:['실사판','실제 배우가 연기한다면']};
function dnaAsk(r,end){const v=DNA_VER[r.cat],ch=typeof chS==='function'?chS(r.ch):r.ch;return `《${esc(r.title)}》${v?' '+v[0]:''}, ${esc(ch)} 역${end}`}
function dnaOrig(r){const v=DNA_VER[r.cat],o=r.orig?(typeof dnS==='function'?dnS(r.orig):r.orig):'';return [o?`원작에선 ${esc(o)}`:'',v?esc(v[1])+'?':''].filter(Boolean).join('. ')}
function dnaPh(n){const u=IMG['p:'+n];return u?String(u).replace(/\/t\/p\/[a-z0-9]+\//,'/t/p/w500/'):''}
function dnaLoad(){if(DNA.p)return DNA.p;DNA.p=rpc('onb_set',{}).then(async d=>{DNA.d=d||{};const ns=[];(d.roles||[]).forEach(r=>(r.cands||[]).forEach(c=>ns.push(c.name)));(d.vs||[]).forEach(r=>(r.cands||[]).forEach(c=>ns.push(c.name)));if(d.chok)ns.push(d.chok.a,d.chok.b);(d.market||[]).forEach(m=>ns.push(m.name));try{await loadNames(ns.slice(0,38));if(ns.length>38)await loadNames(ns.slice(38))}catch(e){}
 /* 사진을 못 불러온 후보는 빼고, 후보가 모자란 판은 건너뜀 */
 const ok=c=>!!dnaPh(c.name);d.roles=(d.roles||[]).map(r=>({...r,cands:(r.cands||[]).filter(ok)})).filter(r=>r.cands.length>=2);d.vs=(d.vs||[]).filter(r=>(r.cands||[]).length===2&&r.cands.every(ok));if(d.chok&&!(dnaPh(d.chok.a)&&dnaPh(d.chok.b)))d.chok=null;d.market=(d.market||[]).filter(m=>dnaPh(m.name));return DNA.d}).catch(e=>{DNA.p=null;throw e});return DNA.p}
function dnaSteps(){const d=DNA.d||{},S=[];(d.roles||[]).forEach((r,i)=>S.push({k:'role',i}));(d.vs||[]).forEach((r,i)=>S.push({k:'vs',i}));if(d.chok)S.push({k:'chok'});if((d.market||[]).length>=6)S.push({k:'team'});S.push({k:'calc'},{k:'report'},{k:'fit'},{k:'peek'});return S}
async function dnaOpen(){if(document.getElementById('dna'))return;try{typeof closeOnb==='function'&&closeOnb(false)}catch(e){}
 const ov=document.createElement('div');ov.id='dna';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','캐스팅 DNA 분석');ov.innerHTML='<div class="dn-load"><b>분석에 쓸 배역을 고르는 중</b><i></i></div>';document.body.appendChild(ov);document.documentElement.classList.add('dn-on');
 track('onb_step',{m:{s:'start'}});
 try{await dnaLoad()}catch(e){ov.innerHTML='<div class="dn-load"><b>잠시 연결이 불안정해요</b><button class="b buy" data-act="dna-retry">다시 시도</button><button class="lk" data-act="dna-close">그냥 둘러볼게요</button></div>';return}
 DNA.steps=dnaSteps();DNA.i=0;DNA.pick={};DNA.team=[];DNA.fit=null;dnaPaint()}
function dnaClose(){const o=document.getElementById('dna');if(o)o.remove();document.documentElement.classList.remove('dn-on');try{sessionStorage.setItem('dc_onb_ss','1')}catch(e){}}
function dnaBar(){const n=DNA.steps.filter(s=>!['calc','report','fit','peek'].includes(s.k)).length,c=Math.min(DNA.i,n);return `<div class="dn-top"><div class="dn-bar" aria-label="${c}/${n}">${Array.from({length:n},(_,k)=>`<i class="${k<c?'on':k===c?'now':''}"></i>`).join('')}</div>${DNA.i<n?'<button class="dn-skip" data-act="dna-skip">건너뛰기</button>':''}</div>`}
function dnaCard(n,act,sel,extra){const u=dnaPh(n);return `<button class="dn-card${sel?' on':''}" data-act="${act}" data-n="${esc(n)}"${extra||''}><span class="dn-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(typeof dnS==='function'?dnS(n):n)}</b></button>`}
function dnaPaint(){const ov=document.getElementById('dna');if(!ov)return;const s=DNA.steps[DNA.i],d=DNA.d;if(!s)return;let h='';
 if(s.k==='role'){const r=d.roles[s.i],o=dnaOrig(r);h=`<div class="dn-q"><small>배역 ${s.i+1}/${d.roles.length}</small><h2>${dnaAsk(r,'에 누가 어울릴까?')}</h2>${o?`<p class="dn-o">${o}</p>`:''}${r.sum?`<p>${esc(r.sum)}</p>`:''}</div><div class="dn-grid g${Math.min(4,r.cands.length)}">${r.cands.map(c=>dnaCard(c.name,'dna-role')).join('')}</div>`}
 else if(s.k==='vs'){const r=d.vs[s.i],[a,b]=r.cands,o=dnaOrig(r);h=`<div class="dn-q"><small>VS 한판 ${s.i+1}/${d.vs.length}</small><h2>${dnaAsk(r,'은 둘 중 누구?')}</h2>${o?`<p class="dn-o">${o}</p>`:''}</div><div class="dn-vs">${dnaCard(a.name,'dna-vs')}<em>VS</em>${dnaCard(b.name,'dna-vs')}</div>`}
 else if(s.k==='chok'){const c=d.chok;h=`<div class="dn-q"><small>촉</small><h2>${esc(c.q)}</h2><p>결과는 7일 뒤 촉 탭에서 확인할 수 있어요</p></div><div class="dn-vs">${dnaCard(c.a,'dna-chok')}<em>?</em>${dnaCard(c.b,'dna-chok')}</div>`}
 else if(s.k==='team'){const used=DNA.team.reduce((t,n)=>t+((d.market.find(m=>m.name===n)||{}).cost||0),0),left=DNA_BUDGET-used;
  h=`<div class="dn-q"><small>판타지 캐스팅</small><h2>예산 ${DNA_BUDGET}으로 내 드림팀 3명을 모셔 보세요</h2><p>남은 예산 <b class="num">${left}</b>, 모신 배우 ${DNA.team.length}/3</p></div><div class="dn-grid g3 dn-mk">${d.market.map(m=>{const on=DNA.team.includes(m.name),no=!on&&(DNA.team.length>=3||m.cost>left);return dnaCard(m.name,'dna-team',on,` data-cost="${+m.cost}"${no?' aria-disabled="true"':''}`).replace('</b></button>',`</b><span class="dn-cost${m.cost<=8?' gem':''}">${m.cost<=8?'원석 ':''}${+m.cost}</span></button>`)}).join('')}</div><button class="b buy big dn-go" data-act="dna-teamgo"${DNA.team.length?'':' disabled'}>이 팀으로 확정</button>`}
 else if(s.k==='calc'){h=`<div class="dn-calc"><div class="dn-orb" aria-hidden="true"></div><b id="dnCalc">고른 ${dnaCount()}개를 배역 데이터와 맞추는 중</b><small>배우들의 연기 결과 출연 이력을 비교하고 있어요</small></div>`;setTimeout(dnaCalcRun,30)}
 else if(s.k==='report'){h=dnaReport()}
 else if(s.k==='fit'){h=`<div class="dn-q"><small>캐스팅 DNA 분석</small><h2>이 분석, 얼마나 맞았나요?</h2></div><div class="dn-fit">${[['no','전혀'],['bit','조금'],['much','상당히'],['all','완전히']].map(([k,l])=>`<button class="b" data-act="dna-fit" data-k="${k}">${l}</button>`).join('')}</div><div id="dnFitA"></div>`}
 else if(s.k==='peek'){h=dnaPeek()}
 ov.innerHTML=`<div class="dn-in">${s.k==='calc'?'':dnaBar()}<div class="dn-body dnb-${s.k}">${h}</div></div>`;ov.scrollTop=0;
 if(!['calc'].includes(s.k))track('onb_step',{m:{s:s.k+(s.i!=null?s.i:'')}})}
function dnaCount(){const p=DNA.pick;return Object.keys(p).length+DNA.team.length}
function dnaNext(ms){setTimeout(()=>{DNA.i=Math.min(DNA.i+1,DNA.steps.length-1);dnaPaint()},ms||0)}
function dnaCalcRun(){const L=[`고른 ${dnaCount()}개를 배역 데이터와 맞추는 중`,'배우들의 연기 결 네 가지 축을 비교하는 중','원작 이미지와의 거리를 재는 중','취향 패턴을 찾는 중'],red=matchMedia('(prefers-reduced-motion: reduce)').matches;let k=0;
 const t=setInterval(()=>{const el=document.getElementById('dnCalc');if(!el){clearInterval(t);return}k++;if(k>=L.length){clearInterval(t);dnaNext(0);return}el.textContent=L[k]},red?400:700)}
/* 분석: 고른 배역의 유형 축 + 고른 배우의 연기 결(film_type) 축, 원작 거리, 인기 단계와 섭외 비용 */
function dnaCalc(){const d=DNA.d,ax=[0,0,0,0],an=[0,0,0,0],ev={orig:[],star:[],axis:[[],[],[],[]]};const sgn=(code,i)=>{const c=code[i];return ['W','L','M','G'].includes(c)?1:-1};
 const add=(code,ft,label)=>{for(let i=0;i<4;i++){let v=0,w=0;if(code){v+=sgn(code,i);w++}if(ft&&ft[i]!=null){v+=+ft[i];w++}if(w){ax[i]+=v/w;an[i]++;ev.axis[i].push({v:v/w,label})}}};
 (d.roles||[]).forEach((r,i)=>{const n=DNA.pick['r'+i];if(!n)return;const c=r.cands.find(x=>x.name===n);if(!c)return;add(r.rtype,c.ft,`${typeof chS==='function'?chS(r.ch):r.ch} 역의 ${n}`);
  if(c.gap)ev.orig.push(c.gap==='가까움'?1:c.gap==='새 해석'?-1:0);const pops=r.cands.map(x=>+x.pop||0).sort((a,b)=>a-b),mid=pops[Math.floor(pops.length/2)];ev.star.push((+c.pop||0)>mid?1:(+c.pop||0)<mid?-1:0)});
 (d.vs||[]).forEach((r,i)=>{const n=DNA.pick['v'+i];if(!n)return;const c=r.cands.find(x=>x.name===n),o=r.cands.find(x=>x.name!==n);if(!c)return;add(r.rtype,c.ft,`VS ${typeof chS==='function'?chS(r.ch):r.ch} 역의 ${n}`);if(c.gap)ev.orig.push(c.gap==='가까움'?1:c.gap==='새 해석'?-1:0);if(o)ev.star.push((+c.pop||0)>(+o.pop||0)?1:-1)});
 DNA.team.forEach(n=>{const m=(d.market||[]).find(x=>x.name===n);if(!m)return;if(m.ft)add(null,m.ft,n);ev.star.push(m.cost>=24?1:m.cost<=8?-1:0)});
 const v=ax.map((s,i)=>an[i]?s/an[i]:0),code=['WC','LD','MP','GA'].map((p,i)=>v[i]>=0?p[0]:p[1]).join(''),avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
 const tc=DNA.team.reduce((t,n)=>t+((d.market||[]).find(x=>x.name===n)||{}).cost||0,0);
 return {code,v,an,ev,orig:avg(ev.orig),on:ev.orig.length,star:avg(ev.star),sn:ev.star.length,team:DNA.team.slice(),tcost:tc}}
function dnaConf(n){return n>=6?3:n>=3?2:1}
function dnaReport(){const R=dnaCalc(),d=DNA.d;DNA.res=R;const code=R.code,nm=typeof RT16!=='undefined'?RT16[code]:'',rep=typeof RTREP!=='undefined'?RTREP[code]:null;
 const AX=typeof RTAX!=='undefined'?RTAX:[['온도','W','다정','C','냉정'],['빛','L','밝음','D','그늘'],['무기','M','머리','P','몸'],['향하는 곳','G','지킨다','A','쥔다']];
 let bi=0;R.v.forEach((x,i)=>{if(Math.abs(x)>Math.abs(R.v[bi]))bi=i});const bx=AX[bi],bs=R.v[bi]>=0;
 const line=(t,why,n)=>`<li><b>${t}</b><small>${why}</small><span class="dn-cf c${dnaConf(n)}" aria-label="근거 ${n}개"><i></i><i></i><i></i></span></li>`;
 const L=[];
 L.push(line(R.orig>0.2?'원작 이미지를 지키는 캐스팅을 좋아해요':R.orig<-0.2?'익숙함보다 새로운 해석을 찾는 편이에요':'원작과 새 해석 사이 균형을 잡아요',`원작 이미지와의 거리를 본 선택 ${R.on}개 기준`,R.on));
 L.push(line(R.star>0.25?'검증된 스타에게 믿고 맡기는 편이에요':R.star<-0.25?'아직 덜 알려진 원석을 먼저 알아보는 눈이 있어요':'스타와 원석을 고르게 섞어 써요',`후보 사이 인지도 비교 ${R.sn}번${R.team.length?`, 드림팀 섭외 비용 합 ${R.tcost}`:''}`,R.sn));
 const ev=R.ev.axis[bi].filter(x=>(x.v>=0)===bs).slice(0,2).map(x=>x.label);
 L.push(line(`${bs?bx[2]:bx[4]} 결의 배역에 가장 끌려요`,ev.length?`근거: ${ev.join(', ')}`:`근거 ${R.an[bi]}개`,R.an[bi]));
 const shown=new Set([...(d.roles||[]),...(d.vs||[])].map(r=>r.rid)),rec=d.recs&&d.recs[code]&&!shown.has(d.recs[code].rid)?d.recs[code]:null;
 const wk=(d.fresh||[]).find(f=>![...(d.roles||[]),...(d.vs||[])].some(r=>r.tid===f.tid));
 const act=(d.market||[]).filter(m=>!R.team.includes(m.name)).sort((a,b)=>R.star<0?a.cost-b.cost:b.cost-a.cost)[0];
 const pk=[...Object.values(DNA.pick).filter(n=>typeof n==='string'),...R.team].slice(0,3);
 try{localStorage.setItem('dc_dna',JSON.stringify({code,at:Date.now(),v:R.v.map(x=>Math.round(x*100)/100),orig:R.orig,star:R.star,picks:DNA.pick,team:R.team}))}catch(e){}
 track('onb_done',{m:{code,orig:Math.round(R.orig*100)/100,star:Math.round(R.star*100)/100}});
 try{rpc('dna_save',{p_sid:SID,p_res:{code,v:R.v.map(x=>Math.round(x*100)/100),orig:Math.round(R.orig*100)/100,star:Math.round(R.star*100)/100,picks:DNA.pick,team:R.team}}).catch(()=>{})}catch(e){}
 return `<div class="dn-rep"><small class="dn-k">캐스팅 DNA 분석 결과</small><h2><em>${esc(nm||code)}</em> 캐스팅 감독</h2>${rep?`<p class="dn-like">《${esc(rep[0])}》 ${esc(rep[1])} 같은 배역에 마음이 가는 타입이에요</p>`:''}
  <div class="dn-pk">${pk.map(n=>{const u=dnaPh(n);return `<span class="dn-ph"${u?` style="background-image:url('${esc(u)}')"`:''} title="${esc(n)}"></span>`}).join('')}</div>
  <ul class="dn-lines">${L.join('')}</ul>
  <h3>이어서 볼 것</h3><div class="dn-recs">${rec?`<a href="#${esc(rec.tid)}" data-act="dna-out" class="dn-rec"><small>나와 결이 맞는 배역</small><b>${dnaAsk(rec,'')}</b></a>`:''}${wk?`<a href="#${esc(wk.tid)}" data-act="dna-out" class="dn-rec"><small>새로 열린 판</small><b>《${esc(wk.title)}》</b></a>`:''}${act?`<a href="#a/${encodeURIComponent(act.name)}" data-act="dna-out" class="dn-rec"><small>${R.star<0?'눈여겨볼 원석':'드림팀에 어울릴 배우'}</small><b>${esc(typeof dnS==='function'?dnS(act.name):act.name)}</b></a>`:''}</div>
  <button class="b buy big dn-go" data-act="dna-next">다음</button></div>`}
const DNA_FIT={no:'죄송해요. 아직 AGI 수준이 아닌 거 아시잖아요. 데이터가 다섯 개만 더 있으면 다시 분석해 볼게요',bit:'아홉 개로는 아직 윤곽만 보여요. 표가 쌓일수록 분석이 또렷해져요',much:'아홉 번의 선택으로 여기까지 왔어요. 남은 한 끗은 다음 판에서 채울게요',all:'장난 아니죠? 이게 바로 캐스트버스만의 탁월한 AI 알고리즘 덕분이죠'};
/* 12/13 David: 마지막 화면은 이어 가는 방법 하나씩을 같은 모양 카드로. 각 카드에 무엇이 달라지는지 한 줄 위트 + 혜택 칩 */
function dnaWay(act,ic,t,line,chips,extra){return `<button class="dn-way" data-act="${act}"${extra||''}><span class="dn-ic" aria-hidden="true">${ic}</span><span class="dn-wt"><b>${t}</b><small>${line}</small><span class="dn-chips">${chips.map(c=>`<i>${c}</i>`).join('')}</span></span><span class="dn-ar" aria-hidden="true">›</span></button>`}
const DNA_IC={g:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',save:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',ai:'<svg viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01"/></svg>'};
function dnaPeek(){const ko=KKO.on;return `<div class="dn-q"><small>캐스팅 DNA 분석</small><h2>이 분석, 어떻게 이어 갈까요?</h2><p>어느 쪽을 골라도 바로 캐스팅을 이어서 할 수 있어요</p></div>
 <div class="dn-ways">
  ${dnaWay('google',DNA_IC.save,'구글로 저장하기','폰을 바꿔도 내 캐스팅 DNA는 그대로 따라와요',['어느 기기에서나','실제 발표 적중 기록','촉 포인트와 리그'],' data-nokko="1"')}
  ${ko?dnaWay('kakao',DNA_IC.save,'카카오로 저장하기','구글과 똑같이, 카카오 계정 하나로',['어느 기기에서나','실제 발표 적중 기록','촉 포인트와 리그']):''}
  ${dnaWay('dna-ai',DNA_IC.ai,'내 AI 짝꿍과 시작하기','출근길에 AI가 오늘의 판을 브리핑해 줘요. 고르는 건 언제나 나',['매일 브리핑','Claude, ChatGPT 등에서'])}
  ${dnaWay('dna-guest',DNA_IC.g,'게스트로 둘러보기','가입 없이 바로. 대신 기록은 이 기기에만 남아요',['지금 바로','이 기기에만 저장'])}
 </div>
 <p class="dn-note">이번 분석 결과는 이 기기에 저장해 뒀어요</p>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="dna-"]');if(!b)return;const a=b.dataset.act;
 if(a==='dna-go'){e.preventDefault();dnaOpen();return}
 if(!document.getElementById('dna'))return;e.preventDefault();const s=DNA.steps[DNA.i];
 if(a==='dna-retry'){DNA.p=null;dnaClose();dnaOpen();return}
 if(a==='dna-close'||a==='dna-guest'){track('onb_step',{m:{s:a==='dna-guest'?'guest':'close'}});dnaClose();if(typeof hashGo==='function')hashGo('#cast');return}
 if(a==='dna-ai'){track('onb_step',{m:{s:'ai'}});dnaClose();hashGo('#agent');return}
 if(a==='dna-out'){const h=b.getAttribute('href');track('onb_step',{m:{s:'rec'}});dnaClose();if(h)hashGo(h);return}
 if(a==='dna-skip'){DNA.i++;dnaPaint();return}
 if(a==='dna-next'){dnaNext(0);return}
 if(!s)return;const n=b.dataset.n;
 if(a==='dna-role'||a==='dna-vs'||a==='dna-chok'){if(DNA.busy)return;DNA.busy=true;DNA.pick[(a==='dna-role'?'r':a==='dna-vs'?'v':'c')+(s.i!=null?s.i:'')]=n;b.classList.add('on');b.parentElement.classList.add('picked');try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}setTimeout(()=>{DNA.busy=false},450);dnaNext(420);return}
 if(a==='dna-team'){if(b.getAttribute('aria-disabled')==='true')return;const i=DNA.team.indexOf(n);if(i>=0)DNA.team.splice(i,1);else DNA.team.push(n);dnaPaint();return}
 if(a==='dna-teamgo'){if(!DNA.team.length)return;dnaNext(0);return}
 if(a==='dna-fit'){if(DNA.fit)return;DNA.fit=b.dataset.k;track('onb_fit',{m:{a:DNA.fit,code:DNA.res&&DNA.res.code}});try{rpc('dna_fit',{p_sid:SID,p_fit:DNA.fit}).catch(()=>{})}catch(x){}b.classList.add('on');const w=document.getElementById('dnFitA');if(w)w.innerHTML=`<p class="dn-say">${esc(DNA_FIT[DNA.fit])}</p>`;dnaNext(1900);return}
});
/* 로그인 전 첫 화면: 주 버튼을 DNA 분석으로, 구글과 카카오는 "이미 계정이 있어요" 줄로 */
(function(){if(typeof onbHero!=='function')return;const f=onbHero;onbHero=function(ov){const r=f.apply(this,arguments);try{const m=ov.querySelector('#ohMain');if(m){m.textContent='3분 캐스팅 DNA 분석 시작';m.dataset.act='dna-go';m.insertAdjacentHTML('afterend','<div class="oh-acc"><small>이미 계정이 있어요</small><button class="lg g" data-act="google"><span class="gdot"></span>구글로 로그인</button></div>')}const g=ov.querySelector('.oh-guest');if(g)g.textContent='분석 없이 둘러보기';onbHeroFit&&onbHeroFit();dnaLoad().catch(()=>{})}catch(e){}return r}})();
/* 카카오 로그인: Supabase에서 카카오 공급자가 켜져 있을 때만 구글 버튼 옆에 나타남(꺼져 있으면 버튼이 없어 오류 화면으로 가지 않음) */
const KKO={on:null};
function kkoCheck(){if(KKO.on!==null)return Promise.resolve(KKO.on);return fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:ANON}}).then(r=>r.json()).then(j=>{KKO.on=!!(j&&j.external&&j.external.kakao);return KKO.on}).catch(()=>{KKO.on=false;return false})}
function kkoAdd(){if(!KKO.on)return;document.querySelectorAll('[data-act="google"]:not([data-nokko])').forEach(g=>{if(g.nextElementSibling&&g.nextElementSibling.dataset.act==='kakao')return;const big=g.classList.contains('big');g.insertAdjacentHTML('afterend',`<button class="lg kko${big?' big':''}" data-act="kakao"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4C6.5 4 2 7.4 2 11.6c0 2.7 1.8 5 4.6 6.4l-.9 3.4c-.1.3.3.6.6.4l4-2.6c.6.1 1.1.1 1.7.1 5.5 0 10-3.4 10-7.7S17.5 4 12 4z"/></svg>${g.closest('.oh-acc')?'카카오로 로그인':g.textContent.includes('계속')?'카카오로 계속하기':g.textContent.includes('기록')?'카카오로 기록 지키기':'카카오로 시작하기'}</button>`)})}
kkoCheck().then(on=>{if(!on)return;kkoAdd();let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;kkoAdd()},150)}).observe(document.body,{childList:true,subtree:true})});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="kakao"]');if(!b)return;e.preventDefault();track('login_kakao',{});
 const {error}=await sb.auth.signInWithOAuth({provider:'kakao',options:{redirectTo:location.origin+location.pathname}});if(error)toast(errMsg(error))});
(function(){const st=document.createElement('style');st.textContent=`
html.dn-on,html.dn-on body{overflow:hidden}
#dna{position:fixed;inset:0;z-index:9500;background:#0A0A0A;color:#F4F1E8;overflow-y:auto;-webkit-overflow-scrolling:touch}
#dna .dn-in{max-width:var(--appw,480px);margin:0 auto;min-height:100%;padding:14px 16px 28px;box-sizing:border-box;display:flex;flex-direction:column}
#dna .dn-top{display:flex;align-items:center;gap:12px;margin-bottom:14px}
#dna .dn-bar{flex:1;display:flex;gap:4px}#dna .dn-bar i{flex:1;height:4px;border-radius:4px;background:rgba(255,255,255,.14)}#dna .dn-bar i.on{background:var(--cta,#D4FF3A)}#dna .dn-bar i.now{background:rgba(212,255,58,.45)}
#dna .dn-skip{background:none;border:0;color:rgba(244,241,232,.6);font:inherit;font-size:13px;padding:8px 4px;cursor:pointer}
#dna .dn-q small,#dna .dn-k{display:block;color:rgba(244,241,232,.6);font-size:13px;margin-bottom:6px}
#dna .dn-q h2{margin:0 0 6px;font-size:22px;line-height:1.3}#dna .dn-q p{margin:0 0 12px;color:rgba(244,241,232,.72);font-size:14px;line-height:1.45}
#dna .dn-grid{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:8px}#dna .dn-grid.g3{grid-template-columns:repeat(3,minmax(0,1fr))}
#dna .dn-card{position:relative;display:flex;flex-direction:column;gap:6px;background:none;border:0;padding:0;color:inherit;font:inherit;text-align:left;cursor:pointer}
#dna .dn-card .dn-ph{display:block;width:100%;aspect-ratio:3/4;border-radius:14px;background:#1a1a1a center 22%/cover no-repeat;box-shadow:0 0 0 2px transparent;transition:box-shadow .2s,transform .2s,filter .3s}
#dna .dn-card b{font-size:14px;line-height:1.25}
#dna .dn-card.on .dn-ph{box-shadow:0 0 0 3px var(--cta,#D4FF3A),0 0 24px rgba(212,255,58,.3);transform:scale(1.02)}
#dna .picked .dn-card:not(.on) .dn-ph{filter:grayscale(1) brightness(.55)}
#dna .dn-card[aria-disabled="true"]{opacity:.38}
#dna .dn-mk .dn-card b{font-size:12px}#dna .dn-cost{position:absolute;top:6px;right:6px;background:rgba(10,10,10,.78);color:#E6C77A;border-radius:10px;padding:2px 7px;font-size:12px;font-weight:700}#dna .dn-cost.gem{color:#FF4F7B}
#dna .dn-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-top:8px}#dna .dn-vs em{font-family:Anton,sans-serif;font-style:normal;font-size:30px;color:#F4F1E8;opacity:.8}
#dna .dn-go{margin-top:16px;width:100%}
#dna .dn-load,#dna .dn-calc{min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px}
#dna .dn-load i{width:36px;height:36px;border-radius:50%;border:3px solid rgba(212,255,58,.2);border-top-color:#D4FF3A;animation:dnSpin .8s linear infinite}
#dna .dn-orb{width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#D4FF3A,rgba(212,255,58,.15) 70%);animation:dnPulse 1.4s ease-in-out infinite}
#dna .dn-calc b{font-size:17px}#dna .dn-calc small{color:rgba(244,241,232,.6)}
@keyframes dnSpin{to{transform:rotate(360deg)}}@keyframes dnPulse{50%{transform:scale(1.1);opacity:.75}}
#dna .dn-rep h2{margin:2px 0 6px;font-size:26px;line-height:1.25}#dna .dn-rep h2 em{font-style:normal;color:#F4F1E8;border-bottom:3px solid #D4FF3A}
#dna .dn-like{margin:0 0 12px;color:rgba(244,241,232,.75);font-size:14px}
#dna .dn-pk{display:flex;gap:8px;margin:6px 0 14px}#dna .dn-pk .dn-ph{width:64px;aspect-ratio:3/4;border-radius:10px;background:#1a1a1a center 22%/cover no-repeat}
#dna .dn-lines{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
#dna .dn-lines li{position:relative;background:#141414;border-radius:14px;padding:12px 56px 12px 14px;display:flex;flex-direction:column;gap:4px}
#dna .dn-lines b{font-size:15px;line-height:1.35}#dna .dn-lines small{color:rgba(244,241,232,.6);font-size:12px;line-height:1.4}
#dna .dn-cf{position:absolute;right:12px;top:14px;display:flex;gap:3px}#dna .dn-cf i{width:6px;height:14px;border-radius:3px;background:rgba(244,241,232,.15)}
#dna .dn-cf.c1 i:nth-child(1),#dna .dn-cf.c2 i:nth-child(-n+2),#dna .dn-cf.c3 i{background:#F4F1E8}
#dna .dn-rep h3{margin:18px 0 8px;font-size:14px;color:rgba(244,241,232,.7)}
#dna .dn-recs{display:flex;flex-direction:column;gap:8px}#dna .dn-rec{display:flex;flex-direction:column;gap:2px;background:#141414;border-radius:12px;padding:11px 14px;color:inherit;text-decoration:none}#dna .dn-rec small{color:rgba(244,241,232,.55);font-size:12px}#dna .dn-rec b{font-size:14px}
#dna .dn-fit{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}#dna .dn-fit .b{min-height:52px;font-size:16px}#dna .dn-fit .b.on{background:#D4FF3A;color:#0A0A0A}
#dna .dn-say{margin:16px 0 0;background:#141414;border-radius:16px;padding:14px 16px;font-size:15px;line-height:1.5}
#dna .dn-note{margin:12px 0 0;text-align:center;color:rgba(244,241,232,.55);font-size:12px}
#dna .dn-o{color:rgba(244,241,232,.55)!important;font-size:13px!important;margin-bottom:6px!important}
#dna .dn-ways{display:flex;flex-direction:column;gap:10px;margin-top:6px}
#dna .dn-way{display:grid;grid-template-columns:40px 1fr 14px;gap:12px;align-items:center;width:100%;text-align:left;background:#141414;border:1px solid rgba(244,241,232,.12);border-radius:16px;padding:14px;color:#F4F1E8;font:inherit;cursor:pointer;transition:border-color .2s,transform .15s}
#dna .dn-way:active{transform:scale(.99)}#dna .dn-way:hover{border-color:rgba(212,255,58,.55)}
#dna .dn-way .dn-ic{width:40px;height:40px;border-radius:12px;background:rgba(212,255,58,.1);display:flex;align-items:center;justify-content:center}
#dna .dn-way[data-act="kakao"] .dn-ic{background:#FEE500}#dna .dn-way[data-act="kakao"] .dn-ic svg{stroke:#191919}
#dna .dn-way svg{width:22px;height:22px;fill:none;stroke:#D4FF3A;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#dna .dn-wt{display:flex;flex-direction:column;gap:3px;min-width:0}#dna .dn-wt b{font-size:16px}#dna .dn-wt small{color:rgba(244,241,232,.7);font-size:13px;line-height:1.4}
#dna .dn-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}#dna .dn-chips i{font-style:normal;font-size:11px;padding:3px 8px;border-radius:20px;background:rgba(244,241,232,.08);color:rgba(244,241,232,.8)}
#dna .dn-ar{color:rgba(244,241,232,.4);font-size:22px}
.oh-acc{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}.oh-acc small{color:rgba(244,241,232,.65);font-size:12px}.oh-acc .lg{padding:8px 14px;font-size:13px;min-height:40px}
.lg.kko{background:#FEE500;color:#191919;border:0;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:700}.lg.kko svg{width:18px;height:18px;fill:#191919}
@media (prefers-reduced-motion: reduce){#dna .dn-orb,#dna .dn-load i{animation:none}}
`;document.head.appendChild(st)})();

/* 12/13 David: 첫 분석부터 한 사람으로 이어 보기. 로그인(구글, 카카오, AI 회원, 손님 계정)하면 이 기기의 방문 번호(dcSid)에 쌓인 기록과 DNA 분석을 그 계정에 이음(sid_claim). 기기마다 계정당 한 번 */
(function(){const claim=s=>{try{const u=s&&s.user;if(!u||typeof SID==='undefined'||!SID)return;const k='dc_sidc_'+u.id;if(localStorage.getItem(k))return;const via=(u.app_metadata&&u.app_metadata.provider)||(u.is_anonymous?'anon':'');rpc('sid_claim',{p_sid:SID,p_via:via}).then(r=>{if(r)localStorage.setItem(k,'1')}).catch(()=>{})}catch(e){}};
 const go=()=>{if(typeof sb==='undefined'||!sb.auth){setTimeout(go,300);return}sb.auth.getSession().then(r=>claim(r&&r.data&&r.data.session)).catch(()=>{});sb.auth.onAuthStateChange((e,s)=>{if(e==='SIGNED_IN'||e==='USER_UPDATED')claim(s)})};setTimeout(go,800)})();
/* 12/13 David: 기기 정보와 대략 지역(시간대, 언어). IP, 기기 고유번호, 정밀 위치는 쓰지 않음. 서버 스위치 device_meta가 켜져 있을 때만 저장(개인정보처리방침 2027-01-14안 시행 뒤). 하루 한 번 */
(function(){try{const k='dc_devm_'+new Date().toISOString().slice(0,10);if(localStorage.getItem(k))return;
 const ua=navigator.userAgent||'',tz=(Intl.DateTimeFormat().resolvedOptions().timeZone)||'',w=Math.max(screen.width||0,screen.height||0),
  os=/iPhone|iPad|iPod/.test(ua)?'ios':/Android/.test(ua)?'android':/Mac OS X/.test(ua)?'mac':/Windows/.test(ua)?'windows':/Linux/.test(ua)?'linux':'other',
  osv=(ua.match(/OS (\d+)[_.]\d/)||ua.match(/Android (\d+)/)||[])[1]||null,
  br=/CriOS|Chrome\//.test(ua)&&!/Edg/.test(ua)?'chrome':/Edg/.test(ua)?'edge':/Firefox|FxiOS/.test(ua)?'firefox':/Safari/.test(ua)?'safari':/KAKAOTALK/.test(ua)?'kakao':'other',
  TZC={'Asia/Seoul':'KR','Asia/Tokyo':'JP','Asia/Shanghai':'CN','Asia/Hong_Kong':'HK','Asia/Taipei':'TW','Asia/Singapore':'SG','Asia/Bangkok':'TH','Asia/Jakarta':'ID','Asia/Manila':'PH','Asia/Ho_Chi_Minh':'VN','Europe/London':'GB','Europe/Paris':'FR','Europe/Berlin':'DE','Australia/Sydney':'AU'},
  cc=TZC[tz]||(tz.startsWith('America/')?'AM':tz.startsWith('Europe/')?'EU':null),
  meta={dev:/iPad|Tablet/.test(ua)?'tablet':/Mobi|iPhone|Android/.test(ua)?'phone':'desktop',os,osv,br,app:!!window.Capacitor||/CastverseApp/.test(ua),scr:w<500?'s':w<1000?'m':'l',lang:(navigator.language||'').slice(0,5),tz,cc,pwa:matchMedia('(display-mode: standalone)').matches};
 const go=()=>{if(typeof rpc!=='function'||typeof SID==='undefined'||!SID){setTimeout(go,500);return}rpc('device_meta_put',{p_sid:SID,p_meta:meta}).then(()=>{try{localStorage.setItem(k,'1')}catch(e){}}).catch(()=>{})};setTimeout(go,4000)}catch(e){}})();
