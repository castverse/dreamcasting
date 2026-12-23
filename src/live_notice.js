/* @load 20261223-0200 나 탭 알림(12/23 David, 시안 36번 A안) */
/* 나 탭 첫 화면에 가장 최근의 안 읽은 알림을 내용 그대로 한 줄로 보여 줌(#ntLine, 자리는 명함 바로 아래). 여러 개면 "외 N개"로 목록 시트.
   누르면 그 화면으로 가고 그 알림만 읽음(read_notice). 안 읽은 알림이 없으면 줄이 사라짐. 지난 알림은 톱니 시트의 "지난 알림 보기".
   다른 화면에서는 기다리던 소식(광고 승인, 반려, 낙찰, 캐스팅 적중)만 위에 4초. 고르는 화면에서는 나온 뒤에 보여 줌 */
const NT={done:new Set(),at:0,busy:null,hide:0};
const NT_IC={horn:'M4 10v4h3l7 4V6l-7 4H4zM17.5 9.5a4 4 0 0 1 0 5',ok:'M5 12.5l4.5 4.5L19 7.5',clock:'M12 7v5l3 2M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z',star:'M12 4l2.4 5 5.5.6-4.1 3.7 1.2 5.4L12 16l-5 2.7 1.2-5.4L4.1 9.6l5.5-.6z',pen:'M4 20l1-4L16 5l3 3L8 19l-4 1z',talk:'M4 5h16v11H10l-4 4v-4H4z',face:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0'};
const ntDay=s=>{const m=/^(\d{1,2})\/(\d{1,2})$/.exec(s||'');return m?`${+m[1]}월 ${+m[2]}일`:s||''};
/* 서버 문장 하나를 제목과 설명으로. [제목, 설명, 아이콘, 다른 화면에서도 알림]. 모르는 문장은 첫 문장을 제목으로 */
function ntInfo(x){const b=String(x.body||'').trim(),k=x.kind;let m;
 if(k==='adboard'){
  if(/검수를 통과했어요/.test(b))return['팬 광고가 승인됐어요','마감 때 1등이면 걸려요','horn',1];
  if((m=/통과하지 못했어요:\s*(.+)$/.exec(b)))return['팬 광고를 고쳐 주세요',m[1],'pen',1];
  if(/운영 기준에 맞지 않아/.test(b))return['팬 광고를 고쳐 주세요','운영 기준에 맞지 않아 아직 걸 수 없어요','pen',1];
  if((m=/^낙찰!\s*(\S+) 팬 광고가 걸려요\.\s*(\d+)P/.exec(b)))return['내 광고가 걸려요',`${ntDay(m[1])} 하루, ${m[2]}P만 냈어요`,'star',1];
  if((m=/^(\S+) 팬 광고 자리는 다른 팬에게 갔어요\.\s*(\d+)P/.exec(b)))return['이번 자리는 다른 팬에게 갔어요',`${ntDay(m[1])}, ${m[2]}P를 돌려받았어요`,'horn'];
  if((m=/^(\S+) 팬 광고는 검수가 끝나지 않아.*?(\d+)P를 돌려/.exec(b)))return['팬 광고가 걸리지 못했어요',`검수가 끝나지 않아 ${m[2]}P를 돌려받았어요`,'horn']}
 if(k==='hit'&&(m=/(《.+?》.*?)(?:\. |$)/.exec(b)))return['발표 전에 맞혔어요',m[1],'ok',1];
 if(k==='closing'&&(m=/^(《.+?》)/.exec(b)))return Date.now()-new Date(x.created_at)>864e5?['투표가 마감됐어요',`${m[1]}, 결과를 확인해 보세요`,'clock']:['내일 결과가 나와요',m[1]+(/남은 배역/.test(b)?', 남은 배역도 골라 두세요':''),'clock'];
 if(k==='result'&&(m=/^(《.+?》) 결과 발표! (\d+)개 배역 중 (\d+)개 적중(?:, \+(\d+)P)?/.exec(b)))return['결과가 나왔어요',`${m[1]} 배역 ${m[2]}개 중 ${m[3]}개 적중${m[4]?`, +${m[4]}P`:''}`,'ok'];
 if(k==='fan_race'&&(m=/^(.+?) 님이 (.+ 역) 후보에/.exec(b)))return[`${m[1]} 님이 새 후보예요`,m[2],'face'];
 if(k==='rec'&&(m=/추천한 (.+?) 님이 (《.+?》 .+? 역) 1위로.*?(\+\d+P)?$/.exec(b)))return['내가 추천한 배우가 1위예요',`${m[1]}, ${m[2]}${m[3]?', '+m[3]:''}`,'star'];
 if(k==='season'&&(m=/(내 픽 .+)$/.exec(b)))return['시즌 결과가 나왔어요',m[1],'ok'];
 if(k==='league'){if((m=/내 배우들이 (\d+점).*?(조 \d+팀 중 \d+위)/.exec(b)))return['이번 주 리그 결과예요',`내 배우들이 ${m[1]}, ${m[2]}`,'star'];if(/조 1위/.test(b))return['우리 팀이 조 1위예요','100P를 받았어요','star']}
 if(k==='share'&&(m=/공유한 (《.+?》).*답했어요\. (.+)$/.exec(b)))return['내 캐스팅에 답이 왔어요',`${m[1]}, ${m[2]}`,'talk'];
 m=/^(.{4,}?)(?:[.!]\s+|:\s+)(.+)$/.exec(b);return m?[m[1],m[2],'horn']:[b,'','horn']}
const ntUn=()=>(NOTICES||[]).filter(x=>!x.read);
const ntRow=(x,c,act)=>{const[t,s,i]=ntInfo(x);return `<button class="${c}" data-act="${act}" data-id="${+x.id}"><span class="nt-i"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${NT_IC[i]}"/></svg></span><span class="nt-x"><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}</span>`};
/* 받기: 실패하면 갖고 있던 목록을 지키고, 방금 읽은 것은 서버 답이 늦어도 다시 안 읽음으로 돌아가지 않게 */
loadNotices=function(){if(!USER||!PROF){NOTICES=[];ntPaint();return Promise.resolve()}if(NT.busy)return NT.busy;NT.at=Date.now();
 return NT.busy=(async()=>{try{const uid=USER.id,{data,error}=await sb.from('notices').select('*').order('created_at',{ascending:false}).limit(30);if(error||!USER||USER.id!==uid)return;
  NOTICES=data||[];NOTICES.forEach(x=>{if(NT.done.has(+x.id))x.read=true});ntAfter()}catch(e){}finally{NT.busy=null}})()};
function ntAfter(){ntPaint();try{renderTabbar()}catch(e){}}
function ntPaint(){const pg=document.querySelector('.pg.user'),card=pg&&pg.querySelector('.c2me');if(!card||(typeof m3Own==='function'&&!m3Own(pg)))return;
 const L=PROF?ntUn():[];let el=pg.querySelector('#ntLine');pg.classList.toggle('nt-on',!!L.length);
 if(!L.length){if(el)el.remove();return}
 const h=ntRow(L[0],'nt-m','ntgo')+(L.length>1?`</button><button class="nt-more" data-act="ntlist">외 ${L.length-1}개</button>`:'<span class="nt-go" aria-hidden="true">›</span></button>');
 if(!el){card.insertAdjacentHTML('afterend','<section id="ntLine" class="nt-line" aria-label="새 알림"></section>');el=pg.querySelector('#ntLine')}
 if(el._h!==h){el._h=h;el.innerHTML=h}}
function ntSheet(){const L=NOTICES||[],n=ntUn().length;
 dSheet('알림',`<div class="nt-sh">${n?'<button class="nt-all" data-act="ntall">모두 읽음</button>':''}${L.map(x=>ntRow(x,'nt-r'+(x.read?'':' n'),'ntgo')+(x.read?'':'<u aria-label="안 읽음"></u>')+'</button>').join('')||'<p class="ds-sub">아직 온 알림이 없어요</p>'}</div>`);
 track('nt_list',{m:{n}})}
function ntGo(id){const x=(NOTICES||[]).find(y=>+y.id===+id);if(!x)return;ntPopHide();
 if(!x.read){x.read=true;NT.done.add(+x.id);rpc('read_notice',{p_id:+x.id}).catch(()=>NT.done.delete(+x.id))}
 track('nt_open',{m:{k:x.kind}});ntAfter();try{dSheetClose()}catch(e){}
 const l=String(x.link||'');if(l==='admin.html'){location.href='/admin.html';return}
 const to=/^#[^\s"'<>]+$/.test(l)?l.slice(1):x.topic_id||'';if(!to)return;
 if(to==='adboard'){hashGo('adboard');return}/* 광고판은 나 탭 위에 열림 */
 hashGo(to)}
/* 다른 화면에서 4초. 고르는 중(캐스팅 탭 화면, 판의 배역 화면, 첫 리포트 전), 시트나 입력 중에는 미룸. 같은 소식은 기기마다 한 번 */
function ntBusy(){const b=document.body,h=document.documentElement,a=document.activeElement,rt=document.getElementById('rtRoot');
 if(b.classList.contains('op-lock')||b.classList.contains('fst-play')||h.classList.contains('dsh-lock')||h.classList.contains('adcon-lock'))return true;
 if(document.getElementById('gate')||document.querySelector('.mo.on,#adCon,#onb.on')||(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)))return true;
 if(rt&&rt.offsetHeight)return false;
 if(document.querySelector('.pg.user .c2me'))return true;/* 나 탭에는 같은 내용이 이미 한 줄로 있음 */
 const v=curView();return(v==='topic'&&!b.classList.contains('tp-root'))||(typeof IA_CAST!=='undefined'&&IA_CAST.includes(v))}
