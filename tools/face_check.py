"""12/22 David: "얼굴이 또 짤렸어". 배우 사진이 나오는 화면을 휴대폰 크기로 돌며 얼굴이 온전히 보이는지 계산으로 검사.
python3 -I tools/face_check.py [--base https://castverse.app] [--size 390x844,360x640] [--out /tmp/face]
보는 것: 화면에 그려진 사진마다 얼굴 상자(img_face, 눈썹 위부터 턱, 귀를 뺀 폭)가
  1) 자기 칸이나 바깥 틀에 잘리는지  2) 사진 위 글자나 버튼에 눈, 코, 입, 턱이 가리는지
화면을 읽기만 함(표를 내지 않음). 운영 서버에 부담을 주지 않게 한 번에 두 화면씩.
얼굴 위치를 모르는 사진은 '모름'으로 따로 셈(tools/face_batch.py가 매일 채움). 규칙: docs/rules/2026-12-22-face-fit.md"""
import argparse, asyncio, json, os, sys
from urllib.parse import quote
from playwright.async_api import async_playwright

A = lambda n: "#a/" + quote(n)
SCENES = [
    ("첫 방문", "", "fresh"), ("캐스팅 덱", "#cast", ""), ("배역 투표", "#cast", "deck"), ("VS 한판", "#vs", ""), ("CF 캐스팅", "#cf", ""), ("촉", "#pm", ""),
    ("리그", "#league", ""), ("리그 영입 시장", "#league", "market"), ("작품", "#explore", ""), ("배우", "#actors", ""), ("배역", "#types", ""),
    ("배역 페이지", "#role/30", ""), ("찾기", "#find", ""), ("이야기", "#talk", ""), ("소식 시트", "#talk", "news"), ("판", "#gaekkot", ""), ("판 배역", "#aum13", "tpvote"),
    ("배우 송강호", A("송강호"), ""), ("배우 박은빈", A("박은빈"), ""), ("배우 후루카와 유우키", A("후루카와 유우키"), ""), ("배우 크리스 에반스", A("크리스 에반스"), ""), ("나", "#me", ""),
]
ACT = {"market": "[data-act=flmkt]", "news": ".nw-it,[data-act=nwopen]"}

