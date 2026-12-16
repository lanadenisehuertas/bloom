"""Models Posy in 3D and renders every pose to transparent frames.

  blender -b --factory-startup -P scripts/posy/render.py -- poses.json out_dir [clip,clip] [every]

Poses come from export.ts in a 200 x 200 drawing; here 100 of those units are 1 m.
Her body is rebuilt and fused into one skin for each frame, so no joint ever shows.
"""
import bpy, json, math, os, sys
from mathutils import Matrix, Vector, Euler

args = sys.argv[sys.argv.index("--") + 1:]
CLIPS = json.load(open(args[0], encoding="utf-8"))
OUT = os.path.abspath(args[1])  # Blender reads relative paths from the drive root
ONLY = args[2].split(",") if len(args) > 2 and args[2] else list(CLIPS)
EVERY = int(args[3]) if len(args) > 3 else 1
SIZE = int(os.environ.get("POSY_SIZE", "440"))

HEX = dict(blush="FF7BA9", rose="C42557", sun="FFC53D", mint="86DCB6", forest="14675A", coral="FF7F4D",
           lilac="A292FF", sky="7CC6FF", cream="FFF6EC", ink="17171F", leaf="2FA37A", white="FFFFFF", sand="F0DDC9")


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = "GPU"
            break
    except TypeError:
        pass
scene.cycles.samples = int(os.environ.get("POSY_SAMPLES", "32"))
scene.cycles.use_denoising = True
scene.cycles.denoising_use_gpu = True
scene.cycles.use_auto_tile = False
if os.environ.get("POSY_DENOISER"):
    scene.cycles.denoiser = os.environ["POSY_DENOISER"]
scene.cycles.max_bounces = 5
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"


def material(name, colour, rough=.38, sss=.12, coat=.25):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    n.inputs["Base Color"].default_value = lin(HEX.get(colour, colour))
    n.inputs["Roughness"].default_value = rough
    for key, v in (("Subsurface Weight", sss), ("Subsurface Scale", .06), ("Coat Weight", coat), ("Coat Roughness", .25)):
        if key in n.inputs:
            n.inputs[key].default_value = v
    return m


M = {k: material(k, k) for k in HEX}
M["ink"] = material("ink2", "ink", rough=.18, sss=0, coat=.6)
M["face"] = material("face", "FFF1DC", rough=.42, sss=.15)
M["cheek"] = material("cheek", "FF9DB8", rough=.6, coat=0)
M["mouth"] = material("mouth", "8E2340", rough=.5, sss=0, coat=0)
M["tongue"] = material("tongue", "FF7BA9", rough=.5, coat=0)

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (1, .97, .95, 1)
bg.inputs[1].default_value = .62


def area(loc, size, power, colour=(1, 1, 1)):
    d = bpy.data.lights.new("a", "AREA")
    d.shape, d.size, d.energy, d.color = "DISK", size, power, colour
    o = bpy.data.objects.new("a", d)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, .9)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


area((-2.2, -3.2, 3.8), 2.6, 125, (1, .97, .93))
area((3.2, -2.2, 1.4), 2.4, 30, (.93, .93, 1))
area((1.6, 2.6, 2.8), 1.8, 95, (1, .88, .95))

cam = bpy.data.cameras.new("c")
cam.lens = 85
cam_ob = bpy.data.objects.new("c", cam)
scene.collection.objects.link(cam_ob)
scene.camera = cam_ob


def aim(centre, height, span, elevation=7):
    """Frame `span` metres around `centre`, a little from above."""
    dist = span / 2 / math.tan(cam.angle / 2)
    e = math.radians(elevation)
    target = Vector((centre, 0, height))
    cam_ob.location = target + Vector((0, -math.cos(e) * dist, math.sin(e) * dist))
    cam_ob.rotation_euler = (target - cam_ob.location).to_track_quat("-Z", "Y").to_euler()


