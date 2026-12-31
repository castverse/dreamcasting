/* ===== 12/21 David 결정(시안 22, 첫 화면 A안): 캐스팅 결과 화면을 첫 화면 문법으로, 스크롤 없음 =====
   1) 첫 화면: 원작 포스터 전체 + 내 캐스팅(배우 사진 누르면 배우 페이지) + 지금 한 줄 + 네 칸 + 공유, 다음 판 고르기
   2) 네 칸: 내 선택(배역별 카드와 이유), 모두의 선택(내가 고른 배역만 상위 4명, 해자 T2), 이야기(공감순 한마디, 작품 소식), 다음(배우, 배역, 작품 + 팬 광고판)
   칸 안 위쪽은 섬(누르면 첫 화면)과 칸 줄. 건너뛴 배역은 점선 칸을 누르면 그 배역으로 돌아감
   그리기는 live_home.js renderDoneC가 d4Render로 넘김(뒤에 붙는 share2의 "캐스팅 완성" 권유는 그대로). 되돌리기 D4_ON=false */
var D4_ON=true;
const D4={tid:null,pane:null,rid:0,box:null,nx:{},tk:{},nw:{},aff:{},liked:new Set(),seen:null};
const D4_P=[['me','내 선택','actor'],['all','모두의 선택','res'],['talk','이야기','talk'],['next','다음','next']];
const D4_I={next:'<path d="M9 5l7 7-7 7"/>',share:'<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>'};
const d4Ic=k=>D4_I[k]?`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D4_I[k]}</svg>`:rtIc(k);
const d4U=u=>String(u||'').replace(/'/g,'%27').replace(/"/g,'%22');
function d4Po(t){try{const T=(TOPICS||[]).find(x=>x.id===t.id)||t;return (typeof tPoster==='function'&&tPoster(T))||t.vposter||t.poster||(typeof c2GenPoster==='function'?c2GenPoster(T):'')||''}catch(e){return t.vposter||t.poster||''}}
/* 게스트: 서버는 표를 낸 사람에게만 득표를 주므로(가림) 체험 표 배역은 role_peek(상위 3명, 전체 수)로 받아 내 한 표를 더함. 아직 못 받은 배역은 unk */
function d4PkKey(s){return 'p'+s.r.id+':'+s.mine.id}
function d4S(t){return t.roles.map(hcRoleStat).filter(Boolean).map(s=>{/* 계정: 득표를 이미 받았으면 그대로, 아직 가려져 있으면(null) 역시 role_peek */const ad=s.r.mine!=null?0:1;if(!ad&&(s.r.cands||[]).some(c=>c.votes!=null))return s;const pk=D4[d4PkKey(s)];if(!pk||pk===1)return {...s,g:true,unk:true,tot:0,rank:0,share:0,topShare:0};
 const own=+s.mine.id>0,mv=(own?+pk.mine||0:0)+ad,L=(pk.top||[]).filter(x=>x.name!==s.mine.name).map(x=>({id:0,name:x.name,v:+x.v||0})),m={id:s.mine.id,name:s.mine.name,v:mv,me:true};
 const more=(pk.top||[]).length>=3&&L.length>=3&&mv<L[2].v,cs=[...L,m].sort((a,b)=>b.v-a.v||(b.me?1:0)-(a.me?1:0)),tot=(+pk.total||0)+ad;cs.forEach(c=>c.k=1+cs.filter(x=>x.v>c.v).length);if(more)m.k=0;
 return {...s,g:true,cs,m,tot,rank:more?9:m.k,share:mv/tot,topShare:cs[0].v/tot,top:cs[0]}})}
function d4Pid(s){let p=+(s.mine.pid||s.mine.person_id||0);if(!p)try{const q=pend().find(z=>z.rid===s.r.id);if(q&&q.pid)p=+q.pid}catch(e){}return p}
function d4Act(s){const p=d4Pid(s);return '#a/'+encodeURIComponent(s.mine.name+(p?'~'+p:''))}
/* 이 배역 후보 득표(게스트 체험 표 포함). 공동 순위는 같은 수로 */
function d4Rank(s){if(s.g)return {cs:s.cs||[],tot:s.tot,m:s.m,few:s.tot<(typeof LOWN!=='undefined'?LOWN:5)};const cs=(s.r.cands||[]).map(c=>({id:c.id,name:c.name,keep:c.keep,v:+c.votes||0}));let m=cs.find(c=>c.id===s.mine.id);if(!m){m={id:s.mine.id,name:s.mine.name,v:0};cs.push(m)}m.v=Math.max(m.v,+s.mine.votes||0);m.me=true;
 cs.sort((a,b)=>b.v-a.v||(b.me?1:0)-(a.me?1:0));const tot=cs.reduce((a,c)=>a+c.v,0);cs.forEach(c=>c.k=1+cs.filter(x=>x.v>c.v).length);return {cs,tot,m,few:tot<(typeof LOWN!=='undefined'?LOWN:5)}}
/* 표가 5표 이상 모인 배역만 1위와 견줌(12/23, 적을 때 순위 감추기) */
function d4Sum(t,S){const o=S.filter(s=>s.tot>=LOWN),n=o.filter(s=>s.rank===1).length;return {k:S.length,n:t.roles.length,o:o.length,same:n,first:S.every(s=>s.tot<2),unk:S.some(s=>s.unk)}}
function d4Line(t,S){const x=d4Sum(t,S);if(!x.k)return '아직 고른 배역이 없어요. 한 배역만 골라도 비교가 열려요';const a=x.k===x.n?'내 캐스팅 완성. ':`${x.n}역 중 ${x.k}역을 골랐어요. `;
 if(x.unk)return a.trim();if(!x.o)return a+(x.first?'이 판의 첫 캐스팅이에요':'다른 팬들의 표가 모이는 중이에요');if(x.o===1)return a+(x.same?'모두의 1위와 같은 선택이에요':'모두의 1위와는 다른 선택이에요');
 return a+(x.same===x.o?`<b>${x.o}역 모두</b> 모두의 1위와 같아요`:x.same?`<b>${x.o}역 중 ${x.same}역</b>이 모두의 1위와 같아요`:'모두와 다른, 나만의 캐스팅이에요')}
function d4Sub(t,S,k){const x=d4Sum(t,S);if(k==='me')return !x.k?'아직 비어 있어요':x.k===x.n?`${x.k}역 모두 골랐어요`:`${x.n}역 중 ${x.k}역 골랐어요`;
 if(k==='all')return !x.k?'고르면 열려요':x.unk?'배역별 순위 보기':!x.o?(x.first?'첫 캐스팅이에요':'표가 모이는 중'):x.same?`1위와 같은 배역 ${x.same}개`:'1위와 다른 선택';
 if(k==='talk'){const a=D4.tk[t.id],b=(D4.nw[t.id]||[]).length;return !a||a.err?'왜 이 배우일까':a.n?`한마디 ${fmt(a.n)}개${b?`, 소식 ${b}개`:''}`:b?`소식 ${b}개`:'아직 한마디 없음'}
 const m=D4.nx[d4Key(t,S)];return m&&m.actor?`${dnS(m.actor.name)}의 다른 배역`:m&&m.role?'닮은 배역 더':'이어서 고를 판'}
function d4Tile(t,r,S,i){const s=S.find(x=>x.r===r);if(!s)return `<button type="button" class="d4-t no" data-act="d4-pick" data-i="${i}" aria-label="${esc(chS(r.ch))} 역 고르기"><b>고르기</b><small>${esc(chS(r.ch))} 역</small></button>`;
 const u=hcImg(s.mine.name);return `<a class="d4-t" href="${esc(d4Act(s))}" data-d4a="1" aria-label="${esc(dnS(s.mine.name))} 배우 페이지"><span class="d4-bg"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc(dnS(s.mine.name)[0])}</span><i class="d4-sh" aria-hidden="true"></i><span class="d4-nm"><b>${esc(dnS(s.mine.name))}</b><small>${esc(chS(r.ch))} 역</small></span></a>`}
function d4Btns(main,round){return `<div class="d4-bt">${round||''}${main}</div>`}
const d4Next='<button type="button" class="ds-btn" data-act="dk-nexttopic">다음 판 고르기</button>';
function d4Root(t,S){const po=d4Po(t),ver=verLabel(t.cat)||'',lf=new Date(t.closes_at)-Date.now(),dd=t.closes_at&&lf>0?(uncLong(t.closes_at)?'발표 전까지':lf<864e5?'오늘 마감':`${Math.ceil(lf/864e5)}일 남음`):'';
 return `<header class="d4-top"><nav aria-label="지나온 길"><button type="button" data-act="d4-home">‹ 캐스팅</button><i aria-hidden="true">›</i><b>${esc(t.title)}</b></nav><span>${[esc(ver),dd].filter(Boolean).join(', ')}</span></header>
 <div class="d4-hero"><a class="d4-po" href="#${esc(t.id)}" aria-label="${esc(t.title)} 판 페이지">${po?`<img src="${esc(po)}" alt="${esc(t.title)} 원작 포스터">`:`<em>${esc(t.title)}</em>`}<span>원작</span></a><div class="d4-cast n${Math.min(6,t.roles.length)}">${t.roles.slice(0,6).map((r,i)=>d4Tile(t,r,S,i)).join('')}</div></div>
 <div class="d4-hd"><h1>${esc(t.title)}</h1><p>${d4Line(t,S)}</p></div>
 <div class="d4-cells">${D4_P.map(([k,n,ic])=>`<button type="button" class="d4-c" data-act="d4-pane" data-k="${k}"><b>${n}${d4Ic(ic)}</b><small>${esc(d4Sub(t,S,k))}</small></button>`).join('')}</div>
 ${CS_ON&&S.length&&!document.body.classList.contains('op-lock')?csPhoneBtns(t):d4Btns(S.length?d4Next:'<button type="button" class="ds-btn" data-act="d4-pick" data-i="0">배역 고르러 가기</button>',S.length?`<button type="button" class="ds-btn round" data-act="hcshare" aria-label="내 캐스팅 공유">${d4Ic('share')}</button>`:`<button type="button" class="ds-btn round" data-act="dk-nexttopic" aria-label="다음 판 고르기">${d4Ic('next')}</button>`)}`}
function d4Me(t,S){const ty=S.some(s=>s.unk)?null:hcType(S,HCL[t.id]||[]),ll=(D4.aff[t.id]||[]).concat(hcLinkLines(S,HCL[t.id]||[]))[0];
 return `<div class="d4-me n${Math.min(6,t.roles.length)}">${t.roles.slice(0,6).map((r,i)=>{const s=S.find(x=>x.r===r);if(!s)return d4Tile(t,r,S,i);const u=hcImg(s.mine.name),w=iaWhyGet(r.id);
  return `<div class="d4-mc"><a href="${esc(d4Act(s))}" data-d4a="1" aria-label="${esc(dnS(s.mine.name))} 배우 페이지"><span class="d4-bg"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc(dnS(s.mine.name)[0])}</span><i class="d4-sh" aria-hidden="true"></i></a><div><small>${esc(chS(r.ch))} 역${r.orig?`, 원작 ${esc(dnS(r.orig))}`:''}</small><b>${esc(dnS(s.mine.name))}</b><button type="button" class="ds-chip${w?' on':''}" data-act="d4-why" data-rid="${r.id}" aria-label="${esc(chS(r.ch))} 역, 고른 이유 ${w?'바꾸기':'고르기'}">${w?esc(w):'이유 고르기 +'}</button></div></div>`}).join('')}</div>
 ${ty?`<section class="d4-ty"><h2>${esc(ty.tag)}</h2><p>${esc(ty.say)}</p></section>`:''}${ll?`<p class="d4-ln">원작과의 연결고리: ${ll}</p>`:''}
 ${d4Btns(S.length?'<button type="button" class="ds-btn" data-act="hcshare">내 캐스팅 올리기</button>':'<button type="button" class="ds-btn" data-act="d4-pick" data-i="0">배역 고르러 가기</button>')}`}
