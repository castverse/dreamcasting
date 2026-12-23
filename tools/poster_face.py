#!/usr/bin/env python3
"""책등에 붙일 포스터 조각 자리와 천 색(12/22 David, 내 도감 책 B안). 포스터마다 가장 또렷한 얼굴 한 곳의 위치와 대표 색을 구함.
누구인지는 알아보지 않고 얼굴 위치만 봄. 얼굴이 없으면 x, y, w 없이 색만 넣고, 화면은 포스터 전체를 작게 보여 줌.
사용:
  python3 tools/poster_face.py ANON yunet.onnx 개수 TOKEN   poster_face_todo에서 받아 구하고 바로 넣음
  python3 tools/poster_face.py ANON yunet.onnx - out.jsonl < 경로목록   넣지 않고 파일로만
tools/poster_pick.py run이 날마다 함께 부름(run 함수). 규칙은 docs/rules/2026-12-22-my-shelf.md"""
import sys, json, threading, colorsys, urllib.request, concurrent.futures as cf
SB = 'https://dnzcvbidppzaogtmwamc.supabase.co'
_t = threading.local()

def rpc(fn, body, an):
    rq = urllib.request.Request(f'{SB}/rest/v1/rpc/{fn}', data=json.dumps(body).encode(), method='POST',
        headers={'apikey': an, 'Authorization': 'Bearer ' + an, 'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(rq, timeout=40))

def cloth(im):
    """포스터에서 가장 많이 쓰인 색을 천에 어울리게 어둡고 차분하게. 색이 거의 없는 포스터는 먹색"""
    import cv2, numpy as np
    s = cv2.cvtColor(cv2.resize(im, (48, 72), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2HSV).reshape(-1, 3).astype(float)
    H, S, V = s[:, 0] * 2, s[:, 1] / 255, s[:, 2] / 255
    wt = S ** 1.3 * V ** .8 * np.where((H > 8) & (H < 38), .45, 1)   # 살색은 덜 침
    wt[(S < .18) | (V < .12)] = 0
    if wt.sum() < len(s) * .025: return '#2f3036' if V.mean() < .6 else '#4a4640'
    b = np.bincount((H // 15).astype(int) % 24, wt, 24); b = b + .5 * (np.roll(b, 1) + np.roll(b, -1)); k = int(b.argmax())
    m = (np.abs((H - (k * 15 + 7.5) + 180) % 360 - 180) < 18) & (wt > 0)
    r = np.radians(H[m]); h = np.degrees(np.arctan2((np.sin(r) * wt[m]).sum(), (np.cos(r) * wt[m]).sum())) % 360
    sat = min(.52, .2 + .45 * float((S[m] * wt[m]).sum() / wt[m].sum())); l = .29
    if 38 < h < 80: h = 30 + (h - 38) * .45; l = .27   # 노랑은 천으로 어둡게 하면 탁한 올리브색이 되므로 가죽 갈색 쪽으로
    if 15 < h < 60: sat = min(sat, .42)
    return '#%02x%02x%02x' % tuple(round(c * 255) for c in colorsys.hls_to_rgb(h / 360, l, sat))

def one(p, model):
    import cv2, numpy as np
    try:
        b = urllib.request.urlopen(f'https://image.tmdb.org/t/p/w500/{p}', timeout=30).read()
        im = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR); h, w = im.shape[:2]
        if not hasattr(_t, 'd'): cv2.setNumThreads(1); _t.d = cv2.FaceDetectorYN.create(model, '', (w, h), .8, .3)
        _t.d.setInputSize((w, h)); _, f = _t.d.detect(im)
        r = {'path': p, 'c': cloth(im), 'r': round(w / h, 4)}
        # 사진 밖으로 잘린 얼굴과 아주 작은 얼굴은 쓰지 않음
        F = [] if f is None else [x for x in f if x[0] > -.01 * w and x[1] > -.01 * h and x[0] + x[2] < 1.01 * w and x[1] + x[3] < 1.01 * h and x[2] > .06 * w]
        if F:
            x = max(F, key=lambda x: x[2] * x[3] * x[14] ** 3)
            r.update(x=round(float(x[0] + x[2] / 2) / w, 4), y=round(float(x[1] + x[3] / 2) / h, 4), w=round(float(max(x[2], x[3] * .78)) / w, 4))
        return r
    except Exception as e:
        return {'path': p, 'err': str(e)[:80]}

def run(an, model, lim, tok):
    """아직 없는 포스터를 최대 lim장. 한 번에 1,000장씩 받아 넣고, 넣은 것이 없으면 멈춤(읽지 못한 포스터만 남은 때)"""
    seen = n = 0
    while seen < lim:
        L = rpc('poster_face_todo', {'lim': min(1000, lim - seen), 'tok': tok}, an); k = 0
        with cf.ThreadPoolExecutor(8) as ex: R = [r for r in ex.map(lambda p: one(p, model), L) if not r.get('err')]
        for i in range(0, len(R), 300): k += rpc('poster_face_put', {'rows': R[i:i+300], 'tok': tok}, an)
        seen += len(L); n += k
        if not k: break
    return seen, n

if __name__ == '__main__':
    an, model, lim, a4 = sys.argv[1:5]
    if lim == '-':
        with open(a4, 'a') as o, cf.ThreadPoolExecutor(16) as ex:
            for r in ex.map(lambda p: one(p, model), sys.stdin.read().split()): o.write(json.dumps(r) + '\n'); o.flush()
    else: print('책등 조각: 본 포스터 %d, 넣음 %d' % run(an, model, int(lim), a4))
