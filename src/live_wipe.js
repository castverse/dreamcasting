/* @load 20270102-0500 설정의 개인 데이터 지우기(1/1 David) */
/* 계정(로그인, 닉네임, 초대)은 두고 내 기록만 지움. 줄은 live_set1.js가 만들고 여기는 확인 창과 실행만. 서버 my_data_wipe, guest_forget(529).
   규칙 docs/rules/2027-01-02-data-wipe.md */
const DW_W='지우기';
function dwOpen(){const me=!!(USER&&PROF);ST1.v='wipe';dSheet('개인 데이터 지우기',`<div class="st1 acd">${st1Back}
 <p>${me?'계정은 그대로 두고 지금까지의 기록만 지워요.':'이 기기에서 남긴 기록을 지우고 처음 온 사람처럼 다시 열어요.'} 지운 뒤에는 되돌릴 수 없어요.</p>
 ${me?`<ul><li>지워지는 것: 투표, 내 최애와 도감, 글과 평점, 취향 기록, 촉과 포인트, 리그 팀, 알림, 연결한 AI, 이용 기록, 한 줄 소개</li>
 <li>남는 것: 로그인, 닉네임, 아바타, 초대 링크, 신고 기록, 이미 게재된 팬 광고, 내가 올린 판과 후보(작성자 표시는 지움), 누구인지 알 수 없는 통계</li></ul>`
 :'<ul><li>지워지는 것: 이 기기의 투표, 내 최애, 응원, 취향 기록, 이용 기록</li><li>남는 것: 누구인지 알 수 없는 통계</li></ul>'}
 <label for="dwIn">확인을 위해 <b>${DW_W}</b>라고 입력해 주세요</label><input id="dwIn" autocomplete="off" placeholder="${DW_W}">
 <button class="b acd-go off" data-act="dwgo">${me?'내 기록 지우기':'이 기기 기록 지우기'}</button></div>`);track('set_go',{m:{k:'wipe',g:me?0:1}})}
['input','compositionend','keyup','change'].forEach(ev=>document.addEventListener(ev,e=>{if(!e.target||e.target.id!=='dwIn')return;const b=document.querySelector('[data-act="dwgo"]');if(b)b.classList.toggle('off',e.target.value.trim()!==DW_W)}));
/* 기기 기록: 로그인(sb-), 입구 통과 표시, QA 기기 표시만 남김. 방문 번호도 새로 받아 예전 기록과 이어지지 않게 함 */
function dwLocal(){try{Object.keys(localStorage).forEach(k=>{if(!/^sb-/.test(k)&&k!=='qa_entry'&&k!=='dc_gate')localStorage.removeItem(k)})}catch(e){}try{sessionStorage.clear()}catch(e){}}
async function dwGo(b){if(b.disabled)return;const i=document.getElementById('dwIn');try{i&&i.blur()}catch(x){}await new Promise(r=>setTimeout(r,60));
 if(((i||{}).value||'').trim()!==DW_W){toast('확인을 위해 '+DW_W+'라고 입력해 주세요');return}if(b.disabled)return;
 const t=b.textContent;b.disabled=true;b.textContent='지우는 중';try{clearTimeout(uxTimer);uxTimer=null;UXQ.length=0}catch(x){}
 try{if(USER)await rpc('my_data_wipe',{p_confirm:DW_W,p_sid:SID||null});else if(SID)await rpc('guest_forget',{p_sid:SID});
  dwLocal();dSheet('기록을 지웠어요','<div class="acd"><p>처음부터 다시 시작할 수 있게 화면을 새로 열게요.</p></div>');setTimeout(()=>{dwLocal();location.replace(location.origin+'/')},1200)}
 catch(err){b.disabled=false;b.textContent=t;toast(errMsg(err))}}
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-act="dwopen"],[data-act="dwgo"]');if(!a)return;e.preventDefault();e.stopImmediatePropagation();
 if(a.dataset.act==='dwopen')dwOpen();else dwGo(a)},true);