function d4All(t,S){if(!S.length)return `<div class="d4-em"><h2>한 배역만 골라도 비교가 열려요</h2><p>내가 고른 배역의 순위를 여기서 볼 수 있어요</p></div>${d4Btns('<button type="button" class="ds-btn" data-act="d4-pick" data-i="0">배역 고르러 가기</button>')}`;
 let i=S.findIndex(s=>+s.r.id===+D4.rid);if(i<0)i=0;const s=S[i],chips=`<div class="d4-chips" role="group" aria-label="배역 고르기">${S.map((x,j)=>`<button type="button" class="ds-chip" data-act="d4-role" data-rid="${x.r.id}" aria-pressed="${j===i}">${esc(chS(x.r.ch))}</button>`).join('')}</div>`,nx=S[i+1],
  bt=d4Btns(nx?`<button type="button" class="ds-btn" data-act="d4-role" data-rid="${nx.r.id}">다음 배역 보기</button>`:'<button type="button" class="ds-btn" data-act="d4-pane" data-k="talk">다른 팬들의 이야기 보기</button>');
 if(s.unk)return `${chips}<div class="d4-em sm"><p>${D4[d4PkKey(s)]===1?'다른 팬들의 선택을 모으고 있어요':'지금은 순위를 불러오지 못했어요. 배역을 다시 눌러 주세요'}</p></div>${bt}`;
 const {cs,tot,m,few}=d4Rank(s),nm=esc(dnS(m.name));
 const L=cs.slice(0,4);if(!L.includes(m)){L.pop();L.push(m)}const mx=Math.max(1,cs[0].v),w=m.v-1,top=cs[0];
 const h=tot<2?`${nm}, 이 배역의 첫 캐스팅이에요`:m.k===1&&!few?(cs[1]&&cs[1].v===m.v?`${nm}, 지금 공동 1위예요`:`모두의 1위도 ${nm}${jj(dnS(m.name),'이에요','예요').slice(dnS(m.name).length)}`):w>0?`${nm}에게 함께 표를 준 팬 ${fmt(w)}명`:`${nm}, 내가 가장 먼저 알아봤어요`;
 const R=L.map(c=>{const u=hcImg(c.name);return `<div class="d4-r${c.me?' me':''}"><span class="d4-bg"${u?` style="background-image:url('${esc(u)}')"`:''}>${u?'':esc(dnS(c.name)[0])}</span><span class="d4-rt"><span><b>${c.v&&c.k&&!few?c.k+'위 ':''}${esc(dnS(c.name))}</b>${c.me?'<em>내 픽</em>':''}</span><i><u style="width:${Math.round(c.v/mx*100)}%"></u></i></span><strong>${few?'':`${Math.round(c.v/Math.max(1,tot)*100)}<small>%</small>`}</strong></div>`}).join('');
 return `${chips}
 <h2 class="d4-h">${h}</h2><div class="d4-rs">${R}</div>${!s.g&&!s.mine.keep&&cs.length>4?`<button type="button" class="ds-link d4-more" data-act="ia-rank" data-rid="${s.r.id}">후보 ${cs.filter(c=>!c.keep).length}명 모두 보기${few?'':`, 지금까지 ${fmt(tot)}표`}</button>`:''}
 ${S.length>1?`<section class="d4-same" hidden><span></span><b></b></section>`:''}
 ${bt}`}
