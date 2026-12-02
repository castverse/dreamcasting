/* ================= 12/2 상상 CF 공유용 글자 카드 (1080x1350, 사진 없음) =================
   cfw: 작품 "끝나고 나올 광고" 순위, cfp: 배우 "CF 캐스팅" 순위와 광고상, cfd: CF 캐스팅 대결
   기존 공유 시트(shOpen)에 kind만 더함. 카드 아래 초대 코드와 주소는 기존 카드와 같은 모양 */
const CF_CREAM='#F4F1E8',CF_LIME='#D4FF3A';
function cfShTape(c){c.save();c.fillStyle=CF_LIME;c.fillRect(0,0,SH_W,64);c.fillStyle='#0b0b0b';c.font=`900 26px ${SH_F}`;
 const ws=['상상 CF','광고 아님','팬 상상'];let x=36,i=0;while(x<SH_W){const t=ws[i%3];c.globalAlpha=i%3===1?.6:1;c.fillText(t,x,42);x+=c.measureText(t).width+44;i++}c.restore()}
function cfShRows(c,X,W,y,rows,mine){/* 순위 막대 3줄: 1위는 크게 */
 rows.slice(0,3).forEach((o,i)=>{const big=i===0,h=big?150:104,col=big?CF_LIME:'#ffffff';
  c.fillStyle='#151515';c.fillRect(X,y,W,h);c.fillStyle=big?'rgba(212,255,58,.22)':'rgba(255,255,255,.08)';c.fillRect(X,y,Math.max(16,W*(o.pct||0)/100),h);
  c.fillStyle=col;c.font=`900 ${big?40:32}px ${SH_F}`;c.fillText(`${i+1}`,X+32,y+(big?92:66));
  c.fillStyle='#ffffff';shFit(c,o.label,W-330,big?66:48,900);c.fillText(o.label,X+92,y+(big?96:68));
  c.fillStyle=col;c.font=`900 ${big?72:50}px ${SH_F}`;const t=`${o.pct||0}%`;c.fillText(t,SH_W-X-32-c.measureText(t).width,y+(big?100:70));
  if(mine===o.id){c.fillStyle=CF_LIME;c.fillRect(X,y,10,h)}
  y+=h+16});return y}
function cfShCopy(c,X,W,y,cp){if(!cp)return y;const h=cp.product?250:200;c.fillStyle=CF_CREAM;c.fillRect(X,y,W,h);let yy=y+70;
 if(cp.product){c.fillStyle='#141414';shFit(c,`「${cp.product}」`,W-80,52,900);c.fillText(`「${cp.product}」`,X+40,yy);yy+=66}
 c.fillStyle='#2b2b2b';c.font=`800 42px ${SH_F}`;yy=shWrap(c,`"${cp.txt}"`,X+40,yy,W-80,56,2);c.fillStyle='#6b6659';c.font=`600 28px ${SH_F}`;c.fillText(`${cp.nick||''}의 상상 광고`,X+40,y+h-32);return y+h+30}
function cfShFoot(c,code,note){const X=72,W=SH_W-144;c.fillStyle='#8f8f8f';c.font=`500 28px ${SH_F}`;c.fillText(note,X,SH_H-230);
 c.fillStyle='#1d1d1d';c.fillRect(X,SH_H-190,W,120);c.fillStyle='#ffffff';c.font=`700 38px ${SH_F}`;c.fillText(code?`초대 코드 ${code}`:'지금 광장에서 같이 골라요',X+36,SH_H-118);
 c.fillStyle='#a8a8a8';c.font=`500 28px ${SH_F}`;const host=location.host+location.pathname.replace(/index\.html$/,'');c.fillText(host,SH_W-X-36-c.measureText(host).width,SH_H-118)}
