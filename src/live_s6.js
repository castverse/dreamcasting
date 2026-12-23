/* ===== 4단계: 제안판, 주간 캐스트버스 리포트, 배우 변신 지수 / 3단계 마무리: 토론 입장, 촉 순위 팔로우, 리그 배지 ===== */
const s6Err=x=>(typeof errMsg==='function'?errMsg(x):(x&&x.message)||'잠시 뒤 다시 해 주세요');
const s6Nm=n=>esc(dnS(n||''));

/* ---------- 제안판(#props): 보고 싶은 작품을 제안하고 공감을 모음. 공감이 많은 제안부터 판으로 열어요 ---------- */
let PROPS=null,PROPS_SRT='hot',PROPS_AT=0;
const PROP_K={remake:'리메이크',ip:'웹소설, 웹툰 실사화',hot:'화제작',etc:'기타'};
/* 12/5: 제안한 작품을 작품 DB(work)에서 찾아 포스터와 작품 정보 열기를 붙임. 리메이크 제안은 원작(가장 이른 해), 그 밖은 최근 작품 */
const PPW={};
function ppWkHTML(p){const w=PPW[p.title];if(!w)return '';return `<button class="pp-po" data-act="wk-open" data-m="${w.m}" data-id="${w.id}" aria-label="${esc(p.title)} 작품 정보"${w.po?` style="background-image:url('${esc(w.po)}')"`:''}>${w.po?'':`<span>${esc(p.title.slice(0,4))}</span>`}</button>`}
async function ppWorks(L){const need=[...new Set((L||[]).filter(p=>!p.tid&&!(p.title in PPW)).map(p=>p.title))].slice(0,30);if(!need.length)return false;need.forEach(t=>PPW[t]=null);
 try{const {data}=await sb.from('work').select('title,tmdb_id,media,year').in('title',need).limit(200);const kindOf=t=>((L.find(p=>p.title===t)||{}).kind);
  for(const t of need){const ws=(data||[]).filter(w=>w.title===t&&w.tmdb_id).sort((a,b)=>(+a.year||9999)-(+b.year||9999));if(!ws.length)continue;const w=kindOf(t)==='remake'?ws[0]:ws[ws.length-1];PPW[t]={m:w.media==='movie'?'movie':'tv',id:+w.tmdb_id,y:w.year}}
  /* 작품 DB에 없는 제목(예: 옛 외화)은 TMDB 검색 결과(meta work)로 */
  await Promise.all(need.filter(t=>!PPW[t]).slice(0,8).map(async t=>{try{const r=await fetch(SB_URL+'/functions/v1/meta',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({work:t})});if(!r.ok)return;const d=await r.json(),k=d&&d.pick;if(k&&k.id)PPW[t]={m:k.type==='영화'?'movie':'tv',id:+k.id,y:k.year,po:k.poster?String(k.poster).replace(/\/t\/p\/w\d+\//,'/t/p/w342/'):''}}catch(e){}}));
  const tks=need.filter(t=>PPW[t]&&!PPW[t].po).map(t=>PPW[t].m+':'+PPW[t].id);
  if(tks.length){const r=await fetch(SB_URL+'/functions/v1/tmdb',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({works:tks})});if(r.ok){const d=await r.json();for(const t of need){const w=PPW[t];if(w&&d.k&&d.k[w.m+':'+w.id])w.po=String(d.k[w.m+':'+w.id]).replace(/\/t\/p\/w\d+\//,'/t/p/w342/')}}}
  return true}catch(e){return false}}
/* 12/18 #84: 응답이 끝나지 않으면 PROPS가 null로 남아 "불러오는 중"에서 멈췄음. 8초 제한, 실패하면 다시 시도 안내(빈 목록으로 바꾸지 않음) */
let PROPS_ERR=false;
async function propsLoad(force){if(PROPS&&!force&&Date.now()-PROPS_AT<60000)return PROPS;
 try{PROPS=await Promise.race([rpc('prop_feed',{srt:PROPS_SRT,lim:40}),new Promise((_,rj)=>setTimeout(()=>rj(new Error('timeout')),8000))])||[];PROPS_AT=Date.now();PROPS_ERR=false}
 catch(e){PROPS_ERR=!PROPS;try{track('props_fail',{m:{t:String(e&&e.message||e).slice(0,40)}})}catch(x){}}return PROPS}
function propRow(p){return `<li class="pp${p.status==='accepted'?' acc':''}"><button class="pp-lk${p.liked?' on':''}" data-act="pplike" data-id="${+p.id}" aria-pressed="${!!p.liked}" aria-label="${esc(p.title)} 공감, 지금 ${+p.likes}"><i aria-hidden="true">${p.liked?'♥':'♡'}</i><b>${+p.likes}</b><small>${p.liked?'공감함':'나도 보고 싶어'}</small></button>${ppWkHTML(p)}
 <span class="pp-t"><b>${esc(p.title)}</b><small>${esc(PROP_K[p.kind]||'기타')}, ${esc(p.nick)}${p.status==='accepted'?', 판으로 열렸어요':''}</small>${p.note?`<span class="pp-n">${esc(p.note)}</span>`:''}</span>
 ${p.status==='accepted'&&p.tid?`<a class="b sm buy" href="#${esc(p.tid)}">판 보기</a>`:p.mine?'':`<button class="pp-rp" data-act="pprep" data-id="${+p.id}" aria-label="신고">신고</button>`}</li>`}
(function(){const d=$('#deck');if(!d)return;for(const [id,lb] of [['ppView','작품 제안판'],['rpView','주간 캐스트버스 리포트']]){const s=document.createElement('section');s.id=id;s.className='s6view';s.setAttribute('aria-label',lb);d.parentNode.insertBefore(s,d)}})();
(function(){const f=navSpecial;navSpecial=function(h){
 if(h==='props'){VIEWX=null;showDeck(false);showHome(false);VIEWX='props';renderTabbar();scrollTo({top:0});PROPS_ERR=false;ppRender();propsLoad(true).then(ppRender);track('props_view');return}
 const m=/^report(?:\/(-?\d+))?$/.exec(h||'');if(m){VIEWX=null;showDeck(false);showHome(false);VIEWX='report';renderTabbar();scrollTo({top:0});rpRender(m[1]!=null?+m[1]:null);track('report_view',{m:{no:m[1]||''}});return}
 f(h)}})();
(function(){const f=navItems;navItems=function(){const a=f.apply(this,arguments);if((curView()==='props'||curView()==='report')&&a[0])a[0][3]=true;return a}})();
function ppRender(){const box=$('#ppView');if(!box||curView()!=='props')return;const L=PROPS;
 box.innerHTML=`<div class="ac-hd"><h2>작품 제안판</h2><p>캐스트버스에서 가상 캐스팅을 해 보고 싶은 작품을 제안해 주세요. 공감이 많이 모인 제안부터 판으로 열어요</p></div>
 <form class="pp-f" id="ppForm"><input id="ppT" maxlength="40" placeholder="작품 이름 (예: 원작 웹소설, 리메이크하고 싶은 영화)" aria-label="작품 이름" required>
 <div class="pp-r"><select id="ppK" aria-label="종류">${Object.entries(PROP_K).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select><input id="ppN" maxlength="140" placeholder="한마디 (선택)" aria-label="한마디"></div>
 <button class="b buy" type="submit">제안하기</button><p class="fl-note">하루 3개까지 제안할 수 있어요. 이미 있는 제안이면 공감 1개로 합쳐져요. 신고가 3건 쌓이면 숨겨져요</p></form>
 <div class="pp-tabs" role="tablist">${[['hot','공감 많은 순'],['new','새 제안']].map(([k,v])=>`<button role="tab" aria-selected="${PROPS_SRT===k}" class="${PROPS_SRT===k?'on':''}" data-act="ppsrt" data-k="${k}">${v}</button>`).join('')}</div>
 ${L?(L.length?`<ul class="pp-ls">${L.map(propRow).join('')}</ul>`:'<p class="hb-e">아직 제안이 없어요. 첫 제안을 남겨 주세요</p>'):(PROPS_ERR?'<p class="hb-e">제안 목록을 불러오지 못했어요. <button class="pp-retry" data-act="ppretry">다시 불러오기</button></p>':'<p class="hb-e">불러오는 중</p>')}`}
document.addEventListener('submit',async e=>{if(e.target.id!=='ppForm')return;e.preventDefault();if(needLogin())return;const t=$('#ppT').value.trim();if(!t)return;const btn=e.target.querySelector('button[type=submit]');btn.disabled=true;
 try{const r=await rpc('prop_add',{t,k:$('#ppK').value,n:$('#ppN').value.trim()});toast(r.dup?`이미 있는 제안 《${r.title}》에 공감을 보탰어요`:'제안했어요. 공감이 모이면 판으로 열어요');track('prop_add',{m:{dup:r.dup?1:0}});
  PROPS_SRT=r.dup?PROPS_SRT:'new';await propsLoad(true);ppRender();hubPpPaint(true)}catch(x){toast(s6Err(x));btn.disabled=false}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="pplike"],[data-act="pprep"],[data-act="ppsrt"],[data-act="ppretry"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='ppsrt'){PROPS_SRT=b.dataset.k;PROPS=null;PROPS_ERR=false;ppRender();await propsLoad(true);ppRender();return}
 if(a==='ppretry'){PROPS_ERR=false;ppRender();await propsLoad(true);ppRender();return}
 if(needLogin())return;const id=+b.dataset.id;
 if(a==='pprep'){if(!confirmSoft(b,'이 제안을 신고할까요? 3건이 쌓이면 숨겨져요','한 번 더 누르면 신고해요'))return;b.disabled=true;try{await rpc('prop_report',{pid:id,why:''});toast('신고했어요');b.textContent='신고함'}catch(x){toast(s6Err(x));b.disabled=false}return}
 b.disabled=true;try{const r=await rpc('prop_like',{pid:id});(PROPS||[]).forEach(p=>{if(+p.id===id){p.liked=r.liked;p.likes=r.likes}});
  document.querySelectorAll(`[data-act="pplike"][data-id="${id}"]`).forEach(x=>{x.classList.toggle('on',r.liked);x.setAttribute('aria-pressed',r.liked);x.querySelector('b').textContent=+r.likes;const i=x.querySelector('i'),sm=x.querySelector('small');if(i)i.textContent=r.liked?'♥':'♡';if(sm)sm.textContent=r.liked?'공감함':'나도 보고 싶어'});if(r.liked)toast('공감했어요. 공감이 모이면 판으로 열려요');track('prop_like',{m:{on:r.liked?1:0}})}catch(x){toast(s6Err(x))}b.disabled=false});
/* 광장: 제안판 미리보기(공감 많은 3개) */
function hubPpPaint(force){if(curView()!=='hub')return;const box=$('#hub');if(!box)return;const L=(PROPS||[]).filter(p=>p.status==='open').slice(0,3);
 const h=hubSec('hb-pp','작품 제안판','보고 싶은 작품을 올리고 공감을 모아요','#props','제안하러 가기',L.length?`<ul class="pp-ls mini">${L.map(propRow).join('')}</ul>`:'<p class="hb-e">아직 제안이 없어요. 첫 제안을 남겨 주세요</p>').replace('class="hb-sec hb-pp"','class="hb-sec hb-pp" id="hbPp"');
 const o=$('#hbPp');if(o){o.outerHTML=h;return}const at=box.querySelector('.hb-pm-s')||box.querySelector('.hb-vs');if(at)at.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('beforeend',h)}
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);if(curView()!=='hub')return;hubPpPaint();propsLoad(!(PROPS&&PROPS.length)).then(()=>hubPpPaint())}})();

/* ---------- 주간 캐스트버스 리포트(#report/N): 시즌마다 숫자 몇 개와 이야기 두 개 ---------- */
const RPT={};
async function rpLoad(n){if(RPT[n]&&Date.now()-RPT[n].at<120000)return RPT[n].d;const d=await rpc('season_report',{n});RPT[n]={d,at:Date.now()};return d}
async function rpRender(n){const box=$('#rpView');if(!box)return;box.innerHTML='<p class="hb-e">리포트를 불러오는 중</p>';
 let cur=null;try{cur=await seasonLoad(false)}catch(e){}const no=n!=null?n:(cur?(cur.phase==='open'?+cur.no-1:+cur.no):1);
 let r;try{r=await rpLoad(no);const ns=[...(r.roles||[]).map(x=>x.name),r.landslide&&r.landslide.name,r.close&&r.close.a,r.close&&r.close.b].filter(Boolean);await loadNames(ns).catch(()=>{})}catch(e){r=null}if(curView()!=='report')return;if(!r){box.innerHTML='<p class="hb-e">리포트를 불러오지 못했어요</p>';return}
 const nm=x=>esc(String(x||'').replace(/\s*\(.*\)$/,''));const lb=no>=1?`시즌 ${no}`:`${String(r.from).slice(5,10).replace('-','/')} 주`;const live=r.phase==='open';
 const story=[];
 if(r.landslide)story.push(`<article class="rp-s"><small>가장 압도적인 배역</small><h3>《${nm(r.landslide.title)}》 ${nm(r.landslide.ch)} 역</h3><p><b>${s6Nm(r.landslide.name)}</b> 배우가 표의 <b>${+r.landslide.share}%</b>를 가져갔어요</p><a href="#${esc(r.landslide.tid)}">판 보기</a></article>`);
 if(r.close)story.push(`<article class="rp-s"><small>가장 치열했던 배역</small><h3>《${nm(r.close.title)}》 ${nm(r.close.ch)} 역</h3><p><b>${s6Nm(r.close.a)}</b> 대 <b>${s6Nm(r.close.b)}</b>, ${+r.close.gap?`차이 <b>${+r.close.gap}%p</b>`:'<b>동점</b>'}</p><a href="#${esc(r.close.tid)}">판 보기</a></article>`);
 const roles=r.roles||[];
 box.innerHTML=`<div class="ac-hd"><h2>${lb} 캐스트버스 리포트</h2><p>${live?'아직 진행 중인 주예요. 숫자는 지금까지 모인 것이에요':'한 주 동안 캐스트버스에서 있었던 일을 모았어요'}</p></div>
 <div class="sn-sum rp-sum"><div><b>${fmt(+r.votes)}</b><span>시즌 표</span></div><div><b>${fmt(+r.voters)}</b><span>참여한 감독</span></div><div><b>${fmt(+r.duels)}</b><span>1:1 대결</span></div><div><b>${fmt(+r.new_fans)}</b><span>새 팬</span></div></div>
 ${story.join('')||'<p class="hb-e">시즌 판에 표가 3개 넘게 모인 배역이 생기면 이야기가 생겨요</p>'}
 ${roles.length?`<section class="hb-sec"><header><div><h3>배역별 1위</h3><p>배역 전체 표가 많은 순. 막대는 그 배역 안에서 1위가 가져간 몫</p></div></header><ol class="rp-rl">${roles.map(x=>`<li><a href="#${esc(x.tid)}"><span><small>《${nm(x.title)}》 ${nm(x.ch)} 역</small><b>${s6Nm(x.name)}</b></span><span class="rp-b"><i style="width:${Math.max(2,+x.share||0)}%"></i></span><em>${+x.share||0}%<small>${fmt(Math.round((+x.share||0)*(+x.tot||0)/100))}/${fmt(+x.tot||0)}표</small></em></a></li>`).join('')}</ol></section>`:''}
 ${(r.board||[]).length?`<section class="hb-sec"><header><div><h3>안목 순위</h3><p>적중 수, 같으면 많이 고른 순</p></div></header><ol class="hb-lead">${r.board.map((x,i)=>`<li><b class="num">${i+1}</b><a${x.priv?'':` href="#u/${encodeURIComponent(x.nickname)}"`}>${esc(x.nickname)}</a><small>${+x.picked}개 중 ${+x.hits}개 적중</small></li>`).join('')}</ol></section>`:''}
 <nav class="rp-nav">${no>1?`<a class="hb-line" href="#report/${no-1}">지난 리포트</a>`:''}${cur&&no<+cur.no?`<a class="hb-line" href="#report/${no+1}">다음 리포트</a>`:''}<a class="hb-line" href="#season${no>=1?'/'+no:''}">시즌 ${no>=1?no:''} 결과 보기</a></nav>`}
/* 시즌 화면 아래에 리포트 링크 */
(function(){const f=snRender;snRender=async function(n){const r=await f.apply(this,arguments);try{const box=$('#snView');if(!box||curView()!=='season'||box.querySelector('.rp-lnk'))return r;const h=box.querySelector('.ac-hd h2');const m=h&&/시즌 (\d+)/.exec(h.textContent);if(!m)return r;
 box.insertAdjacentHTML('beforeend',`<a class="hb-line rp-lnk" href="#report/${+m[1]}">시즌 ${+m[1]} 캐스트버스 리포트 보기</a>`)}catch(e){}return r}})();
addEventListener('hashchange',()=>{const v=$('#snView');if(v&&curView()!=='season')v.querySelectorAll('.rp-lnk').forEach(x=>x.remove())});

/* ---------- 배우 변신 지수: 팬이 이 배우를 원래 잘하던 장르 밖 배역에 얼마나 부르는지 ---------- */
function tfLine(x,name){if(!x||x.index==null)return '';const main=(x.main||[]).join(', ');
 return `<section class="tf-c" id="tfBox"><header><small>변신 지수</small><b>${+x.index}<i>%</i></b></header><span class="tf-b"><i style="width:${Math.max(2,+x.index)}%"></i></span>
 <p>주로 <b>${esc(main)}</b>에서 활약한 배우예요. 팬들의 표와 대결 승리 ${fmt(+x.n)}개 중 ${+x.index}%가 이 장르 밖 배역이었어요${x.want?`. 팬들은 <b>${esc(x.want)}</b> 장르에서 보고 싶어 해요`:''}</p></section>`}
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);const pid=PAGE&&PAGE.pid;if(!pid)return r;
 try{const x=await rpc('actor_transform',{pid});if(!PAGE||PAGE.pid!==pid)return r;const pg=document.querySelector('.pg.actor');if(!pg)return r;const o=pg.querySelector('#tfBox');if(o)o.remove();const h=tfLine(x);if(!h)return r;
  const at=pg.querySelector('.ahero');if(at)at.insertAdjacentHTML('afterend',h)}catch(e){}return r}})();
