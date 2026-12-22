"""Reopen the packed studio, sample its actual takes and evaluate the cages.
The .blend is read-only. All transient meshes and AO stay in this process.
Adapted from the Yinling #153 background export.
"""
from pathlib import Path
import bpy, json, sys
from math import pi, cos, sin, sqrt
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import numpy as np

W=Path(sys.argv[-1])
assert bpy.app.background and W.is_dir() and not any(W.iterdir())
C=bpy.context
S=C.scene
rig=bpy.data.objects['Mifuyu']
bones=json.loads(rig['bind_y_up'])
clips=json.loads(rig['takes'])
substeps=json.loads(rig['substeps'])
assert len(bones)==len(rig.data.bones)==46
assert S.render.fps==rig['fps'] and S.render.fps_base==1
objects=sorted(rig.children,key=lambda o:o.name)
assert objects and all(o.type=='MESH' and o.data.uv_layers for o in objects)
un=Matrix.Rotation(-pi/2,4,'X')
mats,items,shapes,mods={},{},{},[]
native=dict(bones=bones,clips=clips,substeps=substeps,fps=S.render.fps,materials=mats,items=items,anim={})
stats=dict(verts=0,faces=0,quads=0,triangles=0,objects=len(objects),shapes=0)
def fold(v):
    return [round(float(k),7) for k in v]

for r in bones:
    b=rig.data.bones[r['name']]
    assert (b.parent.name if b.parent else None)==r['parent']
    assert (un@b.head_local-Vector(r['head'])*.01).length<1e-5,r['name']+' rest joint moved'
# Use only the named, packed source maps, including the clothing and bow studies.
for im in bpy.data.images:
    if im.source=='FILE' and im.users:
        assert im.packed_file and Path(im.filepath).name in ('hair.png','brocade.png','face.png','c03-hakama.png','c01-bodice.png','c02-bracers.png','c04-boots.png','a01-comb.png','a02-obi.png','a03-quiver.png','a05-grip.png','a06-tip.png')
        (W/Path(im.filepath).name).write_bytes(im.packed_file.data)
assert len(list(W.glob('*.png')))==12
for ob in objects:
    m=ob.data
    assert len(m.materials)==1 and not m.validate() and ob.matrix_local==Matrix.Identity(4),ob.name
    assert all(0<len(v.groups)<=4 and abs(sum(g.weight for g in v.groups)-1)<1e-5 for v in m.vertices),ob.name
    mat=ob.active_material
    n=mat.node_tree.nodes
    bs=next(node for node in n if node.type=='BSDF_PRINCIPLED')
    tex=next((Path(node.image.filepath).name for node in n if node.type=='TEX_IMAGE'),None)
    mats[mat.name]=dict(color=fold(n['Dye'].outputs[0].default_value[:3]),texture=tex,
        rough=bs.inputs['Roughness'].default_value,metal=bs.inputs['Metallic'].default_value,
        em=bs.inputs['Emission Strength'].default_value)
    tri=len(m.loops)-2*len(m.polygons)
    stats['verts']+=len(m.vertices)
    stats['faces']+=len(m.polygons)
    stats['triangles']+=tri
    stats['quads']+=sum(len(f.vertices)==4 for f in m.polygons)
    items[m.name]=dict(name=ob.name,material=mat.name,control=tri,group=int(ob.users_collection[0].name[:2]))
    if m.shape_keys:
        shapes[ob.name]=m.shape_keys.key_blocks[1:]
        stats['shapes']+=len(shapes[ob.name])
    for mod in ob.modifiers:
        if mod.show_viewport:
            mods.append(mod)
            mod.show_viewport=False
print('STUDIO',stats,flush=True)
native['control']=stats

# Read evaluated pose bones rather than the source baking data. This includes
# manual pose edits and changes to Blender keyframes and constraints.
un_inv=un.inverted()
joints=[]
for b in bones:
    pb=rig.pose.bones[b['name']]
    joints.append((pb,pb.bone.matrix_local.inverted()@un_inv@Matrix.Translation(Vector(b['head'])*.01),b['parent']))
