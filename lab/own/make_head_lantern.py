"""Builds lab/own/head_lantern.glb: our own head piece for the rider.

Own design (a lantern with a wrap-around visor, two eye studs, side bolts
and a carry handle). No part of the game's head models is used; only the
rest position of the rider's Head joint, so the piece can sit on it.

Run:  ~/workspace/tools/py3d/bin/python make_head_lantern.py
"""
import numpy as np
import trimesh
from trimesh.creation import revolve, cylinder, icosphere

# Rest transform of the rider's Head joint (world space, metres), read
# from rider.glb. The piece is modelled standing in the world, then moved
# into the joint's own space so it can simply be added to the joint.
HEAD = np.array([
    [1.0, 0.0, 0.0, 0.0],
    [0.0, 0.9884, -0.1516, 1.2284],
    [0.0, 0.1516, 0.9884, -0.0261],
    [0.0, 0.0, 0.0, 1.0],
])

CREAM, TEAL, DARK, AMBER, RUST, STEEL = '#efe3c4', '#2f7f86', '#1d232c', '#ffb23a', '#d9603a', '#59626e'


def linear_rgba(hex_):
    c = np.array([int(hex_[i:i + 2], 16) for i in (1, 3, 5)]) / 255.0
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return np.append(np.round(lin * 255), 255).astype(np.uint8)


def tint(mesh, hex_):
    mesh.visual = trimesh.visual.ColorVisuals(mesh, vertex_colors=np.tile(linear_rgba(hex_), (len(mesh.vertices), 1)))
    return mesh


Z_TO_Y = trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0])  # (x, y, z) -> (x, z, -y)


def lathe(profile, sections=28, angle=None):
    """Spin a (radius, height) outline round the up axis."""
    m = revolve(np.array(profile, dtype=float), sections=sections, angle=angle) if angle else revolve(np.array(profile, dtype=float), sections=sections)
    m.apply_transform(Z_TO_Y)
    return m


def place(mesh, x=0.0, y=0.0, z=0.0):
    mesh.apply_translation([x, y, z])
    return mesh


CX, CZ = 0.0, -0.02  # the head sits a little behind the neck line
parts = []

# neck and collar
parts.append(tint(place(lathe([(0, 1.08), (0.052, 1.08), (0.052, 1.225), (0, 1.225)], 16), CX, 0, CZ), STEEL))
parts.append(tint(place(lathe([(0, 1.205), (0.095, 1.205), (0.105, 1.222), (0.095, 1.24), (0, 1.24)], 20), CX, 0, CZ), TEAL))

# lantern body: base cap, glass, top cap
parts.append(tint(place(lathe([(0, 1.235), (0.12, 1.235), (0.168, 1.268), (0.176, 1.30), (0, 1.30)]), CX, 0, CZ), TEAL))
parts.append(tint(place(lathe([(0, 1.30), (0.170, 1.30), (0.170, 1.455), (0, 1.455)]), CX, 0, CZ), CREAM))
parts.append(tint(place(lathe([(0, 1.455), (0.176, 1.455), (0.168, 1.487), (0.118, 1.522), (0.05, 1.535), (0, 1.535)]), CX, 0, CZ), TEAL))

# visor: a dark band round the front 210 degrees (front is +Z)
visor = revolve(np.array([(0.168, 1.325), (0.181, 1.335), (0.181, 1.42), (0.168, 1.43)], dtype=float), sections=22, angle=np.radians(210))
visor.apply_transform(trimesh.transformations.rotation_matrix(np.radians(-15), [0, 0, 1]))  # centre the arc on +Y before the flip
visor.apply_transform(Z_TO_Y)
visor.apply_transform(trimesh.transformations.rotation_matrix(np.pi, [0, 1, 0]))  # -Z -> +Z
parts.append(tint(place(visor, CX, 0, CZ), DARK))

# eye studs on the visor
for sx in (-1, 1):
    eye = icosphere(subdivisions=2, radius=0.026)
    eye.apply_scale([1.0, 1.25, 0.45])
    parts.append(tint(place(eye, CX + sx * 0.062, 1.378, CZ + 0.172), AMBER))

# side bolts
for sx in (-1, 1):
    bolt = cylinder(radius=0.036, height=0.034, sections=14)
    bolt.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [0, 1, 0]))
    parts.append(tint(place(bolt, CX + sx * 0.176, 1.378, CZ), RUST))

# carry handle: half a ring standing on the top cap (a small round
# outline spun half way round, left standing in the X-Y plane)
tube = [(0.068 + 0.011 * np.cos(t), 0.011 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 9)]
handle = revolve(np.array(tube, dtype=float), sections=14, angle=np.pi)
parts.append(tint(place(handle, CX, 1.526, CZ), STEEL))

head = trimesh.util.concatenate(parts)
head.merge_vertices(merge_tex=False, merge_norm=False)
world_bounds = head.bounds.copy()
head.apply_transform(np.linalg.inv(HEAD))
head = head.smooth_shaded  # split sharp edges so facets stay crisp
_ = head.vertex_normals
head.metadata['name'] = 'Head_Lantern_own'
out = trimesh.Scene()
out.add_geometry(head, node_name='Head_Lantern_own', geom_name='Head_Lantern_own')
data = out.export(file_type='glb', include_normals=True)
open('head_lantern.glb', 'wb').write(data)
print('world bounds', np.round(world_bounds, 3).tolist())
print('triangles', len(head.faces), 'vertices', len(head.vertices), 'bytes', len(data))