/* 배우 탭: 변신 기대 배우 */
let TFB=null,TFB_AT=0;
async function tfbLoad(){if(TFB&&Date.now()-TFB_AT<300000)return TFB;try{TFB=await rpc('transform_board',{lim:5})||[];TFB_AT=Date.now();await loadNames(TFB.map(x=>x.name)).catch(()=>{})}catch(e){TFB=TFB||[]}return TFB}
function tfbHTML(L){if(!L||!L.length)return '';
 return `<section class="s3fd" id="tfBoard" aria-label="변신 기대 배우"><header><div><small>변신 지수</small><h3>팬들이 새 장르에서 보고 싶어 하는 배우</h3></div></header>
 <ol>${L.map((x,i)=>`<li><b class="num">${i+1}</b><a class="s3fdn" href="#a/${encodeURIComponent(x.name)}~${+x.pid}">${vsFace(x.name)}<span><b>${s6Nm(x.name)}</b><small>${esc((x.main||[]).join(', '))}에서 ${x.want?esc(x.want)+'(으)로':'다른 장르로'}</small></span></a><span class="s3bar"><i style="width:${Math.max(2,+x.index)}%"></i></span></li>`).join('')}</ol>
 <p class="s3note">최근 60일 팬들의 표와 1:1 대결 승리 가운데, 그 배우의 대표 장르 밖 배역에 들어간 비율이에요</p></section>`}
