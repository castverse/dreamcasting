/* ===== 12/10 이슈 #50 SNS 공유 개선(David 승인 12/10 22:41 PT). 외부 공유 원칙(12/6)과 사진 없는 글자 카드 원칙은 그대로 =====
   1. 자랑할 순간 카드: 캐스팅 적중(#hit), 한 작품 캐스팅 완성(결과 화면), 내 픽이 그 배역 1위. 순간마다 한 번만(localStorage dc_mo_<키>)
   2. 카드 규격: 스토리 1080x1920이 기본, 피드용 1080x1350은 같은 그림에서 위아래 여백만 자름(shStory, shOpen의 feed)
   3. 받는 사람 첫 화면: 공유 주소에 ?r=<공유자 닉네임>&s=<카드 종류>&ro=<배역>&c=<공유자 픽>. 들어오면 한 장 화면에서 로그인 없이 한 표(12/23부터 초대장 없이도, 닉네임 없는 게스트 링크도)
   4. 공유자 보상: 그 표를 share_answer(261)가 공유자에게 사이트 안 알림으로(두 사람 픽만, 득표 경쟁 표현 없음)
   7. 측정: ux_events share_view(공유 시트 열림), share_done(받는 곳 고름), share_land(공유 주소 방문), share_vote(서버가 남김). meta.s 카드 종류, meta.r 공유자
   남은 일: 리그 주간 1위 순간, 월간 "이달의 내 캐스팅" 카드(5번), 주소별 og 이미지(6번), 친구 비교 카드 공유 */
const SL_DN=/^[WC][LD][MP][GA]$/;/* 유형 코드 네 글자 */
const SHS_PAD=285;/* (1920-1350)/2 */
function shStory(cv){if(!cv||cv.width!==1080||cv.height!==1350)return cv;
 const s=document.createElement('canvas');s.width=1080;s.height=1920;const c=s.getContext('2d'),F=typeof SH_F!=='undefined'?SH_F:'sans-serif';
 c.fillStyle='#0b0b0b';c.fillRect(0,0,1080,1920);c.drawImage(cv,0,SHS_PAD);
 c.fillStyle='#0b0b0b';c.fillRect(0,SHS_PAD,1080,14);c.fillStyle='#FF7A1A';c.fillRect(0,0,1080,14);
 /* 아래 여백: 12/11 인스타그램 공식 계정 안내(링크 스티커를 안 붙여도 찾아오게) */
 if(typeof igFoot==='function')igFoot(c,SHS_PAD+1350+44);
 return s}

/* ---- 3. 공유 주소에 공유자와 카드 종류 ---- */
/* 12/23: 닉네임이 없는 게스트나 비공개 회원의 링크도 배역이 있으면 받는 사람이 그 배역을 바로 고를 수 있게 함(이름 없이 "친구"로 보임) */
function shRefUrl(url,kind,d){try{if(!url)return url;const nk=typeof PROF!=='undefined'&&PROF&&PROF.nickname&&!PROF.private?PROF.nickname:'',ro=d&&+d.rid>0?+d.rid:0;if(!nk&&!ro)return url;
 const i=url.indexOf('#'),head=i<0?url:url.slice(0,i),hash=i<0?'':url.slice(i),u=new URL(head);
 if(nk)u.searchParams.set('r',nk);u.searchParams.set('s',String(kind||'').slice(0,12));
 if(ro)u.searchParams.set('ro',String(ro));if(d&&+d.cid>0)u.searchParams.set('c',String(+d.cid));
 if(kind==='dna'&&SL_DN.test(d&&d.code||''))u.searchParams.set('dn',d.code);return u.toString()+hash}catch(e){return url}}
(function(){if(typeof shText!=='function')return;const f=shText;shText=function(kind,d,code){const o=f.apply(this,arguments);if(o&&o.url)o.url=shRefUrl(o.url,kind,d);return o}})();

/* ---- 7. 측정: 시트 노출과 받는 곳 ---- */
const SH2={kind:null};
(function(){if(typeof shOpen!=='function')return;const f=shOpen;shOpen=async function(kind,d){SH2.kind=kind;const r=await f.apply(this,arguments);try{if(document.querySelector('#shSheet.on'))track('share_view',{t:d&&d.tid||null,r:d&&+d.rid||null,m:{s:kind}})}catch(e){}return r}})();
document.addEventListener('click',e=>{const b=e.target.closest('#shSheet [data-act="shto"],#shSheet [data-act="shsave"],#shSheet [data-act="shcopy"],#shSheet [data-act="shfeed"],#shSheet [data-act="shstorysave"]');if(!b)return;
 const a=b.dataset.act,via=a==='shto'?b.dataset.k:a.replace(/^sh/,'');try{track('share_done',{m:{s:SH2.kind,via}})}catch(x){}},true);

