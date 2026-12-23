/* @load 20261223-2340 세상을 떠난 배우의 페이지 "은빛 기록"과 작은 얼굴의 은색 표시(12/23 David 결정, 시안 47번 A안). 규칙 docs/rules/2026-12-23-memorial-basics.md
   사진 색은 그대로 두고 이 화면의 주황과 분홍만 은색(live_mem.css body.memon). 네 칸 이름과 내용을 바꾸고, 응원, 순위, 별점, 새 캐스팅 권유는 두지 않음 */
const MEM_T=[['hall','남긴 작품','bk',['#cred']],['cast','수상과 기록','tr',['#trivia','#acNews','#ogBox','#dream']],['cheer','함께한 배우','cl',['#costar']],['lounge','기억의 글','ln',['.acols']]];
const MEM_O={hall:['#cred','.ap2-fm','.ap2-empty'],cast:['.mem-aw','#trivia','#acNews','#ogBox','#dream','.ap2-empty'],cheer:['#costar','.ap2-empty'],lounge:['.mem-day','.acols']};
/* ---------- 누가 고인인지: memorial_list(번호, 이름, 태어난 해, 별세한 해). 지난 값이 기기에 있으면 그것부터 ---------- */
const MEM={id:new Map(),nm:new Map(),on:false};
async function memLoad(){let L;try{L=await rpc('memorial_list')}catch(e){return}if(!Array.isArray(L))return;MEM.id.clear();MEM.nm.clear();for(const [id,n,b,d] of L){const x={id:+id,n,y:b?`${b}~${d}`:`${d}년 별세`};MEM.id.set(+id,x);MEM.nm.set(n,x)}MEM.on=true}
/* 번호가 있으면 번호로만(동명이인), 없으면 이름으로. 고인이 아니면 null */
function memOf(name,pid){return pid?MEM.id.get(+pid)||null:(name&&MEM.nm.get(String(name)))||null}
const memLeft=n=>`<span><b>${esc(dnS(n))}</b> 배우가 남긴 배역</span>`;
/* ---------- 첫 화면 ---------- */
const memNear=()=>{const d=ap2Dday(PAGE.died),nm=dnS(PAGE.name);return d===0?`오늘은 ${nm} 배우의 기일입니다`:d!=null&&d<=7?`${ap2Md(PAGE.died)}은 ${nm} 배우의 기일입니다`:'남긴 작품을 함께 기억합니다'};
const memLife=()=>{const b=ap2Ymd(PAGE.prof&&PAGE.prof.birthday),d=ap2Ymd(PAGE.died);return d?`${b?b+' ~ ':''}${d} 별세`:''};
/* 상 목록은 필모 크레딧(#cred)의 첫 장에서 읽음 */
function memAwards(){const p=document.querySelector('#cred .cr-pg'),A=[];if(!p)return {A,wk:0};
 p.querySelectorAll('.cr-it.won').forEach(r=>{const t=(r.querySelector('.cr-ln.b1')||{}).textContent||'';r.querySelectorAll('.cr-aw.me').forEach(a=>{const y=(a.querySelector('small')||{}).textContent||'';A.push({y,n:a.textContent.slice(0,a.textContent.length-y.length).trim(),t})})});
 p.querySelectorAll('.cr-it.aw:not(.cr-nf,.cr-up,.cr-pre)').forEach(r=>A.push({y:(r.querySelector('em')||{}).textContent||'',n:(r.querySelector('b')||{}).textContent||'',t:((r.querySelector('span')||{}).textContent||'').replace(/[《》]/g,'')}));
 A.sort((a,b)=>(+b.y||0)-(+a.y||0));return {A,wk:p.querySelectorAll('.cr-it.hon').length}}
function memTiles(){const w=(PAGE.works||[]).length,{A,wk}=memAwards(),co=document.querySelectorAll('#costar .co-c').length,po=((typeof FT!=='undefined'&&FT.posts)||[]).filter(x=>!x.parent_id).length;
 const S={hall:w?`출연작 ${w}편`:'대표작과 필모그래피',cast:A.length?`받은 상 ${A.length}개`:wk?`수상한 출연작 ${wk}편`:'걸어온 길',cheer:co?'같은 작품에 선 동료들':'동료 배우들',lounge:po?`남긴 글 ${po}개`:'함께 기억하는 글'};
 return `<div class="ap2-tiles">${MEM_T.map(([k,t,ic])=>`<button class="ap2-tile t-${k}" data-act="ap2-go" data-t="${k}"><span class="ap2-tt">${ap2Ic(ic)}<b>${t}</b></span><span class="ap2-tl"><span>${esc(S[k])}</span></span></button>`).join('')}</div>`}
