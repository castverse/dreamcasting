/* @load 20261230-1500 첫 방문 휴대폰 화면(12/30 David: "휴대폰 첫 방문 관련 제안대로 하고 모바일 시안으로 적용해줘", 시안 66번의 8도 가로 띠)
   입구, 들어오기, 작품 두 편과 배우 두 명 고르기, 첫 배역을 부르는 화면. 데스크탑(live_f64.js)의 상태와 셈(FD6, f64Data, f64Find, f64Pick, f64Start)을 그대로 쓰고 모양만 휴대폰용.
   원래 화면(#gate .gt-in)은 숨긴 채 두고 그 위에 층(.f6m)을 얹음. 누르면 원래 버튼(data-act)이 눌림. 규칙: docs/rules/2026-12-30-first-mobile.md
   되돌리기 FM6_ON=false, 한 기기만 끄기 ?f64m=0(다시 켜기 ?f64m=1) */
var FM6_ON=true;
const FM6={i:0,t:0,step:-1,s:55};
const FM6_OFF=(()=>{try{const m=/[?&]f64m=([01])/.exec(location.search);if(m){if(m[1]==='0')localStorage.setItem('dc_f64m','0');else localStorage.removeItem('dc_f64m')}return localStorage.getItem('dc_f64m')==='0'}catch(e){return false}})();
function fm6Ok(){try{return FM6_ON&&!FM6_OFF&&!f64Ok()}catch(e){return false}}
const fm6w=u=>{const p=pfPath(u);return p?pfSized(String(u).replace(/\/t\/p\/(?:w\d+|h\d+|original)\//,'/t/p/w500/'),500):u};
/* 얼굴 자리를 알면 얼굴이 칸 가운데 위에 */
const fm6im=(u,c)=>{if(!u)return '';const p=pfPath(u);if(p&&!(p in PF.f))pfAsk(p);return `<img class="nc-keep ${c||''}" src="${esc(fm6w(u))}" data-u="${esc(u)}" alt="" draggable="false" decoding="async">`};
function fm6fit(l){if(l)l.querySelectorAll('img[data-u]').forEach(g=>{const b=g.parentElement,w=b.clientWidth,h=b.clientHeight;if(!w||!h)return;const v=dtPos(g.dataset.u,w/h,.46);if(g.style.objectPosition!==v)g.style.objectPosition=v})}
/* 층: 8도 사선의 높이(--s)는 화면 폭에서 */
function fm6Layer(host,k,html){let l=host.querySelector(':scope>.f6m');if(!l){l=document.createElement('div');l.className='f6m no-xl nc-keep';host.appendChild(l)}host.classList.add('f6mh');if(host.scrollTop)host.scrollTop=0;l.dataset.k=k;l.innerHTML=html;fm6Size(l);return l}
function fm6Size(l){if(!l)return;const w=l.clientWidth||390;FM6.s=Math.min(w,480)*FD6T;l.style.setProperty('--s',FM6.s.toFixed(1)+'px');l.style.setProperty('--w',((w-6)/3).toFixed(1)+'px');l.classList.toggle('low',l.clientHeight<690);fm6fit(l)}
function fm6Off(host){if(!host)return;const l=host.querySelector(':scope>.f6m');if(l)l.remove();host.classList.remove('f6mh')}

/* ---------- 입구와 들어오기 ---------- */
const fm6cells=()=>{const v=(f6g('#gtIn')||{}).value||'',n=Math.max(8,v.length);return Array.from({length:n},(_,i)=>`<i class="${v[i]?'on':i===v.length?'cu':''}"><b>${esc(v[i]||'')}</b></i>`).join('')};
function fm6GateHTML(){const wl=!f6g('#gtWl').hidden,L=FM6.L=f6gw().slice(0,innerHeight<690?3:4),nm=s=>esc((f6g(s)||{}).textContent||'');
 return `<div class="fm6w">${L.map((g,i)=>`<button type="button" class="fm6d" data-fm6="gw" data-i="${i}" data-noprs aria-label="${esc(g[1])} ${esc(g[2])}"><span class="im">${fm6im('https://image.tmdb.org/t/p/w500/'+g[3]+'.jpg')}</span><span class="tx"><small>《${esc(g[1])}》</small><b>${esc(g[2])},<br>나라면 누구?</b></span></button>`).join('')}</div>
 <button type="button" class="fm6lg" data-act="gt-qnew" aria-label="캐스트버스 로고">CASTVERSE</button>
 <div class="fm6o"><h1>캐스팅은<br>팬이 한다</h1>${wl?'':gateSayHTML()}${wl?`<form data-fm6s="wait"><p class="k">자리가 나면 메일로 불러 드릴게요</p><label class="in"><input id="fm6E" type="email" maxlength="200" autocomplete="email" placeholder="이메일 주소" aria-label="이메일 주소" value="${esc(f6g('#gtWlE').value)}"></label><label class="ck"><input type="checkbox" id="fm6A"${f6g('#gtWlA').checked?' checked':''}><span>${esc((f6g('.gt-wlc span')||{}).textContent||'')}</span></label><p class="gm" id="fm6M" role="status"></p><button class="fm6b" type="submit"><i>${nm('#gtWl button')}</i></button></form>`
 :`<form data-fm6s="code"><label class="cd"><span class="k">초대 코드</span><span class="ce" id="fm6C">${fm6cells()}</span><input id="fm6I" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-label="초대 코드 8자리" value="${esc(f6g('#gtIn').value)}"></label><p class="gm" id="fm6M" role="status"></p><button class="fm6b" type="submit"><i>초대 코드로 계속 &gt;</i></button></form>`}
 <div class="lk"><button type="button" class="ul" data-act="gt-wl">${nm('#gtWlT')}</button><button type="button" class="ul" data-act="gt-have">계정이 있으면 로그인</button></div></div>`}
function fm6LoginHTML(){const gu=!f6g('#gtGuest').hidden,has=!f6g('#gtHas').hidden,ch=f6g('#gtChip'),kk=!f6g('[data-act="kakao"]').hidden,by=ch.hidden?'':ch.textContent.trim();
 const row=(act,nm,ic)=>`<button type="button" class="fm6r" data-act="${act}" data-nokko="1">${FD6_IC[ic]}<b>${nm}로 이어 가기</b></button>`;
 return `<div class="fm6lgn"><${gu?'button type="button" data-act="gt-guest" data-noprs':'div'} class="fm6g">${by?`<small>${esc(by)}</small>`:''}<strong>${gu?'게스트로<br>둘러보기':'다시<br>오셨네요'}</strong>${gu?'<span class="fm6b"><i>바로 시작 &gt;</i></span>':`<small>${has?'이 초대 코드로 만든 계정이 있어요. 처음과 같은 방법으로 로그인해 주세요':'기록을 남긴 계정으로 이어 가요'}</small>`}</${gu?'button':'div'}>${row('google','구글','g')}${kk?row('kakao','카카오','k'):''}<div class="lk"><button type="button" class="ul" data-act="gt-back">${gu?'코드 다시 넣기':'초대 코드로 돌아가기'}</button><button type="button" class="ul" data-act="sv-restore">게스트 계정 로그인</button></div></div><span class="fm6lg">CASTVERSE</span>`}
function fm6Gate(){const g=document.getElementById('gate');if(!g||g.classList.contains('back')||!g.querySelector('#gtSt1'))return;if(!fm6Ok()){fm6Off(g);return}
 const two=g.querySelector('#gtSt1').hidden,h=s=>g.querySelector(s).hidden?1:0,k=two?['l',h('#gtGuest'),h('#gtHas'),h('#gtChip'),h('[data-act="kakao"]')].join(''):'g'+h('#gtWl')+g.querySelector('#gtWlT').textContent,l0=g.querySelector(':scope>.f6m');
 if(!l0||l0.dataset.k!==k){const l=fm6Layer(g,k,two?fm6LoginHTML():fm6GateHTML());if(!two)fm6Wall(l)}
 const m=document.getElementById('fm6M'),wl=!h('#gtWl'),s=g.querySelector(wl?'#gtWlM':'#gtMsg');if(m&&s&&m.textContent!==s.textContent){m.textContent=s.textContent;m.classList.toggle('ok',s.classList.contains('ok'))}
 if(m&&wl)m.closest('form').classList.toggle('dn',g.querySelector('#gtWl button').disabled)}
/* 띠 하나가 펼쳐지고 나머지는 얇게 */
function fm6Wall(l){const w=l&&l.querySelector('.fm6w');if(!w)return;const o=l.querySelector('.fm6o'),n=w.children.length,H=l.clientHeight-o.offsetHeight+FM6.s,th=Math.min(46,Math.max(26,(H-150)/(n+1))),big=H-th*(n-1);let y=-FM6.s;w.style.height=H+'px';w.classList.toggle('sm',big<135);
 [...w.children].forEach((b,i)=>{const on=i===FM6.i%n,v=(on?big:th)+(i?0:FM6.s);b.classList.toggle('on',on);b.style.top=y+'px';b.style.height=v+FM6.s-3+'px';b.style.zIndex=1;y+=v});fm6fit(l)}
setInterval(()=>{if(document.hidden)return;const l=document.querySelector('.f6mh>.f6m');if(!l)return;fm6fit(l);if(l.querySelector('.fm6w')&&Date.now()-FM6.t>2800&&!f64Calm()&&!(document.activeElement&&l.contains(document.activeElement)&&/INPUT/.test(document.activeElement.tagName))){FM6.t=Date.now();FM6.i++;fm6Wall(l)}},400);
{const hook=()=>{const g=document.getElementById('gate'),i=g&&g.querySelector('.gt-in');if(!i||g._m6||g.classList.contains('back'))return;g._m6=1;FM6.t=Date.now();new MutationObserver(()=>fm6Gate()).observe(i,{subtree:true,childList:true,attributes:true,characterData:true});fm6Gate()};
 const go=gateOpen;gateOpen=function(){const r=go.apply(this,arguments);hook();return r};hook()}
{let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{const l=document.querySelector('.f6mh>.f6m');if(document.getElementById('gate'))fm6Gate();if(!l||!l.isConnected)return;if(!fm6Ok()){fm6Off(l.parentElement);return}fm6Size(l);fm6Wall(l)},120)})}
document.addEventListener('input',e=>{const t=e.target,g=document.getElementById('gate');if(!t.closest||!t.closest('.f6m'))return;
 if(t.id==='fm6I'&&g){g.querySelector('#gtIn').value=t.value.toUpperCase();document.getElementById('fm6C').innerHTML=fm6cells();if(g.querySelector('#gtMsg').textContent)gateMsg('')}
 else if(t.id==='fm6E'&&g)g.querySelector('#gtWlE').value=t.value;else if(t.id==='fm6A'&&g)g.querySelector('#gtWlA').checked=t.checked;else if(t.id==='fm6Q')f64Find(t.value)});
