"""Toyota Land Cruiser 300 (J300) - original procedural model.
Run:  python landcruiser.py   (needs Blender as a Python module, `import bpy`)
Writes toyota-land-cruiser-300.glb next to this file.  glTF: metres, Y up, front towards +Z, wheels on y=0.
Then run `npm run models -- <folder with the .glb> toyota-land-cruiser-300` to compress it for the site."""

import bpy, sys, os, time, types
import numpy as np
from mathutils.geometry import delaunay_2d_cdt

# ====================================================================================================
# 1. master surface

"""Master surface (implicit) for the Land Cruiser 300 body + casting helpers.
Design units: millimetres. x forward (0 = mid wheelbase), y left, z up (0 = ground)."""
import numpy as np

XF, XR = 1425.0, -1425.0          # axle positions
X_FRONT, X_REAR = 2350.0, -2635.0 # bumper extremes
TYRE_R = 401.0
ZB = 440.0                         # underside of the body shell
TRACK = 1636.0

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)

def smax(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.maximum(a, b) + h * h * k * 0.25

def smin(a, b, k):
    return -smax(-a, -b, k)

def pos(x):
    return np.clip(x, 0.0, None)

# ---------------------------------------------------------------- design curves
def p22(t):
    """stand-in for t**2.2 (equal at t = 0.5 and 1) whose curvature is smooth across the centre line t = 0"""
    t2 = t * t
    return 0.827 * t2 + 0.173 * t2 * t2

def Wp(x):
    """plan half-width of the lower body at its widest line"""
    return 950 - 34 * pos((x - 1150) / 1000) ** 2 - 26 * pos((-1350 - x) / 1100) ** 2

def z_shoulder(x):
    return 1196 - 0.004 * x

Z_BELT0 = 1298.0
def z_deck(x):
    """bonnet top (x>900) / belt ledge (x<900) height on the centre line"""
    u = pos((x - 900) / 1400)
    kink = 88 * sstep(-1330, -2150, x)
    return Z_BELT0 - 14 * u - 34 * u * u + kink

ARCH_A, ARCH_B, ARCH_ZC = 438.0, 472.0, 380.0
def arch_q(x, z, xa, n=3.0):
    dx = np.abs(x - xa) / ARCH_A
    dz = pos(z - ARCH_ZC) / ARCH_B
    return (dx ** n + dz ** n) ** (1.0 / n)

def z_roof(x):
    f = pos((x + 200) / 820)
    r = pos((-200 - x) / 2150)
    return 1895 - 54 * f ** 2 - 34 * r ** 2

TAN_GL = np.tan(np.radians(11.5))
def Yb(x):
    """half-width of the glasshouse at belt height"""
    return Wp(x) - 46 - 16 * np.clip(x / 900, 0, 1.3) ** 2

def glass_y(x, z):
    return Yb(x) - (z - Z_BELT0) * TAN_GL

WS_COT = 0.60            # windscreen: dx per dz
def xw(y, z):
    return 1000 - (z - Z_BELT0) * WS_COT - 120 * (y / 800) ** 2
def z_ws_side(x):
    """height of the windscreen / side-glass intersection line at station x (side view of the A-pillar)"""
    return Z_BELT0 + (880 - x) / WS_COT
RG_TAN = 0.445           # rear glass: dx per dz
def xrg(y, z):
    return -2574 + (z - 1386) * RG_TAN + 40 * (y / 800) ** 2

# ---------------------------------------------------------------- the solid
def F_lower(x, y, z):
    wp = Wp(x)
    bow = np.where(z < 950, 10 * ((950 - z) / 480) ** 2, 6 * ((z - 950) / 250) ** 2)
    flare = 0.0
    for xa in (XF, XR):
        q = arch_q(x, z, xa, n=4.5)
        flare = flare + 36 * (1 - sstep(1.12, 1.30, q))
    ym = wp - bow + flare
    ysh = wp - 2 - (z - z_shoulder(x)) * 0.36
    gS = y - smin(ym, ysh, 10)
    # top deck / bonnet
    bz = sstep(820, 1000, x)                         # 1 on the bonnet, 0 behind the cowl
    u = np.clip((x - 900) / 1400, 0, 1)
    yv = 560 - 140 * u                                # edge of the centre indentation
    valley = -20 * (1 - sstep(yv - 55, yv + 55, y)) * bz
    crown = -16 * (y / 850) ** 2 * bz
    fall = -62 * pos((y - 690) / 250) ** 2 * bz
    zt = z_deck(x) + valley + crown + fall
    gT = z - zt
    # front face
    xf = 2300 - 0.045 * (z - 700) + 40 * (1 - sstep(815, 900, z)) - 62 * p22(y / 800)
    gF = x - xf
    # rear face
    xr = -2598 + 0.03 * (z - 800) - 36 * (1 - sstep(770, 850, z)) + 46 * p22(y / 800)
    gR = xr - x
    # underside with approach / departure sweep
    zb = ZB + 0.45 * 50 * np.log1p(np.exp((x - 2215) / 50)) + 0.42 * 50 * np.log1p(np.exp((-2420 - x) / 50))
    gB = zb - z
    f = smax(gS, gF, 260)
    f = smax(f, gR, 210)
    f = smax(f, gT, 8 + 34 * bz)
    f = smax(f, gB, 36)
    return f

def F_green(x, y, z):
    gSG = (y - glass_y(x, z)) * 0.980
    zr = z_roof(x) - 34 * p22(y / 780)
    gRf = z - zr
    gW = (x - xw(y, z)) * 0.857
    xlow = -2598 + 0.03 * (z - 800) + 46 * p22(y / 800) + 3      # never behind the lower body's rear face
    gG = (np.maximum(xrg(y, z), xlow) - x) * 0.914
    f = smax(gSG, gW, 80)
    f = smax(f, gG, 110)
    kr = 120 - 50 * sstep(450, 700, x) - 55 * sstep(-2150, -2330, x)
    f = smax(f, gRf, kr)
    f = np.maximum(f, z_deck(x) - 150 - z)
    return f

def F(P):
    x, y, z = P[..., 0], np.abs(P[..., 1]), P[..., 2]
    return smin(F_lower(x, y, z), F_green(x, y, z), 8)

def F_low(P):
    return F_lower(P[..., 0], np.abs(P[..., 1]), P[..., 2])
def F_grn(P):
    return F_green(P[..., 0], np.abs(P[..., 1]), P[..., 2])

def grad(P, h=0.5, f=F):
    g = np.empty(P.shape)
    for i in range(3):
        d = np.zeros(3); d[i] = h
        g[..., i] = f(P + d) - f(P - d)
    n = np.linalg.norm(g, axis=-1, keepdims=True)
    return g / np.maximum(n, 1e-12)

def project(O, D, lo, hi, off=0.0, f=F, it=28, strict=True, what=''):
    """Find the point O + t*D (lo<=t<=hi) on the level set f = off.  f(O+lo*D) must be inside (<off)."""
    O = np.asarray(O, float)
    D = np.broadcast_to(np.asarray(D, float), O.shape)
    lo = np.broadcast_to(np.asarray(lo, float), O.shape[:-1]).copy()
    hi = np.broadcast_to(np.asarray(hi, float), O.shape[:-1]).copy()
    flo = f(O + lo[..., None] * D) - off; fhi = f(O + hi[..., None] * D) - off
    bad = (flo > 0) | (fhi < 0)
    if strict and bad.any():
        i = np.argmax(bad)
        raise ValueError("project %s: %d of %d rays not bracketed (start outside: %d, end inside: %d); first O=%s D=%s" % (
            what, bad.sum(), bad.size, (flo > 0).sum(), (fhi < 0).sum(), O.reshape(-1, 3)[i], D.reshape(-1, 3)[i]))
    for _ in range(it):
        mid = 0.5 * (lo + hi)
        ins = (f(O + mid[..., None] * D) - off) < 0
        lo = np.where(ins, mid, lo); hi = np.where(ins, hi, mid)
    return O + (0.5 * (lo + hi))[..., None] * D

def _arr(*a):
    a = np.broadcast_arrays(*[np.asarray(v, float) for v in a])
    return a

def side_pt(x, z, off=0.0):
    x, z = _arr(x, z)
    return project(np.stack([x, np.zeros(x.shape), z], -1), (0, 1, 0), 0, 1500, off, what='side')

def top_pt(x, y, off=0.0, z0=900.0):
    x, y = _arr(x, y)
    return project(np.stack([x, y, np.full(x.shape, z0)], -1), (0, 0, 1), 0, 1300, off, what='top')

def front_pt(y, z, off=0.0):
    y, z = _arr(y, z)
    return project(np.stack([np.full(y.shape, 600.0), y, z], -1), (1, 0, 0), 0, 2200, off, what='front')

def rear_pt(y, z, off=0.0):
    y, z = _arr(y, z)
    return project(np.stack([np.full(y.shape, -1400.0), y, z], -1), (-1, 0, 0), 0, 1600, off, what='rear')


C = types.SimpleNamespace(**{k: v for k, v in globals().items() if not k.startswith('__')})

# ====================================================================================================
# 2. Blender output

"""Blender side: materials, mesh objects with custom normals, GLB export."""
import bpy, numpy as np

XC = (C.X_FRONT + C.X_REAR) / 2      # centre the bounding box in length

MATS = {  # name: (rgb, metallic, roughness, alpha, emissive)
    'paint':     ((0.62, 0.64, 0.67), 0.4, 0.3, 1.0, None),
    'rim':       ((0.72, 0.73, 0.75), 0.95, 0.22, 1.0, None),
    'caliper':   ((0.55, 0.03, 0.03), 0.3, 0.4, 1.0, None),
    'glass':     ((0.012, 0.016, 0.02), 0.0, 0.03, 0.86, None),
    'lens':      ((0.9, 0.93, 0.95), 0.0, 0.03, 0.22, None),
    'headlight': ((0.95, 0.96, 1.0), 0.2, 0.15, 1.0, (0.9, 0.93, 1.0)),
    'taillight': ((0.55, 0.01, 0.02), 0.1, 0.2, 1.0, (0.5, 0.0, 0.0)),
    'indicator': ((0.9, 0.42, 0.02), 0.1, 0.25, 1.0, (0.35, 0.12, 0.0)),
    'tire':      ((0.018, 0.018, 0.02), 0.0, 0.82, 1.0, None),
    'chrome':    ((0.86, 0.87, 0.88), 1.0, 0.07, 1.0, None),
    'metal':     ((0.55, 0.56, 0.58), 0.9, 0.38, 1.0, None),
    'darkmetal': ((0.2, 0.2, 0.21), 0.85, 0.42, 1.0, None),
    'black':     ((0.022, 0.022, 0.024), 0.0, 0.62, 1.0, None),
    'gloss':     ((0.01, 0.01, 0.012), 0.2, 0.08, 1.0, None),
    'interior':  ((0.028, 0.027, 0.026), 0.0, 0.85, 1.0, None),
    'leather':   ((0.07, 0.052, 0.04), 0.0, 0.6, 1.0, None),
}
_m = {}
def mat(name):
    if name in _m: return _m[name]
    col, met, rough, alpha, emi = MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = met; b.inputs['Roughness'].default_value = rough
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    if emi:
        b.inputs['Emission Color'].default_value = (*emi, 1); b.inputs['Emission Strength'].default_value = 1.0
    m.use_backface_culling = alpha < 1          # opaque materials are double-sided: panel backs are visible through wells and glass
    _m[name] = m
    return m

def to_bl(P):
    return np.stack([P[..., 1], -(P[..., 0] - XC), P[..., 2]], -1) * 0.001
def to_bl_n(N):
    return np.stack([N[..., 1], -N[..., 0], N[..., 2]], -1)

def emit(name, geo, parent=None):
    """Geo (mm, design axes, analytic normals) -> Blender mesh object"""
    V, N, T, M = geo.arrays()
    names = sorted(set(M)); mi = {n: i for i, n in enumerate(names)}
    me = bpy.data.meshes.new(name)
    me.from_pydata(to_bl(V).tolist(), [], T.tolist())
    for n in names: me.materials.append(mat(n))
    me.polygons.foreach_set('material_index', [mi[m] for m in M])
    me.polygons.foreach_set('use_smooth', [True] * len(T))
    me.update()
    me.normals_split_custom_set_from_vertices(to_bl_n(N).tolist())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return o

def emit_auto(name, V, faces, matname, angle=35.0, mats=None, local=False, recalc=False):
    """mesh with Blender's own normals (smooth by angle) for small mechanical parts.  V in mm design axes."""
    me = bpy.data.meshes.new(name)
    V = np.asarray(V, float)
    me.from_pydata((to_bl_n(V) * 0.001 if local else to_bl(V)).tolist(), [], [tuple(int(i) for i in f) for f in faces])
    if recalc:
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if mats is None:
        me.materials.append(mat(matname))
    else:
        names = sorted(set(mats)); mi = {n: i for i, n in enumerate(names)}
        for n in names: me.materials.append(mat(n))
        me.polygons.foreach_set('material_index', [mi[m] for m in mats])
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update()
    me.set_sharp_from_angle(angle=np.radians(angle))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return o

def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_texcoords=False,
                              export_yup=True, export_normals=True, export_materials='EXPORT')

def instance(name, src, loc_mm, rot_z=0.0):
    o = bpy.data.objects.new(name, src.data); bpy.context.scene.collection.objects.link(o)
    o.location = to_bl(np.asarray(loc_mm, float)); o.rotation_euler = (0, 0, rot_z)
    return o

