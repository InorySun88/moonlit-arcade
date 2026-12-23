"""Yae surface pairs shared by the editable scene and both GLB mesh checks."""
import hashlib
import json
import sys
import time
from pathlib import Path

import numpy as np
from mathutils.bvhtree import BVHTree

# Contact checks use evaluated geometry, including corrective shapes and subdivision.
# Garment seams, straps, embroidery and overlapping hair locks are intentional.
groups = {
    "skin": ("Skin | Continuous shoulders",),
    "face": ("Face |",),
    "shaft": ("Bell | Walnut", "Bell | TapCap", "Bell | Crown", "Bell | Socket"),
    "hammer": ("Bell | Left", "Bell | Right", "Bell | BellShell", "Bell | BellWindow"),
    "silk": ("Silk | Ivory wrap", "Silk | Crossed"),
    "sleeve": ("Sleeve | Plum", "Sleeve | Cinnabar fold", "Sleeve | Lining"),
    "bodice": ("Stays | Damascene", "Sash | Folded silk"),
    "waistband": ("Sash | Folded silk",),
    "flounce": ("Flounce | Alabaster",),
    "sash": ("Obijime | Knot", "Obijime | Ginkgo clasp", "Near silk | Cinnabar", "Far silk | Cinnabar"),
    "backBow": ("Reverse | Obijime | Knot", "Reverse | Obijime | Ginkgo clasp", "Reverse | Near silk | Cinnabar", "Reverse | Far silk | Cinnabar"),
    "train": ("Train | Evening", "Train | Back", "Train | Ivory ruffle", "Train | Red damask", "Train | Cochineal"),
    "pleats": ("Pleats | Damask", "Pleats | Petticoat", "Pleats | Return ",
               "Flounce | Alabaster", "Flounce | Scarlet", "Flounce | Ruffled red lining"),
    "boots": ("left | Cordovan", "right | Cordovan", "left | Outsole", "right | Outsole"),
    "leftLeg": ("left | Thigh", "left | Smoke silk"),
    "rightLeg": ("right | Thigh", "right | Smoke silk"),
    "braid": ("Plait | Strand", "Plait | Twist", "Plait | Loosened wisps", "Ribbon | Folded silk", "Ribbon | Gold threads", "Ribbon | Free ends"),
    "nape": ("Braid | Shoulder sweep", "Plait | Nape bridge", "Braid | Behind the ear"),
    "pendants": ("Tassel ", "Ginkgo | Bead", "Ginkgo | Gilt rings"),
    "wisps": ("Temple | Ringlets", "Temple | Nape", "Veil | Nape tendrils", "Veil | Tendrils"),
    "crown": ("Crown |", "Fringe |", "Veil | Combed glints", "Veil | Occipital threads", "Veil | Interlace",
              "Veil | Fold wisps", "Veil | Golden flyaways", "Veil | Lace fringe", "Veil | Light threads", "Veil | Strays"),
    "earrings": ("Earring |",),
    "pin": ("Ginkgo | Folded leaves", "Ginkgo | Braided knot"),
    # The turned lining closes the gap to the arm. Check only the exterior and its raised setting.
    "brassard": ("Brassard | Brocade", "Brassard | Tracery", "Brassard | Studs"),
}
tests = {
    "hammer": ["skin", "face", "silk", "sleeve", "bodice", "sash", "train", "pleats", "boots",
               "leftLeg", "rightLeg", "braid", "pin", "brassard", "nape", "wisps", "pendants"],
    "shaft": ["skin", "face", "silk", "sleeve", "bodice", "sash", "train", "pleats", "boots",
              "leftLeg", "rightLeg", "braid", "pin", "brassard", "nape", "wisps", "pendants"],
    "braid": ["skin", "silk", "sleeve", "sash", "train", "pleats", "brassard"],
    "nape": ["skin", "sleeve", "silk"],
    "pendants": ["nape", "braid", "wisps", "skin", "sleeve"],
    "wisps": ["skin", "sleeve", "silk", "brassard"],
    "sleeve": ["skin", "silk", "face", "bodice", "sash", "pleats", "train", "leftLeg", "rightLeg", "brassard"],
    "leftLeg": ["train", "pleats"],
    "rightLeg": ["train", "pleats"],
    "boots": ["train"],
    "sash": ["train", "skin", "pleats"],
    "flounce": ["waistband"],
    "crown": ["skin", "sleeve", "brassard"],
    "earrings": ["skin", "sleeve", "brassard", "wisps", "nape", "crown", "braid", "pendants"],
    "backBow": ["train", "pleats", "skin"],
    "brassard": ["face", "bodice", "sash", "silk", "skin"],
}