/* ---- 1. 자랑할 순간 ---- */
const MO={busy:false};
function moSeen(k){try{return localStorage.getItem('dc_mo_'+k)==='1'}catch(e){return true}}
function moMark(k){try{localStorage.setItem('dc_mo_'+k,'1')}catch(e){}}
async function moShow(key,kind,d,title,sub){if(MO.busy||!USER||moSeen(key)||document.querySelector('#shSheet.on,#dSheet.in,#shLand'))return;MO.busy=true;moMark(key);
 try{const code=typeof shInvite==='function'?await shInvite():'';const cv=shStory(shDraw(kind,d,code)),src=cv.toDataURL('image/png'),blob=await new Promise(r=>cv.toBlob(r,'image/png'));let url='';try{url=shText(kind,d,code).url}catch(x){}MO.cur={kind,d,cv,code,blob,url};
  dSheet(title,`<div class="mo"><p class="mo-s">${esc(sub||'')}</p><img class="mo-img" src="${src}" alt="${esc(title)}"><button class="b buy big" data-act="mostory">인스타그램에 올리기</button><button class="lk" data-act="moother">다른 곳에 공유</button></div>`);
  track('share_view',{t:d&&d.tid||null,r:d&&+d.rid||null,m:{s:kind,mo:key.split(':')[0]}})}catch(e){console.warn('moment',e)}MO.busy=false}
document.addEventListener('click',async e=>{const b=e.target.closest('#dSheet [data-act="mostory"],#dSheet [data-act="moother"]');if(!b||!MO.cur)return;e.preventDefault();const {kind,d,blob,url}=MO.cur;
 if(b.dataset.act==='moother'){dSheetClose();setTimeout(()=>shOpen(kind,d),280);return}
 track('share_done',{m:{s:kind,via:'mo_story'}});
 /* 12/11: 인스타그램 흐름 하나로(live_ux2.js igSend). 스토리 카드 그대로 */
 let text='';try{text=shText(kind,d,MO.cur.code).text||''}catch(x){}
 dSheetClose();setTimeout(()=>igSend(MO.cur.cv,url,text,'moment'),280)});
/* 적중: 적중 화면이 처음 그려질 때 */
(function(){if(typeof hitRender!=='function')return;const f=hitRender;hitRender=function(){const r=f.apply(this,arguments);try{const d=HIT.d;if(d&&d.me&&d.me.hit){
 moShow('hit:'+(+d.role_id),'hit',{tid:d.tid,rid:d.role_id,title:d.title,ch:chS(d.ch||''),name:dnS(d.name),days:d.me.days,rank:d.me.rank,rumor:!!d.me.before_rumor,at:hitDay(d.me.at),ann:hitDay(d.ann_at),hash:`#hit/${+d.role_id}`},'공식 발표 전에 맞혔어요','이 순간을 스토리에 남겨 보세요')}}catch(e){}return r}})();
/* 한 작품 캐스팅 완성, 내 픽이 그 배역 1위(10표 이상, 결과 화면) */
(function(){if(typeof renderDoneC!=='function')return;const f=renderDoneC;renderDoneC=async function(box,t){const r=await f.apply(this,arguments);try{if(!USER||!t||!t.roles)return r;
 const S=t.roles.map(hcRoleStat).filter(Boolean);if(typeof HCSH!=='undefined'&&HCSH&&HCSH.tid===t.id&&S[0]){HCSH.rid=S[0].r.id;HCSH.cid=S[0].mine.id}
 if(typeof D4!=='undefined'&&D4_ON)return r;/* 12/22: 네 칸 결과 화면은 공유 버튼이 이미 있고, 저절로 뜬 시트가 결과를 덮었음. 자동 시트는 예전 결과 화면(D4_ON=false)에서만 */
 if(S.length>=2&&S.length===t.roles.length&&HCSH&&HCSH.tid===t.id&&!moSeen('team:'+t.id)){setTimeout(()=>moShow('team:'+t.id,'team',HCSH,'캐스팅 완성',`《${t.title}》 ${S.length}개 배역을 모두 골랐어요`),900);return r}
 const top=S.find(s=>s.rank===1&&(s.tot||0)>=10&&!moSeen('top:'+s.r.id));
 if(top)setTimeout(()=>moShow('top:'+top.r.id,'cast',{tid:t.id,rid:top.r.id,cid:top.mine.id,title:t.title,ver:verLabel(t.cat)||'',ch:chS(top.r.ch||''),name:dnS(top.mine.name),raw:top.mine.name},'내 픽이 지금 1위예요',`《${t.title}》 ${chS(top.r.ch||'')} 역, 내가 고른 배우를 소개해 보세요`),900)}catch(e){console.warn('moment',e)}return r}})();

