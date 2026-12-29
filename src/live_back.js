/* @load 20261227-2330 브라우저 뒤로, 앞으로 가기가 이전 화면으로 움직이게 함(12/27 David: "풀어줘", docs/rules/2026-12-27-browser-back.md)
   화면을 옮길 때마다 브라우저 기록을 한 칸 쌓음(BK.nav는 live_nav.js hashGo가 부름). 기록 한 칸 = 주소 + 화면 속 칸(bkV: 탭 첫 화면, 나 탭 칸, 배우 네 칸, 작품 칸, 판 칸).
   열린 시트는 뒤로 가기가 먼저 닫음. 화면 속 '‹ 뒤로'는 칸을 새로 쌓지 않고 지금 칸을 바꿔 써서, 뒤로 가기로 방금 떠난 화면에 되돌아가지 않음.
   끄기 ?back=0(기기에 기억), 켜기 ?back=1. 모두 끄기는 BK_ON=false(live_nav.js가 예전처럼 붙잡음) */
if(window.BK){
 const oRep=history.replaceState.bind(history),oPush=history.pushState.bind(history),now=()=>Date.now();
 const hOf=u=>{try{return decodeURIComponent(new URL(u,location.href).hash.slice(1))}catch(e){return ''}};
 let R=[];try{R=JSON.parse(sessionStorage.getItem('dc_bk')||'[]')||[]}catch(e){R=[]}/* 칸 번호 → {h,v,st,w,y} */
 const st0=history.state&&history.state.bk;let CUR=typeof st0==='number'?st0:0,act=0,popAt=0,navAt=0,dir=0,want=null;if(typeof st0!=='number')R=[];
 const save=()=>{try{sessionStorage.setItem('dc_bk',JSON.stringify(R.slice(0,200)))}catch(e){}};
 const try_=(f,d)=>{try{return f()}catch(e){return d}};
 /* ---- 화면 속 칸 ---- */
 function bkV(){return {rt:try_(()=>RT.k||'',''),me:try_(()=>PAGE&&/^(u|me)$/.test(PAGE.kind)&&document.documentElement.classList.contains('me3on')&&M3.hash===location.hash&&M3.k!=='home'?M3.k:'',''),
  ap:try_(()=>{const s=ap2R()&&ap2R().querySelector('.ap2-sub');return s&&!s.hidden?AP2.tab:''},''),wp:try_(()=>wpOn()?WP.panel||'':'',''),tp:try_(()=>document.body.classList.contains('tp-pn')?TTAB||'vote':'',''),dt:try_(()=>DT.fav?'fav':'',''),fm:try_(()=>FM.pid?String(FM.pid):'',''),fo:try_(()=>FO.on==='talk'&&FO.flt?JSON.stringify(FO.flt):'',''),fv:try_(()=>(DT.fav||RT.k==='fav')&&F5.back&&F5.cur&&f5Id(F5.back)!==f5Id(F5.cur)?f5Id(F5.cur):'','')}}
 const same=(a,b)=>JSON.stringify(a||{})===JSON.stringify(b||{});
 function bkSet(v,o){v=v||{};const c=bkV();
  if((v.fo||'')!==c.fo)try_(()=>{if(FO.on==='talk')foFlt(v.fo?JSON.parse(v.fo):null);else if(v.fo)FO.next={flt:JSON.parse(v.fo)}});/* 이야기 주제 거르기(live_forum.js) */
  if((v.fm||'')!==c.fm)try_(()=>{if(v.fm)Object.assign(FM,{pid:+v.fm,k:'all',cur:'',top:0});else FM.pid=0;setTimeout(()=>try_(()=>dtPaint()),0)});/* 필모 전체 보기(live_film.js) */
  if((v.dt||'')!==c.dt)try_(()=>dtFav(!!v.dt));/* 데스크탑 내 최애(live_desk.js) */
  if((v.fv||'')!==c.fv&&(v.dt||v.rt==='fav'))try_(()=>{const y=F5.nm[v.fv];if(y)f5Open(y,null,{});else if(F5.back)f5Click({dataset:{f5:'back'}})});/* 내 최애에서 옆으로 갔다가 돌아오기 */
  if(v.wp!==c.wp&&try_(()=>wpOn(),false)){WP.panel=v.wp||null;wpPaint()}
  if(v.tp!==c.tp&&try_(()=>rtTpOn(),false)){if(v.tp){setTTab(v.tp);RT.tp.panel=true}else RT.tp.panel=false;rtTpPaint();scrollTo(0,0)}
  if(v.ap!==c.ap&&try_(()=>!!ap2R(),false)){if(v.ap)ap2Open(v.ap,true);else if(c.ap)ap2Home()}
  if(v.me!==c.me&&try_(()=>/^(u|me)$/.test(PAGE.kind)&&!!m3Pg(),false)){M3.hash=location.hash;m3Go(v.me||'home')}
  if(v.rt!==c.rt){if(!v.rt)rtHide();else if(v.rt==='fav'){try_(()=>f5Show('back'))}else rtShow(v.rt,'back')}
 }
 /* ---- 시트: 열려 있으면 뒤로 가기는 시트만 닫음 ---- */
 const q=s=>document.querySelector(s);
 const SH=[['#csSh.on',()=>csClose()],['#fbSh',()=>fbClose()],['#fo .fo-comp:not([hidden])',()=>foShut()],['#fo article.cur.op',()=>foOpen(0)],['#ytSheet',()=>ytClose()],['#mos',()=>mosClose()],['#dSheet.in',()=>dSheetClose()],['#adCon',()=>adClose()],['#fireSheet.on',()=>fireClose()],['#svSh',()=>{if(!SV.busy)svClose()}],
  ['#gaSheet',()=>q('#gaSheet .ga-bg').click()],['.modal.on:not(#wkModal):not(#nickModal)',e=>e.classList.remove('on')],['#loginSheet.on',e=>e.classList.remove('on')],['.s1sh.on',e=>{e.classList.remove('on');document.body.style.overflow=''}],['.nw-sheet',e=>e.remove()],['.wsheet',e=>e.remove()]];
 const shOpen=()=>SH.some(x=>q(x[0]));
 function shClose(){for(const [s,f] of SH){const e=q(s);if(e){try_(()=>f(e));return true}}return false}
 /* ---- 기록 ---- */
 const snap=()=>({h:hOf(location.href),v:bkV(),st:try_(()=>UI2.st.slice(),[]),w:try_(()=>wpOn()&&WP.k?{k:WP.k,nav:WP.nav,st:WP.st.slice()}:null,null),y:Math.round(scrollY)});
 function keep(){const o=R[CUR]||{},n=snap();if(o.sh)n.sh=1;if(o.h===n.h&&o.v){n.v=o.v;n.st=o.st||n.st;n.w=o.w||n.w}/* 누르는 순간 이미 칸이 걷히거나 온 곳이 쌓였을 수 있어, 바로 전에 적어 둔 것을 씀 */R[CUR]=n;save()}
 function stamp(url){try{oRep({...(history.state||{}),bk:CUR},'',url||location.href)}catch(e){}}
 function pushed(sh){CUR++;R.length=CUR;R[CUR]={...snap(),y:0};if(sh)R[CUR].sh=1;navAt=now();stamp();save()}
 /* 쓰던 칸이 시트 칸이면(시트 안 링크로 옮김) 그 칸을 바꿔 씀. 바로 앞 칸으로 돌아가는 화면 속 뒤로도 바꿔 씀 */
 const reuse=to=>{const o=R[CUR],p=R[CUR-1];return !!(o&&o.sh)||!!(p&&p.h===to&&(try_(()=>UI2.busy,false)))};
 BK.nav=function(h){const to=hOf(h||'#');const lock=document.body.classList.contains('op-lock')||!!q('#gate'),rep=lock||now()-act>4000||reuse(to);if(!(R[CUR]&&R[CUR].sh))keep();
  if(rep){location.replace(h);R[CUR]={...(R[CUR]||{}),h:to,sh:0};stamp();navAt=now();save()}
  else{location.assign(h);pushed()}};
 BK.home=function(){/* 주소에서 #을 떼는 이동 */const u=location.pathname+location.search;if(!(R[CUR]&&R[CUR].sh))keep();
  if(now()-act>4000||reuse('')||document.body.classList.contains('op-lock')){oRep({bk:CUR},'',u);R[CUR]={...(R[CUR]||{}),h:'',sh:0};navAt=now();save()}else{oPush({bk:CUR+1},'',u);pushed()}};
 /* 다른 파일이 주소만 바꾸는 자리: 칸 번호를 지키고, 작품과 판을 새로 여는 것만 한 칸 쌓음 */
 history.replaceState=function(s,t,u){const from=hOf(location.href),to=u==null?from:hOf(u),st={...(history.state||{}),...(s||{}),bk:CUR};
  const p=R[CUR-1],open=to!==from&&now()-act<4000&&now()-popAt>1200&&!(p&&p.h===to)&&(/^w\//.test(to)||/^w\//.test(from)===false&&try_(()=>TOPICS.some(x=>x.id===to),false))&&!q('#gate')&&!document.body.classList.contains('op-lock');
  if(open&&!(R[CUR]&&R[CUR].sh)){keep();oPush({bk:CUR+1},t,u);pushed();return}
  oRep(st,t,u);if(to!==from){R[CUR]={...(R[CUR]||{}),h:to,sh:0};navAt=now();save()}};
 for(const ev of ['pointerdown','click','keydown'])addEventListener(ev,e=>{if(e.isTrusted!==false)act=now()},true);
 /* 누른 뒤 칸이나 시트가 바뀌면 한 칸 쌓음. 옮긴 직후 저절로 바뀌는 것은 지금 칸에 적기만 함 */
 setInterval(()=>{if(document.hidden||want)return;adopt();const o=R[CUR];if(!o){keep();stamp();return}if(o.h!==hOf(location.href)){R[CUR]=snap();save();return}
  if(now()-popAt<900)return;const sh=shOpen(),v=bkV(),lock=document.body.classList.contains('op-lock')||q('#gate');if(lock)return;
  if(o.sh){if(!sh&&!same(v,o.v)){R[CUR]={...snap(),h:o.h};save()}return}/* 시트를 ✕로 닫으면 남은 칸은 뒤로 갈 때 건너뜀 */
  if(sh){if(now()-act<1500){keep();oPush({bk:CUR+1},'',location.href);pushed(1)}return}
  if(!same(v,o.v)){if(now()-navAt<900||now()-act>1500){R[CUR]={...snap(),y:o.y};save();return}
   const p=R[CUR-1];if(p&&p.h===o.h&&same(p.v,v)){R[CUR]={...snap(),h:o.h};save();return}/* 화면 속 뒤로 */
   oPush({bk:CUR+1},'',location.href);pushed();return}
  if(now()-navAt>300){const n=snap();if(o.y!==n.y||!same(o.st,n.st)||!same(o.w,n.w)){o.y=n.y;o.st=n.st;o.w=n.w;save()}}},150);
 /* ---- 뒤로, 앞으로 ---- */
 let gen=0;
 function back2(y,g){const t0=now();let stop=false;const off=()=>{stop=true};addEventListener('wheel',off,{once:true,passive:true});addEventListener('touchstart',off,{once:true,passive:true});
  (function w(){if(stop||g!==gen||now()-t0>4000)return;if(document.documentElement.scrollHeight-innerHeight>=y-4&&Math.abs(scrollY-y)>4)scrollTo(0,y);if(now()-t0<900||Math.abs(scrollY-y)>4)setTimeout(w,120)})()}
 addEventListener('popstate',e=>{const i=e.state&&e.state.bk;if(typeof i!=='number'||i===CUR)return;/* 링크 이동이 만든 popstate */
  const d=i<CUR?-1:1,o=R[i]||{h:hOf(location.href),v:{}},from=R[CUR]||{},sameUrl=(from.h||'')===hOf(location.href);if(!from.sh&&!want){from.y=from.y||0}
  CUR=i;dir=d;popAt=now();const g=++gen;
  if(/(^|&)access_token=/.test(location.hash.slice(1))){e.stopImmediatePropagation();history.go(d);return}
  if(sameUrl){if(d<0&&shClose())return;const v=o.v||{};if(same(v,bkV())){history.go(d);return}/* 달라진 것이 없는 칸은 건너뜀 */bkSet(v,o);try_(()=>{UI2.st=(o.st||[]).slice();ui2Save();ui2Paint()});if(o.y)back2(o.y,g);return}
  while(shOpen()&&shClose());
  try_(()=>{UI2.st=(o.st||[]).slice();ui2Save()});
  if(o.w&&/^w\//.test(hOf(location.href)))try_(()=>{WP.pend={k:o.w.k,nav:o.w.nav,st:o.w.st.slice()};WP.back=false});
  want={g,v:o.v||{},y:o.y||0,h:o.h,t:now()};
  try_(()=>track('br_back',{m:{d,to:(o.h||'').split('/')[0]}}));setTimeout(restore,20)},true);
 /* 주소에 맞는 화면이 그려진 뒤 보던 칸과 스크롤을 되돌림 */
 function restore(){if(!want)return;const w=want,ready=()=>{const v=w.v;return (!v.ap||try_(()=>!!ap2R()&&hOf(location.href).includes(PAGE.name),false))&&(!v.me||try_(()=>/^(u|me)$/.test(PAGE.kind)&&!!m3Pg(),false))&&(!v.wp||try_(()=>!!WK&&WP.k===w.h.slice(2),false))&&(!v.tp||try_(()=>rtTpOn(),false))};
  (function wait(){if(w.g!==gen){if(want===w)want=null;return}if(!ready()&&now()-w.t<5000)return setTimeout(wait,80);
   try_(()=>{RT.keepAt=0});bkSet(w.v);try_(()=>{ui2Paint();renderTabbar()});if(!w.v.rt)back2(w.y,w.g);popAt=now();want=null})()}
 /* 주소창에 직접 적거나 다른 코드가 옮긴 경우: 기록 수가 늘었으면 새 칸, 아니면 지금 칸 */
 let LEN=history.length;
 function adopt(){const n=history.length;if(typeof (history.state&&history.state.bk)==='number'){LEN=n;return}if(n!==LEN||n>=50){CUR++;R.length=CUR}LEN=n;R[CUR]=snap();navAt=now();stamp();save()}
 addEventListener('hashchange',adopt,true);
 stamp();if(!R[CUR])R[CUR]=snap();BK.on=true;window.__bk=()=>({CUR,R,want});
}
