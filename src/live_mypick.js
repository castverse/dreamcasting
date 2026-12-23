/* @load 20261223-2130 고른 취향대로 첫 화면, 내 픽 결과 한 줄(12/23 David 승인, 가상 유저 체험 후기, docs/rules/2026-12-23-taste-first.md)
   1) 취향(TF): 처음 고른 작품과 배역, 내 최애 작품, 투표한 판에서 원작이 어디 것인지(한국, 영미권, 일본, 웹소설, 만화와 게임), 시절, 드라마인지 영화인지를 읽어
      캐스팅 첫 화면(live_cast4.js c4Votes)과 덱(loadDeck) 순서를 맞춤. 셋 중 하나는 다른 종류. 첫 리포트용 6표는 골고루 나온 판이라 무게를 낮춤. 이 기기와 본인 표, 공개된 작품 정보만 씀
   2) 내 픽 결과(MP): 다시 들어오면 첫 화면 맨 위에 한 줄. 마감된 결과(게스트 live_gres.js, 회원 live_notice.js)가 있으면 그것 먼저, 없으면 진행 중인 판의 내 픽(role_peek)
   되돌리기 TF_ON=false, MP_ON=false */
const TF_ON=true,MP_ON=true,TF_K='dc_tf',MP_GAP=36e5,MP_OLD=3*36e5;
const TFC={nx:null},MP={busy:null,shown:0,ok:false};
const mpUid=()=>typeof USER!=='undefined'&&USER?USER.id:'';
function mpGet(){try{const o=JSON.parse(localStorage.getItem(TF_K)||'null');return o&&o.uid===mpUid()?o:null}catch(e){return null}}
/* ---------- 1) 취향 ---------- */
const TF_KIND={kr:'한국',us:'영미권',jp:'일본'};
function tfOf(id){const t=(TOPICS||[]).find(x=>x.id===id);if(!t)return null;const c=t.cat,w=t.work||{},y=parseInt(w.year,10)||0;
 return {o:/^aug/.test(id)||w.kind==='게임'?'game':/^k2/.test(c)?'kr':c==='us2k'||c==='bio'?'us':c==='jp2k'?'jp':c==='wn'?'wn':'ani',y,k:w.kind==='영화'?'영화':'드라마'}}
/* 스스로 고른 시작점은 무겁게, 투표한 판은 하나씩 */
function tfSeeds(){const L=[],add=(id,w)=>{const f=id&&tfOf(id);if(f)L.push({...f,id,w})};
 try{const f=JSON.parse(localStorage.getItem('dc_fst')||'null');if(f&&f.k==='w')add(f.tid||f.key,4);else if(f&&f.k==='r')add(f.tid,3)}catch(e){}
 try{const s=JSON.parse(localStorage.getItem('dc_seed')||'null');if(s)add(s.tid,3)}catch(e){}
 try{favLocal().filter(x=>x.k==='w').slice(0,6).forEach(x=>{if(!L.some(z=>z.id===x.ref))add(x.ref,2)})}catch(e){}
 const g=mpGet();((g&&g.T)||[]).forEach(x=>add(x.t,x.w));return L}
function tfSim(a,b){const n=a.y&&b.y?Math.max(0,1-Math.abs(a.y-b.y)/12):.5;return a.o===b.o?.5+.35*n+(a.k===b.k?.15:0):.15*(a.y&&b.y?n:0)}
/* 근거가 두 판어치는 있어야 취향으로 봄. 모르면 null */
function tfScorer(){if(!TF_ON)return null;const S=tfSeeds(),W=S.reduce((a,x)=>a+x.w,0);if(W<2)return null;
 return id=>{const f=tfOf(id);return f?S.reduce((a,x)=>a+x.w*tfSim(x,f),0)/W:0}}
const TF_MIN=.4,TF_MAX=5;
function tfLabel(id){const f=tfOf(id);if(!f)return '내 취향';if(f.o==='wn')return '내 취향, 소설 원작';if(f.o==='game')return '내 취향, 게임 원작';if(f.o==='ani')return '내 취향, 만화와 애니';
 return `내 취향, ${f.y?`${f.y>=2000?Math.floor(f.y/10)*10:String(Math.floor(f.y/10)*10).slice(2)}년대 `:''}${TF_KIND[f.o]} ${f.k}`}