/* ---- 3, 4. 공유 주소로 들어온 사람의 한 장 화면 ----
   12/23 David: 초대장이 없어도 친구가 보낸 배역 하나는 골라 볼 수 있음. 입구를 지나지 않은 기기에서는 이 화면이 입구(#gate.sl-hold) 자리에 먼저 뜨고,
   다 고른 뒤 더 보려 하거나 닫으면 초대 코드, 대기 명단 화면(gateOpen)으로. 규칙은 docs/rules/2026-12-23-one-role-link.md */
const SL={q:null,d:null,done:0,pg:0,off:false};
const SL_K='dc_sl';/* 새로고침해도 그 배역을 이어 감(입구를 지나기 전, 이 탭에서만) */
(function(){let q;try{q=new URLSearchParams(location.search)}catch(e){return}const s=q.get('s'),r=q.get('r')||'',ro=+q.get('ro')||0;
 if(s&&(r||ro)){SL.q={s:s.slice(0,12),r:r.slice(0,40),ro,c:+q.get('c')||0,dn:SL_DN.test(q.get('dn')||'')?q.get('dn'):'',...(q.get('sl4')==='0'?{o4:1}:{})};
  const keep=new URLSearchParams();if(q.get('invite'))keep.set('invite',q.get('invite'));try{history.replaceState(null,'',location.pathname+(keep.toString()?'?'+keep:'')+location.hash)}catch(e){}}
 else{try{SL.q=JSON.parse(sessionStorage.getItem(SL_K)||'null')}catch(e){}if(!SL.q)return;SL.q.re=1}
 let n=0;const go=()=>{if(typeof rpc!=='function'||typeof track!=='function'||typeof SID==='undefined'){if(++n<50)setTimeout(go,200);else slOut('fail');return}slStart()};setTimeout(go,300)})();
/* 입구가 부름(live_gate.js): 친구가 보낸 배역이 있으면 입구 대신 이 화면 자리를 잡음 */
function slHold(){if(!SL.q||!SL.q.ro)return false;try{sessionStorage.setItem(SL_K,JSON.stringify(SL.q))}catch(e){}
 const g=document.createElement('div');g.id='gate';g.className='sl-hold';g.innerHTML=`<p class="sl-wait" role="status">${slSns()?'배역을':'친구가 보낸 배역을'} 여는 중이에요</p>`;document.body.appendChild(g);document.documentElement.classList.add('gt-on');
 /* 서버가 느려도 빈 화면에 갇히지 않게 */setTimeout(()=>{if(slHeld()&&!SL.d)slOut('slow')},12000);return true}
/* 12/27: 공식 계정이 SNS 댓글에 단 배역 링크(?s=sns-th, sns-x, sns-ig&ro=배역). 친구가 보낸 것이 아니므로 문구만 다름. 규칙은 docs/rules/2026-12-27-sns-comment-link.md */
const slSns=()=>!!SL.q&&/^sns-/.test(SL.q.s||'');
function slHeld(){return document.querySelector('#gate.sl-hold')}
/* 화면을 접음. 입구를 지나지 않은 기기면 초대 코드 화면으로(why: 닫기, 코드, 대기 명단, 끝난 배역) */
function slOut(why){const h=slHeld();document.getElementById('shLand')?.remove();try{sessionStorage.removeItem(SL_K)}catch(e){}if(!h)return;h.remove();document.documentElement.classList.remove('gt-on');
 if(SL.off){gatePass();return}
 try{track('share_gate',{r:SL.q&&SL.q.ro||null,m:{k:why,v:SL.done?1:0}});flushUx()}catch(e){}gateOpen();
 if(why==='closed')gateMsg((slSns()?'이':'친구가 보낸')+' 배역은 투표가 끝났어요. 다른 배역은 초대 코드로 볼 수 있어요');
 if(why==='wait'){gateWl(true);const i=document.getElementById('gtWlE');if(i){i.scrollIntoView({block:'center'});i.focus({preventScroll:true})}}}
