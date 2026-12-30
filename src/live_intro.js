/* @load 20261230-1700 1분 소개(시안 67번, 12/29 David "준비만 해둬"). 모두에게 꺼 둠.
   켜기 INTRO_ON=true: 첫 리포트를 끝낸 사람에게 한 번(localStorage dc_intro), 리포트와 첫 화면 사이에 나옴.
   한 기기에서 미리 보기: ?intro=1 (그 화면에서만, 기록을 남기지 않음). 본문은 assets/intro/에 있고 켜졌을 때만 내려받음. 규칙 docs/rules/2026-12-30-intro.md */
const INTRO_ON=false;
const inPv=/[?&]intro=1\b/.test(location.search);
/* 내가 방금 고른 작품의 포스터(도감 장면)와, 없을 때 보여 줄 열린 투표의 포스터 */
function inPosters(){const T=[...(typeof DECK!=='undefined'&&DECK||[]),...(typeof TOPICS!=='undefined'&&TOPICS||[])],po=t=>{try{const u=typeof tPoster==='function'&&tPoster(t)||t.poster||t.vposter||'';return /^https:\/\/|^\//.test(u)?u:''}catch(e){return ''}},uq=a=>[...new Set(a.filter(Boolean))];
 const log=typeof dn9Log==='function'?dn9Log().slice(-6):[];return{n:log.length,mine:uq(log.map(x=>{const t=T.find(t=>(t.roles||[]).some(r=>+r.id===+x.r));return t&&po(t)})),sample:uq(T.map(po)).slice(0,6)}}
function inLoad(){return new Promise((ok,no)=>{if(window.cvIntro)return ok();const l=document.createElement('link');l.rel='stylesheet';l.href='/assets/intro/intro.css';const s=document.createElement('script');s.src='/assets/intro/intro.js';let n=0;const d=()=>{if(++n===2)ok()};l.onload=s.onload=d;l.onerror=s.onerror=no;document.head.append(l,s);setTimeout(no,4000)})}
/* 못 받아도 원래 길로 이어짐 */
async function inShow(pv){try{await inLoad();return await window.cvIntro({...inPosters(),track:!pv&&typeof track==='function'?track:null})}catch(e){return 'skip'}}
if(INTRO_ON&&typeof fstAnchor==='function'){const fa=fstAnchor;fstAnchor=async function(){let w='';try{if(!localStorage.dc_intro){localStorage.dc_intro='1';w=await inShow()}}catch(e){}
  const r=await fa.apply(this,arguments);if(w==='fav')setTimeout(()=>{const a=document.querySelector('.tabbar a[href="#fav"],a[href="#fav"]');if(a){fstClose();a.click()}},60);return r}}
if(inPv)setTimeout(()=>inShow(1),5000);
