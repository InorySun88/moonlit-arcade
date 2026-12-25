"""Repair the merged Fujino rig in a new output directory before sampling it."""

import json
import math
import os
import subprocess
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

scene = bpy.context.scene
rig = bpy.data.objects["Fujino"]
assert bpy.app.background and scene.name == "Fujino • Lion Oath"
bones = json.loads(rig["bind_y_up"])
names = [h["name"] for h in bones]
rest = np.array([h["head"] for h in bones])
parents = [names.index(h["parent"]) if h["parent"] else -1 for h in bones]
times = np.array([t for _, a, b in json.loads(rig["takes"]) for t in range(a, b + 1)], np.float32)
assert len(times) == 1567 and len(bones) == 60
assert [names[j] for j in (2, 3, 8, 9, 10, 17, 18, 19, 35, 37, 39, 44, 46)] == [
    "ribs",
    "neck",
    "right arm",
    "right elbow",
    "right hand",
    "left arm",
    "left elbow",
    "left hand",
    "Lionheart",
    "right elbow arc",
    "right cuff",
    "left elbow arc",
    "left cuff",
]
torso, left, right, nails = (
    bpy.data.objects[name]
    for name in ("Neckline | Porcelain", "Left arm | Porcelain", "Sword arm | Porcelain", "Left arm | Nails")
)
plates = [bpy.data.objects["Sword arm | " + p] for p in ("Finger lames", "Knuckles", "Phalanges")]


def curves(owner):
    data = owner.animation_data
    return data.action.layers[0].strips[0].channelbag(data.action_slot).fcurves


def sample(owner, path):
    channels = sorted((fc for fc in curves(owner) if fc.data_path == path), key=lambda fc: fc.array_index)
    assert channels, path
    return np.array([[fc.evaluate(float(t)) for t in times] for fc in channels]).T


def read_shape(obj, name):
    block = obj.data.shape_keys.key_blocks[name]
    return sample(obj.data.shape_keys, block.path_from_id("value"))[:, 0]


def basis(bone):
    to_y = Matrix.Rotation(-math.pi / 2, 3, "X")
    return np.array(to_y @ bone.bone.matrix_local.to_3x3())


def positions(points):
    return np.array([v.co[:] for v in points])[:, [0, 2, 1]] * [1, 1, -1]


def extract(dest):
    # Convert the stored local curves back into the game's Y-up bind space.
    # Rigid bones inherit their parent offsets. Only the root and sword translate.
    pose = np.zeros((len(times), len(bones), 8))
    pose[:, :, 7] = 1.0
    for j, name in enumerate(names):
        bone = rig.pose.bones[name]
        inv = np.linalg.inv(basis(bone))
        quat = sample(rig, bone.path_from_id("rotation_quaternion"))
        pose[:, j, 3:6] = quat[:, 1:] @ inv
        pose[:, j, 6] = quat[:, 0]
        pose[:, j, :3] = rest[j] - (rest[parents[j]] if parents[j] >= 0 else 0)
        if name in ("pelvis", "Lionheart"):
            pose[:, j, :3] += sample(rig, bone.path_from_id("location")) @ inv
        if name == "Lionheart":
            pose[:, j, 7] = sample(rig, bone.path_from_id("scale"))[:, 0]
    data = {}
    for part, obj in (("torso", torso), ("left", left), ("right", right), ("nails", nails)):
        mesh = obj.data
        if obj != nails:
            data[part] = positions(mesh.vertices)
        data[part + "_color"] = np.array([v.color[:] for v in mesh.color_attributes["Dye"].data])
        if mesh.shape_keys:
            for key in mesh.shape_keys.key_blocks:
                data[part + "_" + key.name] = positions(key.data)
        if obj in (left, torso):
            weights = np.zeros((len(mesh.vertices), len(names)), np.float32)
            groups = [names.index(group.name) for group in obj.vertex_groups]
            for v in mesh.vertices:
                for g in v.groups:
                    weights[v.index, groups[g.group]] = g.weight
            data[part + "_weights"] = weights
    armour = [
        np.concatenate([positions(o.data.shape_keys.key_blocks[k].data) for o in plates])
        for k in ("Basis", "Grip.R")
    ]
    np.savez(
        dest,
        times=times,
        parents=parents,
        rest=rest,
        pose=pose,
        touch=read_shape(left, "Touch"),
        grip_l=read_shape(nails, "Grip.L"),
        grip_r=read_shape(plates[0], "Grip.R"),
        armour=np.stack(armour, axis=1),
        thumb_start=sum(len(o.data.vertices) for o in plates[:2]) + 1900,
        **data,
    )