# 배경 사진과 img 모두: 실제로 그려진 사진 자리를 계산하고 얼굴 상자를 화면 좌표로 바꿔 보이는 비율을 잼
JS = r"""async (URLKEY)=>{const [SB,KEY]=URLKEY;const path=u=>{const m=/image\.tmdb\.org\/t\/p\/\w+\/([\w-]+\.(?:jpg|png))/.exec(u||'');if(m)return m[1];const v=/static\.tvmaze\.com\/\S+\/(\d+\.(?:jpg|png))/.exec(u||'');if(v)return'tvm_'+v[1];const w=/(?:upload|thumb)\.wikimedia\.org\/[^?#]*?\/[0-9a-f]\/([0-9a-f]{2})\/(?:[^?#]*\/)?([^\/?#]+)\.(jpe?g|png)(?:[\"')?#]|$)/i.exec(u||'');return w&&'wm_'+w[1]+'_'+w[2].replace(/[^A-Za-z0-9_-]/g,'').slice(-30)+'.'+w[3].toLowerCase().replace('jpeg','jpg')};
 const els=[];for(const e of document.querySelectorAll('body *')){const im=e.tagName==='IMG',u=im?e.currentSrc||e.src:getComputedStyle(e).backgroundImage;const p=path(u);if(!p)continue;const r=e.getBoundingClientRect();
  if(r.width<44||r.height<44||r.right<4||r.left>innerWidth-4||r.bottom<4||r.top>innerHeight-4)continue;let o=1,x=e;while(x&&x!==document.body){const c=getComputedStyle(x);o*=+c.opacity;if(c.visibility==='hidden'||c.display==='none')o=0;x=x.parentElement}if(o<.3)continue;els.push([e,p,u,im])}
 const ps=[...new Set(els.map(x=>x[1]))];let F={};if(ps.length)F=await (await fetch(SB+'/rest/v1/rpc/face_get',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({paths:ps})})).json();
 const nat={};await Promise.all(els.map(async([e,p,u,im])=>{if(nat[p])return;const i=new Image();i.src=im?u:/url\(["']?([^"')]+)/.exec(u)[1];try{await i.decode();nat[p]=[i.naturalWidth,i.naturalHeight]}catch(_){}}));
 const out=[];
 for(const [e,p,u,im] of els){const f=F&&F[p],n=nat[p];if(!n)continue;const c=getComputedStyle(e),r=e.getBoundingClientRect(),kx=r.width/(e.offsetWidth||r.width),ky=r.height/(e.offsetHeight||r.height),W=e.clientWidth||r.width,H=e.clientHeight||r.height,ar=n[0]/n[1];
  const nm=()=>{let x=e,t='';for(let i=0;i<4&&x&&!t;i++,x=x.parentElement)t=(x.getAttribute('aria-label')||x.innerText||'').trim().replace(/\s+/g,' ').slice(0,26);return t};
  const sel=[e.parentElement,e].map(x=>x?x.tagName.toLowerCase()+(x.id?'#'+x.id:'')+[...x.classList].slice(0,3).map(k=>'.'+k).join(''):'').join('>');
  let w,h;const sz=im?c.objectFit:c.backgroundSize.split(',').pop().trim(),pos=(im?c.objectPosition:c.backgroundPosition.split(',').pop().trim()).split(' ');
  if(sz==='cover'){const s=Math.max(W/ar,H);w=s*ar;h=s}else if(sz==='contain'||sz==='scale-down'){const s=Math.min(W/ar,H);w=s*ar;h=s}else if(im||sz==='100% 100%'){w=W;h=H}else{const v=sz.split(' '),g=(a,b)=>a==='auto'||a==null?null:/%$/.test(a)?parseFloat(a)/100*b:parseFloat(a);w=g(v[0],W);h=g(v[1],H);if(w==null&&h==null){w=n[0];h=n[1]}else if(w==null)w=h*ar;else if(h==null)h=w/ar}
  const at=(q,a,b)=>{if(/^calc/.test(q)){const m=/calc\(([-\d.]+)% ([+-]) ([\d.]+)px/.exec(q);return m?(a-b)*m[1]/100+(m[2]==='-'?-1:1)*m[3]:0}return /%$/.test(q||'')?(a-b)*parseFloat(q)/100:parseFloat(q)||0};
  const x0=at(pos[0],W,w),y0=at(pos[1],H,h);if(!f||!(f[8]>0)){out.push({k:f?'noface':'unknown',p,n:nm(),sel,s:[Math.round(r.width),Math.round(r.height)]});continue}
  /* 얼굴: 눈썹 위(눈 줄 - 얼굴 높이 24%)부터 턱(검출 상자 아래), 좌우는 귀를 빼고 12%씩 안쪽 */
  const fl=f[2]+f[4]*.12,fr=f[2]+f[4]*.88,ft=Math.max(0,f[7]-f[5]*.24),fb=Math.min(1,f[3]+f[5]*.97),mx=c.transform!=='none'&&new DOMMatrix(c.transform).a<0;
  const X=v=>r.left+(mx?W-(x0+v*w):x0+v*w)*kx,Y=v=>r.top+(y0+v*h)*ky;let a=[Math.min(X(fl),X(fr)),Y(ft),Math.max(X(fl),X(fr)),Y(fb)];const full=[...a],cut=[[r.left,r.top,r.right,r.bottom]];let q=e;
  while((q=q.parentElement)&&q!==document.documentElement){const z=getComputedStyle(q);if(/hidden|clip|auto|scroll/.test(z.overflowX+z.overflowY)&&q!==document.body){const t=q.getBoundingClientRect();cut.push([t.left,t.top,t.right,t.bottom,/auto|scroll/.test(z.overflowX+z.overflowY)||t.width>=innerWidth-2||q.scrollWidth>q.clientWidth+30?1:0])}}
  /* 화면 밖이나 옆으로 미는 줄 끝에 걸린 카드는 잘림으로 보지 않음 */
  const scr=[0,0,innerWidth,innerHeight],inside=(b,t)=>b[0]>=t[0]-1&&b[1]>=t[1]-1&&b[2]<=t[2]+1&&b[3]<=t[3]+1;if(!inside(full,scr)||cut.some(t=>t[4]&&!inside(full,t))&&inside(full,cut[0])){out.push({k:'edge',p});continue}
  const fw=a[2]-a[0],fh=a[3]-a[1],lost={};for(const t of cut){const d=[t[0]-full[0],t[1]-full[1],full[2]-t[2],full[3]-t[3]];['왼쪽','위','오른쪽','턱'].forEach((k,i)=>{const v=d[i]/(i%2?fh:fw);if(v>.04)lost[k]=Math.max(lost[k]||0,Math.round(v*100))})}
  /* 덮는 것: 얼굴 안 7x9 점마다 맨 위 요소가 사진 카드의 글자나 버튼, 다른 층인지 */
  const card=e.closest('button,a,.card,[data-act]')||e.parentElement;let cov=0,tot=0,by={};
  const txt=[];for(const t of document.querySelectorAll('body *')){if(![...t.childNodes].some(z=>z.nodeType===3&&z.textContent.trim()))continue;const z=getComputedStyle(t);if(z.visibility==='hidden'||z.display==='none'||+z.opacity<.3)continue;const g=document.createRange();g.selectNodeContents(t);for(const b of g.getClientRects())if(b.width>3&&b.right>full[0]&&b.left<full[2]&&b.bottom>full[1]&&b.top<full[3]){const el=document.elementFromPoint((Math.max(b.left,full[0])+Math.min(b.right,full[2]))/2,(b.top+b.bottom)/2);if(el&&(el===t||t.contains(el)||z.pointerEvents==='none'||card.contains(t)))txt.push([b,t])}}
  for(let i=0;i<7;i++)for(let j=0;j<9;j++){const x=full[0]+fw*(i+.5)/7,y=full[1]+fh*(j+.5)/9;tot++;const h2=txt.find(([b])=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);if(h2){cov++;by[(h2[1].className||h2[1].tagName)+':'+h2[1].textContent.trim().slice(0,12)]=1}}
  const pc=Math.round(cov/tot*100);out.push({k:Object.keys(lost).length?'cut':pc>=8?'cover':'ok',p,n:nm(),sel,lost,cov:pc,by:Object.keys(by).slice(0,3),s:[Math.round(r.width),Math.round(r.height)],r:[r.left,r.top,r.right,r.bottom].map(Math.round)})}
 return out}"""


