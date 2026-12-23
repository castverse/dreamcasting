/* ===== 12/16 David: 배우 페이지를 앵커로(혼합안) =====
   1) 가벼운 것은 배우 페이지 위 시트: 배우 소식(요약 시트), 물망 배역 한 표(후보 사진 시트). 시트 안에서 다른 시트를 열지 않음
   2) 무거운 것(판, VS 한판, 촉, 리그, 이야기 탭)은 그 화면으로 가되, 배우 섬이 화면 위에 따라옴. 누르면 보던 칸, 보던 위치로 돌아감
   3) 섬은 이 탭 세션 동안 30분, ✕로 끔. 섬이 떠 있으면 글자 줄 "‹ 배우 페이지로"(anc-back)는 숨김
   지금은 배우 페이지 개편 시험(ap2)이 켜진 배우에서만 동작 */
const ABK={h:null,exp:0,go:null,nw:{},el:null,tm:null,i:0,key:''};
const ABK_TTL=30*60*1000;
function abkGet(){try{return JSON.parse(sessionStorage.getItem('dc_abk')||'null')}catch(e){return null}}
function abkMark(r){if(!r||!r.dataset.pid)return;const sub=r.querySelector('.ap2-sub'),open=sub&&!sub.hidden;
 const o={pid:+r.dataset.pid,nm:r.dataset.nm||'',tab:open?AP2.tab:null,y:open?Math.round(sub.scrollTop):0,ph:(AP2.ph||[]).slice(0,4),at:Date.now()};if(!o.nm)return;
 try{sessionStorage.setItem('dc_abk',JSON.stringify(o))}catch(e){}}
