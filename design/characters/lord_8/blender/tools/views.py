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
import json
arm=next(o for o in s.objects if o.type=='ARMATURE')
role=json.loads(arm['role'])
def at(n):
    x,y,z=arm.pose.bones[n].head
    return (x,z,-y)
def focus(mode,n,angle,up,span,w=768,h=740,tilt=0):
    x,y,z=at(n)
    shoot(mode,angle,y+up,span,w,h,x,z,tilt)
if 'p' in sys.argv[-1]:
    s.frame_set(next(m.frame for m in s.timeline_markers if m.name.startswith('Display ')))
    shoot('plate',0,role['gaze'],role['frame'],1260,1231)
    focus('spark','LeftHand',32,-.024,.458,748,543,.084)
    focus('platehand','RightHand',-17,-.022,.434,707,609,.061)
    focus('plateface','Head',0,.076,.567,642,589)
    s.frame_set(1)
if 'b' in sys.argv[-1]:
    focus('bust','Head',12,-.085,.782,852,761)
    focus('grip','RightHand',6,-.022,.324,746,635,.27)
if 'f' in sys.argv[-1]:
    for n,a in enumerate([0,38,90,180]):shoot('body'+str(n),a,1.173,role['frame']*1.363,1072,875)
for col in bpy.data.collections:
    if col.name.startswith(('08 ','07 ')):col.hide_render=True
if 'h' in sys.argv[-1]:
    for n,a in enumerate([0,-44,90,180]):focus('face'+str(n),'Head',a,.078,.521,585,544)
if 'g' in sys.argv[-1]:
    bpy.data.collections['02 Hair'].hide_render=True
    for o in s.objects:
        if o.name in {'Body_Velvet_105','Body_Velvet_106','Body_Gilt_107'}:
            o.hide_render=True
    mat=bpy.data.materials.new('Study')
    mat.diffuse_color=(.285,.274,.31,1)
    s.view_settings.exposure=-.38
    s.view_layers[0].material_override=mat
    for n,a in enumerate([0,45,90,180]):focus('grey'+str(n),'Head',a,.078,.521,585,544)
