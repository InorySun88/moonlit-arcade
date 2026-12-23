"""Orthographic inspection of a saved project. Arguments use the original drawing's pixels."""
import bpy, sys
from pathlib import Path
from math import sin, cos, radians
from mathutils import Vector

def frame(scene,angle,x,y,z,span,w,h,pitch=0):
    cam=scene.camera
    center=Vector(((x-490)/900,-z/900,(1518-y)/900))
    a,e=map(radians,(angle,pitch))
    direction=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
    cam.location=center+direction*5
    cam.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span/900*max(1,w/h)
    scene.render.resolution_x=int(w)
    scene.render.resolution_y=int(h)
    scene.render.resolution_percentage=100

def shoot(dest,views):
    s=bpy.context.scene
    for spec in views.split():
        name,angle,x,y,z,span,w,h,*opts=spec.split(',')
        t,quality,pitch=([float(v) for v in opts]+[1,3,0][len(opts):])[:3]
        s.frame_set(int(t),subframe=t-int(t))
        frame(s,*map(float,(angle,x,y,z,span,w,h)),pitch=pitch)
        s.cycles.samples=int(quality)
        s.render.filepath=str(dest/(name+'.png'))
        bpy.ops.render.render(write_still=True)
        print('SHOT',name,flush=True)

if __name__=='__main__':
    assert bpy.app.background
    dest=Path(sys.argv[-2])
    source=Path(bpy.data.filepath)
    if source.name=='Head.blend':
        import hashlib,json
        rig=bpy.data.objects['Archer']
        parts=sorted(ob['component'] for ob in rig.children)
        assert parts==['Ear','Eyelids','Face','Shoulder'],parts
        assert all(ob.find_armature()==rig for ob in rig.children)
        assert bpy.data.images['Expression.png'].packed_file
        file=dest/'inspection.json'
        if file.exists():
            record=json.loads(file.read_text())
            assert len(rig.data.bones)==record['bones']
            record['head']=dict(file=source.name,sha256=hashlib.sha256(source.read_bytes()).hexdigest(),parts=parts)
            file.write_text(json.dumps(record,indent=2)+'\n')
        print('VERIFIED',source.name,parts,flush=True)
    shoot(dest,sys.argv[-1])