function abkOff(){try{sessionStorage.removeItem('dc_abk')}catch(e){}abkPaint()}
function abkHere(I){if(document.body.classList.contains('ap2on'))return true;try{if(typeof PAGE!=='undefined'&&PAGE&&PAGE.kind==='a'&&+PAGE.pid===+I.pid)return true}catch(e){}return false}
function abkBlocked(){return !!document.querySelector('#gate,#onb,#fstart:not([hidden]),#shLand')}
/* 12/23: 맨 위가 제목이나 뒤로 버튼인 화면(작품 제안, CF 캐스팅, 시즌, AI 안내 등)은 섬 자리를 비워 두고 그 아래부터 시작. 판은 사진 위에 뜨고, 탭 첫 화면은 예전 그대로 */
function abkPad(){try{const h=ui2Hash();return !UI2_ROOT.test(h)&&curView()!=='topic'&&!/^(u|w|role)\//.test(h)&&!document.body.classList.contains('ap2on')}catch(e){return false}}
function abkPaint(){const I=abkGet(),show=!!(I&&Date.now()-I.at<ABK_TTL&&!abkHere(I)&&!abkBlocked());
 document.body.classList.toggle('abk-on',show);document.body.classList.toggle('abk-pad',show&&abkPad());
 if(!show){if(ABK.el){ABK.el.remove();ABK.el=null;clearInterval(ABK.tm)}return}
 const h=location.hash||'',key=I.pid+'|'+I.at;if(h!==ABK.h){ABK.h=h;ABK.exp=Date.now()+4000}
 /* 화면에 들어온 뒤 4초는 이름까지 펼쳐 보여 주고, 그 뒤엔 얼굴 원 하나로 접어 화면을 가리지 않음 */
 /* 12/22: 이야기와 나 탭은 위쪽에 칸과 닉네임이 있어 처음부터 접은 채 빈 오른쪽 위 모서리에 둠(나 탭은 톱니 왼쪽, 이야기 탭은 카드 사진 모서리) */
 const low=/^#(talk|u\/|me\b)/.test(h),mini=low||Date.now()>ABK.exp;
 if(!ABK.el||ABK.key!==key){if(ABK.el)ABK.el.remove();ABK.key=key;const nm=dnS(I.nm),L=I.ph&&I.ph.length?I.ph:[];
  const d=document.createElement('div');d.className='abk';d.innerHTML=`<button class="abk-b" data-act="abk-go" aria-label="${esc(nm)} 페이지로 돌아가기"><span class="abk-cir" data-round>${L.map((u,i)=>`<img src="${esc(u)}" alt="" class="${i?'':'on'}" decoding="async">`).join('')||`<i>${esc(nm.slice(0,1))}</i>`}</span><span class="abk-t"><b>${esc(nm)}</b><small>‹ 페이지로 돌아가기</small></span></button><button class="abk-x" data-act="abk-x" aria-label="돌아가기 섬 닫기">×</button>`;
  document.body.appendChild(d);ABK.el=d;ABK.i=0;clearInterval(ABK.tm);
  if(L.length>1&&!(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))ABK.tm=setInterval(()=>{if(document.hidden||!ABK.el)return;const im=ABK.el.querySelectorAll('.abk-cir img');if(!im.length)return;ABK.i=(ABK.i+1)%im.length;im.forEach((x,j)=>x.classList.toggle('on',j===ABK.i))},3200);
  try{track&&track('isl_show',{m:{pid:I.pid,h:h.slice(0,12)}})}catch(e){}}
 ABK.el.classList.toggle('mini',mini);ABK.el.classList.toggle('low',low);ABK.el.classList.toggle('tk',low&&/^#talk/.test(h));const tb=document.getElementById('tnBar'),r=tb&&tb.getClientRects().length?tb.getBoundingClientRect():null;ABK.el.style.top=!(low&&/^#talk/.test(h))&&r&&r.bottom>0&&r.top<50?Math.round(r.bottom+6)+'px':''}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="abk-go"],[data-act="abk-x"]');if(!b)return;e.preventDefault();e.stopPropagation();const I=abkGet();if(!I)return;
 if(b.dataset.act==='abk-x'){try{track&&track('isl_x',{m:{pid:I.pid}})}catch(x){}abkOff();return}
 try{track&&track('isl_back',{m:{pid:I.pid,h:(location.hash||'').slice(0,12)}})}catch(x){}
 try{if(typeof dSheetClose==='function')dSheetClose();document.querySelector('.nw-sheet')?.remove()}catch(x){}
 ABK.go={pid:I.pid,tab:I.tab,y:I.y};if(typeof AP2!=='undefined'&&+AP2.pid===+I.pid){AP2.resume=I.tab;AP2.rsTop=I.y}
 hashGo('a/'+encodeURIComponent(I.nm))},true);
setInterval(()=>{if(!document.hidden)try{abkPaint()}catch(e){}},500);

/* ---- 가벼운 것 1: 배우 소식은 배우 페이지 위 요약 시트로 ---- */
async function abkNews(id){const nm=nmWho(PAGE.name),pid=PAGE.pid;
 if(!ABK.nw[pid])ABK.nw[pid]=rpc('news_feed',{lim:12,who:[nm]}).catch(()=>[]);
 const L=await ABK.nw[pid]||[];const x=L.find(y=>String(y.id)===String(id));
 if(!x){NW.f='';NW.open=id;hashGo('talk');return}
 try{track&&track('ap2_qnews',{m:{id,pid}})}catch(e){}nwSheet(x)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act="acnw"]');if(!a||!a.closest('.ap2')||!a.dataset.id)return;e.preventDefault();e.stopPropagation();abkNews(a.dataset.id)},true);

/* ---- 가벼운 것 2: 물망 배역 한 표는 후보 사진 시트로 ---- */
const IV={d:null,pick:null,done:false};
function abkSeed(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%10000)/10000}}
async function abkVote(rid,tid){IV.d=null;IV.pick=null;IV.done=false;let d=null;try{d=await rpc('share_land',{p_rid:+rid})}catch(e){}
 if(!d||!d.open||!(d.cands||[]).length){if(typeof goDeck==='function')goDeck(tid,+rid,null,'actor');return}
 try{await duelImgs(d.cands.map(c=>c.name))}catch(e){}
 const rnd=abkSeed((typeof SID!=='undefined'?SID:'')+'|'+rid),C=d.cands.slice().map(c=>({c,k:rnd()})).sort((a,b)=>a.k-b.k).map(x=>x.c);d.cands=C;IV.d=d;
 try{track&&track('ap2_qvote_open',{r:+rid,m:{pid:PAGE.pid}})}catch(e){}
 dSheet(`《${d.title}》 ${chS(d.ch||'')} 역`,abkVoteHTML())}