# A small soft contact shadow; a real one would be cut off by the edge of the picture.
floor_mesh = bpy.data.meshes.new("shadow")
floor_mesh.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
floor = bpy.data.objects.new("shadow", floor_mesh)
scene.collection.objects.link(floor)
sm = bpy.data.materials.new("shadow")
sm.use_nodes = True
nt = sm.node_tree
nt.nodes.clear()
tc, gr, ramp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeTexGradient"), nt.nodes.new("ShaderNodeMapRange")
tr, em, mx, ou = (nt.nodes.new("ShaderNode" + k) for k in ("BsdfTransparent", "Emission", "MixShader", "OutputMaterial"))
gr.gradient_type = "SPHERICAL"
ramp.interpolation_type = "SMOOTHSTEP"
ramp.inputs["To Max"].default_value = .30
em.inputs[0].default_value = lin("3A2622")
em.inputs[1].default_value = 1
nt.links.new(tc.outputs["Object"], gr.inputs[0])
nt.links.new(gr.outputs["Fac"] if "Fac" in gr.outputs else gr.outputs[1], ramp.inputs["Value"])
nt.links.new(ramp.outputs[0], mx.inputs[0])
nt.links.new(tr.outputs[0], mx.inputs[1])
nt.links.new(em.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], ou.inputs[0])
floor_mesh.materials.append(sm)
floor.visible_diffuse = floor.visible_glossy = floor.visible_shadow = False

temp = []


def add(mesh, mat, matrix=None):
    o = bpy.data.objects.new(mesh.name, mesh)
    scene.collection.objects.link(o)
    if not mesh.materials:
        mesh.materials.append(M[mat])
    if matrix is not None:
        o.matrix_world = matrix
    temp.append(o)
    return o


import bmesh


def unit_sphere(u=32, v=20):
    me = bpy.data.meshes.new("ball")
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=u, v_segments=v, radius=1)
    for f in b.faces:
        f.smooth = True
    b.to_mesh(me)
    b.free()
    return me


BALL = unit_sphere()
BALL_LOW = unit_sphere(14, 9)


def ball(loc, scale, mat, rot=None):
    me = BALL.copy()
    s = scale if hasattr(scale, "__len__") else (scale,) * 3
    return add(me, mat, Matrix.LocRotScale(Vector(loc), rot, Vector(s)))


def fused(balls, mat, voxel=.0125, smooth=14):
    """Many overlapping balls become one smooth skin."""
    verts, faces = [], []
    bv = [v.co.copy() for v in BALL_LOW.vertices]
    bf = [tuple(p.vertices) for p in BALL_LOW.polygons]
    for c, r in balls:
        k = len(verts)
        rr = r if hasattr(r, "__len__") else (r, r, r)
        verts += [(c[0] + v.x * rr[0], c[1] + v.y * rr[1], c[2] + v.z * rr[2]) for v in bv]
        faces += [tuple(i + k for i in f) for f in bf]
    me = bpy.data.meshes.new("skin")
    me.from_pydata(verts, [], faces)
    o = add(me, mat)
    m = o.modifiers.new("r", "REMESH")
    m.mode, m.voxel_size, m.use_smooth_shade = "VOXEL", voxel, True
    s = o.modifiers.new("s", "SMOOTH")
    s.factor, s.iterations = .5, smooth
    return o


def rounded_box(centre, size, radius, mat, rot=None):
    me = bpy.data.meshes.new("box")
    b = bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    for v in b.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    bmesh.ops.bevel(b, geom=list(b.edges), offset=min(radius, min(size) * .49), segments=6, profile=.5, affect="EDGES")
    for f in b.faces:
        f.smooth = True
    b.to_mesh(me)
    b.free()
    return add(me, mat, Matrix.LocRotScale(Vector(centre), rot, None))


def tube(points, radius, mat, cyclic=False):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", radius, 5, True
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1)
    sp.use_cyclic_u, sp.use_smooth = cyclic, True
    cu.materials.append(M[mat])
    o = bpy.data.objects.new("tube", cu)
    scene.collection.objects.link(o)
    temp.append(o)
    if not cyclic:
        for end in (points[0], points[-1]):
            ball(end, radius, mat)
    return o


def petal_mesh():
    """A plump petal pointing up from the origin: narrow at the face, full at the tip."""
    me = unit_sphere(48, 32)
    for v in me.vertices:
        x, y, z = v.co
        t = (z + 1) / 2
        u = min(1, t / .8)
        w = .58 + .42 * u * u * (3 - 2 * u)
        px = x * .315 * w
        pz = .455 + z * .315
        py = y * .115 * (.7 + .3 * t)
        py -= .7 * px * px * t * t                                   # cupped towards the viewer
        if y < 0:
            py += .032 * math.exp(-(px / .030) ** 2) * max(0, 1 - t * 1.15)  # crease
        v.co = (px, py, pz)
    return me


