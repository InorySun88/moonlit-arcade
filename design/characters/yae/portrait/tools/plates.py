"""Render material and clay studies, turnarounds and selected action frames."""
import sys
from math import sin, cos, radians
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import actor, camera, photograph, scene, snap, target
sys.path.pop(0)
(target / "review").mkdir()


def action(frame, yaw, pitch):
    scene.frame_set(frame)
    width, height = 740, 854
    deps = bpy.context.evaluated_depsgraph_get()
    u, v = radians(yaw), radians(pitch)
    right = np.array([cos(u), 0, -sin(u)])
    up = np.array([-sin(u)*sin(v), cos(v), -cos(u)*sin(v)])
    points = []
    for ob in actor.children:
        if (ob.name.startswith("Bell |") and frame > 1881) or len(ob.data.vertices) < 40:
            continue
        verts = ob.evaluated_get(deps).data.vertices
        p = np.empty(len(verts)*3, np.float32)
        verts.foreach_get("co", p)
        points.append(p.reshape(-1, 3)[::9])
    p = np.vstack(points)[:, [0, 2, 1]] * [100, 100, -100]
    x, y = p @ right, p @ up
    center = right * .5 * (x.min() + x.max()) + up * .5 * (y.min() + y.max())
    span = max(np.ptp(y), np.ptp(x) * height / width) * 1.106
    snap(f"act-{frame}", center, span, yaw, pitch, (width, height), 9)


scene.frame_set(1)
photograph("review/Yae")
snap("review/Portrait", (-.52, 154.86, 7.91), 41.64, -4.113, 1.271, (1728, 1728), 36)

shadow = bpy.data.objects['Studio | Shadow']
shadow.hide_render = True

# All three painted expressions use the same white ground and edge light.
scene.frame_set(621)
sky = next(n for n in scene.world.node_tree.nodes if n.type == 'MIX_RGB')
fill, paper = sky.inputs[1:3]
key, rim, edge = (bpy.data.lights[name] for name in ('Paper | Warm key', 'Paper | Sunrise', 'Strip | Shoulder'))
lighting = fill.default_value[:], paper.default_value[:], key.energy, rim.energy, edge.energy
fill.default_value = (.94, .89, .958, 1)
paper.default_value = (1.01 * 2**(-scene.view_settings.exposure),) * 3 + (1,)
key.energy, rim.energy, edge.energy = 123, 16, 0
snap('review/Calm', (.018, 153.649, 7.91), 33.33, -.6, 1.628, (1856, 1856), 48)

# Hold the camera relative to the skull. Keep the actual pose, hair and expression.
def head_pose():
    return actor.matrix_world @ actor.pose.bones['head'].matrix


bpy.context.view_layer.update()
relative = head_pose().inverted() @ camera.matrix_world
for frame, title in [(1281, 'Guard'), (202, 'Smile')]:
    scene.frame_set(frame)
    camera.matrix_world = head_pose() @ relative
    photograph('review/' + title)
fill.default_value, paper.default_value, key.energy, rim.energy, edge.energy = lighting

centers = [
    (1, (-12, 141, -.5), 31.0, [-17, -85, -162], 6),
    (1088, (-14, 137, -5), 37, [-23, -82, -155], 5),
    (1281, (-15, 112, 8), 37, [-19, -81, -158], 8),
    (125, (-30, 104, 26), 36, [26, -56, -115], 5),
    (1023, (-27, 111, 20), 32, [-32, -74, -157], 3),
    (104, (8, 48, 15), 33, [15, 91, 158], 3),
    (1028, (9.61, 64.93, 21.87), 47.42, [17, 86, 158], 2.38),
    (1048, (-9.37, 65.04, 21.84), 47.42, [-19, -83, -155], 2.38),
    (1077, (1.2, 132.1, 29.2), 30.2, [12, 69, 123], 26),
    (1214, (32.1, 117.0, 62.2), 30.6, [-5, -76, 161], -5),
    (1237, (16.7, 113.9, 32.3), 29.7, [4, 69, 125], 4),
    (1293, (-26.87, 91., 53.6), 32.4, [-20, -90, -149], 13),
    (1331, (2., 133.8, 42.7), 32.2, [12, 74, 126], 20)
]
# Oblique rear wrist inspections. Exclude foreground clothing and the head only in these views.
near = camera.data.clip_start
inspection = {1077: (34, near), 1214: (21, 4.613), 1237: (31, 4.631),
              1293: (14, near), 1331: (24, near)}
