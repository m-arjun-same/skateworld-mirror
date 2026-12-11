# Makes every piece marked "(own)" in the lab, and lab/own/own.json.
# Own designs, built from code: nothing here is taken from the mirror's
# meshes except skin weights copied from the nearest vertices of their
# pieces (so our clothes bend the way theirs do) and the skeleton itself.
#
#   ~/workspace/tools/py3d/bin/python lab/tools/make_own.py
#
# Rest pose: metres, +Y up, the rider faces +Z, its left side is +X.
import json, os
import numpy as np
from ownkit import (Part, ring, loft, tube, hull, box, ellipsoid, patch, screen_record, write_glb,
                    jpos, jaxis, unit, LAB)

OUT = os.path.join(LAB, 'own')
os.makedirs(OUT, exist_ok=True)
A = np.array
report = {}


def both(parts):
    return parts + [p.mirrored() for p in parts]


def save(file, parts, name):
    report[file] = write_glb(os.path.join(OUT, file), parts, name)
    return 'own/' + file


def neck(col=4, ring_col=3):
    """Neck column and seat ring shared by every mask, so a mask sits down
    into the collar instead of perching on a post."""
    return [
        tube([(0, 1.095, -0.047), (0, 1.16, -0.043), (0, 1.225, -0.034), (0, 1.262, -0.03)], [0.047, 0.041, 0.043, 0.05],
             n=12, cap0=True, col=col, weight='ref:spire'),
        tube([(0, 1.232, -0.03), (0, 1.262, -0.028)], [0.085, 0.1], n=14, cap0=True, col=ring_col, weight='Head'),
    ]


EYES = dict(edge=0, glow=2, depth=0.004, tilt=False)

# =====================================================================
# Masks
# =====================================================================
def mask_dome():
    c, ax = A([0, 1.385, -0.012]), A([0.158, 0.168, 0.168])
    lon, lo, hi = (-1.05, 1.05), -0.3, 0.26
    parts = neck()
    parts.append(ellipsoid(c, ax, 24, 14, col=0, ink=1, weight='Head'))
    parts.append(patch(c, ax * 1.014, lon, lo, hi, col=5, ink=2, weight='Head'))
    # raised rim above and below the visor
    for k, lat in enumerate((lo - 0.05, hi + 0.05)):
        pts = [c + A([np.cos(lat) * np.sin(t), np.sin(lat), np.cos(lat) * np.cos(t)]) * ax * 1.02 for t in np.linspace(-1.15, 1.15, 18)]
        parts.append(tube(pts, [0.011] * len(pts), n=6, cap0=True, cap1=True, col=2, ink=3 + k, weight='Head'))
    # low keel over the top, front to back
    keel = []
    for t in np.linspace(0.55, 2.7, 9):
        p = c + A([0, np.sin(t), np.cos(t)]) * ax
        up = unit(A([0, np.sin(t), np.cos(t)]) / ax)
        keel += [p + A([0.014, 0, 0]), p - A([0.014, 0, 0]), p + up * 0.038 + A([0.004, 0, 0]), p + up * 0.038 - A([0.004, 0, 0])]
    for i in range(0, len(keel) - 4, 4):
        parts.append(hull(keel[i:i + 8], col=1, ink=6, weight='Head'))
    # round ear caps with a small stub aerial on the left
    ear = [tube([(0.148, 1.375, -0.02), (0.184, 1.375, -0.02)], [0.062, 0.056], n=14, ref=(0, 1, 0), cap1=True, col=1, ink=7, weight='Head'),
           tube([(0.184, 1.375, -0.02), (0.196, 1.375, -0.02)], [0.03, 0.026], n=10, ref=(0, 1, 0), cap1=True, col=2, ink=8, weight='Head')]
    parts += both(ear)
    parts.append(tube([(0.17, 1.42, -0.03), (0.185, 1.52, -0.06), (0.187, 1.6, -0.075)], [0.009, 0.007, 0.006], n=6, cap1=True, col=3, ink=9, weight='Head'))
    parts.append(ellipsoid((0.187, 1.61, -0.076), (0.016, 0.016, 0.016), 8, 6, col=2, ink=10, weight='Head'))
    return parts, screen_record(c, ax * 1.014, lon, lo, hi), dict(EYES, style='dot', colour='#a3f3ff', spacing=0.125, height=0.52, size=0.032)


