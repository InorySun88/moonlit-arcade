"""Author the native action and part collections in a clean, character-specific Blender process."""
import bpy, bmesh, os, sys, json
import numpy as np
from pathlib import Path
from math import pi
from mathutils import Matrix, Vector, Quaternion

C=bpy.context
D=bpy.data
assert bpy.app.background and bpy.app.version==(5,2,2)
assert not D.filepath and not D.is_dirty and len(C.scene.objects)==3, 'Start from --factory-startup'
src,out=map(lambda x:Path(x).resolve(),sys.argv[-2:])
data=json.loads((src/'record.json').read_text())
meta=data['role']
name=meta['name']
assert Path.cwd().parent.name==meta['id'] and out.is_relative_to(Path.cwd()) and not out.exists()
out.mkdir(parents=True)
server=bpy.app.driver_namespace.get('inspector')
if server:assert server.get_scene_info()['object_count']==3
bpy.ops.wm.read_factory_settings(use_empty=True)
S=C.scene
S.name=name+' | '+meta['id']+' · '+meta['cn']+' · '+meta['weapon']
S.render.fps=60
S.render.fps_base=1
S.unit_settings.system='METRIC'
C.preferences.filepaths.save_version=0
S.view_settings.view_transform='Standard'
buf=(src/'data.bin').read_bytes()
def arr(spec,n=1,dtype='<f4'):
    a=np.frombuffer(buf,dtype,count=spec[1],offset=spec[0])
    return a.reshape(-1,n) if n>1 else a
def y_up(v):return Vector((v[0],-v[2],v[1]))
def to_blender(v):return np.ascontiguousarray(v[:,[0,2,1]]*np.array([1,-1,1],dtype='f'))
def collection(label):
    g=D.collections.get(label)
    if not g:
        g=D.collections.new(label)
        S.collection.children.link(g)
    return g
bones=data['bones']
rig=D.objects.new(name,D.armatures.new(name+' · Rig'))
collection('00 Performance').objects.link(rig)
rig.data.display_type='STICK'
rig.show_in_front=True
C.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
eb=rig.data.edit_bones
primary=[meta['core'],*[a[:3] for a in meta['limbs']],*[a[3:] for a in meta['limbs']]]
links={p:n for chain in primary for p,n in zip(chain,chain[1:])}
heads={r['name']:y_up(r['head']) for r in bones}
for r in bones:
    n=r['name']
    bone=eb.new(n)
    bone.head=heads[n]
    bone.tail=heads.get(links.get(n),bone.head+Vector((0,0,.025 if n.startswith('Lash') else .056)))
    if n.startswith('Leaf_'):
        a=(int(n.split('_')[1])-9)*2.46/18
        bone.tail=bone.head+Vector((.288*np.sin(a),0,.288*np.cos(a)))
    if n.startswith('Tail_') and n+'_Curl' in heads:bone.tail=heads[n+'_Curl']
    if n.endswith('_Curl') and n[:-5]+'_Tip' in heads:bone.tail=heads[n[:-5]+'_Tip']
    if n=='TailBend':bone.tail=heads['Bend1']
    if n.startswith('Bend'):bone.tail=heads['TailFin' if n=='Bend6' else 'Bend'+str(int(n[4:])+1)]
    if n in meta['grip']:bone.tail=bone.head+Vector((0,0,.24))
    if n==meta['core'][-1]:bone.tail=bone.head+Vector((0,0,.151))
    if n=='Origin':bone.tail=(0,-.17,0)
    if r['parent']:bone.parent=eb[r['parent']]
bpy.ops.object.mode_set(mode='OBJECT')
rig.select_set(False)
rig.hide_render=True
groups={}
for r in bones:
    n=r['name']
    category='Body' if any(n in c for c in primary) or n=='Origin' else 'Gear' if n in meta['grip'] or n.startswith(('Prop','Blade','Gorget_')) else 'Secondary'
    if any(n in side[:3] for side in meta['limbs']):
        category='Yinling reference';rig.data.bones[n].use_deform=False
    if category not in groups:groups[category]=rig.data.collections.new(category)
    groups[category].assign(rig.data.bones[n])
    rig.pose.bones[n].rotation_mode='QUATERNION'
