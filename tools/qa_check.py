"""C 기술 변경 적용 후 점검(12/9 이슈 #34 안전장치 6)

사용: python3 tools/qa_check.py [주소 또는 #화면 ...]
  예: python3 tools/qa_check.py "#talk" "#a/아이유" https://castverse.app/#explore
주소를 주지 않으면 기본 화면(캐스팅, 탐색, 이야기, 나)을 엽니다.
각 화면을 휴대폰 크기로 열어 400/500 응답과 콘솔 오류를 모읍니다. 하나라도 있으면 종료 코드 1.
비로그인 QA 방문자로 엽니다(sid가 qa_로 시작해 집계에서 빠짐). 첫 화면 안내는 건너뜁니다.
"""
import sys, time
from playwright.sync_api import sync_playwright

BASE = "https://castverse.app/"
DEFAULT = ["", "#explore", "#talk", "#me"]
# 로그인하지 않아 생기는 정상 거절과 바깥 분석 도구는 오류로 보지 않음
IGNORE = ("cloudflareinsights", "challenges.cloudflare", "googletagmanager", "favicon")


def norm(u):
    if u.startswith("http"):
        return u
    return BASE + (u if u.startswith("#") or u == "" else "#" + u)


def check(page, url):
    bad, cons = [], []
    page.on("response", lambda r: bad.append(f"{r.status} {r.request.method} {r.url[:160]}") if r.status >= 400 and not any(k in r.url for k in IGNORE) and r.status not in (401,) else None)
    page.on("console", lambda m: cons.append(m.text[:200]) if m.type == "error" and not any(k in m.text for k in IGNORE) else None)
    page.on("pageerror", lambda e: cons.append("pageerror " + str(e)[:200]))
    page.goto(url, wait_until="domcontentloaded", timeout=45000)
    page.wait_for_timeout(6000)
    return bad, cons


def main():
    urls = [norm(u) for u in (sys.argv[1:] or DEFAULT)]
    fail = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        for u in urls:
            ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
            ctx.add_init_script("try{localStorage.setItem('dcSid','qa_check_'+Date.now());sessionStorage.setItem('dc_onb_ss','1')}catch(e){}")
            page = ctx.new_page()
            try:
                bad, cons = check(page, u)
            except Exception as e:
                bad, cons = [], [f"열기 실패 {e}"]
            ok = not bad and not cons
            fail |= not ok
            print(("통과 " if ok else "실패 ") + u)
            for x in bad:
                print("  응답 " + x)
            for x in cons:
                print("  콘솔 " + x)
            ctx.close()
        b.close()
    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
