import bpy,sys,math
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene
assert bpy.app.background and bpy.app.version==(5,2,2) and Path.cwd().parent.name in s.name.lower() and bpy.data.filepath
s.render.engine='CYCLES'
s.cycles.samples=6;s.cycles.max_bounces=3;s.cycles.use_denoising=True
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
root=Path(sys.argv[-2])
def shoot(mode,ang,center=1.38,scale=.425,w=614,h=566,x=0,z=0,tilt=0):
    a=math.radians(ang)
    p=Vector((x,-z,center))
    cam=s.camera
    cam.data.ortho_scale=scale
    cam.location=p+Vector((5*math.sin(a),-5*math.cos(a),tilt))
    cam.rotation_euler=(p-cam.location).to_track_quat('-Z','Y').to_euler()
    s.render.resolution_x=w;s.render.resolution_y=h
    s.render.filepath=str(root)+'-'+mode+'.png'
    bpy.ops.render.render(write_still=True)
if 'b' in sys.argv[-1]:
    shoot('bust',0,1.213,.775,980,940,-.081)
    shoot('grip',-27,1.002,.246,816,650,-.278,.239,.924)
if 'f' in sys.argv[-1]:
    for n,a in enumerate([0,45,-90,180]):shoot('body'+str(n),a,.758,1.656,814,1272)
for col in bpy.data.collections:
    if col.name.startswith('08 '):col.hide_render=True
if 'h' in sys.argv[-1]:
    for n,a in enumerate([0,-55,-90,180]):shoot('face'+str(n),a)
if 'g' in sys.argv[-1]:
    bpy.data.collections['02 Hair'].hide_render=True
    mat=bpy.data.materials.new('Study')
    mat.diffuse_color=(.285,.274,.31,1)
    s.view_settings.exposure=-.38
    s.view_layers[0].material_override=mat
    for n,a in enumerate([0,55,-90,180]):shoot('grey'+str(n),a)
