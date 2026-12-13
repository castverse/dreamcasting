"""12/12 David: 배포 뒤 휴대폰 크기 화면 자동 점검.
python3 tools/shots.py [--base https://castverse.app] [--out /tmp/shots]
게스트(로그인 전) 기준으로 핵심 장면을 찍고, 콘솔 오류와 함께 index.html 한 장으로 모음.
로그인 장면은 QA 계정 세션이 필요해 아직 제외(운영 키를 채팅에 받지 않음)."""
import base64, argparse, asyncio, html, json, os, time
from playwright.async_api import async_playwright

SCENES = [
    ("01 첫 화면(처음 온 사람)", "", {"fresh": True}),
    ("02 캐스팅 덱", "#cast", {}),
    ("03 배역 카드 고른 뒤", "#cast", {"act": "deck_pick"}),
    ("04 VS 한판 고르기 전", "#vs", {}),
    ("05 VS 한판 고른 뒤", "#vs", {"act": "vs_pick"}),
    ("06 촉", "#pm", {}),
    ("07 리그", "#league", {}),
    ("08 탐색 작품", "#explore", {}),
    ("09 탐색 배우", "#actors", {}),
    ("10 탐색 배역", "#types", {}),
    ("11 이야기", "#talk", {}),
    ("12 배우 페이지", "#a/%EB%B0%95%EC%9D%80%EB%B9%88", {}),
    ("13 판 화면", "#gaekkot", {}),
    ("14 AI 연결 안내", "#agent", {}),
    ("15 나(로그인 전)", "#me", {}),
    ("16 탐색 칩 소설 실사화", "#explore", {"act": "chip:wn"}),
    ("17 탐색 칩 리메이크 2.0", "#explore", {"act": "chip:k2"}),
    ("18 탐색 칩 미국판", "#explore", {"act": "chip:k2us"}),
    ("19 탐색 칩 중국판", "#explore", {"act": "chip:k2cn"}),
    ("20 탐색 칩 일본판", "#explore", {"act": "chip:k2jp"}),
    ("21 탐색 칩 IP 실사화", "#explore", {"act": "chip:ip2live"}),
    ("22 탐색 칩 실화 캐스팅", "#explore", {"act": "chip:bio"}),
    ("23 열린 판 모두 보기 시트", "#explore", {"act": "allsheet"}),
    ("24 배역 지도 칸 시트", "#types", {"act": "typecell"}),
    ("25 다시 연 판(대장금)", "#aut333", {}),
    ("26 외국 배우 페이지", "#a/%ED%81%AC%EB%A6%AC%EC%8A%A4%20%EC%97%90%EB%B0%98%EC%8A%A4", {}),
    ("27 작품 제안판", "#props", {}),
    ("28 CF 캐스팅", "#cf", {}),
    ("29 리그 영입 시장", "#league", {"act": "market"}),
    ("30 이야기 소식 시트", "#talk", {"act": "news"}),
]