function d4Talk(t){const a=D4.tk[t.id],N=D4.nw[t.id]||[],P=a&&a.q||[],x=N[0],av=x?(x.pic||[]).filter(n=>(x.names||[]).includes(n)).map(n=>[n,typeof c2Ph==='function'?c2Ph(n):'']).filter(y=>y[1]).slice(0,3):[];
 const post=c=>`<article class="d4-po2"><p>${esc(c.body)}</p><div><span>${esc(c.nickname||'익명')}${c.cand_name?`, ${esc(dnS(c.cand_name))} 지지`:c.role_ch?`, ${esc(chS(c.role_ch))} 역`:''}</span>${c.mine?`<span>공감 ${fmt(+c.up||0)}</span>`:`<button type="button" class="ds-chip${D4.liked.has(+c.id)?' on':''}" data-act="d4-like" data-id="${c.id}">공감 ${fmt(+c.up||0)}</button>`}</div></article>`;
 return `<div class="d4-tk"><div class="d4-sec"><h2>이 판의 한마디</h2>${a&&a.n?`<a href="#${esc(t.id)}/talk" data-d4w="1">${fmt(a.n)}개 모두 보기</a>`:''}</div>
 ${!a?'<div class="d4-ld"></div>':P.length?`<div class="d4-pl">${P.slice(0,x?2:4).map(post).join('')}</div>`:`<div class="d4-em sm"><p>${a.err?'한마디를 지금은 불러오지 못했어요':'아직 한마디가 없어요. 왜 이 배우인지 먼저 남겨 볼까요?'}</p></div>`}
 ${x?`<div class="d4-sec"><h2>이 작품 소식</h2><span>${N.length>1?`${N.length}개`:''}</span></div><button type="button" class="d4-nw" data-act="d4-news" data-id="${x.id}">${x.thumb||av.length?`<span class="d4-np">${x.thumb?`<i style="background-image:url('${esc(d4U(x.thumb))}')"></i>`:av.map(y=>`<i class="d4-bg" style="background-image:url('${esc(d4U(y[1]))}')"></i>`).join('')}</span>`:''}<span class="d4-nt"><b>${esc(x.title)}</b><small>${esc(x.source||'')}${x.pub&&typeof tk2Ago==='function'?`, ${tk2Ago(x.pub)}`:''}</small></span></button>`:''}</div>
 ${d4Btns(`<a class="ds-btn" href="#${esc(t.id)}/talk" data-d4w="1">한마디 남기기</a>`)}`}