/* 맞는 판 둘에 다른 판 하나씩. 같은 점수끼리는 받은 순서 그대로 */
function tfMix(L,idOf){const sc=tfScorer();if(!sc||!L||L.length<3)return L;const R=L.map((x,i)=>({x,i,s:Math.round(sc(idOf(x))*10)/10})),A=R.filter(r=>r.s>=TF_MIN).sort((a,b)=>b.s-a.s||a.i-b.i),B=R.filter(r=>r.s<TF_MIN),out=[];
 if(!A.length)return L;while(A.length||B.length){out.push(...A.splice(0,2),...B.splice(0,1))}return out.map(r=>r.x)}
/* 덱: 다 고른 판은 뒤에, 건너뛴 판(passSort)도 그대로 뒤에 */
{const f=passSort,dn=t=>(t.roles||[]).length&&t.roles.every(c4Mine);passSort=function(L){return f(L&&L.length?[...tfMix(L.filter(t=>!dn(t)),t=>t.id),...L.filter(dn)]:L)}}
/* 취향을 알면 덱을 넉넉히 받아 그 안에서 고름(열린 판이 50개 안팎이라 앞 24개에는 맞는 판이 빠질 수 있음) */
function tfLim(){try{return TF_ON&&localStorage.getItem(TF_K)?48:24}catch(e){return 24}}
/* 캐스팅 첫 화면 카드: 고르다 만 판 가운데 취향과 먼 판(한 배역만 고른 것)은 뒤로, 맞는 판은 앞으로 */
function tfRank(O){const sc=tfScorer();if(!sc)return O;O.forEach(x=>{x.f=Math.round(sc(x.t.id)*10)/10;if(!x.s&&x.f<TF_MIN&&x.m<2)x.s=2.5});
 O.filter(x=>x.s>1&&!x.m&&x.f>=TF_MIN).sort((a,b)=>b.f-a.f||a.i-b.i).slice(0,TF_MAX).forEach(x=>{x.s=1.5;x.g=null;x.why=tfLabel(x.t.id)});return O}
/* ---------- 내가 고른 배역 받기(취향의 판, 진행 중인 픽) ---------- */
async function mpPicks(){const m=new Map(),add=(r,c,p,nm,at)=>{r=+r;at=+at||0;if(!r)return;const o=m.get(r);if(!o||at>=o.at)m.set(r,{r,c:+c||0,p:+p||0,nm:nm||(o&&o.nm)||'',at})};
 if(USER){const {data,error}=await sb.from('votes').select('role_id,candidate_id,created_at').eq('user_id',USER.id).order('created_at',{ascending:false}).limit(30);if(error)throw error;(data||[]).forEach(v=>add(v.role_id,v.candidate_id,0,'',new Date(v.created_at)))}
 else{try{JSON.parse(localStorage.getItem('dc_vlog')||'[]').forEach(v=>add(v.r,v.c,+v.c<0?-v.c:0,'',v.at))}catch(e){}pend().forEach(v=>add(v.rid,v.cid,v.pid,v.nm,v.at))}
 return [...m.values()].sort((a,b)=>b.at-a.at).slice(0,30)}
