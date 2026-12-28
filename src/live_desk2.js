/* @load 20261228-0005 데스크탑 화면 2(12/27 David: "접속 기기에 따라 데스크탑 버전과 모바일 버전으로 나눠서 보이게", docs/rules/2026-12-28-desktop.md)
   live_desk.js가 창 전체를 새로 그리는 네 화면 말고 나머지 모두. 화면을 새로 만들지 않고 휴대폰 화면의 칸을 그대로 두고 자리만 넓게 다시 놓음(live_desk2.css)
   - html.dt-wide: 위쪽 메뉴 아래로 창 폭을 다 씀. --appw는 창 폭, --dth는 위쪽 메뉴 높이, --dw와 --dhh는 메뉴 아래 남는 폭과 높이(배율을 걷어 낸 px)
   - html.dt-cov: 입구, 첫 선택, 리포트처럼 전체를 덮는 화면(메뉴 없음) */
var DT2={k:''};
function dt2Wide(v){const H=document.documentElement,w=v==='col',c=v==='off',W=innerWidth,h=(DT.hh||64)/(DT.k||1),k=[v,h,Math.round(W),Math.round(innerHeight)].join();
 if(DT2.k===k)return;DT2.k=k;H.classList.toggle('dt-wide',w);H.classList.toggle('dt-cov',c);const s=H.style;
 if(w||c)s.setProperty('--appw',W+'px');else s.removeProperty('--appw');s.setProperty('--dth',(w?h:0)+'px');s.setProperty('--dw',W+'px');s.setProperty('--dhh',innerHeight-(w?h:0)+'px');
 /* 사진과 칸 높이를 화면 크기로 재는 코드들이 다시 재게 */if(DT2.r)return;DT2.r=1;setTimeout(()=>{DT2.r=0;dispatchEvent(new Event('resize'))},60)}
/* 창이 휴대폰 폭으로 줄거나 데스크탑이 꺼지면 넓은 자리를 모두 거둠 */
function dt2Off(){const H=document.documentElement;DT2.k='';H.classList.remove('dt-wide','dt-cov');for(const p of ['--appw','--dth','--dw','--dhh'])H.style.removeProperty(p);setTimeout(()=>dispatchEvent(new Event('resize')),60)}
/* VS 한판: 사진 칸은 메뉴 아래 끝까지라 버튼 줄에 맞춰 줄이지 않음. 되돌리기는 왼쪽 버튼 줄 바로 위 */
const dt2On=()=>DT.on&&document.documentElement.classList.contains('dt-wide');
{const f=vsBarFit;vsBarFit=function(){if(dt2On()&&curView()==='vs')return;return f.apply(this,arguments)}}
{const f=vsUndoAt;vsUndoAt=function(){f.apply(this,arguments);const el=document.getElementById('vsUndo'),b=dt2On()&&document.querySelector('#duel .vsf-bar');if(!el||!b||el.hidden)return;const r=b.getBoundingClientRect();el.style.left=Math.round(r.left)+'px';el.style.top=Math.round(r.top-el.offsetHeight-12)+'px'}}
/* 사진 높이: 휴대폰은 남는 자리를 재서 키우지만, 데스크탑은 언제나 메뉴 아래 전체 */
{const f=vsFitH;vsFitH=function(){return dt2On()?Math.round(innerHeight-(DT.hh||64)/(DT.k||1)):f.apply(this,arguments)}}
/* 촉: 사진 칸은 메뉴 아래 전체(CSS가 높이를 정함), 질문 글자는 정해진 크기 */
{const f=c3Fit;c3Fit=function(root){if(!dt2On())return f.apply(this,arguments);root.querySelector('h1').style.fontSize='';const s=root.querySelector('.c3-st');s.style.height='';root.classList.remove('stk')}}
