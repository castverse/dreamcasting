/* @load 20261222-2320 작품 페이지(12/22 David A안, 시안 26). live_wkpage.css와 함께
   작품을 누르면 작은 창 대신 한 페이지로: 단체 포스터, 별점, 출연진, 함께 나온 다른 작품, 주 버튼. 스크롤은 '모두 보기' 칸에서만.
   껍데기(#wkModal, #wkBox, 주소 #w/tv:1)와 내용(wdetail, 별점, 좋아요, 볼 수 있는 곳, 뒷이야기)은 그대로 쓰고, 네 칸을 그리던 rtWkPaint만 바꿈.
   되돌리기 WP_ON=false(예전 작은 창과 네 칸). 규칙은 docs/rules/2026-12-22-work-page.md */
const WP_ON=true;
/* st: 작품에서 작품으로 넘어온 길, nav: 처음 온 화면 주소, real: 다른 화면에 다녀와 바닥 화면이 nav가 아님, ret: 떠난 작품 → 돌아올 때 되살릴 길 */
const WP={st:[],nav:null,real:false,panel:null,want:null,pend:null,back:false,pre:'',ret:{},wq:{}};
const wpOn=()=>{const m=document.getElementById('wkModal');return !!m&&m.classList.contains('on')};
const WP_IC={share:'<path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>'};
const wpSvg=k=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WP_IC[k]}</svg>`;
const wpBg=u=>u?` style="background-image:url('${esc(String(u).replace(/'/g,'%27'))}')"`:'';
function wpFrom(){const p=WP.st[WP.st.length-1];if(p)return rtCut(p.t,12);if(WP.nav==null)return '작품 도감';const h=decodeURIComponent(String(WP.nav).replace(/^#/,''));return h==='explore'?'작품 도감':h==='actors'?(typeof adxOn!=='undefined'&&adxOn?'배우 지도':'배우 도감'):h==='types'?'배역 도감':rtCut(ui2Name(h).replace(/~\d+$/,''),12)}
const wpBackHTML=()=>`<button type="button" class="wkp-back" data-act="wkp-back">‹ ${esc(wpFrom())}</button>`;
function wpClass(){const on=wpOn(),was=document.documentElement.classList.contains('wkp-on');document.documentElement.classList.toggle('wkp-on',on);document.body.classList.toggle('wkp-on',on);const m=document.getElementById('wkModal');if(m)m.classList.add('wkp');if(on!==was)try{renderTabbar()}catch(e){}}
/* 이름 뒤 연도와 장르 한 줄 */
function wpMeta(d){const k=d.media==='movie'?'영화':'드라마',g=(d.genres||[]).filter(x=>x!==k&&!/[A-Za-z&]/.test(x)).slice(0,2);const y=d._sn&&d._sn.y||d.year;return [`${y?y+'년 ':''}${k}`,...g,d.votes>=20?`TMDB ${d.rating}`:''].filter(Boolean).join(', ')}
const wpAni=d=>(d.genres||[]).some(g=>/애니메이션|Animation/i.test(g));
const wpCast=d=>wpAni(d)?[]:(d.cast||[]);
/* 12/28 David: 좁은 카드라 한자나 가나 이름은 한글 읽기만("三吉彩花 (미요시 아야카)"가 "三吉彩花 …"로 잘렸음). 읽기를 모르면 그대로 */
function wpNm(n){const m=nmTag(n)?null:/^[\u3005\u3040-\u30ff\u4e00-\u9fff].*\(([가-힣 ]+)\)$/.exec(dispName(n));if(m)return m[1].trim();/* 읽기가 없는 이름은 orig {ko}가 배우 사전, TMDB, 위키데이터에서 찾아 줌 */const s=dnS(n);if(/^[\u3005\u3040-\u30ff\u4e00-\u9fff]/.test(s)&&!/[가-힣]/.test(s)&&s===n){if(KOR[n])return KOR[n];if(!(n in KOR))koQueue(n)}return s}
function wpPerson(d,c){const u=c.photo?(typeof ckSz==='function'?ckSz(c.photo,'h632'):c.photo):'',ch=chS(wkChName(d,c)||''),n=wpNm(c.name);
 return `<a class="wkp-p" href="#a/${encodeURIComponent(c.name)}${c.pid?'~'+(+c.pid):''}" data-act="wk-go"><span class="ph"${wpBg(u)}>${u?'':`<i aria-hidden="true">${esc(n[0]||'')}</i>`}</span><span class="wkp-cap"><b>${esc(n)}</b>${ch?`<small>${esc(ch)} 역</small>`:''}</span></a>`}
function wpWork(x){const[m,id]=String(x.k).split(':'),n=(x.n||[]).map(wpNm);return `<button type="button" class="wkp-w" data-act="wk-open" data-m="${esc(m)}" data-id="${+id}" aria-label="${esc(x.t)}, ${esc(n.join(', '))}"><span class="wkp-po nc-keep"${wpBg(arcPo(x.p))}></span><b>${esc(x.t)}</b><small>${esc(n.slice(0,2).join(', '))}${n.length>2?` 외 ${n.length-2}명`:''}</small></button>`}
/* 함께 나온 다른 작품: 이 작품 출연진 두 명 이상이 함께 나온 다른 작품(work_reunion). 서버에 없거나 비면 칸을 내지 않음 */
function wpReq(k){const c=WP.re=WP.re||{};if(!c[k])c[k]={v:null,p:rpc('work_reunion',{p_key:k,p_lim:12}).then(r=>Array.isArray(r)?r:[]).catch(()=>null).then(r=>{const x=c[k];if(!x)return;x.bad=!r;x.v=r||[];if(WK&&WK.media+':'+(+WK.id)===k)wpPaint()})};return c[k].v}
function wpRe(d){return wpAni(d)?[]:wpReq(d.media+':'+(+d.id))}
function wpOpenTopics(d){return (d.topics||[]).filter(t=>typeof hubOpen!=='function'||hubOpen(rtTopicOf(t.id)||t))}
function wpBtns(d){const k=d.media+':'+(+d.id),tps=wpOpenTopics(d),any=tps[0]||rtTop0(d),w=d._want;
 const a=tps.length?'<button type="button" class="ds-btn" data-act="rtw-cast">캐스팅하기</button>':w&&w.on?`<button type="button" class="ds-btn on" data-act="wkp-want" data-id="${esc(k)}" aria-pressed="true">제안했어요. 판이 열리면 여기서 캐스팅해요</button>`:`<button type="button" class="ds-btn" data-act="wkp-want" data-id="${esc(k)}">이 작품 판 제안하기</button>`;
 return `<div class="wkp-bt${any?' two':''}">${a}${any?`<button type="button" class="ds-btn sec" data-act="rtw-talk" data-t="${esc(any.id)}">소식과 이야기</button>`:''}</div>`}
/* 아직 공개 전인 작품의 공개일(arc_soon_get). 해외에서 작년에 먼저 공개되고 한국은 올해인 영화가 있어 작년 작품부터 물어봄 */
function wpSoon(d){if(d.year&&+d.year<NOW_Y-1)return;const k=d.media+':'+(+d.id),c=WP.sn=WP.sn||{};if(k in c){d._sn=c[k];return}if(d._snQ)return;d._snQ=1;rpc('arc_soon_get',{p_key:k}).then(r=>{c[k]=r&&r.soon?r:null;if(WK&&WK.media+':'+(+WK.id)===k)wpPaint()}).catch(()=>{})}
function wpRate(d){const ws=WSC[d.media+':'+d.id]||{},soon=d._sn||d.year&&+d.year>NOW_Y;
 return `<div class="wkp-rt"><div class="wkp-st">${soon?`<span class="wkp-rl">${d._sn?esc(d._sn.line):'아직 공개 전이에요'}</span>`:`<span class="wkp-rl">내 별점${+ws.n>=RT_MIN?`<small>모두 ★${rsStar(ws.avg).toFixed(1)}</small>`:''}</span>${rsInput('work',ws.my,`${d.title} 작품 평점`)}`}</div>${loveBar({m:d.media,id:d.id,title:d.title,y:d.year,p:/^https:\/\/image\.tmdb\.org\/t\/p\//.test(d.poster||'')?d.poster:''},'work')}</div>`}
/* 배우 페이지에서 온 작품이면 그 배우의 연기 별점도 남길 수 있음(live_rate.js 카드 그대로) */
function wpActor(d){const f=PAGE&&PAGE.kind==='a'&&!WP.real?workFw(d).fw:null;return f&&document.querySelector('#wkBox .wk-rate .rs-in[data-rs="perf"]')?wpNm(PAGE.name||''):''}
function wpHero(d){const w=[...new Set((d.watch||[]).map(x=>x.name))].slice(0,2),a=wpActor(d);
 return `<div class="wkp-hero nc-keep"${wpBg(rtImg(d.poster||WP.pre||d.backdrop))}><i class="wkp-fade" aria-hidden="true"></i>${wpBackHTML()}<button type="button" class="wkp-sh" data-act="wk-share" aria-label="이 작품 공유">${wpSvg('share')}</button>
 <div class="wkp-tt" data-act="wkp-pn" data-k="about"><h1>${esc(d.title)}</h1><p class="wkp-mt">${esc(wpMeta(d))}</p>${d.overview?`<button type="button" class="wkp-ov${w.length||a?' one':''}" data-act="wkp-pn" data-k="about" aria-label="소개 모두 보기">${esc(d.overview)}</button>`:''}${a?`<button type="button" class="wkp-ln" data-act="wkp-pn" data-k="rate">${esc(a)} 님의 연기에도 별점 남기기 ›</button>`:w.length?`<button type="button" class="wkp-ln" data-act="wkp-pn" data-k="about">${esc(w.join(', '))}에서 볼 수 있어요 ›</button>`:''}</div></div>`}
const wpH2=(t,k)=>`<div class="wkp-h"><h2>${t}</h2><button type="button" data-act="wkp-pn" data-k="${k}">모두 보기 ›</button></div>`;
function wpRootHTML(d){const C=wpCast(d),R=wpRe(d),n=C.length,two=R&&!R.length&&n>=6,show=C.slice(0,two?6:3);
 return `<div class="wkp-s wkp-root${n?'':' nocast'}${two?' two':''}${R&&!R.length?' nore':''}">${wpHero(d)}${wpRate(d)}${n?`${wpH2('출연진','cast')}<div class="wkp-g3" style="--n:${Math.min(3,n)}">${show.map(c=>wpPerson(d,c)).join('')}</div>`:''}${R&&!R.length?'':`${wpH2('이 배우들이 함께 나온 다른 작품','re')}<div class="wkp-g4">${R?R.slice(0,4).map(wpWork).join(''):'<span class="wkp-w"><span class="wkp-po nc-keep"></span><b>&nbsp;</b><small>&nbsp;</small></span>'.repeat(4)}</div>`}${wpBtns(d)}<p class="wkp-src">작품 정보와 사진: TMDB</p></div>`}
function wpTabs(d){const C=wpCast(d),R=wpRe(d)||[],T=[];if(C.length)T.push(['cast',`출연진 ${C.length}`]);T.push(['about','소개']);if(R.length)T.push(['re','함께 나온 작품']);if(wpActor(d))T.push(['rate','연기 별점']);return T}
function wpPanelHTML(d,k){return `<div class="wkp-s wkp-pn"><div class="wkp-top"><button type="button" class="wkp-isl" data-act="wkp-pn" data-k=""><i class="nc-keep"${wpBg(d.poster||'')}></i><span><b>${esc(d.title)}</b><small>‹ 첫 화면으로</small></span></button><nav class="ds-seg" aria-label="작품 칸">${wpTabs(d).map(([x,t])=>`<button type="button" data-act="wkp-pn" data-k="${x}"${x===k?' class="on" aria-current="true"':''}>${esc(t)}</button>`).join('')}</nav></div>
 ${k==='cast'?`<div class="wkp-g3 all">${wpCast(d).map(c=>wpPerson(d,c)).join('')}</div>`:k==='re'?`<p class="wkp-no">이 작품 배우가 두 명 이상 함께 나온 작품이에요</p><div class="wkp-g3 re">${(wpRe(d)||[]).map(wpWork).join('')}</div>`:k==='about'?`<p class="wkp-mt">${esc(wpMeta(d))}</p>${d.overview?`<p class="wkp-full">${esc(d.overview)}</p>`:'<p class="wkp-full">아직 한국어 소개가 없어요.</p>'}`:''}</div>`}
function wpPaint(){const box=document.getElementById('wkBox');if(!box||!wpOn())return;wpClass();const d=WK;
 if(!d||!box.querySelector('.wk-top')){/* 불러오는 중이거나 실패: 돌아가는 길은 늘 있음 */if(!box.querySelector('.wkp-back')){box.insertAdjacentHTML('afterbegin',`<div class="wkp-ld"><div class="wkp-hero nc-keep"${wpBg(rtImg(WP.pre))}><i class="wkp-fade" aria-hidden="true"></i>${wpBackHTML()}</div></div>`)}
  const x=box.querySelector(':scope>[data-act="wk-close"]');if(x&&!box.dataset.fail){box.dataset.fail='1';x.remove();const p=box.querySelector(':scope>p.dl');if(p&&!/[가-힣]/.test(p.textContent))p.textContent='이 작품 정보를 찾지 못했어요. 잠시 뒤 다시 열어 보거나 작품 도감에서 찾아 주세요.'}return}
 delete box.dataset.fail;
 [...box.children].forEach(el=>{if(!el.matches('.wkp-s,.wk-hero,.wk-top,p.dl'))el.dataset.rtw=rtWkSec(el)||'about'});
 wpSoon(d);if(d._sn)box.querySelectorAll('.wk-rate').forEach(e=>e.remove());if(WP.want){WP.panel=wpActor(d)?WP.want:null;WP.want=null}
 const k=d.media+':'+(+d.id);if(!wpOpenTopics(d).length&&!d._want){if(WP.wq[k])d._want=WP.wq[k];else if(!d._wantQ){d._wantQ=1;rpc('work_want_get',{wk:k}).then(w=>{d._want=w;if(WK===d)wpPaint()}).catch(()=>{})}}
 let pn=WP.panel;if(pn&&!wpTabs(d).some(t=>t[0]===pn))pn=WP.panel=null;box.dataset.wp=pn||'root';box.classList.remove('rtw-root','rtw-pn');
 const h=pn?wpPanelHTML(d,pn):wpRootHTML(d);let w=box.querySelector('.wkp-s');if(w&&w._h===h)return;
 const y=box.scrollTop;if(w)w.remove();box.insertAdjacentHTML('afterbegin',h);box.querySelector('.wkp-s')._h=h;box.scrollTop=pn&&WP.keep===k+pn?y:0;WP.keep=k+pn;try{paintLove()}catch(e){}}
/* 뒤로: 칸 → 작품 첫 화면 → 앞 작품 → 온 화면. 링크로 바로 들어왔으면 작품 도감 */
function wpBack(){if(WP.panel){WP.panel=null;wpPaint();return}const p=WP.st.pop();if(p){WP.back=true;openWork(p.m,p.id,p.i);return}
 if(!WP.real&&WP.nav!=null){wpClose0();wpClass();return}
 const to=WP.nav==null?'explore':String(WP.nav).replace(/^#/,'');WK_NAV=null;hideWork();const b=UI2.busy;UI2.busy=true;try{hashGo(decodeURIComponent(to))}finally{UI2.busy=b}setTimeout(ui2Paint,80)}
const wpClose0=closeWork;
if(WP_ON){
 closeWork=function(){if(wpOn())wpBack();else wpClose0()};
 rtWkPaint=wpPaint;
 const ow=openWork;openWork=function(m,id,i,o){const on=wpOn(),k=m+':'+(+id),cur=on&&WK?{m:WK.media,id:+WK.id,t:WK.title,i:WK.i}:null,pd=WP.pend&&WP.pend.k===k?WP.pend:null;WP.pend=null;WP.panel=null;WP.k=k;if(WP.re&&WP.re[k]&&WP.re[k].bad)delete WP.re[k];{const b=document.getElementById('wkBox');if(b)delete b.dataset.fail}
  if(pd){WP.st=pd.st;WP.real=true}else if(WP.back)WP.back=false;else if(!on){WP.st=[];WP.real=!!(o&&o.fromHash)}else if(cur&&cur.m+':'+cur.id!==k)WP.st.push(cur);
  const p=ow.call(this,m,id,i,o);if(pd)WP.nav=pd.nav;else if(!on)WP.nav=WK_NAV;const h=location.hash;if(WK&&WK.media+':'+WK.id!==k)WK=null;wpReq(k);wpPaint();
  return Promise.resolve(p).then(r=>{if(wpOn()&&location.hash===h)wpPaint();return r})};
 const hw=hideWork;hideWork=function(){const r=hw.apply(this,arguments);wpClass();return r};
 const rw=renderWorkSheet;renderWorkSheet=function(){const b=document.getElementById('wkBox'),y=b?b.scrollTop:0,r=rw.apply(this,arguments);wpPaint();if(b&&WP.panel)b.scrollTop=y;return r};
 /* 하단 탭: 작품은 아카이브 소속 */
 const ni=navItems;navItems=function(){const a=ni.apply(this,arguments);if(wpOn())a.forEach(x=>{x[3]=x[0]==='#explore'});return a};
 /* 작품에서 배우나 판으로 가면 돌아올 곳은 이 작품 */
 const hg=hashGo;hashGo=function(v){const from=ui2Hash(),to=decodeURIComponent(String(v==null?'':v).replace(/^#/,'')),fw=/^w\//.test(from),t=WP.title,n=UI2.st.length;
  if(UI2.busy&&WP.ret[to])WP.pend=WP.ret[to];const r=hg.apply(this,arguments);
  if(fw&&!UI2.busy&&UI2.st.length>=Math.min(n+1,20)&&!UI2_ROOT.test(to)&&!/^w\//.test(to)){const k=from.slice(2);WP.ret[from]={k,nav:WP.nav,st:WP.st.slice()};UI2.st[UI2.st.length-1]={h:from,n:t||'작품'};const q=UI2.st[UI2.st.length-2];if(q&&q.h===from)UI2.st.pop();ui2Save();setTimeout(ui2Paint,90)}return r};
 const ub=ui2Back;ui2Back=function(){if(WP.pop)return true;/* 위 popstate가 한 단계만 처리 */const s=document.getElementById('dSheet');if(wpOn()&&!(s&&s.classList.contains('in'))){wpBack();return true}return ub.apply(this,arguments)};
 /* 휴대폰과 브라우저의 뒤로: 화면 속 뒤로와 똑같이 한 단계만. 주소를 이 작품으로 되돌려 놓아 다른 뒤로 처리와 겹치지 않게 함 */
 addEventListener('popstate',e=>{if(!(e.state&&e.state.cvb&&wpOn()&&WP.k))return;e.stopImmediatePropagation();WP.pop=1;const u=location.pathname+location.search+'#w/'+WP.k;
  try{history.replaceState({cvb:1},'',u);history.pushState({cvt:1},'',u)}catch(x){}
  setTimeout(()=>{WP.pop=0;if(document.querySelector('#dSheet.in'))dSheetClose();else if(wpOn())wpBack()},40)},true);
 /* 작품 페이지가 떠 있는 동안 뒤 화면(도감, 배우)은 그대로 둠. 주소 처리(live_body.html hashchange)가 이 파일보다 먼저 돌아 #w/ 주소를 모르는 화면으로 보고 걷어 냈음 */
 const nv=navSpecial;navSpecial=function(h){if(wkParse('#'+(h||''))&&document.querySelector('#wkModal.on'))return true;return nv.apply(this,arguments)};
 const cp=closePage;closePage=function(){if(WP.pop)return;return cp.apply(this,arguments)};
 addEventListener('keydown',e=>{if(e.key==='Escape'&&wpOn()&&document.querySelector('#dSheet.in')){e.stopImmediatePropagation();dSheetClose()}},true);
 /* 누른 포스터가 그대로 큰 사진 자리로 커짐(live_zoom.js) */
 ZM_TO.w=()=>document.querySelector('#wkModal.on .wkp-hero');
 const zp=zmPre;zmPre=function(k){if(k!=='w')return zp.apply(this,arguments);const b=zp('a');return b?{...b,height:Math.max(200,innerHeight*.37)}:null};
 addEventListener('click',e=>{const q=s=>e.target.closest&&e.target.closest(s);const tb=q('#tabbar a');
  if(tb&&wpOn()){const real=WP.real||WP.nav==null;if(real){WK_NAV=null;hideWork()}else{WP.st=[];WP.panel=null;wpClose0();wpClass()}return}
  const w=q('[data-act="arc-w"],[data-act="wk-open"]');if(!w)return;WP.want=w.classList.contains('cr-rate')?'rate':null;try{const s=zmSrc(w);WP.pre=s?s.u:''}catch(x){WP.pre=''}},true);
 document.addEventListener('click',async e=>{const b=e.target.closest('#wkBox [data-act^="wkp-"]');if(!b)return;const a=b.dataset.act;e.preventDefault();
  if(a==='wkp-back'){wpBack();return}
  if(a==='wkp-pn'){WP.panel=b.dataset.k||null;WP.keep='';wpPaint();try{track('wk_tile',{m:{k:b.dataset.k||'root'}})}catch(x){}return}
  if(a==='wkp-want'){if(needLogin())return;const d=WK,k=b.dataset.id;b.disabled=true;try{const w=await rpc('work_want_toggle',{wk:k});WP.wq[k]=w;if(d)d._want=w;if(WK)wpPaint();toast(w.on?'제안을 남겼어요. 제안이 많은 작품부터 판을 열어요':'제안을 취소했어요');track('work_want',{m:{k,on:w.on}})}catch(x){toast(errMsg(x))}b.disabled=false}});
 const rs=renderWorkSheet;renderWorkSheet=function(){if(WK)WP.title=WK.title;return rs.apply(this,arguments)};
 /* 작품 주소로 바로 들어와 이 파일보다 먼저 열린 경우 */
 wpPaint();
}
