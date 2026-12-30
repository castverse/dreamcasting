/* ===== 12/8 적중 인증(#hit/배역id, 207 cast_reveal): 공식 캐스팅 발표 전에 그 배우를 고른 팬이 자랑하는 화면과 공유 카드 =====
   알림(kind hit, link #hit/ID)에서 들어옴. 숫자는 서버가 계산(my_hit): 발표 며칠 전에 골랐는지, 몇 번째로 맞혔는지, 첫 검토 보도보다 먼저였는지
   공유 카드는 사진 없는 글자 카드(공유 원칙). 득표율은 발표 전 투표가 20명 이상일 때만 보여 줌 */
const HIT={d:null,rid:null};
(function(){const d=$('#deck');if(!d)return;const s=document.createElement('section');s.id='hitView';s.className='s6view';s.setAttribute('aria-label','캐스팅 적중');d.parentNode.insertBefore(s,d)})();
(function(){const f=navSpecial;navSpecial=function(h){const m=/^hit\/(\d+)$/.exec(h||'');
 if(m){VIEWX=null;showDeck(false);showHome(false);VIEWX='hit';renderTabbar();scrollTo({top:0});hitOpen(+m[1]);track('hit_view',{m:{rid:+m[1]}});return}f(h)}})();
const hitDay=t=>{const k=new Date(new Date(t).getTime()+9*3600e3);return `${k.getUTCFullYear()}년 ${k.getUTCMonth()+1}월 ${k.getUTCDate()}일`};
async function hitOpen(rid){const box=$('#hitView');if(!box)return;HIT.rid=rid;box.innerHTML='<p class="hb-e">불러오는 중</p>';
 try{HIT.d=await rpc('my_hit',{rid})}catch(e){HIT.d=null}if(HIT.rid!==rid||curView()!=='hit')return;hitRender()}
