/* @load 20261229-0600 나 탭 데스크탑(12/28 PT David: 시안 59번 "A. 접힌 칸으로 옮기기"). 첫 화면의 사선 칸을 누르면 그 자리에서 화면 가득 펼쳐지고, 나머지 칸은 접혀서 옆에 남음.
   칸 다섯 개(#m6p)는 늘 남아 left와 width만 바뀌고, 내용(#m6c)은 달라졌을 때만 다시 그림. 어느 칸인지는 M3.k 그대로라 브라우저 뒤로 가기가 됨.
   자리는 기준 창(넓은 창 1440x836, 반쪽 창 1098x946)의 px로 적고 통째로 배율(S6.u)을 걺. 휴대폰 화면(live_me3, live_me4)은 그대로.
   규칙은 docs/rules/2026-12-29-me-desktop.md. 모두 끄기 ME6_ON=false(예전 사선 칸으로 돌아감) */
var ME6_ON=true;
const S6={u:1,W:1440,H:836,nar:false,k:'',sz:'',h:'',ph:'',fv:'',pl:0,at:0,g:null,ld:false,T:null,fd:null,ro:{},q:0};
const M6_K=['home','cast','fav','game','ad'],M6_N=['내 명함','내 캐스팅','내 최애','촉과 리그','내 광고판'],M6_TW=['','내<br>캐스팅','내<br>최애','촉과<br>리그','내<br>광고판'];
const m6On=()=>ME6_ON&&S8.on;
const m6I=()=>Math.max(0,M6_K.indexOf(M3.k));
/* ---------- 자리 셈 ---------- */
const m6X=(l,y)=>l+(S6.H-y)*S8_T;
const m6A=(a,yb,p)=>Math.max(a,26-p-(S6.H-yb)*S8_T);/* 왼쪽 끝 줄이 창 밖으로 나가지 않게 */
const m6D=(a,o)=>` data-s8a="${a}"`+s8Attr(o);
const m6B=(t,at,c)=>`<button type="button" class="m6-b${c?' '+c:''}"${at}><i>${esc(t)}</i></button>`,m6U=(t,at)=>`<button type="button" class="m6-u"${at}>${esc(t)}</button>`;
const m6G=n=>`<i style="height:${n}px"></i>`,m6S=n=>`style="font-size:${n}px"`;
/* 사진: 얼굴 자리를 알면 얼굴이 칸 가운데에 오도록, 언제나 칸을 꽉 채움 */
function m6Im(u,bw,h,o){const p=pfPath(u),f=p&&PF.f[p];if(p&&!(p in PF.f))pfAsk(p);const fa=f&&f[0]?f[0]/f[1]:o.ar||2/3,s=h*S8_T,ok=f&&f[5]>0&&!o.op,need=Math.max(bw,h*fa)*S6.u*Math.min(devicePixelRatio/DT.k||1,2);
 const src=esc(p?pfSized(hiRes(u),need,f&&f[0]||0,fa>1):u);
 if(!ok)return `<img class="nc-keep" src="${src}" alt="" draggable="false" decoding="async" style="inset:0;width:100%;height:100%;object-fit:cover;object-position:${o.op||'50% 28%'}">`;
 const cx=f[2]+f[4]/2,cy=f[3]+f[5]/2,fy=h*(o.fy||.4),mid=o.mid!=null?o.mid:bw/2+s*(.5-fy/h);let ih=Math.max(h,bw/fa,Math.min(h*1.25,h*(o.fh||.3)/f[5]));const iw=ih*fa,L=Math.min(0,Math.max(bw-iw,mid-cx*iw)),t=Math.min(0,Math.max(h-ih,fy-cy*ih));
 return `<img class="nc-keep" src="${src}" alt="" draggable="false" decoding="async" style="width:${iw.toFixed(1)}px;height:${ih.toFixed(1)}px;left:${L.toFixed(1)}px;top:${t.toFixed(1)}px">`}
/* 사선 칸: l은 창 맨 아래에서 잰 자리. at가 있으면 누르는 칸 */
function m6P(l,w,y,h,c,u,o){o=o||{};const s=h*S8_T,x=m6X(l,y+h),bw=w+s;if(u){const a=Math.max(0,-x),b=Math.min(bw,S6.W-x),fy=(o.fy||.4);o={...o,mid:(Math.max(a,s*(1-fy))+Math.min(b,s*(1-fy)+w))/2}}
 const t=o.at?'button type="button"':'div';return `<${t} class="m6-p${c?' '+c:''}"${o.at||''}${o.al?` aria-label="${esc(o.al)}"`:''}${o.pr!=null?` aria-pressed="${!!o.pr}"`:''} style="--s:${s.toFixed(1)}px;left:${x.toFixed(1)}px;top:${y}px;width:${bw.toFixed(1)}px;height:${h}px">${u?m6Im(u,bw,h,o):''}${o.sh?`<i class="m6-sh" style="top:${o.sh}%"></i>`:''}${o.in||''}</${o.at?'button':'div'}>`}
/* 글 묶음: 줄마다 시작 자리가 사선을 따라감(m6Slant) */
const m6L=(l,y,p,rows,c)=>`<div class="m6-l${c?' '+c:''}" data-l="${l.toFixed(1)}" data-y="${y.toFixed(1)}" data-p="${p}" style="top:${y.toFixed(1)}px">${rows.filter(Boolean).join('')}</div>`;
function m6Slant(R){R.querySelectorAll('[data-l]').forEach(d=>{const l=+d.dataset.l,y=+d.dataset.y,p=+d.dataset.p,mn=l<1-S6.H*S8_T?28:-1e9;for(const q of d.children)q.style.transform=`translateX(${Math.max(mn,m6X(l,y+q.offsetTop+q.offsetHeight)+p).toFixed(1)}px)${q.classList.contains('m6-b')?' skewX(-8deg)':''}`})}
/* 작품: 살짝 입체 액자 */
const m6W=(u,t,x,y,w,h,at)=>`<button type="button" class="m6-w${u?'':' no'}"${at} aria-label="${esc(t)}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;${u?`background-image:url('${esc(ckSz(u,w*S6.u*(devicePixelRatio||1)>340?'w780':'w500')).replace(/'/g,'%27')}')`:`font-size:${(w/7.5).toFixed(1)}px`}">${u?'':`<span>${esc(t)}</span>`}</button>`;
const m6C=(x,y,w,a,c)=>`<div class="m6-cp" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px"><b>${esc(a)}</b><small>${c}</small></div>`;
/* 큰 칸 자리: 첫 화면, 펼친 화면 */
function m6E(k){const W=S6.W,ht=S6.H*S8_T,nar=S6.nar;if(!k){const t=W+ht,c=nar?.31:.275,q=t*(nar?.166:.172),e=[-ht,-ht+t*c];for(let i=1;i<4;i++)e.push(e[i]+q);e.push(W+ht);return e}
 const st=nar?66:80,e=[-ht,8];for(let i=1;i<k;i++)e.push(e[i]+st);const r=[W+ht],last=W-ht-st;for(let i=4;i>k;i--)r.unshift(last-(4-i)*st);return e.concat(r)}

/* ---------- 자료 ---------- */
async function m6Load(force){if(S6.ld||document.hidden||!force&&Date.now()-S6.at<60000)return;S6.ld=true;S6.at=Date.now();const g=!USER||!PROF,no=()=>null;S6.ro={};
 try{const T=g?[arcMine().catch(no),fsSug().catch(no)]:[arcMine().catch(no),meIdLoad().catch(no),qLoad().catch(no),s3Lg().catch(no),vcLoad().catch(no),adLoad().catch(no),rpc('my_taste',{lim:3}).then(d=>{S6.T=d}).catch(no),rpc('fan_days',{days:366}).then(d=>{S6.fd=d}).catch(no),rpc('pm_mine',{}).then(d=>{if(d)PM.mine=d}).catch(no),rpc('fl_me').then(d=>{if(d)M4.lg=FLG=d}).catch(no),fsSug().catch(no)];
  T.forEach(p=>Promise.resolve(p).then(()=>dtTry(dtPaint)));await Promise.all(T);
  const n=[...((M4.lg&&M4.lg.picks)||[]).map(x=>x.name),...f5List().filter(x=>x.k==='a').map(x=>x.label),...m6Bets().slice(0,4).filter(x=>CK_DUEL.includes(x.kind)).map(x=>x.pick)].filter(Boolean);if(n.length)await loadNames(n).catch(no)}catch(e){}S6.ld=false;dtTry(dtPaint)}