(function(){const f=acRender;acRender=function(){f.apply(this,arguments);const box=$('#acHub');if(!box)return;
 const put=()=>{if(curView()!=='actors')return;const o=box.querySelector('#tfBoard');if(o)o.remove();const h=tfbHTML(TFB);if(!h)return;const fd=box.querySelector('#s3Fandom'),hd=box.querySelector('.ac-hd');
  if(fd)fd.insertAdjacentHTML('afterend',h);else if(hd)hd.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('afterbegin',h)};
 put();tfbLoad().then(()=>setTimeout(put,50))}})();

/* ---------- 3단계 마무리: 토론 입장 표시. 배역 글에 지지 후보를 달고, 배역 칩을 고르면 입장 분포 막대를 보여 줌 ---------- */
function stBar(rid){const cs=D.cands[rid]||[],cms=(D.comments||[]).filter(c=>c.role_id===rid&&!c.parent_id),cnt={};let free=0;
 cms.forEach(c=>{if(c.pick&&cs.some(x=>x.candidate_id===c.pick))cnt[c.pick]=(cnt[c.pick]||0)+1;else free++});
 const L=Object.entries(cnt).sort((a,b)=>b[1]-a[1]),tot=L.reduce((a,x)=>a+x[1],0);
 if(!tot)return `<div class="st-bar"><div class="st-lg"><span>아직 지지 후보를 밝힌 글이 없어요. 글을 쓸 때 지지하는 배우를 골라 보세요</span></div></div>`;
 const top=L.slice(0,3),rest=tot-top.reduce((a,x)=>a+x[1],0),nm=id=>s6Nm((cs.find(x=>x.candidate_id===+id)||{}).name);
 return `<div class="st-bar" role="img" aria-label="토론 입장: ${top.map(([id,n])=>`${nm(id)} 지지 ${n}개`).join(', ')}${rest?`, 그 밖 ${rest}개`:''}${free?`, 입장 없는 글 ${free}개`:''}"><b>토론 입장</b><span>${top.map(([id,n],i)=>`<i class="s${i}" style="flex:${n}"></i>`).join('')}${rest?`<i class="sx" style="flex:${rest}"></i>`:''}</span>
 <div class="st-lg">${top.map(([id,n],i)=>`<span class="s${i}">${nm(id)} ${Math.round(n/tot*100)}%</span>`).join('')}${rest?`<span>그 밖 ${Math.round(rest/tot*100)}%</span>`:''}${free?`<span>입장 없는 글 ${free}개</span>`:''}</div></div>`}
function stPickSync(){const tg=$('#tfTag'),row=tg&&tg.closest('.tf-row');if(!row)return;let sel=$('#tfPick');const v=tg.value;
 if(v[0]!=='r'){if(sel)sel.remove();return}const rid=+v.slice(1),cs=D.cands[rid]||[];if(!cs.length){if(sel)sel.remove();return}
 const h=`<select id="tfPick" aria-label="지지 후보"><option value="">입장 없이</option>${cs.map(c=>`<option value="${+c.candidate_id}">${s6Nm(c.name)} 지지</option>`).join('')}</select>`;
 if(sel&&sel.dataset.rid===String(rid))return;if(sel)sel.remove();tg.insertAdjacentHTML('afterend',h);sel=$('#tfPick');sel.dataset.rid=rid;
 loadNames(cs.map(c=>c.name)).then(()=>{if(!sel.isConnected)return;[...sel.options].forEach(o=>{const c=cs.find(x=>+x.candidate_id===+o.value);if(c)o.textContent=`${dnS(c.name)} 지지`})}).catch(()=>{})}
