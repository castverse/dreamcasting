/* ================= 12/2 상상 CF 2단계: 작품 정보와 배우 페이지의 광고 투표, 가짜 상품과 한 줄 카피 (서버 158_cf) =================
   작품: "《제목》과 가장 어울리는 광고는?"(12/6, 예전 "끝나고 나올 광고는?")  배우: "OOO에게 가장 어울리는 광고는?"
   표는 비로그인도 기기 기준으로, 카피와 공감은 로그인. 실제 브랜드 없음, 항상 "광고 아님, 팬 상상" 표시 */
const CFD=(()=>{try{let v=localStorage.getItem('dc_dev');if(!v||!/^[A-Za-z0-9_-]{16,64}$/.test(v)){v='d'+Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,22);localStorage.setItem('dc_dev',v)}return v}catch(e){return 'd'+Math.random().toString(36).slice(2,14)+Date.now().toString(36)}})();
const CF={b:{},busy:{},open:{}};
const cfHolder=(tg,kind,name)=>`<section class="cfx" data-tg="${esc(tg)}" data-kind="${kind}" data-name="${esc(name||'')}"></section>`;
const CF_TAPE='<div class="cf-tape" aria-hidden="true"><span>상상 CF</span><span>팬이 고른 광고판</span><span>상상 CF</span><span>팬이 고른 광고판</span><span>상상 CF</span><span>팬이 고른 광고판</span></div>';
/* 받침에 따라 와/과(한글이 아닌 끝 글자는 와(과)) */
function cfWa(t){const c=String(t||'').trim().slice(-1).charCodeAt(0);return c>=0xAC00&&c<=0xD7A3?((c-0xAC00)%28?'과':'와'):/[0-9a-zA-Z]/.test(String.fromCharCode(c))?'와(과)':'와'}
function cfQ(kind,name){return kind==='p'?`${esc(name)}에게 가장 어울리는 광고는?`:`《${esc(name)}》${cfWa(name)} 가장 어울리는 광고는?`}
/* 12/6 David 요청: 작품에 실제로 광고가 붙는 자리로 설명. 영화는 극장 본편 전 광고, 극중 PPL, 스트리밍 광고형 요금제의 시작 전과 중간 광고.
   드라마는 방송 앞뒤 광고, 중간광고(한국 지상파도 2021년 7월부터 허용), 극중 PPL, 스트리밍 광고형 요금제 광고 */