PETAL = petal_mesh()
PETAL_COLOURS = os.environ.get("POSY_PETALS", "blush,sun,sky,lilac,coral").split(",")


def leaf_mesh():
    me = unit_sphere(24, 16)
    for v in me.vertices:
        x, y, z = v.co
        t = (x + 1) / 2
        v.co = (.125 + x * .125, y * .028 + .25 * (z * .07) ** 2, z * .078 * math.sin(math.pi * min(1, t * .9 + .1)) ** .7)
    return me


LEAF = leaf_mesh()


def P(p, y=0.0):
    return Vector(((p[0] - 100) / 100, y, (188 - p[1]) / 100))


def bend(a, mid, b, n=12):
    """Samples along a limb with a soft bend at the joint."""
    m1, m2 = mid.lerp(a, .5), mid.lerp(b, .5)
    out = [a.lerp(m1, i / 4) for i in range(4)]
    for i in range(n + 1):
        t = i / n
        out.append(m1 * (1 - t) ** 2 + mid * 2 * t * (1 - t) + m2 * t * t)
    out += [m2.lerp(b, i / 4) for i in range(1, 5)]
    dense = []
    for p, q in zip(out, out[1:]):
        k = max(1, int((q - p).length / .016))
        dense += [p.lerp(q, i / k) for i in range(k)]
    return dense + [b]


def shoe(ankle, yaw, pitch_deg, roll_axis_x, extra=Matrix.Identity(4)):
    """A chunky trainer. `yaw` turns the toe; 0 points right."""
    r = Matrix.Rotation(math.radians(pitch_deg), 4, "Y") if roll_axis_x else Matrix.Identity(4)
    base = Matrix.Translation(ankle) @ extra @ r @ Matrix.Rotation(yaw, 4, "Z")
    upper = fused([((-.025, 0, .015), .085), ((.035, 0, -.005), (.098, .088, .078)), ((.10, 0, -.025), (.092, .088, .062)), ((-.01, 0, .05), (.088, .086, .05))], "white", .011, 8)
    upper.matrix_world = base
    me = bpy.data.meshes.new("sole")
    b = bmesh.new()
    bmesh.ops.create_cone(b, cap_ends=True, segments=40, radius1=1, radius2=1, depth=.052)
    for v in b.verts:
        v.co.x, v.co.y = v.co.x * .158, v.co.y * .106
    rim = [e for e in b.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5]
    bmesh.ops.bevel(b, geom=rim, offset=.022, segments=5, profile=.5, affect="EDGES")
    for q in b.faces:
        q.smooth = True
    b.to_mesh(me)
    b.free()
    add(me, "coral", base @ Matrix.Translation((.040, 0, -.066)))


def dumbbell(c, axis):
    rot = {"x": Euler((0, math.pi / 2, 0)), "y": Euler((math.pi / 2, 0, 0)), "z": Euler((0, 0, 0))}[axis].to_quaternion()
    d = rot @ Vector((0, 0, 1))
    tube([c - d * .12, c + d * .12], .022, "ink")
    for k in (-1, 1):
        rounded_box(c + d * .125 * k, (.19, .19, .09), .042, "rose", rot)


