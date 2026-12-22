#!/usr/bin/env python3
"""의도 검사 실행기(12/20 David). qa/intent.json의 journey를 사파리 엔진(WebKit) 아이폰 크기로 실제 사이트에서 따라가며
기대 모습(expect)을 하나씩 판정한다.

  python3 -I tools/intent_check.py                  # 세 크기(safari, mini, app) 모두
  python3 -I tools/intent_check.py --p safari --j first
  python3 -I tools/intent_check.py --base https://castverse.app --out /tmp/intent

결과: <out>/result.json, <out>/report.md, 실패한 검사 화면 <out>/<profile>_<id>.png. 실패가 있으면 종료 코드 1.
QA 방문 번호(qa_)로 들어가므로 서버 집계와 데이터 상품에서는 빠진다.
"""
import argparse, asyncio, json, os, re, sys, time
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
SPEC = json.loads((ROOT / 'qa' / 'intent.json').read_text())

PERSONA = {
    'new': "try{if(!localStorage.getItem('dcSid'))localStorage.setItem('dcSid','qa_in_'+Math.random().toString(36).slice(2,9))}catch(e){}",
    'back': "try{if(!localStorage.getItem('dcSid')){localStorage.setItem('dcSid','qa_ib_'+Math.random().toString(36).slice(2,9));"
            "['dc_gate','dc_first_seen','dc_hot_seen','dc_unlocked','dc_tn20261216','dc_tn20270114'].forEach(k=>localStorage.setItem(k,'1'))}"
            "sessionStorage.setItem('dc_onb_ss','1')}catch(e){}",
}

JS_VIS = "e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05}"


async def first_visible(pg, sel):
    return await pg.evaluate(f"(sel)=>{{const vis={JS_VIS};for(const e of document.querySelectorAll(sel))if(vis(e))return true;return false}}", sel)


async def judge(pg, x):
    k = x['expect']
    if k in ('visible', 'hidden', 'absent'):
        v = await first_visible(pg, x['sel'])
        return (v if k == 'visible' else not v), ('보임' if v else '안 보임')
    if k == 'in_view':
        r = await pg.evaluate(f"""(sel)=>{{const vis={JS_VIS};const e=[...document.querySelectorAll(sel)].find(vis);if(!e)return {{ok:false,why:'요소 없음'}};
          const r=e.getBoundingClientRect(),H=innerHeight,W=innerWidth;if(r.top<-1||r.bottom>H+1||r.left<-1||r.right>W+1)return {{ok:false,why:`화면 밖 top ${{Math.round(r.top)}} bottom ${{Math.round(r.bottom)}} / 화면 ${{H}}`}};
          const p=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(p&&!(e===p||e.contains(p)||p.contains(e)))return {{ok:false,why:'다른 요소에 가림: '+(p.id||p.className||p.tagName).toString().slice(0,40)}};return {{ok:true,why:`bottom ${{Math.round(r.bottom)}} / ${{H}}`}}}}""", x['sel'])
        return r['ok'], r['why']
    if k in ('hash_is', 'hash_not'):
        h = await pg.evaluate("location.hash")
        ok = (h == x['v']) if k == 'hash_is' else (h != x['v'])
        return ok, f'주소 {h or "(없음)"}'
    if k == 'text':
        t = await pg.evaluate(f"(sel)=>{{const vis={JS_VIS};const e=[...document.querySelectorAll(sel)].find(vis);return e?e.textContent.trim():null}}", x['sel'])
        return (t is not None and x['has'] in t), f'글자 {t!r}'[:80]
    if k == 'not_text':
        t = await pg.evaluate("document.body.innerText")
        m = re.search(x['re'], t)
        return (m is None), ('없음' if m is None else f'찾음: …{t[max(0,m.start()-20):m.end()+20]}…'.replace('\n', ' '))
    if k == 'count_max':
        n = await pg.evaluate(f"(sel)=>{{const vis={JS_VIS};return [...document.querySelectorAll(sel)].filter(vis).length}}", x['sel'])
        return n <= x['n'], f'{n}개'
    if k == 'no_vscroll':
        if x.get('sel'):
            r = await pg.evaluate("(sel)=>{const e=document.querySelector(sel);if(!e)return null;const c=e.firstElementChild&&e.scrollHeight<=e.clientHeight+2?e.firstElementChild:e;return [e.scrollHeight,e.clientHeight,c.scrollHeight,c.clientHeight]}", x['sel'])
            if not r:
                return False, '요소 없음'
            return r[0] <= r[1] + 2 and r[2] <= r[3] + 2, f'내용 {r[0]}/{r[2]} 칸 {r[1]}/{r[3]}'
        r = await pg.evaluate("[document.scrollingElement.scrollHeight,innerHeight]")
        return r[0] <= r[1] + 2, f'문서 {r[0]} / 화면 {r[1]}'
    if k == 'no_hscroll':
        r = await pg.evaluate("[document.scrollingElement.scrollWidth,innerWidth]")
        return r[0] <= r[1] + 1, f'폭 {r[0]} / {r[1]}'
    if k == 'bottom_anchored':
        r = await pg.evaluate(f"(sel)=>{{const vis={JS_VIS};const e=[...document.querySelectorAll(sel)].find(vis);if(!e)return null;return [Math.round(e.getBoundingClientRect().bottom),innerHeight]}}", x['sel'])
        if not r:
            return False, '요소 없음'
        return r[0] >= r[1] - 3, f'아래끝 {r[0]} / 화면 {r[1]}'
    if k == 'no_login_sheet':
        v = await first_visible(pg, '#loginSheet.on')
        return (not v), ('로그인 창 열림' if v else '없음')
    if k == 'report_fit':
        bad = []
        # 장 수는 정해 두지 않음: 다음 버튼이 없을 때까지. 리플레이 장은 정답 보기와 다음, 두 번 누름
        seen = set()
        for i in range(9):
            r = await pg.evaluate("(()=>{const c=document.querySelector('#dna .dns-c.on');if(!c)return null;const n=c.querySelector('.dns-nav');const b=n?n.getBoundingClientRect():null;return {k:c.dataset.p,t:c.querySelector('.dns-k').textContent,nb:b?Math.round(b.bottom):null,h:innerHeight}})()")
            if not r:
                return False, '리포트가 열리지 않음'
            seen.add(r['k'])
            if r['nb'] is None or r['nb'] > r['h'] + 1:
                bad.append(f"{r['t']} 버튼 아래끝 {r['nb']}/{r['h']}")
            b = await pg.query_selector('#dna .dns-c.on [data-act="dna-sn"][data-d="1"]')
            if not b:
                break
            await b.click()
            await pg.wait_for_timeout(1800)
        if 'z' not in seen:
            bad.append('명함 장까지 가지 못함')
        return (not bad), ('; '.join(bad) or f'{len(seen)}장 모두 화면 안')
    return False, f'모르는 검사 {k}'