clay = bpy.data.materials.new("Pearl clay")
surface = clay.node_tree.nodes["Principled BSDF"]
surface.inputs["Base Color"].default_value = (.362, .348, .325, 1)
surface.inputs["Roughness"].default_value = .764
for white in [True, False]:
    bpy.context.view_layer.material_override = clay if white else None
    for frame, center, span, angles, tilt in centers:
        scene.frame_set(frame)
        for j, a in enumerate(angles):
            pitch, camera.data.clip_start = inspection.get(frame, (tilt, near)) if j == 2 else (tilt, near)
            snap(f'join-{int(white)}-{frame}-{j}', center, span, a, pitch, (598, 562), 7)
camera.data.clip_start = near
for white in [False, True]:
    bpy.context.view_layer.material_override = clay if white else None
    for title, frame, center, span, angle, tilt in [
        ('strike', 131.5, (-33.43, 96.82, 29.3), 35.0, -27, -4),
        ('fall', 1099.5, (-4.12, 133.89, 66.29), 31.1, -76, -14),
        ('arc', 1207.5, (17.56, 107.02, 68.74), 30.9, -48, -48),
        ('rise', 1305.375, (1.3, 119.8, 70.63), 30.5, -67, -43),
    ]:
        scene.frame_set(int(frame), subframe=frame % 1)
        snap(f'held-{title}-{int(white)}', center, span, angle, tilt, (688, 688), 9)
for white in [False, True]:
    bpy.context.view_layer.material_override = clay if white else None
    for title, frame, center, span, angle, tilt in [
        ('front', 1, (-6.72, 97.7, 11.33), 51.08, -2, 2),
        ('sleeve', 621, (30.19, 82.4, 8), 61.06, 4, 4),
        ('run', 1034, (40.53, 89.15, 7.14), 34.7, 42, -9),
        ('sweep', 1189, (-17.56, 86.77, 12.86), 56.84, -7, 20),
        ('back', 1461, (-25., 87.82, -3.96), 41, -119, 5),
    ]:
        scene.frame_set(frame)
        snap(f'fold-{title}-{int(white)}', center, span, angle, tilt, (694, 665), 11)
    for frame, center, span, angle, tilt in [
        (621, (0, 86., .9), 49, 4, 3),
        (1028, (-1., 75., 8.), 69, -61, 7),
        (1107, (-7., 71., 14.), 79, -44, 4),
        (1188, (-4., 68., 5.), 79, -31, 8),
    ]:
        scene.frame_set(frame)
        snap(f'stride-{frame}-{int(white)}', center, span, angle, tilt, (728, 610), 10)
bpy.context.view_layer.material_override = None
shadow.hide_render = False

scene.frame_set(621)
for title, angle in [('front', 0), ('profile', -90), ('back', 180)]:
    snap('angle-' + title, (.48, 85.66, 4.02), 181.5, angle, .27, (858, 1287), 12)
snap('macro-stays', (0, 119.63, 4.1), 38.787, -5.46, 8.25, (864, 864), 12)
shadow.hide_render = True
for i, yaw, pitch in [(1203, -32.67, -3.6), (216, 23.78, 5.96)]:
    scene.frame_set(i)
    p = actor.matrix_world @ actor.pose.bones["head"].head
    center = (100*p.x, 100*p.z + 5.242, -100*p.y + 5.012)
    snap(f'face-{i}', center, 39.334, yaw, pitch, (1016, 1016), 16)
