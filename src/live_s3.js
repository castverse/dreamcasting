/* ===== 3단계: 교류(플랫폼 설계 리뷰) =====
   안목 팔로우(남의 페이지), 내가 따르는 안목과 나와 닮은 안목(감독 칸), 친구 리그(크루 대신, 순위만), 팬덤 대항전(모두와 배우 탭) */
let MYEYES=null,MYLG=null,FANDOM=null,FANDOM_AT=0;
async function s3Eyes(){try{MYEYES=await rpc('my_eyes',{lim:10})}catch(e){}return MYEYES}
async function s3Lg(){try{MYLG=await rpc('my_leagues')}catch(e){MYLG=MYLG||[]}return MYLG}
const s3Hit=s=>!s?'':s.hits==null?`${+s.picked||0}개 고름`:`${+s.picked||0}개 중 ${+s.hits}개 적중`;
const s3Eye=e=>e&&+e.n?`촉 ${+e.n}개 중 ${+e.hits}개`:'';
const s3U=n=>`#u/${encodeURIComponent(n)}`;

/* ---------- 남의 페이지: 팔로우 ---------- */
async function s3FollowBar(nick){const pg=document.querySelector('.pg.user');if(!pg||pg.querySelector('#s3Fol'))return;
 const el=document.createElement('div');el.id='s3Fol';el.className='s3fol';el.innerHTML='<span class="s3c">불러오는 중</span>';(pg.querySelector('.c2me .top')||pg.firstElementChild||pg).after(el);
 let st={followers:0,following:0,me:false};try{st=await rpc('user_follow_stats',{nick})||st}catch(e){}
 el.innerHTML=`<span class="s3c"><b>${+st.followers}</b> 팔로워 <b>${+st.following}</b> 팔로잉</span><button class="b sm${st.me?'':' buy'}" data-act="s3follow" data-n="${esc(nick)}" aria-pressed="${!!st.me}">${st.me?'팔로잉':'안목 팔로우'}</button>`}
(function(){const f=renderUser;renderUser=function(d){f.apply(this,arguments);try{if(d&&!d.me&&d.profile&&d.profile.nickname)s3FollowBar(d.profile.nickname)}catch(e){console.error(e)}}})();
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="s3follow"]');if(!b)return;e.preventDefault();if(needLogin())return;b.disabled=true;
 try{const r=await rpc('user_follow_toggle',{nick:b.dataset.n});const on=!!r.following;
  document.querySelectorAll(`[data-act="s3follow"][data-n="${CSS.escape(b.dataset.n)}"]`).forEach(x=>{x.textContent=on?'팔로잉':(x.dataset.short?'팔로우':'안목 팔로우');x.classList.toggle('buy',!on);x.setAttribute('aria-pressed',on)});
  const c=$('#s3Fol .s3c b');if(c&&b.closest('#s3Fol'))c.textContent=+r.followers;
  toast(on?`${b.dataset.n} 님의 안목을 따라가요`:'팔로우를 그만뒀어요');MYEYES=null;track('user_follow',{m:{on:on?1:0}})}catch(x){toast(errMsg?errMsg(x):x.message)}b.disabled=false});

/* ---------- 감독 칸: 따르는 안목, 닮은 안목, 친구 리그 ---------- */
function s3EyesHTML(x){if(!x)return '';const fl=x.following||[],sm=x.similar||[];
 return `<section class="me-c" id="s3Eyes"><header><h3>내가 따르는 안목</h3><small>이번 시즌 적중은 금요일 발표 뒤에 보여요</small></header>
 ${fl.length?`<ul class="s3ls">${fl.map(p=>`<li><a href="${s3U(p.nickname)}"><span class="s3av">${esc(String(p.nickname).slice(0,1))}</span><span><b>${esc(p.nickname)}</b><small>${[`이번 시즌 ${s3Hit(p.season)}`,p.prev?`지난 시즌 ${s3Hit(p.prev)}`:'',s3Eye(p.eye)].filter(Boolean).join(', ')}</small></span></a></li>`).join('')}</ul>`
  :'<p class="me-e">아직 따르는 사람이 없어요. 촉 순위나 아래 닮은 안목에서 골라 보세요</p>'}
 ${sm.length?`<h4 class="s3h4">나와 닮은 안목</h4><ul class="s3ls">${sm.map(p=>`<li><a href="${s3U(p.nickname)}"><span class="s3av">${esc(String(p.nickname).slice(0,1))}</span><span><b>${esc(p.nickname)}</b><small>같은 배역에 같은 배우를 ${+p.same}번 골랐어요</small></span></a><button class="b sm buy" data-act="s3follow" data-short="1" data-n="${esc(p.nickname)}">팔로우</button></li>`).join('')}</ul>`:''}</section>`}