def head(f, clip, face, grow):
    s = f["headScale"] * 1.1
    side_on = clip.get("side")
    centre = P(f["head"], -.02) + Vector((0, 0, .03))
    m = (Matrix.Translation(centre) @ Matrix.Rotation(math.radians(f["headTilt"]), 4, "Y")
         @ Matrix.Rotation(math.radians(f["look"] * (30 if side_on else 24)), 4, "Z") @ Matrix.Scale(s, 4))
    for i in range(5):
        g = grow(i)
        if g <= .01:
            continue
        o = add(PETAL.copy(), PETAL_COLOURS[i])
        # Lying down, the petals underneath fold back along the mat instead of through it.
        fold, reach = math.radians(9), .78 * s * -math.cos(math.radians(72 * i + f["headTilt"]))
        room = centre.z - .07
        if side_on and reach > room:
            fold = -math.acos(max(0, min(1, room / reach)))
        o.matrix_world = m @ Matrix.Translation((0, .115, 0)) @ Matrix.Rotation(math.radians(72 * i), 4, "Y") @ Matrix.Rotation(fold, 4, "X") @ Matrix.Scale(g, 4)
    a, d, b = .355, .245, .335
    o = ball((0, 0, 0), (a, d, b), "face")
    o.matrix_world = m @ o.matrix_world

    def on(x, z, lift=.0):
        return m @ Vector((x, -d * math.sqrt(max(0, 1 - (x / a) ** 2 - (z / b) ** 2)) - lift, z))

    def dot(x, z, rx, rz, mat, lift=.0, depth=.016):
        n = Vector((x / a ** 2, -math.sqrt(max(0, 1 - (x / a) ** 2 - (z / b) ** 2)) / d, z / b ** 2)).normalized()
        q = m.to_quaternion() @ Vector((0, -1, 0)).rotation_difference(n)
        ball(on(x, z, lift), (rx * s, depth * s, rz * s), mat, q)

    for k in (-1, 1):
        dot(k * .205, -.085, .05, .036, "cheek", -.004, .010)
        x = k * .125
        if face in ("open", "cheer"):
            dot(x, .008, .041, .060, "ink", -.002)
            dot(x + .013, .032, .013, .016, "white", .012, .006)
        else:
            arc = []
            for i in range(13):
                u = i / 12 * 2 - 1
                up = .042 * (1 - u * u) if face == "happy" else -.030 * (1 - u * u)
                arc.append(on(x + u * .05, (-.012 if face == "happy" else .012) + up, .003))
            tube(arc, .0125 * s, "ink")
    if face == "sleepy":
        dot(0, -.092, .024, .030, "mouth", -.002, .012)
    elif face in ("happy", "cheer"):
        verts = []
        me = bpy.data.meshes.new("smile")
        rows, cols = 8, 16
        for r in range(rows + 1):
            for c in range(cols + 1):
                u = c / cols * 2 - 1
                top = -.062 - .010 * (1 - u * u)
                bottom = -.062 - .088 * math.sqrt(max(0, 1 - u * u))
                verts.append(on(u * .064, top + (bottom - top) * r / rows, .0035))
        faces = [(r * (cols + 1) + c, (r + 1) * (cols + 1) + c, (r + 1) * (cols + 1) + c + 1, r * (cols + 1) + c + 1) for r in range(rows) for c in range(cols)]
        me.from_pydata([tuple(v) for v in verts], [], faces)
        for p in me.polygons:
            p.use_smooth = True
        add(me, "mouth")
        dot(0, -.128, .030, .015, "tongue", .004, .005)
    else:
        tube([on(u * .045, -.068 - .026 * (1 - u * u), .003) for u in [i / 10 * 2 - 1 for i in range(11)]], .0105 * s, "ink")


