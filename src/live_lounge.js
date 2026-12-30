/* ===== 12/17 David: 팬 라운지 C안(시안 "Castverse 팬 라운지 스와이프 시안"): 스크롤 없는 보드 한 장 + 누르면 그 칸부터 옆으로 넘기는 카드
   - 보드(.lg-board): 연기 결(큰 칸, 대표 유형과 네 축 미니 막대), 한줄평, 대표작, 덕심 배합표, 팬 토론. 새 글이 늘면 "새 글 N"(기기 기록 dc_lg_seen)
   - 카드(.lg-deck, scroll-snap): 기존 칸을 새로 만들지 않고 옮겨 씀. #rtAct는 display contents로 안의 칸(대표 유형, 네 축, 유형 지도, 이 유형 작품)이 한 장씩,
     한줄평 + 연기 결 이야기, 대표작 + 이야기, 덕심 배합표 + 이야기, 팬 토론(.acols)
   - 칸이 늦게 붙거나 다시 그려져도 ap2Place 뒤에 lgBuild가 자리를 다시 맞춤. 라운지에서는 ap2Ord가 카드 순서를 건드리지 않음
   - 팬이 아니면(잠김) 예전 그대로. 되돌리기 LG_ON=false. 이벤트 lounge_board_view, lounge_tile, lounge_card */
const LG_ON=true,LG={i:0,seen:{}};
const LG_S=[['rv','.ap2-rv','한줄평',['.ap2-rv','.ap2-tt[data-k="rt"]']],['best','#bestw','대표작',['#bestw','.ap2-tt[data-k="best"]']],['dks','#dks','덕심 배합표',['#dks','.ap2-tt[data-k="dks"]']],['talk','.acols','팬 토론',['.acols']]];
function lgPn(){const R=typeof ap2R==='function'?ap2R():null;return R&&R.querySelector('.ap2-pn[data-t="lounge"]')}
function lgSeen(){try{return JSON.parse(localStorage.getItem('dc_lg_seen')||'{}')}catch(e){return {}}}
function lgSeenSet(k,n){if(!PAGE||!PAGE.pid)return;try{const o=lgSeen(),p=o[PAGE.pid]||{};p[k]=n;o[PAGE.pid]=p;localStorage.setItem('dc_lg_seen',JSON.stringify(o))}catch(e){}}
function lgNum(t){const m=String(t||'').replace(/,/g,'').match(/\d+/);return m?+m[0]:0}
function lgTxt(el){return el?el.textContent.replace(/\s+/g,' ').trim():''}
/* 카드 목록: [키, 이름, 요소] */
function lgSlides(pn){const L=[],rt=pn.querySelector('#rtAct');
 if(rt)[...rt.children].forEach(c=>{if(c.matches('.rt-hd,.ck-foot,.rt-cta,.rt-ev')||!c.offsetParent&&getComputedStyle(c).display==='none')return;
  const nm=c.matches('.rt-hero')?'연기 결':c.matches('.rt-box')?'네 축':c.querySelector('.rt-grid')?'유형 지도':c.querySelector('.rt-roles')?'이 유형 작품':'연기 결';L.push(['rt',nm,c])});
 for(const [k,,nm] of LG_S){const s=pn.querySelector(`.lg-s[data-s="${k}"]`);if(s&&s.children.length)L.push([k,nm,s])}return L}
