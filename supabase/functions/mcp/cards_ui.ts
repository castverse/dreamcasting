// 12/9 David: 외부 AI 앱 안 승인 카드(MCP Apps, io.modelcontextprotocol/ui, 2026-01-26).
// 승인과 넘기기는 사람이 이 화면 버튼으로만 함. 버튼은 앱 전용 도구 decide + 일회용 표(결과 _meta.tickets, 모델 맥락에 안 들어감)
export const CARDS_URI = "ui://castverse/cards.html";
export const CARDS_HTML = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--bg:#111;--card:#1b1b1b;--line:#2a2a2a;--tx:#f4f1ea;--sub:#a8a39a;--cta:#D4FF3A;--info:#F5E6C8;--ai:#B9A8FF}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--tx);font:14px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}
.w{padding:14px 14px 16px}.hd{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:10px}
.hd b{font-size:16px;letter-spacing:-.2px}.hd small{color:var(--sub);font-size:12px}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.chips span{border:1px solid var(--line);border-radius:99px;padding:3px 10px;font-size:12px;color:var(--sub)}.chips span b{color:var(--info);font-weight:700}
.rail{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px}.rail::-webkit-scrollbar{display:none}
.c{flex:0 0 78%;max-width:300px;scroll-snap-align:start;background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.ph{position:relative;aspect-ratio:3/4;background:#222}.ph img{width:100%;height:100%;object-fit:cover;display:block}
.ph .nm{position:absolute;left:0;right:0;bottom:0;padding:40px 12px 10px;background:linear-gradient(transparent,rgba(0,0,0,.82))}
.ph .nm b{display:block;font-size:20px;letter-spacing:-.3px}.ph .nm small{color:#ddd;font-size:12px}
.ph .np{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:800;color:#3a3a3a}
.bd{padding:10px 12px 12px;display:flex;flex-direction:column;gap:8px;flex:1}
.ag{font-size:11px;color:var(--ai);font-weight:700}.why{color:var(--sub);font-size:13px;margin:0}
.bt{display:flex;gap:6px;margin-top:auto}.bt button{flex:1;border:0;border-radius:10px;padding:10px 6px;font:inherit;font-weight:700;cursor:pointer}
.ok{background:var(--cta);color:#111}.no{background:#262626;color:var(--tx)}button:disabled{opacity:.5;cursor:default}
.lk{background:none;border:0;color:var(--sub);font:inherit;font-size:12px;text-decoration:underline;cursor:pointer;padding:0;align-self:flex-start}
.done{padding:10px 12px;color:var(--info);font-weight:700;font-size:13px}.e{color:var(--sub);padding:18px 4px}
.ft{display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:12px;color:var(--sub)}
</style></head><body><div class="w" id="app"><p class="e">불러오는 중</p></div>
<script>
(function(){
var P=window.parent,id=0,W={},T={},D=null;
function rq(m,p){return new Promise(function(res,rej){var i=++id;W[i]={res:res,rej:rej};P.postMessage({jsonrpc:"2.0",id:i,method:m,params:p||{}},"*")})}
function nt(m,p){P.postMessage({jsonrpc:"2.0",method:m,params:p||{}},"*")}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function link(u){rq("ui/open-link",{url:u}).catch(function(){})}
function pos(f){if(!f)return "50% 22%";var x=(f.x+f.w/2)*100,y=(f.y+f.h*0.4)*100;return x.toFixed(1)+"% "+Math.max(0,Math.min(100,y)).toFixed(1)+"%"}
function card(c){var tk=T[String(c.role_id)];
 var ph=c.photo?'<img alt="" src="'+esc(c.photo)+'" style="object-position:'+pos(c.face)+'">':'<div class="np">'+esc((c.pick||"?").slice(0,1))+'</div>';
 return '<article class="c" data-r="'+c.role_id+'"><div class="ph">'+ph+'<div class="nm"><b>'+esc(c.pick)+'</b><small>《'+esc(c.work)+'》 '+esc(c.role)+' 역</small></div></div>'
  +'<div class="bd"><span class="ag">'+esc(c.agent)+' 추천</span><p class="why">'+esc(c.why||"")+'</p>'
  +(tk?'<div class="bt"><button class="ok" data-a="accepted">이 픽으로 고르기</button><button class="no" data-a="rejected">넘기기</button></div>'
      :'<div class="bt"><button class="ok" data-u="'+esc(c.url)+'">판에서 고르기</button></div>')
  +'<button class="lk" data-u="'+esc(c.url)+'">판에서 다른 후보 보기</button></div></article>'}
function render(){var a=document.getElementById("app");if(!D){a.innerHTML='<p class="e">불러오는 중</p>';return}
 var C=D.cards||[],b=D.brief||{};
 var chips='<div class="chips">'+(b.news!=null?'<span>새 소식 <b>'+b.news+'</b></span>':'')+'<span>승인 대기 <b>'+C.length+'</b></span>'+(b.closing_soon?'<span>48시간 안 마감 <b>'+b.closing_soon+'</b></span>':'')+'</div>';
 a.innerHTML='<div class="hd"><b>캐스트버스 추천 카드</b><small>'+esc(D.owner||"")+'님이 골라요</small></div>'+chips
  +(C.length?'<div class="rail">'+C.map(card).join("")+'</div>':'<p class="e">지금 승인할 추천이 없어요. AI에게 "캐스트버스 브리핑해 줘"라고 해 보세요</p>')
  +'<div class="ft"><span>AI는 추천만, 고르기는 내가</span><button class="lk" data-u="'+esc(D.inbox_url||"https://castverse.app/#agent/inbox")+'">AI 추천함 열기</button></div>';
 size()}
function size(){var h=document.documentElement.scrollHeight;nt("ui/notifications/size-changed",{width:document.documentElement.scrollWidth,height:h})}
document.addEventListener("click",function(e){var u=e.target.closest("[data-u]");if(u){link(u.getAttribute("data-u"));return}
 var b=e.target.closest("button[data-a]");if(!b)return;var art=b.closest(".c"),r=art.getAttribute("data-r"),tk=T[r];if(!tk)return;
 art.querySelectorAll("button").forEach(function(x){x.disabled=true});
 rq("tools/call",{name:"decide",arguments:{ticket:tk,decision:b.getAttribute("data-a")}}).then(function(res){
  if(res&&res.isError){throw new Error((res.content&&res.content[0]&&res.content[0].text)||"처리하지 못했어요")}
  delete T[r];var bt=art.querySelector(".bt");bt.outerHTML='<div class="done">'+(b.getAttribute("data-a")==="accepted"?"골랐어요. 결과는 캐스트버스에서 확인해요":"넘겼어요")+'</div>';size();
 }).catch(function(err){art.querySelectorAll("button").forEach(function(x){x.disabled=false});var bd=art.querySelector(".bd");var m=document.createElement("p");m.className="why";m.textContent=String(err&&err.message||err);bd.appendChild(m);size()})});
window.addEventListener("message",function(ev){var m=ev.data;if(!m||m.jsonrpc!=="2.0")return;
 if(m.id!=null&&W[m.id]&&!m.method){var w=W[m.id];delete W[m.id];if(m.error)w.rej(new Error(m.error.message||"오류"));else w.res(m.result);return}
 if(m.method==="ui/notifications/tool-result"){var p=m.params||{};D=p.structuredContent||null;T=(p._meta&&p._meta.tickets)||{};render()}
 if(m.method==="ui/resource-teardown"&&m.id!=null)P.postMessage({jsonrpc:"2.0",id:m.id,result:{}},"*");
 if(m.method==="ping"&&m.id!=null)P.postMessage({jsonrpc:"2.0",id:m.id,result:{}},"*")});
if(window.ResizeObserver)new ResizeObserver(size).observe(document.body);
rq("ui/initialize",{appCapabilities:{availableDisplayModes:["inline"]},appInfo:{name:"castverse-cards",version:"1.0.0"},protocolVersion:"2026-01-26"}).then(function(){nt("ui/notifications/initialized")}).catch(function(){});
})();
</script></body></html>`;
