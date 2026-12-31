/* ================= 12/3 사이트 구조 개편 (시안 "사이트 구조 개편") =================
   1) 탭 7개를 "하는 일" 4개로: 캐스팅(홈, 배역 카드 투표 + VS 한판 + 촉), 탐색(작품, 배우, 배역, 랭킹), 이야기(토론, 상상 CF, 작품 제안판, 결산), 나
   2) 첫 세션: 홈은 배역 카드 한 장. 결과 화면에는 "옆으로 한 칸"과 "깊이 한 칸" 두 버튼만 크게
   3) 처음 온 사람(비로그인)은 표 수에 따라 단계적으로: 3표에 VS 한판, 10표에 촉. 이야기와 나는 3표 전까지 흐리게(누르면 열림)
   기존 화면은 지우지 않고 자리만 옮김. 옛 주소(#hub, #actors, #types 등)는 그대로 동작 */
const IAIC={
 cast:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="12" height="16" rx="2"/><path d="M9 3h10a2 2 0 0 1 2 2v12"/></svg>',
 exp:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
 talk:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>'};
const IA_CAST=['deck','vs','pm','cf','league'],IA_EXP=['explore','topic','actors','types','rank'],IA_TALK=['hub','props','report','season','recap'];
function iaVotes(){if(USER&&PROF)return 99;let n=0;try{n=+localStorage.getItem('dialVotes')||0}catch(e){}try{n=Math.max(n,(typeof pend==='function'?pend():[]).length)}catch(e){}return n}
navItems=function(){const v=curView(),me=PROF?'#u/'+encodeURIComponent(PROF.nickname):'#me',pg=v==='page'&&PAGE,
 myPage=pg&&((PAGE.kind==='u'&&PROF&&PAGE.nick===PROF.nickname)||PAGE.kind==='me'),unread=(typeof NOTICES!=='undefined'&&NOTICES?NOTICES.filter(x=>!x.read).length:0);
 const talk=IA_TALK.includes(v)||(pg&&PAGE.kind==='u'&&!myPage);
 return [['#','캐스팅',IAIC.cast,IA_CAST.includes(v)||(pg&&PAGE.kind==='cfv')],['#explore','아카이브',IAIC.exp,IA_EXP.includes(v)||(pg&&PAGE.kind==='a')],['#talk','이야기',IAIC.talk,talk],[me,USER?(PROF||!window.__profOk?'나':'닉네임'):'로그인',IC.user,myPage,unread]]};
(function(){const f=renderTabbar;renderTabbar=function(){f.apply(this,arguments);const n=iaVotes();
 ['#tabbar','#gnav'].forEach(sel=>document.querySelectorAll(sel+' a').forEach((a,i)=>a.classList.toggle('ia-dim',false)));iaSeg()}})();
/* 주소: 홈은 캐스팅(배역 카드), #talk은 이야기(캐스트버스에서 이야기 칸만) */
(function(){const f=navSpecial;navSpecial=function(h){
 document.body.classList.toggle('ia-talk',h==='talk'||h==='hub');
 if(!h||h==='home')return f('cast');
 if(h==='talk'||h==='hub'){f('');talkMount();return}
 return f(h)}})();
/* ---- 위쪽 유리 칸 고르기: 캐스팅과 탐색 안의 세부 화면 ---- */
const IA_SEG={cast:[['#cast','배역 투표','deck',0],['#vs','VS 한판','vs',0],['#pm','촉','pm',0],['#league','리그','league',0]],exp:[['#explore','작품','explore',0],['#actors','배우','actors',0],['#types','배역','types',0],['#rank','랭킹','rank',0]]};
function iaSeg(){const v=curView(),grp=['deck','vs','pm','league'].includes(v)?'cast':['explore','actors','types','rank'].includes(v)?'exp':null;let el=document.getElementById('iaSeg');
 document.body.classList.toggle('ia-seg',!!grp);if(!grp){if(el)el.hidden=true;return}
 if(!el){el=document.createElement('nav');el.id='iaSeg';el.setAttribute('aria-label','세부 화면');document.body.appendChild(el)}
 const n=iaVotes(),L=IA_SEG[grp].filter(x=>n>=x[3]);
 const html=L.map(([h,l,k])=>`<a href="${h}" class="${v===k?'on':''}"${v===k?' aria-current="page"':''}>${l}</a>`).join('')/* 12/13 David: 표 수로 여는 잠금 없앰(처음 온 사람도 모든 칸) */;
 if(el.innerHTML!==html)el.innerHTML=html;el.hidden=false}
/* ---- 이야기 탭: 맨 위 "지금 이야기"(여러 판의 근거 한마디와 토론), 아래로 상상 CF, 작품 제안판, 결산 ---- */
const IATK={d:null,at:0};
async function talkMount(){const want=(IATK.n||6)>12?40:20;/* 12/11: 더 보기로 20개를 넘기면 서버 상한 40까지 다시 받음 */if(!IATK.d||Date.now()-IATK.at>60e3||(IATK.lim||20)<want){try{IATK.d=await rpc('talk_feed',{lim:want})||[];IATK.lim=want;IATK.at=Date.now();IATK.err=0}catch(e){IATK.d=IATK.d||[];IATK.err=1}}
 const box=document.getElementById('hub');if(!box||!document.body.classList.contains('ia-talk'))return;
 const L=IATK.d||[],ago=a=>{const m=(Date.now()-new Date(a))/6e4;return m<60?Math.max(1,Math.round(m))+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전'};
 const h=`<section class="tk-feed" id="tkFeed"><header><small>이야기</small><h2>지금 이야기</h2><p>표를 준 이유와 캐스팅 토론이 모이는 곳이에요</p></header>
 ${L.length?L.slice(0,IATK.n||6).map(x=>{if(!x.poster){const tt=(TOPICS||[]).find(t=>t.id===x.tid);x.poster=tt&&typeof tPoster==='function'?tPoster(tt)||'':''}return x}).map(x=>`<a class="tk-it" href="#${esc(x.tid)}/talk"><span class="tk-po"${x.poster?` style="background-image:url('${esc(String(x.poster).replace(/\/w(92|154|185)\//,'/w342/'))}')"`:''}></span><span class="tk-tx"><small>《${esc(x.title)}》${x.ch?` ${esc(chS(x.ch))} 역`:''}${x.cand?`, ${esc(dnS(x.cand))} 지지`:''}</small><b>${esc(x.body)}</b><i>${esc(x.nick||'익명')} ${ago(x.at)}${+x.up?`, 공감 ${fmt(+x.up)}`:''}${+x.replies?`, 답글 ${fmt(+x.replies)}`:''}</i></span></a>`).join(''):'<p class="hb-e">아직 이야기가 없어요. 투표한 판에서 이유를 한 줄 남겨 보세요</p>'}
 ${L.length>(IATK.n||6)?`<button class="tk-more" data-act="tkmore">이야기 더 보기</button>`:''}<a class="tk-go" href="#">배역 투표하고 이유 남기기 ›</a></section>`;
 const o=box.querySelector('#tkFeed');if(o)o.outerHTML=h;else box.insertAdjacentHTML('afterbegin',h)}
(function(){const f=hubRender;hubRender=function(){const r=f.apply(this,arguments);if(document.body.classList.contains('ia-talk'))talkMount();return r}})();
addEventListener('hashchange',()=>{const h=location.hash.slice(1);document.body.classList.toggle('ia-talk',h==='talk'||h==='hub');setTimeout(iaSeg,30)});
/* ---- 결과 화면: 다음 한 걸음, 딱 두 개 ---- */
(function(){const f=renderDoneC;renderDoneC=async function(box,t){const r=await f.apply(this,arguments);try{iaNext(box,t)}catch(e){}try{hcShareBtn(box,t)}catch(e){}return r}})();
/* 12/7 David: 내 캐스팅 결과에서 바로 공유(팀 카드, 득표 없이 내가 고른 배우만) */
let HCSH=null;
function hcShareBtn(box,t){const tt=box.querySelector('.hc .mp-tt');if(!tt||tt.querySelector('.hc-sh'))return;const S=t.roles.map(hcRoleStat).filter(Boolean);if(!S.length)return;HCSH={tid:t.id,title:t.title,rows:S.map(s=>({ch:chS(s.r.ch||''),name:shNm(s.mine.name),rid:+s.r.id,raw:s.mine.name,orig:s.r.orig}))};tt.insertAdjacentHTML('beforeend',`<button class="hc-sh" data-act="hcshare" aria-label="내 캐스팅 공유"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>내 캐스팅 공유</button>`)}
document.addEventListener('click',e=>{if(e.target.closest('[data-act="hcshare"]')&&HCSH){e.preventDefault();e.stopPropagation();track&&track('hc_share',{t:HCSH.tid});shOpen('team',HCSH)}},true);
/* 12/17 밤 David: 결과 화면 "다음엔" 2x2 하나로(예전 다음 한 걸음, 이어서 고르기, 결과와 토론방, 다음 작품을 합침).
   고르기 세 칸은 판에서 고른 것의 세 요소(배우, 배역, 작품) 중 무엇을 따라갈지, 네 번째는 고르기를 멈추고 이 판 이야기.
   갈 곳은 next_moves(354, 공개 정보만)가 서로 다른 판으로 줌. 갈 곳이 없는 칸은 숨김 */
const IAN={};
function iaTop(tid){const d=(typeof DECK!=='undefined'?DECK:[]).find(x=>x.id===tid)||(typeof TOPICS!=='undefined'?TOPICS:[]).find(x=>x.id===tid);return d||null}
function iaHref(tid){const i=(typeof DECK!=='undefined'?DECK:[]).findIndex(d=>d.id===tid);return i>=0?`href="#" data-act="dk-goto" data-i="${i}"`:`href="#${esc(tid)}"`}
function iaPo(tid){const d=iaTop(tid);if(!d)return '';try{return d.vposter||d.poster||(typeof shPoster==='function'?shPoster(d):'')||''}catch(e){return ''}}
function iaTitle(tid){const d=iaTop(tid);if(!d)return '';const v=typeof verLabel==='function'?verLabel(d.cat):'';return `《${d.title}》${v?' '+v:''}`}
function iaCard(k,lab,main,sub,href,img){return `<a class="ia-c ia-${k}" ${href} data-k="${k}">${img?`<span class="ia-ph" style="background-image:url('${esc(img)}')"></span>`:''}<span class="ia-tx"><em>${lab}</em><b>${main}</b><small>${sub}</small></span></a>`}
function iaPaint(hc,t,x){const nb=hc.querySelector('.ia-next .ia-nb');if(!nb)return;const C=[];
 if(x&&x.actor){const a=x.actor,u=typeof hcImg==='function'?hcImg(a.name):'';C.push(iaCard('actor','이 배우 다른 배역도',esc(dnS(a.name)),`${esc(iaTitle(a.tid))} ${esc(chS(a.ch||''))} 역`,iaHref(a.tid),u||iaPo(a.tid)))}
 if(x&&x.role){const r=x.role,why=r.rtype?`${esc(chS(r.like||''))}${jj(chS(r.like||''),'과','와').slice(chS(r.like||'').length)} 같은 결`:(r.tag?`${esc(chS(r.like||''))}처럼 '${esc(r.tag)}'`:'');C.push(iaCard('role','닮은 배역 더',`${esc(chS(r.ch||''))} 역`,`${esc(iaTitle(r.tid))}${why?'<br>'+why:''}`,iaHref(r.tid),iaPo(r.tid)))}
 if(x&&x.work){const w=x.work;C.push(iaCard('work','비슷한 작품 판',esc(iaTitle(w.tid)||chS(w.ch||'')),w.gen?`${esc(w.gen)} 장르`:'같은 종류의 판',iaHref(w.tid),iaPo(w.tid)))}
 C.push(iaCard('talk','이 판 이야기','왜 이 배우일까','다른 팬들의 이유와 이야기',`href="#${esc(t.id)}/talk"`,''));
 nb.innerHTML=C.join('');nb.classList.toggle('n3',C.length===3);nb.classList.toggle('n2',C.length<=2);
 try{track('ia_next_view',{t:t.id,m:{k:C.length,a:!!(x&&x.actor),r:!!(x&&x.role),w:!!(x&&x.work)}})}catch(e){}}
function iaNext(box,t){const hc=box.querySelector('.hc');if(!hc||hc.querySelector('.ia-next'))return;const at=hc.querySelector('.mp-type')||hc.querySelector('.mp-tt');if(!at)return;
 /* 예전 칸들은 걷어 냄: 이어서 고르기 목록(#hcRel, 서버 추가 함수들은 이 칸이 없으면 쉼)과 결과와 토론방, 다음 작품 버튼 */
 hc.querySelectorAll('#hcRel,.hc-go').forEach(e=>e.remove());
 at.insertAdjacentHTML('afterend',`<div class="ia-next"><small>다음엔</small><div class="ia-nb"><span class="ia-ld"></span><span class="ia-ld"></span><span class="ia-ld"></span><span class="ia-ld"></span></div></div>`);
 const S=t.roles.map(hcRoleStat).filter(Boolean),pd=(typeof pend==='function'?pend():[]);
 const pids=[];S.forEach(s=>{let p=+(s.mine.pid||0);if(!p){const q=pd.find(z=>z.rid===s.r.id);if(q&&q.pid)p=+q.pid}if(p&&!pids.includes(p))pids.push(p)});
 const skip=[...new Set(pd.map(p=>p.tid).filter(x=>x&&x!==t.id))].slice(0,60),key=t.id+'|'+pids.join(',');
 const go=IAN[key]||(IAN[key]=rpc('next_moves',{p_tid:t.id,p_pids:pids,p_skip:skip}).catch(()=>null));
 go.then(async x=>{try{const nm=x&&x.actor?[x.actor.name]:[];if(nm.length&&typeof loadNames==='function')await loadNames(nm)}catch(e){}iaPaint(hc,t,x);iaTalkPv(hc,t)})
 try{iaRoles(hc,t)}catch(e){}}
/* 12/17 밤 David: 결과는 이 화면에서 끝내고(숫자), 이야기 칸은 사람의 이유만.
   ① 내가 고른 배역 줄을 누르면 그 배역 후보 전체 순위 시트(내가 고른 배역만, 해자 T2 "내가 고른 배역 결과")
   ② 배역 줄 아래 이유 칩 한 번 탭: 로그인은 이 판 이야기에 한 줄(post_talk, 그 배역과 후보에 붙음), 게스트는 기록만(why_pick)
   ③ 이 판 이야기 칸에 글 수와 공감 1위 한 줄 미리보기 */
const IA_WHY=[['원작 이미지','원작 이미지와 닮아서'],['연기 결','연기 결이 이 배역과 맞아서'],['신선함','새 얼굴로 보고 싶어서'],['그냥 최애','그냥 최애라서']];
function iaWhyGet(rid){try{return localStorage.getItem('dc_whyr_'+rid)||''}catch(e){return ''}}
function iaRoles(hc,t){const rows=[...hc.querySelectorAll('.mp-roles > .mr')];if(!rows.length)return;
 t.roles.forEach((r,i)=>{const el=rows[i];if(!el||el.classList.contains('skip')||el.dataset.iar)return;const s=hcRoleStat(r);if(!s)return;el.dataset.iar='1';
  el.setAttribute('role','button');el.setAttribute('tabindex','0');el.dataset.act='ia-rank';el.dataset.rid=r.id;el.setAttribute('aria-label',`${chS(r.ch)} 역 후보 전체 순위 보기`);
  el.insertAdjacentHTML('beforeend','<i class="ia-more" aria-hidden="true">›</i>');
  const w=iaWhyGet(r.id);el.insertAdjacentHTML('afterend',`<div class="ia-why" data-rid="${r.id}"><small>${w?'내 이유':'왜 골랐어요?'}</small>${IA_WHY.map(([k])=>`<button data-act="ia-why" data-rid="${r.id}" data-k="${esc(k)}"${w===k?' class="on"':''}>${esc(k)}</button>`).join('')}</div>`)})}
function iaRankSheet(t,r){const s=hcRoleStat(r);if(!s)return;const G=!(typeof USER!=='undefined'&&USER&&typeof PROF!=='undefined'&&PROF);
 let cs=(r.cands||[]).filter(c=>!c.keep).map(c=>({...c,votes:+c.votes||0}));if(G&&s.mine&&!cs.some(c=>c.id===s.mine.id))cs.push({id:s.mine.id,name:s.mine.name,votes:0});
 if(G&&s.mine){const m=cs.find(c=>c.id===s.mine.id);if(m&&m.votes<(+s.mine.votes||0))m.votes=+s.mine.votes||0}
 cs.sort((a,b)=>b.votes-a.votes);const tot=cs.reduce((a,c)=>a+c.votes,0),few=tot<(typeof LOWN!=='undefined'?LOWN:5);
 const L=cs.map((c,i)=>{const me=s.mine&&c.id===s.mine.id,u=typeof hcImg==='function'?hcImg(c.name):'',p=tot?Math.round(c.votes/tot*100):0;
  return `<div class="ia-rk${me?' me':''}"><span class="n">${few?'':i+1}</span><span class="ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><span class="nm"><b>${esc(dnS(c.name))}</b>${me?'<em>내 픽</em>':''}<i style="--p:${p}%"></i></span><span class="v">${few?'':p+'%'}</span></div>`}).join('');
 dSheet(`${esc(chS(r.ch))} 역 후보 전체`,`<p class="ia-rk-h">《${esc(t.title)}》 ${few?(tot?'표가 모이는 중이에요':'첫 캐스팅을 남겨 보세요'):`지금까지 ${fmt(tot)}표`}</p>${L}`);try{track('ia_rank',{t:t.id,r:r.id})}catch(e){}}
async function iaWhy(t,rid,k){const r=t.roles.find(x=>x.id===rid),s=r&&hcRoleStat(r);if(!s)return;const ph=(IA_WHY.find(x=>x[0]===k)||[])[1];if(!ph)return;
 const prev=iaWhyGet(rid);try{localStorage.setItem('dc_whyr_'+rid,k)}catch(e){}
 document.querySelectorAll(`.ia-why[data-rid="${rid}"]`).forEach(b=>{b.querySelector('small').textContent='내 이유';b.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.k===k))});
 try{track('why_pick',{t:t.id,r:rid,c:s.mine.id>0?s.mine.id:null,m:{r:k,from:'result'}})}catch(e){}
 const LG=typeof USER!=='undefined'&&USER&&typeof PROF!=='undefined'&&PROF;
 if(!LG){toast('기억해 둘게요');return}
 if(prev){toast('이유를 바꿨어요');return}
 try{await rpc('post_talk',{tid:t.id,ck:null,rid,cid:s.mine.id>0?s.mine.id:null,parent:null,txt:`${dnS(s.mine.name)}, ${ph}`});toast('이 판 이야기에 남겼어요');IATP[t.id]=null;const hc=document.querySelector('#deck .hc');if(hc)iaTalkPv(hc,t)}catch(e){toast((e&&e.message)||'잠시 후 다시 눌러 주세요')}}
