/* @load 20261230-0900 배우 공식 SNS 링크(인스타그램, X). docs/rules/2026-12-30-actor-sns.md */
const SNS_IC={ig:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/>',x:'<path d="M4 4l16 16M8 4l12 16h-4L4 4zM19.5 4l-6.6 7.2M11 13.2L4.6 20"/>'};
/* 서버(person_page)는 공개 기록 두 곳 이상이 같은 계정을 가리킨 것만 돌려줌. 이동은 go를 거쳐 클릭을 기록 */
function snsLinks(cls,o){const s=o||(typeof PAGE!=='undefined'&&PAGE&&PAGE.sns)||{};
 const one=(k,h,rx,nm,p,base)=>h&&rx.test(h)?`<a class="snsk ${cls}" href="${SB_URL}/functions/v1/go?p=${p}&k=actor_${k}&u=${encodeURIComponent(base+h)}&s=${encodeURIComponent(SID)}&pg=actor" target="_blank" rel="noopener" title="공식 ${nm} @${esc(h)}" aria-label="공식 ${nm} @${esc(h)}, 새 창"><svg viewBox="0 0 24 24" aria-hidden="true">${SNS_IC[k]}</svg></a>`:'';
 return one('ig',s.ig,/^[A-Za-z0-9._]{1,30}$/,'인스타그램','instagram','https://www.instagram.com/')+one('x',s.x,/^[A-Za-z0-9_]{1,15}$/,'X','xcom','https://x.com/')}