function cfWhere(tg){const m=String(tg||'').split(':')[1];return m==='movie'?'극장 본편 전 광고, 극중 PPL, 스트리밍 중간 광고로 붙는다면':m==='tv'?'방송 앞뒤 광고, 중간광고, 극중 PPL로 붙는다면':''}
function cfHTML(el){const tg=el.dataset.tg,kind=el.dataset.kind,name=el.dataset.name,b=CF.b[tg];
 if(!b)return `${CF_TAPE}<div class="cf-in"><small class="cf-k">상상 CF</small><h3>${cfQ(kind,name)}</h3>${kind==='w'&&cfWhere(tg)?`<p class="cf-where">${esc(cfWhere(tg))}</p>`:''}<p class="dl">불러오는 중이에요</p></div>`;
 const voted=!!b.mine,tot=b.total||0,top=(b.opts||[])[0];
 const award=kind==='p'&&tot>=10&&top&&top.pct>=30?`<p class="cf-award"><span>지금 1위</span><b>${esc(top.label)} 광고상</b><small>${fmt(tot)}명 중 ${top.pct}%</small></p>`:'';
 const ops=(b.opts||[]).map(o=>`<button class="cf-o${b.mine===o.id?' on':''}${voted?' res':''}" data-cf="v" data-c="${esc(o.id)}" aria-pressed="${b.mine===o.id}">
   ${voted?`<i style="width:${Math.max(o.pct,2)}%"></i>`:''}<span class="cf-ol">${esc(o.label)}${o.sponsor?`<em class="cf-sp">${esc(o.sponsor)}</em>`:''}${o.fan?`<em class="cf-fan">${o.myp?'내 제안':'팬 제안'}</em>`:''}</span>${voted?`<b class="num">${o.pct}%</b>`:''}</button>`).join('');
 const cps=(b.copies||[]),shown=CF.open[tg]?cps:cps.slice(0,3);
 const cards=shown.map(c=>`<article class="cf-ad${c.mine?' mine':''}">
   <div class="cf-adt"><span class="cf-tag">${esc(c.cat_label||'광고')}</span>${c.mine?'<span class="cf-tag me">내 카피</span>':''}</div>
   ${c.product?`<p class="cf-pr">「${esc(c.product)}」</p>`:''}<p class="cf-tx">"${esc(c.txt)}"</p>
   <footer><small>${esc(c.nick||'')}</small><span class="cf-act">${c.mine?`<button class="cf-x" data-cf="hide" data-id="${+c.id}">지우기</button>`:`<button class="cf-x" data-cf="rep" data-id="${+c.id}">신고</button>`}
   <button class="cf-up${c.liked?' on':''}" data-cf="up" data-id="${+c.id}" aria-pressed="${!!c.liked}">공감 <b class="num">${fmt(c.up)}</b></button></span></footer></article>`).join('');
 const sel=(b.opts||[]).map(o=>`<option value="${esc(o.id)}"${(b.mine||((b.opts||[])[0]||{}).id)===o.id?' selected':''}>${esc(o.label)}</option>`).join('');
 const form=CF.open['f'+tg]?`<form class="cf-f" data-cf="post">
   <label><span>광고 종류</span><select name="cat">${sel}</select></label>
   <label><span>가짜 상품 이름 <small>(선택, 16자)</small></span><input name="pr" maxlength="16" placeholder="${kind==='p'?'예: 별로 안 달거든 캔커피':'예: 좀비 차단 도어록'}" autocomplete="off"></label>
   <label><span>한 줄 카피 <small>(30자)</small></span><input name="tx" maxlength="30" required placeholder="${kind==='p'?'예: 싫다면서 매일 마시는 맛':'예: 끝까지 보셨다면 손부터 씻으세요'}" autocomplete="off"></label>
   <p class="cf-note">실제 브랜드 이름은 빼고 상상으로 지어 주세요</p>
   <div class="cf-fb"><button type="button" class="b sm" data-cf="fx">취소</button><button class="b sm buy">올리기</button></div></form>`:'';
 return `${CF_TAPE}<div class="cf-in"><small class="cf-k">상상 CF</small><h3>${cfQ(kind,name)}</h3>${kind==='w'&&cfWhere(tg)?`<p class="cf-where">${esc(cfWhere(tg))}</p>`:''}
  ${voted?`<p class="sub">${fmt(tot)}명이 골랐어요</p>`:''}
  ${award}<div class="cf-os">${ops}</div>${cfPropHTML(tg,b)}
  <div class="cf-ch"><h4>팬이 만든 상상 광고${cps.length?` <span class="num">${cps.length}${cps.length>=12?'+':''}</span>`:''}</h4>${form?'':`<button class="b sm buy" data-cf="fo">카피 쓰기</button>`}</div>
  ${form}${cards||(form?'':`<p class="cf-empty">첫 광고주가 되어 주세요</p>`)}
  ${cps.length>3&&!CF.open[tg]?`<button class="cf-more" data-cf="more">${cps.length-3}개 더 보기</button>`:''}
  ${kind==='p'?`<a class="cf-golink" href="#cf">광고 모델 1:1 대결 하러 가기</a>`:''}</div>`}