function cfShDraw(kind,d,code){const cv=document.createElement('canvas');cv.width=SH_W;cv.height=SH_H;const c=cv.getContext('2d');
 c.fillStyle='#0b0b0b';c.fillRect(0,0,SH_W,SH_H);cfShTape(c);c.textBaseline='alphabetic';
 const X=72,W=SH_W-144;let y=150;c.fillStyle=CF_LIME;c.font=`800 32px ${SH_F}`;c.fillText('DREAMCASTING 광장',X,y);y+=90;
 if(kind==='cfd'){c.fillStyle='#a8a8a8';c.font=`700 38px ${SH_F}`;c.fillText('상상 CF 캐스팅 대결',X,y);y+=114;
  c.fillStyle='#ffffff';shFit(c,`${d.cat} 광고,`,W,92,900);c.fillText(`${d.cat} 광고,`,X,y);y+=104;c.font=`900 92px ${SH_F}`;c.fillText('누가 더 어울려?',X,y);y+=80;
  if(d.brief){c.fillStyle='#bdbdbd';c.font=`600 34px ${SH_F}`;y=shWrap(c,`광고주 브리프: ${d.brief}`,X,y,W,48,2)+30}else y+=20;
  const bx=(nm,top,col,p,me)=>{c.fillStyle='#151515';c.fillRect(X,top,W,150);c.fillStyle=col;c.fillRect(X,top,12,150);if(p!=null){c.fillStyle=col===CF_LIME?'rgba(212,255,58,.16)':'rgba(255,79,123,.16)';c.fillRect(X+12,top,(W-12)*p/100,150)}
   c.fillStyle='#ffffff';shFit(c,nm+(me?'  (내 선택)':''),W-(p!=null?260:80),66,900);c.fillText(nm+(me?'  (내 선택)':''),X+44,top+98);
   if(p!=null){c.fillStyle=col;c.font=`900 76px ${SH_F}`;const t=`${p}%`;c.fillText(t,SH_W-X-36-c.measureText(t).width,top+102)}};
  bx(d.a,y,CF_LIME,d.pa,d.my===d.a);c.fillStyle=CF_LIME;c.font=`900 56px ${SH_F}`;c.fillText('VS',SH_W/2-c.measureText('VS').width/2,y+212);bx(d.b,y+246,'#FF4F7B',d.pa!=null?100-d.pa:null,d.my===d.b);y+=430;
  if(d.top){c.fillStyle='#E9C46A';c.font=`800 34px ${SH_F}`;c.fillText(`${d.cat} CF 캐스팅 1위`,X,y);c.fillStyle='#FFE08A';shFit(c,d.top,W*.55,44,900);c.fillText(d.top,SH_W-X-c.measureText(d.top).width,y);y+=60}
  cfShFoot(c,code,d.pa!=null?`광장 ${fmt(d.n)}명이 고른 비율이에요. 팬 상상 놀이, 실제 광고와 관계없어요`:'팬 상상 놀이예요. 실제 광고와 관계없어요');return cv}
 const isP=kind==='cfp';c.fillStyle='#a8a8a8';c.font=`700 38px ${SH_F}`;c.fillText(isP?'상상 CF 캐스팅':'상상 CF',X,y);y+=118;
 c.fillStyle='#ffffff';const t1=isP?d.name:`《${d.name}》`;const s=shFit(c,t1,W,96,900);c.fillText(t1,X,y);y+=s+18;
 c.font=`900 ${Math.min(s,80)}px ${SH_F}`;c.fillStyle='#ffffff';c.fillText(isP?'어떤 광고가 어울려?':'끝나고 나올 광고는?',X,y);y+=60;
 if(isP&&d.award){c.fillStyle='#2a2410';c.fillRect(X,y,W,110);c.fillStyle='#FFE08A';shFit(c,`${d.award} 광고상`,W-80,58,900);c.fillText(`${d.award} 광고상`,X+36,y+76);y+=136}else y+=16;
 y=cfShRows(c,X,W,y,d.rows||[],d.mine)+14;
 const myl=d.mineLabel?`나는 ${d.mineLabel}. 당신이 고른 광고는?`:'당신이 고른 광고는?';
 if(y<SH_H-560)y=cfShCopy(c,X,W,y,d.copy);
 const by=Math.min(y,SH_H-360);c.fillStyle=CF_LIME;c.fillRect(X,by,W,100);c.fillStyle='#0b0b0b';shFit(c,myl,W-80,44,900);c.fillText(myl,X+40,by+64);
 cfShFoot(c,code,`광장 ${fmt(d.n||0)}명이 고른 상상 광고예요. 실제 광고, 실제 출연과 관계없어요`);return cv}
