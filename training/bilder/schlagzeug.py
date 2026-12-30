# The drum kit of js/trommel.js, built and rendered with Blender: python kit.py <folder> <width> <samples> [draft]
import bpy, math, sys, json
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
out, W, SAMP, draft = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), len(sys.argv) > 4
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mat(name, col, metal=0, rough=.4, coat=0, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .03
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def nodes(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
chrome = mat('chrome', (.82, .84, .88), 1, .1); black = mat('black', (.02, .02, .024), 0, .45); felt = mat('felt', (.05, .05, .06), 0, .95); steel = mat('steel', (.72, .74, .78), 1, .18); wood = mat('wood', (.55, .33, .16), 0, .35, .4)
shell = mat('shell', (.09, .05, .42), .35, .3, 1); N, L, B = nodes(shell)  # sparkle lacquer
v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 520; r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .0; r.color_ramp.elements[0].color = (.035, .02, .2, 1); r.color_ramp.elements[1].position = 1; r.color_ramp.elements[1].color = (.36, .24, 1, 1)
tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], v.inputs['Vector']); L.new(v.outputs['Color'], r.inputs['Fac']); L.new(r.outputs['Color'], B.inputs['Base Color'])
head = mat('head', (.86, .86, .84), 0, .55); N, L, B = nodes(head); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 260; bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .12; L.new(n.outputs['Fac'], bu.inputs['Height']); L.new(bu.outputs['Normal'], B.inputs['Normal'])
dot = mat('dot', (.74, .74, .73), 0, .5)
def bronze(name, col, rough):
    m = mat(name, col, 1, rough); N, L, B = nodes(m); B.inputs['Anisotropic'].default_value = .75
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0]); x2 = N.new('ShaderNodeCombineXYZ'); L.new(sp.outputs[0], x2.inputs[0]); L.new(sp.outputs[1], x2.inputs[1])
    le = N.new('ShaderNodeVectorMath'); le.operation = 'LENGTH'; L.new(x2.outputs[0], le.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 260; L.new(le.outputs['Value'], mu.inputs[0]); nz = N.new('ShaderNodeTexNoise'); nz.noise_dimensions = '1D'; nz.inputs['Scale'].default_value = 1; nz.inputs['Detail'].default_value = 3; L.new(mu.outputs[0], nz.inputs['W'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .2; bu.inputs['Distance'].default_value = .002; L.new(nz.outputs[0], bu.inputs['Height']); L.new(bu.outputs['Normal'], B.inputs['Normal'])
    ra = N.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].color = (*[c * .62 for c in col], 1); ra.color_ramp.elements[1].color = (*[min(1, c * 1.12) for c in col], 1); ra.color_ramp.elements[0].position = .3; ra.color_ramp.elements[1].position = .7; L.new(nz.outputs[0], ra.inputs['Fac']); L.new(ra.outputs['Color'], B.inputs['Base Color'])
    ta = N.new('ShaderNodeTangent'); ta.direction_type = 'RADIAL'; ta.axis = 'Z'; L.new(ta.outputs[0], B.inputs['Tangent']); return m
gold = bronze('gold', (.95, .66, .27), .27); dark = bronze('dark', (.78, .5, .2), .32)
def lathe(name, prof, m, M=Matrix(), seg=128, smooth=True):  # profile (r, z) turned round z
    vs, fs = [], []; k = len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg; vs += [(r * math.cos(a), r * math.sin(a), z) for r, z in prof]
    for i in range(seg):
        for j in range(k - 1): a, b = i * k + j, ((i + 1) % seg) * k + j; fs.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.validate(); me.update(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    o = bpy.data.objects.new(name, me); o.matrix_world = M; S.collection.objects.link(o); return o
def tube(a, b, r, m, name='tube'):
    a, b = Vector(a), Vector(b); d = b - a; M = Matrix.Translation(a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); h = d.length; return lathe(name, [(0, 0), (r, 0), (r, h), (0, h)], m, M, 32, False)
def ball(p, r, m): return lathe('ball', [(r * math.sin(math.pi * i / 16), -r * math.cos(math.pi * i / 16)) for i in range(17)], m, Matrix.Translation(p), 32)
def torus(R, r, z, m, M, n=14): return lathe('hoop', [(R + r * math.cos(2 * math.pi * i / n), z + r * math.sin(2 * math.pi * i / n)) for i in range(n + 1)], m, M)
def at(p, rx=0, ry=0): return Matrix.Translation(p) @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X')
Z = {}
def ring(M, r, z=0, n=72): return [M @ Vector((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)]
def drum(m, p, R, h, rx=0, ry=0, sh=shell, lugs=6, wide=0):  # the head at p, z up is the played side
    M = at(p, rx, ry); lathe('shell', [(R * .985, -h), (R * .985, -.012)], sh, M); lathe('head', [(0, 0), (R * .5, 0), (R * .955, 0), (R * .985, -.006), (R, -.02)], head, M); lathe('dot', [(0, .0007), (R * .34, .0007)], dot, M)
    for z in (-.006, -h + .006):
        lathe('hoop', [(R * .99, z + .012), (R * 1.0, z + .016), (R * 1.03, z + .016), (R * 1.035, z + .008), (R * 1.02, z), (R * 1.02, z - .018), (R * 1.05, z - .022), (R * 1.05, z - .028), (R * 1.0, z - .028)] if z > -.1 else [(R * 1.0, z - .01), (R * 1.04, z - .01), (R * 1.04, z + .02), (R, z + .02)], chrome, M)
    for i in range(lugs):
        a = 2 * math.pi * (i + .5) / lugs; c, s = math.cos(a), math.sin(a); q = lambda k, z: M @ Vector((R * k * c, R * k * s, z)); tube(q(1.055, .01), q(1.055, -h * .5), .0035, chrome); tube(q(1.055, .004), q(1.055, .016), .007, chrome); tube(q(1.045, -h * .36), q(1.045, -h * .64), .0105, chrome)
    Z[m] = [ring(M, R * .96), ring(M, R * 1.05)]; return M
def cymbal(m, p, R, rx=0, ry=0, mt=gold, bell=.2, bow=.075, china=False, up=1):
    M = at(p, rx, ry); pr = []; rb = R * bell
    for i in range(40):
        r = R * i / 39
        if r < rb: z = R * (bow + .085) * 1 - R * .085 * (r / rb) ** 2.4
        else: q = (r - rb) / (R - rb); z = R * bow * (1 - q ** 1.7)
        if china and r > R * .82: z += R * .34 * (r / R - .82)
        pr.append((max(r, .004), z * up))
    pr += [(R, (pr[-1][1]) - .0012)] + [(r, z - .0014) for r, z in reversed(pr[:-1])]
    o = lathe(f'cym{m}', pr, mt, M); Z[m] = [ring(M, R), ring(M, rb, R * bow)]; return o, M
def stand(top, foot, arm=None):  # tripod with a boom
    t, f = Vector(top), Vector(foot)
    if arm: j = Vector((f.x, f.y, arm)); tube(f + Vector((0, 0, .08)), j, .0125, chrome); tube(j, t, .008, chrome); ball(j, .021, chrome); tube(j - Vector((0, 0, .05)), j, .018, chrome)
    else: tube(f + Vector((0, 0, .08)), t, .0125, chrome)
    tube(f + Vector((0, 0, .42)), f + Vector((0, 0, .36)), .019, chrome)
    for a in (90, 210, 330):
        d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0)); tube(f + Vector((0, 0, .36)), f + d * .27 + Vector((0, 0, .015)), .008, chrome); tube(f + Vector((0, 0, .13)), f + d * .17 + Vector((0, 0, .145)), .006, chrome); ball(f + d * .27 + Vector((0, 0, .015)), .016, black)
def nut(M, z): tube(M @ Vector((0, 0, z - .01)), M @ Vector((0, 0, z + .012)), .016, felt); tube(M @ Vector((0, 0, z + .012)), M @ Vector((0, 0, z + .03)), .008, chrome); tube(M @ Vector((-.018, 0, z + .024)), M @ Vector((.018, 0, z + .024)), .0045, chrome); tube(M @ Vector((0, 0, z + .02)), M @ Vector((0, 0, z + .05)), .004, chrome)
# ---- the kit, seen from the stool: x right, y away, z up ----
K = (.06, .30, .3); drum(36, K, .285, .42, 90, 0, shell, 8)
for a in (-1, 1): tube((K[0] + a * .27, .62, .3), (K[0] + a * .42, .52, .02), .009, chrome); ball((K[0] + a * .42, .52, .02), .018, black)
def pedal(x, y, beat): # foot board
    for i in range(1): 
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, .055), rotation=(math.radians(13), 0, 0)); o = bpy.context.object; o.scale = (.085, .29, .012); b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 4; o.data.materials.append(steel)
    for k in range(5): tube((x - .032, y - .08 + k * .045, .046 + (k - 1.6) * .0105 + .016), (x + .032, y - .08 + k * .045, .046 + (k - 1.6) * .0105 + .016), .004, black)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y - .01, .012)); o = bpy.context.object; o.scale = (.1, .32, .012); o.data.materials.append(black)
    if beat: 
        for s in (-1, 1): tube((x + s * .055, y + .15, .02), (x + s * .055, y + .15, .2), .009, chrome)
        tube((x - .06, y + .15, .19), (x + .06, y + .15, .19), .007, chrome); tube((x, y + .15, .19), (x, y + .11, .37), .005, chrome); ball((x, y + .105, .385), .03, felt)
