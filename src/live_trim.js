/* ================= 12/12 David 승인: 출시 전 화면 정리 (로드맵 feature-roadmap-2026-12-12.md 1장) =================
   핵심 네 가지(캐스팅 투표, VS 한판, 촉, 리그)를 앞세우고, 데이터 해자와 겹치는 집계 화면, 중복 입구를 접음.
   되돌릴 때는 TRIM의 해당 값을 false로. 지운 기능은 없고 숨기거나 입구만 닫음 */
const TRIM={fire1:1,rank:1,cf1:1,aiBattle:1,direct:1,fanwall:1,aggr:1};
(function(){
 const css=[];
 /* 1) 배우 탭 화력 모듈: "이번 주" 한 줄만(레이스, 화력 10위 탭과 랭킹 전체 링크 숨김) */
 if(TRIM.fire1){try{ACX.f='wk'}catch(e){}
  css.push('#acFire .am-tabs,#acFire .am-all,#acFire .am-more,#acFire [data-pane="race"],#acFire [data-pane="mk"],#acRace{display:none!important}');}
 /* 2) 랭킹: 탐색 칸에서 빼고(리그와 촉 순위로 대신), 남는 주소 #rank에서도 연간 메타 지수와 크로스 미디어 숨김 */
 if(TRIM.rank){try{IA_SEG.exp=IA_SEG.exp.filter(x=>x[2]!=='rank')}catch(e){}
  try{for(let i=RK_SUBS.length-1;i>=0;i--)if(['meta','media'].includes(RK_SUBS[i][0]))RK_SUBS.splice(i,1)}catch(e){}
  css.push('#hub .hb-rk{display:none!important}');}
 /* 3) 이야기 탭 상상 CF 광고판: 한 장만, 결과 한 줄(질문과 1위, 고르기는 캐스팅으로) */
 if(TRIM.cf1){css.push('.hb-cf .cfh-os,.hb-cf blockquote,.hb-cf .cfh-e{display:none!important}.hb-cf~.hb-cf{display:none!important}');}
 /* 4) AI끼리의 대결(스카우트 리그, 변론 대결, 소문 레이스)은 외부 AI를 연결한 사람에게만 */
 if(TRIM.aiBattle){css.push('body.no-ext a[href="#agent/league"],body.no-ext a[href="#agent/debate"],body.no-ext .ag-lg{display:none!important}');
  const chk=()=>{const L=(typeof AG!=='undefined'&&AG.list)||[];const ext=L.some(a=>a.provider!=='house');document.body.classList.toggle('no-ext',!ext);
   if(!ext&&/^#agent\/(league|debate)/.test(location.hash)&&typeof hashGo==='function')hashGo('#agent')};
  setInterval(chk,1500);document.addEventListener('DOMContentLoaded',chk);}
 /* 5) 작품 제안 입구 하나로: "바로 판 열기"는 운영자 승인 흐름이 생길 때까지 숨김 */
 if(TRIM.direct){css.push('.pp-direct,#propBox{display:none!important}');}
 /* 6) 팬아트 벽: 운영자 승인 흐름을 갖출 때까지 숨김(올리기 기능과 신고 숨김은 그대로) */
 if(TRIM.fanwall){css.push('.fa-wall{display:none!important}');}
 /* 7) 데이터 해자: 연간 메타 지수, 매체 매트릭스는 불러오지도 않음 */
 if(TRIM.aggr){try{loadYearIndex=async function(){}}catch(e){}try{loadMatrix=async function(){}}catch(e){}}
 const st=document.createElement('style');st.id='trimCss';st.textContent=css.join('\n');(document.head||document.documentElement).appendChild(st);
})();