async def do_step(pg, s, base):
    if 'go' in s:
        await pg.goto(base + s['go'], wait_until='domcontentloaded')
        await pg.wait_for_timeout(s.get('wait', 5000))
        return 'page'
    if 'tap' in s:
        loc = pg.locator(s['tap']).locator('visible=true').first
        try:
            await loc.click(timeout=6000)
        except Exception as e:
            return f'누를 곳 못 찾음: {s["tap"]}'
        await pg.wait_for_timeout(s.get('wait', 800))
        return None
    if 'tapnav' in s:
        try:
            await pg.locator(f'a[href="{s["tapnav"]}"]').locator('visible=true').first.click(timeout=6000)
        except Exception:
            return f'탭 못 찾음: {s["tapnav"]}'
        await pg.wait_for_timeout(s.get('wait', 800))
        return None
    if 'vote' in s:
        for i in range(s['vote']):
            try:
                await pg.click('[data-act="hc-go"]', timeout=10000)
            except Exception:
                return f'{i+1}번째 표: 캐스팅 버튼 못 찾음'
            await pg.wait_for_timeout(2300)
            last = i == s['vote'] - 1
            if last and s.get('keep_peek'):
                break
            b = await pg.query_selector('#dkPeek [data-act="peek-x"]')
            if b and await b.is_visible():
                await b.click()
            await pg.wait_for_timeout(2300)
        if s.get('wait_after'):
            await pg.wait_for_timeout(s['wait_after'])
        return None
    if s.get('finish_report'):
        for _ in range(9):
            b = await pg.query_selector('#dna .dns-c.on [data-act="dna-sn"][data-d="1"]')
            if not b:
                break
            await b.click()
            await pg.wait_for_timeout(1500)
        f = await pg.query_selector('#dna [data-act="dna-fit"]')
        if f:
            await f.click()
            await pg.wait_for_timeout(3500)
        n = await pg.query_selector('#dna .dn-fnx')
        if n:
            await n.click()
            await pg.wait_for_timeout(2500)
        return None
    return None


