"""Rest joints in front-sheet coordinates and painted mesh assembly."""
import bpy, json
from collections import defaultdict
import numpy as np

# Nocks and nested tips in the small hip quiver. All five have their own shaft.
ARROWS=[
    ((344,525,99),(316,751,155)),((358,534,89),(308,749,153)),
    ((370,526,96),(309,757,152)),((381,531,93),(314,749,157)),
    ((392,536,92),(311,750,158))]
def bones():
    # Short display tails for accessories. Weights and motion pivot at the heads.
    joint={}
    def add(label,parent,head,tip=None):
        joint[label]=(parent,head,tip if tip is not None else np.add(head,(0,-28,0)))
    add('Root',None,(490,1518,0),(490,1450,0))
    add('Hips','Root',(490,635,0),(490,516,0))
    add('Spine','Hips',(490,516,0),(490,428,0))
    add('Chest','Spine',(490,428,0),(490,280,0))
    add('Neck','Chest',(490,280,0),(490,221,8))
    add('Head','Neck',(490,221,8),(490,89,0))
    for s,arm,leg in [
        ('R',[(393,321,0),(317,486,16),(217,695,72),(186,777,70)],
            [(428,644,0),(440,1022,35),(369,1408,-31),(358,1491,127)]),
        ('L',[(586,321,0),(674,495,24),(799,593,143),(856,591,161)],
            [(553,644,0),(534,1022,34),(544,1408,-31),(551,1491,128)])]:
        add('Clavicle.'+s,'Chest',(490,295,0),arm[0])
        for i,key in enumerate(['Upper','Forearm','Hand']):
            add(key+'.'+s,['Clavicle','Upper','Forearm'][i]+'.'+s,arm[i],arm[i+1])
        for i,key in enumerate(['Thigh','Shin','Foot']):
            add(key+'.'+s,'Hips' if not i else ['','Thigh','Shin'][i]+'.'+s,leg[i],leg[i+1])
    for name,parent,rows in [
        ('Pony','Head',[(391,104,-46),(266,212,-119),(206,361,-128),(168,493,-95),(139,639,-52)]),
        ('Trail.R','Spine',[(394,538,-82),(325,786,-121),(268,1053,-116),(250,1376,-84)]),
        ('Trail.L','Spine',[(585,538,-82),(664,786,-121),(689,1053,-116),(651,1376,-84)]),
        ('Sleeve','Forearm.R',[(261,583,1),(211,702,8),(153,953,13),(99,1138,-28)])]:
        for i in range(len(rows)-1):
            part=name+'.'+str(i+1)
            add(part,parent,rows[i],rows[i+1])
            parent=part
    # Cloth follows the bend, independently of the twist of the string hand.
    add('Sleeve.Edge','Upper.R',(339,387,46),(301,487,56))
    add('Sleeve.Arc','Upper.R',(317,486,16),(291,540,33))
    add('Sleeve.Wrap','Upper.R',(317,486,16),(279,566,-15))
    for s,point in [('L',(557,548,32)),('R',(418,548,32)),('Back',(490,548,-70)),('Front',(490,548,67))]:
        add('Pleats.'+s,'Hips',point,np.add(point,(0,190,0)))
    add('Jade','Head',(545,207,30),(545,247,30))
    add('Knot','Spine',(573,521,121),(583,653,98))
    for i,(x,y,z) in enumerate([(176,767,91),(185,771,89),(195,772,81)]):
        add('Curl.'+str(i),'Hand.R',(x,y,z),(x,y+19,z+4))
        add('End.'+str(i),'Curl.'+str(i),(x,y+19,z+4),(x+1,y+37,z+11))
    add('Index.R','Hand.R',(205,768,73),(214,805,85))
    add('Thumb.R','Hand.R',(215,768,105),(217,798,113))
    add('Bow','Hand.L',(842,596,180),(844,495,180))
    for label,tip,root in [('High',(814,105,200),(853,511,180)),('Low',(753,1281,200),(837,691,180))]:
        add('Limb.'+label,'Bow',root,tip)
        add('Tip.'+label,'Limb.'+label,tip,(tip[0],tip[1]-22,tip[2]))
    add('Nock','Bow',(814-61*(555-105)/1176,555,200))
    add('Quiver','Hips',(367,613,104),(319,766,168))
    for i,(a,b) in enumerate(ARROWS):
        add('Shaft.'+str(i+1),'Quiver',a,np.add(a,(np.subtract(b,a)*.46)))
    a,b=map(np.asarray,ARROWS[0])
    for j,parent in [(1,'Shaft.1'),(2,'Slide.1')]:
        add('Slide.'+str(j),parent,a+(b-a)*(.24+.22*j),a+(b-a)*(.46+.22*j))
    return joint