class Soup:
    """polygon soup for mechanical parts (design axes, mm)"""
    def __init__(self): self.V = []; self.F = []; self.M = []; self.n = 0
    def add(self, V, F, m):
        V = np.asarray(V, float).reshape(-1, 3)
        self.V.append(V); self.F += [tuple(int(i) + self.n for i in f) for f in F]; self.M += [m] * len(F); self.n += len(V)
    def emit(self, name, angle=35.0, local=False, recalc=False):
        return emit_auto(name, np.concatenate(self.V), self.F, None, angle, self.M, local, recalc)

def revolve(profile, nseg, axis_y=True, closed=False):
    """profile (k,2) of (r, y) revolved about the wheel axis (design y).  Increasing y -> faces point outward."""
    pr = np.asarray(profile, float); k = len(pr)
    a = np.linspace(0, 2 * np.pi, nseg, endpoint=False)
    V = np.stack([pr[:, None, 0] * np.cos(a)[None], np.broadcast_to(pr[:, None, 1], (k, nseg)), pr[:, None, 0] * np.sin(a)[None]], -1).reshape(-1, 3)
    F = []
    rng = range(k) if closed else range(k - 1)
    for i in rng:
        i2 = (i + 1) % k
        for j in range(nseg):
            j2 = (j + 1) % nseg
            F.append((i * nseg + j, i2 * nseg + j, i2 * nseg + j2, i * nseg + j2))
    return V, F

def loft(rings, caps=True, closed_ring=True):
    """rings: list of (k,3) sections"""
    R = np.asarray(rings, float); n, k = R.shape[:2]
    V = R.reshape(-1, 3); F = []
    for i in range(n - 1):
        for j in range(k if closed_ring else k - 1):
            j2 = (j + 1) % k
            F.append((i * k + j, i * k + j2, (i + 1) * k + j2, (i + 1) * k + j))
    if caps:
        F.append(tuple(range(k - 1, -1, -1))); F.append(tuple((n - 1) * k + j for j in range(k)))
    return V, F


O = types.SimpleNamespace(**{k: v for k, v in globals().items() if not k.startswith('__')})

# ====================================================================================================
# 3. casters and panel builder

"""Casters (2D parameter -> ray), CDT panel builder with real panel gaps and flanges, sweeps."""
import numpy as np
from mathutils.geometry import delaunay_2d_cdt

PI2 = np.pi / 2

# =============================================================== casters
class Caster:
    def cast(self, uv, off=0.0, f=C.F, strict=True):
        uv = np.atleast_2d(np.asarray(uv, float))
        O, D, lo, hi = self.rays(uv)
        return C.project(O, D, lo, hi, off, f=f, what=type(self).__name__, strict=strict)

class Tube(Caster):
    """(x, t): horizontal +y rays up to the pivot height, a fan about the pivot, then vertical rays inboard of it."""
    rho = 160.0
    def piv(self, x):
        zp = np.minimum(C.z_roof(x) - 112, np.maximum(1110.0, C.z_ws_side(x) - 183))
        yc = C.glass_y(x, zp) - 170
        yp = yc + (800 - yc) * C.sstep(880, 1000, x)
        return yp, zp
    def rays(self, uv):
        x, t = uv[:, 0], uv[:, 1]
        yp, zp = self.piv(x)
        tf = zp + self.rho * PI2
        phi = np.clip((t - zp) / self.rho, 0, PI2)
        side = t <= zp; top = t >= tf
        O = np.stack([x, np.where(side, 0.0, np.where(top, yp - (t - tf), yp)), np.where(side, t, zp)], -1)
        D = np.stack([np.zeros_like(x), np.cos(phi), np.sin(phi)], -1)
        return O, D, 0.0, 1500.0
    def inv(self, P):
        P = np.atleast_2d(P); x, y, z = P[:, 0], P[:, 1], P[:, 2]
        yp, zp = self.piv(x)
        phi = np.arctan2(z - zp, y - yp)
        t = np.where((z <= zp), z, np.where(y <= yp, zp + self.rho * PI2 + (yp - y), zp + self.rho * phi))
        return np.stack([x, t], -1)
    def t_top(self, x, y):
        yp, zp = self.piv(np.asarray(x, float))
        return zp + self.rho * PI2 + (yp - y)

class WrapF(Caster):
    """(w, z): w = lateral distance from the centre line, continuing round the front corner and back along the side."""
    xp, yp, rho = 2000.0, 800.0, 180.0
    def rays(self, uv):
        w, z = uv[:, 0], uv[:, 1]
        wf = self.yp + self.rho * PI2
        phi = np.clip((w - self.yp) / self.rho, 0, PI2)
        front = w <= self.yp; side = w >= wf
        O = np.stack([np.where(front, 600.0, np.where(side, self.xp - (w - wf), self.xp)),
                      np.where(front, w, np.where(side, 0.0, self.yp)), z], -1)
        D = np.stack([np.cos(phi), np.sin(phi), np.zeros_like(w)], -1)
        return O, D, 0.0, 2200.0
    def inv(self, P):
        P = np.atleast_2d(P); x, y, z = P[:, 0], P[:, 1], P[:, 2]
        phi = np.arctan2(y - self.yp, x - self.xp)
        w = np.where(y <= self.yp, y, np.where(x <= self.xp, self.yp + self.rho * PI2 + (self.xp - x), self.yp + self.rho * phi))
        return np.stack([w, z], -1)
    def w_side(self, x):
        return self.yp + self.rho * PI2 + (self.xp - np.asarray(x, float))

class WrapR(Caster):
    """rear twin of WrapF; the pivot leans forward with the rear glass and inward with the tumblehome."""
    rho = 170.0
    def piv(self, z):
        return -2330 + C.RG_TAN * C.pos(z - 1386), 800 - C.TAN_GL * C.pos(z - C.Z_BELT0)
    def rays(self, uv):
        w, z = uv[:, 0], uv[:, 1]
        xp, yp = self.piv(z)
        wf = yp + self.rho * PI2
        phi = np.clip((w - yp) / self.rho, 0, PI2)
        rear = w <= yp; side = w >= wf
        O = np.stack([np.where(rear, -1400.0, np.where(side, xp + (w - wf), xp)),
                      np.where(rear, w, np.where(side, 0.0, yp)), z], -1)
        D = np.stack([-np.cos(phi), np.sin(phi), np.zeros_like(w)], -1)
        return O, D, 0.0, 1700.0
    def inv(self, P):
        P = np.atleast_2d(P); x, y, z = P[:, 0], P[:, 1], P[:, 2]
        xp, yp = self.piv(z)
        phi = np.arctan2(y - yp, -(x - xp))
        w = np.where(y <= yp, y, np.where(x >= xp, yp + self.rho * PI2 + (x - xp), yp + self.rho * phi))
        return np.stack([w, z], -1)
    def w_side(self, x, z):
        xp, yp = self.piv(np.asarray(z, float))
        return yp + self.rho * PI2 + (np.asarray(x, float) - xp)

class Bonnet(Caster):
    """(a, y): vertical rays on top, a fan about the leading edge, then +x rays down the front face."""
    xp, zp, rho = 2190.0, 1100.0, 110.0
    def rays(self, uv):
        a, y = uv[:, 0], uv[:, 1]
        af = self.xp + self.rho * PI2
        phi = np.clip((a - self.xp) / self.rho, 0, PI2)
        top = a <= self.xp; front = a >= af
        O = np.stack([np.where(top, a, np.where(front, 1500.0, self.xp)), y,
                      np.where(top, 950.0, np.where(front, self.zp - (a - af), self.zp))], -1)
        D = np.stack([np.sin(phi), np.zeros_like(a), np.cos(phi)], -1)
        return O, D, 0.0, 1300.0
    def inv(self, P):
        P = np.atleast_2d(P); x, y, z = P[:, 0], P[:, 1], P[:, 2]
        phi = np.arctan2(x - self.xp, z - self.zp)
        a = np.where(x <= self.xp, x, np.where(z <= self.zp, self.xp + self.rho * PI2 + (self.zp - z), self.xp + self.rho * phi))
        return np.stack([a, y], -1)

class Sphere(Caster):
    """gnomonic fan from one interior point: for small three-way corners."""
    def __init__(self, c, fwd, R=150.0):
        self.c = np.asarray(c, float); f = np.asarray(fwd, float); self.f = f / np.linalg.norm(f)
        e1 = np.cross([0, 0, 1.0], self.f); self.e1 = e1 / np.linalg.norm(e1); self.e2 = np.cross(self.f, self.e1); self.R = R
    def rays(self, uv):
        D = self.f[None] * self.R + uv[:, :1] * self.e1[None] + uv[:, 1:] * self.e2[None]
        D /= np.linalg.norm(D, axis=1, keepdims=True)
        return np.broadcast_to(self.c, D.shape), D, 0.0, 900.0
    def inv(self, P):
        d = np.atleast_2d(P) - self.c
        k = self.R / (d @ self.f)
        return np.stack([(d @ self.e1) * k, (d @ self.e2) * k], -1)

class View(Caster):
    """parallel rays: uv are coordinates along e1, e2 in a plane through `base`."""
    def __init__(self, base, e1, e2, d, hi=1500.0):
        self.b, self.e1, self.e2, self.d, self.hi = [np.asarray(v, float) for v in (base, e1, e2, d)] + [hi]
    def rays(self, uv):
        O = self.b[None] + uv[:, :1] * self.e1[None] + uv[:, 1:] * self.e2[None]
        return O, np.broadcast_to(self.d, O.shape), 0.0, self.hi
    def inv(self, P):
        d = np.atleast_2d(P) - self.b
        return np.stack([d @ self.e1, d @ self.e2], -1)

# =============================================================== 2D helpers
def resample(poly, h):
    """insert points so that no segment of the open polyline is longer than h"""
    poly = np.asarray(poly, float); out = [poly[:1]]
    for a, b in zip(poly[:-1], poly[1:]):
        n = max(1, int(np.ceil(np.linalg.norm(b - a) / h)))
        out.append(a + (b - a) * (np.arange(1, n + 1) / n)[:, None])
    return np.concatenate(out)

def pip(poly, pts):
    """points in closed polygon (even-odd)"""
    x, y = pts[:, 0], pts[:, 1]; ins = np.zeros(len(pts), bool)
    px, py = poly[:, 0], poly[:, 1]; qx, qy = np.roll(px, -1), np.roll(py, -1)
    for i in range(len(poly)):
        c = ((py[i] > y) != (qy[i] > y))
        with np.errstate(divide='ignore', invalid='ignore'):
            xi = px[i] + (y - py[i]) * (qx[i] - px[i]) / (qy[i] - py[i])
        ins ^= c & (x < xi)
    return ins

def min_dist(pts, cloud):
    d = np.full(len(pts), 1e9)
    for i in range(0, len(cloud), 512):
        c = cloud[i:i + 512]
        d = np.minimum(d, np.sqrt(((pts[:, None, :] - c[None]) ** 2).sum(-1)).min(1))
    return d

def rpoly(pts, rad, closed=True, da=12.0):
    """polygon / polyline with rounded corners.  pts (k,2), rad scalar or per-corner."""
    pts = np.asarray(pts, float); k = len(pts)
    rad = np.broadcast_to(np.asarray(rad, float), (k,))
    out = []
    for i in range(k):
        p = pts[i]
        if (not closed and i in (0, k - 1)) or rad[i] <= 0:
            out.append(p[None]); continue
        a, b = pts[i - 1], pts[(i + 1) % k]
        u = (a - p) / np.linalg.norm(a - p); v = (b - p) / np.linalg.norm(b - p)
        cosang = np.clip(u @ v, -1, 1); ang = np.arccos(cosang)
        if ang > np.pi - 1e-3:
            out.append(p[None]); continue
        tl = min(rad[i] / np.tan(ang / 2), 0.49 * np.linalg.norm(a - p), 0.49 * np.linalg.norm(b - p))
        r = tl * np.tan(ang / 2)
        bis = (u + v) / np.linalg.norm(u + v); c = p + bis * (r / np.sin(ang / 2))
        p0, p1 = p + u * tl, p + v * tl
        a0 = np.arctan2(*(p0 - c)[::-1]); a1 = np.arctan2(*(p1 - c)[::-1])
        d = (a1 - a0 + np.pi) % (2 * np.pi) - np.pi
        n = max(2, int(np.ceil(abs(np.degrees(d)) / da)))
        aa = a0 + d * np.arange(n + 1) / n
        out.append(c[None] + r * np.stack([np.cos(aa), np.sin(aa)], -1))
    return np.concatenate(out)

def offset2d(poly, d):
    """move a closed polygon (k,2, no repeated end point) inward by d (outward if d<0)"""
    p = np.asarray(poly, float)
    a = p - np.roll(p, 1, 0); b = np.roll(p, -1, 0) - p
    a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-12; b /= np.linalg.norm(b, axis=1, keepdims=True) + 1e-12
    area = 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
    sgn = 1.0 if area > 0 else -1.0
    na = np.stack([-a[:, 1], a[:, 0]], -1) * sgn; nb = np.stack([-b[:, 1], b[:, 0]], -1) * sgn   # inward normals
    m = na + nb; m /= (1 + (na * nb).sum(1))[:, None].clip(0.3)
    return p + m * d

