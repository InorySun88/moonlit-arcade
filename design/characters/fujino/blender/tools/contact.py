"""Inspect selected evaluated surfaces on Fujino's original Blender timeline."""
import json
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix
from mathutils.bvhtree import BVHTree

scene = bpy.context.scene
rig = bpy.data.objects["Fujino"]
assert bpy.app.background and scene.name == "Fujino • Lion Oath"
clips = json.loads(rig["takes"])
# Intentionally overlapping garment seams, straps and palms around the grip
# are not separate obstacles. Test surfaces that must visibly stay apart.
groups = {
    "sword": ("Greatsword |",),
    "face": ("Portrait | Amber", "Spectacles | Garnet lacquer"),
    "armour": ("Lion armour |",),
    "hem": ("Train | Kimono", "Train | Woven", "Cascade hem |"),
    "legs": ("Hosiery | Silk", "Hosiery | Porcelain", "Heeled boots |"),
    "skirt": ("Pleated skirt | Kimono", "Pleated skirt | Obi fold", "Pleated skirt | Chased"),
    "bodice": ("Neckline | Crossed", "Waist | Gilded", "Obi | Obi", "Neckline | Porcelain"),
    "sleeve": ("Flutter |",),
    "fingers": ("Left arm | Porcelain",),
    "upper": ("Neckline | Porcelain",),
    "arm": ("Left arm | Porcelain",),
    "rightArm": ("Sword arm | Porcelain",),
    "gauntlet": ("Sword arm | Phalanges", "Sword arm | Finger lames", "Sword arm | Knuckles"),
    "collar": ("Choker |",),
    "earrings": ("Pendulum |",),
    "obi": ("Obi |", "Waist |"),
    "chest": ("Neckline |",),
    "lining": ("Pleated skirt | Aubergine", "Pleated skirt | Dark"),
    "tail": ("Cascade |", "Ribbons |", "Wisps | Spiral", "Wisps | Undercurl"),
    "locks": ("Fringe | Black", "Temple |", "Wisps | Bangs"),
    "flowers": ("Kanzashi |",),
    "glasses": ("Spectacles |",),
    "tassels": ("Tassels |",),
    "petals": ("Train | Wisteria",),
    "garters": ("Oath clasp |", "Hosiery | Obsidian", "Hosiery | Sun gold", "Hosiery | Chased"),
}
tests = {
    "sword": ["armour", "flowers", "earrings", "glasses", "collar", "arm", "rightArm", "obi", "chest", "lining",
              "face", "bodice", "sleeve", "hem", "legs", "skirt", "tassels", "tail", "locks", "petals", "garters"],
    "armour": ["glasses", "hem", "garters", "face", "locks", "flowers", "sleeve", "legs", "skirt", "fingers", "tassels", "tail", "collar", "earrings"],
    "sleeve": ["legs", "fingers", "face", "garters", "arm", "chest", "obi", "skirt", "lining", "tassels"],
    "fingers": ["bodice", "legs", "face", "glasses", "locks", "flowers", "earrings", "obi", "collar", "tassels"],
    "arm": ["locks", "obi", "skirt"],
    "upper": ["locks", "obi", "skirt"],
    "gauntlet": ["face", "locks", "flowers", "sleeve", "fingers", "legs", "hem", "skirt", "tassels", "bodice", "glasses"],
    "hem": ["legs", "garters"],
    "skirt": ["legs"],
    "tail": ["bodice", "hem", "arm", "sleeve", "legs"],
    "tassels": ["legs", "garters"],
    "petals": ["legs", "garters"],
}
source = {key: [o for o in rig.children if o.name.startswith(prefix)] for key, prefix in groups.items()}
assert all(source.values())
# BVHTree.FromObject uses object space. Every part shares the rig's coordinates.
assert all(o.matrix_local == Matrix.Identity(4) and not o.animation_data for o in rig.children)

# The left hand is continuous with the forearm. The deltoids now belong to the torso.
# Keep their collision checks separate from the rest of the same mesh.
arm = source["arm"][0]
body = source["upper"][0]
subsets = {
    "fingers": [p.vertices[:] for p in arm.data.polygons if p.center.z < .965],
    "upper": [p.vertices[:] for p in body.data.polygons if p.center.x > .13 and p.center.z > 1.275],
}
assert all(subsets.values())
# Ignore adjacent faces of each continuous skin surface.
skin = {"arm": arm, "chest": body, "rightArm": source["rightArm"][0]}
adjacent = {key: [set(p.vertices) for p in obj.data.polygons] for key, obj in skin.items()}
self_hits = {obj.name: [] for obj in skin.values()}
# Track the original 44 samples around each wrist ring, now without a duplicated seam.
points = np.empty((len(arm.data.vertices), 3), np.float32)
arm.data.vertices.foreach_get("co", points.ravel())
indices = np.flatnonzero((points[:, 2] >= .956) & (points[:, 2] <= 1.04)).reshape(-1, 44)
assert len(indices) >= 10 and np.all(np.ptp(points[indices, 2], axis=1) < .00001)


def rings(mesh):
    mesh.vertices.foreach_get("co", points.ravel())
    return points[indices]


def area(rows):
    loop = rows - rows[:, :1]
    return np.linalg.norm(np.cross(loop, np.roll(loop, -1, axis=1)).sum(axis=1), axis=1) / 2

baseline = area(rings(arm.data))
wrist = {"minAreaRatio": 1., "frame": None}
touch = {}
lower = {
    "hem": [o for o in rig.children if o.name.startswith(("Train |", "Cascade hem |"))],
    "boots": [o for o in rig.children if o.name.startswith("Heeled boots |")],
    "sword": source["sword"]
}
floor = {key: {"minMm": 1000., "frame": None} for key in lower}

