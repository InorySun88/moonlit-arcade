"""Shared Cycles camera for the review plates and motion reel."""
import json
import sys
from math import sin, cos, radians
from pathlib import Path

import bpy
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


if __name__ == "__main__":
    plan = json.loads((target.parent / "timeline.json").read_text())
    takes = {n: (a, b) for n, a, b in json.loads(actor['takes'])}
    assert len(plan) == 1970 and scene.render.fps == 60
    scene.render.use_persistent_data = True
    scene.render.image_settings.color_mode = "RGB"
    for i, shot in enumerate(plan):
        frame = shot["absolute"]
        first, last = takes[shot["id"]]
        assert first <= frame <= last and shot["fr"] == frame - first
        scene.frame_set(int(frame), subframe=frame % 1)
        center = [100 * shot[k] for k in ("x", "c", "z")]
        snap(f"{i:04}", center, 100 * shot["s"], shot["yaw"], shot["t"], (1200, 1200), 16)