async function slStart(){const q=SL.q;if(!q.re){track('share_land',{r:q.ro||null,c:q.c||null,m:{s:q.s,r:q.r,g:slHeld()?1:0}});try{flushUx()}catch(e){}/* share_answer가 이 기록을 확인하므로 바로 보냄 */}if(!q.ro)return;
 let d=null,err=false;try{d=await rpc('share_land',{p_rid:q.ro,p_ref:q.r||null,p_cid:q.c||null})}catch(e){err=true}
 if(!d||!d.open||!(d.cands||[]).length){slOut(err?'fail':'closed');return}
 if(q.ro&&!slHeld()&&document.getElementById('gate'))return;/* 기다리다 입구로 넘어간 뒤 늦게 온 답 */
 /* 순서는 사람마다 섞되(첫 자리 편향), 보낸 사람이 고른 배우는 첫 네 명 안에 */
 const h=x=>{let v=2166136261;for(const ch of SID+'|'+q.ro+'|'+x)v=Math.imul(v^ch.charCodeAt(0),16777619);v^=v>>>13;return Math.imul(v,1540483477)>>>0};d.cands.sort((a,b)=>h(a.id)-h(b.id));
 const sp=+d.pick||q.c,k=d.cands.findIndex(c=>+c.id===sp);if(k>3){const x=d.cands.splice(k,1)[0];d.cands.splice(h('p')%4,0,x)}
 SL.d=d;try{await Promise.race([(typeof s4Load==='function'?s4Load(d):duelImgs(d.cands.map(c=>c.name))),new Promise(o=>setTimeout(o,4000))])}catch(e){}
 if(q.ro&&!slHeld()&&document.getElementById('gate'))return;
 /* 이 기기에서 이미 고른 배역이면 결과부터 */
 const mine=!USER&&typeof pend==='function'&&pend().find(x=>+x.rid===+d.rid&&d.cands.some(c=>+c.id===+x.cid));if(mine){SL.done=+mine.cid;slBox();slResult(+mine.cid)}else slRender()}
