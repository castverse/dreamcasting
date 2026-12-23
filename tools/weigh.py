"""첫 방문 때 받는 용량. python3 -I tools/weigh.py [--root .]  규칙: docs/rules/2026-12-23-first-weight.md"""
import argparse, asyncio, collections, gzip, mimetypes, os, sys
from playwright.async_api import async_playwright
ap = argparse.ArgumentParser(); ap.add_argument("--root", default=""); ap.add_argument("--out", default="/tmp/weigh"); A = ap.parse_args()
STEPS = [("입구", None, 8), ("코드", "(()=>{document.getElementById('gtIn').value='ABCDEFGH';document.getElementById('gtGo').click();return 1})()", 3),
         ("최애 고르기", "(()=>{const b=document.getElementById('gtGuest');b&&b.click();return !!b})()", 7),
         ("첫 카드", "(()=>{const b=document.querySelector('#fstov .fst-c');b&&b.click();return !!b})()", 8),
         ("첫 표", "(()=>{const b=document.getElementById('hcGo');b&&b.click();return !!b})()", 5)]
async def main():
    os.makedirs(A.out, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium" if os.path.exists("/opt/pw-browsers/chromium") else None)
        c = await b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=3, is_mobile=True, has_touch=True)
        if A.root:
            async def h(r):
                f = os.path.join(A.root, r.request.url.split("castverse.app/")[1].split("?")[0].split("#")[0] or "index.html")
                if os.path.isfile(f): await r.fulfill(status=200, body=open(f, "rb").read(), content_type=mimetypes.guess_type(f)[0] or "text/plain")
                else: await r.fulfill(status=404)
            await c.route("https://castverse.app/**", h)
        pg = await c.new_page(); cdp = await c.new_cdp_session(pg); await cdp.send("Network.enable")
        R, rows, st = {}, [], ["입구"]
        cdp.on("Network.responseReceived", lambda e: R.__setitem__(e["requestId"], (e["response"]["url"], e["type"])))
        def fin(e):
            u, t = R.get(e["requestId"], ("?", "?")); n = e["encodedDataLength"]
            if A.root and "castverse.app/assets/app" in u: n = len(gzip.compress(open(os.path.join(A.root, u.split("castverse.app/")[1]), "rb").read()))
            rows.append((st[0], n, t, u))
        cdp.on("Network.loadingFinished", fin)
        await pg.goto("https://castverse.app/", wait_until="commit")
        for i, (n, js, w) in enumerate(STEPS):
            st[0] = n
            if js and not await pg.evaluate(js): print("누를 것이 없음:", n); sys.exit(1)
            await asyncio.sleep(w); await pg.screenshot(path=f"{A.out}/{i}.png")
        g = collections.OrderedDict((s[0], collections.Counter()) for s in STEPS)
        for s, n, t, u in rows: g[s][t] += n
        for s, v in g.items(): print(f"{s}: {sum(v.values())//1024}KB", {k: x//1024 for k, x in v.items() if x > 1024})
        print("합계", sum(r[1] for r in rows)//1024, "KB, 요청", len(rows))
        for r in sorted(rows, key=lambda r: -r[1])[:8]: print(" ", r[1]//1024, "KB", r[0], r[3][:100])
        await b.close(); sys.exit(1 if sum(g["입구"].values()) > 3 << 20 else 0)
asyncio.run(main())
