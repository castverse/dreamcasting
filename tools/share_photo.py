#!/usr/bin/env python3
"""공유 카드(sharecard)에 쓸 배우 사진 채우기(521). 규칙: docs/rules/2026-12-31-share-link-card.md
사용: python3 -I tools/share_photo.py find|get|faces|sheet|put TOKFILE YUNET.onnx DIR
  TOKFILE: 새로 만든 48자 표 한 줄. 그 sha256만 ops_secret share_photo_sha에 넣고 끝나면 비움(표를 저장소나 채팅에 적지 않음)
  find 공개 사진 찾기 -> get 사진 받기와 얼굴 검출(위키미디어는 2초에 하나) -> sheet 눈으로 볼 모음 그림 -> put 올리기
  눈으로 보고 못 쓸 사진 번호는 DIR/bad.txt에 적음(다른 사람, 분장, 동상, 표정이 민망한 사진)"""
import sys, os, re, json, time, base64, urllib.request, urllib.error
import numpy as np, cv2
U = 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/sharephoto'
cmd, tokf, model, D = sys.argv[1:5]; os.makedirs(D, exist_ok=True)
def call(b):
    b['tok'] = open(tokf).read().strip()
    return json.load(urllib.request.urlopen(urllib.request.Request(U, json.dumps(b).encode(), {'Content-Type': 'application/json'}), timeout=140))
P = lambda n: os.path.join(D, n)
def facts(): return {int(k): v for k, v in json.load(open(P('faces.json'))).items()} if os.path.exists(P('faces.json')) else {}
if cmd == 'find':
    while True:
        r = call({'find': 200}); print(r, flush=True)
        if r.get('need', 0) < 200: break
        time.sleep(3)
elif cmd in ('get', 'faces'):   # faces: 이미 받은 사진만 다시 봄(위키미디어에 묻지 않음)
    F, L, t = facts(), call({'todo': 1000}), 0; json.dump(L, open(P('todo.json'), 'w'), ensure_ascii=False)
    # order.txt(사람 번호)가 있으면 그 순서로. GAP(초)은 사진 사이 간격, MAX(초)는 이번에 도는 시간
    O = {int(k): i for i, k in enumerate(open(P('order.txt')).read().split())} if os.path.exists(P('order.txt')) else {}; L.sort(key=lambda x: ('//thumb.' not in x['url'], O.get(x['pid'], 9999)))  # 줄인 그림(thumb) 먼저. 원본 주소는 첫 요청부터 429가 났음(12/31)
    gap, end = max(2, float(os.environ.get('GAP', 2))), time.time() + float(os.environ.get('MAX', 86400))
    for i, x in enumerate(L):
        k = x['pid']
        if k in F: continue
        raw = P(f'{k}.raw')
        if not os.path.exists(raw) and cmd == 'faces': continue
        if not os.path.exists(raw):
            if time.time() > end: break
            if os.environ.get('THUMB') and '//thumb.' not in x['url']: continue
            b, stop = None, False
            # 429: 60초 넘게 쉬라고 하면 멈춤. 그보다 짧으면 1, 2, 3분 쉬고 다시(4번 내리 막히면 멈춤). 이번 사진 묶음만의 예외(David 2027-01-01)
            for n in range(4):
                time.sleep(max(0, t + max(gap, 60 * n) - time.time()))
                try: b = urllib.request.urlopen(urllib.request.Request(x['url'], headers={'User-Agent': 'CastverseSharePhoto/1.0 (https://castverse.app/; hello@castverse.app)'}), timeout=40).read(); t = time.time(); break
                except Exception as e:
                    t = time.time()
                    if getattr(e, 'code', 0) != 429: print(k, str(e)[:60], flush=True); break
                    r = str(e.headers.get('Retry-After') or ''); r = int(r) if r.isdigit() else 600
                    print(time.strftime('%H:%M:%S'), '429', k, '쉬라는 시간(초)', r, flush=True)
                    if r > 60 or n == 3: stop = True; break
            if stop: print('위키미디어 요청 한도. 멈춤', flush=True); break
            if b is None: continue
            open(raw, 'wb').write(b)
        m = cv2.imdecode(np.fromfile(raw, np.uint8), cv2.IMREAD_COLOR)
        if m is None: F[k] = {'no': 'decode'}; continue
        H, W = m.shape[:2]; d = cv2.FaceDetectorYN.create(model, '', (W, H), .75); _, f = d.detect(m)
        f = sorted([] if f is None else f.tolist(), key=lambda a: -a[2] * a[3])
        if not f: F[k] = {'no': 'face'}
        elif len(f) > 1 and f[1][2] * f[1][3] > .45 * f[0][2] * f[0][3]: F[k] = {'no': 'many'}
        elif f[0][3] < 90: F[k] = {'no': 'small'}
        else:
            a, b, w, h = f[0][:4]
            # 얼굴 둘레만 남김: 높이는 얼굴의 4배까지, 머리 위 여유 0.9
            ch = min(H, h * 4); y0 = max(0, min(b - h * .9, H - ch)); cw = min(W, ch * 1.05); x0 = max(0, min(a + w / 2 - cw / 2, W - cw))
            c = m[int(y0):int(y0 + ch), int(x0):int(x0 + cw)]; s = min(1, 760 / c.shape[0]); c = cv2.resize(c, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) if s < 1 else c
            hh, ww = c.shape[:2]; lab = cv2.cvtColor(c, cv2.COLOR_BGR2LAB).astype(float); gray = float(np.mean(np.hypot(lab[..., 1] - lab[..., 1].mean(), lab[..., 2] - lab[..., 2].mean())))
            cv2.imwrite(P(f'{k}.jpg'), c, [cv2.IMWRITE_JPEG_QUALITY, 84])
            F[k] = dict(w=ww, h=hh, fx=(a - int(x0)) * s / ww, fy=(b - int(y0)) * s / hh, fw=w * s / ww, fh=h * s / hh, col=round(gray, 1))
            if gray < 3: F[k] = {'no': 'gray'}
        if i % 25 == 0: json.dump(F, open(P('faces.json'), 'w')); print(i, len(L), flush=True)
    json.dump(F, open(P('faces.json'), 'w')); print('끝', len(F), {n: sum(1 for v in F.values() if v.get('no') == n) for n in set(v.get('no') for v in F.values())})
