/* ===== 12/18 David: 배우로, 배역으로 시작한 임시 덱의 시작과 끝 (유저가 미아가 되지 않게) =====
   ① 시작: 1.6초 안내 카드("《아이언맨》 토니 스타크와 닮은 배역 6곳을 골랐어요"), 누르면 바로 닫힘
   ② 진행: 화면 맨 위 얇은 진행 점(#fsDots, 글자 없음)
   ③ 끝: "다음 할 거리" 화면(fsDone 대신). 방금 고른 배우 사진 카드, 다음엔 카드 2장(next_moves: 고른 배우의 다른 배역, 비슷한 작품 판),
      같은 모양 버튼 넷(좋아하는 배우로, 좋아하는 작품으로, 내 캐스팅 DNA(표 9개 이상이면 맨 위), 나 탭 내 기록)
   되돌리기 FSE_ON=false */
const FSE_ON=true;
function fseIntroText(){try{if(FS.seed&&typeof SD!=='undefined'&&SD.rch){const ch=chS(SD.rch||''),j=typeof fsJo==='function'?fsJo(ch,'과','와'):ch+'와';return `${SD.rtitle?'《'+esc(SD.rtitle)+'》 ':''}${esc(j)} 닮은 배역 <b>${FS.n}곳</b>을 준비했어요`}
 /* 12/21: 첫 덱(first_deck)은 그 배우가 후보인 판 뒤에 다른 배우들의 판도 이어지므로, 실제로 후보인 곳만 셈 */
 if(FS.name&&(DECK||[]).some(t=>t&&t._fst)){const n=esc(dnS(FS.name))+' 님이',k=DECK.filter(t=>t._fst==='a').length;
  return k>=DECK.length?`${n} 후보인 배역 <b>${k}곳</b>을 준비했어요`:k?`${n} 후보인 배역 <b>${k}곳</b>부터, 이어서 다른 판 <b>${DECK.length-k}곳</b>도 준비했어요`:!FST.na&&!FST.d0?`${n} 후보인 배역은 아직 없어요. 다른 판 <b>${DECK.length}곳</b>을 준비했어요`:`이어서 다른 판 <b>${DECK.length}곳</b>을 준비했어요`}
 if(FS.name){const n=dnS(FS.name);return `${esc(typeof fsJo==='function'?fsJo(n,'이','가'):n)} 후보인 배역 <b>${FS.n}곳</b>을 준비했어요`}}catch(e){}return `배역 <b>${FS.n}곳</b>을 준비했어요`}
function fseIntro(){if(!FS.on||FS._intro)return;FS._intro=1;const d=document.createElement('div');d.id='fseIn';d.setAttribute('role','status');
 d.innerHTML=`<div class="fse-in-c"><small>이번 덱</small><p>${fseIntroText()}</p><i aria-hidden="true"></i></div>`;document.body.appendChild(d);
 const off=()=>{d.classList.add('out');setTimeout(()=>d.remove(),260)};d.addEventListener('click',off);setTimeout(off,matchMedia('(prefers-reduced-motion: reduce)').matches?1200:1700)}
function fseDots(){let d=document.getElementById('fsDots');if(!FS.on){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='fsDots';d.setAttribute('aria-label','이번 덱 진행');document.body.appendChild(d)}
 const n=Math.max(1,FS.n|0),i=Math.min(DI,n);const h=Array.from({length:n},(_,k)=>`<i class="${k<i?'d':k===i?'on':''}"></i>`).join('');if(d.dataset.h!==h){d.dataset.h=h;d.innerHTML=h}}
(function(){if(!FSE_ON)return;const fh=fsHud;fsHud=function(){const r=fh.apply(this,arguments);try{fseDots();if(FS.on&&!FS._intro)setTimeout(fseIntro,120);if(!FS.on)FS._intro=0}catch(e){}return r}})();
/* 이번 덱에서 고른 배우: 덱의 각 판(배역 하나)과 이 기기의 표 기록(dc_vlog, 게스트 체험 표 pend)을 맞춤 */
function fsePicks(){const out=[];let L=[];try{L=JSON.parse(localStorage.getItem('dc_vlog')||'[]')}catch(e){}const pd=typeof pend==='function'?pend():[];
 (DECK||[]).forEach(t=>{const r=(t.roles||[])[0];if(!r)return;const v=L.find(x=>+x.r===+r.id),p=pd.find(x=>+x.rid===+r.id);const cid=v?+v.c:(p?+p.cid:(r.mine||0));if(!cid&&!(p&&p.nm))return;
  const c=(r.cands||[]).find(z=>+z.id===cid)||(p&&p.nm?{name:p.nm,pid:p.pid}:null);if(!c||!c.name)return;out.push({t,r,name:c.name,pid:+(c.pid||0)})});return out}