def mask_slab():
    parts = neck()
    cy = 1.385
    parts.append(box((0, cy, -0.035), (0.41, 0.27, 0.2), col=0, ink=1, weight='Head'))
    # slightly domed screen, like an old monitor
    c, ax = A([0, cy, -0.36]), A([0.5, 0.42, 0.44])
    lon, lo, hi = (-0.34, 0.34), -0.235, 0.235
    parts.append(patch(c, ax, lon, lo, hi, nu=16, nv=8, col=5, ink=2, weight='Head'))
    # bezel
    for k, (cc, sz) in enumerate([((0, cy + 0.118, 0.066), (0.4, 0.03, 0.03)), ((0, cy - 0.118, 0.066), (0.4, 0.03, 0.03)),
                                  ((0.186, cy, 0.066), (0.03, 0.21, 0.03)), ((-0.186, cy, 0.066), (0.03, 0.21, 0.03))]):
        parts.append(box(cc, sz, col=1, ink=3 + k, weight='Head'))
    # carry handle on top
    arch = [(-0.11, cy + 0.13, -0.04), (-0.11, cy + 0.185, -0.04), (-0.07, cy + 0.215, -0.04), (0.07, cy + 0.215, -0.04), (0.11, cy + 0.185, -0.04), (0.11, cy + 0.13, -0.04)]
    parts.append(tube(arch, [0.016] * 6, n=8, ref=(0, 0, 1), col=2, ink=8, weight='Head'))
    # side bolts and a jaw plate
    parts += both([tube([(0.2, cy - 0.03, -0.04), (0.238, cy - 0.03, -0.04)], [0.045, 0.04], n=8, ref=(0, 1, 0), cap1=True, col=3, ink=9, smooth=False, weight='Head')])
    parts.append(box((0, cy - 0.15, 0.0), (0.2, 0.045, 0.13), col=3, ink=11, weight='Head'))
    parts.append(box((0.12, cy - 0.082, 0.07), (0.05, 0.012, 0.012), col=2, ink=12, weight='Head'))
    return parts, screen_record(c, ax, lon, lo, hi), dict(EYES, style='bars', colour='#fff2a3', spacing=0.15, height=0.5, size=0.04)


def faceted(c, ax, nlon, nlat, shape, **kw):
    p = ellipsoid(c, ax, nlon, nlat, squash=shape, **kw)
    p.smooth = False
    return p


def mask_crest():
    c, ax = A([0, 1.375, -0.03]), A([0.14, 0.158, 0.2])
    lon, lo, hi = (-0.95, 0.95), -0.2, 0.24

    def wedge(p):  # narrower towards the front and the chin
        k = 1 - 0.28 * max(p[2], 0) - 0.22 * max(-p[1], 0)
        return A([p[0] * k, p[1], p[2]])

    parts = neck()
    parts.append(faceted(c, ax, 10, 6, wedge, col=0, ink=1, weight='Head'))
    parts.append(patch(c, ax * A([1.0, 1.02, 1.02]), lon, lo, hi, col=5, ink=2, weight='Head'))
    # one tall blade from brow to nape
    blade = []
    prof = [(0.5, 0.0), (0.85, 0.11), (1.3, 0.19), (1.8, 0.2), (2.3, 0.15), (2.75, 0.05)]
    for t, h in prof:
        base = c + A([0, np.sin(t), np.cos(t)]) * ax * 0.97
        up = unit(A([0, np.sin(t) + 0.25, np.cos(t) - 0.35]))
        blade.append((base, base + up * h))
    for i in range(len(blade) - 1):
        (b0, t0), (b1, t1) = blade[i], blade[i + 1]
        pts = [b0 + A([0.016, 0, 0]), b0 - A([0.016, 0, 0]), b1 + A([0.016, 0, 0]), b1 - A([0.016, 0, 0]),
               t0 + A([0.003, 0, 0]), t0 - A([0.003, 0, 0]), t1 + A([0.003, 0, 0]), t1 - A([0.003, 0, 0])]
        parts.append(hull(pts, col=2, ink=5, weight='Head'))
    # swept cheek vanes and a chin guard
    vane = hull([(0.125, 1.33, 0.03), (0.135, 1.42, -0.02), (0.19, 1.4, -0.2), (0.17, 1.33, -0.17), (0.115, 1.36, -0.05)], col=1, ink=6, weight='Head')
    parts += both([vane])
    parts.append(hull([(-0.07, 1.27, 0.1), (0.07, 1.27, 0.1), (0, 1.235, 0.165), (-0.05, 1.3, 0.14), (0.05, 1.3, 0.14), (0, 1.25, 0.06)], col=3, ink=8, weight='Head'))
    return parts, screen_record(c, ax * A([1.0, 1.02, 1.02]), lon, lo, hi), dict(EYES, style='happy', colour='#ffd08a', spacing=0.115, height=0.5, size=0.03)