# The red ruffle falls over the back panel. Only the web model omits its piping.
rear_edges = ("Train | Back", "Train | Red damask", "Train | Back turn", "Train | Back binding")
# The top edge of each stocking sits under the band. Check both faces of
# each band, both straps and clearance between the legs through a stride.
leg_layers = []
leg_parts = ("Thigh", "Smoke silk", "Ribbon band")
for side in ("left | ", "right | "):
    for part in ("Thigh", "Smoke silk"):
        leg_layers.append((side + "Ribbon band", side + part))
    for edge in ("0", "3"):
        leg_layers.append((side + "Thigh", side + "Stocking strap " + edge))
leg_layers += [("left | " + a, "right | " + b) for a in leg_parts for b in leg_parts]
flexing = tuple(dict.fromkeys(name for pair in leg_layers for name in pair)) + ("Face | Cheek & profile",)


def check_self(frame, surface, adjacent, records):
    crossed = surface.overlap(surface)
    if crossed:
        ab = np.asarray(crossed, dtype=np.int32)
        a, b = ab[ab[:, 0] < ab[:, 1]].T
        sel = np.where(~np.any(adjacent[a, :, None] == adjacent[b, None, :], axis=(1, 2)))[0]
        if len(sel):
            records[frame] = [len(sel), int(a[sel[0]]), int(b[sel[0]])]


def inspect_frame(frame, armed, objects, box, tree, surface, adjacent, hits, folds, head_extent, to_mm):
    def crossing(a, b):
        for ob in objects[a]:
            u = box(ob)
            for other in objects[b]:
                v = box(other)
                if any(u[k] > v[k+3] or v[k] > u[k+3] for k in range(3)):
                    continue
                overlap = tree(ob).overlap(tree(other))
                if overlap:
                    return [frame, getattr(ob, "name", ob), getattr(other, "name", other), len(overlap), *overlap[0]]
        return None

    # Collision checks cannot detect a whole lock displaced outside the actor.
    # Measure short head details against the cheek in the current pose, excluding the long braid.
    cheek = next(o for o in objects["face"] if getattr(o, "name", o) == "Face | Cheek & profile")
    b = box(cheek)
    center = [(b[i]+b[i+3])*.5 for i in range(3)]
    for group in ("wisps", "crown", "earrings", "nape", "pin", "pendants"):
        for part in objects[group]:
            distance = float(max(abs(x-center[i % 3]) for i, x in enumerate(box(part)))) * to_mm
            assert distance < 450, (frame, getattr(part, "name", part), distance)
            if distance > head_extent["mm"]:
                head_extent.update(mm=distance, frame=frame, part=getattr(part, "name", part))

    check_self(frame, surface, adjacent, folds)
    for a, obstacles in tests.items():
        if not armed and a in ("hammer", "shaft"):
            continue
        for b in obstacles:
            hit = crossing(a, b)
            if hit:
                hits[a + "/" + b].append(hit)


