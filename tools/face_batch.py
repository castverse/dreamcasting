#!/usr/bin/env python3
"""배우 사진 얼굴 위치 일괄 검출(12/2). face_todo RPC에서 목록을 받아 OpenCV YuNet으로 얼굴을 찾고 JSON 줄로 출력.
사용: python3 tools/face_batch.py ANON_KEY yunet.onnx [개수] > faces.jsonl
모델: https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx
결과는 img_face 테이블에 넣음(insert ... on conflict do update)."""
import sys, json, io, urllib.request, concurrent.futures as cf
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
req = urllib.request.Request(f'{SB}/rest/v1/rpc/face_todo', data=json.dumps({'lim': lim}).encode(), method='POST',
    headers={'apikey': an, 'Authorization': 'Bearer ' + an, 'Content-Type': 'application/json'})
todo = json.load(urllib.request.urlopen(req))
todo = [t if isinstance(t, str) else list(t.values())[0] for t in todo]
def size(p):  # 원본 크기: 앞부분만 받아 머리 정보에서 읽음
    try:
        b = get(f'https://image.tmdb.org/t/p/original/{p}', {'Range': 'bytes=0-131071'})
        pa = ImageFile.Parser(); pa.feed(b); im = pa.image
        return im.size if im else (None, None)
    except Exception: return (None, None)
def one(p):
    try:
        b = get(f'https://image.tmdb.org/t/p/h632/{p}')
        img = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
        h, w = img.shape[:2]
        d = cv2.FaceDetectorYN.create(model, '', (w, h), 0.6); _, f = d.detect(img)
        W, H = size(p)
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
