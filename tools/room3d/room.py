import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Euler

ARGS = dict(a.split('=') for a in sys.argv[sys.argv.index('--') + 1:]) if '--' in sys.argv else {}
MODE = ARGS.get('mode', 'idle')
RES = float(ARGS.get('res', '0.5'))
SPP = int(ARGS.get('spp', '48'))
SHOT = ARGS.get('shot', 'wide')
OUT = ARGS.get('out', '/tmp/r.png')
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex') + '/'
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
COL = S.collection

# ---------------- 재료 ----------------
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1,)

def setin(n, k, v):
    if k in n.inputs: n.inputs[k].default_value = v

def mat(name, color='#808080', rough=0.5, metal=0.0, aniso=0.0, coat=0.0, sheen=0.0, bump=0.0, bscale=200, trans=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    setin(p, 'Base Color', srgb(color) if isinstance(color, str) else color)
    setin(p, 'Roughness', rough); setin(p, 'Metallic', metal); setin(p, 'Anisotropic', aniso)
    setin(p, 'Coat Weight', coat); setin(p, 'Sheen Weight', sheen); setin(p, 'Transmission Weight', trans)
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; setin(n, 'Detail', 8)
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = 0.002
        nt.links.new(n.outputs['Fac'], b.inputs['Height']); nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m

def wood(name, c1, c2, scale=5.0, rough=0.38, coat=0.15):
    m = mat(name, rough=rough, coat=coat); nt = m.node_tree; p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1, 1, 14)
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'Z'
    w.inputs['Scale'].default_value = scale; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 4
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = srgb(c1); cr.color_ramp.elements[1].color = srgb(c2)
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = .85; mx.inputs[2].default_value = 0
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], w.inputs['Vector'])
    nt.links.new(w.outputs['Fac'], mx.inputs[0]); nt.links.new(nz.outputs['Fac'], mx.inputs[2])
    nt.links.new(mx.outputs['Value'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .08
    nt.links.new(w.outputs['Fac'], b.inputs['Height']); nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m

def marble(name):
    m = mat(name, rough=0.18, coat=0.3); nt = m.node_tree; p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    w = nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 3; w.inputs['Distortion'].default_value = 14; w.inputs['Detail'].default_value = 8
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .0; cr.color_ramp.elements[0].color = srgb('#0c0c0e')
    cr.color_ramp.elements[1].position = .08; cr.color_ramp.elements[1].color = srgb('#0c0c0e')
    e = cr.color_ramp.elements.new(.02); e.color = srgb('#b8b4ac')
    nt.links.new(tc.outputs['Object'], w.inputs['Vector']); nt.links.new(w.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], p.inputs['Base Color'])
    return m

def emit(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = srgb(color) if isinstance(color, str) else color; e.inputs['Strength'].default_value = strength
    nt.links.new(e.outputs[0], o.inputs[0]); return m

def imgmat(name, path, emission=0.0, rough=0.4, alpha_emit=False, tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path)
    if alpha_emit:
        for n in list(nt.nodes):
            if n.type not in ('TEX_IMAGE',): nt.nodes.remove(n)
        o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
        e.inputs['Color'].default_value = srgb(tint); e.inputs['Strength'].default_value = emission
        nt.links.new(t.outputs['Alpha'], mx.inputs['Fac']); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
        return m
    nt.links.new(t.outputs['Color'], p.inputs['Base Color']); setin(p, 'Roughness', rough)
    if emission:
        nt.links.new(t.outputs['Color'], p.inputs['Emission Color']); setin(p, 'Emission Strength', emission)
    return m

M = {}
M['felt'] = mat('felt', '#1b1b21', 0.95, bump=.25, bscale=600, sheen=.3)
M['felt2'] = mat('felt2', '#202028', 0.95, bump=.25, bscale=600, sheen=.3)
M['felt3'] = mat('felt3', '#17171c', 0.95, bump=.25, bscale=600, sheen=.3)
M['plaster'] = mat('plaster', '#211f24', 0.85, bump=.1, bscale=80)
M['cap'] = mat('cap', '#2c2c34', 0.9)
M['velvet'] = mat('velvet', '#050506', 1.0, sheen=.5)
M['walnut'] = wood('walnut', '#24130a', '#4a2a16')
M['oak'] = wood('oak', '#1a1410', '#33261c', scale=3, rough=.45, coat=.05)
M['leather'] = mat('leather', '#8a4a26', 0.42, coat=.08, bump=.18, bscale=350)
M['boucle'] = mat('boucle', '#d9d2c4', 1.0, bump=.6, bscale=180, sheen=.6)
M['rug'] = mat('rug', '#1d1c22', 1.0, bump=.5, bscale=260, sheen=.4)
M['rug2'] = mat('rug2', '#2c2a31', 1.0, bump=.5, bscale=260, sheen=.4)
M['bronze'] = mat('bronze', '#a7784a', 0.28, 1.0, aniso=.6)
M['gold'] = mat('gold', '#f2c14e', 0.18, 1.0)
M['silver'] = mat('silver', '#d8d8de', 0.15, 1.0)
M['alu'] = mat('alu', '#9a9aa4', 0.3, 1.0, aniso=.4)
M['gloss'] = mat('gloss', '#0b0b0d', 0.12, coat=1.0)
M['black'] = mat('black', '#0e0e11', 0.45)
M['cone'] = mat('cone', '#3a2a1c', 0.35, 0.6)
M['glass'] = mat('glass', '#ffffff', 0.03, trans=1.0)
M['marble'] = marble('marble')
M['ceramic'] = mat('ceramic', '#15151a', 0.3, coat=.4)
M['concrete'] = mat('concrete', '#2a2a30', 0.95, bump=.4, bscale=120)
M['screed'] = mat('screed', '#3b3732', 1.0, bump=.3, bscale=200)
M['leaf'] = mat('leaf', '#56704a', 0.5); M['leaf'].node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .1 if 'Subsurface Weight' in M['leaf'].node_tree.nodes['Principled BSDF'].inputs else 0
M['bark'] = mat('bark', '#3a2c22', 0.9, bump=.4, bscale=60)
M['soil'] = mat('soil', '#140e0a', 1.0)
M['popcorn'] = mat('popcorn', '#f6e7bf', 0.8, bump=.5, bscale=40)
M['bowl'] = mat('bowl', '#e9e4da', 0.25, coat=.5)
M['amber'] = mat('amber', '#7a3a10', 0.05, trans=.9)
M['green'] = mat('green', '#1c3a22', 0.05, trans=.9)
M['projector'] = mat('projector', '#d9d9de', 0.4)
M['opal'] = emit('opal', '#ffd9a8', 6.0)
M['shadow'] = mat('shadow', '#0b0b10', 1.0)

ACC = '#d8ff3e'
E = {}
E['cove'] = emit('cove', ACC, 8.0)
E['under'] = emit('under', ACC, 8.0)
E['rim'] = emit('rim', ACC, 5.0)
E['vfd'] = imgmat('vfd', TEX + 'vfd.png', emission=4.0)
E['warm'] = emit('warm', '#ffd6a0', 25.0)
E['ai'] = emit('ai', '#b9a8ff', 22.0)
E['led'] = emit('led', ACC, 30.0)
E['ledp'] = emit('ledp', '#ff6fa8', 30.0)

# ---------------- 도형 ----------------
CUR = None
LAYERS = {}
PIVOT = {}
def track(o):
    if CUR: LAYERS.setdefault(CUR, []).append(o)
    return o

def obj(name, bm, m, smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); COL.objects.link(o)
    if m: me.materials.append(m)
    return track(o)

def box(name, size, loc, m, bev=0.0, seg=3, sub=0, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = obj(name, bm, m, smooth=bool(bev or sub)); o.location = loc; o.rotation_euler = rot
    if bev:
        b = o.modifiers.new('bev', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'NONE'; b.harden_normals = False
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    return o

def cyl(name, r1, r2, h, loc, m, seg=40, rot=(0, 0, 0), cap=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r1, radius2=r2, depth=h)
    o = obj(name, bm, m, smooth=True); o.location = loc; o.rotation_euler = rot
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o

def sph(name, r, loc, m, seg=32, scale=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    o = obj(name, bm, m, smooth=True); o.location = loc; o.scale = scale; return o

def torus(name, R, r, loc, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=48, minor_segments=12, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return track(o)

def plane(name, w, h, loc, m, rot=(math.pi / 2, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, 0))
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / w + .5, l.vert.co.y / h + .5)
    o = obj(name, bm, m); o.location = loc; o.rotation_euler = rot; return o

def group(name, children, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None); COL.objects.link(e)
    for c in children: c.parent = e
    e.location = loc; e.rotation_euler = rot; return e

def light(kind, loc, power, color='#ffffff', size=0.1, rot=(0, 0, 0), spot=None, blend=.5, shape=None, sy=None):
    d = bpy.data.lights.new('L', kind); d.energy = power; d.color = srgb(color)[:3]
    if kind == 'AREA':
        if shape: d.shape = shape; d.size = size; d.size_y = sy or size
        else: d.size = size
    elif kind in ('POINT', 'SPOT'): d.shadow_soft_size = size
    if kind == 'SPOT': d.spot_size = spot or math.radians(60); d.spot_blend = blend
    o = bpy.data.objects.new('L', d); COL.objects.link(o); o.location = loc; o.rotation_euler = rot; return o

def aim(o, target):
    d = Vector(target) - o.location; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

# ---------------- 치수 ----------------
X0, X1, Y0, Y1, HH = -2.6, 2.6, -3.0, 3.0, 2.9
WT = .16

# ---------------- 받침(단면) ----------------
SX0, SX1, SY0, SY1 = X0 - WT, X1, Y0, Y1 + WT
cx, cy_, w, d = (SX0 + SX1) / 2, (SY0 + SY1) / 2, SX1 - SX0, SY1 - SY0
box('floor', (w, d, .025), (cx, cy_, -.0125), M['oak'])
box('screed', (w, d, .07), (cx, cy_, -.06), M['screed'])
box('ins', (w, d, .02), (cx, cy_, -.105), mat('ins', '#4a4440', 1))
box('slab', (w, d, .3), (cx, cy_, -.265), M['concrete'], bev=.004, seg=1)
box('trim', (w + .006, d + .006, .018), (cx, cy_, -.424), M['bronze'])
box('rimF', (w, .008, .008), (cx, SY0 - .004, -.436), E['rim'])
box('rimR', (.008, d, .008), (SX1 + .004, cy_, -.436), E['rim'])
g = plane('ground', 60, 60, (0, 0, -.44), M['shadow'], rot=(0, 0, 0)); g.is_shadow_catcher = True

# ---------------- 벽 ----------------
box('wallB', (X1 - X0 + WT, WT, HH), ((X0 - WT + X1) / 2, Y1 + WT / 2, HH / 2), M['plaster'])
box('wallL', (WT, Y1 - Y0, HH), (X0 - WT / 2, (Y0 + Y1) / 2, HH / 2), M['plaster'])
box('capB', (X1 - X0 + WT, WT, .012), ((X0 - WT + X1) / 2, Y1 + WT / 2, HH + .006), M['cap'])
box('capL', (WT, Y1 - Y0, .012), (X0 - WT / 2, (Y0 + Y1) / 2, HH + .006), M['cap'])
# 뒤 벽 흡음 패널
fm = [M['felt'], M['felt2'], M['felt3']]
pw, ph = .58, .58
nx, nz = int((X1 - X0) // .6), int(2.6 // .6)
for i in range(nx):
    for j in range(nz):
        box(f'pan{i}_{j}', (pw, .04, ph), (X0 + .3 + i * .6 + ((X1 - X0) - nx * .6) / 2, Y1 - .02, .32 + j * .6), fm[(i * 7 + j * 3) % 3], bev=.012, seg=3)
# 왼쪽 벽 월넛 루버
LY0, LY1 = .55, Y1 - .05
box('lfelt', (.02, LY1 - LY0, 2.5), (X0 + .01, (LY0 + LY1) / 2, 1.4), M['velvet'])
y = LY0 + .03
while y < LY1:
    box('slat', (.04, .032, 2.5), (X0 + .04, y, 1.4), M['walnut'], bev=.004, seg=2); y += .075
box('slatLED', (.012, LY1 - LY0, .012), (X0 + .075, (LY0 + LY1) / 2, .155), E['led'])
# 소핏과 코브
box('sofB', (X1 - X0, .32, .2), ((X0 + X1) / 2, Y1 - .16, HH - .1), M['cap'], bev=.006)
box('sofL', (.32, Y1 - Y0 - .32, .2), (X0 + .16, (Y0 + Y1 - .32) / 2, HH - .1), M['cap'], bev=.006)
box('coveB', (X1 - X0 - .1, .015, .015), ((X0 + X1) / 2, Y1 - .33, HH - .205), E['cove'])
box('coveL', (.015, Y1 - Y0 - .4, .015), (X0 + .33, (Y0 + Y1 - .4) / 2, HH - .205), E['cove'])
covelights = []
for yy in (Y1 - .45,):
    covelights.append(light('AREA', ((X0 + X1) / 2, yy, HH - .25), 4, ACC, size=X1 - X0 - .3, shape='RECTANGLE', sy=.05, rot=(math.radians(-25), 0, 0)))
covelights.append(light('AREA', (X0 + .45, (Y0 + Y1 - .4) / 2, HH - .25), 3.5, ACC, size=.05, shape='RECTANGLE', sy=Y1 - Y0 - .5, rot=(0, math.radians(25), 0)))

# ---------------- 러그 ----------------
box('rug', (2.6, 3.2, .014), (0, .15, .007), M['rug'], bev=.005, seg=2)
box('rugB', (2.3, 2.9, .015), (0, .15, .008), M['rug2'], bev=.004, seg=2)
box('rugC', (2.24, 2.84, .016), (0, .15, .0085), M['rug'], bev=.004, seg=2)

# ---------------- 스크린 ----------------
SCW, SCH, SCZ = 2.66, 1.5, 1.6
box('scrFrame', (SCW + .1, .05, SCH + .1), (0, Y1 - .07, SCZ), M['velvet'], bev=.01)
SCR = plane('screen', SCW, SCH, (0, Y1 - .097, SCZ), None)
scr_idle = imgmat('scrI', TEX + 'screen_idle.png', emission=1.4, rough=1)
scr_play = imgmat('scrP', TEX + 'screen_play.png', emission=4.5, rough=1)
SCR.data.materials.append(scr_play if MODE == 'play' else scr_idle)

# ---------------- 미디어 콘솔 ----------------
CW, CD, CH, CZ = 3.3, .46, .46, .14
CY = Y1 - .1 - CD / 2
box('cons', (CW, CD, CH), (0, CY, CZ + CH / 2), M['walnut'], bev=.008)
fl = cyl('flute', .011, .011, CH - .04, (-CW / 2 + .03, CY - CD / 2 + .002, CZ + CH / 2), M['walnut'], seg=12)
a = fl.modifiers.new('arr', 'ARRAY'); a.count = int((CW - .06) / .024); a.relative_offset_displace = (0, 0, 0); a.use_relative_offset = False; a.use_constant_offset = True; a.constant_offset_displace = (.024, 0, 0)
for i in range(1, 4):
    box('seam', (.004, .01, CH - .02), (-CW / 2 + i * CW / 4, CY - CD / 2 - .006, CZ + CH / 2), M['black'])
box('consTop', (CW + .004, CD + .004, .012), (0, CY, CZ + CH - .004), M['bronze'])
box('consLED', (CW - .1, .01, .01), (0, CY - .1, CZ - .006), E['under'])
light('AREA', (0, CY - .05, CZ - .02), 7, ACC, size=CW - .2, shape='RECTANGLE', sy=.1, rot=(math.pi, 0, 0))
top = CZ + CH
# 리시버, 센터, 플레이어
box('rcv', (.44, .34, .12), (-1.15, CY, top + .06), M['gloss'], bev=.006)
plane('vfdp', .22, .035, (-1.18, CY - .171, top + .07), E['vfd'])
cyl('knob', .03, .03, .02, (-1.0, CY - .175, top + .06), M['alu'], rot=(math.pi / 2, 0, 0))
# 센터 스피커
def driver(px, py, pz, r, face=(math.pi / 2, 0, 0)):
    torus('surr', r * .92, r * .09, (px, py, pz), M['black'], rot=face)
    c = cyl('cone', r * .84, r * .3, r * .3, (px, py + .01 * (1 if face[0] > 0 else -1), pz), M['cone'], seg=32, rot=face, cap=False)
    torus('ring', r * 1.06, r * .04, (px, py - .002, pz), M['bronze'], rot=face)
    sph('cap', r * .26, (px, py + .004, pz), M['cone'], scale=(1, .6, 1))
def tweeter(px, py, pz, r):
    torus('tw', r * 1.7, r * .22, (px, py, pz), M['alu'], rot=(math.pi / 2, 0, 0))
    sph('dome', r, (px, py + .002, pz), M['silver'], scale=(1, .55, 1))
box('center', (.9, .26, .17), (0, CY + .02, top + .085), M['gloss'], bev=.01)
for xx in (-.27, .27): driver(xx, CY + .02 - .132, top + .085, .055)
tweeter(0, CY + .02 - .131, top + .085, .018)
box('bdp', (.4, .3, .055), (1.15, CY, top + .0275), M['gloss'], bev=.004)
box('bdpled', (.006, .004, .006), (1.32, CY - .151, top + .03), E['ledp'])

# 프런트 타워
def tower(x):
    W_, D_, H_ = .27, .36, 1.12; y0 = Y1 - .55
    box('tw', (W_, D_, H_), (x, y0, .04 + H_ / 2), M['gloss'], bev=.02, seg=4)
    for s in (-1, 1): box('twSide', (.006, D_ - .03, H_ - .03), (x + s * W_ / 2, y0, .04 + H_ / 2), M['walnut'])
    box('twBase', (W_ + .08, D_ + .08, .018), (x, y0, .009 + .012), M['bronze'], bev=.004)
    for sx in (-1, 1):
        for sy in (-1, 1): cyl('spike', .012, .002, .03, (x + sx * .15, y0 + sy * .19, .006), M['bronze'], seg=12)
    fy = y0 - D_ / 2 - .002
    tweeter(x, fy, 1.02, .016); driver(x, fy, .86, .07); driver(x, fy, .6, .085); driver(x, fy, .33, .085)
    box('twled', (.008, .004, .008), (x + .1, fy, .1), E['led'])
CUR = 'towerL'; tower(-1.88); CUR = 'towerR'; tower(1.88); CUR = None
# 서브우퍼
SBX, SBY = -2.25, Y1 - .7
box('sub', (.42, .42, .42), (SBX, SBY, .25), M['gloss'], bev=.025, seg=4)
box('subB', (.44, .44, .03), (SBX, SBY, .025), M['bronze'], bev=.006)
driver(SBX, SBY - .212, .25, .15)
# 서라운드
def surround(loc, rz):
    W_, D_, H_ = .22, .14, .32
    p = [box('sr', (W_, D_, H_), (0, 0, 0), M['gloss'], bev=.012)]
    o = group('surround', p, loc, (0, 0, rz))
    t = []
    return o
srL = surround((X0 + .09, .2, 1.95), -math.pi / 2)
# 서라운드 왼쪽 앞면 드라이버
def side_driver(x, y, z, r):
    torus('surr', r * .92, r * .09, (x, y, z), M['black'], rot=(0, math.pi / 2, 0))
    cyl('cone', r * .84, r * .3, r * .3, (x - .01, y, z), M['cone'], seg=32, rot=(0, math.pi / 2, 0), cap=False)
    torus('ring', r * 1.06, r * .04, (x + .002, y, z), M['bronze'], rot=(0, math.pi / 2, 0))
side_driver(X0 + .161, .2, 1.9, .055)
sph('srtw', .014, (X0 + .161, .2, 2.04), M['silver'], scale=(.55, 1, 1))
# 오른쪽 서라운드(스탠드)
RX, RY = 2.25, -.75
box('srR', (.14, .22, .32), (RX, RY, 1.2), M['gloss'], bev=.012)
for dz, r in ((-.04, .055),):
    torus('surr', r * .92, r * .09, (RX - .072, RY, 1.2 + dz), M['black'], rot=(0, math.pi / 2, 0))
    torus('ring', r * 1.06, r * .04, (RX - .074, RY, 1.2 + dz), M['bronze'], rot=(0, math.pi / 2, 0))
cyl('srRstem', .014, .014, 1.04, (RX, RY, .53), M['bronze'], seg=16)
cyl('srRbase', .15, .17, .02, (RX, RY, .01), M['bronze'])

# ---------------- 리클라이너(원래 디자인) ----------------
RCX, RCY = 0.0, -.15
L = M['leather']
CUR = 'chair'
parts = []
parts.append(box('plinth', (.74, .78, .07), (0, 0, .035), M['black'], bev=.01))
parts.append(box('band', (.78, .82, .012), (0, 0, .075), M['bronze'], bev=.004))
for s in (-1, 1):
    parts.append(box('arm', (.17, .86, .5), (s * .4, -.02, .33), L, bev=.06, seg=6, sub=1))
    parts.append(box('armtop', (.15, .8, .05), (s * .4, -.02, .6), L, bev=.022, seg=4, sub=1))
parts.append(box('seatbase', (.64, .84, .2), (0, 0, .18), L, bev=.03, seg=4, sub=1))
for i, xx in enumerate((-.155, .155)):
    parts.append(box('seat', (.31, .7, .14), (xx, .03, .345), L, bev=.05, seg=6, sub=2))
bk = []
bk.append(box('backframe', (.66, .17, .76), (0, 0, 0), L, bev=.05, seg=5, sub=1))
for i, zz in enumerate((-.22, .02, .25)):
    bk.append(box('backc', (.6, .13, .23), (0, .1, zz), L, bev=.055, seg=6, sub=2))
bk.append(box('head', (.52, .12, .17), (0, .13, .43), L, bev=.05, seg=6, sub=2))
backg = group('back', bk, (0, -.44, .66), (math.radians(26), 0, 0))
parts.append(backg)
lg = []
lg.append(box('legrest', (.6, .5, .1), (0, 0, 0), L, bev=.04, seg=5, sub=2))
lg.append(box('legbar', (.04, .3, .03), (0, -.2, -.07), M['bronze'], bev=.008))
legg = group('leg', lg, (0, .66, .3), (math.radians(8), 0, 0))
parts.append(legg)
# 담요(부클레)
bl = box('throw', (.24, .55, .05), (-.4, -.1, .66), M['boucle'], bev=.02, seg=4, sub=2)
bl.rotation_euler = (0, math.radians(-8), 0)
parts.append(bl)
bl2 = box('throw2', (.06, .5, .34), (-.5, -.1, .48), M['boucle'], bev=.02, seg=4, sub=2)
parts.append(bl2)
REC = group('recliner', parts, (RCX, RCY, 0), (0, 0, 0))
CUR = None

# ---------------- 사이드 테이블 ----------------
TX_, TY_ = .7, .05
cyl('tTop', .23, .23, .035, (TX_, TY_, .56), M['marble'], seg=64)
torus('tEdge', .23, .006, (TX_, TY_, .56), M['bronze'])
cyl('tStem', .022, .022, .52, (TX_, TY_, .29), M['bronze'], seg=20)
cyl('tBase', .16, .17, .025, (TX_, TY_, .0125), M['bronze'], seg=48)
# 팝콘 그릇
cyl('bowl', .1, .06, .075, (TX_ - .06, TY_ + .05, .615), M['bowl'], seg=40)
for i in range(46):
    a_ = random.random() * 6.28; r_ = random.random() * .085
    sph('pc', .013 + random.random() * .007, (TX_ - .06 + math.cos(a_) * r_, TY_ + .05 + math.sin(a_) * r_, .65 + random.random() * .03 - r_ * .2), M['popcorn'], seg=8, scale=(1, 1.1, .9))
# 잔
cyl('glass', .035, .03, .1, (TX_ + .1, TY_ - .07, .628), M['glass'], seg=32)
cyl('drink', .03, .027, .055, (TX_ + .1, TY_ - .07, .61), M['amber'], seg=24)
# AI 짝꿍 인형(캐스티)
PL = mat('plush', '#8e76ee', 0.95, sheen=1.0, bump=.35, bscale=900)
PL2 = mat('plush2', '#d9d0ff', 0.95, sheen=1.0, bump=.35, bscale=900)
EYE = mat('eye', '#0a0a12', 0.08, coat=1.0)
BLU = mat('blush', '#ff8fb8', 0.9)
DOLL = Vector((1.15, -.4, 1.02)); DROT = .78
def doll(happy):
    ch = []
    ch.append(sph('dBody', .085, (0, 0, -.06), PL, scale=(1, .95, 1.0)))
    ch.append(sph('dBelly', .06, (0, -.045, -.07), PL2, scale=(1, .5, 1.05)))
    ch.append(sph('dHead', .102, (0, 0, .085), PL, scale=(1.1, 1, .95)))
    for sx in (-1, 1):
        ch.append(sph('dArm', .028, (sx * .088, -.01, -.045), PL, scale=(.8, .8, 1.2)))
        ch.append(sph('dFoot', .03, (sx * .04, -.02, -.14), PL2, scale=(1, 1.2, .7)))
        ch.append(sph('dEar', .028, (sx * .085, 0, .16), PL, scale=(.8, .6, 1.1)))
        ch.append(sph('dBlush', .017 if not happy else .021, (sx * .062, -.087, .062), BLU, scale=(1, .35, .7)))
        if happy:
            t = torus('dEyeH', .014, .0035, (sx * .036, -.099, .098), EYE, rot=(math.pi / 2, 0, 0)); ch.append(t)
            ch.append(box('dEyeCut', (.034, .01, .016), (sx * .036, -.1, .09), PL))
        else:
            ch.append(sph('dEye', .016, (sx * .036, -.094, .095), EYE, scale=(1, .45, 1.3)))
            ch.append(sph('dHi', .0045, (sx * .036 + .005, -.1, .103), emit('hi' + str(happy), '#ffffff', 3)))
    if happy:
        ch.append(sph('dMouth', .014, (0, -.098, .058), mat('mouth', '#3a1020', .6), scale=(1, .3, .8)))
    else:
        ch.append(torus('dSmile', .009, .0025, (0, -.098, .066), EYE, rot=(math.pi / 2, 0, 0)))
        ch.append(box('dSmCut', (.022, .01, .011), (0, -.1, .071), PL))
    ch.append(cyl('dStalk', .004, .004, .06, (0, 0, .2), mat('stalk', '#c9b8ff', .5), seg=10))
    ch.append(sph('dTip', .018, (0, 0, .24), emit('tip' + str(happy), '#d8ff3e', 8)))
    return group('doll' + str(happy), ch, DOLL, (0, 0, DROT))
CUR = 'doll'; doll(False).scale = (1.5, 1.5, 1.5); CUR = 'doll2'; doll(True).scale = (1.5, 1.5, 1.5); CUR = None
dl = light('AREA', (DOLL.x + .5, DOLL.y - .6, DOLL.z + .4), 6, '#fff2e6', size=.4); aim(dl, DOLL)
light('POINT', (DOLL.x, DOLL.y, DOLL.z - .25), 2.5, '#b9a8ff', size=.05)

# ---------------- 플로어 램프 ----------------
FX, FY = -.72, -.05
cyl('fBase', .14, .15, .022, (FX, FY, .011), M['bronze'], seg=48)
cyl('fStem', .009, .009, 1.32, (FX, FY, .68), M['bronze'], seg=12)
cyl('fCup', .05, .02, .04, (FX, FY, 1.35), M['bronze'], seg=24)
sph('globe', .155, (FX, FY, 1.5), M['opal'], seg=48)
light('POINT', (FX, FY, 1.5), 28, '#ffcf96', size=.15)

# ---------------- 프로젝터 받침 ----------------
PX, PY = 0, -2.35
for i in range(3):
    ang = i / 3 * 6.283 + .5
    lgo = cyl('pleg', .008, .008, 1.12, (PX + math.cos(ang) * .17, PY + math.sin(ang) * .17, .53), M['bronze'], seg=10, rot=(math.sin(ang) * .3, -math.cos(ang) * .3, 0))
cyl('pplat', .2, .2, .025, (PX, PY, 1.05), M['walnut'], seg=48)
torus('pring', .2, .006, (PX, PY, 1.05), M['bronze'])
CUR = 'proj'
box('proj', (.46, .38, .14), (PX, PY, 1.135), M['projector'], bev=.03, seg=4)
box('projFront', (.46, .01, .1), (PX, PY + .19, 1.13), M['grille'] if 'grille' in M else M['black'])
cyl('lens', .045, .05, .03, (PX + .12, PY + .2, 1.13), M['gloss'], rot=(math.pi / 2, 0, 0))
cyl('lensGlass', .032, .032, .004, (PX + .12, PY + .216, 1.13), emit('lensE', '#cfe0ff', 8 if MODE == 'play' else .5), rot=(math.pi / 2, 0, 0))
box('projLED', (.08, .004, .004), (PX - .1, PY + .192, 1.18), E['led'])
CUR = None

# ---------------- 왼쪽 벽 갤러리 ----------------
def picture_light(y, ztop, width):
    box('plBar', (.03, width, .03), (X0 + .16, y, ztop), M['bronze'], bev=.008)
    cyl('plArm', .006, .006, .14, (X0 + .08, y, ztop), M['bronze'], seg=8, rot=(0, math.pi / 2, 0))
    box('plGlow', (.008, width - .04, .006), (X0 + .155, y, ztop - .017), E['warm'])
    l = light('SPOT', (X0 + .2, y, ztop - .03), 14, '#ffd59a', size=.03, spot=math.radians(80), blend=.8)
    aim(l, (X0, y, ztop - .7))
def frame_img(name, y, z, w, h, path, fm, mat_w=.06, depth=.04):
    global CUR; CUR = name; PIVOT[name] = Vector((X0 + depth, y, z + h / 2))
    box(name + 'F', (depth, w, h), (X0 + depth / 2, y, z), fm, bev=.004)
    box(name + 'M', (depth + .004, w - .04, h - .04), (X0 + depth / 2 + .001, y, z), mat(name + 'mat', '#f1ebdd', .9))
    plane(name + 'I', w - .04 - mat_w * 2, h - .04 - mat_w * 2, (X0 + depth + .004, y, z), imgmat(name + 'im', path, rough=.35), rot=(math.pi / 2, 0, math.pi / 2))
    CUR = None
frame_img('p0', .1, 1.55, .62, .88, TEX + 'poster0.png', M['black'])
picture_light(.1, 2.12, .4)
frame_img('p1', -.72, 1.55, .62, .88, TEX + 'poster1.png', M['black'])
picture_light(-.72, 2.12, .4)
frame_img('p2', -1.54, 1.55, .62, .88, TEX + 'poster2.png', M['black'])
picture_light(-1.54, 2.12, .4)
# 사이드보드 + 트로피 진열장 + 배우 액자
BY = -2.35
box('sb', (.42, 1.3, .55), (X0 + .21, BY, .34), M['walnut'], bev=.008)
fl = cyl('sbflute', .01, .01, .48, (X0 + .421, BY - .63, .34), M['walnut'], seg=10)
a = fl.modifiers.new('arr', 'ARRAY'); a.count = 58; a.use_relative_offset = False; a.use_constant_offset = True; a.constant_offset_displace = (0, .022, 0)
box('sbTop', (.43, 1.31, .012), (X0 + .215, BY, .62), M['bronze'])
for s in (-1, 1): cyl('sbLeg', .012, .008, .07, (X0 + .3, BY + s * .58, .035), M['bronze'], seg=12)
# 진열장
box('vit', (.36, .62, .4), (X0 + .2, BY + .28, .83), M['glass'], bev=.004)
box('vitTop', (.37, .63, .012), (X0 + .2, BY + .28, 1.035), M['bronze'])
def trophy(x, y, h, m):
    cyl('tb', .04, .045, .035, (x, y, .645), M['black'], seg=24)
    cyl('ts', .01, .014, h * .35, (x, y, .66 + h * .17), m, seg=16)
    cyl('tc', .055, .018, h * .38, (x, y, .66 + h * .52), m, seg=32)
    for s in (-1, 1): torus('th', .025, .005, (x, y + s * .06, .66 + h * .55), m, rot=(0, math.pi / 2, 0))
trophy(X0 + .2, BY + .1, .32, M['gold']); trophy(X0 + .2, BY + .28, .36, M['gold']); trophy(X0 + .2, BY + .46, .28, M['silver'])
light('AREA', (X0 + .2, BY + .28, 1.01), 6, '#ffe2b0', size=.3, rot=(0, 0, 0))
# 블루레이 줄
cols = ['#2e6bd8', '#c8233a', '#18181c', '#f2c14e', '#6a3dd8', '#1f8f63', '#ff6fa8', '#e8e0cc', '#8a1c2b', '#2b9fb0', '#3a3a44', '#d8ff3e']
for i, c in enumerate(cols):
    box('bd', (.17, .014, .2), (X0 + .2, BY - .55 + i * .017, .73), mat('bd' + str(i), c, .3, coat=.6), bev=.002, seg=1)
box('bookend', (.12, .01, .14), (X0 + .2, BY - .57, .7), M['bronze'])
box('bookend2', (.12, .01, .14), (X0 + .2, BY - .55 + len(cols) * .017 + .004, .7), M['bronze'])
# 배우 액자
frame_img('a0', BY - .3, 1.55, .44, .56, TEX + 'actor0.png', M['gold'], mat_w=.04)
frame_img('a1', BY + .3, 1.55, .44, .56, TEX + 'actor1.png', M['gold'], mat_w=.04)
for i, yy in enumerate((BY - .3, BY + .3)):
    box('plq', (.012, .2, .035), (X0 + .006, yy, 1.2), M['gold'])
    plane('plqI', .19, .03, (X0 + .013, yy, 1.2), imgmat('plq' + str(i), TEX + f'plaque{i}.png', rough=.4), rot=(math.pi / 2, 0, math.pi / 2))
picture_light(BY, 2.0, .9)

# ---------------- 네온 ----------------
NY = 1.75
SIGN = [Vector((X0 + .09, NY - .95, 2.36)), Vector((X0 + .09, NY + .95, 2.36)), Vector((X0 + .09, NY + .95, 1.88)), Vector((X0 + .09, NY - .95, 1.88))]
box('neonBack', (.01, 2.0, .55), (X0 + .066, NY, 2.12), mat('acryl', '#ffffff', .05, trans=1))
for zz in (1.88, 2.36):
    for yy in (NY - .9, NY + .9): cyl('stand', .008, .008, .05, (X0 + .045, yy, zz), M['bronze'], seg=10, rot=(0, math.pi / 2, 0))
light('AREA', (X0 + .35, NY, 2.12), 22, '#ff6fa8', size=1.8, shape='RECTANGLE', sy=.4, rot=(0, math.radians(-90), 0))

# ---------------- 바 카트 ----------------
BX, BYc = 2.15, 1.3
for sx in (-1, 1):
    for sy in (-1, 1):
        cyl('bpost', .01, .01, .78, (BX + sx * .2, BYc + sy * .34, .43), M['bronze'], seg=12)
        sph('wheel', .025, (BX + sx * .2, BYc + sy * .34, .025), M['black'], seg=16)
for z in (.25, .72):
    box('bshelf', (.42, .7, .008), (BX, BYc, z), M['glass'])
    box('btrim', (.43, .71, .006), (BX, BYc, z - .006), M['bronze'])
for i, (dy, m, h) in enumerate([(-.2, M['amber'], .26), (-.08, M['green'], .3), (.05, M['amber'], .22)]):
    cyl('btl', .04, .04, h, (BX - .05, BYc + dy, .725 + h / 2), m, seg=32)
    cyl('neck', .013, .02, .08, (BX - .05, BYc + dy, .725 + h + .04), m, seg=16)
for i in range(3): cyl('cglass', .03, .027, .08, (BX + .1, BYc - .15 + i * .09, .765), M['glass'], seg=24)
cyl('jar', .09, .09, .22, (BX + .05, BYc + .2, .37), M['glass'], seg=40)
for i in range(60):
    a_ = random.random() * 6.28; r_ = random.random() * .075
    sph('pcj', .013, (BX + .05 + math.cos(a_) * r_, BYc + .2 + math.sin(a_) * r_, .27 + random.random() * .17), M['popcorn'], seg=8)
cyl('jarlid', .092, .092, .015, (BX + .05, BYc + .2, .485), M['bronze'], seg=40)

# ---------------- 화분(올리브 나무) ----------------
PLX, PLY = 2.25, 2.1
cyl('pot', .24, .2, .52, (PLX, PLY, .26), M['ceramic'], seg=48)
cyl('soil', .225, .225, .01, (PLX, PLY, .505), M['soil'], seg=40)
cyl('trunk', .03, .04, 1.0, (PLX, PLY, 1.0), M['bark'], seg=12, rot=(.05, .04, 0))
bm = bmesh.new()
for i in range(520):
    ang = random.random() * 6.28; rr = .12 + random.random() * .38; z = 1.25 + random.random() * .75 - rr * .4
    c = Vector((PLX + math.cos(ang) * rr, PLY + math.sin(ang) * rr, z))
    res = bmesh.ops.create_uvsphere(bm, u_segments=6, v_segments=3, radius=.042)
    q = Euler((random.random() * 3, random.random() * 3, random.random() * 3)).to_matrix()
    for v in res['verts']:
        v.co = q @ Vector((v.co.x * .35, v.co.y * 1.0, v.co.z * .08)) + c
leaves = obj('leaves', bm, M['leaf'], smooth=True)
for i in range(8):
    ang = i / 8 * 6.28
    cyl('branch', .006, .012, .45, (PLX + math.cos(ang) * .12, PLY + math.sin(ang) * .12, 1.45), M['bark'], seg=6, rot=(math.sin(ang) * -.7, math.cos(ang) * .7, 0))

# ---------------- 전체 빛과 세계 ----------------
W = bpy.data.worlds.new('W'); S.world = W; W.use_nodes = True
W.node_tree.nodes['Background'].inputs['Color'].default_value = (.002, .002, .004, 1); W.node_tree.nodes['Background'].inputs['Strength'].default_value = 1
# 화면 빛(스크린 앞 면광원으로 보강)
scrL = light('AREA', (0, Y1 - .25, SCZ), 160 if MODE == 'play' else 18, '#9ab4ff' if MODE == 'play' else '#b8c0d0', size=SCW, shape='RECTANGLE', sy=SCH, rot=(math.radians(90), 0, math.pi))
# 매입 다운라이트(천장은 잘라 냈지만 빛은 남김)
DL=[]
for (x,y,t,pw) in [((0,-.15),(0,-.15,0),0,45),((-1.1,1.4),(-1.1,1.4,0),0,22),((1.1,1.4),(1.1,1.4,0),0,22),((2.15,1.3),(2.15,1.3,0),0,18),((2.25,2.1),(2.25,2.1,0),0,22),((0,2.4),(0,2.4,.6),0,14)]:
    l=light('SPOT',(x[0],x[1],HH-.02),pw,'#ffcf9a',size=.04,spot=math.radians(55),blend=.9);aim(l,y);DL.append(l)
# 아주 약한 전체 채움
fill = light('AREA', (5, -6, 7), 160, '#9aa0c8', size=5)
aim(fill, (0, 0, .5))

if MODE == 'play':
    for l in covelights: l.data.energy *= .3
    E['cove'].node_tree.nodes['Emission'].inputs['Strength'].default_value = 10
    E['under'].node_tree.nodes['Emission'].inputs['Strength'].default_value = 6
    fill.data.energy = 60
    for l in DL: l.data.energy *= .35

# ---------------- 카메라 ----------------
cam_d = bpy.data.cameras.new('C'); camo = bpy.data.objects.new('C', cam_d); COL.objects.link(camo); S.camera = camo
if SHOT == 'wide':
    tgt = Vector((-.15, .2, .75)); camo.location = tgt + Vector((1, -1.08, .9)).normalized() * 17.5; cam_d.lens = 74
    cam_d.dof.use_dof = True; cam_d.dof.focus_distance = (camo.location - Vector((0, -.15, .5))).length; cam_d.dof.aperture_fstop = 1.0
elif SHOT == 'chair':
    tgt = Vector((0.1, -.1, .55)); camo.location = tgt + Vector((1.0, -1.25, .55)).normalized() * 4.3; cam_d.lens = 58
    cam_d.dof.use_dof = True; cam_d.dof.focus_distance = (camo.location - tgt).length; cam_d.dof.aperture_fstop = 2.2
elif SHOT == 'pov':
    box('ceil', (X1 - X0 + .4, Y1 - Y0 + .4, .05), ((X0 + X1) / 2, (Y0 + Y1) / 2, HH + .03), mat('ceilm', '#141418', .95))
    box('wallR', (.1, Y1 - Y0, HH), (X1 + .05, (Y0 + Y1) / 2, HH / 2), M['plaster'])
    camo.location = Vector((0, -.5, 1.12)); tgt = Vector((0, 2.9, 1.45)); cam_d.lens = 20
    cam_d.dof.use_dof = True; cam_d.dof.focus_distance = 3.3; cam_d.dof.aperture_fstop = 2.0
else:
    tgt = Vector((-.4, 1.6, 1.3)); camo.location = Vector((1.6, -2.2, 1.25)); cam_d.lens = 32
    cam_d.dof.use_dof = True; cam_d.dof.focus_distance = (camo.location - Vector((0, 2.8, 1.4))).length; cam_d.dof.aperture_fstop = 2.8
aim(camo, tgt)
cam_d.sensor_fit = 'HORIZONTAL'; cam_d.sensor_width = 36

# ---------------- 렌더 ----------------
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True
S.cycles.max_bounces = 6; S.cycles.glossy_bounces = 3; S.cycles.transmission_bounces = 6; S.cycles.sample_clamp_indirect = 4
S.cycles.use_adaptive_sampling = True
S.render.film_transparent = True
S.render.resolution_x = int(1080 * RES); S.render.resolution_y = int(1350 * RES)
if SHOT == 'chair': S.render.resolution_x, S.render.resolution_y = int(1350 * RES), int(1080 * RES)
if SHOT == 'pov': S.render.resolution_x, S.render.resolution_y = int(1080 * RES), int(1080 * RES)
S.view_settings.view_transform = 'AgX'
try: S.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
S.view_settings.exposure = float(ARGS.get('exp', '0.7'))
import json
from bpy_extras.object_utils import world_to_camera_view
OUTD = ARGS.get('outd', '/tmp/layers'); os.makedirs(OUTD, exist_ok=True)
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
bpy.context.view_layer.update()
RW, RH = S.render.resolution_x, S.render.resolution_y
def proj(co):
    v = world_to_camera_view(S, camo, co); return [v.x * RW, (1 - v.y) * RH]
LAYOBJ = {o for L in LAYERS.values() for o in L}
DOLLS = set(LAYERS.get('doll', []) + LAYERS.get('doll2', []))
ALL = [o for o in S.objects if o.type == 'MESH']
def setpass(name):
    for o in ALL:
        o.is_holdout = False; o.visible_camera = True; o.hide_render = False
        if o in DOLLS: o.hide_render = True
        elif o in LAYOBJ: o.visible_camera = False
        if name == 'full' and o in LAYOBJ and o not in DOLLS: o.visible_camera = True
        if name == 'full' and o in set(LAYERS.get('doll', [])): o.hide_render = False
        if name not in ('base', 'full'):
            if o in LAYERS[name]: o.hide_render = False; o.visible_camera = True
            elif o not in LAYOBJ: o.is_holdout = True
meta = {'W': RW, 'H': RH, 'layers': {}, 'sign': [proj(v) for v in SIGN],
        'screen': [proj(Vector(v)) for v in [(-SCW / 2, Y1 - .1, SCZ + SCH / 2), (SCW / 2, Y1 - .1, SCZ + SCH / 2), (SCW / 2, Y1 - .1, SCZ - SCH / 2), (-SCW / 2, Y1 - .1, SCZ - SCH / 2)]]}
passes = ARGS.get('passes', 'base,' + ','.join(LAYERS.keys())).split(',')
for name in passes:
    setpass(name)
    if name in ('base', 'full'):
        S.render.use_border = False; S.render.filepath = f'{OUTD}/{name}_{SHOT}_{MODE}.png'
    else:
        pts = []
        for o in LAYERS[name]:
            for c in o.bound_box: pts.append(proj(o.matrix_world @ Vector(c)))
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        x0 = max(0, int(min(xs)) - 16); x1 = min(RW, int(max(xs)) + 16); y0 = max(0, int(min(ys)) - 16); y1 = min(RH, int(max(ys)) + 16)
        S.render.use_border = True; S.render.use_crop_to_border = True
        S.render.border_min_x = x0 / RW; S.render.border_max_x = x1 / RW; S.render.border_min_y = 1 - y1 / RH; S.render.border_max_y = 1 - y0 / RH
        pv = proj(PIVOT[name]) if name in PIVOT else [(x0 + x1) / 2, (y0 + y1) / 2]
        meta['layers'][name] = {'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0, 'pivot': pv}
        S.render.filepath = f'{OUTD}/{name}_{MODE}.png'
    bpy.ops.render.render(write_still=True); print('PASS', name, flush=True)
json.dump(meta, open(f'{OUTD}/meta_{MODE}.json', 'w'))
print('DONE')