document.addEventListener('submit',e=>{const k=e.target.dataset&&e.target.dataset.fm6s;if(!k)return;e.preventDefault();
 if(k==='wait')gateWait();else if(k==='code'){const i=document.getElementById('fm6I');if(!i.value.trim())i.focus();else gateTry()}else if(k==='q')document.activeElement.blur()});

/* ---------- 작품 두 편, 배우 두 명 ---------- */
function fm6Taste(){f64Data();const o=fstEl();o.setAttribute('aria-label','재밌게 본 작품과 좋아하는 배우 고르기');let l=o.querySelector(':scope>.f6m');
 if(!l||l.dataset.k!=='taste'){o.innerHTML='';FM6.step=-1;l=fm6Layer(o,'taste',`<div class="fm6hd"><span class="fm6lg">CASTVERSE</span><h1 id="fm6H" tabindex="-1"></h1><form data-fm6s="q" class="in dk"><input id="fm6Q" type="search" autocomplete="off" maxlength="30" enterkeyhint="search" aria-label="작품이나 배우 이름으로 찾기"></form></div><div class="fm6gr" id="fm6G"></div><p class="fm6n" id="fm6N" role="status"></p><div class="fm6o fm6s"><div class="fm6se" id="fm6S"></div><div class="fm6go"><button type="button" class="fm6b" data-fm6="start"><i>캐스팅 시작 &gt;</i></button></div></div>`)}
 const k=f6step(),T=FD6.tp,full=T[0].length>1&&T[1].length>1,q=document.getElementById('fm6Q');
 if(FM6.step!==k){FM6.step=k;document.getElementById('fm6H').innerHTML=k?'좋아하는 배우 두 명':'재밌게 본 작품 두 편';q.placeholder=`다른 ${k?'배우':'작품'} 찾기`;const g=document.getElementById('fm6G');g.scrollTop=0;g._s=''}
 if(q.value!==FD6.q&&document.activeElement!==q||!FD6.q)q.value=FD6.q;
 const st=(x,a,i)=>x?`<button type="button" class="${a?'ac':''}" data-fm6="un" data-k="${a}" data-i="${i}" aria-label="${esc(f6nm(x))} 빼기">${a?fm6im(f6src(x)):`<img class="nc-keep" src="${esc(fm6w(f6src(x)))}" alt="">`}</button>`:`<span class="${a?'ac':''}"></span>`;
 const h=`<div>${[0,1].map(i=>st(T[0][i],0,i)).join('')}<small>작품</small></div><div>${[0,1].map(i=>st(T[1][i],1,i)).join('')}<small>배우</small></div><div class="lk">${k?'<button type="button" class="ul" data-fm6="tw">작품 다시</button>':''}${full?'':`<button type="button" class="ul" data-fm6="${k?'start':'ta'}">건너뛰기</button>`}</div>`,s=document.getElementById('fm6S');if(s._h!==h){s._h=h;s.innerHTML=h}
 l.classList.toggle('full',full);l.querySelector('.fm6go button').tabIndex=full?0:-1;fm6Grid();return true}
