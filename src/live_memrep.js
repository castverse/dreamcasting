/* @load 20261223-2350 글 신고(12/23). 세상을 떠난 배우에 관한 글은 신고 1건, 그 밖의 글은 3건이면 숨김(서버 469 post_report, 건수는 app_config post_report).
   지우지 않고 숨기며 admin.html "오류 신고" 탭에서 되살림. 규칙 docs/rules/2026-12-23-memorial-basics.md */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act="postrep"]');if(!b)return;e.preventDefault();if(needLogin())return;
 if(!confirmSoft(b,'이 글을 신고할까요?','한 번 더 누르면 신고해요'))return;const k=b.dataset.k,id=+b.dataset.id;b.disabled=true;
 try{const r=await rpc('post_report',{p_kind:k,p_id:id,p_why:null});toast(r&&r.hidden?'신고했어요. 이 글을 숨겼어요':'신고했어요. 확인해 볼게요');b.textContent='신고함';try{track('post_report',{m:{k,hid:!!(r&&r.hidden)}})}catch(x){}
  if(!r||!r.hidden)return;
  if(k==='fan'){FT.posts=FT.posts.filter(x=>+x.id!==id&&+x.parent_id!==id);ftPaint()}
  else{if(typeof D!=='undefined'&&D&&D.comments){D.comments=D.comments.filter(x=>+x.id!==id&&+x.parent_id!==id);renderTFeed()}if(TALK.thread&&TALK.open){TALK.thread=TALK.thread.filter(x=>+x.id!==id&&+x.parent_id!==id);renderTalk()}}
 }catch(x){b.disabled=false;b.textContent='신고';toast(errMsg(x))}});
