/* ================= 12/2 상상 CF 4단계: CF 캐스팅 대결 (VS 한판 세 번째 모드, #cf) =================
   "이 광고, 누가 더 어울려?" 광고 종류 하나와 배우 두 명(그 광고와 결이 맞는 배우 중에서, 서버 159_cf_duel).
   고르면 그 대결 비율과 광고 종류별 CF 캐스팅 순위. 공식 투표, 화력, 리그 점수에는 들어가지 않음 */
const CFDU={q:[],cur:null,res:null,busy:false,n:0};
const CFD_BRIEF={
 '먹거리':['한 입 먹고 "음" 하는 순간이 15초 동안 이어져요','촬영장 간식이 이 제품뿐이래요','먹방 아니고 광고예요. 표정 연기가 전부예요'],
 '뷰티':['클로즈업 10초를 버텨야 해요','조명 하나로 끝내는 광고예요','거울 보고 웃는 장면만 세 번 찍어요'],
 '패션':['걸어오기만 해도 되는 광고예요','대사 없이 뒤돌아보는 장면 하나','바람 부는 옥상에서 찍어요'],
 '생활':['"믿고 맡기세요" 한마디가 어울려야 해요','가족들 앞에서 제품을 자랑하는 장면이 있어요','마지막에 카메라를 보며 윙크해야 해요']};
