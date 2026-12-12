import json, os, shutil
from PIL import Image
SRC = '/home/claude/blend/out'; SRCD = '/home/claude/blend/outd'; OUT = '/home/claude/room5/site'
os.makedirs(OUT, exist_ok=True)
meta = {}
from PIL import Image as _I
_b = _I.open(f'{SRC}/base_play.png').convert('RGBA'); _g = _I.new('RGBA', _b.size, (11, 11, 16, 255)); _g.alpha_composite(_b)
bb = _g.convert('L').point(lambda v: 255 if v > 30 else 0).getbbox()
CX0, CY0 = max(0, bb[0] - 24), max(0, bb[1] - 24); CX1, CY1 = min(_b.width, bb[2] + 24), min(_b.height, bb[3] + 24)
for mode in ('idle', 'play'):
    m = json.load(open(f'{SRC}/meta_{mode}.json'))
    md = os.path.join(SRCD, f'meta_{mode}.json')
    if os.path.exists(md):
        m['layers'].update(json.load(open(md))['layers'])
    meta[mode] = m
    b = Image.open(f'{SRC}/base_{mode}.png').convert('RGBA'); bg = Image.new('RGBA', b.size, (11, 11, 16, 255)); bg.alpha_composite(b)
    bg.crop((CX0, CY0, CX1, CY1)).convert('RGB').save(f'{OUT}/base_{mode}.webp', quality=84, method=6)
    for n in m['layers']:
        p = os.path.join(SRCD, f'{n}_{mode}.png')
        if not (n.startswith('doll') and os.path.exists(p)): p = f'{SRC}/{n}_{mode}.png'
        Image.open(p).save(f'{OUT}/{n}_{mode}.webp', quality=88, method=6)
L = meta['idle']['layers']
for l in L.values():
    l['x'] -= CX0; l['y'] -= CY0; l['pivot'] = [l['pivot'][0] - CX0, l['pivot'][1] - CY0]
fix = lambda q: [[x - CX0, y - CY0] for x, y in q]
data = {'W': CX1 - CX0, 'H': CY1 - CY0, 'L': L, 'sign': fix(meta['idle']['sign']), 'screen': fix(meta['idle']['screen'])}
print('crop', CX0, CY0, CX1, CY1)
html = open('/home/claude/room5/page.html', encoding='utf-8').read().replace('__DATA__', json.dumps(data)).replace('aspect-ratio:1080/1350', f'aspect-ratio:{CX1-CX0}/{CY1-CY0}').replace('*0.8))', f'*{(CX1-CX0)/(CY1-CY0):.4f}))')
open(f'{OUT}/index.html', 'w', encoding='utf-8').write(html)
print({k: os.path.getsize(f'{OUT}/{k}') for k in os.listdir(OUT)})
