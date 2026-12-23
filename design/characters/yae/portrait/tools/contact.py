"""Check deformed Yae surfaces and joint cross-sections on the saved timeline."""
import hashlib
import json
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix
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
from surfaces import groups, tests, inspect_frame
sys.path.pop(0)

objects = {k: [o for o in rig.children if o.name.startswith(prefix)] for k, prefix in groups.items()}
assert all(objects.values())
skin = objects["skin"][0]
ground = {"hem": objects["train"], "bell": [o for o in rig.children if o.name.startswith("Bell |")],
          "shoes": [o for o in rig.children if o.name.endswith(("Outsole", "Heel tip", "Stacked heel"))]}
floor = {k: dict(minMm=1000, frame=None) for k in ground}
hits = {a + "/" + b: [] for a, values in tests.items() for b in values}
folds = {}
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

adjacent = triangles = None


def check(frame, armed):
    global adjacent, triangles
    scene.frame_set(int(frame), subframe=frame % 1)
    deps = bpy.context.evaluated_depsgraph_get()
    trees, coords, bounds = {}, {}, {}

    def tree(ob):
        if ob not in trees:
            trees[ob] = BVHTree.FromObject(ob, deps)
        return trees[ob]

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
            floor[key].update(minMm=round(height, 4), frame=frame)
    for key, (ob, ix, baseline) in sections.items():
        if ob not in coords:
            coords[ob] = points(ob.evaluated_get(deps).data)
        ratio = float(np.min(area(coords[ob][ix]) / baseline))
        if ratio < minimum[key]["minAreaRatio"]:
            minimum[key].update(minAreaRatio=round(ratio, 6), frame=frame)
    if adjacent is None:
        mesh = skin.evaluated_get(deps).data
        mesh.calc_loop_triangles()
        adjacent = np.empty((len(mesh.loop_triangles), 3), np.int32)
        mesh.loop_triangles.foreach_get("vertices", adjacent.ravel())
        triangles = adjacent.tolist()
    # Quads next to one another can still fold back across non-adjacent triangles
    # in the thumb web. Work at centimetre scale to resolve the fine return.
    surface = BVHTree.FromPolygons((coords[skin]*100).tolist(), triangles, all_triangles=True)
    inspect_frame(frame, armed, objects, box, tree, surface, adjacent, hits, folds)
    if frame in (1, 25, 39, 52, 64):
        cap = tree(bpy.data.objects["Bell | TapCap"])
        # The final 28 thumb rings and five terminal poles follow the 32 index rings.
        end = len(skin.data.vertices) - 28 * 48 - 5
        finger = coords[skin][end - 32*22:end]
        distances[frame] = round(1000 * min(cap.find_nearest(p)[3] for p in finger), 4)


frames = present = between = 0
for name, first, last in clips:
    armed = name != "Quiet" and not name.endswith("Free")
    for frame in range(first, last + 1):
        check(frame, armed)
        frames += 1
        present += int(armed)
        if 68 <= frame < 94 or 173 <= frame < 190:
            for part in (.25, .5, .75):
                check(frame + part, armed)
                between += 1
    print(name, frames, round(time.monotonic() - start, 1), flush=True)
    output.write_text(json.dumps(dict(sourceSha256=fingerprint, frames=frames, armed=present,
                                      handoffSubframes=between, pairs=hits,
                                      geometry={k: [o.name for o in parts] for k, parts in objects.items()},
                                      skinSelfIntersections=folds, sections=minimum,
                                      tapClearanceMm=distances, floor=floor), indent=2) + "\n")
assert frames == 1807 and present == 1408 and between == 129
assert not any(hits.values()), {k: len(v) for k, v in hits.items() if v}
assert not folds, len(folds)
assert min(v["minAreaRatio"] for v in minimum.values()) > .6, minimum
assert min(v["minMm"] for v in floor.values()) > -.3, floor
assert max(distances[i] for i in [25, 52]) < 1.2 and distances[39] > 8, distances