async def scene(browser, base, name, hsh, opt, out, i):
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                    user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1 CastverseQA")
    if not opt.get("fresh"):
        await ctx.add_init_script("try{sessionStorage.setItem('dc_onb_ss','1');localStorage.setItem('dcSid','qa_shot_'+Math.random().toString(36).slice(2,10))}catch(e){}")
    else:
        await ctx.add_init_script("try{localStorage.setItem('dcSid','qa_shot_'+Math.random().toString(36).slice(2,10))}catch(e){}")
    # 브라우저 이벤트 구독(pageerror, console, response)을 켜면 첫 화면 캡처가 멈추는 일이 있어 오류는 페이지 안에서 모음
    await ctx.add_init_script("window.__qe=[];addEventListener('error',e=>__qe.push('JS '+(e.message||'')));const _ce=console.error;console.error=function(...a){try{__qe.push('콘솔 '+a.map(String).join(' ').slice(0,180))}catch(e){};return _ce.apply(this,a)};addEventListener('unhandledrejection',e=>__qe.push('JS 약속 '+String(e.reason&&e.reason.message||e.reason).slice(0,150)))")
    page = await ctx.new_page()
    errs = []
    t0 = time.time()
    try:
        await page.goto(base + "/" + hsh, wait_until="domcontentloaded", timeout=30000)
        await page.wait_for_timeout(6500)
        if opt.get("act") == "deck_pick":
            el = await page.query_selector(".hc .card.on, .hc .card")
            if el:
                await el.click(); await page.wait_for_timeout(400); await el.click(); await page.wait_for_timeout(2500)
        if opt.get("act") == "vs_pick":
            sel = "#duel .fight button, #duel .fight .l, #duel .xk-pair button, #duel [data-cfd='pick']"
            for _ in range(2):
                try:
                    await page.locator(sel).first.click(timeout=5000); await page.wait_for_timeout(400)
                except Exception:
                    pass
            await page.wait_for_timeout(1800)
        act = opt.get("act") or ""
        if act.startswith("chip:"):
            await page.evaluate("(c)=>{const b=[...document.querySelectorAll('.c2chips button:not(.c2-dup)')].find(x=>x.dataset.c===c);if(b)b.click()}", act[5:]); await page.wait_for_timeout(1800)
        elif act in ("allsheet", "typecell", "market", "news"):
            sel = {"allsheet": "[data-act=c2allsh]", "typecell": ".rm-cell[data-act=rtcell]", "market": "[data-act=flmkt]", "news": ".nw-it,[data-act=nwopen]"}[act]
            try:
                await page.locator(sel).first.click(timeout=4000); await page.wait_for_timeout(1800)
            except Exception:
                errs.append("누를 곳을 찾지 못함: " + sel)
        f = f"{i:02d}.png"
        try:
            await page.screenshot(path=os.path.join(out, f), animations="disabled", timeout=20000)
        except Exception:
            cdp = await ctx.new_cdp_session(page)
            d = await cdp.send("Page.captureScreenshot", {"format": "png"})
            open(os.path.join(out, f), "wb").write(base64.b64decode(d["data"]))
        # 화면 밖으로 넘친 가로 스크롤, 탭바에 가린 버튼 같은 간단한 점검
        errs += [x[:200] for x in await page.evaluate("(window.__qe||[]).concat(performance.getEntriesByType('resource').filter(r=>r.responseStatus>=400&&!/favicon/.test(r.name)).map(r=>r.responseStatus+' '+r.name.split('?')[0].slice(-90)))")]
        chk = await page.evaluate("""(FIT)=>{const o=[];const W=innerWidth;if(document.documentElement.scrollWidth>W+2)o.push('가로로 넘침 '+document.documentElement.scrollWidth+'px');
          const ts=[...document.querySelectorAll('.toast,#toast,[role=status]')].filter(e=>e.offsetParent&&/못했|오류|실패|rate_limited/.test(e.textContent||'')).map(e=>e.textContent.trim().slice(0,60));if(ts.length)o.push('오류 알림: '+ts.join(' / '));
          if(document.body.dataset.view==='explore'&&document.querySelector('#home .c2w.one')){const w=document.querySelector('#home .c2w.one');const f=w.querySelectorAll('.c2f').length;if(f<3)o.push('탐색 타일 '+f+'개(3개 기대)')}
          const imgs=[...document.images].filter(i=>i.offsetParent&&i.complete&&!i.naturalWidth);if(imgs.length)o.push('깨진 이미지 '+imgs.length+'개');
          const tb=document.getElementById('tabbar');if(tb&&FIT){const t=tb.getBoundingClientRect().top;const hid=[...document.querySelectorAll('button,a')].filter(b=>{const r=b.getBoundingClientRect();if(!(b.offsetParent&&r.height>20&&r.top<t&&r.bottom>t+4&&!tb.contains(b)))return false;const x=Math.max(2,Math.min(innerWidth-2,(r.left+r.right)/2)),e=document.elementFromPoint(x,t-3);return !!e&&(e===b||b.contains(e))});if(hid.length)o.push('탭바에 걸친 버튼 '+hid.length+'개')}
          return o}""", hsh in ("#cast", "#vs") and not opt.get("act"))
        return {"name": name, "hash": hsh or "(첫 화면)", "file": f, "errs": errs[:6], "chk": chk, "sec": round(time.time() - t0, 1)}
    except Exception as e:
        return {"name": name, "hash": hsh, "file": None, "errs": errs[:6] + [str(e)[:200]], "chk": [], "sec": round(time.time() - t0, 1)}
    finally:
        await ctx.close()


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--base", default="https://castverse.app"); ap.add_argument("--out", default="/tmp/shots")
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        res = []
        # 첫 장면이 브라우저 첫 실행과 겹치면 캡처가 멈추는 일이 있어 한 번 미리 열어 둠
        w = await b.new_page()
        try:
            await w.goto(a.base + "/", wait_until="domcontentloaded", timeout=30000); await w.wait_for_timeout(3000)
        except Exception:
            pass
        await w.close()
        for i, (n, h, o) in enumerate(SCENES, 1):
            try:
                res.append(await asyncio.wait_for(scene(b, a.base, n, h, o, a.out, i), 90))
            except asyncio.TimeoutError:
                res.append({"name": n, "hash": h or "(첫 화면)", "file": None, "errs": ["90초 안에 끝나지 않음"], "chk": [], "sec": 90})
            print(res[-1]["name"], res[-1]["sec"], flush=True)
        await b.close()
    json.dump(res, open(os.path.join(a.out, "result.json"), "w"), ensure_ascii=False, indent=1)
    cards = "".join(
        f"""<figure><figcaption><b>{html.escape(r['name'])}</b><small>{html.escape(r['hash'])}, {r['sec']}초</small></figcaption>
        {f'<img src="{r["file"]}" alt="{html.escape(r["name"])}" loading="lazy">' if r['file'] else '<div class="no">찍지 못함</div>'}
        {''.join(f'<p class="w">{html.escape(c)}</p>' for c in r['chk'])}{''.join(f'<p class="e">{html.escape(e)}</p>' for e in r['errs'])}</figure>""" for r in res)
    bad = sum(1 for r in res if r['errs'] or r['chk'])
    stamp = time.strftime("%Y-%m-%d %H:%M", time.localtime())
    open(os.path.join(a.out, "index.html"), "w").write(f"""<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>캐스트버스 화면 자동 점검</title>
<style>body{{margin:0;background:#0b0b10;color:#eee;font:14px/1.5 system-ui,sans-serif}}header{{padding:16px}}h1{{margin:0;font-size:20px}}header p{{color:#9a9aab;margin:4px 0 0}}
main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;padding:0 16px 40px}}figure{{margin:0;background:#15151c;border:1px solid #262630;border-radius:14px;padding:8px}}
figcaption b{{display:block;font-size:13px}}figcaption small{{color:#9a9aab;font-size:11px}}img{{width:100%;border-radius:10px;margin-top:6px;display:block}}.no{{height:200px;display:grid;place-items:center;color:#888}}
.e{{color:#ff8fb3;font-size:11px;margin:4px 0 0;word-break:break-all}}.w{{color:#f2c14e;font-size:11.5px;margin:4px 0 0}}</style></head>
<body><header><h1>캐스트버스 화면 자동 점검</h1><p>{stamp} PT, 게스트(로그인 전), 아이폰 크기 390x844. 장면 {len(res)}개 중 오류나 경고가 있는 장면 {bad}개</p></header><main>{cards}</main></body></html>""")
    print(json.dumps({"scenes": len(res), "flagged": bad}, ensure_ascii=False))

asyncio.run(main())