function d4Nx(t,S){const x=D4.nx[d4Key(t,S)],C=[];const card=(k,a,b,c,href,img,face)=>`<a class="d4-n" ${href} data-d4n="${k}"><span class="${face?'d4-bg':'d4-np2'}"${img?` style="background-image:url('${esc(d4U(img))}')"`:''}></span><span class="d4-nt"><small>${a}</small><b>${b}</b>${c?`<span>${c}</span>`:''}</span><i aria-hidden="true">›</i></a>`;
 if(x&&x.actor){const a=x.actor,u=hcImg(a.name);C.push(card('actor','이 배우의 다른 배역',esc(dnS(a.name)),`${esc(iaTitle(a.tid))} ${esc(chS(a.ch||''))} 역`,iaHref(a.tid),u||iaPo(a.tid),!!u))}
 if(x&&x.role){const r=x.role,l=chS(r.like||'');C.push(card('role',l?`${esc(jj(l,'과','와'))} 닮은 배역`:'닮은 배역',`${esc(chS(r.ch||''))} 역`,esc(iaTitle(r.tid)),iaHref(r.tid),iaPo(r.tid)))}
 if(x&&x.work){const w=x.work;C.push(card('work',w.gen?`비슷한 작품, ${esc(w.gen)}`:'비슷한 작품',esc(iaTitle(w.tid)||chS(w.ch||'')),'',iaHref(w.tid),iaPo(w.tid)))}
 return `<div class="d4-ns">${x===undefined?'<div class="d4-ld"></div><div class="d4-ld"></div><div class="d4-ld"></div>':C.join('')||`<div class="d4-em sm"><p>${x===false?'이어지는 판을 지금은 불러오지 못했어요':'이어지는 판을 모두 봤어요. 새 판으로 넘어가 볼까요?'}</p></div>`}<div class="adslot d4-ad" hidden></div></div>${d4Btns(d4Next)}`}