rig['role']=json.dumps(meta,ensure_ascii=False)
rig['source']=data['source']
rig['cards']=json.dumps(data['cards'],ensure_ascii=False)
rig['scale_ratio']=data['scale']
rig['bind']=json.dumps(bones,ensure_ascii=False)
rig['takes']=json.dumps([{k:v for k,v in t.items() if k not in ('pose','morph','clock')}|{'times':arr(t['clock']).tolist()} for t in data['clips']],ensure_ascii=False)
# Separate visibly editable cloth, wrap, skin, metal and lacquer nodes. No file links needed on reopen.
def material(i,paint):
    spec=data['materials'][i]
    label=spec['name']+(' · tint' if paint else '')
    if D.materials.get(label):return D.materials[label]
    m=D.materials.new(label)
    m.use_nodes=True
    m.diffuse_color=(*spec['color'],1)
    m.roughness=spec['rough'];m.metallic=spec['metal']
    nt=m.node_tree
    bs=next(k for k in nt.nodes if k.type=='BSDF_PRINCIPLED')
    bs.inputs['Roughness'].default_value=m.roughness
    bs.inputs['Metallic'].default_value=m.metallic
    bs.inputs['Base Color'].default_value=m.diffuse_color
    factors=[]
    if spec.get('tex'):
        im=D.images.get(spec['tex'])
        if not im:
            im=D.images.load(str(src/spec['tex']))
            im.pack()
            im.filepath='//'+spec['tex']
        tex=nt.nodes.new('ShaderNodeTexImage')
        tex.image=im
        tex.location=(-1120,280)
        factors.append(tex.outputs['Color'])
        nt.nodes.active=tex
    if paint:
        col=nt.nodes.new('ShaderNodeVertexColor')
        col.layer_name='Tint';col.location=(-1080,-120)
        factors.append(col.outputs['Color'])
    last=None
    for k,factor in enumerate(factors):
        mult=nt.nodes.new('ShaderNodeMixRGB')
        mult.label='Base tint' if not k else 'Vertex tint'
        mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1
        mult.inputs[1].default_value=m.diffuse_color
        if last:nt.links.new(last,mult.inputs[1])
        nt.links.new(factor,mult.inputs[2]);mult.location=(-760+240*k,280)
        last=mult.outputs[0]
    if last:nt.links.new(last,bs.inputs['Base Color'])
    if spec.get('alpha',1)<1:
        bs.inputs['Alpha'].default_value=spec['alpha']
    if spec.get('glow'):
        bs.inputs['Emission Color'].default_value=(*spec['glow'],1)
        bs.inputs['Emission Strength'].default_value=1.
        if spec.get('tex','').startswith('CourtFace'):
            soft=nt.nodes.new('ShaderNodeMixRGB')
            soft.label='Portrait fill';soft.blend_type='MULTIPLY';soft.location=(-476,-386)
            soft.inputs[0].default_value=1.;soft.inputs[1].default_value=(*spec['glow'],1)
            nt.links.new(tex.outputs['Color'],soft.inputs[2])
            nt.links.new(soft.outputs[0],bs.inputs['Emission Color'])
    return m

# Recover the original grid cells (normal or reversed winding), leaving cast hardware triangulated.
def cells(tris):
    faces=[];j=0
    while j<len(tris):
        a,b,c=tris[j]
        if j+1<len(tris):
            d,e,f=tris[j+1]
            if d==c and b==e and b==a+1 and f==c+1:
                faces.append((a,b,f,c));j+=2;continue
            if d==b and c==f and c==a+1 and e==b+1:
                faces.append((a,b,e,c));j+=2;continue
        if a!=b and b!=c and a!=c:faces.append((a,b,c))
        j+=1
    return faces