function abkVoteHTML(){const d=IV.d,g=!(typeof USER!=='undefined'&&USER);
 return `<div class="isv"><p class="isv-q">이 배역, 누가 어울려요?</p><div class="isv-g">${d.cands.slice(0,9).map(c=>{const u=hcImg(c.name),me=typeof PAGE!=='undefined'&&PAGE&&+c.pid===+PAGE.pid;
  return `<button class="isv-c${+IV.pick===+c.id?' on':''}" data-act="isv-pick" data-c="${+c.id}"><span class="isv-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(dnS(c.name))}</b>${me?'<em>지금 보는 배우</em>':''}</button>`}).join('')}</div>
  <button class="b buy big isv-ok" data-act="isv-ok"${IV.pick?'':' disabled'}>${IV.pick?esc(jj(dnS((d.cands.find(c=>+c.id===+IV.pick)||{}).name||''),'으로','로'))+' 한 표':'후보를 골라 주세요'}</button>
  <p class="isv-n">${g?'로그인 없이 한 표, 고르면 모두의 선택이 열려요':'고르면 내 표로 들어가요. 바꾸려면 판에서 다시 고르면 돼요'}</p>
  <button class="isv-all" data-act="isv-all">판 전체 보러 가기 ›</button></div>`}
async function abkVoteOk(){const d=IV.d,cid=+IV.pick;if(!d||!cid||IV.done)return;IV.done=true;const me=d.cands.find(c=>+c.id===cid);
 try{if(typeof USER!=='undefined'&&USER)await rpc('cast_vote_src',{rid:d.rid,cid,src:'actor'});else if(typeof pend==='function'){const p=pend().filter(x=>x.rid!==d.rid);p.push({tid:d.tid,rid:d.rid,cid,at:Date.now()});setPend(p)}}catch(e){IV.done=false;toast(typeof errMsg==='function'?errMsg(e):'표를 넣지 못했어요');return}
 try{track&&track('ap2_qvote',{t:d.tid,r:d.rid,c:cid,m:{pid:PAGE&&PAGE.pid}})}catch(e){}
 let pk=null;try{pk=await rpc('role_peek',{rid:d.rid,cid})}catch(e){}
 const tot=pk?+pk.total:0,low=tot<(typeof LOWN!=='undefined'?LOWN:5),pct=x=>tot?Math.round(x/tot*100):0;
 const box=document.querySelector('#dSheet .isv');if(!box)return;
 box.innerHTML=`<p class="isv-r">내 한 표, <em>${esc(dnS(me?me.name:''))}</em></p>
  ${tot?`<div class="peek-bars isv-bars"><small>모두의 선택, 지금까지 ${fmt(tot)}표</small>${(pk.top||[]).map(x=>`<div class="${me&&x.name===me.name?'me':''}"><span>${dispHTML(x.name)}</span><i style="--p:${pct(x.v)}%"></i><b>${low?x.v+'표':pct(x.v)+'%'}</b></div>`).join('')}</div>`:'<p class="isv-n">이 배역의 첫 표예요</p>'}
  <button class="b buy big" data-act="dshx">${esc(dnS(PAGE&&PAGE.name||''))} 페이지로 돌아가기</button>
  <button class="isv-all" data-act="isv-all">판 전체 보러 가기 ›</button>`;
 setTimeout(()=>{try{if(typeof renderActor==='function'&&PAGE&&PAGE.kind==='a')renderActor()}catch(e){}},400)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="abkvote"],[data-act="isv-pick"],[data-act="isv-ok"],[data-act="isv-all"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act;
 if(a==='abkvote'){const l=b.closest('.race')&&b.closest('.race').querySelector('a[href^="#"]'),tid=l?decodeURIComponent(l.getAttribute('href').slice(1)):'';abkVote(+b.dataset.rid,tid);return}
 if(a==='isv-pick'){if(IV.done)return;IV.pick=+b.dataset.c;const box=document.querySelector('#dSheet .isv');if(box)box.outerHTML=abkVoteHTML();return}
 if(a==='isv-ok'){abkVoteOk();return}
 if(a==='isv-all'){const d=IV.d;if(typeof dSheetClose==='function')dSheetClose();if(d){try{track&&track('ap2_qvote_all',{r:d.rid})}catch(x){}setTimeout(()=>{if(typeof goDeck==='function')goDeck(d.tid,+d.rid,null,'actor');else hashGo(d.tid)},150)}}},true);
/* 배우 페이지 개편 안의 레이스 카드: 덱으로 보내던 버튼을 그 자리 한 표로 */
setInterval(()=>{if(document.hidden)return;document.querySelectorAll('.ap2 [data-act="avote"]').forEach(b=>{b.dataset.act='abkvote';b.textContent='여기서 바로 한 표'})},600);
