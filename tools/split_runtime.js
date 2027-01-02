/* 둘째 파일 읽기. 첫 화면 덮개가 걷히면 뒤에서 받고, 그 전에 필요하면 async 함수는 기다리고 나머지는 그 자리에서 받음 */
let $cvM=null,$cvP=null;const $cvF={};
function $cvE($cvX){return eval($cvX)}
function $cvS($cvT){const m={};for(const x of $cvT.split("/*\u00a7").slice(1)){const i=x.indexOf("*/");m[x.slice(0,i)]=x.slice(i+2)}if(!Object.keys(m).length)throw Error("rest");return $cvM=m}
function $cvG(){return $cvP||($cvP=(async()=>{for(let i=0;!$cvM;i++){try{const r=await fetch(self.cvRest+(i?"?r="+Date.now():""),{priority:"low"});if(!r.ok)throw Error(r.status);const t=await r.text();$cvM||$cvS(t)}catch(e){await new Promise(f=>setTimeout(f,Math.min(400*(i+1),4000)))}}})())}
function $cvN(k){if(!$cvM){(self.cvSync=self.cvSync||[]).push(k);for(let i=0;!$cvM;i++){try{const x=new XMLHttpRequest;x.open("GET",self.cvRest+(i?"?r="+Date.now():""),false);x.send();if(x.status!==200)throw Error("rest "+x.status);$cvS(x.responseText)}catch(e){if(i>1)throw e}}}return $cvM}
function $cvL(k,t,a){return($cvF[k]||($cvF[k]=$cvE($cvN(k)[k]))).apply(t,a)}
function $cvA(k,t,a){return $cvM?$cvL(k,t,a):$cvG().then(()=>$cvL(k,t,a))}
(()=>{let n=0;const w=()=>{const b=document.getElementById("bootCv");if(b&&!b.classList.contains("off")&&++n<40)setTimeout(w,200);else setTimeout($cvG,250)};setTimeout(w,600);addEventListener("pointerdown",$cvG,{once:true,capture:true,passive:true})})();