function lgBoardHTML(pn){const rt=pn.querySelector('#rtAct'),hb=rt&&rt.querySelector('.rt-hb'),sl=rt&&rt.querySelector('.rt-sl');
 const tp=hb?lgTxt(hb.querySelector('b')):'',pc=hb?lgTxt(hb.querySelector('.num')):'',sub=hb?lgTxt([...hb.querySelectorAll('small')].pop()):'';
 const bg=sl?(sl.dataset.pf?`url('https://image.tmdb.org/t/p/w500/${sl.dataset.pf}')`:(sl.style.backgroundImage||'')):'',cap=sl?sl.dataset.cap||'':'',ax=rt?[...rt.querySelectorAll('.rt-ax')].slice(0,4).map(a=>{const t=lgTxt(a);const m=t.match(/(\S+)\s+(\d+)%/);return m?{l:m[1],v:+m[2],t}:null}).filter(Boolean):[];
 const seen=(lgSeen()[PAGE.pid])||{},rv=pn.querySelector('.ap2-rv'),rvN=rv?lgNum(lgTxt(rv.querySelector('h2 small'))):0,rvP=rv&&rv.querySelector('li p'),rvS=rv&&rv.querySelector('li .rv-h span');
 const bw=pn.querySelector('#bestw'),bwN=bw?lgNum(lgTxt(bw.querySelector('.sub'))):0,bwT=bw&&!bw.querySelector('.empty3')?lgTxt(bw.querySelector('li b,li strong,.bw-t,li .t,li span')):'';
 const dk=pn.querySelector('#dks'),dkMine=dk&&!dk.querySelector('.dk-go'),dkSub=dk?lgTxt(dk.querySelector('.sh .sub')):'';
 const ft=pn.querySelector('#fanTalk'),ftN=ft?lgNum(lgTxt(ft.querySelector('.sh .sub'))):0,ftP=ft&&ft.querySelector('.ft-p p,.ftp p,.ft-i p,li p,article p');
 const nw=(k,n)=>{const d=n-(+seen[k]||0);return seen[k]!=null&&d>0?`<em class="lg-new">새 글 ${d>99?'99+':d}</em>`:''};
 LG.cnt={rv:rvN,talk:ftN};
 return `<div class="lg-board">
 ${rt?`<button class="lg-t lg-hero" data-act="lg-go" data-s="rt"><span class="lg-ph" style="${bg?`background-image:${esc(bg)}`:''}" data-cap="${esc(cap)}"></span><span class="lg-tx"><small>연기 결</small>${tp?`<b>${esc(tp)}</b><strong class="num">${esc(pc)}</strong><small>${esc(sub)}</small>`:`<b>연기 결 분석</b><small>필모를 유형으로 나눈 결과</small>`}
  ${ax.length?`<span class="lg-ax">${ax.map(a=>`<i title="${esc(a.t)}"><i style="width:${a.v}%"></i></i>`).join('')}</span>`:''}<em class="lg-go">결 자세히 ›</em></span></button>`:''}
 <button class="lg-t" data-act="lg-go" data-s="rv"><small>팬 한줄평${nw('rv',rvN)}</small><b>${rvP?`"${esc(lgTxt(rvP).slice(0,40))}"`:'아직 한줄평 없음'}</b><small>${rvS?esc(lgTxt(rvS)):rvN?fmt(rvN)+'개':'필모에서 별점과 한 줄'}</small><em class="lg-go">${rvN?'한줄평 보기':'평가 남기기'} ›</em></button>
 <button class="lg-t" data-act="lg-go" data-s="best"><small>팬이 뽑은 대표작</small><b>${bwT?`《${esc(bwT.replace(/[《》]/g,''))}》`:bwN>=LOWN?`${fmt(bwN)}명 참여`:bwN?'표가 모이는 중':'아직 투표 전'}</b><small>${bwN>=LOWN?`${fmt(bwN)}명 참여`:bwN?'표가 모이는 중이에요':'첫 대표작을 골라 주세요'}</small><em class="lg-go">${bwN?'순위 보기':'대표작 고르기'} ›</em></button>
 <button class="lg-t" data-act="lg-go" data-s="dks"><small>덕심 배합표</small><b>${dkMine?'내 배합표 있음':'내 배합표 만들기'}</b><small>${esc(dkSub||'내가 보는 이 배우를 비율로')}</small><em class="lg-go">${dkMine?'팬들과 비교':'만들기'} ›</em></button>
 <button class="lg-t" data-act="lg-go" data-s="talk"><small>팬 토론${nw('talk',ftN)}</small><b>${ftP?`"${esc(lgTxt(ftP).slice(0,40))}"`:'첫 이야기를 꺼내 보세요'}</b><small>${ftN?`이야기 ${fmt(ftN)}개`:'연기 결, 대표작, 배역, 자유'}</small><em class="lg-go">토론 가기 ›</em></button>
 </div>`}