keys={}
for p in data['parts']:
    n=p['name'];mesh=D.meshes.new(n);o=D.objects.new(n,mesh)
    collection(p['group']).objects.link(o)
    xyz=to_blender(arr(p['xyz'],3))
    mesh.from_pydata(xyz.tolist(),[],cells(arr(p['tri'],3,'<u4').tolist()))
    mesh.update()
    mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),bool))
    if p.get('uv'):
        uv=arr(p['uv'],2).copy()
        uv[:,1]=1-uv[:,1]
        ids=np.empty(len(mesh.loops),np.int32)
        mesh.loops.foreach_get('vertex_index',ids)
        mesh.uv_layers.new(name='UVMap').data.foreach_set('uv',uv[ids].ravel())
    if p.get('rgb'):
        a=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
        a.data.foreach_set('color',np.column_stack((arr(p['rgb'],3),np.ones(len(xyz),'f'))).ravel())
        mesh.color_attributes.active_color=a
    mesh.materials.append(material(p['mat'],bool(p.get('rgb'))))
    js=arr(p['joints'],4,'<u2');ws=arr(p['weights'],4)
    assert np.abs(ws.sum(axis=1)-1).max()<1e-4,n
    for j in np.unique(js[ws>0]):
        group=o.vertex_groups.new(name=bones[j]['name'])
        row,col=np.where((js==j)&(ws>0))
        weights=ws[row,col]
        fixed=weights==1
        if fixed.any():group.add(row[fixed].tolist(),1,'REPLACE')
        for v,w in zip(row[~fixed].tolist(),weights[~fixed].tolist()):group.add([v],w,'REPLACE')
    if p['shapes']:
        o.shape_key_add(name='Basis')
        for key,ref in p['shapes'].items():
            block=o.shape_key_add(name=key,from_mix=False)
            block.value=0
            block.data.foreach_set('co',(xyz+to_blender(arr(ref,3))).ravel())
        keys[n]=mesh.shape_keys
    o.parent=rig
    o.modifiers.new('Performance','ARMATURE').object=rig
    if mesh.validate(verbose=False,clean_customdata=False):print('Cleaned redundant polygons',n)
print('Built',len(rig.children),'parts',flush=True)

def channelbag(owner,title):
    act=D.actions.new(title)
    owner.animation_data_create()
    slot=act.slots.new(id_type=owner.id_type,name=owner.name)
    owner.animation_data.action=act
    owner.animation_data.action_slot=slot
    return act.layers.new('Performance').strips.new(type='KEYFRAME').channelbag(slot,ensure=True)
def curve(bag,path,index,v,group):
    default=1 if path.endswith('.scale') or (path.endswith('rotation_quaternion') and index==0) else 0
    if np.max(np.abs(v-default))<1e-8:return
    f=bag.fcurves.new(path,index=index,group_name=group)
    k=f.keyframe_points
    k.add(len(times))
    k.foreach_set('co',np.column_stack((times,v)).astype('f').ravel())
    k.foreach_set('interpolation',np.full(len(times),bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value,np.int32))
    f.update()
clips=data['clips']
times=np.concatenate([arr(t['clock'])*60+t['start'] for t in clips])
assert np.all(np.diff(times)>0)
poses=np.concatenate([arr(t['pose'],10).reshape(-1,len(bones),10) for t in clips])
undo=Matrix.Rotation(-pi/2,3,'X')
bag=channelbag(rig,name+' · 60 fps')
for i,r in enumerate(bones):
    n=r['name']
    bone=rig.data.bones[n]
    rm=np.array(undo@bone.matrix_local.to_3x3(),dtype='f')
    # Long gear chains magnify tiny shear in Blender's single-precision rest axes.
    u,sigma,vt=np.linalg.svd(rm.astype('d'))
    assert np.max(abs(sigma-1))<.001
    rm=(u@vt).astype('f')
    rel=np.array(r['head'])-np.array(bones[next(k for k,z in enumerate(bones) if z['name']==r['parent'])]['head'] if r['parent'] else [0,0,0])
    p=(poses[:,i,:3]-rel)@rm
    q=np.column_stack((poses[:,i,6],poses[:,i,3:6]@rm))
    q[1:]*=np.cumprod(np.where(np.sum(q[1:]*q[:-1],axis=1)<0,-1,1))[:,None]
    path=rig.pose.bones[n].path_from_id()
    for j in range(4):curve(bag,path+'.rotation_quaternion',j,q[:,j],n)
    sc=poses[:,i,7:]
    if np.max(abs(sc-1))>1e-7:
        # Cloth compression and the visible spark use rest-aligned scale axes.
        assert np.max(abs(sc-sc.mean(axis=1)[:,None]))<1e-5 or np.max(abs(rm-np.eye(3)))<1e-4,n
        for j in range(3):curve(bag,path+'.scale',j,sc[:,j],n)
    if abs(p).max()>1e-7:
        for j in range(3):curve(bag,path+'.location',j,p[:,j],n)
for n,blocks in keys.items():
    bag=channelbag(blocks,n+' · Expression')
    for i,k in enumerate(blocks.key_blocks[1:]):
        v=np.concatenate([arr(t['morph'][n]).reshape(-1,len(blocks.key_blocks)-1)[:,i] for t in clips])
        curve(bag,k.path_from_id('value'),0,v,n)
