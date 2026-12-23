#!/usr/bin/env python3
"""작품 사진 고르기(12/22 David): 출연자가 많이 나오는 공식 포스터를 먼저.
배우와 배역 사진이 한 사람 사진이므로 작품은 여럿이 나온 포스터로 대비를 줌. 얼굴 수만 셈(누구인지는 알아보지 않음).
고르는 순서: 출연자가 가장 많은 포스터(다섯 명까지만 차이로 침) > 두 명 이상 > 없으면 지금 포스터 그대로.
같은 수면 한국어 제목 > 원작 언어, 영어 제목 > 글자 없는 것, 그다음 TMDB 평점 순. 애니메이션은 건너뜀.
사용:
  python3 tools/poster_pick.py run ANON yunet.onnx out.jsonl 개수 TOKEN poster_todo에서 할 작품을 받아 고름
  python3 tools/poster_pick.py keys ANON yunet.onnx out.jsonl keys.jsonl  목록 파일({"key","lang","cur"} 한 줄에 하나)로 고름
  python3 tools/poster_pick.py put ANON out.jsonl TOKEN                   결과 넣기(TOKEN은 ops_secret face_tok, 남기지 않음)
모델: tools/face_batch.py와 같은 YuNet. 규칙은 docs/rules/2026-12-22-group-poster.md"""
import sys, os, json, time, urllib.request, concurrent.futures as cf
SB = 'https://dnzcvbidppzaogtmwamc.supabase.co'
MAXP, FULL, SMALL = 45, .07, .045   # 작품마다 볼 포스터 수, 얼굴 폭(포스터 폭 비율): 또렷한 얼굴, 작은 얼굴
_det = {}

def post(path, body, an, tries=3):
    for i in range(tries):
        try:
            rq = urllib.request.Request(SB + path, data=json.dumps(body).encode(), method='POST',
                headers={'apikey': an, 'Authorization': 'Bearer ' + an, 'Content-Type': 'application/json'})
            return json.load(urllib.request.urlopen(rq, timeout=40))
        except Exception:
            if i == tries - 1: raise
            time.sleep(2 * (i + 1))

def count(path, model):
    """(또렷한 얼굴 + 작은 얼굴 x 0.35, 실제 얼굴 수). 뒤쪽 군중은 작은 얼굴이라 덜 침"""
    import cv2, numpy as np
    b = urllib.request.urlopen('https://image.tmdb.org/t/p/w500' + path, timeout=30).read()
    im = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR); h, w = im.shape[:2]
    if 'd' not in _det: cv2.setNumThreads(1); _det['d'] = cv2.FaceDetectorYN.create(model, '', (w, h), .75, .3)
    _det['d'].setInputSize((w, h)); _, f = _det['d'].detect(im)
    ws = [] if f is None else [float(x[2]) / w for x in f]
    g = cv2.resize(cv2.cvtColor(im[:int(h * .8)], cv2.COLOR_BGR2GRAY), (17, 16), interpolation=cv2.INTER_AREA)
    return sum(1 if a >= FULL else .35 for a in ws if a >= SMALL), sum(a >= SMALL for a in ws), (g[:, 1:] > g[:, :-1]).flatten()

def better(b, c, lang='ko'):
    """지금 포스터 c를 b로 바꿀지: b에 두 명 이상 나오고, 지금보다 또렷이 많거나, 사람 수가 같으면서 한국어 제목일 때.
    제목 글자만 다른 같은 그림이면 한국어 제목 쪽으로만 바꿈. 외국 작품은 지금 것이 대개 한국어 제목이라 사람이 확실히 많아질 때만"""
    eb, ec = min(5., b['e']), min(5., c['e'])
    if eb < 1.7: return False
    if (b['g'] != c['g']).mean() < .16: return b['l'] == 'ko' and c['l'] != 'ko'
    if lang != 'ko' and b['l'] != 'ko' and b['n'] - c['n'] < (2 if c['n'] < 2 else 3): return False
    if b['n'] <= c['n'] and not (b['l'] == 'ko' and c['l'] not in ('ko', '')): return False
    return eb >= ec + .7 or (ec < 1.7 and eb > ec + .3) or (eb >= ec - .3 and b['l'] == 'ko' and c['l'] not in ('ko', ''))