# =============================================================== panel builder
TAGS = {
    'gap':  dict(s=3.8, r=1.6, depth=14.0, fmat=None, floor=True),     # real shut line: 4.4 mm between flange walls
    'tight': dict(s=2.6, r=1.2, depth=10.0, fmat=None, floor=True),
    'none': dict(s=0.0, r=0.0, depth=0.0, fmat=None),      # seamless join to a neighbour sharing the vertices
    'sym':  dict(s=0.0, r=0.0, depth=0.0, fmat=None),
    'open': dict(s=0.0, r=0.0, depth=0.0, fmat=None),
    'lip':  dict(s=0.0, r=2.0, depth=18.0, fmat=None),     # returned edge without a gap (wheel arch lips etc.)
    'win':  dict(s=0.0, r=2.0, depth=30.0, fmat='black'),  # window reveal down to the inner shell
    'grow': dict(s=-7.0, r=0.0, depth=0.0, fmat=None),     # glass tucked under its frame
    'bar':  dict(s=0.0, r=2.5, depth=26.0, fmat=None),
    'wall': dict(s=0.0, r=1.5, depth=60.0, fmat=None),
}

class Geo:
    """triangle soup with analytic normals and per-triangle material names"""
    def __init__(self):
        self.V = []; self.N = []; self.T = []; self.M = []; self.n = 0
    def add(self, V, N, T, M):
        V = np.asarray(V, float); T = np.asarray(T, int)
        if len(T) == 0: return
        self.V.append(V); self.N.append(np.asarray(N, float)); self.T.append(T + self.n)
        self.M += list(M) if not isinstance(M, str) else [M] * len(T); self.n += len(V)
    def arrays(self):
        return np.concatenate(self.V), np.concatenate(self.N), np.concatenate(self.T), list(self.M)
    def mirrored(self, weld=True):
        """return a new Geo holding this one plus its mirror image in y (centre-line vertices welded)"""
        V, N, T, M = self.arrays()
        V2 = V * [1, -1, 1]; N2 = N * [1, -1, 1]; T2 = T[:, ::-1]
        g = Geo()
        if weld:
            on = np.abs(V[:, 1]) < 0.02
            idx = np.arange(len(V)) + len(V); idx[on] = np.nonzero(on)[0]
            Vc = V.copy(); Vc[on, 1] = 0; Nc = N.copy(); Nc[on, 1] = 0
            Nc[on] /= np.maximum(np.linalg.norm(Nc[on], axis=1, keepdims=True), 1e-9)
            g.add(np.concatenate([Vc, V2]), np.concatenate([Nc, N2]), np.concatenate([T, idx[T2]]), M + M)
        else:
            g.add(np.concatenate([V, V2]), np.concatenate([N, N2]), np.concatenate([T, T2 + len(V)]), M + M)
        return g

def loop_uv(caster, loop, h):
    """loop = [(P3 (k,3), tag), ...] closed.  returns uv (n,2), edge tags (n,) for edge i -> i+1 (cyclic)"""
    pts = []; tags = []
    for P, tag in loop:
        P = np.asarray(P, float)
        if tag != 'none':
            P = resample(P, h)          # densify in space first: parameter planes are only piecewise linear
        if tag == 'sym':
            P[:, 1] = 0.0
        uv = caster.inv(P)
        pts.append(uv[:-1]); tags += [tag] * (len(uv) - 1)
    uv = np.concatenate(pts)
    # drop zero-length edges
    keep = np.linalg.norm(np.roll(uv, -1, 0) - uv, axis=1) > 1e-4
    return uv[keep], [t for t, k in zip(tags, keep) if k]

def panel(caster, loops, feats=(), h=30.0, off=0.0, mat='paint', matfn=None, tags=None, flip=False,
          hb=None, f=C.F, extra_pts=None, flange=True):
    """Triangulate the region bounded by loops[0] (holes: loops[1:]) in the caster's parameter plane,
    cast it onto the body, pull the boundary back for the panel gap and add edge flanges."""
    T_ = dict(TAGS)
    if tags: T_.update(tags)
    hb = hb or h
    L = [loop_uv(caster, lp, hb) for lp in loops]
    pts = [l[0] for l in L]
    edges = []; etag = []; base = 0
    for uv, tg in L:
        n = len(uv)
        edges += [(base + i, base + (i + 1) % n) for i in range(n)]; etag += tg; base += n
    feat_uv = []
    for fp in feats:
        uv = resample(caster.inv(np.asarray(fp, float)), hb)
        # keep only the part of the feature that is inside the panel, away from its edge
        ok = pip(L[0][0], uv)
        for hl in L[1:]:
            ok &= ~pip(hl[0], uv)
        ok &= min_dist(uv, np.concatenate([resample(np.vstack([p, p[:1]]), hb / 3) for p in pts[:len(L)]])) > 0.4 * hb
        idx = np.nonzero(ok)[0]
        if len(idx) < 2: continue
        runs = np.split(idx, np.nonzero(np.diff(idx) > 1)[0] + 1)
        for r in runs:
            if len(r) < 2: continue
            feat_uv.append(uv[r]); pts.append(uv[r])
            edges += [(base + i, base + i + 1) for i in range(len(r) - 1)]; etag += ['feat'] * (len(r) - 1); base += len(r)
    allb = np.concatenate(pts)
    # interior grid
    lo = L[0][0].min(0); hi = L[0][0].max(0)
    gx = np.arange(lo[0] + h * 0.5, hi[0], h); gy = np.arange(lo[1] + h * 0.5, hi[1], h)
    G = np.stack(np.meshgrid(gx, gy, indexing='ij'), -1).reshape(-1, 2)
    if extra_pts is not None and len(extra_pts):
        G = np.concatenate([G, caster.inv(extra_pts)])
    if len(G):
        ok = pip(L[0][0], G)
        for hl in L[1:]:
            ok &= ~pip(hl[0], G)
        G = G[ok]
    if len(G):
        dense = np.concatenate([resample(np.vstack([p, p[:1]]), h / 3) for p in pts[:len(L)]] + [resample(p, h / 3) for p in feat_uv])
        G = G[min_dist(G, dense) > 0.55 * h]
    P2 = np.concatenate([allb, G]) if len(G) else allb
    vo, eo, fo, ov, oe, of_ = delaunay_2d_cdt([tuple(p) for p in P2], edges, [], 0, 1e-5)
    uv = np.array([tuple(v) for v in vo]); tris = np.array([t for t in fo if len(t) == 3], int)
    cen = uv[tris].mean(1)
    ok = pip(L[0][0], cen)
    for hl in L[1:]:
        ok &= ~pip(hl[0], cen)
    tris = tris[ok]
    used = np.unique(tris); remap = -np.ones(len(uv), int); remap[used] = np.arange(len(used))
    edge_tag = {}
    for (a, b), orig in zip(eo, oe):
        if orig and remap[a] >= 0 and remap[b] >= 0:
            edge_tag[(min(remap[a], remap[b]), max(remap[a], remap[b]))] = etag[orig[0]]
    uv = uv[used]; tris = remap[tris]
    P = caster.cast(uv, off, f, strict=flange)
    N = C.grad(P, f=f)
    # consistent outward winding
    tn = np.cross(P[tris[:, 1]] - P[tris[:, 0]], P[tris[:, 2]] - P[tris[:, 0]])
    bad = (tn * N[tris].sum(1)).sum(1) < 0
    tris[bad] = tris[bad][:, ::-1]
    if matfn is None:
        M = [mat] * len(tris)
    else:
        M = list(matfn(P[tris].mean(1)))
    g = Geo()
    if flange:
        P, N, tris, M = _edges(P, N, tris, M, edge_tag, T_)
    if flip:
        tris = tris[:, ::-1]; N = -N
    g.add(P, N, tris, M)
    return g

def _edges(P, N, tris, M, edge_tag, T_):
    """shrink the boundary for panel gaps and add rounded flanges"""
    cnt = {}
    for ti, t in enumerate(tris):
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            k = (min(a, b), max(a, b)); cnt.setdefault(k, []).append((a, b, ti))
    nxt = {}; tag_of = {}; tri_of = {}
    for k, lst in cnt.items():
        if len(lst) == 1:
            a, b, ti = lst[0]
            nxt[a] = b; tag_of[a] = edge_tag.get(k, 'gap'); tri_of[a] = ti
    prv = {b: a for a, b in nxt.items()}
    P = P.copy(); newP = []; newN = []; newT = []; newM = []
    disp = {}; Bi = {}; Ci = {}; Di = {}
    nbase = len(P)
    def evec(a, b, at):
        t = P0[b] - P0[a]; t /= np.linalg.norm(t) + 1e-12
        e = np.cross(t, N[at]); return e / (np.linalg.norm(e) + 1e-12)
    P0 = P.copy()
    for v in nxt:
        if v not in prv: continue
        a, b = prv[v], nxt[v]
        s1 = T_[tag_of[a]]; s2 = T_[tag_of[v]]
        e1 = evec(a, v, v); e2 = evec(v, b, v)
        c = float(e1 @ e2)
        def solve(r1, r2):
            det = 1 - c * c
            if det < 0.03:
                m = e1 + e2; m /= np.linalg.norm(m) + 1e-12
                return m * 0.5 * (r1 + r2)
            al = (r1 - c * r2) / det; be = (r2 - c * r1) / det
            d = al * e1 + be * e2
            L = np.linalg.norm(d); lim = 3.0 * max(abs(r1), abs(r2), 1e-9)
            return d * (lim / L) if L > lim else d
        d = -solve(s1['s'], s2['s'])
        on_sym = (tag_of[a] == 'sym') != (tag_of[v] == 'sym')      # corner on the centre line: keep everything in the plane y = 0
        if on_sym: d[1] = 0.0
        P[v] = P0[v] + d
        f1 = s1['depth'] > 0; f2 = s2['depth'] > 0
        if f1 or f2:
            m = solve(1.0, 1.0) if (f1 and f2) else (e1 if f1 else e2)
            if on_sym:
                m = np.array([m[0], 0.0, m[2]]); m /= np.linalg.norm(m) + 1e-12
                N[v] = np.array([N[v][0], 0.0, N[v][2]]) / (np.hypot(N[v][0], N[v][2]) + 1e-12)
            r = max(s1['r'], s2['r']); dep = max(s1['depth'], s2['depth'])
            B = P[v] + m * r - N[v] * r
            Cc = B - N[v] * dep
            mn = m / (np.linalg.norm(m) + 1e-12)
            Bi[v] = nbase + len(newP); newP.append(B); newN.append(mn * 0.8 + N[v] * 0.2)
            Ci[v] = nbase + len(newP); newP.append(Cc); newN.append(mn)
            if s1.get('floor') or s2.get('floor'):
                Di[v] = nbase + len(newP); newP.append(Cc); newN.append(N[v])
                Di[(v, 1)] = nbase + len(newP); newP.append(Cc + m * (max(s1['s'], s2['s']) - r + 0.8)); newN.append(N[v])
    for v, b in nxt.items():
        sp = T_[tag_of[v]]
        if sp['depth'] > 0 and v in Bi and b in Bi:
            fm = sp['fmat'] or M[tri_of[v]]
            newT += [(b, v, Bi[v]), (b, Bi[v], Bi[b]), (Bi[b], Bi[v], Ci[v]), (Bi[b], Ci[v], Ci[b])]
            newM += [fm] * 4
            if sp.get('floor') and v in Di and b in Di:
                newT += [(Di[b], Di[v], Di[(v, 1)]), (Di[b], Di[(v, 1)], Di[(b, 1)])]; newM += ['black'] * 2
    if newP:
        P = np.concatenate([P, np.array(newP)]); nn = np.array(newN); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        N = np.concatenate([N, nn]); tris = np.concatenate([tris, np.array(newT, int)]); M = list(M) + newM
    return P, N, tris, M

# ====================================================================================================
# 4. small-part helpers

"""Small mechanical parts built as polygon soups with Blender's own normals."""
import numpy as np

def mirror_soup(s):
    m = O.Soup()
    for V in s.V: pass
    V = np.concatenate(s.V)
    m.V = [V, V * [1, -1, 1]]; m.n = 2 * len(V)
    m.F = list(s.F) + [tuple(i + len(V) for i in f[::-1]) for f in s.F]; m.M = list(s.M) + list(s.M)
    return m

