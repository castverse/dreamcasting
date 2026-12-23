/* ===== 12/19 David: VS 한판 틀을 투표 공통 틀(시안 캔버스 15, 15-2)로. 무대(사진, 사선, 두 번 탭 확정, 등장 연출)는 건드리지 않음
   조작 줄: 둥근 "둘 다 별로" + 주 버튼 "누구로 확정"(첫 탭으로 고른 쪽이 있을 때만 켜짐, 누르면 그 쪽을 한 번 더 누른 것과 같음) + 둥근 "다른 대결"
   결과가 나온 뒤에는 주 버튼 "다음 대결" 하나(그대로). 모든 종류(배역, 커플, 원작 대 새 얼굴, CF, 작품 광고)의 고른 쪽은 .hi, 막대는 .vsf-bar
   되돌리기 VSF2_ON=false */
const VSF2_ON=true;
const VSF2_I={bad:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14V4M7 14l4 6c1.1 0 2-.9 2-2v-3h5.3a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.1 4H7M7 14H4V4h3"/></svg>',
 next:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'};
function vsf2Name(h){if(!h)return '';const ad=h.querySelector('.xk-o small');if(ad)return ad.textContent.trim();/* 작품 광고는 문구 대신 광고 이름("정장 광고") */const e=h.querySelector('.nm b,.xk-nm,.nm,b');let t=e?e.textContent.trim():'';const hj=/^[\u3040-\u30ff\u4e00-\u9fff][^가-힣]*([가-힣][가-힣 ]*)/.exec(t);if(hj)return hj[1].trim();/* 한자 이름은 한글 읽기만 */t=t.replace(/\s*\([^)]*\)\s*$/,'').trim();if(/^[가-힣]/.test(t))t=t.replace(/[A-Za-z].*$/,'').trim();if(t.length>(/^[가-힣]/.test(t)?9:13)&&/\s/.test(t))t=t.split(/\s+/)[0];/* 12/22: 긴 이름은 말줄임 대신 첫 낱말만 */return t.length>13?t.slice(0,12)+'…':t}
function vsf2Fix(){if(!VSF2_ON)return;const box=document.getElementById('duel');if(!box)return;const bar=box.querySelector('.vsf-bar');if(!bar)return;
 const hi=box.querySelector('.hi[data-act]');const key=(hi?'h:'+(hi.dataset.v||'')+vsf2Name(hi):'n')+'|'+bar.children.length;
 if(bar.dataset.v2===key)return;
 const bad=bar.querySelector('[data-act="vsBad"],[data-act="xkBad"],[data-act$="Bad"]'),next=bar.querySelector('[data-act="vsNext"],[data-act="vsfSkip"]');
 if(!bad||!next||bar.classList.contains('one')){bar.dataset.v2=key;return}
 bar.classList.add('v2');bad.classList.add('v2r');bad.setAttribute('aria-label','둘 다 별로');bad.innerHTML=VSF2_I.bad;
 next.classList.remove('main');next.classList.add('v2r');next.setAttribute('aria-label','다른 대결');next.innerHTML=VSF2_I.next;
 let ok=bar.querySelector('[data-act="vsf2-ok"]');if(!ok){ok=document.createElement('button');ok.className='hb main v2ok';ok.dataset.act='vsf2-ok';bad.after(ok)}
 const nm=vsf2Name(hi);ok.disabled=!hi;ok.textContent=hi?(nm?`${nm}${typeof jj==='function'?jj(nm,'으로','로').slice(nm.length):'로'} 확정`:'이쪽으로 확정'):'한 쪽을 골라 주세요';
 bar.dataset.v2=key}
if(VSF2_ON){let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;try{vsf2Fix()}catch(e){}})}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="vsf2-ok"]');if(!b)return;e.preventDefault();e.stopPropagation();const hi=document.querySelector('#duel .hi[data-act]');if(hi){track&&track('vsf2_ok',{});hi.click()}},true)}
