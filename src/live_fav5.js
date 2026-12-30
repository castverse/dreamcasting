/* @load 20261226-0830 내 최애 다섯 화면(12/26 David, 시안 49번, docs/rules/2026-12-26-fav-five.md)
   최애가 배우든 작품이든 같은 순서: 지금(소식), 상상(배역 하나), 함께(다른 팬), 깊이(배역들), 간직(내 기록), 그 뒤에 가끔 닮은 최애 하나
   12/27 David: 데스크탑과 휴대폰 모두에게 엶. 끄기 ?fav=0(기기에 기억), 다시 켜기 ?fav=1, 모두 끄기 F5_ON=false. 데스크탑 모양은 live_desk.js dtFavHTML */
var F5_ON=true;
const F5={on:(()=>{try{const q=new URLSearchParams(location.search).get('fav');if(q==='1')localStorage.setItem('dc_f5','1');if(q==='0')localStorage.setItem('dc_f5','0');return F5_ON&&localStorage.getItem('dc_f5')!=='0'}catch(e){return F5_ON}})(),nm:{},
 cur:null,home:null,st:{},pos:{},ph:{},raw:0,q:0};
const f5El=()=>RT.k==='fav'?document.querySelector('#rtRoot.f5'):null;
const f5Id=x=>x?x.k+':'+x.ref:'';
/* "도깨비 / 김신"처럼 이름이 둘이면 작품 제목과 같은 쪽을 빼고 첫 이름 */
function f5Ch(r){const L=String(r.ch||'').split(/\s*\/\s*/).filter(Boolean),s=x=>x.replace(/\s/g,'');return chS((L.length>1?L.find(x=>s(x)!==s(String(r.t||''))):L[0])||r.ch||'')}
const f5Nm=n=>{const s=dnS(n);return typeof chS==='function'&&!/[가-힣]/.test(s)?chS(typeof dispName==='function'?dispName(n):n):s};
const f5Img=(u,c,al)=>u?`<img class="nc-keep ${c||''}" src="${esc(u)}" alt="${esc(al||'')}" decoding="async">`:`<span class="f5-no ${c||''}"></span>`;
const f5Po=(p,w)=>p?(/^https?:/.test(p)?p:`https://image.tmdb.org/t/p/${w||'w780'}${p}`):'';
const f5Btn=(t,a,o)=>`<button type="button" class="f5-b" data-f5="${a}"${Object.entries(o||{}).map(([k,v])=>` data-${k}="${esc(String(v))}"`).join('')}>${esc(t)}</button>`;
const f5Lk=(t,a,o)=>f5Btn(t,a,o).replace('f5-b"','f5-l"');
/* 내 최애 목록: 배우와 판이 있는 작품은 앱의 내 최애 그대로, 아직 판이 없는 작품은 이 기기에만(dc_f5w) */
function f5Own(){try{return JSON.parse(localStorage.getItem('dc_f5w')||'[]')}catch(e){return []}}
function f5List(){return [...favAll().filter(x=>x.label&&x.ref),...f5Own().map(x=>({k:'w',ref:x.ref,label:x.label,at:x.at}))].sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||(b.at||0)-(a.at||0)).slice(0,12)}
function f5Has(x){return f5List().some(y=>f5Id(y)===f5Id(x)||(x.key&&y.k==='w'&&F5.st[f5Id(y)]&&F5.st[f5Id(y)].d&&F5.st[f5Id(y)].d.key===x.key))}
function f5Add(x){if(x.k==='a'||!/^(tv|movie):/.test(x.ref)){favAdd(x.k,x.ref,x.label);return}
 try{localStorage.setItem('dc_f5w',JSON.stringify([{ref:x.ref,label:x.label,at:Date.now()},...f5Own().filter(y=>y.ref!==x.ref)].slice(0,20)))}catch(e){}}
function f5S(x){const k=f5Id(x);return F5.st[k]||(F5.st[k]={r:0,c:{},o:0,f:0,v:{},n:0,last:null})}

async function f5Load(x,force){const s=f5S(x);if(s.d&&!force)return s;if(s.p)return s.p;
 return s.p=(async()=>{try{const d=await rpc('fan_home',{p_k:x.k,p_ref:String(x.ref),p_sid:SID||null});s.d=d||null;s.err=!d;
  if(d){const nw=await rpc('news_feed',{lim:8,k:null,who:d.who||[]}).catch(()=>[]);s.nw=(nw||[]).filter(n=>n.kind!=='incident');
   const T=d.today||[];s.r=0;const nm=[...(d.who||[]),...T.slice(0,2).flatMap(r=>(r.cands||[]).slice(0,4).map(c=>c.name)),...(d.mine||[]).map(m=>m.name),...((d.others||[]).flat()).map(m=>m&&m.name),x.k==='a'&&d.near?d.near.name:''].filter(Boolean);
   await loadNames([...new Set(nm)]).catch(()=>{});if(F6_ON)f6Load(x,d).catch(()=>{});else if(x.k==='a'&&!d.died)f5Photos(x,d)}}
  catch(e){s.err=true}s.p=null;return s})()}
