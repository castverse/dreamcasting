/* @load 20261223-1100 캐스팅 디렉터 자격시험(12/23 David: 대표 캠페인으로 결정, 결과 카드는 A안 공문서와 상장)
   초대 코드 없이 누구나 #exam에서 열 문제를 풀고 합격증이나 불합격 통지서를 받아 공유함. 입구(#gate)는 이 화면 뒤에 그대로 있고, 닫으면 입구가 보임
   12/23 David 결정으로 공개(EXM_OPEN=true, castverse.app/#exam). 닫을 때는 false로(그때는 ?exam=1로 연 탭에서만 보이고 기록에 pv 1). 규칙은 docs/rules/2026-12-23-exam.md */
const EXM_OPEN=true,EXM_K='dc_exm',EXM_PASS=80;
/* 문제, 보기 넷, 정답 자리, 해설, 틀린 보기마다 통지서에 적을 말 */
const EXM_Q=[["다음 중 저승사자가 카페에서 주문할 음료로 가장 적절한 것은?",["따뜻한 대추차","아이스 아메리카노, 샷 추가","딸기 라테, 휘핑크림 많이","주문하지 않고 창가에 앉아 있는다"],3,"저승사자는 산 사람 눈에 보이지 않습니다. 주문을 받아 줄 직원이 없습니다.",["저승사자의 건강을 챙겨 주신","저승사자를 야근시키신","저승사자에게 휘핑크림을 얹어 주신",""]],["춘향의 지원서에서 변 사또가 가장 먼저 지우려 할 항목은?",["특기: 그네","상태: 기다리는 사람 있음","가족: 어머니 월매","거주지: 남원"],1,"춘향의 답은 처음부터 지원서에 적혀 있었습니다. 변 사또만 읽지 않았습니다.",["춘향의 그네를 압수하신","","월매를 지우려다 혼날 뻔하신","춘향을 남원에서 이사시키신"]],["잠복 중인 형사가 반드시 먹다가 남기게 되는 음식은?",["방금 물을 부은 컵라면","다 식은 김밥","반장님이 사 온 도넛","어제 산 샌드위치"],0,"용의자는 언제나 물을 붓고 3분 안에 나타납니다.",["","식은 김밥을 끝까지 지켜보신","반장님의 도넛을 거절하신","형사에게 어제 산 샌드위치를 권하신"]],["홍길동과 근로계약을 맺을 때 가장 문제가 될 조항은?",["의상비 지급","부친 호칭에 관한 특약","근무지: 팔도 여덟 곳, 동시 출근","지붕 위 이동 시 안전모 착용"],2,"홍길동은 여덟 명이 되어 팔도에 동시에 나타났습니다. 사대 보험이 몇 명분인지 아직 답이 없습니다.",["홍길동의 의상비부터 깎으신","남의 집 호칭 문제에 끼어드신","","홍길동에게 안전모를 씌우신"]],["재벌 3세가 \"이런 대접은 네가 처음이야\"라고 말하기에 가장 적절한 때는?",["생일 케이크를 받았을 때","비서가 넥타이를 골라 주었을 때","주인공이 택시비를 반씩 내자고 했을 때","주주총회에서 박수를 받았을 때"],2,"반값은 재벌 3세가 태어나서 처음 들어 보는 가격입니다.",["재벌 3세의 생일을 처음 챙겨 주신","재벌 3세의 넥타이에 설레신","","주주총회에서 로맨스를 찾으신"]],["흡혈귀 배역의 오디션 시간으로 가장 적절한 것은?",["오전 9시, 옥상","자정, 초대장을 받은 뒤","정오, 통유리 회의실","오후 3시, 마늘빵 맛집"],1,"흡혈귀는 초대받지 않은 집에 들어가지 못합니다. 캐스트버스도 지금은 그렇습니다.",["흡혈귀를 아침 9시에 옥상으로 부르신","","흡혈귀에게 채광 좋은 방을 내주신","흡혈귀를 마늘빵 맛집에 데려가신"]],["박을 타기 전, 놀부가 가장 먼저 확인할 것은?",["흥부네 박의 크기","톱날의 상태","제비의 안부","박 껍질의 분리수거 요일"],0,"놀부가 원한 것은 큰 박이 아니라 동생네보다 큰 박입니다.",["","놀부의 안전을 먼저 걱정하신","놀부가 제비의 안부를 물을 거라 믿으신","놀부에게 분리수거를 기대하신"]],["기억을 잃은 주인공이 끝까지 잊지 않는 것은?",["현관 비밀번호","인증서 암호","냉장고에 넣어 둔 반찬","첫사랑이 흥얼거리던 노래"],3,"비밀번호는 기억이 멀쩡한 사람도 잊습니다. 노래는 다릅니다.",["주인공을 무사히 귀가시키신","주인공의 인증서를 먼저 챙기신","주인공보다 반찬을 걱정하신",""]],["두 번째 남자 주인공이 우산을 들고 도착하는 시각은?",["비가 오기 10분 전","비가 가장 세게 올 때","비가 그친 다음 날","첫 번째 남자 주인공이 우산을 씌운 직후"],3,"3초 늦었습니다. 그래도 시청자는 이분을 더 오래 기억합니다.",["두 번째 남자 주인공에게 일기예보를 알려 주신","두 번째 남자 주인공을 이기게 해 주신","두 번째 남자 주인공을 하루나 늦게 보내신",""]],["캐스팅 디렉터가 하지 않는 일은?",["단역의 이름까지 외운다","두 배우를 나란히 놓고 한쪽을 깎아내린다","아무도 모르는 배우를 먼저 알아본다","대본을 끝까지 읽는다"],1,"이 문제만은 농담이 아닙니다.",["단역의 이름을 잊으신","","아무도 모르는 배우를 지나치신","대본을 덮으신"]]];
const EXM={st:'cover',at:0,ans:[],name:'',nt:0,t:0,pv:0,t0:0};
const exmOn=()=>!!document.getElementById('exmOv');
function exmSave(){try{sessionStorage.setItem(EXM_K,JSON.stringify({st:EXM.st,at:EXM.at,ans:EXM.ans,name:EXM.name,nt:EXM.nt,pv:EXM.pv}))}catch(e){}}
function exmTrack(k,m){try{track(k,{m:{...(m||{}),...(EXM.pv?{pv:1}:{})}})}catch(e){}}
const exmScore=a=>EXM_Q.reduce((n,q,i)=>n+(q[2]===a[i]?10:0),0);
/* 결과: 점수, 합격 여부, 처음 틀린 문제에서 통지서에 옮길 말 */
function exmRes(){const s=exmScore(EXM.ans),i=EXM_Q.findIndex((q,i)=>q[2]!==EXM.ans[i]);return {score:s,pass:s>=EXM_PASS,no:i+1,slip:i<0?'':EXM_Q[i][4][EXM.ans[i]]||'답을 비우신',name:EXM.name.trim()||'이름 없는 응시자'}}
/* 명조 글꼴은 시험을 열 때만 받음 */
function exmFont(){if(document.getElementById('exmFont'))return;const l=document.createElement('link');l.id='exmFont';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700;800&display=swap';document.head.appendChild(l)}
const EXM_ORG='캐스트버스 부설 상상캐스팅연구소',EXM_SEAL=(c)=>`<img class="exm-seal${c?' '+c:''}" src="brand/exam-stamp.png" alt="" width="160" height="160">`;
function exmHTML(){const s=EXM.st;
 if(s==='cover')return `<div class="exm-p"><p class="exm-org">${EXM_ORG}</p><div class="exm-t"><p>제1회</p><h1 tabindex="-1">캐스팅 디렉터<br>자격시험</h1></div>
  <div class="exm-nm"><label for="exmNm">성명</label><input id="exmNm" type="text" maxlength="10" autocomplete="off" enterkeyhint="done" placeholder="별명도 됩니다" value="${esc(EXM.name)}"></div>
  <ol class="exm-ol"><li>문제는 10개, ${EXM_PASS}점부터 합격입니다.</li><li>옆 사람 답을 보아도 됩니다. 옆 사람도 모릅니다.</li><li>시험 중 드라마를 떠올리는 행위를 권장합니다.</li></ol>
  <div class="exm-ft"><p>놀이로 만든 시험입니다.<br>실제 자격과 관계없습니다.</p>${EXM_SEAL()}</div></div>
  <button type="button" class="ds-btn wide" data-exm="start">시험지 펼치기</button><button type="button" class="ds-link exm-l" data-exm="close">다음에 볼게요</button>`;
 if(s==='q'){const q=EXM_Q[EXM.at],n=EXM.at+1;return `<div class="exm-h"><button type="button" class="ds-btn round" data-exm="back" aria-label="${EXM.at?'이전 문제':'표지로'}">‹</button><p>제1회 자격시험</p><b>${n} / 10</b></div>
  <div class="exm-bar" aria-hidden="true">${EXM_Q.map((_,i)=>`<i${i<=EXM.at?' class="on"':''}></i>`).join('')}</div>
  <div class="exm-p"><p class="exm-ph"><span>배역 이해 영역</span><span>10점</span></p><h1 class="exm-q" tabindex="-1">${n}. ${esc(q[0])}</h1></div>
  <div class="exm-os">${q[1].map((t,i)=>`<button type="button" class="exm-o${EXM.ans[EXM.at]===i?' on':''}" data-exm="pick" data-i="${i}"><i aria-hidden="true">${i+1}</i><span>${esc(t)}</span></button>`).join('')}</div>`}
 if(s==='grade')return `<div class="exm-g" role="status">${EXM_SEAL('big')}<h1 class="ds-h1" tabindex="-1">심사위원 전원이<br>답안지를 읽고 있습니다</h1><p>사실은 이미 채점이 끝났습니다.<br>성의 있어 보이려고 잠시 멈췄습니다.</p></div>`;
 if(s==='note'){const i=EXM.nt,q=EXM_Q[i],ok=q[2]===EXM.ans[i];return `<div class="exm-p exm-n"><p class="exm-ph"><span>정답과 해설</span><span>${i+1} / 10</span></p><h1 tabindex="-1">${i+1}. ${esc(q[0])}</h1><p><b>정답</b> ${esc(q[1][q[2]])}</p>${ok?'':`<p><b>내 답</b> ${esc(q[1][EXM.ans[i]]||'비움')}</p>`}<p class="exm-why">${esc(q[3])}</p></div>
  <div class="exm-2"><button type="button" class="ds-btn sec" data-exm="res">결과로</button><button type="button" class="ds-btn sec" data-exm="next">${i<9?'다음 해설':'첫 해설로'}</button></div>`}
 const r=exmRes(),gate=!!document.getElementById('gate');
 const L=r.pass?['배역의 속마음을 남다르게 읽어 내셨기에 이 증서를 드립니다.',r.no?`다만 ${r.no}번에서 ${r.slip} 대목은 못 본 것으로 하겠습니다.`:'만점입니다. 출제 위원이 긴장하고 있습니다.','이제 아무도 모르는 배우를 먼저 알아봐 주십시오.']
  :['귀하의 답안을 읽고 심사위원 전원이 숙연해졌습니다.',`특히 ${r.no}번에서 ${r.slip} 대목은 연구소에 오래 남을 것입니다.`,'귀하가 부족한 것이 아닙니다. 시험이 귀하를 따라가지 못했습니다. 재시험은 언제나 무료입니다.'];
 return `<div class="exm-p exm-r"><p class="exm-org">${EXM_ORG}</p><h1 tabindex="-1">${r.pass?'합격증':'불합격 통지서'}</h1><p class="exm-sc"><span><b>${esc(r.name)}</b> 님</span><span><strong>${r.score}</strong>점</span></p>${L.map(t=>`<p>${esc(t)}</p>`).join('')}
  <div class="exm-ft"><p>놀이로 만든 증서입니다.<br>실제 자격과 관계없습니다.</p>${EXM_SEAL()}</div></div>
  <button type="button" class="ds-btn wide" data-exm="share">${r.pass?'합격증':'통지서'} 자랑하기</button>
  <div class="exm-2"><button type="button" class="ds-btn sec" data-exm="note">해설 보기</button><button type="button" class="ds-btn sec" data-exm="again">다시 응시하기</button></div>
  <button type="button" class="ds-link exm-l" data-exm="${gate?'wait':'close'}">${gate?'대기 명단에 올리기':'진짜 캐스팅하러 가기'}</button>`}
function exmPaint(){const o=document.getElementById('exmOv');if(!o)return;o.innerHTML=`<div class="exm-in s-${EXM.st}">${exmHTML()}</div>`;o.scrollTop=0;exmSave();const h=o.querySelector('h1');if(h)try{h.focus({preventScroll:true})}catch(e){}}
function exmGo(st){EXM.st=st;exmPaint()}
function exmOpen(from){if(exmOn())return;exmFont();const o=document.createElement('div');o.id='exmOv';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','캐스팅 디렉터 자격시험');document.body.appendChild(o);document.documentElement.classList.add('exm-on');if(EXM.st==='grade')EXM.st='res';exmPaint();exmTrack('exam_open',{from})}
function exmClose(why){clearTimeout(EXM.t);const o=document.getElementById('exmOv');if(o)o.remove();document.documentElement.classList.remove('exm-on');exFree();try{sessionStorage.removeItem(EXM_K)}catch(e){}exmTrack('exam_close',{why,st:EXM.st});
 EXM.st='cover';EXM.at=0;EXM.ans=[];EXM.nt=0;
 if(why==='wait'){EXM.wait=1;gateWl(true);const i=document.getElementById('gtWlE');if(i){i.scrollIntoView({block:'center'});i.focus({preventScroll:true})}}}
document.addEventListener('input',e=>{if(e.target.id==='exmNm'){EXM.name=e.target.value.slice(0,10);exmSave()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='exmNm'&&!e.isComposing){e.preventDefault();e.target.blur()}});
document.addEventListener('click',async e=>{const b=e.target.closest('#exmOv [data-exm]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.exm;
 if(a==='close'||a==='wait')return exmClose(a);
 if(a==='start'||a==='again'){EXM.at=0;EXM.ans=[];EXM.nt=0;EXM.t0=Date.now();exmTrack('exam_start',{again:a==='again'?1:0});return exmGo('q')}
 if(a==='back'){if(EXM.at){EXM.at--;return exmGo('q')}return exmGo('cover')}
 if(a==='pick'){if(EXM.st!=='q')return;EXM.ans[EXM.at]=+b.dataset.i;if(EXM.at<9){EXM.at++;return exmGo('q')}
  const r=exmRes();exmTrack('exam_done',{score:r.score,pass:r.pass?1:0,ans:EXM.ans.join(''),s:EXM.t0?Math.round((Date.now()-EXM.t0)/1000):null});exmGo('grade');EXM.t=setTimeout(()=>{if(exmOn()&&EXM.st==='grade')exmGo('res')},2600);return}
 if(a==='note'){EXM.nt=0;return exmGo('note')}if(a==='next'){EXM.nt=(EXM.nt+1)%10;return exmGo('note')}if(a==='res')return exmGo('res');
 if(a==='share'){if(b.disabled)return;b.disabled=true;try{const r=exmRes();await exmReady(r);await shOpen('exam',r)}catch(x){toast('카드를 만들지 못했어요. 다시 눌러 주세요')}finally{b.disabled=false}}},true);
/* ---- 자랑 카드(A안): 불합격은 공문서, 합격은 상장. 1080x1350, 사진과 배우 이름 없음 ---- */
const EXM_F="'Nanum Myeongjo','Apple SD Gothic Neo','Noto Sans KR',serif";let EXM_IMG=null;
async function exmReady(r){exmFont();const s=exmLines(r).flat().map(x=>Array.isArray(x)?x[0]:x).join('')+r.name+EXM_ORG+'수신님점성명종목점수합격증불합격통지서캐스팅디렉터상상연구소장0123456789.,()놀이로 만든 증서입니다 실제 자격과 관계없습니다 응시 장소: castverse.app 사실은 열 문제 중 를 모두 맞히셨습니다 아홉 여덟';
 const img=EXM_IMG?Promise.resolve():new Promise(o=>{const i=new Image();i.onload=()=>{EXM_IMG=i;o()};i.onerror=()=>o();i.src='brand/exam-stamp.png'});
 await Promise.race([Promise.all([img,...[400,700,800].map(w=>document.fonts.load(`${w} 40px "Nanum Myeongjo"`,s).catch(()=>{}))]),new Promise(o=>setTimeout(o,4000))])}
function exmLines(r){return r.pass?[[['위 사람은 제1회 캐스팅 디렉터 자격시험에서 배역의 속마음을 남다르게 읽어 냈기에 이 증서를 드립니다.',400]]]
 :[[['귀하의 답안을 읽고 심사위원 전원이 숙연해졌습니다.',400]],[['특히',400],[r.slip,700],['대목은 연구소에 오래 남을 것입니다.',400]],[['귀하가 부족한 것이 아닙니다. 시험이 귀하를 따라가지 못했습니다.',400]],[['재시험은 언제나 무료입니다. 끝.',400]]]}
/* 굵기가 섞인 글을 낱말 단위로 줄바꿈. 다음 줄 y를 돌려줌 */
function exmWrap(c,parts,x,y,w,sz,lh){let cx=x;for(const [t,wt] of parts){c.font=`${wt} ${sz}px ${EXM_F}`;const sp=c.measureText(' ').width;for(const k of t.split(' ')){const m=c.measureText(k).width;if(cx>x&&cx+m>x+w){cx=x;y+=lh}c.fillText(k,cx,y);cx+=m+sp}}return y+lh}
function exmCard(r){const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;const c=cv.getContext('2d'),ink='#1A1A1A',P=r.pass,X=P?110:92,W=1080-X*2;c.fillStyle='#F6F3EA';c.fillRect(0,0,1080,1350);c.fillStyle=c.strokeStyle=ink;c.textBaseline='alphabetic';
 const f=(w,s)=>{c.font=`${w} ${s}px ${EXM_F}`},mid=(t,y)=>{c.textAlign='center';c.fillText(t,540,y);c.textAlign='left'},fit=(t,w,s,wt)=>{f(wt,s);while(c.measureText(t).width>w&&s>24){s-=2;f(wt,s)}};
 if(P){c.lineWidth=3;c.strokeRect(35.5,35.5,1009,1279);c.lineWidth=1;c.strokeRect(46.5,46.5,987,1257);f(400,32);mid(EXM_ORG,134);f(800,148);mid('합 격 증',336);
  [['성명',r.name],['종목','캐스팅 디렉터'],['점수',r.score+'점']].forEach(([k,v],i)=>{const y=470+i*66;f(400,38);c.fillText(k,350,y);fit(v,430,38,700);c.fillText(v,500,y)});
  const y=exmWrap(c,exmLines(r)[0],X,724,W,39,70);c.fillStyle='#4A4A4A';f(400,32);const n=r.score/10;c.fillText(n===10?'(사실은 열 문제를 모두 맞히셨습니다.)':`(사실은 열 문제 중 ${n===9?'아홉':'여덟'} 문제를 맞히셨습니다.)`,X,y+12)}
 else{f(400,32);mid(EXM_ORG,114);c.fillRect(X,164,W,6);f(800,104);mid('불합격 통지서',302);c.fillRect(X,358,W,2);f(400,38);c.fillText('수신',X,460);const x0=X+c.measureText('수신 ').width;fit(r.name,480,38,700);c.fillText(r.name,x0,460);const x1=x0+c.measureText(r.name).width;f(400,38);c.fillText(' 님',x1,460);
  const jw=c.measureText('점').width;c.fillText('점',X+W-jw,460);f(700,76);const sw=c.measureText(String(r.score)).width;c.fillText(String(r.score),X+W-jw-sw,460);
  let y=556;exmLines(r).forEach((p,i)=>{f(400,39);c.fillText(`${i+1}.`,X+10,y);y=exmWrap(c,p,X+54,y,W-54,39,62)+22})}
 const b=P?1258:1270;c.fillStyle=ink;f(800,40);c.fillText('상상캐스팅연구소장',X,b-106);c.fillStyle='#4A4A4A';f(400,24);c.fillText('놀이로 만든 증서입니다. 실제 자격과 관계없습니다.',X,b-56);c.fillStyle=ink;f(700,34);c.fillText('응시 장소: castverse.app',X,b-8);
 if(EXM_IMG){c.save();c.translate(X+W-105,b-105);c.rotate(-10*Math.PI/180);c.drawImage(EXM_IMG,-105,-105,210,210);c.restore()}return cv}
SH_GUEST.exam=1;
(function(){const f=shDraw;shDraw=function(kind,d){return kind==='exam'?exmCard(d):f.apply(this,arguments)}})();
(function(){const f=shText;shText=function(kind,d){if(kind!=='exam')return f.apply(this,arguments);const base=location.origin+location.pathname.replace(/index\.html$/,'');
 return {text:d.pass?`제1회 캐스팅 디렉터 자격시험, ${d.score}점으로 합격했습니다. 당신도 볼 수 있어요. 옆 사람 답을 봐도 됩니다.`:`제1회 캐스팅 디렉터 자격시험, ${d.score}점으로 떨어졌습니다. 사유: ${d.slip} 점. 당신은 붙을 수 있어요?`,url:base+(EXM_OPEN?'':'?exam=1')+'#exam'}}})();
/* ---- 들어오는 길: #exam 주소(공개 뒤), ?exam=1(공개 전 미리 보기). 새로고침하면 풀던 문제에서 이어 감 ---- */
function exmAsk(){return /^#exam$/.test(location.hash||'')}
(function(){let s=null,pv=0;try{s=JSON.parse(sessionStorage.getItem(EXM_K)||'null');const q=new URLSearchParams(location.search);if(q.get('exam')==='1'){pv=1;q.delete('exam');const h=exmAsk()?'':location.hash;history.replaceState(history.state,'',location.pathname+(q.toString()?'?'+q:'')+h)}else if(exmAsk()){history.replaceState(history.state,'',location.pathname+location.search);if(EXM_OPEN)pv=2}}catch(e){}
 if(s&&Array.isArray(s.ans)&&(EXM_OPEN||s.pv))Object.assign(EXM,{st:['cover','q','grade','res','note'].includes(s.st)?s.st:'cover',at:Math.min(9,Math.max(0,+s.at||0)),ans:s.ans.slice(0,10),name:String(s.name||'').slice(0,10),nt:Math.min(9,Math.max(0,+s.nt||0)),pv:EXM_OPEN?0:1});else if(!pv)return;else EXM.pv=EXM_OPEN?0:1;
 exmOpen(s?'resume':'link')})();
if(!exmOn())exFree();/* 시험이 열리지 않았으면 live_body가 잡아 둔 요청을 바로 풂 */
if(EXM_OPEN)addEventListener('hashchange',()=>{if(!exmAsk())return;hashGo('');exmOpen('in')});