const IATP={};
async function iaTalkPv(hc,t){const c=hc.querySelector('.ia-c.ia-talk');if(!c)return;
 if(!IATP[t.id])IATP[t.id]=sb.from('v_thread').select('body,up',{count:'exact'}).eq('topic_id',t.id).is('parent_id',null).eq('hidden',false).order('up',{ascending:false}).limit(1).then(r=>({n:r.count||0,q:(r.data||[])[0]||null})).catch(()=>({n:0,q:null}));
 const x=await IATP[t.id];const b=c.querySelector('b'),sm=c.querySelector('small');if(!b||!sm)return;
 if(x.n){b.textContent=`이야기 ${fmt(x.n)}개`;sm.textContent=x.q&&x.q.body?`"${String(x.q.body).slice(0,40)}"`:'다른 팬들의 이유와 이야기'}else{b.textContent='아직 이야기 없음';sm.textContent='왜 이 배우인지 먼저 남겨 보세요'}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="ia-why"]');if(b){e.preventDefault();e.stopPropagation();const t=typeof curTopic==='function'&&curTopic();if(t)iaWhy(t,+b.dataset.rid,b.dataset.k);return}
 const m=e.target.closest('[data-act="ia-rank"]');if(m){e.preventDefault();const t=typeof curTopic==='function'&&curTopic();const r=t&&t.roles.find(x=>x.id===+m.dataset.rid);if(r)iaRankSheet(t,r)}},true);
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const m=e.target.closest&&e.target.closest('[data-act="ia-rank"]');if(m){e.preventDefault();m.click()}},true);
document.addEventListener('click',e=>{const a=e.target.closest('.ia-next a.ia-c');if(a&&typeof track==='function')track('ia_next',{m:{k:a.dataset.k}})},true);
setTimeout(()=>{renderTabbar()},0);
document.addEventListener('click',e=>{if(e.target.closest('[data-act="tkmore"]')){e.preventDefault();IATK.n=(IATK.n||6)+8;talkMount()}});
/* ---- 이야기 탭 "지금 소식"(12/6): newsfeed가 모은 캐스팅, 고사, 교체, 제작 공개, 예능 영상, 사건 사고를 요약으로. 밖으로 나가지 않고 시트에서 판과 배우로 안내, 원문은 작게 go 경유 ---- */
const NWK={cast:'캐스팅',decline:'출연 고사',replace:'배우 교체',press:'제작 공개',shoot:'촬영 소식',release:'공개 소식',award:'수상',variety:'예능 영상',incident:'사건 사고',etc:'소식'};
const NWF=[['','전체'],['fav','내 최애'],['cast','캐스팅'],['press','제작 공개'],['variety','예능 영상'],['incident','사건 사고']];
const NW={d:null,at:0,f:'',fav:null};
const nwDec=t=>String(t||'').replace(/&#(\d+);/g,(m,n)=>n==='183'?', ':String.fromCharCode(+n)).replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/[·—]/g,', ');
const nwBg=t=>{const s=nwDec(t).replace(/[^가-힣a-zA-Z0-9]/g,''),o=new Set();for(let i=0;i<s.length-1;i++)o.add(s.slice(i,i+2));return o};
function nwUniq(L){const out=[],bs=[];for(const x of L){x.title=nwDec(x.title);x.summary=x.summary&&nwDec(x.summary);const b=nwBg(x.title);if(bs.some(c=>{let n=0;b.forEach(g=>{if(c.has(g))n++});return n/Math.max(1,Math.min(b.size,c.size))>.4}))continue;bs.push(b);out.push(x)}return out}
const nwGroup=k=>k==='decline'||k==='replace'?'cast':k==='shoot'||k==='release'?'press':k;
async function newsMount(){const box=document.getElementById('hub');if(!box||!document.body.classList.contains('ia-talk'))return;
 if(!NW.d||Date.now()-NW.at>120e3){try{NW.d=nwUniq(await rpc('news_feed',{lim:40})||[]);NW.at=Date.now()}catch(e){NW.d=NW.d||[]}}
 if(NW.f==='fav'&&NW.fav===null){NW.fav=[];if(typeof USER!=='undefined'&&USER){try{NW.fav=((await rpc('my_fan_actors',{}))||[]).map(x=>x.name)}catch(e){}}}
 if(!document.body.classList.contains('ia-talk'))return;
 const all=NW.d||[];if(!all.length){const o=box.querySelector('#nwFeed');if(o)o.remove();return}
 const L=all.filter(x=>!NW.f?true:NW.f==='fav'?(x.names||[]).some(n=>NW.fav.includes(n)):nwGroup(x.kind)===NW.f);
 const ago=a=>{const m=(Date.now()-new Date(a))/6e4;return m<60?Math.max(1,Math.round(m))+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전'};
 const h=`<section class="nw-feed" id="nwFeed"><header><small>이야기</small><h2>지금 소식</h2><p>캐스팅, 제작 공개, 배우 소식을 짧게 모았어요</p></header>
 <div class="nw-chips">${NWF.map(([k,l])=>`<button data-act="nwf" data-k="${k}" class="${NW.f===k?'on':''}">${l}</button>`).join('')}</div>
 <div class="nw-list">${L.length?L.slice(0,NW.n||5).map(x=>`<button class="nw-it nw-${esc(nwGroup(x.kind))}" data-act="nwopen" data-id="${x.id}">${x.thumb?`<span class="nw-th" style="background-image:url('${esc(x.thumb)}')">${x.media==='yt'?'<i>▶</i>':''}</span>`:''}<span class="nw-tx"><em>${esc(NWK[x.kind]||'소식')}</em><b>${esc(x.title)}</b><small>${esc(x.source||'')}${x.pub?` ${ago(x.pub)}`:''}</small></span></button>`).join(''):`<p class="hb-e">${NW.f==='fav'?(typeof USER!=='undefined'&&USER?'내 최애 배우 소식이 아직 없어요':'로그인하고 최애 배우를 고르면 그 배우 소식만 모아 볼 수 있어요'):'이 종류 소식은 아직 없어요'}</p>`}</div>
 ${L.length>(NW.n||5)?`<button class="tk-more" data-act="nwmore">소식 더 보기</button>`:''}</section>`;
 const o=box.querySelector('#nwFeed');if(o)o.outerHTML=h;else{const t=box.querySelector('#tkFeed');if(t)t.insertAdjacentHTML('beforebegin',h);else box.insertAdjacentHTML('afterbegin',h)}}
function nwSheet(x){document.querySelector('.nw-sheet')?.remove();
 const tps=(x.topics||[]),nms=(x.names||[]).slice(0,4),go=`${SB_URL}/functions/v1/go?p=news&k=news&u=${encodeURIComponent(x.url)}&s=${encodeURIComponent(SID)}&pg=talk`;
 const d=document.createElement('div');d.className='nw-sheet';d.innerHTML=`<div class="nw-bd" data-act="nwclose"></div><div class="nw-pan" role="dialog" aria-label="소식 요약">
 <button class="nw-x" data-act="nwclose" aria-label="닫기">×</button>
 ${x.thumb?`<div class="nw-hero" style="background-image:url('${esc(x.thumb)}')"></div>`:''}
 <em class="nw-k">${esc(tk2Kind({k:'n',x}))}</em><h3>${esc(x.title)}</h3><small class="nw-src">${esc(x.source||'')}${x.pub?`, ${new Date(x.pub).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})}`:''}</small>
 ${x.summary?`<p class="nw-sum">${esc(x.summary)}</p>`:''}
 ${x.kind==='incident'?'<p class="nw-note">보도 내용 기준이에요. 확인되지 않은 내용은 단정하지 않아요</p>':''}
 ${tps.length?`<div class="nw-acts"><small>이 작품 캐스팅 판</small>${nwTpBtns(tps)}</div>`:''}
 ${nms.length?`<div class="nw-acts"><small>배우 페이지</small><div class="nw-ppl">${nms.map(n=>`<a class="nw-b" href="#a/${encodeURIComponent(n)}" data-act="nwclose">${esc(typeof dnS==='function'?dnS(n):n)}</a>`).join('')}</div></div>`:''}
 <div class="nw-acts nw-wk" hidden></div>
 <a class="nw-orig" href="${esc(go)}" target="_blank" rel="noopener">원문 보기 (${esc(x.source||'외부 사이트')})</a>
 ${tps.length?`<button class="nw-rep" data-act="nwrep" data-id="${x.id}">작품 연결이 틀렸어요</button>`:''}</div>`;
 document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));track&&track('news_open',{m:{id:x.id,k:x.kind}});nwWorks(x,d,tps)}