def mask_facet():
    """Angular mask with slit eyes and a jaw filter. Our own take on a
    masked night runner; no existing character's markings."""
    c, ax = A([0, 1.38, -0.02]), A([0.148, 0.172, 0.172])
    lon, lo, hi = (-0.9, 0.9), 0.0, 0.17

    def taper(p):  # pointed chin, flat crown
        k = 1 - 0.42 * max(-p[1], 0) ** 1.3
        return A([p[0] * k, min(p[1], 0.86), p[2] * (1 - 0.25 * max(-p[1], 0))])

    parts = neck(col=4, ring_col=0)
    parts.append(faceted(c, ax, 8, 5, taper, col=0, ink=1, weight='Head'))
    parts.append(patch(c, ax * 1.02, lon, lo, hi, nu=20, nv=3, col=5, ink=2, weight='Head'))
    # heavy brow plates angled down towards the nose
    brow = hull([(0.0, 1.425, 0.176), (0.075, 1.44, 0.158), (0.15, 1.455, 0.07), (0.158, 1.49, 0.03), (0.07, 1.5, 0.13), (0.0, 1.47, 0.165)], col=1, ink=3, weight='Head')
    parts += both([brow])
    # cheek plates below the slits, with a bright edge
    cheek = hull([(0.02, 1.375, 0.178), (0.13, 1.385, 0.105), (0.15, 1.34, 0.05), (0.085, 1.29, 0.125), (0.02, 1.31, 0.165)], col=1, ink=5, weight='Head')
    edge = hull([(0.02, 1.378, 0.182), (0.13, 1.388, 0.109), (0.135, 1.376, 0.106), (0.02, 1.366, 0.182)], col=2, ink=7, weight='Head')
    parts += both([cheek, edge])
    # two swept-back blades from the temples
    fin = hull([(0.14, 1.47, 0.0), (0.155, 1.43, -0.04), (0.215, 1.56, -0.22), (0.2, 1.5, -0.2), (0.15, 1.5, -0.05)], col=2, ink=9, weight='Head')
    parts += both([fin])
    # crown ridge
    parts.append(hull([(0, 1.53, 0.1), (0.02, 1.545, 0.0), (-0.02, 1.545, 0.0), (0, 1.59, -0.1), (0, 1.52, -0.17), (0.018, 1.53, -0.1), (-0.018, 1.53, -0.1)], col=1, ink=11, weight='Head'))
    # jaw filter: snout block, grille bars and two side canisters
    parts.append(hull([(-0.05, 1.3, 0.15), (0.05, 1.3, 0.15), (-0.04, 1.235, 0.14), (0.04, 1.235, 0.14), (-0.035, 1.29, 0.205), (0.035, 1.29, 0.205), (-0.03, 1.245, 0.195), (0.03, 1.245, 0.195)], col=3, ink=12, weight='Head'))
    for k, y in enumerate((1.283, 1.268, 1.253)):
        parts.append(box((0, y, 0.203), (0.05, 0.006, 0.01), col=0, ink=13 + k, weight='Head'))
    can = [tube([(0.05, 1.262, 0.15), (0.105, 1.25, 0.12)], [0.034, 0.034], n=10, ref=(0, 1, 0), col=3, ink=16, weight='Head'),
           tube([(0.105, 1.25, 0.12), (0.118, 1.247, 0.113)], [0.036, 0.03], n=10, ref=(0, 1, 0), cap1=True, col=2, ink=17, weight='Head')]
    parts += both(can)
    return parts, screen_record(c, ax * 1.02, lon, lo, hi), dict(EYES, style='line', colour='#ff5fb0', spacing=0.128, height=0.5, size=0.03, tilt=True, glow=2.5)