function mpLoad(){if(MP.busy||document.hidden||!(TOPICS||[]).length)return;const old=mpGet();if(old&&Date.now()-old.at<MP_GAP)return;const uid=mpUid();
 MP.busy=(async()=>{const P=await mpPicks();if(!P.length){MP.wait=Date.now()+6e5;return}
  const R=await sb.from('roles').select('id,ch,topic_id,stage').in('id',P.map(x=>x.r));if(R.error)throw R.error;const M=new Map((R.data||[]).map(r=>[+r.id,r]));
  /* 첫 리포트용 6표는 어느 종류든 골고루 나온 판이라 0.3으로만 셈 */
  const first=!USER&&localStorage.getItem('dc_fst')?new Set(P.slice().sort((a,b)=>a.at-b.at).slice(0,6).map(x=>x.r)):new Set(),T={};
  P.forEach(x=>{const r=M.get(x.r);if(r)T[r.topic_id]=Math.max(T[r.topic_id]||0,first.has(x.r)?.3:1)});
  const op=P.filter(x=>{const r=M.get(x.r),t=r&&TOPICS.find(q=>q.id===r.topic_id);return t&&isOpen(t)&&(r.stage==='dream'||r.stage==='rumor')&&x.c>0&&Date.now()-x.at>MP_OLD}).slice(0,4);
  let live=[];if(op.length){const C=await sb.from('candidates').select('id,name').in('id',op.map(x=>x.c)),N=new Map((C.data||[]).map(c=>[+c.id,c.name]));
   const pd=new Set(USER?[]:op.map(x=>x.r));/* 게스트 체험 표는 서버에 없으므로 내 한 표를 더함 */
   live=(await Promise.all(op.map(async x=>{const nm=N.get(x.c);if(!nm)return null;const k=await rpc('role_peek',{rid:x.r,cid:x.c}).catch(()=>null);if(!k)return null;const ad=pd.has(x.r)?1:0,me=Math.round(+k.mine||0)+ad,tot=Math.round(+k.total||0)+ad,
     up=(k.top||[]).filter(z=>z.name!==nm&&+z.v>me).length,rk=up>=3?0:up+1,r=M.get(x.r),o=((old&&old.live)||[]).find(z=>z.r===x.r&&z.c===x.c);
     return {r:x.r,c:x.c,t:r.topic_id,ch:r.ch,nm,me,tot,rk,was:o&&o.tot>=LOWN&&o.rk&&o.rk!==rk?o.rk:0}}))).filter(Boolean);
   await loadNames(live.map(x=>x.nm)).catch(()=>{})}
  if(uid!==mpUid())return;TFC.nx={uid,at:Date.now(),T:Object.entries(T).map(([t,w])=>({t,w})),live};if(typeof C4G==='undefined'||!C4G.hit)tfApply()})()
 .catch(()=>{MP.wait=Date.now()+6e5}).finally(()=>{MP.busy=null})}
/* 보고 있는 카드가 손끝에서 바뀌지 않게, 새 취향은 손대기 전이나 첫 화면을 다시 열 때만 반영 */
function tfApply(){if(!TFC.nx)return false;const n=TFC.nx;TFC.nx=null;if(n.uid!==mpUid())return false;const known=!!tfScorer();try{localStorage.setItem(TF_K,JSON.stringify(n))}catch(e){}
 const now=!!tfScorer();if(RT.k==='cast'&&Date.now()-C4G.shown<2500&&!C4G.hit)c4Paint()
 if(!known&&now&&!(typeof FS!=='undefined'&&FS.on)&&RT.k==='cast'&&!C4G.hit)loadDeck();return true}
/* ---------- 2) 내 픽 결과 한 줄 ---------- */
/* 표가 적으면(LOWN 미만) 순위 대신 함께 고른 사람 수. 나 혼자면 보여 주지 않음 */
function mpTx(x){const n=dnS(x.nm),few=x.tot<LOWN;
 if(few)return x.me>1?[`${jj(n,'을','를')} 고른 사람, 나까지 ${x.me}명`,1]:null;
 if(x.rk&&x.was>x.rk)return [`내 픽 ${n}, ${x.was}위에서 ${x.rk}위로`,9];
 if(x.rk)return [`내 픽 ${n}, 지금 ${x.rk}위`,8-x.rk];
 return x.me>1?[`${jj(n,'을','를')} 고른 사람, 나까지 ${fmt(x.me)}명`,2]:null}
const mpSub=(x,all)=>{const t=(TOPICS||[]).find(q=>q.id===x.t);return `《${t?t.title:''}》 ${chS(x.ch||'')} 역${all&&x.tot>=LOWN&&x.rk&&x.me>1?`, 나까지 ${fmt(x.me)}명이 같은 선택`:''}`};
const mpLive=()=>{const g=mpGet();return ((g&&g.live)||[]).filter(x=>{const t=(TOPICS||[]).find(q=>q.id===x.t);return t&&isOpen(t)&&mpTx(x)}).sort((a,b)=>mpTx(b)[1]-mpTx(a)[1])};
const mpDone=()=>{try{return !USER?grUn():PROF?ntUn().filter(x=>/^(hit|result|rec)$/.test(x.kind)):[]}catch(e){return []}};
function mpHTML(){const L=mpDone();/* 마감된 결과 먼저 */
 const go='<span class="nt-go" aria-hidden="true">›</span></button>';
 if(L.length)return USER?ntRow(L[0],'nt-m','ntgo')+go:L.length>1?grRow(L[0],'nt-m')+`</button><button class="nt-more" data-act="grlist">외 ${L.length-1}개</button>`:grRow(L[0],'nt-m')+go;
 const V=mpLive();if(!V.length)return '';const x=V[0],u=arcFace(x.nm);
 return `<button class="nt-m" data-act="mp-open"><span class="mp-f" data-round="1"${arcBg(u)}></span><span class="nt-x"><b>${esc(mpTx(x)[0])}</b><small>${esc(mpSub(x))}</small></span>${go}`}
