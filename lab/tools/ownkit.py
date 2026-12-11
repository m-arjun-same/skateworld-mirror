# Small kit for making our own wearable pieces as skinned .glb files that
# bind to the mirror's skeleton (Armature_V1). Own code.
#
# A piece is a list of parts. Every part has its own vertices, one colour
# index (looked up in the colourway table, like the game's pieces) and one
# ink id (the lab draws a line wherever the id changes). Skin weights are
# either fixed to one joint or copied from the nearest vertices of one of
# the mirror's pieces.
#
# Run with ~/workspace/tools/py3d/bin/python. Needs numpy, scipy, trimesh.
import json, os, struct
import numpy as np
import trimesh
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
LAB = os.path.dirname(HERE)
ASSETS = os.path.join(LAB, '..', 'cdn', 'shopifycloud', 'data_stories_website', 'assets')
RIDER = os.path.join(ASSETS, 'rider-8hLA3rnq.glb')
REF = os.environ.get('OWN_REF', os.path.expanduser('~/workspace/scratch/skatelab/ref'))


def _glb(path):
    b = open(path, 'rb').read()
    jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    bin0 = b[20 + jl + 8:]
    return j, bin0


RJ, RBIN = _glb(RIDER)
SKIN = RJ['skins'][0]
JOINT_NAMES = [RJ['nodes'][i]['name'] for i in SKIN['joints']]
JOINT_OF = {n.replace('.', ''): i for i, n in enumerate(JOINT_NAMES)}


