"""Write editable Blender tracks in metres. The authored frames are shared by both GLBs."""
import bpy, json
from math import pi, tau, sin, cos, sqrt, exp, atan2
from mathutils import Matrix, Vector, Euler, Quaternion
import numpy as np
from draw import draw

TAKES=[('Lineup',1,2),('Idle',11,131),('Walk',141,173),('Run',181,203),('Greet',211,301),('Draw',311,581)]
# Travel per full cycle and last frame of planted support. Floor moves towards -Z.
STRIDE={'Walk':(1.075,18),'Run':(1.84,8)}

def rot(x=0,y=0,z=0):
    return Euler((x,y,z)).to_quaternion()

def leg(pose,bind,side,shift,target,pitch):
    thigh,shin,ankle=['%s.%s'%(k,side) for k in ('Thigh','Shin','Foot')]
    h,k,f=bind[thigh],bind[shin],bind[ankle]
    v=target-h-shift
    d=v.length
    a,b=(k-h).length,(f-k).length
    assert abs(a-b)<d<a+b,(side,d,a+b)
    axis=v.normalized()
    pole=Vector((.04 if side=='L' else -.04,0,1))
    forward=(pole-axis.dot(pole)*axis).normalized()
    along=(d*d+a*a-b*b)/(2*d)
    knee=axis*along+forward*sqrt(a*a-along*along)
    qa=(k-h).rotation_difference(knee)
    qb=(f-k).rotation_difference(v-knee)
    pose[thigh]=qa
    pose[shin]=qa.inverted()@qb
    pose[ankle]=qb.inverted()@rot(pitch)
    return atan2(knee.z,-knee.y)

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
    move=name in STRIDE
    run=name=='Run'
    greeting=sin(pi*t)**2 if name=='Greet' else 0.
    # Turns are eased in and out to neutral. Counter-rotate the hand so the
    # grip follows the palm and the lower limb stays clear of the legs.
    if move:
        length,planted=STRIDE[name]
        stance=planted/duration
        carry=cos(theta-pi*stance)
        dip=carry*carry
        sway=cos(theta+.14)
        drop=(.104+.041*dip) if run else (.079-.066*dip-.001*sin(2*theta-tau*stance)**2)
        shift=Vector((-(.009 if run else .018)*carry,-drop,0))
        knees=[]
        for s,sign in [('R',1),('L',-1)]:
            p=(t+(0 if sign==1 else .5))%1
            u=max(0,(p-stance)/(1-stance))
            # The velocity is constant during contact. A cubic brings the boot
            # back with matching velocity at both ends of the free phase.
            z=length*(stance*.5-p+u*u*(3-2*u))
            lift=sin(pi*u)**2
            pitch=(.48 if run else .205)*lift*(1.0+1.28*cos(pi*u))
            target=Vector((-sign*(.047 if run else .057),bind['Foot.'+s].y+
                     (.216 if run else .086)*lift,bind['Foot.'+s].z+z))
            knees.append(leg(pose,bind,s,shift,target,pitch))
        lean=.166 if run else .042
        pose['Spine']=rot(lean+.019*(dip-.5),-.052*sway,.022*carry)
        pose['Chest']=rot(.022*dip,-(.096 if run else .064)*sway,-.032*carry)
        pose['Neck']=rot(-lean*.59,.055*sway)
        pose['Head']=rot(-lean*.25+.024*sin(2*theta),.039*sway,.023*carry)
        pose['Upper.R']=rot((.43 if run else .275)*sway-.08,.05,-.068)
        pose['Forearm.R']=rot(-(.37 if run else .075)-.053*sway)
        pose['Upper.L']=rot(-(.245 if run else .174)*sway-.09,-.023,.027)
        pose['Forearm.L']=rot(-.123 if run else -.043)
        pose['Hand.L']=rot((.21 if run else .156)*sway+.06,.053,.04)
        flare=max(0,(max(knees)-.34)*.85)
        pose['Pleats.Front']=rot(-flare)
        pose['Pleats.Back']=rot(.27 if run else .101)
        for s,sign in [('R',1),('L',-1)]:
            angle=knees[0 if s=='R' else 1]
            pose['Pleats.'+s]=rot(-max(-.045,(angle-.34)*.79),0,-sign*(.11 if run else .077))
        rise=max(0,knees[0]-.52,.48*(knees[1]-.55))
        pose['Quiver']=rot(-.057-.88*rise,0,-.084*rise-.023)
        travel['Quiver']=Vector((-.038*rise,.008*rise,.087*rise))
    else:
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
    strength=(1.16 if run else .68) if move else .27
    drift=sin(theta-.45)
    for i in range(1,5):
        u=theta-.59*i
        pose['Pony.'+str(i)]=rot(strength*(.046*sin(2*u)+.069*move),
                                strength*.029*sin(u),strength*.062*sin(u-.62))
    for i in range(1,4):
        lag=sin(theta-.59*i)
        # Keep the slit above the wrist. The lower half and train have independent follow-through.
        drag=(.26 if run else .12) if move else 0.
        pose['Sleeve.'+str(i)]=rot((0 if i==1 else drag*1.38)+strength*.055*lag,0,
                                     -.048*move-.034*strength*cos(theta-.3*i))
        for side,sign in [('R',1),('L',-1)]:
            pose['Trail.'+side+'.'+str(i)]=rot((drag if i<3 else -.061*move)+
                  .049*strength*sign*lag, strength*.068*lag,strength*(.04*lag-.019*sign))
    pose['Jade']=rot(.231*strength*drift,0,.16*strength*wave)
    pose['Knot']=rot(-(.129+flare*.91+lean if move else .054*strength*(1+drift)),0,.066*strength*wave)
    travel['Hips']=shift
    return pose,travel,blink

def animate(scene,rig,objects):
    frames=[];values=[]
    bind={b['name']:Vector(b['head']) for b in json.loads(rig['bind_y_up'])}
    for name,a,b in TAKES:
        scene.timeline_markers.new(name,frame=a)
        # Intermediate contact keys prevent the foot dipping between 30 Hz poses.
        subdivisions=4 if name in STRIDE else 2 if name=='Draw' else 1
        for i in range((b-a)*subdivisions+1):
            frames.append(a+i/subdivisions)
            values.append(sample(name,i/((b-a)*subdivisions),b-a,bind))
    rig['takes']=json.dumps(TAKES)
    rig['stride']=json.dumps(STRIDE)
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