const m6Bets=()=>((PM.mine&&PM.mine.bets)||[]).filter(b=>!b.result&&b.status!=='void');
const m6Hit=()=>{const m=PM.mine||{};return +m.done?Math.round(100*(+m.hit||0)/+m.done):null};
function m6Cast(){const M=(ARC.mine&&(ARC.mine.shelf||ARC.mine.works))||[];return M.flatMap(w=>(w.r||[]).filter(r=>r.n).map(r=>({t:w.t,tid:w.tid,ch:r.ch,n:r.n,u:arcFace(r.n,r.p)})))}
/* 내 최애 배우가 후보인 배역(아직 고르지 않은 것). 배역 이름은 따로 받음 */
function m6Ro(pid){const o=S6.ro[pid];if(o)return o.L;S6.ro[pid]={L:null};const s=S6.ro;rpc('fan_roles',{p_pid:+pid,p_lim:10}).then(async R=>{R=R||[];if(R.length){const {data}=await sb.from('roles').select('id,ch').in('id',R.map(x=>+x.rid));const m=new Map((data||[]).map(x=>[+x.id,x.ch]));R.forEach(x=>{x.ch=m.get(+x.rid)||''})}s[pid]={L:R.filter(x=>x.ch)}}).catch(()=>{s[pid]={L:[],er:1}}).then(()=>dtTry(dtPaint));return null}
const m6Tp=id=>(TOPICS||[]).find(t=>t.id===id);
const m6Po=id=>{const t=m6Tp(id);return t?hubPoster(t)||'':''};
const m6Md=d=>{const m=/^\d+-(\d+)-(\d+)/.exec(String(d||''));return m?`${+m[1]}월 ${+m[2]}일`:''};
const m6Dt=s=>{const d=new Date(s);return isNaN(d)?'':`${d.getMonth()+1}월 ${d.getDate()}일`};
const m6Days=()=>(S6.fd&&S6.fd.days)||[];
const m6Sts=pg=>[...pg.querySelectorAll('.c2me .sts .st,#svCard .sv-st span')].map(e=>{const b=(e.querySelector('b')||{}).textContent||'';return [b,(e.querySelector('small')||{}).textContent||e.textContent.replace(b,'')].map(x=>x.trim())}).filter(x=>/\d/.test(x[0])&&x[1]);
function m6Ctx(){const pg=m3Pg(),g=m3Guest(pg),S=m6Sts(pg),T=S6.T,C=m6Cast(),vt=T&&+T.votes?+T.votes:+String((S.find(x=>/표/.test(x[1]))||['0'])[0]).replace(/\D/g,'')||C.length;
 return {pg,g,S,C,vt,nm:((pg.querySelector('.c2me h1')||{}).textContent||'').trim()||(PROF&&PROF.nickname)||'게스트',F:f5List(),B:m6Bets(),hit:m6Hit(),P:((M4.lg&&M4.lg.picks)||[]).slice(0,5),card:g?null:vcCard(VC.d),ad:g?[]:adRows().filter(x=>x.g===0)}}
const m6FavU=x=>x.k==='a'?c2Ph(x.label):f5Po((f5S(x).d||{}).po)||m6Po(x.ref);
const m6Bet=x=>{const w=!CK_DUEL.includes(x.kind),a=x.side==='a';return {n:w?x.pick:f5Nm(x.pick||''),o:a?x.nb:x.na,u:w?(a?x.ia:x.ib)||x.img||'':c2Ph(x.pick)||x.img||'',w}};