/* 같은 배우의 다른 사진: 화면마다 다른 얼굴로. 대표 사진 먼저, TMDB 인물 사진(pimg)의 세로 사진 다음 */
async function f5Photos(x,d){const id=d.roles&&d.roles[0]&&d.roles[0].rp;if(!id||F5.ph[x.ref])return;F5.ph[x.ref]=[];
 try{const r=await sb.functions.invoke('pimg',{body:{ids:[+id]}}),L=(r.data&&r.data[String(id)])||[],m=pfPath(c2Ph(d.label));
  F5.ph[x.ref]=L.filter(p=>p.p&&p.h>=900&&p.h>p.w&&p.p!==m).slice(0,2).map(p=>'https://image.tmdb.org/t/p/h632'+p.p);if(F5.ph[x.ref].length)f5Paint()}catch(e){}}
function f5Face(x,d,i){const o=F6_ON&&F6.ph[String(x.ref)],L=[o&&o.m?f6U('/'+o.m):c2Ph(d.label),...(o?o.P.map(p=>f6U(p)):F5.ph[x.ref]||[])].filter(Boolean);return L[i%Math.max(1,L.length)]||''}

/* ---------- 화면 하나씩 ---------- */
function f5Sec(k,hero,h,p,b,ex){return `<section class="f5-s" data-s="${k}"><div class="f5-h">${hero}</div>${ex||''}<div class="f5-t"><h2${String(h).replace(/<[^>]+>/g,'').length>24?' class="sm"':''}>${h}</h2>${p?`<p>${p}</p>`:''}</div><div class="f5-bs">${b||''}</div></section>`}
function f5Collage(L){const n=Math.min(4,L.length);return `<div class="f5-co n${n}">${L.slice(0,4).map(m=>f5Img(c2Ph(m.name),'',dnS(m.name))).join('')}</div>`}
const f5Pairs=L=>L.map(m=>`${esc(f5Ch(m))} ${esc(f5Nm(m.name))}`).join(', ');
const F5_N=['','한','두','세','네','다섯'];
function f5News(x,d,s){const n=s.nw&&s.nw[s.n%s.nw.length];if(!n)return '';const who=x.k==='w'?((n.names||[]).find(y=>(d.who||[]).includes(y))||d.who[0]):d.label;
 const g=F6_ON&&f6NwPics(x,s,d,(F6.st[d.key]||{}).L,1)[s.n%s.nw.length];return f5Sec('now',f5Img(g?g.u:x.k==='w'?c2Ph(who):f5Face(x,d,0),'',g&&g.t?`《${g.t}》`:dnS(g&&g.nm||who)),esc(n.title),esc([x.k==='w'?f5Nm(who):'',n.source||'',n.pub?tk2Ago(n.pub):''].filter(Boolean).join(', ')),f5Btn('소식 보기','news')+(s.nw.length>1?f5Btn('다른 소식','newsnx'):''))}
function f5If(x,d,s){if(d.died)return '';const T=d.today||[],r=T[s.r],done=!r||!Object.keys(r).length;
 const back=s.last?f5Lk('방금 답 바꾸기','redo'):'';
 if(done){const m=(d.mine||[]).length;return f5Sec('if',x.k==='a'?f5Img(f5Face(x,d,1),'',d.label):f5Img(f5Po(d.po),'po',d.label),T.length?'오늘 배역은 <br>모두 골랐어요':'맡길 배역을 <br>찾는 중이에요',T.length?(x.k==='a'?'내일 새 배역이 와요':'배역마다 언제든 다시 고를 수 있어요'):'어울릴 배역을 찾으면 여기에 올려 드려요. 그동안 캐스팅에서 배역을 골라 보세요.',(T.length?'':f5Btn('캐스팅하러 가기','f6go'))+(m?f5Btn(x.k==='a'?'맡긴 배역 보기':`내가 만든 ${d.label} 보기`,'to',{to:'keep'}):'')+back)}
 const ch=f5Ch(r);
 if(x.k==='a')return f5Sec('if',f5Img(f5Face(x,d,1),'',d.label),`${esc(jj(ch,'이','가'))} <br>${esc(jj(f5Nm(d.label),'이었다면','였다면'))}?`,`<button type="button" class="f5-w" data-f5="side" data-k="w" data-ref="${esc(r.key)}" data-l="${esc(r.t)}">《${esc(r.t)}》 보러 가기 ›</button>`,f5Btn('어울려요','yes')+f5Btn('글쎄요','no')+back,`<div class="f5-po">${f5Img(f5Po(r.po,'w342'),'',r.t)}</div>`);
 const C=r.cands||[],c=s.pick&&s.pick.rp===r.rp?s.pick:C[(s.c[r.rp]||0)%Math.max(1,C.length)];if(!c)return '';
 return f5Sec('if',f5Img(c2Ph(c.name),'',dnS(c.name)),`${esc(jj(ch,'이','가'))} <br>${esc(jj(f5Nm(c.name),'이었다면','였다면'))}?`,r.op?`<button type="button" class="f5-w" data-f5="side" data-k="a" data-ref="${r.op}" data-l="${esc(r.o)}">원작에서는 ${esc(f5Nm(r.o))} ›</button>`:`원작에서는 ${esc(r.o)}`,f5Btn('어울려요','yes')+f5Btn('다른 배우','nope')+f5Lk('직접 찾기','find')+back)}
