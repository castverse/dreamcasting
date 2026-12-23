/* @load 20261223-0030 운영자 입구 (12/22 David: "운영자인 내가 어디서 검수를 할 수 있지?") */
/* 나 탭 명함의 톱니 옆 "운영" 버튼과 톱니 시트 맨 위 버튼. 운영자(profiles.is_admin)에게만 보이고, 숫자는 승인을 기다리는 팬 광고 수.
   누르면 운영 화면의 팬 광고 탭(admin.html#fad). 권한은 서버 admin_check()가 다시 확인하므로 여기서 숨기는 것은 화면 정리일 뿐 */
const OPS_URL='/admin.html#fad',OPS={n:null,at:0};
const opsOn=()=>!!(USER&&PROF&&PROF.is_admin);
const opsLb=()=>OPS.n?`팬 광고 검수 ${OPS.n}건`:'운영 화면';
async function opsLoad(){if(!opsOn()||Date.now()-OPS.at<60000)return;OPS.at=Date.now();
 try{const L=await rpc('admin_ad_list',{p_status:'wait'});OPS.n=(L||[]).filter(x=>x.bids>0).length;opsPaint()}catch(e){}}
function opsPaint(){const g=document.querySelector('.pg.user .c2me .me-gear');let b=document.querySelector('.pg.user .ops-b');
 if(!g||!opsOn()){if(b)b.remove();return}
 if(!b){g.insertAdjacentHTML('beforebegin',`<a class="ops-b" href="${OPS_URL}"></a>`);b=g.previousElementSibling}
 const h='운영'+(OPS.n?`<i>${OPS.n}</i>`:'');if(b._h!==h){b._h=h;b.innerHTML=h;b.setAttribute('aria-label',opsLb())}}
{let q=0;new MutationObserver(()=>{if(q||!opsOn())return;q=requestAnimationFrame(()=>{q=0;if(document.querySelector('.pg.user .me-gear')){opsPaint();opsLoad()}})}).observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.querySelector('.ops-b')){OPS.at=0;opsLoad()}});/* 검수하고 돌아오면 숫자를 다시 받음 */
 const f=dSheet;dSheet=function(t,h){if(t==='설정'&&opsOn()&&typeof h==='string')h=h.replace('<div class="me-set">',`<div class="me-set"><a class="b ops-l" href="${OPS_URL}">${opsLb()}</a>`);return f.call(this,t,h)}}
