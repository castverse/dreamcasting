/* @load 20261223-0800 배역 투표: 고르기 전과 후 사진 크기와 자리 그대로(12/23 David)
   고른 뒤 안내가 두 줄이 되고 "다른 후보" 버튼이 빠지면서 hcFit이 다시 계산해, 위 동그라미가 줄고 사진 칸이 커지며 3열이 2열로 바뀌었음.
   1) 손을 댄 순간(고르기, 한 표 확정, 투표 뒤)부터는 그때의 크기를 그대로 씀. 배역이나 화면 크기가 바뀌면 다시 계산
   2) 사진 아래 안내는 늘 한 줄 자리, "다른 후보" 버튼은 투표 뒤에도 자리만 남김. 되돌리기 LD3_ON=false */
var LD3_ON=true;
const LD3={k:'',s:null,on:false,sel:-2};
const ld3Key=()=>HC.key+'|'+innerWidth+'x'+innerHeight;
{const f=hcFit;hcFit=function(){const hc=document.querySelector('.hc'),arc=document.getElementById('hcArc');if(!LD3_ON||!hc||!arc)return f.apply(this,arguments);
 const k=ld3Key();if(LD3.k!==k){LD3.k=k;LD3.s=null;LD3.on=false;LD3.sel=HC.sel}
 if(LD3.on&&LD3.s){const s=LD3.s;hc.dataset.ch0=s.ch0;hc.classList.toggle('tight',s.tight);hc.style.minHeight=s.mh;hc.style.setProperty('--ch',s.ch);hc.style.setProperty('--cw',s.cw);arc.style.flex='none';arc.style.height=s.h+'px';return}
 arc.style.flex=arc.style.height='';const r=f.apply(this,arguments);if(arc.offsetHeight)LD3.s={ch0:hc.dataset.ch0,tight:hc.classList.contains('tight'),mh:hc.style.minHeight,ch:hc.style.getPropertyValue('--ch'),cw:hc.style.getPropertyValue('--cw'),h:parseFloat(getComputedStyle(arc).height)};return r}}
/* 손을 댔는지: 처음 고른 상태에서 달라졌거나, 확정을 묻는 중이거나, 투표한 뒤 */
{const f=hcUpdate;hcUpdate=function(){if(LD3_ON&&LD3.s&&!LD3.on&&LD3.k===ld3Key()&&(HC.sel!==LD3.sel||HC.confirm||HC.voted)){LD3.on=true;hcFit()}return f.apply(this,arguments)}}
{const f=ld2More;ld2More=function(arc,n){const b=LD3_ON&&HC.voted&&arc.closest('.hc')?.querySelector('.ld2-m');if(b){b.style.visibility='hidden';return}const r=f.apply(this,arguments),m=arc.closest('.hc')?.querySelector('.ld2-m');if(m)m.style.visibility='';return r}}
/* 안내 한 줄: 투표 뒤에는 CAST!가 이미 알려 주므로 배우 페이지 가는 길만 */
{const f=hcHint;hcHint=function(r,cs){const h=f.apply(this,arguments),k=h.indexOf('<br>');return LD3_ON&&cs&&ld2On(cs.length)&&k>=0?(HC.voted?h.slice(k+4)||h.slice(0,k):h.slice(0,k)):h}}
