#!/usr/bin/env python3
"""배우 사진 얼굴 위치 일괄 검출(12/2). face_todo RPC에서 목록을 받아 OpenCV YuNet으로 얼굴을 찾고 JSON 줄로 출력.
사용: python3 tools/face_batch.py ANON_KEY yunet.onnx [개수] > faces.jsonl
모델: https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx
결과는 img_face 테이블에 넣음(insert ... on conflict do update)."""
import sys, json, io, re, time, threading, urllib.request, urllib.error, concurrent.futures as cf
import numpy as np, cv2
from PIL import Image, ImageFile
SB='https://dnzcvbidppzaogtmwamc.supabase.co'
if len(sys.argv) > 1 and sys.argv[1] == 'put':
    an, fn, tok = sys.argv[2], sys.argv[3], sys.argv[4]
    L = [json.loads(x) for x in open(fn)]
    for i in range(0, len(L), 300):
        rq = urllib.request.Request(f'{SB}/rest/v1/rpc/face_put', data=json.dumps({'rows': L[i:i+300], 'tok': tok}).encode(), method='POST',
            headers={'apikey': an, 'Authorization': 'Bearer ' + an, 'Content-Type': 'application/json'})
        print(urllib.request.urlopen(rq).read().decode())
    # 12/22: 원본 사진 자체에서 턱이 잘린 것은 화면에서 고칠 수 없으므로 따로 알림(후보에 쓰이면 pimg로 다른 사진을 골라 바꿈, docs/rules/2026-12-22-face-fit.md)
    cut = [r['path'] for r in L if r.get('n') and r['fy'] + r['fh'] > 1.0]
    print('원본에서 턱이 잘린 사진', len(cut), ' '.join(cut[:20]))
    sys.exit(0)
an, model = sys.argv[1], sys.argv[2]; lim = int(sys.argv[3]) if len(sys.argv) > 3 else 1000
def get(u, hdr=None):
    return urllib.request.urlopen(urllib.request.Request(u, headers=hdr or {}), timeout=30).read()
def rpc(fn, body):
    return json.load(urllib.request.urlopen(urllib.request.Request(f'{SB}/rest/v1/rpc/{fn}', data=json.dumps(body).encode(), method='POST',
        headers={'apikey': an, 'Authorization': 'Bearer ' + an, 'Content-Type': 'application/json'})))
# 12/23: TMDB에 없는 배우 사진(위키미디어, 12/11 컬러 우선)은 actor_meta의 전체 주소로 받음.
# 키는 화면(src/live_photo.js pfWm), tools/face_check.py와 같은 규칙: 'wm_' + 주소의 두 글자 폴더 + '_' + 파일 이름에서 영문, 숫자, _, -만 남긴 끝 30자. 고칠 때는 세 곳을 함께
WM = re.compile(r'https://(?:upload|thumb)\.wikimedia\.org/[^?#]*?/[0-9a-f]/([0-9a-f]{2})/(?:[^?#]*/)?([^/?#]+)\.(jpe?g|png)$', re.I)
def wmkey(u):
    m = WM.match(u)
    return m and 'wm_' + m[1] + '_' + re.sub(r'[^A-Za-z0-9_-]', '', m[2])[-30:] + '.' + m[3].lower().replace('jpeg', 'jpg')
def wiki():
    try:
        L = json.loads(get(f'{SB}/rest/v1/actor_meta?select=photo&photo=like.*wikimedia.org*', {'apikey': an, 'Authorization': 'Bearer ' + an}))
        L = [x['photo'] for x in L if wmkey(x['photo'])]
        W = {wmkey(u): u for u in L}
        if W: rpc('face_get', {'paths': list(W)})   # 아직 얼굴 위치가 없는 것은 face_todo 목록에 올라감
        for u in L:   # face_todo가 주소에서 뽑는 옛 키(주소 속 첫 파일 이름)도 같은 사진으로 채워 목록에서 빠지게
            m = re.search(r'/([A-Za-z0-9_-]+\.(?:jpg|png))', u)
            if m: W[m.group(1)] = u
        return W
    except Exception as e:
        print('위키미디어 사진 목록을 못 받음', str(e)[:80], file=sys.stderr); return {}
WIKI, WB, WT, WL = wiki(), {}, [0], threading.Lock()
def wget(u):  # 위키미디어는 한 번에 하나씩, 같은 사진은 한 번만. 너무 많다는 답(429)이면 그날은 더 묻지 않고 다음 날 다시
    with WL:
        if u not in WB:
            if WB.get('stop'): raise RuntimeError('위키미디어 요청 한도, 다음 실행에 다시')
            time.sleep(max(0, WT[0] + 2 - time.time())); WT[0] = time.time()
            try: WB[u] = get(u, {'User-Agent': 'CastverseFaceBatch/1.0 (https://castverse.app/; hello@castverse.app)'})
            except urllib.error.HTTPError as e:
                if e.code == 429: WB['stop'] = True
                raise
        return WB[u]
todo = rpc('face_todo', {'lim': lim})
todo = [t if isinstance(t, str) else list(t.values())[0] for t in todo]
def size(p):  # 원본 크기: 앞부분만 받아 머리 정보에서 읽음
    try:
        b = get(f'https://image.tmdb.org/t/p/original/{p}', {'Range': 'bytes=0-131071'})
        pa = ImageFile.Parser(); pa.feed(b); im = pa.image
        return im.size if im else (None, None)
    except Exception: return (None, None)
def one(p):
    try:
        if p.startswith('wm_') and p not in WIKI: return {'path': p, 'err': '지금 쓰지 않는 위키미디어 사진'}
        b = wget(WIKI[p]) if p in WIKI else get(f'https://image.tmdb.org/t/p/h632/{p}')
        img = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
        h, w = img.shape[:2]; W, H = (w, h) if p in WIKI else size(p)
        if p in WIKI and h > 632: img = cv2.resize(img, (round(w * 632 / h), 632), interpolation=cv2.INTER_AREA); h, w = img.shape[:2]
        d = cv2.FaceDetectorYN.create(model, '', (w, h), 0.6); _, f = d.detect(img)
        r = {'path': p, 'w': W, 'h': H, 'n': 0}
        if f is not None and len(f):
            f = sorted(f, key=lambda x: -x[2] * x[3])[0]
            x, y, fw, fh = [float(v) for v in f[:4]]; rx, ry, lx, ly = [float(v) for v in f[4:8]]
            r.update(n=int(len(f) and 1), fx=round(max(0, x) / w, 4), fy=round(max(0, y) / h, 4), fw=round(fw / w, 4), fh=round(fh / h, 4),
                     ex=round((rx + lx) / 2 / w, 4), ey=round((ry + ly) / 2 / h, 4))
        return r
    except Exception as e:
        return {'path': p, 'err': str(e)[:80]}
with cf.ThreadPoolExecutor(12) as ex:
    for r in ex.map(one, todo):
        print(json.dumps(r), flush=True)
# 넣기: python3 tools/face_batch.py put ANON_KEY faces.jsonl TOKEN  (TOKEN은 ops_secret의 face_tok, 채팅이나 저장소에 남기지 않음)
