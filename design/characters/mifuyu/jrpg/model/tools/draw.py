"""Reversible draw, with physical nocks, two sliding arrow sections and a continuous grip."""
from mathutils import Vector,Quaternion
from math import pi, sin
from binding import ARROWS

def point(p):
    x,y,d=p
    return Vector((x-490,1518-y,d))/900

def reach(pose,j,side,wrist,hand,guide,amount):
    arm,fore,palm=[s+'.'+side for s in ('Upper','Forearm','Hand')]
    origin=j[arm]
    a,b=j[fore]-origin,j[palm]-j[fore]
    line=wrist-origin
    d=line.length
    assert abs(a.length-b.length)<d<a.length+b.length,(side,d,a.length+b.length,wrist)
    normal=line.normalized()
    rest=a-a.dot((a+b).normalized())*(a+b).normalized()
    pole=rest.normalized().lerp(guide,amount)
    pole=(pole-pole.dot(normal)*normal).normalized()
    along=(a.length_squared-b.length_squared+d*d)/(2*d)
    elbow=normal*along+pole*(a.length_squared-along*along)**.5
    qa=a.rotation_difference(elbow)
    qb=b.rotation_difference(line-elbow)
    pose[arm]=qa
    pose[fore]=qa.inverted()@qb
    pose[palm]=qb.inverted()@hand
    return qa

def curve_at(t,a,b):
    k=max(0,min(1,(t-a)/(b-a)))
    return k*k*(3-2*k)

def draw(t,j,rot):
    pose={};travel={}
    # Both passes share the same constraint targets. At full draw the arrow
    # remains on the string. Return the load before touching the quiver.
    u=min(t,270-t,120)
    reach_in=curve_at(u,1,29)
    grip=curve_at(u,27,34)
    clear=curve_at(u,34,54)
    turn=curve_at(u,49,73)
    nock=curve_at(u,62,81)
    extend=curve_at(u,80,99)
    load=curve_at(u,93,120)
    raise_bow=curve_at(u,28,77)
    aim=curve_at(u,88,119)
    pose['Neck']=rot(.07*reach_in*(1-nock),-.17*reach_in*(1-turn)+.37*aim)
    pose['Head']=rot(.132*reach_in*(1-nock)-.035*aim,-.21*reach_in*(1-turn)+.69*aim,-.026*grip)
    for i in range(1,5):
        pose['Pony.'+str(i)]=rot(.012*grip,.062*aim,.029*grip*sin(u*.11-i*.4))
    trail=curve_at(u,86,113)
    # Keep the hanging locks behind the drawing elbow as the head turns.
    wind=.64*curve_at(u,4,31)-.30*curve_at(u,56,78)+.366*trail
    reverse=(pose['Neck']@pose['Head']).inverted()
    pose['Pony.1']=reverse@rot(wind,-.247*wind-.052*trail,-.105*wind)
    travel['Pony.1']=reverse@Vector((0,-.005,-.079))*trail
    pose['Pony.2']=rot(-.402*wind,0,.072*wind)
    pose['Pony.3']=rot(-.52*wind,.088*wind,.039*wind)
    pose['Jade']=rot(.057*grip*sin(u*.17))
    # The shelf is 41 pixels above the palm, in the offset string plane.
    bow=rot(0,-.235*raise_bow*(1-aim),0)
    pivot=j['Bow'].lerp(point((644,503,297)),raise_bow).lerp(point((998,289,151)),aim)
    left=pivot-bow@(j['Bow']-j['Hand.L'])
    pole=Vector((.95-.87*aim,-.63-.37*aim,-.3))
    reach(pose,j,'L',left,bow,pole,curve_at(u,27,49))
    # Solve the two different limb arcs independently, holding the length
    # of each half of the string at its measured rest length.
    offset=Vector((-435*load/900,0,0))
    center=j['Nock']+offset
    travel['Nock']=offset
    for end,sign in [('High',1),('Low',-1)]:
        root=j['Limb.'+end]
        tip=j['Tip.'+end]
        radius=(tip-j['Nock']).length
        lo=-.07;hi=.94
        for _ in range(21):
            a=(lo+hi)/2
            distance=(root+rot(0,0,sign*a)@(tip-root)-center).length
            if distance<radius:hi=a
            else:lo=a
        assert abs(distance-radius)<.00001
        pose['Limb.'+end]=rot(0,0,sign*a if load else 0)
    serving=pivot+bow@(center-j['Bow'])
    start=j['Shaft.1']
    axis=(point(ARROWS[0][1])-start).normalized()
    forward=bow@Vector((1,0,0))
    # Lift along the quiver axis before turning towards the rest.
    free=(start-axis*(182/900)*clear).lerp(point((399,330,286)),turn)
    arrow=free.lerp(serving,nock)
    direction=axis.slerp(Vector((.66,-.09,.73)).normalized(),turn).slerp(forward,nock).normalized()
    travel['Shaft.1']=arrow-start
    pose['Shaft.1']=axis.rotation_difference(direction)
    travel['Slide.1']=travel['Slide.2']=axis*(176/900*extend)
    pinch=rot(0,.718*(1-turn),0)@rot(0,0,1.9-.31*turn)
    hand=Quaternion().slerp(pinch,reach_in)
    pad=point((212,794,98))-j['Hand.R']
    right=j['Hand.R'].lerp(arrow+direction*(8/900)-pinch@pad,reach_in)
    right+=Vector((-.092,.026,.081))*sin(pi*reach_in)
    guide=Vector((-1,-.67+.88*aim+.32*turn,-.74+.96*turn))
    qa=reach(pose,j,'R',right,hand,guide,reach_in)
    pose['Index.R']=rot(-.55*grip)
    pose['Thumb.R']=rot(.33*grip)
    for i in range(3):
        fold=curve_at(u,14,31)
        pose['Curl.'+str(i)]=rot((1.25-.14*i)*fold,0,-.089*fold)
        pose['End.'+str(i)]=rot((1.46-.12*i)*fold)
    pose['Sleeve.1']=(qa@pose['Forearm.R']).inverted()@rot(.37*reach_in-.74*turn,.04*turn,-.33*reach_in-.23*turn)
    gather=curve_at(u,7,19)*(1-curve_at(u,53,71))
    travel['Sleeve.Edge']=Vector((-.004,.006,-.032))*curve_at(u,39,49)*(1-curve_at(u,54,63))
    travel['Sleeve.Wrap']=(j['Forearm.R']-j['Hand.R'])*(.317*gather+.094*load)
    travel['Pony.1']+=reverse@Vector((-.016,0,-.072))*curve_at(u,33,45)*(1-curve_at(u,61,73)+.52*trail)
    pose['Sleeve.2']=rot(.12*turn,0,-.03*reach_in)
    pose['Sleeve.3']=rot(.09*grip*sin(u*.14))
    return pose,travel,0.