# =====================================================================
# Clothes (skinned by copying weights from the nearest mirror vertices)
# =====================================================================
SH, EL, WR = A([0.15, 1.085, -0.042]), jpos('Arm_LowerL'), jpos('HandL')
HAND_DIR = unit(jaxis('HandL', 1))
HIP, KNEE, ANK = jpos('Leg_UpperL'), jpos('Leg_LowerL'), jpos('footL')


def torso_rings(y0, y1, grow=0.0, a0=0.0, a1=2 * np.pi, closed=True, n=20):
    prof = [  # y, half width, half depth, centre z
        (0.835, 0.150, 0.112, -0.004), (0.90, 0.158, 0.118, -0.008), (0.97, 0.166, 0.124, -0.016), (1.04, 0.174, 0.128, -0.026),
        (1.095, 0.170, 0.122, -0.034), (1.135, 0.135, 0.105, -0.038), (1.165, 0.078, 0.074, -0.042)]
    ys = [p[0] for p in prof]
    out = []
    for y in [y0] + [p[0] for p in prof if y0 < p[0] < y1] + [y1]:
        rx, rz, cz = (np.interp(y, ys, [p[k] for p in prof]) for k in (1, 2, 3))
        # angle 0 is the front (+Z); the ring runs round the body
        ts = np.linspace(a0, a1, n, endpoint=not closed)
        out.append(A([[np.sin(t) * (rx + grow), y, cz + np.cos(t) * (rz + grow)] for t in ts]))
    return out


def hand(ref, col=4, dark=5):
    """Blocky robot mitt: palm, three fingers, thumb."""
    d = HAND_DIR
    side = unit(np.cross(d, (0, 0, 1)))
    fwd = np.cross(side, d)
    parts = [box(WR + d * 0.035, (0.066, 0.08, 0.05), x=fwd, y=d, col=col, ink=40, weight=ref)]
    for k, o in enumerate((-0.024, 0.0, 0.024)):
        parts.append(box(WR + d * 0.105 + fwd * o + side * 0.004, (0.019, 0.07, 0.026), x=fwd, y=d + side * 0.25, col=dark if k == 1 else col, ink=41 + k, weight=ref))
    parts.append(box(WR + d * 0.06 + fwd * 0.045, (0.02, 0.055, 0.024), x=fwd, y=d + fwd * 0.6, col=dark, ink=44, weight=ref))
    parts.append(tube([WR - d * 0.02, WR + d * 0.012], [0.03, 0.03], n=8, cap0=True, col=dark, ink=45, weight=ref))
    return parts


def sleeve(ref, col, cuff, r=(0.066, 0.058, 0.052), stripe=None):
    end = WR - unit(WR - EL) * 0.02
    mid1, mid2 = SH + (EL - SH) * 0.5, EL + (end - EL) * 0.5
    parts = [tube([SH - unit(EL - SH) * 0.03, mid1, EL, mid2, end], [r[0] * 1.05, r[0], r[1], (r[1] + r[2]) / 2, r[2]], n=12, cap0=True, col=col, ink=30, weight=ref),
             tube([end - unit(WR - EL) * 0.012, end + unit(WR - EL) * 0.022], [r[2] + 0.007, r[2] + 0.004], n=12, cap1=True, col=cuff, ink=31, weight=ref)]
    if stripe is not None:
        p = SH + (EL - SH) * 0.45
        parts.append(tube([p, p + unit(EL - SH) * 0.03], [r[0] + 0.004, r[0] + 0.003], n=12, col=stripe, ink=32, weight=ref))
    return parts