const slWho=()=>SL.q.r?esc(SL.q.r)+'님':'친구';
function slBox(){let el=document.getElementById('shLand');if(!el){el=document.createElement('div');el.id='shLand';el.className='sl';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',slSns()?'배역 하나 캐스팅':'친구가 보낸 배역');const g=slHeld();if(g)g.textContent='';(g||document.body).appendChild(el);el.onclick=slClick}
 if(!slHeld())try{sessionStorage.setItem('dc_onb_ss','1');document.getElementById('onb')?.remove()}catch(e){}/* 한 장 화면이 열렸을 때만 로그인 첫 화면을 건너뜀(리뷰 반영) */return el}
const slHead=()=>'<header><b>CASTVERSE</b><button data-act="slx">닫기</button></header>';
function slRender(){const d=SL.d,q=SL.q;if(!d)return;const el=slBox();
 const pk=d.cands.find(c=>+c.id===(+d.pick||q.c)),nk=slWho(),is=q.r?'은':'는',ty=q.dn&&typeof RT16!=='undefined'&&RT16[q.dn],ttl=`《${esc(d.title)}》 ${esc(chS(d.ch||''))} 역`;
 /* 리포트 공유로 온 사람에게는 친구가 고른 배우를 고른 뒤에 알려 줌 */
 const h=slSns()?`${ttl},<br>당신이라면 누구?`:ty?`${nk}${q.r?'이':'가'} 끌리는 유형은 <em>${esc(ty)}</em>.<br>${ttl}, 당신이라면?`:pk?`${nk}${is} ${ttl}에 <em>${esc(jj(dnS(pk.name),'을','를'))}</em> 골랐어요. 당신은?`:`${nk}${q.r?'이':'가'} ${ttl} 캐스팅을 보냈어요. 당신이라면 누구?`;
 const ver=verLabel(d.cat)||'',n=Math.ceil(d.cands.length/4),L=d.cands.slice(SL.pg*4,SL.pg*4+4);
 el.innerHTML=`<div class="sl-in" data-act="slin">${slHead()}<p class="sl-v">${ver?esc(ver)+' 캐스팅, ':''}지금 다시 만든다면</p><h2>${h}</h2>
 <div class="sl-g">${L.map(c=>{const u=hcImg(c.name);return `<button class="sl-c" data-act="slpick" data-c="${+c.id}"><span class="sl-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><b>${esc(dnS(c.name))}</b></button>`}).join('')}</div>
 ${n>1?`<button class="ds-btn sec sm sl-more" data-act="slmore">다른 후보 보기 ${SL.pg+1}/${n}</button>`:''}
 ${USER?'':'<p class="sl-n">가입 없이 한 표</p>'}</div>`}
async function slClick(e){const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,d=SL.d,q=SL.q;
 if(a==='slx'){slOut('close');return}
 if(a==='slgo'){track('share_land_go',{t:d.tid,m:{s:q.s}});slOut('go');hashGo(d.tid);return}
 if(a==='slcode'||a==='slwait'){slOut(a==='slcode'?'code':'wait');return}
 if(a==='slfwd'){const me=d.cands.find(c=>+c.id===SL.done);if(me)shOpen('cast',{tid:d.tid,rid:d.rid,cid:SL.done,title:d.title,ver:verLabel(d.cat)||'',ch:chS(d.ch||''),name:dnS(me.name),raw:me.name});return}
 if(a==='slmore'){SL.pg=(SL.pg+1)%Math.ceil(d.cands.length/4);slRender();return}
 if(a!=='slpick'||SL.done)return;const cid=SL.done=+b.dataset.c;b.classList.add('on');
 try{if(USER)await rpc('cast_vote_src',{rid:d.rid,cid,src:'board'});else if(typeof pend==='function'){const p=pend().filter(x=>x.rid!==d.rid);p.push({tid:d.tid,rid:d.rid,cid,at:Date.now()});setPend(p)}}catch(x){}
 slResult(cid)}
async function slResult(cid){const d=SL.d,q=SL.q,me=d.cands.find(c=>+c.id===cid);
 const [ans,pk]=await Promise.all([rpc('share_answer',{p_ref:q.r,p_rid:d.rid,p_cid:cid,p_sid:SID}).catch(()=>null),rpc('role_peek',{rid:d.rid,cid}).catch(()=>null)]);
 const sid=+(ans&&ans.pick)||+d.pick||q.c,sp=d.cands.find(c=>+c.id===sid),nk=slWho(),is=q.r?'은':'는',mn=esc(dnS(me?me.name:''));
 const msg=!sp?`나는 <em>${mn}</em>${q.r?`. ${nk}에게도 알려 둘게요`:''}`:+sp.id===cid?`${nk}${q.r?'과':'와'} 같은 배우, <em>${mn}</em>!`:`${nk}${is} ${esc(dnS(sp.name))}, 나는 <em>${mn}</em>`;
 /* 게스트 표는 서버 집계에 아직 없으므로 화면에서만 한 표 더함. 5표가 모이기 전에는 표 수로 */
 const add=USER?0:1,tot=(pk?+pk.total||0:0)+add,few=tot<LOWN;let rows=((pk&&pk.top)||[]).map(x=>({name:x.name,v:+x.v+(me&&x.name===me.name?add:0)}));
 if(me&&!rows.some(x=>x.name===me.name))rows.push({name:me.name,v:(pk?+pk.mine||0:0)+add});rows=rows.filter(x=>x.v>0).sort((x,y)=>y.v-x.v).slice(0,4);
 const el=document.getElementById('shLand');if(!el)return;const g=slHeld()&&!SL.off;
 const pc=v=>tot?Math.round(v/tot*100):0,u=me?hcImg(me.name):'';
 el.innerHTML=`<div class="sl-in sl-res" data-act="slin">${slHead()}
 <div class="sl-me"><span class="sl-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><i>CAST!</i></div><h2 class="sl-r" tabindex="-1">${msg}</h2>
 ${pk?`<div class="peek-bars sl-bars"><small>${tot<=1?'이 배역의 첫 캐스팅이에요':few?'모두의 선택, 표가 모이는 중':`모두의 선택, 지금까지 ${fmt(tot)}표`}</small>${rows.map(x=>`<div class="${me&&x.name===me.name?'me':''}"><span>${esc(dnS(x.name))}</span><i style="--p:${pc(x.v)}%"></i><b>${few?'':pc(x.v)+'%'}</b></div>`).join('')}</div>`:''}
 ${g?`<p class="sl-n sl-end">${slSns()?'이 배역은 누구나 고를 수 있게 열어 두었어요':'친구 덕분에 이 배역 하나는 열려 있었어요'}.<br>나머지 캐스팅은 초대받은 분부터 시작해요</p><button class="ds-btn wide" data-act="slcode">초대 코드로 계속 캐스팅하기</button>`:'<button class="ds-btn wide" data-act="slgo">나도 캐스팅하기</button>'}
 <button class="ds-btn wide sec" data-act="slfwd">${slSns()?'친구에게':'다른 친구에게'} 물어보기</button>
 ${g?'<button class="ds-link sl-wl" data-act="slwait">코드가 없어요, 대기 명단에 올리기</button>':''}</div>`;
 try{el.querySelector('.sl-r').focus({preventScroll:true})}catch(e){}track('share_result',{t:d.tid,r:d.rid,c:cid,m:{s:q.s,g:g?1:0}});try{flushUx()}catch(e){}}

/* ===== 12/10 #50 두 번째 묶음: 6번 카드마다 다른 링크 미리보기, 4번 친구 비교 카드, 5번 이달의 내 캐스팅 ===== */
/* 6. 공유 시트를 열면 피드 카드(1080x1350)를 Edge Function share에 올려 짧은 주소를 만듦. X, 카카오, 메시지 앱은 그 카드를 미리보기로 보여 주고 누르면 원래 주소로.
   로그인한 사람만, 같은 주소는 한 번만(SHORT), 실패하면 원래 주소 그대로. 서버는 한 사람 하루 60개 */
/* 12/10 리뷰: supabase.co 기본 도메인은 Edge Function의 HTML 응답을 text/plain으로 바꿔 짧은 주소를 누르면 HTML 글자만 보임.
   자체 도메인(api.castverse.app, 또는 Cloudflare Worker)을 붙이기 전까지 끔. 켤 때는 SHORT_ON=true와 받는 곳을 누를 때 만들기(리뷰 보통 1)를 함께 */
const SHORT_ON=false,SHORT={};
async function shShort(kind,feed,url,text){try{if(!SHORT_ON||!USER||!feed||!url)return null;const base=location.origin+location.pathname.replace(/index\.html$/,'');if(url.indexOf(base)!==0)return null;
 if(SHORT[url])return SHORT[url];const dest=url.slice(base.length);if(dest&&!/^[?#]/.test(dest))return null;
 const p=(async()=>{const {data}=await sb.auth.getSession();const tok=data&&data.session&&data.session.access_token;if(!tok)return null;
  const r=await fetch(`${SB_URL}/functions/v1/share`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok,apikey:ANON},body:JSON.stringify({kind,dest,title:String(text||'캐스트버스').slice(0,110),desc:'다시 캐스팅한다면, 당신의 선택은? 캐스트버스에서 골라 보세요',img:feed.toDataURL('image/jpeg',.86)})});
  if(!r.ok)return null;const j=await r.json();return j&&j.url||null})();
 SHORT[url]=p;const u=await p;if(!u)delete SHORT[url];return u}catch(e){return null}}

/* 카드 그리기: 친구 비교(pair), 이달의 내 캐스팅(month). 사진 없는 글자 카드, 득표 숫자 없음 */
function sh2Foot(c,code){const X=72,W=SH_W-144;c.fillStyle='#1d1d1d';c.fillRect(X,SH_H-190,W,120);c.fillStyle='#ffffff';c.font=`700 38px ${SH_F}`;c.fillText(code?`초대 코드 ${code}`:'지금 캐스트버스에서 같이 골라요',X+36,SH_H-118);
 c.fillStyle='#a8a8a8';c.font=`500 28px ${SH_F}`;const host=location.host+location.pathname.replace(/index\.html$/,'');c.fillText(host,SH_W-X-36-c.measureText(host).width,SH_H-118)}
function monthLabel(d){const r=d.same_rate;return r==null?'첫 달을 연 감독':r>=60?'모두의 눈과 닮은 감독':r<=30?'나만의 눈을 믿는 감독':'균형 잡힌 감독'}
(function(){const f=shDraw;shDraw=function(kind,d,code){if(kind!=='pair'&&kind!=='month')return f.apply(this,arguments);
 const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d');c.fillStyle='#0b0b0b';c.fillRect(0,0,SH_W,SH_H);c.fillStyle='#FF7A1A';c.fillRect(0,0,SH_W,14);c.textBaseline='alphabetic';
 c.fillStyle='#FF7A1A';c.font=`800 34px ${SH_F}`;c.fillText('CASTVERSE',72,110);const X=72,W=SH_W-144;let y=210;
 const ey=t=>{c.fillStyle='#a8a8a8';c.font=`600 38px ${SH_F}`;c.fillText(t,X,y);y+=90};
 if(kind==='pair'){ey('친구와 나의 캐스팅');c.fillStyle='#ffffff';const tt=`《${d.title}》 ${d.ch} 역`;shFit(c,tt,W,60,800);y=shWrap(c,tt,X,y,W,74,2)+50;
  [['친구',d.friend,'#F5E6C8'],['나',d.mine,'#ffffff']]/* 외부 카드에는 친구 닉네임을 싣지 않음(리뷰 반영) */.forEach(([who,nm,col])=>{c.fillStyle='#151515';c.fillRect(X,y,W,190);c.fillStyle=col;c.fillRect(X,y,10,190);
   c.fillStyle='#a8a8a8';c.font=`600 34px ${SH_F}`;c.fillText(who,X+44,y+62);c.fillStyle=col;shFit(c,nm||'아직 안 골랐어요',W-90,84,900);c.fillText(nm||'아직 안 골랐어요',X+44,y+150);y+=220});
  c.fillStyle='#cfcfcf';c.font=`600 42px ${SH_F}`;y+=30;shWrap(c,d.mine&&d.friend&&d.mine===d.friend?'같은 배우를 골랐어요. 통했네요':'서로 다른 눈, 당신이라면 누구?',X,y,W,58,2)}
 else{const [yy,mm]=String(d.ym||'').split('-');ey(`${+yy}년 ${+mm}월 내 캐스팅`);
  c.fillStyle='#F5E6C8';c.font=`900 190px ${SH_F}`;const pk=String(d.picks||0);c.fillText(pk,X,y+130);const w0=c.measureText(pk).width;c.fillStyle='#ffffff';c.font=`800 64px ${SH_F}`;c.fillText(`표, ${d.titles||0}개 작품`,X+w0+24,y+130);y+=230;
  const rows=[['가장 많이 고른 배우',d.fav?`${d.fav} ${d.fav_n}번`:'-'],['공식 발표 적중',`${d.hits||0}개`],['전체 1위와 같은 픽',d.same_rate!=null?`${d.same_rate}%`:'-']];
  c.fillStyle='#2a2a2a';c.fillRect(X,y,W,2);y+=76;for(const [l,v] of rows){c.fillStyle='#a8a8a8';c.font=`600 36px ${SH_F}`;c.fillText(l,X,y);c.fillStyle='#ffffff';shFit(c,v,W*.5,42,800);c.fillText(v,SH_W-X-c.measureText(v).width,y);y+=80}
  y+=30;c.fillStyle='#E6C77A';c.fillRect(X,y,W,120);c.fillStyle='#0b0b0b';const lb=`나는 ${monthLabel(d)}`;shFit(c,lb,W-80,50,900);c.fillText(lb,X+40,y+78)}
 sh2Foot(c,code);return cv}})();
(function(){const f=shText;shText=function(kind,d,code){if(kind!=='pair'&&kind!=='month')return f.apply(this,arguments);
 const base=location.origin+location.pathname.replace(/index\.html$/,''),url=code?`${base}?invite=${code}`:base;let t,u=url;
 if(kind==='pair'){t=`《${d.title}》 ${d.ch} 역, 친구는 ${d.friend||'?'}, 나는 ${d.mine||'?'}. 당신의 픽은?`;u=`${url}#${d.tid}`}
 else{const [yy,mm]=String(d.ym||'').split('-');t=`${+yy}년 ${+mm}월, 캐스트버스에서 ${d.picks||0}표로 ${d.titles||0}개 작품을 캐스팅했어요. 나는 ${monthLabel(d)}. 당신의 이달은?`}
 return {text:code?`${t} 초대 코드 ${code}`:t,url:shRefUrl(u,kind,d)}}})();

