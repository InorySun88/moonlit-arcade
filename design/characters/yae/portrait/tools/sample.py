"""Sample the saved Yae rig, packed images and poses. Run in an isolated Blender."""
import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from math import pi

work = Path(sys.argv[-1]).resolve()
root = Path(__file__).resolve().parents[1]
assert work.is_relative_to(root / ".qa")
assert Path(bpy.data.filepath).resolve() == root / "Yae.blend"
assert Path(bpy.utils.user_resource('CONFIG')).resolve().is_relative_to(root / ".qa")
ctx = bpy.context
scene = ctx.scene
assert bpy.app.background and work.is_dir() and not any(work.iterdir())
assert scene.name == "Yae • Evening Bell | Portrait"
rig = bpy.data.objects["Yae"]
bones = json.loads(rig["bind_y_up"])
clips = json.loads(rig["takes"])
assert scene.render.fps == rig["fps"] == 60 and len(bones) == len(rig.data.bones)
items = sorted(rig.children, key=lambda x: x.name)
channels, materials, objects, control, ranges = {}, {}, {}, {}, {}
cage = quads = surface = 0
for row in bones:
    bone = rig.data.bones[row["name"]]
    x, y, z = row["head"]
    assert (bone.head_local - Vector((x, -z, y))).length < 1e-5, bone.name
    assert (bone.parent.name if bone.parent else None) == row["parent"], bone.name

for ob in items:
    assert ob.type == 'MESH' and ob.data.name == ob.name
    assert len(ob.material_slots) == 1 and ob.data.color_attributes.get("Dye")
    mat = ob.active_material
    objects[ob.name] = mat.name
    nodes = mat.node_tree.nodes
    bs = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    # The iron and copper shaders add procedural patina after the base tint.
    tint = next(n for n in nodes if n.label == "Silk & metal • 色调")
    image = next((n.image for n in nodes if n.type == 'TEX_IMAGE'), None)
    if image:
        assert image.packed_file and ob.data.uv_layers, ob.name
        assert Path(image.filepath).suffix == '.png'
        if mat.name not in materials:
            (work / Path(image.filepath).name).write_bytes(image.packed_file.data)
    materials[mat.name] = dict(
        color=list(tint.inputs[2].default_value)[:3],
        rough=bs.inputs["Roughness"].default_value,
        metal=bs.inputs["Metallic"].default_value,
        alpha=bs.inputs["Alpha"].default_value,
        em=bs.inputs["Emission Strength"].default_value,
        texture=Path(image.filepath).name if image else None,
    )
    # Bind coordinates and shape keys are absolute in this scene, with the soles at z=0.
    xyz = np.empty((len(ob.data.vertices), 3), np.float32)
    ob.data.vertices.foreach_get('co', xyz.ravel())
    assert np.isfinite(xyz).all() and xyz[:, 2].min() >= -.0003 and xyz[:, 2].max() < 1.8, ob.name
    if ob.data.shape_keys:
        keys = ob.data.shape_keys.key_blocks
        channels[ob.name] = keys[1:]
        values = np.empty_like(xyz)
        for i, key in enumerate(keys):
            key.data.foreach_get('co', values.ravel())
            assert np.isfinite(values).all() and np.allclose(xyz, values, rtol=0, atol=.45 if i else 2e-6), (ob.name, key.name)
    lengths = np.empty(len(ob.data.polygons), np.int32)
    ob.data.polygons.foreach_get("loop_total", lengths)
    cage += len(lengths)
    quads += int((lengths == 4).sum())
    control[ob.name] = int(lengths.sum() - 2 * len(lengths))
    # Sample only the rig and shape values, without evaluating a million faces per frame.
    for mod in ob.modifiers:
        assert mod.type in {'SUBSURF', 'ARMATURE'} and mod.show_viewport
        mod.show_viewport = False

