"""Retarget the game's Yinling clips to the archer's rest pose, in Y-up metres."""
import json, os
from pathlib import Path
from math import atan2, sqrt
from mathutils import Vector, Quaternion
from draw import curve_at

def q(joint,key='q'):
    x,y,z,w=joint[key]
    return Quaternion((w,x,y,z))

def p(joint):
    return Vector(joint['p'])

def boots(frames,bind,objects,side,key,sign,travel,support,rot,drop,offset):
    """Adapt the original ankle path to a different heel height and toe length."""
    count=len(frames)
    if side=='L':frames=frames[count//2:]+frames[:count//2]
    start,end=[2*i for i in support]
    thigh,shin,foot=[name+'.'+side for name in ('Thigh','Shin','Foot')]
    pads=[Vector((v.co.x,v.co.z,-v.co.y))-bind[foot] for obj in objects
          if obj['component'] in ('Sole.'+side,'Heel.'+side) for v in obj.data.vertices]
    path=[]
    for frame in frames:
        src=frame[key+' foot']
        # Undo the turnout already modelled into the archer's boot.
        ankle=q(src)@rot(0,-.136*sign)
        pad=min(pads,key=lambda v:(ankle@v).y)
        height=-(ankle@pad).y
        hip=p(frame['pelvis'])+q(frame['pelvis'])@(bind[thigh]-bind['Hips'])
        upper=p(frame[key+' shin'])-p(frame[key+' thigh'])
        lower=p(src)-p(frame[key+' shin'])
        a=upper.normalized()*(bind[shin]-bind[thigh]).length
        b=lower.normalized()*(bind[foot]-bind[shin]).length
        axis=(upper+lower).normalized()
        pole=(upper-axis*upper.dot(axis)).normalized()
        hip.y-=drop
        # A shorter toe needs a different ankle height. Resolve most of the
        # correction along the arc of the bent leg instead of extending it.
        air=hip+a+b
        slope=-(a.y*a.z+b.y*b.z)/(a.z*a.z+b.z*b.z+.001)
        path.append((hip,air,ankle,slope,height,pole))
    # The planted contact rolls from heel to toe. Integrate the rotation of the
    # same material point on both frames so it stays fixed relative to the floor.
    fixed={}
    for i in range(start,end+1):
        _,_,ankle,_,height,_=path[i]
        if i==start:
            target=p(frames[i][key+' foot'])
            target.z+=offset
        else:
            old=path[i-1][2]
            mid=old.slerp(ankle,.5)
            pivot=min(pads,key=lambda v:(mid@v).y)
            target=fixed[i-1]+old@pivot-ankle@pivot
            target.z-=travel/count
        target.y=height
        fixed[i]=target
    result=[]
    for i,(hip,air,ankle,slope,height,pole) in enumerate(path):
        if i in fixed:target=fixed[i]
        else:
            a,b=(i-end)%count,(start-i)%count
            nearest,gap=(end,a) if a<b else (start,b)
            delta=fixed[nearest]-path[nearest][1]
            target=air+(1-curve_at(gap,0,12))*delta
            target.y=height+frames[i][key+' foot']['lift']
            target.z=air.z+delta.z+curve_at(gap,0,4)*(slope*(target.y-air.y)-delta.z)
        result.append((hip,target,ankle,pole))
    return result[count//2:]+result[:count//2] if side=='L' else result

def leg(pose,bind,side,lower,hip,target,ankle,pole):
    thigh,shin,foot=[n+'.'+side for n in ('Thigh','Shin','Foot')]
    a,b=bind[shin]-bind[thigh],bind[foot]-bind[shin]
    v=target-hip
    v.y+=lower
    axis=v.normalized()
    forward=(pole-axis.dot(pole)*axis).normalized()
    along=(v.length_squared+a.length_squared-b.length_squared)/(2*v.length)
    knee=axis*along+forward*sqrt(max(0,a.length_squared-along*along))
    qa=a.rotation_difference(knee)
    qb=b.rotation_difference(v-knee)
    pose[thigh]=pose['Hips'].inverted()@qa
    pose[shin]=qa.inverted()@qb
    pose[foot]=qb.inverted()@ankle
    return atan2(knee.z,-knee.y)

def retarget(bind,objects,rot):
    clips=json.loads(Path(os.environ['ARCHER_GAIT']).read_text())
    sides=[('R','right',-1),('L','left',1)]
    takes={}
    for name,meta in clips.items():
        frames=meta.pop('frames')
        run=name=='Run'
        # Boot-height and fore/aft calibration on the asymmetric rest legs.
        drop=.004 if run else -.002
        offset={'R':.003,'L':.013} if run else {'R':-.007,'L':.005}
        paths={s:boots(frames,bind,objects,s,k,sign,meta['travel'],meta['support'],rot,drop,offset[s])
               for s,k,sign in sides}
        values=takes[name]=[]
        for i,frame in enumerate(frames):
            pose={n:q(frame[k],'local') for n,k in zip(('Hips','Spine','Chest','Neck','Head'),
                                                         ('pelvis','spine','ribs','neck','head'))}
            lower=0.
            for s,path in paths.items():
                hip,target,_,_=path[i]
                length=sum((bind[a+'.'+s]-bind[b+'.'+s]).length for a,b in [('Thigh','Shin'),('Shin','Foot')])
                v=hip-target
                lower=max(lower,v.y-sqrt((length-.001)**2-v.x**2-v.z**2))
            shift=p(frame['pelvis'])-bind['Hips']
            shift.y-=lower+drop
            travel={'Hips':shift}
            knees={}
            for s,k,sign in sides:
                knees[s]=leg(pose,bind,s,lower,*paths[s][i])
                # Preserve the source arm directions in world space, allowing
                # for the sleeve and bow on a narrower shoulder line.
                upper,fore,hand=[n+'.'+s for n in ('Upper','Forearm','Hand')]
                a=(p(frame[k+' elbow'])-p(frame[k+' arm'])).normalized()
                b=(p(frame[k+' hand'])-p(frame[k+' elbow'])).normalized()
                a.x+=sign*.315
                b.x+=sign*(.466 if s=='R' and not run else .23 if s=='R' else .15)
                qa=(bind[fore]-bind[upper]).rotation_difference(a)
                qb=(bind[hand]-bind[fore]).rotation_difference(b)
                pose[upper]=q(frame['ribs']).inverted()@qa
                pose[fore]=qa.inverted()@qb
                if s=='L':
                    pose[hand]=qb.inverted()@rot((-.88 if run else -.44)+.18*a.z)@rot(0,1.05)
                else:
                    pose[hand]=rot(.035)
                    fold=.93 if run else .34
                    pose['Index.R']=rot(1.2*fold)
                    pose['Thumb.R']=rot(.31*fold)
                    for j in range(3):
                        pose['Curl.'+str(j)]=rot((1.25-.14*j)*fold,0,-.089*fold)
                        pose['End.'+str(j)]=rot((1.46-.12*j)*fold)
                    pose['Sleeve.1']=qb.inverted()@rot((.66 if run else .36)-.32*a.z-.58*max(b.z,0),.04,-.41)
                pose['Pleats.'+s]=rot(-max(-.045,(knees[s]-.235)*.92),0,sign*(.11 if run else .077))
                for n,(part,weight) in enumerate([('tail',.74),('tip',.68),('silk.2',.56)],1):
                    pose['Trail.'+s+'.'+str(n)]=Quaternion().slerp(q(frame[k+' '+part],'local'),weight)
            flare=max(0,max(knees.values())-.24)
            pose['Pleats.Front']=rot(-flare)
            pose['Pleats.Back']=rot(.41 if run else .13)
            rise=max(0,knees['R']-.36,.49*(knees['L']-.44))
            pose['Quiver']=rot(-.057-.88*rise,0,-.084*rise-.023)
            travel['Quiver']=Vector((-.039*rise,.012*rise,.093*rise))
            pose['Knot']=rot(-.129-.91*flare-(.17 if run else .04))
            for n,(k,weight) in enumerate([('nape',1.),('hair',.74),('ends',.56),('lock.1',.39)],1):
                pose['Pony.'+str(n)]=Quaternion().slerp(q(frame[k],'local'),weight)
            pose['Jade']=q(frame['right ribbon'],'local')
            pose['Sleeve.2']=Quaternion().slerp(q(frame['right tip'],'local'),.65)
            pose['Sleeve.3']=Quaternion().slerp(q(frame['right silk.2'],'local'),.53)
            values.append((pose,travel,0.))
        values.append(values[0])
    return takes,clips