/* 12/6: 기사 속 작품('제목', 《제목》)을 찾아 작품 버튼을 붙임. 열린 판이 있으면 판으로, 없으면 작품 상세(TMDB). 제목이 정확히 같은 것만(비슷한 다른 작품을 잇지 않음) */
async function nwWorks(x,d,tps){const box=d.querySelector('.nw-wk');if(!box)return;
 /* 12/10 이슈 #35: 서버 연결 검증(link_check)을 거친 기사는 AI가 실제로 다룬다고 본 작품(lc.works)만 버튼을 붙이고 게임 기사는 버튼 없이. 검증 전 옛 기사는 예전 규칙(따옴표 속 제목) 그대로 */
 const lc=x.lc,ntw=v=>String(v||'').toLowerCase().replace(/[\s:\-'".,!?~《》「」『』‘’“”]/g,'');if(lc&&lc.medium==='game')return;const okw=lc?new Set((lc.works||[]).map(ntw)):null;if(okw&&!okw.size)return;
 const txt=(x.title||'')+' '+(x.summary||''),quoted=[...txt.matchAll(/[《「『‘']([^》」』’'"]{2,30})[》」』’']/g)].map(m=>m[1].trim());
 /* 12/11 David(라인의 법칙): 검증된 기사는 AI가 뽑은 기사 속 작품(lc.works)을 따옴표가 없어도 그대로 후보로. 검증 전 기사는 따옴표 속 제목 */
 const qs=[...new Set(okw?[...(lc.works||[]).map(v=>String(v).trim()),...quoted.filter(t=>okw.has(ntw(t)))]:quoted)].filter(t=>t&&!/^(AAA|MAMA|KBS|MBC|SBS)\b|\d{4}$|시상식|어워즈|상$/i.test(t)).slice(0,3);
 const nt=nwNt,have=(tps||[]).map(t=>t.title);
 const found=[],keys=new Set();
 for(const q of qs){if(have.some(h=>nwMatch(q,h)))continue;
  try{const look=qq=>Promise.all([rpc('work_search',{q:qq}).catch(()=>null),fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q:qq})}).then(r=>r.ok?r.json():[]).catch(()=>[])]);
   let [ws,tm]=await look(q);
   /* 시즌 숫자가 붙은 제목("시그널2", "지옥판사2")은 TMDB에 시즌 없는 제목으로 있어서 숫자를 떼고 한 번 더 찾음 */
   const q0=q.replace(/\s*(시즌\s*)?\d+$/,'');if(q0!==q&&q0.length>=2&&!((ws&&ws.topics)||[]).concat((ws&&ws.works)||[],Array.isArray(tm)?tm:[]).some(v=>nwMatch(q,v.title))){const [w2,t2]=await look(q0);ws={topics:((ws&&ws.topics)||[]).concat((w2&&w2.topics)||[]),works:((ws&&ws.works)||[]).concat((w2&&w2.works)||[])};tm=(Array.isArray(tm)?tm:[]).concat(Array.isArray(t2)?t2:[])}
   const tp=nwBest(q,(ws&&ws.topics)||[],t=>[t.title]);
   const w=nwBest(q,(ws&&ws.works)||[],v=>[v.title]),L=nwBest(q,Array.isArray(tm)?tm:[],v=>[v.title,v.orig]);
   const key=w&&w.key?w.key.split(':'):L?[L.m,L.id]:null,k=tp?'t'+tp.id:key?key.join(':'):'q'+nt(q);
   if(keys.has(k))continue;keys.add(k);
   if(tp||key||okw)found.push({q,tp,key,t:(tp&&tp.title)||(w&&w.title)||(L&&L.title)||''})}catch(e){if(okw)found.push({q})}}
 /* 같은 기사에서 다른 표기가 이미 작품을 찾았으면("지판사2"와 "지옥에서 온 판사2") 못 찾은 줄임말은 빼기 */
 for(let i=found.length-1;i>=0;i--){const f=found[i];if(!f.tp&&!f.key&&found.some(g=>g!==f&&(g.tp||g.key)&&(nwMatch(f.q,g.t)||nwMatch(f.q,g.q))))found.splice(i,1)}
 if(!found.length||!d.isConnected)return;
 box.innerHTML=`<small>작품</small>${found.map(f=>!f.tp&&!f.key?`<span class="nw-b nw-none" title="TMDB에 아직 등록되지 않은 작품이에요">《${esc(f.q)}》 작품 정보 준비 중</span>`:f.tp?`<a class="nw-b nw-b1" href="#${esc(f.tp.id)}" data-act="nwclose">《${esc(f.q)}》 ${esc(nwVer(f.tp)||'관련 캐스팅')} 보기 ›</a>`:`<button class="nw-b nw-b1" data-act="wk-open" data-m="${esc(f.key[0])}" data-id="${+f.key[1]}">《${esc(f.q)}》 작품 정보 ›</button>`).join('')}`;box.hidden=false}
/* 12/11 David(라인의 법칙 등 전수 점검): 기사 속 제목과 작품 제목 맞추기. 같은 제목 3점, 부제(콜론, 괄호, 줄표 뒤)나 시즌 숫자를 뺀 제목이 같으면 2점, 5글자 이하 줄임말(첫 글자가 같고 글자가 순서대로 들어 있음) 1점.
   예: "찐한 고백"과 "찐한 고백: 183Hz", "시그널2"와 "시그널", "나 홀로 집에 2"와 "나 홀로 집에 2: 뉴욕을 헤매다", "궁개꽃"과 "궁에는 개꽃이 산다", "지판사2"와 "지옥에서 온 판사". 앞부분만 같은 다른 작품("어벤져스"와 "어벤져스 2" 말고 "라이어"와 "라이어 게임")은 잇지 않고, 줄임말 규칙도 글자가 붙어서 들어 있으면 다른 작품으로 봄("007"과 "007 스카이폴", "도깨비"와 "도깨비 신부") */
function nwNt(v){return String(v||'').normalize('NFKC').toLowerCase().replace(/[\s:\-'".,!?~《》「」『』‘’“”·]/g,'')}
function nwMatch(q,t){const a=nwNt(q),b=nwNt(t);if(!a||!b)return 0;if(a===b)return 3;
 const a0=a.replace(/(시즌)?\d+$/,''),b0=b.replace(/(시즌)?\d+$/,'');if(a0&&a0===b0&&a0.length>=2)return 2;
 const base=v=>nwNt(String(v||'').normalize('NFKC').split(/\s*[:(]|\s+-\s+/)[0]);
 if(a.length>=3&&(base(t)===a||base(q)===b))return 2;
 const s=a0||a;if(s.length>=2&&s.length<=5&&s[0]===b[0]&&b.length>s.length&&!b.includes(s)&&b.length<=s.length*4){let i=0;for(const ch of b)if(ch===s[i])i++;if(i===s.length)return 1}
 return 0}
function nwBest(q,list,f){let best=null,bs=0;for(const x of list||[]){const sc=Math.max(...f(x).map(t=>nwMatch(q,t)));if(sc>bs){bs=sc;best=x}}return best}
document.addEventListener('click',e=>{if(e.target.closest('.nw-sheet [data-act="wk-open"]'))setTimeout(()=>document.querySelector('.nw-sheet')?.remove(),30)});
document.addEventListener('click',e=>{const a=e.target.closest('[data-act^="nw"]');if(!a)return;const k=a.dataset.act;
 if(k==='nwf'){e.preventDefault();NW.f=a.dataset.k;NW.n=5;newsMount()}
 else if(k==='nwmore'){e.preventDefault();NW.n=(NW.n||5)+8;newsMount()}
 else if(k==='nwopen'){e.preventDefault();const x=(NW.d||[]).find(y=>String(y.id)===a.dataset.id);if(x)nwSheet(x)}
 else if(k==='nwclose'){if(a.tagName!=='A')e.preventDefault();document.querySelector('.nw-sheet')?.remove()}
 else if(k==='nwrep'){e.preventDefault();nwReport(a)}});
/* 12/10 이슈 #35: 같은 작품의 판이 여럿이면(미국판, 일본판 등) 작품 버튼 하나에 권역판 라벨로 나눔 */
const NW_CAT={k2us:'미국판',us2k:'한국판',jp2k:'한국판',k2cn:'중국판',k2jp:'일본판',k2tw:'대만판',k2hk:'홍콩판',k2:'리메이크',wn:'실사화',ip2live:'실사화',bio:'전기 영화'};
/* 12/22 David: 투표는 원작이 아니라 가상 캐스팅 판에 대한 것이라 배역 투표 화면과 같은 판 이름을 붙임("《굿파트너》 미국판 투표하러 가기"). 판 이름이 없으면 "관련" */
function nwVer(t){const c=t&&(t.cat||((TOPICS||[]).find(x=>x.id===t.id)||{}).cat);return (c&&verLabel(c))||''}
function nwTpBtns(tps){const g=new Map();for(const t of tps){const k=t.wk||t.title;if(!g.has(k))g.set(k,[]);g.get(k).push(t)}
 return [...g.values()].map(L=>{const t0=L[0],any=L.some(t=>t.open);
  /* 12/11 David: 판 버튼 옆에 그 판 작품의 상세 정보도. 같은 제목의 다른 작품(애니와 실사 등)과 헷갈리지 않게 연도를 붙임 */
  const tm=String(t0.wk||'').match(/themoviedb\.org\/(movie|tv)\/(\d+)/),info=tm?`<button class="nw-b" data-act="wk-open" data-m="${tm[1]}" data-id="${+tm[2]}">《${esc(t0.title)}》${t0.y?`(${esc(t0.y)})`:''} 작품 정보 ›</button>`:'';
  if(L.length===1)return `<a class="nw-b nw-b1" href="#${esc(t0.id)}" data-act="nwclose">《${esc(t0.title)}》 ${esc(nwVer(t0)||'관련')} ${t0.open?'투표하러 가기':'투표 결과 보기'} ›</a>${info}`;
  return `<div class="nw-b nw-b1 nw-bg"><span>《${esc(t0.title)}》 관련 ${any?'투표하러 가기':'투표 결과 보기'}</span><span class="nw-vs">${L.map(t=>`<a href="#${esc(t.id)}" data-act="nwclose">${esc(nwVer(t)||NW_CAT[t.cat]||'판')} ›</a>`).join('')}</span></div>${info}`}).join('')}
/* 연결 오류 신고: 로그인 유저가 누르면 서버가 바로 연결을 끊고 회귀 테스트 세트에 남김 */
async function nwReport(a){if(typeof needLogin==='function'&&needLogin())return;
 if(a.dataset.on)return;a.dataset.on='1';
 try{await rpc('news_link_report',{p_id:+a.dataset.id});const x=(NW.d||[]).find(y=>String(y.id)===a.dataset.id);if(x){x.tids=[];x.topics=[]}
  const p=a.closest('.nw-pan');p?.querySelectorAll('.nw-acts').forEach(b=>{if(b.querySelector('small')?.textContent==='이 작품 캐스팅 판')b.remove()});
  a.textContent='고마워요. 연결을 끊었어요';a.disabled=true}catch(e){a.dataset.on='';a.textContent=String(e.message||'신고하지 못했어요').slice(0,40)}}
addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelector('.nw-sheet')?.remove()});
(function(){const f=talkMount;talkMount=async function(){const r=await f.apply(this,arguments);try{await newsMount()}catch(e){}return r}})();
/* 12/6 David 결정: 배우 페이지에는 그 배우 소식 제목만 보여 주고(인지), 요약은 이야기 탭 "지금 소식"에서 읽음(소비).
   VS 한판처럼 보여 주는 곳과 즐기는 곳을 나눔. 누르면 #talk로 옮기고 그 소식 시트를 바로 엶 */
async function acNewsMount(){const nm=PAGE&&PAGE.kind==='a'&&nmWho(PAGE.name);if(!nm)return;
 const hero=document.querySelector('.pg.actor .ahero, .ahero');if(!hero)return;
 let D=[];try{D=nwUniq(await rpc('news_feed',{lim:6,who:[nm]})||[])}catch(e){}
 if(!(PAGE&&PAGE.kind==='a'&&nmWho(PAGE.name)===nm))return;
 if(PAGE.died)D=D.filter(x=>x.kind!=='incident');NW.ac=D;const fx=new Set((NW.acf||[]).map(x=>String(x.id)));const L=D.filter(x=>!fx.has(String(x.id))).slice(0,3);document.getElementById('acNews')?.remove();if(!L.length)return;
 hero.insertAdjacentHTML('afterend',`<section id="acNews" class="ac-news"><header><b>${esc(dnS(nm))} 소식</b><a href="#talk" data-act="acnw-all">지금 소식에서 보기 ›</a></header>${L.map(x=>`<button class="ac-nw" data-act="acnw" data-id="${x.id}"><em>${esc(NWK[x.kind]||'소식')}</em><b>${esc(x.title)}</b><i aria-hidden="true">›</i></button>`).join('')}</section>`)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act="acnw"],[data-act="acnw-all"]');if(!a)return;e.preventDefault();
 NW.f='';NW.open=a.dataset.id||null;try{track&&track('ac_news',{m:{id:a.dataset.id||'all'}})}catch(x){}hashGo('talk')});
(function(){const f=newsMount;newsMount=async function(){const r=await f.apply(this,arguments);if(NW.open){const id=NW.open;NW.open=null;const x=(NW.d||[]).find(y=>String(y.id)===String(id))||(NW.ac||[]).find(y=>String(y.id)===String(id))||(NW.acf||[]).find(y=>String(y.id)===String(id));const el=document.getElementById('nwFeed');if(el)el.scrollIntoView({block:'start'});if(x)nwSheet(x)}return r}})();
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);try{acNewsMount()}catch(e){}return r}})();
/* ================= 12/6 David 결정: 배우 페이지 네 덩어리 =================
   1) 머리  2) 지금 이 배우(소식 줄, 투표 중 배역, 상상 CF 한 줄: 알리고 다른 탭으로 보냄)
   3) 알아보기(필모와 수상, 연기 결, 알고 계셨나요, 자주 함께한 배우: 페이지 안에서 읽음)
   4) 팬 공간(오늘의 응원, 덕심 배합표, 대표작 투표, 팬 토론: 팬이 아니면 접어 둠)
   여러 칸이 늦게 붙으므로 배우 페이지가 열려 있는 동안 자리만 맞춤(이미 맞으면 아무것도 안 함) */
