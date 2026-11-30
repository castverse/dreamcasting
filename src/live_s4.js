/* ===== 화제 캐스팅과 콘셉트 포스터 =====
   SNS에서 화제가 된 가상 캐스팅(예: AI 이미지)을 광장 판으로 받아 투표로 이어 감. 실존 배우 얼굴 합성은 하지 않고, 포스터는 실루엣과 크레딧만.
   포스터 공유: 화면의 SVG 포스터를 PNG로 바꿔 공유 시트(2단계)로 보냄. 하단에 "실제 캐스팅 소식이 아니에요" 문구 고정 */
async function s4DataUrl(u){try{const r=await fetch(u,{mode:'cors'});if(!r.ok)return '';const b=await r.blob();return await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>ok('');f.readAsDataURL(b)})}catch(e){return ''}}
async function s4PosterCanvas(svg){let x=new XMLSerializer().serializeToString(svg);
 const im=svg.querySelector('image');if(im){const u=im.getAttribute('href');const d=u&&!u.startsWith('data:')?await s4DataUrl(u):u;x=d?x.split(u).join(d):x.replace(/<image[^>]*\/>/,'')}
 if(!/xmlns=/.test(x))x=x.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
 const img=new Image();const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(x);
 await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
 const W=1080,H=1620,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.drawImage(img,0,0,W,H);return cv}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="s4pshare"]');if(!b)return;e.preventDefault();e.stopPropagation();
 const svg=document.querySelector('#poster .pfig svg');if(!svg){toast('포스터를 찾지 못했어요');return}
 try{const cv=await s4PosterCanvas(svg);const t=typeof topic==='function'?topic():null;shOpen('poster',{canvas:cv,title:t?t.title:''});track('poster_share_open',{m:{st:typeof PSTYLE!=='undefined'?PSTYLE:''}})}
 catch(x){console.error(x);toast('포스터 이미지를 만들지 못했어요')}},true);
/* 포스터 버튼은 시트(팀 칸)에 있고 포스터는 정보 칸에 그려져서 눌러도 안 보이던 문제: 정보 칸으로 옮겨 보여 줌 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="poster"]');if(!b)return;setTimeout(()=>{if(typeof setTTab==='function'&&$('#poster')&&$('#poster').closest('.tpane'))setTTab('info');const p=$('#poster');if(p)p.scrollIntoView({behavior:'smooth',block:'start'})},0)});

/* ===== SNS에서 본 가상 캐스팅(링크만) =====
   Threads, 인스타그램, X, 유튜브, 틱톡 글 주소와 한마디만 받음. 이미지는 가져오지도 저장하지도 않음. 이동은 go 함수로 기록 */
const LK_SITE={threads:'Threads',instagram:'인스타그램',xcom:'X',youtube:'유튜브',tiktok:'틱톡'};
let LK={tid:null,list:[]};
const lkGo=(tid,l)=>`${SB_URL}/functions/v1/go?t=${encodeURIComponent(tid)}&p=${encodeURIComponent(l.site)}&k=fan_link&u=${encodeURIComponent(l.url)}&s=${encodeURIComponent(typeof SID!=='undefined'?SID:'')}&pg=topic`;
async function lkLoad(tid){let box=$('#lkBox');const fa=$('#faBox');if(!box&&fa){box=document.createElement('section');box.id='lkBox';box.className='lkbox';fa.after(box)}if(!box)return;
 LK.tid=tid;try{LK.list=await rpc('link_feed',{tid,lim:20})||[]}catch(e){LK.list=[]}if(LK.tid!==tid)return;
 box.innerHTML=`<div class="fa-hd"><div><b>SNS에서 본 가상 캐스팅</b><small>이 작품 이야기가 담긴 SNS 글을 모아요. 글 주소만 붙이고 이미지는 가져오지 않아요</small></div><button class="hb sm" data-act="lk-open">붙이기</button></div>
 <div class="lk-form" id="lkForm" hidden><input id="lkUrl" type="url" inputmode="url" placeholder="Threads, 인스타그램, X, 유튜브, 틱톡 글 주소" aria-label="SNS 글 주소"><input id="lkNote" maxlength="80" placeholder="한마디 (선택, 80자)" aria-label="한마디">
  <label class="fa-chk"><input type="checkbox" id="lkAi"> AI로 만든 이미지가 들어간 글이에요</label><button class="hb main sm" data-act="lk-add" data-tid="${esc(tid)}">붙이기</button></div>
 ${LK.list.length?`<ul class="lk-list">${LK.list.map((l,i)=>`<li><a href="${esc(lkGo(tid,l))}" target="_blank" rel="noopener nofollow"><span class="lk-site">${esc(LK_SITE[l.site]||l.site)}</span><span class="lk-t"><b>${esc(l.note||'SNS 글 보기')}</b><small>${esc(l.nick)} 님이 붙임${l.ai?', AI 이미지 포함':''}</small></span></a>${l.mine?`<button class="lk-x" data-act="lk-del" data-i="${i}" aria-label="내 링크 내리기">내리기</button>`:`<button class="lk-x" data-act="lk-rep" data-i="${i}" aria-label="이 링크 신고">신고</button>`}</li>`).join('')}</ul><p class="lk-note">바깥 글은 그 글쓴이의 콘텐츠예요. 실제 캐스팅 소식이 아닐 수 있어요</p>`:'<p class="fa-empty">아직 붙은 글이 없어요. SNS에서 이 작품 가상 캐스팅을 봤다면 붙여 주세요.</p>'}`}
(function(){const f=faLoad;faLoad=async function(tid){const r=await f.apply(this,arguments);try{await lkLoad(tid)}catch(e){console.error(e)}return r}})();
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act^="lk-"]');if(!b)return;e.preventDefault();const a=b.dataset.act;
 if(a==='lk-open'){if(needLogin())return;const f=$('#lkForm');if(f){f.hidden=!f.hidden;if(!f.hidden)$('#lkUrl').focus()}return}
 if(a==='lk-add'){if(needLogin())return;const u=($('#lkUrl').value||'').trim();if(!u){toast('글 주소를 붙여 주세요');return}b.disabled=true;
  try{await rpc('link_add',{tid:b.dataset.tid,u,note:$('#lkNote').value,is_ai:$('#lkAi').checked});toast('글을 붙였어요');track('fan_link_add',{t:b.dataset.tid});await lkLoad(b.dataset.tid)}catch(x){toast(errMsg?errMsg(x):x.message);b.disabled=false}return}
 const l=LK.list[+b.dataset.i];if(!l)return;
 if(a==='lk-rep'){if(needLogin())return;const why=prompt('신고 이유를 적어 주세요 (예: 실제 캐스팅처럼 속임, 성적 표현, 모욕)');if(why==null)return;try{await rpc('link_report',{lid:l.id,why});toast('신고를 접수했어요')}catch(x){toast(errMsg?errMsg(x):x.message)}return}
 if(a==='lk-del'){if(!confirmSoft(b,'이 링크를 내릴까요?','한 번 더 누르면 내려요'))return;try{await rpc('link_remove',{lid:l.id});toast('링크를 내렸어요');await lkLoad(LK.tid)}catch(x){toast(errMsg?errMsg(x):x.message)}}});
