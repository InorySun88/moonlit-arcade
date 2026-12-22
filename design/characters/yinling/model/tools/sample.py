"""Read the saved Yinling rig and its packed textures in a disposable Blender process."""
import bpy
import json, random, sys
import numpy as np
from pathlib import Path
from math import cos, exp, pi, sin, sqrt, tau
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

W = Path(sys.argv[-1])
assert bpy.app.background and W.is_dir() and not any(W.iterdir())
C = bpy.context
S = C.scene
rig = bpy.data.objects['Yinling']
records = json.loads(rig['bind_y_up'])
clips = json.loads(rig['takes'])
arms = bpy.data.collections['09  |  Katana']
assert len(records)==59 and len(rig.data.bones)==60 and S.render.fps==rig['fps']
for r in records:
 bone=rig.data.bones[r['name']]
 x,h,z=r['head']
 assert (bone.head_local-Vector((x,-z,h))*.01).length<1e-5, r['name']+' bind pose changed'
 assert (bone.parent.name if bone.parent else None)==r['parent']
for ob in rig.children:
 assert ob.type=='MESH' and ob.data.uv_layers and not ob.data.validate(),ob.name
 assert all(1<=len(v.groups)<=4 and abs(sum(g.weight for g in v.groups)-1)<1e-4 for v in ob.data.vertices),ob.name
for image in bpy.data.images:
 if image.source=='FILE' and image.users:
  assert image.packed_file, 'Pack textures first'
  (W/Path(image.filepath).name).write_bytes(image.packed_file.data)
frames={str(i):dict(pose=[]) for name,a,b in clips for i in range(a,b+1)}
rigdata=dict(bones=records,clips=clips,fps=S.render.fps,anim=frames)
def gauss(t):return exp(-t*t)
def fade(a,b,x):
 t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)

# Interchange pass. Native evaluated transforms are sampled in the game skeleton's Y-up basis.
S.frame_set(1);C.view_layer.update()
un=Matrix.Rotation(-pi/2,4,'X')
def fold(v):return [round(x,7) for x in v]
items={};materials={}; channels={};faces=0
for ob in rig.children:
 if ob.type!='MESH':continue
 m=ob.active_material
 items[ob.name]=m.name
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 base=bs.inputs['Base Color']
 node=base.links[0].from_node if base.is_linked else None
 clr=list(base.default_value)[:3]
 if node:
  clr=list(node.inputs[2].default_value)[:3] if node.type=='MIX_RGB' else [1.0]*3
  node=next(k for k in m.node_tree.nodes if k.type=='TEX_IMAGE')
 materials[m.name]=dict(color=fold(clr),rough=round(bs.inputs['Roughness'].default_value,4),metal=round(bs.inputs['Metallic'].default_value,4),texture=Path(node.image.filepath).name if node else None,em=round(bs.inputs['Emission Strength'].default_value,4))
 if ob.data.shape_keys:
  channels[ob.name]=ob.data.shape_keys.key_blocks[1:]
 faces+=sum(len(f.vertices)-2 for f in ob.evaluated_get(C.evaluated_depsgraph_get()).data.polygons)
print('STUDIO',faces)
for k,fr in rigdata['anim'].items():
 S.frame_set(int(k));C.view_layer.update()
 fr['shapes']={n:{key.name:round(key.value,7) for key in values} for n,values in channels.items()}
 globals_={}
 for j,r in enumerate(records):
  bone=r['name'];pb=rig.pose.bones[bone]
  glob=un@pb.matrix@pb.bone.matrix_local.inverted()@un.inverted()@Matrix.Translation(Vector(r['head'])*.01)
  globals_[bone]=glob
  space=globals_[r['parent']].inverted()@glob if r['parent'] else glob
  p,q,scale=space.decompose()
  assert max(abs(x-1) for x in scale)<1e-5, 'Unexpected bone scaling'
  if j not in (0,11,20,23):
   parent=next(b for b in records if b['name']==r['parent'])
   assert (p-(Vector(r['head'])-Vector(parent['head']))*.01).length<2e-5, 'Unexpected joint translation'
  fr['pose'].append(fold(p*100)+fold([q.x,q.y,q.z,q.w]))
S.frame_set(1)
# Bake local occlusion into vertex colour for a self-contained PBR export.
rng=random.Random(75)
gloss={15,16,17,18,23,25,26}
pos=[];faces2=[]
for ob in rig.children:
 m=ob.data
 if ob.users_collection[0]==arms:continue
 base=len(pos)
 for p in m.polygons:faces2.append([base+i for i in p.vertices])
 pos.extend(v.co.copy() for v in m.vertices)
bvh=BVHTree.FromPolygons(pos,faces2)
def value(point,n,steps):
 if n.length_squared<1.e-6:return 1
 a=n.orthogonal().normalized();b=n.cross(a)
 delta=rng.random()*tau
 amount=0.
 start=point+n*.00092
 for i in range(steps):
  t=(i+.5)/steps;c=2.39996322972865*i+delta
  d=n*sqrt(1-t)+(a*cos(c)+b*sin(c))*sqrt(t)
  dist=bvh.ray_cast(start,d,.073)[-1]
  if dist is not None:amount+=1/(1.+494.*dist*dist)
 return amount/steps
