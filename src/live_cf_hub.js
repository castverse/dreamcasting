/* ================= 12/2 상상 CF 3단계: 광장 피드 속 가짜 광고판 =================
   카드 5장마다 1장, 한 번에 최대 2장. 표가 10개 이상 모인 대상은 1위 광고와 공감 1위 카피를 광고처럼,
   표가 모이기 전에는 팬이 많은 배우와 열린 판 작품으로 "첫 광고주가 되어 주세요" 버전.
   카드 안에서 바로 고를 수 있고, 고르면 결과 막대. x로 숨기면 두 장 다 숨겨짐(같은 숨김 키) */
const CFH={at:0,busy:false,list:[],img:{}};
async function cfhLoad(){if(CFH.busy||Date.now()-CFH.at<120000)return false;CFH.busy=true;
 try{let ban=[];try{ban=await rpc('cf_banner',{lim:4,minv:10})||[]}catch(e){}
  const pick=ban.slice(0,2).map(b=>({tg:b.tg,kind:b.kind,name:b.label,tmdb:b.tmdb}));
  /* 씨앗: 표가 모자라면 팬이 많은 배우 한 명, 열린 판 작품 하나(하루마다 바뀜) */
  const day=Math.floor(Date.now()/864e5);
  if(pick.length<2){const fb=(HUB.fb||[]).filter(r=>r.id&&!pick.some(p=>p.tg==='p:'+r.id));if(fb.length){const r=fb[day%fb.length];pick.push({tg:'p:'+r.id,kind:'p',name:r.name})}}
  if(pick.length<2){const ws=(TOPICS||[]).filter(t=>t.work&&t.work.tmdb_id&&hubOpen(t)).map(t=>{const m=t.work.media||(t.work.kind==='영화'?'movie':'tv');return {tg:`w:${m}:${+t.work.tmdb_id}`,kind:'w',name:t.title,tid:t.id,tmdb:+t.work.tmdb_id,m}}).filter(x=>!pick.some(p=>p.tg===x.tg));if(ws.length)pick.push(ws[(day*7)%ws.length])}
  const out=[];for(const p of pick.slice(0,2)){try{const b=await rpc('cf_board',{tg:p.tg,dev:CFD});if(b&&b.ok){CF.b[p.tg]=b;out.push(p)}}catch(e){}}
  /* 사진: 배우는 기존 이름 사진 캐시, 작품은 TMDB 번호로 포스터 */
  const names=out.filter(p=>p.kind==='p').map(p=>p.name);if(names.length&&typeof loadNames==='function')await loadNames(names).catch(()=>{});
  const ws=out.filter(p=>p.kind==='w').map(p=>p.tg.slice(2)).filter(k=>!(k in CFH.img));
  if(ws.length){try{const r=await fetch(SB_URL+'/functions/v1/tmdb',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+ANON,apikey:ANON},body:JSON.stringify({works:ws})});if(r.ok){const d=await r.json();Object.assign(CFH.img,d.k||{})}}catch(e){}}
  CFH.list=out;if(out.length>=2||(HUB.fb||[]).length)CFH.at=Date.now();return true}finally{CFH.busy=false}}