function d4Pane(t,S){const po=d4Po(t),k=D4.pane;return `<button type="button" class="d4-isl" data-act="d4-pane" data-k="" aria-label="${esc(t.title)} 결과 첫 화면으로"><i data-round="1"${po?` style="background-image:url('${esc(d4U(po))}')"`:''}></i><b>${esc(t.title)}</b><small>첫 화면으로</small></button>
 <nav class="ds-seg d4-seg" aria-label="결과 칸">${D4_P.map(([p,n])=>`<button type="button" data-act="d4-pane" data-k="${p}"${p===k?' class="on" aria-current="page"':''}>${n}</button>`).join('')}</nav>
 <div class="d4-pn p-${k}">${k==='me'?d4Me(t,S):k==='all'?d4All(t,S):k==='talk'?d4Talk(t):d4Nx(t,S)}</div>`}
function d4Key(t,S){return t.id+'|'+S.map(d4Pid).filter(Boolean).join(',')}
/* 계정: 마지막 표까지 반영된 득표를 한 번 다시 받음(다 고른 판은 vote_deck 앞쪽에서 빠져 옛 숫자가 남음) */
async function d4Fresh(t){if(!USER||!t.roles.some(r=>r.mine!=null))return;try{const f=((await rpc('vote_deck',{lim:1,want:t.id}))||[])[0];if(f&&f.id===t.id&&f.roles.length===t.roles.length){t.roles=f.roles;t.seen=f.seen;t.done=f.done;if(D4.tid===t.id)d4Paint()}}catch(e){}}
/* 결과 화면을 보는 중에 게스트 계정이 생기면 표를 올리고 덱을 새로 받음: 그동안 화면을 붙잡고, 끝나면 같은 판 같은 칸으로 */
function d4Hold(fn){return async function(){const t=D4_ON&&DECKV&&!D4.hold&&!(typeof FS!=='undefined'&&FS.on)&&D4.box&&D4.box.querySelector(':scope>.d4')&&curTopic();
 if(!t||t.id!==D4.tid||DR<t.roles.length)return fn.apply(this,arguments);D4.hold=t;const free=setTimeout(()=>{if(D4.hold===t){D4.hold=null;renderDeck()}},12000);
 try{const r=await fn.apply(this,arguments);if(D4.hold===t){const i=DECK.findIndex(d=>d.id===t.id);if(i<0){DECK.unshift(t);DI=0}else{DECK[i]=t;DI=i}DR=t.roles.length;
   if(USER){const f=((await rpc('vote_deck',{lim:1,want:t.id}).catch(()=>null))||[])[0];if(f&&f.id===t.id&&f.roles.length===t.roles.length)t.roles=f.roles}}return r}
 finally{clearTimeout(free);if(D4.hold===t){D4.hold=null;renderDeck()}}}}
