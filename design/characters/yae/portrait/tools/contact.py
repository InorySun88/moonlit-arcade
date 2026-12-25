"""Check deformed Yae surfaces and joint cross-sections on the saved timeline."""
import hashlib
import json
import sys
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[1]
output = Path(sys.argv[-1]).resolve()
scene = bpy.context.scene
assert bpy.app.background and scene.name == "Yae • Evening Bell | Portrait"
source = Path(bpy.data.filepath).resolve()
assert source == root / "Yae.blend" and not bpy.data.is_dirty
with source.open('rb') as src:
    fingerprint = hashlib.file_digest(src, 'sha256').hexdigest()
assert Path(bpy.utils.user_resource('CONFIG')).resolve().is_relative_to(root / ".qa")
assert output.is_relative_to(root / ".qa") and not output.exists()
rig = bpy.data.objects["Yae"]
clips = json.loads(rig["takes"])
assert all(o.matrix_local == Matrix.Identity(4) and not o.animation_data for o in rig.children)

sys.path.insert(0, str(root / "tools"))
from surfaces import groups, tests, inspect_frame, check_self, flexing, rear_edges, leg_layers
sys.path.pop(0)

# Hold the end pose across the unused timeline separators between exported clips.
def held_frames():
    gaps = [(a[2], b[1]) for a, b in zip(clips, clips[1:])]
    curves = [curve for action in bpy.data.actions for layer in action.layers
              for strip in layer.strips for bag in strip.channelbags for curve in bag.fcurves]
    assert curves
    for end, start in gaps:
        for curve in curves:
            final = curve.evaluate(end)
            assert all(curve.evaluate(f) == final for f in range(end+1, start)), (curve.data_path, end)
    return sum(start - end - 1 for end, start in gaps)


held = held_frames()
assert held == 190

objects = {k: [o for o in rig.children if o.name.startswith(prefix)] for k, prefix in groups.items()}
assert all(objects.values())
skin = objects["skin"][0]
ground = {"hem": objects["train"], "bell": [o for o in rig.children if o.name.startswith("Bell |")],
          "shoes": [o for o in rig.children if o.name.endswith(("Outsole", "Heel tip", "Stacked heel", " | Welt"))]}
floor = {k: dict(minMm=1000, frame=None) for k in ground}
hits = {a + "/" + b: [] for a, values in tests.items() for b in values}
folds = {}
head_extent = dict(mm=0)
# Verify the continuous cloth panels and plait strands on the editable scene.
# The exported tiers simplify the textile thickness independently.
panels = ("Sleeve | Plum", "Sleeve | Lining", "Sleeve | Cinnabar fold",
          "Train | Evening", "Train | Cochineal", "Train | Back", "Train | Red damask",
          "Plait | Strand 1", "Plait | Strand 2", "Plait | Strand 3")
interfaces = {(panels[a], panels[b]): [] for a, b in ((0, 1), (0, 2), (1, 2), (3, 4))}
for layer in ("Evening", "Cochineal", "Ivory ruffle"):
    interfaces["Train | " + layer, "Pleats | Gold piping"] = []
flounces = ("Flounce | Alabaster", "Flounce | Scarlet", "Flounce | Ruffled red lining")
pleats = ("Pleats | Damask", "Pleats | Petticoat")
sash_fabric = "Sash | Folded silk"
for layer in (*flounces, sash_fabric):
    interfaces[layer, "Pleats | Gold piping"] = []
for layer in flounces[1:]:
    interfaces[flounces[0], layer] = []
for edge in rear_edges:
    interfaces[flounces[2], edge] = []
interfaces[pleats] = []
interfaces["Pleats | Return 0", pleats[1]] = []
for finish in ("Train | Evening", "Train | Cochineal"):
    interfaces["Pleats | Return 1", finish] = []
for layer in pleats:
    for other in (*flounces, sash_fabric):
        interfaces[layer, other] = []
for layer in (*flounces, *pleats, "Pleats | Gold piping"):
    interfaces[layer, "Obijime | Knot twist"] = []
interfaces["Pleats | Gold piping", "Obijime | Knot"] = []
interfaces.update({pair: [] for pair in leg_layers})
local_folds = {name: {} for name in (*flexing, *panels, *flounces, *pleats,
                                      "Pleats | Return 0", "Pleats | Return 1")}
sections = {}
minimum = {}
distances = {}
start = time.monotonic()


def points(mesh):
    p = np.empty((len(mesh.vertices), 3), np.float32)
    mesh.vertices.foreach_get("co", p.ravel())
    return p


def area(rows):
    x = rows - rows[:, :1]
    return np.linalg.norm(np.cross(x, np.roll(x, -1, axis=1)).sum(axis=1), axis=1) * .5


