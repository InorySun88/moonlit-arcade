"""Verify that the separate head study remains editable and self-contained."""
from pathlib import Path
import bpy

assert bpy.app.background
rig=bpy.data.objects['Mifuyu']
assert not rig.animation_data and bpy.context.scene.frame_end==1
assert len(rig.data.bones)==46
maps=[i for i in bpy.data.images if i.source=='FILE' and i.users]
assert len(maps)==1 and maps[0].packed_file and Path(maps[0].filepath).name=='face.png'
assert all(o.users_collection[0].name[:2] in ('01','02') for o in rig.children)
neck=bpy.data.objects['Mantle | Rose ivory']
assert min(v.co.z for v in neck.data.vertices)>1.219
assert all(name in neck.vertex_groups for name in ('neck','head','right_clavicle','left_clavicle'))
assert 'Blink' in bpy.data.objects['Face | Tea light'].data.shape_keys.key_blocks
print('Verified hairless face, shoulder weights and packed texture.',flush=True)