function s3LgHTML(ls){ls=ls||[];
 return `<section class="me-c" id="s3Lg"><header><h3>친구 리그</h3><small>친구끼리 시즌 적중 순위만 겨뤄요. 포인트를 걸지 않아요</small></header>
 ${ls.map(l=>`<article class="s3lg"><header><b>${esc(l.name)}</b><small>시즌 ${+l.season}, ${(l.members||[]).length}명</small></header>
  <ol>${(l.members||[]).map((m,i)=>`<li class="${m.me?'me':''}"><b class="num">${i+1}</b><a href="${s3U(m.nickname)}">${esc(m.nickname)}</a><small>${s3Hit(m.season)}</small></li>`).join('')}</ol>
  <div class="s3lgb"><button class="b sm buy" data-act="s3lgshare" data-c="${esc(l.code)}" data-n="${esc(l.name)}">친구 부르기</button><span class="s3code">코드 <b>${esc(l.code)}</b></span><button class="b sm" data-act="s3lgleave" data-id="${+l.id}" data-n="${esc(l.name)}">나가기</button></div></article>`).join('')}
 ${ls.length<5?`<div class="s3lgf"><input id="s3LgName" maxlength="20" placeholder="새 리그 이름 (2~20자)" aria-label="새 리그 이름"><button class="b sm buy" data-act="s3lgnew">만들기</button></div>
 <div class="s3lgf"><input id="s3LgCode" maxlength="8" placeholder="친구에게 받은 리그 코드" aria-label="리그 코드" style="text-transform:uppercase"><button class="b sm" data-act="s3lgjoin">들어가기</button></div>
 <p class="me-e">리그 하나에 30명까지, 한 사람이 5개 리그까지 들어갈 수 있어요</p>`:''}</section>`}
function s3Paint(){const d=$('#meDir');if(!d)return;
 const put=(id,h)=>{const o=$('#'+id);if(o)o.outerHTML=h||'';else if(h)d.insertAdjacentHTML('beforeend',h)};
 put('s3Lg',MYLG?s3LgHTML(MYLG):'');put('s3Eyes',s3EyesHTML(MYEYES))}
(function(){const f=meDirHTML;meDirHTML=function(x){const h=f.apply(this,arguments);setTimeout(()=>{s3Paint();Promise.all([s3Eyes(),s3Lg()]).then(s3Paint)},0);return h}})();
function s3LgUrl(c){return location.origin+location.pathname.replace(/index\.html$/,'')+'?league='+encodeURIComponent(c)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="s3lgnew"],[data-act="s3lgjoin"],[data-act="s3lgleave"],[data-act="s3lgshare"]');if(!b)return;e.preventDefault();if(needLogin())return;const a=b.dataset.act;
 try{if(a==='s3lgnew'){const n=($('#s3LgName').value||'').trim();if(n.length<2){toast('리그 이름을 2자 이상 적어 주세요');return}const r=await rpc('league_create',{nm:n});toast(`${r.name} 리그를 만들었어요. 친구 부르기로 코드를 보내 보세요`);track('league_create',{})}
  else if(a==='s3lgjoin'){const c=($('#s3LgCode').value||'').trim();if(!c){toast('리그 코드를 적어 주세요');return}const r=await rpc('league_join',{c});toast(r.already?`이미 ${r.name} 리그에 있어요`:`${r.name} 리그에 들어왔어요`);track('league_join',{})}
  else if(a==='s3lgleave'){if(!confirmSoft(b,`${b.dataset.n} 리그에서 나갈까요?`))return;await rpc('league_leave',{lid:+b.dataset.id});toast('리그에서 나왔어요');track('league_leave',{})}
  else if(a==='s3lgshare'){const c=b.dataset.c,u=s3LgUrl(c),tx=`캐스트버스 "${b.dataset.n}" 리그에서 이번 주 캐스팅 적중을 겨뤄요. 리그 코드 ${c}`;
   try{if(navigator.share)await navigator.share({text:tx,url:u});else{await navigator.clipboard.writeText(tx+' '+u);toast('리그 링크를 복사했어요')}}catch(x){}track('league_share',{});return}
  await s3Lg();s3Paint()}catch(x){toast(errMsg?errMsg(x):x.message)}});