/* ---------- 화면 다섯 ---------- */
const m6Cd=(c,x,y,w)=>`<div class="m6-cd${c.card||!c.g?' f':''}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w}px"><b class="num">CASTVERSE</b><span><b>${esc(c.g?'게스트':c.nm)}</b><small>캐스팅 디렉터${c.card?`, ${esc(c.card.code)}`:''}</small></span></div>`;
const M6V=[
/* 첫 화면 */
c=>{const {W,H,nar}=S6,e=m6E(0),ph=Math.round(H*(nar?.52:.64)),un=PROF?ntUn():[],R=[];
 un.slice(0,2).forEach(x=>{const [t,s]=ntInfo(x);R.push(`<button type="button" class="m6-nt"${m6D('nt',{id:+x.id})}><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}</button>`)});
 const A=((MEID&&MEID.manager&&MEID.manager.actors)||[]).filter(x=>+x.races).sort((a,b)=>b.races-a.races)[0],nb=c.B.map(x=>x.resolve_at).filter(Boolean).sort()[0];
 if(R.length<2&&A&&!c.g)R.push(`<span class="m6-nt"><b>${esc(f5Nm(A.name))} 님이 후보인 배역 ${+A.races}개</b><small>한 표로 밀어 볼까요?</small></span>`);
 if(R.length<2&&nb)R.push(`<span class="m6-nt"><b>촉 결과는 ${m6Dt(nb)}에</b><small>기다리는 촉 ${c.B.length}개</small></span>`);
 const n=[...c.nm].length,fs=Math.min(nar?42:46,(e[1]+H*S8_T-34)*(nar?1:1.05)/Math.max(4.4,Math.max(...c.nm.split(' ').reduce((a,w)=>{const l=a[a.length-1];if(l&&[...l+w].length<8)a[a.length-1]=l+' '+w;else a.push(w);return a},[]).map(w=>[...w].length)))),nl=c.nm.split(' ').reduce((a,w)=>{const l=a[a.length-1];if(l&&[...l+w].length<8)a[a.length-1]=l+' '+w;else a.push(w);return a},[]);
 const cw=nar?204:226,cy=H-(nar?215:178);
 let h=m6L(e[0],nar?64:44,30,[`<span class="k0 mu">${esc(c.g?'이 기기에만 저장돼 있어요':((c.pg.querySelector('.c2me .gr')||{}).textContent||'').trim()||'캐스팅 디렉터')}</span>`,`<h1 class="n" ${m6S(fs.toFixed(1))}>${nl.map(esc).join('<br>')}</h1>`,m6G(16),c.S.length?`<span class="row" style="gap:28px">${c.S.slice(0,2).map(x=>`<span class="m6-st"><b class="num">${esc(x[0])}</b><small class="mu s1">${esc(x[1])}</small></span>`).join('')}</span>`:'',m6G(nar?24:18),...R.flatMap(x=>[x,m6G(10)]),m6G(12),
  `<span class="row">${c.g?m6B('계정 연동하기',m6D('clk',{q:'#svCard [data-act="sv-open"]'}),'m'):m6B(un.length?`알림 ${un.length}개`:'알림',m6D('ntl'))+m6B('설정',m6D('clk',{q:'.me-gear'}))}</span>`,c.g?m6G(24)+'<span class="row">'+m6B('로그인',m6D('clk',{q:'#svCard [data-act="ga-login"]'}))+m6B('설정',m6D('clk',{q:'#svCard [data-act="ga-set"]'}))+'</span>':''])+m6Cd(c,30,cy,cw);
 const c0=c.C.find(x=>x.u),fa=c.F.map(m6FavU).find(Boolean)||(!c.F.length&&FS.sug&&FS.sug[2]?c2Ph(FS.sug[2].name):''),d=m4Duo(c.pg),aw=m4AdWork(c.pg),au=aw?m4Back(aw)||hubPoster(aw):'';
 const im=[0,c0?c0.u:m3Bg('cast',c.pg),fa,0,au],
 q=[0,[c.vt,'표',c0?`가장 최근엔<br><b>${esc(chS(c0.ch||''))}</b>`:'첫 배역을<br>골라 볼까요?'],[c.F.length,c.F.some(x=>x.k==='w')?'개':'명',c.F.length?c.F.slice(0,2).map(x=>esc(f5Nm(x.label))).join('<br>'):'최애를 하나<br>정해 볼까요?'],c.hit!=null?[c.hit+'%',' 적중',c.B.length?`기다리는 촉 ${c.B.length}개`:'정산된 촉 기준']:[c.P.length,'명 영입',c.B.length?`기다리는 촉 ${c.B.length}개${c.P.length&&c.P.length<5?`<br>빈자리 ${5-c.P.length}개`:''}`:'누가 이길지<br>맞혀 볼까요?'],[c.ad.length,'개',c.ad.length?`${esc(adSlotName(c.ad[0].k,c.ad[0].key,c.ad[0].n))}<br>${esc(c.ad[0].s||'')}`:'최애에게 거는<br>하루 광고']];
 for(let i=1;i<5;i++){const l=e[i],w=e[i+1]-l;
  if(i===3)h+=d?[0,1].map(j=>m6P(l+3,w-3,j?Math.round(ph/2)+2:0,Math.round(ph/2)-2,'',c2Ph(d[j]),{fy:.48,fh:.5})).join(''):m6P(l+3,w-3,0,ph,'e');else h+=m6P(l+3,w-3,0,ph,im[i]?'':'e',im[i],{fy:.42,op:i===4?'50% 30%':''});
  h+=m6L(l,ph+22,24,[`<b class="n" ${m6S(25)}>${M6_N[i]}</b>`,m6G(6),`<b class="num" ${m6S(String(q[i][0]).length>2?(nar?58:66):nar?84:74)}>${esc(String(q[i][0]))}<small>${q[i][1]}</small></b>`,m6G(6),`<span class="nw" ${m6S(16)}>${q[i][2]}</span>`],i===1?'k':'')}return h},
/* 내 캐스팅 */
(c,a,z)=>{const {W,H,nar}=S6,w=z-a,cw=nar?Math.max(300,w*.38):Math.max(350,w*.34),x0=a+cw,r=z-x0,ph=Math.round(H*(nar?.42:.52)),NP=nar?2:3,T=S6.T&&+S6.T.votes?S6.T:null,V=T&&tasteType(T),n=Math.min(CARD_MIN,(VC.d&&+VC.d.votes_n)||c.vt),lf=CARD_MIN-n;
 const ty=V?V.type[0].replace(/ (?=\S+$)/,'<br>'):c.vt?'표를 읽는<br>중이에요':'첫 배역을<br>골라 볼까요?',ds=V?V.type[1].replace(/(.{9,}?)\s/,'$1<br>'):c.vt?'':'배역 세 개만 골라도<br>내 유형이 보여요';
 let h=m6L(a,34,30,[`<span class="k0">내 캐스팅 유형</span>`,`<h1 class="n" ${m6S(nar?50:56)}>${ty}</h1>`,m6G(12),`<span ${m6S(17)}>${ds}</span>`,m6G(nar?22:14),...(V?[[V.top1P,'전체 1위와 같은 선택'],[V.explore,'매번 다른 배우'],[V.subP,'조연 배역에 던진 표']].map(x=>`<span class="row nw" style="gap:14px"><b class="num" style="font-size:${nar?56:50}px;min-width:${nar?118:106}px">${x[0]}%</b><span class="k0 s1">${x[1]}</span></span>`):[])],'k');
 const by=H-(nar?300:262),CF=c.C.filter(x=>x.u);
 if(c.card)h+=m6Cd(c,Math.max(30,m6X(a,H-70)+34),by-30,nar?232:244);
 else{h+=m6L(a,by-34,30,[`<b ${m6S(18)}>${lf>0?`${lf}번 더 고르면 명함이 나와요`:'명함을 읽을 자료를 모으고 있어요'}</b>`],'k');const a1=m6A(a,by+140,26),bw=(cw-44-a1+a)/5.1;for(let i=0;i<CARD_MIN;i++){const y=by+Math.floor(i/5)*74;h+=i<n&&CF[i]?m6P(a1+26+(i%5)*bw,bw-6,y,66,'',CF[i].u,{fh:.5,fy:.5}):m6P(a1+26+(i%5)*bw,bw-6,y,66,i<n?'dn':'em')}}
 h+=m6L(a,H-94,34,[`<span class="row">${c.card?m6B('명함 공유하기',' data-act="dna-share"','k'):m6B('배역 고르러 가기',m6D('m6cast'),'k')}${V&&!nar?m6U('자세한 리포트',' data-act="mtrep"'):''}</span>`],'k');
 const pw=r/NP;for(let i=0;i<NP;i++){const x=c.C[i],l=x0+i*pw+(i?3:0),q=pw-(i?3:0);
  if(!x){h+=m6P(l,q,0,ph,'e')+m6L(x0+i*pw,ph*.42,nar?14:26,[`<b class="n" ${m6S(nar?20:25)}>다음은<br>누구?</b>`,m6G(14),i===Math.min(NP-1,c.C.length)?m6B('고르기',m6D('m6cast')):'']);continue}
  h+=m6P(l,q,0,ph,'kp',x.u,{at:m6D('m6act',{n:x.n}),al:`${f5Nm(x.n)}, ${chS(x.ch||'')}`,sh:66,fy:.36})+m6L(x0+i*pw,ph-(nar?70:76),16,[`<button type="button" class="m6-lk n m6-el" style="font-size:${nar?18:22}px;max-width:${(q-26).toFixed(0)}px"${m6D('m6tp',{t:x.tid})} aria-label="${esc(chS(x.ch||''))}, ${esc(x.t)} 보기">${esc(chS(x.ch||''))}</button>`,`<button type="button" class="m6-lk m6-el" style="font-size:14px;max-width:${(q-20).toFixed(0)}px"${m6D('m6act',{n:x.n})} aria-label="${esc(f5Nm(x.n))} 배우 페이지">${esc(f5Nm(x.n))}, ${esc(x.t)}</button>`])}
 const y=ph+26,NX=((T&&T.next)||[]).slice(0,3),fav=(T&&T.fav)||[],why=x=>x.favs?`${c.F.some(f=>String(x.favs).split(', ').includes(f.label))?'최애':'내가 고른'}<br>${esc(f5Nm(String(x.favs).split(', ')[0]))} 후보`:x.gn>0?'좋아하는<br>장르예요':x.samecat?'즐겨 고르는<br>종류예요':'새로운<br>작품이에요';
 const nw=nar?r:r*.57,m=nar?96:Math.min(118,(nw-90)/3.35),mh=m*1.5,gp=nar?(r-60-m*3)/2.6:22,FB=NX.length?NX:[...TOPICS].filter(t=>hubPoster(t)).sort((p,q)=>c2Heat(q)-c2Heat(p)).slice(0,3).map(t=>({tid:t.id,title:t.title,poster:hubPoster(t),hot:1}));
 h+=m6L(x0,y,24,[`<b class="n" ${m6S(23)}>${NX.length?'나에게 맞는 다음 작품':'요즘 많이 고르는 작품'}</b>`]);
 FB.forEach((x,i)=>{const px=m6X(x0,y+50+mh+50)+(nar?38:30)+i*(m+gp);h+=m6W(x.poster||m6Po(x.tid),x.title,px+(nar?0:6),y+50,m,mh,m6D('m6deck',{t:x.tid}))+m6C(px,y+62+mh,m+gp-14,x.title,x.hot?'':why(x))});
 const p=MEID?dirScore(MEID):0,D=dirTitle(p),q=QST&&QST.items||[],qd=q.filter(i=>qDone(QST,i.k)).length,qr=q.filter(i=>!qDone(QST,i.k)&&+i.cur>=+i.goal).length,hits=((MEID&&MEID.director&&MEID.director.seasons)||[]).reduce((s,x)=>s+(+x.hits||0),0);
 const R=c.g?[['내 도감',`배역 ${c.C.length}개`,'dex']]:[['감독 등급',D.t,'dir'],['이번 주 퀘스트',qr?`받을 보상 ${qr}개`:q.length?`${qd} / ${q.length}`:'',  'q'],['캐스팅 DNA',c.card?c.card.code:`${CARD_MIN}표부터`,'dna'],['적중 기록',hits?`${hits}번 맞힘`:'발표 전','hit'],...(nar?[]:[['내 도감',`배역 ${c.C.length}개`,'dex']])];
 const rl=nar?x0:x0+nw,ry=nar?y+mh+150:y,rs=Math.min(R.length>4?58:66,(H-ry-62)/Math.max(1,R.length)),rh=Math.min(54,rs-7),rw=nar?r-70:Math.min(r-nw-66,W-m6X(rl,ry+50)-70);
 h+=m6L(rl,ry,14,[`<b class="n" ${m6S(23)}>기록</b>`])+R.map((x,i)=>{const yy=ry+48+i*rs;return m6P(rl+10,rw+40,yy,rh,'g kp',0,{at:m6D('m6rec',{k:x[2]}),al:x[0]+', '+x[1]})+m6L(rl,yy+rh/2-12,34,[`<span class="nw m6-sp" style="width:${rw.toFixed(0)}px"><b>${x[0]}</b><span class="mu">${esc(x[1])}</span></span>`],'pe')}).join('');
 return h},
/* 내 최애 */
(c,a,z)=>{const {W,H,nar}=S6,w=z-a,F=c.F;
 if(!F.length){const L=(FS.sug||[]).filter(x=>c2Ph(x.name)).slice(0,3),cw=w*(nar?.36:.32),pw=(z-a-cw+(z>=W?0:0))/3;let h=m6L(a,H*.2,30,[`<h1 class="n" ${m6S(nar?44:54)}>첫 최애를<br>정해 볼까요?</h1>`,m6G(14),`<span ${m6S(17)}>새 배역과 생일,<br>기념일을 모아 드려요</span>`,m6G(28),m6B('배우 찾기',' data-act="m3favq" data-k="a"','m'),m6G(22),m6U('작품으로 고를게요',' data-act="m3favq" data-k="w"')]);
  L.forEach((x,i)=>{const l=a+cw+i*pw;h+=m6P(l+3,pw-3,0,H,'kp',c2Ph(x.name),{at:` data-act="m3fav" data-k="a" data-ref="${+(x.pid||x.id)}" data-l="${esc(x.name)}"`,al:`${f5Nm(x.name)}, 내 최애로`,sh:72,fy:.36})+m6L(l,H-96,20,[`<b class="n nw" ${m6S(nar?22:28)}>${esc(f5Nm(x.name))}</b>`,`<span class="s1">내 최애로 담기</span>`])});return h}
 const cur=F.find(x=>f5Id(x)===S6.fv)||F[0],i0=F.indexOf(cur),act=cur.k==='a',cw=w*(nar?.4:.39),x0=a+cw,r=z-x0,u=m6FavU(cur),nm=act?f5Nm(cur.label):cur.label,nf=Math.min(nar?54:66,(cw-20)/Math.max(3.6,[...nm].length*.62));
 if(!act&&!f5S(cur).d&&!f5S(cur).p&&!f5S(cur).err)f5Load(cur).then(()=>dtTry(dtPaint));
 const D0=m6Days(),dead=act&&D0.some(d=>+d.pid===+cur.ref&&d.kind==='memorial');
 const fh=nar?Math.round(Math.min(H*.68,cw*1.9)):H;let h=m6P(a+3,cw-3,0,fh,u?'kp':'e kp',u,{at:m6D('m6pg'),al:`${nm} ${act?'배우':'작품'} 페이지`,fy:nar?.44:.36,sh:nar?0:68,op:act?'':'50% 40%'})+m6L(a,H-(nar?170:168)-([...nm].length>7?nf:0),28,[`<h1 class="n" style="font-size:${nf.toFixed(1)}px;max-width:${(cw-30).toFixed(0)}px">${esc(nm)}</h1>`,m6G(14),`<span class="row">${m6B(act?'배우 페이지로':'작품 페이지로',m6D('m6pg'))}${m6U('소식 보기',m6D('m6fv'))}</span>`]);
 const tw=nar?58:72,th=nar?82:86,ty=26,mx=Math.max(1,Math.min(F.length,Math.floor((r-(nar?150:190))/(tw+6)))),s0=Math.max(0,Math.min(i0-mx+1,F.length-mx));
 F.slice(s0,s0+mx).forEach((x,i)=>{const on=x===cur,v=m6FavU(x);h+=m6P(x0+20+i*(tw+6),tw,ty,th,on?'on':'kp',v,{at:m6D('m6sel',{i:s0+i}),al:x.k==='a'?f5Nm(x.label):x.label,pr:on,fh:.5,fy:.46,in:v?'':`<span class="m6-tx">${esc(x.label.slice(0,6))}</span>`})+(on?m6P(x0+20+i*(tw+6),tw,ty+th+5,5,'cr0'):'')});
 h+=m6L(x0+20+mx*(tw+6),ty+20,18,[m6B('더하기',m6D('m6add'))]);
 const ch=nar?290:262,cy=H-ch,py=ty+th+34,room=cy-py-50-84,m=Math.min(nar?118:190,room/1.5,(r-90)/3.3),mh=m*1.5,gp=nar?16:Math.min(36,(r-70-3*m)/3);
 const R=act?m6Ro(cur.ref):((f5S(cur).d||{}).today||[]).map(x=>({ch:x.ch,o:x.o,op:x.op})),rc=act?+(((MEID&&MEID.manager&&MEID.manager.actors)||[]).find(x=>+x.pid===+cur.ref)||{}).races||(R||[]).length:0;
 if(!act)h+=m6L(x0,py,24,[`<b class="n" ${m6S(24)}>이 작품의 배역</b>`,m6G(14),...(R.length?R.slice(0,5).map(x=>`<span class="nw" ${m6S(19)}><b>${esc(chS(x.ch||''))}</b> ${x.o?`<button type="button" class="m6-lk mu"${m6D('m6act',{n:x.o,p:x.op||''})}>원작 ${esc(f5Nm(x.o))}</button>`:''}</span>`+m6G(8)):[`<span class="mu">${f5S(cur).d||f5S(cur).err?'지금 고를 배역이 없어요':'배역을 불러오는 중이에요'}</span>`]),m6G(12),m6Tp(cur.ref)?m6B('배역 고르러 가기',m6D('m6deck',{t:cur.ref})):'']);
 else if(R&&!R.length)h+=m6L(x0,py+6,24,[`<b class="n" ${m6S(24)}>${dead?'함께 기억하고 있어요':'지금은 후보인 배역이 없어요'}</b>`,m6G(8),`<span class="mu">${dead?'남긴 작품과 배역은 배우 페이지에 있어요':'어울리는 배역에 직접 후보로 올릴 수 있어요'}</span>`,m6G(18),m6B(dead?'작품 보러 가기':'어울리는 배역 찾기',m6D('m6pg'))]);
 else{h+=m6L(x0,py,24,[`<span class="row"><b class="n nw" ${m6S(nar?21:24)}>${esc(nm)} 님이 후보인 배역 <span class="num cr" style="font-size:27px">${rc||''}</span></b><!--all--></span>`]);const L=(R||[]).slice(0,3),go=x=>m6D('m6deck',{t:x.tid,r:x.rid,c:x.cid}),tt=x=>(m6Tp(x.tid)||{}).title||'';
  if(nar)L.forEach((x,i)=>{const rh=Math.min(230,(cy-py-62)/3),q=rh-16,pw=q/1.5,yy=py+48+i*rh,px=m6X(x0,yy+q)+28;h+=m6W(m6Po(x.tid),tt(x),px,yy,pw,q,go(x))+`<div class="m6-rr" style="left:${(px+pw+30).toFixed(1)}px;top:${(yy+4).toFixed(1)}px;width:${Math.max(120,r-pw-90).toFixed(0)}px"><b>${esc(chS(x.ch))}</b><small>${esc(tt(x))}</small>${m6U('캐스팅하기',go(x))}</div>`});
  else L.forEach((x,i)=>{const px=m6X(x0,py+48+mh+60)+28+i*(m+gp);h+=m6W(m6Po(x.tid),tt(x),px+4,py+50,m,mh,go(x))+m6C(px,py+62+mh,m+gp-4,chS(x.ch),esc(tt(x)))});
  if((R||[]).length>3)h=h.replace('<!--all-->',m6U('모두 보기',m6D('m6ro')))}
 h+=m6P(x0+3,z>=W?r+140:r-3,cy,ch,'g')+m6L(x0,cy+22,24,[`<b class="n" ${m6S(24)}>다가오는 날</b>`]);
 const mine=act?D0.filter(d=>+d.pid===+cur.ref):D0,sp=[];for(const k of ['birthday','memorial']){const d=mine.find(x=>x.kind===k);if(d&&act)sp.push(d)}const d1=mine.filter(d=>!sp.includes(d)&&!(dead&&d.kind!=='memorial'))[0];if(d1)sp.unshift(d1);if(!act)mine.filter(d=>d!==d1&&d.kind!=='memorial').slice(0,1).forEach(d=>sp.push(d));sp.sort((p,q)=>p.dd-q.dd);
 const lx=m6X(x0,cy+118)+30,rx=Math.min(W-40,m6X(z,cy+118))-(nar?120:135),ly=cy+(nar?126:112),td=new Date(Date.now()+9*36e5).toISOString().slice(0,10);
 if(sp.length)h+=`<div class="sk ln" style="left:${lx.toFixed(1)}px;top:${ly}px;width:${(rx-lx+(nar?90:110)).toFixed(1)}px"></div>`+[{n0:'오늘',date:td},...sp.slice(0,2)].map((x,i)=>{const px=lx+(rx-lx)*(i===0?0:sp.length>1&&i===1?(nar?.42:.44):.94);return `<div class="sk tk${i?'':' w'}" style="left:${px.toFixed(1)}px;top:${ly-13}px"></div><div class="nw m6-dy" style="left:${(px-5).toFixed(1)}px;top:${ly+26}px"><b style="font-size:${nar?15:17}px">${i?esc((act?'':f5Nm(x.name)+' ')+fdLab(x)):'오늘'}</b><small class="mu">${m6Md(x.date)}</small></div>`+(i&&x.kind!=='memorial'?`<b class="num cr" style="left:${(px-2).toFixed(1)}px;top:${ly-52}px;font-size:29px">${esc(fdDD(x))}</b>`:'')}).join('');
 else h+=m6L(x0,cy+84,24,[`<span class="mu">${c.g?'계정을 연동하면 최애의 생일과 기념일을 챙겨 드려요':S6.fd?'최애 배우를 더하면 생일과 기념일이 여기에 놓여요':'날짜를 불러오는 중이에요'}</span>`]);
 const al=(()=>{try{return localStorage.getItem('dc_fdnotice')!=='0'}catch(e){return true}})();if(sp.length)h+=m6L(x0,H-52,20,[`<span class="row"><button type="button" class="sw" role="switch" aria-checked="${al}" aria-label="기념일 알림"${m6D('m6al')}></button><b class="s1 nw">하루 전과 당일에 알려 드려요</b></span>`]);return h},
/* 촉과 리그 */
(c,a,z)=>{const {W,H,nar}=S6,w=z-a,hd=78,th=Math.round(H*(nar?.6:.58)),rh=(th-hd)/2,f=M4.lg,rk=f&&f.rank&&+f.teams>=LOWN;
 let h=m6L(a,20,30,[`<span class="row" style="gap:20px"><b class="n" ${m6S(28)}>우리 팀</b><span class="${rk?'cr':'mu'} k0">${c.P.length?`${rk?`${fmt(+f.teams)}팀 중 ${+f.rank}위, `:''}${fmt(+f.total||0)}점${rk?'':', 순위 집계 전'}`:'배우 다섯 명을 모아 4주 동안 함께 키워요'}</span></span>`]);
 h+=`<div style="right:${Math.max(26,W-m6X(z,20)+20).toFixed(1)}px;top:16px">${m6B('리그로 가기',' data-act="m4lg"')}</div>`;
 /* 반쪽 창은 얼굴이 잘리지 않게 셋과 둘, 두 줄 */
 for(let i=0;i<5;i++){const x=c.P[i],n2=nar?i<3?3:2:5,k=nar&&i>2?i-3:i,pw=w/n2,y0=nar&&i>2?hd+rh+3:hd,ph=nar?rh-(i>2?3:0):th-hd,l=a+k*pw+(k?3:0),q=pw-(k?3:0);h+=x?m6P(l,q,y0,ph,'kp',c2Ph(x.name),{at:m6D('m6act',{n:x.name,p:x.pid}),al:f5Nm(x.name),sh:72,fy:.4})+m6L(a+k*pw,y0+ph-48,16,[`<b class="n nw" style="font-size:${Math.min(nar?21:23,(pw-24)/Math.max(3,[...f5Nm(x.name)].length)*1.12).toFixed(1)}px">${esc(f5Nm(x.name))}</b>`]):m6P(l,q,y0,ph,'in')+m6L(a+k*pw,y0+ph*(nar?.3:.4),26,[`<b class="n" ${m6S(25)}>${i===c.P.length?(['','한 자리','두 자리','세 자리','네 자리'][5-c.P.length]||'다섯 자리 모두')+'<br>비었어요':'빈자리'}</b>`,i===c.P.length?m6G(16)+m6B('영입하기',' data-act="m4lg"'):''])}
 const x0=a+w*(nar?.54:.57),y=th+26,a2=m6A(a,H-80,24),n=c.B.length,B=c.B.slice(0,4),kn=nar?2:4,kw=(x0-a2-(nar?46:64))/kn,kr=nar?(H-y-90)/2:0,kh=nar?Math.min(kr-56,kw*1.1)+14:Math.min(H-y-142,kw*1.62),nb=c.B.map(x=>x.resolve_at).filter(Boolean).sort()[0];
 h+=n?m6L(a,y,28,[`<span class="nw"><b class="n" ${m6S(24)}>결과를 기다리는 촉 <span class="num cr" style="font-size:28px">${n}</span></b></span>`,`<span class="mu s1 nw">${c.hit!=null&&!nar?`지금까지 ${c.hit}% 맞혔어요. `:''}${nb?`첫 결과는 ${m6Dt(nb)}에 나와요`:''}</span>`])
 :m6L(a,y,28,[`<b class="n" ${m6S(nar?26:32)}>누가 이길지<br>맞혀 볼까요?</b>`,m6G(8),`<span class="mu">${c.hit!=null?`지금까지 ${c.hit}% 맞혔어요`:'포인트가 없어도 하루 세 번은 무료예요'}</span>`,m6G(18),m6B('촉 걸러 가기',m6D('m6ck',{v:'list'}))]);
 B.forEach((x,i)=>{const b=m6Bet(x),kx=a2+24+(i%kn)*kw,ky=y+72+(nar&&i>1?kr:0);h+=m6P(kx,kw-7,ky,kh-14,b.u?'kp':'e kp',b.u,{at:m6D('m6ck',{v:'mine'}),al:`${x.q||''} 내 선택 ${b.n}`,fh:.42,fy:.45,op:b.w?'50% 25%':'',in:b.u?'':`<span class="m6-tx">${esc(b.n)}</span>`})+m6L(kx,ky+kh-6,2,[`<b class="m6-el" style="font-size:${nar?14:16}px;max-width:${(kw-4).toFixed(0)}px">${esc(b.n)}</b>`,b.o?`<small class="mu m6-el" style="font-size:${nar?13:14}px;max-width:${(kw-4).toFixed(0)}px">${esc(f5Nm(b.o))} 대신</small>`:''])});
 h+=m6P(x0+3,z>=W?z-x0+140:z-x0-3,th+3,H-th-3,'g');const rw=(z-x0)-(nar?76:110),L=MYLG||[],lr=l=>{const M=l.members||[],i=M.findIndex(m=>m.me);return M.length>1&&i>=0&&M[i].season&&M[i].season.hits!=null?`${i+1}위 / ${M.length}명`:`${M.length}명`};
 h+=m6L(x0,y,28,L.length?[`<b class="n" ${m6S(24)}>친구 리그</b>`,m6G(4),...L.slice(0,3).map((l,i)=>`<button type="button" class="li" style="width:${rw.toFixed(0)}px"${m6D('m6lg',{i})}><b class="m6-el">${esc(l.name)}</b><span class="cr k0 nw">${lr(l)}</span></button>`),m6G(16),`<span class="row">${m6B(L.length>3?`${L.length}개 모두 보기`:'새로 만들기, 코드 넣기',m6D('m6lg',{i:'all'}))}</span>`]
 :[`<b class="n" ${m6S(24)}>친구 리그</b>`,`<span class="mu s1">친구끼리 시즌 적중 순위만 겨뤄요</span>`,m6G(14),`<span class="fd"><span class="in0" style="width:${(rw-100).toFixed(0)}px"><input id="m6Ln" maxlength="20" autocomplete="off" placeholder="새 리그 이름" aria-label="새 리그 이름"></span>${m6B('만들기',m6D('m6ln'))}</span>`,m6G(14),`<span class="fd"><span class="in0" style="width:${(rw-114).toFixed(0)}px"><input id="m6Lc" maxlength="8" autocomplete="off" placeholder="받은 코드" aria-label="친구에게 받은 리그 코드"></span>${m6B('들어가기',m6D('m6lj'))}</span>`,m6G(14),`<span class="mu s1">리그 하나에 30명까지</span>`]);
 return h},
/* 내 광고판 */
(c,a,z)=>{const {W,H,nar}=S6,w=z-a,x0=a+w*(nar?.54:.6),cw=x0-a,bh=Math.round(Math.min(H*(nar?.42:.46),(cw-40)*(nar?1.05:.62))),by=40,m=!c.g&&AD.me&&AD.me.on?AD.me:null,pt=m?+m.points||0:0,fa=c.F.find(x=>x.k==='a'),aw=m4AdWork(c.pg),fw=c.F.find(x=>x.k==='w'&&m6Tp(x.ref)),tw=fw?m6Tp(fw.ref):aw;
 const PL=[['actor',fa?`${f5Nm(fa.label)} 배우 페이지`:'최애 배우 페이지'],['topic',tw?`《${tw.title}》 작품 페이지`:'작품 페이지'],['result','캐스팅 결과 화면']],pl=PL[S6.pl],r=c.g?null:m4MyAd(c.pg),bl=m6A(a,by+bh+20,34)+34,bw=x0-bl-34,cr=r&&r.c?adCrShow(r.c):null;
 const im=cr?cr.img&&cr.img_kind==='poster'?cr.img:cr.img&&cr.img_kind==='fanart'?SB_URL+'/storage/v1/object/public/fanart/'+String(cr.img).split('/').map(encodeURIComponent).join('/'):'':aw?m4Back(aw)||hubPoster(aw):'';
 let h=`<div class="night" style="left:${m6X(a,H*.6).toFixed(1)}px;top:0;width:${(cw+60).toFixed(1)}px;height:${(H*.7).toFixed(1)}px"></div>`+m6P(bl-10,bw+20,by-18,bh+36,'bd')+`<div class="bulb" style="left:${(m6X(bl,by)+4).toFixed(1)}px;top:${by-16}px;width:${(bw-8).toFixed(1)}px"></div><div class="bulb" style="left:${(m6X(bl,by+bh)+4).toFixed(1)}px;top:${by+bh+3}px;width:${(bw-8).toFixed(1)}px"></div>`;
 h+=cr?m6P(bl,bw,by,bh,'my','',{at:` data-act="adc-see" data-id="${esc(r.id)}"`,al:'내 광고, 실제 자리에서 보기',in:`<span class="m6-cr" style="background:${AD_BG[cr.bg||0]}">${im?`<i class="nc-keep" style="background-image:url('${esc(im).replace(/'/g,'%27')}')"></i>`:''}<b>${esc(cr.txt||'내 팬 광고')}</b></span>`}):m6P(bl,bw,by,bh,im?'':'e',im,{op:'50% 30%'});
 const y1=by+bh+34,hdT=cr?[esc(adSlotName(r.k,r.key,r.n)),esc(r.note||r.s)]:[esc(pl[1]),`하루 동안, ${AD_SLOT[pl[0]][1]}P부터`],tf=Math.min(nar?24:30,(cw-60)/Math.max(8,[...hdT[0].replace(/&\w+;/g,'.')].length)*1.12);
 h+=m6L(a,y1,34,[`<span class="mu s1 nw">팬 광고판, 광고 아님, 진심임</span>`,`<b class="n nw" ${m6S(tf.toFixed(1))}>${hdT[0]}</b>`,`<span class="nw" ${m6S(17)}>${hdT[1]}</span>`]);
 const sl=Math.max(0,H-y1-(nar?390:360)),ky=y1+(nar?128:122)+sl*.4,a3=m6A(a,ky+104,30),kw=(x0-a3-50)/3;PL.forEach((x,i)=>{const kh=nar?104:92,on=i===S6.pl;h+=m6P(a3+30+i*kw,kw-10,ky,kh,on?'in':'g kp',0,{at:m6D('m6pl',{i}),al:`${AD_SLOT[x[0]][0]}, ${AD_SLOT[x[0]][1]}P부터`,pr:on})+m6L(a3+30+i*kw,ky+16,nar?14:20,[`<b class="nw"${on?' aria-current="true"':''} style="font-size:${nar?15:17}px">${AD_SLOT[x[0]][0]}</b>`,`<b class="num" ${m6S(30)}>${AD_SLOT[x[0]][1]}P</b>`],'pe')});
 const dy=m6Days().filter(m4AdDay),d=dy.find(x=>x.kind==='birthday'&&+x.dd<=60)||dy[0],ny=ky+(nar?136:116)+sl*.3;
 h+=m6L(a,ny,34,d?[`<span class="mu s1">다음에 걸기 좋은 날</span>`,`<span class="row"><b class="nw" ${m6S(nar?17:18)}>${m6Md(d.date)}, ${esc(f5Nm(d.name))} 님 ${esc(fdLab(d).replace(/^팬/,'팬이'))}</b>${+d.dd<=30?m6U('이날 걸기',' '+m4Bid(d)):''}</span>`,nar?`<span class="mu s1">하루 전 밤 9시까지 걸면 돼요</span>`:'']:[`<span class="mu s1">하루 전 밤 9시까지 걸면 돼요</span>`]);
 h+=m6P(x0+3,z-x0+200,0,H,'g');const rwa=y=>W-30-m6X(x0,y)-28,can=Object.values(AD_SLOT).filter(s=>pt>=s[1]).length,go=m6D('m6ad'),need=Math.ceil((AD_SLOT.actor[1]-pt)/5);
 h+=m6L(x0,28,30,[`<span class="k0 mu">내 포인트</span>`,`<b class="num cr" ${m6S(String(pt).length>4?72:nar?104:112)}>${adN(pt)}<small style="font-size:44px">P</small></b>`,m6G(4),`<span ${m6S(18)}>${can===3?'세 자리 모두 걸 수 있어요':can?`지금 걸 수 있는 자리 ${can}곳`:`배역을 ${need}번 더 고르면<br>첫 광고를 걸 수 있어요`}</span>`,m6G(18),`<span class="row" style="gap:26px">${can?m6B('새 광고 걸기',go,'m'):m6B('배역 고르러 가기',m6D('m6cast'),'m')}${!can&&!nar?m6U('자리 구경하기',go):''}</span>`]);
 const ly=nar?390:352,A=c.ad.length?c.ad:[];h+=m6L(x0,ly,28,[`<span class="row"><b class="n" ${m6S(23)}>${A.length?'내 광고':'이렇게 걸려요'}</b>${A.length||!c.g&&adRows().length?m6U('모두 보기',' data-act="ad-open"'):''}</span>`]);
 (A.length?A.slice(0,3).map(x=>[adSlotName(x.k,x.key,x.n),x.s,x.id,x.live]):[['밤 9시까지','포인트를 걸어요'],['다음 날','하루 종일 걸려요'],['떨어지면','전부 돌려받아요']]).forEach((x,i)=>{const yy=ly+42+i*(nar?56:50);h+=m6L(x0,yy,28,[`<${x[2]?`button type="button" data-act="adc-see" data-id="${esc(x[2])}"`:'span'} class="li nw" style="width:${rwa(yy).toFixed(0)}px;font-size:${nar?15:16}px"><b class="m6-el">${esc(x[0])}</b><span class="${x[3]?'cr k0':'mu'}">${esc(x[1])}</span></${x[2]?'button':'span'}>`])});
 const gy=H-(nar?172:148),gw=(rwa(gy)+6)/4,TR=[['신인',0],['단골',300],['큰손',1500],['전설',5000]],bn=m?+m.burned||0:0,ti=m&&m.tier?TR.findIndex(x=>x[0]===m.tier):-1;
 h+=m6L(x0,gy-14,28,[`<span class="row"><b class="n" ${m6S(23)}>서포터 등급</b>${m?m6U('혜택',' data-act="adc-tier"'):''}</span>`]);TR.forEach((x,i)=>{const on=i<=ti;h+=`<div class="sk gd0${on?' on':''}" style="left:${(m6X(x0,gy+44)+28+i*gw).toFixed(1)}px;top:${gy+38}px;width:${(gw-6).toFixed(1)}px"></div><div class="nw m6-dy" style="left:${(m6X(x0,gy+80)+28+i*gw).toFixed(1)}px;top:${gy+60}px"><b class="${on?'gd':'mu'}" style="font-size:16px">${x[0]}</b><small class="mu">${x[1]?adN(x[1])+'P':'첫 광고부터'}</small></div>`});
 return h}];