function f5With(x,d,s){if(d.died)return '';const V=s.f6v||[],w=V.length&&V[s.f6i%V.length];
 if(w){const c=f6Cmp(w);return f5Sec('with',f5Img(c2Ph(w.nm),'',dnS(w.nm)),c.h,c.p,(V.length>1?f5Btn('다른 배역 비교','f6nx'):'')+((s.f6o||[]).length?f5Btn('다른 배역 고르기','f6go'):''))}
 const O=d.others||[],me=(d.mine||[]).length||s.ans,face=()=>x.k==='a'?f5Img(f5Face(x,d,2),'',d.label):f5Img(f5Po(d.po),'po',d.label);
 if(!me)return f5Sec('with',face(),'다른 팬은 <br>어떻게 골랐을까요?',f6Ask(x,d),f5Btn('캐스팅하러 가기','f6go'));
 if(!O.length)return f5Sec('with',face(),`${esc(jj(f5Nm(d.label),'을','를'))} <br>가장 먼저 상상한 팬`,'아직 비교할 다른 팬이 없어요. '+f6Ask(x,d),f5Btn('캐스팅하러 가기','f6go'));
 const o=O[s.o%O.length],nx=O.length>1?f5Btn('다른 팬 보기','onx'):'';
 if(x.k==='a')return f5Sec('with',f5Img(o.pic||f5Po(o.po),o.pic?'':'po',o.t),`다른 팬은 <br>${esc(jj(f5Ch(o),'을','를'))} 맡겼어요`,`《${esc(o.t)}》`,f5Btn('나도 맡기기','me2')+nx);
 return f5Sec('with',f5Collage(o),`다른 팬이 만든 <br>${esc(d.label)}`,f5Pairs(o.slice(0,5)),nx||f5Btn('나도 이어서 만들기','to',{to:'if'}))}
