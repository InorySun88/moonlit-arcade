"""Sample the saved Blender master without executing embedded code or mutating the source file."""
from pathlib import Path
from math import pi
from mathutils import Matrix
import sys,json,bpy
import numpy as np

S=bpy.context.scene
W=Path(sys.argv[-1])
assert bpy.app.background and bpy.app.version==(5,2,2) and W.is_dir() and not any(W.iterdir())
rig,=[ob for ob in S.objects if ob.type=='ARMATURE']
role=json.loads(rig['role'])
assert role['name']==rig.name and S.name.startswith(rig.name+' |') and S.render.fps/S.render.fps_base==60
bones=json.loads(rig['bind'])
clips=json.loads(rig['takes'])
assert len(rig.data.bones)==len(bones)
ids={r['name']:i for i,r in enumerate(bones)}
undo=Matrix.Rotation(-pi/2,3,'X')
out=(W/'data.bin').open('wb')
def save(arr,kind='<f4'):
    raw=np.ascontiguousarray(arr,dtype=kind)
    offset=out.tell()
    out.write(raw.tobytes())
    return [offset,raw.size]

# Keep fractional hit keys even when they fall between display frames.
times=np.concatenate([np.array(t['times'],'f')*60+t['start'] for t in clips])
soft_times=np.concatenate([np.array(t['softTimes'],'f')*60+t['start'] for t in clips])
soft=np.empty((len(soft_times),158,3),'f')
def sampler(obj):
    channels={}
    ad=obj.animation_data
    if ad and ad.action:
        assert not ad.nla_tracks and not ad.drivers,'Bake NLA/drivers before re-export'
        bag=ad.action.layers[0].strips[0].channelbag(ad.action_slot)
        for f in bag.fcurves:
            if f.mute:continue
            channels[f.data_path,f.array_index]=f
    def sample(path,values,times=times):
        cols=[]
        for i,default in enumerate(values):
            f=channels.get((path,i))
            if not f:
                cols.append(np.full(len(times),default,'f'));continue
            if len(f.keyframe_points)==len(times) and not f.modifiers:
                v=np.empty(2*len(times),'f')
                f.keyframe_points.foreach_get('co',v)
                if np.array_equal(v[::2],times):
                    cols.append(v[1::2]);continue
            cols.append(np.fromiter((f.evaluate(float(t)) for t in times),'f'))
        return np.column_stack(cols)
    return sample
rig_sample=sampler(rig)
poses=np.empty((len(times),len(bones),7),'f')
for i,r in enumerate(bones):
    pb=rig.pose.bones[r['name']]
    assert pb.rotation_mode=='QUATERNION' and not pb.constraints and all(abs(k-1)<1e-5 for k in pb.scale),pb.name
    assert (pb.parent.name if pb.parent else None)==r['parent']
    r['head']=list(undo@pb.bone.head_local)
    rm=np.array(undo@pb.bone.matrix_local.to_3x3(),dtype='f')
    # Long gear chains magnify tiny shear in Blender's single-precision rest axes.
    u,sigma,vt=np.linalg.svd(rm.astype('d'))
    assert np.max(abs(sigma-1))<.001
    rm=(u@vt).astype('f')
    rest=np.array(r['head'])-np.array(bones[ids[r['parent']]]['head'] if r['parent'] else [0,0,0])
    if pb.name.startswith('Lash') and int(pb.name[4:])>2:
        raw=rig_sample(pb.path_from_id('location'),pb.location,soft_times)
        soft[:,int(pb.name[4:])-3,:]=raw@rm.T+rest
        p=raw[np.searchsorted(soft_times,times)]
    else:p=rig_sample(pb.path_from_id('location'),pb.location)
    q=rig_sample(pb.path_from_id('rotation_quaternion'),pb.rotation_quaternion)
    q/=np.linalg.norm(q,axis=1)[:,None]
    poses[:,i,:3]=p@rm.T+rest
    poses[:,i,3:6]=q[:,1:]@rm.T
    poses[:,i,6]=q[:,0]
assert np.isfinite(poses).all()
# Compare the recovered basis to Blender's independently evaluated pose on the timeline.
peak=0.
probes=set()
at=0
for clip in clips:
    probes.add(at)
    probes.add(at+clip['frames']-1)
    for beat in clip['beats']:
        probes.add(at+int(np.argmin(abs(np.array(clip['times'])-beat))))
    at+=clip['frames']
for frame in sorted(probes):
    t=float(times[frame])
    S.frame_set(int(t),subframe=t-int(t));bpy.context.view_layer.update()
    sample_pose=poses[np.argmin(abs(times-t))]
    full={}
    for r,row in zip(bones,sample_pose):
        from mathutils import Quaternion,Vector
        m=Matrix.LocRotScale(Vector(row[:3]),Quaternion([row[6],*row[3:6]]),None)
        if r['parent']:m=full[r['parent']]@m
        full[r['name']]=m
        delta=((undo@rig.pose.bones[r['name']].head)-m.translation).length
        peak=max(peak,delta)
        assert delta<.00005,(t,r['name'],delta)