def section(name, mesh, mask, count):
    p = points(mesh.data)
    ix = np.flatnonzero(mask(p)).reshape(-1, count)
    assert len(ix) >= 8 and np.ptp(p[ix, 2], axis=1).max() < .00001, name
    sections[name] = mesh, ix, area(p[ix])
    minimum[name] = dict(minAreaRatio=1., frame=None)


for s, label in [(1, "left"), (-1, "right")]:
    section(label + "Wrist", skin, lambda p: (s*p[:, 0] > .16) & (p[:, 2] >= .8939) & (p[:, 2] <= .9501), 64)
    section(label + "Elbow", skin, lambda p: (s*p[:, 0] > .133) & (p[:, 2] > 1.09) & (p[:, 2] < 1.204), 64)
    section(label + "Knee", bpy.data.objects[label + " | Smoke silk"],
            lambda p: (p[:, 2] > .469) & (p[:, 2] < .591), 74)

# Select each buried cord end in bind space, independently of the moving clasp.
x, y, z = points(bpy.data.objects["Obijime | Knot"].data).T
ties = {side: (z > 1.046) & (y > -.136) & (sign * (x - .06281) > 0)
        for side, sign in (("inside", -1), ("outside", 1))}
assert all(mask.any() for mask in ties.values())
loose = {side: [] for side in ties}
facets = {}


grips = {name: dict(samples=0, maxMm=0., frame=None) for name in ("right", "left")}
bell = rig.pose.bones["EveningBell"]
hands = [rig.pose.bones[side + "_hand"] for side in grips]
curl = skin.data.shape_keys.key_blocks


def check_grip(frame):
    # Express the authored palm centre in the unposed hammer's local coordinates.
    inverse = bell.bone.matrix_local @ bell.matrix.inverted()
    for hand, side, key, x in zip(hands, grips, ("Grip.R", "Grip.L"), (.0385, -.0385)):
        if curl[key].value <= .99999:
            continue
        palm = hand.bone.head_local + Vector((x, 0, -.0605))
        world = hand.matrix @ hand.bone.matrix_local.inverted() @ palm
        offset = inverse @ world - bell.bone.head_local
        distance = offset.xy.length * 1000
        info = grips[side]
        info["samples"] += 1
        if distance > info["maxMm"]:
            info.update(maxMm=distance, frame=frame)


def check(frame, armed):
    scene.frame_set(int(frame), subframe=frame % 1)
    deps = bpy.context.evaluated_depsgraph_get()
    trees, coords, bounds = {}, {}, {}
    if armed:
        check_grip(frame)

    def box(ob):
        if ob not in bounds:
            b = ob.evaluated_get(deps).bound_box
            bounds[ob] = (*b[0], *b[6])
        return bounds[ob]

    for key, parts in ground.items():
        if key == "bell" and not armed:
            continue
        height = 1000 * min(box(ob)[2] for ob in parts)
        if height < floor[key]["minMm"]:
            floor[key].update(minMm=round(height, 5), frame=frame)
    for key, (ob, ix, baseline) in sections.items():
        if ob not in coords:
            coords[ob] = points(ob.evaluated_get(deps).data)
        ratio = float(np.min(area(coords[ob][ix]) / baseline))
        if ratio < minimum[key]["minAreaRatio"]:
            minimum[key].update(minAreaRatio=round(ratio, 6), frame=frame)
    # Use centimetres so even the narrow crease in the thumb web is resolved.
    def tree(ob):
        if ob in trees:
            return trees[ob]
        mesh = ob.evaluated_get(deps).data
        if ob not in coords:
            coords[ob] = points(mesh)
        # Blender can flip a quad's diagonal as the sleeve folds (F1 → F621).
        # Reuse the Python list only when this pose has the same triangles.
        mesh.calc_loop_triangles()
        faces = np.empty((len(mesh.loop_triangles), 3), np.int32)
        mesh.loop_triangles.foreach_get("vertices", faces.ravel())
        if ob not in facets or not np.array_equal(faces, facets[ob][1]):
            facets[ob] = faces.tolist(), faces
        trees[ob] = BVHTree.FromPolygons((coords[ob]*100).tolist(), facets[ob][0], all_triangles=True)
        return trees[ob]

    inspect_frame(frame, armed, objects, box, tree, tree(skin), facets[skin][1], hits, folds, head_extent, 1000)
    for name, records in local_folds.items():
        ob = bpy.data.objects[name]
        check_self(frame, tree(ob), facets[ob][1], records)
    for (a, b), records in interfaces.items():
        overlap = tree(bpy.data.objects[a]).overlap(tree(bpy.data.objects[b]))
        if overlap:
            records.append([frame, len(overlap), *overlap[0]])
    bow = bpy.data.objects["Obijime | Knot"]
    sash = bpy.data.objects["Sash | Folded silk"]
    for name, peak in embroidery.items():
        # Include the height of the raised motif. Measure every vertex against the moving sash.
        detail = bpy.data.objects[name].evaluated_get(deps).data
        lookup = tree(sash).find_nearest
        height = 10 * max(lookup(p)[3] for p in (points(detail)*100).tolist())
        if height > peak["mm"]:
            peak.update(mm=round(height, 5), frame=frame)
    overlaps = tree(bow).overlap(tree(sash))
    # Both ends of the red cord are sewn into the sash above the hanging loops.
    ends = facets[bow][1][[i for i, _ in overlaps]]
    for side, mask in ties.items():
        if not len(ends) or not mask[ends].any():
            loose[side].append(frame)
    if frame in (1, 25, 39, 52, 64):
        cap = tree(bpy.data.objects["Bell | TapCap"])
        # The final 28 thumb rings and five terminal poles follow the 32 index rings.
        end = len(skin.data.vertices) - 28 * 48 - 5
        finger = coords[skin][end - 32*22:end]
        distances[int(frame)] = round(10 * min(cap.find_nearest(p)[3] for p in finger * 100), 4)