def channel(owner, path, values):
    channels = curves(owner)
    for fc in list(channels):
        if fc.data_path == path:
            channels.remove(fc)
    for component, data in enumerate(values.T):
        fc = channels.new(path, index=component)
        pts = fc.keyframe_points
        keep = np.ones(len(data), bool)
        keep[1:-1] = (
            (abs(data[1:-1] - data[:-2]) > 1e-7)
            | (abs(data[1:-1] - data[2:]) > 1e-7)
            | (np.diff(times)[1:] > 1)
            | (np.diff(times)[:-1] > 1)
        )
        pts.add(int(keep.sum()))
        pts.foreach_set(
            "co", np.ascontiguousarray(np.column_stack([times[keep], data[keep]]), np.float32).ravel()
        )
        pts.foreach_set("interpolation", np.full(len(pts), 1, np.int32))
        fc.update()


def blender(points):
    return np.ascontiguousarray(points[:, [0, 2, 1]] * [1, -1, 1], np.float32)


def skin(obj, points, faces, color, weights):
    old = obj.data
    old.name = "Source skin"
    mesh = bpy.data.meshes.new(obj.name)
    mesh.from_pydata(blender(points).tolist(), [], faces)
    assert not mesh.validate()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), bool))
    mesh.materials.append(old.materials[0])
    mesh.update()
    layer = mesh.color_attributes.new(name="Dye", type="FLOAT_COLOR", domain="POINT")
    layer.data.foreach_set("color", np.ascontiguousarray(color, np.float32).ravel())
    obj.data = mesh
    bpy.data.meshes.remove(old)
    obj.vertex_groups.clear()
    for index in np.flatnonzero(weights.max(0) > 0):
        group = obj.vertex_groups.new(name=names[index])
        w = weights[:, index]
        full = np.flatnonzero(w == 1).tolist()
        if full:
            group.add(full, 1, "REPLACE")
        for j in np.flatnonzero((w > 0) & (w < 1)):
            group.add([int(j)], float(w[j]), "REPLACE")
    obj.shape_key_add(name="Basis")
    keys = mesh.shape_keys
    action = bpy.data.actions.new("Fujino | " + obj.name)
    data = keys.animation_data_create()
    slot = action.slots.new(keys.id_type, keys.name)
    data.action = action
    data.action_slot = slot
    action.layers.new("Fujino").strips.new(type="KEYFRAME").channelbag(slot, ensure=True)


def shape(obj, name, points, weight):
    keys = obj.data.shape_keys
    block = keys.key_blocks.get(name) or obj.shape_key_add(name=name, from_mix=False)
    block.data.foreach_set("co", blender(points).ravel())
    channel(keys, block.path_from_id("value"), weight[:, None])
    obj.data.update()


def repair(source, fit):
    # The left forearm is part of the new hand. On the right, keep the cuff ring.
    mesh = right.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.delete(bm, geom=list(bm.verts)[50 * 45 :], context="VERTS")
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.000001)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    assert len(mesh.vertices) == 50 * 44
    skin(torso, fit["body"], fit["body_quads"].tolist(), fit["body_colors"], fit["skin"])
    for key in ("Lift.L", "Cross.L", "Press.L", "Fold.L", "Press.R", "Fold.R"):
        shape(torso, key, fit[key], fit[key + "_value"])
    skin(
        left,
        fit["hand"],
        fit["hand_quads"].tolist() + fit["hand_tris"].tolist(),
        fit["hand_colors"],
        fit["hand_weights"],
    )
    old = nails.data
    bpy.data.objects.remove(nails, do_unlink=True)
    bpy.data.meshes.remove(old)
    weights = fit["weights"]
    shape(left, "Grip.L", fit["grip_l"], weights[:, 0])
    shape(left, "Touch", fit["touch"], source["touch"])
    shape(left, "Catch.L", fit["open_l"], weights[:, 1])
    offset = 0
    for obj in plates:
        end = offset + len(obj.data.vertices)
        shape(obj, "Grip.R", fit["grip_r"][offset:end], weights[:, 2])
        shape(obj, "Catch.R", fit["open_r"][offset:end], weights[:, 3])
        offset = end
    assert offset == len(fit["grip_r"])
    # Updating evaluated quaternions outside Draw and Recover would add rounding
    # drift to the original action. Change only samples adjusted by the hand IK.
    pose = fit["pose"]
    previous = source["pose"]
    for j in (8, 9, 10, 17, 18, 19, 35, 37, 39, 44, 46):
        bone = rig.pose.bones[names[j]]
        changes = np.any(pose[:, j] != previous[:, j], axis=1)
        assert not np.any(changes & ~(((times >= 518) & (times <= 571)) | ((times >= 1069) & (times <= 1128))))
        path = bone.path_from_id("rotation_quaternion")
        values = sample(rig, path)
        target = pose[changes, j][:, [6, 3, 4, 5]].copy()
        target[:, 1:] = target[:, 1:] @ basis(bone)
        values[changes] = target
        channel(rig, path, values)
        if bone.name == "Lionheart":
            path = bone.path_from_id("location")
            values = sample(rig, path)
            values[changes] = (pose[changes, j, :3] - rest[j] + rest[parents[j]]) @ basis(bone)
            channel(rig, path, values)
    rig.data.update_tag()
    lock_tip()


