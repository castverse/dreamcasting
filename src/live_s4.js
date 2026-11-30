/* ===== 화제 캐스팅과 콘셉트 포스터 =====
   SNS에서 화제가 된 가상 캐스팅(예: AI 이미지)을 광장 판으로 받아 투표로 이어 감. 실존 배우 얼굴 합성은 하지 않고, 포스터는 실루엣과 크레딧만.
   포스터 공유: 화면의 SVG 포스터를 PNG로 바꿔 공유 시트(2단계)로 보냄. 하단에 "실제 캐스팅 소식이 아니에요" 문구 고정 */
async function s4DataUrl(u){try{const r=await fetch(u,{mode:'cors'});if(!r.ok)return '';const b=await r.blob();return await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>ok('');f.readAsDataURL(b)})}catch(e){return ''}}
async function s4PosterCanvas(svg){let x=new XMLSerializer().serializeToString(svg);
 const im=svg.querySelector('image');if(im){const u=im.getAttribute('href');const d=u&&!u.startsWith('data:')?await s4DataUrl(u):u;x=d?x.split(u).join(d):x.replace(/<image[^>]*\/>/,'')}
 if(!/xmlns=/.test(x))x=x.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
 const img=new Image();const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(x);
 await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
 const W=1080,H=1620,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.drawImage(img,0,0,W,H);return cv}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="s4pshare"]');if(!b)return;e.preventDefault();e.stopPropagation();
 const svg=document.querySelector('#poster .pfig svg');if(!svg){toast('포스터를 찾지 못했어요');return}
 try{const cv=await s4PosterCanvas(svg);const t=typeof topic==='function'?topic():null;shOpen('poster',{canvas:cv,title:t?t.title:''});track('poster_share_open',{m:{st:typeof PSTYLE!=='undefined'?PSTYLE:''}})}
 catch(x){console.error(x);toast('포스터 이미지를 만들지 못했어요')}},true);
/* 포스터 버튼은 시트(팀 칸)에 있고 포스터는 정보 칸에 그려져서 눌러도 안 보이던 문제: 정보 칸으로 옮겨 보여 줌 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="poster"]');if(!b)return;setTimeout(()=>{if(typeof setTTab==='function'&&$('#poster')&&$('#poster').closest('.tpane'))setTTab('info');const p=$('#poster');if(p)p.scrollIntoView({behavior:'smooth',block:'start'})},0)});
