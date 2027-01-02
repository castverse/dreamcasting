/* @load 20261223-0900 나 탭 설정 창 하나(12/23 David, 시안 41번) */
/* 톱니를 누르면 나오는 시트 하나로 모든 설정을 끝냄. 예전 두 번째 설정 화면(나 탭 set 칸)은 열지 않음.
   줄은 모두 st1Rows 한 곳에서 만듦. 다른 파일에서 이 시트에 버튼을 끼워 넣지 말 것(예전엔 일곱 파일이 따로 끼워 넣어 친구 초대와 저장이 두 번씩 나왔음) */
const ST1={v:'',inv:null,fb:null,uid:null,busy:false};
const ST1_I={bell:'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',gift:'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7.5 3.5 10 3.5S12 7 12 7s-.5-3.5 2-3.5S15 7 12 7',bug:'M12 8v5M12 16.5v.01M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z',key:'M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12l8-8M16 7l3 3',eye:'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',find:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5',wipe:'M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.5 11v5M13.5 11v5',ai:'M5 7h14v11H5zM12 3v4M9 12h.01M15 12h.01'};
const st1Ic=k=>`<i aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ST1_I[k]}"/></svg></i>`;
const st1Row=(k,t,act,s,v)=>`<button class="st1-r" ${act}>${st1Ic(k)}<span><b>${t}</b>${s?`<small>${s}</small>`:''}</span><em>${v||''} ›</em></button>`;
const st1Sw=(k,t,s,id,act,on)=>`<div class="st1-r" id="${id}">${st1Ic(k)}<span><b>${t}</b><small>${s}</small></span><button type="button" role="switch" class="st1-sw${on?' on':''}" data-act="${act}" aria-checked="${on}" aria-label="${t}"></button></div>`;
const st1Anon=()=>!!(USER&&USER.is_anonymous);
const st1Back='<button class="st1-bk" data-act="st1" data-k="main">‹ 설정으로</button>';
function st1Prof(){return (typeof AVD!=='undefined'&&AVD&&AVD.me&&AVD.profile&&PROF&&AVD.profile.nickname===PROF.nickname)?AVD.profile:(PROF||{})}
function st1Av(){return `<u aria-hidden="true">${avHTML(st1Prof().avatar)||'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0"/></svg>'}</u>`}
function st1Main(){const an=st1Anon(),a=an?GA.acct:null,left=((ST1.inv&&ST1.inv.codes)||[]).filter(c=>!c.used).length,em=cvRealMail(USER&&USER.email);
 const save=an&&a&&!a.saved?`<section class="st1-c st1-save"><b>기록이 이 기기에만 있어요</b><small>계정을 연동하면 다른 기기에서도 이어져요</small><button class="ds-btn wide" data-act="st1" data-k="save">계정 연동하기</button></section>`:'';
 const me=`<section class="st1-c"><button class="st1-r st1-p" data-act="st1" data-k="prof">${st1Av()}<span><b>${esc((PROF||{}).nickname||'')}</b><small>닉네임, 아바타, 한 줄 소개 고치기</small></span><em>›</em></button></section>`;
 const vis=VIS_ON&&PROF&&typeof PROF.private==='boolean'&&visLinked()?st1Sw('eye','내 프로필 공개',PROF.private?'지금은 순위에 이름 대신 비공개 회원으로 나와요':'고른 배역과 적중 기록을 다른 사람이 볼 수 있어요','visCard','vis-sw',!PROF.private):'';
 const fb=ST1.fb&&ST1.fb.can?st1Sw('find','닉네임 검색 허용','켜면 검색에서 내 프로필을 찾을 수 있어요','st1Fb','st1-fb',!!ST1.fb.on):'';
 const rows=(a&&a.saved?st1Row('key',a.code?'게스트 코드':'계정 잇기','data-act="st1" data-k="code"','기록이 저장돼 있어요'):'')
  +(ST1.inv&&ST1.inv.eligible!==false&&(ST1.inv.codes||[]).length?st1Row('gift','친구 초대','data-act="st1" data-k="inv"','',left?`${left}장 남음`:'다 썼어요'):ST1.inv&&ST1.inv.eligible===false&&ST1.inv.can>0?st1Row('gift','친구 초대','data-act="st1" data-k="save"',`구글이나 카카오 계정으로 이으면 초대 링크 ${+ST1.inv.can}장을 받아요`):'')
  +(!AIMENU_ON&&m3HasAi()?st1Row('ai','연결된 AI 관리','data-act="st1" data-k="ai"'):'')
  +st1Row('bell','지난 알림','data-act="ntlist"')+st1Row('bug','오류 신고','data-act="bugOpen"')+st1Row('wipe','개인 데이터 지우기','data-act="dwopen"','계정은 두고 내 기록만 지워요');
 return save+me+(vis||fb?`<section class="st1-c">${vis}${fb}</section>`:'')+`<section class="st1-c">${rows}</section>
 <p class="st1-f"><button data-act="rulesOpen">커뮤니티 규칙</button><a href="terms.html" target="_blank" rel="noopener">이용약관</a><a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></p>
 ${em?`<p class="st1-m">${esc(em)}로 로그인 중이에요</p>`:''}<p class="st1-f"><button data-act="logout">로그아웃</button><button data-act="acdel">계정 삭제</button></p>`}
const st1On=()=>document.querySelector('#dSheet.in .st1');
/* 늦게 온 값(저장 여부, 초대 장수, 검색 허용)을 받으면 열린 창만 다시 그림 */
function st1Paint(){const b=st1On();if(!b||ST1.v!=='main')return;const h=st1Main();if(b._h!==h){b.innerHTML=h;b._h=h}}
function st1Load(){const u=USER&&USER.id;if(ST1.uid!==u){ST1.uid=u;ST1.inv=null;ST1.fb=null}const ok=()=>USER&&USER.id===u;
 if(st1Anon())gaAcct(true).then(()=>ok()&&st1Paint());else st1Fb();
 rpc('my_invites',{}).then(d=>{if(ok()){ST1.inv=d;st1Paint()}}).catch(()=>{});
 if(!AIMENU_ON)m2Load().then(()=>ok()&&st1Paint()).catch(()=>{})}
function st1Fb(){const u=USER&&USER.id;rpc('findable_get').then(d=>{if(USER&&USER.id===u){ST1.fb=d;st1Paint()}}).catch(()=>{})}
function st1Show(v,t,h){ST1.v=v;dSheet(t,`<div class="st1">${h}</div>`)}
/* 게스트의 설정(12/29 David): 연동, 로그인, 오류 신고, 규칙과 약관. 로그아웃할 계정이 없으므로 로그아웃은 없음 */
const st1Guest=()=>`<section class="st1-c st1-save"><b>기록이 이 기기에만 있어요</b><small>구글, 카카오, 게스트 코드 가운데 하나로 연동하면 다른 기기에서도 이어져요</small><button class="ds-btn wide" data-act="st1" data-k="save">계정 연동하기</button></section>
 <section class="st1-c">${st1Row('key','로그인','data-act="st1" data-k="login"','이미 계정이 있을 때')}${st1Row('bug','오류 신고','data-act="bugOpen"')}${st1Row('wipe','개인 데이터 지우기','data-act="dwopen"','이 기기에 남은 내 기록을 지워요')}</section>
 <p class="st1-f"><button data-act="rulesOpen">커뮤니티 규칙</button><a href="terms.html" target="_blank" rel="noopener">이용약관</a><a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></p>`;
function st1Open(){if(!USER||!PROF){st1Show('guest','설정',st1Guest());track('set_open',{m:{g:1}});return}st1Show('main','설정',st1Main());st1Load();track('set_open',{})}
function st1ProfSheet(){const p=st1Prof();st1Show('prof','프로필',`${st1Back}<section class="st1-c"><button class="st1-r st1-p" data-act="avPick">${st1Av()}<span><b>아바타</b><small>캐릭터를 고르거나 내 사진 올리기</small></span><em>›</em></button>
 <button class="st1-r" data-act="nickOpen"><span><b>닉네임</b><small>${esc((PROF||{}).nickname||'')}</small></span><em>›</em></button></section>
 <section class="st1-c st1-bio"><label for="st1Bio"><b>한 줄 소개</b></label><input type="text" id="st1Bio" maxlength="100" value="${esc(p.bio||'')}" placeholder="예: 원작 싱크로율에 진심인 사람"><button class="ds-btn wide" data-act="st1-bio">소개 저장</button></section>`)}
function st1InvSheet(){const d=ST1.inv||{},L=d.codes||[];st1Show('inv','친구 초대',`${st1Back}<p class="st1-t">링크 하나로 친구 한 명이 들어올 수 있어요. 한 번 쓰인 링크는 다시 쓸 수 없어요.</p>
 <section class="st1-c">${L.map((c,i)=>`<div class="st1-r"><span><b>초대 링크 ${i+1}</b></span>${c.used?'<em>사용됨</em>':`<button class="ds-chip" data-act="st1-inv" data-c="${esc(c.code)}">보내기</button>`}</div>`).join('')}</section>
 ${(d.friends||[]).length?`<p class="st1-t">내가 초대한 친구 ${d.friends.length}명: ${d.friends.map(f=>esc(f.nick)).join(', ')}</p>`:''}`)}
function st1CodeSheet(){st1Show('code','게스트 코드',`${st1Back}<p class="st1-t">다른 기기의 나 탭에서 "로그인"을 누르고 이 코드를 넣으면 같은 기록이 열려요. 잃어버렸으면 새로 받으세요. 새 코드를 받으면 예전 코드는 쓸 수 없어요.</p>
 <button class="ds-btn wide" data-act="sv-newcode">새 게스트 코드 받기</button><button class="ds-btn sec wide" data-act="st1" data-k="save">구글이나 카카오 계정으로 이어 두기</button>`)}
const st1Off=f=>{dSheetClose();setTimeout(f,280)};
async function st1BioSave(b){if(ST1.busy)return;ST1.busy=true;b.disabled=true;const v=(document.getElementById('st1Bio')||{}).value||'',p=st1Prof();
 try{await rpc('set_tastes',{t:p.tastes||{},b:v});const n=v.trim()||null;if(PROF)PROF.bio=n;p.bio=n;try{avMount(AVD)}catch(x){}toast(n?'소개를 저장했어요':'소개를 비웠어요');st1Open()}catch(e){toast(errMsg(e))}
 ST1.busy=false;b.disabled=false}
/* 내 캐스팅 칸의 취향 칸 펼치기(알림 "내 페이지에서 취향 고치기"). 예전엔 "전체 보기" 뒤에 숨어 입력칸이 보이지 않았음 */
function st1Taste(n){const pg=m3Pg();if(!pg||!pg.querySelector('.dpg[data-pg="taste"]')){if((n||0)<25)setTimeout(()=>st1Taste((n||0)+1),160);return}
 m3Go('cast');m3Tick();pg.classList.add('m3-all');showUpg('taste');setTimeout(()=>{const x=pg.querySelector('.dpg[data-pg="taste"]');x&&x.scrollIntoView({behavior:'smooth',block:'start'})},120)}
/* 예전 설정 칸으로 가던 길(전체 검색의 "설정")도 이 창으로 */
{const f=m3Go;m3Go=function(k){if(k!=='set')return f.apply(this,arguments);if(M3.k!=='home')f('home');st1Open()}}
addEventListener('cv-vis',()=>{if(USER&&!st1Anon())st1Fb();st1Paint()});
addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(a==='megear'){stop();st1Open();return}
 if(a==='tasteGo'){stop();if(t.classList.contains('c2bio')){st1ProfSheet();return}const d=t.closest('details');if(d)d.open=false;const h=t.getAttribute('href');if(h&&location.hash!==h)hashGo(h.slice(1));setTimeout(st1Taste,200);return}
 if(!t.closest('#dSheet .st1'))return;
 if(a==='st1'){stop();const k=t.dataset.k;track('set_go',{m:{k}});
  if(k==='main')st1Open();else if(k==='prof')st1ProfSheet();else if(k==='inv')st1InvSheet();
  else if(k==='code'){if(GA.acct&&GA.acct.code)st1CodeSheet();else st1Off(()=>gaAccount('set'))}
  else if(k==='save')st1Off(()=>gaAccount('set'));else if(k==="login")st1Off(()=>gaAccount("login"));else if(k==='ai'){dSheetClose();m3Go('ai')}return}
 if(a==='st1-bio'){stop();st1BioSave(t);return}
 if(a==='st1-fb'){stop();if(ST1.busy||!ST1.fb)return;ST1.busy=true;try{ST1.fb.on=!!(await rpc('findable_set',{p_on:!ST1.fb.on}));toast(ST1.fb.on?'이제 닉네임으로 나를 찾을 수 있어요':'이제 검색에 나오지 않아요');track('findable',{m:{on:ST1.fb.on?1:0}})}catch(x){toast(errMsg(x))}ST1.busy=false;st1Paint();return}
 if(a==='st1-inv'){stop();const u=location.origin+location.pathname+'?invite='+t.dataset.c,tx='캐스트버스 초대장이에요. 링크를 누르면 바로 시작돼요';try{if(navigator.share)await navigator.share({title:'캐스트버스 초대',text:tx,url:u});else{await navigator.clipboard.writeText(tx+' '+u);toast('초대 링크를 복사했어요')}track('invite_share',{})}catch(x){}return}
 if(a==='sv-newcode')dSheetClose()},true);
