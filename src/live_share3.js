/* @load 20261223-0800 캐스팅 리포트 공유(12/23 David 승인): 명함 장, "먼저 이것부터", 나 탭 명함에서 내 유형을 글자 카드로 공유
   카드에는 배우 이름과 사진, 득표가 없음. 링크에는 내가 고른 배역 하나를 붙여 받는 친구가 초대장 없이 그 배역을 골라 봄(live_share2.js 한 장 화면)
   규칙은 docs/rules/2026-12-23-one-role-link.md. 되돌리기 DSH_ON=false */
const DSH_ON=true,DSH={busy:false};
SH_GUEST.dna=1;
function dnaShBtn(c){return DSH_ON?`<button type="button" class="ds-btn sec sm dnsh${c?' '+c:''}" data-act="dna-share"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg>내 유형 공유하기</button>`:''}
/* 명함 아래 버튼: 리포트 마지막 장과 나 탭의 내 명함(미리보기 명함에는 없음) */
(function(){if(typeof dnaCardHTML!=='function')return;const f=dnaCardHTML;dnaCardHTML=function(C,o){const h=f.apply(this,arguments),x=o||{};return x.ctx==='dna'||(x.ctx==='me'&&x.tier!=='sample')?h+dnaShBtn():h}})();
function dshCard(){if(document.getElementById('dna')||document.body.classList.contains('r5-open'))try{const o=JSON.parse(localStorage.getItem('dc_dna')||'{}');if(o.card)return o.card}catch(e){}
 const v=typeof vcCard==='function'&&typeof VC!=='undefined'?vcCard(VC.d):null;if(v)return v;try{return JSON.parse(localStorage.getItem('dc_dna')||'{}').card||null}catch(e){return null}}
/* 친구에게 보낼 배역 하나: 가장 오래 고민한 배역 먼저, 없으면 최근에 고른 순. 이틀 안에 끝나는 판은 뒤로, 이미 닫힌 배역은 뺌 */
async function dshRole(){const L=(typeof dn9Log==='function'?dn9Log():[]).filter(x=>+x.r>0&&+x.c>0).reverse();try{const V=r5Votes();if(V.length>=3){const s=r5Slow().rid,i=L.findIndex(x=>+x.r===+s);if(i>0)L.unshift(L.splice(i,1)[0])}}catch(e){}
 let late=null;for(const x of L.slice(0,5)){let d=null;try{d=await rpc('share_land',{p_rid:+x.r})}catch(e){}if(!d||!d.open||!(d.cands||[]).some(c=>+c.id===+x.c))continue;
  const t=(TOPICS||[]).find(t=>t.id===d.tid),R={tid:d.tid,rid:+x.r,cid:+x.c};if(t&&t.closes_at&&Date.parse(t.closes_at)-Date.now()<2*864e5){late=late||R;continue}return R}return late}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="dna-share"]');if(!b)return;e.preventDefault();e.stopPropagation();const C=dshCard();if(DSH.busy||!C||!C.ax)return;DSH.busy=true;b.disabled=true;
 const from=document.getElementById('dna')?'report':document.body.classList.contains('r5-open')?'next':'me';track('dna_share',{m:{from}});
 try{const R=await Promise.race([dshRole().catch(()=>null),new Promise(o=>setTimeout(()=>o(null),3500))])||{};await shOpen('dna',{...R,code:C.code,nm:C.nm,dir:C.dir,ax:C.ax})}finally{DSH.busy=false;b.disabled=false}},true);
/* 글자 카드 */
(function(){const f=shDraw;shDraw=function(kind,d,code){if(kind!=='dna')return f.apply(this,arguments);
 const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d'),X=72,W=SH_W-144;c.fillStyle='#0b0b0b';c.fillRect(0,0,SH_W,SH_H);c.fillStyle='#FF7A1A';c.fillRect(0,0,SH_W,14);c.textBaseline='alphabetic';
 c.font=`800 34px ${SH_F}`;c.fillText('CASTVERSE',X,110);let y=215;const t=(s,col,sz,w)=>{c.fillStyle=col;shFit(c,s,W,sz,w);c.fillText(s,X,y)};
 t('내가 끌리는 배역은','#a8a8a8',42,600);y+=140;t(d.nm,'#F4EBD0',138,900);y+=110;
 /* 네 결: 글자와 뜻 */const g=18,w=(W-g*3)/4,h=250;d.ax.slice(0,4).forEach((a,i)=>{const x=X+i*(w+g);c.fillStyle='#1a1a1a';c.beginPath();c.roundRect?c.roundRect(x,y,w,h,22):c.rect(x,y,w,h);c.fill();c.textAlign='center';c.fillStyle='#F4EBD0';c.font=`900 112px ${SH_F}`;c.fillText(a[0],x+w/2,y+138);c.fillStyle='#cfcfcf';shFit(c,a[1],w-24,36,600);c.fillText(a[1],x+w/2,y+206);c.textAlign='left'});
 y+=h+105;t('캐스팅 스타일은','#a8a8a8',42,600);y+=88;t(d.dir,'#ffffff',76,900);y+=112;
 t('당신이라면 누구를 캐스팅할까요?','#cfcfcf',46,600);sh2Foot(c,code);return cv}})();
(function(){const f=shText;shText=function(kind,d,code){if(kind!=='dna')return f.apply(this,arguments);
 const base=location.origin+location.pathname.replace(/index\.html$/,'');
 return {text:`나는 '${d.nm}' 배역에 끌리는 캐스팅 디렉터, 스타일은 ${d.dir}.${d.rid?' 내가 고민한 배역을 하나 보낼게요. 당신이라면 누구?':' 당신은 어떤 배역에 끌려요?'}`,url:shRefUrl(base+(d.tid?'#'+d.tid:''),kind,d)}}})();
