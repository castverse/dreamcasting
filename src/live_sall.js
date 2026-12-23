/* @load 20261223-0010 탭바 돋보기는 사이트 전체 검색(12/22 David) */
/* 배우, 작품, 배역(arc_find)에 열린 투표, 촉과 VS, 이야기와 소식, 회원(find_more), 메뉴(SALL_M)를 더함.
   결과 묶음의 순서만 돋보기를 누른 탭을 따름(작품 제목으로 찾으면 SALL_TW). 위 칩 줄의 순서와 자리는 늘 같음. 되돌리기 SALL_ON=false */
const SALL_ON=true;
const SALL={ctx:(()=>{try{return sessionStorage.getItem('dc_sall')||'exp'}catch(e){return 'exp'}})(),f:'all',err:false,late:false};
const SALL_CH=[['all','전체'],['people','배우'],['works','작품'],['roles','배역'],['vote','투표'],['play','촉과 VS'],['talk','이야기'],['news','소식'],['user','회원'],['menu','메뉴']];
const SALL_ORD={cast:['vote','play','people','roles','works','talk','news','user','menu'],exp:['people','works','roles','vote','play','talk','news','user','menu'],talk:['talk','news','people','works','roles','vote','play','user','menu'],me:['menu','user','people','works','roles','vote','play','talk','news']};
const SALL_TW=['works','news','vote','play','roles','people'];/* 작품 제목으로 찾았을 때(12/22 David, 계속 새로 생기는 소식을 위로), 어느 탭이든 같음 */
const SALL_CTX={cast:'캐스팅에서 찾으면 열린 투표와 촉부터 보여 드려요',exp:'아카이브에서 찾으면 배우, 작품, 배역부터 보여 드려요',talk:'이야기에서 찾으면 팬 이야기와 소식부터 보여 드려요',me:'나 탭에서 찾으면 메뉴와 회원부터 보여 드려요'};
const SALL_IX=['cast','exp','talk','me'];
const sallN=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s,.'"《》()\-:!?&/~\u00b7]/g,'');
/* ---------- 메뉴: [이름, 설명, 찾는 말, 탭, 여는 법] ---------- */
function sallMe(k){if(!USER){rtOpenHash('me');return}rtOpenHash('u/'+(PROF?PROF.nickname:''));let n=0;(function w(){const pg=typeof m3Pg==='function'&&m3Pg();if(pg&&M3.hash===location.hash&&pg.dataset.m3k){m3Go(k);return}if(++n<25)setTimeout(w,160)})()}
function sallTap(act){const t=document.createElement('button');t.dataset.act=act;t.hidden=true;document.body.appendChild(t);t.click();t.remove()}
function sallLg(act){rtOpenHash('league');setTimeout(()=>{if(location.hash==='#league')sallTap(act)},900)}
const SALL_M=[
 ['배역 투표','배역 카드를 보고 한 명씩 캐스팅','캐스팅 투표하기 덱','cast',()=>rtOpenHash('cast')],
 ['VS 한판','둘 중 한 명 고르기','대결 브이에스 커플 광고','cast',()=>rtOpenHash('vs')],
 ['촉','결과를 미리 맞히고 포인트 받기','예측 포인트 내기','cast',()=>rtOpenHash('pm')],
 ['리그','다섯 배우로 우리 팀 꾸리기','판타지 리그 우리 팀 내 팀','cast',()=>rtOpenHash('league')],
 ['영입 시장','리그에 모실 배우 찾기','리그 배우 영입 비용 모시기','cast',()=>sallLg('flmkt')],
 ['리그 규칙과 점수표','점수, 카드, 영입 비용','리그 룰 방법 주목 카드 원석','cast',()=>sallTap('flrules')],
 ['리그 순위','팀 순위와 보상','랭킹 리더보드','cast',()=>sallLg('fl2more')],
 ['작품 도감','연도와 장르로 보기','아카이브 영화 드라마','exp',()=>rtOpenHash('explore')],
 ['배우 도감','이름과 대표작으로 보기','아카이브 연예인','exp',()=>rtOpenHash('actors')],
 ['배역 도감','16가지 결로 보기','아카이브 캐릭터 유형 배역 지도','exp',()=>rtOpenHash('types')],
 ['내 도감','내가 만난 배우와 작품','아카이브 소장 선반','exp',()=>rtOpenHash('mydex')],
 ['이야기','팬 이야기와 소식 넘겨 보기','글 뉴스 소식 피드','talk',()=>rtOpenHash('talk')],
 ['작품 제안하기','보고 싶은 작품을 투표로','판 열기 신청 요청','talk',()=>rtOpenHash('props')],
 ['내 캐스팅','내가 고른 배우와 성향','나 투표 기록 명함 성향 리포트','me',()=>sallMe('cast')],
 ['내 최애','좋아하는 배우와 작품','팬 즐겨찾기 캘린더','me',()=>sallMe('fav')],
 ['내 게임','촉과 리그 성적','나 포인트 적중률','me',()=>sallMe('game')],
 ['설정','계정, 저장, 닉네임 검색 허용','로그아웃 저장 코드 친구 초대 알림 로그인','me',()=>sallMe('set')],
 ['계정 삭제','기록을 지우고 떠나기','탈퇴','me',()=>{if(USER)acdOpen();else location.href='/delete.html'}],
 ['이용약관','','약관 규정','me',()=>{location.href='/terms.html'}],
 ['개인정보처리방침','','개인정보 보호','me',()=>{location.href='/privacy.html'}],
 ['문의하기','support@castverse.app','고객센터 신고 도움 이메일','me',()=>{location.href='mailto:support@castverse.app'}]];