def lock_tip():
    # Recompute the sword's local translation from the evaluated wrist at each midpoint.
    blade = rig.pose.bones["Lionheart"]
    midpoints = [f + 0.5 for f in (*range(501, 536), *range(1108, 1145))]
    target = Vector((-0.448, -0.265, 0))
    offset = blade.bone.matrix_local.inverted() @ (blade.bone.head_local + Vector((0, 0, -1.35)))
    path = blade.path_from_id("location")
    corrections = {}
    for t in midpoints:
        scene.frame_set(int(t), subframe=0.5)
        basis = (
            blade.parent.matrix @ blade.parent.bone.matrix_local.inverted() @ blade.bone.matrix_local
        ).to_3x3()
        corrections[t] = blade.location + basis.inverted() @ (target - blade.matrix @ offset)
    for fc in curves(rig):
        if fc.data_path != path:
            continue
        values = {f: fc.evaluate(f) for f in [*range(501, 537), *range(1108, 1146)]}
        values.update({t: p[fc.array_index] for t, p in corrections.items()})
        for t, y in sorted(values.items()):
            k = fc.keyframe_points.insert(t, y, options={"FAST"})
            k.interpolation = "LINEAR"
        fc.update()
    for t in midpoints:
        scene.frame_set(int(t), subframe=0.5)
        assert (blade.matrix @ offset - target).length < 0.000005


def build(output, work):
    assert not output.exists() and output.resolve() != Path(bpy.data.filepath).resolve()
    assert len(rig.children) == 254
    # The patch and finger indices refer to the original ring layout in #169.
    assert [len(obj.data.vertices) for obj in (torso, left, right, nails, *plates)] == [
        123 * 121,
        106 * 45,
        82 * 45,
        2413,
        640,
        1728,
        2413,
    ]
    source = work / "bind.npz"
    fitted = work / "fitted.npz"
    extract(source)
    subprocess.run(
        [os.environ["FUJINO_PYTHON"], "-B", str(Path(__file__).with_name("fit.py")), str(source), str(fitted)],
        check=True,
    )
    with np.load(source) as samples, np.load(fitted) as corrections:
        repair(samples, corrections)
    scene.frame_set(86)
    bpy.context.view_layer.update()
    assert (
        len(rig.children) == 253
        and sum(len(o.data.shape_keys.key_blocks) - 1 for o in rig.children if o.data.shape_keys) == 143
    )
    assert left.data.shape_keys.key_blocks["Touch"].value > 0.98
    note = bpy.data.texts["藤乃 · 动作索引"]
    note.from_string(
        note.as_string().rstrip()
        + "\n\n换握与收势  ·  Draw / Recover\nF519–570  左手张开虎口、合指承重，右手绕柄翻腕，再合拢手指。\nF1071–1127  反向换握。Catch.L / Catch.R 控制张指，Grip.L / Grip.R 控制握紧。\nF501–536 和 F1108–1145 期间，Lionheart 的位置曲线在半帧处也锁定剑尖。\n"
    )
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True, relative_remap=False)
    bpy.ops.wm.open_mainfile(filepath=str(output), load_ui=False)


if __name__ == "__main__":
    build(Path(sys.argv[-2]).with_name("Fujino.blend"), Path(sys.argv[-1]).parent)