shadow.hide_render = False
scene.frame_set(1)
for title, point, scale, angle, tilt in [
    ('clasp', (-1.5, 102.45, -12.3), 35.72, 176.5, 3.17),
    ('ribbon', (29.31, 104.37, 14.5), 28.6, 21.73, 2.15),
    ('ginkgo', (7.33, 162.21, 5.61), 21.428, 22, 7),
    ('braid', (20.17, 131.15, 19.621), 37.925, 27, 12),
    ('ear', (-6.77, 151.23, 5), 15.8, -19, 2),
    ('waist', (4, 100, 13.5), 42.765, 12, 7),
    ('silk', (24.38, 86.46, 3.97), 49.35, 25, 7),
    ('brassard', (-18.17, 133.41, 2), 18.34, -47, 9),
    ('train', (26.79, 39.557, -.75), 56.24, 13, 4),
    ('boots', (2, 19.84, 3), 47.5, 23.4, 9),
    ('bell', (-33.43, 15.85, 29.26), 50.59, -23.95, 18),
    ('boss', (-33.43, 28.596, 29.41), 13.482, -6.1, 7.3),
    ('anvil', (-33.43, 15.79, 29.35), 45.578, -56.27, 9),
    ('reverse', (-33.43, 15.79, 29.35), 53.476, 204.4, 8.315),
    ('cap', (-33.43, 117.46, 29.7), 22.76, 10, 16),
    ('grip', (-33.79, 100.24, 29.02), 23.13, -15, 0),
    ('chime', (-33.43, 12.04, 38.43), 23.53, 2, 1.6)
]:
    snap('macro-' + title, point, scale, angle, tilt, (864, 864), 12)
for i in (142, 163, 194):
    scene.frame_set(i)
    snap(f'act-{i}', (-33.43, 12.18, 38.43), 26.14, 1.75, 1.1, (740, 854), 14)
for i in [25, 39, 52]:
    scene.frame_set(i)
    snap('act-' + str(i), (-29.64, 121.23, 29.65), 23.874, -4.7, 6, (740, 854), 10)
for params in [
    (82, -9, 6),
    (104, -8, 6),
    (125, -8, 6),
    (133, -8, 6),
    (176, -17, 8),
    (211, 4, 6),
    (1459, -22, 4),
    (1496, -41, 7),
    (1522, -31, 6),
    (1701, -28, 6),
    (951, -59, 5),
    (1027, -63, 5),
    (1923, -68, 5),
    (1965, 53, 5),
    (1088, 47, 7),
    (1103, 53, 7),
    (1203, -49, 17),
    (1303, -52, 7),
    (1321, 43, 5),
    (1605, -29, 6),
    (1661, -8, 4),
    (1693, 0, 2),
]:
    action(*params)


# Expose the left shoulder and elbow hidden by her sleeve and plait.
shadow.hide_render = True
for ob in actor.children:
    if ob.name.startswith(('Sleeve |', 'Braid |', 'Plait |', 'Ribbon |')):
        ob.hide_render = True
for white in [True, False]:
    bpy.context.view_layer.material_override = clay if white else None
    for frame, center, span, angles, tilt in [
        (1, (15, 137.2, 8.7), 32, [23, 81, 159], 5),
        (1088, (16, 132.4, 1.2), 37, [33, 94, 152], -3),
        (1281, (14., 109.9, 17.917), 31.84, [24, 94, 156], 5),
        (1115, (27.5, 91, 46), 29, [21, 83, 158], 6),
        (1321, (25.6, 131, 41), 29, [27, 84, 155], -12),
    ]:
        scene.frame_set(frame)
        for j, a in enumerate(angles):
            snap(f'left-{int(white)}-{frame}-{j}', center, span, a, tilt, (598, 562), 7)

# Compare the component sheets with the actual meshes in armature rest space.
# These display transforms are confined to the background render process.
bpy.context.view_layer.material_override = None
scene.frame_set(1)
actor.data.pose_position = 'REST'
pieces = tuple(actor.children)


def show(code, prefixes, center, span, yaw=0, pitch=0, exclude=()):
    for ob in pieces:
        ob.hide_render = not ob.name.startswith(prefixes) or ob.name.startswith(exclude)
    snap('study-' + code, center, span, yaw, pitch, (808, 808), 16)


def xyz(pos):
    x, y, z = pos
    return Vector((x, -z, y)) / 100


def place(ob, delta, angle=0, pivot=(0, 0, 0)):
    rotation = Matrix.Rotation(radians(angle), 4, 'Z')
    origin = xyz(pivot)
    ob.matrix_local = Matrix.Translation(xyz(delta) + origin - rotation @ origin) @ rotation