(function(){const f=renderTFeed;renderTFeed=function(){f.apply(this,arguments);try{if(TTAB!=='talk')return;const box=$('#tFeed');if(!box)return;
 if(TF.f[0]==='r'){const ch=box.querySelector('.tf-chips');if(ch)ch.insertAdjacentHTML('afterend',stBar(+TF.f.slice(1)))}stPickSync()}catch(e){console.error(e)}}})();
document.addEventListener('change',e=>{if(e.target.id==='tfTag')stPickSync()});
tfPost=async function(parent){if(needLogin())return;const inp=parent?document.querySelector(`#tfr${parent} input`):$('#tfNew');const tx=(inp&&inp.value||'').trim();if(!tx)return toast('내용을 적어 주세요');
 const tag=parent?'':($('#tfTag')||{}).value||'',pk=!parent&&tag[0]==='r'?+(($('#tfPick')||{}).value||0):0;
 try{await rpc('post_talk',{tid:SEL,ck:tag[0]==='c'?tag.slice(1):null,rid:tag[0]==='r'?+tag.slice(1):null,cid:pk||null,parent:parent||null,txt:tx});toast('올렸어요');track('talk_post',{m:{stance:pk?1:0}});await loadTopic();renderTFeed();try{loadTalk(SEL)}catch(e){}}catch(err){toast(s6Err(err))}};

/* ---------- 3단계 마무리: 촉 순위표에서 바로 팔로우 ---------- */
let MYFOL=null;
async function myFolLoad(){if(!USER)return null;try{MYFOL=new Set(await rpc('my_following')||[])}catch(e){}return MYFOL}
(function(){const f=renderRank;renderRank=function(){f.apply(this,arguments);const b=$('#rank');if(!b)return;
 const put=()=>{b.querySelectorAll('a.c2rr[href]').forEach(a=>{const nick=(a.querySelector('.nm b')||{}).textContent;if(!nick||(PROF&&nick===PROF.nickname)||a.parentElement.classList.contains('s6rw'))return;
  const on=MYFOL&&MYFOL.has(nick);const w=document.createElement('div');w.className='s6rw';a.replaceWith(w);w.appendChild(a);
  w.insertAdjacentHTML('beforeend',`<button class="b sm${on?'':' buy'}" data-act="s3follow" data-short="1" data-n="${esc(nick)}" aria-pressed="${!!on}">${on?'팔로잉':'팔로우'}</button>`)})};
 if(!USER)return;if(MYFOL)put();else myFolLoad().then(put)}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="s3follow"]');if(!b||!MYFOL)return;setTimeout(()=>{const on=b.getAttribute('aria-pressed')==='true';on?MYFOL.add(b.dataset.n):MYFOL.delete(b.dataset.n)},800)});

/* ---------- 판타지 리그 배지(유저 페이지 카드 위) ---------- */
const FLH_K={win:['우승','win'],top:['상위 10%','top'],finish:['완주','fin']};
(function(){const f=renderUser;renderUser=function(d){f.apply(this,arguments);try{const nick=d&&d.profile&&d.profile.nickname;if(!nick)return;
 rpc('fl_honors',{nick}).then(L=>{const pg=document.querySelector('.pg.user'),top=pg&&pg.querySelector('.c2me');if(!top||!L||!L.length)return;const o=pg.querySelector('#flHon');if(o)o.remove();
  const best={win:0,top:0,finish:0};L.forEach(x=>best[x.kind]=(best[x.kind]||0)+1);
  top.insertAdjacentHTML('afterend',`<div class="fl-hon" id="flHon" aria-label="판타지 캐스팅 리그 기록">${['win','top','finish'].filter(k=>best[k]).map(k=>`<span class="${FLH_K[k][1]}"><b>${FLH_K[k][0]}</b>${best[k]>1?` x${best[k]}`:''}</span>`).join('')}<small>판타지 리그 최근 라운드 ${+L[0].round}: ${+L[0].rank}위</small></div>`)}).catch(()=>{})}catch(e){}}})();

/* ---------- 촉 공유: 예측 카드(질문, 양쪽 확률, 내 선택)와 그 예측으로 바로 가는 링크 #pm/ID ---------- */
(function(){const f=navSpecial;navSpecial=function(h){const m=/^pm\/(\d+)$/.exec(h||'');if(m){PM.want=+m[1];PM.list=null;PM.done=null;PM.side=null;track('pm_link_open',{m:{id:+m[1]}});return f('pm')}return f(h)}})();
function pmShareData(m){const K=PMK[m.kind]||PMK.role,sa=+m.sa||0,sb=+m.sb||0,tot=sa+sb,nm=k=>m.kind==='role'||m.kind==='pv'||m.kind==='vs'?dnS(m[k].name):String(m[k].name);
 const q=m.kind==='role'||m.kind==='vs'?`《${m.title}》 ${chS(m.ch||'')} 역, ${m.kind==='vs'?'VS 한판에서 누가 더 뽑힐까?':'누가 더 많은 표를 받을까?'}`:String(m.q||'');
 const d=m.closes_at?new Date(m.closes_at):null;
 return {id:+m.id,tag:K.tag,q,a:nm('a'),b:nm('b'),pa:tot?Math.round(sa/tot*100):50,n:+m.n||0,my:m.my?nm(m.my):(PM.done===m&&PM.side?nm(PM.side):null),close:d?`${d.getMonth()+1}월 ${d.getDate()}일`:''}}
(function(){const f=pmRender;pmRender=async function(box){const r=await f.apply(this,arguments);try{if(VSMODE!=='pm')return r;const m=PM.done||(PM.list||[])[PM.i];const hd=box.querySelector('.vsf-hd');if(!m||!hd||hd.querySelector('.pm-sh'))return r;
 if(0)hd.insertAdjacentHTML('beforeend',`<button class="pm-sh" data-act="pmshare" aria-label="이 촉 공유하기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5"/></svg>공유</button>`);
 /* 12/6: 촉(대결 예측)은 외부 공유하지 않음 */const ok=null;if(ok&&!ok.querySelector('.pm-sh2'))ok.insertAdjacentHTML('beforeend',`<button class="b sm buy pm-sh2" data-act="pmshare">친구에게 이 촉 물어보기</button>`)}catch(e){}return r}})();
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="pmshare"]');if(!b)return;e.preventDefault();e.stopPropagation();const m=PM.done||(PM.list||[])[PM.i];if(!m)return;shOpen('pm',pmShareData(m));track('pm_share_open',{m:{id:+m.id,k:m.kind,done:PM.done===m?1:0}})},true);
/* ---------- 바깥 트렌드(주간 리포트)와 배우 "지금 화제" (149_outside_trend) ---------- */
const OTR={};
async function otLoad(n){if(OTR[n]&&Date.now()-OTR[n].at<300000)return OTR[n].d;const d=await rpc('outside_trend',{n}).catch(()=>[])||[];OTR[n]={d,at:Date.now()};return d}
function otHTML(L){if(!L||!L.length)return '';const nm=x=>esc(String(x||'').replace(/\s*\(.*\)$/,''));
 const yt=v=>v>=10000?Math.round(v/1000)/10+'만':fmt(v);
 const src=x=>[x.kr?`넷플릭스 한국 ${+x.kr}위`:'',x.gl?`넷플릭스 세계 ${+x.gl}위`:'',x.tt&&+x.tt<=30?`Trakt 급상승 ${+x.tt}위`:'',+x.yt>=10000?`유튜브 30일 ${yt(+x.yt)}회`:''].filter(Boolean).slice(0,2).join(', ');
 const pl=x=>x.tid&&+x.votes>0?`<em class="ot-on">전체 표 ${fmt(+x.votes)}${x.prank?`, ${+x.prank}위`:''}</em>`:x.tid?`<em>이번 주 표 0</em>`:x.draft?`<em>판 준비 중</em>`:`<em class="ot-no">아직 판 없음</em>`;
 const has=L.filter(x=>x.tid).length,hot=L.filter(x=>x.tid&&+x.votes>0).length;
 return `<section class="hb-sec" id="otBox"><header><div><h3>바깥 트렌드</h3><p>넷플릭스 Top 10, 유튜브, Trakt에서 지금 뜨는 작품과 캐스트버스의 반응이에요. 바깥 상위 ${L.length}편 중 판이 있는 작품 ${has}편, 이번 주 표가 모인 작품 ${hot}편</p></div></header>
 <ol class="ot-l">${L.map(x=>{const inner=`<b class="num">${+x.rank}</b>${x.poster?`<img src="https://image.tmdb.org/t/p/w342${esc(x.poster)}" alt="" loading="lazy">`:'<i class="ot-ph"></i>'}<span><b>${nm(x.title)}</b><small>${src(x)}</small></span>${pl(x)}`;
  return `<li>${x.tid?`<a href="#${esc(x.tid)}">${inner}</a>`:`<div>${inner}</div>`}</li>`}).join('')}</ol>
 <p class="s3note">바깥 순위는 지금 기준이에요. 판이 없는 작품은 매주 수요일 판 초안으로 만들어져 운영자 확인 뒤 열려요</p></section>`}