function f5Deep(x,d,s){const R=(d.roles||[]).slice(0,12);if(!R.length)return '';const r=R[s.f%R.length],ch=f5Ch(r),v=s.v[r.key+r.rp],Q=x.k==='w',onm=f5Nm(r.o);
 const row=`<nav class="f5-rs" aria-label="배역 고르기">${R.map((y,i)=>`<button type="button" data-f5="role" data-i="${i}" class="${i===s.f?'on':''}"${i===s.f?' aria-current="true"':''}>${esc(f5Ch(y))}</button>`).join('')}</nav>`;
 const hero=r.pic?f5Img(r.pic,'pic',ch):Q?f5Img(c2Ph(r.o),'',onm):d.died?f5Img(f5Face(x,d,0),'',d.label):f5Img(f5Po(r.po),'po',r.t);
 if(!v||v.wait)return f5Sec('deep',hero,`${esc(ch)}의 무엇이 <br>가장 좋았어요?`,Q?'':`《${esc(r.t)}》`,['ch','act','duo'].map((k,i)=>f5Btn([`${ch}${/[가-힣]$/.test(ch)?(jj(ch,'이라는','라는').slice(ch.length)):' 이라는'} 인물`,`${onm}의 연기`,'상대역과의 호흡'][i],'like',{v:k})).join(''),row).replace('class="f5-s"','class="f5-s q"');
 const L=v.l||[],again=f5Lk('다르게 답하기','relike');
 if(v.v==='act'){const own=x.k==='a',a={k:'a',ref:String(r.op||''),label:r.o};
  return f5Sec('deep',f5Img(own?f5Face(x,d,2):c2Ph(r.o),'',onm),`그럼 ${esc(jj(onm,'을','를'))} <br>더 볼까요?`,L.length?L.map(y=>`<button type="button" class="f5-w" data-f5="work" data-key="${esc(y.key)}">《${esc(y.t)}》 ${esc(f5Ch(y))} ›</button>`).join(''):'',(own?f5Btn('출연작 모두 보기','page'):r.op?(f5Has(a)?f5Btn(`${onm} 보러 가기`,'side',{k:'a',ref:a.ref,l:a.label}):f5Btn(`${onm}도 내 최애로`,'addrole',{ref:a.ref,l:a.label})):'')+again,row)}
 if(v.v==='ch'){const y=L[0];if(!y)return f5Sec('deep',hero,`${esc(ch)}, <br>기억해 둘게요`,'닮은 배역을 찾으면 알려 드려요',again,row);
  return f5Sec('deep',f5Img(y.pic||f5Po(y.po),y.pic?'pic':'po',y.t),`${esc(jj(ch,'이','가'))} 좋다면 <br>${esc(f5Ch(y))}도 만나 봐요`,`《${esc(y.t)}》, ${esc(f5Nm(y.o))}`,f5Btn(`${f5Ch(y)} 만나기`,'side',{k:'w',ref:y.key,l:y.t,rp:y.rp})+again,row)}
 const o=v.o||{},y=L[0],two=`<div class="f5-co n2">${f5Img(Q?c2Ph(o.o):c2Ph(o.o),'',o.o)}${f5Img(c2Ph(r.o),'',onm)}</div>`;
 return y?f5Sec('deep',two,`${esc(f5Nm(o.o))}, ${esc(jj(onm,'이','가'))} <br>또 만난 작품이 있어요`,`《${esc(y.t)}》`,f5Btn('작품 보기','work',{key:y.key})+again,row)
  :f5Sec('deep',two,`${esc(jj(f5Ch(o),'과','와'))} ${esc(ch)}, <br>새로 짝지어 봐요`,'두 사람이 함께 나온 작품은 아직 이것뿐이에요',f5Btn('새 짝 찾기',Q?'pair':'side',Q?{rp:o.rp}:{k:'w',ref:r.key,l:r.t,rp:o.rp,to:'if'})+again,row)}
function f5Keep(x,d,s){const M=d.mine||[];if(d.died&&!M.length)return '';const n=M.length;
 if(!n)return f5Sec('keep',x.k==='a'?f5Img(f5Face(x,d,0),'',d.label):f5Img(f5Po(d.po),'po',d.label),x.k==='a'?`${esc(f5Nm(d.label))}에게 맡긴 배역이 <br>여기 모여요`:`내가 만든 <br>${esc(d.label)}, 첫 배역부터`,'상상 화면에서 배역을 고르면 여기에 차곡차곡 모여요',f5Btn('첫 배역 고르기','to',{to:'if'}));
 if(x.k==='w')return f5Sec('keep',f5Collage(M),`내가 만든 ${esc(d.label)}, <br>${F5_N[Math.min(5,n)]} 명이 모였어요`,f5Pairs(M),f5Btn((d.today||[]).some(r=>!M.some(m=>m.rp===r.rp))?'남은 배역 고르기':'다시 고르기','more'));
 return f5Sec('keep',f5Img(f5Face(x,d,0),'',d.label),`${esc(f5Nm(d.label))}에게 맡긴 <br>배역 <b class="f5-n">${n}</b>개`,`<span class="f5-st">${M.slice(0,8).map(m=>`<button type="button" data-f5="work" data-key="${esc(m.key)}" aria-label="${esc(m.t)}">${f5Img(f5Po(m.po,'w342'),'',m.t)}<small>${esc(f5Ch(m))}</small></button>`).join('')}</span>`,(d.today||[])[s.r]?f5Btn('배역 더 맡기기','to',{to:'if'}):'')}