# Use the world pose from Blender, then express it in the same Y-up space as the game.
inv = Matrix.Rotation(-pi / 2, 4, 'X')
rest = {b["name"]: Vector(b["head"]) for b in bones}
refs = [(b["name"], b["parent"], rig.pose.bones[b["name"]],
         rig.data.bones[b["name"]].matrix_local.inverted() @ inv.inverted() @ Matrix.Translation(rest[b["name"]]))
        for b in bones]
frames = {}
for name, first, last in clips:
    assert scene.timeline_markers[name].frame == first and last > first
    for frame in range(first, last + 1):
        scene.frame_set(frame)
        worlds, pose = {}, []
        for label, parent, pb, offset in refs:
            world = worlds[label] = inv @ pb.matrix @ offset
            # Under the hidden hammer, world inversion loses precision at 1e-6 scale.
            if label == "Clapper":
                local = Matrix.Translation(rest[label] - rest[parent]) @ offset.inverted() @ pb.matrix_basis @ offset
            else:
                local = worlds[parent].inverted() @ world if parent else world
            p, q, scale = local.decompose()
            assert max(scale) - min(scale) < 1e-5
            if label != "EveningBell":
                assert abs(scale.x - 1) < 1e-5, label
            pose.append([round(n, 7) for n in (*p, q.x, q.y, q.z, q.w, scale.x)])
        shapes = {k: {v.name: round(v.value, 7) for v in keys} for k, keys in channels.items()}
        frames[frame] = dict(pose=pose, shapes=shapes)
assert all(frames[i]["shapes"]["Skin | Continuous shoulders"]["Tap"] > .98 for i in (25, 52))

# Between integer poses the hands and hammer follow the same arc. Feet have
# a shorter correction to keep the soles planted while the legs rotate.
def spline_tangents(name):
    bone = rig.pose.bones[name]
    action = rig.animation_data.action
    path = bone.path_from_id('location')
    rotation = (inv @ bone.bone.matrix_local).to_3x3()
    slopes = {}
    for curve in action.layers[0].strips[0].channelbags[0].fcurves:
        if curve.data_path != path:
            continue
        points = list(curve.keyframe_points)
        for a, b in zip(points, points[1:]):
            if a.interpolation != 'BEZIER':
                continue
            assert b.co.x == a.co.x + 1
            for k, delta, side in ((a, a.handle_right - a.co, 1), (b, b.handle_left - b.co, 0)):
                pair = slopes.setdefault(int(k.co.x), [{}, {}])
                pair[side][curve.array_index] = delta.y / delta.x

    def velocity(d):
        if d:
            world = rotation @ Vector([d[i] for i in range(3)])
            return [round(x * scene.render.fps, 8) for x in world]

    assert slopes
    return {frame: [velocity(d) for d in pair] for frame, pair in slopes.items()}


splines = {name: spline_tangents(name) for name in
           ('left_foot', 'right_foot', 'left_hand', 'right_hand', 'EveningBell')}

# Project raised gold onto each receiving panel in bind space before reduction.
# This works on the sampler's temporary copy. The portrait keeps the relief.
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform


def map_seam(name, columns):
    mesh = bpy.data.objects[name].data
    uv = mesh.uv_layers.new(name='Web')
    rows = len(mesh.vertices) // columns - 1
    assert len(mesh.vertices) == (rows + 1) * columns and len(mesh.polygons) == rows * columns
    for face in mesh.polygons:
        us = [(i + columns // 4) % columns / columns for i in face.vertices]
        cut = max(us) - min(us) > .5
        for i, u, v in zip(face.loop_indices, us, face.vertices):
            uv.data[i].uv = (u + (cut and u < .5), 1 - (v // columns) / rows)


sprays = ('Sleeve | Ginkgo damask', 'Sleeve | Vines', 'Sleeve | Venation')


def project(tag, target, *details, deps=None, side=None):
    def surface(label):
        obj = bpy.data.objects[label]
        return (obj.evaluated_get(deps) if deps else obj).data

    mesh = surface(target)
    mesh.calc_loop_triangles()
    points = [v.co.copy() for v in mesh.vertices]
    uv = [Vector((e.uv.x, 1 - e.uv.y, 0)) for e in mesh.uv_layers[-1].data]
    triangles = [tuple(t.vertices) for t in mesh.loop_triangles]
    loops = [tuple(t.loops) for t in mesh.loop_triangles]
    tree = BVHTree.FromPolygons(points, triangles, all_triangles=True)
    light = Vector((-.46, -.51, .73)).normalized()
    with (work / (tag + '.bin')).open('ab' if side == 'inside' else 'xb') as out:
        for label in details:
            art = surface(label)
            art.calc_loop_triangles()
            values = np.empty((len(art.vertices), 3), np.float32)
            for v in art.vertices:
                p, normal, i, distance = tree.find_nearest(v.co)
                a, b, c = triangles[i]
                x, y, z = loops[i]
                q = barycentric_transform(p, points[a], points[b], points[c], uv[x], uv[y], uv[z])
                shine = .52 + .25 * abs(normal.dot(v.normal)) + .23 * light.dot(v.normal)
                if tag in ('train', 'sleeve') and 'Ginkgo' in label:
                    shine *= .72  # Leave headroom for the raised veins.
                values[v.index] = q.x, q.y, shine if distance < .011 else -1
            faces = np.empty((len(art.loop_triangles), 3), np.int32)
            art.loop_triangles.foreach_get('vertices', faces.ravel())
            cast = values[faces]
            if label in sprays:
                front = cast[:, :, 0] > .245
                assert np.all(front == front[:, :1]) and side in ('front', 'inside')
                cast = cast[front[:, 0] == (side == 'front')]
            cast.tofile(out)


for side in ('left', 'right'):
    for part, count in [('Cordovan', 92), ('Ankle belt', 72), ('Ribbon band', 88)]:
        map_seam(side + ' | ' + part, count)
map_seam('Brassard | Brocade', 112)


# Unroll a sixth of the lower, 16-turn belt into eight repeats of the
# actual six-strand weave. Both handednesses land in the same height map.
def braid_cast():
    rings = []
    for color in ('Coral', 'Oxblood'):
        mesh = bpy.data.objects['Obijime | ' + color + ' twists'].data
        raw = np.empty((len(mesh.vertices), 3), np.float32)
        mesh.vertices.foreach_get('co', raw.ravel())
        rings.append(raw.reshape(3, 3, 864, 10, 3)[2])
    points = np.concatenate(rings)
    center = points.mean(axis=(0, 2))
    axis = np.roll(center, -1, 0) - np.roll(center, 1, 0)
    side = np.cross(axis, [0., 0., 1.])

    def unit(v):
        return v / np.linalg.norm(v, axis=1, keepdims=True)

    radial = unit(side)
    vertical = np.cross(radial, unit(axis))
    delta = points - center[None, :, None, :]

    def component(vector):
        return (delta * vector[None, :, None, :]).sum(axis=3)

    x, y = component(radial), component(vertical)
    col = np.broadcast_to(np.arange(145)[None, :, None] / 144, x[:, :145].shape)
    depth = np.hypot(x, y) / .00572
    uv = np.stack((col, .5 - np.arctan2(y, x)[:, :145] / np.pi, depth[:, :145]), axis=-1)
    ring = np.arange(10)
    neighbor = (ring + 1) % 10
    idx = np.stack((ring, neighbor, neighbor + 10, ring, neighbor + 10, ring + 10), axis=-1)
    faces = np.arange(144)[:, None, None] * 10 + idx
    uv.reshape(6, -1, 3)[:, faces].astype(np.float32).tofile(work / 'cord.bin')


braid_cast()

# All five leaves use the same fan of 111 rays and 25 curved rows.
# Project their chased scrolls before reducing the folds to the web mesh.
leaves = bpy.data.objects['Ginkgo | Folded leaves'].data
assert len(leaves.vertices) == 5*111*25
fan = leaves.uv_layers.new(name='Web')
for loop in leaves.loops:
    i = loop.vertex_index
    fan.data[loop.index].uv = (i % 111 / 110, 1 - (i // 111 % 25) / 24)
project('ginkgo', 'Ginkgo | Folded leaves', 'Ginkgo | Rays')
leaves.uv_layers.remove(fan)

project('brassard', 'Brassard | Brocade', 'Brassard | Tracery', 'Brassard | Studs')
project('stocking', 'left | Ribbon band', 'left | Garter tracery', 'left | Ribbon stitching')
project('shoe', 'left | Cordovan', 'left | Gilded flutes', 'left | Vault trim')
project('ankle', 'left | Ankle belt', 'left | Gilded flutes')
# The two sprays lie on opposite sides of the pattern. The outside is
# open in the leaning pose. The inside and cuff unfold when the arm drops.
sleeve = [m for ob in items if ob.name.startswith("Sleeve | ") for m in ob.modifiers]
for mod in sleeve:
    mod.show_viewport = True
scene.frame_set(1)
project('sleeve', 'Sleeve | Plum', *sprays, deps=ctx.evaluated_depsgraph_get(), side='front')
scene.frame_set(621)
project('sleeve', 'Sleeve | Plum', *sprays, 'Sleeve | Wheat stitch', 'Sleeve | Facing',
        deps=ctx.evaluated_depsgraph_get(), side='inside')
scene.frame_set(1)
for mod in sleeve:
    mod.show_viewport = False
project('train', 'Train | Evening', 'Train | Ginkgo', 'Train | Vines', 'Train | Goldwork', 'Train | Double scroll')
project('sash', 'Sash | Folded silk', 'Sash | Crests', 'Sash | Gilt seams', 'Sash | Stitch')
project('pleats', 'Pleats | Damask', 'Pleats | Gold piping', 'Pleats | Wheat stitch')

# Reuse Yinling's local occlusion pass, leaving the movable hammer out of the bake.
from math import sin, cos, sqrt, tau
import random

rng = random.Random(153)
positions, polygons = [], []
for item in items:
    if item.name.startswith("Bell | "):
        continue
    start = len(positions)
    polygons.extend([start + i for i in poly.vertices] for poly in item.data.polygons)
    positions.extend(v.co.copy() for v in item.data.vertices)
bvh = BVHTree.FromPolygons(positions, polygons)
del positions, polygons


def occlusion(v, count):
    n = v.normal
    if n.length_squared < 1e-6:
        return 0.
    u = n.orthogonal().normalized()
    w = n.cross(u)
    phi = rng.random() * tau
    start = v.co + .00092 * n
    value = 0.
    for i in range(count):
        t = (i + .5) / count
        angle = phi + i * 2.39996322972865
        ray = n * sqrt(1 - t) + (u * cos(angle) + w * sin(angle)) * sqrt(t)
        length = bvh.ray_cast(start, ray, .067)[-1]
        if length is not None:
            value += 1 / (1 + 850 * length * length)
    return value / count


for ob in items:
    material = int(ob.active_material.name[:2])
    if ob.name.startswith("Bell | ") or material in (2, 3, 4, 5, 6, 16, 18, 19, 20, 25):
        continue
    mesh = ob.data
    dye = mesh.color_attributes["Dye"].data
    rgb = np.empty((len(dye), 4), np.float32)
    dye.foreach_get('color', rgb.ravel())
    strength = {0: .24, 1: .133, 7: .364, 8: .368, 9: .28, 10: .29, 13: .287, 21: .357}.get(material, .237)
    samples = 16 if material in (0, 1, 7) else 10 if strength > .29 else 6
    ao = np.array([occlusion(v, samples) for v in mesh.vertices])
    edges = np.empty((len(mesh.edges), 2), np.int32)
    mesh.edges.foreach_get("vertices", edges.ravel())
    src = edges.T.ravel()
    dst = edges[:, ::-1].T.ravel()
    degree = np.maximum(1, np.bincount(dst, minlength=len(ao)))
    for _ in range(2):
        ao = .52 * ao + .48 * np.bincount(dst, ao[src], minlength=len(ao)) / degree
    rgb[:, :3] *= 1 - ao[:, None] * strength * np.array([1., 1., .93])
    dye.foreach_set('color', rgb.ravel())
del bvh

# Use the native glTF exporter for UV seams, split normals, skinning and morph targets.
# Only this temporary in-memory scene is evaluated. Never save over the artist's file.
scene.frame_set(1)
for ob in items:
    for mod in ob.modifiers:
        if mod.type == 'SUBSURF':
            mod.show_viewport = True
ctx.view_layer.update()
deps = ctx.evaluated_depsgraph_get()
for ob in items:
    mods = [m for m in ob.modifiers if m.type == 'SUBSURF']
    if mods:
        keys = ob.data.shape_keys
        if keys:
            keys.animation_data_clear()
            for key in keys.key_blocks[1:]:
                key.value = 0
            ctx.view_layer.update()
        surface_mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(deps),
                                                       preserve_all_data_layers=True, depsgraph=deps)
        # Evaluate each corrective on the same subdivided topology as its basis.
        targets = {}
        if keys:
            for key in keys.key_blocks[1:]:
                key.value = 1.
                ctx.view_layer.update()
                mesh = ob.evaluated_get(deps).data
                assert len(mesh.vertices) == len(surface_mesh.vertices)
                values = np.empty(len(mesh.vertices) * 3, np.float32)
                mesh.vertices.foreach_get('co', values)
                targets[key.name] = values
                key.value = 0.
        ob.data.name = "Source " + ob.name
        ob.data = surface_mesh
        ob.data.name = ob.name
        for mod in mods:
            ob.modifiers.remove(mod)
        if targets:
            ob.shape_key_add(name="Basis")
            for name, values in targets.items():
                block = ob.shape_key_add(name=name, from_mix=False)
                block.data.foreach_set("co", values)
    mesh = ob.data
    mesh.color_attributes.active_color = mesh.color_attributes["Dye"]
    # Blender stores HDR thread and skin tints. glTF vertex colours are in [0, 1].
    dye = mesh.color_attributes["Dye"].data
    rgb = np.empty((len(dye), 4), np.float32)
    dye.foreach_get('color', rgb.ravel())
    peak = np.maximum(rgb[:, :3].max(axis=0), 1)
    ranges[ob.name] = peak.tolist()
    rgb[:, :3] /= peak
    dye.foreach_set('color', rgb.ravel())
    mesh.calc_loop_triangles()
    surface += len(mesh.loop_triangles)
    assert all(0 < len(v.groups) and abs(sum(g.weight for g in v.groups) - 1) < .0002
               for v in mesh.vertices), ob.name
    for mod in ob.modifiers:
        mod.show_viewport = True
bpy.ops.object.select_all(action="DESELECT")
for ob in [rig, *items]:
    ob.select_set(True)
ctx.view_layer.objects.active = rig
ctx.view_layer.update()
result = bpy.ops.export_scene.gltf(
    filepath=str(work / "native.glb"), check_existing=False, export_format='GLB',
    use_selection=True, export_materials='NONE', export_texcoords=True, export_apply=False,
    export_animations=False, export_morph_normal=True, export_try_sparse_sk=False,
    export_vertex_color='ACTIVE', export_all_vertex_colors=False)
assert result == {'FINISHED'}
meta = dict(bones=bones, splines=splines, clips=clips, fps=scene.render.fps, anim=frames, items=objects,
            materials=materials, ranges=ranges, control=control, cage=cage, quads=quads, subdiv=surface)
(work / "native.json").write_text(json.dumps(meta, separators=(',', ':')))
print('Yae', len(frames), 'frames,', len(items), 'objects,', quads, 'quads,', surface, 'triangles')