show('brassard', 'Brassard |', (-17.14, 131.03, -.84), 10.544, -6, -25)
for ob in pieces:
    if ob.name.startswith('Earring |'):
        place(ob, (-4.9 if ob.name.endswith('left') else 4.9, 0, 0))
    if ob.name.startswith('Brassard |'):
        place(ob, (17, -18, 0))

show('a01', ('Ginkgo |', 'Tassel '), (10.68, 160.75, 7.77), 22.58, -6, -27)
show('a02', 'Earring |', (0, 152.2, 3.1), 7.8, 0, 3)
show('a03', ('Plait |', 'Ribbon |'), (27, 106.87, 20), 41.1, 18, 0)
show('a04', ('Obijime |', 'Near silk |', 'Far silk |'), (1.47, 92, 5.82), 46.6, 14, 3)
straps = ('Garter', 'Ribbon', 'Stocking')
show('a05', tuple(side + ' | ' + k for side in ('left', 'right') for k in straps),
     (0, 83.25, .7), 36.9, -11, 8)
show('a06', 'Bell |', (-37.1, 111.2, 20.6), 18.9, -9, 13)
show('c01', ('Stays |', 'Silk |'), (0, 120.58, 3.4), 36.25, 0, 15)
scene.frame_set(621)
show('c02', ('Brassard |', 'Sleeve |'), (14.45, 98.92, -2.2), 87.78, 24, 5)
scene.frame_set(1)
show('c03', ('Sash |', 'Flounce |', 'Pleats |', 'Train |'), (5.1, 60.9, -.5), 116.9, -4, 3)

for ob in pieces:
    if ob.name.startswith('left |'):
        place(ob, (-1.3, 0, 0), 76, (9, 0, 0))
    if ob.name.startswith('right |'):
        place(ob, (-2.7, 0, 0))
show('c04', ('left |', 'right |'), (2.33, 24.23, 5.62), 54.6, -6, 2,
     tuple(side + ' | ' + k for side in ('left', 'right') for k in (*straps, 'Thigh', 'Smoke silk')))

# Separate the striking face, arched surround and suspended clapper.
bell = [ob for ob in pieces if ob.name.startswith('Bell |')]
arch, clapper = (0, -3.5, 17), (12, -6.5, 28)
for ob in bell:
    if 'LeftAnvil' in ob.name:
        place(ob, (20, -6.2, 7.5))
    elif ob.name.endswith('BellWindow'):
        place(ob, arch)
    elif ob.name.endswith(('Clapper', 'Pivot', 'Links')):
        place(ob, clapper)

# The pins and fine trim share one chasing mesh. Translate only complete
# connected pieces along with the parent component in this exploded view.
trim = bpy.data.objects['Bell | Chasing'].data
p = np.empty((len(trim.vertices), 3), dtype=np.float32)
trim.vertices.foreach_get('co', p.ravel())
original = p.copy()
x, y, z = p.T
edges = np.empty((len(trim.edges), 2), dtype=np.int32)
trim.edges.foreach_get('vertices', edges.ravel())
for mask, shift in [
    ((abs(x + .371) < .076) & (z < .225) & (y < -.286), xyz(arch)),
    ((abs(x + .371) < .012) & (z > .176) & (z < .205) & (y < -.249), xyz(clapper)),
]:
    assert mask.any() and np.all(mask[edges[:, 0]] == mask[edges[:, 1]])
    p[mask] += tuple(shift)
trim.vertices.foreach_set('co', p.ravel())
trim.update()
show('a07', 'Bell |', (-26, 9.7, 20.6), 76, -31, 20, ('Bell | Walnut',))

trim.vertices.foreach_set('co', original.ravel())
trim.update()

# All three views use the same mesh data.
for ob in bell:
    ob.matrix_local = Matrix.Identity(4)
    ob.hide_render = False
    for dx, turn in [(40, 90), (80, 180)]:
        copy = ob.copy()
        scene.collection.objects.link(copy)
        place(copy, (dx, 0, 0), turn, (-37.1, 0, 20.6))
show('w01', 'Bell |', (2.9, 59.5, 20.6), 129.1)