def top_panel():
    """Panel jacket: closed work jacket with a chest plate, shoulder caps
    and a back unit. Colours: 0 main, 1 panel, 2 accent, 3 trim, 4 robot
    grey, 5 robot dark."""
    ref = 'ref:hoodie'
    parts = [loft(torso_rings(0.84, 1.165), cap0=True, col=0, ink=1, weight=ref)]
    parts.append(loft(torso_rings(0.835, 0.875, grow=0.008), col=3, ink=2, weight=ref))  # hem band
    parts.append(loft(torso_rings(1.14, 1.19, grow=0.012), col=3, ink=3, weight=ref))  # collar band
    parts.append(loft(torso_rings(0.99, 1.1, grow=0.007, a0=-0.62, a1=0.62, closed=False, n=9), closed=False, col=1, ink=4, weight=ref))  # chest plate
    parts.append(loft(torso_rings(0.9, 0.955, grow=0.006, a0=0.25, a1=0.75, closed=False, n=5), closed=False, col=2, ink=5, weight=ref))  # pocket tab
    parts.append(box((0, 1.0, -0.165), (0.2, 0.2, 0.06), col=1, ink=6, weight=ref))  # back unit
    parts.append(box((0, 1.0, -0.2), (0.1, 0.1, 0.02), col=2, ink=7, weight=ref))
    parts.append(box((0, 1.0, 0.118), (0.014, 0.3, 0.012), col=3, ink=8, weight=ref))  # front fastening
    arm = sleeve(ref, 0, 3, stripe=2)
    arm.append(hull([SH + A([-0.03, 0.045, 0.06]), SH + A([-0.03, 0.045, -0.06]), SH + A([0.075, 0.01, 0.065]), SH + A([0.075, 0.01, -0.065]),
                     SH + A([0.085, -0.045, 0.05]), SH + A([0.085, -0.045, -0.05]), SH + A([0.0, 0.065, 0.0])], col=1, ink=33, weight=ref))
    arm += hand(ref)
    return parts + both(arm)


def top_bomber():
    """Cropped bomber, open at the front over a dark torso with a bright
    chest panel and two straps. Colours: 0 jacket, 1 torso, 2 accent,
    3 rib trim, 4 robot grey, 5 robot dark."""
    ref = 'ref:jacket'
    gap = 0.42  # half-angle of the front opening
    parts = [loft(torso_rings(0.84, 1.165, grow=-0.012), cap0=True, col=1, ink=1, weight=ref)]  # inner torso
    parts.append(loft(torso_rings(1.0, 1.085, grow=-0.006, a0=-0.3, a1=0.3, closed=False, n=7), closed=False, col=2, ink=2, weight=ref))  # chest panel
    parts.append(loft(torso_rings(0.9, 0.93, grow=-0.007, a0=-0.5, a1=0.5, closed=False, n=7), closed=False, col=3, ink=3, weight=ref))  # belt line
    parts.append(loft(torso_rings(0.985, 1.15, grow=0.012, a0=gap, a1=2 * np.pi - gap, closed=False, n=22), closed=False, col=0, ink=4, weight=ref))  # jacket body
    parts.append(loft(torso_rings(0.955, 0.992, grow=0.018, a0=gap, a1=2 * np.pi - gap, closed=False, n=22), closed=False, col=3, ink=5, weight=ref))  # rib hem
    # lapel edges down both sides of the opening
    for s in (1, -1):
        edge = [r[0 if s == 1 else -1] for r in torso_rings(0.985, 1.15, grow=0.016, a0=gap, a1=2 * np.pi - gap, closed=False, n=22)]
        parts.append(tube(edge, [0.012] * len(edge), n=6, cap0=True, cap1=True, col=2, ink=6 if s == 1 else 7, weight=ref))
    # straps with buckles across the opening
    for k, y in enumerate((1.115, 0.965)):
        z = 0.105 if k == 0 else 0.118
        parts.append(box((0, y, z), (0.15, 0.022, 0.012), col=3, ink=8 + k, weight=ref))
        parts.append(box((0.03, y, z + 0.006), (0.03, 0.032, 0.012), col=4, ink=10 + k, weight=ref))
    arm = sleeve(ref, 0, 3, r=(0.07, 0.062, 0.054), stripe=2)
    arm.append(tube([SH + (EL - SH) * 0.72, SH + (EL - SH) * 0.8], [0.068, 0.067], n=12, col=2, ink=34, weight=ref))
    arm += hand(ref)
    return parts + both(arm)