/* 12/3 팬이 광고판 후보를 직접 제안(서버 168_cf_prop). 판마다 한 사람 1개, 판마다 팬 제안 최대 4개, 신고 3건이면 숨김 */
function cfPropHTML(tg,b){const fans=(b.opts||[]).filter(o=>o.fan);
 const row=fans.length?`<p class="cf-fanrow"><small>팬이 제안한 광고</small>${fans.map(o=>`<span>${esc(o.label)}${o.nick?`<i>${esc(o.nick)}</i>`:''}${o.myp?`<button class="cf-x" data-cf="phide" data-c="${esc(o.id)}">지우기</button>`:`<button class="cf-x" data-cf="prep" data-c="${esc(o.id)}">신고</button>`}</span>`).join('')}</p>`:'';
 if(CF.open['p'+tg])return row+`<form class="cf-pf" data-cf="ppost"><label><span>목록에 없는 광고 제안하기 <small>(12자)</small></span><input name="lb" maxlength="12" required placeholder="예: 달고나 우유, 캠핑 의자" autocomplete="off" enterkeyhint="done"></label>
  <p class="cf-note">실제 브랜드나 회사 이름 없이 광고 종류로 써 주세요. 올리면 내 표가 이 광고로 들어가요</p>
  <div class="cf-fb"><button type="button" class="b sm" data-cf="px">취소</button><button class="b sm buy">제안하기</button></div></form>`;
 if(b.my_prop)return row;
 if(!(b.fan_left>0))return row+(fans.length?'<p class="cf-note">이 판의 팬 제안 칸이 다 찼어요</p>':'');
 return row+`<button class="cf-padd" data-cf="po">+ 찾는 광고가 없나요? 직접 제안하기</button>`}
function cfPaint(el){el.innerHTML=cfHTML(el);if(CF.b[el.dataset.tg]&&CF.b[el.dataset.tg].ok===false)el.hidden=true}
function cfPaintAll(tg){document.querySelectorAll(`.cfx[data-tg="${CSS.escape(tg)}"]`).forEach(cfPaint)}
let CFJ=null;/* 다른 화면에서 '상상 CF 보기'로 오면 그 칸으로 바로 */
async function cfLoad(el,force){const tg=el.dataset.tg;el.dataset.on='1';if(!CF.b[tg]||force){cfPaint(el);try{CF.b[tg]=await rpc('cf_board',{tg,dev:CFD})}catch(e){CF.b[tg]={ok:false}}}cfPaint(el);
 if(CFJ===tg){CFJ=null;setTimeout(()=>{const sc=el.closest('.wk')||el.closest('#wkModal');if(sc&&sc.scrollHeight>sc.clientHeight)el.scrollIntoView({behavior:'smooth',block:'start'});else scrollTo({top:el.getBoundingClientRect().top+scrollY-84,behavior:'smooth'});el.classList.add('cf-flash');setTimeout(()=>el.classList.remove('cf-flash'),1600)},350)}}