function sallMenu(q){const T=String(q).split(/\s+/).map(sallN).filter(Boolean),n=sallN(q);if(!T.length)return [];
 return SALL_M.map((m,i)=>({m,i,t:sallN(m[0]),h:sallN(m[0]+m[2])})).filter(x=>n.length<2?x.t===n:T.every(t=>x.h.includes(t))).sort((a,b)=>(b.t===n)-(a.t===n)||b.t.includes(n)-a.t.includes(n)||a.i-b.i).slice(0,6).map(x=>({i:x.i,ex:x.t===n||(n.length>3&&x.t.includes(n))}))}
/* ---------- 카드와 줄 ---------- */
const sallVer=c=>typeof verLabel==='function'?verLabel(c)||'':'';
const sallRow=(k,i,ph,b,s)=>`<button type="button" class="sall-r" data-act="sall-go" data-k="${k}" data-i="${i}">${ph}<span><b>${esc(b)}</b>${s?`<small>${esc(s)}</small>`:''}</span></button>`;
const sallI=p=>`<i class="sall-i" aria-hidden="true">${arcIc(p,20)}</i>`;
const SALL_R={people:arcActor,roles:arcRole,
 works:x=>arcWork(x).replace('</button>',`<span class="cap2"><b>${esc(x.t)}</b><small>${esc(x.y||'')}</small></span></button>`),
 vote:(x,i)=>`<button type="button" class="arc-c w" data-act="sall-go" data-k="vote" data-i="${i}">${arcGlow(arcPo(x.p))}<span class="ph"${arcBg(arcPo(x.p))}>${x.p?'':`<i>${esc(x.t)}</i>`}</span><span class="cap2"><b>${esc(x.t)}</b><small>${esc(x.rid?`${chS(x.ch||'')} 역${x.c?`, ${dnS(x.c)}`:''}`:sallVer(x.cat))}</small></span></button>`,
 play:(x,i)=>{const ab=x.a&&x.b?`${dnS(x.a)} 대 ${dnS(x.b)}`:'',r=x.t?`《${x.t}》${x.ch?` ${chS(x.ch)} 역`:''}`:'';return sallRow('play',i,sallI(RT_IC[x.vs?'vs':'pm']),x.q||ab||r,(x.vs?'VS 한판':'촉')+(x.q?(ab&&!/예|아니/.test(x.a)?', '+ab:''):r?', '+r:''))},
 talk:(x,i)=>sallRow('talk',i,sallI(RT_IC.talk),x.body,[x.nick,x.k==='fan'?`${dnS(x.t)} 팬 라운지`:`《${x.t}》${x.ch?` ${chS(x.ch)} 역`:''}`].filter(Boolean).join(', ')),
 news:(x,i)=>sallRow('news',i,x.thumb?`<i class="sall-th"${arcBg(x.thumb)} aria-hidden="true"></i>`:sallI(RT_IC.info),x.title,[x.source,x.pub?new Date(x.pub).toLocaleDateString('ko-KR',{month:'long',day:'numeric'}):''].filter(Boolean).join(', ')),
 user:(x,i)=>sallRow('user',i,`<i class="sall-av" aria-hidden="true">${(typeof avHTML==='function'&&avHTML(x.av))||esc(String(x.n).slice(0,1))}</i>`,x.n,'프로필 보기'),
 menu:x=>sallRow('menu',x.i,sallI(RT_IC[{cast:'vote',exp:'work',talk:'talk',me:'actor'}[SALL_M[x.i][3]]]),SALL_M[x.i][0],SALL_M[x.i][1])};
