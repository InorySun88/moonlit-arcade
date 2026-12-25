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
    tint = bs.inputs["Base Color"].links[0].from_node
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
    if ob.data.shape_keys:
        channels[ob.name] = ob.data.shape_keys.key_blocks[1:]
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


def project(tag, target, *details):
    mesh = bpy.data.objects[target].data
    mesh.calc_loop_triangles()
    points = [v.co.copy() for v in mesh.vertices]
    uv = [Vector((e.uv.x, 1 - e.uv.y, 0)) for e in mesh.uv_layers[-1].data]
    triangles = [tuple(t.vertices) for t in mesh.loop_triangles]
    loops = [tuple(t.loops) for t in mesh.loop_triangles]
    tree = BVHTree.FromPolygons(points, triangles, all_triangles=True)
    light = Vector((-.46, -.51, .73)).normalized()
    with (work / (tag + '.bin')).open('xb') as out:
        for label in details:
            art = bpy.data.objects[label].data
            art.calc_loop_triangles()
            values = np.empty((len(art.vertices), 3), np.float32)
            for v in art.vertices:
                p, normal, i, distance = tree.find_nearest(v.co)
                a, b, c = triangles[i]
                x, y, z = loops[i]
                q = barycentric_transform(p, points[a], points[b], points[c], uv[x], uv[y], uv[z])
                shine = .52 + .25 * abs(normal.dot(v.normal)) + .23 * light.dot(v.normal)
                values[v.index] = q.x, q.y, shine if distance < .011 else -1
            faces = np.empty((len(art.loop_triangles), 3), np.int32)
            art.loop_triangles.foreach_get('vertices', faces.ravel())
            values[faces].tofile(out)


for side in ('left', 'right'):
    for part, count in [('Cordovan', 92), ('Ankle belt', 72), ('Ribbon band', 88)]:
        map_seam(side + ' | ' + part, count)
map_seam('Brassard | Brocade', 76)
project('brassard', 'Brassard | Brocade', 'Brassard | Tracery')
project('stocking', 'left | Ribbon band', 'left | Garter tracery')
project('shoe', 'left | Cordovan', 'left | Gilded flutes', 'left | Vault trim')
project('ankle', 'left | Ankle belt', 'left | Gilded flutes')
project('sleeve', 'Sleeve | Plum', 'Sleeve | Ginkgo damask', 'Sleeve | Vines', 'Sleeve | Venation', 'Sleeve | Wheat stitch', 'Sleeve | Facing')
project('train', 'Train | Evening', 'Train | Ginkgo', 'Train | Vines', 'Train | Goldwork', 'Train | Double scroll')
project('sash', 'Sash | Folded silk', 'Sash | Crests', 'Sash | Gilt seams', 'Sash | Stitch')
project('pleats', 'Pleats | Damask', 'Pleats | Gold piping', 'Pleats | Wheat stitch')

# Yinling's local occlusion pass. Exclude the movable hammer and eye glints.
from math import sin, cos, sqrt, tau
import random

rng = random.Random(153)
positions, polygons = [], []
for item in items:
    if item.name.startswith(("Bell | ", "Face | Light")):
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
meta = dict(bones=bones, clips=clips, fps=scene.render.fps, anim=frames, items=objects,
            materials=materials, ranges=ranges, control=control, cage=cage, quads=quads, subdiv=surface)
(work / "native.json").write_text(json.dumps(meta, separators=(',', ':')))
print('Yae', len(frames), 'frames,', len(items), 'objects,', quads, 'quads,', surface, 'triangles')
