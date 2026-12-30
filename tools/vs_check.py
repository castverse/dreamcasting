"""12/12 VS 한판 연출 검사. 리팩터링 전후로 돌려 연출이 그대로인지 확인.
python3 -I tools/vs_check.py --save            # 지금 상태를 기준값으로 저장(tools/vs_baseline.json)
python3 -I tools/vs_check.py                   # 기준값과 비교 + 원칙 검사
python3 -I tools/vs_check.py --base URL --only role
실서비스 ?vsfx=<종류> 고정 대결 모드를 씀(표와 기록은 서버에 남지 않음, src/live_qa.js).
보는 것: 화면이 계산한 값(사진 배율과 위치, 자르기, 필터, 투명도, 보임, 글자 방향, 위치와 크기)과 움직임 이름과 길이.
원칙 검사(CLAUDE.md VS 한판 연출 원칙): 등장 1초, 사진 크기와 위치 불변, 두 번 탭 확정(12/13), 다른 쪽 가림, 스티커, 되돌리기 6초, 1.5초 뒤 다음 판(12/22), 이름 가로."""
import argparse, asyncio, json, mimetypes, os, sys
from playwright.async_api import async_playwright

KINDS = ["role", "chem", "cf", "ad"]
HERE = os.path.dirname(os.path.abspath(__file__))
BASE_FILE = os.path.join(HERE, "vs_baseline.json")
UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1 CastverseQA"
PROPS = ["backgroundSize", "backgroundPosition", "clipPath", "filter", "opacity", "visibility", "display", "writingMode", "objectFit", "objectPosition", "borderTopColor", "borderTopWidth"]

SNAP_JS = r"""(props)=>{const root=document.querySelector('#duel');if(!root)return null;const out=[];
 const key=el=>{let p=[],e=el;while(e&&e!==root){let i=0,s=e;while((s=s.previousElementSibling))i++;p.unshift(e.tagName.toLowerCase()+(e.classList.length?'.'+[...e.classList].filter(c=>!/^(intro|vjw)$/.test(c)).sort().join('.'):'')+':'+i);e=e.parentElement}return p.join('>')};
 const els=[root,...root.querySelectorAll('*')];const u=document.getElementById('vsUndo');if(u)els.push(u);
 for(const el of els){if(['svg','path','i','br'].includes(el.tagName.toLowerCase()))continue;const cs=getComputedStyle(el),r=el.getBoundingClientRect();
  const o={k:el.id==='vsUndo'?'#vsUndo':key(el),r:[r.x,r.y,r.width,r.height].map(Math.round)};for(const p of props)o[p]=cs[p];if(cs.backgroundImage&&cs.backgroundImage!=='none'&&/url\(/.test(cs.backgroundImage))o.bi=1;if(el.tagName==='IMG')o.bi=1;
  const t=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();if(t)o.t=t.slice(0,40);out.push(o)}
 return out}"""

ANIM_JS = """()=>document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.closest&&a.effect.target.closest('#duel')).map(a=>({n:a.animationName||a.transitionProperty||'?',d:Math.round(a.effect.getTiming().duration||0),c:[...a.effect.target.classList].join('.')}))"""


async def tap(page, side):
    """사람처럼 그 쪽 사진 칸의 바깥쪽을 누름(사선으로 겹친 칸은 가운데를 누르면 다른 쪽이 잡힘)"""
    r = await page.evaluate("(v)=>{const b=document.querySelector('#duel [data-v=\"'+v+'\"][data-act]');if(!b)return null;const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}", side)
    if not r:
        raise RuntimeError("고르기 칸 없음 " + side)
    x, y, w, h = r
    # 12/13 David: 두 번 탭으로 확정(첫 탭 고르기, 같은 쪽 한 번 더 확정)
    await page.mouse.click(x + w * (0.22 if side == "a" else 0.78), y + h * 0.5)
    await page.wait_for_timeout(700)
    r = await page.evaluate("(v)=>{const b=document.querySelector('#duel [data-v=\"'+v+'\"][data-act]');if(!b)return null;const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}", side)
    if r:
        x, y, w, h = r
        await page.mouse.click(x + w * (0.22 if side == "a" else 0.78), y + h * 0.5)


