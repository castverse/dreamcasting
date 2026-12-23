/* 12/19 리그 틀 개편(시안 15-4): 스크롤 없는 한 화면. 머리(라운드, "우리 팀, N팀 중 M위", 내 직함), 오른쪽 위 예산, 별 다섯 좌석,
   이번 주 안내 한 줄, 아래 고정 줄(둥근 ? 규칙, 주 버튼, 둥근 순위). 주목 카드, 조 이야기, 리그 순위, 보상 안내는 순위 시트(fl2more)로 옮김.
   로그인 전에도 빈 별 좌석을 보여 주고 주 버튼은 "내 팀 꾸리기". 되돌리기 FLF2_ON=false */
const FLF2_ON=true;
const FL2_IC={q:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.8v.1"/></svg>',
 r:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20V11M12 20V5M18 20v-6"/></svg>'};
function fl2Row(main){return `<div class="fl2-row"><button class="ds-btn round sec" data-act="flrules" aria-label="규칙과 점수표">${FL2_IC.q}</button>${main}<button class="ds-btn round sec" data-act="fl2more" aria-label="순위와 보상">${FL2_IC.r}</button></div>`}
if(FLF2_ON){
 const f0=flHTML;flHTML=function(){const f=FLG;if(!f)return f0.apply(this,arguments);
  const left=100-(+f.used||0),picks=f.picks||[],tt=flTitle(+f.total||0);
  const rule=flRuleTx();
  const main=!flLocked()?`<button class="ds-btn wide" data-act="flmkt">영입 시장 열기</button>`:`<button class="ds-btn wide" data-act="fl2more">리그 순위 보기</button>`;
  return `<section class="me-c fl2" id="flBox"><div class="fl2-hd"><div><p class="fl2-sub">판타지 캐스팅 리그, 라운드 ${+f.round} ${+f.week}주차, ${flDays(f.ends)}일 남음</p>
   <h2 class="fl2-t">우리 팀${f.rank?`, ${fmt(+f.teams||0)}팀 중 <b>${+f.rank}위</b>`:''}</h2><p class="fl2-tt">${esc(tt.t)}${tt.next?`, ${esc(tt.next)}까지 ${fmt(tt.need)}점`:''}</p></div>
   <span class="fl2-bud">예산 <b class="num">${left}</b></span></div>
   <div class="fl2-board">${flStarHTML(picks,f)}</div><p class="fl2-hint">${esc(rule)}</p>${fl2Row(main)}</section>`};
 const p0=flPaint;flPaint=function(){const r=p0.apply(this,arguments);const box=$('#flView');if(!box||curView()!=='league'||USER)return r;
  let st='';try{st=flStarHTML([],{total:0}).replace(/data-act="flmkt"/g,'data-act="fllogin" data-ga="1"')}catch(e){}
  box.innerHTML=`<section class="me-c fl2" id="flBox"><div class="fl2-hd"><div><p class="fl2-sub">판타지 캐스팅 리그</p><h2 class="fl2-t">배우 5명으로 내 팀</h2><p class="fl2-tt">4주 동안 모신 배우가 받은 표와 새 팬이 내 점수가 돼요</p></div></div>
   <div class="fl2-board">${st}</div><p class="fl2-hint">빈자리를 누르면 바로 시작해요</p>${fl2Row('<button class="ds-btn wide" data-act="fllogin">내 팀 꾸리기</button>')}</section>`;return r};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="fl2more"]');if(!b)return;e.preventDefault();
  const B=FLGB||[];const body=`<div class="fl2-sh">${flSpotHTML()}${flPodHTML()}${B.length?`<h4 class="s3h4">${FLP&&FLP.on?'전체 순위':'리그 순위'}</h4><ol class="fl-board">${B.map(x=>`<li class="${x.me?'me':''}"><b class="num">${+x.rank}</b><a${x.priv?'':` href="#u/${encodeURIComponent(x.nickname)}"`}>${esc(x.nickname)}</a><small>${fmt(+x.pts)}점, 새 팬 ${+x.fans||0}</small></li>`).join('')}</ol>`:(USER?'<p class="fl-note">아직 5명을 채운 팀이 없어요</p>':'<p class="fl-note">내 팀을 꾸리면 리그 순위를 볼 수 있어요</p>')}
   <div class="fl-r3"><h4>순위</h4><ol><li>배우 5명을 다 모신 팀만 순위에 올라요</li><li>팀 점수가 높은 순서예요</li><li>점수가 같으면 새 팬, 표, 대결 승리 순으로 봐요</li></ol>
   <h4>보상</h4><ol><li>라운드가 끝나면 5명을 채운 팀에 드려요</li><li>1위 300P, 상위 10% 150P, 완주 30P${FLP&&FLP.on?', 조 1위 100P':''}</li><li>${FLP&&FLP.on?'조 1위는 5명 채운 팀이 3팀 이상일 때만 드려요':'포인트는 캐스트버스 안에서만 써요'}</li></ol></div>
   <p class="fl-note">가상 매니지먼트 게임${FLP&&FLP.on?', 포인트는 캐스트버스 안에서만 써요':''}</p></div>`;
  dSheet('순위와 보상',body);track&&track('fl2_more',{})},true);
}