def frames(path, up):
    path = np.asarray(path, float)
    t = np.gradient(path, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
    up = np.broadcast_to(np.asarray(up, float), path.shape)
    side = np.cross(t, up); side /= np.linalg.norm(side, axis=1, keepdims=True)
    upp = np.cross(side, t)
    return side, upp

def sweep(path, up, profile, scale=None, shift=None):
    """profile [(u, v)] in the (side, up) frame; scale (n,2) and shift (n,2) per station optional"""
    path = np.asarray(path, float); pr = np.asarray(profile, float)
    side, upp = frames(path, up)
    n = len(path)
    sc = np.ones((n, 2)) if scale is None else np.asarray(scale, float)
    sh = np.zeros((n, 2)) if shift is None else np.asarray(shift, float)
    rings = [path[i] + side[i] * (pr[:, :1] * sc[i, 0] + sh[i, 0]) + upp[i] * (pr[:, 1:] * sc[i, 1] + sh[i, 1]) for i in range(n)]
    return O.loft(rings)

def superellipse(a, b, n=3.0, k=20, clamp=None):
    th = np.linspace(0, 2 * np.pi, k, endpoint=False)
    c, s = np.cos(th), np.sin(th)
    u = a * np.sign(c) * np.abs(c) ** (2 / n); v = b * np.sign(s) * np.abs(s) ** (2 / n)
    if clamp is not None: u = np.maximum(u, clamp)
    return np.stack([u, v], -1)

def box_loft(stations, n=3.5, k=16):
    """stations: [(centre xyz, half-u, half-v, u-axis, v-axis)] -> rounded-section loft"""
    rings = []
    for c, a, b, eu, ev in stations:
        se = superellipse(a, b, n, k)
        rings.append(np.asarray(c, float) + se[:, :1] * np.asarray(eu, float) + se[:, 1:] * np.asarray(ev, float))
    return O.loft(rings)

def torus(c, axis, R, r, n=28, m=10):
    axis = np.asarray(axis, float); axis /= np.linalg.norm(axis)
    e1 = np.cross(axis, [0, 1.0, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(axis, e1)
    rings = []
    for a in np.linspace(0, 2 * np.pi, n, endpoint=False):
        rad = np.cos(a) * e1 + np.sin(a) * e2
        b = np.linspace(0, 2 * np.pi, m, endpoint=False)
        rings.append(np.asarray(c, float) + rad * R + (np.cos(b)[:, None] * rad + np.sin(b)[:, None] * axis) * r)
    V, F = O.loft(rings + rings[:1], caps=False)
    return V, F


LP = types.SimpleNamespace(**{k: v for k, v in globals().items() if not k.startswith('__')})

# ====================================================================================================
# 5. wheel

"""Wheel: tyre with grooves, 6 twin-spoke alloy, hub, nuts; brake disc + caliper.  Local axes: y = axle (outboard +)."""
import numpy as np

def tyre_profile():
    half = [(236, -104), (245, -117), (258, -125), (266, -125.5), (270, -130), (296, -134), (326, -135), (352, -132.5), (368, -129),
            (371, -131.5), (383, -128), (392, -121), (398, -111), (401, -98)]
    tread = []
    for yc in (-64, -22, 22, 64):
        tread += [(401, yc - 7.5), (391.5, yc - 5), (391.5, yc + 5), (401, yc + 7.5)]
    out = half + tread + [(r, -y) for r, y in half[::-1]]
    return np.array(out, float)

def build_wheel():
    s = O.Soup()
    pr = tyre_profile(); NS = 128
    V, F = O.revolve(pr, NS)
    # shoulder blocks: every fourth column of the shoulder / outer rib is recessed to the groove floor
    V = V.reshape(len(pr), NS, 3)
    lug = (pr[:, 0] > 390) & (np.abs(pr[:, 1]) > 70)
    for i in np.nonzero(lug)[0]:
        ph = 0 if pr[i, 1] < 0 else 2                  # stagger the two shoulders
        low = ((np.arange(NS) + ph) % 4) == 3
        r = pr[i, 0]; V[i, low, 0] *= (r - 8.5) / r; V[i, low, 2] *= (r - 8.5) / r
    V = V.reshape(-1, 3)
    s.add(V, F, 'tire')
    rim = [(247, 115), (243, 121), (236, 121), (231, 113), (226, 103), (214, 96), (207, 80), (205, 40), (205, -70), (214, -100), (230, -114), (244, -116)]
    V, F = O.revolve(rim, 64); s.add(V, F, 'rim')
    # hub with nut pockets
    hub = [(0, 79), (34, 79), (40, 75), (64, 75), (80, 68), (88, 52), (88, 20), (0, 20)]
    V, F = O.revolve(hub[:-1] + [(60, 20)], 36); s.add(V, F, 'rim')
    cap = [(0.01, 86), (22, 86), (29, 82), (31, 76), (31, 70)]
    V, F = O.revolve(cap, 24); s.add(V, F, 'chrome')
    for k in range(6):
        a = np.radians(60 * k + 30); c = np.array([52 * np.cos(a), 0, 52 * np.sin(a)])
        ring = lambda y, r: np.array([[c[0] + r * np.cos(t), y, c[2] + r * np.sin(t)] for t in np.radians(np.arange(0, 360, 60))])
        V, F = O.loft([ring(72, 10), ring(86, 10), ring(89, 7)]); s.add(V, F, 'chrome')
    # six twin spokes
    def section(center, tang, w, d, ch=4.0):
        # 8-gon: width w along tang (in wheel plane), depth d along -y from the face
        pts = [(-w / 2 + ch, 0), (w / 2 - ch, 0), (w / 2, -ch), (w / 2, -d + ch), (w / 2 - ch, -d), (-w / 2 + ch, -d), (-w / 2, -d + ch), (-w / 2, -ch)]
        return np.array([center + tang * u + np.array([0, v, 0]) for u, v in pts])
    for k in range(6):
        a0 = np.radians(60 * k)
        rad = np.array([np.cos(a0), 0, np.sin(a0)]); tan = np.array([-np.sin(a0), 0, np.cos(a0)])
        for sg in (-1, 1):
            rings = []
            for t in np.linspace(0, 1, 7):
                r = 58 + (221 - 58) * t
                lat = sg * (15 + 17 * t)                    # the pair opens towards the rim
                y = 74 + 30 * t ** 1.6 - 8 * np.sin(np.pi * t)    # dished face
                w = 25 - 5 * t; d = 30 - 6 * t + 10 * t * t
                rings.append(section(rad * r + tan * lat + np.array([0, y, 0]), tan, w, d))
            V, F = O.loft(rings); s.add(V, F, 'rim')
    return s

def build_brake(side=1):
    """side=+1: left wheel (outboard = +y); caliper sits behind the axle, high"""
    s = O.Soup()
    disc = [(70, 34), (100, 34), (104, 24), (192, 24), (192, -4), (70, -4)]
    V, F = O.revolve(np.array(disc) * [1, side], 48, closed=True)
    if side < 0: F = [f[::-1] for f in F]
    s.add(V, F, 'darkmetal')
    rings = []
    for a in np.radians(np.linspace(118, 182, 9)):
        rad = np.array([np.cos(a), 0, np.sin(a)])
        sec = [(132, 46), (198, 46), (202, 40), (202, -16), (132, -16)]
        rings.append(np.array([rad * r + np.array([0, y * side, 0]) for r, y in sec]))
    V, F = O.loft(rings)
    s.add(V, F, 'caliper')
    return s


W = types.SimpleNamespace(**{k: v for k, v in globals().items() if not k.startswith('__')})

# ====================================================================================================
# 6. design curves

"""Design curves of the Land Cruiser 300 (all in mm, see lc_core for axes)."""
import numpy as np

TUBE = Tube(); WF = WrapF(); WR = WrapR(); BON = Bonnet()
SIDE = View((0, 0, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))            # uv = (x, z)
TOP = View((0, 0, 900), (1, 0, 0), (0, 1, 0), (0, 0, 1), hi=1300)   # uv = (x, y)
FRONT = View((600, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0), hi=2200) # uv = (y, z)
REAR = View((-1400, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0), hi=1700)

def bisect(fn, lo, hi, it=40):
    lo = np.array(lo, float); hi = np.array(hi, float)
    for _ in range(it):
        mid = 0.5 * (lo + hi); ins = fn(mid) < 0
        lo = np.where(ins, mid, lo); hi = np.where(ins, hi, mid)
    return 0.5 * (lo + hi)

def lin(a, b, n):
    return np.linspace(a, b, n)

def P2(pts):
    """[(u, v, r), ...] -> rounded closed polygon"""
    a = np.array(pts, float)
    return rpoly(a[:, :2], a[:, 2])
def P2o(pts):
    a = np.array(pts, float)
    return rpoly(a[:, :2], a[:, 2], closed=False)
def closed(p):
    return np.vstack([p, p[:1]])

# ------------------------------------------------------------------ side view
Z_SILL = 478.0
X_FD, X_B, X_CP = 775.0, -350.0, -1300.0
def z_dt(x): return C.z_roof(x) - 115          # door top shut line
def z_dlo(x): return C.z_roof(x) - 150         # top of the side glass opening
def z_belt(x): return C.z_deck(x) - 9          # top edge of the door skins
def z_wb(x): return C.z_deck(x) + 20           # bottom of the side glass opening
def x_fe(z): return 880 - C.WS_COT * (z - 1115)   # front edge of the front door frame (leans with the A-pillar)

def solve_x(fn, lo, hi):
    return float(bisect(lambda x: fn(x), [lo], [hi])[0])

X_FTOP = solve_x(lambda x: z_dt(x) - (C.z_ws_side(x) - 183), 300, 700)       # door frame top-front corner
X_GTOP = solve_x(lambda x: z_dlo(x) - (C.z_ws_side(x + 40) - 183), 300, 700)  # glass top-front corner

def squircle(xa, q, n, th0, th1, m=40):
    th = np.radians(np.linspace(th0, th1, m))
    c, s = np.cos(th), np.sin(th)
    return np.stack([xa + C.ARCH_A * q * np.sign(c) * np.abs(c) ** (2 / n), C.ARCH_ZC + C.ARCH_B * q * np.abs(s) ** (2 / n)], -1)

def th_at_z(z, q, n):
    return np.degrees(np.arcsin(((z - C.ARCH_ZC) / (C.ARCH_B * q)) ** (n / 2)))

def front_door_xz():
    top = [(x, z_dt(x), 0) for x in np.arange(X_FTOP - 90, X_B + 60, -80)]
    return P2([(X_FD, Z_SILL, 22), (X_FD, z_belt(X_FD), 0), (X_FTOP, z_dt(X_FTOP), 70)] + top + [(X_B, z_dt(X_B), 8), (X_B, Z_SILL, 22)])
def front_win_xz():
    top = [(x, z_dlo(x), 0) for x in np.arange(X_GTOP - 70, X_B + 110, -80)]
    xb = x_fe(z_wb(700)) - 40
    return P2([(xb, z_wb(xb), 26), (X_GTOP, z_dlo(X_GTOP), 46)] + top + [(X_B + 55, z_dlo(X_B + 55), 28), (X_B + 55, z_wb(X_B), 28)])

Q_DOOR = 1.30
def rear_door_xz():
    top = [(x, z_dt(x), 0) for x in np.arange(X_B - 80, X_CP + 60, -80)]
    sq = squircle(C.XR, Q_DOOR, 4.5, 75.0, th_at_z(Z_SILL, Q_DOOR, 4.5), 26)
    zt = C.ARCH_ZC + C.ARCH_B * Q_DOOR
    return P2([(X_B, Z_SILL, 22), (X_B, z_dt(X_B), 8)] + top + [(X_CP, z_dt(X_CP), 8), (X_CP, zt - 1, 55)] + [(x, z, 0) for x, z in sq[:-1]] + [(sq[-1, 0], Z_SILL, 22)])
def rear_win_xz():
    top = [(x, z_dlo(x), 0) for x in np.arange(X_B - 130, X_CP + 110, -80)]
    return P2([(X_B - 55, z_wb(X_B), 28), (X_B - 55, z_dlo(X_B - 55), 28)] + top + [(X_CP + 55, z_dlo(X_CP + 55), 28), (X_CP + 55, z_wb(X_CP + 55), 28)])

def side3(xz, off=0.0):
    xz = resample(np.asarray(xz, float), 30.0)
    return C.side_pt(xz[:, 0], xz[:, 1], off)

# ------------------------------------------------------------------ junction of glasshouse and lower body
def low_top(x, y):
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
    return C.project(np.stack([x, y, np.full(x.shape, 900.0)], -1), (0, 0, 1), 0, 700, f=C.F_low, what='low_top')
JC = np.array([700.0, 700.0])
def junction(alpha_deg):
    a = np.radians(np.asarray(alpha_deg, float)); c, s = np.cos(a), np.sin(a)
    r = bisect(lambda r: C.F_grn(low_top(JC[0] + r * c, JC[1] + r * s)), np.zeros_like(a), np.full(a.shape, 500.0))
    return low_top(JC[0] + r * c, JC[1] + r * s)
def J(y):
    """x of the windscreen base on the lower body at lateral position y"""
    y = np.asarray(y, float)
    return bisect(lambda x: C.F_grn(low_top(x, y)), np.full(y.shape, 780.0), np.full(y.shape, 1150.0))
def alpha_of(fn, lo, hi):
    """junction angle where fn(P) changes from <0 to >0"""
    return float(bisect(lambda a: fn(junction(a)), [lo], [hi])[0])

Y_BON = 780.0   # bonnet shut line
A_DOOR = alpha_of(lambda P: X_FD - P[..., 0], 20.0, 120.0)          # junction angle at the door cut
A_BON = alpha_of(lambda P: P[..., 1] - Y_BON, 5.0, 60.0)            # junction angle at the bonnet line

# ------------------------------------------------------------------ windscreen (front view y, z)
def ws_edge_y(z):
    """lateral position of the windscreen / side glass intersection at height z"""
    y = np.full(np.shape(z), 850.0)
    for _ in range(30):
        y = C.glass_y(C.xw(y, z), z)
    return y
def ws_top_z(y):
    z = np.full(np.shape(y), 1830.0)
    for _ in range(40):
        z = C.z_roof(C.xw(y, z)) - 34 * C.p22(np.asarray(y) / 780)
    return z
def ws_base_z(y):
    P = low_top(J(y), y); return P[..., 2]
WS_IN = 70.0    # glass edge inboard of the pillar line
WS_DROP = 66.0  # glass top below the roof line
def windscreen_yz():
    zc = float(ws_top_z(np.array([700.0]))[0]) - WS_DROP
    ye_top = float(ws_edge_y(np.array([zc]))[0]) - WS_IN
    zc = float(ws_top_z(np.array([ye_top]))[0]) - WS_DROP
    ye_bot = float(ws_edge_y(np.array([1300.0]))[0]) - WS_IN
    zb = float(ws_base_z(np.array([ye_bot]))[0]) + 12
    ye_bot = float(ws_edge_y(np.array([zb]))[0]) - WS_IN
    top = [(y, float(ws_top_z(np.array([y]))[0]) - WS_DROP, 0) for y in np.arange(ye_top - 90, 1, -70)]
    bot = [(y, float(ws_base_z(np.array([y]))[0]) + 12, 0) for y in np.arange(0, ye_bot - 60, 70)]
    return bot + [(ye_bot, zb, 0), (ye_top, zc, 75)] + top + [(0.0, float(ws_top_z(np.array([0.0]))[0]) - WS_DROP, 0)]

# ------------------------------------------------------------------ rear: roof edge Γ, tailgate, quarter
def rg_top_z(y):
    """height of the roof / rear glass intersection"""
    z = np.full(np.shape(y), 1850.0)
    for _ in range(40):
        z = C.z_roof(C.xrg(y, z)) - 34 * C.p22(np.asarray(y, float) / 780)
    return z
G_DROP = 30.0
def w_tg(z):
    """tailgate shut line in WrapR parameters"""
    z = np.asarray(z, float)
    return np.minimum(770.0, WR.piv(z)[1] - 8)
X_GS = -2180.0
def gamma():
    """lower edge of the roof shell behind the doors: along the side, round the corner, across the rear"""
    xs = np.linspace(X_CP, X_GS, 23)
    side = C.side_pt(xs, z_dt(xs))
    wr = 660.0
    for _ in range(10):
        wr = float(w_tg(float(rg_top_z(np.array([wr]))[0]) - G_DROP))
    ys = np.linspace(wr, 0.0, 18)
    rear = WR.cast(np.stack([ys, rg_top_z(ys) - G_DROP], -1))
    p0 = WR.inv(side[-1:])[0]; p1 = WR.inv(rear[:1])[0]
    s = np.linspace(0, 1, 16)[1:-1]
    sm = s * s * (3 - 2 * s)
    corner = WR.cast(np.stack([p0[0] + (p1[0] - p0[0]) * s, p0[1] + (p1[1] - p0[1]) * sm], -1))
    return side, corner, rear
Z_BUMP_R = 852.0
TH_RB = th_at_z(Z_BUMP_R, 1.0, 3.0)        # rear arch angle where the bumper cut meets it
TH_SILL = th_at_z(Z_SILL, 1.0, 3.0)
def rear_door_cut():
    sq = squircle(C.XR, Q_DOOR, 4.5, 75.0, th_at_z(Z_SILL, Q_DOOR, 4.5), 26)
    zt = C.ARCH_ZC + C.ARCH_B * Q_DOOR
    return P2o([(X_CP, z_dt(X_CP), 0), (X_CP, zt - 1, 55)] + [(x, z, 0) for x, z in sq[:-1]] + [(sq[-1, 0], Z_SILL, 0)])
def x_qr(z): return -2258 + 0.42 * (z - 1400)
def quarter_win_xz():
    xf = X_CP - 55
    top = [(x, z_dlo(x), 0) for x in np.arange(xf - 80, -2090, -80)]
    bot = [(x, z_wb(x), 0) for x in np.arange(-2130, xf - 60, 80)]
    zt = z_dlo(-2120.0); zb = z_wb(-2240.0)
    return P2([(xf, z_wb(xf), 30), (xf, z_dlo(xf), 30)] + top + [(x_qr(zt), zt, 55), (x_qr(zb), zb, 40)] + bot)

# ------------------------------------------------------------------ front fascia (WrapF  w, z)
Z_LIP = 1211.0
def z_fb(w):
    w = np.asarray(w, float)
    return C.ZB + 16 + 40 * C.sstep(900, 200, w)
HL = [(474, 1075, 12), (474, 1208, 12), (1020, 1200, 22), (1045, 1122, 22)]
GR = [(0, 790, 0), (400, 790, 30), (470, 900, 30), (470, 1208, 12), (0, 1208, 0)]
TH_FB = th_at_z(850.0, 1.0, 3.0)
W_ARCH_F = float(WF.w_side(C.XF + C.ARCH_A * np.cos(np.radians(TH_FB)) ** (2 / 3)))
BUMP_CUT_F = [(1045, 1122, 0), (1100, 1010, 45), (W_ARCH_F, 850, 0)]

def crease(x0, x1):
    """three rows of points across the shoulder crease so that it stays crisp"""
    xs = np.linspace(x0, x1, int(abs(x1 - x0) / 28) + 2)
    return [C.side_pt(xs, C.z_shoulder(xs) + 10.5 + dz) for dz in (-13.0, 0.0, 13.0)]

# ====================================================================================================
# 7. the car
def main():

    import bpy, sys, os, time, numpy as np
    HERE = os.path.dirname(os.path.abspath(__file__))
    T_START = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    only = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] != 'all' else None
    def want(n): return only is None or n in only
    parts = {}
    def put(name, geo, mirror=True, weld=False):
        parts.setdefault(name, []).append(geo.mirrored(weld) if mirror else geo)

    def seg(P, tag='gap'): return (np.asarray(P, float), tag)
    def inner(name, caster, loops, weld=False, off=-30.0):
        """inward-facing trim shell behind a body panel"""
        put(name, panel(caster, loops, h=80, hb=30, off=off, mat='interior', flange=False, flip=True), weld=weld)
    soups = {}
    def soup(name):
        return soups.setdefault(name, O.Soup())

    # =========================================================== doors
    if want('doors'):
        for nm, ofn, wfn, in (('door_f', front_door_xz, front_win_xz), ('door_r', rear_door_xz, rear_win_xz)):
            o = side3(closed(ofn())); w = side3(closed(wfn()))
            def mf(c):
                black = (c[:, 2] > C.z_deck(c[:, 0]) + 5) & ((np.abs(c[:, 0] - X_B) < 62) | (c[:, 0] < X_CP + 62))
                return np.where(black, 'gloss', 'paint')
            g = panel(SIDE, [[seg(o)], [seg(w, 'win')]], h=31, matfn=mf, feats=crease(X_FD, X_CP - 20))
            put(nm, g)
            inner('cabin', SIDE, [[seg(o)], [seg(w)]])
            gl = panel(SIDE, [[seg(w, 'grow')]], h=60, off=-5.0, mat='glass')
            put('glass_side', gl)


    # =========================================================== fender
    G_SIDE, G_CORNER, G_REAR = gamma()
    JUNC_F = junction(np.linspace(A_DOOR, A_BON, 24))                   # pillar foot, door corner -> bonnet line
    X_SEAM = 2110.0
    def arch3(xa, th0, th1, n=40):
        return side3(squircle(xa, 1.0, 3.0, th0, th1, n))
    if want('fender'):
        xs = np.linspace(float(JUNC_F[-1, 0]), X_SEAM, 30)
        bon_line = C.top_pt(xs, np.full_like(xs, Y_BON))
        p_top = TUBE.inv(bon_line[-1:])[0]
        p_hl = TUBE.inv(C.side_pt(X_SEAM, 1200.0)[None])[0]
        seam = TUBE.cast(np.stack([np.full(12, X_SEAM), np.linspace(p_top[1], p_hl[1], 12)], -1))
        w0 = float(WF.inv(seam[-1:])[0, 0])
        cut = WF.cast(P2o([(w0, 1200, 0), (1020, 1200, 22)] + BUMP_CUT_F[0:1] + BUMP_CUT_F[1:]))
        arch = arch3(C.XF, TH_FB, 180 - TH_SILL)
        loop = [seg(side3(np.array([[X_FD, Z_SILL], [X_FD, z_belt(X_FD)]]))), seg(np.vstack([side3(np.array([[X_FD, z_belt(X_FD)]])), JUNC_F[:1]])),
                seg(JUNC_F), seg(bon_line), seg(seam, 'none'), seg(cut), seg(arch, 'lip'),
                seg(np.vstack([arch[-1:], side3(np.array([[X_FD, Z_SILL]]))]))]
        put('fender', panel(TUBE, [loop], h=21, f=C.F_low, feats=crease(X_FD, X_SEAM)))

    # =========================================================== bonnet + cowl
    if want('bonnet'):
        ys = np.linspace(0, Y_BON, 24)
        xj = J(ys)
        rear = C.top_pt(xj + 42, ys)
        xs = np.linspace(float(xj[-1] + 42), BON.xp, 30)
        side = C.top_pt(xs, np.full_like(xs, Y_BON))
        ylip = np.linspace(Y_BON, 0, 24)
        lip = C.front_pt(ylip, np.full_like(ylip, Z_LIP))
        # round the front corner in the bonnet's own parameter plane
        a_side = BON.inv(side); a_lip = BON.inv(lip)
        corner = rpoly(np.vstack([a_side[-2:-1], [[a_lip[0, 0], Y_BON]], a_lip[1:2]]), [0, 38, 0], closed=False)
        loop = [seg(rear), seg(side[:-1]), seg(BON.cast(corner)), seg(lip[1:]), seg(np.vstack([lip[-1:], rear[:1]]), 'sym')]
        put('bonnet', panel(BON, [loop], h=32, f=C.F_low), weld=True)
        cow = [seg(rear, 'open'), seg(np.vstack([rear[-1:], JUNC_F[-1:]]), 'open'), seg(low_top(xj[::-1] - 30, ys[::-1]), 'open'),
               seg(np.vstack([low_top(xj[:1] - 30, ys[:1]), rear[:1]]), 'sym')]
        put('cowl', panel(TOP, [cow], h=40, mat='black', f=C.F_low), weld=True)

    # =========================================================== roof shell, windscreen
    WS = np.array(windscreen_yz())
    if want('roof'):
        ws3 = FRONT.cast(rpoly(WS[:, :2], WS[:, 2], closed=False))       # glass outline: base centre -> side -> header centre
        nb = int(np.argmin(np.linalg.norm(ws3 - FRONT.cast(WS[None, np.argmax(WS[:, 0] > WS[:, 0].max() - 1e-6), :2])[0], axis=1)))
        # index of the lower outer glass corner
        ibot = int(np.nonzero(np.isclose(WS[:, 2], 0) & (WS[:, 0] == WS[:, 0].max()))[0][0]) if False else None
        yb = WS[:, 0].max(); kb = int(np.argmax(WS[:, 0])); zb = WS[kb, 1]
        ic = int(np.argmin(np.abs(ws3[:, 1] - yb) + np.abs(ws3[:, 2] - zb)))
        glass_edge = ws3[ic:][::-1]                                        # header centre -> corner -> down the side edge
        a_g = alpha_of(lambda P: P[..., 1] - yb, 5.0, 60.0)
        foot = junction(np.linspace(a_g, A_DOOR, 14))
        zz = np.linspace(C.Z_BELT0 + 2, z_dt(X_FTOP), 12)
        fr = P2o([(x_fe(C.Z_BELT0 + 2), C.Z_BELT0 + 2, 0), (X_FTOP, z_dt(X_FTOP), 70)] + [(x, z_dt(x), 0) for x in np.arange(X_FTOP - 90, X_CP + 30, -80)] + [(X_CP, z_dt(X_CP), 0)])
        door_edge = side3(fr)
        loop = [seg(glass_edge, 'win'), seg(np.vstack([glass_edge[-1:], foot[:1]])), seg(foot), seg(np.vstack([foot[-1:], door_edge[:1]])), seg(door_edge),
                seg(np.vstack([door_edge[-1:], G_SIDE]), 'none'), seg(np.vstack([G_SIDE[-1:], G_CORNER, G_REAR[:1]]), 'none'), seg(G_REAR),
                seg(np.vstack([G_REAR[-1:], glass_edge[:1]]), 'sym')]
        put('roof', panel(TUBE, [loop], h=34), weld=True)
        inner('cabin', TUBE, [loop], weld=True)
        wl = [seg(ws3, 'grow'), seg(np.vstack([ws3[-1:], ws3[:1]]), 'sym')]
        put('glass_ws', panel(FRONT, [wl], h=60, off=-4.0, mat='glass'), weld=True)
        # black ceramic band round the windscreen, and the wipers
        ws2 = rpoly(WS[:, :2], WS[:, 2], closed=False)
        inn = offset2d(ws2, 34.0)
        inn[0, 0] = 0.0; inn[-1, 0] = 0.0; inn[0, 1] = ws2[0, 1] + 34; inn[-1, 1] = ws2[-1, 1] - 34
        o3 = FRONT.cast(ws2, -3.2); i3 = FRONT.cast(inn, -3.2)
        put('glass_ws', panel(FRONT, [[seg(o3, 'grow'), seg(np.vstack([o3[-1:], i3[-1:]]), 'sym'), seg(i3[::-1], 'open'), seg(np.vstack([i3[:1], o3[:1]]), 'sym')]],
                              h=40, off=-3.2, mat='gloss'), weld=True)
        wp_ = soup('wipers')
        for y0, y1 in ((-120.0, 470.0), (-700.0, -170.0)):
            yy = np.linspace(y0, y1, 10); zz = ws_base_z(np.abs(yy)) + 34 + 10 * np.linspace(0, 1, 10)
            base = FRONT.cast(np.stack([np.abs(yy), zz], -1)); base[:, 1] = yy
            nn = C.grad(base)
            V, F = LP.sweep(base + nn * 9, nn, [(-7, -6), (7, -6), (5, 5), (-5, 5)]); wp_.add(V, F, 'black')
            piv = base[0] + nn[0] * 4 + [60, 0, -40]; mid = base[5] + nn[5] * 16
            V, F = LP.sweep(np.array([piv, (piv + mid) / 2 + nn[5] * 6, mid]), nn[5], [(-5, -3), (5, -3), (5, 3), (-5, 3)]); wp_.add(V, F, 'black')

    # =========================================================== quarter panel, tailgate, lamps, rear bumper
    def zb_l(w): return 1198 - 48 * (np.asarray(w, float) - 430) / 750
    def zt_l(w): return 1282 + 8 * (np.asarray(w, float) - 430) / 735
    O.MATS['lens_red'] = ((0.62, 0.02, 0.03), 0.0, 0.05, 0.62, None)
    if want('rear'):
        dc = side3(rear_door_cut())
        arch = arch3(C.XR, TH_SILL, 180 - TH_RB)
        pa = WR.inv(arch[-1:])[0]
        zt = float(WR.inv(G_REAR[:1])[0, 1]); wt = float(WR.inv(G_REAR[:1])[0, 0])
        WT = 770.0
        def tg(z0, z1, n=30):
            zs = np.linspace(z0, z1, n); return WR.cast(np.stack([w_tg(zs), zs], -1))
        tg_lo = tg(Z_BUMP_R, float(zb_l(WT)), 10); tg_hi = tg(float(zt_l(WT)), zt); tg_hi[-1] = G_REAR[0]
        lamp_o = WR.cast(P2o([(WT, float(zb_l(WT)), 0), (1180, 1150, 22), (1165, 1290, 22), (WT, float(zt_l(WT)), 0)]))
        lamp_i = WR.cast(P2o([(WT, float(zt_l(WT)), 0), (430, 1282, 10), (430, 1198, 10), (WT, float(zb_l(WT)), 0)]))
        bcut = WR.cast(P2o([(pa[0], Z_BUMP_R, 0), (WT, Z_BUMP_R, 0)]))
        qw = side3(closed(quarter_win_xz()))
        loop = [seg(dc), seg(np.vstack([dc[-1:], arch[:1]])), seg(arch, 'lip'), seg(bcut), seg(tg_lo), seg(lamp_o, 'tight'), seg(tg_hi),
                seg(np.vstack([G_REAR[:1], G_CORNER[::-1], G_SIDE[-1:]]), 'none'), seg(G_SIDE[::-1], 'none')]
        put('quarter', panel(WR, [loop, [seg(qw, 'win')]], h=23, feats=crease(X_CP, -2330.0)))
        inner('cabin', WR, [loop, [seg(qw)]])
        put('glass_side', panel(SIDE, [[seg(qw, 'grow')]], h=60, off=-5.0, mat='glass'))
        # tailgate with plate recess and lamp cut-outs
        bot = WR.cast(np.stack([np.linspace(WT, 0, 20), np.full(20, Z_BUMP_R)], -1))
        ys = np.linspace(0, wt - 75, 14)
        zg = np.linspace(1412.0, zt - 70, 12)
        gpoly = [(0.0, 1412.0, 0), (float(w_tg(1412.0)) - 70, 1412.0, 50)] + [(float(w_tg(z)) - 70, z, 0) for z in zg[3:-2]] + \
                [(float(w_tg(zt)) - 78, float(rg_top_z(np.array([wt - 78]))[0]) - 95, 60)] + [(y, float(rg_top_z(np.array([y]))[0]) - 95, 0) for y in ys[::-1][2:]]
        rg = WR.cast(P2o(gpoly))
        symc = lambda c: seg(np.vstack([c[-1:], c[:1]]), 'sym')
        plate = WR.cast(P2o([(0, 925, 0), (300, 925, 26), (300, 1135, 26), (0, 1135, 0)]))
        loop = [seg(tg_hi[::-1]), seg(lamp_i, 'tight'), seg(tg_lo[::-1]), seg(bot), seg(np.vstack([bot[-1:], G_REAR[-1:]]), 'sym'), seg(G_REAR[::-1])]
        PT = {'pock': dict(s=0, r=3.0, depth=22.0, fmat=None)}
        put('tailgate', panel(WR, [loop, [seg(rg, 'win'), symc(rg)], [seg(plate, 'pock'), symc(plate)]], h=30, tags=PT), weld=True)
        inner('cabin', WR, [loop, [seg(rg), symc(rg)]], weld=True)
        plb = WR.cast(P2o([(0, 918, 0), (307, 918, 26), (307, 1142, 26), (0, 1142, 0)]), -20.0)
        put('tailgate', panel(WR, [[seg(plb, 'open'), symc(plb)]], h=50, off=-20.0, flange=False), weld=True)
        put('glass_rear', panel(WR, [[seg(rg, 'grow'), symc(rg)]], h=60, off=-4.0, mat='glass'), weld=True)
        wr_ = soup('wipers')                                                         # rear wiper, parked along the glass base
        yy = np.linspace(-40.0, -430.0, 9); zz = 1452.0 + 16 * np.linspace(0, 1, 9)
        base = WR.cast(np.stack([np.abs(yy), zz], -1)); base[:, 1] = yy
        nn = C.grad(base); nn[:, 1] *= -1
        V, F = LP.sweep(base + nn * 8, nn, [(-6, -5), (6, -5), (4, 4), (-4, 4)]); wr_.add(V, F, 'black')
        piv = base[0] + nn[0] * 6 + [0, 70, -34]
        V, F = LP.sweep(np.array([piv, (piv + base[4]) / 2 + nn[4] * 14, base[4] + nn[4] * 15]), nn[4], [(-7, -4), (7, -4), (6, 4), (-6, 4)]); wr_.add(V, F, 'black')
        V, F = LP.box_loft([(piv + nn[0] * d, r, r, (0, 1, 0), np.cross(nn[0], (0, 1, 0))) for d, r in ((-8, 26), (6, 26), (12, 18))], n=2, k=14); wr_.add(V, F, 'black')
        gar = WR.cast(P2o([(0, 1207, 0), (424, 1207, 6), (424, 1275, 6), (0, 1275, 0)]), 5.0)
        put('trim_rear', panel(WR, [[seg(gar, 'bar'), symc(gar)]], h=40, off=5.0, mat='chrome', tags={'bar': dict(s=0, r=3.0, depth=22.0, fmat='chrome')}), weld=True)
        # lamps: red lens, reflector, light bars, amber and white inserts
        LT = {'tight': dict(s=2.2, r=1.0, depth=5.0, fmat='gloss'), 'bez': dict(s=0, r=1.0, depth=14.0, fmat='chrome')}
        for nm, edge in (('o', lamp_o), ('i', lamp_i)):
            full = np.vstack([edge, edge[:1]])
            put('taillight', panel(WR, [[seg(full, 'tight')]], h=30, mat='lens_red', tags=LT))
            uv = WR.inv(edge)
            bk = WR.cast(closed(offset2d(uv, -3.0)), -26.0)
            put('taillight', panel(WR, [[seg(bk, 'open')]], h=40, off=-26.0, mat='chrome', flange=False))
            wl = WR.cast(closed(offset2d(uv, 4.0)), -1.5)
            put('taillight', panel(WR, [[seg(WR.cast(closed(offset2d(uv, 0.5)), -1.5), 'open')], [seg(wl, 'wall')]], h=30, off=-1.5, mat='gloss',
                                   tags={'wall': dict(s=0, r=1.0, depth=27.0, fmat='gloss')}))
        def band(w0, w1, f0, f1, off, mat):
            ww = np.linspace(w0, w1, 12)
            lo = zb_l(ww) + (zt_l(ww) - zb_l(ww)) * f0; hi = zb_l(ww) + (zt_l(ww) - zb_l(ww)) * f1
            poly = np.vstack([np.stack([ww, lo], -1), np.stack([ww[::-1], hi[::-1]], -1)])
            put('taillight', panel(WR, [[seg(WR.cast(closed(poly), off), 'bez')]], h=40, off=off, mat=mat, tags=LT))
        band(790, 1150, 0.68, 0.88, -9.0, 'taillight'); band(790, 1150, 0.12, 0.32, -9.0, 'taillight'); band(800, 1140, 0.42, 0.58, -12.0, 'indicator')
        band(448, 752, 0.62, 0.86, -9.0, 'taillight'); band(448, 752, 0.16, 0.42, -12.0, 'headlight')
        # rear bumper
        arch_b = arch3(C.XR, 180 - TH_RB, 180 - TH_SILL, 16)
        xs = np.linspace(float(arch_b[-1, 0]), -2250, 10)
        zb = lambda x: C.ZB + 0.42 * 50 * np.log1p(np.exp((-2420 - x) / 50)) + 16
        low_side = C.side_pt(xs, zb(xs))
        p0 = WR.inv(low_side[-1:])[0]
        ww = np.linspace(p0[0], 0, 30)[1:]
        low_rear = WR.cast(np.stack([ww, p0[1] + (C.ZB + 106 - p0[1]) * C.sstep(p0[0], 800, ww)], -1))
        top = WR.cast(np.stack([np.linspace(0, pa[0], 40), np.full(40, Z_BUMP_R)], -1))
        loop = [seg(top), seg(arch_b, 'lip'), seg(np.vstack([arch_b[-1:], low_side]), 'open'), seg(np.vstack([low_side[-1:], low_rear]), 'open'),
                seg(np.vstack([low_rear[-1:], top[:1]]), 'sym')]
        def mb(c):
            w = WR.inv(c)[:, 0]
            return np.where((c[:, 2] < C.ZB + 175) & (w < 700), 'black', 'paint')
        put('bumper_r', panel(WR, [loop], h=30, matfn=mb), weld=True)
        rf = P2([(520, 660, 8), (760, 664, 8), (760, 704, 8), (520, 700, 8)])
        put('bumper_r', panel(WR, [[seg(WR.cast(closed(rf), 2.0), 'bar')]], h=40, off=2.0, mat='taillight', tags={'bar': dict(s=0, r=1.5, depth=10.0, fmat='gloss')}))
        skr = WR.cast(P2o([(0, C.ZB + 112, 0), (430, C.ZB + 112, 0), (400, C.ZB + 166, 14), (0, C.ZB + 166, 0)]), 4.0)
        put('bumper_r', panel(WR, [[seg(skr, 'bar'), symc(skr)]], h=40, off=4.0, mat='metal', tags={'bar': dict(s=0, r=2.0, depth=12.0, fmat='metal')}), weld=True)
        # roof spoiler
        sp = soup('spoiler')
        rings = []
        for y, k in ((-700, .5), (-670, .8), (-600, .95), (-400, 1), (-150, 1), (0, 1), (150, 1), (400, 1), (600, .95), (670, .8), (700, .5)):
            ze = float(rg_top_z(np.array([abs(y)]))[0]); xe = float(C.xrg(abs(y), ze))
            sec = np.array([(95, 6), (-90, -4), (-104, -10), (-106, -20), (-96, -27), (-24, -56), (30, -40)]) * k
            rings.append(np.array([[xe + dx, y, ze + dz] for dx, dz in sec]))
        V, F = O.loft(rings); sp.add(V, F, 'paint')
        ze = float(rg_top_z(np.array([0.0]))[0]); xe = float(C.xrg(0, ze))
        V, F = O.loft([np.array([[xe - 100, y, ze - 9], [xe - 108, y, ze - 11], [xe - 108, y, ze - 20], [xe - 100, y, ze - 22]]) for y in (-170, 170)]); sp.add(V, F, 'taillight')

    # =========================================================== front fascia
    def z_hl_top(w): return 1208 - 8 * (np.asarray(w, float) - 474) / 546
    GRI = [(0, 826, 0), (386, 826, 22), (434, 900, 22), (434, 1174, 8), (0, 1174, 0)]
    POCKET = [(540, 600, 24), (540, 990, 24), (870, 1022, 24), (940, 900, 30), (885, 612, 24)]
    INTAKE = [(0, 566, 0), (440, 566, 20), (470, 645, 20), (430, 730, 20), (0, 730, 0)]
    def w_in(z): return np.where(z >= 900, 434.0, 386 + (z - 826) * 48 / 74)
    if want('front'):
        hlp = P2(HL)
        hl = WF.cast(closed(hlp))
        put('headlight', panel(WF, [[seg(hl, 'tight')]], h=30, mat='lens', tags={'tight': dict(s=2.4, r=1.0, depth=5.0, fmat='gloss')}))
        inner = WF.cast(closed(offset2d(hlp, 9.0)), -1.5)
        put('headlight', panel(WF, [[seg(WF.cast(closed(offset2d(hlp, 2.0)), -1.5), 'open')], [seg(inner, 'wall')]], h=30, off=-1.5, mat='gloss',
                               tags={'wall': dict(s=0, r=1.0, depth=40.0, fmat='gloss')}))
        put('headlight', panel(WF, [[seg(WF.cast(closed(offset2d(hlp, 5.0)), -38.0), 'open')]], h=40, off=-38.0, mat='darkmetal', flange=False))
        # three projector modules, a light strip along the lower edge and an amber end piece
        for wc in (566, 668, 770):
            sq = P2([(wc - 40, 1108 + 0.05 * (wc - 474), 12), (wc + 40, 1112 + 0.05 * (wc - 474), 12), (wc + 40, 1186, 12), (wc - 40, 1186, 12)])
            th = np.radians(np.arange(0, 360, 20)); cz = 1149 + 0.03 * (wc - 474)
            circ = np.stack([wc + 27 * np.cos(th), cz + 27 * np.sin(th)], -1)
            put('headlight', panel(WF, [[seg(WF.cast(closed(sq), -13.0), 'bez')], [seg(WF.cast(closed(circ), -13.0), 'bez2')]], h=40, off=-13.0, mat='chrome',
                                   tags={'bez': dict(s=0, r=1.5, depth=24, fmat='gloss'), 'bez2': dict(s=0, r=2.0, depth=16, fmat='chrome')}))
            put('headlight', panel(WF, [[seg(WF.cast(closed(np.stack([wc + 29 * np.cos(th), cz + 29 * np.sin(th)], -1)), -27.0), 'open')]], h=40, off=-27.0, mat='headlight', flange=False))
        ww = np.linspace(492, 1010, 24)
        zl = 1075 + (ww - 474) * (1122 - 1075) / (1045 - 474)
        strip = np.vstack([np.stack([ww, zl + 9], -1), np.stack([ww[::-1], zl[::-1] + 22], -1)])
        put('headlight', panel(WF, [[seg(WF.cast(closed(strip), -10.0), 'bez')]], h=40, off=-10.0, mat='headlight', tags={'bez': dict(s=0, r=1.0, depth=18, fmat='chrome')}))
        amb = P2([(860, 1122, 8), (1012, 1134, 8), (1004, 1186, 8), (860, 1188, 8)])
        put('headlight', panel(WF, [[seg(WF.cast(closed(amb), -14.0), 'bez')]], h=40, off=-14.0, mat='indicator', tags={'bez': dict(s=0, r=1.0, depth=20, fmat='gloss')}))
        # grille: chrome frame, satin bars, black backing, blank oval emblem
        gr = WF.cast(P2o(GR)); gri = WF.cast(P2o(GRI))
        symc = lambda c: seg(np.vstack([c[-1:], c[:1]]), 'sym')
        put('grille', panel(WF, [[seg(gr, 'tight'), seg(np.vstack([gr[-1:], gri[-1:]]), 'sym'), seg(gri[::-1], 'wall'), seg(np.vstack([gri[:1], gr[:1]]), 'sym')]],
                            h=12, mat='chrome', tags={'wall': dict(s=0, r=3.0, depth=34.0, fmat='chrome')}), weld=True)
        bk = WF.cast(P2o([(0, 815, 0), (392, 815, 22), (444, 896, 22), (444, 1184, 8), (0, 1184, 0)]), -38.0)
        put('grille', panel(WF, [[seg(bk, 'open'), symc(bk)]], h=50, off=-38.0, mat='black', flange=False), weld=True)
        for z0 in (868, 944, 1021, 1097):
            z1 = z0 + 34
            bar = WF.cast(np.array([[0, z0], [float(w_in(z0)) + 4, z0]]), -7.0); bar2 = WF.cast(np.array([[float(w_in(z1)) + 4, z1], [0, z1]]), -7.0)
            put('grille', panel(WF, [[seg(bar, 'bar'), seg(np.vstack([bar[-1:], bar2[:1]]), 'open'), seg(bar2, 'bar'), seg(np.vstack([bar2[-1:], bar[:1]]), 'sym')]],
                                h=30, off=-7.0, mat='metal'), weld=True)
        th = np.radians(np.arange(-90, 91, 15))
        ov = WF.cast(np.stack([66 * np.cos(th), 1038 + 44 * np.sin(th)], -1), 5.0)
        put('grille', panel(WF, [[seg(ov, 'bar'), symc(ov)]], h=25, off=5.0, mat='chrome', tags={'bar': dict(s=0, r=3.0, depth=30.0, fmat='chrome')}), weld=True)
        # bumper with side pockets, lower intake and a satin skid plate
        arch_f = arch3(C.XF, TH_SILL, TH_FB, 16)
        w_a = float(WF.inv(arch_f[:1])[0, 0])
        ws_ = np.linspace(w_a, 600, 30)
        low = WF.cast(np.stack([ws_, z_fb(ws_)], -1))
        skid_top = WF.cast(P2o([(600, float(z_fb(600)), 0), (560, 538, 20), (0, 538, 0)]))
        upper = WF.cast(P2o(GR[:3] + [(472, 1075, 10)] + BUMP_CUT_F))
        pk = WF.cast(closed(P2(POCKET))); it = WF.cast(P2o(INTAKE))
        loop = [seg(upper), seg(arch_f[::-1], 'lip'), seg(np.vstack([arch_f[:1], low]), 'open'), seg(skid_top), seg(np.vstack([skid_top[-1:], it[:1]]), 'sym'),
                seg(it, 'pock'), seg(np.vstack([it[-1:], upper[:1]]), 'sym')]
        PT = {'pock': dict(s=0, r=3.0, depth=44.0, fmat='black')}
        put('bumper_f', panel(WF, [loop, [seg(pk, 'pock')]], h=30, tags=PT), weld=True)
        put('bumper_f', panel(WF, [[seg(WF.cast(closed(offset2d(P2(POCKET), -6)), -42.0), 'open')]], h=50, off=-42.0, mat='black', flange=False))
        itb = WF.cast(P2o([(0, 556, 0), (450, 556, 20), (482, 645, 20), (438, 740, 20), (0, 740, 0)]), -42.0)
        put('bumper_f', panel(WF, [[seg(itb, 'open'), symc(itb)]], h=50, off=-42.0, mat='black', flange=False), weld=True)
        for z0 in (604, 664):
            bar = WF.cast(np.array([[0, z0], [452.0, z0]]), -12.0); bar2 = WF.cast(np.array([[452.0, z0 + 20], [0, z0 + 20]]), -12.0)
            put('bumper_f', panel(WF, [[seg(bar, 'bar'), seg(np.vstack([bar[-1:], bar2[:1]]), 'open'), seg(bar2, 'bar'), seg(np.vstack([bar2[-1:], bar[:1]]), 'sym')]],
                                  h=40, off=-12.0, mat='black'), weld=True)
        # fog lamps in the pockets
        fg = P2([(640, 665, 14), (800, 671, 14), (800, 727, 14), (640, 721, 14)])
        put('bumper_f', panel(WF, [[seg(WF.cast(closed(fg), -26.0), 'bez')]], h=40, off=-26.0, mat='headlight', tags={'bez': dict(s=0, r=2.0, depth=18, fmat='chrome')}))
        for z0 in (790, 860, 930):
            bar = WF.cast(np.array([[536.0, z0], [900.0, z0 + 6]]), -14.0); bar2 = WF.cast(np.array([[900.0, z0 + 24], [536.0, z0 + 18]]), -14.0)
            put('bumper_f', panel(WF, [[seg(bar, 'bar'), seg(np.vstack([bar[-1:], bar2[:1]]), 'open'), seg(bar2, 'bar'), seg(np.vstack([bar2[-1:], bar[:1]]), 'open')]],
                                  h=40, off=-14.0, mat='black'))
        sk_low = WF.cast(np.stack([np.linspace(600, 0, 16), z_fb(np.linspace(600, 0, 16)) - 6], -1))
        put('bumper_f', panel(WF, [[seg(skid_top[::-1], 'tight'), seg(sk_low, 'open'), seg(np.vstack([sk_low[-1:], skid_top[-1:]]), 'sym')]], h=30, mat='metal'), weld=True)
        # fender tip: the three-way corner between bonnet, fender and headlamp
        SPH = Sphere((2085, 772, 1095), (0.55, 0.45, 0.70))
        w0 = float(WF.inv(seam[-1:])[0, 0])
        wt_ = np.linspace(w0, Y_BON, 12)
        hl_top = WF.cast(np.stack([wt_, z_hl_top(wt_) + 3], -1)); hl_top[0] = seam[-1]
        a_l = float(BON.inv(C.front_pt(Y_BON, Z_LIP)[None])[0, 0])
        bon_e = BON.cast(np.stack([np.linspace(a_l, X_SEAM, 14), np.full(14, Y_BON)], -1)); bon_e[-1] = seam[0]; bon_e[0] = hl_top[-1]
        put('fender', panel(SPH, [[seg(seam, 'none'), seg(hl_top, 'tight'), seg(bon_e)]], h=14, f=C.F_low))

    # =========================================================== wheel-arch cladding
    def arch_ring(xa, zend=C.ZB + 16.0):
        def sq(a, b, n, m=44):
            s0 = ((zend - C.ARCH_ZC) / b) ** (n / 2); t0 = np.degrees(np.arcsin(s0))
            th = np.radians(np.linspace(t0, 180 - t0, m)); c, s_ = np.cos(th), np.sin(th)
            return np.stack([xa + a * np.sign(c) * np.abs(c) ** (2 / n), C.ARCH_ZC + b * np.abs(s_) ** (2 / n)], -1)
        return sq(C.ARCH_A, C.ARCH_B, 3.0), sq(C.ARCH_A + 50, C.ARCH_B + 50, 3.5)
    if want('cladding'):
        for xa in (C.XF, C.XR):
            inn, out = arch_ring(xa)
            I3 = side3(inn, 7.0); O3 = side3(out, 7.0)
            loop = [seg(O3, 'outer'), seg(np.vstack([O3[-1:], I3[-1:]]), 'open'), seg(I3[::-1], 'inner'), seg(np.vstack([I3[:1], O3[:1]]), 'open')]
            put('cladding', panel(SIDE, [loop], h=24, off=7.0, mat='black', tags={'outer': dict(s=0, r=2.5, depth=7.0, fmat=None), 'inner': dict(s=0, r=3.0, depth=34.0, fmat=None)}))

    # =========================================================== rocker, placeholder wheels
    if want('rocker'):
        xa = C.XF - C.ARCH_A * np.cos(np.radians(TH_SILL)) ** (2 / 3); xb = C.XR + C.ARCH_A * np.cos(np.radians(TH_SILL)) ** (2 / 3)
        loop = [seg(side3(np.array([[xa, Z_SILL], [xb, Z_SILL], [xb, C.ZB + 14.0], [xa, C.ZB + 14.0], [xa, Z_SILL]])), 'open')]
        put('rocker', panel(SIDE, [loop], h=40, mat='black'))


    # =========================================================== trims: belt moulding, rails, steps, handles, mirrors
    if want('trim'):
        t = soup('trim_l')
        # belt moulding
        xs = np.linspace(760, -2290, 60); zd = C.z_deck(xs)
        path = np.stack([xs, C.glass_y(xs, zd + 8) + 2.5, zd + 8], -1)
        V, F = LP.sweep(path, (0, 0, 1), [(-6, -16), (4.5, -16), (6.5, -12), (6.5, 9), (4, 12), (-6, 12)]); t.add(V, F, 'chrome')
        # roof rail
        xs = np.linspace(360, -2060, 50)
        path = C.top_pt(xs, np.full_like(xs, 615.0)) + [0, 0, 22]
        e = np.minimum(1, np.minimum(xs[0] - xs, xs - xs[-1]) / 140.0); e = e * e * (3 - 2 * e)
        V, F = LP.sweep(path, (0, 0, 1), [(-18, -24), (18, -24), (16, 6), (8, 15), (-8, 15), (-16, 6)], scale=np.stack([np.ones_like(e), 0.25 + 0.75 * e], -1),
                        shift=np.stack([np.zeros_like(e), -18 * (1 - e)], -1)); t.add(V, F, 'metal')
        # side step
        xs = np.linspace(940, -930, 24)
        e = np.minimum(1, np.minimum(xs[0] - xs, xs - xs[-1]) / 90.0); e = np.sqrt(np.clip(e, 0.02, 1))
        path = np.stack([xs, np.full_like(xs, 908.0), np.full_like(xs, 420.0)], -1)
        V, F = LP.sweep(path, (0, 0, 1), [(-60, -26), (66, -26), (74, -16), (74, 8), (66, 14), (-60, 14)], scale=np.stack([0.55 + 0.45 * e, np.ones_like(e)], -1)); t.add(V, F, 'black')
        V, F = LP.sweep(path[1:-1] + [0, 0, 15], (0, 0, 1), [(-30, -2), (58, -2), (58, 2), (-30, 2)], scale=np.stack([0.55 + 0.45 * e[1:-1], np.ones_like(e[1:-1])], -1)); t.add(V, F, 'metal')
        # door handles
        for xc in (-225.0, -1165.0):
            xs = np.linspace(xc + 100, xc - 100, 9); zc = 1132.0
            base = C.side_pt(xs, np.full_like(xs, zc)); nn = C.grad(base)
            ee = np.sin(np.linspace(0, np.pi, 9)) ** 0.5
            V, F = LP.sweep(base + nn * (4 + 15 * ee[:, None]), (0, 0, 1), LP.superellipse(11, 15, 3.0, 12), scale=np.stack([0.5 + 0.5 * ee, 0.7 + 0.3 * ee], -1)); t.add(V, F, 'chrome')
            cup = C.side_pt(xs[1:-1], np.full(7, zc)) + nn[1:-1] * 0.8
            V, F = LP.sweep(cup, (0, 0, 1), [(-1, -26), (0.4, -26), (0.4, 26), (-1, 26)], scale=np.stack([np.ones(7), 0.5 + 0.5 * ee[1:-1]], -1)); t.add(V, F, 'black')
        # lower door moulding and roof antenna
        xs = np.linspace(X_FD - 14, -850.0, 40); xs = xs[np.abs(xs - X_B) > 14]
        for chunk in (xs[xs > X_B], xs[xs < X_B]):
            base = C.side_pt(chunk, np.full_like(chunk, 566.0)); nn = C.grad(base)
            V, F = LP.sweep(base + nn * 2.0, (0, 0, 1), [(-3, -30), (5, -27), (8, 0), (5, 27), (-3, 30)]); t.add(V, F, 'black')
            V, F = LP.sweep(base + nn * 8.0, (0, 0, 1), [(-1, -7), (3, -5), (3, 5), (-1, 7)]); t.add(V, F, 'chrome')
        # door mirror (own object, smoother shading)
        mr = O.Soup()
        cx, cz = 772.0, 1408.0
        st = [(984, 8, 26, 2.4), (989, 30, 52, 2.8), (1000, 47, 72, 3.1), (1022, 57, 84, 3.3), (1075, 61, 90, 3.4), (1130, 59, 88, 3.4),
              (1164, 52, 80, 3.2), (1182, 40, 66, 2.9), (1191, 24, 46, 2.6), (1194, 8, 20, 2.4)]
        NM = 32
        rings = []
        for y, a, b, n_ in st:
            se = LP.superellipse(a, b, n_, NM, clamp=-0.42 * a)
            rings.append(np.stack([cx + 12 + se[:, 0] + (y - 984) * 0.10, np.full(NM, float(y)), cz + se[:, 1] + (y - 984) * 0.03], -1))
        V, F = O.loft(rings); mr.add(V, F, 'paint')
        gl = [np.array([[cx - 14.6, y, cz - 70], [cx - 14.6, y, cz + 70], [cx - 12.0, y, cz + 70], [cx - 12.0, y, cz - 70]]) + [(y - 984) * 0.10, 0, (y - 984) * 0.03] for y in (1012, 1168)]
        V, F = O.loft(gl); mr.add(V, F, 'chrome')
        yd = float(C.glass_y(760, 1335))
        V, F = LP.box_loft([((cx + 6, y, cz - 58 + dz), 34 - 0.02 * (y - yd), hh, (1, 0, 0), (0, 0, 1)) for y, dz, hh in ((yd - 14, -26, 30), (yd + 26, -14, 24), (992, 0, 20))], n=3.0, k=14)
        mr.add(V, F, 'black')
        LP.mirror_soup(mr).emit('mirrors', angle=62.0, recalc=True)
        LP.mirror_soup(t).emit('trim', angle=40.0, recalc=True)
        fin = O.Soup()
        rings = []
        for d, hh, wd in ((0, 2, 4), (40, 26, 20), (110, 52, 24), (150, 58, 16), (168, 40, 6)):
            x = -1980.0 - d; zr = float(C.top_pt(x, 0.0)[2])
            se = LP.superellipse(wd, hh / 2 + 4, 2.5, 12)
            rings.append(np.stack([np.full(12, x), se[:, 0], zr - 4 + hh / 2 + se[:, 1]], -1))
        V, F = O.loft(rings); fin.add(V, F, 'gloss'); fin.emit('antenna', angle=50.0, recalc=True)

    # =========================================================== wheel wells and floor
    if want('under'):
        u = soup('under_l')
        for xa in (C.XF, C.XR):
            n = 3.0; a_, b_ = C.ARCH_A + 6, C.ARCH_B + 6
            s0 = ((C.ZB - 8 - C.ARCH_ZC) / b_) ** (n / 2); t0 = np.degrees(np.arcsin(s0))
            th = np.radians(np.linspace(t0, 180 - t0, 36)); c_, s_ = np.cos(th), np.sin(th)
            xz = np.stack([xa + a_ * np.sign(c_) * np.abs(c_) ** (2 / n), C.ARCH_ZC + b_ * np.abs(s_) ** (2 / n)], -1)
            yo = C.side_pt(xz[:, 0], np.maximum(xz[:, 1], C.ZB + 16.0))[:, 1] - 24
            ro = np.stack([xz[:, 0], yo, xz[:, 1]], -1); ri = np.stack([xz[:, 0], np.full(36, 540.0), xz[:, 1]], -1)
            V, F = O.loft([ri, ro], caps=False, closed_ring=False); u.add(V, F, 'black')
            u.add(ri, [tuple(range(36))], 'black')
        # flat floor between the wells
        fl = np.array([[2300, 0], [2285, 400], [2230, 700], [2090, 880], [C.XF + 460, 905], [C.XF + 460, 540], [C.XF - 460, 540], [C.XF - 460, 905],
                       [C.XR + 460, 905], [C.XR + 460, 540], [C.XR - 460, 540], [C.XR - 460, 905], [-2400, 880], [-2520, 700], [-2570, 400], [-2580, 0]], float)
        DOWN = View((0, 0, 700), (1, 0, 0), (0, 1, 0), (0, 0, -1), hi=420)
        P3 = DOWN.cast(resample(fl, 60.0))
        put('floor', panel(DOWN, [[seg(P3, 'open'), seg(np.vstack([P3[-1:], P3[:1]]), 'sym')]], h=90, hb=60, mat='black', flange=False), weld=True)
        LP.mirror_soup(u).emit('wells', angle=40.0)
        ch = O.Soup()
        for sy in (1, -1):                                                         # ladder-frame rails
            V, F = LP.box_loft([((x, sy * yy_, z), 38, 62, (0, 1, 0), (0, 0, 1)) for x, yy_, z in
                                ((2120, 430, 470), (1800, 430, 440), (1050, 520, 372), (-900, 520, 372), (-1250, 470, 440), (-1700, 470, 450), (-2480, 470, 462))], n=4, k=12)
            ch.add(V, F, 'black')
        for x in (1750.0, 700.0, -300.0, -2300.0):                                 # cross members
            V, F = LP.box_loft([((x, y, 400 if abs(x) < 1000 else 452), 45, 40, (1, 0, 0), (0, 0, 1)) for y in (-500, 500)], n=4, k=10); ch.add(V, F, 'black')
        # rear axle with differential, front lower arms, gearbox block
        V, F = LP.box_loft([((C.XR, y, C.TYRE_R), r, r, (1, 0, 0), (0, 0, 1)) for y, r in ((-760, 42), (-170, 48), (-110, 118), (0, 132), (110, 118), (170, 48), (760, 42))], n=2, k=16)
        ch.add(V, F, 'darkmetal')
        for sy in (1, -1):
            V, F = LP.box_loft([((C.XF + 10, sy * y, z), w, 22, (1, 0, 0), (0, 0, 1)) for y, z, w in ((250, 335, 150), (500, 322, 120), (735, 318, 70))], n=4, k=10); ch.add(V, F, 'darkmetal')
            V, F = LP.box_loft([((C.XF - 20, sy * y, C.TYRE_R), 32, 32, (1, 0, 0), (0, 0, 1)) for y in (200, 740)], n=2, k=12); ch.add(V, F, 'darkmetal')
        V, F = LP.box_loft([((x, 0, z), w, h, (0, 1, 0), (0, 0, 1)) for x, z, w, h in ((1900, 420, 330, 110), (1300, 380, 250, 110), (700, 400, 170, 120), (0, 420, 110, 90), (-700, 425, 60, 55), (C.XR, 410, 50, 50))], n=3, k=14)
        ch.add(V, F, 'black')
        # spare wheel under the load floor, silencer and tail pipe
        V, F = LP.box_loft([((-2060, 0, z), r, r, (1, 0, 0), (0, 1, 0)) for z, r in ((338, 300), (330, 372), (360, 392), (470, 392), (500, 372))], n=2, k=40); ch.add(V, F, 'tire')
        V, F = LP.box_loft([((x, -520, 470), 105, 62, (0, 1, 0), (0, 0, 1)) for x in (-1700, -2180)], n=2.6, k=16); ch.add(V, F, 'darkmetal')
        V, F = LP.box_loft([((x, y, z), r, r, (0, 1, 0), (0, 0, 1)) for x, y, z, r in ((-2180, -520, 470, 30), (-2360, -600, 458, 30), (-2500, -640, 452, 30))], n=2, k=16)
        ch.add(V, F, 'darkmetal')
        V, F = LP.box_loft([((x, -640, 452), r, r, (0, 1, 0), (0, 0, 1)) for x, r in ((-2492, 31), (-2500, 37), (-2578, 38), (-2584, 35))], n=2, k=18)
        ch.add(V, F, 'chrome')
        ch.emit('chassis', angle=45.0, recalc=True)

    # =========================================================== interior
    if want('interior'):
        it = O.Soup()
        def quad(pts, m):
            it.add(np.array(pts, float), [(0, 1, 2, 3)], m)
        quad([(960, -900, 560), (960, 900, 560), (-2560, 900, 560), (-2560, -900, 560)], 'interior')          # cabin floor (faces up)
        quad([(800, 900, 560), (800, -900, 560), (800, -900, 1290), (800, 900, 1290)], 'interior')               # firewall (faces rear)
        yy = np.linspace(-770, 770, 23); xj_ = J(np.abs(yy)) - 4.0                                        # dash top, up to the screen base
        for i in range(22):
            quad([(xj_[i], yy[i], 1264), (xj_[i + 1], yy[i + 1], 1264), (640, yy[i + 1], 1260), (640, yy[i], 1260)], 'interior')
        # dashboard body with a cowl over the instruments
        V, F = LP.box_loft([((620, y, 1130), 110, 150, (1, 0, 0), (0, 0, 1)) for y in (-880, -300, 0, 300, 880)], n=4, k=16); it.add(V, F, 'interior')
        V, F = LP.box_loft([((575, y, 1262), 70, 26, (1, 0, 0), (0, 0, 1)) for y in (190, 550)], n=3, k=12); it.add(V, F, 'interior')
        V, F = LP.box_loft([((498, 0, z), 12, 150, (1, 0, -0.25), (0, 1, 0)) for z in (1090, 1250)], n=5, k=12); it.add(V, F, 'gloss')   # centre screen
        # steering wheel + column
        ax = np.array([-0.9, 0, 0.42]); c = np.array([455.0, 370.0, 1120.0])
        V, F = LP.torus(c, ax, 180, 15); it.add(V, F, 'leather')
        V, F = LP.box_loft([(c - ax * d, r, r, np.cross(ax, [0, 1, 0]), (0, 1, 0)) for d, r in ((-12, 46), (40, 40), (180, 30))], n=2, k=12); it.add(V, F, 'interior')
        for ang in (0, 140, 220):
            e1 = np.cross(ax, [0, 1.0, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1)
            d = np.cos(np.radians(ang)) * e2 + np.sin(np.radians(ang)) * e1
            V, F = LP.box_loft([(c + d * r, 9, 16, ax, np.cross(ax, d)) for r in (30, 172)], n=3, k=8); it.add(V, F, 'interior')
        # centre console
        V, F = LP.box_loft([((x, 0, z), 130, h, (0, 1, 0), (0, 0, 1)) for x, z, h in ((560, 800, 230), (200, 760, 190), (-250, 790, 220))], n=5, k=12); it.add(V, F, 'interior')
        def seat(x0, yc, w, zc=850.0, depth=500.0, back_h=640.0, rake=0.26, head=True):
            V, F = LP.box_loft([((x0 - depth * t, yc, zc + 28 * (1 - t)), w / 2, 75, (0, 1, 0), (0, 0, 1)) for t in (0, .15, .5, .85, 1)], n=3.4, k=16); it.add(V, F, 'leather')
            xb = x0 - depth + 40
            V, F = LP.box_loft([((xb - rake * h, yc, zc + 40 + h), w / 2 * (1 - 0.12 * (h / back_h) ** 2), 62 - 14 * h / back_h, (0, 1, 0), (1, 0, rake)) for h in np.linspace(0, back_h, 6)], n=3.4, k=16)
            it.add(V, F, 'leather')
            if head:
                n_h = 1 if w < 700 else 3
                for k in range(n_h):
                    yh = yc + (k - (n_h - 1) / 2) * w / 3
                    h = back_h + 95
                    V, F = LP.box_loft([((xb - rake * (h + d) + 8, yh, zc + 40 + h + d), 120 * s_, 48 * s_, (0, 1, 0), (1, 0, rake)) for d, s_ in ((-80, .7), (-50, 1), (40, 1), (75, .7))], n=3, k=12)
                    it.add(V, F, 'leather')
        seat(400, 380, 520); seat(400, -380, 520)
        seat(-520, 0, 1380, zc=860, depth=480, back_h=600)
        seat(-1480, 0, 1250, zc=880, depth=420, back_h=540, rake=0.2)
        it.emit('interior', angle=40.0, recalc=False)
    for nm_, sp_ in soups.items():
        if nm_ in ('spoiler', 'wipers'): sp_.emit(nm_, angle=40.0, recalc=True)

    for name, geos in parts.items():
        g = Geo()
        for q in geos: g.add(*q.arrays())
        O.emit(name, g)
    if want('wheels'):
        wm = W.build_wheel().emit('wheel', angle=26.0, local=True)
        wm.location = O.to_bl(np.array([C.XF, C.TRACK / 2, C.TYRE_R]))
        k = 0
        for xa in (C.XF, C.XR):
            for sy in (1, -1):
                if not (xa == C.XF and sy == 1):
                    k += 1; O.instance('wheel.%d' % k, wm, (xa, sy * C.TRACK / 2, C.TYRE_R), 0.0 if sy > 0 else np.pi)
        for sy in (1, -1):
            bm = W.build_brake(sy).emit('brake_%s' % ('l' if sy > 0 else 'r'), angle=38.0, local=True, recalc=True)
            bm.location = O.to_bl(np.array([C.XF, sy * C.TRACK / 2, C.TYRE_R]))
            O.instance(bm.name + '.r', bm, (C.XR, sy * C.TRACK / 2, C.TYRE_R))
    ntri = sum(len(o.data.polygons) for o in bpy.data.objects)
    O.export(HERE + '/toyota-land-cruiser-300.glb')
    if os.path.isdir(HERE + '/view/m'):
        import shutil; shutil.copy(HERE + '/toyota-land-cruiser-300.glb', HERE + '/view/m/lc.glb')
    print('tris', ntri, 'time %.1fs' % (time.time() - T_START))


if __name__ == '__main__':
    main()
