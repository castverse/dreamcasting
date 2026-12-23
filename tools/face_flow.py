#!/usr/bin/env python3
"""얼굴 잘림 검사 2: 들어가려면 손이 가는 화면. 사용: python3 -I tools/face_flow.py lg|mk|rp [--root .] [--out 폴더]
lg 배우를 채운 리그 팀과 좌석 시트, mk 영입 시장, rp 첫 6표와 첫 리포트. 리그는 로그인 대신 가짜 응답으로 그림. 쓰기 요청은 막고 읽기만 함.
--root를 주면 castverse.app 대신 그 폴더의 빌드를 엶(배포 전 확인). 규칙: docs/rules/2026-12-22-face-fit.md"""
import argparse,asyncio,base64,json,mimetypes,os,re,sys,time
from collections import Counter
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from face_check import JS
ap=argparse.ArgumentParser();ap.add_argument('what',choices=['lg','mk','rp']);ap.add_argument('--root');ap.add_argument('--out',default='/tmp/face_flow');AR=ap.parse_args()
R=AR.root and os.path.abspath(AR.root);O=AR.out;os.makedirs(O,exist_ok=True)
async def ctx(b,w,h,dpr=1):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,is_mobile=w<600,has_touch=w<600,ignore_https_errors=True)
    async def rt(r):
        p=r.request.url.split('?')[0].split('#')[0].replace('https://castverse.app','').lstrip('/') or 'index.html'
        f=os.path.join(R,p)
        if os.path.isfile(f): await r.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'text/plain')
        else: await r.fulfill(status=404,body='')
    if R: await c.route('https://castverse.app/**',rt)
    await c.route('**/*cloudflare*/**',lambda r:r.abort())
    await c.add_init_script("try{sessionStorage.setItem('dc_onb_ss','1');sessionStorage.setItem('dc_rt_boot','1');localStorage.setItem('dcSid','qa_face1');localStorage.setItem('dc_unlocked','1')}catch(e){}")
    return c
src=open(os.path.join(HERE,'../src/live_body.html')).read()
SB=re.search(r"https://\w+\.supabase\.co",src).group(0);KEY=re.search(r"eyJ[\w-]+\.[\w-]+\.[\w-]+",src).group(0)
M=[(1,"김고은",30,"kr"),(3,"이종석",30,"kr"),(5,"수지",30,"kr"),(6,"라이언 고슬링",30,"intl"),(14,"박보검",30,"kr"),(39,"로버트 패틴슨",30,"intl"),(62,"톰 하디",30,"intl"),(122,"브래드 피트",30,"intl"),(164,"성룡",30,"cn"),(343,"짐 캐리",30,"intl"),(393,"벤 애플렉",30,"intl"),(573,"박서준",30,"kr"),(598,"김선호",30,"kr"),(599,"공효진",30,"kr"),(601,"류준열",30,"kr"),(873,"송지효",30,"kr"),(1054,"톰 행크스",30,"intl"),(1070,"엠마 스톤",30,"intl"),(1087,"스칼렛 요한슨",30,"intl"),(1144,"모니카 벨루치",30,"intl")]
T=[[0,14,17,6,11],[1,9,13,19,7],[16,18,5,2,12],[3,4,8,10,15]]
pk=lambda i:dict(pid=M[i][0],name=M[i][1],cost=20,pts=37,at='2026-12-15T00:00:00Z')
def me(t): return dict(round=1,week=1,starts='2026-12-15T00:00:00Z',ends='2027-01-12T00:00:00Z',budget=100,used=100 if t else 40,adds_left=0,free=True,done=True,total=185,parts={},picks=[pk(i) for i in t],rank=3,teams=12,boost=M[t[0]][0] if t else None,top10=2)
mk=[dict(pid=p,name=n,cost=c,base=c,trend=1 if k%3==0 else 0,pts7=60-k,hist=[{'no':j,'pts':10+k*j} for j in range(4)],mine=False,sel=12,adds=2,races=2,reg=r) for k,(p,n,c,r) in enumerate(M)]
j=lambda o:base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
UID='00000000-0000-4000-8000-0000000000fa'
SES={'access_token':j({'alg':'HS256'})+'.'+j({'sub':UID,'exp':int(time.time())+86400,'role':'authenticated'})+'.x','refresh_token':'x','token_type':'bearer','expires_in':86400,'expires_at':int(time.time())+86400,'user':{'id':UID,'aud':'authenticated','role':'authenticated','email':'qa@local.test','app_metadata':{},'user_metadata':{},'is_anonymous':False}}
async def shot(p,n,out):
    await p.screenshot(path=f'{O}/{n}.jpg',type='jpeg',quality=75)
    for o in await p.evaluate(JS,[SB,KEY]):
        out.append((n,o))
async def mock(c,fx):
    async def rt(r):
        q=r.request;f=q.url.split('?')[0].rsplit('/',1)[-1]
        if f in fx: return await r.fulfill(json=fx[f],headers={'access-control-allow-origin':'*'})
        if '/auth/v1/' in q.url: return await r.fulfill(json=SES['user'],headers={'access-control-allow-origin':'*'})
        if q.method=='POST' and ('/rpc/' not in q.url and '/rest/' in q.url or re.search(r'save|track|claim|device|_put|_set|log|vote_|cheer|fit',f) ) and not re.match('(vote_deck|votes_dna|c2)',f): return await r.fulfill(json=None,headers={'access-control-allow-origin':'*'})
        h={**q.headers,'authorization':'Bearer '+KEY};await r.continue_(headers=h)
    await c.route(SB+'/**',rt)