const SALL_G=['people','works','roles','vote'];
/* ---------- 화면 ---------- */
function sallChips(){return `<nav class="sall-ch" aria-label="찾을 종류">${SALL_CH.map(([k,l])=>`<button type="button" class="ds-chip${SALL.f===k?' on':''}" data-act="sall-f" data-k="${k}" aria-pressed="${SALL.f===k}">${l}</button>`).join('')}</nav>`}
function sallHint(){const L=SALL_M.map((m,i)=>({i,g:m[3]})).filter(x=>x.g===SALL.ctx).slice(0,4);
 return `<p class="arc-sp">배우, 작품, 배역, 열린 투표, 팬 이야기, 회원, 메뉴를 한 번에 찾아요. ${SALL_CTX[SALL.ctx]||''}</p><section class="sall-s"><header><h2>바로 가기</h2></header><div class="sall-l">${L.map(SALL_R.menu).join('')}</div></section>`}
function sallOut(){const b=document.getElementById('arcFr'),d=ARC.find;if(!b||!d)return;const q=ARC.q,n=sallN(q),f=SALL.f;
 let O=(SALL_ORD[SALL.ctx]||SALL_ORD.exp).slice();
 const own=d.people.filter(x=>!x.cast).map(x=>[sallN(x.n),sallN(dispName(x.n))]);/* 출연진이 아니라 이름으로 찾은 배우 */
 const T=[...(SALL.late?[]:d.works),...d.vote].map(x=>String(x.t||'')),tt=T.map(sallN),en=!SALL.late&&d.works.length&&/^[\x20-\x7e]{3,}$/.test(q)&&/[a-z]/i.test(q)&&!own.length,/* 영어 제목으로 찾은 작품(서버는 한국어 제목만 돌려줌) */
  tw=n&&!own.some(a=>a.includes(n))&&(en||tt.includes(n)||(n.length>1&&(T.some(t=>t.split(/\s+/).some(w=>sallN(w)===n))||(tt.some(t=>t.includes(n))&&!own.some(a=>a.some(t=>t.includes(n)))))));/* 작품 제목으로 찾음 */
 const sim=d.people.length&&!d.people.some(x=>x.cast||x.ex||sallN(x.n+dispName(x.n)).includes(n));/* 이름이 비슷하기만 한 배우 */
 if(d.people.length&&d.people.every(x=>x.cast)&&O.indexOf('people')<O.indexOf('works'))O=O.filter(k=>k!=='people'),O.splice(O.indexOf('works')+1,0,'people');/* 작품 이름으로 찾으면 작품 다음에 출연진 */
 const far=!en&&d.works.length&&!d.works.some(x=>{const t=sallN(x.t);return t.includes(n)||(t.length>1&&n.includes(t))});/* 제목이 비슷하기만 한 작품 */
 if(tw)O=[...SALL_TW,...O.filter(k=>!SALL_TW.includes(k))];
 if(sim)O=O.filter(k=>k!=='people').concat('people');
 if(SALL.late||far)O=O.filter(k=>k!=='works').concat('works');
 if(d.menu.some(x=>x.ex))O=['menu',...O.filter(k=>k!=='menu')];
 const nm=k=>k==='people'?(d.people.some(x=>x.cast)?'이 작품에 나온 배우':sim?'혹시 이 배우를 찾으셨나요?':'배우'):k==='vote'?'열린 투표':SALL_CH.find(c=>c[0]===k)[1];
 const sec=k=>{const L=d[k]||[];if(!L.length||(f!=='all'&&f!==k))return '';const m=f==='all'?3:99;
  return `<section class="sall-s" data-g="${k}"><header><h2>${nm(k)}</h2>${L.length>m?`<button type="button" class="ds-link" data-act="sall-f" data-k="${k}">${L.length}개 모두 보기</button>`:''}</header><div class="${SALL_G.includes(k)?'arc-sg':'sall-l'}">${L.slice(0,m).map((x,i)=>SALL_R[k](x,i)).join('')}</div></section>`};
 const h=O.map(sec).join(''),some=O.some(k=>(d[k]||[]).length),jq=(a,c)=>`'${esc(q)}'${jj(q,a,c).slice(q.length)}`;
 const prop=`<button type="button" class="ds-btn sec sm" data-act="arc-go" data-h="props">보고 싶은 작품 제안하기</button>`;
 b.innerHTML=(SALL.err?'<p class="arc-sp">일부 결과를 불러오지 못했어요. <button type="button" class="ds-link" data-act="sall-re">다시 찾기</button></p>':'')+(h||(some?`<p class="arc-e">이 칸에는 ${jq('이라는','라는')} 결과가 없어요<button type="button" class="ds-btn sec sm" data-act="sall-f" data-k="all">전체 결과 보기</button></p>`:SALL.err?'':`<p class="arc-e">${jq('을','를')} 찾지 못했어요${prop}</p>`));
 const L=d.people.filter(x=>!arcFace(x.n,x.p)).map(x=>x.n);if(L.length&&typeof loadNames==='function'&&!d._nm){d._nm=1;loadNames(L).then(()=>{if(ARC.find===d&&ARC.v==='find'){const t=b.scrollTop;sallOut();b.scrollTop=t}}).catch(()=>{})}}