for clip in clips:
    S.timeline_markers.new(clip['name']+' '+clip.get('title',''),frame=clip['start'])
    for i,t in enumerate(clip['beats']):S.timeline_markers.new('Hit '+str(i+1),frame=clip['start']+round(t*60))
S.frame_end=round(float(times[-1]))
S.use_preview_range=True
S.frame_preview_start=1
S.frame_preview_end=round(clips[0]['seconds']*60)
S.frame_set(1)
C.view_layer.update()

# Reusable, neutral portrait stage. Body faces -Y in Blender and +Z in the game.
stage=collection('09 Studio')
S.world=D.worlds.new('Pearl')
S.world.use_nodes=True
bg=next(n for n in S.world.node_tree.nodes if n.type=='BACKGROUND')
bg.inputs[0].default_value=(.68,.627,.729,1)
bg.inputs[1].default_value=.51
S.render.resolution_x=900;S.render.resolution_y=1200;S.render.resolution_percentage=100
try:S.render.engine='CYCLES'
except TypeError:pass
if S.render.engine=='CYCLES':
    S.cycles.samples=16
    S.cycles.use_denoising=True
for label,loc,watts,size in [('Silk key',(-2.3,-3.7,4.4),164,3.8),('Bounce',(2.3,-2.3,1.9),60,2.4),('Rim',(1.1,2.8,3.3),187,1.9)]:
    light=D.lights.new(label,'AREA');light.energy=watts;light.shape='DISK';light.size=size
    o=D.objects.new(label,light);stage.objects.link(o);o.location=loc
    o.rotation_euler=(Vector((0,0,1.25))-o.location).to_track_quat('-Z','Y').to_euler()
cam=D.objects.new('Orthographic',D.cameras.new('Orthographic'))
cam.data.type='ORTHO';stage.objects.link(cam);S.camera=cam
def frame(h,size):
    cam.location=(0,-5,h);cam.rotation_euler=(pi/2,0,0);cam.data.ortho_scale=size
    for screen in D.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            s=area.spaces.active
            s.overlay.show_overlays=False
            s.shading.type='SOLID';s.shading.color_type='TEXTURE'
            s.region_3d.view_rotation=Quaternion((1,0,0),pi/2)
            s.region_3d.view_perspective='ORTHO'
            s.region_3d.view_location=(0,0,h)
            s.region_3d.view_distance=size*.94
def store(stem):
    if server:
        seen=server.get_scene_info()
        assert name in seen['name'] and seen['object_count']==len(S.objects)
    assert all(im.packed_file for im in D.images if im.source=='FILE' and im.users)
    print('Saving',stem,len(S.objects),len(D.images),flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(stem+'.blend')),compress=True,check_existing=False)
S.render.resolution_x=1280;S.render.resolution_y=1120
size=meta['frame']
frame(meta['gaze'],size*1.19)
C.view_layer.objects.active=rig
store(name)
# Independent rest-pose study. Hair is hidden but remains editable when the collection is enabled.
rig.data.pose_position='REST'
for o in list(S.objects):
    if o==rig or stage in list(o.users_collection):continue
    group=o.users_collection[0].name[:2]
    if group not in ('01','02','03'):
        D.objects.remove(o,do_unlink=True);continue
    o.parent=None
    o.modifiers.clear()
    if o.data.shape_keys:o.data.shape_keys.animation_data_clear()
    if group=='03':
        bm=bmesh.new();bm.from_mesh(o.data)
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<meta['base']],context='VERTS')
        bm.to_mesh(o.data);bm.free()
    o.vertex_groups.clear()
D.objects.remove(rig,do_unlink=True)
collection('02 Hair').hide_viewport=True;collection('02 Hair').hide_render=True
for g in list(D.collections):
    if not g.objects:D.collections.remove(g)
D.orphans_purge(do_recursive=True)
S.name=name+' | '+meta['id']+' · Head 头颈肩'
S.timeline_markers.clear();S.use_preview_range=False;S.frame_end=1;S.frame_set(1)
S.render.resolution_x=1080;S.render.resolution_y=918
frame((meta['base']+meta['height'])*.5,.689)
for screen in D.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':a.spaces.active.shading.color_type='SINGLE'
store('Head')