document.addEventListener('click',e=>{const a=e.target.closest('[data-cf-jump]');if(a)CFJ=a.dataset.cfJump},true);
function cfScan(root){(root||document).querySelectorAll('.cfx:not([data-on])').forEach(el=>cfLoad(el))}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&(n.matches('.cfx:not([data-on])')||n.querySelector('.cfx:not([data-on])'))){cfScan(n.matches('.cfx')?n.parentNode:n);return}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',async e=>{const t=e.target.closest('[data-cf]');if(!t)return;const el=t.closest('.cfx');if(!el)return;const tg=el.dataset.tg,k=t.dataset.cf;
 if(k==='post')return;e.preventDefault();
 if(k==='fo'){if(needLogin())return;CF.open['f'+tg]=1;cfPaintAll(tg);const i=el.querySelector('input[name=tx]');if(i)i.focus();return}
 if(k==='fx'){delete CF.open['f'+tg];cfPaintAll(tg);return}
 if(k==='po'){if(needLogin())return;CF.open['p'+tg]=1;cfPaintAll(tg);const i=el.querySelector('input[name=lb]');if(i)i.focus();track('cf_prop_open',{m:{tg}});return}
 if(k==='px'){delete CF.open['p'+tg];cfPaintAll(tg);return}
 if(k==='ppost')return;
 if(k==='more'){CF.open[tg]=1;cfPaintAll(tg);return}
 if(CF.busy[tg])return;CF.busy[tg]=1;
 try{
  if(k==='v'){const prev=CF.b[tg]&&CF.b[tg].mine;CF.b[tg]=await rpc('cf_vote_set',{tg,cat:t.dataset.c,dev:CFD});track('cf_vote',{m:{tg,cat:t.dataset.c,undo:prev===t.dataset.c}});cfPaintAll(tg)}
  else if(k==='up'){if(needLogin())return;const r=await rpc('cf_copy_up',{cid:+t.dataset.id});const c=(CF.b[tg].copies||[]).find(x=>+x.id===+t.dataset.id);if(c){c.liked=r.on;c.up=r.up}cfPaintAll(tg)}
  else if(k==='hide'){if(!confirm('이 카피를 지울까요?'))return;await rpc('cf_copy_hide',{cid:+t.dataset.id});CF.b[tg]=await rpc('cf_board',{tg,dev:CFD});cfPaintAll(tg);toast('지웠어요')}
  else if(k==='phide'){if(!confirm('내가 제안한 광고를 지울까요? 이 광고에 들어간 표도 함께 빠져요'))return;CF.b[tg]=await rpc('cf_prop_hide',{cat:t.dataset.c});cfPaintAll(tg);toast('지웠어요')}
  else if(k==='prep'){if(needLogin())return;if(!confirm('이 광고 제안을 신고할까요? 신고가 쌓이면 숨겨져요'))return;const r=await rpc('cf_prop_report',{cat:t.dataset.c});if(r&&r.hidden){CF.b[tg]=await rpc('cf_board',{tg,dev:CFD});cfPaintAll(tg)}toast('신고했어요. 확인해 볼게요')}
  else if(k==='rep'){if(needLogin())return;if(!confirm('이 카피를 신고할까요? 신고가 쌓이면 숨겨져요'))return;await rpc('cf_copy_report',{cid:+t.dataset.id});toast('신고했어요. 확인해 볼게요')}
 }catch(x){toast(errMsg(x))}finally{delete CF.busy[tg]}});
document.addEventListener('submit',async e=>{const f=e.target.closest('form.cf-pf');if(!f)return;e.preventDefault();const el=f.closest('.cfx'),tg=el.dataset.tg;if(needLogin()||CF.busy[tg])return;
 const lb=f.lb.value.trim().replace(/\s+/g,' ');if(lb.length<2){toast('광고 이름을 두 글자 이상 써 주세요');return}
 CF.busy[tg]=1;try{CF.b[tg]=await rpc('cf_prop_add',{tg,label:lb,dev:CFD});delete CF.open['p'+tg];track('cf_prop',{m:{tg}});cfPaintAll(tg);toast('제안한 광고가 후보에 올라갔어요')}catch(x){toast(errMsg(x))}finally{delete CF.busy[tg]}});
document.addEventListener('submit',async e=>{const f=e.target.closest('form.cf-f');if(!f)return;e.preventDefault();const el=f.closest('.cfx'),tg=el.dataset.tg;if(needLogin()||CF.busy[tg])return;
 const tx=f.tx.value.trim(),pr=f.pr.value.trim(),cat=f.cat.value;if(tx.length<2){toast('카피를 두 글자 이상 써 주세요');return}
 CF.busy[tg]=1;try{CF.b[tg]=await rpc('cf_copy_post',{tg,txt:tx,product:pr||null,cat});delete CF.open['f'+tg];track('cf_copy',{m:{tg,cat}});cfPaintAll(tg);toast('상상 광고를 올렸어요')}catch(x){toast(errMsg(x))}finally{delete CF.busy[tg]}});
/* 로그인, 로그아웃이 바뀌면 내 표와 내 카피를 다시 */
let CF_U=null;setInterval(()=>{const u=USER&&USER.id||null;if(u!==CF_U){CF_U=u;CF.b={};document.querySelectorAll('.cfx[data-on]').forEach(el=>cfLoad(el,true))}},1500);

/* 붙이는 곳 1: 작품 정보(작품 팝업과 작품 페이지 정보 칸이 같이 쓰는 workInfoHTML) */
(function(){if(typeof workInfoHTML!=='function')return;const f=workInfoHTML;workInfoHTML=function(d,o){const h=f.apply(this,arguments);
 if(!d||!d.media||!d.id)return h;return h+cfLine(`w:${d.media}:${+d.id}`,'w',d.title||d.original||'')}})();