function hitRender(){const box=$('#hitView');const d=HIT.d;if(!box)return;
 /* 데스크탑: 아직 발표가 없으면 빈 화면 대신 그 배역 페이지 */if(!d&&typeof dtSize==='function'&&dtSize()&&HIT.rid){toast('아직 발표된 캐스팅이 아니에요');hashGo('role/'+HIT.rid);return}
 if(!d){box.innerHTML='<p class="hb-e">아직 발표된 캐스팅이 아니에요</p>';return}
 const me=d.me,t=esc(d.title),ch=esc(chS(d.ch||'')),nm=esc(dnS(d.name));let top='';
 if(me&&me.hit)top=`<small class="yr-ey">발표 전 적중</small><h2 class="ht-h">《${t}》 ${ch} 역<br><em>${nm}</em>, 맞혔어요</h2>
  <div class="yr-g2"><div><b class="ac">${me.days>0?`${me.days}일 전`:'당일'}</b><span>공식 발표보다 먼저</span></div><div><b>${me.rank}번째</b><span>이 배우를 맞힌 팬 중</span></div></div>
  ${me.before_rumor?'<p class="ht-rm">첫 출연 검토 보도보다도 먼저 골랐어요</p>':''}
  <p class="ht-at">내가 고른 날 ${hitDay(me.at)}, 공식 발표 ${hitDay(d.ann_at)}</p>
  <button class="yr-go" data-act="hitshare">적중 카드 공유</button>`;
 else if(me&&me.voted)top=`<small class="yr-ey">캐스팅 공식 발표</small><h2 class="ht-h">《${t}》 ${ch} 역은<br><em>${nm}</em></h2><p class="ht-at">나는 ${esc(jj(dnS(me.pick||''),'을','를'))} 골랐어요. 다음 발표에서 맞혀 봐요</p>`;
 else top=`<small class="yr-ey">캐스팅 공식 발표</small><h2 class="ht-h">《${t}》 ${ch} 역은<br><em>${nm}</em></h2>`;
 const st=`<section class="yr-card"><small>캐스트버스 팬 투표 기록</small><p class="ht-st">발표 전 투표 ${fmt(+d.voters)}명 중 ${fmt(+d.hits)}명이 ${esc(jj(dnS(d.name),'을','를'))} 골랐어요${d.share!=null?` (득표율 ${Math.round(d.share*100)}%)`:''}${+d.rumor_hits?`. ${fmt(+d.rumor_hits)}명은 첫 검토 보도보다 먼저였어요`:''}</p></section>`;
 box.innerHTML=`<div class="yr-s ht">${top}${st}<a class="yr-go ht-next" href="#${esc(d.tid)}">남은 배역 고르러 가기</a></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="hitshare"]');if(!b)return;e.preventDefault();const d=HIT.d;if(!d||!d.me||!d.me.hit)return;
 shOpen('hit',{tid:d.tid,rid:d.role_id,title:d.title,ch:chS(d.ch||''),name:dnS(d.name),days:d.me.days,rank:d.me.rank,rumor:!!d.me.before_rumor,at:hitDay(d.me.at),ann:hitDay(d.ann_at),hash:`#hit/${+d.role_id}`});track('hit_share',{m:{rid:d.role_id}})});
(function(){const f=shDraw;shDraw=function(kind,d,code){if(kind!=='hit')return f.apply(this,arguments);
 const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d');
 c.fillStyle='#0b0b0b';c.fillRect(0,0,SH_W,SH_H);c.fillStyle='#FF7A1A';c.fillRect(0,0,SH_W,14);c.textBaseline='alphabetic';
 c.fillStyle='#FF7A1A';c.font=`800 34px ${SH_F}`;c.fillText('CASTVERSE',72,110);
 const X=72,W=SH_W-144;let y=210;c.fillStyle='#a8a8a8';c.font=`600 38px ${SH_F}`;c.fillText('공식 발표 전에 맞혔어요',X,y);y+=90;
 c.fillStyle='#ffffff';const tt=`《${d.title}》 ${d.ch} 역`;shFit(c,tt,W,60,800);y=shWrap(c,tt,X,y,W,74,2)+40;
 c.fillStyle='#E6C77A';c.fillRect(X,y,10,170);c.fillStyle='#ffffff';const s=shFit(c,d.name,W-50,140,900);c.fillText(d.name,X+44,y+s*.88);y+=250;
 c.fillStyle='#E6C77A';c.font=`900 120px ${SH_F}`;const dt=d.days>0?`${d.days}일 전`:'발표 당일';c.fillText(dt,X,y+100);y+=150;
 c.fillStyle='#cfcfcf';c.font=`600 40px ${SH_F}`;c.fillText(`${d.rank}번째로 맞힌 팬${d.rumor?', 첫 검토 보도보다 먼저':''}`,X,y);y+=64;
 c.fillStyle='#8f8f8f';c.font=`500 32px ${SH_F}`;c.fillText(`내가 고른 날 ${d.at}`,X,y);y+=48;c.fillText(`공식 발표 ${d.ann}`,X,y);
 c.fillStyle='#1d1d1d';c.fillRect(X,SH_H-190,W,120);c.fillStyle='#ffffff';c.font=`700 38px ${SH_F}`;c.fillText(code?`초대 코드 ${code}`:'다음 캐스팅, 캐스트버스에서 먼저 맞혀요',X+36,SH_H-118);
 c.fillStyle='#a8a8a8';c.font=`500 28px ${SH_F}`;const host=location.host+location.pathname.replace(/index\.html$/,'');c.fillText(host,SH_W-X-36-c.measureText(host).width,SH_H-118);return cv}})();
(function(){const f=shText;shText=function(kind,d,code){if(kind!=='hit')return f.apply(this,arguments);
 const base=location.origin+location.pathname.replace(/index\.html$/,''),url=code?`${base}?invite=${code}`:base;
 const t=`《${d.title}》 ${d.ch} 역 ${d.name}, 공식 발표 ${d.days>0?d.days+'일 전에':'당일에'} 맞혔어요${d.rumor?'(첫 검토 보도보다 먼저)':''}. 다음 캐스팅은 누가 먼저 맞힐까요?`;
 return {text:code?`${t} 초대 코드 ${code}`:t,url:`${url}#hit/${+d.rid}`}}})();