def bottom_cargo():
    """Cargo trousers. Colours: 0 main, 1 pockets and pads, 2 accent,
    3 belt and cuffs, 4 robot grey."""
    ref = 'ref:baggy'
    hips = [A([[np.sin(t) * rx, y, cz + np.cos(t) * rz] for t in np.linspace(0, 2 * np.pi, 20, endpoint=False)])
            for y, rx, rz, cz in [(0.865, 0.148, 0.108, -0.004), (0.81, 0.168, 0.122, -0.006), (0.75, 0.176, 0.126, -0.008), (0.7, 0.165, 0.118, -0.008)]]
    parts = [loft(hips, cap0=True, cap1=True, col=0, ink=1, weight=ref)]
    parts.append(loft([h * A([1.05, 1, 1.06]) + A([0, 0, 0]) for h in [hips[0] + A([0, 0.004, 0]), hips[0] - A([0, 0.028, 0])]], col=3, ink=2, weight=ref))  # belt
    parts.append(box((0, 0.85, 0.118), (0.05, 0.036, 0.014), col=2, ink=3, weight=ref))  # buckle
    cuff = ANK + A([0, 0.05, 0.0])
    leg = [tube([HIP + A([0.03, -0.03, 0]), HIP + (KNEE - HIP) * 0.45 + A([0.012, 0, 0]), KNEE, KNEE + (cuff - KNEE) * 0.55, cuff],
                [(0.092, 0.1), 0.088, 0.078, 0.074, 0.07], n=14, col=0, ink=20, weight=ref),
           tube([cuff + A([0, 0.012, 0]), cuff - A([0, 0.03, 0])], [0.076, 0.07], n=14, cap1=True, col=3, ink=21, weight=ref)]
    p = HIP + (KNEE - HIP) * 0.52
    leg.append(box(p + A([0.086, 0, 0.0]), (0.04, 0.125, 0.11), col=1, ink=22, weight=ref))  # cargo pocket
    leg.append(box(p + A([0.09, 0.048, 0.0]), (0.046, 0.034, 0.118), col=2, ink=23, weight=ref))  # flap
    leg.append(hull([KNEE + A([-0.05, 0.05, 0.07]), KNEE + A([0.05, 0.05, 0.07]), KNEE + A([-0.045, -0.06, 0.065]), KNEE + A([0.045, -0.06, 0.065]),
                     KNEE + A([0, 0.0, 0.098]), KNEE + A([-0.05, 0, 0.04]), KNEE + A([0.05, 0, 0.04])], col=1, ink=24, weight=ref))  # knee pad
    return parts + both(leg)


def feet_block():
    """Block boots: thick stepped sole, toe cap, strap, tall cuff.
    Colours: 0 upper, 1 sole, 2 accent, 3 toe cap and strap, 4 cuff."""
    ref = 'ref:boots'
    x = ANK[0]

    def outline(y, w, z0, z1, round_toe=0.035):
        return [(x - w, y, z0), (x + w, y, z0), (x - w, y, z1 - round_toe), (x + w, y, z1 - round_toe), (x - w * 0.6, y, z1), (x + w * 0.6, y, z1)]

    foot = [hull(outline(0.0, 0.062, -0.15, 0.215) + outline(0.042, 0.064, -0.155, 0.22), col=1, ink=50, weight=ref),
            hull(outline(0.042, 0.058, -0.14, 0.2) + outline(0.052, 0.058, -0.14, 0.2), col=2, ink=51, weight=ref),
            hull(outline(0.052, 0.056, -0.135, 0.19) + outline(0.115, 0.05, -0.125, 0.04, 0.02) + outline(0.09, 0.05, -0.12, 0.16), col=0, ink=52, weight=ref),
            hull(outline(0.052, 0.058, 0.1, 0.2) + outline(0.098, 0.05, 0.11, 0.185, 0.03), col=3, ink=53, weight=ref),
            tube([(x, 0.105, -0.055), (x, 0.2, -0.06), (x, 0.262, -0.062)], [(0.056, 0.066), (0.054, 0.062), (0.06, 0.068)], n=12, col=0, ink=54, weight=ref),
            tube([(x, 0.25, -0.062), (x, 0.285, -0.062)], [(0.064, 0.072), (0.062, 0.07)], n=12, col=4, ink=55, weight=ref),
            box((x, 0.125, 0.02), (0.125, 0.026, 0.05), y=(0, 1, -0.5), col=3, ink=56, weight=ref),
            box((x + 0.058, 0.125, 0.02), (0.016, 0.034, 0.034), y=(0, 1, -0.5), col=2, ink=57, weight=ref),
            box((x, 0.2, -0.128), (0.05, 0.09, 0.012), col=2, ink=58, weight=ref)]
    return both(foot)