/* 붙이는 곳 2: 배우 페이지, 덕심 배합표 아래(없으면 팬 존 아래) */
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);try{const pid=PAGE&&PAGE.pid;const pg=document.querySelector('.pg.actor');if(!pid||!pg)return r;
 if(PAGE.died||pg.querySelector('.cfx,.cf-line'))return r;/* 12/23: 세상을 떠난 배우는 광고 고르기에서 뺌(464) */const h=cfLine('p:'+pid,'p',PAGE.name||'');
 const at=pg.querySelector('#dks')||pg.querySelector('#fz')||pg.querySelector('#awBox')||pg.querySelector('.ahero');if(at)at.insertAdjacentHTML('afterend',h);else pg.insertAdjacentHTML('beforeend',h)}catch(e){console.error(e)}return r}})();

/* 12/6 David 결정: 상상 CF 고르기는 캐스팅 탭이 본거지. 배우 페이지와 작품 정보에는 한 줄(지금 1위)만 두고,
   누르면 캐스팅 탭의 상상 CF 판(#cf/대상/이름)에서 고르고 카피를 씀. 이야기 탭 광고판은 결과와 카피만 */
const cfHref=(tg,name)=>`#cf/${tg}/${encodeURIComponent(name||'')}`;
function cfLine(tg,kind,name){return `<a class="cf-line" data-tg="${esc(tg)}" href="${esc(cfHref(tg,name))}"><span class="cf-lk">상상 CF</span><span class="cf-lt">${kind==='p'?`${esc(name)}에게 가장 어울리는 광고는?`:'이 작품과 가장 어울리는 광고는?'}</span><span class="cf-lr">고르러 가기 ›</span></a>`}
async function cfLineFill(){for(const a of document.querySelectorAll('.cf-line:not([data-f])')){a.dataset.f='1';const tg=a.dataset.tg;
 try{if(!CF.b[tg])CF.b[tg]=await rpc('cf_board',{tg,dev:CFD});const b=CF.b[tg];if(b&&b.ok===false){a.hidden=true;continue}
  const top=(b&&b.opts||[])[0],tot=b&&b.total||0;if(tot&&top){const r=a.querySelector('.cf-lt');if(r)r.innerHTML=(tot<LOWN?`<b>${esc(top.label)}</b>, 표가 모이는 중`:`지금 1위 <b>${esc(top.label)}</b> ${top.pct}%`)+(tot<LOWN?'':`<small>${fmt(tot)}명 참여</small>`)}}catch(e){}}}
new MutationObserver(()=>{if(document.querySelector('.cf-line:not([data-f])'))cfLineFill()}).observe(document.body,{childList:true,subtree:true});
(function(){const f=navSpecial;navSpecial=function(h){const m=String(h||'').match(/^cf\/([pw]:[\w:]+)(?:\/(.*))?$/);if(!m)return f(h);
 const tg=m[1],kind=tg[0],name=m[2]||'';VIEWX=null;PAGE={kind:'cfv',tg};
 showPage(`<div class="pg cfv"><button class="b sm" data-act="back">뒤로</button><header class="cfv-h"><small>캐스팅, 상상 CF</small><h1>${kind==='p'?esc(name)+'에게 가장 어울리는 광고':'《'+esc(name)+'》'+cfWa(name)+' 가장 어울리는 광고'}</h1><p class="sub">실제 광고가 아니에요</p>
  ${kind==='p'?`<a class="cfv-to" href="#a/${encodeURIComponent(name)}">${esc(name)} 배우 페이지 ›</a>`:`<button class="cfv-to" data-act="wk-open" data-m="${esc(tg.split(':')[1])}" data-id="${+tg.split(':')[2]}">작품 정보 ›</button>`}</header>${cfHolder(tg,kind,name)}</div>`);
 renderTabbar();scrollTo({top:0});try{track('cf_page',{m:{tg}})}catch(e){}}})();