async def scene(b, a, size, sc, sem, sb):
    name, h, act = sc
    w, hh = size
    async with sem:
        c = await b.new_context(viewport={"width": w, "height": hh}, device_scale_factor=1, is_mobile=w < 600, has_touch=w < 600, ignore_https_errors=bool(a.root))
        if a.root:
            import mimetypes

            async def rt(r):
                p = r.request.url.split("?")[0].split("#")[0].replace("https://castverse.app", "").lstrip("/") or "index.html"
                f = os.path.join(a.root, p)
                await (r.fulfill(path=f, content_type=mimetypes.guess_type(f)[0] or "text/plain") if os.path.isfile(f) else r.fulfill(status=404, body=""))
            await c.route("https://castverse.app/**", rt)
        sid = "qa_face_" + os.urandom(3).hex()
        await c.add_init_script("try{localStorage.setItem('dcSid','%s');localStorage.setItem('dc_gate','1');localStorage.setItem('dcInvite','QA');%s}catch(e){}" % (sid, "" if act == "fresh" else "sessionStorage.setItem('dc_onb_ss','1');sessionStorage.setItem('dc_rt_boot','1');localStorage.setItem('dc_unlocked','1')"))
        p = await c.new_page()
        R = {"scene": name, "size": f"{w}x{hh}", "items": []}
        try:
            await p.goto(a.base + "/" + h, wait_until="domcontentloaded", timeout=30000)
            await p.wait_for_timeout(6500)
            if await p.evaluate("()=>/여는 중/.test(document.body.innerText)"):
                await p.wait_for_timeout(5000)
            if act in ACT:
                await p.evaluate("(s)=>{const x=[...document.querySelectorAll(s)].find(e=>e.offsetParent)||document.querySelector(s);x&&x.click()}", ACT[act])
                await p.wait_for_timeout(1800)
            if act == "deck":
                await p.evaluate("()=>{const x=document.querySelector('#rtRoot [data-k=cast],#rtRoot button');x&&x.click()}")
                await p.wait_for_timeout(1800)
            if act == "tpvote":
                await p.evaluate("()=>{typeof setTTab==='function'&&setTTab('vote');const x=[...document.querySelectorAll('button')].find(b=>/배역 투표/.test(b.innerText)&&b.offsetParent);x&&x.click()}")
                await p.wait_for_timeout(1800)
            seen = set()
            for k in range(a.pages):
                for o in await p.evaluate(JS, sb):
                    key = (o["p"], o.get("sel"), o["k"])
                    if o["k"] != "edge" and key not in seen:
                        seen.add(key)
                        o["pg"] = k
                        R["items"].append(o)
                await p.screenshot(path=os.path.join(a.out, f"{name}-{w}-{k}.jpg".replace(" ", "_")), type="jpeg", quality=70)
                y0 = await p.evaluate("()=>{const b=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+60&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.clientHeight>300&&e.offsetParent).pop()||document.scrollingElement;const t=b.scrollTop;b.scrollTop+=innerHeight*.7;return b.scrollTop-t}")
                if not y0:
                    break
                await p.wait_for_timeout(900)
        except Exception as e:
            R["err"] = str(e)[:160]
        await c.close()
        return R


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="https://castverse.app")
    ap.add_argument("--root", default="", help="배포 전 확인: castverse.app 요청을 이 폴더 파일로 대신함")
    ap.add_argument("--size", default="390x844")
    ap.add_argument("--only", default="")
    ap.add_argument("--pages", type=int, default=3)
    ap.add_argument("--out", default="/tmp/face")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    src = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "live_body.html"), encoding="utf-8").read()
    import re
    sb = [re.search(r"https://\w+\.supabase\.co", src).group(0), re.search(r"sb_publishable_[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+", src).group(0)]
    S = [s for s in SCENES if not a.only or any(x in s[0] for x in a.only.split(","))]
    async with async_playwright() as pw:
        exe = "/opt/pw-browsers/chromium"
        b = await pw.chromium.launch(**({"executable_path": exe} if os.path.exists(exe) else {}))
        sem = asyncio.Semaphore(2)
        rs = await asyncio.gather(*[scene(b, a, tuple(map(int, z.split("x"))), s, sem, sb) for z in a.size.split(",") for s in S])
        await b.close()
    json.dump(rs, open(os.path.join(a.out, "result.json"), "w"), ensure_ascii=False, indent=1)
    bad = 0
    for r in rs:
        c = {k: sum(1 for i in r["items"] if i["k"] == k) for k in ("ok", "cut", "cover", "unknown", "noface")}
        print(f"{r['size']} {r['scene']}: 정상 {c['ok']}, 잘림 {c['cut']}, 가림 {c['cover']}, 모름 {c['unknown']}, 얼굴 없음 {c['noface']}" + (" 실패 " + r["err"] if r.get("err") else ""))
        for i in r["items"]:
            if i["k"] in ("cut", "cover"):
                bad += 1
                print(f"   {i['k']} {i['n'][:22]} | {i['sel']} {i['s']} {i['lost'] or ''} {str(i['cov']) + '% ' + str(i['by']) if i['cov'] else ''} pg{i['pg']} {i['p']}")
    print("문제", bad)
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    asyncio.run(main())