async function sallRun(q){q=q.trim();ARC.q=q;const n=ARC.fn=(ARC.fn||0)+1,b=()=>document.getElementById('arcFr');ARC.find=null;SALL.err=SALL.late=false;
 if(!q){if(b())b().innerHTML=sallHint();return}
 if(b()){b().innerHTML=`<div class="arc-sg">${arcSkel(6)}</div>`;b().scrollTop=0}
 const [a,m]=await Promise.all([rpc('arc_find',{q}).catch(()=>null),rpc('find_more',{q}).catch(()=>null)]);if(n!==ARC.fn)return;
 if(!a&&!m){if(b())b().innerHTML=`<p class="arc-e">찾는 중에 문제가 생겼어요<button type="button" class="ds-btn sec sm" data-act="sall-re">다시 찾기</button></p>`;return}
 SALL.err=!a||!m;const M=m||{},d=ARC.find={works:[],roles:[],people:[],...(a||{}),vote:M.vote||[],play:[...(M.vs?[{vs:M.vs,t:M.vs.title,ch:M.vs.ch,a:M.vs.a.name,b:M.vs.b.name}]:[]),...(M.chok||[])],talk:M.talk||[],news:M.news||[],user:M.user||[],menu:sallMenu(q)};
 {const nq=sallN(q),ok=x=>x.cast||x.ex||sallN(x.n+dispName(x.n)).includes(nq);if(d.people.some(ok))d.people=d.people.filter(ok);
  /* 12/23: 영문 이름으로 배우를 찾았으면 제목에 그 말이 없는 작품은 뺌(글자 몇 개만 겹친 관계없는 포스터가 섞였음) */
  if(!/[가-힣]/.test(q)&&nq.length>=5&&d.people.length&&!d.people.some(x=>x.cast))d.works=d.works.filter(x=>sallN(x.t).includes(nq))}/* 맞는 이름이 있으면 비슷한 이름은 뺌 */
 sallOut();try{track('arc_find',{m:{q:d.user.length?'':q,c:SALL.ctx,n:SALL_CH.slice(1).map(([k])=>d[k].length).join(',')}})}catch(x){}
 if(a&&!d.works.length&&q.length>1)try{const r=await fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q})});const j=await r.json(),L=(j.results||j.items||j.list||(Array.isArray(j)?j:[])).slice(0,6).map(x=>({k:((x.m||x.media)==='movie'?'movie':'tv')+':'+(x.id||x.tmdb_id),t:x.title,y:x.year,p:x.poster||''})).filter(x=>/\d$/.test(x.k));
  if(n===ARC.fn&&L.length&&ARC.find===d){d.works=L;SALL.late=true;const t=b()?b().scrollTop:0;sallOut();if(b())b().scrollTop=t}}catch(x){}}