for ob in rig.children:
 m=ob.data;idx=int(ob.active_material.name[:2])
 shade=m.color_attributes.new(name='Occlusion',type='FLOAT_COLOR',domain='POINT')
 m.color_attributes.active_color=shade
 if ob.users_collection[0]==arms or idx in (23,3,27,28,29):continue
 light=[]
 for v in m.vertices:
  p=v.co;n=v.normal
  a=value(p,n,24 if idx in (1,2,4) else 12 if idx not in gloss else 7)
  light.append(a)

 edgePairs=np.empty(len(m.edges)*2,dtype=np.int32)
 m.edges.foreach_get('vertices',edgePairs)
 edgePairs=edgePairs.reshape(-1,2)
 source=np.hstack([edgePairs[:,0],edgePairs[:,1]]);dest=np.hstack([edgePairs[:,1],edgePairs[:,0]])
 weights=np.bincount(dest,minlength=len(light))
 light=np.array(light)
 for i in range(2):light=light*.52+.48*np.bincount(dest,light[source],minlength=len(light))/np.maximum(1,weights)
 strength={1:.51,2:.50,4:.57,5:.52,6:.43,7:.31,9:.51,10:.366,13:.456}.get(idx,.24 if idx in gloss else .392)
 for j,v in enumerate(m.vertices):
  x,d,h=v.co
  f=1-light[j]*strength
  if idx==1:f*=1-.115*fade(1.633,1.671,h)*fade(-.029,-.079,d)
  if idx in (4,5,6,7):f*=1-.168*gauss((h-1.772)/.035)-.049*gauss((h-1.623)/.039)
  if idx==21:f*=1-.19*gauss((h-(.851 if x<0 else .771))/.049)
  shade.data[j].color=(f,f,f+.024*(1-f),1.)
for ob in rig.children:
 m=ob.data
 if ob.users_collection[0]==arms or int(ob.active_material.name[:2]) in (23,3,27,28,29):
  m.color_attributes.active_color.data.foreach_set('color',np.ones(len(m.vertices)*4,np.float32))


# Sample the visible subdivision surface before reduction, including its morph targets.
# The source .blend remains unmodified. Only the disposable export scene is evaluated here.
control={}
deps=C.evaluated_depsgraph_get()
for ob in rig.children:
 if not ob.name.startswith(('Crown |','Fringe |','Temple |','Single crimson','Hand | fingers','Auricles','Torso |','Half-up | bow loops','Half-up | trailing','Collar | folded','Bodice | lacquered','Bodice | back','Boot | turned','Boot | pointed','Thigh','Stocking')):continue
 mods=[q for q in ob.modifiers if q.type=='SUBSURF' and q.show_viewport]
 if not mods:continue
 src=ob.data
 control[ob.name]=sum(len(f.vertices)-2 for f in src.polygons)
 skin=next(m for m in ob.modifiers if m.type=='ARMATURE')
 skin.show_viewport=False
 keys=src.shape_keys
 if keys:
  keys.animation_data_clear()
  for key in keys.key_blocks[1:]:key.value=0.
 C.view_layer.update()
 out=bpy.data.meshes.new_from_object(ob.evaluated_get(deps),preserve_all_data_layers=True,depsgraph=deps)
 assert out.shape_keys is None and len(out.vertices)>len(src.vertices) and out.uv_layers
 # Catmull-Clark can overshoot unit weights by one float32 ULP.
 for v in out.vertices:
  assert 0<len(v.groups)<=4
  for g in v.groups:
   if 1.0<g.weight<=1.000001:g.weight=1.
 assert not out.validate(clean_customdata=False),ob.name
 out.color_attributes.active_color=out.color_attributes['Occlusion']
 morph={}
 if keys:
  for key in keys.key_blocks[1:]:
   key.value=1.;C.view_layer.update()
   mesh=ob.evaluated_get(deps).data
   assert len(mesh.vertices)==len(out.vertices)
   coords=np.empty(len(out.vertices)*3,np.float32)
   mesh.vertices.foreach_get('co',coords)
   morph[key.name]=coords
   key.value=0.
 src.name='Source | '+ob.name
 out.name=ob.name;ob.data=out
 skin.show_viewport=True
 for mod in mods:ob.modifiers.remove(mod)
 if morph:
  ob.shape_key_add(name='Basis')
  for name,coords in morph.items():
   key=ob.shape_key_add(name=name,from_mix=False)
   key.data.foreach_set('co',coords)
C.view_layer.update()

(W/'native.json').write_text(json.dumps(dict(**rigdata,items=items,materials=materials,subdiv=faces,control=control)))
bpy.ops.export_scene.gltf(filepath=str(W/'native.glb'),check_existing=False,export_format='GLB',export_materials='NONE',export_texcoords=True,export_apply=False,export_animations=False,export_morph_normal=False,export_try_sparse_sk=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