const ACB=[['acB1','지금 이 배우',['#acNews','#dream','.cf-line']],['acB2','알아보기',['#cred','#rtAct','#trivia','#costar']],['acB3','팬 공간',['#fz','#dks','#bestw','.acols']]];
function acLayout(){const pg=document.querySelector('#page .pg.actor');if(!pg)return;if(pg.classList.contains('ap2pg'))return;/* 12/16 개편 시험 화면(live_ap2.js)은 자리를 따로 맞춤 */const hero=pg.querySelector('.ahero');if(!hero)return;
 if(!pg.querySelector('.ac-jump')){hero.insertAdjacentHTML('afterend',`<nav class="ac-jump" aria-label="배우 페이지 바로 가기">${ACB.map(([id,t])=>`<button data-act="acj" data-id="${id}">${t}</button>`).join('')}</nav>${ACB.map(([id,t])=>`<section id="${id}" class="acb"><h2 class="acb-h">${t}</h2></section>`).join('')}`)}
 /* 12/11 위키미디어 공용 사진 출처(작성자, 라이선스, 원본) */{const c=PAGE&&AMF[PAGE.name]&&AMF[PAGE.name].c;if(c&&!pg.querySelector('.ph-credit'))hero.insertAdjacentHTML('afterend',`<p class="ph-credit">사진: ${esc(c.by||'')}, ${esc(c.lic||'')}, <a href="${SB_URL}/functions/v1/go?p=commons&k=photo_credit&u=${encodeURIComponent(String(c.page||'').startsWith('https://commons.wikimedia.org/')?c.page:'https://commons.wikimedia.org/')}" target="_blank" rel="noopener nofollow">위키미디어 공용</a></p>`)}
 const fan=!!pg.querySelector('.ahero [data-act="follow"]:not(.buy)');
 for(const [id,,sels] of ACB){const box=pg.querySelector('#'+id);if(!box)continue;
  const want=sels.map(s=>pg.querySelector(s)).filter(Boolean),have=[...box.children].filter(e=>!e.matches('.acb-h,.acb-fold'));
  if(want.length!==have.length||want.some((e,i)=>have[i]!==e))want.forEach(e=>box.appendChild(e));
  if(id==='acB3'){box.classList.toggle('fold',!fan&&!box.dataset.open);if(!box.querySelector('.acb-fold'))box.querySelector('.acb-h').insertAdjacentHTML('afterend','<div class="acb-fold"><p>팬이 되면 오늘의 응원, 덕심 배합표, 대표작 투표, 팬 토론을 함께할 수 있어요</p><button class="b sm" data-act="acb-open">펼쳐 보기</button></div>')}
  box.hidden=!want.length}}
