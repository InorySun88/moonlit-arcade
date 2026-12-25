"""Construct the JRPG archer's editable control meshes directly in Blender.

The drawing is measured in pixels, x to the right, y down, d toward the camera.
Nine pixels per centimetre. Only world() converts to Blender metres.
"""
import sys
from math import sin, cos, exp, sqrt, pi, tau
from mathutils import Vector, Matrix
from pathlib import Path
from collections import defaultdict
import bpy
import numpy as np

HERE=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(HERE))
from look import shoot,frame
from binding import ARROWS,bones,armature,assemble
DEST=Path(sys.argv[-2])
VIEWS=sys.argv[-1]
assert bpy.app.background and DEST.is_dir()
bpy.ops.wm.read_factory_settings(use_empty=True)
C=bpy.context
S=C.scene
S.unit_settings.system='METRIC'
S.render.fps=30
S.render.fps_base=1
S.view_settings.view_transform='Standard'
S.view_settings.look='None'
S.render.engine='CYCLES'
S.render.dither_intensity=0
S.cycles.device='CPU'
S.cycles.samples=12
S.cycles.use_denoising=False
S.cycles.max_bounces=2
S.cycles.diffuse_bounces=1
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGBA'
S.render.image_settings.color_depth='8'
S.render.film_transparent=False
S.world=bpy.data.worlds.new('Daylight')
S.world.use_nodes=True
S.world.node_tree.nodes.get('Background').inputs[0].default_value=(1,.997,.99,1)
S.world.node_tree.nodes.get('Background').inputs[1].default_value=1.0
def world(p):
    a=np.asarray(p,dtype=float)
    return ((a-(490,1518,0))[...,[0,2,1]]*(1,-1,-1))/900
def cam():
    d=bpy.data.cameras.new('Ortho')
    d.type='ORTHO'
    o=bpy.data.objects.new('Front  /  批准稿',d)
    S.collection.objects.link(o)
    S.camera=o
    frame(S,0,490,765,0,1580,1120,1680)
    for name,vec,power in [('Softbox',(-.5,-.82,.77),1.17),('Edge',(.85,.35,.82),1.35)]:
        light=bpy.data.lights.new(name,'SUN')
        light.energy=power
        light.angle=.45
        src=bpy.data.objects.new(name,light)
        S.collection.objects.link(src)
        src.location=Vector(vec)*3
        src.rotation_euler=(-Vector(vec)).to_track_quat('-Z','Y').to_euler()
cam()
groups={}
for i,(k,title) in enumerate([
    ('rig','骨架'),('head','脸与眼睑'),('skin','肩颈与手足'),('hair','刘海与侧马尾'),('jewels','花饰与铃'),
    ('silk','交领与单袖'),('obi','腰封与结'),('skirt','裙褶与飘带'),('boots','长袜与靴'),
    ('glove','护腕与手套'),('case','腰挂箭筒'),('arrows','羽箭'),('bow','反曲弓')]):
    col=bpy.data.collections.new(f'{i:02}   {k.title()}  ·  {title}')
    S.collection.children.link(col)
    groups[k]=col

def sat(t):return min(1,max(0,t))
def smooth(x,a,b):
    t=sat((x-a)/(b-a))
    return t*t*(3-2*t)
def bell(x):return exp(-x*x)
def norm(v):return v/max(1.e-12,np.linalg.norm(v))
def lerp(a,b,t):return a*(1-t)+b*t

def spline(rows,steps=3):
    """Interpolating section guide with the endpoints kept at their design marks."""
    p=np.array(rows,float)
    a,b=p[:-1],p[1:]
    m=np.vstack([a[0],p[:-2]])
    n=np.vstack([p[2:],b[-1]])
    values=[]
    for i in range(steps):
        u=i/steps
        values.append(a+u*.5*(b-m+u*(2*m-5*a+4*b-n+u*(3*a-3*b-m+n))))
    return np.vstack((np.stack(values,axis=1).reshape(-1,p.shape[1]),p[-1]))
def sample(rows,x):
    r=np.asarray(rows)
    i=np.searchsorted(r[:,0],x)
    if i==0:return r[0,1:]
    if i==len(r):return r[-1,1:]
    a,b=r[i-1:i+1]
    return lerp(a[1:],b[1:],(x-a[0])/(b[0]-a[0]))
def mix(*args):
    d={}
    for key,value in args:
        if value>1e-6:d[key]=d.get(key,0)+value
    top=sorted(d,key=d.get,reverse=True)[:4]
    return {k:d[k]/sum(d[j] for j in top) for k in top}
def joint(a,b,t):return mix((a,1-t),(b,t))

def grid(rows,cols,wrap=True,flip=False):
    q=np.arange(rows*cols).reshape(rows,cols)
    a,b=q[:-1],q[1:]
    faces=np.stack([a,b,np.roll(b,-1,1),np.roll(a,-1,1)],axis=2)
    if not wrap:faces=faces[:,:-1]
    f=faces.reshape(-1,4)
    return f[:,::-1] if flip else f

# A point colour is the local painted tone. The material keeps a small amount of
# real diffuse light to describe the form off axis without greying the ink.
palette={
 'skin':'ffdfcb','cheek':'ffdfcf','blush':'efaa96','chestnut':'8e4846','fringe':'aa5147','copper':'df8660',
 'ember':'713334','shade':'4b2127','sepia':'59262c','ink':'311928','line':'752630','ruby':'ce3131','lacquer':'ad2332',
 'rouge':'c42e44','oxblood':'812033','berry':'6d1628','sash':'f06662','melon':'ff9382','scarlet':'ed4138',
 'tea':'ffdeaa','ivory':'fff1da','petal':'fff7e8','ecru':'edd0b8','fold':'b88078','aube':'d09477','rose':'d45b5e',
 'leather':'71323b','plum':'41263a','silk':'38253c','stocking':'473245','indigo':'281d35','cherry':'962635',
 'sole':'522132','caramel':'ac5c36','gilt':'edab51','gold':'ffcf69','lemon':'ffe4a0','pearl':'fff4c4','bronze':'b46628',
 'turquoise':'27b7b3','teal':'126376','ice':'99fcf0','shine':'fffaf1','warm':'ffcbab','red':'dc3c3c'
}
def linear(c):
    v=np.array([int(c[j:j+2],16) for j in (0,2,4)])/255
    return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
tones={k:linear(v) for k,v in palette.items()}
def rgb(k):return tones[k] if isinstance(k,str) else np.asarray(k)
materials={}
images={}