for name,a,b in clips:
    step=substeps.get(name,1)
    for i in range((b-a)*step+1):
        S.frame_set(a+i//step,subframe=(i%step)/step)
        frame=native['anim'][f'{a+i/step:g}']=dict(pose=[],shapes={})
        lookup={}
        for pb,offset,parent in joints:
            transform=un@pb.matrix@offset
            lookup[pb.name]=transform
            local=lookup[parent].inverted()@transform if parent else transform
            p,q,s=local.decompose()
            frame['pose'].append(fold(p)+fold([q.x,q.y,q.z,q.w])+fold(s))
        for key,channels in shapes.items():
            frame['shapes'][key]={k.name:round(k.value,7) for k in channels}
    print('SAMPLED',name,a,b,flush=True)
S.frame_set(1)
for mod in mods: mod.show_viewport=True
rig.data.pose_position='REST'
C.view_layer.update()

# Cloth and cheek occlusion in the balanced bind. Moving arrows, bow,
# fingers and eye lines never bake persistent black shadows onto the skin.
surface=[]
faces=[]
for ob in objects:
    if int(ob.users_collection[0].name[:2])>=9: continue
    first=len(surface)
    m=ob.data
    surface.extend(v.co.copy() for v in m.vertices)
    faces.extend([first+i for i in f.vertices] for f in m.polygons)
bvh=BVHTree.FromPolygons(surface,faces)
def occlusion(v,num):
    normal=v.normal
    if normal.length_squared<.1:return 0
    origin=v.co+normal*.0011
    a=normal.orthogonal().normalized()
    b=normal.cross(a)
    phase=v.index*1.4713
    amount=0
    for i in range(num):
        t=(i+.5)/num
        theta=i*2.399963+phase
        ray=normal*sqrt(t)+(a*cos(theta)+b*sin(theta))*sqrt(1-t)
        d=bvh.ray_cast(origin,ray,.051)[-1]
        if d is not None:amount+=1/(1+712*d*d)
    return amount/num
for ob in objects:
    m=ob.data
    mat=ob.active_material.name
    if items[m.name]['group']>=9 or mat in ('Lash','Dew','Nails'):continue
    amount={'Tea light':.43,'Pale flax':.49,'Rose ivory':.456,'Pine silk':.46,'Snow at dawn':.38}.get(mat,.26)
    light=np.array([occlusion(v,14 if mat in ('Tea light','Rose ivory','Pale flax') else 7) for v in m.vertices])
    edges=np.empty(len(m.edges)*2,np.int32)
    m.edges.foreach_get('vertices',edges)
    ends=edges.reshape(-1,2)
    a,b=ends.ravel(),ends[:,::-1].ravel()
    degree=np.maximum(1,np.bincount(a,minlength=len(light)))
    for _ in range(2):light=.43*light+.57*np.bincount(a,light[b],minlength=len(light))/degree
    wash=m.color_attributes['Wash']
    colors=np.empty(len(light)*4,np.float32)
    wash.data.foreach_get('color',colors)
    colors.reshape(-1,4)[:,:3]*=(1-amount*light[:,None]*[.939,1,.986])
    wash.data.foreach_set('color',colors)
print('OCCLUSION',flush=True)
deps=C.evaluated_depsgraph_get()
for ob in objects:
    levels=[m for m in ob.modifiers if m.type=='SUBSURF' and m.show_viewport]
    if not levels:continue
    src=ob.data
    keyset=src.shape_keys
    if keyset:
        keyset.animation_data_clear()
        for key in keyset.key_blocks[1:]: key.value=0.
    skin=next(m for m in ob.modifiers if m.type=='ARMATURE')
    skin.show_viewport=False
    C.view_layer.update()
    out=bpy.data.meshes.new_from_object(ob.evaluated_get(deps),preserve_all_data_layers=True,depsgraph=deps)
    assert out.uv_layers and not out.validate(clean_customdata=False)
    morph={}
    if keyset:
        for key in keyset.key_blocks[1:]:
            key.value=1.
            C.view_layer.update()
            m=ob.evaluated_get(deps).data
            assert len(m.vertices)==len(out.vertices)
            arr=np.empty(len(m.vertices)*3,np.float32)
            m.vertices.foreach_get('co',arr)
            morph[key.name]=arr
            key.value=0.
    name=src.name
    src.name='Guide | '+name
    out.name=name
    ob.data=out
    out.color_attributes.active_color=out.color_attributes['Wash']
    skin.show_viewport=True
    for mod in levels: ob.modifiers.remove(mod)
    if morph:
        ob.shape_key_add(name='Basis')
        for k,arr in morph.items():
            ob.shape_key_add(name=k,from_mix=False).data.foreach_set('co',arr)
    # Normalise the four largest weights after Catmull-Clark interpolation.
    for v in out.vertices:
        top=sorted(v.groups,key=lambda g:-g.weight)
        total=sum(g.weight for g in top[:4])
        for i,g in enumerate(top):
            g.weight=g.weight/total if i<4 else 0.
C.view_layer.update()
native['evaluated']=sum(len(o.data.loops)-2*len(o.data.polygons) for o in objects)
(W/'native.json').write_text(json.dumps(native))
print('EVALUATED',native['evaluated'],flush=True)
bpy.ops.export_scene.gltf(filepath=str(W/'native.glb'),check_existing=False,export_format='GLB',
    export_materials='NONE',export_texcoords=True,export_apply=False,export_animations=False,
    export_morph_normal=False,export_try_sparse_sk=False,export_vertex_color='ACTIVE',
    export_all_vertex_colors=False)