(function(){const f=rpRender;rpRender=async function(n){const r=await f.apply(this,arguments);try{const box=$('#rpView');if(!box||curView()!=='report')return r;
 const m=/#report\/(\d+)/.exec(location.hash);let no=m?+m[1]:null;if(no==null){const h=box.querySelector('.ac-hd h2');const k=h&&/시즌 (\d+)/.exec(h.textContent);no=k?+k[1]:1}
 const L=await otLoad(no);if(curView()!=='report')return r;const o=box.querySelector('#otBox');if(o)o.remove();const h=otHTML(L);if(!h)return r;const nav=box.querySelector('.rp-nav');if(nav)nav.insertAdjacentHTML('beforebegin',h);else box.insertAdjacentHTML('beforeend',h)}catch(e){}return r}})();
let BZP=null,BZP_AT=0;
async function bzpLoad(){if(BZP&&Date.now()-BZP_AT<600000)return BZP;try{BZP=await rpc('buzz_people',{lim:40})||[];BZP_AT=Date.now()}catch(e){BZP=BZP||[]}return BZP}
(function(){const f=renderActor;renderActor=async function(){const r=await f.apply(this,arguments);const pid=PAGE&&PAGE.pid;if(!pid)return r;
 try{const L=await bzpLoad();if(!PAGE||PAGE.pid!==pid)return r;const x=L.find(y=>+y.pid===+pid);const pg=document.querySelector('.pg.actor');if(!pg||!x)return r;if(pg.querySelector('.bz-tag'))return r;
  const h1=pg.querySelector('.ahero h1');if(h1)h1.insertAdjacentHTML('afterend',`<span class="bz-tag">지금 화제, 《${esc(String(x.title).replace(/\s*\(.*\)$/,''))}》</span>`)}catch(e){}return r}})();
function bzpHTML(L){if(!L||!L.length)return '';
 return `<section class="s3fd" id="bzBoard" aria-label="지금 화제 배우"><header><div><small>지금 화제</small><h3>바깥에서 뜨는 작품의 주연 배우</h3></div></header>
 <div class="bz-row">${L.slice(0,12).map(x=>`<a href="#a/${encodeURIComponent(x.name)}~${+x.pid}">${vsFace(x.name)}<b>${s6Nm(x.name)}</b><small>${esc(String(x.title).replace(/\s*\(.*\)$/,''))}</small></a>`).join('')}</div>
 <p class="s3note">넷플릭스 Top 10, 유튜브, Trakt 상위 작품에서 출연 순서 세 번째까지예요</p></section>`}
(function(){const f=acRender;acRender=function(){f.apply(this,arguments);const box=$('#acHub');if(!box)return;
 const put=()=>{if(curView()!=='actors')return;const o=box.querySelector('#bzBoard');if(o)o.remove();const h=bzpHTML(BZP);if(!h)return;const hd=box.querySelector('.ac-hd');if(hd)hd.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('afterbegin',h)};
 put();bzpLoad().then(()=>loadNames((BZP||[]).map(x=>x.name)).catch(()=>{})).then(()=>setTimeout(put,60))}})();
/* ---------- 연말 결산(#recap/연도, 150_year_recap): 표지, 캐스트버스의 1년, 올해의 배우, 나의 안목, 공유 카드 ---------- */
const YRC={d:null,y:null,i:0,at:0};
(function(){const d=$('#deck');if(!d)return;const s=document.createElement('section');s.id='yrView';s.className='s6view';s.setAttribute('aria-label','연말 결산');d.parentNode.insertBefore(s,d)})();
(function(){const f=navSpecial;navSpecial=function(h){const m=/^recap(?:\/(\d{4}))?$/.exec(h||'');if(m&&!YR_ON){setTimeout(()=>{hashGo('#talk')},0);return true}
 if(m){VIEWX=null;showDeck(false);showHome(false);VIEWX='recap';renderTabbar();scrollTo({top:0});yrOpen(m[1]?+m[1]:null);track('recap_view',{m:{y:m[1]||''}});return}f(h)}})();
(function(){const f=navItems;navItems=function(){const a=f.apply(this,arguments);if(curView()==='recap'&&a[0])a[0][3]=true;return a}})();
function yrYear(){const k=new Date(Date.now()+9*3600e3);return k.getUTCMonth()===0&&k.getUTCDate()<=15?k.getUTCFullYear()-1:k.getUTCFullYear()}
/* 12/11 David: 연말 결산은 모두 숨김, 나중에 다시 검토. 다시 켜려면 YR_ON=true */
const YR_ON=false;
function yrSeason(){if(!YR_ON)return false;const k=new Date(Date.now()+9*3600e3);return k.getUTCMonth()===11||(k.getUTCMonth()===0&&k.getUTCDate()<=15)}
async function yrOpen(y){y=y||yrYear();const box=$('#yrView');if(!box)return;if(YRC.y!==y||!YRC.d||Date.now()-YRC.at>120000){YRC.y=y;YRC.i=0;YRC.d=null;box.innerHTML='<p class="hb-e">결산을 불러오는 중</p>';
  try{YRC.d=await rpc('year_recap',{y});YRC.at=Date.now();const p=YRC.d.plaza||{},me=YRC.d.me||{};await loadNames([...(p.actors||[]).map(x=>x.name),me.fav&&me.fav.name,me.fast&&me.fast.name,p.close&&p.close.a,p.close&&p.close.b].filter(Boolean)).catch(()=>{})}catch(e){YRC.d=null}}
 yrRender()}
function yrType(me){if(!me||+me.picks<3)return{t:'첫걸음',s:'감독',d:'올해 캐스트버스에서 첫 캐스팅을 시작했어요. 내년엔 더 많은 판에서 만나요'};
 if(+me.early>=2)return{t:'원석 발굴형',s:'감독',d:'남들보다 먼저 고른 배우가 나중에 1위로 올라온 일이 많았어요'};
 if(+me.tf>=40)return{t:'변신 연출형',s:'감독',d:'배우를 대표 장르 밖 배역에 자주 불렀어요'};
 if(+me.rate>=60)return{t:'대세 감별형',s:'감독',d:'모두가 고른 1위를 잘 맞혔어요'};
 if(+me.fresh>=40)return{t:'새 얼굴 발굴형',s:'감독',d:'출연작이 많지 않은 배우를 자주 골랐어요'};
 if(+me.intl>=50)return{t:'할리우드 지향형',s:'감독',d:'해외 배우를 즐겨 불렀어요'};
 return{t:'뚝심 캐스팅형',s:'감독',d:'전체 흐름과 다른 나만의 캐스팅을 지켰어요'}}