def material(k):
    if k in materials:return materials[k]
    m=bpy.data.materials.new(k)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    links=m.node_tree.links
    shader=nodes.get('Principled BSDF')
    metal=k=='Foil'
    shader.inputs['Roughness'].default_value=.34 if metal else .82
    shader.inputs['Metallic'].default_value=.21 if metal else 0
    shader.inputs['Specular IOR Level'].default_value=.36 if metal else .04
    shader.location=(70,80)
    c=nodes.new('ShaderNodeVertexColor')
    c.layer_name='Paint'
    c.location=(-680,-125)
    color=c.outputs[0]
    if k in images:
        t=nodes.new('ShaderNodeTexImage')
        t.image=images[k]
        t.location=(-680,260)
        x=nodes.new('ShaderNodeMixRGB')
        x.blend_type='MULTIPLY'
        x.location=(-350,130)
        x.inputs[0].default_value=1
        links.new(t.outputs[0],x.inputs[1])
        links.new(color,x.inputs[2])
        color=x.outputs[0]
    # The line rolls off with the actual viewing angle, including on the
    # curled ends of the ribbon and on each individual finger.
    geo=nodes.new('ShaderNodeNewGeometry')
    dot=nodes.new('ShaderNodeVectorMath')
    dot.operation='DOT_PRODUCT'
    links.new(geo.outputs['Normal'],dot.inputs[0])
    links.new(geo.outputs['Incoming'],dot.inputs[1])
    mag=nodes.new('ShaderNodeMath')
    mag.operation='ABSOLUTE'
    links.new(dot.outputs['Value'],mag.inputs[0])
    edge=nodes.new('ShaderNodeValToRGB')
    edge.color_ramp.interpolation='EASE'
    dark,light=edge.color_ramp.elements
    dark.color=(.26,.13,.16,1)
    light.position=.64
    half=edge.color_ramp.elements.new(.244)
    half.color=(.898,.718,.705,1)
    links.new(mag.outputs[0],edge.inputs[0])
    ao=nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples=3
    ao.only_local=k=='Expression'
    ao.inputs['Distance'].default_value=.025
    for light_node,power in [(edge.outputs[0],.88),(ao.outputs['AO'],.55)]:
        x=nodes.new('ShaderNodeMixRGB')
        x.blend_type='MULTIPLY'
        x.inputs[0].default_value=power
        links.new(color,x.inputs[1])
        links.new(light_node,x.inputs[2])
        color=x.outputs[0]
    for j,node in enumerate([geo,dot,mag,edge,ao]):
        node.location=(-1580+j*211,-530)
    x.location=(-227,-318)
    strength=.55 if metal else .94 if k=='Expression' else .72 if k in ('Silk','Skin','Hair') else .68
    f=nodes.new('ShaderNodeMixRGB')
    f.blend_type='MULTIPLY'
    f.inputs[0].default_value=1
    f.inputs[2].default_value=(*(3*[.79*(1-strength)]),1.)
    f.location=(-145,230)
    links.new(color,f.inputs[1])
    links.new(f.outputs[0],shader.inputs['Base Color'])
    links.new(color,shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value=strength
    materials[k]=m
    return m

parts=defaultdict(list)
CAT='head'
BONE='Head'
def piece(name,p,faces,color,bone=None,uv=None,mat=None,keys=None,sub=0):
    if mat is None:mat={'head':'Skin','skin':'Skin','hair':'Hair','case':'Leather','boots':'Leather','bow':'Lacquer','glove':'Leather'}.get(CAT,'Silk')
    if isinstance(color,str) and color in ('gold','lemon','gilt','bronze','turquoise','teal','ice','pearl'):mat='Foil'
    coords=np.asarray(p,float).reshape(-1,3)
    assert np.isfinite(coords).all(),name
    c=np.broadcast_to(rgb(color),coords.shape)
    if uv is None:uv=np.column_stack((coords[:,0]/1024,1-coords[:,1]/1536))
    w=BONE if bone is None else bone
    if callable(w):w=[w(*v) for v in coords]
    if isinstance(w,(str,dict)):w=[w]*len(coords)
    assert len(coords)==len(w)==len(uv),name
    parts[CAT,name,mat,sub].append((coords,faces,c,w,np.array(uv),keys or {}))

def lathe(name,rows,color,bone=None,n=32,k=1,adjust=None,tint=None,sub=0):
    """Horizontal profile rows: level, centre x, centre depth, half width, radius."""
    p=[];c=[];uv=[]
    guide=spline(rows,k)
    for j,(y,x,d,a,b) in enumerate(guide):
        for i in range(n):
            t=tau*i/n
            v=(x+a*sin(t),y,d+b*cos(t))
            if adjust:v=adjust(*v,t)
            p.append(v)
            if tint:c.append(tint(*v,t))
            uv.append([i/n,1-j/(len(guide)-1)])
    piece(name,p,grid(len(guide),n),c or color,bone,uv,sub=sub)

def bead(name,center,size,color,bone=None,n=12,k=8,rot=None,mat=None):
    rx,ry,rz=size if not np.isscalar(size) else (size,)*3
    p=[];c=[]
    for j in range(k+1):
        a=pi*(.004+.992*j/k)
        for i in range(n):
            t=tau*i/n
            v=np.array([rx*sin(t)*sin(a),-ry*cos(a),rz*cos(t)*sin(a)])
            if rot is not None:v=rot@v
            p.append(v+center)
            shade=.76+.24*sin(a)+.12*cos(a)
            if isinstance(color,str) and color in ('gold','gilt','turquoise','teal','bronze','pearl','lemon'):
                shade=.56+.43*cos(a)+.89*bell((a-1.23)/.34)+.68*bell((a-2.58)/.24)
                mat='Foil'
            c.append(rgb(color)*shade)
    piece(name,p,grid(k+1,n),c,bone,mat=mat)

def sweep(name,guide,color,bone=None,n=8,k=3,axis=(0,0,1),tint=None,mat=None,sub=0):
    """Transport elliptical rings along a hand-shaped 3D strand or edge."""
    g=spline(guide,k)
    v=g[:,:3]
    tan=np.gradient(v,axis=0)
    p=[];c=[];uv=[]
    prev=None
    for j,(q,d) in enumerate(zip(g,tan)):
        d=norm(d)
        if axis is not None:u=np.cross(d,axis(q[:3]) if callable(axis) else axis)
        else:
            ref=prev if prev is not None else np.eye(3)[np.argmin(abs(d))]
            u=ref-d*np.dot(ref,d)
        if np.linalg.norm(u)<1.e-5:u=np.cross(d,np.eye(3)[np.argmin(abs(d))])
        u=norm(u)
        if prev is not None and np.dot(u,prev)<0:u=-u
        prev=u
        front=np.cross(u,d)
        for i in range(n):
            a=tau*i/n
            z=q[4] if len(q)>4 else q[3]
            w=q[:3]+u*max(q[3],.02)*sin(a)+front*max(z,.02)*cos(a)
            p.append(w)
            if tint:c.append(tint(*w,a,j/(len(g)-1)))
            uv.append((i/n,1-j/(len(g)-1)))
    piece(name,p,grid(len(g),n),c or color,bone,uv,mat,sub=sub)
def cord(name,guide,r,color,bone=None,n=6,k=2,**kw):
    sweep(name,[(*v,r) for v in guide],color,bone,n,k,axis=None,**kw)

def load_art(path):
    src=bpy.data.images.load(str(HERE.parent.parent/path))
    w,h=src.size
    buf=np.empty(w*h*4,np.float32)
    src.pixels.foreach_get(buf)
    bpy.data.images.remove(src)
    v=buf.reshape(h,w,4)[::-1,:,:3]
    return np.where(v<.04045,v/12.92,((v+.055)/1.055)**2.4)

def baked(name,data):
    # Freeze generated UV maps as actual sRGB PNGs inside the blend file.
    h,w,_=data.shape
    image=bpy.data.images.new(name,width=w,height=h,alpha=True,float_buffer=True)
    image.pixels.foreach_set(np.concatenate((data[::-1],np.ones((h,w,1))),axis=2).astype('f').ravel())
    path=DEST/(name+'.png')
    image.filepath_raw=str(path)
    image.file_format='PNG'
    image.save_render(str(path),scene=S)
    bpy.data.images.remove(image)
    image=bpy.data.images.load(str(path))
    image.pack()
    image.filepath='//'+path.name
    images[name]=image

def fade(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
def tap(source,x,y):
    i,j=x.astype(int),y.astype(int)
    u,v=(x-i)[...,None],(y-j)[...,None]
    return lerp(lerp(source[j,i],source[j,i+1],u),lerp(source[j+1,i],source[j+1,i+1],u),v)
def paint_face():
    # Map the uncovered expression row to the actual curved head. Brows, cheek
    # colour, eyes and lips keep the same drawing-space alignment as front.png.
    src=load_art('studies/face.png')
    yy,xx=np.mgrid[0:512,0:512]*.5
    x,y=xx-128,yy+16
    def artwork(ax,ay):
        return tap(src,np.clip(ax,100,488),np.clip(ay,615,985))
    u=295+x*1.774+(y-178)*.042
    v=775+(y-177)*1.83+x*.021
    a=abs(x)
    base=rgb('cheek')*(1-.089*np.exp(-((y-155)/20)**2))[...,None]
    raw=artwork(u,v)
    # Avoid pulling the hairline, inner ear and dark jaw ink over the cheeks.
    mask=np.maximum.reduce([fade(y,138,148)*fade(y,194,182)*fade(a,61,50),
        fade(y,164,177)*fade(y,223,188)*fade(a,54,34),
        fade(y,212,218)*fade(y,239,227)*fade(a,35,18)])
    mask*=fade(a+np.maximum(0,169-y)*.39+np.maximum(0,y-186)*.46,62,56)
    paint=lerp(base,raw,mask[...,None])
    area=fade(y,155,163)*fade(y,196,189)*fade(a,62,54)*fade(a,7,14)
    plain=lerp(paint,base,area[...,None])
    # One tile for resting skin and one for the deforming lids and lashes.
    baked('Expression',np.hstack((plain,paint)))
def uv_face(x,y,eye=0):
    return ((x+128)/512+eye*.5,1-(y-16)/256)
profile=spline([
    [58,2,4,-7],[62,24,28,-35],[71,44,52,-56],[91,59,71,-72],[113,66,83,-83],
    [140,69,89,-88],[160,68,89,-85],[175,66,87,-80],[187,64,86,-71],[196,61,87,-58],
    [205,57,86,-43],[214,52,84,-28],[221,46,83,-13],[228,37,81,6],[234,29,78,24],
    [240,20,78,43],[245,12,77,56],[249,6,75,65],[251,1.5,72,69]],3)
def face_point(angle,y):
    w,f,b=sample(profile,y)
    x=w*sin(angle)
    a=abs(x)
    c=cos(angle)
    # Flatten the anterior arc across the eyes, then model the bridge,
    # nasal tip and the subtle break between the lip and the chin.
    d=b+(f-b)*(.5+.5*c)
    d+=(4.9*bell((a-40)/21)*bell((y-173)/40)
        +3.1*bell((a-32)/19)*bell((y-198)/16)
        -2.25*bell((a-30)/18)*bell((y-175)/11)
        +6.2*bell(x/9)*bell((y-186)/16)+9.3*bell(x/5.2)*bell((y-197.3)/4.9)
        +1.77*bell(x/12)*bell((y-216)/3.8)+1.27*bell(x/11)*bell((y-222)/3.9)
        -1.6*bell(x/16)*bell((y-230)/5))*smooth(c,.04,.49)
    return (488+x,y,d)
def front_face(x,y,gap=0):
    w=sample(profile,y)[0]
    ang=np.arcsin(np.clip(x/w,-.999,.999))
    p=np.array(face_point(ang,y))
    p[2]+=gap
    return p

def head():
    paint_face()
    p=[];uv=[];tint=[]
    n=96
    rows=np.unique(np.round([*profile[:,0],*range(156,228,2)],4))
    for y in rows:
        for i in range(n):
            t=tau*i/n
            x,y,d=face_point(t,y)
            p.append((x,y,d))
            # Reserve the unprinted corners for the occiput.
            uv.append(uv_face(x-488,y) if cos(t)>0 else uv_face(73*(1 if x>488 else -1),y+smooth(cos(t),0,-.95)*(253-y)))
            amt=.22*smooth(cos(t),.6,-.6)+.23*smooth(y,229,249)*smooth(d,71,36)
            tint.append(1-amt*np.array([.4,1.03,1.1]))
    piece('Face',p,grid(len(rows),n),tint,uv=uv,mat='Expression')
    for s in (-1,1):
        p=[];uv=[];closed=[];c=[]
        rows=np.linspace(155,196,16)
        for y in rows:
            for x in np.linspace(7,60.5,21):
                a=x*s
                r=sin(pi*(x-7)/53.5)*sin(pi*(y-155)/41)
                p.append(front_face(a,y,.18+.98*r-.48*(1-smooth(r,0,.085))))
                uv.append(uv_face(a,y,1))
                cy=183.2-.07*(x-32)-.008*(x-34)**2+.023*(y-176)
                closed.append(front_face(a,cy,.31))
                c.append((1.,1.,1.))
        piece('Eyelids',p,grid(len(rows),21,False,s<0),c,uv=uv,mat='Expression',keys={'Blink':closed})
        # The upper lash sweeps down over the folded eye print when blinking.
        p=[];closed=[]
        for v in (-1,1):
            for u in np.linspace(0,1,29):
                x=10+45*u
                y=183.2-.07*(x-32)-.008*(x-34)**2
                h=v*(.16+1.31*sin(pi*u)**.57*(.72+u*.57))
                p.append(front_face(x*s,y+h,-1.5))
                closed.append(front_face(x*s,y+h,1.03))
        piece('Eyelids',p,grid(2,29,False,s<0),'ink',uv=[uv_face(102,225)]*len(p),
              mat='Expression',keys={'Blink':closed})
        # Sculpted helix, concha and soft tragus.
        # Rotate each inner ear toward the temple so its relief reads in profile.
        def earpt(x,y,z):
            return (488+s*(x+.34*(z-10)),y,z-.45*(x-64))
        mat=Matrix.Rotation(-.47*s,3,'Y')
        bead('Ear',earpt(63,191,8),(11,18,9),'skin',n=20,k=12,rot=np.array(mat))
        bead('Ear',earpt(67,191,14),(6.2,12,5.2),'blush',rot=np.array(mat))
        ear=[(57,185,14,2),(68,174,10,3),(75,181,8,2.9),(73,194,9,3.6),
             (67,204,11,4.1),(62,206,14,3),(61,199,16,2)]
        sweep('Ear',[(*earpt(x,y,z),r) for x,y,z,r in ear],'skin',k=4)
        sweep('Ear',[(*earpt(x,y,z),r) for x,y,z,r in [(64,188,15,2),(69,185,18,1.6),(68,192,19,1.5),(62,200,19,.3)]],'skin')
head()

def torso_weight(x,y,d):
    if y<300:return joint('Neck','Chest',smooth(y,245,292)) if y>=231 else joint('Head','Neck',smooth(y,204,231))
    if y<511:return joint('Chest','Spine',smooth(y,380,483))
    return joint('Spine','Hips',smooth(y,520,609))

def arm_weight(s,y):
    shoulder,elbow,wrist=(328,485,696) if s=='R' else (328,492,586)
    if y<400:return joint('Clavicle.'+s,'Upper.'+s,smooth(y,301,366))
    if y<538:return joint('Upper.'+s,'Forearm.'+s,smooth(y,elbow-26,elbow+24))
    return joint('Forearm.'+s,'Hand.'+s,smooth(y,wrist-16,wrist+14))

def shoulders():
    # Both arm holes are cut into one rib cage. The first three rolled rings
    # follow the clavicle, the deltoid and the axillary fold respectively.
    profile=[
        (200,27,33,13),(217,26,33,10),(236,25,33,9),(254,26,34,8),(268,28,36,6),
        (276,37,39,5),(283,58,47,4),(289,80,54,3),(295,99,61,2),
        (303,107,64,2),(318,111,66,3),(335,109,68,4),(353,100,70,9),
        (371,95,71,12),(390,94,71,12),(405,94,69,11),(437,84,65,7),(458,68,55,6)]
    n=56
    p=[];w=[];f=[]
    for j,(y,rx,rz,d) in enumerate(profile):
        for i in range(n):
            t=tau*i/n
            x=490+rx*sin(t)
            amt=abs(x-490)
            z=d+rz*cos(t)+smooth(cos(t),0,.78)*(
              2.2*bell((y-305+.11*amt)/4)*bell((amt-44)/30)+19*bell((y-390)/42))
            z+=11*smooth(-z,8,45)*smooth(y,264,304)
            z-=5*smooth(z,11,47)*smooth(y,282,320)
            p.append((x,y,z))
            blend=smooth(amt,46,96)*smooth(y,275,300)*smooth(y,398,357)
            w.append(joint('Chest','Clavicle.'+('L' if x>490 else 'R'),blend*.94) if blend else torso_weight(x,y,z))
            if j>=len(profile)-1:continue
            if 8<=j<14 and any(-5<=i-center<5 for center in (14,42)):continue
            a=j*n+i;b=j*n+(i+1)%n
            f.append([a,a+n,b+n,b])
    for s,key in [(1,'L'),(-1,'R')]:
        c=14 if s>0 else 42
        portal=[j*n+c+s*i for i,j in (
            [(i,14) for i in range(0,-5,-1)]+[(-5,j) for j in range(14,8,-1)]+
            [(i,8) for i in range(-5,5)]+[(5,j) for j in range(8,14)]+
            [(i,14) for i in range(5,0,-1)])]
        m=len(portal)
        guides=(
            [(591,324,0,21,-36,38),(598,326,1,25,-34,39),(607,331,1,28,-28,39),
             (617,348,3,32,-18,37),(632,385,6,33,-14,37),(648,438,12,29,-12,31),
             (665,479,19,26,-11,28),(674,494,24,24,-12,25),(684,504,35,24,-18,26),
             (707,525,54,21,-18,27),(727,542,73,18,-18,25),(767,574,114,13,-17,20),
             (791,588,136,11,-15,16),(805,595,146,10,-16,15)] if s==1 else
            [(389,324,0,21,-36,38),(382,326,0,25,-34,40),(373,331,1,28,-28,39),
             (363,348,3,32,-18,37),(348,385,6,33,-14,37),(333,439,11,29,-12,30),
             (321,471,14,26,-11,27),(317,486,16,24,-10,26),(309,499,20,24,-11,26),
             (294,527,26,26,-12,28),(277,558,35,25,-11,26),(247,625,51,18,-8,21),
             (224,681,68,16,-7,16),(213,702,73,16,-6,15)])
        for j,(x,y,d,a,b,h) in enumerate(guides):
            ring=[]
            for i in range(m):
                t=tau*i/m-pi/2
                u,v=sin(t),cos(t)
                clear=bell((y-382)/41)
                pt=(x+s*(a*u+clear*(8-4*u)),y+b*u,d+h*v)
                ring.append(len(p))
                p.append(pt)
                weight=arm_weight(key,y)
                if j<=2:weight=joint('Clavicle.'+key,'Upper.'+key,(.14,.36,.67)[j])
                w.append(weight)
            for i in range(m):
                a=(i+1)%m
                face=[portal[i],ring[i],ring[a],portal[a]]
                f.append(face if s>0 else face[::-1])
            portal=ring
    ids,inverse=np.unique(f,return_inverse=True)
    x,y,d=np.array(p)[ids].T
    value=.37*fade(y,292,251)*fade(d,-7,25)+.125*fade(abs(x-490),105,75)*fade(y,217,315)
    value+=.15*np.exp(-((y-303+.132*abs(x-490))/5.2)**2-((abs(x-490)-45)/35)**2)*fade(d,16,45)
    value+=.16*fade(d,20,-32)
    shade=rgb('skin')*(1-value[:,None]*[.46,1.21,1.42])
    piece('Shoulder',np.array(p)[ids],inverse.reshape(-1,4),shade,[w[i] for i in ids],sub=1)
CAT='skin'
shoulders()

# Cross sections use independent breast and rib profiles. The front panel
# crosses the sternum before curving towards the waist, as on the front study.
body=spline([
    (264,31,46,-35),(274,39,53,-39),(283,52,62,-43),(296,61,70,-50),
    (313,71,77,-55),(333,83,89,-58),(351,94,101,-60),(368,103,115,-61),
    (384,109,124,-61),(400,111,126,-62),(416,107,122,-62),(430,97,109,-60),
    (444,83,89,-58),(456,75,76,-55),(473,71,69,-52),(505,71,68,-57),(526,80,70,-64)],3)
def top(t,y,extra=0):
    w,f,b=sample(body,y)
    c=cos(t)
    x=w*sin(t);a=abs(x)
    z=(f+b)*.5+(f-b)*.5*c
    # Open armholes. The ivory edge sits outside the shoulder, tapering to
    # the underarm seam. Leave a real V-shaped opening down to the crossover.
    b-=7*smooth(y,258,296)*smooth(y,422,363)
    edge=sample([(264,11),(283,35),(296,53),(315,56),(338,52),(353,49),(370,41),(393,0)],y)[0]
    s=smooth(y,394,365)
    if c>=-1e-5:z=lerp(z,edge+(f-edge)*(1-(x/w)**2),s)
    else:z=lerp(z,-edge+(b+edge)*(1-(x/w)**2),s)
    z+=smooth(c,0,.51)*bell((y-396)/47)*(14.1*bell((a-54)/38)-3.9*bell(a/18))
    z+=smooth(c,0,.51)*bell((y-365)/55)*3.8*bell((a-62)/32)
    z+=smooth(c,0,.55)*1.95*bell((y-439+.22*x)/8)
    return np.array((490+x+extra*sin(t),y,z+extra*c))

def wrap(x,y,off=0):
    w=sample(body,y)[0]
    return top(np.arcsin(np.clip((x-490)/w,-.9999,.9999)),y,off)

def bellset(name,pt,r,bone=None):
    x,y,d=pt
    bead(name,(x,y,d),(r,r,r*.93),'gold',bone,n=18,k=11)
    a=np.linspace(-pi,pi,25)
    cord(name,[(x+sin(t)*r,y-1.1,d+r*.94*cos(t)) for t in a],.067*r,'gilt',bone,5,1)
    bead(name,(x,y+r*.29,d+.887*r),(.172*r,.163*r,.084*r),'plum',bone,9,6)
    cord(name,[(x,y+r*.33,d+.894*r),(x,y+r*.79,d+.577*r),(x,y+r,d+.04*r)],.045*r,'plum',bone)
    bead(name,(x-r*.38,y-r*.49,d+.732*r),(.179*r,.12*r,.086*r),'shine',bone,9,5)

def knot(name,center,size,color,bone=None):
    x,y,z=center
    for s in (-1,1):
        row=[(0,-.08,0),(.55,-.42,0),(.94,-.32,-.1),(1,.02,-.2),(.73,.21,-.24),(.38,.16,-.12),(0,0,0)]
        cord(name,[(x+s*a*size,y+b*size,z+d*size) for a,b,d in row],size*.113,color,bone,k=3,n=8)
    bead(name,(x,y,z+size*.08),(size*.18,size*.24,size*.2),color,bone)

def neckline(y):
    return max(0,29*(315-y)/51)

# Textile UVs remain local to each tailored panel. One plate of motifs is
# shared by the skirt, sleeve, trails, straps, bow and quiver. Placing the
# artwork on the surface preserves every fold and the depth of the seams.
def fabric(tile,u,v):
    return ((tile%4+.008+.984*sat(u))*.25,1-(tile//4+.008+.984*sat(v))*.25)
def embroidery():
    src=load_art('studies/costume.png')
    kit=load_art('studies/kit.png')
    n=448
    sheet=np.ones((4*n,4*n,3),np.float32)
    v,u=(np.mgrid[0:n,0:n]/n-.008)/.984
    def panel(i,base):
        block=sheet[n*(i//4):n*(i//4+1),n*(i%4):n*(i%4+1)]
        block[:]=rgb(base)
        return block
    def swallow(cloth,x,y,width,height,flip=False):
        a=(u-x)/width
        if flip:a=1-a
        b=(v-y)/height
        ink=tap(src,np.clip(828+a*281,823,1112),np.clip(766+b*206,760,978))
        mask=fade(ink[:,:,0]-ink[:,:,2],.06,.28)*((a>0)&(a<1)&(b>0)&(b<1)&((a<.82)|(b<.63)))
        cloth[:]=lerp(cloth,ink,mask[...,None])
    def branch(cloth,start,stop,white=False,aspect=1,width=1):
        x,y=start;dx,dy=np.subtract(stop,start)
        dx*=aspect
        a=((u-x)*aspect*dx+(v-y)*dy)/(dx**2+dy**2)
        b=((v-y)*dx-(u-x)*aspect*dy)/(dx**2+dy**2)/width
        s=1087+a*401+b*264
        t=997-a*264+b*401
        ink=tap(src,np.clip(s,1080,1502),np.clip(t,724,1015))
        alpha=fade(ink[:,:,0]-ink[:,:,2],.025,.17)
        cut=(s>1081)&(s<1498)&(t>728)&(t<1007)&((s>1125)|(t>948))
        for cx,cy,r in [(1267,917,30),(1320,815,28)]:
            alpha=np.maximum(alpha,fade(((s-cx)**2+(t-cy)**2)**.5,r+2,r-4))
        if white:
            red=fade(ink[:,:,0]-ink[:,:,1],.16,.59)
            ink=lerp(ink,rgb('ivory'),red[...,None])
        cloth[:]=lerp(cloth,ink,(alpha*cut)[...,None])
    front=panel(0,'ivory')
    branch(front,(.243,.79),(.359,.19),aspect=1.18,width=1.22)
    pleats=panel(1,'rouge')
    branch(pleats,(.06,.827),(.419,.53),True,1.48)
    swallow(pleats,.386,.553,.198,.233)
    for y,w,col in [(.906,.011,'gilt'),(.948,.017,'gold')]:
        pleats[abs(v-y)<w/2]=rgb(col)
    # The outer panels are always mapped from the character's right to left.
    sleeve=panel(2,'ivory')
    branch(sleeve,(.13,.944),(.81,.53),False,.26,1.08)
    trail=panel(3,'rouge')
    branch(trail,(.13,.91),(.87,.658),True,.316)
    trail=panel(4,'rouge')
    swallow(trail,.18,.51,.56,.103,True)
    branch(trail,(.12,.696),(.79,.846),True,.32,.92)
    quiver=panel(5,'plum')
    quiver[:]=tap(kit,419-20*v+(u-.5)*(110-38*v),511+350*v)
    guard=panel(6,'cherry')
    swallow(guard,.24,.185,.44,.55,True)
    for i in range(2):
        bow=panel(7+i,'cherry')
        y0,y1=(102,409) if i==0 else (559,905)
        # The binding and both tassels are separate meshes. Continue the
        # exposed lacquer under them to keep the drawing's paper off the limb.
        level=lerp(y0,y1,v)
        if i:level=np.maximum(level,642)
        bounds=[]
        for y in range(y0,y1+1):
            row=kit[y,164:275]
            start,end=np.flatnonzero(row[:,2]<.79)[[0,-1]]+164
            bounds.append([start+1.4,end-1.4])
        q=np.array(bounds)
        a,b=[np.interp(level-y0,np.arange(len(q)),edge) for edge in q.T]
        bow[:]=tap(kit,lerp(a,b,np.clip(u,.01,.99)),level)

    cuff=panel(9,'ivory')
    cuff[:]=tap(src,1241+u*116,457+v*48)
    sash=panel(10,'sash')
    swallow(sash,.35,.49,.47,.339,True)
    wrap=panel(12,'tea')
    wrap[:]=tap(kit,192+u*24,461+v*92)
    panel(14,'ivory')
    baked('Damask',sheet)
embroidery()

def bodice():
    for back in (False,True):
        p=[];c=[];uv=[];cols=64
        for y,*_ in body:
            w=sample(body,y)[0]
            alpha=0 if back else np.arcsin(neckline(y)/w)
            for i in range(cols+2):
                s=-1 if i<=cols//2 else 1
                t=s*lerp(alpha,pi*.5,(i-32-(s>0))*s/32)
                t=t if not back else pi-t
                if back and abs(i-32.5)>31.9:t+=s*.0001
                x,a,d=top(t,y)
                p.append((x,a,d))
                crease=.33*bell((y-439)/14)+.12*bell((y-275)/30)
                crease+=.115*smooth(abs(x-490),44,96)+.107*back
                if not back:
                    crease+=.091*bell((x-490)/13)*bell((y-405)/41)
                    crease+=.29*bell((y-447+.39*(x-484))/4.4)*bell((x-522)/34)
                    crease+=.18*bell((y-437+.58*(x-487))/5.6)*bell((x-510)/34)
                    crease+=.12*bell((y-446-.52*(x-477))/4)*bell((x-444)/24)
                c.append(1-crease*np.array([.58,1,1.12]))
                uv.append(fabric(14 if back else 0,(x-370)/240,(y-258)/210))
        f=grid(len(body),cols+2,False,back)
        f=f[(np.min(f,axis=1)%(cols+2)!=32)]
        piece('Crossed wrap',p,f,c,torso_weight,uv,'Damask')
    # Narrow engraved trim along each binding.
    for side in (-1,1):
        for rear in (False,True):
            curve=[]
            for y in np.linspace(266,394,21):
                t=side*pi/2+side*(.0001 if rear else -.0001)
                curve.append(top(t,y,1))
            cord('Armhole piping',curve,1.7,'gold',torso_weight,n=7,k=2)
        path=[]
        for y in np.linspace(264,315,12):
            path.append(wrap(490+side*(neckline(y)+3),y,2.8))
        if side>0:
            path.extend(wrap(x,y,2.7) for x,y in [(486,329),(474,350),(460,372),(448,400),(440,429),(438,445)])
        for offset,r,tone in [(0,5.8,'cherry'),(-5.25,1.62,'gold'),(5.25,1.62,'gold')]:
            line=[]
            for x,y,z in spline(path,3):
                q=wrap(x+offset,y,3.7)
                q[2]+=3.8 if offset else 0
                line.append(q)
            cord('Lapel',line,r,tone,torso_weight,n=8,k=3)
    for line in [[(540,299),(537,328),(525,355),(505,398),(480,441)],
                 [(553,301),(554,338),(539,375),(523,406),(505,437)],
                 [(437,298),(451,320),(478,343)]]:
        cord('Silk fold',[wrap(x,y,1.2) for x,y in spline(line,7)],.75,'fold',torso_weight,k=1)
    # A laced opening on the back following the approved turnaround.
    for side in (-1,1):
        for t,tone in [(side*.273,'cherry'),(side*.308,'gilt')]:
            cord('Lapel',[top(pi-t,y,1.3) for y in np.linspace(284,446,17)],1.48,tone,torso_weight,6,1)
        pts=[]
        for i in range(7):
            t=side*(1 if i%2 else -1)
            y=300+22*i
            p=top(pi-.214*t,y,3.1)
            pts.append(p)
            bead('Eyelets',p,(3.9,4.2,2.4),'gold',torso_weight)
        line=[]
        for p,q in zip(pts,pts[1:]):
            for x,y,z in np.linspace(p,q,6,endpoint=False):
                line.append(top(pi-(x-490)/sample(body,y)[0],y,4.55))
        cord('Back lacing',line+[pts[-1]],2.15,'lacquer',torso_weight,7,1)
    knot('Bell cords',wrap(509,342,9),23,'ruby',torso_weight)
    for s in (-1,1):
        x,y=509+s*12,365
        q=wrap(x,y,16)
        cord('Bell cords',[wrap(509,342,11),q],2.27,'ruby',torso_weight,7,3)
        bellset('Bells',q,12,torso_weight)
    def obi(t,v,e=0):
        # Shaped top edge stands proud of the diagonal hem of the blouse.
        c=cos(t)
        top_y=453-smooth(c,0,1)*15*bell(sin(t)*1.75)
        y=lerp(top_y,536,v)
        rx=sample([(435,86),(448,83),(470,76),(491,73),(531,72),(540,69)],y)[0]+e
        x=490+sin(t)*rx
        z=6+c*(rx*.88-1)
        if c>0:
            z+=c*(9+19*bell((y-436)/17))*smooth(y,502,458)
        return np.array([x,y,z+c*e])
    a=np.arange(64)*tau/64
    p=[];c=[]
    for v in np.linspace(0,1,16):
        for t in a:
            p.append(obi(t,v))
            c.append(rgb('silk')*(1.12-.42*bell((v-.68)/.23)+.33*bell((sin(t)+.63)/.063)))
    piece('Belt',p,grid(16,64),c,torso_weight)
    for offset,r,tone in [(0,3.4,'gold'),(.054,1,'bronze')]:
        cord('Cinch',[obi(t,offset,1.6) for t in [*a,tau]],r,tone,torso_weight,8,1)
    for s in (-1,1):
        cord('Cinch',[obi(s*.99,v,2.1) for v in np.linspace(.04,.74,14)],1.65,'oxblood',torso_weight)
    cord('Cinch',[obi(t,.355+sin(t)*.13,2.4) for t in np.linspace(-1.9,1.9,30)],2.1,'gilt',torso_weight)
    for level,r in [(.17,.107),(.391,.083)]:
        path=[]
        for i in range(4):
            for k in np.linspace(i*pi/2,(i+1)*pi/2,5,endpoint=False):
                turn=np.array([sin(k),cos(k)])/(abs(sin(k))+abs(cos(k)))
                path.append(obi(.27+turn[0]*r,level+turn[1]*r*.77,2.85))
        cord('Clasp',path+path[:1],1.52,'gold',torso_weight,n=6,k=1)
        bead('Clasp',obi(.27,level,3),(2.9,3.9,3),'gold',torso_weight,n=8,k=5)

CAT='silk'
bodice()


CAT='hair'
BONE='Head'
def pony(x,y,d):
    j=np.interp(y,[103,205,352,488,548],[0,1,2,3,4])
    i=min(3,int(j))
    return joint('Head' if i==0 else 'Pony.'+str(i),'Pony.'+str(i+1),j-i)

def strand(name,guide,color='chestnut',bone='Head',k=4,n=12,stroke=True,normal=(0,0,1),glint=True):
    # Flattened locks with a painted core shadow and a tapered light band.
    # A fine separate stroke follows the outer edge of the principal locks.
    def tint(x,y,d,a,t):
        l=cos(a)
        f=smooth(abs(l),.02,.87) if name=='Pony' else smooth(l,-.44,.83)
        u=sin(a)
        v=.45+.59*f+.17*bell((u+.4)/.26)+.094*u
        if name=='Gather':v=.65+.19*l+.042*u
        v*=.79+.21*bell((t-.62)/.36)+.22*smooth(t,.72,1)
        warm=rgb(color)*v
        if name=='Pony':
            # Copper tips and a broader light ribbon on the outward-facing curl.
            warm+=rgb('copper')*(.28*smooth(y,258,619)+.10*bell((y-212)/46))*(.31+.73*f)
            warm+=rgb('copper')*.22*bell((u+.51)/.24)*f*bell((t-.57)/.35)
        if glint and name!='Gather':
            lit=bell((y-106+9*u+3.5*sin(11*u))/10) if name!='Pony' else .82*bell((t-.39+u*.18)/.088)+.71*bell((t-.74-u*.17)/.072)
            warm+=rgb('copper')*(.69*lit*(abs(l) if name=='Pony' else max(0,l))**2)
        return warm
    sweep(name,guide,color,bone,n,k,axis=normal,tint=tint)
    if stroke:
        g=spline(guide,k)
        tangent=np.gradient(g[:,:3],axis=0)
        for sign in (-1,1):
            edge=[]
            for j,(row,d) in enumerate(zip(g,tangent)):
                u=norm(np.cross(norm(d),normal(row[:3]) if callable(normal) else normal))
                a=sign*.964
                depth=row[4] if len(row)>4 else row[3]
                q=row[:3]+row[3]*a*u+depth*.32*np.cross(u,norm(d))
                edge.append((*q,.14+min(.69,row[3]*.064)*sin(pi*j/(len(g)-1))**.33))
            sweep('Hairlines',edge,'shade' if sign==1 else 'ember',bone,5,1,axis=None)
        if name in ('Fringe','Pony','Temple'):
            for angle,amount,lo,hi in [(-.52,.071,.17,.92),(.31,.031,.09,.82),(.58,.02,.29,.74)]:
                q=[];ink=[]
                for j,(row,d) in enumerate(zip(g,tangent)):
                    t=j/(len(g)-1)
                    if t<lo or t>hi:continue
                    a=angle+.19*sin(5*t+row[0]*.027)
                    u=norm(np.cross(norm(d),normal))
                    w=np.cross(u,norm(d))
                    height=row[4] if len(row)>4 else row[3]
                    b=amount*sin(pi*(t-lo)/(hi-lo))**.47
                    for k in (-1,1):
                        s=a+k*b
                        pt=row[:3]+u*(row[3]+.35)*s+w*sqrt(1-s*s)*(height+.45)
                        q.append(pt)
                        ink.append(lerp(rgb(color),rgb('copper'),.38+.21*cos(t*8)) if angle<0 else rgb('ember')*1.06)
                if len(q)>3:piece('Striations',q,grid(len(q)//2,2,False),ink,bone)
            if name=='Fringe':
                # Faceted reflected window along the arc of the crown.
                q=[];ink=[]
                for a in np.linspace(-.79,.63,13):
                    target=105-5*a-2.3*cos(a*8)+1.4*sin(a*23+g[0,0])
                    for dy in (-1,1):
                        y=target+dy*(1.15+2.3*bell(a/.43)+1.2*sin(21*a))
                        if y>g[-1,1] or y<g[0,1]:continue
                        j=next((i for i in range(1,len(g)) if g[i,1]>=y),len(g)-1)
                        r=sat((y-g[j-1,1])/(g[j,1]-g[j-1,1]))
                        row=lerp(g[j-1],g[j],r)
                        d=norm(lerp(tangent[j-1],tangent[j],r))
                        u=norm(np.cross(d,normal))
                        q.append(row[:3]+u*(row[3]+.51)*a+np.cross(u,d)*sqrt(1-a*a)*(row[4]+.55))
                        ink.append(rgb('copper')*(.82+.38*bell((a+.35)/.54)))
                if len(q)==26:piece('Light band',q,grid(13,2,False,True),ink,bone)

def hairline():
    p=[];color=[];n=72
    for h in np.linspace(.007,1,21):
        for i in range(n):
            t=tau*i/n
            c=cos(t)
            a=h*(1.32+.69*smooth(c,.918,.47)+.62*smooth(c,.05,-.7))
            a+=h*.054*sin(3*t+.7)*smooth(c,-.68,.55)
            a+=h**3*smooth(c,-.12,-.55)*(.074*sin(6*t)+.10*cos(13*t))
            r=1+.012*sin(15*t+.93*a)+.009*cos(7*t-a)
            x=488+84*sin(a)*sin(t)*r
            y=132-86*cos(a)
            d=-2+(112 if c<0 else 101)*sin(a)*c*r
            p.append((x,y,d))
            shade=.49+.27*bell((y-94)/51)+.061*sin(15*t+.97*a)
            color.append(rgb('chestnut')*shade)
    piece('Crown',p,grid(21,n),color,sub=1)
    # The sculpted fringe converges into the single off-centre lock of the cover drawing.
    guides=[
    [(478,64,42,5,4),(463,58,72,15,9),(433,68,82,19,11),(408,97,71,17,13),
     (401,138,56,20,13),(388,176,48,14,10),(370,199,47,5,4),(358,198,55,.2,.2)],
    [(478,63,58,6,4),(454,67,86,17,9),(435,93,99,18,12),(424,132,91,13,9),
     (407,162,77,11,7),(388,181,68,6,5),(370,187,63,.17,.2)],
    [(483,62,60,3,4),(466,76,94,11,9),(450,101,105,14,8),(434,138,99,10,8),
     (420,158,87,5,4),(412,169,78,.2,.2)],
    [(480,62,72,3,4),(463,86,99,13,9),(463,121,105,13,9),(470,148,103,7,6),
     (483,166,97,3,2),(489,171,94,.17,.23)],
    [(477,61,63,2,3),(481,78,96,17,11),(481,111,111,19,12),(480,137,114,14,10),
     (484,157,109,9,5),(490,174,101,4,3),(499,182,96,.15,.15)],
    [(481,64,70,1.3,2),(499,72,98,14,10),(507,101,109,14,9),(505,135,105,9,6),
     (500,155,101,4.1,3),(502,165,97,.14,.15)],
    [(479,59,58,3,4),(507,54,71,12,10),(530,64,84,18,11),(550,91,78,20,11),
     (570,133,54,14,11),(584,162,23,10,7),(595,181,-5,4,4),(594,190,-19,.2,.2)],
    [(481,64,76,3,2),(503,70,97,14,10),(526,98,103,17,10),(538,130,96,14,10),
     (555,163,81,12,8),(568,186,66,10,6),(577,211,45,6,4),(573,226,27,.18,.15)]
    ]
    for j,g in enumerate(guides):
        strand('Fringe',g,'fringe' if j in (1,4,7) else 'chestnut')
    for side in (-1,1):
        def reflect(g):return [(488+side*a,b,c,w,d) for a,b,c,w,d in g]
        strand('Temple',reflect([(49,86,66,8,9),(69,115,56,14,13),(76,156,36,14,11),(78,188,21,12,10),
            (85,214,12,6,5),(77,231,9,.18,.2)]),'chestnut')
        strand('Temple',reflect([(63,133,53,12,8),(68,161,52,10,8),(66,186,47,5,4),
            (56,202,59,2,2),(48,209,67,.13,.18)]),'fringe',k=3,n=9)
        strand('Temple',reflect([(65,152,36,8,7),(78,182,35,7,9),(79,211,33,5,6),
            (84,252,50,4.5,3.4),(78,275,74,2.7,2.7),(64,282,85,.11,.14)]),'fringe',k=4,n=9)
        strand('Loop',reflect([(31,62,18,1,1),(67,88,26,2,2),(87,123,16,2.7,2.2),
            (105,161,22,1.65,1.76),(107,190,31,1,1),(92,200,28,.12,.18)]),'chestnut',n=7,stroke=False)
        # Fine tapered ends break the edge of the cheek locks against the neck.
        strand('Loop',reflect([(57,143,61,1,1),(65,183,47,1.4,1.3),(71,212,41,1.3,1.2),
            (72,245,49,1.5,1.3),(75,273,68,.99,.85),(93,282,72,.11,.11)]),'chestnut',k=5,n=6,stroke=False)
        strand('Loop',reflect([(75,148,44,1,1),(87,179,39,1.3,1.2),(95,203,17,1,1),
            (88,230,21,.83,.75),(73,239,28,.19,.12)]),'ember',k=4,n=6,stroke=False)
    strand('Loop',[(481,66,54,.27),(475,42,55,2.7),(483,20,42,2.6),(506,10,21,2),
            (531,16,3,2.6),(545,36,0,2.1),(545,48,6,1),(540,56,11,.13)],'fringe',n=8)
hairline()


def gather():
    # Locks follow the scalp all the way into the knot. Taper both ends,
    # lowering the root under the fringe rather than leaving an open tube.
    def axis(p):return norm((np.asarray(p)-[488,132,-4])/[86,90,112])
    for j in range(11):
        points=[]
        for i in range(21):
            u=i/20
            t=lerp(.82+.026*j,4.36,u)
            a=lerp(.20+.218*j,1.30,u**2.7)
            a-=.158*sin(tau*u)
            a+=.052*sin(tau*u+.81*j)
            e=smooth(u,0,.26)*smooth(u,1,.75)
            w=(3+4.9*sin(.75*j)**2)*e
            x=488+84*sin(t)*sin(a)
            y=132-86*cos(a)
            z=-2+(112 if cos(t)<0 else 101)*cos(t)*sin(a)
            shift=1+.012*sin(15*t+.93*a)+.009*cos(7*t-a)+.022*e-.017*(1-e)
            x,y,z=np.array([488,132,-2])+np.array([x-488,y-132,z+2])*shift
            points.append((x,y,z,w+.1,.17+1.75*e))
        strand('Gather',points,'chestnut',k=2,n=8,stroke=False,normal=axis)
        line=[]
        for i,p in enumerate(points):
            a=norm(np.cross(np.subtract(points[min(i+1,20)][:3],points[max(i-1,0)][:3]),axis(p[:3])))
            line.append((*(p[:3]+a*p[3]*.9+axis(p[:3])*(p[4]*.65)),.1+.074*p[3]))
        sweep('Combed',line,'shade',k=2,n=5,axis=None)
    for s in (-1,1):
        for i in range(4):
            pts=[(488+s*(40+i*6),174,-69,10,7),(488+s*(31+i*7),198,-51,7,5),
                 (488+s*(21+i*6),211,-34,6,4),(488+s*(27+i*4),228+i*5,-28,2,2),
                 (488+s*(19+i*5),246+i*5,-17,.1,.1)]
            strand('Nape',pts,'chestnut',k=3,n=8,stroke=False,glint=False)

    # Temple strands curl around the ear, leaving the jade visible.
    for s in (-1,1):
        strand('Temple',[(488+s*x,y,d,w,v) for x,y,d,w,v in [
            (43,80,61,6,6),(65,115,68,13,13),(75,137,54,16,11),
            (80,164,41,10,9),(83,184,38,6,6),(75,207,39,.23,.33)]],
            'chestnut',k=3,n=9,stroke=False)
        for j in range(2):
            strand('Temple',[(488+s*x,y,d,w,v) for x,y,d,w,v in [
                (51,79,53,4.4,3),(72,116,54,17,14),(80+j*4,153,40-j*17,15,14),
                (87+j*5,191,32-j*23,8,9),(76+j*6,213,29-j*24,4,5),
                (64+j*6,221,27-j*22,.1,.1)]],'chestnut',k=4,n=10,stroke=not j)
        sweep('Loop',[(488+s*x,y,d,r) for x,y,d,r in [
          (66,102,60,2),(88,117,44,1.7),(106,146,25,1.25),(119,179,25,1.17),(112,190,27,.51),(102,191,24,.11)]],
          'ember',n=6,k=4)
    for j in range(4):
        h=j*1.22
        path=[(483,70,84,.24),(481-4*h,96,121,1.73),(473-3*h,134,119,1.48),
              (469-4*h,158,107,.7),(489-8*h,179-4*h,98,.14)]
        if j==2:path=[(506,77,101,1),(520,98,114,2.2),(531,128,106,1.3),(550,166,96,.2)]
        if j==3:path=[(460,74,99,1),(444,108,113,2.2),(425,152,98,1.4),(392,182,78,.2)]
        sweep('Loop',path,'chestnut' if j<3 else 'copper',k=4,n=6)
gather()

def tail():
    # The big lock loops back over its neighbours in three dimensions.
    rows=[
    [(405,108,-41,18,24),(357,117,-89,50,39),(313,174,-127,52,37),
     (264,226,-155,35,28),(205,276,-166,43,29),(202,335,-162,39,29),
     (236,399,-145,37,24),(221,462,-123,25,20),(161,508,-112,13,12),(115,500,-85,.21,.23)],
    [(391,107,-43,13,15),(343,135,-42,40,31),(329,200,-57,41,25),(307,257,-64,42,26),
     (258,303,-74,40,23),(172,339,-80,36,23),(124,386,-64,37,22),(151,436,-64,42,23),
     (201,476,-60,34,23),(224,508,-53,21,17),(226,536,-49,11,9),(206,555,-35,.23,.2)],
    [(351,146,-61,6,7),(310,194,-43,28,20),(239,226,-32,33,19),(190,260,-32,28,22),
     (164,295,-57,21,16),(160,356,-126,26,18),(110,394,-163,30,23),(92,436,-166,22,17),
     (124,480,-143,16,13),(133,520,-132,6,6),(108,548,-115,.18,.18)],
    [(368,123,-54,9,8),(302,184,-79,29,20),(221,217,-108,21,17),(175,276,-135,22,18),
     (171,331,-98,28,16),(196,391,-57,34,16),(199,431,-20,31,18),
     (157,490,-15,32,20),(175,528,-45,24,16),(154,566,-58,18,13),(119,596,-66,14,8),(108,623,-66,7,4),(125,646,-62,.13,.12)],
    [(329,140,-101,4,6),(277,174,-101,15,11),(230,241,-86,20,13),(210,286,-22,24,17),
     (224,326,-7,18,13),(246,364,-3,17,11),(249,396,4,13,10),(230,416,7,9,6),(201,410,3,.2,.23)],
    [(365,109,-63,3,4),(332,163,-29,20,15),(332,221,-20,23,15),(300,282,-10,23,16),
     (257,320,-5,14,9),(222,331,-2,8,6),(191,310,-7,.21,.2)],
    [(373,124,-90,15,22),(328,159,-161,31,25),(292,221,-185,33,24),(258,280,-227,29,19),
     (265,348,-209,26,19),(220,405,-194,29,17),(156,444,-163,16,11),(124,470,-146,1,1)],
    [(367,119,-52,14,9),(316,174,-26,18,11),(273,202,-4,18,11),(255,235,7,13,9),
     (266,266,16,7,6),(284,283,20,.22,.21)],
    [(381,128,-72,2,2),(339,189,-63,20,14),(342,248,-51,21,15),(334,295,-40,12,9),
     (300,346,-31,7,6),(268,354,-30,.14,.13)]]
    for j,g in enumerate(rows):
        slim=[]
        for x,y,z,a,b in g:
            v=(y-98)/530
            f=(.884-smooth(v,.29,.73)*.247)*(.87+.13*sin(j))
            # A few large crescents; separate fine ends instead of a braided tail.
            h=18*sin(1.62*j+v*9)*smooth(v,.09,.52)
            slim.append((x+h,y+(7*j-25)*smooth(v,.45,.96),z,a*f,b*.76))
        strand('Pony',slim,'fringe' if j in (2,4,7) else 'chestnut',pony,5,13,True)
    for g in [
        [(380,121,-37,1.1),(336,150,-6,4.1),(284,164,-30,2.88),(222,184,-32,2.3),
         (190,223,-20,2.2),(183,266,4,1.44),(202,281,-16,.15)],
        [(269,241,5,2.1),(235,286,18,3.9),(199,331,14,3.48),(175,388,4,2.94),
         (187,409,7,2.3),(215,414,7,.33)],
        [(318,157,-60,1),(280,179,-44,3.4),(227,191,-31,2.7),(190,221,-40,2.5),
         (175,270,-70,2.6),(198,312,-58,1.9),(228,300,-52,.21)],
        [(213,265,-60,1),(176,315,-44,3.1),(117,362,-39,2.75),(76,404,-31,4.8),
         (62,459,-20,6.8),(85,500,-17,6.4),(114,493,-20,.2)],
        [(186,302,-21,1),(136,344,4,7.2),(122,390,2,6.3),(147,438,8,5.1),
         (151,482,14,5.2),(124,525,25,4.4),(98,511,21,.2)],
        [(174,482,-41,1),(158,523,-47,6.4),(128,552,-54,4.6),(110,602,-70,4.21),
         (134,637,-65,2.65),(167,622,-44,.2)],
        [(214,332,9,.4),(214,355,16,2.9),(235,407,23,3.3),(216,459,13,2.8),(176,478,5,.2)],
        [(331,165,7,1),(313,189,13,3.1),(319,210,17,3.5),(348,214,11,2),(365,195,14,.1)]]:
        strand('Pony',g,'fringe',pony,k=5,n=7,stroke=False)
tail()


def ribbon(name,controls,tone,bone=None,trim='gold',r=1.4,fold=3.4,res=8,step=4):
    # Each station stores a centre and the half-width vector of the fabric.
    # Twisting the section turns a loop inside out without a camera constraint.
    guide=spline(controls,step)
    p=[];c=[];width=res+1
    for i,section in enumerate(guide):
        t=i/(len(guide)-1)
        for u in np.linspace(-1,1,width):
            pos=section[:3]+u*section[3:]
            relief=fold*(1-u*u)*(.6+.42*sin(6*u+3*t)+.13*cos(12*u-5*t))
            q=pos+np.array([0,0,relief])
            p.append(q)
            tint=(.64+.36*bell((u+.56)/.29)+.26*bell((u-.68)/.28)
                  +.1*cos(6*u+t)+.32*bell((t-.34)/.109))
            if name in {'Top loop','Side loop','Streamer','Obi loops'}:
                tint*=1-.39*bell((u+.22+.39*sin(5*t))/.21)-.19*bell((u-.55+.25*cos(4*t))/.16)
                tint*=.86+.25*bell((t-.29)/.16)
                if t>.55 and name!='Streamer':tint*=1-.38*smooth(t,.55,.73)
                tint+=.29*bell((u-.71)/.08)
            c.append(rgb(tone)*tint)
    piece(name,p,grid(len(guide),width,False),c,bone)
    if name in {'Top loop','Side loop','Streamer','Obi loops'}:
        for i in (1,res-1):
            cord(name+' stitch',np.asarray(p[i::width])+[0,0,.58],.71,'gilt',bone,n=5,k=1)
    for i in (0,res):
        cord(name+' trim',p[i::width],r,trim,bone,n=6,k=1)
    return np.asarray(p).reshape(-1,width,3)

def plum(center,r,bone=None,color='petal',name='Plum'):
    x,y,d=center
    for a in np.linspace(0,tau,5,endpoint=False)+.19:
        u,v=sin(a),cos(a)
        axis=np.array([[u,v,0],[-v,u,0],[0,0,1]])
        bead(name,(x+r*.54*u,y-r*.54*v,d),(.542*r,.414*r,.126*r),color,bone,14,9,axis)
    for i in range(13):
        a=i*tau/13
        radius=r*(.34+.13*sin(i*1.58))
        tip=(x+sin(a)*radius,y+cos(a)*radius,d+r*.182)
        cord(name,[(x,y,d+r*.145),tip],r*.013,'rose',bone,n=4,k=1)
        bead(name,tip,.039*r,'scarlet' if color=='petal' else 'gold',bone,6,4)
    bead(name,(x,y,d+.19*r),.132*r,'gilt',bone)
CAT='jewels'
def hair_bow():
    ribbon('Top loop',[(368,99,74,9,-2,3),(369,68,84,23,-5,6),(386,23,79,37,5,-2),
         (398,12,58,37,8,-8),(399,21,33,33,6,-9),(385,55,19,28,3,-4),(372,100,11,14,3,-3)],'ruby',r=1.25,fold=11,res=13)
    ribbon('Side loop',[(375,99,68,4,13,2),(309,109,89,5,31,2),(270,134,77,16,32,9),
        (260,155,53,19,30,8),(276,166,37,15,26,-1),(336,141,26,3,19,8),(375,103,20,4,9,2)],'scarlet',trim='gilt',r=1.18,fold=10,res=12)
    ribbon('Streamer',[(372,110,60,9,5,3),(337,137,64,20,11,2),(316,180,47,26,5,-4),
        (313,230,36,21,9,-6),(314,249,42,18,15,-2)],'lacquer',trim='gold',r=1.12,fold=6)
    sweep('Headband',[(367,99,59,5),(333,58,55,7),(305,61,53,8),(291,84,60,7),(295,110,56,7),(315,124,53,5)],'ruby',n=10,k=5)
    bead('Rosette',(373,101,56),(29,23,39),'scarlet',n=20)
    # Deep tie behind the rosette fastens the ponytail to the crown.
    sweep('Tie',[(388,108,-71,29,22),(387,101,-33,31,24),(389,103,12,24,17),(378,101,57,19,14)],'ruby',axis=(1,0,0))
    plum((373,96,96),32)
    for x,y,r in [(345,162,13.8),(372,167,13.7)]:
        cord('Pendant',[(368,111,91),(x+7,131,95),(x,y,102)],1.41,'gold')
        bead('Pendant',(x+2,y-r,101),3.8,'gold')
        bellset('Chime',(x,y,103),r)
    for i in range(3):
        bead('Hook',(548,203+i*5,23+5*i),3.71,'gilt')
    g=[(546,220,38,4),(550,222,39,8.4),(552,229,39,7.5),(550,238,39,5.2),
       (545,246,39,3.4),(541,249,39,.32)]
    sweep('Magatama',g,'turquoise','Jade',n=13,k=4)
    bead('Magatama',(548,224,47),2.5,'teal','Jade')
    bead('Magatama',(546,225,48),1.6,'shine','Jade')
    cord('Magatama',[(556,224,44),(557,230,44),(554,236,44)],.74,'ice','Jade')
hair_bow()


CAT='silk'
BONE='Chest'
def collar():
    # Turn the binding around the neck and beneath both front lapels.
    a=np.linspace(1.17,tau-1.17,57)
    p=[];c=[]
    ys=[(0,30,37),(2,31,38),(8,33,40),(11,33,40),(25,43,45),(32,51,54)]
    for j,(dy,w,h) in enumerate(ys):
        for t in a:
            y=262+dy+10*smooth(cos(t),-.17,.94)-3*sin(t)**2
            d=6+h*cos(t)
            p.append((490+w*sin(t),y,d))
            c.append(rgb(['gold','cherry','ruby','gold','ivory','ecru'][j]))
    piece('Standing collar',p,grid(len(ys),len(a),False),c,torso_weight)
    cord('Collar binding',p[:len(a)],1.3,'gold',torso_weight,6,1)
    for i in (0,len(a)-1):
        x,y,z=p[i]
        cord('Collar binding',[(x,y,z),(x,266,38)],1.5,'gold',torso_weight)
collar()

def frill(s,key):
    def cuff(t,v):
        a=35+v*(11+7*cos(7*t+.3))
        center=490+s*(141+v*16)
        y=359+v*(83+15*cos(7*t+.45))
        return np.array([center+a*sin(t),y-10*s*sin(t)+5*cos(t),3+(a+3)*cos(t)+v*3])
    p=[];c=[];n=56
    for v in np.linspace(0,1,9):
        for i in range(n):
            t=tau*i/n
            p.append(cuff(t,v))
            v0=.34*bell(v/.24)+.36*bell((cos(7*t+.3)+1)/.43)*v
            c.append(rgb('ivory')*(1-v0*np.array([.55,1,1.15])))
    bone='Upper.'+key
    piece('Sleeve petals.'+key,p,grid(9,n),c,bone)
    cord('Frill hem',[cuff(t,1) for t in np.linspace(0,tau,n+1)],1.2,'fold',bone,k=1)
    for v,r,tone in [(0,1.23,'fold'),(.093,3.21,'cherry')]:
        cord('Upper tie',[cuff(t,v)+(sin(t),0,cos(t)) for t in np.linspace(0,tau,37)],r,tone,bone,k=1)
    x=490+s*149
    knot('Upper bow',(x,369,40),16,'ruby',bone)
    for k in (-1,1):
        sweep('Upper bow',[(x,369,40,1),(x+6*k,385,48,2),(x+k*14,403+k*5,53,3.5)],'ruby',bone)
    cord('Upper tie',[(x,369,40),(490+s*121,356,48),(490+s*94,350,52)],2.81,'ruby',bone)
    bead('Upper clasp',(490+s*96,350,52),5,'gold',bone)
for s,key in [(-1,'R'),(1,'L')]:frill(s,key)

def flow(name,guide,weight,tile,tone,trim='gold',width=1.5,flip=False,curl=.25):
    # Two spatial boundary splines describe a loose textile. The signed
    # billow changes independently of its edge curves, including at the tip.
    p=[];c=[];uv=[]
    stations=spline(guide,4)
    train=name.startswith(('Stream.','Silk turn.'))
    if train:
        # Keep a row directly below the folded belt. A long chord here can
        # skip the entire overlap, exposing the seam from behind.
        stations=np.vstack((stations[0],lerp(stations[0],stations[1],.49),stations[1:]))
    n=17
    for i,row in enumerate(stations):
        a,b=row[:3],row[3:6]
        v=i/(len(stations)-1)
        for u in np.linspace(0,1,n):
            x,y,d=lerp(a,b,u)
            h=row[6]*sin(pi*u)
            d+=h*(.81+curl*sin(3.2*pi*u+5*v))
            if name in {'Stream.R','Silk turn.R'}:
                x+=smooth(y,766,958)*(26-20*u)
                d-=43*smooth(y,765,952)
            if train and y<975:
                # Wrap the two layers behind the folded skirt, including the
                # turned-back underside. Both still have a free end.
                rx,rz=sample([(540,110,99),(618,161,137),(695,190,163),(812,225,188)],y)
                under=9 if name.startswith('Stream.') else 0
                back=-14-under-rz*sqrt(max(0.,1-((x-490)/rx)**2))
                d=lerp(min(d,back),d,smooth(y,835,975))
                if y<566:
                    # Anchor both layers behind the folded waist sash.
                    h=min(27,y-520)
                    root=4-(98.6+under*.21+.45*h)*sqrt(max(0.,1-((x-490)/(94+.61*h))**2))
                    d=lerp(root,d,smooth(y,543,565))
            p.append((x,y,d))
            value=.64+.32*bell((u-.26-.17*sin(6.5*v))/.31)+.19*bell((u-.84)/.14)
            value*=.8+.19*smooth(v,0,.22)
            if name=='Vermilion return':
                value*=1-.42*bell((u-.66+v*.51)/.23)+.33*bell((u-.93+v*.55)/.18)
            c.append(rgb(tone)*value if tile is None else [value]*3)
            uv.append(fabric(tile or 0,1-u if flip else u,v))
    f=grid(len(stations),n,False)
    piece(name,p,f,c,weight,uv,'Damask' if tile is not None else 'Silk')
    if trim:
        for edge in [p[0::n],p[n-1::n],p[-n:]]:
            cord(name+' welt',edge,width,trim,weight,n=6,k=1)
def chain(name,t):
    return joint(name+'.1',name+'.2',smooth(t,0,1)) if t<=1 else joint(name+'.2',name+'.3',smooth(t,1,2))
def silk_weight(x,y,z,i=None,j=None):
    # The wrap is sewn to the upper cuff. Its aperture follows the forearm,
    # then the hanging bell and the two long returns swing freely below it.
    if i is None or y>=751:return chain('Sleeve',np.interp(y,[692,851,1046],[0,1,2]))
    edge=smooth(y,355,406)*smooth(y,549,441)*smooth(z,-32,15)*smooth(x,356,329)
    bend=smooth(y,420,503)
    wrap=smooth(y,485,581)
    rim=1-smooth(min(j,25-j),2,11)
    free=smooth(i,5+10*rim,14.5+4*rim)
    hang=smooth(y,692,851)
    return mix(('Upper.R',(1-edge)*(1-bend)),('Sleeve.Edge',edge),
               ('Sleeve.Arc',(1-edge)*(bend-wrap)),('Sleeve.Wrap',(1-edge)*wrap*(1-free)),
               ('Sleeve.1',(1-edge)*wrap*free*(1-hang)),('Sleeve.2',(1-edge)*wrap*free*hang))

def open_sleeve():
    # Each row runs from one lip around the back of the arm to the other.
    # Join the lips over the elbow and beneath the palm, leaving a real opening.
    cross=[
      [(331,395,51),(298,411,19),(301,397,-13),(322,400,-34),(348,401,-38),(363,403,-31),(371,404,-22)],
      [(310,448,52),(271,450,12),(280,455,-18),(306,454,-38),(335,455,-37),(357,450,-30),(362,450,-19)],
      [(270,499,51),(238,498,20),(247,502,-21),(286,500,-39),(321,503,-32),(344,501,-25),(350,490,-14)],
      [(228,552,60),(196,567,29),(205,564,-17),(267,556,-38),(303,544,-26),(325,538,-23),(328,533,-12)],
      [(218,605,79),(181,628,25),(188,609,-28),(243,597,-43),(300,575,-15),(315,567,8),(314,580,37)],
      [(245,619,88),(185,647,43),(177,655,-26),(234,640,-45),(292,616,-19),(316,608,43),(245,619,88)],
      [(259,635,106),(160,674,45),(151,693,-20),(218,678,-43),(295,646,-18),(310,613,53),(259,635,106)],
      [(219,656,106),(140,711,53),(134,724,-19),(210,719,-40),(291,698,-12),(303,655,55),(285,656,89)],
      [(173,698,87),(120,762,58),(121,780,-17),(195,779,-39),(286,760,-19),(298,717,42),(276,702,82)],
      [(162,754,58),(116,813,60),(115,813,-7),(188,826,-48),(281,803,-24),(294,772,46),(270,755,76)],
      [(161,801,60),(119,848,64),(110,853,-12),(174,862,-48),(270,844,-23),(292,818,51),(245,808,65)],
      [(175,862,59),(99,900,66),(94,901,-4),(156,913,-40),(254,875,-17),(292,848,53),(214,867,60)],
      [(180,936,53),(68,968,56),(70,972,-12),(135,959,-32),(229,908,-21),(292,877,49),(180,936,53)],
      [(181,969,46),(50,1047,31),(55,1042,-16),(115,999,-38),(200,954,-26),(292,884,49),(181,969,46)]]
    sections=spline(np.array(cross).reshape(len(cross),-1),2).reshape(-1,7,3)
    panels=[];color=[];uv=[]
    for i,row in enumerate(sections):
        # The continuous back folds away from the glove. Front edges follow
        # the diagonal cut of the embroidery, not a rectangular UV strip.
        left,outer,_,_,_,inner,right=row
        if i in (10,11,12,24,25,26):right[:]=left
        # Turn the inner edge around the wrist without flaring into the arrows.
        if i==9:right[:]=[286,603,69]
        if i==13:
            left[:]=[240,644,114]
            right[:]=[273,642,99]
        points=[]
        for u in np.linspace(0,1,8)[:-1]:
            x,y,d=lerp(left,outer,u)
            h=sin(pi*u)
            d+=h*(5+2*sin(tau*u+.12*i))*(1+1.1*smooth(i,15,19))
            y-=h*(11*smooth(i,16,25)+26*bell((i-14)/4))
            points.append((x,y,d))
        points.extend(spline(row[1:6],3)[:-1])
        for u in np.linspace(0,1,7):
            x,y,d=lerp(inner,right,u)
            y-=sin(pi*u)*8*smooth(i,16,25)
            d+=sin(pi*u)*(9-4*sin(tau*u-.15*i))*smooth(i,7,11)
            points.append((x,y,d))
        points=[(x-smooth(y,617,761)*smooth(x,208,283)*18,y,d) for x,y,d in points]
        panels.append(points)
        for j,(x,y,d) in enumerate(points):
            front=j<=7 or j>=19
            shade=.99-.33*bell((j-4.6+1.71*sin(i*.33))/.91)-.26*bell((j-21+1.21*sin(i*.54))/.86)
            shade-=.19*bell((j-9.5)/1.7)+.22*bell((j-18)/2.2)+.13*bell((j-13-.24*i)/1.5)
            if front:shade-=.17*(1-smooth(i,5,11))
            color.append((shade,shade**1.45,shade**1.71))
            if front:uv.append(fabric(2,(x-61)/134,(y-539)/516))
            else:uv.append(fabric(2,(x-100)/160,(y-534)/495))
    panel=np.asarray(panels)
    # Round the bound edge of the slit across the forearm.
    for j in range(6):
        panel[13,j,1]-=2.4*(1-j/6)**2
        panel[13,-1-j,0]+=2.2*(1-j/6)**2
    rows,cols=panel.shape[:2]
    faces=grid(rows,cols,False,True)
    # Weld both short bridges. The two hem loops remain independent boundaries.
    remap=np.arange(rows*cols).reshape(rows,cols)
    for i in (10,11,12,24,25,26):remap[i,-1]=remap[i,0]
    ids,idx=np.unique(remap.ravel()[faces],return_inverse=True)
    stitch=[[silk_weight(*point,i,j) for j,point in enumerate(row)] for i,row in enumerate(panel)]
    piece('Open sleeve',panel.reshape(-1,3)[ids],idx.reshape(-1,4),np.array(color)[ids],
          [stitch[k//cols][k%cols] for k in ids],np.array(uv)[ids],'Damask')
    for j in (0,-1):
        edge=panel[12:25,j]
        fringe=[row[j] for row in stitch[12:25]]
        cord('Slit hem',edge,1.44,'ecru',[w for w in fringe for _ in range(6)],n=6,k=1)
        cord('Slit edging',edge+[0,0,.85],.72,'bronze',[w for w in fringe for _ in range(5)],n=5,k=1)
    cord('Open sleeve welt',panel[-1],2.25,'gold',silk_weight,n=6,k=1)
    edge=np.vstack(([(338,378,53),(335,385,53)],panel[:10,0]))
    seam=[silk_weight(*p,0,0) for p in edge[:2]]+[row[0] for row in stitch[:10]]
    cord('Sleeve slash',edge,3.9,'cherry',[w for w in seam for _ in range(7)],n=7,k=1)
    cord('Sleeve slash trim',edge+[0,0,3.7],1.3,'rouge',[w for w in seam for _ in range(5)],n=5,k=1)
    # Cut the lining to the inside of the same shell. It follows the same
    # weights over the elbow even when the forearm rolls to reach the nock.
    back=panel[6:,9:18]
    lining=back.copy()
    lining[:,:,0]+=np.linspace(3.,-3.,9)
    lining[:,:4,1]+=[4.,4.,3.,1.5]
    lining[:,:,2]+=5
    color=[];weights=[]
    for i,row in enumerate(back):
        for j,point in enumerate(row):
            u=j/8
            intensity=.62+.28*bell((u-.34-.08*sin(i*.34))/.35)+.24*bell((u-.92)/.16)
            color.append(rgb('rouge')*intensity)
            weights.append(stitch[6+i][9+j])
    piece('Vermilion lining',lining,grid(len(back),9,False),color,weights)
    flow('Vermilion return',[
      (132,935,2,209,910,5,9),(136,989,7,220,975,4,16),
      (114,1074,-17,187,1056,-15,17),(116,1136,-12,147,1111,3,9),
      (124,1174,4,127,1167,6,1)],silk_weight,None,'rouge',None)
    ribbon('Vermilion return',[(85,1015,9,24,-11,-5),(79,1055,13,26,-19,-15),
      (86,1095,-3,9,-11,-10),(94,1110,-8,.3,0,1)],'lacquer',silk_weight,'gold',1.5,3,6,2)

open_sleeve()

CAT='obi'
BONE='Spine'
def waist():
    def sash(t,v):
        c=cos(t)
        r=82+14*v+5*sin(v*pi*2+.2*sin(t))**2
        r+=7.8*smooth(c,.18,-.51)*bell((v-.45)/.24)
        # Keep the gathered pleats under the sash at the small of the back.
        depth=r*.98+7*bell((v-.62)/.27)+24*smooth(c,.11,-.59)*smooth(v,.14,.77)
        return (490+r*sin(t),491+v*49+(6+5*v)*sin(t)+6*cos(2*t+v),4+depth*c)
    p=[];c=[];n=56
    for v in np.linspace(0,1,15):
        for t in np.arange(n)*tau/n:
            p.append(sash(t,v))
            c.append(rgb('sash')*(.82+.16*cos(t)-.43*bell((v-.48+.087*sin(t))/.094)-.22*bell(v/.12)))
    piece('Obi',p,grid(15,n),c,torso_weight)
    for v in (0,1):
        cord('Obi edge',[sash(t,v) for t in np.linspace(0,tau,41)],1.17,'oxblood',torso_weight,k=1)

    for s in (-1,1):
        g=[(572,522,110,4,8,1),(572+s*29,517,125,4*s,18,3),(572+s*56,523,113,3*s,22,3),
           (572+s*62,534,93,1,22,5),(572+s*43,540,75,8*s,23,5),(572,523,72,4*s,11,4)]
        ribbon('Obi loops',g,'sash',r=1.15,fold=9)
        ribbon('Obi loops',[(572,518,93,5,1,2),(572+20*s,499,91,14,7*s,1),(572+32*s,479,71,13,7*s,2),
           (572+32*s,481,56,15,9*s,2),(572+15*s,506,56,11,11*s,3),(572,524,62,6,1,0)],'sash',r=.96,fold=6)
        x=573+s*12
        cord('Fobs',[(573,530,136),(x,559,150),(x,580,156)],2.34,'gold','Knot')
        bead('Fobs',(x,584,157),(5,8,5),'gold','Knot')
        sweep('Fobs',[(x,590,158,4),(x,615,169,7),(x+s*3,652,183,10),(x+s*3,654,183,9),(x+s*3,655,183,.31)],'gold','Knot',n=12,k=2)
        for k in (-1,1):cord('Fobs',[(x+k*2,594,162),(x+k*4,616,175),(x+s*3+k*6,652,191)],.83,'bronze','Knot')
    for t in np.arange(7)*tau/7:
        bead('Rosette',(572+18*sin(t),521+18*cos(t),128),(10.2,10.2,7),'gold')
    bead('Rosette',(572,521,133),(17.9,18.6,10.5),'bronze')
    bead('Jewel',(572,520,138),(14.8,15.3,9),'turquoise')
    bead('Jewel',(567,515,146),(3.2,4.3,1.4),'pearl',n=9,k=5)
    cord('Jewel bezel',[(572+15.4*sin(t),520+16.2*cos(t),139) for t in np.linspace(0,tau,33)],1.42,'gold',n=7,k=1)
    flow('Belt stream R',[(548,543,103,570,531,104,4),(538,566,129,573,562,127,6),
                       (519,614,159,566,636,165,4)],'Knot',10,'sash',width=1.4)
    flow('Belt stream L',[(576,522,97,603,532,88,6),(579,567,120,642,570,85,10),
                        (596,624,146,668,657,71,12),(620,690,159,679,716,101,11)],'Knot',10,'sash',flip=True)
waist()


CAT='skirt'
BONE='Hips'
def pleat_weight(t,v):
    s=sin(t);c=cos(t)
    influence=smooth(v,.035,.86)
    base=smooth(v,.015,.27)
    return mix(('Spine',1-base),('Hips',base*(1-influence)),
        ('Pleats.L' if s>0 else 'Pleats.R',s*s*influence),
        ('Pleats.Front' if c>0 else 'Pleats.Back',c*c*influence))

def pleats():
    n=24
    # Each repeat contains its own folded return. Align the printed silk
    # across the visible face and its recessed tuck rather than at the pelvis.
    levels=[(519,84,84),(536,92,92),(553,104,97),(581,121,107),(618,142,118),
            (652,151,126),(695,164,138),(738,177,147),(770,188,154),(790,192,157)]
    station=spline(levels,2)
    cols=7*n
    p=[];uv=[];c=[];w=[]
    for j,(level,rx,rz) in enumerate(station):
        v=(level-519)/271
        for i in range(cols+1):
            k=i%7
            u=(i//7+[0,.09,.127,.165,.224,.475,.81][k])/n
            t=(u-.5)*tau-.10+.09*(1-v)+.043*sin(tau*3*u+2.25)*v
            a=[-7,-3,3,4,4.3,6,3][k]*(.23+.98*v)
            hem=5.3*sin(2*t+.24)+5.6*cos(3*t-.82)+3.4*cos(5*t-.91)+3*cos(u*tau*n)
            y=level+hem*smooth(v,.47,1)+4*abs(sin(t))*v
            x=490+(rx+a)*sin(t)
            d=-5+(rz+a)*cos(t)
            p.append((x,y,d))
            uv.append(fabric(1,.5+.491*sin(t),v))
            q=[.32,.44,.64,.88,1.02,1.05,.75][k]
            q*=.68+.27*smooth(v,0,.54)+.098*bell((v-.58)/.32)
            q*=.92+.10*cos(t)+.048*cos(2*t+.3)
            c.append([q,q**1.4,q**1.07])
            w.append(pleat_weight(t,v))
    piece('Swallow pleats',p,grid(len(station),cols+1,False),c,w,uv,'Damask')
    # Scalloped batiste peeks out beneath the red panel.
    p=[];c=[];w=[]
    rows,n=8,224
    for i in range(rows):
        v=i/(rows-1)
        for j in range(n):
            t=tau*j/n
            rf=sin(32*t+.32*cos(t*4))
            a=(.42+.58*v)*rf*7.7
            y=746+v*76+5.2*cos(3*t+.1)+v*(6.6*sin(t*5)+4*cos(32*t))
            p.append((490+(151+v*32+a)*sin(t),y,-5+(128+v*24+a)*cos(t)))
            weight=pleat_weight(t,.78+.22*v)
            w.append(weight)
            c.append(rgb('ivory')*(.5+.4*smooth(v,.48,.95)+.108*rf))
    piece('Batiste',p,grid(rows,n),c,w)
    # A fully opaque fitted lining under the double skirt.
    lathe('Lining',[(542,490,0,87,75),(601,490,-7,102,82),(656,490,-8,112,92),
          (694,490,-5,112,88),(702,490,-4,107,83),(707,490,-5,66,61),(707,490,-4,.5,.6)],'indigo',n=44,k=2)
    for side in (-1,1):
        key='L' if side>0 else 'R'
        def train(x,y,d):
            if y<657:return joint('Spine','Trail.'+key+'.1',smooth(y,537,657))
            return chain('Trail.'+key,np.interp(y,[702,848,1120],[0,1,2]))
        # Two long, free-hanging obi tails with the hems turned back.
        left=[(421,520,-48,459,520,-71,10),(345,656,-75,411,667,-108,24),
          (298,803,-114,381,777,-150,28),(248,931,-166,365,901,-108,26),
          (206,995,-126,357,968,-117,23),(200,1133,-74,337,1044,-181,19),
          (189,1228,-67,336,1174,-132,25),(179,1298,-116,229,1387,-215,9)]
        right=[(521,520,-81,559,520,-57,17),(604,649,-124,649,656,-76,13),
          (629,780,-132,688,801,-82,22),(612,895,-168,718,915,-110,21),
          (613,960,-107,741,982,-82,41),(615,1098,-96,742,1112,-135,22),
          (604,1179,-107,734,1245,-101,27),(676,1375,-173,725,1297,-124,8)]
        flow('Stream.'+key,left if side<0 else right,train,3 if side<0 else 4,'rouge','gilt',2)
        if side<0:
            turn=[(422,520,-69,454,520,-72,2),(319,808,-99,365,814,-99,22),
                 (238,926,-69,308,958,-71,15),(189,983,-51,266,1050,-86,8),
                 (213,1112,9,253,1088,-32,6),(321,1177,-68,332,1172,-67,9)]
        else:
            turn=[(526,520,-77,558,520,-68,3),(607,811,-98,687,778,-57,12),
                (627,906,-88,714,888,-66,16),(634,982,-56,741,986,-77,10),
                (714,1093,-71,744,1074,-76,10)]
        flow('Silk turn.'+key,turn,train,None,'sash','gilt',1.59)
pleats()


def leg(side):
    global CAT
    key='L' if side==1 else 'R'
    femur='Thigh.'+key
    tibia='Shin.'+key
    foot='Foot.'+key
    def weight(x,y,z):
        if y<915:return femur
        if y<1210:return joint(femur,tibia,smooth(y,969,1075))
        return joint(tibia,foot,smooth(y,1353,1429))
    # The front knee is set inward a little; the calf travels back into the heel.
    rows=[
        (641,430,553,1,49,66),(678,430,551,-2,57,70),(712,431,551,1,58,69),
        (763,431,553,4,56,64),(810,430,554,7,53,60),(850,431,553,9,50,57),
        (881,432,551,11,47,54),(904,434,550,14,44,51),(951,438,543,23,38,43),
        (983,441,539,32,35,40),(1010,441,535,34,33,38),(1030,437,534,25,33,36),
        (1055,427,536,15,34,37),(1092,411,540,2,36,41),(1130,404,542,-4,37,42),
        (1175,396,543,-6,34,36),(1221,386,545,-5,28,31),(1278,374,545,-4,24,25),
        (1314,371,545,-6,22,23),(1354,369,545,-8,21,21)]
    data=np.array(rows)[:,[0,1 if side<0 else 2,3,4,5]]
    def shape(y,t,e=0):
        center,d,xr,zr=sample(data,y)
        x=(xr+e)*sin(t)
        z=(zr+e)*cos(t)
        z+=4.4*bell((y-1005)/14)*bell(x/18)*smooth(z,19,31)
        z+=1.4*bell((y-1017)/14)*bell(x/22)*smooth(z,-8,-24)
        return [x+center,y,z+d]
    CAT='skin'
    n=40
    p=[];c=[]
    for y in np.linspace(649,900,23):
        for i in range(n):
            t=i*tau/n
            q=shape(y,t)
            x,y,z=q
            p.append(q)
            shade=.37*smooth(y,876,782)+.12*smooth(cos(t),.46,-.52)+.09*bell((y-885)/12)
            c.append(rgb('skin')*(1-shade*np.array([.38,1.13,1.26])))
    piece('Leg.'+key,p,grid(len(p)//n,n),c,weight)
    CAT='boots'
    p=[];c=[]
    for i,amount in enumerate([0,2,7,9,13,16,22,38,55,78,103,118,131,142,159,185,212,249,282,328,378,423,461]):
        for j in range(n):
            t=tau*j/n
            y=880+amount+(6.5*side*sin(t)+4*cos(t))*(1-smooth(amount,20,73))
            q=shape(y,t,1.41)
            p.append(q)
            shade=.49+.57*max(0,cos(t+.32))**1.43+.19*bell((y-988)/24)*max(cos(t),0)
            shade+=.17*bell((y-1109)/61)*bell((sin(t)-.27)/.3)-.18*bell((y-1034)/27)*smooth(cos(t),0,-1)
            c.append(rgb('stocking')*shade if i not in (0,1,2,3,4,5) else rgb('gold' if i in (3,4) else 'indigo'))
    piece('Stocking.'+key,p,grid(len(p)//n,n),c,weight,sub=1)
    if side<0:
        knot('Garter',(390,891,40),11,'lacquer',femur)
        for s in (-1,1):
            cord('Garter',[(390,891,40),(390+s*8,909,42),(392+s*10,932+14*s,40)],3,'cherry',femur)
    # Closed cross sections, a separate outsole and a slim contact heel.
    cx=369 if side<0 else 545
    angle=.136*side
    def rotate(x,y,z):
        # The toe curves up at both sides. The centre of the pad and heel
        # retain the same contact plane, even after reduction.
        y-=smooth(y,1466,1501)*smooth(z,20,57)*(6.1*(x/36)**2+3.6*bell((z-46)/26))
        return np.array([cx+x*cos(angle)+z*sin(angle),y,z*cos(angle)-x*sin(angle)])
    boot=np.array([(1288,0,-6,24,28),(1301,0,-5,27,31),(1338,0,-7,27,31),
         (1364,0,-9,28,34),(1389,0,-8,30,39),(1401,0,-5,31,44),(1412,0,1,31,50),
         (1427,0,12,31,59),(1437,0,34,31,69),(1449,0,58,32,69),(1467,0,83,33,69),
         (1477,0,96,34,63),(1487,0,104,34.5,61),(1498,0,107,35,63),(1505,0,107,35,63)])
    def shoe(y,t,r=0):
        a,z,rx,rz=sample(boot,y)
        return rotate((rx+r)*sin(t),y,z+(rz+r)*cos(t))
    def soft(x,y,z,t):
        q=sin(t)
        v=(.47+.48*max(0,cos(t))**2+.48*bell((q+.61)/.18)+.88*bell((y-1478+6*q*q)/4.3)*max(0,cos(t))**3)
        v+=.48*bell((q+.23)/.092)*bell((y-1447)/43)+.33*bell((q-.74)/.093)
        shine=.32*bell((q+.27)/.12)*bell((y-1440)/36)+.27*bell((y-1479+4*q*q)/3.7)*bell(q/.72)
        return rgb('cherry')*v+rgb('melon')*shine*max(0,cos(t))
    lathe('Boot.'+key,boot,'cherry',weight,n=36,k=2,adjust=lambda x,y,d,t:shoe(y,t),tint=soft)
    for tag,sections,tone in [
        ('Welt',[(1499,0,107,36.5,64.5),(1502,0,107,36.6,64.6),(1506,0,107,36.5,64.5)],'gold'),
        ('Sole',[(1505,0,107,36,64),(1514,0,107,36,64),(1518,0,107,34,60),(1518,0,107,.14,.2)],'sole'),
        ('Heel',[(1425,0,-21,25,25),(1434,0,-21,24,24),(1449,0,-28,18,20),
                 (1498,0,-27,13,15),(1515,0,-26,14,16),(1518,0,-26,13,15),(1518,0,-26,.1,.32)],'sole')]:
        lathe(tag+'.'+key,sections,tone,foot,n=26,adjust=lambda x,y,d,t:rotate(x,y,d))
    p=[];uv=[];c=[]
    for v in np.linspace(0,1,6):
        for t in np.linspace(.082,tau-.082,41):
            a=34+v*15
            y=1268+13*cos(t)+v*(51+8*cos(t))-8*v*abs(sin(t))
            x=sin(t+np.sign(sin(t))*.25*v)*a
            d=cos(t)*a*1.28
            p.append(rotate(x,y,d-4))
            c.append([.88+.12*cos(t)]*3)
            uv.append(fabric(9,.27+.69*abs(sin(t)),v))
    piece('Fold.'+key,p,grid(6,41,False),c,tibia,uv,'Damask')
    cord('Fold piping',p[-41:],2.25,'gold',tibia,n=7,k=1)
    for i in (0,40):cord('Fold piping',p[i::41],1.56,'gilt',tibia)
    for s in (-1,1):
        p=[];c=[]
        for j in (-1,1):
            for t in np.linspace(-pi,pi,45):
                y=1362+s*38*sin(t)+j*7.5
                p.append(shoe(y,t,1.35+(s+1)*.86))
                c.append(rgb('ruby')*(.75+.16*cos(t+.57)))
        piece('Cross strap.'+key,p,grid(2,45,False),c,weight)
        for row in (p[:45],p[45:]):cord('Boot seams',row,1,'berry',weight,n=5,k=1)
    p=[];c=[]
    for j in (-1,1):
        for t in np.linspace(-pi,pi,49):
            y=1412-22*side*sin(t)+j*7
            p.append(shoe(y,t,3.5))
            c.append(rgb('cherry')*(.83+.19*cos(t-.4)))
    piece('Ankle strap.'+key,p,grid(2,49,False),c,weight)
    for row in (p[:49],p[49:]):cord('Boot seams',row,1.14,'berry',weight,n=6,k=1)
    def buckle(u,v):return shoe(1399+v-side*.33*u,side*.681+u*.028,7.2)
    pts=[(-10,-11),(10,-11),(12,-9),(12,9),(10,11),(-10,11),(-12,9),(-12,-9),(-10,-11)]
    cord('Boot buckle',[buckle(i,j) for i,j in pts],2.72,'gilt',foot,n=8,k=1)
    cord('Boot buckle',[buckle(0,0),buckle(12,0)],1.68,'gold',foot)
    cord('Toe seams',[shoe(1467-16*sin(t)**2,t,.52) for t in np.linspace(-1.39,1.39,23)],.94,'oxblood',foot,n=5,k=1)
for s in (-1,1):leg(s)


CAT='glove'
def forearm():
    # Tapered guard turns about the forearm. The glyph uses its own UVs.
    guide=spline([(690,508,40,28,30),(695,512,44,30,32),(711,527,58,30,31),
                  (739,549,83,26,30),(771,575,117,22,24),(787,586,132,20,22)],4)
    n=32
    p=[];w=[];uv=[];c=[]
    for i,(x,y,d,a,b) in enumerate(guide):
        for j in range(n+1):
            t=(j/n-.5)*tau
            u=sin(t)*a
            v=i/(len(guide)-1)
            p.append((x+.625*u,y-.781*u,d+b*cos(t)))
            w.append(arm_weight('L',y))
            uv.append(fabric(6,v,.5-.482*sin(t)) if cos(t)>=-.01 else fabric(6,v,.99))
            q=.64+.37*max(0,cos(t))+.21*bell((sin(t)-.7)/.19)
            c.append((q,q,q))
    piece('Bow bracer',p,grid(len(guide),n+1,False),c,w,uv,'Damask')
    for j in (0,2,len(guide)-1):
        edge=p[(n+1)*j:(n+1)*(j+1)]
        cord('Gold rim',edge,1.41,'gilt','Forearm.L',n=6,k=1)
    sweep('Wrap.L',[(776,580,124,19,21),(790,588,138,19,22),(803,593,145,18,21)],'lacquer',
          lambda x,y,d:arm_weight('L',y),n=20)
    for x,y,d in [(782,584,133),(794,590,141)]:
        pts=[(x+sin(t)*11,y-18*sin(t),d+23*cos(t)) for t in np.linspace(0,tau,22)]
        cord('Wrap.L',pts,2.63,'ruby','Forearm.L',n=7,k=1)
    knot('Wrist ties',(779,609,150),13.5,'ruby','Hand.L')
    for s in (-1,1):
        x=779+9*s
        cord('Thread',[(779,605,150),(x,632,146),(x,657,147)],1.85,'ruby','Hand.L')
        bead('Thread',(x,658,147),3.84,'gilt','Hand.L')
        sweep('Thread',[(x,660,147,3.9),(x+s,675,147,4),(x+s*2,690+5*s,147,6),(x+s*2,692+5*s,147,.2)],'ruby','Hand.L')
    # The cuff and all three welts wrap the same tilted wrist sections.
    p=[];c=[];n=28
    for k,(x,y,d,a,b) in enumerate([(231,669,65,20.1,20.7),(228,679,68,20,20.5),
            (225,690,70,19.25,20.4),(222,692,72,19.4,20),(219,697,73,19.4,20.4),(217,702,74,19.2,19.3)]):
        for t in np.arange(n)*tau/n:
            p.append((x+a*sin(t),y+8.2*sin(t),d+b*cos(t)))
            c.append(rgb('plum')*(.86+.21*cos(t)))
    piece('Wrap.R',p,grid(len(p)//n,n),c,'Forearm.R')
    for j,r,tone in [(0,1.45,'gold'),(3,3.4,'ruby'),(4,1.4,'gold')]:
        row=p[n*j:n*(j+1)]
        cord('Glove welts',row+[row[0]],r,tone,'Forearm.R',7,1)
forearm()

def palm():
    global CAT,BONE
    CAT='skin'
    BONE='Hand.L'
    # Four curled pads at the wrapped grip, and a crossing thumb.
    sweep('Palm.L',[(789,588,141,13,15),(800,594,147,18.6,18),(814,596,155,26,17.1),
        (827,593,159,29,13),(845,591,157,26,10),(853,594,159,23,8),(857,596,162,18,3)],'skin',n=22,k=3)
    bead('Thenar',(814,587,166),(16.5,19.1,12.8),'skin',n=16,k=9)
    for i,(level,r,last) in enumerate([(576,7.12,1.96),(590,7.2,2.17),(603,6.73,2.04),(615,5.87,1.69)]):
        finger=[]
        for j,a in enumerate(np.linspace(-1.18,last,10)):
            t=j/9
            y=level+lerp(-3.4,3.8,t)+2.3*sin(4.7*t)+(i-1.5)*(2.5-1.9*t)
            radius=r*(1-.142*t+.046*cos(4*pi*t))
            ring=13.08+radius+.95*(1-t)
            finger.append((842-(y-596)*.052+ring*cos(a),y,180+ring*sin(a),radius))
        x,y,d,r0=finger[-1]
        finger.extend([(x-2.2,y,d-.7,r0*.87),(x-4.2,y,d-1.73,r0*.48),(x-4.7,y,d-2,.34)])
        sweep('Finger.L.'+str(i+1),finger,'skin',n=10,k=2,axis=None)
        bead('Nails.L',(x+2,y-.46,d+r0-.55),(4.6,3.25,.72),'warm',n=9,k=6)
    sweep('Thumb.L',[(805,598,169,8),(814,582,173,11),(825,571,180,9.4),
         (835,568,191,7.83),(846,568,196,7.1),(853,570,196,5.1),(856,572,195,.44)],'skin',n=12,k=3,axis=None)
    bead('Nails.L',(849,568,202),(5,3.52,1.03),'warm',n=10,k=6)
    BONE='Hand.R'
    CAT='glove'

    bead('Palm.R',(217,699,73),(18.7,22,17.4),'leather',n=18,k=9)
    sweep('Palm.R',[(213,704,76,14,14),(211,716,79,19,16),(205,735,81,23,14),
                 (197,753,86,23,11),(197,763,88,20,8)],'leather',n=18,k=3)
    sweep('Palm.R',[(214,726,91,10),(222,745,97,10),(218,763,103,8.31),(215,773,106,7)],'leather',n=10,k=3)
    cord('Glove seam',[(209,712,95),(206,731,97),(189,745,98),(178,768,96)],1.54,'gilt')
    bead('Glove seam',(208,722,97),(4,5,1.7),'gold')
    for i,(x,y,d,dy) in enumerate([(180,751,91,37),(189,755,89,52),(199,756,81,47),(209,751,73,41)]):
        r=5.65+.85*sin(i)
        end=x-7+5*i
        a=y+16
        sweep('Glove.R',[(x+2,y-4,d,r+1.48),(x-2,y+5,d,r+1),(x-4,a,d+2,r+.42)],'leather',n=9)
        sweep('Finger.R.'+str(i+1),[(x-3,a-4,d,r),(x-5,a+5,d+1,r*.91),
            (x-4,a+dy*.4,d+4,r*.83),(end,a+dy-5,d+11,r*.68),(end+1,a+dy-1,d+13,.51)],'skin','Index.R' if i==3 else lambda x,y,d:joint('Curl.'+str(i),'End.'+str(i),smooth(y,a+13,a+26)),n=9,k=3,axis=None,mat='Skin')
    sweep('Thumb.R',[(215,767,105,6.8),(214,780,107,6.1),(214,789,111,5.8),
        (216,796,113,4.6),(217,799,113,.44)],'skin','Thumb.R',n=10,k=3,mat='Skin')
    bead('Nails.R',(214,789,117),(3.62,5.38,.8),'warm','Thumb.R',n=9,k=5)
palm()


CAT='bow'
BONE='Bow'
def wrapped(guide,tile,label,bone,n=18,k=3,border=False):
    pts=spline(guide,k)
    tan=np.gradient(pts[:,:3],axis=0)
    p=[];c=[];uv=[]
    for i,((x,y,d,w,h),delta) in enumerate(zip(pts,tan)):
        tangent=norm(delta)
        u=norm(np.cross(tangent,[0,0,1]))
        f=norm(np.cross(u,tangent))
        v=i/(len(pts)-1)
        for j in range(n):
            t=tau*j/n
            pt=np.array([x,y,d])+w*sin(t)*u+h*cos(t)*f
            p.append(pt)
            uv.append(fabric(tile,.5+.493*sin(t),v))
            tone=.63+.41*abs(cos(t))+.17*bell((sin(t)+.54)/.137)
            c.append([tone]*3)
    piece(label,p,grid(len(pts),n),c,bone,uv,'Damask')
    if border:
        for j in (n//4,3*n//4):
            cord('Bone inlay',p[j::n],1.35,'gold',bone,5,1)
def recurve():
    global BONE
    BONE='Bow'
    # Grip shell, ribbon, and the two shoulders have a common local pivot.
    wrapped([(844,526,180,14,14),(843,554,180,13,13),(842,596,180,13,13),
          (840,642,180,13,13),(837,687,180,14,14)],12,'Binding','Bow',n=24)
    # Offset the string plane by the depth of the grip. A small shelf keeps
    # the arrow clear of the thumb and the front face of the riser.
    sweep('Arrow shelf',[(841,558,189,3.1),(842,558,197,2.2),(843,558,205,1.4)],'bronze',axis=(0,1,0))
    for y in (527,682):
        x=842-.052*(y-596)
        lathe('Ferrules',[(y-7,x,180,14,14),(y-5,x,180,16,16),(y+4,x,180,16,16),
          (y+7,x,180,14,14)],'bronze' if y==527 else 'gilt',n=16)
    def jewel():
        for s in (-1,1):
            bead('Shield',(852,507,180+s*13),(18,24,7),'gold',n=16)
            bead('Cabochon',(852,507,180+s*17),(12,15.7,7),'teal',n=15)
            bead('Cabochon',(852,507,180+s*20),(9.8,12.7,7),'turquoise',n=15)
            bead('Glints',(849,503,180+s*27),(3.2,4.2,1.1),'pearl',n=8,k=5)
            sweep('Spurs',[(852,523,180,12),(842+10*s,505,180,11),
               (853+20*s,498,180,6),(856+24*s,494,180,.31)],'gold',n=8)
    sweep('Shelf',[(852,487,180,13,12),(852,507,180,19,17),(845,535,180,14,14)],'cherry',n=16)
    jewel()
    sweep('Neck',[(836,679,180,13),(836,702,180,12),(833,725,180,13),(826,760,180,16)],'gold')
    for side,g,tile,tip,direction in [
      ('High',[(814,105,180,6,7),(823,154,180,9,8),(839,194,180,12,8),
            (866,241,180,15,10),(886,288,180,17,12),(892,328,180,18,12),
            (890,373,180,18,12),(873,421,180,18,11),(855,467,180,16,10),(851,500,180,14,11)],7,(814,105,180),-1),
      ('Low',[(835,710,180,12,11),(824,762,180,15,12),(808,805,180,17,11),
            (828,858,180,20,12),(855,897,180,20,12),(862,944,180,20,13),
            (854,993,180,17,11),(832,1040,180,15,10),(802,1093,180,12,9),
            (773,1155,180,10,8),(758,1211,180,8,7),(753,1281,180,6,7)],8,(753,1281,180),1)]:
        def flex(x,y,d):
            u=smooth(y,g[0][1],g[-1][1])
            if direction<0:u=1-u
            a,b='Limb.'+side,'Tip.'+side
            if u<.51:return joint('Bow',a,smooth(u,.02,.51))
            return joint(a,b,smooth(u,.51,1))
        g=[(x,y,d+20*smooth(abs(y-596),120,440),r,w) for x,y,d,r,w in g]
        wrapped(g,tile,'Limb.'+side,flex,20,4,True)
        tip=(*tip[:2],200)
        x,y,d=tip
        BONE='Tip.'+side
        # Two swept secondary feathers grow from the inlaid tip of each limb.
        for j in (0,1,2):
            pts=[(-2,-7,6),(5,31,11),(18,57,14),(35,73,14),(65,87,8),(83,101,.31)] if j==0 else (
              [(10,34,7),(23,59,10),(45,64,8),(64,74,.31)] if j==1 else
              [(9,29,5),(17,44,7),(33,47,6),(46,42,.31)])
            sweep('Wing.'+side,[(x+a,y+direction*b,d,r,.67*r) for a,b,r in pts],'gold',n=10,k=4)
            cord('Etching',[(x+a,y+direction*b,d+.624*r) for a,b,r in pts],1.04,'bronze',k=4)
        sweep('Etching',[(x+3,y+direction*5,d+5,1),(x+7,y+direction*27,d+10,4),
                        (x+17,y+direction*50,d+11,3.7),(x+28,y+direction*61,d+11,.3)],'lacquer')
        bead('String nock.'+side,tip,(7.6,8.1,7.8),'bronze')
        # A divided string has one movable central serving. Each half is
        # weighted linearly between the actual nock positions.
        central=np.array((814-61*(555-105)/1176,555,200))
        pts=[(*lerp(np.array(tip),central,u),.96) for u in np.linspace(0,1,16)]
        sweep('String.'+side,pts,'oxblood',lambda X,Y,Z:joint('Tip.'+side,'Nock',sat((Y-y)/(555-y))),6,1)
    BONE='Bow'
    knot('Silk loop',(837,697,199),31,'ruby')
    for s in (-1,1):
        x=837+s*19
        cord('Silk loop',[(837,698,201),(x,735,202),(x,750,202)],2.61,'ruby')
        bead('Silk loop',(x,754,202),5.4,'gilt')
        sweep('Silk loop',[(x,755,202,3.5),(x,761,202,6),(x+2*s,784,202,9.2),(x+2*s,786,202,.3)],'ruby')
recurve()

CAT='case'
BONE='Quiver'
def quiver():
    global CAT,BONE
    # The diagonal belt goes around the skirt to the high right hip.
    rows=[(346,650,130,7,14,4),(391,618,122,9,12,3),(443,581,118,7,11,1),
          (506,546,103,5,11,1),(555,522,81,3,8,2)]
    def strap(x,y,z):return joint('Hips','Quiver',smooth(y,548,623))
    ribbon('Carry strap',rows,'plum',strap,'gilt',1.38,4)
    for x,y,z in [(416,606,128),(433,593,128)]:
        cord('Buckles',[(x+u*.82+v*.58,y-u*.58+v*.82,z) for u,v in
          [(-8,-13),(9,-13),(10,-12),(10,12),(8,14),(-8,14),(-10,12),(-10,-12),(-8,-13)]],
          2.36,'gold',strap,n=7,k=1)
    case=[(351,612,115,29,23),(342,648,126,27,22),(333,684,140,25,21),
          (322,725,153,23,19),(312,766,165,21,17)]
    wrapped(case,5,'Case','Quiver',32,3)
    for j in (0,-1):
        x,y,d,a,b=case[j]
        for offset,r,tone in [(-2,4,'plum'),(3,5,'gilt'),(9,1.7,'bronze')]:
            cord('Bands',[(x+a*sin(t),y+.25*a*sin(t)+offset,d+b*cos(t)) for t in np.linspace(0,tau,33)],r,tone,'Quiver',7,1)
        if j:bead('Seat',(x,y+4,d),(a,4,b),'plum',n=22,k=6)
    CAT='arrows'
    for i,((x,y,d),tip) in enumerate(ARROWS):
        BONE='Shaft.'+str(i+1)
        origin=np.array((x,y,d))
        direction=np.array(tip)-origin
        u=norm(np.cross(direction,[0,0,1]))
        v=norm(np.cross(u,direction))
        along=norm(direction)
        # Only the working arrow extends. The other four stay rigid in their sockets.
        def mark(h):return origin+direction+along*h
        cord('Shaft',[origin,mark(-26)],2.8,'caramel',n=10,k=1)
        if not i:
            cord('Middle tube',[origin+along*20,mark(-21)],2.32,'tea','Slide.1',n=10,k=1)
            cord('Inner tube',[origin+along*28,mark(-18)],1.91,'caramel','Slide.2',n=10,k=1)
            for h,joint_name in [(-26,BONE),(-21,'Slide.1')]:
                cord('Socket',[mark(h-3.7),mark(h)],3.17,'gold',joint_name,n=9,k=1)
        else:cord('Socket',[mark(-27),mark(-18)],2.8,'gilt',n=9,k=1)
        sweep('Arrowhead', [(*mark(h),r) for h,r in [(-20,2),(-18,4.4),(-15,4.7),(0,.14)]],
            'gold','Slide.2' if not i else BONE,n=8,k=1)
        for h in (5,56):
            cord('Wind',[origin+h*along,origin+(h+7.4)*along],2.72,'ruby',n=8,k=1)
        for sign in (-1,1):
            cord('Fork',[origin+5*along,origin+u*2.4*sign,origin+u*2.4*sign-3*along],1.45,'gold',n=6)
        for t in np.arange(3)*tau/3+.28*i:
            feather=u*cos(t)+v*sin(t)
            p=[];c=[]
            for h,r in [(18,3),(15,13),(22,14),(28,13),(41,10),(53,3)]:
                for w in (1.8,r):
                    p.append(origin+along*h+feather*w)
                    c.append(rgb('scarlet' if h<=15 else 'petal'))
            piece('Fletching',p,grid(6,2,False),c)
            cord('Barb',p[1::2],.74,'cherry',n=4,k=1)
quiver()

joints=bones()
rig=armature(groups['rig'],world,joints)
objects=assemble(parts,groups,rig,world,material)
from animate import animate
animate(S,rig,objects)
# The raised bow extends beyond the standing camera. Bind a wider view only
# to that take so that scrubbing the native timeline never clips a limb tip.
front=S.camera
front.data.name='Standing'
wide=front.copy()
wide.data=front.data.copy()
wide.name='Draw  /  引弓'
S.collection.objects.link(wide)
S.camera=wide
frame(S,0,595,614,0,1950,1120,1680)
S.timeline_markers['Draw'].camera=wide
S.timeline_markers['Lineup'].camera=front
S.camera=front
S.frame_set(1)
guide=bpy.data.texts.new('READ ME · 弓手')
guide.use_fake_user=True
guide.write('月蚀迷城　/　JRPG 弓手　　Blender 5.2　·　30 fps\n'
            '01–02　定姿　　　11–131　待机　　　141–169　行走\n'
            '181–201　奔跑　　　211–301　致意　　　311–581　取箭至归筒\n'
            '骨架 Archer 的四组骨骼分别控制躯干、四肢、发饰衣摆和弓箭。\n'
            '行走与奔跑从银绫 Walk / Run 转移。右袖开口随 Sleeve.Edge、Arc、Wrap，垂摆为 Sleeve.1–3。\n'
            '动作在时间轴标记处切换。眼睑另有 Blink 形态键。\n'
            'Paint 为点颜色，Pattern 为图案 UV。贴图已内嵌。\n')
C.view_layer.update()
for window in C.window_manager.windows:
    for area in window.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.region_3d.view_perspective='CAMERA'
            v.overlay.show_overlays=False
            v.shading.type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(DEST/'Archer.blend'),compress=True)
if VIEWS:shoot(DEST,VIEWS)
if not VIEWS:
    S.frame_set(1)
    for marker in S.timeline_markers:marker.camera=None
    S.camera=front
    bpy.data.objects.remove(wide,do_unlink=True)
    guide.clear()
    guide.write('无发头颈与双肩检视　/　保留原始权重、眼睑形态键与同一套骨架。\n')
    for ob in objects:
        if ob['group']!='head' and ob['component']!='Shoulder':
            bpy.data.objects.remove(ob,do_unlink=True)
    for col in groups.values():
        if not col.objects:bpy.data.collections.remove(col)
    bpy.data.orphans_purge(do_recursive=True)
    frame(S,0,490,204,12,378,1080,1160)
    bpy.ops.wm.save_as_mainfile(filepath=str(DEST/'Head.blend'),compress=True)
    print('HEAD',len(rig.children),flush=True)