/* 4. 친구 비교: 공유자 알림(#pair/기록id)을 누르면 두 사람 픽 시트와 공유 */
async function pairOpen(eid){if(needLogin())return;let d=null;try{d=await rpc('share_pair',{p_eid:eid})}catch(e){}
 if(!d){toast('이 답을 찾지 못했어요');return}const mine=d.mine&&dnS(d.mine.name),fr=d.friend&&dnS(d.friend.name),fn=d.friend_nick;
 try{await duelImgs([d.mine&&d.mine.name,d.friend&&d.friend.name].filter(Boolean))}catch(e){}
 const card=(who,c)=>{const u=c&&hcImg(c.name);return `<div class="pr-c"><span class="sl-ph"${u?` style="background-image:url('${esc(u)}')"`:''}></span><small>${esc(who)}</small><b>${c?esc(dnS(c.name)):'아직 안 골랐어요'}</b></div>`};
 PAIR={tid:d.tid,rid:d.rid,cid:d.mine&&d.mine.id,title:d.title,ch:chS(d.ch||''),mine,friend:fr,fnick:fn};
 dSheet('친구와 나의 캐스팅',`<div class="pr"><p class="pr-t">《${esc(d.title)}》 ${esc(chS(d.ch||''))} 역</p><div class="pr-g">${card(fn?fn+'님':'친구',d.friend)}${card('나',d.mine)}</div>
  <p class="pr-s">${mine&&fr&&mine===fr?'같은 배우를 골랐어요. 통했네요':'서로 다른 눈이에요'}</p><button class="b buy big" data-act="prshare">이 비교 공유</button><a class="lk" href="#${esc(d.tid)}" data-act="prgo">이 판 보러 가기</a></div>`);
 track('share_pair_view',{t:d.tid,r:d.rid})}
