"""Create Mifuyu from unbatched design patches, in a fresh Blender process."""
from pathlib import Path
from collections import defaultdict
from math import sin, cos, pi, tau, exp
import bpy, json, sys
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

W = Path(sys.argv[-1]).resolve()
M = Path(__file__).resolve().parents[1]
assert bpy.app.background and not bpy.data.filepath and not list(W.glob('*.blend'))
D = json.loads((W/'design.json').read_text())
S, C = bpy.context.scene, bpy.context
bpy.ops.wm.read_factory_settings(use_empty=True)
S = C.scene
S.name = '美冬   /   Mifuyu   ·   栖雪'
S.render.fps = D['fps']
S.unit_settings.system = 'METRIC'
S.unit_settings.length_unit = 'CENTIMETERS'
S.view_settings.view_transform = 'Standard'
S.frame_start, S.frame_end = D['clips'][0][1:]
S.frame_preview_start, S.frame_preview_end = S.frame_start, S.frame_end
S.frame_end = D['clips'][-1][2]
S.use_preview_range = True

def group(label):
    c = bpy.data.collections.new(label)
    S.collection.children.link(c)
    return c

rigs, anatomy, portrait, hair, braid, silk, garment, hands, boots, bow, case, arrows, light = map(group, [
    '00    骨架  ·  Rig', '01    肩颈  ·  Anatomy', '02    面容  ·  Portrait',
    '03    鬓发  ·  Crown', '04    长辫与银月梳  ·  Plait', '05    弓衣与护胸  ·  Kosode',
    '06    腰封与分腿袴  ·  Hakama', '07    双手与护具  ·  Hands', '08    短靴  ·  Boots',
    '09    栖雪  ·  Qixue', '10    箭筒  ·  Case', '11    两白一灰  ·  Fletching', '12    摄影棚  ·  Studio'])
records, clips = D['records'], D['clips']
head = {r['name']: np.array(r['head'],float) for r in records}
order = list(head)
basis = Matrix.Rotation(pi/2, 3, 'X')
def world(p):
    x, h, z = p
    return Vector((x,-z,h))*.01

data = bpy.data.armatures.new('美冬  ·  Mifuyu')
rig = bpy.data.objects.new('Mifuyu',data)
rigs.objects.link(rig)
C.view_layer.objects.active = rig
rig.select_set(True)
rig['bind_y_up'] = json.dumps(records)
rig['takes'] = json.dumps(clips)
rig['substeps'] = json.dumps(D['substeps'])
rig['fps'] = D['fps']
rig['unit'] = 'Metres, Z up. Design coordinates in bind_y_up are cm, Y up.'
data.display_type = 'STICK'
bpy.ops.object.mode_set(mode='EDIT')
links = dict(pelvis='spine',spine='ribs',ribs='neck',neck='head',nape='braid',braid='braidEnd',braidEnd='tuft')
for side in ['right_', 'left_']:
    for a,b in [('clavicle','arm'),('arm','elbow'),('elbow','hand'),('thigh','shin'),('shin','foot')]:
        links[side+a] = side+b
axes = dict(Origin=(0,0,8),head=(0,14,-2),tuft=(0,-9,-4),jade=(0,-3,0),Qixue=(0,8,0),
            UpperTip=(0,11,6),LowerTip=(0,-11,6),Quiver=(0,-50,0))
for r in records:
    name,parent = r['name'],r['parent']
    b = data.edit_bones.new(name)
    b.head = world(head[name])
    if parent:
        b.parent = data.edit_bones[parent]
        b.use_connect = links.get(parent)==name and name not in ['head','braid']
    if name in links:
        b.tail = world(head[links[name]])
    elif name.startswith('White') or name=='GreyArrow':
        b.tail = b.head + world((0,0,72))
    else:
        end = name.split('_')[-1]
        offsets = dict(foot=(0,-5,16),hand=(0,-9,0),hem=(0,-12,0),flap=(0,-16,2),
                       lock=(0,-12,1),cap=(0,-5,0),bend=(0,-4,0),knee=(0,-6,1))
        b.tail = b.head + world(axes.get(name,offsets.get(end,(0,4,0))))
    b.use_deform = name!='Origin'
bpy.ops.object.mode_set(mode='OBJECT')
sets = {k:data.collections.new(k) for k in ('Core','Fabric & hair','Shoulder & flexion','Archery')}
for b in data.bones:
    n = b.name
    key = ('Archery' if n[0].isupper() and n!='Origin' else
           'Fabric & hair' if n.endswith(('lock','hem','flap')) or n in ['nape','braid','braidEnd','tuft','jade'] else
           'Shoulder & flexion' if n.endswith(('cap','clavicle','knee','bend')) else 'Core')
    sets[key].assign(b)
    b.color.palette = {'Core':'THEME04','Archery':'THEME09','Fabric & hair':'THEME03','Shoulder & flexion':'THEME02'}[key]

def smooth(x,lo,hi):
    t = np.clip((x-lo)/(hi-lo),0,1)
    return t*t*(3-2*t)

def bell(x):
    return np.exp(-x*x)

def dye(name, color=None, rough=None, metal=None):
    m = D['materials'][name]
    if color: m['color'] = color
    if rough is not None: m['rough'] = rough
    if metal is not None: m['metal'] = metal

dye('Pine silk',(.098,.197,.17),.56,.055)
dye('Pine lacquer',(.839,.996,.955),.38,.17)
D['materials']['Pine lacquer']['texture']='c02-bracers'
D['materials']['Tooled cuff']=dict(color=(.942,.939,.971),rough=.48,metal=.08,texture='c02-bracers')
dye('Pearl satin',(1,.926,.889))
dye('Raven lacquer',(.134,.103,.122),.36,.255)
dye('Black damask',(1,.96,1),.47,.09)
D['materials']['Black damask']['texture']='a02-obi'
D['materials']['Cedar silk']=dict(color=(.935,.992,1),rough=.58,metal=.03,texture='c01-bodice')
D['materials']['Ivy silk']=dict(color=(.917,.962,1),rough=.57,metal=.035,texture='a02-obi')
dye('Pine braid',(.157,.22,.153))
D['materials']['Snow plume']=dict(color=(1,.978,.967),rough=.4,metal=.075,texture='a06-tip')
D['materials']['Pine relief']=dict(color=(1,.986,.967),rough=.36,metal=.21,texture='a01-comb')
D['materials']['Doe wrap']=dict(color=(1,.989,.986),rough=.55,metal=.06,texture='a05-grip')
D['materials']['Stamped leather']=dict(color=(.968,.973,1),rough=.59,metal=.08,texture='a03-quiver')
dye('Chestnut hide',(.082,.056,.065))
dye('Archery glove',(.087,.052,.067))
dye('Cordovan',(.954,.927,.994),.417,.115)
D['materials']['Cordovan']['texture']='c04-boots'
dye('Oiled welt',(.055,.034,.041))
dye('Ebony',(.052,.034,.049),.33,.24)
dye('Pale flax',(.952,.976,1),.424,.045)
dye('Champagne thread',(.94,.729,.541),.43,.34)
dye('Rose ivory',(1,.8,.775),.71)
dye('Tea light',(1,.978,.964),.77)
D['materials']['Dew'] = dict(color=(1,.923,.807),rough=.26,metal=0)
mats = {}
for label,info in D['materials'].items():
    mat = mats[label] = bpy.data.materials.new(label)
    if not mat.node_tree: mat.use_nodes = True
    mat.diffuse_color = (*info['color'],1)
    nodes, wire = mat.node_tree.nodes, mat.node_tree.links.new
    bs = nodes.get('Principled BSDF')
    bs.inputs['Metallic'].default_value = info['metal']
    bs.inputs['Roughness'].default_value = info['rough']
    bs.inputs['Specular IOR Level'].default_value = .32
    swatch = nodes.new('ShaderNodeRGB')
    swatch.name = 'Dye'
    swatch.label = 'Dye  /  染色'
    swatch.location = (-1000,350)
    swatch.outputs[0].default_value = (*info['color'],1)
    pigment = swatch.outputs[0]
    def multiply(src,other,x):
        n = nodes.new('ShaderNodeMixRGB')
        n.blend_type = 'MULTIPLY'
        n.inputs[0].default_value = 1
        n.location=(x,330)
        wire(src,n.inputs[1])
        wire(other,n.inputs[2])
        return n.outputs[0]
    if name:=info.get('texture'):
        folder = M.parent/'studies' if name.startswith(('c0','a0')) else M
        tex = nodes.new('ShaderNodeTexImage')
        tex.location=(-1170,90)
        im = tex.image = bpy.data.images.load(str(folder/(name+'.png')),check_existing=True)
        if not im.packed_file: im.pack()
        tex.extension='REPEAT' if name=='brocade' else 'EXTEND'
        pigment=multiply(pigment,tex.outputs[0],-720)
    shade = nodes.new('ShaderNodeVertexColor')
    shade.layer_name = 'Wash'
    shade.location = (-700,20)
    result = multiply(pigment,shade.outputs['Color'],-440)
    wire(result,bs.inputs['Base Color'])
    em = {'Tea light':.33,'Rose ivory':.16,'Pale flax':.09,'Dew':.68,'Black jade':.06}.get(label,0)
    if em:
        wire(result,bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = em

# Each object keeps its own editable control cage, vertex groups and key blocks.
# Store UVs on corners so a seam never splits a skinned edge.
parts = defaultdict(list)
def piece(collection,label,mat,p,faces,w,uv=None,tint=None,keys=None,sub=0):
    if uv is None: uv=np.zeros((len(p),2))
    if tint is None: tint=np.ones_like(p)
    parts[collection,label,mat,sub].append((p,faces,w,uv,tint,keys or {}))

def strip(cols,rows,flip=False):
    a = np.arange((rows-1)*cols).reshape(-1,cols)[:,:-1].ravel()
    f = np.stack((a,a+1,a+1+cols,a+cols),axis=1)
    return f[:,::-1] if flip else f

def weights(n,**values):
    a = np.zeros((n,len(order)),np.float32)
    for name,v in values.items(): a[:,order.index(name)] = v
    return a

def normalize(w):
    # Keep four influences at most. No distance-based automatic binding.
    ids = np.argsort(-w,axis=1,kind='stable')[:,:4]
    values = np.take_along_axis(w,ids,axis=1)
    assert np.all(values[:,0]>0) and np.min(w)>-1e-5
    return ids,values/values.sum(axis=1,keepdims=True)

def assign(mesh,name,collection,mat,src,sub):
    points,polys,corner,tint,w,shapes=[],[],[],[],[],defaultdict(list)
    for p,faces,weight,uv,c,keys in src:
        # Weld only within a physical patch. Two crossing locks stay separate.
        _,keep,indices=np.unique(np.round(p,5),axis=0,return_index=True,return_inverse=True)
        indices=indices.ravel()+len(points)
        points.extend(p[keep])
        tint.extend(c[keep])
        w.extend(weight[keep])
        for k,m in keys.items(): shapes[k].extend(m[keep])
        for face in faces:
            a=indices[face]
            if len(set(a))==len(a):
                polys.append(a)
                corner.extend(uv[face])
            elif len(set(a))==3:
                unique=dict(zip(a,uv[face]))
                polys.append(tuple(unique))
                corner.extend(unique.values())
    def native(v):
        return (np.array(v)[:,[0,2,1]]*(.01,-.01,.01)).astype(np.float32)
    mesh.from_pydata(native(points).tolist(),[],polys)
    mesh.update()
    assert not mesh.validate(verbose=True),name
    mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),bool))
    layer = mesh.uv_layers.new(name='Pattern')
    uv = np.array(corner,np.float32)
    uv[:,1]=1-uv[:,1]
    layer.uv.foreach_set('vector',uv.ravel())
    col=mesh.color_attributes.new(name='Wash',type='FLOAT_COLOR',domain='POINT')
    mesh.color_attributes.active_color=col
    col.data.foreach_set('color',np.column_stack((tint,np.ones(len(tint)))).astype(np.float32).ravel())
    mesh.materials.append(mats[mat])
    ob=bpy.data.objects.new(name,mesh)
    collection.objects.link(ob)
    ob.parent=rig
    ids,values=normalize(np.array(w))
    for i,key in enumerate(order):
        rows,j=np.where((ids==i)&(values>1e-7))
        if not len(rows): continue
        group=ob.vertex_groups.new(name=key)
        for v,s in zip(rows,j): group.add([int(v)],float(values[v,s]),'REPLACE')
    if shapes:
        ob.shape_key_add(name='Basis')
        for k,v in shapes.items():
            assert len(v)==len(points),name
            key=ob.shape_key_add(name=k,from_mix=False)
            key.data.foreach_set('co',native(v).ravel())
    if sub:
        mod=ob.modifiers.new('Tailoring  /  曲面','SUBSURF')
        mod.levels=mod.render_levels=sub
        mod.show_only_control_edges=True
    mod=ob.modifiers.new('Mifuyu  /  蒙皮','ARMATURE')
    mod.object=rig
    return ob