/* 닮은 최애는 다섯 화면을 다 본 뒤 가끔 하나만: 내 답이 하나라도 있을 때, 다음에요를 누르면 7일 쉼 */
function f5NearOk(x,d){if(!d.near||F5.cur!==F5.home&&f5Id(F5.cur)!==f5Id(F5.home)||!(d.mine||[]).length)return false;const n=d.near;if(f5Has(x.k==='a'?{k:'a',ref:String(n.id)}:{k:'w',ref:n.key,key:n.key}))return false;try{return Date.now()-(+(JSON.parse(localStorage.getItem('dc_f5no')||'{}')[f5Id(x)])||0)>7*864e5}catch(e){return true}}
const F5_G={'Sci-Fi & Fantasy':'판타지','Action & Adventure':'액션','War & Politics':'시대극'};
function f5Near(x,d){if(!f5NearOk(x,d))return '';const n=d.near,a=x.k==='a',t=a?f5Nm(n.name):n.t,g=[...new Set((n.g||[]).map(y=>F5_G[y]||y))].slice(0,2);
 return f5Sec('near',a?f5Img(c2Ph(n.name),'',n.name):f5Img(f5Po(n.po),'po',n.t),`${esc(jj(f5Nm(d.label),'을','를'))} 좋아하면 <br>${esc(t)}도 잠깐`,a?'맡아 온 배역의 결이 비슷해요':g.length?`${esc(g.length>1?jj(g[0],'과','와')+' '+jj(g[1],'이','가'):jj(g[0],'이','가'))} 있는 작품이에요`:'같은 결의 작품이에요',f5Btn('만나 볼래요','side',{k:x.k,ref:a?n.id:n.key,l:a?n.name:n.t})+f5Btn('다음에요','later'))}

/* ---------- 그리기 ---------- */
function f5Top(){const L=f5List(),c=F5.cur,vis=c&&!L.some(y=>f5Id(y)===f5Id(c));
 if(F5.back&&c&&f5Id(F5.back)!==f5Id(c))return `<div class="f5-top v"><button type="button" data-f5="back">‹ ${esc(f5Nm(F5.back.label))}</button><b>${esc(f5Nm(c.label))}</b>${vis&&!f5Has({...c,key:c.ref})?`<button type="button" class="f5-ad" data-f5="addcur">내 최애로</button>`:''}</div>`;
 return `<div class="f5-top">${L.map(y=>`<button type="button" data-f5="fav" data-id="${esc(f5Id(y))}" class="${c&&f5Id(y)===f5Id(c)?'on':''}"${c&&f5Id(y)===f5Id(c)?' aria-current="true"':''}>${esc(f5Nm(y.label))}</button>`).join('')}<button type="button" class="pl" data-f5="add" aria-label="최애 더하기">+</button></div>`}
function f5Paint(to){const el=f5El();if(!el)return;const x=F5.cur;
 if(!x){el.innerHTML='<div class="f5-sc"><section class="f5-s e"><div class="f5-t"><h2>누구를, 어떤 작품을 <br>가장 좋아하세요?</h2><p>하나만 알려 주시면 그 최애로 이 화면을 채워요</p></div><div class="f5-bs">'+f5Btn('내 최애 고르기','add')+'</div></section></div>';return}
 const s=f5S(x),d=s.d;let sc=el.querySelector('.f5-sc');const keep=sc&&sc.dataset.id===f5Id(x)?f5At():null;
 const B=d?[f5News(x,d,s),f5If(x,d,s),f5With(x,d,s),f5Deep(x,d,s),f5Keep(x,d,s),f5Near(x,d)].filter(Boolean):[`<section class="f5-s e"><div class="f5-t"><h2>${s.err?`${esc(f5Nm(x.label))} 이야기를 <br>아직 준비하지 못했어요`:esc(f5Nm(x.label))}</h2><p>${s.err?'다른 최애를 먼저 볼까요?':'불러오는 중이에요'}</p></div><div class="f5-bs">${s.err?f5Btn('다른 최애 찾기','add'):''}</div></section>`];
 const h=f5Top()+`<div class="f5-sc" data-id="${esc(f5Id(x))}" tabindex="0" aria-label="${esc(x.label)}, 위로 밀어 보기">${B.join('')}</div>${d?`<div class="f5-dt" aria-hidden="true">${B.map(()=>'<i></i>').join('')}</div>`:''}`;
 if(el._h===h&&!to)return;const lf=el.querySelector('.f5-rs'),lx=lf?lf.scrollLeft:0,tx=(el.querySelector('.f5-top')||{}).scrollLeft||0;el.innerHTML=h;el._h=h;sc=el.querySelector('.f5-sc');
 const g=to||keep||F5.pos[f5Id(x)]||f5First(s);const go=sc.querySelector(`[data-s="${g}"]`)||sc.querySelector('[data-s]');if(go)sc.scrollTop=go.offsetTop;
 const nf=el.querySelector('.f5-rs');if(nf)nf.scrollLeft=lx;const nt=el.querySelector('.f5-top');if(nt)nt.scrollLeft=tx;
 sc.addEventListener('scroll',f5Dots,{passive:true});f5Dots()}
