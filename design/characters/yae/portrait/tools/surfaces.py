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
    "hammer": ("Bell | LeftAnvil", "Bell | RightAnvil", "Bell | BellShell", "Bell | BellWindow"),
    "silk": ("Silk | Ivory wrap", "Silk | Crossed"),
    "sleeve": ("Sleeve | Plum", "Sleeve | Cinnabar fold"),
    "bodice": ("Stays | Damascene", "Sash | Folded silk"),
    "sash": ("Obijime | Knot", "Near silk | Cinnabar", "Far silk | Cinnabar"),
    "backBow": ("Reverse | Obijime | Knot", "Reverse | Near silk | Cinnabar", "Reverse | Far silk | Cinnabar"),
    "train": ("Train | Evening", "Train | Back"),
    "pleats": ("Pleats | Damask", "Pleats | Petticoat", "Flounce | Alabaster"),
    "boots": ("left | Cordovan", "right | Cordovan", "left | Outsole", "right | Outsole"),
    "leftLeg": ("left | Thigh", "left | Smoke silk"),
    "rightLeg": ("right | Thigh", "right | Smoke silk"),
    "braid": ("Plait | Strand", "Plait | Twist", "Plait | Loosened wisps", "Ribbon | Folded silk", "Ribbon | Free ends"),
    "nape": ("Braid | Shoulder sweep", "Plait | Nape bridge"),
    "wisps": ("Temple | Ringlets", "Temple | Nape", "Veil | Nape tendrils", "Veil | Tendrils"),
    "pin": ("Ginkgo | Four folded leaves", "Ginkgo | Braided knot"),
    "brassard": ("Brassard | Brocade",),
}
tests = {
    "hammer": ["skin", "face", "silk", "sleeve", "bodice", "sash", "train", "pleats", "boots",
               "leftLeg", "rightLeg", "braid", "pin", "brassard"],
    "shaft": ["skin", "face", "silk", "sleeve", "bodice", "sash", "train", "pleats", "boots",
              "leftLeg", "rightLeg", "braid", "pin", "brassard"],
    "braid": ["skin", "silk", "sleeve", "sash", "train", "pleats", "brassard"],
    "nape": ["skin", "sleeve", "silk"],
    "wisps": ["skin", "sleeve", "silk", "brassard"],
    "sleeve": ["skin", "silk", "face", "bodice", "sash", "pleats", "train", "leftLeg", "rightLeg", "brassard"],
    "leftLeg": ["train", "pleats"],
    "rightLeg": ["train", "pleats"],
    "boots": ["train"],
    "sash": ["train"],
    "backBow": ["train", "pleats"],
    "brassard": ["face", "bodice", "sash"],
}


def inspect_frame(frame, armed, objects, box, tree, surface, adjacent, hits, folds):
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

    crossed = surface.overlap(surface)
    if crossed:
        ab = np.asarray(crossed, dtype=np.int32)
        a, b = ab[ab[:, 0] < ab[:, 1]].T
        sel = np.where(~np.any(adjacent[a, :, None] == adjacent[b, None, :], axis=(1, 2)))[0]
        if len(sel):
            folds[frame] = [len(sel), int(a[sel[0]]), int(b[sel[0]])]
    for a, obstacles in tests.items():
        if not armed and a in ("hammer", "shaft"):
            continue
        for b in obstacles:
            hit = crossing(a, b)
            if hit:
                hits[a + "/" + b].append(hit)


def read_meshes(root, folder, tier):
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
            for name, (label, start, length, offset, count) in ranges.items():
                if material != label:
                    continue
                part = slice(offset, offset+count)
                active = [(i, key, d[part]) for i, key, d in morphs if d[part].any()]
                faces = index[start//3:(start+length)//3] - offset
                assert faces.max() < count
                meshes[name] = (p[part], faces, joint[part], weight[part], active)
        samples = get("f4", len(meta["frames"]), meta["width"])
        assert not src.read() and len(meshes) == len(ranges)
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

        inspect_frame(frame, armed, objects, box, tree, tree(skin), adjacent, hits, folds)
        if frame in (25, 39, 52):
            cap = tree("Bell | TapCap")
            distances[frame] = round(10 * min(cap.find_nearest(p)[3] for p in coords[skin][finger]), 5)
        if frame % 1 == 0:
            frames += 1
            present += int(armed)
            if frames % 300 == 0:
                print(tier, frames, round(time.monotonic() - start, 1), flush=True)
    assert (frames, present, len(samples)-frames) == (1807, 1408, 129)
    assert not any(hits.values()), {k: v[:2] for k, v in hits.items() if v}
    assert not folds, list(folds.items())[:3]
    assert max(distances[i] for i in [25, 52]) < 1.2 and distances[39] > 8
    return dict(sha256=meta["sha256"], frames=frames, armed=present, handoffSubframes=len(samples)-frames,
                pairs=hits, geometry=objects, skinSelfIntersections=folds, tapClearanceMm=distances)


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
        (folder / "surfaces.json").write_text(json.dumps(results, indent=2) + "\n")
        print(tier, results[tier]["tapClearanceMm"], flush=True)