def armature(collection,world,items):
    data=bpy.data.armatures.new('Archer')
    rig=bpy.data.objects.new('Archer',data)
    collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for key,(parent,pt,tip) in items.items():
        b=data.edit_bones.new(key)
        b.head=world(pt)
        b.tail=world(tip)
        if parent:b.parent=data.edit_bones[parent]
        b.use_deform=True
        b.use_connect=False
    bpy.ops.object.mode_set(mode='OBJECT')
    data.display_type='STICK'
    groups={}
    records=[]
    for key,(parent,pt,tip) in items.items():
        kind=0 if key.split('.')[0] in ('Root','Hips','Spine','Neck','Chest','Head') else (1 if key.split('.')[0] in ('Upper','Forearm','Hand','Thigh','Shin','Foot','Clavicle') else 2 if key.split('.')[0] in ('Pony','Trail','Sleeve','Jade','Knot','Pleats') else 3)
        if kind not in groups:groups[kind]=data.collections.new(['Body','Limbs','Secondary','Bow'][kind])
        b=data.bones[key]
        groups[kind].assign(b)
        b.color.palette=['THEME04','THEME09','THEME05','THEME03'][kind]
        g=world(pt)
        records.append(dict(name=key,parent=parent,head=[float(g[0]),float(g[2]),float(-g[1])]))
    rig['bind_y_up']=json.dumps(records)
    rig.select_set(False)
    return rig

def assemble(parts,groups,rig,world,material):
    out=[]
    total=quads=nverts=0
    for (cat,name,mat,sub),patches in parts.items():
        face=[];pts=[];uv=[];dye=[]
        weights=defaultdict(list)
        keys={key:[] for *_,morphs in patches for key in morphs}
        count=0
        for p,f,c,w,t,morphs in patches:
            pts.append(p)
            face.extend((np.asarray(f)+count).tolist())
            uv.append(t)
            dye.append(c)
            for i,value in enumerate(w,count):
                if isinstance(value,str):weights[value,1.].append(i)
                else:
                    assert abs(sum(value.values())-1)<1.e-5 and len(value)<=4,(name,value)
                    for b,r in value.items():weights[b,round(float(r),7)].append(i)
            for k in keys:keys[k].append(morphs.get(k,p))
            count+=len(p)
        tag=name+' | '+mat
        m=bpy.data.meshes.new(tag)
        m.from_pydata(world(np.vstack(pts)).tolist(),[],face)
        m.update()
        assert not m.validate(verbose=True),tag
        m.polygons.foreach_set('use_smooth',np.ones(len(face),bool))
        layer=m.uv_layers.new(name='Pattern')
        ids=np.empty(len(m.loops),np.int32)
        m.loops.foreach_get('vertex_index',ids)
        layer.data.foreach_set('uv',np.vstack(uv)[ids].astype('f').ravel())
        paint=m.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='POINT')
        paint.data.foreach_set('color',np.column_stack((np.maximum(0,np.vstack(dye)),np.ones(count))).astype('f').ravel())
        m.color_attributes.active_color=paint
        obj=bpy.data.objects.new(tag,m)
        groups[cat].objects.link(obj)
        obj.parent=rig
        obj['group']=cat
        obj['component']=name
        m.materials.append(material(mat))
        if name=='Eyelids':obj.visible_shadow=False
        if keys:
            obj.shape_key_add(name='Basis')
            for k,coords in keys.items():
                dst=obj.shape_key_add(name=k,from_mix=False)
                dst.value=0.0
                dst.data.foreach_set('co',world(np.vstack(coords)).astype('f').ravel())
        for (key,v),indices in weights.items():
            assert key in rig.data.bones,key
            group=obj.vertex_groups.get(key) or obj.vertex_groups.new(name=key)
            group.add(indices,v,'REPLACE')
        if sub:
            d=obj.modifiers.new('Silhouette','SUBSURF')
            d.levels=d.render_levels=sub
        obj.modifiers.new('Rig','ARMATURE').object=rig
        total+=len(face)
        quads+=sum(len(f)==4 for f in face)
        nverts+=count
        out.append(obj)
    bpy.context.view_layer.update()
    print('MESH',len(out),nverts,'vertices',quads,'quads of',total,flush=True)
    return out
