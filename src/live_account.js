/* ================= 12/13 David: 계정 삭제(App Store 5.1.1(v), Google Play 계정 삭제 정책) =================
   로그아웃 버튼이 있는 내 페이지 칸과 설정 시트에 "계정 삭제"를 붙임(닉네임 창 안은 제외). "삭제"를 입력해야 실행.
   서버 account_delete(311): 개인 기록은 지우고, 함께 쓰는 판과 후보 제안은 작성자만 비움. 앱을 지운 뒤에는 delete.html */
function acdAdd(){if(typeof USER==='undefined'||!USER)return;document.querySelectorAll('[data-act="logout"]').forEach(b=>{if(b.closest('#nickModal,.nick-out,.auth'))return;const n=b.nextElementSibling;if(n&&n.dataset&&n.dataset.act==='acdel')return;b.insertAdjacentHTML('afterend','<button class="acd-l" data-act="acdel">계정 삭제</button>')})}
(function(){let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;try{acdAdd()}catch(e){}},200)}).observe(document.body,{childList:true,subtree:true})})();
function acdOpen(){dSheet('계정 삭제',`<div class="acd">
 <p>계정을 삭제하면 바로 되돌릴 수 없어요.</p>
 <ul><li>지워지는 것: 닉네임과 로그인 정보, 투표, 촉과 포인트, 판타지 리그 팀, 댓글과 팬 글, AI 짝꿍과 연결한 AI, 취향 기록</li>
 <li>남는 것: 이미 만들어진 전체 통계(누구인지 알 수 없는 숫자), 함께 쓰는 판과 후보 제안(작성자 표시는 지움)</li></ul>
 <label for="acdIn">확인을 위해 <b>삭제</b>라고 입력해 주세요</label>
 <input id="acdIn" autocomplete="off" placeholder="삭제">
 <button class="b acd-go off" data-act="acdgo">계정 영구 삭제</button>
 <small>궁금한 점은 support@castverse.app</small></div>`);setTimeout(()=>{const i=document.getElementById('acdIn');if(i)i.focus()},200)}
/* 12/15: 한글 입력은 마지막 글자가 조합 중일 때 input 값이 '삭'에 머물러 버튼이 꺼진 채 눌렸음(disabled 버튼은 클릭이 사라짐). 버튼은 늘 누를 수 있게 두고 누를 때 값을 다시 확인 */
['input','compositionend','keyup','change'].forEach(ev=>document.addEventListener(ev,e=>{if(!e.target||e.target.id!=='acdIn')return;const b=document.querySelector('[data-act="acdgo"]');if(b)b.classList.toggle('off',e.target.value.trim()!=='삭제')}));
document.addEventListener('click',async e=>{const a=e.target.closest('[data-act="acdel"],[data-act="acdgo"]');if(!a)return;e.preventDefault();e.stopPropagation();
 if(a.dataset.act==='acdel'){try{typeof dSheetClose==='function'&&dSheetClose()}catch(x){}setTimeout(acdOpen,60);return}
 const inp=document.getElementById('acdIn');try{inp&&inp.blur()}catch(x){}await new Promise(r=>setTimeout(r,60));const v=(inp||{}).value||'';if(v.trim()!=='삭제'){toast('확인을 위해 삭제라고 입력해 주세요');return}if(a.disabled)return;a.disabled=true;a.textContent='삭제하는 중';
 try{await rpc('account_delete',{p_confirm:'삭제'});track('account_deleted',{});try{flushUx&&flushUx()}catch(x){}
  try{await sb.auth.signOut()}catch(x){}
  /* 12/15 David: 삭제 뒤에는 처음 온 사람처럼 맨 처음 화면(입구)부터. 입구 통과 기록 dc_gate와 방문 번호 dcSid까지 지움 */try{Object.keys(localStorage).forEach(k=>{if(/^(dc|sb-)/i.test(k))localStorage.removeItem(k)});sessionStorage.clear()}catch(x){}
  try{dSheet('계정을 삭제했어요','<div class="acd"><p>그동안 캐스트버스와 함께해 주셔서 고마워요.</p></div>')}catch(x){}
  setTimeout(()=>location.replace(location.origin+'/'),1800)}
 catch(err){a.disabled=false;a.textContent='계정 영구 삭제';toast(errMsg(err))}},true);
(function(){const st=document.createElement('style');st.textContent=`
.acd-l{display:block;margin:10px auto 0;background:none;border:0;color:rgba(244,241,232,.45);font:inherit;font-size:12px;text-decoration:underline;cursor:pointer;padding:6px}
.acd p{margin:0 0 10px;line-height:1.5}.acd ul{margin:0 0 14px;padding-left:18px;color:rgba(244,241,232,.75);font-size:13px;line-height:1.55}
.acd label{display:block;font-size:13px;margin-bottom:6px}.acd input{width:100%;box-sizing:border-box;height:46px;border-radius:12px;border:1px solid rgba(244,241,232,.2);background:#141414;color:#F4F1E8;padding:0 12px;font-size:16px}
.acd .acd-go{width:100%;margin-top:12px;background:#FF4F7B;color:#0A0A0A;border:0}.acd .acd-go:disabled,.acd .acd-go.off{opacity:.35}
.acd small{display:block;margin-top:10px;color:rgba(244,241,232,.5);font-size:12px;text-align:center}
`;document.head.appendChild(st)})();