pedal(K[0], .12, True); pedal(-.62, .0, False)
drum(38, (-.30, .02, .66), .182, .14, 9, 4, steel, 10); f = Vector((-.30, .02, 0)); tube(f + Vector((0, 0, .08)), f + Vector((0, 0, .5)), .0125, chrome)
for a in (30, 150, 270): d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0)); tube(f + Vector((0, 0, .28)), f + d * .26 + Vector((0, 0, .015)), .008, chrome); ball(f + d * .26 + Vector((0, 0, .015)), .016, black); tube(f + Vector((0, 0, .44)), f + d * .19 + Vector((0, 0, .5)), .008, chrome)
drum(50, (-.115, .40, .90), .14, .2, 24, 5); drum(47, (.235, .40, .90), .16, .22, 24, -5)
tube((K[0], .5, .58), (K[0], .5, .78), .013, chrome); tube((-.05, .52, .77), (.17, .52, .77), .011, chrome); ball((K[0], .5, .78), .024, chrome)
drum(43, (.55, .02, .62), .212, .40, 5, -5, shell, 8)
for a in (20, 140, 260): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); tube((.55 + .236 * c, .03 + .236 * s, .42), (.55 + .24 * c, .03 + .24 * s, .02), .008, chrome); ball((.55 + .24 * c, .03 + .24 * s, .02), .017, black)
C = {}
def cy(m, p, R, foot, arm=None, **k): o, M = cymbal(m, p, R, **k); C[m] = [o]; n0 = set(S.collection.objects); nut(M, R * .165 + .008); C[m] += list(set(S.collection.objects) - n0); stand(tuple(M @ Vector((0, 0, -.01))), foot, arm); return M
M = cy(42, (-.73, .20, .93), .185, (-.73, .22, 0), rx=4, bow=.07); o, _ = cymbal(420, (-.73, .20, .915), .185, 4, 0, dark, up=-1); C[42].append(o); tube((-.73, .2, .92), (-.73, .197, 1.07), .005, chrome)
cy(49, (-.47, .60, 1.12), .225, (-.62, .74, 0), 1.02, rx=17, ry=9); cy(55, (.055, .76, 1.15), .14, (.10, .92, 0), 1.0, rx=20, mt=gold); cy(57, (.56, .62, 1.12), .235, (.62, .80, 0), 1.0, rx=17, ry=-8)
cy(52, (1.0, .62, 1.12), .2, (1.02, .72, 0), 1.0, rx=16, ry=-14, mt=dark, china=True, bow=.05); M = cy(51, (.94, .12, .90), .27, (.98, .36, 0), .8, rx=11, ry=-12, bell=.21, bow=.07); Z[53] = [Z[51][1]]
# a round rug
rug = mat('rug', (.035, .035, .05), 0, .95); lathe('rug', [(0, 0), (1.36, 0), (1.37, -.012)], rug, Matrix.Translation((.08, .32, 0))); lathe('rugl', [(1.29, .0012), (1.30, .0012)], mat('rugl', (.2, .16, .6), 0, .9), Matrix.Translation((.08, .32, 0)))
# ---- light, camera ----
def area(p, to, size, e, col=(1, 1, 1)): l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); o.location = p; o.rotation_euler = (Vector(to) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); o.visible_camera = False
area((-1.6, -.6, 3.0), (0, .3, .6), 1.1, 62, (1, .95, .88)); area((2.2, .2, 2.4), (.2, .3, .6), .9, 40, (.82, .88, 1)); area((0, 2.6, 2.6), (0, .3, .8), 1.8, 60, (.8, .78, 1)); area((0, -1.8, 3.2), (0, .2, .6), 2.4, 26)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.32, .34, .42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; co.location = (.10, -1.95, 2.42); co.rotation_euler = (Vector((.10, .30, .70)) - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens = 40; cam.sensor_width = 36
S.render.engine = 'CYCLES'; S.cycles.samples = SAMP; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = W * 9 // 16; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.threads_mode = 'FIXED'; S.render.threads = 4
bpy.context.view_layer.update()
P = lambda pts: [[round(q.x * 1000, 1), round((1 - q.y) * 562.5, 1)] for q in (world_to_camera_view(S, co, p) for p in pts)]
json.dump({str(m): [P(r) for r in l] for m, l in Z.items()}, open(out + '/zonen.json', 'w'))
def go(name): S.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
if draft: go('ganz')
else:
    cs = [o for l in C.values() for o in l]
    for o in cs: o.visible_camera = False
    go('grund')
    for o in S.objects: o.visible_camera = False
    for m, l in C.items():
        for o in l: o.visible_camera = True
        go(f'b{m}')
        for o in l: o.visible_camera = False