function fm6Grid(){const g=document.getElementById('fm6G');if(!g)return;const k=f6step(),D=FD6.data,hit=FD6.q&&FD6.hit||[],base=D?D[k?'a':'w']:[],same=(a,b)=>!a.a===!b.a&&f6id(a)===f6id(b),L=D?[...hit,...base.filter(z=>!hit.some(y=>same(y,z)))]:Array(9).fill(null),nt=document.getElementById('fm6N');
 const s=FD6.q&&FD6.hit&&!hit.length?'아직 없는 이름이에요':FD6.q&&!FD6.hit?'찾는 중이에요':'';if(nt.textContent!==s)nt.textContent=s;
 FM6.gL=L;const on=L.map(z=>z&&f6on(z)),sig=k+L.map(z=>z?(z.a?'a':'w')+f6id(z)+(FD6.q&&!hit.includes(z)?'d':''):'-').join();
 if(g._s!==sig){if(FD6.q&&hit.length)g.scrollTop=0;g._s=sig;g.classList.toggle('ac',!!k&&!hit.some(z=>!z.a));g.innerHTML=L.map((z,i)=>z?`<button type="button" class="${z.a?'a':'w'}${FD6.q&&!hit.includes(z)?' dm':''}" data-fm6="tk" data-i="${i}" data-noprs>${z.a?fm6im(f6src(z)):f6src(z)?`<img class="nc-keep" src="${esc(fm6w(f6src(z)))}" alt="" draggable="false">`:''}<b>${z.a?f6two(z.name):esc(z.title)}</b></button>`:'<span class="w wt"></span>').join('')}
 [...g.children].forEach((b,i)=>{if(!L[i])return;b.classList.toggle('on',on[i]);b.setAttribute('aria-pressed',!!on[i]);b.setAttribute('aria-label',f6nm(L[i]))});fm6fit(g)}