/* ---------- 그리기 ---------- */
/* 짧은 이름(n, g, nw, row 등)은 앱의 다른 모양과 겹쳐서(예: .nw는 소식 카드) 그릴 때 모두 앞에 m6_를 붙임. CSS는 .m6_n처럼 적음 */
const m6Cls=h=>h.replace(/class="([^"]*)"/g,(m,c)=>`class="${c.split(' ').filter(Boolean).map(x=>/^(m6-|nc-)/.test(x)?x:'m6_'+x).join(' ')}"`);
function m6Lay(R){const P=R.querySelector('#m6p'),C=R.querySelector('#m6c');if(!P||!C||!m3Pg())return;m6Load();
 const hh=s8Hh(),nar=DT.W/hh<1.42,u=nar?Math.max(.88,Math.min(DT.W/1098,hh/860,1.25)):Math.max(.72,Math.min(DT.W/1300,hh/836,1.5));
 S6.u=u;S6.W=Math.round(DT.W/u);S6.H=Math.round(hh/u);S6.nar=nar;const {W,H}=S6,sz=W+'x'+H,i=m6I(),was=S6.k,el0=R._m6!==1,mv=!el0&&was!==''&&was!==i&&S6.sz===sz;R._m6=1;S6.k=i;S6.sz=sz;
 for(const x of [P,C])if(x._z!==sz+u){x._z=sz+u;x.style.cssText=`width:${W}px;height:${H}px;transform:scale(${u});--fs:${Math.max(15,12.5/u/(DT.k>1?1:1)).toFixed(1)}px`}
 const e=m6E(i),ht=H*S8_T,ps=[i,sz].join();R.classList.toggle('now',!mv);
 if(!P.children.length)P.innerHTML=M6_K.map((k,j)=>`<button type="button" class="m6-p ${['m6_z','m6_o','m6_g','m6_g','m6_g'][j]}"${m6D('m6go',{k})}></button>`).join('');
 if(S6.ps!==ps||el0){S6.ps=ps;[...P.children].forEach((p,j)=>{const l=e[j],w=e[j+1]-l+ht;p.style.cssText=`--s:${ht.toFixed(1)}px;left:${l.toFixed(1)}px;width:${w.toFixed(1)}px;height:${H}px`;p.classList.toggle('m6_cur',j===i);p.classList.toggle('m6_dk',j===i&&i>1);p.setAttribute('aria-label',j?M6_N[j]:'나 첫 화면으로');p.tabIndex=j===i?-1:0;p.setAttribute('aria-current',j===i)})}
 let h='';const c=m6Ctx();try{if(i){const a=e[i],z=i===4?W:e[i+1];if(i===1){const w=z-a,cw=nar?Math.max(300,w*.38):Math.max(350,w*.34);h+=m6P(a+cw,z-a-cw+(z>=W?ht:0),0,H,'dk')}h+=M6V[i](c,a,z);
   const N=[0,c.vt,c.F.length,c.hit!=null?c.hit+'%':c.P.length,c.ad.length];
   for(let j=0;j<5;j++)if(j!==i){h+=m6L(j?e[j]:-ht,30,j?12:22,j?[`<b class="n" ${m6S(nar?16:18)}>${M6_TW[j]}</b>`]:[`<b class="n" ${m6S(20)}>&lt; 나</b>`],'pe'+(j===1?' k':''));if(j)h+=m6L(e[j],H-66,j===4?26:nar?10:14,[`<b class="num" style="font-size:${String(N[j]).length>2?21:30}px">${N[j]}</b>`],'pe'+(j===1?' k':''))}}
  else h=M6V[0](c)}catch(x){console.warn('me6',x);h=''}
 h=m6Cls(h);if(C._h===h)return;C._h=h;const f=document.activeElement,fi=f&&C.contains(f)?f.id||'':'',fa=f&&C.contains(f)&&!fi&&f.dataset.s8a?`[data-s8a="${f.dataset.s8a}"]${['i','k','q','t'].filter(k=>f.dataset[k]!=null).map(k=>`[data-${k}="${CSS.escape(f.dataset[k])}"]`).join('')}`:'',I=[...C.querySelectorAll('input[id]')].map(x=>[x.id,x.value,x.selectionStart,x.selectionEnd]);
 C.innerHTML=h;C.classList.remove('in');if(mv){void C.offsetWidth;C.classList.add('in')}m6Slant(C);
 for(const [id,v,s,t] of I){const x=document.getElementById(id);if(x){x.value=v;if(id===fi){x.focus({preventScroll:true});try{x.setSelectionRange(s,t)}catch(e){}}}}if(fa){const x=C.querySelector(fa);if(x)x.focus({preventScroll:true})}
 if(!S6.q&&document.fonts&&document.fonts.status!=='loaded'){S6.q=1;document.fonts.ready.then(()=>{S6.q=0;m6Slant(C)})}}

