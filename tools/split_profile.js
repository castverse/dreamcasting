#!/usr/bin/env node
/* 첫 화면과 첫 방문에서 실제로 실행되는 함수를 재서 tools/cold.txt를 다시 씀(docs/rules/2027-01-02-split-load.md).
   DC_NOSPLIT=1로 만든 사본의 폴더를 줌: node tools/split_profile.js /tmp/사본. 서버에 표나 기록을 쓰지 않는 시험 도구(h.js)를 씀 */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');const B=process.env.QB=process.argv[2];
const H=require(process.env.DC_H||'/mnt/project-files/qa/desktop-1230/h.js'),O=fs.mkdtempSync('/tmp/cvprof-');
const V={mob:[390,844,true],dt:[1440,860,false],half:[897,1070,false]},E=encodeURIComponent;
const L=['#cast','#a/'+E('박보검'),'#explore','#actors','#types','#mydex','#aum1170608','#talk','#me','#fav','#vs','#pm','#league','#w/tv:93405','#role/8001','#find','#amap','#u/'+E('시험계정')];
const FRESH="if(!sessionStorage.cvFresh){localStorage.clear();sessionStorage.clear();sessionStorage.cvFresh='1';localStorage.dcSid='prof_split'}";
const LOGIN="USER={id:'00000000-0000-4000-8000-000000000001',email:'x@dummy.test',is_anonymous:false,app_metadata:{provider:'google'},user_metadata:{}};PROF={id:USER.id,nickname:'시험계정',points:420,fame:120,bio:'',member_kind:null,tastes:[],created_at:'2026-12-01'}";
async function run(b,dev,kind){const v=V[dev],c=await H.ctx(b,{w:v[0],h:v[1],mob:v[2],pre:kind==='gate'?FRESH:kind==='first'?FRESH.replace('prof_','qa_'):''}),p=await c.newPage();await p.coverage.startJSCoverage({resetOnNavigation:false});
 const tap=async(s,w)=>{const r=await p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(e=>{const r=e.getBoundingClientRect();return r.width>20&&r.height>10&&r.top<innerHeight});if(!e)return'';e.click();return s},s);await H.z(w);return r};
 await p.goto('https://castverse.app/'+(kind==='first'||kind==='gate'?'':'#cast'));await H.z(7000);const log=[];
 const shot=i=>p.screenshot({path:`${O}/${dev}-${kind}-${i}.jpg`,type:'jpeg',quality:50});
 if(kind==='gate'){await shot(0);await p.evaluate(()=>{const i=document.getElementById('gtIn');if(i)i.value='ABCDEFGH'});log.push(await tap('#gtGo',2500),await tap('[data-act="gt-have"]',2500),await tap('[data-act="gt-wl"]',2000));await shot(1)}
 else if(kind==='first'){/* 작품 둘, 배우 둘, 첫 표 몇 번: 눌리는 자리를 좌표로 */const P=v[2]?[[65,290],[195,275],[65,290],[195,275]]:[[v[0]*.4,v[1]*.2],[v[0]*.75,v[1]*.2],[v[0]*.4,v[1]*.2],[v[0]*.75,v[1]*.2]];
  for(let i=0;i<4;i++){await p.mouse.click(...P[i]);await H.z(i===1||i===3?4000:1500);await shot(i)}
  log.push(await p.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(e=>/캐스팅 시작/.test(e.textContent)&&e.getBoundingClientRect().width>40);if(e)e.click();return e?'시작':'시작 없음'}));await H.z(6000);
  for(let i=4;i<7;i++){log.push(await tap('#hcGo,[data-act="hc-go"],[data-act="p6vote"],.card[data-hc]',3500));await shot(i)}}
 else{if(kind==='login')await p.evaluate(s=>{__x(s)},LOGIN);for(const h of L){await p.evaluate(h=>__x('hashGo')(h),h).catch(()=>{});await H.z(2200)}}
 const js=[],take=async()=>js.push(...(await p.coverage.stopJSCoverage()).filter(x=>/app\./.test(x.url)));await take();
 /* 다시 온 사람: 기기에 남은 값으로 시작할 때 도는 함수. 화면을 새로 열면 앞 기록이 사라지므로 한 번씩 끊어 모음 */
 if(kind!=='gate')for(const h of ['#cast','#me']){await p.goto('about:blank');await p.coverage.startJSCoverage({resetOnNavigation:false});await p.goto('https://castverse.app/'+h);await H.z(5000);await take()}
 const f=`${O}/${dev}-${kind}.json`;
 fs.writeFileSync(f,JSON.stringify({js:js.map(x=>x.functions),src:js.map(x=>x.source.length-TAIL)}));console.log(dev,kind,log.join(' | '));await c.close();return f}
const J=fs.readdirSync(B+'/assets/app').filter(x=>/js$/.test(x)).map(x=>B+'/assets/app/'+x).find(x=>fs.readFileSync(path.join(B,'index.html'),'utf8').includes(path.basename(x))),TAIL=';window.__x=s=>eval(s)'.length;
(async()=>{const b=await H.chromium.launch(),F=[],Q=[['mob','guest'],['dt','guest'],['half','guest'],['mob','login'],['dt','login'],['mob','gate'],['dt','gate'],['half','gate'],['mob','first'],['dt','first'],['half','first']].filter(x=>!process.env.ONLY||x[1]===process.env.ONLY);await Promise.all([0,1,2].map(async()=>{let q;while(q=Q.shift())F.push(await run(b,...q))}));await b.close();if(process.env.ONLY){console.log(O);process.exit(0)}
 console.log(execFileSync('node',[__dirname+'/split.js','--profile',J,...F],{env:process.env}).toString().trim(),'기록',O);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})
