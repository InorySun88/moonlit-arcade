"""Sample a saved master in factory Blender. The intermediate GLB uses Blender's native exporter."""
import bpy, sys, json
from pathlib import Path
from math import sin, cos, pi, sqrt
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import numpy as np

dest=Path(sys.argv[-1])
assert bpy.app.background and dest.is_dir()
ctx=bpy.context
scene=ctx.scene
rig=bpy.data.objects['Archer']
bones=json.loads(rig['bind_y_up'])
clips=json.loads(rig['takes'])
stride=json.loads(rig['stride'])
mesh=sorted(rig.children,key=lambda o:o.name)
assert len(bones)==len(rig.data.bones)
basis=Matrix.Rotation(pi/2,4,'X')
to_game=basis.inverted()
offset={}
for rec in bones:
    bone=rig.data.bones[rec['name']]
    rest=Vector(rec['head'])
    assert (to_game@bone.head_local-rest).length<1e-5, bone.name
    assert (bone.parent.name if bone.parent else None)==rec['parent']
    offset[bone.name]=bone.matrix_local.inverted()@basis@Matrix.Translation(rest)
control={}
assets={}
for obj in mesh:
    m=obj.data
    assert obj.type=='MESH' and obj.find_armature()==rig and not m.validate(),obj.name
    assert m.uv_layers and m.color_attributes['Paint'].domain=='POINT'
    assert all(1<=len(v.groups)<=4 and abs(sum(g.weight for g in v.groups)-1)<1e-5 for v in m.vertices)
    control[m.name]=sum(len(p.vertices)-2 for p in m.polygons)
    assets[m.name]=[obj['group'],obj.active_material.name,obj['component']]
    obj.modifiers['Rig'].show_viewport=False
for image in bpy.data.images:
    if image.source=='FILE' and image.users:
        assert image.packed_file,image.name
        (dest/Path(image.filepath).name).write_bytes(image.packed_file.data)

# Convert Blender's actual armature pose back into local Y-up TRS, including
# the offsets from the oblique axes of the arm, bow and ribbon joints.
lids=next(o for o in mesh if o['component']=='Eyelids').data.shape_keys
anim={}
scaleError=0.
for name,a,b in clips:
    steps=4 if name in stride else 2 if name=='Draw' else 1
    anim[name]=[]
    for i in range((b-a)*steps+1):
        frame=a+i//steps
        scene.frame_set(frame,subframe=(i%steps)/steps)
        world={};poses=[]
        for rec in bones:
            key=rec['name']
            world[key]=to_game@rig.pose.bones[key].matrix@offset[key]
            local=world[rec['parent']].inverted()@world[key] if rec['parent'] else world[key]
            p,q,s=local.decompose()
            scaleError=max(scaleError,max(abs(v-1) for v in s))
            assert scaleError<1e-4,(frame,key,s)
            poses.append([round(v,7) for v in (*p,q.x,q.y,q.z,q.w)])
        anim[name].append(dict(pose=poses,blink=lids.key_blocks['Blink'].value))
print('CHECK maximum scale residual',scaleError,flush=True)
scene.frame_set(1)
lids.animation_data_clear()
lids.key_blocks['Blink'].value=0
ctx.view_layer.update()
graph=ctx.evaluated_depsgraph_get()
for obj in mesh:
    mods=[mod for mod in obj.modifiers if mod.type=='SUBSURF']
    if mods:
        assert not obj.data.shape_keys
        out=bpy.data.meshes.new_from_object(obj.evaluated_get(graph),preserve_all_data_layers=True,depsgraph=graph)
        original=obj.data.name
        obj.data.name='Cage / '+original
        out.name=original
        obj.data=out
        for mod in mods:obj.modifiers.remove(mod)
    obj.modifiers['Rig'].show_viewport=True
    obj.data.color_attributes.active_color=obj.data.color_attributes['Paint']
print('STUDIO',len(mesh),'parts',len(bones),'joints',sum(map(len,anim.values())),'frames',flush=True)

# Bake the short contact shadows on the subdivided surface. No directional
# light or shadows from the moving bow are burned into the skin.
pts=[];polys=[]
body=[o for o in mesh if o['group']!='bow' and o['component']!='Eyelids']
for o in body:
    start=len(pts)
    polys.extend([[start+i for i in f.vertices] for f in o.data.polygons])
    pts.extend(v.co.copy() for v in o.data.vertices)
bvh=BVHTree.FromPolygons(pts,polys)
def occlusion(v):
    n=v.normal
    if n.length_squared<.5:return 0.
    a=n.orthogonal().normalized()
    b=n.cross(a)
    origin=v.co+n*.00073
    blocked=0.
    for i in range(7):
        u=(i+.5)/7
        t=2.39996323*(i+v.index*.33)
        d=n*sqrt(1-u)+(cos(t)*a+sin(t)*b)*sqrt(u)
        hit=bvh.ray_cast(origin,d,.034)[-1]
        if hit is not None:blocked+=1/(1+1860*hit*hit)
    return blocked/7
for o in body:
    m=o.data
    paint=m.color_attributes['Paint'].data
    colors=np.empty((len(m.vertices),4),np.float32)
    paint.foreach_get('color',colors.ravel())
    dark=np.array([occlusion(v) for v in m.vertices])
    pairs=np.empty((len(m.edges),2),np.int32)
    m.edges.foreach_get('vertices',pairs.ravel())
    a,b=pairs.ravel(),pairs[:,::-1].ravel()
    count=np.maximum(1,np.bincount(a,minlength=len(dark)))
    for _ in range(2):
        dark=.49*dark+.51*np.bincount(a,dark[b],minlength=len(dark))/count
    strength={'head':.24,'hair':.34,'skin':.31,'silk':.43,'obi':.39}.get(o['group'],.30)
    colors[:,:3]*=(1-dark[:,None]*strength*np.array([.8,1.,1.04]))
    paint.foreach_set('color',np.clip(colors,0,1).ravel())
ctx.view_layer.update()
(dest/'native.json').write_text(json.dumps(dict(version=bpy.app.version_string,bones=bones,clips=clips,
    stride=stride,fps=scene.render.fps,anim=anim,control=control,assets=assets)))
bpy.ops.export_scene.gltf(filepath=str(dest/'native.glb'),check_existing=False,export_format='GLB',
    export_materials='NONE',export_texcoords=True,export_apply=False,export_animations=False,
    export_morph_normal=False,export_try_sparse_sk=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
print('EXPORT',len(bones),'bones',len(mesh),'meshes',flush=True)