def _world_rest():
    nodes = RJ['nodes']
    parent = {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []):
            parent[c] = i

    def local(n):
        m = np.eye(4)
        if 'rotation' in n:
            x, y, z, w = n['rotation']
            m[:3, :3] = np.array([
                [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        if 'scale' in n:
            m[:3, :3] = m[:3, :3] * np.array(n['scale'])
        if 'translation' in n:
            m[:3, 3] = n['translation']
        return m

    out = {}

    def world(i):
        if i not in out:
            m = local(nodes[i])
            out[i] = world(parent[i]) @ m if i in parent else m
        return out[i]

    return {nodes[i]['name'].replace('.', ''): world(i) for i in range(len(nodes))}


REST = _world_rest()  # joint name (no dots) -> 4x4 world matrix in the rest pose


def jpos(name):
    return REST[name][:3, 3].copy()


def jaxis(name, k):
    return REST[name][:3, k].copy()


# ---------- parts ----------
class Part:
    def __init__(self, verts, faces, col=0, ink=None, screen=False, smooth=True, weight='Head'):
        self.v = np.asarray(verts, float).reshape(-1, 3)
        self.f = np.asarray(faces, int).reshape(-1, 3)
        self.col = col
        self.ink = ink
        self.screen = screen
        self.smooth = smooth
        self.weight = weight  # a joint name, or 'ref:<name>' to copy from a mirror piece

    def mirrored(self):
        v = self.v.copy()
        v[:, 0] *= -1
        w = self.weight
        if isinstance(w, str) and not w.startswith('ref:') and w[-1] in 'LR':
            w = w[:-1] + ('R' if w[-1] == 'L' else 'L')
        return Part(v, self.f[:, ::-1], self.col, self.ink, self.screen, self.smooth, w)

    def moved(self, d):
        return Part(self.v + np.asarray(d, float), self.f, self.col, self.ink, self.screen, self.smooth, self.weight)


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) + 1e-12)


def frame(d, ref=(0, 0, 1)):
    d = unit(d)
    ref = np.asarray(ref, float)
    if abs(d @ unit(ref)) > 0.97:
        ref = np.array([1.0, 0, 0])
    a = unit(np.cross(ref, d))
    b = np.cross(d, a)
    return a, b, d


def ring(c, d, ra, rb, n=16, ref=(0, 0, 1), a0=0.0, a1=2 * np.pi, closed=True):
    a, b, _ = frame(d, ref)
    ts = np.linspace(a0, a1, n, endpoint=not closed)
    return np.array([np.asarray(c, float) + a * np.cos(t) * ra + b * np.sin(t) * rb for t in ts])


def loft(rings, closed=True, cap0=False, cap1=False, **kw):
    rings = [np.asarray(r, float) for r in rings]
    n = len(rings[0])
    v = np.concatenate(rings)
    f = []
    m = n if closed else n - 1
    for i in range(len(rings) - 1):
        for j in range(m):
            a = i * n + j
            b = i * n + (j + 1) % n
            c = a + n
            d = b + n
            f += [[a, b, d], [a, d, c]]
    if cap0:
        k = len(v)
        v = np.vstack([v, rings[0].mean(0)])
        f += [[k, (j + 1) % n, j] for j in range(m)]
    if cap1:
        k = len(v)
        v = np.vstack([v, rings[-1].mean(0)])
        o = (len(rings) - 1) * n
        f += [[k, o + j, o + (j + 1) % n] for j in range(m)]
    return Part(v, f, **kw)


def tube(points, radii, n=14, ref=(0, 0, 1), cap0=False, cap1=False, **kw):
    points = [np.asarray(p, float) for p in points]
    rings = []
    for i, p in enumerate(points):
        d = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
        r = radii[i]
        ra, rb = (r, r) if np.isscalar(r) else r
        rings.append(ring(p, d, ra, rb, n, ref))
    return loft(rings, cap0=cap0, cap1=cap1, **kw)


def hull(points, **kw):
    h = trimesh.convex.convex_hull(np.asarray(points, float))
    kw.setdefault('smooth', False)
    return Part(h.vertices, h.faces, **kw)


def box(c, size, x=(1, 0, 0), y=(0, 1, 0), bevel=0.0, **kw):
    x = unit(x)
    y = unit(np.asarray(y, float) - x * (x @ np.asarray(y, float)))
    z = np.cross(x, y)
    hx, hy, hz = np.asarray(size, float) / 2
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                if bevel > 0:
                    for k in range(3):
                        o = [hx, hy, hz]
                        o[k] -= bevel
                        o2 = [o[i] - (bevel if i != k else 0) * 0 for i in range(3)]
                        pts.append(np.asarray(c, float) + x * sx * o2[0] + y * sy * o2[1] + z * sz * o2[2])
                else:
                    pts.append(np.asarray(c, float) + x * sx * hx + y * sy * hy + z * sz * hz)
    return hull(pts, **kw)


def ellipsoid(c, axes, nlon=20, nlat=12, squash=None, **kw):
    """Whole ellipsoid. squash(p_unit) may reshape unit-sphere points."""
    c = np.asarray(c, float)
    axes = np.asarray(axes, float)
    v = []
    for i in range(nlat + 1):
        lat = -np.pi / 2 + np.pi * i / nlat
        for j in range(nlon):
            lon = 2 * np.pi * j / nlon
            p = np.array([np.cos(lat) * np.sin(lon), np.sin(lat), np.cos(lat) * np.cos(lon)])
            if squash:
                p = squash(p)
            v.append(c + p * axes)
    f = []
    for i in range(nlat):
        for j in range(nlon):
            a = i * nlon + j
            b = i * nlon + (j + 1) % nlon
            f += [[a, b, b + nlon], [a, b + nlon, a + nlon]]
    return Part(v, f, **kw)


def patch(c, axes, lon, lat_lo, lat_hi, nu=24, nv=8, **kw):
    """A piece of an ellipsoid's surface: the visor screen. lat_lo/lat_hi are
    numbers or functions of longitude."""
    c = np.asarray(c, float)
    axes = np.asarray(axes, float)
    lo = lat_lo if callable(lat_lo) else (lambda t: lat_lo)
    hi = lat_hi if callable(lat_hi) else (lambda t: lat_hi)
    v = []
    for i in range(nv + 1):
        for j in range(nu + 1):
            t = lon[0] + (lon[1] - lon[0]) * j / nu
            a = lo(t) + (hi(t) - lo(t)) * i / nv
            v.append(c + np.array([np.cos(a) * np.sin(t), np.sin(a), np.cos(a) * np.cos(t)]) * axes)
    f = []
    for i in range(nv):
        for j in range(nu):
            a = i * (nu + 1) + j
            f += [[a, a + 1, a + nu + 2], [a, a + nu + 2, a + nu + 1]]
    kw.setdefault('screen', True)
    return Part(v, f, **kw)


def screen_record(c, axes, lon, lat_lo, lat_hi, samples=33):
    lo = lat_lo if callable(lat_lo) else (lambda t: lat_lo)
    hi = lat_hi if callable(lat_hi) else (lambda t: lat_hi)
    ts = np.linspace(lon[0], lon[1], samples)
    axes = np.asarray(axes, float)
    mid = (lo(0) + hi(0)) / 2
    width = 2 * axes[0] * np.sin(min(abs(lon[1]), np.pi / 2)) * np.cos(mid)
    height = axes[1] * (np.sin(hi(0)) - np.sin(lo(0)))
    return {'shell': {
        'joint': JOINT_OF['Head'], 'kind': 'ellipsoid',
        'centre': [round(float(x), 6) for x in c], 'axes': [round(float(x), 6) for x in axes],
        'box': [round(float(width), 6), round(float(height), 6), 0, 0],
        'band': {'lon': [float(lon[0]), float(lon[1])],
                 'bottom': [round(float(lo(t)), 6) for t in ts], 'top': [round(float(hi(t)), 6) for t in ts]}}}


# ---------- weights ----------
_refs = {}


def _ref(name):
    if name not in _refs:
        d = json.load(open(os.path.join(REF, name + '.json')))
        P = np.array(d['P']).reshape(-1, 3)
        J = np.array(d['J'], int).reshape(-1, 4)
        Wt = np.array(d['Wt']).reshape(-1, 4)
        dense = np.zeros((len(P), len(JOINT_NAMES)))
        for k in range(4):
            idx = np.array([JOINT_OF[d['names'][j]] for j in J[:, k]])
            np.add.at(dense, (np.arange(len(P)), idx), Wt[:, k])
        _refs[name] = (cKDTree(P), dense)
    return _refs[name]


def weights_for(part):
    n = len(part.v)
    dense = np.zeros((n, len(JOINT_NAMES)))
    w = part.weight
    if isinstance(w, dict):
        for k, x in w.items():
            dense[:, JOINT_OF[k]] = x
    elif w.startswith('ref:'):
        tree, src = _ref(w[4:])
        dist, idx = tree.query(part.v, k=6)
        inv = 1.0 / (dist + 0.004) ** 2
        inv /= inv.sum(1, keepdims=True)
        dense = np.einsum('nk,nkj->nj', inv, src[idx])
    else:
        dense[:, JOINT_OF[w]] = 1
    top = np.argsort(-dense, axis=1)[:, :4]
    wt = np.take_along_axis(dense, top, 1)
    wt[wt < 0.02] = 0
    wt /= wt.sum(1, keepdims=True)
    return top, wt


def ink_colour(i):
    return [((i * 37 + 11) % 256) / 255, ((i * 91 + 60) % 256) / 255, ((i * 151 + 130) % 256) / 255]


# ---------- writing ----------
def build(parts):
    P, N, C, I, S, J, Wt, F = [], [], [], [], [], [], [], []
    base = 0
    auto = 1
    for p in parts:
        ink = p.ink
        if ink is None:
            ink = 1000 + auto
            auto += 1
        m = trimesh.Trimesh(p.v, p.f, process=False)
        if p.smooth:
            v, f, n = m.vertices, m.faces, m.vertex_normals
            src = np.arange(len(v))
        else:
            v = m.vertices[m.faces].reshape(-1, 3)
            n = np.repeat(m.face_normals, 3, axis=0)
            f = np.arange(len(v)).reshape(-1, 3)
            src = m.faces.reshape(-1)
        j, w = weights_for(p)
        P.append(v)
        N.append(n)
        C.append(np.full(len(v), p.col))
        I.append(np.tile(ink_colour(ink), (len(v), 1)))
        S.append(np.full(len(v), 1.0 if p.screen else 0.0))
        J.append(j[src])
        Wt.append(w[src])
        F.append(f + base)
        base += len(v)
    cat = np.concatenate
    return dict(P=cat(P), N=cat(N), C=cat(C), I=cat(I), S=cat(S), J=cat(J), W=cat(Wt), F=cat(F))


def write_glb(path, parts, name, extras=None):
    d = build(parts)
    n = len(d['P'])
    # Start from the rider file's own nodes and skin, so joint order and
    # inverse bind matrices are exactly the mirror's.
    j = json.loads(json.dumps(RJ))
    ibm_acc = j['accessors'][SKIN['inverseBindMatrices']]
    bv = j['bufferViews'][ibm_acc['bufferView']]
    ibm = RBIN[bv['byteOffset']:bv['byteOffset'] + bv['byteLength']]
    chunks, views, accs = [], [], []

    def add(data, ctype, atype, target=None, minmax=False):
        raw = data.tobytes()
        off = sum(len(c) for c in chunks)
        chunks.append(raw + b'\0' * ((4 - len(raw) % 4) % 4))
        view = {'buffer': 0, 'byteOffset': off, 'byteLength': len(raw)}
        if target:
            view['target'] = target
        views.append(view)
        a = {'bufferView': len(views) - 1, 'componentType': ctype, 'count': len(data), 'type': atype}
        if minmax:
            a['min'] = [float(x) for x in data.min(0)]
            a['max'] = [float(x) for x in data.max(0)]
        accs.append(a)
        return len(accs) - 1

    a_ibm = add(np.frombuffer(ibm, np.float32).reshape(-1, 16), 5126, 'MAT4')
    uv = np.zeros((n, 2), np.float32)
    uv[:, 0] = d['C']
    attrs = {
        'POSITION': add(d['P'].astype(np.float32), 5126, 'VEC3', 34962, True),
        'NORMAL': add(d['N'].astype(np.float32), 5126, 'VEC3', 34962),
        'TEXCOORD_0': add(uv, 5126, 'VEC2', 34962),
        '_INKID': add(d['I'].astype(np.float32), 5126, 'VEC3', 34962),
        '_SCREEN': add(d['S'].astype(np.float32), 5126, 'SCALAR', 34962),
        'JOINTS_0': add(d['J'].astype(np.uint16), 5123, 'VEC4', 34962),
        'WEIGHTS_0': add(d['W'].astype(np.float32), 5126, 'VEC4', 34962),
    }
    idx = add(d['F'].astype(np.uint32).reshape(-1), 5125, 'SCALAR', 34963)
    j['accessors'] = accs
    j['bufferViews'] = views
    blob = b''.join(chunks)
    j['buffers'] = [{'byteLength': len(blob)}]
    j['skins'][0]['inverseBindMatrices'] = a_ibm
    j['materials'] = [{'name': 'own', 'doubleSided': True}]
    j['meshes'] = [{'name': name, 'primitives': [{'attributes': attrs, 'indices': idx, 'material': 0, 'mode': 4}],
                    'extras': dict(extras or {}, madeBy='lab/tools/make_own.py')}]
    for node in j['nodes']:
        if 'mesh' in node:
            node['name'] = name
    j['asset'] = {'version': '2.0', 'generator': 'skateworld-mirror lab/tools/ownkit.py'}
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\0' + blob
    open(path, 'wb').write(out)
    return {'verts': n, 'tris': len(d['F']), 'bytes': len(out)}
