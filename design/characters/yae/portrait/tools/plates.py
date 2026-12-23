"""Render the high-resolution scene, material and clay studies, and selected action frames."""
import sys
from math import sin, cos, radians
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
target = Path(sys.argv[-1]).resolve()
assert target.is_relative_to(root / ".qa") and not target.exists()
assert Path(bpy.utils.user_resource("CONFIG")).resolve().is_relative_to(root / ".qa")
assert bpy.app.background and Path(bpy.data.filepath).resolve() == root / "Yae.blend"
scene = bpy.context.scene
assert scene.name == "Yae • Evening Bell | Portrait" and scene.render.engine == 'CYCLES'
scene.render.use_stamp_filename = False
camera = scene.camera
actor = bpy.data.objects["Yae"]
target.mkdir()
(target / "review").mkdir()


def photograph(name):
    scene.render.filepath = str(target / (name + ".png"))
    bpy.ops.render.render(write_still=True)
    print(name, scene.frame_current, scene.cycles.samples, flush=True)


def snap(name, center, span, yaw, pitch, size, samples):
    # Camera notes use character-space centimetres, Y up, Z forward.
    u, v = radians(yaw), radians(pitch)
    x, y, z = Vector(center) / 100
    focus = Vector((x, -z, y))
    camera.location = focus + 4.9 * Vector((sin(u)*cos(v), -cos(u)*cos(v), sin(v)))
    camera.rotation_euler = (focus - camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.ortho_scale = span / 100
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.cycles.samples = samples
    photograph(name)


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
centers = [
    (1, (-12, 141, -.5), 31.0, [-17, -85, -162], 6),
    (1088, (-14, 137, -5), 37, [-23, -82, -155], 5),
    (1281, (-15, 112, 8), 37, [-19, -81, -158], 8),
    (125, (-30, 104, 26), 36, [26, -56, -115], 5),
    (1023, (-27, 111, 20), 32, [-32, -74, -157], 3),
    (104, (8, 48, 15), 33, [15, 91, 158], 3)
]
clay = bpy.data.materials.new("Pearl clay")
clay.use_nodes = True
surface = clay.node_tree.nodes["Principled BSDF"]
surface.inputs["Base Color"].default_value = (.362, .348, .325, 1)
surface.inputs["Roughness"].default_value = .764
for white in [True, False]:
    bpy.context.view_layer.material_override = clay if white else None
    for frame, center, span, angles, tilt in centers:
        scene.frame_set(frame)
        for j, a in enumerate(angles):
            snap(f'join-{int(white)}-{frame}-{j}', center, span, a, tilt, (598, 562), 7)
shadow.hide_render = False

scene.frame_set(621)
for title, angle in [('front', 0), ('profile', -90), ('back', 180)]:
    snap('angle-' + title, (0, 86.925, 1.6), 182.395, angle, .27, (858, 1287), 12)
snap('macro-calm', (0, 155.82, 7.91), 39.334, -1.36, 1.731, (1016, 1016), 16)
scene.frame_set(1)
for title, point, scale, angle, tilt in [
    ('ginkgo', (7.33, 162.21, 5.61), 21.428, 22, 7),
    ('braid', (20.17, 131.15, 19.621), 37.925, 27, 12),
    ('ear', (-6.77, 151.23, 5), 15.8, -19, 2),
    ('waist', (4, 100, 13.5), 42.765, 12, 7),
    ('silk', (24.38, 86.46, 3.97), 49.35, 25, 7),
    ('brassard', (-18.17, 133.41, 2), 18.34, -47, 9),
    ('train', (26.79, 39.557, -.75), 56.24, 13, 4),
    ('boots', (2, 19.84, 3), 47.5, 23.4, 9),
    ('bell', (-32.01, 13.047, 29.15), 49.65, -20, 7.7),
    ('cap', (-32.31, 117.46, 29.7), 22.76, 10, 16),
    ('grip', (-32.67, 100.24, 29.02), 23.13, -15, 0),
    ('chime', (-32.01, 12.04, 38.43), 23.53, 2, 1.6)
]:
    snap('macro-' + title, point, scale, angle, tilt, (864, 864), 12)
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
        (1115, (27.5, 91, 46), 29, [21, 83, 158], 6),
        (1321, (25.6, 131, 41), 29, [27, 84, 155], -12),
    ]:
        scene.frame_set(frame)
        for j, a in enumerate(angles):
            snap(f'left-{int(white)}-{frame}-{j}', center, span, a, tilt, (598, 562), 7)
