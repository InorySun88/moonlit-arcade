import bpy,sys,os,math
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene
assert bpy.app.background and bpy.app.version==(5,2,2)
assert Path.cwd().parent.name in s.name.lower() and bpy.data.filepath
s.render.engine='CYCLES'
s.cycles.samples=5;s.cycles.max_bounces=3;s.cycles.use_denoising=True
s.render.resolution_percentage=100
s.render.resolution_x=802;s.render.resolution_y=682
s.render.filepath=sys.argv[-1]
s.render.image_settings.file_format='PNG'
print('proof',s.name,len(s.objects),s.frame_current,s.camera.data.ortho_scale)
bpy.ops.render.render(write_still=True)