def props(f, clip, hl, hr, kl, kr, hipl, hipr):
    side = clip.get("side")
    for p in clip.get("props") or []:
        if p == "mat":
            rounded_box((0, 0, .03), (2.02, .74, .06), .028, "lilac")
        elif p == "box":
            rounded_box((.27, 0, .09), (.56, .5, .18), .05, "lilac")
        elif p == "bench":
            rounded_box((-.42, 0, .30), (.62, .46, .13), .055, "lilac")
            for x in (-.66, -.18):
                rounded_box((x, 0, .13), (.07, .34, .26), .03, "forest")
        elif p == "table":
            rounded_box((-.48, 0, .31), (.60, .52, .08), .035, "sun")
            for x in (-.70, -.26):
                rounded_box((x, 0, .14), (.07, .4, .28), .03, "coral")
        elif p == "wall":
            rounded_box((-.55, .1, .85), (.16, 1.0, 1.7), .05, "sky")
        elif p == "chair":
            rounded_box((-.62, 0, .50), (.36, .36, .08), .035, "sun")
            for x in (-.74, -.50):
                for y in (-.13, .13):
                    rounded_box((x, y, .24), (.05, .05, .48), .022, "coral")
        elif p == "dumbbells":
            for h in (hl, hr):
                dumbbell(h, "y" if side else "x")
        elif p == "dumbbellRight":
            dumbbell(hr, "x")
        elif p == "dumbbellChest":
            dumbbell((hl + hr) / 2, "z")
        elif p == "dumbbellHips":
            dumbbell(P(f["hip"]) + Vector((.05, -.02, .17)), "y")
        elif p == "bandHands":
            for dz in (-.03, .03):
                tube([hl + Vector((0, -.03, dz)), hr + Vector((0, -.03, dz))], .016, "coral")
        elif p == "bandTop":
            top = Vector((0, .22, 1.98))
            tube([hl, top, hr], .018, "coral")
            rounded_box(top, (.34, .1, .09), .04, "forest")
        elif p == "bandSide":
            rounded_box((-.92, .02, .5), (.1, .1, 1.0), .045, "forest")
            tube([Vector((-.9, 0, hl.z)), (hl + hr) / 2], .018, "coral")
        elif p in ("bandKnees", "bandAnkles"):
            if p == "bandKnees":
                a, b, r = kl.lerp(hipl, .3), kr.lerp(hipr, .3), .120
            else:
                a, b, r = P(f["footL"], -.0) + Vector((0, 0, .15)), P(f["footR"], -.0) + Vector((0, 0, .15)), .112
            # A loop around both legs: a stadium in the plane across them.
            if side:
                d = (hipr - kr).normalized()
                a, b = (a + b) / 2 + Vector((0, .07, 0)), (a + b) / 2 - Vector((0, .07, 0))
                u, v = Vector((0, 1, 0)), d.cross(Vector((0, 1, 0))).normalized()
            else:
                u = (a - b).normalized()
                v = Vector((0, 1, 0))
            loop = [a + (u * math.cos(t) + v * math.sin(t)) * r for t in [(-.5 + i / 10) * math.pi for i in range(11)]]
            loop += [b + (u * math.cos(t) + v * math.sin(t)) * r for t in [(.5 + i / 10) * math.pi for i in range(11)]]
            tube(loop, .022, "coral", cyclic=True)
        elif p == "bottle":
            tilt = max(0.0, min(1.0, (124 - f["handR"][1]) / 32)) * -70
            m = Matrix.Translation(hr + Vector((0, -.03, 0))) @ Matrix.Rotation(math.radians(tilt), 4, "Y")
            for o in (rounded_box((0, 0, 0), (.125, .125, .25), .05, "sky"), rounded_box((0, 0, 0), (.08, .08, .07), .025, "coral")):
                z = .155 if o.matrix_world.to_translation().z == 0 and abs(o.dimensions.z - .07) < .01 else .02
                o.matrix_world = m @ Matrix.Translation((0, 0, z))