/* 두 번 눌러 확인(브라우저 확인 창 대신) */
function confirmSoft(b,msg,lb){if(b.dataset.sure){delete b.dataset.sure;return true}b.dataset.sure=1;const t=b.textContent;b.textContent=lb||'한 번 더 누르면 나가요';toast(msg);setTimeout(()=>{if(b.dataset.sure){delete b.dataset.sure;b.textContent=t}},4000);return false}
/* ?league=코드 로 들어오면 로그인 뒤 자동 참가 */
(function(){try{const q=new URLSearchParams(location.search),c=q.get('league');if(c){localStorage.setItem('dcLeague',c.toUpperCase().trim());q.delete('league');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}}catch(e){}})();
setInterval(async()=>{let c;try{c=localStorage.getItem('dcLeague')}catch(e){}if(!c||!USER||!PROF)return;try{localStorage.removeItem('dcLeague')}catch(e){}
 try{const r=await rpc('league_join',{c});toast(r.already?`이미 ${r.name} 리그에 있어요`:`${r.name} 리그에 들어왔어요. 나 탭에서 순위를 볼 수 있어요`);MYLG=null;track('league_join',{m:{via:'link'}})}catch(x){toast(errMsg?errMsg(x):x.message)}},2000);

/* ---------- 팬덤 대항전 ---------- */
async function fandomLoad(){if(FANDOM&&Date.now()-FANDOM_AT<120000)return FANDOM;try{FANDOM=await rpc('fandom_week',{lim:5});FANDOM_AT=Date.now();const ns=(FANDOM.top||[]).map(x=>x.name);if(ns.length)await loadNames(ns).catch(()=>{})}catch(e){/* 12/16 밤 데이터 해자: 서버 스위치 moat_login이 켜지면 비로그인은 login_required, 맛보기 안내만 */if(/login_required/.test(String(e&&e.message||e)))FANDOM={locked:true},FANDOM_AT=Date.now()}return FANDOM}
function fandomHTML(f){if(f&&f.locked)return `<section class="s3fd s3lock" id="s3Fandom" aria-label="팬덤 대항전"><header><div><small>팬덤 대항전</small><h3>이번 주 화력이 가장 많이 오른 배우</h3></div></header><p class="s3note">이번 주 순위는 로그인하면 볼 수 있어요. 내 최애가 몇 위인지도 함께 보여 드려요</p><button class="b buy" data-act="s3login">로그인하고 보기</button></section>`;if(!f||!(f.top||[]).length)return '';const mx=Math.max(...f.top.map(x=>+x.gain||0),1);
 return `<section class="s3fd" id="s3Fandom" aria-label="팬덤 대항전"><header><div><small>시즌 ${+f.no} 팬덤 대항전</small><h3>이번 주 화력이 가장 많이 오른 배우</h3></div><a href="#actors">배우 탭</a></header>
 <ol>${f.top.map((x,i)=>{const nm=dnS(x.name);return `<li><b class="num">${i+1}</b><a class="s3fdn" href="#a/${encodeURIComponent(x.name)}~${+x.pid}">${vsFace(x.name)}<span><b>${esc(nm)}</b><small>화력 +${fmt(+x.gain)}${+x.new_fans?`, 새 팬 ${+x.new_fans}명`:''}</small></span></a><span class="s3bar"><i style="width:${Math.round((+x.gain||0)/mx*100)}%"></i></span>${x.mine?'<em>최애</em>':''}</li>`}).join('')}</ol>
 <p class="s3note">화력은 팬 수와 표로 매겨요. 팬이 되고 후보 판에 한 표를 보태면 올라가요</p></section>`}
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);if(curView()!=='hub')return;
 const put=()=>{const box=$('#hub');if(!box||curView()!=='hub')return;const o=$('#s3Fandom');if(o)o.remove();const h=fandomHTML(FANDOM);if(!h)return;const sn=$('#hbSeason');
  if(sn)sn.insertAdjacentHTML('afterend',h);else{const hero=box.querySelector('.hb-hero');if(hero)hero.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('afterbegin',h)}};
 put();fandomLoad().then(put)}})();
(function(){const f=acRender;acRender=function(){f.apply(this,arguments);const box=$('#acHub');if(!box)return;
 const put=()=>{if(curView()!=='actors')return;const o=box.querySelector('#s3Fandom');if(o)o.remove();const h=fandomHTML(FANDOM);if(!h)return;const hd=box.querySelector('.ac-hd');if(hd)hd.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('afterbegin',h)};
 put();fandomLoad().then(put)}})();
setTimeout(()=>fqRun('fandom',()=>fandomLoad().then(()=>{if(curView()==='hub'&&!$('#s3Fandom'))hubRender()})),300);

document.addEventListener('click',e=>{const b=e.target.closest('[data-act="s3login"]');if(!b)return;e.preventDefault();try{needLogin()}catch(x){}});