let PAIR=null;
document.addEventListener('click',e=>{const b=e.target.closest('#dSheet [data-act="prshare"],#dSheet [data-act="prgo"]');if(!b)return;if(b.dataset.act==='prgo'){dSheetClose();return}e.preventDefault();if(!PAIR)return;dSheetClose();setTimeout(()=>shOpen('pair',PAIR),280)});

/* 5. 이달의 내 캐스팅: 매월 1~7일 처음 들어올 때 지난달 카드(3표 이상), #month(지난달)와 #month/now(이번 달 지금까지)로 언제든 */
const kstNow=()=>new Date(Date.now()+9*3600e3);
async function monthOpen(ym,force){if(!USER)return;let d=null;try{d=await rpc('my_month_card',ym?{p_ym:ym}:{})}catch(e){}
 if(!d||!(+d.picks>=(force?1:3))){if(force)toast('이 달에 고른 배역이 아직 없어요');return}
 const [yy,mm]=d.ym.split('-'),k='month:'+d.ym;if(force)try{localStorage.removeItem('dc_mo_'+k)}catch(e){}
 moShow(k,'month',d,`${+mm}월의 내 캐스팅`,`${+yy}년 ${+mm}월, ${d.picks}표로 ${d.titles}개 작품을 캐스팅했어요`)}