hits = {a + "/" + b: [] for a, targets in tests.items() for b in targets}
silk = bpy.data.objects["Flutter | Wisteria damask"]
assert len(silk.data.polygons) == 64 * 30


def seam_contact(sleeves, obstacles, other):
    # Only the first two rows at the closed upper-arm seam may meet
    # neighbouring skin and silk. Keep testing the opening and falling edge.
    for surface, obstacle in zip(source[other], obstacles):
        threshold = 1.30 if other == "arm" else 1.275
        for part, tree in zip(source["sleeve"], sleeves):
            for face, cloth_face in obstacle.overlap(tree):
                if (part == silk and cloth_face < 2 * 64
                        and surface.data.polygons[face].center.z > threshold):
                    continue
                return True
    return False


frames = 0
armed = 0
subframes = 0
start = time.monotonic()
# Distances to the deformed hand surfaces, sampled along the 210 mm grip.
grip = {}


def check_grip(frame, group):
    bone = rig.pose.bones["Lionheart"]
    up = (bone.matrix @ bone.bone.matrix_local.inverted()).col[2].xyz
    axis = [bone.matrix.translation + up * (i * .005) for i in range(-21, 22)]
    palm = group("arm")[0]
    left = min(palm.find_nearest(p)[-1] for p in axis)
    right = min(tree.find_nearest(p)[-1] for tree in group("gauntlet") for p in axis)
    for key, distance in (("minLeft", left), ("minRight", right), ("maxNearest", min(left, right))):
        mm = round(distance * 1000, 4)
        if key not in grip or (mm > grip[key]["mm"] if key == "maxNearest" else mm < grip[key]["mm"]):
            grip[key] = dict(mm=mm, frame=frame)


def check(frame, weapon):
    scene.frame_set(int(frame), subframe=frame % 1)
    deps = bpy.context.evaluated_depsgraph_get()
    trees = {}
    for key, parts in lower.items():
        if key == "sword" and not weapon:
            continue
        # All parts use the same origin. Blender's evaluated bounding box
        # encloses the actual deformed mesh, including its modifiers.
        minimum = min(o.evaluated_get(deps).bound_box[0][2] for o in parts)
        if minimum * 1000 < floor[key]["minMm"]:
            floor[key].update(minMm=round(minimum * 1000, 4), frame=frame)
    ratio = (area(rings(arm.evaluated_get(deps).data)) / baseline).min()
    if ratio < wrist["minAreaRatio"]:
        wrist.update(minAreaRatio=round(float(ratio), 6), frame=frame)

    def group(key):
        if key not in trees:
            if key in subsets:
                verts = source[key][0].evaluated_get(deps).data.vertices
                trees[key] = [BVHTree.FromPolygons([v.co for v in verts], subsets[key])]
            else:
                trees[key] = [BVHTree.FromObject(o, deps) for o in source[key]]
        return trees[key]

    if weapon:
        check_grip(frame, group)
    for key, obj in skin.items():
        polygons = adjacent[key]
        tree = group(key)[source[key].index(obj)]
        if any(polygons[i].isdisjoint(polygons[j]) for i, j in tree.overlap(tree)):
            self_hits[obj.name].append(frame)
    if frame == 86:
        tree = group("fingers")[0]
        distance = min(tree.find_nearest(vertex.co)[-1]
                       for o in source["glasses"]
                       if o.name in ("Spectacles | Four point hinges", "Spectacles | Garnet pins")
                       for vertex in o.evaluated_get(deps).data.vertices)
        touch.update(frame=frame, handToHingeMm=round(1000 * distance, 4))
    for a, obstacles in tests.items():
        if a == "sword" and not weapon:
            continue
        for b in obstacles:
            if a == "sword" and b == "arm":
                # The palm and forearm share a mesh. Only the palm may touch the grip.
                forearm = group("arm")[0]
                crossed = any(arm.data.polygons[k].center.z >= .965
                              for part in group("sword") for k, _ in forearm.overlap(part))
            elif a == "sleeve" and b in ("arm", "chest"):
                crossed = seam_contact(group(a), group(b), b)
            else:
                crossed = any(x.overlap(y) for x in group(a) for y in group(b))
            if crossed:
                hits[a + "/" + b].append(frame)


def report():
    return dict(frames=frames, armed=armed, handoffSubframes=subframes, grip=grip, pairs=hits,
                skinSelfIntersections=self_hits, floor=floor, leftWrist=wrist, touch=touch,
                geometry={k: [o.name for o in group] for k, group in source.items()})


for name, first, last in clips:
    weapon = name != "Unarmed" and not name.endswith("Free")
    for frame in range(first, last + 1):
        check(frame, weapon)
        frames += 1
        armed += int(weapon)
        # Include both the initial catch and the gauntlet opening and closing again.
        if 501 <= frame < 570 or 1071 <= frame < 1145:
            for step in (.25, .5, .75):
                check(frame + step, weapon)
                subframes += 1
    print("Evaluated", name, frames, round(time.monotonic() - start, 2), flush=True)
    Path(sys.argv[sys.argv.index("--") + 1]).write_text(json.dumps(report(), indent=2) + "\n")

assert frames == 1567 and armed == 1168 and subframes == 429
assert grip["minLeft"]["mm"] > 14 and grip["minRight"]["mm"] > 14 and grip["maxNearest"]["mm"] < 18, grip
assert floor["hem"]["minMm"] > 0 and all(row["minMm"] > -.25 for row in floor.values()), floor
assert touch["handToHingeMm"] < 2., touch
assert wrist["minAreaRatio"] > .66, wrist
assert not any(self_hits.values()), self_hits
assert not any(hits.values()), {k: v for k, v in hits.items() if v}