function memHero(pg){const nm=PAGE.name,disp=(typeof ORIG!=='undefined'&&ORIG[nm])||nm,life=memLife();
 return `<section class="ap2-hero">${ap2Stack('big')}<button class="ap2-ib ap2-back" data-act="back" aria-label="뒤로">${ap2Ic('back',22)}</button>
 <div class="ap2-low"><div class="ap2-nm"><div><h1>${esc(disp)}</h1>${disp!==nm?`<p class="ap2-sub2">${esc(nm)}</p>`:''}${life?`<p class="mem-lf">${life}</p>`:''}<i class="mem-rl" aria-hidden="true"></i><p class="mem-ln">${esc(memNear())}</p></div></div>
 ${memTiles()}${ap2FanBtn(pg,'ap2-fan')}</div></section>`}
{const f=ap2HeroHTML;ap2HeroHTML=function(pg){return PAGE&&PAGE.died?memHero(pg):f.apply(this,arguments)}}
{const f=ap2Tiles;ap2Tiles=function(){return PAGE&&PAGE.died?memTiles():f.apply(this,arguments)}}
{const f=ap2FanBtn;ap2FanBtn=function(pg,cls){if(!PAGE||!PAGE.died)return f.apply(this,arguments);const on=!!(pg&&ap2Fan(pg));return `<button class="${cls}${on?' on':''}" data-act="ap2-fan" aria-pressed="${on}">${on?'기억하고 있어요':'기억하기'}</button>`}}
/* ---------- 네 칸 ---------- */
function memPut(pn,cls,sig,h){const o=pn.querySelector(':scope>.'+cls);if(o&&o.dataset.sig===sig)return;const s=`<section class="${cls}" data-sig="${esc(sig)}">${h}</section>`;if(o)o.outerHTML=s;else pn.insertAdjacentHTML('beforeend',s)}
function memAw(pn){const {A,wk}=memAwards(),o=pn.querySelector(':scope>.mem-aw');if(!A.length&&!wk){if(o)o.remove();return}
 memPut(pn,'mem-aw',A.length+'|'+wk,`<h2>받은 상</h2>${A.length?`<ul>${A.slice(0,5).map(a=>`<li><em>${esc(a.y)}</em><span><b>${esc(a.n)}</b>${a.t?`<small>${esc(a.t)}</small>`:''}</span></li>`).join('')}</ul>`:''}
  ${A.length>5?`<button class="ap2-row" data-act="mem-aw" data-k="me"><span><b>받은 상 모두 보기</b></span><em>${A.length}개</em></button>`:''}${wk?`<button class="ap2-row" data-act="mem-aw" data-k="wk"><span><b>상을 받은 출연작</b></span><em>${wk}편</em></button>`:''}`)}
/* 기일 알림은 기본으로 꺼 두고, 이 배우를 기억하는 사람이 켰을 때만 그날 하루(live_ux2.js) */
const memBells=()=>{try{return JSON.parse(localStorage.getItem('dc_membell')||'[]')}catch(e){return []}};
function memBell(pid){return memBells().includes(+pid)}
function memDay(pn){const md=ap2Md(PAGE.died);if(!md)return;const fan=ap2Fan(document.querySelector('.pg.actor.ap2pg')),on=memBell(PAGE.pid),lg=typeof USER!=='undefined'&&!!USER;
 memPut(pn,'mem-day',[md,fan?1:0,on?1:0,lg?1:0].join('|'),`<b>${ap2Dday(PAGE.died)===0?'오늘은':md+'은'} ${esc(dnS(PAGE.name))} 배우의 기일입니다</b><small>${memLife()}</small>${fan&&lg?`<label class="mc-sw"><span><b>기일에 알려 주기</b><small>해마다 그날 하루만 알려 드려요</small></span><input type="checkbox" data-act="membell"${on?' checked':''}><i aria-hidden="true"></i></label>`:''}`)}
