# blender -b -P build.py -- [engine] [res_pct] [samples]
import bpy, math, sys, os
from mathutils import Vector
argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
ENGINE = argv[0] if len(argv) > 0 else "CYCLES"
RES = int(argv[1]) if len(argv) > 1 else 100
SAMPLES = int(argv[2]) if len(argv) > 2 else 24
FPS = 24; DUR = 20; NF = FPS*DUR
OUT = os.path.dirname(os.path.abspath(__file__)) + "/frames/f_"

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS; sc.frame_start = 1; sc.frame_end = NF
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, RES
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = OUT
sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
sc.view_settings.look = 'None'
if ENGINE == "CYCLES":
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 4
    sc.render.use_persistent_data = True
else:
    sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = SAMPLES
    sc.eevee.use_gtao = True; sc.eevee.use_soft_shadows = True; sc.eevee.shadow_cube_size = '1024'; sc.eevee.shadow_cascade_size = '2048'

def F(t): return 1 + round(t*FPS)
def P(x, y): return (x/100 - 3, 5 - y/100)

# ---------- materials ----------
def mat(name, color, rough=0.8, metal=0.0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for k, v in kw.items(): b.inputs[k].default_value = v
    return m
def srgb(h):
    c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(((v+0.055)/1.055)**2.4 if v > 0.04045 else v/12.92 for v in c)

M = {k: mat(k, srgb(c), r) for k, c, r in [
    ("wall", "f4efe4", .85), ("wallout", "e9dcc5", .85), ("grass", "6f9e45", 1), ("paving", "a8a29a", .9),
    ("tile", "e8e2d6", .35), ("tilewarm", "dcc9a8", .45), ("kmtile", "a9cde0", .3), ("wood", "7a5133", .55),
    ("darkwood", "4a3020", .5), ("sheet", "f7f7f7", .7), ("blue", "3f6fa0", .8), ("steel", "2f3d48", .4),
    ("counter", "56636e", .4), ("leaf", "3f7f2e", .9), ("bark", "5b3e26", .9), ("car", "b0261e", .25),
    ("tyre", "151515", .7), ("fascia", "ffffff", .6), ("soil", "8a7a64", 1), ("frame", "2b2b2b", .4)]}
gn = M["grass"].node_tree; nz = gn.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.6
gr = gn.nodes.new("ShaderNodeValToRGB"); gr.color_ramp.elements[0].color = (*srgb("5b8a36"), 1); gr.color_ramp.elements[1].color = (*srgb("86b158"), 1)
gn.links.new(nz.outputs["Fac"], gr.inputs["Fac"]); gn.links.new(gr.outputs["Color"], gn.nodes["Principled BSDF"].inputs["Base Color"])
M["frame"].node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.15
M["car"].node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.8
glass = mat("glass", (0.8, 0.9, 1.0), 0.02, Transmission_Weight=1.0) if False else None
glass = bpy.data.materials.new("glass"); glass.use_nodes = True
gb = glass.node_tree.nodes["Principled BSDF"]
gb.inputs["Base Color"].default_value = (0.55, 0.7, 0.8, 1); gb.inputs["Roughness"].default_value = 0.03
gb.inputs["Transmission Weight"].default_value = 0.85; gb.inputs["IOR"].default_value = 1.45
# roof tiles: procedural stripes
roofm = bpy.data.materials.new("rooftile"); roofm.use_nodes = True
nt = roofm.node_tree; bsdf = nt.nodes["Principled BSDF"]
tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ")
wav = nt.nodes.new("ShaderNodeTexWave"); wav.wave_type = 'BANDS'; wav.bands_direction = 'Z'
wav.inputs["Scale"].default_value = 3.2; wav.inputs["Distortion"].default_value = 0
ramp = nt.nodes.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color = (*srgb("7e2d18"), 1)
ramp.color_ramp.elements[1].color = (*srgb("c0532f"), 1); ramp.color_ramp.elements[0].position = 0.15
nt.links.new(tc.outputs["Object"], wav.inputs["Vector"]); nt.links.new(wav.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"]); bsdf.inputs["Roughness"].default_value = 0.6
bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.4
nt.links.new(wav.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

# ---------- helpers ----------
def cube(name, x0, y0, x1, y1, z0, z1, m, origin_base=True):
    """box in world meters, origin at bottom center"""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object; o.name = name
    o.scale = (abs(x1-x0), abs(y1-y0), z1-z0)
    bpy.ops.object.transform_apply(scale=True)
    for v in o.data.vertices: v.co.z += 0.5*(z1-z0)
    o.location = ((x0+x1)/2, (y0+y1)/2, z0)
    o.data.materials.append(m); return o
def pbox(name, x, y, w, d, z0, h, m):
    a, b = P(x, y); e, f = P(x+w, y+d); return cube(name, a, f, e, b, z0, z0+h, m)
def keyscale(o, t0, t1, axes="xyz", overshoot=True):
    s1 = o.scale.copy(); s0 = s1.copy()
    for ax in axes: setattr(s0, ax, 0.001)
    o.scale = s0; o.keyframe_insert("scale", frame=F(t0))
    o.scale = s1; o.keyframe_insert("scale", frame=F(t1))
    for fc in o.animation_data.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = 'BACK' if overshoot else 'CUBIC'; kp.easing = 'EASE_OUT'
            if not overshoot: kp.interpolation = 'SINE'; kp.easing = 'EASE_IN_OUT'
def keyvis(o, t):
    o.hide_render = True; o.keyframe_insert("hide_render", frame=F(t)-1)
    o.hide_render = False; o.keyframe_insert("hide_render", frame=F(t))

# ---------- ground ----------
bpy.ops.mesh.primitive_plane_add(size=1500); g = bpy.context.object; g.data.materials.append(M["grass"])
cube("lot", -3.2, -5.2, 3.2, 5.2, -0.02, 0.0, M["paving"])
ROOMS = {"taman_b": (0,0,600,140,"grass"), "dapur": (0,140,300,400,"tile"), "km": (0,400,190,510,"kmtile"),
         "hall": (190,400,300,510,"tile"), "tamu": (0,510,300,810,"tile"), "teras": (0,810,300,900,"tilewarm"),
         "taman_d": (0,900,250,1000,"grass"), "jalan": (250,900,300,1000,"paving"), "kt1": (300,140,600,430,"tilewarm"),
         "kt2": (300,430,600,700,"tilewarm"), "carport": (300,700,600,1000,"paving")}
for i, (k, (x0, y0, x1, y1, m)) in enumerate(ROOMS.items()):
    a, b = P(x0, y0); e, f = P(x1, y1)
    o = cube("fl_"+k, a+.01, f+.01, e-.01, b-.01, 0, 0.1 if m != "grass" else 0.03, M[m])
    keyscale(o, 0.2+i*0.12, 0.8+i*0.12, "xy")

# ---------- walls ----------
WH, WT = 3.0, 0.15
WALLS = [(0,140,230,140),(290,140,600,140),(0,140,0,810),(600,140,600,700),(0,810,70,810),(180,810,300,810),
         (0,400,190,400),(0,510,190,510),(190,400,190,420),(190,490,190,510),
         (300,140,300,370),(300,500,300,810),(300,430,600,430),(300,700,600,700)]
EXTERIOR = {0, 1, 2, 3, 4, 5, 13}
# windows: (wall index, along-start cm, along-end cm, sill, head)
WINDOWS = [(0, 60, 180, 1.0, 2.1), (1, 380, 520, 0.9, 2.1), (5, 195, 285, 0.9, 2.1), (13, 380, 540, 0.9, 2.1),
           (2, 560, 740, 0.9, 2.1), (3, 200, 360, 0.9, 2.1), (3, 480, 640, 0.9, 2.1), (2, 420, 470, 1.6, 2.1)]
walls = []
for i, (x0, y0, x1, y1) in enumerate(WALLS):
    a, b = P(x0, y0); e, f = P(x1, y1)
    if x0 == x1: o = cube(f"w{i}", a-WT/2, min(b, f)-WT/2, a+WT/2, max(b, f)+WT/2, 0.1, 0.1+WH, M["wallout" if i in EXTERIOR else "wall"])
    else: o = cube(f"w{i}", min(a, e)-WT/2, b-WT/2, max(a, e)+WT/2, b+WT/2, 0.1, 0.1+WH, M["wallout" if i in EXTERIOR else "wall"])
    walls.append(o)
for wi, s0, s1, z0, z1 in WINDOWS:
    x0, y0, x1, y1 = WALLS[wi]; w = walls[wi]
    if x0 == x1:
        a, b0 = P(x0, s0); _, b1 = P(x0, s1); box = (a-.3, b1, a+.3, b0)
        gx = (a-.02, b1, a+.02, b0)
    else:
        a0, b = P(s0, y0); a1, _ = P(s1, y0); box = (a0, b-.3, a1, b+.3); gx = (a0, b-.02, a1, b+.02)
    cut = cube("cut", box[0], box[1], box[2], box[3], z0+0.1, z1+0.1, M["glass"] if False else glass)
    cut.display_type = 'WIRE'; cut.hide_render = True
    mod = w.modifiers.new("win", 'BOOLEAN'); mod.object = cut; mod.operation = 'DIFFERENCE'; mod.solver = 'FAST'
    gl = cube("glass", *gx, z0+0.1, z1+0.1, glass); keyscale(gl, 6.6+wi*0.05, 7.2+wi*0.05, "z", False); keyvis(gl, 6.6+wi*0.05)
    # frame
    fr = cube("frame", gx[0]-.01, gx[1]-.01, gx[2]+.01, gx[3]+.01, z0+0.08, z0+0.13, M["frame"]); keyscale(fr, 6.6, 7.2, "xyz", False); keyvis(fr, 6.6)
    fr = cube("frame", gx[0]-.01, gx[1]-.01, gx[2]+.01, gx[3]+.01, z1+0.07, z1+0.12, M["frame"]); keyscale(fr, 6.6, 7.2, "xyz", False); keyvis(fr, 6.6)
for i, w in enumerate(walls):
    keyscale(w, 3.6+i*0.13, 5.4+i*0.13, "z", False); keyvis(w, 3.6+i*0.13)
# doors (leaf, slightly open look -> closed panels)
DOORS = [("main", 75, 810, 100, 6), ("back", 232, 140, 56, 6), ("km", 187, 422, 6, 66), ("kt1", 297, 372, 6, 56), ("kt2", 297, 440, 6, 58)]
for n, x, y, w, d in DOORS:
    o = pbox("door_"+n, x, y-(d/2 if d < w else 0), w, d, 0.1, 2.1, M["darkwood" if n == "main" else "wood"])
    keyscale(o, 7.0, 7.6, "z", False); keyvis(o, 7.0)

# fence + gate
fz = pbox("fence", 0, 994, 250, 12, 0, 1.0, M["steel"]); keyscale(fz, 7.2, 7.8, "z", False); keyvis(fz, 7.2)
fz = pbox("gate", 300, 994, 300, 8, 0, 1.1, M["steel"]); keyscale(fz, 7.3, 7.9, "z", False); keyvis(fz, 7.3)

# ---------- furniture ----------
furn = [
 ("counter", 15,150,200,55,.9,"counter"), ("table", 160,250,100,70,.75,"wood"),
 ("bed1", 450,170,140,200,.45,"sheet"), ("hb1", 450,160,140,10,1.0,"wood"), ("pil1", 465,180,110,35,.58,"blue"),
 ("bed2", 380,450,210,190,.45,"sheet"), ("hb2", 380,440,210,10,1.0,"wood"), ("pil2", 400,460,170,35,.58,"blue"),
 ("ward2", 310,580,50,110,2.0,"wood"), ("ward1", 310,190,50,120,2.0,"wood"),
 ("sofa", 10,540,80,200,.45,"blue"), ("sofaback", 10,540,20,200,.85,"blue"), ("ctable", 120,590,70,90,.42,"darkwood"),
 ("tv", 285,580,8,110,1.4,"frame"), ("toilet", 40,440,45,55,.42,"sheet"), ("sink", 130,410,50,35,.85,"sheet"),
]
for i, (n, x, y, w, d, h, m) in enumerate(furn):
    o = pbox(n, x, y, w, d, 0.1, h, M[m]); keyscale(o, 8.4+i*0.13, 9.0+i*0.13)

# car
def car():
    objs = []
    cx, cy = P(450, 845)
    objs.append(cube("carbody", cx-.8, cy-1.45, cx+.8, cy+1.45, .25, .85, M["car"]))
    objs.append(cube("carcab", cx-.7, cy-.8, cx+.7, cy+.7, .85, 1.42, M["frame"]))
    objs.append(cube("carroof", cx-.72, cy-.75, cx+.72, cy+.65, 1.4, 1.48, M["car"]))
    for dx in (-.86, .86):
        for dy in (-.95, .95):
            bpy.ops.mesh.primitive_cylinder_add(radius=.32, depth=.25, location=(cx+dx, cy+dy, .32), rotation=(0, math.pi/2, 0))
            t = bpy.context.object; t.data.materials.append(M["tyre"]); objs.append(t)
    return objs
carobjs = car()
bpy.ops.object.empty_add(location=(P(450, 845)[0], P(450, 845)[1], 0)); carE = bpy.context.object
for o in carobjs:
    o.parent = carE; o.matrix_parent_inverse = carE.matrix_world.inverted()
# car drives in from the street
carE.location.y -= 9; carE.keyframe_insert("location", frame=F(10.0))
carE.location.y += 9; carE.keyframe_insert("location", frame=F(11.4))
for kp in carE.animation_data.action.fcurves[1].keyframe_points: kp.interpolation = 'SINE'; kp.easing = 'EASE_OUT'
for o in carobjs: keyvis(o, 10.0)

# trees & shrubs
def tree(x, y, s, t):
    a, b = P(x, y)
    bpy.ops.mesh.primitive_cylinder_add(radius=.09*s, depth=1.6*s, location=(a, b, .8*s)); tr = bpy.context.object; tr.data.materials.append(M["bark"])
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=.85*s, location=(a, b, 2.0*s)); c = bpy.context.object
    c.data.materials.append(M["leaf"]); c.modifiers.new("d", 'DISPLACE').strength = .15
    tx = bpy.data.textures.new("n", 'CLOUDS'); tx.noise_scale = .35; c.modifiers["d"].texture = tx
    bpy.ops.object.shade_smooth()
    bpy.ops.object.empty_add(location=(a, b, 0)); e = bpy.context.object
    for o in (tr, c): o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
    keyscale(e, t, t+.7)
tree(100, 60, 1.0, 9.6); tree(500, 70, 1.15, 9.8); tree(110, 950, .8, 10.0); tree(-200, 400, 1.6, 10.2); tree(820, 300, 1.4, 10.3)
for i, (x, y) in enumerate([(40, 930), (200, 930), (30, 20), (250, 20)]):
    a, b = P(x, y); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.35, location=(a, b, .2))
    s = bpy.context.object; s.data.materials.append(M["leaf"]); bpy.ops.object.shade_smooth(); keyscale(s, 10.0+i*.1, 10.6+i*.1)

# ---------- roof (gable, ridge along Y) ----------
ov = 0.45; x0, x1 = -3-ov, 3+ov; _, yb = P(0, 140); _, yf = P(0, 810); yb += ov; yf -= ov
H = 1.9; z = 0.1+WH
import bmesh
me = bpy.data.meshes.new("roof"); bm = bmesh.new()
th = 0.12
def v(x, y, zz): return bm.verts.new((x, y, zz))
# two slabs
for side in (-1, 1):
    xe = x0 if side < 0 else x1
    pts = [(xe, yf, z), (0, yf, z+H), (0, yb, z+H), (xe, yb, z)]
    top = [v(px, py, pz+th) for px, py, pz in pts]; bot = [v(px, py, pz) for px, py, pz in pts]
    bm.faces.new(top if side > 0 else top[::-1]); bm.faces.new(bot[::-1] if side > 0 else bot)
    for k in range(4):
        q = [top[k], top[(k+1) % 4], bot[(k+1) % 4], bot[k]]; bm.faces.new(q if side < 0 else q[::-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(me); bm.free()
roof = bpy.data.objects.new("roof", me); sc.collection.objects.link(roof); me.materials.append(roofm)
# gable walls (triangles)
for yy in (yb-ov, yf+ov):
    me2 = bpy.data.meshes.new("gab"); bm = bmesh.new()
    a = [bm.verts.new((-3, yy-WT/2, z)), bm.verts.new((3, yy-WT/2, z)), bm.verts.new((0, yy-WT/2, z+H*3/(3+ov)))]
    b2 = [bm.verts.new((p.co.x, p.co.y+WT, p.co.z)) for p in a]
    bm.faces.new(a); bm.faces.new(b2[::-1])
    for k in range(3): bm.faces.new([a[k], b2[k], b2[(k+1) % 3], a[(k+1) % 3]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me2); bm.free()
    gob = bpy.data.objects.new("gable", me2); sc.collection.objects.link(gob); me2.materials.append(M["wallout"])
    gob.parent = roof
# fascia / ridge
rid = cube("ridge", -.12, yf, .12, yb, z+H+th-.02, z+H+th+.1, roofm); rid.parent = roof
roof.location.z = 10; roof.keyframe_insert("location", frame=F(11.0))
roof.location.z = 0; roof.keyframe_insert("location", frame=F(12.6))
for kp in roof.animation_data.action.fcurves[0].keyframe_points: kp.interpolation = 'BOUNCE'; kp.easing = 'EASE_OUT'
keyvis(roof, 11.0)
for c in roof.children: keyvis(c, 11.0)

# carport canopy
a, b = P(300, 700); e, f = P(600, 1000)
cn = cube("canopy", a, f, e, b, 2.7, 2.78, M["steel"])
cn.location.z = 6.7; cn.keyframe_insert("location", frame=F(12.6)); cn.location.z = 2.7; cn.keyframe_insert("location", frame=F(13.3))
keyvis(cn, 12.6)
for px, py in [(e-.08, f+.08), (a+.08, f+.08)]:
    p = cube("post", px-.05, py-.05, px+.05, py+.05, 0, 2.7, M["steel"]); keyscale(p, 12.2, 12.8, "z", False); keyvis(p, 12.2)

# ---------- light ----------
world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
wn = world.node_tree; sky = wn.nodes.new("ShaderNodeTexSky"); sky.sky_type = 'NISHITA'
sky.sun_elevation = math.radians(38); sky.sun_rotation = math.radians(215); sky.sun_size = math.radians(2)
sky.air_density = 1.0; sky.dust_density = 0.3
wn.links.new(sky.outputs["Color"], wn.nodes["Background"].inputs["Color"]); wn.nodes["Background"].inputs["Strength"].default_value = 0.35
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(52), 0, math.radians(215)))
sun = bpy.context.object; sun.data.energy = 3.2; sun.data.angle = math.radians(2); sun.data.color = (1, .95, .88)

# ---------- camera ----------
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.lens = 50; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36
bpy.ops.object.empty_add(); tgt = bpy.context.object
tr = cam.constraints.new('TRACK_TO'); tr.target = tgt; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cl = lambda v: min(1, max(0, v)); seg = lambda t, a, b: cl((t-a)/(b-a))
eio = lambda x: 4*x**3 if x < .5 else 1-(-2*x+2)**3/2; lerp = lambda a, b, k: a+(b-a)*k
for fr in range(1, NF+1):
    t = (fr-1)/FPS
    tilt = eio(seg(t, 2.2, 4.2)); ang0 = -0.55
    if t < 13.5:
        ang = ang0 + 0.35*seg(t, 4.2, 13.5)
        el = lerp(1.50, 0.98, tilt); el = lerp(el, 0.55, eio(seg(t, 10.6, 12.8)))
        dist = lerp(36, 25, tilt) + 1.5*eio(seg(t, 10.6, 12.8))
    else:
        o = eio(seg(t, 13.5, 19.6)); ang = ang0+0.35+o*2*math.pi
        el = lerp(0.55, 0.32, math.sin(o*math.pi)); dist = lerp(26.5, 21, math.sin(o*math.pi))
    T = Vector((0, -0.4, lerp(0, 2.4, tilt)))
    # plan y-down -> world: angle 0 means camera at front (-Y)
    cam.location = T + Vector((dist*math.cos(el)*math.sin(ang), -dist*math.cos(el)*math.cos(ang), dist*math.sin(el)))
    tgt.location = T
    cam.keyframe_insert("location", frame=fr); tgt.keyframe_insert("location", frame=fr)
for ob in (cam, tgt):
    for fc in ob.animation_data.action.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
bpy.ops.wm.save_as_mainfile(filepath=os.path.dirname(os.path.abspath(__file__)) + "/rumah6x10.blend")
print("BUILD OK", ENGINE, RES, SAMPLES)