/* ---------- 누르기 ---------- */
Object.assign(S8A,{
 m6go:b=>{const k=b.dataset.k;if(k!==M3.k){try{track('me6_go',{m:{k,from:M3.k}})}catch(e){}m3Go(k)}},
 m6cast:()=>dtCast(),m6act:b=>rtOpenHash('a/'+b.dataset.n+(b.dataset.p?'~'+b.dataset.p:'')),
 m6tp:b=>rtOpenHash(b.dataset.t),
 m6deck:b=>{const d=b.dataset;return goDeck(d.t,+d.r||null,+d.c||null,'me6')},
 m6sel:b=>{const x=f5List()[+b.dataset.i];if(x)S6.fv=f5Id(x)},m6add:()=>{F5.back=null;f5Find(null)},
 m6pg:()=>{const L=f5List(),x=L.find(y=>f5Id(y)===S6.fv)||L[0];if(!x)return;if(x.k==='a')rtOpenHash('a/'+x.label+'~'+x.ref);else if(/^(tv|movie):/.test(x.ref)){const [m,i]=x.ref.split(':');openWork(m,+i)}else rtOpenHash(x.ref)},
 m6fv:()=>{const L=f5List(),x=L.find(y=>f5Id(y)===S6.fv)||L[0];dtFav(true);if(x)dtFavGo(x)},
 m6ro:()=>{const L=f5List(),x=L.find(y=>f5Id(y)===S6.fv)||L[0],R=x&&m6Ro(x.ref);if(R)dSheet(`${f5Nm(x.label)} 님이 후보인 배역`,`<div class="m6-sr">${R.map(r=>`<button type="button" class="m6-si" data-act="anc-deck" data-t="${esc(r.tid)}" data-r="${+r.rid}" data-c="${+r.cid}"><b>${esc(chS(r.ch))}</b><small>${esc((m6Tp(r.tid)||{}).title||'')}</small></button>`).join('')}</div>`)},
 m6al:()=>{let on;try{on=localStorage.getItem('dc_fdnotice')==='0';localStorage.setItem('dc_fdnotice',on?'1':'0')}catch(e){}try{track('fd_notice',{m:{on}})}catch(e){}toast(on?'기념일 알림을 켰어요':'기념일 알림을 껐어요')},
 m6ck:b=>{try{CK.v=b.dataset.v;if(CK.v==='list')CK.auto=false}catch(e){}hashGo('#pm')},
 m6pl:b=>{S6.pl=+b.dataset.i},
 m6ad:()=>{if(!USER||!PROF){m4Guest();return}const k=['actor','topic','result'][S6.pl],L=f5List(),a=L.find(x=>x.k==='a'),w=L.find(x=>x.k==='w'&&m6Tp(x.ref)),t=w?m6Tp(w.ref):m4AdWork(m3Pg());return adOpen('bid',k==='actor'&&a?{kind:k,key:String(a.ref),label:a.label}:k==='topic'&&t?{kind:k,key:t.id,label:t.title}:{kind:k,key:''})},
 m6rec:b=>{const k=b.dataset.k;if(k==='dex'){rtOpenHash('mydex');return}if(k==='dir')dSheet('감독 등급',MEID?'<div class="m6-in">'+dirHead(MEID).replace(' id="dirHead"','')+'</div>':'<p class="me-e">불러오는 중이에요</p>');else if(k==='q')dSheet('이번 주 퀘스트','<div id="m6Q" class="m6-in"></div>'),m6Q();
  else if(k==='dna'){const c=vcCard(VC.d);dSheet('캐스팅 DNA',c?dnaCardHTML(c,{ctx:'me',tier:typeof cvGuestAcct==='function'&&cvGuestAcct()?'guest':'full'}):vcGate((VC.d&&+VC.d.votes_n)||0))}
  else{const L=(MEID&&MEID.director&&MEID.director.seasons)||[];dSheet('적중 기록',`<div class="m6-sr">${L.filter(s=>+s.picked||s===L[0]).map((s,i)=>`<p class="m6-si"><b>${i?'지난 시즌':'이번 시즌'}</b><small>${esc(s3Hit(s))}</small></p>`).join('')}<p class="me-e">시즌 배역이 실제로 캐스팅되면 맞힌 기록이 남아요</p></div>`)}},
 m6lg:b=>{const i=b.dataset.i,L=MYLG||[];dSheet('친구 리그','<div id="m6G" class="m6-in"></div>');S6.lg=i;m6G2()},
 m6ln:async()=>{const x=document.getElementById('m6Ln'),n=(x&&x.value||'').trim();if(n.length<2){toast('리그 이름을 2자 이상 적어 주세요');if(x)x.focus();return}if(needLogin())return;try{const r=await rpc('league_create',{nm:n});x.value='';toast(`${r.name} 리그를 만들었어요`);track('league_create',{});await s3Lg();s3Paint();S6.lg='all';dSheet('친구 리그','<div id="m6G" class="m6-in"></div>');m6G2()}catch(e){toast(errMsg(e))}},
 m6lj:async()=>{const x=document.getElementById('m6Lc'),c=(x&&x.value||'').trim().toUpperCase();if(!c){toast('리그 코드를 적어 주세요');if(x)x.focus();return}if(needLogin())return;try{const r=await rpc('league_join',{c});x.value='';toast(r.already?`이미 ${r.name} 리그에 있어요`:`${r.name} 리그에 들어왔어요`);track('league_join',{});await s3Lg();s3Paint()}catch(e){toast(errMsg(e))}}});