/* ---------- 누르기 ---------- */
async function sallVs(v){try{await duelImgs([v.a.name,v.b.name])}catch(e){}
 if(hcImg(v.a.name)&&hcImg(v.b.name)){DUEL=Object.assign({vsf:true,hi:null,res:null,t0:performance.now()},v);if(typeof VSF_INK!=='undefined')VSF_INK='';rtOpenHash('vs');setTimeout(()=>{try{renderDuel()}catch(e){}},60);return}
 rtOpenHash('vs')}
function sallGo(k,i){if(k==='menu'){SALL_M[i][4]();return}const x=((ARC.find||{})[k]||[])[i];if(!x)return;
 if(k==='vote'){if(x.rid)goDeck(x.tid,+x.rid,+x.cid||null,'find');else rtOpenHash(x.tid);return}
 if(k==='play'){if(x.vs){sallVs(x.vs);return}PM.want=+x.id;PM.list=null;PM.done=null;PM.side=null;rtOpenHash('pm');return}
 if(k==='talk'){if(x.k==='fan')rtOpenHash(`a/${x.t}~${+x.pid}`);else arcTalk(x.tid);return}
 if(k==='news'){nwSheet(x);return}
 if(k==='user')rtOpenHash('u/'+encodeURIComponent(x.n))}