function fm6Load(){const o=document.getElementById('fstov');if(o)fm6Layer(o,'load','<div class="fm6ld"><h1>첫 배역을<br>부르고 있어요</h1><span class="ld" aria-hidden="true"><i></i></span></div><span class="fm6lg">CASTVERSE</span>')}
{const fg=f6grid;f6grid=function(){if(document.getElementById('fm6G'))fm6Grid();return fg.apply(this,arguments)};
 const ft=f64Taste;f64Taste=function(){if(fm6Ok())return fm6Taste();fm6Off(document.getElementById('fstov'));return ft.apply(this,arguments)};
 const fl=f64Load;f64Load=function(){return fm6Ok()?fm6Load():fl.apply(this,arguments)};
 const fp=fstPaint;fstPaint=function(){if(fm6Ok()){const o=fstEl(),l=o.querySelector(':scope>.f6m');if(!l||l.dataset.k!=='taste'){FD6.step=0;FD6.q='';FD6.hit=null}fm6Taste();return}return fp.apply(this,arguments)};
 const fr=fstRec;fstRec=function(k){return fm6Ok()?Promise.resolve(FST.rec[k]||[]):fr.apply(this,arguments)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.f6m [data-fm6]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.fm6;
 if(a==='gw'){FM6.i=+b.dataset.i;FM6.t=Date.now()+4000;fm6Wall(b.closest('.f6m'));return}if(FST.busy)return;
 if(a==='tk'){const x=FM6.gL&&FM6.gL[+b.dataset.i];if(!x)return;f64Pick(x);const q=document.getElementById('fm6Q');if(q)q.blur();if(!FD6.step&&FD6.tp[0].length>1&&FD6.tp[1].length<2)f6nx=setTimeout(()=>{if(document.getElementById('fm6G')&&!FD6.step&&!FST.busy){FD6.step=1;fm6Taste()}},650)}
 else if(a==='un'){clearTimeout(f6nx);FD6.tp[+b.dataset.k].splice(+b.dataset.i,1);fm6Taste()}
 else if(a==='tw'||a==='ta'){clearTimeout(f6nx);FD6.step=a==='ta'?1:0;FD6.q='';FD6.hit=null;fm6Taste()}
 else if(a==='start')f64Start()});