function fseVotes(){try{return JSON.parse(localStorage.getItem('dc_vlog')||'[]').length}catch(e){return 0}}
function fseMeHref(){return (typeof PROF!=='undefined'&&PROF&&PROF.nickname)?'u/'+encodeURIComponent(PROF.nickname):'me'}
function fseDone(box){const P=fsePicks(),n=fseVotes(),dnaOk=typeof DNA9_ON!=='undefined'&&DNA9_ON&&n>=(typeof DNA9_N!=='undefined'?DNA9_N:9)&&typeof dn9Run==='function';
 try{track('fs_done',{m:{pid:FS.pid,n:FS.n,picked:P.length,seed:!!FS.seed,v:n}})}catch(e){}
 const head=FS.seed?`닮은 배역 ${FS.n}곳,<br>다 골랐어요`:(FS.name&&!(DECK||[]).some(t=>t&&t._fst)?`${esc(typeof fsJo==='function'?fsJo(dnS(FS.name),'이','가'):dnS(FS.name))} 설 자리,<br>${FS.n}곳을 둘러봤어요`:(DECK||[]).some(t=>t&&t._fst)?`이번 덱 ${FS.n}곳을<br>둘러봤어요`:`${FS.n}곳을 다 골랐어요`);
 const cards=P.slice(0,8).map(p=>{const u=typeof hcImg==='function'?hcImg(p.name):(IMG['p:'+p.name]||'');return `<a class="fse-pk" href="#a/${encodeURIComponent(p.name)}"><span${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(dnS(p.name))}</b><small>${esc(chS(p.r.ch||''))} 역</small></a>`}).join('');
 const left=Math.max(0,(typeof DNA9_N!=='undefined'?DNA9_N:9)-n);
 const dnaBtn=`<button class="fse-b" data-act="fse-dna"><b>${dnaOk?'내 캐스팅 DNA 보기':'내 캐스팅 DNA 열기'}</b><small>${dnaOk?`고른 ${n}표로 취향을 읽어요`:`${left}표만 더 고르면 열려요`}</small></button>`;
 const B=[`<button class="fse-b" data-act="fse-actor"><b>좋아하는 배우로</b><small>그 배우가 후보인 배역부터</small></button>`,`<button class="fse-b" data-act="fse-work"><b>좋아하는 작품으로</b><small>그 작품의 판을 끝까지</small></button>`,dnaBtn,`<button class="fse-b" data-act="fse-me"><b>나 탭에서 내 기록</b><small>고른 배역과 최애를 한눈에</small></button>`];
 if(dnaOk){B.splice(2,1);B.unshift(dnaBtn)}
 box.innerHTML=`<div class="fse"><small class="fse-k">이번 덱 끝</small><h2>${head}</h2>
 ${cards?`<div class="fse-pks">${cards}</div>`:''}
 <div class="fse-nx" hidden><small>다음엔</small><div class="fse-nb"></div></div>
 <div class="fse-bs">${B.join('')}</div></div>`;
 /* 다음엔: 고른 배우의 다른 배역, 비슷한 작품 판(공개 정보만, next_moves) */
 const last=P.length?P[P.length-1].t:(DECK||[])[DECK.length-1];if(!last||typeof rpc!=='function')return;
 const pids=[...new Set(P.map(p=>p.pid).filter(Boolean))].slice(0,8),skip=[...new Set((DECK||[]).map(t=>t.id))].slice(0,60);
 rpc('next_moves',{p_tid:last.id,p_pids:pids,p_skip:skip}).then(async x=>{if(!x||!box.querySelector('.fse'))return;const C=[];
  try{if(x.actor&&x.actor.name&&typeof loadNames==='function')await loadNames([x.actor.name])}catch(e){}
  const po=tid=>{try{const t=(TOPICS||[]).find(y=>y.id===tid);return t?(t.vposter||t.poster||''):''}catch(e){return ''}},tt=tid=>{try{const t=(TOPICS||[]).find(y=>y.id===tid);return t?(t.title||''):''}catch(e){return ''}};
  if(x.actor&&x.actor.tid){const a=x.actor,u=typeof hcImg==='function'?hcImg(a.name):'';C.push(`<a class="fse-nc" href="#${esc(a.tid)}" data-k="actor"><span${u?` style="background-image:url('${esc(u)}')"`:''}></span><div><em>고른 배우의 다른 배역</em><b>${esc(dnS(a.name||''))}</b><small>${esc(tt(a.tid))} ${esc(chS(a.ch||''))} 역</small></div></a>`)}
  if(x.work&&x.work.tid){const w=x.work,u=po(w.tid);C.push(`<a class="fse-nc" href="#${esc(w.tid)}" data-k="work"><span class="po"${u?` style="background-image:url('${esc(u)}')"`:''}></span><div><em>비슷한 작품 판</em><b>${esc(tt(w.tid)||chS(w.ch||''))}</b><small>${w.gen?esc(w.gen)+' 장르':'같은 종류의 판'}</small></div></a>`)}
  const nx=box.querySelector('.fse-nx');if(!nx||!C.length)return;nx.querySelector('.fse-nb').innerHTML=C.join('');nx.hidden=false}).catch(()=>{})}
(function(){if(!FSE_ON||typeof fsDone!=='function')return;fsDone=function(box){fseDone(box)}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="fse-"],.fse a');if(!b)return;
 const a=b.dataset.act||('link_'+(b.dataset.k||'pk'));try{track('fse_go',{m:{k:a}})}catch(x){}
 if(b.tagName==='A'){try{fsEnd()}catch(x){}return}
 e.preventDefault();
 if(a==='fse-actor'){fsEnd();fsOpen('actor');return}
 if(a==='fse-work'){fsEnd();fsOpen('work');return}
 if(a==='fse-me'){fsEnd();hashGo(fseMeHref());return}
 if(a==='fse-dna'){fsEnd();if(typeof DNA9_ON!=='undefined'&&DNA9_ON&&fseVotes()>=(typeof DNA9_N!=='undefined'?DNA9_N:9)&&typeof dn9Run==='function'){dn9Run();return}
  hashGo('cast');try{toast(`${Math.max(1,(typeof DNA9_N!=='undefined'?DNA9_N:9)-fseVotes())}표만 더 고르면 내 캐스팅 DNA가 열려요`)}catch(x){}return}},true);
