/* ================= 12/20 David 승인 시안 20-3, 20-4: 이야기 탭을 한 장씩 넘기는 피드로 =================
   위: 칸 전환(전체, 내 최애, 소식). 가운데: 카드 한 장이 한 화면(위로 밀면 다음 장, scroll-snap). 아래: 이야기 남기기 한 곳
   카드: 판 이야기(talk_feed, IATK.d), 소식(news_feed, NW.d). 전체는 이야기 둘에 소식 하나씩 섞음
   상상 CF 광고판과 작품 제안판은 이 탭에서 뺌(상상 CF는 캐스팅 탭 VS 한판에, 제안판은 탐색으로: #props 화면은 그대로, 탐색 탭 소속)
   되돌리기 TK2_ON=false */
const TK2_ON=true;
/* 12/22 #100: 같은 작품, 같은 종류 기사를 3일 안에서 한 장으로 묶음(docs/rules/2026-12-22-news-group.md). 되돌리기 TK2_GRP=false */
const TK2_GRP=true;
const TK2={raw:null,f:(()=>{try{return sessionStorage.getItem('dc_tk2f')||'all'}catch(e){return 'all'}})(),key:'',i:0,fav:null,favAt:0};
const TK2_IC={talk:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',news:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>'};
const TK2_F=[['all','전체'],['fav','내 최애'],['news','소식']];
if(TK2_ON){try{const i=IA_TALK.indexOf('props');if(i>=0)IA_TALK.splice(i,1);if(!IA_EXP.includes('props'))IA_EXP.push('props')}catch(e){}}
function tk2On(){return TK2_ON&&document.body.classList.contains('ia-talk')&&location.hash.replace('#','')==='talk'&&!!document.getElementById('hub')}
function tk2Ago(a){const m=(Date.now()-new Date(a))/6e4;return m<60?Math.max(1,Math.round(m))+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전'}
async function tk2Data(){
 if(!IATK.d||Date.now()-IATK.at>60e3){try{IATK.d=await rpc('talk_feed',{lim:20})||[];IATK.lim=20;IATK.at=Date.now()}catch(e){IATK.d=IATK.d||[]}}
 if(!NW.d||Date.now()-NW.at>120e3||(TK2_GRP&&!TK2.raw)){try{const raw=await rpc('news_feed',{lim:40})||[];raw.forEach(x=>{x.title=nwDec(x.title);x.summary=x.summary&&nwDec(x.summary)});TK2.raw=raw.slice();NW.d=nwUniq(raw);NW.at=Date.now()}catch(e){NW.d=NW.d||[]}}
 /* 사진 없는 기사 배우: 모든 기사의 첫 배우를 먼저, 그다음 2~4번째. 이미 물어본 이름은 빼서 loadNames 한 번(38명)에 새 이름만 */
 try{const L=tk2NewsAll().filter(x=>!x.thumb),nm=[];for(let k=0;k<(TK2_GRP?4:1);k++)L.forEach(x=>{const n=(x.names||[])[k];if(n&&!(('p:'+n) in IMG)&&!nm.includes(n))nm.push(n)});if(nm.length&&typeof loadNames==='function')await loadNames(nm)}catch(e){}
 if(Date.now()-TK2.favAt>120e3){TK2.favAt=Date.now();const L=typeof favAll==='function'?favAll():[];let a=L.filter(x=>x.k==='a').map(x=>x.label),w=L.filter(x=>x.k!=='a').map(x=>x.label);
  if(typeof USER!=='undefined'&&USER){try{a=a.concat(((await rpc('my_fan_actors',{}))||[]).map(x=>x.name))}catch(e){}}
  TK2.fav={a:[...new Set(a.filter(Boolean))],w:[...new Set(w.filter(Boolean))]}}}
/* 묶는 기준: 같은 작품(topics의 wk, 없으면 lc.works의 정확히 같은 제목)이고 kind가 같고 pub이 서로 3일 안. 작품을 모르는 기사, 제목만 비슷한 기사는 묶지 않음 */
function tk2WkKey(x){const w=[...new Set((x.topics||[]).map(t=>t&&t.wk).filter(Boolean))].sort();if(w.length)return 'w:'+w.join('|');
 const t=[...new Set(((x.lc&&x.lc.works)||[]).map(v=>String(v||'').normalize('NFKC').trim()).filter(Boolean))].sort();return t.length?'t:'+t.join('|'):''}
/* 묶을 수 있는 기사(작품을 아는 기사)는 제목 중복 제거(nwUniq) 전 원본에서 가져와 언론사별로 모두 남기고, 작품을 모르는 기사는 지금처럼 nwUniq 결과만 */
function tk2NewsAll(){if(!TK2_GRP||!TK2.raw)return NW.d||[];const keep=new Set((NW.d||[]).map(x=>x.id));return TK2.raw.filter(x=>keep.has(x.id)||tk2WkKey(x))}
function tk2Src(s){return String(s||'').replace(/\s+on MSN$/i,'').trim()}
function tk2Group(L){const tm=x=>{const v=Date.parse(x.pub||'');return isNaN(v)?0:v};const S=L.map((x,i)=>({x,i})).sort((a,b)=>tm(b.x)-tm(a.x)||a.i-b.i);const G=[],open={};
 for(const {x} of S){const wk=TK2_GRP?tk2WkKey(x):'';const key=wk&&tm(x)?(x.kind||'')+'#'+wk:'';const g=key&&open[key];
  if(g&&tm(g.x)-tm(x)<=3*864e5){g.g.push(x);continue}
  const n={k:'n',x,g:[x]};G.push(n);if(key)open[key]=n}
 return G}
function tk2Names(c){return [...new Set((c.g||[c.x]).flatMap(y=>y.names||[]))]}
function tk2List(){const T=(IATK.d||[]).map(x=>({k:'t',x})),N=tk2Group(tk2NewsAll());const F=TK2.fav||{a:[],w:[]};
 const hasA=s=>F.a.some(n=>n&&String(s||'').includes(n)),hasW=s=>F.w.some(n=>n&&String(s||'').includes(n));
 if(TK2.f==='news')return N;
 if(TK2.f==='fav'){const seen=new Set();const ft=T.filter(({x})=>hasA(x.cand)||hasA(x.body)||hasW(x.title)).filter(({x})=>{if(seen.has(x.tid))return false;seen.add(x.tid);return true});
  const fn=N.filter(c=>tk2Names(c).some(n=>F.a.includes(n))||(c.g||[c.x]).some(y=>hasW(y.title)));const out=[];let a=0,b=0;while(a<fn.length||b<ft.length){if(a<fn.length)out.push(fn[a++]);if(b<ft.length)out.push(ft[b++])}return out}
 const out=[];let ti=0,ni=0;while(ti<T.length||ni<N.length){for(let j=0;j<2&&ti<T.length;j++)out.push(T[ti++]);if(ni<N.length)out.push(N[ni++])}return out}
function tk2Card({k,x,g,ph},i){
 if(k==='t'){const bg=x.poster?String(x.poster).replace(/\/w(92|154|185|342)\//,'/w500/'):'';
  return `<article class="tk2-c" data-act="tk2card" data-i="${i}" data-k="t" data-go="#${esc(x.tid)}/talk">${bg?`<i class="tk2-bg" style="background-image:url('${esc(bg)}')"></i>`:'<i class="tk2-bg tk2-nob"></i>'}
  <span class="tk2-ch">《${esc(x.title)}》${x.ch?` ${esc(chS(x.ch))} 역`:''}</span>
  <div class="tk2-tx">${x.cand?`<small>${esc(dnS(x.cand))} 지지</small>`:''}<b>${esc(x.body)}</b><i>${esc(x.nick||'익명')}, ${tk2Ago(x.at)}${+x.up?`, 공감 ${fmt(+x.up)}`:''}${+x.replies?`, 답글 ${fmt(+x.replies)}`:''}</i></div>
  <nav class="tk2-side"><a href="#${esc(x.tid)}/talk" aria-label="이 이야기 열기"><span>${TK2_IC.talk}</span>${+x.replies?fmt(+x.replies):'답글'}</a><a href="#${esc(x.tid)}" aria-label="이 판으로"><span>판</span>›</a></nav></article>`}
 const kn=NWK[x.kind]||'소식';if(ph===undefined)ph=x.thumb||((x.names||[]).map(n=>c2Ph(n)).find(Boolean)||'');
 const G=g||[x],srcs=[...new Set(G.map(y=>tk2Src(y.source)).filter(Boolean))],nms=tk2Names({x,g}).slice(0,4);
 const meta=G.length>1?`<small class="tk2-grp">${srcs.length>1?`언론사 ${fmt(srcs.length)}곳, 기사 ${fmt(G.length)}건`:`기사 ${fmt(G.length)}건`}</small>`:'';
 const ppl=G.length>1&&nms.length?`<small class="tk2-ppl">${nms.map(n=>esc(typeof dnS==='function'?dnS(n):n)).join(', ')}</small>`:'';
 return `<article class="tk2-c tk2-n" data-act="tk2card" data-i="${i}" data-k="n" data-id="${x.id}">${ph?`<i class="tk2-bg" style="background-image:url('${esc(ph)}')"></i>`:'<i class="tk2-bg tk2-nob"></i>'}
  <span class="tk2-ch">소식, ${esc(kn)}</span>
  <div class="tk2-tx">${meta}<b>${esc(x.title)}</b>${ppl}<i>${esc(tk2Src(x.source))}${x.pub?`, ${tk2Ago(x.pub)}`:''}</i></div>
  <nav class="tk2-side"><button data-act="tk2nw" data-id="${x.id}" aria-label="소식 보기"><span>${TK2_IC.news}</span>보기</button></nav></article>`}
/* 사진: 바로 앞 카드와 같은 사진이 이어지지 않게. 대표 기사 사진, 묶음 속 다른 기사 사진, 나온 배우 사진(c2Ph) 순 */
function tk2Photos(L){let prev='';for(const c of L){if(c.k==='t'){prev=c.x.poster?String(c.x.poster).replace(/\/w(92|154|185|342)\//,'/w500/'):'';continue}
  const G=c.g||[c.x],cand=[...new Set([c.x.thumb,...G.map(y=>y.thumb),...tk2Names(c).slice(0,4).map(n=>c2Ph(n))].filter(Boolean))];
  c.ph=TK2_GRP?(cand.find(p=>p!==prev)||''):(c.x.thumb||((c.x.names||[]).map(n=>c2Ph(n)).find(Boolean)||''));prev=c.ph}
 return L}
function tk2Paint(){const hub=document.getElementById('hub');if(!hub)return;let w=document.getElementById('tk2');
 if(!w){hub.insertAdjacentHTML('afterbegin',`<section id="tk2" class="tk2"><nav class="tk2-seg ds-well" role="tablist"></nav><div class="tk2-pg" tabindex="0"></div><div class="tk2-cnt"></div><button class="tk2-w" data-act="tk2w">이야기 남기기</button></section>`);w=document.getElementById('tk2');
  w.querySelector('.tk2-pg').addEventListener('scroll',tk2Idx,{passive:true});TK2.key=''}
 const seg=TK2_F.map(([k,l])=>`<button role="tab" data-act="tk2f" data-k="${k}" class="${k===TK2.f?'on':''}" aria-selected="${k===TK2.f}">${l}</button>`).join('');const s=w.querySelector('.tk2-seg');if(s.innerHTML!==seg)s.innerHTML=seg;
 const pgx=w.querySelector('.tk2-pg');if(pgx&&!pgx.firstElementChild)TK2.key='';/* 허브가 다시 그려져 새 칸이 비었으면 다시 채움 */
 const L=tk2Photos(tk2List());const key=TK2.f+'|'+L.map(c=>c.k+(c.x.id||c.x.tid+c.x.at)+(c.g&&c.g.length>1?'x'+c.g.length:'')+(c.k==='n'?'@'+(c.ph||''):'')).join(',');
 if(key!==TK2.key){TK2.key=key;const pg=w.querySelector('.tk2-pg');
  pg.innerHTML=L.length?L.map(tk2Card).join(''):`<div class="tk2-e"><b>${TK2.f==='fav'?'내 최애 배우나 작품 이야기가 아직 없어요':'아직 이야기가 없어요'}</b><p>${TK2.f==='fav'?'배우 페이지에서 팬이 되면 그 배우 이야기와 소식이 여기 모여요':'배역을 고른 뒤 이유를 한 줄 남겨 보세요'}</p><a class="ds-btn" href="#cast">캐스팅하러 가기</a></div>`;
  if(TK2.f!==TK2.lf){pg.scrollTop=0;TK2.i=0;TK2.lf=TK2.f}else pg.scrollTop=TK2.i*(pg.clientHeight||0);TK2.n=L.length}
 tk2Idx();tk2Fit()}
function tk2Idx(){const w=document.getElementById('tk2');if(!w)return;const pg=w.querySelector('.tk2-pg');const h=pg.clientHeight||1;TK2.i=Math.round(pg.scrollTop/h);
 const t=TK2.n?`${Math.min(TK2.i+1,TK2.n)} / ${TK2.n}${TK2.i===0&&TK2.n>1?', 위로 밀면 다음 장':''}`:'';const n=w.querySelector('.tk2-cnt');if(n.textContent!==t)n.textContent=t;
 const c=pg.querySelector(`.tk2-c[data-i="${TK2.i}"]`);const b=w.querySelector('.tk2-w');let l=!c?'캐스팅하러 가기':'이 판에 이야기 남기기';if(c&&c.dataset.k==='n'){const g=tk2NewsGo(c.dataset.id);l=g?g.l:'소식 자세히 보기'}if(b.textContent!==l)b.textContent=l}
function tk2Fit(){const w=document.getElementById('tk2');if(!w)return;const pg=w.querySelector('.tk2-pg');const tb=document.getElementById('tabbar');
 const r=tb&&tb.getBoundingClientRect();const bot=r&&r.height?Math.max(innerHeight-r.top,r.height)+26:108;const top=pg.getBoundingClientRect().top;const below=(w.querySelector('.tk2-cnt').offsetHeight||0)+(w.querySelector('.tk2-w').offsetHeight||0)+16;
 const h=Math.max(260,Math.round(innerHeight-top-bot-below));if(pg.style.height!==h+'px')pg.style.height=h+'px'}
function tk2NewsGo(id){const x=tk2NewsAll().find(y=>String(y.id)===String(id));if(!x)return null;const t=(x.topics||[]).find(t=>t&&t.id);if(t)return {h:t.id+'/talk',l:'이 작품 판에 이야기 남기기'};const n=(x.names||[])[0];if(n)return {h:'a/'+encodeURIComponent(n),l:jj(n,'이','가')+' 나온 소식, 팬들과 이야기하기'};return null}
function tk2News(id){const x=tk2NewsAll().find(y=>String(y.id)===String(id));if(!x||typeof nwSheet!=='function')return;nwSheet(x);
 const c=tk2Group(tk2NewsAll()).find(c=>c.x===x);if(!c||c.g.length<2)return;const pan=document.querySelector('.nw-sheet .nw-pan');if(!pan)return;
 /* 묶인 기사는 언론사별 원문(반드시 go 경유, 클릭 기록) */
 const gu=y=>`${SB_URL}/functions/v1/go?p=news&k=news&u=${encodeURIComponent(y.url)}&s=${encodeURIComponent(SID)}&pg=talk`;
 const o=pan.querySelector('.nw-orig');const h=`<div class="nw-acts tk2-srcs"><small>언론사별 원문 ${fmt(c.g.length)}건</small>${c.g.filter(y=>y.url).map(y=>`<a class="tk2-sl" href="${esc(gu(y))}" target="_blank" rel="noopener"><b>${esc(tk2Src(y.source)||'외부 사이트')}</b><span>${esc(y.title)}</span></a>`).join('')}</div>`;
 if(o)o.outerHTML=h;else pan.insertAdjacentHTML('beforeend',h);try{track('tk2_grp_open',{m:{id:x.id,n:c.g.length}})}catch(e){}}
let TK2_LD=0;
function tk2Tick(){const on=tk2On();document.documentElement.classList.toggle('tk2on',on);if(!on)return;
 if(Date.now()-TK2_LD>30e3){TK2_LD=Date.now();tk2Data().then(()=>tk2On()&&tk2Paint())}
 if(IATK.d||NW.d)tk2Paint()}
if(TK2_ON){setInterval(tk2Tick,700);addEventListener('resize',()=>tk2On()&&tk2Fit())}
addEventListener('click',e=>{if(!TK2_ON)return;
 const f=e.target.closest('[data-act="tk2f"]');if(f){e.preventDefault();TK2.f=f.dataset.k;try{sessionStorage.setItem('dc_tk2f',TK2.f)}catch(x){}tk2Paint();try{track('tk2_f',{m:{k:TK2.f}})}catch(x){}return}
 const wb=e.target.closest('[data-act="tk2w"]');if(wb){e.preventDefault();const c=document.querySelector(`#tk2 .tk2-c[data-i="${TK2.i}"]`);try{track('tk2_write',{m:{k:c?c.dataset.k:'none'}})}catch(x){}
  if(!c){hashGo('cast');return}if(c.dataset.k==='n'){const g=tk2NewsGo(c.dataset.id);if(g){hashGo(g.h)}else tk2News(c.dataset.id);return}hashGo(c.dataset.go.replace(/^#/,''));return}
 const nb=e.target.closest('#tk2 [data-act="tk2nw"]');if(nb){e.preventDefault();tk2News(nb.dataset.id);return}
 const card=e.target.closest('#tk2 .tk2-c');if(card&&!e.target.closest('a,button')){e.preventDefault();if(card.dataset.k==='n'){tk2News(card.dataset.id)}else hashGo(card.dataset.go.replace(/^#/,''));try{track('tk2_open',{m:{k:card.dataset.k}})}catch(x){}}},true);
/* 작품 제안판은 탐색으로: "열린 판 모두 보기" 시트 맨 아래 입구 */
document.addEventListener('click',e=>{if(!TK2_ON||!e.target.closest('[data-act="c2allsh"]'))return;
 setTimeout(()=>{const b=document.querySelector('#dSheet .dsh-b');if(b&&!b.querySelector('.tk2-pp'))b.insertAdjacentHTML('beforeend','<a class="tk2-pp" href="#props" data-act="dshx"><b>보고 싶은 작품이 없나요?</b><span>작품 제안판에 올리면 공감이 모인 작품부터 판이 열려요 ›</span></a>')},60)});
