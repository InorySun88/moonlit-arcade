"""Write editable Blender tracks in metres. The authored frames are shared by both GLBs."""
import bpy, json
from math import pi, tau, sin, cos, exp
from mathutils import Matrix, Vector, Euler, Quaternion
import numpy as np
from draw import draw
from gait import retarget

TAKES=[('Lineup',1,2),('Idle',11,131),('Walk',141,169),('Run',181,201),('Greet',211,301),('Draw',311,581)]

def rot(x=0,y=0,z=0):
    return Euler((x,y,z)).to_quaternion()

def sample(name,t,duration,bind):
    pose={}
    shift=Vector()
    blink=0.
    travel={}
    if name=='Draw':return draw(t*duration,bind,rot)
    if name=='Lineup':return pose,travel,blink
    theta=t*tau
    breath=sin(theta)
    wave=sin(theta-.8)
    greeting=sin(pi*t)**2 if name=='Greet' else 0.
    pose['Spine']=rot(.079*greeting+.009*breath,.143*greeting,.018*breath)
    pose['Chest']=rot(.023*greeting-.018*breath,.023*wave)
    pose['Neck']=rot(.029*greeting+.008*wave)
    pose['Head']=rot(.114*greeting+.023*wave,-.262*greeting+.049*breath,-.102*greeting+.021*wave)
    pose['Upper.L']=rot(-.084*greeting-.02*breath,0,.274*greeting)
    pose['Forearm.L']=rot(-.152*greeting+.022*wave,0,.124*greeting)
    pose['Hand.L']=rot(.181*greeting,0,-.346*greeting)
    pose['Upper.R']=rot(.031*wave-.088*greeting,0,-.033*greeting)
    pose['Forearm.R']=rot(-.021*breath-.097*greeting)
    center=.49 if name=='Greet' else .628
    blink=min(1,1.17*exp(-((t-center)/(.084 if greeting else .023))**2))
    strength=.27
    drift=sin(theta-.45)
    for i in range(1,5):
        u=theta-.59*i
        pose['Pony.'+str(i)]=rot(strength*.046*sin(2*u),
                                strength*.029*sin(u),strength*.062*sin(u-.62))
    for i in range(1,4):
        lag=sin(theta-.59*i)
        # Keep the slit above the wrist. The lower half and train have independent follow-through.
        pose['Sleeve.'+str(i)]=rot(strength*.055*lag,0,
                                     -.034*strength*cos(theta-.3*i))
        for side,sign in [('R',1),('L',-1)]:
            pose['Trail.'+side+'.'+str(i)]=rot(.049*strength*sign*lag, strength*.068*lag,strength*(.04*lag-.019*sign))
    pose['Jade']=rot(.231*strength*drift,0,.16*strength*wave)
    pose['Knot']=rot(-.054*strength*(1+drift),0,.066*strength*wave)
    travel['Hips']=shift
    return pose,travel,blink

def animate(scene,rig,objects):
    frames=[];values=[]
    bind={b['name']:Vector(b['head']) for b in json.loads(rig['bind_y_up'])}
    gait,stride=retarget(bind,objects,rot)
    for name,a,b in TAKES:
        scene.timeline_markers.new(name,frame=a)
        if name in gait:
            assert len(gait[name])==4*(b-a)+1
            frames.extend(a+i/4 for i in range(len(gait[name])))
            values.extend(gait[name])
            continue
        subdivisions=2 if name=='Draw' else 1
        for i in range((b-a)*subdivisions+1):
            frames.append(a+i/subdivisions)
            values.append(sample(name,i/((b-a)*subdivisions),b-a,bind))
    axis=(bind['Hand.R']-bind['Forearm.R']).normalized()
    for pose,travel,_ in values:
        delta=pose.get('Forearm.R',Quaternion())
        bend=axis.rotation_difference(delta@axis)
        # The leading fold peels out of the elbow crease as the arm closes.
        travel['Sleeve.Edge']=travel.get('Sleeve.Edge',Vector())+Vector((-.037,.001,-.008))*min(1.,max(0.,(bend.angle-.25)/1.31))
        pose['Sleeve.Arc']=Quaternion().slerp(bend,.5)
        pose['Sleeve.Wrap']=bend.slerp(delta,.31)
        if 'Sleeve.Wrap' in travel:
            # Split the turn from wrist to falling cloth over two hinges.
            travel['Sleeve.Wrap']=bend@travel['Sleeve.Wrap']
            travel['Sleeve.1']=delta.inverted()@travel['Sleeve.Wrap']
            swing=pose['Sleeve.1']
            half=(delta.inverted()@pose['Sleeve.Wrap']).slerp(swing,.47)
            pose['Sleeve.2']=half.inverted()@swing@pose['Sleeve.2']
            pose['Sleeve.1']=half
        elif 'Sleeve.1' in pose:
            pivot=bind['Sleeve.1']-bind['Forearm.R']
            travel['Sleeve.1']=delta.inverted()@(pose['Sleeve.Arc']@pivot-delta@pivot)

    rig['takes']=json.dumps(TAKES)
    rig['stride']=json.dumps(stride)
    scene.frame_start,scene.frame_end=1,TAKES[-1][2]
    linear=bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value
    def curves(ob,path,rows,label):
        ad=ob.animation_data_create()
        if not ad.action:ad.action=bpy.data.actions.new('Clips · '+ob.name)
        for j,channel in enumerate(np.asarray(rows).T):
            if np.ptp(channel)<1e-7:continue
            fc=ad.action.fcurve_ensure_for_datablock(ob,path,index=j,group_name=label)
            keys=fc.keyframe_points
            keys.add(len(frames))
            keys.foreach_set('co',np.column_stack((frames,channel)).astype('f').ravel())
            keys.foreach_set('interpolation',np.full(len(frames),linear,np.int32))
            fc.update()
    base=Matrix.Rotation(pi/2,3,'X')
    for pb in rig.pose.bones:
        pb.rotation_mode='QUATERNION'
        basis=pb.bone.matrix_local.to_3x3().transposed()@base
        quat=[(basis@pose.get(pb.name,Quaternion()).to_matrix()@basis.transposed()).to_quaternion()
              for pose,_,_ in values]
        curves(rig,pb.path_from_id('rotation_quaternion'),quat,pb.name)
        if any(pb.name in move for _,move,_ in values):
            curves(rig,pb.path_from_id('location'),[basis@v.get(pb.name,Vector()) for _,v,_ in values],pb.name)
    keys=next(o for o in objects if o['component']=='Eyelids').data.shape_keys
    curves(keys,'key_blocks["Blink"].value',[[v] for _,_,v in values],'Expression')
    scene.frame_set(1)
    print('FRAMES',len(frames),TAKES,flush=True)