const yrCut=x=>esc(String(x||'').replace(/\s*\(.*\)$/,''));
function yrBar(i,n){return `<div class="yr-pg" role="tablist" aria-label="결산 ${n}장 중 ${i+1}장">${Array.from({length:n},(_,k)=>`<button role="tab" aria-selected="${k===i}" aria-label="${k+1}장" data-act="yrgo" data-i="${k}" class="${k<=i?'on':''}"></button>`).join('')}</div>`}
function yrNav(prev,next){return `<nav class="yr-nv">${prev?`<button class="yr-pv" data-act="yrgo" data-i="${YRC.i-1}">이전</button>`:'<span></span>'}${next?`<button class="yr-nx" data-act="yrgo" data-i="${YRC.i+1}">${next}</button>`:''}</nav>`}
function yrRender(){const box=$('#yrView');if(!box||curView()!=='recap')return;const d=YRC.d;
 if(!d||!d.plaza){box.innerHTML='<p class="hb-e">결산을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요</p>';return}
 const p=d.plaza,me=d.me,y=d.year,N=5,i=Math.max(0,Math.min(N-1,YRC.i));YRC.i=i;const ty=yrType(me);let h='';
 if(i===0)h=`<div class="yr-cv"><div class="yr-hd"><span>캐스트버스</span></div><div class="yr-big"><b class="yr-y">${y}</b><h2>캐스트버스<br>연말 결산</h2>
   <p>올해 캐스트버스에서 가장 많이 불린 배우, 가장 치열했던 배역, 그리고 당신의 안목까지. 1년을 다섯 장으로 정리했어요.</p></div>
   <div class="yr-chips"><span>투표 ${fmt(+p.votes)}표</span><span>판 ${fmt(+p.topics)}개</span><span>감독 ${fmt(+p.voters)}명</span></div>
   <button class="yr-go" data-act="yrgo" data-i="1">${me?'내 결산 시작하기':'결산 보기'}</button><p class="yr-disc">팬 투표로 뽑은 결과</p></div>`;
 else if(i===1){const hot=p.hot||[],mx=Math.max(1,...hot.map(x=>+x.n));const c=p.close;
  h=`<div class="yr-s"><small class="yr-ey">${y} 캐스트버스의 1년</small><h2>올해 캐스트버스에서<br>가장 많이 한 일은 <em>투표</em></h2>
   <div class="yr-g2"><div><b class="ac">${fmt(+p.votes)}</b><span>투표</span></div><div><b>${fmt(+p.duels)}</b><span>1:1 대결</span></div><div><b>${fmt(+p.topics)}</b><span>열린 판</span></div><div><b>${fmt(+p.posters)}</b><span>팬 포스터</span></div></div>
   ${hot.length?`<section class="yr-card"><small>가장 뜨거웠던 판</small><ol class="yr-hot">${hot.map((x,k)=>`<li><a href="#${esc(x.tid)}"><b class="num${k?'':' ac'}">${k+1}</b><span>${esc(x.title)}</span><i><u style="width:${Math.round(100*x.n/mx)}%"></u></i><em>${fmt(+x.n)}표</em></a></li>`).join('')}</ol></section>`:''}
   ${c?`<section class="yr-card hot"><small>가장 치열했던 배역</small><h3>《${yrCut(c.title)}》 ${yrCut(c.ch)} 역</h3><div class="yr-vs"><b>${s6Nm(c.a)}</b><span class="num">${+c.sa}</span><small>대</small><span class="num">${+c.sb}</span><b>${s6Nm(c.b)}</b></div>
    <div class="yr-sp"><i style="width:${+c.sa}%"></i><i style="width:${+c.sb}%"></i></div><p>${+c.gap?`표 ${+c.gap}개 차이, 모두 ${fmt(+c.tot)}표`:`모두 ${fmt(+c.tot)}표, 동점이에요`}</p></section>`:''}
   ${yrNav(true,'올해의 배우 보기')}</div>`}
 else if(i===2){const A=p.actors||[],a=A[0];
  h=`<div class="yr-s"><small class="yr-ey">올해의 배우</small><h2>모두가 가장 많이<br>불러낸 배우</h2>
   ${a?`<a class="yr-no1" href="#a/${encodeURIComponent(a.name)}~${+a.pid}">${vsFace(a.name)}<span class="yr-n1">NO. 1</span><b>${s6Nm(a.name)}</b><small>${+a.won?`${+a.won}개 배역에서 1위, `:''}표 ${fmt(+a.w)}</small>
    <span class="yr-tags">${a.tf!=null?`<i>변신 지수 ${+a.tf}%</i>`:''}${+a.fans?`<i>새 팬 ${fmt(+a.fans)}</i>`:''}${a.lead?`<i>《${yrCut(a.lead.title)}》 ${yrCut(a.lead.ch)} 역</i>`:''}</span></a>
   <ol class="yr-ls">${A.slice(1).map((x,k)=>`<li><a href="#a/${encodeURIComponent(x.name)}~${+x.pid}"><b class="num">${k+2}</b>${vsFace(x.name)}<span><b>${s6Nm(x.name)}</b><small>${x.lead?`《${yrCut(x.lead.title)}》 ${yrCut(x.lead.ch)} 역 1위`:`새 팬 ${fmt(+x.fans)}`}</small></span><em>${fmt(+x.w)}표</em></a></li>`).join('')}</ol>`:'<p class="hb-e">아직 표가 모인 배우가 없어요</p>'}
   ${yrNav(true,'나의 안목 보기')}</div>`}
 else if(i===3){if(!me)h=`<div class="yr-s"><small class="yr-ey">나의 안목</small><h2>로그인하면<br>내 결산이 보여요</h2><p class="yr-p">올해 고른 배우 중 몇 명이 1위가 됐는지, 남들보다 먼저 알아본 배우는 누구였는지 알려 드려요.</p><button class="yr-go" data-act="yrlogin">로그인하고 보기</button>${yrNav(true,'')}</div>`;
  else{const bars=[['장르 변신',me.tf,''],['신인 선호',me.fresh,''],['해외 배우',me.intl,'pk']];
   h=`<div class="yr-s"><small class="yr-ey">${esc(me.nick||'')} 감독의 ${y}</small><h2>당신은<br><em>${ty.t}</em> ${ty.s}</h2><p class="yr-p">${ty.d}.</p>
    <div class="yr-g3"><div><b class="ac">${me.rate!=null?+me.rate+'%':'-'}</b><span>적중률</span></div><div><b>${fmt(+me.picks)}</b><span>내 투표</span></div><div><b>${me.pct!=null?(+me.pct)+'%':'-'}</b><span>안목 상위</span></div></div>
    ${me.fast?`<section class="yr-card"><small>가장 빨랐던 촉</small><p>《${yrCut(me.fast.title)}》 ${yrCut(me.fast.ch)} 역에 <b>${s6Nm(me.fast.name)}</b> 배우를 고른 날, 그 배우는 <b class="ac">${+me.fast.prank}위</b>였어요. 지금은 1위예요.</p></section>`:''}
    <section class="yr-card"><small>내 캐스팅 성향</small><div class="yr-tb">${bars.map(([l,v,c])=>`<div><span>${l}</span><i><u class="${c}" style="width:${Math.max(2,+v||0)}%"></u></i><em>${v!=null?+v:'-'}</em></div>`).join('')}</div></section>
    ${me.fav?`<a class="yr-card yr-fav" href="#a/${encodeURIComponent(me.fav.name)}~${+me.fav.pid}"><span><small>내가 가장 많이 고른 배우</small><b>${s6Nm(me.fav.name)}, ${+me.fav.n}번</b></span>${vsFace(me.fav.name)}</a>`:''}
    ${yrNav(true,'결산 카드 공유')}</div>`}}
 else{const a=(p.actors||[])[0];
  h=`<div class="yr-s"><small class="yr-ey">결산 카드</small><h2>${y} 결산을<br>친구에게 보내 보세요</h2>
   <div class="yr-sc"><div class="yr-sc-h"><span>캐스트버스</span><b class="ac">${y}</b></div>${me?`<small>${esc(me.nick||'')} 감독의 올해</small><h3>${ty.t}<br>${ty.s}</h3>
    <div class="yr-g3"><div><b class="ac">${me.rate!=null?+me.rate+'%':'-'}</b><span>적중률</span></div><div><b>${fmt(+me.picks)}</b><span>투표</span></div><div><b>${me.pct!=null?+me.pct+'%':'-'}</b><span>안목 상위</span></div></div>
    <dl>${me.fast?`<div><dt>가장 빨랐던 촉</dt><dd>${yrCut(me.fast.ch)} 역, ${s6Nm(me.fast.name)}</dd></div>`:''}${me.fav?`<div><dt>가장 많이 고른 배우</dt><dd>${s6Nm(me.fav.name)}</dd></div>`:''}${a?`<div><dt>올해의 배우(팬 투표)</dt><dd>${s6Nm(a.name)}</dd></div>`:''}</dl>`
    :`<h3>캐스트버스의 ${y}</h3><dl><div><dt>투표</dt><dd>${fmt(+p.votes)}표</dd></div>${a?`<div><dt>올해의 배우</dt><dd>${s6Nm(a.name)}</dd></div>`:''}${(p.hot||[])[0]?`<div><dt>가장 뜨거웠던 판</dt><dd>${esc(p.hot[0].title)}</dd></div>`:''}</dl>`}
    <p class="yr-disc">팬 투표로 뽑은 결과</p></div>
   <button class="yr-go" data-act="yrshare">공유 카드 만들기</button><nav class="yr-out"><a href="#">캐스팅으로</a><a href="#vs">VS 한판 하기</a><a href="#u/me">내 기록</a></nav>${yrNav(true,'')}</div>`}
 box.innerHTML=`<div class="yr-wrap">${yrBar(i,N)}${h}</div>`}