function lgBuild(){if(!LG_ON||(PAGE&&PAGE.died))return;const pn=lgPn();if(!pn||!PAGE||PAGE.kind!=='a')return;
 if(pn.classList.contains('locked')){pn.classList.remove('lg','lg-deckon');pn.querySelectorAll(':scope>.lg-board,:scope>.lg-dk').forEach(x=>x.remove());const d=pn.querySelector(':scope>.lg-deck');if(d){[...d.querySelectorAll('.lg-s>*'),...d.children].forEach(x=>{if(!x.matches('.lg-s'))pn.appendChild(x)});d.remove()}return}
 pn.classList.add('lg');pn.style.minHeight='';pn.dataset.mh='';
 let dk=pn.querySelector(':scope>.lg-deck');if(!dk){dk=document.createElement('div');dk.className='lg-deck';dk.addEventListener('scroll',lgOnScroll,{passive:true})}
 let hd=pn.querySelector(':scope>.lg-dk');if(!hd){hd=document.createElement('div');hd.className='lg-dk';hd.innerHTML=`<button class="lg-back" data-act="lg-board" aria-label="라운지 보드로">‹ 라운지</button><b class="lg-nm"></b><span class="lg-dots" aria-hidden="true"></span>`}
 const rt=pn.querySelector('#rtAct');if(rt&&rt.parentElement!==dk)dk.prepend(rt);else if(rt&&dk.firstElementChild!==rt)dk.prepend(rt);
 for(const [k,,,sels] of LG_S){let s=dk.querySelector(`:scope>.lg-s[data-s="${k}"]`);if(!s){s=document.createElement('section');s.className='lg-s';s.dataset.s=k;dk.appendChild(s)}
  for(const sel of sels)pn.querySelectorAll(sel).forEach(el=>{if(el.parentElement!==s&&!el.closest('.lg-board'))s.appendChild(el)})
  {let prev=null;sels.forEach(sel=>{const el=s.querySelector(':scope>'+sel);if(!el)return;if(prev?el.previousElementSibling!==prev:el!==s.firstElementChild)s.insertBefore(el,prev?prev.nextSibling:s.firstChild);prev=el})}}/* 12/20: 이미 제자리면 옮기지 않음(옮기면 글쓰기 칸 초점과 입력이 끊겼음) */
 /* 빈 카드 칸은 뒤로, 순서는 rv, best, dks, talk */
 {let prev=dk.querySelector(':scope>#rtAct');LG_S.forEach(([k])=>{const s=dk.querySelector(`:scope>.lg-s[data-s="${k}"]`);if(!s)return;const want=prev?prev.nextElementSibling:dk.firstElementChild;if(s!==want)dk.insertBefore(s,want||null);prev=s})}
 const lock=pn.querySelector(':scope>.ap2-lock');if(lock)lock.remove();
 const bh=lgBoardHTML(pn);let bd=pn.querySelector(':scope>.lg-board');
 if(!bd){pn.insertAdjacentHTML('afterbegin',bh);bd=pn.querySelector(':scope>.lg-board');track('lounge_board_view',{m:{pid:PAGE.pid}});if(lgSeen()[PAGE.pid]==null){lgSeenSet('rv',LG.cnt.rv);lgSeenSet('talk',LG.cnt.talk)}}
 else if(bd.dataset.h!==bh){bd.outerHTML=bh;bd=pn.querySelector(':scope>.lg-board')}
 if(bd)bd.dataset.h=bh;
 if(hd.parentElement!==pn||bd.nextElementSibling!==hd)bd.after(hd);if(hd.nextElementSibling!==dk)hd.after(dk);
 lgDots()}
function lgDots(){const pn=lgPn();if(!pn)return;const S=lgSlides(pn),d=pn.querySelector('.lg-dots'),nm=pn.querySelector('.lg-nm');if(!d)return;
 const i=Math.max(0,Math.min(LG.i,S.length-1));d.innerHTML=S.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('');if(nm&&S[i])nm.textContent=S[i][1]+(S[i][0]==='rt'?'':'');
 const ft=pn.querySelector('.lg-dk');if(ft)ft.classList.toggle('ai',!!(S[i]&&S[i][0]==='rt'))}
function lgOnScroll(){const pn=lgPn();if(!pn)return;const dk=pn.querySelector('.lg-deck');if(!dk)return;const S=lgSlides(pn),x0=dk.getBoundingClientRect().left;let best=0,bd=1e9;
 S.forEach(([,, el],k)=>{const d=Math.abs(el.getBoundingClientRect().left-x0);if(d<bd){bd=d;best=k}});if(best!==LG.i){LG.i=best;lgDots();const s=S[best];if(s){track('lounge_card',{m:{i:best,k:s[0]}});if(s[0]==='rv'||s[0]==='talk')lgSeenSet(s[0],LG.cnt[s[0]]||0)}}}