function memEmpty(pn,t){const has=[...pn.children].some(c=>!c.matches('.ap2-empty')&&!c.hidden&&c.textContent.trim().length>12),e=pn.querySelector(':scope>.ap2-empty');if(has){if(e)e.remove()}else if(!e)pn.insertAdjacentHTML('beforeend',`<p class="ap2-empty">${t}</p>`)}
function memPlace(pg,R){document.body.classList.add('memon');if(typeof exmFont==='function')exmFont();
 for(const [k,,,S] of MEM_T){const pn=R.querySelector(`.ap2-pn[data-t="${k}"]`);if(!pn)continue;
  for(const s of S)pg.querySelectorAll(s).forEach(el=>{if(el.closest('.ahero'))return;pn.querySelectorAll(':scope>'+s).forEach(o=>o.remove());pn.appendChild(el)});
  if(k==='hall'){ap2Fm(pn);memEmpty(pn,'출연작 기록을 모으고 있어요.')}
  if(k==='cast'){memAw(pn);const d=pn.querySelector(':scope>#dream');if(d&&!d.querySelector('.race,.sub a'))d.hidden=true;memEmpty(pn,'남은 기록을 모으고 있어요.')}
  if(k==='cheer')memEmpty(pn,'함께한 배우 기록을 모으고 있어요.');
  if(k==='lounge')memDay(pn);
  const O=MEM_O[k],rk=el=>{const i=O.findIndex(s=>el.matches(s));return i<0?99:i},C=[...pn.children],D=C.slice().sort((a,b)=>rk(a)-rk(b));if(!D.every((x,i)=>x===C[i]))D.forEach(x=>pn.appendChild(x))}
 /* 늦게 온 상, 동료, 글 수를 첫 화면 칸에 */
 const t=R.querySelector('.ap2-hero .ap2-tiles'),h=memTiles();if(t&&R._mt!==h){R._mt=h;t.outerHTML=h}}
/* 이 배우가 연기한 배역 가운데 지금 새로 캐스팅 중인 것: 순위와 득표 없이 배역만 */
function memOrigHTML(L,nm){return `<section class="mem-og" id="ogBox"><h2>${esc(dnS(nm))} 배우가 남긴 배역</h2><p>새 작품으로 다시 만난다면 어떤 배우가 어울릴지, 팬들이 마음을 모으고 있어요.</p>${L.map(r=>`<a class="ap2-row" href="#${esc(r.tid)}"><span><b>${esc(chS(r.ch||''))} 역</b><small>《${esc(r.title)}》</small></span><em>${r.open?'보기':'결과 보기'}</em></a>`).join('')}</section>`}
{const f=fanTalkHTML;fanTalkHTML=function(pid,name){const h=f.apply(this,arguments);if(!PAGE||!PAGE.died)return h;const d=document.createElement('div');d.innerHTML=h;const q=s=>d.querySelector(s);
 const t=q('.sh h2');if(t)t.textContent='기억의 글';d.querySelectorAll('.ft-cap,.ft-tps,.ft-fs').forEach(x=>x.remove());const x=q('#fanTx');if(x)x.placeholder=`${dnS(name)} 배우를 기억하는 글을 남겨 주세요`;const b=q('[data-act="fanpost"]');if(b)b.textContent='남기기';const fw=q('.ft-w');if(fw)fw.insertAdjacentHTML('beforeend','<p class="mem-rule">고인을 모욕하거나 조롱하는 글은 신고를 받으면 바로 숨깁니다.</p>');d.querySelectorAll('small .pick').forEach(x=>x.remove());return d.innerHTML}}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act="mem-aw"]');if(!a)return;e.preventDefault();awSheet(a.dataset.k)});
document.addEventListener('change',e=>{const c=e.target.closest('[data-act="membell"]');if(!c||!PAGE)return;const S=new Set(memBells());c.checked?S.add(+PAGE.pid):S.delete(+PAGE.pid);try{localStorage.setItem('dc_membell',JSON.stringify([...S]))}catch(x){}toast(c.checked?'기일에 하루만 알려 드릴게요':'알리지 않을게요')});
/* ---------- 작은 얼굴: 배우 지도, 도감과 검색, 출연진, 함께한 배우 ---------- */
const MEM_S='a.arc-c.a,.wkp-p,.co-c,.bmp-n';
function memMark(){if(!MEM.on)return;for(const s of MEM_S.split(','))document.querySelectorAll(s+':not([data-mk])').forEach(el=>{el.dataset.mk='1';let id=+el.dataset.id||0,nm='';
  if(!id&&el.dataset.k!=null&&el.matches('.bmp-n')&&typeof ADX!=='undefined'&&ADX.d)id=+((ADX.d.items||[])[+el.dataset.k]||{}).id||0;
  if(!id){const a=el.matches('a')?el:el.querySelector('a[href^="#a/"]'),m=a&&/^#a\/([^~]+)(?:~(\d+))?$/.exec(a.getAttribute('href')||'');if(m){id=+m[2]||0;try{nm=decodeURIComponent(m[1])}catch(e){}}}
  const x=memOf(nm,id);if(x){el.classList.add('memp');el.style.setProperty('--mm',`"${x.y}"`)}})}
setTimeout(()=>{fqRun('mem',memLoad)},1200);
setInterval(()=>{if(!document.hidden)memMark()},700);