function cfhImg(p){if(p.kind==='p'){const u=(typeof c2Ph==='function'?c2Ph(p.name):'')||IMG['p:'+p.name]||'';return String(u).replace(/\/t\/p\/(?:w\d+|h\d+)\//,'/t/p/h632/')}return String(CFH.img[p.tg.slice(2)]||'').replace(/\/t\/p\/w\d+\//,'/t/p/w500/')}
function cfhHref(p){return p.kind==='p'?`#a/${encodeURIComponent(p.name)}~${+p.tg.slice(2)}`:`#w/${p.tg.slice(2)}`}
function cfhCard(p){const b=CF.b[p.tg]||{},voted=!!b.mine,tot=b.total||0,ops=(b.opts||[]).slice(0,4),top=(b.opts||[])[0],u=cfhImg(p),cp=(b.copies||[])[0];
 const lead=tot>=10&&top?`<p class="cfh-lead"><span>${p.kind==='p'?'CF 캐스팅 1위':'끝나고 나올 광고 1위'}</span><b>${esc(top.label)}</b><i class="num">${top.pct}%</i></p>`:'';
 const q=p.kind==='p'?`${esc(p.name)}에게 어울리는 광고는?`:`《${esc(p.name)}》 끝나고 나올 광고는?`;
 return `<section class="hb-sec hb-cf" data-tg="${esc(p.tg)}">${CF_TAPE}
  <div class="cfh-top"><a class="cfh-ph${p.kind==='w'?' po':''}" href="${esc(cfhHref(p))}" aria-label="${esc(p.name)} 보기">${u?`<img src="${esc(u)}" alt="" loading="lazy" decoding="async">`:`<span>${esc((p.name||'?')[0])}</span>`}</a>
   <div class="cfh-tx"><h3>상상 CF 광고판</h3><p class="cfh-q">${q}</p>${lead}
    ${cp?`<blockquote>${cp.product?`<b>「${esc(cp.product)}」</b>`:''}"${esc(cp.txt)}"<small>${esc(cp.nick||'')}</small></blockquote>`:tot<10?`<p class="cfh-e">${tot?`${fmt(tot)}명이 골랐어요. 카피는 아직 없어요`:'아직 아무도 안 골랐어요. 첫 광고주가 되어 주세요'}</p>`:''}</div></div>
  <div class="cfh-os">${ops.map(o=>`<button class="cf-o${b.mine===o.id?' on':''}${voted?' res':''}" data-cfh="${esc(o.id)}" aria-pressed="${b.mine===o.id}">${voted?`<i style="width:${Math.max(o.pct,2)}%"></i>`:''}<span class="cf-ol">${esc(o.label)}</span>${voted?`<b class="num">${o.pct}%</b>`:''}</button>`).join('')}</div>
  <footer class="cfh-ft"><small>광고 아님, 팬이 고른 상상 광고예요</small><a href="${esc(cfhHref(p))}" data-cfh-go="1" data-cf-jump="${esc(p.tg)}">${voted?'카피 쓰러 가기':'보기 더 보고 고르기'}</a></footer></section>`}
function cfhPaint(){const box=$('#hub');if(!box||curView()!=='hub')return;box.querySelectorAll(':scope > .hb-cf').forEach(e=>e.remove());if(!CFH.list.length)return;
 const kids=()=>[...box.children].filter(e=>!e.matches('.hbx-bar,.hb-cf,script,style'));
 CFH.list.slice(0,2).forEach((p,i)=>{const ks=kids(),at=(i+1)*5;if(ks.length<at&&i>0)return;const ref=ks[Math.min(at,ks.length)-1];
  const h=cfhCard(p);if(ref)ref.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('beforeend',h)})}
(function(){const f=hubRender;hubRender=function(){f.apply(this,arguments);if(curView()!=='hub')return;cfhPaint();cfhLoad().then(ch=>{if(ch&&curView()==='hub')cfhPaint()})}})();
document.addEventListener('click',async e=>{const t=e.target.closest('[data-cfh]');if(!t)return;const card=t.closest('.hb-cf');if(!card)return;e.preventDefault();const tg=card.dataset.tg;if(CF.busy[tg])return;CF.busy[tg]=1;
 try{CF.b[tg]=await rpc('cf_vote_set',{tg,cat:t.dataset.cfh,dev:CFD});track('cf_vote',{m:{tg,cat:t.dataset.cfh,via:'hub'}});const p=CFH.list.find(x=>x.tg===tg);if(p){const n=document.createElement('div');n.innerHTML=cfhCard(p);const nc=n.firstElementChild;card.replaceWith(nc);if(typeof hbxPaint==='function')hbxPaint()}}
 catch(x){toast(errMsg(x))}finally{delete CF.busy[tg]}});
document.addEventListener('click',e=>{const a=e.target.closest('.hb-cf a[href]');if(a)track('cf_banner_open',{m:{tg:a.closest('.hb-cf').dataset.tg}})},true);