/* 리뷰 반영: 앱 안에서 #pair, #month 링크(알림 등)를 누르면 주소를 바꾸지 않고 보던 화면 위에 시트만 엶.
   주소로 직접 들어온 경우만 navSpecial에서 홈을 깔고 엶 */
function sh2Route(h){const m=/^(pair)\/(\d+)$/.exec(h||'')||/^(month)(?:\/(now))?$/.exec(h||'');if(!m)return false;
 if(m[1]==='pair')setTimeout(()=>pairOpen(+m[2]),200);else{if(needLogin())return true;const n=kstNow(),ym=m[2]==='now'?`${n.getUTCFullYear()}-${String(n.getUTCMonth()+1).padStart(2,'0')}`:null;setTimeout(()=>monthOpen(ym,true),200)}return true}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#pair/"],a[href^="#month"]');if(!a)return;const h=a.getAttribute('href').slice(1);if(!/^(pair\/\d+|month(\/now)?)$/.test(h))return;e.preventDefault();try{a.closest('details')?.removeAttribute('open')}catch(x){}sh2Route(h)},true);
(function(){const f=navSpecial;navSpecial=function(h){if(!/^(pair\/\d+|month(\/now)?)$/.test(h||''))return f(h);
 try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}f('');sh2Route(h)}})();
(function(){let n=0;const go=()=>{if(typeof USER==='undefined'||!USER){if(++n<40)setTimeout(go,500);return}const k=kstNow();if(k.getUTCDate()>7)return;
 const p=new Date(Date.UTC(k.getUTCFullYear(),k.getUTCMonth()-1,1)),ym=`${p.getUTCFullYear()}-${String(p.getUTCMonth()+1).padStart(2,'0')}`;if(moSeen('month:'+ym))return;setTimeout(()=>monthOpen(ym,false),2500)};setTimeout(go,1500)})();