if(D4_ON){loadDeck=d4Hold(loadDeck);flushPending=d4Hold(flushPending);const rd=renderDeck;renderDeck=function(){if(D4.hold)return;return rd.apply(this,arguments)}}
window.addEventListener('click',e=>{if(D4.hold&&e.target.closest&&e.target.closest('[data-act="dk-nexttopic"],[data-act="dk-goto"],[data-act="d4-pick"],#tabbar a'))D4.hold=null},true);
/* 같은 내용이면 다시 그리지 않음(사진 깜빡임, 누르던 칸 끊김 방지) */
function d4Paint(){if(D4.hold)return;const t=curTopic(),box=D4.box;if(!t||t.id!==D4.tid||!box||!box.isConnected||DR<t.roles.length||!DECKV)return;const S=d4S(t);if(D4.pane==='all')S.forEach(s=>{if(s.unk)d4Peek(t,s)});const h=D4.pane?d4Pane(t,S):d4Root(t,S);let el=box.querySelector(':scope>.d4');
 if(!el){box.innerHTML='<div class="hc hcd d4"></div>';el=box.firstElementChild}if(el._h===h)return;el._h=h;el.innerHTML=h;el.classList.toggle('pn',!!D4.pane);
 if(D4.pane==='all')d4Same(t,S);if(D4.pane==='next'){const a=el.querySelector('.d4-ad');if(a&&t.cat&&typeof adServe==='function')adServe(a,'result',t.cat)}}
function d4Render(box,t){const S=d4S(t);D4.box=box;
 if(D4.tid!==t.id||!box.querySelector(':scope>.d4')){if(D4.tid!==t.id){D4.pane=null;D4.rid=0}D4.tid=t.id}
 if(D4.seen!==t.id){D4.seen=t.id;d4Fresh(t);track('result_view',{t:t.id,m:{v:4}})}
 HCSH=S.length?{tid:t.id,rid:+S[0].r.id,cid:+S[0].mine.id,title:t.title,rows:S.map(s=>({ch:chS(s.r.ch||''),name:shNm(s.mine.name),rid:+s.r.id,raw:s.mine.name,orig:s.r.orig}))}:null;
 d4Paint();d4Load(t,S)}
async function d4Peek(t,s){const k=d4PkKey(s);if(D4[k])return;if(D4['f'+k]>Date.now()-4000)return;D4[k]=1;const c=+s.mine.id>0?s.mine.id:((s.r.cands||[])[0]||{}).id;
 try{const r=await rpc('role_peek',{rid:+s.r.id,cid:c});if(!r)throw 0;try{await loadNames((r.top||[]).map(x=>x.name))}catch(e){}D4[k]=r}catch(e){D4[k]=0;D4['f'+k]=Date.now()}if(D4.tid===t.id)d4Paint()}