def shoulder_shell(sleeves):
    # Start both sockets on rib loops and bridge the entire armhole, including
    # the back of the axilla. There are no separate intersecting shoulder balls.
    cage=np.array(D['chest'])
    x,y,z=cage.transpose(2,0,1)
    ax=np.abs(x)
    side=np.sign(x)
    taper=smooth(ax,8,14)*smooth(y,122,128)*smooth(y,137,129)
    x-=side*taper*2.06
    x*=1-.162*bell((y-111.9)/9.23)
    z-=.61*taper
    # Rebase the throat on the new head joint. Keep the upper nape plumb
    # while the trapezius widens into a shallow shelf below it.
    back=smooth(z,2,-2)
    carry=smooth(y,145,151)
    x*=1-.045*bell((y-146.7)/2.21)
    z+=3.30*carry-.38*bell((y-146.2)/2.07)*(1-back)
    y-=.85*carry
    z+=(-1.85-z)*back**3*smooth(y,144.4,146.2)*smooth(y,151.7,149.6)*bell(x/2.13)
    upper=smooth(y,149,152.5)
    around=np.arange(64)[None,:]*tau/64
    z+=(1.46+3.48*np.cos(around)-z)*upper
    x+=(3.26*np.sin(around)-x)*upper
    y+=2.17*upper
    # Clavicle, sternal notch and anterior deltoid.
    z+=.18*bell((y-139.8-.076*ax)/.63)*bell((ax-6)/4.2)*(1-back)
    z-=.125*bell(x/1.1)*bell((y-139.35)/.75)*(1-back)
    y-=.32*smooth(ax,5,13)*smooth(y,138,141.18)
    z+=.16*bell((y-139.65-.09*ax)/.51)*bell((ax-7.2)/4.11)*(1-back)
    verts=cage.reshape(-1,3).tolist()
    faces=[]
    for j in range(len(cage)-1):
        for i in range(64):
            if 9<=j<17 and any(-6<=i-axis<6 for axis in (16,48)):continue
            a=j*64+i
            b=j*64+(i+1)%64
            faces.append([a,b,b+64,a+64])
    body_count=len(verts)
    parts_id=[0]*body_count
    for s,sleeve in zip((-1,1),sleeves):
        center=16 if s>0 else 48
        portal=[j*64+center+s*i for i,j in (
            [(i,9) for i in range(0,-6,-1)]+[(-6,j) for j in range(9,17)]+
            [(i,17) for i in range(-6,6)]+[(6,j) for j in range(17,9,-1)]+
            [(i,9) for i in range(6,0,-1)])]
        assert len(portal)==40
        row=0
        def loft(ring):
            nonlocal portal,row
            row+=1
            nxt=np.arange(len(ring))+len(verts)
            for i in range(len(ring)):
                j=(i+1)%len(ring)
                f=[portal[i],nxt[i],nxt[j],portal[j]]
                faces.append(f if s>0 else f[::-1])
            verts.extend(ring)
            parts_id.extend([s*row]*40)
            portal=nxt
        # Rings roll over the acromion, then turn under the armpit.
        angle=np.arange(40)*tau/40-pi/2
        u,v=np.sin(angle),np.cos(angle)
        h=(1+u)*.5
        for cx,w,low,high,d,dz in [
            (13.96,1.66,128.66,140.4,4.11,-.12),
            (14.67,2.29,128.11,138.97,4.16,-.14),
            (14.97,2.73,127.43,136.43,4.09,-.23),
            (15.51,3.03,126.23,132.76,3.84,-.54)]:
            loft(np.column_stack((s*(cx+w*u),low+h*(high-low),dz+d*v)))
        # Re-cut the elbow with close support loops and a soft olecranon.
        centers=sleeve[:,:-1].mean(axis=1)
        radii=(sleeve.max(axis=1)-sleeve.min(axis=1))*.5
        for height in (124.9,123.3,121,118.3,116,114.6,113.45,112.8,112,111.1,109.7,107,104,100,97,95,93,92,90.94):
            cx,_,cz=[np.interp(height,centers[:,1],a) for a in centers.T]
            w,_,d=[np.interp(height,centers[:,1],a) for a in radii.T]
            olecranon=.37*bell((height-112.86)/1.77)*np.maximum(0,-v)**3
            crease=.23*bell((height-113.56)/.78)*np.maximum(0,v)**4
            loft(np.column_stack((cx+s*w*u,height+.12*bell((height-112)/2)*v,cz+d*v-olecranon-crease)))
    ids,faces=np.unique(np.array(faces),return_inverse=True)
    faces=faces.reshape(-1,4)
    p=np.array(verts)[ids]
    x,y,z=p.T
    ax=np.abs(x)
    region=np.array(parts_id)[ids]
    w=np.zeros((len(p),len(order)))
    def set_weight(name,f): w[:,order.index(name)]=f
    torso=region==0
    set_weight('spine',torso*(1-smooth(y,119,131)))
    set_weight('ribs',torso*smooth(y,119,131)*(1-smooth(y,139,145)))
    set_weight('neck',torso*smooth(y,139,145)*(1-smooth(y,144,151)))
    set_weight('head',torso*smooth(y,144,151))
    for s,k in [(-1,'right_'),(1,'left_')]:
        a=region*s>0
        upper=a*smooth(y,112.8,116.7)
        lower=a*smooth(y,112.8,108.9)
        # Anatomical helpers bisect local shoulder and elbow motion, with
        # heavier upper-arm influence on the outside of the deltoid.
        collar=smooth(s*x,4.9,13.6)*smooth(y,127,139.7)*torso
        w*=(1-collar*.86)[:,None]
        row=abs(region)
        socket=upper*np.interp(row,[1,2,3,4,5],[.766,.412,.128,.024,0])
        roll=upper*np.interp(row,[1,2,3,4,5,6],[.223,.484,.49,.29,.089,0])
        set_weight(k+'clavicle',collar*.86+socket)
        set_weight(k+'cap',roll)
        set_weight(k+'arm',upper-roll-socket)
        set_weight(k+'bend',a*1.-upper-lower)
        set_weight(k+'elbow',lower*smooth(y,89,95))
        set_weight(k+'hand',lower*(1-smooth(y,89,95)))
    shadow=(.265*bell((ax-1.64-.24*(y-141))/.59)*bell((y-142.1)/3.4)
            +.25*bell(x/1.15)*bell((y-139.3)/.91)
            +.286*bell((y-139.12-.084*ax)/.64)*bell((ax-5)/4.5))*smooth(z,1,5)
    shadow+=.285*smooth(y,142.8,149)+.069*smooth(z,1,-4)+.078*bell((y-112.8)/4.8)
    shadow+=.12*bell((abs(ax-5.4)-1.8)/1.32)*bell((y-141.4)/1.32)*smooth(z,1,5)
    c=1-shadow[:,None]*[.67,1.32,1.19]
    piece(anatomy,'Mantle','Rose ivory',p,faces,w,
          np.column_stack((.5+x/60,(156-y)/70)),c,sub=1)
    # Fit the 1.28 cm strap and the rolled pewter edges to the new shoulder
    # in section. Leave the buckle and the two sewn ends in place.
    shoulder=BVHTree.FromPolygons(p,faces)
    for (collection,label,mat,_),patches in parts.items():
        if collection!=silk or label not in ('Strap','Kosode'): continue
        for points,*_ in patches:
            if points[:,1].max()<139: continue
            for pt in points:
                x,y,z=pt
                t=smooth(y,132.8,137.9)
                if t==0:continue
                axis=Vector((x,135,0))
                ray=(Vector(pt)-axis).normalized()
                hit=shoulder.ray_cast(axis,ray,15)[0]
                if hit:
                    pt[:]+=t*(np.array(hit+ray*(.326 if label=='Strap' else .384))-pt)