if(SALL_ON&&ARC_ON){
 arcFindRun=sallRun;arcFindOut=sallOut;
 arcFindPaint=function(e){ARC.pk=null;e.innerHTML=`${sallChips()}<div class="arc-sc" id="arcFr"></div>${fbBar({f:'arcF',id:'arcQ',ph:'배우, 작품, 투표, 이야기',lab:'캐스트버스 전체에서 찾기',q:ARC.q,back:'sall-back',bl:'보던 화면으로'})}`;
  if(ARC.find)sallOut();else if(ARC.q)sallRun(ARC.q);else{document.getElementById('arcFr').innerHTML=sallHint();document.getElementById('arcQ').focus({preventScroll:true})}};
 /* 돋보기를 누른 탭을 기억. 찾기 화면에서는 그 탭이 그대로 켜져 있어 아카이브 소속으로 보이지 않음 */
 const g=fndGo;fndGo=function(){if(location.hash!=='#find'||RT.k){const i=RT.k?(RT.k==='exp'?1:0):navItems().findIndex(x=>x[3]);SALL.ctx=SALL_IX[i]||'exp';SALL.back={k:RT.k,h:decodeURIComponent(location.hash.slice(1)),st:UI2.st.slice()};SALL.f='all';try{sessionStorage.setItem('dc_sall',SALL.ctx)}catch(e){}}return g.apply(this,arguments)};
 const nv=navItems;navItems=function(){const L=nv.apply(this,arguments);if(location.hash!=='#find')return L;const c=SALL_IX.indexOf(SALL.ctx);return L.map((x,i)=>{x=x.slice();x[3]=i===c;return x})};
 const tb=renderTabbar;renderTabbar=function(){const r=tb.apply(this,arguments);const b=document.querySelector('#tabbar .fnd-b');if(b){b.classList.toggle('on',location.hash==='#find');b.setAttribute('aria-label','캐스트버스 전체에서 찾기')}return r};
 document.addEventListener('click',e=>{const b=e.target.closest('#arc [data-act^="sall-"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act,k=b.dataset.k;
  /* 돌아가기: 돋보기를 누른 화면으로. 주소로 바로 들어왔으면 켜진 탭의 첫 화면으로 */
  if(a==='sall-back'){const o=SALL.back||{},root={cast:'cast',exp:'explore',talk:'talk',me:'me'};SALL.back=null;/* 뒤로 칩의 지나온 길도 돋보기를 누르기 전으로 */UI2.busy=true;try{hashGo(o.h||root[SALL.ctx]||'cast')}finally{UI2.busy=false}UI2.st=o.st||[];ui2Save();if(o.k)setTimeout(()=>rtShow(o.k,'back'),80);return}
  if(a==='sall-re'){sallRun(ARC.q);return}
  if(a==='sall-f'){SALL.f=k;document.querySelectorAll('.sall-ch .ds-chip').forEach(c=>{const on=c.dataset.k===k;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on);if(on&&b.closest('#arcFr')){const w=c.parentElement;w.scrollTo({left:c.offsetLeft-w.clientWidth/2+c.offsetWidth/2,behavior:'smooth'})}});if(ARC.find){sallOut();document.getElementById('arcFr').scrollTop=0}return}
  try{track('find_open',{m:{k,c:SALL.ctx}})}catch(x){}sallGo(k,+b.dataset.i)},true);
 /* 목록 상한(종류마다 5개) 밖의 촉을 골라 열면 그 촉만 따로 받아 맨 앞에 둠. 공유 주소 #pm/번호와 배우 페이지에서 연 촉도 함께 */
 const pl=pmLoad;pmLoad=async function(){const w=PM.want,r=await pl.apply(this,arguments);if(w&&!ckFind(w)){try{const m=await rpc('pm_one',{p_id:+w});if(m&&m.id){PM.list=[m,...(PM.list||[])];if(m.a&&m.b)await loadNames([m.a.name,m.b.name].filter(Boolean))}}catch(e){}PM.want=null}return r};
 /* ---------- 나 탭 설정: 닉네임 검색 허용(12/22 David: 스스로 켠 회원만) ---------- */
 const FB={uid:null,on:false,can:false,busy:false};
 /* 프로필 공개를 바꾸면(live_vis.js) 켤 수 있는지 다시 물음 */addEventListener('cv-vis',()=>{FB.uid=null;const c=document.getElementById('sallFb');if(c)c.remove()});
 const fbSet=b=>{b.setAttribute('aria-checked',FB.on);b.classList.toggle('on',FB.on===true);b.textContent=FB.on?'켜짐':'꺼짐'};
 if(typeof m3Tag==='function'){const mt=m3Tag;m3Tag=function(pg){
  if(USER&&PROF&&M3.k==='set'&&pg.classList.contains('user')){
   if(FB.uid!==USER.id){FB.uid=USER.id;FB.can=false;rpc('findable_get').then(d=>{FB.on=!!(d&&d.on);FB.can=!!(d&&d.can)}).catch(()=>{setTimeout(()=>{FB.uid=null},15000)})}
   else if(FB.can&&!pg.querySelector('#sallFb')){const at=pg.querySelector(':scope>.acct-out');(at?h=>at.insertAdjacentHTML('beforebegin',h):h=>pg.insertAdjacentHTML('beforeend',h))(`<section id="sallFb" class="sv-card sall-fb"><div><b>닉네임으로 나를 찾을 수 있게</b><button type="button" role="switch" class="ds-chip" data-act="sall-fb" aria-label="닉네임으로 나를 찾을 수 있게"></button></div><p>켜면 다른 사람이 검색에서 내 닉네임과 프로필 그림을 보고, 눌러서 내 프로필 페이지로 올 수 있어요. 언제든 끌 수 있어요</p></section>`);fbSet(pg.querySelector('#sallFb [role=switch]'))}}
  return mt.apply(this,arguments)}}
 /* 한 글자(궁, 시)도 잠깐 멈추면 찾고, 다 지우면 안내로 돌아감. 두 글자부터는 live_arc.js가 찾음 */
 let ft1=0;document.addEventListener('input',e=>{if(e.target.id!=='arcQ')return;clearTimeout(ft1);const v=e.target.value.trim();if(!v)sallRun('');else if(v.length===1&&/[가-힣a-z0-9]/i.test(v))ft1=setTimeout(()=>{if(v!==ARC.q)sallRun(v)},700)});
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="sall-fb"]');if(!b)return;e.preventDefault();e.stopPropagation();if(FB.busy)return;FB.busy=true;const to=!FB.on;
  try{FB.on=!!(await rpc('findable_set',{p_on:to}));toast(FB.on?'이제 닉네임으로 나를 찾을 수 있어요':'이제 검색에 나오지 않아요');track('findable',{m:{on:FB.on?1:0}})}catch(x){toast(errMsg(x))}FB.busy=false;const n=document.querySelector('#sallFb [role=switch]');if(n)fbSet(n)},true)}