function ntPopHide(){const p=document.getElementById('ntPop');clearTimeout(NT.hide);if(p){p.classList.remove('in');setTimeout(()=>p.remove(),260)}}
function ntPop(){if(!USER||!PROF||document.getElementById('ntPop'))return;let last=0;try{last=+localStorage.getItem('dc_nt_pop')||0}catch(e){}
 const x=ntUn().find(y=>+y.id>last&&Date.now()-new Date(y.created_at)<7*864e5&&ntInfo(y)[3]);if(!x||ntBusy())return;
 try{localStorage.setItem('dc_nt_pop',String(Math.max(...NOTICES.map(y=>+y.id))))}catch(e){}
 document.body.insertAdjacentHTML('beforeend',`<div id="ntPop" class="nt-line nt-pop" role="status">${ntRow(x,'nt-m','ntgo')}<span class="nt-go" aria-hidden="true">›</span></button></div>`);
 const p=document.getElementById('ntPop');void p.offsetWidth;p.classList.add('in');NT.hide=setTimeout(ntPopHide,4000);track('nt_pop',{m:{k:x.kind}})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="ntgo"],[data-act="ntlist"],[data-act="ntall"]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.act;
 if(a==='ntgo')ntGo(b.dataset.id);else if(a==='ntlist')ntSheet();
 else{const L=ntUn();L.forEach(x=>{x.read=true;NT.done.add(+x.id)});rpc('read_notices',{}).catch(()=>{L.forEach(x=>NT.done.delete(+x.id));loadNotices()});track('nt_all',{m:{n:L.length}});ntAfter();dSheetClose()}},true);
/* 톱니 시트: 읽은 알림도 다시 볼 수 있게 */
(function(){const f=dSheet;dSheet=function(t,h){if(t==='설정'&&typeof h==='string'&&!h.includes('ntlist'))h=h.replace('<button class="b" data-act="logout">','<button class="b" data-act="ntlist">지난 알림 보기</button><button class="b" data-act="logout">');return f.call(this,t,h)}})();
/* 새 알림 확인: 화면이 보일 때 90초마다, 다른 앱에서 돌아왔을 때 */
const ntLoad=w=>{if(!document.hidden&&USER&&PROF&&Date.now()-NT.at>w)loadNotices()};
setInterval(()=>{if(document.hidden)return;ntPaint();if(document.getElementById('ntPop')&&document.querySelector('.pg.user .c2me'))ntPopHide();ntPop();ntLoad(90000)},500);
document.addEventListener('visibilitychange',()=>ntLoad(15000));