/* 시트 속 퀘스트와 친구 리그: 숨은 나 탭의 같은 칸과 아이디가 겹치지 않게 따로 그림 */
function m6Q(){const e=document.getElementById('m6Q');if(!e)return;const h=QST?qHTML(QST).replace(' id="qBox"',''):'<p class="me-e">불러오는 중이에요</p>';if(e._h!==h){e.innerHTML=h;e._h=h}}
function m6G2(){const e=document.getElementById('m6G');if(!e)return;const L=MYLG||[],one=S6.lg!=='all'&&L[+S6.lg],h=s3LgHTML(one?[one]:L).replace(' id="s3Lg"','').replace('id="s3LgName"','id="m6Sn"').replace('id="s3LgCode"','id="m6Sc"').replace('data-act="s3lgnew"','data-m6s="n"').replace('data-act="s3lgjoin"','data-m6s="j"');if(e._h!==h){e.innerHTML=h;e._h=h}}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-m6s]');if(!b)return;e.preventDefault();if(needLogin())return;const n=b.dataset.m6s==='n',v=((document.getElementById(n?'m6Sn':'m6Sc')||{}).value||'').trim();if(v.length<(n?2:1)){toast(n?'리그 이름을 2자 이상 적어 주세요':'리그 코드를 적어 주세요');return}
 try{const r=await rpc(n?'league_create':'league_join',n?{nm:v}:{c:v.toUpperCase()});toast(n?`${r.name} 리그를 만들었어요`:`${r.name} 리그에 들어왔어요`);track(n?'league_create':'league_join',{});await s3Lg();S6.lg='all';m6G2();s3Paint()}catch(x){toast(errMsg(x))}});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const a={m6Ln:'m6ln',m6Lc:'m6lj'}[e.target.id];if(a){e.preventDefault();Promise.resolve(S8A[a]()).then(()=>dtTry(dtPaint))}});

if(m6On()){
 {const f=s8MeOn;s8MeOn=function(){const p=m3Pg();return ME3_ON&&!!p&&m3Own(p)&&M6_K.includes(M3.k)&&document.documentElement.classList.contains('me3on')}}
 S8V.me={key:()=>'me',h:()=>'<div class="s8 me6"><div id="m6p"></div><div id="m6c"></div></div>',lay:m6Lay};
 setInterval(()=>{if(document.hidden)return;m6Q();m6G2()},900)}