async def league(b,w,h,t,out,mkt=False):
    c=await ctx(b,w,h);n=f'lg{t}-{w}'
    prof=dict(id=UID,nickname='QA',avatar=None,private=True,created_at='2026-01-01')
    await mock(c,{'fl_me':me([] if mkt else T[t]),'fl_market':mk,'fl_board':[],'fl_pod_me':None,'profiles':prof,'my_acct':{'saved':True},'user_role':None})
    await c.add_init_script("try{localStorage.setItem('sb-%s-auth-token',%s);localStorage.setItem('dc_tn20261216','1');localStorage.setItem('dc_tn20270114','1');sessionStorage.setItem('cnsAsk','1')}catch(e){}"%(SB.split('//')[1].split('.')[0],json.dumps(json.dumps(SES))))
    p=await c.new_page()
    try:
        await p.goto('https://castverse.app/#league',wait_until='domcontentloaded');await p.wait_for_timeout(9000)
        if mkt:
            await p.evaluate("()=>[...document.querySelectorAll('[data-act=flmkt]')].pop()?.click()");await p.wait_for_timeout(3500);await shot(p,'mk-'+str(w),out)
            await p.evaluate("()=>{const e=document.querySelector('#flSheet .fl-mk');let x=e;while(x&&x.scrollHeight<=x.clientHeight+20)x=x.parentElement;x&&(x.scrollTop+=500)}");await p.wait_for_timeout(1200);await shot(p,'mk2-'+str(w),out)
        else:
            await shot(p,n,out)
            await p.evaluate("()=>document.querySelector('[data-act=flseat]')?.click()");await p.wait_for_timeout(2000);await shot(p,n+'-seat',out)
    except Exception as e: print(n,str(e)[:200])
    await c.close()
async def report(b,w,h,k,out):
    c=await ctx(b,w,h);n=f'rp{k}-{w}'
    await mock(c,{});await c.add_init_script("try{localStorage.removeItem('dc_unlocked');sessionStorage.removeItem('dc_onb_ss');sessionStorage.removeItem('dc_rt_boot');localStorage.setItem('dc_gate','1');localStorage.setItem('dcInvite','QA')}catch(e){}")
    p=await c.new_page()
    try:
        await p.goto('https://castverse.app/',wait_until='domcontentloaded');await p.wait_for_selector('#fstov .fst-c',timeout=25000);await p.wait_for_timeout(2500)
        await p.locator('#fstov .fst-c').nth(k).click()
        for v in range(6):
            await p.wait_for_selector('[data-act="hc-go"]:visible',timeout=15000);await p.wait_for_timeout(1000)
            if v%2 or await p.locator('#hcGo[disabled]').count(): await p.evaluate("()=>document.querySelectorAll('.card[data-hc]')[1]?.click()");await p.wait_for_timeout(600)
            await shot(p,f'{n}-deck{v}',out)
            await p.locator('[data-act="hc-go"]:visible').first.click()
            await p.wait_for_selector('#dkPeek [data-act="peek-x"]',timeout=12000);await p.wait_for_timeout(900)
            await shot(p,f'{n}-peek{v}',out);await p.locator('#dkPeek [data-act="peek-x"]').first.click()
        await p.wait_for_selector('#dna .dns-c.on',timeout=30000)
        for s in range(6):
            await p.wait_for_timeout(1700);await shot(p,f'{n}-s{s}',out)
            if await p.locator('#dna [data-act="fst-anchor"]:visible').count():
                await p.locator('#dna [data-act="fst-anchor"]:visible').last.click();await p.wait_for_timeout(2500);await shot(p,n+'-open',out);break
            await p.evaluate("()=>{const b=[...document.querySelectorAll('#dna .dns-c.on .dns-nav button')].filter(x=>x.getClientRects().length);b.length&&b[b.length-1].click()}")
    except Exception as e: print(n,str(e)[:300]);await p.screenshot(path=f'{O}/{n}-err.jpg',type='jpeg')
    await c.close()
async def main():
    out=[];which=AR.what;S=asyncio.Semaphore(3)
    async with async_playwright() as pw:
        b=await pw.chromium.launch(executable_path='/opt/pw-browsers/chromium')
        async def g(x):
            async with S: await x
        L=[league(b,390,844,t,out) for t in range(4)]+[league(b,360,640,t,out) for t in (0,1)]  if which=='lg' else [league(b,390,844,0,out,True),league(b,360,640,0,out,True)] if which=='mk' else [report(b,390,844,0,out),report(b,360,640,5,out)]
        await asyncio.gather(*map(g,L));await b.close()
    print(Counter(o['k'] for _,o in out))
    for n,o in out:
        if o['k'] in('cut','cover'): print(n,o['k'],o['n'][:20],o['sel'],o['s'],o['lost'] or '',o['cov'],o['by'],o['p'][:12])
asyncio.run(main())