const cfdBrief=d=>{const a=CFD_BRIEF[d.grp]||CFD_BRIEF['생활'];let h=0;for(const ch of d.cat+d.a.id+d.b.id)h=(h*31+ch.charCodeAt(0))|0;return a[Math.abs(h)%a.length]};
const cfdPh=n=>String((typeof c2Ph==='function'?c2Ph(n):'')||IMG['p:'+n]||'').replace(/\/t\/p\/(?:w\d+|h\d+|original)\//,'/t/p/h632/');
const cfdNm=n=>String(typeof dispName==='function'?dispName(n):n).replace(/\s*\(.*\)$/,'');
async function cfdFill(){if(CFDU.busy)return;CFDU.busy=true;try{const xs=await rpc('cf_duel_next',{dev:CFD,n:8})||[];
  const seen=new Set(CFDU.q.map(d=>d.cat+d.a.id+d.b.id));for(const d of xs){const k=d.cat+d.a.id+d.b.id;if(!seen.has(k)){CFDU.q.push(d);seen.add(k)}}
  try{await loadNames(CFDU.q.slice(0,6).flatMap(d=>[d.a.name,d.b.name]))}catch(e){}}catch(e){}finally{CFDU.busy=false}}
function cfdCard(side,p,d,r){const u=cfdPh(p.name),pct=r?(side==='a'?r.a_pct:r.b_pct):null,mine=r&&r.pick===p.id;
 return `<button class="cfd-c${mine?' on':''}${r?' res':''}" data-cfd="pick" data-id="${+p.id}" aria-pressed="${!!mine}" aria-label="${esc(cfdNm(p.name))} 고르기">
  <span class="cfd-ph">${u?`<img src="${esc(u)}" alt="" decoding="async">`:`<em>${esc((p.name||'?')[0])}</em>`}${r?`<span class="cfd-pc"><b class="num">${pct}%</b>${mine?'<small>내 선택</small>':''}</span>`:''}</span>
  <b class="cfd-nm">${esc(cfdNm(p.name))}</b></button>`}
function cfdHTML(){const d=CFDU.cur;
 const head=`${CF_TAPE}<div class="cfd-hd"><h2>CF 캐스팅</h2><p>이 광고 모델, 누가 더 찰떡일까요?</p></div>`;
 if(!d)return head+`<p class="dl cfd-e">${CFDU.busy?'다음 광고를 준비하는 중이에요':'지금 준비된 광고가 없어요. 잠시 후 다시 와 주세요'}</p>`;
 const r=CFDU.res;
 const rank=r?((r.rank||[]).length?`<div class="cfd-rk"><h4>${esc(d.cat_label)} CF 캐스팅 순위</h4><ol>${r.rank.map((x,i)=>`<li><span class="num">${i+1}</span>${cfdPh(x.name)?`<img class="cfd-rkph" src="${esc(cfdPh(x.name).replace('/h632/','/w342/'))}" alt="">`:''}<a href="#a/${encodeURIComponent(x.name)}~${+x.id}">${esc(cfdNm(x.name))}</a><b class="num">${x.pct}%</b><small>${fmt(x.n)}번 대결</small></li>`).join('')}</ol></div>`:`<p class="cfd-rk0">${esc(d.cat_label)} 순위는 대결이 조금 더 쌓이면 보여요</p>`):'';
 const win=r?(r.a_pct===r.b_pct?'반반으로 갈렸어요':`광장 ${fmt(r.n)}명 중 ${Math.max(r.a_pct,r.b_pct)}%가 ${esc(cfdNm((r.a_pct>r.b_pct?d.a:d.b).name))}`):'';
 return `${head}<article class="cfd">
  <div class="cfd-brief"><small>광고주 브리프 ${CFDU.n+1}</small><h3>${esc(d.cat_label)} 광고</h3><p>${esc(cfdBrief(d))}</p></div>
  <div class="cfd-pair">${cfdCard('a',d.a,d,r)}<i class="cfd-vs" aria-hidden="true">VS</i>${cfdCard('b',d.b,d,r)}</div>
  ${r?`<p class="cfd-win">${win}</p>${rank}
   <div class="cfd-btn"><a class="b sm" data-cf-jump="p:${+r.pick}" href="#a/${encodeURIComponent((r.pick===d.a.id?d.a:d.b).name)}~${+r.pick}">${esc(cfdNm((r.pick===d.a.id?d.a:d.b).name))} 상상 CF 보기</a><button class="b sm buy" data-cfd="next">다음 광고</button></div>`
   :`<button class="cfd-skip" data-cfd="next">둘 다 별로, 다음 광고</button>`}</article>`}
function cfdPaint(){const box=$('#cfDuel');if(box)box.innerHTML=cfdHTML()}
async function cfdNext(){CFDU.res=null;CFDU.cur=CFDU.q.shift()||null;if(CFDU.q.length<3)cfdFill().then(()=>{if(!CFDU.cur){CFDU.cur=CFDU.q.shift()||null;cfdPaint()}});cfdPaint()}
async function cfdOpen(){if(!CFDU.cur){if(!CFDU.q.length){cfdPaint();await cfdFill()}await cfdNext()}else cfdPaint()}
/* VS 한판 세 번째 모드: 탭과 화면 */
(function(){const s=$('#vsSeg');if(s&&!s.querySelector('[data-m="cf"]'))s.insertAdjacentHTML('beforeend','<a href="#cf" data-m="cf"><b>CF 캐스팅</b><small>광고 모델 누가 찰떡</small></a>');
 if(s&&!$('#cfDuel')){const b=document.createElement('section');b.id='cfDuel';b.className='cfdu';b.setAttribute('aria-label','CF 캐스팅 대결');s.parentNode.insertBefore(b,s.nextSibling)}})();
(function(){const f=navSpecial;navSpecial=function(h){if(h==='cf'){VIEWX=null;showDeck(false);showHome(false);VIEWX='cf';renderTabbar();scrollTo({top:0});cfdOpen();track('cf_duel_view');return}return f(h)}})();
(function(){const f=navItems;navItems=function(){const r=f.apply(this,arguments);if(curView()==='cf'){const v=r.find(x=>x[0]==='#vs');if(v)v[3]=true}return r}})();
document.addEventListener('click',async e=>{const t=e.target.closest('[data-cfd]');if(!t||!t.closest('#cfDuel'))return;e.preventDefault();const d=CFDU.cur;
 if(t.dataset.cfd==='next'){CFDU.n++;track('cf_duel_next',{m:{voted:!!CFDU.res}});cfdNext();scrollTo({top:0,behavior:'smooth'});return}
 if(t.dataset.cfd==='pick'&&d){if(CFDU.vbusy)return;CFDU.vbusy=true;const pick=+t.dataset.id;
  try{const r=await rpc('cf_duel_vote',{cat:d.cat,a:d.a.id,b:d.b.id,pick,dev:CFD});if(CFDU.cur!==d)return;CFDU.res={...r,pick};track('cf_duel_vote',{m:{cat:d.cat,pick}});cfdPaint()}catch(x){toast(errMsg(x))}finally{CFDU.vbusy=false}}});