def rate(x, i, lang):
    n = min(5., x['e']); l = x['l']
    t = 1.2 if l == 'ko' else .7 if l and l == lang else .5 if l == 'en' else -.6 if not l else 0
    return (n + .6 if n >= 1.7 else n * .3) + t - .04 * i + (x['v'] or 0) * .05

def one(a):
    t, an, model = a; key, lang, cur = t['key'], t.get('lang') or '', '/' + (t.get('cur') or '').split('/')[-1]
    try:
        L = [x for x in post('/functions/v1/tmdb', {'imgs': key}, an).get('posters', []) if (x['w'] or 0) >= 500 and x['h'] > x['w'] and x['l'] in ('ko', 'en', None, lang)]
        L = sorted(enumerate(L), key=lambda z: ({'ko': 0, lang: 1, 'en': 2}.get(z[1]['l'], 3) * 6 + z[0]))[:MAXP]
        L = [x for _, x in sorted(L)]
        c0 = next((x for x in L if x['p'] == cur), None)
        if cur != '/' and not c0: c0 = {'p': cur, 'l': '', 'v': 0}; L.append(c0)
        bad = 0
        for x in L:
            try: x['e'], x['n'], x['g'] = count(x['p'], model)
            except Exception: x['e'], x['n'], x['g'], bad = 0, 0, None, bad + 1
        if bad * 3 > len(L): return {'key': key, 'err': '사진 받기 실패 %d/%d' % (bad, len(L))}
        if not L: return {'key': key, 'path': None, 'n': 0, 'cur': None}
        b = max(enumerate(L), key=lambda z: rate(z[1], z[0], lang))[1]
        ok = b['e'] >= 1.7 and (not c0 or c0['g'] is None or better(b, c0, lang))
        return {'key': key, 'path': b['p'] if ok and b is not c0 else None, 'n': int((b if ok else c0 or b)['n']), 'cur': cur if cur != '/' else None, 'n0': c0['n'] if c0 else 0}
    except Exception as e:
        return {'key': key, 'err': str(e)[:80]}

def main():
    m, an = sys.argv[1], sys.argv[2]
    if m == 'put':
        L = [json.loads(x) for x in open(sys.argv[3])]; L = [x for x in L if not x.get('err')]; n = 0
        for i in range(0, len(L), 200): n += post('/rest/v1/rpc/poster_pick_put', {'rows': L[i:i+200], 'tok': sys.argv[4]}, an, 1)
        print('넣음', len(L), '포스터 바뀜', n); return
    model, out = sys.argv[3], sys.argv[4]
    if m == 'keys': todo = [json.loads(x) for x in open(sys.argv[5])]
    else: todo = post('/rest/v1/rpc/poster_todo', {'lim': int(sys.argv[5]), 'tok': sys.argv[6]}, an)
    done = {x['key'] for x in map(json.loads, open(out)) if not x.get('err')} if os.path.exists(out) else set()
    todo = [t for t in todo if t['key'] not in done]; k = 0
    with open(out, 'a') as f, cf.ProcessPoolExecutor((os.cpu_count() or 2) * 6) as ex:
        for r in ex.map(one, [(t, an, model) for t in todo]):
            k += bool(r.get('path')); f.write(json.dumps(r) + '\n'); f.flush()
    print('본 작품', len(todo), '바꿀 작품', k)
    if m == 'run':   # 내 도감 책등 조각과 천 색도 함께 채움(새 포스터만). 실패해도 포스터 고르기 결과는 그대로
        try:
            import poster_face
            print('책등 조각: 본 포스터 %d, 넣음 %d' % poster_face.run(an, model, 8000, sys.argv[6]))
        except Exception as e: print('책등 조각 실패', type(e).__name__)

if __name__ == '__main__': main()