function mpPaint(){const el=document.getElementById('rtRoot');if(!MP_ON||!el||RT.k!=='cast'||!el.classList.contains('c4'))return;let b=el.querySelector('.c4-my');
 const h=C4.i===0&&!document.body.classList.contains('op-lock')?mpHTML():'';
 if(!h){if(b)b.remove();el.classList.remove('my');return}
 if(!b){if(C4G.hit&&MP.i===C4.i)return;/* 손댄 뒤에는 그림이 내려가지 않게 다음 카드부터 */el.querySelector('.c4-seg').insertAdjacentHTML('afterend','<div class="c4-my nt-line" role="status"></div>');b=el.querySelector('.c4-my');el.classList.add('my');
  if(!MP.log){MP.log=1;try{track('mypick_show',{m:{k:/mp-open/.test(h)?'live':'done'}})}catch(e){}}}
 if(b._h!==h){b._h=h;b.innerHTML=h;mpSeen()}}
/* 한 줄로 본 결과는 다른 화면에서 4초 알림으로 또 띄우지 않음 */
function mpSeen(){const L=mpDone();if(!L.length)return;try{if(!USER){const d=grGet();if(d.pop){d.pop=0;grSave()}}else localStorage.setItem('dc_nt_pop',String(Math.max(+localStorage.getItem('dc_nt_pop')||0,+L[0].id)))}catch(e){}}
/* 누르면 진행 중인 내 픽 목록. 다른 후보의 득표는 싣지 않음(내 픽의 순위와 사람 수만) */
function mpSheet(){const V=mpLive();dSheet('지금 내 픽은',`<div class="nt-sh">${V.map(x=>`<button class="nt-r n" data-act="mp-go" data-t="${esc(x.t)}"><span class="mp-f" data-round="1"${arcBg(arcFace(x.nm))}></span><span class="nt-x"><b>${esc(mpTx(x)[0])}</b><small>${esc(mpSub(x,1))}</small></span><span class="nt-go" aria-hidden="true">›</span></button>`).join('')}</div>`);try{track('mypick_open',{m:{n:V.length}})}catch(e){}}
/* 첫 화면(#rtRoot)의 다른 클릭 처리보다 먼저 받아, 목록을 닫으면 첫 화면이 그대로 있게 */
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act="mp-open"],[data-act="mp-go"],.c4-my [data-act="grlist"]');if(!b)return;e.preventDefault();e.stopPropagation();
 C4G.hit=true;c4Stop();if(b.dataset.act==='grlist'){grSheet();return}if(b.dataset.act==='mp-open'){mpSheet();return}dSheetClose();rtHide();hashGo(b.dataset.t)},true);
/* 첫 화면에 결과가 이미 한 줄로 있으면 같은 내용을 위에서 또 띄우지 않음 */
{const f=ntBusy;ntBusy=function(){return (MP_ON&&RT.k==='cast'&&C4.i===0&&mpDone().length>0)||f.apply(this,arguments)}}
{const f=c4Paint;c4Paint=function(){const r=f.apply(this,arguments);try{mpPaint();MP.i=C4.i}catch(e){}return r}}
{const f=c4Show;c4Show=function(){tfApply();MP.i=-1;return f.apply(this,arguments)}}
setInterval(()=>{if(document.hidden)return;try{if((MP.wait||0)<Date.now()&&!(typeof fqOn==='function'&&fqOn()))mpLoad();mpPaint()}catch(e){}},500);
