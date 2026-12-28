/* @load 20261226-0110 고른 순간 캐스팅 발표 장면(12/25 David 승인, docs/rules/2026-12-26-cast-reveal.md)
   결과 시트(#dkPeek)의 도넛과 막대 자리에 작품 포스터와 고른 배우를 나란히 놓고, 출연자 명단의 원작 배우 이름이 내가 고른 배우로 바뀜. 맨 아래 "캐스팅" 자리에 내 이름.
   얼굴은 합성하지 않음(사진 두 장을 나란히). 원작 배우 이름에 줄을 긋지 않고 "원작 OOO"으로 남김.
   시트의 자리(#dkPeek, .peek, data-act pk2, peek-x, peek-share, peek-save, pk2-actor, pk2-talk)는 예전 그대로. 되돌리기 CR_ON=false */
var CR_ON=true;
/* 첫 여섯 표에서 장면이 끝나고 읽을 시간까지(예전 결과 시트는 1.8초) */
const CR_MS=2600;
const crNm=n=>{try{return dnS(n)}catch(e){return n}};
const crLt=n=>/[\u00c0-\u024f]/.test(n)?' lt':'';
/* 이 판에서 내가 고른 배우. 게스트는 기기에 둔 표 */
function crMine(r){let id=r.mine,p=null;if(!id){p=pend().find(x=>x.rid===r.id);id=p&&p.cid}if(!id)return null;
 const c=(r.cands||[]).find(x=>+x.id===+id);return c||(p&&p.nm?{name:p.nm}:null)}
/* 출연자 명단: 방금 고른 배역 말고 셋까지. 내가 고른 이름은 크림, 아직이면 원작 배우 이름 */
/* 첫 여섯 표의 판에는 배역이 하나뿐이라 나머지는 이미 받아 둔 판 목록에서 */
function crBill(t,r){const w=(TOPICS||[]).find(x=>x.id===t.id),R=t.roles.length>1||!w?t.roles:w.roles||[],L=R.filter(x=>x.id!==r.id&&!x._re).map(x=>{const c=crMine(x);return {ch:chS(x.ch),nm:c?c.name:x.orig,my:!!c}}).filter(x=>x.nm);
 return L.sort((a,b)=>b.my-a.my).slice(0,3).map(x=>`<li class="${x.my?'my':''}"><span>${esc(x.ch)}</span><b>${esc(crNm(x.nm))}</b></li>`).join('')}
/* 나와 같은 선택. 다섯 표가 안 모인 배역은 순위나 비율 없이 */
function crFan(tot0,mine0){return !tot0?'이 배역의 첫 캐스팅이에요':!mine0?'이 배우를 떠올린 첫 번째 팬이에요':tot0+1<LOWN?`지금까지 <b>${fmt(tot0+1)}명</b>이 이 배역을 캐스팅했어요`:`나와 같은 배우를 고른 팬 <b>${fmt(mine0)}명</b>`}
{const f=showPeek;showPeek=function(r,me,pk,n,t){const x=f.apply(this,arguments);try{if(CR_ON&&me&&t)crScene(document.getElementById('dkPeek'),r,me,pk,t)}catch(e){console.warn('reveal',e)}return x}}
function crScene(p,r,me,pk,t){const box=p&&p.querySelector('.pk2'),top=box&&box.querySelector('.pk2-top');if(!top)return;
 const c=(r.cands||[]).find(x=>x.name===me)||{},keep=!!c.keep||me===r.orig,tot0=pk?+pk.total||0:0,mine0=pk?+pk.mine||0:0,few=tot0+1<LOWN;
 const po=t.poster||t.vposter||'',big=po?po.replace('/w342/','/w500/'):c2GenPoster((TOPICS||[]).find(x=>x.id===t.id)||t),im=hcImg(me),ver=verLabel(t.cat)||'';
 const mem=r.orig&&typeof memOf==='function'&&memOf(r.orig,r.orig_pid),old=keep?'':r.orig?crNm(r.orig):'아직 빈자리';
 const og=keep?'원작 그대로, 대체 불가':!r.orig?'':mem?memLeft(r.orig):`원작 ${esc(crNm(r.orig))}`;
 const s=document.createElement('div');s.className='rvl'+(keep?' keep':'');
 s.innerHTML=`<div class="rvl-pics"><span class="rvl-po nc-keep" role="img" aria-label="${esc(t.title)} 포스터" style="background-image:url('${esc(big)}')${po&&big!==po?`,url('${esc(po)}')`:''}"></span><span class="pk2-me rvl-me"${im?` style="background-image:url('${esc(im)}')"`:` data-i="${esc(me.slice(0,1))}"`}><em>CAST!</em></span></div>
  <div class="rvl-cd"><small>${esc(chS(r.ch))} 역</small><div class="rvl-nm">${old?`<span class="rvl-old${crLt(old)}" aria-hidden="true">${esc(old)}</span>`:''}<b class="rvl-new${crLt(dispName(me))}">${dispHTML(me)}</b></div>${og?`<p class="rvl-og">${og}</p>`:''}
  <ul class="rvl-bill">${crBill(t,r)}</ul>
  <p class="rvl-by"><span>캐스팅</span><b>${esc(PROF&&PROF.nickname||'나')}</b></p></div>
  <p class="rvl-fan"><span>${crFan(tot0,mine0)}</span>${few?'':'<button type="button" class="ds-link rvl-rk" data-act="rvl-rank" aria-expanded="false">순위 보기</button>'}</p>`;
 box.querySelector('.pk2-ctx').textContent=`《${t.title}》${ver?' '+ver:''}, 팬이 상상한 캐스팅`;
 top.replaceWith(s);const tt=box.querySelector('.pk2-tot');if(tt)tt.hidden=true;box.classList.add('rvl-in');
 /* 사진이 아직이면(원작 배우 등) 받아서 채움 */
 if(!im)loadNames([me]).then(()=>{const u=hcImg(me),e=s.querySelector('.rvl-me');if(u&&e){e.style.backgroundImage=`url('${u}')`;e.removeAttribute('data-i')}}).catch(()=>{});
 crFit(p);track('cast_reveal',{t:t.id,r:r.id,m:{same:mine0,few,keep}})}