def forged_parts():
    # The head, mounting rings and striking faces are rigid. Inspect them in bind space.
    closed = {}
    fittings = [bpy.data.objects["Bell | " + n] for n in ("BellBack", "Crown", "Socket", "Pivot")]
    for ob in objects["hammer"] + fittings:
        mesh = ob.data
        bm = bmesh.new()
        bm.from_mesh(mesh)
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges) and bm.calc_volume(signed=True) > 0, ob.name
        bm.free()
        vertices = points(mesh)*100
        faces = np.array([t.vertices[:] for t in mesh.loop_triangles])
        crossed = {}
        tree = BVHTree.FromPolygons(vertices.tolist(), faces.tolist(), all_triangles=True)
        check_self(1, tree, faces, crossed)
        assert not crossed, (ob.name, crossed)
        closed[ob.name] = len(mesh.vertices)
    return closed


forgings = forged_parts()
assert len(forgings) == 16
embroidery = {"Sash | " + label: dict(mm=0, frame=None) for label in ("Gilt seams", "Crests", "Stitch")}
# The 60 fps source and both exported meshes share a 480 Hz inspection grid.
frames = present = pose_samples = 0
for name, first, last in clips:
    armed = name != "Quiet" and not name.endswith("Free")
    for tick in range(first * 8, last * 8 + 1):
        check(tick / 8, armed)
        pose_samples += 1
        if not tick % 8:
            frames += 1
            present += int(armed)
        if not pose_samples % 240:
            print(name, tick / 8, pose_samples, round(time.monotonic() - start, 1), flush=True)
    print(name, frames, pose_samples, round(time.monotonic() - start, 1), flush=True)
    output.write_text(json.dumps(dict(sourceSha256=fingerprint, frames=frames, heldFrames=held, armed=present,
                                      poseSamples=pose_samples, grips=grips, pairs=hits,
                                      geometry={k: [o.name for o in parts] for k, parts in objects.items()},
                                      skinSelfIntersections=folds, localSelfIntersections=local_folds, headExtent=head_extent,
                                      linings={a + "/" + b: v
                                               for (a, b), v in interfaces.items()},
                                      sections=minimum, looseTies=loose, forgings=forgings, embroidery=embroidery,
                                      tapClearanceMm=distances, floor=floor), indent=2) + "\n")
assert frames == 1807 and present == 1408 and pose_samples == 14365
assert floor["shoes"]["minMm"] > -.01, floor
assert [g["samples"] for g in grips.values()] == [11194, 6297], grips
assert max(g["maxMm"] for g in grips.values()) < .05, grips
assert max(d['mm'] for d in embroidery.values()) < 4., embroidery
assert not any(hits.values()), {k: len(v) for k, v in hits.items() if v}
assert not folds, len(folds)
assert not any(loose.values()), loose
assert not any(interfaces.values()), {k: v[:2] for k, v in interfaces.items() if v}
assert not any(local_folds.values()), {k: list(v)[:3] for k, v in local_folds.items()}
assert min(v["minAreaRatio"] for v in minimum.values()) > .6, minimum
assert min(v["minMm"] for v in floor.values()) > -.3, floor
assert max(distances[i] for i in [25, 52]) < 1.2 and distances[39] > 8, distances
