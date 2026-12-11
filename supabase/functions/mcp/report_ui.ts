// 12/10 이슈 #54 3번: MCP Apps 심화 리포트 카드(ui://castverse/report.html). 대시보드(2단계 연결 보상), 취향 DNA, 발견 리포트, 업적 이야기
// 배우 사진 없음(글자와 막대만). 숫자는 서버(mcp_report, DB 267)가 계산한 값을 그대로 보여 줌. 링크는 ui/open-link로 캐스트버스를 엶
export const REPORT_URI = "ui://castverse/report.html";
export const REPORT_HTML = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--bg:#111;--card:#1b1b1b;--line:#2a2a2a;--tx:#f4f1ea;--sub:#a8a39a;--cta:#D4FF3A;--info:#F5E6C8;--tier:#E6C77A;--up:#FF4F7B}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--tx);font:14px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}
.w{padding:14px 14px 16px;display:flex;flex-direction:column;gap:12px}.hd{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.hd b{font-size:16px}.hd small{color:var(--sub);font-size:12px}.e{color:var(--sub)}
.st{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;list-style:none;margin:0;padding:0}.st li{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;color:var(--sub);text-align:center}
.st i{width:24px;height:24px;border-radius:50%;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px}.st li.on i{background:var(--info);color:#111;border-color:var(--info)}
.bds{display:flex;flex-wrap:wrap;gap:6px}.bd{padding:3px 10px;border-radius:99px;border:1px solid var(--line);font-size:12px;color:var(--sub)}.bd.got{border-color:var(--tier);color:var(--tier);font-weight:700}
.nums{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.n{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.n b{display:block;font-size:22px;color:var(--info)}.n small{color:var(--sub);font-size:12px}
.sec{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px}.sec h3{margin:0;font-size:14px}
.ax{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;font-size:12px;color:var(--sub)}.bar{grid-column:1/3;height:6px;border-radius:3px;background:#262626;position:relative;margin-bottom:6px}.bar i{position:absolute;top:0;bottom:0;background:var(--info);border-radius:3px}
.li{display:flex;flex-direction:column;gap:2px;padding:8px 0;border-top:1px solid var(--line)}.li:first-of-type{border-top:0}.li b{font-size:14px}.li small{color:var(--sub);font-size:12px}
.tl{list-style:none;margin:0;padding:0 0 0 12px;border-left:2px solid var(--line);display:flex;flex-direction:column;gap:8px}.tl li{position:relative}.tl li:before{content:"";position:absolute;left:-18px;top:5px;width:10px;height:10px;border-radius:50%;background:var(--tier)}.tl time{display:block;font-size:11px;color:var(--sub)}
button{font:inherit;cursor:pointer}.lk{background:none;border:0;color:var(--sub);text-decoration:underline;padding:0;font-size:12px;align-self:flex-start}
.go{background:var(--cta);color:#111;border:0;border-radius:10px;padding:10px;font-weight:700}
pre{white-space:pre-wrap;margin:0;background:#161616;border:1px solid var(--line);border-radius:10px;padding:10px;font:12px/1.5 inherit;color:var(--info)}
.ft{font-size:12px;color:var(--sub)}
</style></head><body><div class="w" id="app"><p class="e">불러오는 중</p></div>
<script>
(function(){
var P=window.parent,id=0,W={},D=null;
function rq(m,p){return new Promise(function(res,rej){var i=++id;W[i]={res:res,rej:rej};P.postMessage({jsonrpc:"2.0",id:i,method:m,params:p||{}},"*")})}
function nt(m,p){P.postMessage({jsonrpc:"2.0",method:m,params:p||{}},"*")}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function num(v){v=+v||0;return v.toLocaleString("ko-KR")}
function size(){nt("ui/notifications/size-changed",{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight})}
var ST=["사이트","취향 카드","AI 연결","매주 함께"];
function head(t){var L=D.level||{},lv=+L.level||0;
 return '<div class="hd"><b>'+esc(t)+'</b><small>'+esc(D.owner||"")+'님과 '+esc(D.agent||"")+'</small></div>'
  +'<ol class="st">'+ST.map(function(s,i){return '<li class="'+(i<=lv?'on':'')+'"><i>'+i+'</i><span>'+s+'</span></li>'}).join("")+'</ol>'
  +'<div class="bds">'+(D.badges||[]).map(function(b){return '<span class="bd'+(b.got?' got':'')+'">'+esc(b.name)+'</span>'}).join("")+'</div>'
  +(L.next?'<p class="ft">다음 단계: '+esc(L.next)+'</p>':'')}
function dash(){var s=D.score||{};
 return head("캐스트버스 대시보드")+'<div class="nums">'
  +'<div class="n"><b>'+num(D.waiting_approval)+'</b><small>승인 기다리는 AI 추천</small></div>'
  +'<div class="n"><b>'+num(D.open_unpicked)+'</b><small>아직 안 고른 배역</small></div>'
  +'<div class="n"><b>'+num(s.team_hits)+'/'+num(s.team_done)+'</b><small>팀 적중(AI 리포트 보고 내가 고른 표)</small></div>'
  +'<div class="n"><b>'+num(s.league_pts)+'</b><small>AI 스카우트 리그 점수</small></div></div>'
  +'<button class="go" data-u="https://castverse.app/#agent/inbox">AI 추천함 열기</button>'}
function dna(){var x=D.dna||{},a=x.axes||null;
 var h=head("취향 DNA")+'<div class="sec"><h3>끌리는 인물</h3><b style="color:var(--info)">'+esc(x.taste_words||"아직 표가 부족해요")+'</b>';
 if(a){h+='<div class="ax">'+Object.keys(a).map(function(k){var v=+a[k]||0,l=k.split("/");var w=Math.round(Math.abs(v)*50),left=v>=0?50:50-w;return '<span>'+esc(l[0])+'</span><span style="text-align:right">'+esc(l[1]||"")+'</span><div class="bar"><i style="left:'+left+'%;width:'+Math.max(w,2)+'%"></i></div>'}).join("")+'</div>'}
 h+='</div>';
 if((x.common_types||[]).length)h+='<div class="sec"><h3>자주 고른 배역 결</h3>'+x.common_types.map(function(c){return '<div class="li"><b>'+esc(c.words)+'</b><small>배역 '+num(c.roles)+'개</small></div>'}).join("")+'</div>';
 if((x.unique_picks||[]).length)h+='<div class="sec"><h3>남들과 다르게 본 배역</h3>'+x.unique_picks.map(function(u){return '<div class="li"><b>《'+esc(u.work)+'》 '+esc(u.role)+'</b><small>내 픽 '+esc(u.my_pick)+', 전체 중 '+num(u.share_pct)+'%가 같은 선택</small></div>'}).join("")+'</div>';
 return h}
function disc(){var x=D.discover||{};var h=head("발견 리포트");
 if(!x.ok)return h+'<p class="e">'+esc(x.note||"배역을 몇 개 더 고르면 나와요")+'</p>';
 h+='<p class="ft">끌리는 인물 '+esc(x.taste_words)+'</p>';
 if((x.actors||[]).length)h+='<div class="sec"><h3>결이 맞는 배우</h3>'+x.actors.map(function(a){return '<div class="li"><b>'+esc(a.name)+'</b><small>'+esc(a.why)+' ('+esc((a.example_roles||[]).join(", "))+')</small><button class="lk" data-u="'+esc(a.url)+'">배우 보기</button></div>'}).join("")+'</div>';
 if((x.works||[]).length)h+='<div class="sec"><h3>아직 안 고른 맞춤 작품</h3>'+x.works.map(function(w){return '<div class="li"><b>'+esc(w.work)+'</b><small>'+esc((w.roles||[]).slice(0,3).join(", "))+', '+esc(w.why)+'</small><button class="lk" data-u="'+esc(w.url)+'">판에서 고르기</button></div>'}).join("")+'</div>';
 return h+'<p class="ft">'+esc(x.source||"")+'</p>'}
function ach(){var A=D.achievements||[];var h=head("업적 이야기");
 if(!A.length)return h+'<p class="e">아직 쌓인 업적이 없어요</p>';
 h+='<ol class="tl">'+A.map(function(e){var d=new Date(e.at);return '<li><time>'+d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate()+'</time><b>'+esc(e.title)+'</b><div class="ft">'+esc(e.line)+'</div></li>'}).join("")+'</ol>';
 if(D.share_text)h+='<div class="sec"><h3>글자 공유 카드</h3><pre id="sh">'+esc(D.share_text)+'</pre><button class="lk" id="cp">글 복사</button></div>';
 return h}
function render(){var a=document.getElementById("app");if(!D){a.innerHTML='<p class="e">불러오는 중</p>';return}
 if(D.ok===false){a.innerHTML='<p class="e">'+esc(D.note||"지금은 볼 수 없어요")+'</p><button class="lk" data-u="'+esc(D.site||"https://castverse.app/#me")+'">캐스트버스에서 보기</button>';size();return}
 var k=D.kind;a.innerHTML=(k==="taste_dna"?dna():k==="discover"?disc():k==="achievements"?ach():dash())
  +'<button class="lk" data-u="'+esc(D.site||"https://castverse.app/#me")+'">캐스트버스에서 보기</button><p class="ft">숫자는 캐스트버스가 계산했어요. AI는 해설만 해요</p>';size()}
document.addEventListener("click",function(e){var u=e.target.closest("[data-u]");if(u){rq("ui/open-link",{url:u.getAttribute("data-u")}).catch(function(){});return}
 if(e.target.id==="cp"){var t=(D&&D.share_text)||"";var ok=function(){e.target.textContent="복사했어요"};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,function(){var r=document.createRange();r.selectNodeContents(document.getElementById("sh"));var s=getSelection();s.removeAllRanges();s.addRange(r);e.target.textContent="글을 길게 눌러 복사해 주세요"});}});
window.addEventListener("message",function(ev){var m=ev.data;if(!m||m.jsonrpc!=="2.0")return;
 if(m.id!=null&&W[m.id]&&!m.method){var w=W[m.id];delete W[m.id];if(m.error)w.rej(new Error(m.error.message||"오류"));else w.res(m.result);return}
 if(m.method==="ui/notifications/tool-result"){var p=m.params||{};D=p.structuredContent||null;render()}
 if(m.method==="ui/resource-teardown"&&m.id!=null)P.postMessage({jsonrpc:"2.0",id:m.id,result:{}},"*");
 if(m.method==="ping"&&m.id!=null)P.postMessage({jsonrpc:"2.0",id:m.id,result:{}},"*")});
if(window.ResizeObserver)new ResizeObserver(size).observe(document.body);
rq("ui/initialize",{appCapabilities:{availableDisplayModes:["inline"]},appInfo:{name:"castverse-report",version:"1.0.0"},protocolVersion:"2026-01-26"}).then(function(){nt("ui/notifications/initialized")}).catch(function(){});
})();
</script></body></html>`;