# =====================================================================
# Add-ons
# =====================================================================
def collar():
    """Tall flared stand-up collar, open at the front. 0 outside, 1 lining, 2 edge."""
    gap = 0.55

    def rim(y_front, y_back, rx, rz, cz, n=20):
        ts = np.linspace(gap, 2 * np.pi - gap, n)
        return A([[np.sin(t) * rx, y_front + (y_back - y_front) * (1 - np.cos(t)) / 2, cz + np.cos(t) * rz] for t in ts])

    lo, hi = rim(1.13, 1.14, 0.118, 0.1, -0.04), rim(1.265, 1.335, 0.2, 0.172, -0.05)
    mid = rim(1.19, 1.225, 0.15, 0.128, -0.044)
    parts = [loft([lo, mid, hi], closed=False, col=0, ink=1, weight='Chest'),
             loft([lo * A([0.95, 1, 0.95]) + A([0, 0.002, -0.002]), mid * A([0.955, 1, 0.955]) + A([0, 0.002, -0.002]), hi * A([0.965, 1, 0.965]) + A([0, -0.004, -0.002])],
                  closed=False, col=1, ink=2, weight='Chest'),
             tube(list(hi), [0.008] * len(hi), n=5, cap0=True, cap1=True, col=2, ink=3, weight='Chest')]
    for s, k in ((0, 4), (-1, 5)):
        parts.append(tube([lo[s], mid[s], hi[s]], [0.008] * 3, n=5, col=2, ink=k, weight='Chest'))
    return parts


def gauntlets():
    """Chunky forearm armour with a clawed hand shell. 0 plates, 1 dark
    joints, 2 accent, 3 claws."""
    d = unit(WR - EL)
    a = EL + d * 0.025
    b = WR - d * 0.012
    arm = [tube([a, a + (b - a) * 0.5, b], [0.074, 0.08, 0.066], n=6, cap0=True, cap1=True, col=0, ink=1, smooth=False, weight='Arm_LowerL'),
           tube([a + (b - a) * 0.12, a + (b - a) * 0.24], [0.082, 0.084], n=6, col=2, ink=2, smooth=False, weight='Arm_LowerL')]
    out = unit(np.cross(d, (0, 0, 1)))  # points away from the body
    fwd = np.cross(out, d)
    mid = a + (b - a) * 0.6
    arm.append(hull([mid + out * 0.07 - d * 0.07, mid + out * 0.115 - d * 0.02, mid + out * 0.07 + d * 0.06,
                     mid + out * 0.06 + fwd * 0.03, mid + out * 0.06 - fwd * 0.03], col=2, ink=3, weight='Arm_LowerL'))  # fin
    hd = HAND_DIR
    hs = unit(np.cross(hd, (0, 0, 1)))
    hf = np.cross(hs, hd)
    palm = WR + hd * 0.04
    arm.append(box(palm, (0.092, 0.1, 0.07), x=hf, y=hd, col=1, ink=4, weight='HandL'))
    arm.append(box(palm + hs * 0.036 + hd * 0.005, (0.08, 0.075, 0.014), x=hf, y=hd, col=0, ink=5, weight='HandL'))  # back plate
    for k, o in enumerate((-0.034, -0.011, 0.012, 0.035)):
        root = palm + hd * 0.05 + hf * o
        tip = root + hd * 0.115 - hs * 0.03
        arm.append(hull([root + hf * 0.011 + hs * 0.014, root - hf * 0.011 + hs * 0.014, root + hf * 0.011 - hs * 0.014, root - hf * 0.011 - hs * 0.014,
                         root + hd * 0.06 + hs * 0.012 + hf * 0.007, root + hd * 0.06 + hs * 0.012 - hf * 0.007, tip], col=3, ink=6 + k, weight='HandL'))
    return both(arm)


# =====================================================================
WAYS = lambda **kw: [{'name': n, 'colours': [[h, 0] for h in cols]} for n, cols in kw.items()]
GREY, DARK = '#a9aeb8', '#4a515c'

heads = []
for name, file, fn, ways in [
    ('Dome (own)', 'mask_dome.glb', mask_dome, {'Ice': ['#e8eef2', '#3aa6a0', '#ff8a3c', '#2b3138', GREY, '#000000']}),
    ('Slab (own)', 'mask_slab.glb', mask_slab, {'Signal': ['#f2c230', '#2b3138', '#e4572e', '#6d7480', GREY, '#000000']}),
    ('Crest (own)', 'mask_crest.glb', mask_crest, {'Coral': ['#f4e9c2', '#2f6f73', '#ff5a4f', '#3a3d46', GREY, '#000000']}),
    ('Facet mask (own)', 'mask_facet.glb', mask_facet, {'Night pink': ['#17141c', '#5b2a8c', '#ff3fa4', '#8d93a1', '#3a3d46', '#000000']}),
]:
    parts, screen, eyes = fn()
    heads.append({'name': name, 'own': save(file, parts, name), 'ways': WAYS(**ways), 'eyes': eyes, 'screen': screen})