async def wait_ready(page, n0=None, timeout=20000):
    js = "(n0)=>window.__vsfx&&window.__vsfx.ready&&document.querySelector('#duel .vsf')&&(n0==null||window.__vsfx.n>n0)"
    await page.wait_for_function(js, arg=n0, timeout=timeout)


async def local(ctx, root):
    """배포 전 확인: castverse.app 요청을 이 폴더 파일로 대신함"""
    async def rt(r):
        p = r.request.url.split("?")[0].split("#")[0].replace("https://castverse.app", "").lstrip("/") or "index.html"
        f = os.path.join(root, p)
        await (r.fulfill(path=f, content_type=mimetypes.guess_type(f)[0] or "text/plain") if os.path.isfile(f) else r.fulfill(status=404, body=""))
    await ctx.route("https://castverse.app/**", rt)


async def run_kind(browser, base, kind, root=""):
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA, ignore_https_errors=bool(root))
    if root:
        await local(ctx, root)
    await ctx.add_init_script("try{sessionStorage.setItem('dc_onb_ss','1');localStorage.setItem('dcSid','qa_vs_'+Math.random().toString(36).slice(2,10));localStorage.removeItem('dc_vsskip')}catch(e){}")
    page = await ctx.new_page()
    R = {"kind": kind}
    try:
        await page.goto(f"{base}/?vsfx={kind}#vs", wait_until="domcontentloaded", timeout=30000)
        await wait_ready(page)
        await page.wait_for_timeout(150)
        R["intro"] = await page.evaluate(ANIM_JS)
        await page.wait_for_timeout(2200)
        R["idle"] = await page.evaluate(SNAP_JS, PROPS)
        n_before = await page.evaluate("window.__vsfx.n")
        await tap(page, "a")
        await page.wait_for_timeout(900)  # 12/22: 확정 뒤 1.5초면 다음 판으로 넘어가므로 그 전에 읽음
        R["pick"] = await page.evaluate(SNAP_JS, PROPS)
        R["undo_vis"] = await page.evaluate("(()=>{const u=document.getElementById('vsUndo');if(!u)return false;const s=getComputedStyle(u);return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0})()")
        if R["undo_vis"]:
            await page.locator("#vsUndo").click(timeout=3000)
            await page.wait_for_timeout(1500)
            R["undone"] = await page.evaluate(SNAP_JS, PROPS)
            R["undone_n"] = await page.evaluate("window.__vsfx.n")
        await tap(page, "b")
        await page.wait_for_timeout(300)
        n_pick = await page.evaluate("window.__vsfx.n")
        try:
            await wait_ready(page, n_pick, timeout=7000)
            R["next_ok"] = True
        except Exception:
            R["next_ok"] = False
        R["undo_after_next"] = await page.evaluate("!!document.getElementById('vsUndo')&&getComputedStyle(document.getElementById('vsUndo')).display!=='none'")
        R["errors"] = await page.evaluate("(window.__qe||[]).slice(0,5)")
        R["n0"] = n_before
    except Exception as e:
        R["fail"] = str(e)[:300]
    await ctx.close()
    return R


def photos(snap):
    return {o["k"]: o for o in snap or [] if o.get("bi")}