/* 짧은 휴대폰: 시트가 화면을 넘으면 사진을 줄여 다음 버튼까지 한 화면에. 뒤에서 버튼 글이 붙는 것까지 보고 한 번 더 */
function crFit(p){const go=()=>{const b=p.querySelector('.pk2'),g=p.querySelector('.rvl-pics');if(!p.isConnected||!b||!g||b.classList.contains('rvl-r'))return;
  g.style.removeProperty('--h');const over=b.scrollHeight-(p.clientHeight-20);if(over>0)g.style.setProperty('--h',Math.max(96,g.offsetHeight-over)+'px')};
 go();requestAnimationFrame(go)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="rvl-rank"]');if(!b)return;e.preventDefault();const x=b.closest('.pk2'),on=x.classList.toggle('rvl-r');b.textContent=on?'접기':'순위 보기';b.setAttribute('aria-expanded',on);if(on)track('cr_rank')});
/* 저절로 넘어가는 시간: 장면이 있을 때만 첫 여섯 표도 조금 길게 */
{const f=fstAuto;fstAuto=function(p,b,left,T){return f.call(this,p,b,left,T&&p.querySelector('.rvl')?Math.max(T,CR_MS):T)}}
/* 로그인한 사람의 보통 투표도 같은 장면(예전에는 결과 없이 바로 다음 배역). live_deck.js deckPick이 표를 낸 뒤 부름.
   pk는 내 표가 들어가기 전 집계. 덱을 떠났으면 false를 돌려주고 예전 길로 */
const crAsk=(r,cid)=>CR_ON?Promise.race([rpc('role_peek',{rid:r.id,cid}).catch(()=>null),new Promise(k=>setTimeout(()=>k(null),1200))]):null;
function crShow(t,r,cid,pk){if(!CR_ON||curView()!=='deck'||document.body.classList.contains('rt-on'))return false;const c=(r.cands||[]).find(x=>+x.id===+cid);if(!c)return false;showPeek(r,c.name,pk,0,t);return true}
/* 장면이 떠 있을 때 되돌리기를 누르면 장면을 닫고 같은 배역을 고르기 전으로 */
window.addEventListener('click',e=>{if(!e.target.closest('[data-act="undoVote"]'))return;const p=document.querySelector('#dkPeek');if(p&&p.querySelector('.rvl')){p.remove();HC.key=''}},true);
/* 12/28 David 캡처: 데스크탑에서 VS 한판 위에 앞서 고른 배역의 결과 시트가 남아 있었음. 배역 투표를 떠나면 시트도 닫음 */
addEventListener('hashchange',()=>setTimeout(()=>{const p=document.getElementById('dkPeek');if(p&&curView()!=='deck')p.remove()},0));