async def run_profile(p, name, prof, args, out):
    dev = dict(p.devices[prof['device']])
    if prof.get('viewport'):
        dev['viewport'] = {'width': prof['viewport'][0], 'height': prof['viewport'][1]}
    br = await p.webkit.launch()
    res = []
    for j in SPEC['journeys']:
        if args.j and j['id'] not in args.j:
            continue
        ctx = await br.new_context(**dev)
        await ctx.add_init_script(PERSONA[j['persona']])
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        g = {x['id']: {'ok': True, 'where': []} for x in SPEC['every_page']}

        async def every(where):
            for x in SPEC['every_page']:
                try:
                    ok, why = await judge(pg, x)
                except Exception as e:
                    ok, why = False, f'판정 오류 {e}'[:120]
                if not ok:
                    g[x['id']]['ok'] = False
                    g[x['id']]['where'].append(f'{where}: {why}')
        for s in j['steps']:
            if 'expect' in s:
                try:
                    ok, why = await judge(pg, s)
                except Exception as e:
                    ok, why = False, f'판정 오류 {e}'[:160]
                shot = None
                if not ok:
                    shot = f'{name}_{s["id"]}.png'
                    try:
                        await pg.screenshot(path=str(out / shot))
                    except Exception:
                        shot = None
                res.append({'profile': name, 'journey': j['id'], 'id': s['id'], 't': s['t'], 'src': s.get('src', ''), 'ok': ok, 'why': why, 'shot': shot})
                print(('  통과 ' if ok else '  실패 ') + f'[{name}] {s["id"]} {s["t"]} ({why})', flush=True)
            else:
                r = await do_step(pg, s, args.base)
                if r == 'page':
                    await every(s['go'])
                elif r:
                    res.append({'profile': name, 'journey': j['id'], 'id': 'step', 't': r, 'src': '', 'ok': False, 'why': '동선 진행 실패', 'shot': None})
                    print(f'  진행 [{name}] {r}', flush=True)
        await every('마지막 화면')
        for x in SPEC['every_page']:
            v = g[x['id']]
            res.append({'profile': name, 'journey': j['id'], 'id': x['id'], 't': x['t'], 'src': x.get('src', ''), 'ok': v['ok'], 'why': '; '.join(v['where'])[:300] or '모든 화면 통과', 'shot': None})
        if errs:
            res.append({'profile': name, 'journey': j['id'], 'id': 'JS', 't': '화면 스크립트 오류 없음', 'src': '', 'ok': False, 'why': ' | '.join(errs[:3]), 'shot': None})
        await ctx.close()
    await br.close()
    return res


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='https://castverse.app')
    ap.add_argument('--out', default='/tmp/intent')
    ap.add_argument('--p', nargs='*', help='safari mini app 중 일부')
    ap.add_argument('--j', nargs='*', help='journey id 중 일부')
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    allres = []
    t0 = time.time()
    async with async_playwright() as p:
        for name, prof in SPEC['profiles'].items():
            if args.p and name not in args.p:
                continue
            print(f'== {name}: {prof["note"]}', flush=True)
            allres += await run_profile(p, name, prof, args, out)
    fails = [r for r in allres if not r['ok']]
    (out / 'result.json').write_text(json.dumps(allres, ensure_ascii=False, indent=1))
    L = [f'# 의도 검사 결과 ({time.strftime("%Y-%m-%d %H:%M")}, {round(time.time()-t0)}초)', '', f'검사 {len(allres)}개, 실패 {len(fails)}개', '']
    for name in SPEC['profiles']:
        rs = [r for r in allres if r['profile'] == name]
        if not rs:
            continue
        L.append(f'## {name}: {SPEC["profiles"][name]["note"]}')
        L.append('| 결과 | 검사 | 근거 | 측정 |')
        L.append('|---|---|---|---|')
        for r in rs:
            L.append(f'| {"통과" if r["ok"] else "**실패**"} | {r["id"]} {r["t"]} | {r["src"]} | {r["why"].replace("|", "/")} |')
        L.append('')
    (out / 'report.md').write_text('\n'.join(L))
    print(f'== 검사 {len(allres)}개, 실패 {len(fails)}개. {out}/report.md')
    sys.exit(1 if fails else 0)

asyncio.run(main())