def trousers(s):
    # Four knife-edge controls per pleat. A single sheet avoids the two old
    # near-coincident shells breaking through each other at a bent knee.
    side='right_' if s<0 else 'left_'
    section=[
        (17.8,14.18,15.31,14.6,-.82),(19.1,14.07,15.13,14.56,-.8),
        (25,13.51,14.8,14.17,-1.32),(32,13.07,14.21,13.69,-1.79),
        (39,12.19,13.84,12.94,-2.04),(45,11.59,13.02,12.36,-2.35),
        (50.5,11.21,12.67,12.02,-2.47),(56,10.91,12.25,11.53,-2.41),
        (62,10.39,11.65,10.88,-2.15),(70,9.67,10.97,10.02,-1.81),
        (78,8.91,10.33,9.06,-1.51),(85,8.32,10.13,8.36,-1.22),
        (90,7.79,9.91,7.72,-1.17),(95,7.27,9.51,7.12,-.94),(102,6.68,9.13,6.64,-.35)]
    steps=18
    grid=[]
    for y,w,d,cx,cz in section:
        t=(102-y)/84.2
        for j in range(4*steps+1):
            i=j%4
            u=(j//4+[0,.09,.284,.364][i])/steps
            a=tau*u-pi+.042*t+.021*sin(3*tau*u+.4*t)
            h=sin(a)
            v=cos(a)
            fold=[.67,.72,-.77,-.83][i]
            radius=(.35+.66*t)*fold*smooth(y,102,90)+.12*t*cos(7*a+t)
            x=s*cx+(w+radius)*h
            # Allow room for the heel and the inner shin during leg crossover.
            x=s*max(s*x,.39+.36*t)
            x-=s*(2.13*smooth(y,51,78)*smooth(y,101,87)+.83*bell((y-83)/6))*smooth(s*h,-.14,.79)
            x*=1-.16*smooth(y,94,102)
            z=cz+(d+radius)*v
            z*=1-.215*smooth(y,74,85)-.09*smooth(y,93,101)
            flare=s*2.6*t**3*smooth(s*h,-.44,.98)
            x+=s*2.01*t**1.67*smooth(s*h,-.44,.98)+flare
            drop=t**4*(4.61*s*h-1.55*v+.83*cos(a*2+.74*s)+1.7)
            # Direct C03 fabric UVs retain the single cedar on her left cuff.
            tx=196+12*t+s*(51+110*t**.91)*(.5+.43*h*s)
            ty=74+t*(454+5*v-10*h*s)
            value=.918+.091*fold-.156*smooth(y,82,102)-.081*smooth(s*h,-.46,-.96)
            grid.append([x,y+drop,z,tx/390,ty/585,value,flare])
    a=np.array(grid)
    y=a[:,1]
    w=np.zeros((len(a),len(order)))
    hem=smooth(y,48,22)
    pelvis=smooth(y,84,101)
    knee=smooth(y,35,51)*smooth(y,70,51)
    upper=smooth(y,41,61)
    for k,v in [('pelvis',pelvis),(side+'thigh',upper*(1-knee)*(1-pelvis)),(side+'knee',knee),
                (side+'shin',(1-knee)*(1-upper)*(1-hem)),(side+'hem',(1-knee)*(1-upper)*hem)]:
        w[:,order.index(k)]=v
    c=np.repeat(a[:,5,None],3,axis=1)
    # Rest the two front edges together. Open the underfold while striding.
    spread=a[:,:3].copy()
    spread[:,0]-=a[:,6]
    if s<0:
        # The pleat by the quiver rolls inward when the right leg trails.
        spread[:,0]+=.81*bell((y-41)/15.2)*smooth(spread[:,0],-15,-24)
    spread[:,0]+=s*1.48*smooth(y,60,24)*smooth(s*spread[:,0],9,0)
    turn=smooth(y,94,55)
    a[:,0]-=s*turn*(2.17-.69*smooth(s*a[:,0],5,24))
    a[:,0]+=s*.825*bell((y-79)/8)*smooth(s*a[:,0],8,0)
    # When the knee flexes the fabric in the popliteal hollow gathers
    # towards the leg, while the leading pleat glides over the patella.
    crease=a[:,:3].copy()
    crease[:,2]+=(7.34*smooth(crease[:,2],-3,-12)+1.38*smooth(crease[:,2],0,11))*bell((y-50.5)/14.16)
    keys={'Stride':spread,'Bend.'+side[0].upper():crease}
    piece(garment,'Pleats.'+side[0].upper(),'Snow at dawn',a[:,:3],strip(4*steps+1,len(section)),w,a[:,3:5],c,keys)

def jacket(s,outer):
    # Independent wrap panels. Top belt row, the diagonal overhang and the
    # return around the hip share the same coordinates as their woven borders.
    # Each grid starts at the front and finishes on the opposite back panel.
    cols,rows=58,15
    u,v=np.meshgrid(np.linspace(0,1,cols),np.linspace(0,1,rows))
    u,v=u.ravel(),v.ravel()
    if outer:
        start=-.402 if s<0 else .063
        end=.122 if s<0 else .431
        levels=[94.6,96.6,99.8,100.1,97.3,95.4,93.92] if s<0 else [101.7,98.21,96.61,95.2,97.22,96.24,94.12]
    else:
        start=-.357 if s<0 else .012
        end=.398 if s<0 else .453
        levels=[98.27,95.91,91.22,87.54,89.76,92.17,87.41] if s<0 else [99.27,95.06,89.83,88.94,87.21,89.15,89.51]
    a0=start+(end-start)*v**1.18
    angle=a0+u*(pi+(.247 if s<0 else .052)-a0)
    drop=np.interp(u,[0,.125,.277,.444,.637,.791,1],levels)
    y=(1-v)*112.5+v*drop
    si,co=np.sin(angle),np.cos(angle)
    puff=(.231*np.sin(11.4*angle-.42*v)+.115*np.sin(21.49*angle+1.63*v))*v
    rise=smooth(y,110.6,95.2)
    w=9.73+6.65*rise+.79*smooth(y,98,87)+.52*outer*rise
    depth=7.12+rise*(4.66+.87*outer)+.78*smooth(y,98,86)+2.49*smooth(co,.33,-.91)*rise
    depth+=1.84*bell((y-109.72)/4.29)*smooth(co,-.3,.83)
    w+=1.24*bell((y-108)/5)
    # The right tab crosses over the left. The back tabs close in reverse.
    lap=(.62 if s<0 else -.32)*co**5*rise
    lap+=(.438 if s<0 else -.411)*co**7*bell((y-106)/4.56)
    if not outer: lap-=.42*smooth(co,.46,1)*smooth(y,99,104)
    x=s*(w+puff+lap)*si
    z=(depth+puff+lap)*co-.63*rise
    z+=co**4*smooth(co,.1,.91)*.77*rise
    # A narrow roll near the upper edge sits beneath the feather brooch.
    x-=s*.79*bell((y-103)/2.82)*smooth(si,.34,1)
    # Four-weight transition through the swivel, high thigh and separate flap.
    prefix='right_' if s<0 else 'left_'
    pull=.579*smooth(y,103,86)*smooth(si,.05,.81)
    flap=.21*smooth(y,105,91)*smooth(co,-.33,.8)
    wt=weights(len(x),pelvis=1-pull-flap)
    wt[:,order.index(prefix+'thigh')]=pull
    wt[:,order.index(prefix+'flap')]=flap
    seam=smooth(y,103,111)
    wt[:,order.index('spine')]=seam*.638
    wt[:,order.index('pelvis')]-=seam*.638
    p=np.column_stack((x,y,z))
    # Mirror an unbroken patch of brocade between the two borders of A02.
    tri=lambda a:1-abs(a%2-1)
    tx=478+74*tri(u*10)
    ty=346+62*tri(v*4)
    uv=np.column_stack((tx,ty))/699
    shade=(.963+.024*np.cos(12*angle-2*v))*(.967 if outer else .827)
    c=np.repeat(shade[:,None],3,axis=1)
    piece(garment,'Skirt','Ivy silk',p,strip(cols,rows,s>0),wt,uv,c)
    # Woven metal edge follows the actual boundary loops; no independent sweep.
    grid=np.arange(len(x)).reshape(rows,cols)
    first=0 if outer else 8
    outline=np.r_[grid[first:-1,0],grid[-1,:],grid[-2::-1,-1]]
    inner=np.r_[grid[first:-1,1],grid[-2,:],grid[-2::-1,-2]]
    for frac,width,metal in [(.0,.192,'Brushed silver'),(.48,.064,'Champagne thread')]:
        d=p[inner]-p[outline]
        normal=np.column_stack([s*si[outline],np.zeros(len(outline)),co[outline]])
        step=frac/np.maximum(.65,np.linalg.norm(d,axis=1))
        line=p[outline]+d*step[:,None]+normal*.052
        tangent=np.gradient(line,axis=0)
        tangent/=np.linalg.norm(tangent,axis=1)[:,None]
        cross=np.cross(tangent,normal)
        a=np.linspace(0,tau,6,endpoint=True)
        pipe=line[:,None]+width*(cross[:,None]*np.cos(a)[None,:,None]+normal[:,None]*np.sin(a)[None,:,None])
        piece(garment,'Braid trim',metal,pipe.reshape(-1,3),strip(6,len(line),True),np.repeat(wt[outline],6,axis=0))

def reshape(section,label,p,w):
    x,y,z=p.T
    ax=np.abs(x)
    if section in {'Face','Eyelids','Ear','Locks','Crown','Ties','Drop','Crescent'}:
        if section in ('Face','Eyelids'):
            # Lift the upper lid slightly while keeping the closed lash line.
            y+=.12*bell((y-155.96)/.36)*bell((ax-3.54)/1.82)*smooth(z,3.1,5)
        if section=='Face':
            # Round out the temple, tuck the submental plane and blend the
            # occipital curve into the throat behind the mandible.
            # The crown has one convex arch above the frontal plane.
            y+=2.67*smooth(z,5.6,-5.7)*smooth(y,155.75,149.67)
            y-=.48*bell((y-154.16)/2.42)*smooth(z,-4.7,-8.7)
            x*=1+.018*bell((y-154)/1.69)*bell((z+1.13)/2.86)
            x*=1+.016*bell((y-159.8)/3.5)
            z+=.59*bell((y-154.8)/3.65)*smooth(z,-3.8,-9)
            y+=smooth(y,162.4,166.9)*(167.56-.078*x*x-.055*(z+1.37)**2-y)
            z-=.18*bell((y-149.1)/1.07)*smooth(z,2.9,5.6)
            x*=1+.027*bell((y-153.61)/1.61)-.034*bell((y-149.71)/1.26)
        if section=='Ear':
            z+=.092*(154.26-y)+.12
            x*=.982
            if label=='Helix':
                # Return the earlobe and underside of the helix into the skull.
                x-=np.sign(x)*(.48*bell((y-152.35)/.83)+1.31*smooth(np.abs(x),7.42,7.71)*smooth(y,153.9,152.1))
        if section in ('Crown','Locks','Crescent','Drop'):
            x*=1+.064*bell((y-158.1)/6.8)
        if section in ('Crescent','Drop'):
            # Expose the openwork silver arc from the front and follow it with the jade.
            x[:],z[:]=(-9.3+(x+9.3)*cos(.216)+(z+2.58)*sin(.216),
                       -1.96+(z+2.58)*cos(.216)-(x+9.3)*sin(.216))
        if section in {'Crown','Locks'}:
            # A low, narrow bun with the hair gathered behind the jaw rather
            # than covering the neck with a second round silhouette.
            gather=smooth(z,-2.6,-8.5)*smooth(y,158.9,147)
            x*=1-.22*gather
            if label in ('Crown','Gather'):
                tuck=smooth(y,155,149)*smooth(z,-.45,-5.46)
                x*=1-.433*tuck
                z-=.74*tuck
            y+=.084*smooth(y,166,169.18)
            if section=='Crown':
                part=smooth(z,4,7.1)*smooth(y,165,160.71)
                z-=.84*part
                y+=part*(1.03+.46*np.cos(x*.884+.61))
            z+=.81*gather
            z+=.55*bell((y-158)/5.4)*smooth(z,-5.1,-11.9)
            if label=='Gather':
                # Let the slender outer locks ride just above the scalp.
                t=smooth(y,150,156)*smooth(y,168,164)*smooth(z,6,2)
                x*=1+.016*t
                z+=.018*t*(z+2.17)
            if label in ['Fringe','Silk threads']:
                lift=.91*bell((y-155.8)/2.11)*bell(x/2.12)
                y+=lift
                x*=1-.094*smooth(ax,7.52,10.83)
                y-=1.38*smooth(x,7.4,10.12)*bell((y-158.7)/2.42)
            if label=='Temple':
                x+=np.sign(x)*(.62*bell((y-149)/3)-.23*bell((y-143)/2.64))
                z+=.26*bell((y-146)/4.37)
        if section in {'Ties','Locks'} and label in {'Plait','Knot','Tail'}:
            # Flatten the braid in depth and let its loose tail hang past the
            # belt without the hard diagonal jog of the first sculpt.
            mid=np.interp(y,[89,97,101,109,116,122,131,141,147,150],
                          [-20.45,-20.04,-17.63,-12.81,-11.59,-10.74,-12.57,-12.03,-9.94,-9.53])
            desired=np.interp(y,[89,97,101,109,116,122,131,141,147,150],
                              [-16.52,-17.47,-16.22,-14.06,-13.62,-11.98,-12.32,-11.93,-9.9,-9.53])
            z+=desired-mid-(.342 if label=='Knot' else .096)*(z-mid)
            if label=='Knot':
                x*=.667
                z+=.48+.29*smooth(y,133,113)
            x*=1.04+.18*bell((y-134)/8.3)
            # V02 shows a full plait tapering past two narrow ties.
            flare=.46*bell((y-134)/9.16)+.21*bell((y-108)/15)
            z+=flare*(z-desired-1.93)-.41*bell((y-134)/6.27)
            # V03 places the final wrap on the lower edge of the obi.
            # Pull it up while keeping length in the loose ends.
            z+=2.19*smooth(y,117,95)
            y+=6.22*smooth(y,124,99)+2.85*smooth(y,108,88)
        factor=w[:,order.index('nape')]
        y+=-.85+1.1*factor
        z+=3.30+1.4*factor
    elif section=='Sash':
        # Lines of tension radiate from the obi. All binding and the embroidered
        # branches follow exactly the same displacement as both pose keys.
        front=smooth(z,0,5)
        # Follow the straight diagonal collar of C01 across the bust.
        levels=[115,118,121,123,126,127.3,129,131,134,137,140,142.8]
        inside=np.interp(y,levels,[9.32,8.7,7.9,7.22,5.6,4.6,2.3,-1.13,-4.5,-6.12,-6.15,-5.81])
        diagonal=np.interp(y,levels,[7.35,5.71,4.23,2.83,1.08,.39,-.54,-1.73,-3.5,-5.06,-6.65,-7.27])
        x+=(diagonal-inside)*smooth(x-inside,-7.5,-.13)*front
        fold=smooth(y,115.5,119)*smooth(y,138,129)
        a=.48*(y-117)+.39*x+.005*x*x
        ripple=(.231*bell((a-.81)/.38)+.32*bell((a-2.51)/.52)+.14*bell((a-3.97)/.39))*fold
        gather=smooth(y,114.6,121)*smooth(y,142,134)
        z+=front*(ripple+.084*gather*np.sin(2.17*x+1.12*y))
        z-=(1-front)*.159*gather*(.41+.59*np.sin(x*1.94-.94*y))
        # Turn the green lining visibly over the white kosode, then tuck the
        # last 2.7 cm of its edge *under* the obi.
        z+=.623*bell((y-121.07)/2.2)*front*smooth(x,-.73,2.2)
        z*=1-.116*smooth(y,120,116.7)
        x*=1-.131*smooth(y,121.4,116.7)
        y-=.674*smooth(x,-9,-16.1)*smooth(y,130.23,141.06)
        x-=.56*fold*smooth(x,-8,-14)
        # A little more fall over the right acromion.
        x-=1.04*smooth(x,-10,-15)*smooth(y,133,140)
        y-=.56*smooth(x,-10,-15)*smooth(y,133,140)
    elif section=='Obi':
        if label=='Belt':
            flare=smooth(y,112.8,116.86)
            radial=1+.018*smooth(y,109,104)
            y-=1.48*bell((x-2.91)/2.66)*smooth(y,111,109)*smooth(z,1,6)
            y+=.89*smooth(y,111,116)*smooth(z,0,6)*(1+.64*bell((x+2.15)/3.12))
            x*=radial-.034*flare
            z*=radial+.092*flare
            z+=.288*flare*smooth(z,1,6)
        elif label=='Clasp':
            x[:]=1.092*x-.2
            z-=.036
            y[:]=111+(y-111)*1.095
    elif section=='Seat':
        # Fold the centre seam under the inseam. The bridge tapers away
        # behind the pleats, with no flat projecting fabric tube.
        seam=smooth(y,89,77)
        y-=1.83*seam*(1-bell(x/1.82))
        z-=.86*bell(x/1.22)*smooth(z,1,5)
        x*=.85-.26*smooth(y,91,104)
        z*=.99-.35*smooth(y,90,104)
        y-=4.2*smooth(y,97,108)
        x*=1-.59*seam
        z[:]=-1+(z+1)*(1-.97*seam**4)
    elif section=='Gaiters':
        center=np.sign(x)*np.interp(y,[9,50,91],[9.8,8.9,7.67])
        # Keep the lining inside the narrower C04 boot as the ankle rolls.
        x[:]=center+(x-center)*(.61+.12*smooth(y,26,36))
        z[:]=z*(.69+.09*smooth(y,26,36))-.27*smooth(y,22,12)

    elif section=='Boots':
        # The boot leg follows the shin. Only its welt, heel and toe are
        # rigid to the foot. This also moves the two buckles with the leather.
        k='right_' if x[0]<0 else 'left_'
        t=smooth(y,8.73,17)
        w*=1-t[:,None]
        w[:,order.index(k+'shin')]+=t
    elif section in {'Bowhand','Release'}:
        # Slightly fuller thenar pads and the narrower hollow above the wrist.
        side=np.sign(x)
        out=ax-25
        x-=side*.126*bell((y-87.5)/1.47)*smooth(out,-.35,-1.44)
    if section in ('Sash','Kosode','Kyudo','Obi','Swivel'):
        x*=1-.137*bell((y-111.91)/8.59)
        if section in ('Kosode','Kyudo'):
            # The leather return, rolled rim and breastplate share the new
            # rib taper under the left axilla.
            x-=2.06*smooth(x,8,14)*smooth(y,122,128)*smooth(y,137,129)
            x-=.8*smooth(x,9.9,12.7)*smooth(z,7,2.6)*smooth(z,-3,-.43)*smooth(y,122,128)
            z-=.69*smooth(x,7.7,11.34)*smooth(z,1,-2.2)*smooth(y,125,127)*smooth(y,132,130)
        if section=='Kosode':
            x*=1-.142*smooth(y,121.4,117)
            z*=1-.054*smooth(y,120,116)
        if section=='Obi':
            y+=2.31+.49*smooth(y,116,105)
            if label=='Clasp': x+=1.4
        elif section=='Swivel':
            y+=1.53*smooth(y,97,108)
    return p

def catchlights(p,uv):
    # Place the two small highlights on each cornea by sampling the face
    # lattice in its painted coordinates. The Blink key retracts them.
    for s in (-1,1):
        for dx,dy,r in [(-.112,574,.082),(.237,592,.039)]:
            u=(627+266*s+dx*78.2)/1254
            d2=np.square((uv-(u,dy/1254))*1254).sum(axis=1)
            ids=np.argsort(d2)[:8]
            plane=np.column_stack((uv[ids],np.ones(len(ids))))
            center=np.array([u,dy/1254,1.])@np.linalg.lstsq(plane,p[ids],rcond=None)[0]
            verts=[center+[0,0,.081]]
            for i in range(10):
                x=r*cos(i*tau/10)
                verts.append(center+[x,r*sin(i*tau/10),.045-s*x*.51])
            a=np.array(verts)
            faces=[[0,i+1,(i+1)%10+1] for i in range(10)]
            closed=center+[0,-.29,-.2]+(a-center)*.025
            piece(portrait,'Cornea','Dew',a,faces,weights(len(a),head=1),keys={'Blink':closed})

def fingernail(label,index,p,w,keys):
    # The nail is a curved patch lifted from each fingertip in all three
    # states, not a detached ellipsoid. Dorsal side reverses on the thumb.
    toward=(label.startswith('Bowhand')) != (index==4)
    def bed(points):
        loops=points.reshape(21,13,3)[:,:-1]
        out=[]
        for j,spread in zip(range(14,20),[.59,.97,1,1,.91,.62]):
            row=loops[j]
            center=row.mean(axis=0)
            up=row[3 if toward else 9]-center
            forward=row[6 if toward else 0]-center
            for k in range(5):
                t=(k-2)*.374*spread
                out.append(center+(cos(t)*forward+sin(t)*up)*(1.04+.031*spread))
        return np.array(out)
    piece(hands,label.split()[0],'Nails',bed(p),strip(5,6,True),w[:30],
          keys={k:bed(a) for k,a in keys.items()})
    for cloud in (p,*keys.values()):
        cloud[-13:]=cloud[-13:-1].mean(axis=0)

def chasing(outer,inner):
    # Register A01's pine sprigs along the two physical Sculta rims.
    # A gently cambered inlay sits between them on the front of the comb.
    rim=np.array([[391,11],[316,36],[256,82],[216,142],[201,207],[210,268],
                  [245,331],[303,371],[368,393],[426,384],[476,347],[504,277]])
    lip=np.array([[391,11],[345,42],[306,99],[284,156],[298,213],[329,256],
                  [365,281],[394,296],[421,302],[454,300],[483,291],[504,277]])
    def guide(pts):
        arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
        return np.stack([np.interp(t,arc/arc[-1],v) for v in pts.T],axis=-1)[:,None,:]
    t=np.linspace(.022,.978,36)
    u=np.linspace(.02,.98,4)[None,:,None]
    normal=np.array([-.71,.326,.626])
    cage=guide(outer)*(1-u)+guide(inner)*u+(.009+.049*np.sin(u*pi))*normal
    uv=guide(rim)*(1-u)+guide(lip)*u
    piece(braid,'Chasing','Pine relief',cage.reshape(-1,3),strip(4,len(t),True),weights(cage.size//3,head=1),uv.reshape(-1,2)/706)

def tendrils():
    # Loose temple curls and the two wisps over the eyes from E01.
    # Each lock has a closed oval cross-section and a fine pointed tip.
    def wisp(path,bone,shade,source):
        guide=np.array(path)
        controls=np.vstack((guide[0],guide,guide[-1]))
        rows,cols=30,7
        t=np.linspace(0,len(path)-1.0001,rows)
        i=t.astype(int)
        v=(t-i)[:,None]
        a,b,c,d=(controls[i+j] for j in range(4))
        route=b+.5*v*((c-a)+v*(2*a-5*b+4*c-d+v*(3*(b-c)+d-a)))
        along=np.gradient(route[:,:3],axis=0)
        across=np.cross(along,[0,0,1])
        across/=np.linalg.norm(across,axis=1)[:,None]
        depth=np.cross(across,along)
        depth/=np.linalg.norm(depth,axis=1)[:,None]
        theta=np.linspace(0,tau,cols)
        radial=across[:,None]*np.sin(theta)[None,:,None]+.62*depth[:,None]*np.cos(theta)[None,:,None]
        p=(route[:,None,:3]+radial*route[:,None,3:]).reshape(-1,3)
        v=smooth(p[:,1],159,151)
        w=weights(len(p),head=1-v)
        w[:,order.index(bone)]+=v
        uv=np.stack(np.meshgrid(source+.033*np.sin(theta),t/t.max()),axis=2).reshape(-1,2)
        tint=np.repeat(np.tile((.87+.127*np.cos(theta))*shade,rows)[:,None],3,axis=1)
        p[:,1]-=.85
        p[:,2]+=3.3
        piece(hair,'Flyaways','Pale flax',p,strip(cols,rows),w,uv,tint)
    for s,side in [(-1,'right_lock'),(1,'left_lock')]:
        for i in range(2):
            wisp([(6.1*s,163,2.6,.11),(8*s,159,2.64,.152),((9.56+.56*i)*s,155.2+i,1.51,.086),
                  ((9.29+.91*i)*s,151.43+.84*i,2.11,.061),((8.58+.65*i)*s,149.2+1.93*i,2.8,.022),
                  ((8.87+.97*i)*s,147.8+2.35*i,3.5,.004)],side,.89+.23*i,.55+i*.27)
        wisp([(6*s,157.6,3.86,.164),(6.42*s,154.1,4.83,.219),(6.34*s,152.1,5.36,.163),
              (5.87*s,151.29,5.89,.105),(4.87*s,150.83,6.11,.058),(4.45*s,151.02,6.09,.004)],'head',.947,.33)
        wisp([(6.21*s,156.5,3.6,.163),(6.46*s,152.7,3.92,.135),(6.51*s,148.84,4.8,.138),
              (6.55*s,146.8,5.06,.109),(6.57*s,143.4,6.14,.086),(4.52*s,140.4,6.86,.006)],side,1.07,.61)
        wisp([(5.71*s,162.99,6.17,.16),(6.88*s,159.74,5.84,.188),(8.4*s,157.64,4.92,.116),
              (9.51*s,157.09,3.76,.045),(10.74*s,157.44,3.59,.008)],'head',1.14,.34)
    wisp([(1.21,165.5,7.1,.14),(.43,161.5,9.34,.19),(-.36,157.3,9.16,.103),
          (-2.78,154.84,8.35,.037),(-3.51,155.19,7.87,.006)],'head',1.083,.29)
    wisp([(2.81,164.5,7.65,.116),(3.97,161.26,8.19,.18),(5.29,157.26,7.19,.12),
          (5.26,154.41,6.06,.044),(4.84,153.57,5.89,.006)],'head',.964,.58)
    # Two fine off-centre parting locks and a loose S over the left temple.
    wisp([(2.46,165.91,5.5,.254),(1.27,167.81,4.56,.323),(-1.19,167.51,5.63,.292),
          (-4.46,165.16,6.41,.157),(-6.72,161.12,6.04,.069),(-8.91,157.64,3.1,.007)],'head',1.14,.28)
    wisp([(2.11,166.4,5.32,.094),(2.61,167.54,3.39,.206),(3.67,167.7,1.88,.163),
          (6.44,165.17,-.74,.14),(7.22,162.1,-3.1,.015)],'head',1.12,.58)
    wisp([(2.19,166.26,5.96,.136),(3.35,164.74,7.91,.427),(5.07,162.52,7.43,.487),
          (6.99,159.2,5.82,.313),(9.14,157.68,3.97,.118),(10.17,157.8,3.31,.007)],'head',1.13,.51)

def wrist(p,w):
    # Roll the leather over both rims of the cuff and in towards the wrist.
    # Use the original sleeve weights on the outside and reach the palm
    # weights on the inside, so that flexion never opens the dark lining.
    p=p.reshape(-1,45,3)
    w=w.reshape(-1,45,len(order))
    hand='left_hand' if p[0,0,0]>0 else 'right_hand'
    for row,sgn in [(0,-1),(-1,1)]:
        edge=p[row,::2,:]
        center=edge[:-1].mean(axis=0)
        net=np.concatenate([center+(edge-center)*scale+[0,sgn*h,0] for scale,h in
                            [(1,0),(.936,.094),(.691,.047),(.49,-.27)]])
        wt=np.tile(w[row,::2],(4,1))
        if sgn<0:
            t=np.repeat([0,.19,.72,1],len(edge))
            wt*=1-t[:,None]
            wt[:,order.index(hand)]+=t
        piece(hands,'Lining','Chestnut hide',net,strip(len(edge),4,sgn<0),wt)

def cord(guides):
    # Reuse the three underlying strands to locate each continuous woven
    # cord. Radial lobes and the painted twist survive the smaller mesh.
    p,w=guides[0]
    line=np.mean([g.reshape(-1,7,3)[:,:6].mean(axis=1) for g,_ in guides],axis=0)
    tangent=np.gradient(line,axis=0)
    up=np.array([0,1,0])
    radial=np.cross(tangent,up)
    radial/=np.linalg.norm(radial,axis=1)[:,None]
    a,t=np.meshgrid(np.linspace(0,tau,7),np.linspace(0,38*tau,len(line)))
    twist=np.cos(2*a-t)
    r=.554+.058*twist
    pipe=line[:,None]+radial[:,None]*(r*np.cos(a))[:,:,None]+up*(r*np.sin(a))[:,:,None]
    shade=.798+.2*twist
    piece(garment,'Kumihimo','Pine braid',pipe.reshape(-1,3),strip(7,len(line),True),w,
          tint=np.repeat(shade.reshape(-1,1),3,axis=1))

def qixue(section,mat,p,anchor):
    # Reconstruct the lathed/lofted Sculta sections as welded quad rings.
    # A05 spans the entire grip including its two engraved metal collars.
    # A06 is mapped along the curved shaft of the feather, on both sides.
    rows=np.unique(p[:,1])
    width=25 if section=='Wing' else 43
    a,y=np.meshgrid(np.linspace(0,tau,width),rows)
    z0=np.array([p[p[:,1]==h,2].mean() for h in rows])[:,None] if section=='Wing' else 0
    r=np.array([abs(p[p[:,1]==h,0]).max() for h in rows])[:,None]
    if section=='Wing':
        t=(abs(y)-.531)/13.76
        u=np.cos(a-1.04)
        # Raise the rachis and gather the vanes toward the hooked end.
        r=r*(1+.124*bell((u+.077)/.13)+.039*np.cos(t*42-3.89*abs(u)))
        x=r*np.sin(a)
        z=z0+r*1.14/.91*np.cos(a)
        ticks=[0,.145,.298,.434,.584,.738,.882,1]
        cx=np.interp(t,ticks,[146,154,171,197,229,261,299,331])
        cy=np.interp(t,ticks,[222,191,153,116,85,58,32,17])
        d=np.interp(t,ticks,[13,25,34,36,32,23,11,1.48])*u
        tilt=.24+1.02*t
        uv=np.column_stack(((cx+d*np.cos(tilt)).ravel()/479,(cy+d*np.sin(tilt)).ravel()/719))
        label=anchor[:5]+' Wing'
        paint='Snow plume'
    else:
        x=r*np.sin(a)
        z=r*np.cos(a)
        if mat=='Worn doeskin':
            tx=229+27.9*np.sin(a+.58)
            ty=349-14.79*y
        else:
            tx=229+(29.3+6*smooth(abs(y),9.5,10.51))*np.sin(a+.58)
            ty=np.interp(abs(y),[7.28,7.5,7.8,8.1,9.56,10.5,10.82,11.12],
                         [234,232,225,219,189,175,166,158])
            ty=np.where(y>0,ty,694-ty)
        uv=np.column_stack((tx.ravel()/479,ty.ravel()/719))
        label='Grip' if mat=='Worn doeskin' else 'Collar'
        paint='Doe wrap'
    q=np.column_stack((x.ravel(),y.ravel(),z.ravel()))+head[anchor]
    piece(bow,label,paint,q,strip(width,len(rows)),weights(len(q),**{anchor:1}),uv)

def cut():
    sleeves=[]
    cords=[[],[]]
    rails=[]
    with (W/'cages.bin').open('rb') as f:
        for spec in D['surfaces']:
            section,mat=spec['section'],spec['material']
            parent=spec['parent']
            n,size,width=spec['n'],spec['size'],spec['width']
            def read(cols):
                return np.fromfile(f,np.float32,size*cols).reshape(size,cols).astype(float)
            p=read(3)
            uv=read(2) if spec['uv'] else np.zeros((size,2))
            tint=read(3) if spec['painted'] else np.ones((size,3))
            w=weights(size)
            if spec['skin']:
                ids=read(4).astype(int)
                array=read(4)
                for i,name in enumerate(D['order']):
                    w[:,order.index(name)]=(array*(ids==i)).sum(axis=1)
            else:
                anchor='Qixue' if parent.endswith('Limb') else parent
                w[:,order.index(anchor)]=1
            keys={k:read(3) for k in spec['keys']}
            if width:
                rows=size//width
                faces=strip(width,rows,spec['reverse'])
            else:
                faces=np.fromfile(f,np.uint32,spec['count']).reshape(-1,3)
            if section=='Crescent' and mat=='Brushed silver' and n>=2:continue
            if section=='Gaiters':
                # The dark boot lining ends at the calf. The two full-length
                # fabric legs already close around the knee and thigh.
                rows=int(np.sum(p[::width,1]<37.9))
                size=width*rows
                p,uv,tint,w=[v[:size] for v in (p,uv,tint,w)]
                faces=strip(width,rows,spec['reverse'])
            if section=='Shoulders':
                sleeves.append(p.reshape(-1,width,3))
                continue
            if section in ('Wing','Grip','Lacing'):
                if (section=='Wing' and mat=='Frost bone') or (section=='Grip' and not width and size>200):
                    qixue(section,mat,p,anchor)
                if section!='Grip' or mat!='Brushed silver' or not width:continue
            if section=='Quiver' and mat=='Champagne thread' and n>=5:continue
            if section=='YugakeGuard' and (mat=='Champagne thread' or mat=='Brushed silver' and n>=3):
                # C02 includes the diagonal fillet and the cedar at the elbow.
                # Keep the actual rolled metal edges and the opening at the back.
                continue
            if section=='Boots':
                if mat=='Burnished pewter' and n%9 in (6,7):continue
                if mat=='Champagne thread' and n%5==4:continue
            if section=='YugakeGuard':
                # Seat the closed lower rim inside the cuff at the wrist bend.
                x,y,z=p.T
                tucked=smooth(y,96.46,92.64)
                x-=(.245+.095*(x-24.64))*tucked
                y+=1.12*tucked
                z-=(.206+.095*(z-1.64))*tucked
            if section=='Cuffs' and mat=='Chestnut hide':
                wrist(p,w)
                a,t=np.meshgrid(np.linspace(0,tau,width),np.linspace(0,1,rows))
                left=p[0,0]>0
                u=np.sin(a.ravel()+(.86 if left else .34))
                cx,cy,r=(554,572,62) if left else (233,553,64)
                uv=np.column_stack((cx+u*r,cy+49*(.5-t.ravel())+16*u**2))/773
                mat='Tooled cuff'
            sub=0
            label=section
            if section=='Face':
                obj=portrait
                sub=1
                v=np.linspace(0,1,rows)[:,None]
                h=np.where(v<.74,147.97+11.7*v/.74,159.67+7.91*(v-.74)/.26)
                for cloud in [p,*keys.values()]:
                    cloud[:,1]-=4.86*smooth(cloud[:,2],5.6,-6)*smooth(np.repeat(h,width),158.1,149.82)
                    # Weld the two tiny openings in the original latitude net.
                    for ring in (cloud[:width],cloud[-width:]):
                        ring[:]=ring.mean(axis=0)
                # Never sweep a temple UV vertically through the eyebrow.
                uv.reshape(rows,width,2)[:,:,1]=uv.reshape(rows,width,2)[:,width//2,None,1]
                # One UV at the welded crown. Near-coincident corner UVs here
                # otherwise split inconsistently when Blender subdivides the cap.
                uv[-width:,0]=.5
            elif section=='Ear':
                obj=portrait
                if n in (0,4):
                    # Embed the medial wall, preserving the small concha bowl.
                    p[:,0]=np.sign(p[:,0])*(5.91+(np.abs(p[:,0])-6.27)*1.82)
                sub=int(bool(width))
                label='Helix' if sub else 'Ear'
            elif section=='Eyelids': obj=portrait
            elif section=='Crown':
                obj=hair
                sub=1
            elif section=='Locks':
                if n<78:
                    k=n%39
                    # Separate the combed mass, face-framing locks and whiskers.
                    label='Gather' if k<27 else 'Temple' if k not in [27,28,33,35] else 'Silk threads'
                    if k<16 and k%2: continue
                elif n<104: label='Fringe' if n<102 and n%3==0 else 'Silk threads'
                elif n<107: label='Plait'
                else: label='Tail'
                obj=braid if n>=104 else hair
                sub=int(label in ['Gather','Temple','Fringe','Plait','Tail'])
            elif section in ['Drop','Crescent','Ties']:
                obj=braid
                if section=='Ties': label='Knot'
            elif section=='Adjuster': obj=silk
            elif section in ['Kosode','Kyudo','Sash']:
                obj=silk
                if section=='Sash':
                    label='Mantle silk' if mat=='Pine silk' else 'Piping' if mat=='Brushed silver' or mat=='Champagne thread' and n<3 else 'Cedar'
                elif section=='Kyudo': label='Do' if mat=='Raven lacquer' else 'Inlay'
                elif mat=='Chestnut hide' and n==1: label='Strap'
            elif section in ['Gaiters','Seat','Obi']:
                obj=garment
                if section=='Obi':
                    if mat=='Pine silk' or mat=='Brushed silver' and n>=5 or mat=='Champagne thread' and n>=1:label='Skirt'
                    elif mat=='Black damask' or mat in ['Champagne thread','Brushed silver'] and n<3:label='Belt'
                    elif mat in ['Pine braid','Smoked lining']:label='Kumihimo'
                    else:label='Clasp'
            elif section=='Boots': obj=boots
            elif section in ['Cuffs','YugakeGuard','Bowhand','Release','Glove','BowhandDigits','ReleaseDigits']:
                obj=hands
                if section.endswith('Digits') and mat=='Rose ivory':
                    label=section+' '+str(n+1)
            elif section in ['Swivel','Quiver']: obj=case
            elif section.startswith(('White','Grey')): obj=arrows
            else:
                obj=bow
                if parent.startswith(('Lower','Upper')): label=parent[:5]+' '+section
            # Fit a sparse control net through original guide rows. Leave
            # contact points, nocking slots and individual fingers at full density.
            if width:
                a,b=1,1
                if section=='Crown': a,b=3,3
                if section=='Locks':
                    a=2 if width>10 else 1
                    b=2 if label!='Plait' else 3
                if section in ['Sash','Kosode','Obi'] and width>=26: a=2
                if section=='Boots' and mat=='Cordovan': a,b=2,2
                if section=='Face':
                    # Keep eye loops and mouth. Reduce the covered scalp at source.
                    ix=np.unique(np.r_[0:width:2,58:112])
                    iy=np.unique(np.r_[0:rows:2,20:39,65:91,rows-1])
                else:
                    ix=np.unique(np.r_[0:width:a,width-1])
                    iy=np.unique(np.r_[0:rows:b,rows-1])
                if len(ix)*len(iy)!=size:
                    pick=(iy[:,None]*width+ix[None,:]).ravel()
                    p,uv,tint,w=[v[pick] for v in (p,uv,tint,w)]
                    keys={k:v[pick] for k,v in keys.items()}
                    faces=strip(len(ix),len(iy),spec['reverse'])
            if section in ['Sash','Kosode','Kyudo']:
                x,y,z=p.T
                for s,k in [(-1,'right_'),(1,'left_')]:
                    collar=.88*smooth(s*x,4.9,13.6)*smooth(y,127,139.7)
                    w*=1-collar[:,None]
                    w[:,order.index(k+'clavicle')]+=collar
            # Both concha bowls open outwards. Wind the thin shoulder tape
            # from its back end over the clavicle, design-side up.
            if label=='Strap' or label=='Helix' and n in (1,5):
                faces=faces[:,::-1]
            if label=='Drop' and mat=='Brushed silver' and n==4:
                p+=(p-p.mean(axis=0))*.64
                p[:,1]-=.106
            if label=='Knot' and mat=='Pine braid':
                tint*=(.243,.279,.348) if n%5==0 else (.46,.52,.553)
            if label=='Tail':
                # Open two curls out from the tuft just below the last tie.
                t=smooth(p[:,1],100,90)
                side=cos((n-107)*tau/14)
                p[:,0]+=t*(.48*side-.31)+.36*np.sin(5*t)
                p[:,2]+=.84*np.sin(5.27*t)+.32*t
                if n in (109,113,120):
                    p[:,0]+=side*(1.03*np.sin(t*3.5)+.37*t)
                    p[:,1]-=t*1.04
                    p[:,2]-=.8*np.sin(t*3.1)
            if label in ('Cedar','Skirt') or mat=='Nails':continue
            if label=='Mantle silk':
                # Fit the embroidered portion of C01 to this curved panel only.
                # The reverse passes over an unembroidered fold near the top.
                mat='Cedar silk'
                u=uv[:,0]/.68
                t=uv[:,1]/.6
                py=np.interp(t,[0,.19,.445,.565,.69,.824,.936,1,1.3,2],[614,546,422,352,293,184,154,140,161,127])
                rows=[127,140,170,200,265,342,410,480,553,614]
                left=np.interp(py,rows,[151,115,84,98,124,151,162,181,205,202])
                seam=np.interp(py,rows,[201,204,216,228,254,291,327,369,416,459])
                right=np.interp(py,rows,[224,231,244,260,294,335,372,409,445,472])
                px=np.where(u<.819,left+(seam-left)*u/.819,seam+(right-seam)*(u-.819)/.181)
                uv=np.column_stack((px,py))/699
                tint=1-.36*(1-tint)
            elif mat=='Pine lacquer':
                # Reparameterise the original bracer along its angled top edge.
                # Reuse only C02's embroidered surface, inside the metal rim.
                u=np.sin(pi*uv[:,0]+.947)
                t=uv[:,1]/.71
                px=554+np.interp(t,[0,.31,.52,.7,1],[54,52,71,88,95])*u
                py=536-437*t+(-57*u+28*u*u)*t**3
                uv=np.column_stack((px,py))/773
            elif mat=='Black damask':
                px=185+98*(1-abs((4*uv[:,0])%2-1))
                py=135+64*(1-abs((3.125*uv[:,1])%2-1))
                uv=np.column_stack((px,py))/699
            elif mat=='Stamped leather':
                # Place the A03 pine spray above the second buckle. Keep
                # the actual rolled rim, tabs, buckles and case lining.
                u=np.sin(pi*uv[:,0])
                t=1-uv[:,1]/.97
                ticks=[0,.19,.226,.336,.371,.56,.82,1]
                half=np.interp(t,ticks,[14,17,18,19,24,30,39,47])
                px=156+half*(1.14+.95*u)
                py=np.interp(t,ticks,[555,505,473,465,429,371,287,230])
                uv=np.column_stack((px,py-(u-.26)*21*t**6))/[429,643]
            elif section.startswith('Limb') and mat=='Frost bone' and width==7:
                # The small layers above and below each collar use the
                # carved A05 vanes. Their original flex and fold keys remain.
                mat='Doe wrap'
                u,v=np.meshgrid(np.linspace(-1,1,width),np.linspace(0,1,rows))
                j=n%4-1
                tx=237-17*j+(22-5*j)*v+(11.7-2*j)*(1-v)*u
                ty=154-(101-17*j)*v
                uv=np.column_stack((tx.ravel()/479,ty.ravel()/719))
            elif section=='Drop' and mat=='Black jade':
                # Follow the taper of A01, with a separate side on each half.
                x,y,z=p.T
                v=(y-y.min())/np.ptp(y)
                a=np.linspace(0,tau,width)
                px=np.tile(np.sin(a-.59),rows)*np.interp(v,[0,.12,.26,.59,.88,1],[7,31,38,32,18,8])
                uv=np.column_stack((268+px,596-121*v))/706
                mat='Pine relief'
            elif mat in ('Fresh vanes','Weathered vanes'):
                outer=np.hypot(p[:,0],p[:,1])
                value=(.53+.467*smooth(outer,.2,.84))*(1-.38*smooth(outer,1.8,2.27))
                tint*=value[:,None]
            elif mat=='Pale flax' and label in ('Crown','Fringe','Gather','Temple','Silk threads'):
                x,y,z=p.T
                band=y-162.46-.051*x*x+.19*np.sin(7.1*x)
                glint=.41*bell(band/.85)+.204*bell((band+1.12)/.39)
                root=.252*bell((y-166.12)/1.46)*bell((x-2.49)/1.85)
                tint*=np.minimum(1,.804+glint-root+.11*smooth(y,157,151))[:,None]
            elif mat=='Pine silk': uv*=1.67
            elif mat=='Cordovan':
                # Fit C04 to the side of the last, the curved welt and the
                # stacked heel. The raised buckles remain separate metal parts.
                x,y,z=p.T
                px=395+16.12*z
                edge=np.interp(px,[274,337,390,441,501,554,613,695],[443,451,466,491,521,531,533,526])
                height=y-(4.87-3.47*smooth(z,1,10))
                py=edge-18.59*np.maximum(0,height)-14*smooth(z,9,2)
                top=np.interp(px,[440,480,515,554,585,629,667,689],[298,348,390,424,449,464,470,481])
                py=np.maximum(py,top)
                shin=smooth(y,6.98,9.51)
                q=np.tile(np.cos(np.linspace(0,tau,len(ix))),len(iy))
                # Sample unbuckled leather behind the two physical straps.
                side=341+28*q
                side+=smooth(y,14,16.4)*(39+39*q)
                px+=shin*(side-px)
                high=np.interp(y,[7.2,8.78,9.97,12.68,13.68,14.8,24.8],[377,343,304,286,255,220,174])
                py+=shin*(high-py)
                uv=np.column_stack((px,py))/750
                tint=.94+.06*tint
            elif section=='Boots' and mat=='Chestnut hide':
                a,t=np.meshgrid(np.linspace(0,tau,width),np.linspace(0,1,rows))
                uv=np.column_stack((176+18*np.sin(a).ravel(),274-34*t.ravel()))/750
                mat='Cordovan'
            for v in [p,*keys.values()]:
                reshape(section,label,v,w)
                if not spec['skin']: v+=head[anchor]
            if section=='Crescent' and mat=='Brushed silver':
                rails.append(p.reshape(-1,width,3)[:,:-1].mean(axis=1))
            if label=='Kumihimo':
                cords[int(np.mean(p[:,1])>113.5)].append((p,w))
                continue
            if label=='Mantle silk':
                # An ivory lining sewn to the collar. Sample those same edge
                # loops in both reaching shapes, including the rolled fold.
                rows=np.arange(12,53)
                ix=rows*len(ix)+len(ix)-1
                t=np.linspace(0,1,7)
                def lining(cloud):
                    edge=cloud[ix]
                    a=np.repeat(edge[:,None],len(t),axis=1)
                    amount=smooth(edge[:,1],118,126)*smooth(edge[:,1],140,133)
                    a[:,:,0]+=amount[:,None]*t*1.79-.18
                    a[:,:,1]+=amount[:,None]*t*.751
                    a[:,:,2]+=-.189+amount[:,None]*(.187*np.sin(t*7.92)-.085*t)
                    return a.reshape(-1,3)
                coords=np.stack(np.meshgrid(.44+t*.073,rows*.009),axis=2).reshape(-1,2)
                piece(silk,'Underfold','Pearl satin',lining(p),strip(7,len(rows)),np.repeat(w[ix],7,axis=0),coords,
                      keys={k:lining(v) for k,v in keys.items()})
            if section.endswith('Digits') and mat=='Rose ivory':
                t=np.repeat(np.linspace(0,1,rows),width)
                blush=.72*bell((t-.53)/.099)+smooth(t,.71,.92)
                tint*=1-blush[:,None]*[.044,.185,.161]
                fingernail(label,n,p,w,keys)
            if section=='Face':
                catchlights(p,uv)
            piece(obj,label,mat,p,faces,w,uv,tint,keys,sub)
        assert not f.read()
    shoulder_shell(sleeves)
    chasing(*rails)
    tendrils()
    for guides in cords:
        assert len(guides)==3
        cord(guides)
    for s in (-1,1):
        trousers(s)
        for outer in (False,True):jacket(s,outer)

cut()
objects=[]
for (coll,label,m,sub),src in parts.items():
    name=label+' | '+m
    objects.append(assign(bpy.data.meshes.new(name),name,coll,m,src,sub))
parts.clear()
print('CAGES',len(objects),sum(len(o.data.vertices) for o in objects),'vertices',flush=True)
# Blender stores rotations in the rest axes of each bone. Conjugating the
# local game transforms preserves bearings even on non-vertical limb bones.
frames=np.concatenate([np.linspace(a,b,1+(b-a)*D['substeps'].get(name,1)) for name,a,b in clips])
poses=np.fromfile(W/'takes.bin',np.float32).reshape(len(frames),-1)
drives=poses[:,len(order)*10:]
poses=poses[:,:len(order)*10].reshape(len(frames),len(order),10)

def track(ob,path,component,values,label):
    ad=ob.animation_data_create()
    if not ad.action: ad.action=bpy.data.actions.new('Takes  ·  '+ob.name)
    fc=ad.action.fcurve_ensure_for_datablock(ob,path,index=component,group_name=label)
    constant=np.ptp(values)<1e-7
    xs=frames[:1] if constant else frames
    fc.keyframe_points.add(len(xs))
    fc.keyframe_points.foreach_set('co',np.column_stack((xs,values[:len(xs)])).astype(np.float32).ravel())
    linear=bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value
    fc.keyframe_points.foreach_set('interpolation',np.full(len(xs),linear,np.int32))
    fc.update()

for j,r in enumerate(records):
    name=r['name']
    pb=rig.pose.bones[name]
    rest=basis.transposed()@pb.bone.matrix_local.to_3x3()
    mat=np.asarray(rest)
    delta=poses[:,j,:3]-(head[name]-head.get(r['parent'],0))*.01
    local=delta@mat
    xyzw=poses[:,j,3:7]
    q=np.column_stack((xyzw[:,3],xyzw[:,:3]@mat))
    q/=np.linalg.norm(q,axis=1)[:,None]
    signs=np.where(np.sum(q[:-1]*q[1:],axis=1)<0,-1,1)
    q[1:]*=np.cumprod(signs)[:,None]
    scale=poses[:,j,7:10]
    if name.endswith('String'):
        assert abs(mat[1,1]-1)<1e-5
    else: assert np.max(abs(scale-1))<1e-6
    pb.rotation_mode='QUATERNION'
    for field,vals in [('location',local),('rotation_quaternion',q),('scale',scale)]:
        if field=='location' and np.max(abs(vals))<1e-6: continue
        if field=='scale' and np.max(abs(vals-1))<1e-6:continue
        for i,v in enumerate(vals.T):
            track(rig,pb.path_from_id(field),i,v,name)
for ob in objects:
    sk=ob.data.shape_keys
    if sk:
        sk.name=ob.name
        for k in sk.key_blocks[1:]:
            if k.name=='Stride':
                values=np.zeros(len(poses))
                for take,a,b in clips:
                    if take in ['Walk','Run','Aim']: values[(frames>=a)&(frames<=b)]=1
            elif k.name.startswith('Bend.'):
                name='left_shin' if k.name.endswith('.L') else 'right_shin'
                angle=2*np.arccos(np.minimum(1,abs(poses[:,order.index(name),6])))
                values=smooth(angle,.45,1.95)
            else:
                values=drives[:,D['channels'].index(k.name)]
            track(sk,k.path_from_id('value'),0,values,k.name)
for name,start,end in clips:
    S.timeline_markers.new(name+'  /  '+str(end-start)+'f',frame=start)
for t,label in [(1.21,'白一'),(1.74,'白二'),(2.26,'灰羽'),(4.29,'出筒'),(6,'搭弦'),(7.47,'满引'),(8.23,'缓放'),(10,'卸箭'),(12.03,'归筒')]:
    S.timeline_markers.new(label,frame=clips[1][1]+round(t*D['fps']))
print('ANIMATION',len(frames),len(records),'joints',flush=True)

S.world=bpy.data.worlds.new('雪  /  Overcast')
S.world.color=(.26,.252,.29)
S.view_settings.exposure=-.196
S.render.engine='CYCLES'
S.cycles.device='CPU'
S.cycles.samples=12
S.cycles.max_bounces=3
S.cycles.use_denoising=True
S.render.resolution_percentage=100
S.render.film_transparent=True
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGBA'

def lamp(name,p,energy,col,size):
    d=bpy.data.lights.new(name,'AREA')
    d.energy, d.color, d.shape, d.size=energy*.57,col,'DISK',size
    o=bpy.data.objects.new(name,d)
    light.objects.link(o)
    o.location=p
    o.rotation_euler=(Vector((0,0,1.28))-o.location).to_track_quat('-Z','Y').to_euler()
lamp('Rice paper  ·  主光',(-2.4,-3.0,3.78),160,(1,.95,.926),3.2)
lamp('Return  ·  补光',(2.21,-1.47,2.25),67,(.88,.907,1),2.9)
lamp('Snow  ·  轮廓',(.93,1.66,2.64),147,(1,.892,.826),2.16)
lamp('North  ·  发缘',(-1.83,1.16,2.03),74,(.77,.867,1),1.6)
cam=bpy.data.objects.new('Mifuyu  ·  正交',bpy.data.cameras.new('Portrait'))
light.objects.link(cam)
S.camera=cam
cam.data.type='ORTHO'
def frame(at,angle,span,width,height):
    focus=Vector(at)
    view=Quaternion((0,0,1),angle)@Quaternion((1,0,0),pi/2)
    cam.location=focus+view@Vector((0,0,5))
    cam.rotation_euler=view.to_euler()
    cam.data.ortho_scale=span
    S.render.resolution_x,S.render.resolution_y=width,height
    for area in bpy.data.screens['Layout'].areas:
        if area.type!='VIEW_3D':continue
        sp=area.spaces.active
        sp.overlay.show_overlays=False
        sp.clip_start=.001
        sp.shading.type='MATERIAL'
        sp.shading.use_scene_world=False
        sp.shading.studiolight_rotate_z=.72
        sp.shading.studiolight_background_alpha=0
        sp.shading.color_type='MATERIAL'
        v=sp.region_3d
        v.view_perspective='ORTHO'
        v.view_location=focus
        v.view_distance=span*.853
        v.view_rotation=view

def save(file):
    C.view_layer.update()
    assert all(i.packed_file for i in bpy.data.images if i.source=='FILE' and i.users)
    bpy.ops.wm.save_as_mainfile(filepath=str(W/file),check_existing=True,compress=True,copy=True,relative_remap=False)

# Packed images use a path relative to the project and never need the staging folder.
for im in bpy.data.images:
    if im.source=='FILE' and im.packed_file: im.filepath='//'+Path(im.filepath).name
notes=bpy.data.texts.new('美冬  /  START')
notes.write('美冬与栖雪    MIFUYU  /  QIXUE\n60 fps    ·    Z up    ·    metres\n\n')
for n,a,b in clips: notes.write(f'{n:10}   {a} – {b}    inclusive, last key repeats the first\n')
notes.write('\nAlt P  /  clear preview range to scrub all takes.\n')
notes.write('Overlays off in Layout. Toggle with Shift Alt Z.\n')
notes.write('Dye controls the base swatch. Wash holds hand-painted tints.\n')
notes.write('Near and field GLBs can be regenerated from this file with tools/rebuild.mjs.\n')
S.frame_preview_start,S.frame_preview_end=clips[-1][1:]
S.frame_set(S.frame_preview_start)
rig.select_set(False)
C.view_layer.objects.active=rig
frame((0,0,.90),0,1.925,1280,1920)
save('Mifuyu.blend')

# The separate inspection file is cut from the very same cage at frame 1.
# It carries no hidden clothing or hair objects.
import bmesh
S.frame_set(1)
for ob in objects:
    coll=ob.users_collection[0]
    if coll not in (anatomy,portrait):
        bpy.data.objects.remove(ob,do_unlink=True)
    elif coll==anatomy:
        bm=bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<1.22],context='VERTS')
        bm.to_mesh(ob.data)
        bm.free()
for coll in (hair,braid,silk,garment,hands,boots,bow,case,arrows):
    bpy.data.collections.remove(coll)
rig.animation_data_clear()
del rig['takes']
del rig['substeps']
notes.clear()
notes.write('美冬  /  肩颈检视     MIFUYU  ·  profile study\n')
notes.write('Full-size shoulder and head cages. Static study / no motion clips.\n')
notes.write('The Blink keys, armature weights and packed face paint remain editable.\n')
for side,s in [('left_',1),('right_',-1)]:
    for name,xyz in [('arm',(-.037,-.024*s,.031*s)),('elbow',(-.071,.079*s,-.049*s)),
                     ('clavicle',(0,0,0)),('cap',(-.017,-.011*s,.014*s)),('bend',(-.035,.039*s,-.024*s))]:
        from mathutils import Euler
        pb=rig.pose.bones[side+name]
        local=basis.transposed()@pb.bone.matrix_local.to_3x3()
        pb.rotation_quaternion=(local.transposed()@Euler(xyz).to_matrix()@local).to_quaternion()
for ob in rig.children:
    if ob.data.shape_keys:ob.data.shape_keys.animation_data_clear()
S.timeline_markers.clear()
S.frame_start=S.frame_end=1
S.use_preview_range=False
bpy.data.orphans_purge(do_recursive=True)
S.view_settings.exposure=-.506
frame((0,0,1.489),-pi/2,.519,1440,1440)
save('Head.blend')