def principles(R):
    bad = []
    k = R["kind"]
    if R.get("fail"):
        return [f"실행 실패: {R['fail']}"]
    if k in ("role", "cf"):
        ds = sorted({a["d"] for a in R["intro"] if a["n"] in ("vfInL", "vfInR")})
        if ds != [1000]:
            bad.append(f"등장 연출 길이 {ds} (원칙: 1초, vfInL/vfInR)")
    idle, pick = photos(R["idle"]), photos(R["pick"])
    for key, a in idle.items():
        b = pick.get(key)
        if not b or b.get("visibility") == "hidden" or b.get("opacity") == "0" or b.get("display") == "none":
            continue
        if (a["backgroundSize"], a["backgroundPosition"]) != (b["backgroundSize"], b["backgroundPosition"]):
            bad.append(f"고른 뒤 사진 배율이나 위치가 바뀜: {key[-60:]} {a['backgroundSize']} {a['backgroundPosition']} -> {b['backgroundSize']} {b['backgroundPosition']}")
        if a["r"][2:] != b["r"][2:] and k in ("chem", "ad"):
            bad.append(f"고른 뒤 사진 칸 크기가 바뀜: {key[-60:]} {a['r'][2:]} -> {b['r'][2:]}")
    txt = " ".join(o.get("t", "") for o in R["pick"] or [])
    if "캐스팅 완료" not in txt and "CAST!" not in txt and "PICK!" not in txt:
        bad.append("확정 스티커(캐스팅 완료/PICK!) 없음")
    vert = [o["k"][-50:] for st in ("idle", "pick") for o in R.get(st) or [] if o.get("writingMode", "horizontal-tb") != "horizontal-tb" and o.get("t")]
    if vert:
        bad.append(f"세로 글자: {vert[:3]}")
    if not R.get("undo_vis"):
        bad.append("확정 뒤 되돌리기 버튼이 안 보임")
    elif R.get("undone"):
        a, b = photos(R["idle"]), photos(R["undone"])
        diff = [x for x in a if x in b and (a[x]["backgroundSize"], a[x]["backgroundPosition"], a[x]["r"][2:]) != (b[x]["backgroundSize"], b[x]["backgroundPosition"], b[x]["r"][2:])]  # 12/22: 사진이 사선을 따라 옆으로 미끄러지므로 가로 자리는 비교하지 않음
        if diff:
            bad.append(f"되돌리기 뒤 고르기 전과 다른 사진 {len(diff)}개")
    if not R.get("next_ok"):
        bad.append("확정 뒤 자동으로 다음 판이 안 나옴")
    if not R.get("undo_after_next"):
        bad.append("다음 판으로 넘어간 뒤 되돌리기 버튼이 사라짐(원칙: 6초 동안 남음)")
    if R.get("errors"):
        bad.append(f"오류: {R['errors']}")
    return bad


def compare(old, new):
    out = []
    for st in ("idle", "pick", "undone"):
        a = {o["k"]: o for o in old.get(st) or []}
        b = {o["k"]: o for o in new.get(st) or []}
        for k in a.keys() - b.keys():
            out.append(f"[{st}] 사라진 요소 {k[-70:]}")
        for k in b.keys() - a.keys():
            out.append(f"[{st}] 새 요소 {k[-70:]}")
        for k in a.keys() & b.keys():
            for p in ["r"] + PROPS + ["t"]:
                x, y = a[k].get(p), b[k].get(p)
                if p == "r" and x and y and all(abs(i - j) <= 1 for i, j in zip(x, y)):
                    continue
                if x != y:
                    out.append(f"[{st}] {k[-60:]} {p}: {x} -> {y}")
    ia = sorted((x["n"], x["d"], x["c"]) for x in old.get("intro") or [])
    ib = sorted((x["n"], x["d"], x["c"]) for x in new.get("intro") or [])
    if ia != ib:
        out.append(f"[intro] 움직임 달라짐: {ia} -> {ib}")
    return out


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="https://castverse.app")
    ap.add_argument("--save", action="store_true")
    ap.add_argument("--only")
    ap.add_argument("--root", default="", help="배포 전 확인: castverse.app 대신 이 폴더의 파일로")
    a = ap.parse_args()
    kinds = [a.only] if a.only else KINDS
    async with async_playwright() as p:
        exe = "/opt/pw-browsers/chromium"
        br = await p.chromium.launch(**({"executable_path": exe} if os.path.exists(exe) else {}))
        res = dict(zip(kinds, await asyncio.gather(*[run_kind(br, a.base, k, a.root) for k in kinds])))
        await br.close()
    base = json.load(open(BASE_FILE)) if os.path.exists(BASE_FILE) else {}
    total = 0
    for k in kinds:
        pr = principles(res[k])
        df = [] if a.save or k not in base else compare(base[k], res[k])
        total += len(pr) + len(df)
        print(f"== {k}: 원칙 {'통과' if not pr else str(len(pr)) + '건'}, 기준값 차이 {'저장함' if a.save else (len(df) if k in base else '기준값 없음')}")
        for x in pr:
            print("  원칙:", x)
        for x in df[:40]:
            print("  차이:", x)
    if a.save:
        base.update(res)
        json.dump(base, open(BASE_FILE, "w"), ensure_ascii=False, indent=0)
        print("기준값 저장:", BASE_FILE)
    sys.exit(1 if total and not a.save else 0)


asyncio.run(main())
