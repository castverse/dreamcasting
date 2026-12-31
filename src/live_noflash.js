/* @load 20261231-1900 옛 화면이 먼저 보이지 않게(12/31 David): 옛 본문이 붙은 그 순간, 화면에 그려지기 전에 새 층을 바로 얹음. 규칙 docs/rules/2026-12-31-no-old-flash.md */
/* 예전에는 0.3~0.9초마다 도는 타이머가 옛 화면을 발견하고 나서야 새 화면을 덮어, 옛 디자인이 0.4~0.7초 보이고 두 번 그렸음.
   MutationObserver의 처리는 브라우저가 화면을 그리기 전에 끝나므로 여기서 부르면 옛 화면은 보이지 않음. 타이머는 뒤늦게 온 내용을 맞추는 일만 함 */
const NF={n:0,t0:Date.now()};
const nfDt=()=>{if(DT.on)dtTry(dtPaint)};
function nfPage(){const pg=document.querySelector('#page>.pg'),act=typeof PAGE!=='undefined'&&PAGE&&PAGE.kind==='a';
 try{
  if(!act&&document.body.classList.contains('ap2on')){ap2Kill();nfDt()}
  if(pg&&act&&pg.classList.contains('actor')&&!pg.classList.contains('ap2pg')){ap2Build();if(!DT.on&&typeof p6Act==='function')p6Try(p6Act);nfDt();NF.n++}
  else if(pg&&pg.matches('.user,.melogin')&&!pg.classList.contains('m3pg')){m3Tick();nfDt();NF.n++}
 }catch(e){console.warn('nf',e)}}
{const p=document.getElementById('page'),w=document.getElementById('wkModal');
 if(p)new MutationObserver(nfPage).observe(p,{childList:true,attributes:true,attributeFilter:['hidden']});
 /* 작품 페이지(데스크탑): 열리고 내용이 바뀌는 순간 넓은 화면으로 */
 if(w)new MutationObserver(nfDt).observe(w,{attributes:true,attributeFilter:['class']});
 {const f=wpPaint;wpPaint=function(){const r=f.apply(this,arguments);nfDt();return r}}}
/* 판 페이지: 제목과 포스터를 그린 바로 뒤에 네 띠 화면으로(예전에는 0.2초쯤 옛 큰 포스터 화면이 보였음) */
{const f=topicHero;topicHero=function(){const r=f.apply(this,arguments);if(NF.tid!==SEL&&curView()==='topic'){NF.tid=SEL;const i=document.getElementById('tPoster'),u=tPoster(topic());if(i&&i.dataset.t!==SEL){i.dataset.t=SEL;i.removeAttribute('src');if(u)i.src=u;i.hidden=!u}try{rtTpPaint();nfDt()}catch(e){console.warn('nf',e)}}return r}}
/* 앱 안에서 #fav로 옮길 때: 다른 처리(모르는 주소로 보고 판 화면을 그림)보다 먼저 받아 캐스팅 위에 내 최애를 바로 엶 */
addEventListener('hashchange',e=>{if(location.hash!=='#fav'||!F5.on||rtLocked()||opLocked()||document.querySelector('#gate,#onb')||wpOn())return;
 e.stopImmediatePropagation();dSheetClose();document.body.classList.remove('ia-talk');history.replaceState(history.state,'',location.pathname+location.search+'#cast');closePage();navSpecial('cast');renderTabbar();f5Show('link')},true);
/* 처음 여는 동안의 덮개(#bootCv)를 걷어도 되는지: 지금 보여 줄 새 화면이 실제로 그려졌을 때 */
function bootOk(){
 if(document.querySelector('#gate,#onb,#fstov,#dna,#hotov,#nickModal.on,#loginModal.on'))return 'now';
 if(location.hash==='#fav'&&F5.on&&!opLocked())return false;/* 곧 내 최애로 바뀜 */
 if(DT.on&&!['col','load','off'].includes(DT.v))return true;
 if(DT.on&&DT.v==='load')return false;
 if(RT.k){const r=document.getElementById('rtRoot');return !!r&&r.childElementCount>0}
 const v=curView();
 if(v==='page'&&document.querySelector('#page>.pg>p.dl:only-child'))return false;/* 배우 페이지를 여는 중 */
 if(v==='deck'&&deckErr)return true;
 if(v==='deck'||BOOT_HOME&&v==='topic')return !!document.querySelector('.hc .p6-v,.hc .card.on')&&!!document.querySelector('.hc .p6-v,.hc .hc-bar')||!!document.querySelector('#deck .done4,#deck .d4,#deck .dk-end');
 /* 주소는 다른 화면인데 기본 판이 잠깐 그려져 있는 동안 */
 if(v==='topic'&&(/^#(vs|pm|league|cast|talk|me|explore|find|actors)$/.test(location.hash)||/^#(a|u|w)\//.test(location.hash)&&!wpOn()))return false;
 if(v==='topic')return !!D||Date.now()-NF.t0>4500;/* 판 내용이 온 뒤 */
 return TOPICS.length>0}
/* 바뀌지 않는 class 쓰기 거르기: 이미 있는 class를 더하거나 없는 class를 빼도 브라우저는 "바뀜"으로 알려, 자리 맞추기 타이머가 돌 때마다 문서 전체 감시자 30여 개가 함께 깨어났음 */
{const P=DOMTokenList.prototype,{add,remove,toggle}=P;
 P.add=function(...t){if(!t.length||t.some(x=>!this.contains(x)))add.apply(this,t)};
 P.remove=function(...t){if(t.some(x=>this.contains(x)))remove.apply(this,t)};
 P.toggle=function(t,f){if(f===undefined)return toggle.call(this,t);return this.contains(t)===!!f?!!f:toggle.call(this,t,!!f)}}
