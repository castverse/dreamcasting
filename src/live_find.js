/* @load 20261222-2350 검색은 어느 화면에서나 탭바 오른쪽 같은 자리(12/22 David) */
/* 버튼을 탭바 안에 두어 탭바가 숨거나 가려질 때 함께 움직임. 누르면 통합 찾기(#find)와 자판이 바로 열림.
   첫 리포트 전 한 길과 리포트 화면에서는 숨김(live_find.css). 되돌리기 FND_ON=false */
const FND_ON=true;
function fndFocus(){const q=document.getElementById('arcQ');if(!q)return false;q.focus({preventScroll:true});if(q.value)q.select();return true}
/* 아이폰은 누른 순간에만 자판을 열어 주므로, 화면이 바뀌는 동안 보이지 않는 입력칸이 자판을 잡고 있다가 넘겨줌 */
function fndGo(){try{track('find_btn',{m:{from:RT.k?'root_'+RT.k:curView()}})}catch(e){}
 if(!RT.k&&ARC.v==='find'&&fndFocus())return;
 const t=document.createElement('input');t.className='fnd-hold';t.setAttribute('aria-hidden','true');t.tabIndex=-1;document.body.appendChild(t);t.focus({preventScroll:true});
 rtOpenHash('find');
 let n=0;(function wait(){if((ARC.v==='find'&&fndFocus())||++n>20){t.remove();return}setTimeout(wait,50)})()}
function fndPut(){const b=document.getElementById('tabbar');if(!b||b.querySelector('.fnd-b'))return;
 b.insertAdjacentHTML('beforeend',`<button type="button" class="fnd-b" aria-label="배우, 작품, 배역 찾기">${arcIc(ARC_P.find,22)}</button>`)}
if(FND_ON&&ARC_ON){document.documentElement.classList.add('fnd');
 arcSearch=()=>'';/* 아카이브 위쪽 검색 줄은 이 버튼으로 옮김 */
 const f=renderTabbar;renderTabbar=function(){const r=f.apply(this,arguments);fndPut();return r};fndPut();
 document.addEventListener('click',e=>{if(!e.target.closest('.fnd-b'))return;e.preventDefault();e.stopPropagation();fndGo()},true);
 /* 탭바 폭이 바뀌면 솟은 원도 제자리로 */
 const b=document.getElementById('tabbar');if(b&&window.ResizeObserver)new ResizeObserver(()=>{TBI.x=null;try{tbIndicator()}catch(e){}}).observe(b)}