/* 이틀 안에 새 소식이 없으면 상상부터 */
function f5First(s){const n=s.nw&&s.nw[0];return n&&n.pub&&Date.now()-new Date(n.pub)<2*864e5?'now':'if'}
function f5At(){const sc=document.querySelector('#rtRoot .f5-sc');if(!sc)return null;const L=[...sc.querySelectorAll('[data-s]')];if(!L.length)return null;return L.reduce((a,b)=>Math.abs(b.offsetTop-sc.scrollTop)<Math.abs(a.offsetTop-sc.scrollTop)?b:a).dataset.s}
function f5Dots(){const el=f5El();if(!el||!F5.cur)return;const a=f5At(),L=[...el.querySelectorAll('.f5-sc [data-s]')];if(!a)return;F5.pos[f5Id(F5.cur)]=a;el.querySelectorAll('.f5-dt i').forEach((i,n)=>i.classList.toggle('on',L[n]&&L[n].dataset.s===a));
 const k=f5Id(F5.cur)+a;if(F5.seen!==k){F5.seen=k;try{track('fav5_view',{m:{k:F5.cur.k,s:a}})}catch(e){}}}
function f5Go(s){const sc=document.querySelector('#rtRoot .f5-sc'),t=sc&&sc.querySelector(`[data-s="${s}"]`);if(t)sc.scrollTo({top:t.offsetTop,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
async function f5Open(x,to,side){if(side){if(!F5.back||f5Id(F5.back)===f5Id(x))F5.back=F5.cur}else{F5.back=null;F5.home=x}
 F5.cur=x;F5.nm[f5Id(x)]=x;f5Paint(to);const s=await f5Load(x);if(side&&side.rp&&s.d){const i=(s.d.roles||[]).findIndex(r=>r.rp==side.rp);if(i>=0)s.f=i;const j=(s.d.today||[]).findIndex(r=>r.rp==side.rp);if(to==='if'&&j>=0)s.r=j}
 if(F5.cur===x)f5Paint(to||F5.pos[f5Id(x)]||f5First(s))}
function f5Show(why){if(!F5.on||rtLocked())return false;if(typeof arcHide==='function')arcHide();let el=document.getElementById('rtRoot');if(!el){document.body.insertAdjacentHTML('beforeend','<section id="rtRoot"></section>');el=document.getElementById('rtRoot')}
 el.className='f5';el.dataset.k='fav';el.setAttribute('aria-label','내 최애');el._lines=[];el._h='';el.innerHTML='';RT.k='fav';clearInterval(RT.tk);document.documentElement.classList.add('rt-on');document.body.classList.add('rt-on');
 const L=f5List();if(!F5.cur&&L.length)F5.home=F5.cur=L[0];renderTabbar();try{track('root_view',{m:{k:'fav',why:why||''}})}catch(e){}
 if(F5.cur)f5Open(F5.cur,null,F5.back?{}:null);else f5Paint();return true}
const f5Put=(m,r,pid,ok)=>rpc('fan_cast_put',{p_m:m,p_key:r.key,p_rp:r.rp,p_pid:+pid,p_ok:ok,p_sid:SID||null}).catch(e=>{toast(e&&e.message||'잠시 후 다시 골라 주세요');return null});

/* ---------- 누르기 ---------- */
async function f5Answer(ok){const x=F5.cur,s=f5S(x),d=s.d,r=d.today[s.r];if(!r||s.busy)return;const a=x.k==='a',c=a?null:(s.pick&&s.pick.rp===r.rp?s.pick:(r.cands||[])[(s.c[r.rp]||0)%Math.max(1,(r.cands||[]).length)]);if(!a&&!c)return;s.busy=1;
 const q=await f5Put(x.k,r,a?d.ref:c.id,ok);s.busy=0;if(!q)return;try{track('fav5_cast',{m:{k:x.k,ok:ok?1:0}})}catch(e){}
 d.mine=(d.mine||[]).filter(m=>!(m.key===r.key&&m.rp===r.rp));if(ok)d.mine.unshift(a?r:{...r,pid:c.id,name:c.name});if(!a)d.mine.sort((p,o)=>p.ord-o.ord);
 s.ans=1;s.last={r,i:s.r};s.pick=null;s.r++;
 if(!a){while(d.today[s.r]&&d.mine.some(m=>m.rp===d.today[s.r].rp))s.r++}
 const nx=d.today[s.r];if(!a&&nx)await Promise.race([loadNames((nx.cands||[]).slice(0,4).map(y=>y.name)).catch(()=>{}),new Promise(z=>setTimeout(z,900))]);
 f5Paint();const h=document.querySelector('#rtRoot [data-s="if"]');if(h)h.classList.add('in')}
async function f5Click(b,e){const a=b.dataset.f5,x=F5.cur,s=x&&f5S(x),d=s&&s.d;
 if(a==='add'){f5Find(null);return}if(a==='fav'){const y=f5List().find(z=>f5Id(z)===b.dataset.id);if(y)f5Open(y,x&&f5Id(x)===f5Id(y)?null:F5.pos[f5Id(y)]);return}
 if(a==='back'){const y=F5.back;F5.back=null;F5.home=y;F5.cur=y;f5Paint(F5.pos[f5Id(y)]);return}
 if(a==='addcur'){f5Add(x);toast(`${f5Nm(x.label)}, 내 최애에 담았어요`);F5.back=null;F5.home=x;f5Paint(f5At());return}
 if(!d)return;
 if(a==='to'){if(b.dataset.to==='if'&&!d.today[s.r]&&x.k==='w'){f5Click({dataset:{f5:'more'}});return}f5Go(b.dataset.to);return}
 if(a==='f6go'){f6Go(x,'m');return}if(a==='f6nx'){s.f6i++;f5Paint();return}
 if(a==='news'){const n=s.nw[s.n%s.nw.length];nwSheet(n);return}if(a==='newsnx'){s.n++;f5Paint();return}
 if(a==='yes'||a==='no'){f5Answer(a==='yes');return}
 if(a==='nope'){const r=d.today[s.r];s.pick=null;s.c[r.rp]=(s.c[r.rp]||0)+1;const n=(r.cands||[]).length;loadNames((r.cands||[]).map(c=>c.name)).then(()=>{if(F5.cur===x)f5Paint()}).catch(()=>{});if(n&&s.c[r.rp]%n===0)toast('처음 배우부터 다시 보여 드려요');f5Paint();return}
 if(a==='redo'){s.r=s.last.i;s.last=null;f5Paint();return}
 if(a==='find'){f5Find(d.today[s.r]);return}
 if(a==='onx'){s.o++;f5Paint();return}
 if(a==='me2'){const o=d.others[s.o%d.others.length],q=await f5Put('a',o,d.ref,true);if(q){if(!d.mine.some(m=>m.key===o.key&&m.rp===o.rp))d.mine.unshift(o);toast(jj(f5Ch(o),'을','를')+' 맡겼어요');f5Paint()}return}
 if(a==='role'){s.f=+b.dataset.i;const r=d.roles[s.f];await loadNames([r.o]).catch(()=>{});f5Paint();return}
 if(a==='like'){const r=d.roles[s.f],k=r.key+r.rp;if(s.v[k])return;s.v[k]={wait:1};const m=await rpc('fan_like_put',{p_key:r.key,p_rp:r.rp,p_v:b.dataset.v,p_sid:SID||null}).catch(()=>null);if(!m){delete s.v[k];toast('잠시 후 다시 골라 주세요');return}
  if(m.o)await loadNames([m.o.o,r.o]).catch(()=>{});s.v[k]=m;try{track('fav5_like',{m:{v:b.dataset.v}})}catch(z){}f5Paint();return}
 if(a==='relike'){const r=d.roles[s.f];delete s.v[r.key+r.rp];f5Paint();return}
 if(a==='pair'){const i=d.today.findIndex(r=>r.rp==b.dataset.rp);s.r=i<0?0:i;f5Paint();f5Go('if');return}
 if(a==='more'){const i=d.today.findIndex(r=>!d.mine.some(m=>m.rp===r.rp));s.r=i<0?0:i;s.last=null;const r=d.today[s.r];if(r)await loadNames((r.cands||[]).map(c=>c.name)).catch(()=>{});f5Paint();f5Go('if');return}
 if(a==='work'){const [m,id]=b.dataset.key.split(':');openWork(m,+id);return}
 if(a==='page'){if(typeof DT!=='undefined'&&DT.on)DT.fav=false;rtOpenHash('a/'+d.label+'~'+d.ref);return}
 if(a==='addrole'){f5Add({k:'a',ref:b.dataset.ref,label:b.dataset.l});toast(`${f5Nm(b.dataset.l)}, 내 최애에 담았어요`);f5Paint();return}
 if(a==='later'){try{const o=JSON.parse(localStorage.getItem('dc_f5no')||'{}');o[f5Id(x)]=Date.now();localStorage.setItem('dc_f5no',JSON.stringify(o))}catch(z){}f5Go('keep');setTimeout(()=>f5Paint(),500);return}
 if(a==='side'){const y={k:b.dataset.k,ref:String(b.dataset.ref),label:b.dataset.l};const own=f5List().find(z=>z.k===y.k&&(z.ref===y.ref));try{track('fav5_side',{m:{f:x.k,t:y.k,s:f5At()}})}catch(z){}
  /* 옆으로 가도 같은 번호의 화면으로. 닮은 최애는 상상부터 */
  const at=f5At();f5Open(own||y,b.dataset.to||(at==='near'?'if':at),{rp:b.dataset.rp});return}}
/* 찾기: 최애 더하기(배우와 작품 함께), 또는 이 배역에 맡길 배우 */
function f5Find(r){F5.fr=r;dSheet(r?`${f5Ch(r)} 역에 어울리는 배우`:'내 최애 더하기',`<div class="f5-fd"><div class="f5-fl" aria-live="polite"><p>${r?'배우 이름을 적어 보세요':'배우나 작품 이름을 적어 보세요'}</p></div><input id="f5Q" type="search" enterkeyhint="search" autocomplete="off" placeholder="${r?'배우 이름':'배우, 작품 이름'}" aria-label="찾기"></div>`);setTimeout(()=>{const q=document.getElementById('f5Q');if(q)q.focus()},280)}
async function f5Run(v){const q=++F5.q,box=document.querySelector('#dSheet .f5-fl');if(!box)return;if(!v){box.innerHTML='<p>이름을 적어 보세요</p>';return}
 const r=F5.fr,[A,W]=await Promise.all([rpc('people_search',{q:v}).catch(()=>[]),r?[]:rpc('pick3_work_search',{q:v}).catch(()=>[])]);const P=(A||[]).slice(0,r?8:5);await loadNames(P.map(p=>p.name)).catch(()=>{});if(q!==F5.q||!document.body.contains(box))return;
 const w=(W||[]).slice(0,5).map(t=>`<button type="button" data-f5p="w" data-ref="${esc(t.tid||t.key)}" data-l="${esc(t.title)}">${f5Img(f5Po(t.img,'w342'),'',t.title)}<b>${esc(t.title)}</b></button>`),p=P.map(y=>`<button type="button" data-f5p="a" data-ref="${y.id}" data-l="${esc(y.name)}">${f5Img(c2Ph(y.name),'',y.name)}<b>${esc(dnS(y.name))}</b></button>`);
 box.innerHTML=[...w,...p].join('')||'<p>찾지 못했어요. 다른 이름으로 적어 보세요</p>'}
if(F5.on){document.documentElement.classList.add('f5on');
 {const f=navItems;navItems=function(){const L=f.apply(this,arguments);if(F5.raw||L.length<4)return L;const on=RT.k==='fav',me=L[L.length-1],c=L[0].slice(),m=me.slice();if(on){c[3]=false;m[3]=false}
  return [['#fav','내 최애','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',on],c,m]}}
 /* 다시 온 사람을 최애 배우 페이지로 보내던 첫 화면 대신 내 최애가 열림 */
 if(typeof enLandTarget==='function')enLandTarget=()=>null;
 if(typeof fndGo==='function'){const f=fndGo;fndGo=function(){F5.raw=1;try{return f.apply(this,arguments)}finally{F5.raw=0}}}
 {const f=rtShow;rtShow=function(k,why){if(why==='boot'&&f5Show('boot'))return true;const r=f.apply(this,arguments);if(r)renderTabbar();return r}}
 {const f=rtHide;rtHide=function(){const was=RT.k==='fav',r=f.apply(this,arguments);if(was)setTimeout(renderTabbar,0);return r}}
 addEventListener('click',e=>{if(!e.target.closest)return;const t=e.target.closest('#tabbar a[href="#fav"]');
  if(t){e.preventDefault();e.stopImmediatePropagation();const on=RT.k==='fav';if(on){/* 다시 누르면 내 최애 첫 화면으로 */if(F5.back){F5.cur=F5.home=F5.back;F5.back=null;f5Paint()}else f5Go(f5First(f5S(F5.cur)))}else f5Show('tab');return}
  const p=e.target.closest('#dSheet [data-f5p]');if(p){e.preventDefault();e.stopImmediatePropagation();const r=F5.fr;dSheetClose();
   if(r){const s=f5S(F5.cur);s.pick={rp:r.rp,id:+p.dataset.ref,name:p.dataset.l};f5Paint()}else{const y={k:p.dataset.f5p,ref:p.dataset.ref,label:p.dataset.l};f5Add(y);f5Open(y)}return}
  const b=e.target.closest('#rtRoot.f5 [data-f5]');if(b){e.preventDefault();e.stopImmediatePropagation();f5Click(b,e)}},true);
 let tm=0;document.addEventListener('input',e=>{if(e.target.id!=='f5Q')return;clearTimeout(tm);const v=e.target.value.trim();tm=setTimeout(()=>f5Run(v),350)});
 /* 계정의 내 최애가 늦게 오면 빈 화면을 채움 */
 setInterval(()=>{if(document.hidden||!f5El()||F5.cur)return;const L=f5List();if(L.length)f5Open(L[0])},1500)}