def read_meshes(root, folder, tier, grouped=False):
    file = "Yae-Web.glb" if tier == "web" else "Yae.glb"
    meta = json.loads((folder / (tier + ".json")).read_text())
    with (root / file).open("rb") as model:
        assert meta["sha256"] == hashlib.file_digest(model, "sha256").hexdigest()
    ranges = json.loads((root / "review/ranges.json").read_text())[file]
    meshes = {}
    with (folder / (tier + ".raw")).open("rb") as src:
        def get(dtype, count, width):
            return np.fromfile(src, dtype, count*width).reshape(count, width)

        for material, (n, size, first, keys) in meta["layout"].items():
            p, index = get("f4", n, 3), get("u4", size//3, 3)
            joint, weight = get("u1", n, 4), get("u2", n, 4) / np.float32(65535)
            morphs = [(first+i, key, get("f4", n, 3)) for i, key in enumerate(keys)]
            if grouped:
                meshes[material] = p, index, joint, weight, morphs
                continue
            for name, (label, start, length, offset, count) in ranges.items():
                if material != label:
                    continue
                part = slice(offset, offset+count)
                active = [(i, key, d[part]) for i, key, d in morphs if d[part].any()]
                faces = index[start//3:(start+length)//3] - offset
                assert faces.max() < count
                meshes[name] = (p[part], faces, joint[part], weight[part], active)
        samples = get("f4", len(meta["frames"]), meta["width"])
        assert not src.read() and len(meshes) == len(meta["layout"] if grouped else ranges)
    return meta, meshes, samples


def deform(mesh, matrices, sample):
    p, _, joint, weight, morphs = mesh
    for i, _, d in morphs:
        if sample[i]:
            p = p + sample[i]*d
    result = np.zeros_like(p)
    for i in range(4):
        active = weight[:, i] > 0
        if not active.any():
            continue
        mat = matrices[joint[active, i]]
        local = np.einsum("kij,kj->ki", mat[:, :, :3], p[active]) + mat[:, :, 3]
        result[active] += weight[active, i, None]*local
    return result*100


def check_import(root, folder, tier):
    """Compare each deformed vertex after Blender imports the exact GLB played by Three."""
    import bpy

    meta, batches, samples = read_meshes(root, folder, tier, grouped=True)
    budget = json.loads((root / "budget.json").read_text())
    spec = budget[tier]
    # This runs only in the disposable background process. Import into an
    # empty scene so the editor's existing material and action names are free.
    assert bpy.app.background and Path(bpy.utils.user_resource("CONFIG")).resolve().is_relative_to(folder)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Yae • Evening Bell | Portrait"
    scene.render.fps = budget["master"]["fps"]
    assert bpy.ops.import_scene.gltf(filepath=str(root / spec["file"])) == {"FINISHED"}
    data = bpy.data
    arm, = [obj for obj in scene.objects if obj.type == "ARMATURE"]
    # The importer creates its own control shape. Only the bound meshes ship.
    objects = {obj.data.materials[0].name: obj for obj in scene.objects if obj.type == "MESH"
               and any(mod.type == "ARMATURE" and mod.object == arm for mod in obj.modifiers)}
    images = [im for im in data.images if im.source == "FILE"]
    assert set(objects) == set(batches) and len(arm.data.bones) == spec["bones"]
    assert set(data.actions.keys()) == set(spec["actions"])
    assert len(images) == spec["maps"] and all(im.packed_file for im in images)
    assert sum(len(o.data.vertices) for o in objects.values()) == spec["vertices"]
    assert sum(len(o.data.loop_triangles) for o in objects.values()) == spec["triangles"]
    animated = [arm, *(o.data.shape_keys for o in objects.values() if o.data.shape_keys)]
    slots = [(obj.animation_data, obj.animation_data.action_slot.identifier) for obj in animated]
    peak = dict(maxMm=-1)
    start = time.monotonic()
    for i, ((frame, _), sample) in enumerate(zip(meta["frames"], samples), 1):
        clip, first, _ = next(t for t in budget["master"]["takes"] if t[1] <= frame <= t[2])
        action = data.actions[clip]
        if arm.animation_data.action != action:
            active = {slot.identifier: slot for slot in action.slots}
            for anim, name in slots:
                anim.action = action
                anim.action_slot = active[name]
        scene.frame_set(int(frame) - first, subframe=frame % 1)
        deps = bpy.context.evaluated_depsgraph_get()
        matrices = sample[:55*16].reshape(55, 4, 4).transpose(0, 2, 1)[:, :3]
        for label, obj in objects.items():
            evaluated = obj.evaluated_get(deps)
            expected = deform(batches[label], matrices, sample)
            p = np.empty_like(expected)
            evaluated.data.vertices.foreach_get("co", p.ravel())
            m = np.asarray(evaluated.matrix_world, np.float32)
            world = (p @ m[:3, :3].T + m[:3, 3])[:, [0, 2, 1]]
            world[:, 2] *= -1
            error = np.linalg.norm(world*100 - expected, axis=1)*10
            j = int(error.argmax())
            assert error[j] < .02, (tier, clip, frame, label, j, error[j])
            if error[j] > peak["maxMm"]:
                peak.update(maxMm=float(error[j]), frame=frame, part=label, vertex=j)
        if i % 1000 == 0:
            print("import-" + tier, frame, i, round(time.monotonic()-start, 1), flush=True)
    peak["maxMm"] = round(peak["maxMm"], 6)
    return dict(blender=bpy.app.version_string, poseSamples=i, vertices=spec["vertices"], **peak)


def audit(root, folder, tier):
    meta, meshes, samples = read_meshes(root, folder, tier)
    objects = {k: [n for n in meshes if n.startswith(prefix)] for k, prefix in groups.items()}
    assert all(objects.values())
    skin = objects["skin"][0]
    adjacent = meshes[skin][1]
    faces = {n: data[1].tolist() for n, data in meshes.items()}
    # The tapping index is the part of the skin that moves between these two shapes.
    changes = {key: delta for _, key, delta in meshes[skin][4]}
    finger = np.linalg.norm(changes["Tap"] - changes["Rest"], axis=1) > .011
    hits = {a + "/" + b: [] for a, obstacles in tests.items() for b in obstacles}
    folds, distances = {}, {}
    head_extent = dict(mm=0)
    panels = [
        ("Sleeve | Plum", "Sleeve | Lining"), ("Sleeve | Plum", "Sleeve | Cinnabar fold"),
        ("Sleeve | Lining", "Sleeve | Cinnabar fold"),
        ("Flounce | Alabaster", "Flounce | Ruffled red lining"),
        ("Pleats | Damask", "Pleats | Petticoat"), ("Train | Back", "Train | Red damask"),
    ]
    # A long diagonal above the first gold leaf can cut through the turned
    # petticoat edge when either run lifts the knee. Test both cloth finishes.
    panels.append(("Pleats | Return 1", "Train | Evening"))
    if tier == "portrait":
        panels.append(("Pleats | Return 1", "Train | Cochineal"))
    panels.extend(leg_layers)
    # On web the two finishes of each of these sheets are identical surfaces with
    # opposite winding. verify.mjs checks their topology, weights and shape deltas.
    finishes = [("Flounce | Alabaster", "Flounce | Scarlet"), ("Train | Evening", "Train | Cochineal")]
    linings = {(a, b): [] for a, b in (panels + finishes if tier == "portrait" else panels)}
    for edge in rear_edges if tier == "portrait" else rear_edges[:2]:
        linings["Flounce | Ruffled red lining", edge] = []
    local_folds = {name: {} for name in flexing}
    neighbors = {name: meshes[name][1] for name in flexing}
    for name in dict.fromkeys(part for pair in panels + finishes for part in pair):
        p, f, j, w, morphs = meshes[name]
        # UV seams split one sewn vertex into multiple copies. Only join points
        # with the same rest coordinates, joint influences and every shape delta.
        rows = np.column_stack((p, j, w, *(d for _, _, d in morphs)))
        neighbors[name] = np.unique(rows, axis=0, return_inverse=True)[1].ravel()[f]
        local_folds[name] = {}
    frames = present = 0
    start = time.monotonic()
    for (frame, armed), sample in zip(meta["frames"], samples):
        matrices = sample[:55*16].reshape(55, 4, 4).transpose(0, 2, 1)[:, :3]
        coords, bounds, trees = {}, {}, {}

        def box(name):
            if name not in coords:
                p = coords[name] = deform(meshes[name], matrices, sample)
                bounds[name] = (*p.min(0), *p.max(0))
            return bounds[name]

        def tree(name):
            if name not in trees:
                box(name)
                trees[name] = BVHTree.FromPolygons(coords[name].tolist(), faces[name], all_triangles=True)
            return trees[name]

        inspect_frame(frame, armed, objects, box, tree, tree(skin), adjacent, hits, folds, head_extent, 10)
        for name, records in local_folds.items():
            check_self(frame, tree(name), neighbors[name], records)
        for (a, b), records in linings.items():
            crossed = tree(a).overlap(tree(b))
            if crossed:
                records.append([frame, len(crossed), *crossed[0]])
        if frame in (25, 39, 52):
            cap = tree("Bell | TapCap")
            distances[frame] = round(10 * min(cap.find_nearest(p)[3] for p in coords[skin][finger]), 5)
        if frame % 1 == 0:
            frames += 1
            present += int(armed)
            if frames % 60 == 0:
                print(tier, frame, frames, round(time.monotonic() - start, 1), flush=True)
    assert (frames, present, len(samples)) == (1807, 1408, 14365)
    assert not any(hits.values()), {k: v[:2] for k, v in hits.items() if v}
    assert not folds, list(folds.items())[:3]
    assert not any(local_folds.values()), {k: list(v)[:3] for k, v in local_folds.items()}
    assert not any(linings.values()), {k: v[:3] for k, v in linings.items() if v}
    assert max(distances[i] for i in [25, 52]) < 1.2 and distances[39] > 8
    return dict(sha256=meta["sha256"], frames=frames, armed=present,
                poseSamples=len(samples),
                pairs=hits, geometry=objects, skinSelfIntersections=folds, headExtent=head_extent,
                linings={a + "/" + b: v for (a, b), v in linings.items()},
                localSelfIntersections=local_folds, tapClearanceMm=distances)


if __name__ == "__main__":
    import bpy

    root = Path(__file__).resolve().parents[1]
    folder = Path(sys.argv[-1]).resolve()
    assert folder.is_relative_to(root / ".qa") and bpy.app.background
    assert bpy.context.scene.name == "Yae • Evening Bell | Portrait"
    assert Path(bpy.utils.user_resource("CONFIG")).resolve().is_relative_to(folder)
    results = {}
    for tier in ["web", "portrait"]:
        results[tier] = audit(root, folder, tier)
        results[tier]["blenderImport"] = check_import(root, folder, tier)
        (folder / "surfaces.json").write_text(json.dumps(results, indent=2) + "\n")
        print(tier, results[tier]["tapClearanceMm"], flush=True)