(function(){const f=shDraw;shDraw=function(kind,d,code){return /^cf[wpd]$/.test(kind)?cfShDraw(kind,d,code):f.apply(this,arguments)}})();
(function(){const f=shText;shText=function(kind,d,code){if(!/^cf[wpd]$/.test(kind))return f.apply(this,arguments);
 const base=location.origin+location.pathname.replace(/index\.html$/,''),url=code?`${base}?invite=${code}`:base;
 const top=(d.rows||[])[0];
 const t=kind==='cfd'?`${d.cat} 광고, ${d.a} 대 ${d.b}. ${d.my?`나는 ${d.my}. `:''}누가 더 어울려요?`
  :kind==='cfp'?`${d.name} CF 캐스팅${top&&d.n?`, 지금 1위는 ${top.label}(${top.pct}%)`:''}. ${d.mineLabel?`나는 ${d.mineLabel}. `:''}어떤 광고가 어울릴까요?`
  :`《${d.name}》 끝나고 나올 광고${top&&d.n?` 1위는 ${top.label}(${top.pct}%)`:''}. ${d.mineLabel?`나는 ${d.mineLabel}. `:''}당신이 고른 광고는?`;
 return {text:code?`${t} 초대 코드 ${code}`:t,url:`${url}${d.hash||''}`}}})();
/* 공유 버튼: 상상 CF 칸(고른 뒤)과 CF 캐스팅 대결 결과 */
function cfShareData(el){const tg=el.dataset.tg,b=CF.b[tg]||{},kind=el.dataset.kind,name=el.dataset.name,rows=(b.opts||[]).slice(0,3);
 const mine=(b.opts||[]).find(o=>o.id===b.mine),top=(b.opts||[])[0],cp=(b.copies||[]).find(c=>!c.mine)||(b.copies||[])[0];
 const hash=kind==='p'?`#a/${encodeURIComponent(name)}~${tg.slice(2)}`:(el.closest('#wkModal')||!location.hash?`#w/${tg.slice(2)}`:location.hash);
 return {name,n:b.total||0,rows,mine:b.mine,mineLabel:mine&&mine.label,award:kind==='p'&&b.total>=10&&top&&top.pct>=30?top.label:null,copy:cp?{product:cp.product,txt:cp.txt,nick:cp.nick}:null,hash}}
(function(){const f=cfHTML;cfHTML=function(el){const h=f.apply(this,arguments),b=CF.b[el.dataset.tg];if(!b||!b.mine)return h;
 return h.replace('<div class="cf-os">',`<button class="cf-sh" data-cf="share">카드로 공유</button><div class="cf-os">`)}})();
document.addEventListener('click',e=>{const t=e.target.closest('[data-cf="share"]');if(!t)return;const el=t.closest('.cfx');if(!el)return;e.preventDefault();e.stopPropagation();
 shOpen(el.dataset.kind==='p'?'cfp':'cfw',cfShareData(el));track('cf_share',{m:{tg:el.dataset.tg}})},true);
(function(){const f=cfdHTML;cfdHTML=function(){const h=f.apply(this,arguments);if(!CFDU.res)return h;return h.replace('<div class="cfd-btn">','<button class="cf-sh cfd-sh" data-cfd-share="1">카드로 공유</button><div class="cfd-btn">')}})();
document.addEventListener('click',e=>{const t=e.target.closest('[data-cfd-share]');if(!t)return;e.preventDefault();const d=CFDU.cur,r=CFDU.res;if(!d||!r)return;
 const a=cfdNm(d.a.name),b=cfdNm(d.b.name),top=(r.rank||[])[0];
 shOpen('cfd',{cat:d.cat_label,brief:cfdBrief(d),a,b,pa:r.a_pct,n:r.n,my:r.pick===d.a.id?a:b,top:top?`${cfdNm(top.name)} ${top.pct}%`:null,hash:'#cf'});track('cf_share',{m:{cat:d.cat,duel:1}})});