document.addEventListener('click',e=>{const j=e.target.closest('[data-act="acj"]');if(j){e.preventDefault();const b=document.getElementById(j.dataset.id);if(b)scrollTo({top:b.getBoundingClientRect().top+scrollY-70,behavior:'smooth'});return}
 const o=e.target.closest('[data-act="acb-open"]');if(o){e.preventDefault();const b=o.closest('.acb');if(b){b.dataset.open='1';b.classList.remove('fold')}}});
setInterval(()=>{if(typeof PAGE!=='undefined'&&PAGE&&PAGE.kind==='a')acLayout()},600);

/* "알고 계셨나요"에 확정된 소식(수상, 캐스팅 확정, 공개 확정)을 "새 소식"으로 앞에 넣음(person_news_facts 191). 누르면 지금 소식의 그 기사 요약으로.
   이렇게 들어간 기사는 머리 아래 소식 줄에서는 빼서 두 번 나오지 않게 함 */
(function(){const f=loadPersonTrivia;loadPersonTrivia=async function(pid,name){
 const nm=nmWho(name);let F=[];if(nm)try{F=await rpc('person_news_facts',{nm})||[]}catch(e){}
 if(!PAGE||PAGE.pid!==pid)return;F=F.slice(0,4);NW.acf=F.map(x=>x.item).filter(Boolean);
 await f.apply(this,arguments);if(!PAGE||PAGE.pid!==pid||!F.length)return;
 const box=$('#trivia');if(!box)return;
 if(!box.querySelector('.tv'))box.innerHTML=`<div class="tv"><div class="tv-h"><b>${esc(dnS(name))} 님에 대해 알고 계셨나요</b><small></small></div><div class="tv-row"></div></div>`;
 const row=box.querySelector('.tv-row'),ic=k=>TV_IC[k==='award'?'star':'film'];
 const dt=d=>{const x=new Date(d);return isNaN(x)?'':`${x.getMonth()+1}월 ${x.getDate()}일`};
 row.insertAdjacentHTML('afterbegin',F.map(x=>`<article class="tv-c tv-new"><i class="tv-i"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ic(x.kind)}"/></svg></i><em class="tv-nb">새 소식${dt(x.d)?', '+dt(x.d):''}</em><p>${esc(x.t)}</p>${x.item&&x.item.id?`<div class="tv-ls"><button class="tv-l hot" data-act="acnw" data-id="${+x.item.id}">지금 소식에서 보기</button></div>`:''}</article>`).join(''));
 const n=box.querySelector('.tv-h small');if(n)n.textContent=row.querySelectorAll('.tv-c').length+'개';box.hidden=false;
 const ids=new Set(NW.acf.flatMap(x=>[x.id,...(x.dups||[])]).map(String));document.querySelectorAll('#acNews .ac-nw').forEach(b=>{if(ids.has(b.dataset.id))b.remove()});
 const s=document.getElementById('acNews');if(s&&!s.querySelector('.ac-nw'))s.remove()}})();