print('Pose probes',len(probes),'max mm',peak*1000)
S.frame_set(1)
materials=[];parts=[];morphs={}
def material(m):
    nt=m.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    specs=dict(name=m.name,color=list(bs.inputs['Base Color'].default_value)[:3],
      rough=bs.inputs['Roughness'].default_value,metal=bs.inputs['Metallic'].default_value)
    tint=next((n for n in nt.nodes if n.type=='MIX_RGB' and n.label=='Base tint'),None)
    if tint:specs['color']=list(tint.inputs[1].default_value)[:3]
    tex=next((n for n in nt.nodes if n.type=='TEX_IMAGE'),None)
    if tex:
        assert tex.image.packed_file, 'Pack image '+tex.image.name
        f=Path(tex.image.filepath).name
        assert f and f.lower().endswith(('.jpg','.png','.webp','.jpeg'))
        (W/f).write_bytes(tex.image.packed_file.data)
        specs['tex']=f
    if specs not in materials:materials.append(specs)
    return materials.index(specs)
def field(seq,key,n,kind='f'):
    v=np.empty(len(seq)*n,dtype=kind)
    seq.foreach_get(key,v)
    return v.reshape(-1,n) if n>1 else v
def y_up(v):
    return v[:,[0,2,1]]*np.array((1,1,-1),'f')
for ob in sorted(rig.children,key=lambda o:o.name):
    if ob.type!='MESH':continue
    m=ob.data
    assert len(m.materials)==1 and ob.matrix_basis==Matrix.Identity(4),'Apply object transforms, split by material: '+ob.name
    assert all(mod.type=='ARMATURE' or not mod.show_viewport for mod in ob.modifiers),'Apply modifier on '+ob.name
    count=len(m.vertices)
    p=dict(name=ob.name,mat=material(ob.active_material),group=ob.users_collection[0].name,shapes={})
    xyz=y_up(field(m.vertices,'co',3))
    norm=y_up(field(m.vertices,'normal',3))
    js=np.zeros((count,4),'<u2');weights=np.zeros((count,4),'f')
    groups={g.index:ids.get(g.name) for g in ob.vertex_groups}
    for i,v in enumerate(m.vertices):
        ws=[(groups[a.group],a.weight) for a in v.groups if a.weight>0 and groups[a.group]!=None]
        assert 0<len(ws)<=4 and abs(sum(x[1] for x in ws)-1)<.0002,(ob.name,i,ws)
        for j,(k,w) in enumerate(ws):js[i,j]=k;weights[i,j]=w
    m.calc_loop_triangles()
    tri=field(m.loop_triangles,'vertices',3,'i')
    pick=np.arange(count)
    if m.uv_layers:
        uv=field(m.uv_layers.active.data,'uv',2);uv[:,1]=1-uv[:,1]
        lid=field(m.loops,'vertex_index',1,'i')
        tex=np.zeros((count,2),'f');tex[lid]=uv
        if not np.array_equal(tex[lid],uv):
            _,ii,inv=np.unique(np.column_stack((lid,uv)),axis=0,return_index=True,return_inverse=True)
            tri=inv.ravel()[field(m.loop_triangles,'loops',3,'i')]
            pick=lid[ii];tex=uv[ii]
        p['uv']=save(tex)
    if 'Tint' in m.color_attributes:
        col=m.color_attributes['Tint']
        assert col.domain=='POINT'
        p['rgb']=save(field(col.data,'color',4)[pick,:3])
    p.update(xyz=save(xyz[pick]),normal=save(norm[pick]),tri=save(tri,'<u4'),joints=save(js[pick],'<u2'),weights=save(weights[pick]))
    if m.shape_keys:
        morph_sample=sampler(m.shape_keys)
        vals=[]
        for k in m.shape_keys.key_blocks[1:]:
            p['shapes'][k.name]=save((y_up(field(k.data,'co',3))-xyz)[pick])
            vals.append(morph_sample(k.path_from_id('value'),[k.value]))
        morphs[ob.name]=np.column_stack(vals)
    parts.append(p)
at=station=0
for clip in clips:
    grid=clip.pop('softTimes')
    clip.update(softClock=save(grid),soft=save(soft[station:station+len(grid)]))
    station+=len(grid)
    ix=slice(at,at+clip['frames'])
    clip.update(clock=save(clip.pop('times')),pose=save(poses[ix]),morph={n:save(m[ix]) for n,m in morphs.items()})
    at+=clip['frames']
out.close()
(W/'record.json').write_text(json.dumps(dict(role=role,bones=bones,clips=clips,parts=parts,materials=materials,
   source=rig['source'],scale=rig['scale_ratio'],cards=json.loads(rig['cards'])),ensure_ascii=False))
print('Read',rig.name,len(bones),'joints',len(parts),'parts',at,'samples',len(clips),'clips')