tops = [
    {'name': 'Panel jacket (own)', 'own': save('top_panel.glb', top_panel(), 'Panel jacket'),
     'ways': WAYS(Signal=['#2f6f73', '#f4e9c2', '#ff8a3c', '#23313a', GREY, DARK], Rust=['#a44437', '#e9d8b4', '#2b3a73', '#3a2a26', GREY, DARK],
                  Ice=['#dfe7ee', '#8fb7d9', '#ff5a4f', '#3b4654', GREY, DARK])},
    {'name': 'Crop bomber (own)', 'own': save('top_bomber.glb', top_bomber(), 'Crop bomber'),
     'ways': WAYS(**{'Night pink': ['#5b2a8c', '#1b1820', '#ff3fa4', '#141217', '#8d93a1', '#3a3d46'],
                     'Acid': ['#26303a', '#14181c', '#b6ff3c', '#0f1215', '#8d93a1', '#3a3d46']})},
]
bottoms = [{'name': 'Cargo trousers (own)', 'own': save('bottom_cargo.glb', bottom_cargo(), 'Cargo trousers'),
            'ways': WAYS(Signal=['#23313a', '#2f6f73', '#ff8a3c', '#f4e9c2', GREY], Ice=['#8fb7d9', '#dfe7ee', '#ff5a4f', '#3b4654', GREY],
                         Night=['#1b1820', '#2c2433', '#ff3fa4', '#5b2a8c', GREY])}]
feet = [{'name': 'Block boots (own)', 'own': save('feet_block.glb', feet_block(), 'Block boots'),
         'ways': WAYS(Signal=['#f4e9c2', '#23313a', '#ff8a3c', '#2f6f73', '#23313a'], Rust=['#a44437', '#2a2423', '#e9d8b4', '#2b3a73', '#3a2a26'],
                      Night=['#1b1820', '#0f0d12', '#ff3fa4', '#5b2a8c', '#2c2433'])}]
extras = [
    {'name': 'Collar (own)', 'own': save('extra_collar.glb', collar(), 'Collar'),
     'ways': WAYS(**{'Night pink': ['#5b2a8c', '#ff3fa4', '#141217'], 'Signal': ['#2f6f73', '#ff8a3c', '#23313a']})},
    {'name': 'Gauntlets (own)', 'own': save('extra_gauntlets.glb', gauntlets(), 'Gauntlets'),
     'ways': WAYS(**{'Night pink': ['#8d93a1', '#2a2730', '#ff3fa4', '#c9cdd6'], 'Signal': ['#f2c230', '#2b3138', '#e4572e', '#d9dde3']})},
]
own = {
    'note': 'Made by lab/tools/make_own.py. Own designs; only the skeleton and copied skin weights come from the mirror.',
    'slots': {'head': heads, 'top': tops, 'bottom': bottoms, 'feet': feet, 'extra': extras},
    'extraSets': [
        {'name': 'Collar and gauntlets (own)', 'pieces': [['Collar (own)', 'Night pink'], ['Gauntlets (own)', 'Night pink']]},
        {'name': 'Gauntlets (own)', 'pieces': [['Gauntlets (own)', 'Signal']]},
        {'name': 'Collar (own)', 'pieces': [['Collar (own)', 'Signal']]},
    ],
    # deck colour order as in the game's table: grip, deck, metal, deck edge, trucks, wheels, truck parts, bolts
    'decks': [
        {'name': 'Night pink (own)', 'colours': ['#1b1820', '#ff3fa4', '#a1a1a3', '#5b2a8c', '#606466', '#efe9f7', '#606466', '#a1a1a3']},
        {'name': 'Signal (own)', 'colours': ['#23313a', '#ff8a3c', '#a1a1a3', '#2f6f73', '#606466', '#f4e9c2', '#606466', '#a1a1a3']},
    ],
}
json.dump(own, open(os.path.join(OUT, 'own.json'), 'w'), separators=(',', ':'))
for k, v in report.items():
    print(k, v)