function d4Load(t,S){const id=t.id,again=()=>{if(D4.tid===id)d4Paint()};S.forEach(s=>{if(s.unk)d4Peek(t,s)});
 if(!(id in HCL)){HCL[id]=null;rpc('cast_links',{tid:id}).then(x=>{HCL[id]=x||[];again()}).catch(()=>{HCL[id]=[]})}
 const nm=S.map(s=>s.mine.name).filter(n=>!hcImg(n));if(nm.length&&typeof loadNames==='function'&&D4.nmk!==id+nm.join()){D4.nmk=id+nm.join();loadNames(nm).then(again).catch(()=>{})}
 const key=d4Key(t,S);if(!D4['q'+key]){D4['q'+key]=1;const pd=pend(),skip=[...new Set(pd.map(p=>p.tid).filter(x=>x&&x!==id))].slice(0,60);
  rpc('next_moves',{p_tid:id,p_pids:[...new Set(S.map(d4Pid).filter(Boolean))],p_skip:skip}).catch(()=>false).then(async x=>{try{if(x&&x.actor)await loadNames([x.actor.name])}catch(e){}D4.nx[key]=x||(x===false?false:null);again()})}
 if(!D4.tk[id]&&!D4['t'+id]){D4['t'+id]=1;sb.from('v_thread').select('id,body,up,nickname,mine,cand_name,role_ch',{count:'exact'}).eq('topic_id',id).is('parent_id',null).eq('hidden',false).order('up',{ascending:false}).order('created_at',{ascending:false}).limit(4).then(r=>{D4['t'+id]=0;D4.tk[id]=r.error?{n:0,q:[],err:1}:{n:r.count||0,q:r.data||[]};again();
  const ids=(r.data||[]).map(c=>c.id);if(ids.length&&USER)sb.from('thread_votes').select('comment_id,v').in('comment_id',ids).then(z=>{(z.data||[]).forEach(v=>{if(+v.v>0)D4.liked.add(+v.comment_id)});again()},()=>{})},()=>{D4['t'+id]=0;D4.tk[id]={n:0,q:[],err:1};again()})}
 if(!D4.nw[id]&&!D4['n'+id]){D4['n'+id]=1;(async()=>{if(!NW.d||Date.now()-NW.at>120e3){NW.d=nwUniq(await rpc('news_feed',{lim:40})||[]);NW.at=Date.now()}const L=NW.d.filter(x=>(x.topics||[]).some(y=>y.id===id));const ns=[...new Set(L.slice(0,1).flatMap(x=>x.names||[]))].slice(0,3);D4.nw[id]=L;again();if(ns.length&&typeof loadNames==='function'){await loadNames(ns);again()}})().catch(()=>{D4['n'+id]=0})}}
/* 나와 똑같이 고른 사람: 공개 정보는 인원 수만, 서버는 세 배역까지 셈(360) */
async function d4Same(t,S){const L=S.filter(s=>+s.mine.id>0).slice(0,3);if(L.length<2)return;const k='s'+t.id+L.map(s=>s.mine.id).join();if(!(k in D4)){D4[k]=null;try{const r=await sb.rpc('hot_same',{rids:L.map(s=>+s.r.id),cids:L.map(s=>+s.mine.id)});if(r.error)throw r.error;D4[k]=+r.data||0}catch(e){delete D4[k];return}}
 const el=D4.box&&D4.box.querySelector('.d4-same');if(!el||D4[k]==null||D4.tid!==t.id)return;const all=L.length===t.roles.length;
 el.querySelector('span').textContent=D4[k]?`${all?`${L.length}배역을 모두`:L.map(s=>chS(s.r.ch)).join(', ')+' 역을'} 나와 똑같이 고른 사람`:`${all?'':L.length+'배역까지 '}이렇게 고른 사람은 내가 처음이에요`;el.querySelector('b').innerHTML=D4[k]?`${fmt(D4[k])}<small>명</small>`:'';el.hidden=false}