function lgHeight(pn){const h=Math.max(360,Math.round((window.visualViewport?visualViewport.height:innerHeight)-250));pn.style.setProperty('--lgh',h+'px')}
function lgOpen(k){const pn=lgPn();if(!pn)return;lgBuild();lgHeight(pn);pn.classList.add('lg-deckon');const S=lgSlides(pn),i=Math.max(0,S.findIndex(s=>s[0]===k)),dk=pn.querySelector('.lg-deck');LG.i=i;
 requestAnimationFrame(()=>{const el=S[i]&&S[i][2];if(dk&&el){dk.scrollLeft+=el.getBoundingClientRect().left-dk.getBoundingClientRect().left}lgDots();
  const sub=pn.closest('.ap2-sub'),hd=pn.querySelector('.lg-dk');if(sub&&hd){const tb=document.querySelector('.ap2-tabs'),top=tb&&tb.getBoundingClientRect().bottom>0?tb.getBoundingClientRect().bottom:120;sub.scrollBy({top:hd.getBoundingClientRect().top-top-4,behavior:'smooth'})}});
 track('lounge_tile',{m:{k}});if(k==='rv'||k==='talk')lgSeenSet(k,LG.cnt[k]||0)}
function lgClose(){const pn=lgPn();if(!pn)return;pn.classList.remove('lg-deckon');lgBuild();const sub=pn.closest('.ap2-sub'),bd=pn.querySelector('.lg-board');if(sub&&bd){const tb=document.querySelector('.ap2-tabs'),top=tb&&tb.getBoundingClientRect().bottom>0?tb.getBoundingClientRect().bottom:120;sub.scrollBy({top:bd.getBoundingClientRect().top-top-8,behavior:'smooth'})}}
if(LG_ON){
 const pl=ap2Place;ap2Place=function(){const r=pl.apply(this,arguments);try{lgBuild()}catch(e){console.warn('lounge',e)}return r};
 const od=ap2Ord;ap2Ord=function(pn,k){if(k==='lounge'&&pn&&pn.classList.contains('lg'))return;return od.apply(this,arguments)};
 /* 다른 칸이 다시 그려지며 라운지 칸이 밖에 새로 생겨도 다시 맞춤 */
 new MutationObserver(()=>{const pn=lgPn();if(!pn||!pn.classList.contains('lg'))return;const dk=pn.querySelector(':scope>.lg-deck');if(!dk)return;
  if([...pn.children].some(c=>!c.matches('.lg-board,.lg-dk,.lg-deck')))lgBuild()}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="lg-go"],[data-act="lg-board"]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.act==='lg-board')lgClose();else lgOpen(b.dataset.s)},true);
 /* 라운지 안 "이야기하기"(ap2-talk): 원래 처리는 #fanTalk으로 scrollIntoView를 해 바깥 시트까지 끝으로 내려가고 카드 넘기기와 엉켰음(12/17 David 신고).
    라운지에서는 여기서 가로채 주제만 고르고, 토론 카드로 넘긴 뒤 시트 위치를 카드 머리에 맞추고 글쓰기 칸에 초점(스크롤 없이) */
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="ap2-talk"]');if(!b)return;const pn=lgPn();if(!pn||!pn.classList.contains('lg')||!pn.contains(b))return;
  e.preventDefault();e.stopImmediatePropagation();
  try{FT.tp=b.dataset.k;FT.f=b.dataset.k;if(typeof ftPaint==='function')ftPaint()}catch(x){}
  lgOpen('talk');
  setTimeout(()=>{const s=pn.querySelector('.lg-s[data-s="talk"]');if(s)s.scrollTop=0;const t=document.getElementById('fanTx');if(t)try{t.focus({preventScroll:true})}catch(x){}},700);
  track('lounge_talk',{m:{k:b.dataset.k}})},true);
 addEventListener('resize',()=>{const pn=lgPn();if(pn&&pn.classList.contains('lg-deckon'))lgHeight(pn)})}