function yrShareData(){const d=YRC.d,me=d.me||{},p=d.plaza||{},a=(p.actors||[])[0],ty=yrType(d.me);
 return{year:d.year,nick:me.nick||'',type:ty.t,rate:me.rate,picks:+me.picks||0,pct:me.pct,fast:me.fast?`${shNm(me.fast.ch)} 역, ${shNm(me.fast.name)}`:'',fav:me.fav?shNm(me.fav.name):'',top:a?shNm(a.name):''}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="yrgo"],[data-act="yrshare"],[data-act="yrlogin"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='yrgo'){YRC.i=+b.dataset.i;yrRender();scrollTo({top:0});track('recap_step',{m:{i:YRC.i}});return}
 if(a==='yrlogin'){needLogin();return}
 if(a==='yrshare'){if(!YRC.d)return;if(!YRC.d.me){needLogin();return}shOpen('recap',yrShareData());track('recap_share')}});
/* 광장: 12월 1일부터 1월 15일까지 결산 배너 */
function hubRcPaint(){if(curView()!=='hub'||!yrSeason())return;const box=$('#hub');if(!box)return;const o=$('#hbYr');if(o){if(box.firstElementChild!==o)box.prepend(o);return}const y=yrYear();
 const ins=[];try{const n=(TOPICS||[]).filter(t=>String(t.opens_at||t.created_at||'').slice(0,4)===String(y)).length;if(n)ins.push(`올해 캐스트버스에 열린 판 <b>${n}개</b>`);const f=(HUB.fb||[])[0];if(f)ins.push(`팬이 가장 많이 모인 배우 <b>${esc(dnS(f.name))}</b>`);const l=(LEAD||[])[0];if(l)ins.push(`안목 1위 <b>${esc(l.nickname)}</b>`)}catch(e){}
 box.insertAdjacentHTML('afterbegin',`<a class="hb-yr" id="hbYr" href="#recap/${y}"><b class="num">${y}</b><span><b>캐스트버스 연말 결산</b><small>올해의 배우와 나의 안목을 확인해 보세요</small></span>${ins.length?`<ul class="yr-ins">${ins.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}<i aria-hidden="true">›</i></a>`)}
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);hubRcPaint();[300,1200,3000].forEach(t=>setTimeout(hubRcPaint,t))}})();
(function(){const f=rpRender;rpRender=async function(n){const r=await f.apply(this,arguments);try{if(!yrSeason())return r;const box=$('#rpView');const nav=box&&box.querySelector('.rp-nav');if(nav&&!nav.querySelector('.yr-lk'))nav.insertAdjacentHTML('afterbegin',`<a class="hb-line yr-lk" href="#recap/${yrYear()}">${yrYear()} 연말 결산</a>`)}catch(e){}return r}})();
/* ---------- 광장: 모든 탭의 대표 콘텐츠(12/1 David). 배역 탭(지금 뜨거운 배역)과 나 탭(내 기록) 추가, 팬덤 대항전 큰 보드는 배우 탭에만 ---------- */
const HB2={rl:null,me:null,at:0};
function hbRoleCard(r){const t=r.top&&r.top.name,ph=t&&IMG['p:'+t]?vsFace(t):(r.poster?`<span class="face"><img src="${esc(String(r.poster).replace('/w342/','/w500/'))}" alt="" loading="lazy"></span>`:`<span class="face">${esc((r.ch||'?')[0])}</span>`);
 const tag=(r.tags||[])[0];return `<a class="hb-rlc" href="#types" data-act="s1go" data-tid="${esc(r.tid)}" data-rid="${+r.id}" data-from="hub_role">${ph}${tag?`<i class="tg">${esc(tag.l)}</i>`:''}<span><small>《${esc(r.title)}》</small><b>${esc(chS(r.ch))} 역</b>${t?`<em>지금 1위 ${s6Nm(t)}</em>`:`<em>후보 ${+r.cands||0}명</em>`}</span></a>`}
function hbRoleHTML(){const L=(HB2.rl||[]);if(!L.length)return '';
 return hubSec('hb-rl','배역','어떤 인물을 누가 맡으면 좋을까','#types','배역 둘러보기',`<div class="hb-rlr">${L.map(hbRoleCard).join('')}</div>`).replace('class="hb-sec hb-rl"','class="hb-sec hb-rl" id="hbRl"')}
function hbMeHTML(){if(!USER||!PROF)return hubSec('hb-me','나','캐스팅 팀, 최애 배우, 안목 기록','#me','로그인',`<a class="hb-me-cta" href="#me"><b>로그인하고 내 캐스팅 기록을 쌓아요</b><span>고른 배우, 맞힌 촉, 연말 결산까지 모두 남아요</span></a>`).replace('class="hb-sec hb-me"','class="hb-sec hb-me" id="hbMe"');
 const d=HB2.me||{},fav=(d.fav||[]).slice(0,3),pm=d.pm||{};const me='#u/'+encodeURIComponent(PROF.nickname);
 return hubSec('hb-me',`${esc(PROF.nickname)} 감독`,'최애 배우와 내 기록',me,'내 페이지',`<div class="hb-me-in">
  <div class="hb-me-st"><div><b class="num">${fmt(+PROF.points||0)}</b><span>포인트</span></div><div><b class="num">${pm.done?`${+pm.hit}/${+pm.done}`:'-'}</b><span>촉 적중</span></div><div><b class="num">${fmt(fav.length?(d.favn||fav.length):0)}</b><span>최애 배우</span></div></div>
  ${fav.length?`<div class="hb-me-fav">${fav.map(x=>`<a href="#a/${encodeURIComponent(x.name)}~${+x.id}">${vsFace(x.name)}<b>${s6Nm(x.name)}</b></a>`).join('')}</div>`:`<p class="hb-e">팬이 된 배우가 아직 없어요. 배우 페이지에서 팬 되기를 눌러 보세요</p>`}
  ${yrSeason()?`<a class="hb-line" href="#recap/${yrYear()}">${yrYear()} 내 결산 보기</a>`:''}</div>`).replace('class="hb-sec hb-me"','class="hb-sec hb-me" id="hbMe"')}
async function hb2Load(){if(HB2.at&&Date.now()-HB2.at<120000)return;HB2.at=Date.now();
 try{const [rc,fav,pm]=await Promise.all([rpc('role_catalog',{tag:null}).catch(()=>null),USER&&PROF?rpc('my_fan_actors',{}).catch(()=>[]):Promise.resolve([]),USER&&PROF?rpc('pm_mine',{}).catch(()=>null):Promise.resolve(null)]);
  const R=((rc&&rc.roles)||[]).filter(r=>!r.closes_at||new Date(r.closes_at)>Date.now());R.sort((a,b)=>(b.top?1:0)-(a.top?1:0)||(+b.cands||0)-(+a.cands||0));
  const seen=new Set();HB2.rl=R.filter(r=>{if(seen.has(r.tid))return false;seen.add(r.tid);return true}).slice(0,8);
  HB2.me={fav:fav||[],favn:(fav||[]).length,pm:pm||{}};
  await loadNames([...HB2.rl.map(r=>r.top&&r.top.name),...(fav||[]).slice(0,3).map(x=>x.name)].filter(Boolean)).catch(()=>{})}catch(e){}}
function hb2Paint(){if(curView()!=='hub')return;const box=$('#hub');if(!box)return;
 const rl=hbRoleHTML();if(rl){const o=$('#hbRl');if(o)o.outerHTML=rl;else{const at=box.querySelector('.hb-works');if(at)at.insertAdjacentHTML('afterend',rl);else box.insertAdjacentHTML('beforeend',rl)}}
 const me=hbMeHTML();const o2=$('#hbMe');if(o2)o2.outerHTML=me;else{const at=box.querySelector('.hb-rk');if(at)at.insertAdjacentHTML('beforebegin',me);else box.insertAdjacentHTML('beforeend',me)}}
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);if(curView()!=='hub')return;hb2Paint();hb2Load().then(hb2Paint)}})();
/* 커뮤니티 규칙은 작품 탭이 아니라 광장 맨 아래로(12/1 David) */
function hbRulesPaint(){if(curView()!=='hub')return;const box=$('#hub'),src=$('#rulesBox');if(!box||!src||$('#hbRules'))return;const c=src.cloneNode(true);c.id='hbRules';c.open=false;c.classList.add('hb-rules');box.appendChild(c)}
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);hbRulesPaint()}})();
(function(){const f=propsLoad;propsLoad=async function(){const r=await f.apply(this,arguments);ppWorks(r).then(ch=>{if(ch){try{ppRender()}catch(e){}try{hubPpPaint(true)}catch(e){}}});return r}})();
/* 12/6: 작품 제안판 이름 미리보기. 한국판 제목, 원제, 영어 제목 어느 것으로 쳐도 가장 가까운 작품을 보여 줌
   이미 열린 판이면 그 판으로, 아니면 TMDB 다국어 검색(Edge Function wsearch) 1순위를 크게, 2~3순위를 작게. 고르면 제목칸을 그 작품의 한국어 제목으로 채움 */
const PPS={t:null,seq:0,pick:null};
async function ppSearch(q){q=(q||'').trim();const n=++PPS.seq;let box=$('#ppPrev');if(!box){const i=$('#ppT');if(!i)return;i.insertAdjacentHTML('afterend','<div id="ppPrev" class="pp-prev" aria-live="polite"></div>');box=$('#ppPrev')}
 if(q.length<2){box.innerHTML='';return}box.innerHTML='<p class="pp-pv-m">찾는 중</p>';
 const [ws,tm]=await Promise.all([rpc('work_search',{q}).catch(()=>null),fetch(SB_URL+'/functions/v1/wsearch',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({q})}).then(r=>r.ok?r.json():[]).catch(()=>[])]);
 if(n!==PPS.seq)return;const T=((ws&&ws.topics)||[]).filter(t=>t.sc>=.6),L=Array.isArray(tm)?tm:[];
 const nt=x=>String(x||'').toLowerCase().replace(/[\s:\-'".,!?]/g,''),big0=L[0];
 const open=T.find(t=>!t.closed&&(t.sc>=1||(big0&&nt(t.title)===nt(big0.title))))||(big0&&typeof TOPICS!=='undefined'?TOPICS.find(t=>isOpen(t)&&nt(t.title)===nt(big0.title)):null);
 if(!open&&!L.length){box.innerHTML=`<p class="pp-pv-m">"${esc(q)}"와 비슷한 작품을 못 찾았어요. 그대로 제안해도 돼요</p>`;return}
 const big=L[0],more=L.slice(1,3);
 box.innerHTML=`${open?`<a class="pp-pv-open" href="#${esc(open.id)}"><span class="ph"${open.poster?` style="background-image:url('${esc(/^https?:/.test(open.poster)?open.poster:'https://image.tmdb.org/t/p/w342'+open.poster)}')"`:''}></span><span><small>이미 판이 열려 있어요</small><b>${esc(open.title)}${nwVer(open)?' '+esc(nwVer(open)):''}</b><em>투표하러 가기</em></span></a>`:''}
 ${big&&!(open&&open.title===big.title)?`<div class="pp-pv-big"><span class="ph"${big.poster?` style="background-image:url('${esc(big.poster)}')"`:''}></span><div><small>가장 가까운 작품</small><b>${esc(big.title)}</b><span>${big.orig&&big.orig!==big.title?esc(big.orig)+', ':''}${esc(big.kind)} ${esc(big.year||'')}</span><div class="pp-pv-b"><button type="button" class="b buy sm" data-act="pppick" data-t="${esc(big.title)}">이 작품으로 제안</button><button type="button" class="b sm" data-act="wk-open" data-m="${esc(big.m)}" data-id="${+big.id}">작품 정보</button></div></div></div>`:''}
 ${more.length?`<div class="pp-pv-more"><small>이 작품일 수도 있어요</small>${more.map(x=>`<button type="button" data-act="pppick" data-t="${esc(x.title)}"><span class="ph"${x.poster?` style="background-image:url('${esc(x.poster)}')"`:''}></span><span><b>${esc(x.title)}</b><small>${x.orig&&x.orig!==x.title?esc(x.orig)+', ':''}${esc(x.kind)} ${esc(x.year||'')}</small></span></button>`).join('')}</div>`:''}`}
document.addEventListener('input',e=>{if(e.target.id!=='ppT')return;clearTimeout(PPS.t);const v=e.target.value;PPS.t=setTimeout(()=>ppSearch(v),350)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="pppick"]');if(!b)return;e.preventDefault();const i=$('#ppT');if(!i)return;i.value=b.dataset.t.slice(0,40);const p=$('#ppPrev');if(p)p.innerHTML=`<p class="pp-pv-m">《${esc(i.value)}》로 제안해요. 아래에서 종류를 고르고 제안하기를 눌러 주세요</p>`;try{track('prop_pick')}catch(x){}});