function d4Aff(t,L){if(!D4_ON)return;D4.aff[t.id]=L;if(D4.tid===t.id)d4Paint()}
function d4WhySheet(t,r){const s=hcRoleStat(r);if(!s)return;const w=iaWhyGet(r.id),LG=USER&&PROF;
 dSheet(`${dnS(s.mine.name)}, 왜 골랐어요?`,`<p class="ds-p">${esc(chS(r.ch))} 역${LG&&!w?', 고르면 이 판 이야기에도 한 줄로 남아요':''}</p><div class="d4-ws">${IA_WHY.map(([k,l])=>`<button type="button" class="ds-btn sec${w===k?' on':''}" data-act="d4-why-set" data-rid="${r.id}" data-k="${esc(k)}">${esc(l)}</button>`).join('')}</div>`)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="d4-"]');
 if(!b){const a=e.target.closest('.d4 a[data-d4a],.d4 a[data-d4n],.d4 a[data-d4w]');if(a&&a.dataset.d4w&&D4.tid)D4.tk[D4.tid]=null;/* 글을 쓰고 돌아오면 새로 받음 */if(a)try{track(a.dataset.d4n?'ia_next':a.dataset.d4a?'result_actor':'d4_talk',{m:{k:a.dataset.d4n||D4.pane||'root'}})}catch(x){}return}
 const t=D4.hold||(typeof curTopic==='function'&&curTopic());if(!t)return;const a=b.dataset.act;e.preventDefault();
 if(a==='d4-pane'){D4.pane=b.dataset.k||null;/* 못 받은 칸은 열 때 한 번 더 */{const S=d4S(t),k=d4Key(t,S);if(D4.pane==='next'&&D4.nx[k]===false){delete D4.nx[k];D4['q'+k]=0}if(D4.pane==='talk'&&(D4.tk[t.id]||{}).err)D4.tk[t.id]=null;d4Load(t,S)}d4Paint();try{track('d4_pane',{t:t.id,m:{k:D4.pane||'root'}})}catch(x){}return}
 if(a==='d4-home'){if(!(typeof rtShow==='function'&&rtShow('cast','result')))hashGo('cast');return}
 if(a==='d4-pick'){const i=Math.min(+b.dataset.i||0,t.roles.length-1);DR=t.roles[i].mine?firstOpenRole(t):i;if(DR>=t.roles.length)DR=i;D4.pane=null;D4.back=t.id;if(typeof HC!=='undefined')HC.key='';renderDeck();return}
 if(a==='d4-role'){D4.rid=+b.dataset.rid;for(const k in D4)if(k.startsWith('fp'))delete D4[k];d4Paint();return}
 if(a==='d4-why'){const r=t.roles.find(x=>+x.id===+b.dataset.rid);if(r)d4WhySheet(t,r);return}
 if(a==='d4-why-set'){dSheetClose();const w=iaWhyGet(+b.dataset.rid);await iaWhy(t,+b.dataset.rid,b.dataset.k);if(!w&&USER){D4.tk[t.id]=null;d4Load(t,d4S(t))}d4Paint();return}
 if(a==='d4-news'){const x=(D4.nw[t.id]||[]).find(y=>String(y.id)===b.dataset.id);if(x)nwSheet(x);return}
 if(a==='d4-like'){if(needLogin())return;const id=+b.dataset.id;b.disabled=true;try{const r=await rpc('vote_thread',{cid:id,val:1});const c=((D4.tk[t.id]||{}).q||[]).find(y=>+y.id===id);const on=c?+r.up>+c.up:!D4.liked.has(id);if(c)c.up=r.up;D4.liked[on?'add':'delete'](id);d4Paint()}catch(x){toast(errMsg(x))}b.disabled=false}});
/* 결과 화면에서 건너뛴 배역으로 돌아가 고른 뒤에는, 이미 고른 배역을 다시 지나지 않고 결과로 */
{const nr=nextRole;nextRole=function(){const t=curTopic();if(D4.back&&t&&D4.back===t.id){let j=DR+1;while(j<t.roles.length&&hcRoleStat(t.roles[j]))j++;DR=j-1;if(j>=t.roles.length)D4.back=null}else D4.back=null;return nr.apply(this,arguments)}}