elif cmd == 'sheet':
    from PIL import Image, ImageDraw, ImageFont
    F = facts(); N = {x['pid']: x['people']['name'] for x in json.load(open(P('todo.json')))}; K = [k for k in sorted(F) if 'no' not in F[k] and k in N]
    try: ft = ImageFont.truetype(os.environ.get('SHEET_FONT', '/usr/share/fonts/truetype/nanum/NanumGothic.ttf'), 15)
    except Exception: ft = None
    for p in range(0, len(K), 60):
        o = Image.new('RGB', (12 * 150, 5 * 200), 'white'); d = ImageDraw.Draw(o)
        for i, k in enumerate(K[p:p + 60]):
            im = Image.open(P(f'{k}.jpg')); im.thumbnail((148, 172)); x, y = i % 12 * 150, i // 12 * 200; o.paste(im, (x, y)); d.text((x + 2, y + 175), f'{k} {N[k][:8]}', fill='black', font=ft)
        o.save(P(f'sheet{p // 60}.png'))
    print(len(K))
elif cmd == 'put':
    F = facts(); bad = set(int(x) for x in open(P('bad.txt')).read().split()) if os.path.exists(P('bad.txt')) else set(); live = {x['pid'] for x in call({'todo': 1000})}; R = []
    for k, v in F.items():
        if k not in live: continue
        R.append({'pid': k, 'st': 'bad'} if 'no' in v or k in bad else {'pid': k, 'jpg': base64.b64encode(open(P(f'{k}.jpg'), 'rb').read()).decode(), **{a: v[a] for a in ('w', 'h', 'fx', 'fy', 'fw', 'fh')}})
    n = 0
    for i in range(0, len(R), 15): n += call({'put': R[i:i + 15]})['n']
    print('올림', n, '사진', sum('jpg' in r for r in R))