def build(clip, f, i, n):
    side, mirrored = clip.get("side"), clip.get("mirrored")
    near, far = (-.085, .085) if side else (0, 0)
    squeeze = side and clip.get("props") and "dumbbellChest" in clip["props"]
    sh_y = (.10, -.10) if side else (-.02, -.02)
    hand_y = (.12, -.14) if side else (-.19, -.19)
    if squeeze:
        hand_y = (-.02, -.06)
    hips_hand = not side and f["handL"][1] > 127 and not clip.get("props")
    hl, hr = P(f["handL"], hand_y[0]), P(f["handR"], hand_y[1])
    # Hands resting on her hips sit beside the body; the rest reach forward.
    for key, h in (("handL", hl), ("handR", hr)):
        if not side and abs(f[key][0] - f["hip"][0]) > 13 and f[key][1] > 122:
            h.y = -.10
    # A raised arm passes in front of the face instead of through it.
    raised = []
    for key, h in (("handL", hl), ("handR", hr)):
        up = 0 if side else max(0, min(1, (f["neck"][1] - f[key][1]) / 30))
        h.y -= .16 * up
        raised.append(.13 * up)
    sl, sr = P(f["shoulderL"], sh_y[0]), P(f["shoulderR"], sh_y[1])
    el, er = P(f["elbowL"], (sh_y[0] + hl.y) / 2 - raised[0]), P(f["elbowR"], (sh_y[1] + hr.y) / 2 - raised[1])
    hipl, hipr = P(f["hipL"], far), P(f["hipR"], near)
    fl, fr = P(f["footL"], far * 1.1), P(f["footR"], near * 1.1)
    fwd = 0 if side else -.06
    kl, kr = P(f["kneeL"], far + fwd - f["kneeOut"]), P(f["kneeR"], near + fwd - f["kneeOut"])
    if f["sit"]:
        # Legs straight out at the viewer, soles showing, like a teddy on a shelf.
        fl.y = fr.y = -.46
        kl, kr = hipl.lerp(fl, .5) + Vector((0, 0, .03)), hipr.lerp(fr, .5) + Vector((0, 0, .03))
        hl.y = hr.y = -.27
    hip, neck = P(f["hip"]), P(f["neck"])

    skin = []
    steps = 14
    for k in range(steps + 1):
        t = k / steps
        r = .200 * (1 - t) + .140 * t
        skin.append((hip.lerp(neck, t), r))
    for a, m, b in ((hipl, kl, fl), (hipr, kr, fr)):
        pts = bend(a, m, b + (m - b).normalized() * .05)
        skin += [(p, .100 - .012 * (q / len(pts))) for q, p in enumerate(pts)]
    if clip.get("portrait"):
        head(f, clip, clip["face"], lambda p: 1)
        return
    fused(skin, "mint")
    for a, m, b in ((sl, el, hl), (sr, er, hr)):
        pts = bend(a, m, b)
        arm = [(p, .076 + .006 * (q / len(pts))) for q, p in enumerate(pts)]
        arm.append((b, .098 * (1 + (f["handScale"] - 1) * .4)))
        fused(arm, "mint", .0125, 8)

    for foot, deg, k in ((fl, f["toeL"], -1), (fr, f["toeR"], 1)):
        if side:
            shoe(foot, math.pi if mirrored else 0, deg, True)
        else:
            if f["sit"]:
                shoe(foot, math.radians(-90), 0, False, Matrix.Rotation(math.radians(12 * k), 4, "Y") @ Matrix.Rotation(math.radians(-72), 4, "X"))
            else:
                shoe(foot, math.radians(-90 + 34 * k), deg, True)

    # A collar of two leaves where the stem meets the flower.
    up = (neck - hip).normalized()
    if not clip.get("portrait"):
        for k in (-1, 1):
            o = add(LEAF.copy(), "leaf")
            base = hip.lerp(neck, .80) + (Vector((0, -.168, 0)) if not side else Vector((0, -.168, 0)))
            frame = Matrix((( up.z, 0, up.x), (0, 1, 0), (-up.x, 0, up.z))).to_4x4()
            o.matrix_world = Matrix.Translation(base) @ frame @ Matrix.Scale(k, 4, (1, 0, 0)) @ Matrix.Rotation(math.radians(24), 4, "Y") @ Matrix.Rotation(math.radians(14), 4, "Z") @ Matrix.Scale(.82, 4)

    if clip.get("bloom"):
        def grow(p):
            t = (i / (n - 1)) * 1.45 - p * .10
            t = max(0, min(1, t))
            # Folded petals already peek out, so she is a bud and never bald.
            return .7 + .3 * (1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2)
    else:
        grow = lambda p: 1
    face = clip["faces"][i] if clip.get("faces") else clip["face"]
    head(f, clip, face, grow)
    if not clip.get("portrait"):
        props(f, clip, hl, hr, kl, kr, hipl, hipr)


def clear():
    for o in temp:
        data = o.data
        bpy.data.objects.remove(o)
        if data.users == 0:
            (bpy.data.curves if isinstance(data, bpy.types.Curve) else bpy.data.meshes).remove(data)
    temp.clear()


for name in ONLY:
    clip = CLIPS[name]
    os.makedirs(f"{OUT}/{name}", exist_ok=True)
    frames = clip["frames"]
    for i, f in enumerate(frames):
        if i % EVERY and i != len(frames) - 1:
            continue
        path = f"{OUT}/{name}/{i:03d}.png"
        if os.path.exists(path):  # an interrupted render picks up where it stopped
            continue
        if clip.get("portrait"):
            c = P(f["head"])
            aim(c.x, c.z + .02, 1.78, 3)
            floor.hide_render = True
        else:
            aim(0, .93, 2.3)
            mat = "mat" in (clip.get("props") or [])
            floor.hide_render = mat
            floor.location = (P(f["hip"]).x, 0, .002)
            lift = max(0, P(f["hip"]).z - .56)
            floor.scale = (.62 - lift * .5, .36 - lift * .3, 1)
        build(clip, f, i, len(frames))
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        clear()
    print("DONE", name, flush=True)
