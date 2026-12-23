/* @load 20261223-0200 프로필 공개 고르기(12/23 David) */
/* 게스트로 시작한 계정은 비공개가 기본. 구글이나 카카오를 이은 뒤 한 번만 묻고(vis_at이 비어 있을 때), 나 탭 설정의 스위치로 언제든 바꿈.
   고르지 않고 닫으면 비공개로 두고 다시 묻지 않음. 되돌리기 VIS_ON=false */
const VIS_ON=true;
const VIS={ut:0,done:null,w:0,busy:false,n:0,t0:Date.now()};
const visLinked=()=>!!(USER&&!USER.is_anonymous&&[...(USER.identities||[]).map(i=>i.provider),...((USER.app_metadata||{}).providers||[])].some(p=>['google','kakao','apple'].includes(p)));
const VIS_T='공개하면 내 프로필 페이지에서 고른 배역, 적중 기록, 캐스팅표, 좋아하는 배우를 볼 수 있어요. 비공개면 순위에 이름 대신 비공개 회원으로 나와요';
async function visSet(pub,from){if(VIS.busy)return false;VIS.busy=true;const u=USER&&USER.id;
 try{const r=await rpc('profile_vis_set',{p_public:pub});if(PROF&&USER&&USER.id===u){PROF.private=!!r.private;PROF.vis_at=r.vis_at}VIS.done=u;const n=document.querySelector('#visCard [role=switch]');if(n)visSwitch(n);
  track('vis_set',{m:{on:pub?1:0,from}});dispatchEvent(new Event('cv-vis'));return true}
 catch(e){toast(errMsg(e));return false}finally{VIS.busy=false}}
function visAsk(){VIS.n++;dSheet('프로필을 공개할까요?',`<div class="vis-ask"><p>${VIS_T}.</p><div class="vis-b"><button class="ds-btn sec" data-act="vis-pick" data-v="0">비공개로 두기</button><button class="ds-btn sec" data-act="vis-pick" data-v="1">공개하기</button></div><small>나 탭 설정에서 언제든 바꿀 수 있어요</small></div>`);track('vis_ask');
 /* 사람이 닫았으면(✕, 바깥, Esc, 뒤로 가기) 비공개로 두겠다는 답. 화면이 저절로 옮겨 가며 닫혔거나 다른 시트가 이 자리를 쓰면 답으로 보지 않고 나중에 다시 물음 */
 clearInterval(VIS.w);VIS.w=setInterval(()=>{const s=document.getElementById('dSheet');if(!s||!s.querySelector('.vis-ask')||VIS.done===(USER&&USER.id)){clearInterval(VIS.w);return}
  if(!s.classList.contains('in')&&!VIS.busy){clearInterval(VIS.w);if(Date.now()-VIS.ut<1500)visSet(false,'close');else VIS.t0=Date.now()}},400)}
function visCan(){return VIS_ON&&!document.hidden&&VIS.n<2&&!VIS.busy&&PROF&&USER&&PROF.id===USER.id&&VIS.done!==USER.id&&PROF.private===true&&PROF.vis_at===null&&visLinked()&&Date.now()-VIS.t0>4000
 &&!document.body.classList.contains('op-lock')&&!document.body.classList.contains('fst-play')&&!document.documentElement.classList.contains('dsh-lock')
 &&!document.querySelector('#gate,#onb,#gaSheet,#gaAsk,#fstov,#dna,.modal.on,#nickModal.on,.sv-sh,.peek,.sl,.nw-sheet,#xsheet:not([hidden]),.fs-ov,#hotov')&&!/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'')}
function visSwitch(b){const on=!!(PROF&&!PROF.private);b.setAttribute('aria-checked',on);b.classList.toggle('on',on);b.textContent=on?'공개':'비공개'}
if(VIS_ON){
 setInterval(()=>{if(visCan())visAsk()},2500);
 for(const t of ['pointerdown','keydown','popstate'])addEventListener(t,()=>{VIS.ut=Date.now()},true);
 /* 첫 화면이 자리를 찾아가는 동안(주소가 막 바뀐 뒤 4초)에는 묻지 않음 */addEventListener('hashchange',()=>{VIS.t0=Date.now()});
 document.addEventListener('click',async e=>{const p=e.target.closest('[data-act="vis-pick"]');
  if(p){e.preventDefault();e.stopPropagation();const pub=p.dataset.v==='1';if(await visSet(pub,'ask')){dSheetClose();toast(pub?'프로필을 공개했어요':'비공개로 둘게요')}return}
  const w=e.target.closest('[data-act="vis-sw"]');if(!w)return;e.preventDefault();e.stopPropagation();const pub=!!PROF.private;
  if(await visSet(pub,'set'))toast(pub?'프로필을 공개했어요':'프로필을 비공개로 바꿨어요')},true);
 if(typeof m3Tag==='function'){const mt=m3Tag;m3Tag=function(pg){
  if(USER&&PROF&&M3.k==='set'&&pg.classList.contains('user')&&typeof PROF.private==='boolean'&&visLinked()&&!pg.querySelector('#visCard')){
   const at=pg.querySelector(':scope>#sallFb')||pg.querySelector(':scope>.acct-out');
   const h=`<section id="visCard" class="sv-card sall-fb"><div><b>내 프로필 공개</b><button type="button" role="switch" class="ds-chip" data-act="vis-sw" aria-label="내 프로필 공개"></button></div><p>${VIS_T}</p></section>`;
   if(at)at.insertAdjacentHTML('beforebegin',h);else pg.insertAdjacentHTML('beforeend',h);visSwitch(pg.querySelector('#visCard [role=switch]'))}
  return mt.apply(this,arguments)}}}
