import * as T from '../../../../dist/vendor/three.js'
import {V,grid,sample,lerp,cos,sin,PI,clamp,tube} from '../../../../dist/geometry.js'
import {side,bindGrip,fromPalm,sides} from './rig.mjs'
import {colorAt,unit,sweep} from './mesh.mjs'
import {guardAt,bladeTip,filigree,wingOffset} from './sculta.mjs'
import {anchor} from './garments.mjs'

function assignMap(g,fn){
  const p=g.attributes.position,uv=[]
  for(let i=0;i<p.count;i++)uv.push(...fn(p.getX(i),p.getY(i),p.getZ(i),i))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return g
}
export function weapons(A,R,parts){
  const saya=A.finish('Enamel',0xffefeb,.42,.13,'a01-sheaths',{vertexColors:true})
  const steel=A.finish('Hamon',0xfffefb,.29,.58,'w01-nagi')
  for(const [i,L] of R.limbs.entries()){
    const {s,hand}=L,p=parts[i],r=s<0,id=r?'Asanagi':'Yunagi',metal=r?A.gold:A.silver
    const item=new T.Group()
    item.name=id
    item.position.copy(fromPalm(s,0,0,0)).multiplyScalar(.01)
    item.quaternion.copy(bindGrip(s))
    item.userData={grip:'reverse',hand:side(s),tipCm:bladeTip,guardCm:guardAt}
    hand.add(item)
    const attach=(g,m,k)=>A.layer(id+'_'+k).put(g,m,null,item)
    // Map the broad bevel directly from W01. Each facet keeps its Sculta normal.
    assignMap(p.Blade,(x,y,z)=>{
      const t=clamp((y-5.23)/(bladeTip-5.23))
      const w=sample([[4.82,1.36],[5.5,1.39],[13.4,1.22],[25.5,.83],[33.4,.35],[36.2,.012]],y)[0]
      return [((r?427:1107)+s*394*t)/1536,(266.54-18.85*clamp(x/w,-1,1)*(1-.89*t**1.59))/1024]
    })
    attach(p.Blade,steel,'Blade')
    for(const key of ['Wing','Guard','Collar','Pommel'])attach(p[key],metal,key)
    // Rounded metal lips follow each Sculta cut. They catch light at grazing angles.
    for(const ring of filigree)for(const front of sides){
      const path=ring.map(([x,y])=>[x,y,wingOffset(s)+.164*front])
      attach(tube(path,ring===filigree[0]?.092:.065,7,path.length,true),metal,'Wing')
    }
    attach(p.Grip,A.red,'Grip')
    // Two ribbons go around the handle in opposite directions. One side of
    // every crossing rises very slightly so the diamond weave reads in relief.
    for(const direction of sides){
      attach(grid(6,158,(u,v)=>{
        const y=lerp(-4.5,4.08,v),a=direction*y*PI/1.61+u*.679
        const radius=1.17+.085*Math.abs(y)/4.5+.048*sin(PI*u)+direction*.029*sin(PI*y/1.61)
        return [radius*sin(a),y,radius*cos(a),u,v]
      }),A.black,'Wrap')
    }
    for(const y of [-5.98,-4.81,4.06,4.96]){
      attach(new T.TorusGeometry(y>4.8?1.62:1.326,.056,7,42).rotateX(PI/2).scale(1,1,y>4.8?.5:1).translate(0,y,0),
        y===-5.98?A.bronze:metal,'Beads')
    }
    const {put,line,bead,rim}=A.layer(side(s)+'Scabbard'),b=R.pelvis
    const mouth=V(s*17.46,100.69,-4.63)
    const yDir=unit(-s*.177,.731,.662),zDir=V().crossVectors(V(1,0,0),yDir).normalize()
    const xDir=V().crossVectors(yDir,zDir)
    const Q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(xDir,yDir,zDir))
    const point=(x,y,z)=>V(x,y,z).applyQuaternion(Q).add(mouth).toArray()
    const local=g=>g.applyQuaternion(Q).translate(...mouth.toArray())
    const dims=y=>sample([[-32.6,1.18,.65],[-30,1.22,.72],[-14,1.9,1.04],[-1.4,2.31,1.19],[0,2.31,1.19]],y)
    assignMap(p.Saya,(x,y,z)=>{
      const f=clamp(-y/32.6)
      return [(r?.375:.629)+.068*clamp(x/dims(y)[0],-1,1)*(1-.43*f),.175+.756*f]
    })
    colorAt(p.Saya,(x,y,z)=>{
      const [w,d]=dims(y)
      return ((x/w)**2+(z/d)**2)<.896?.028:.96
    })
    put(local(p.Saya),saya,b)
    put(local(p.Mouth),metal,b);put(local(p.Chape),metal,b)
    for(const [y,w,d] of [[.23,2.44,1.25],[-1.53,2.44,1.25],[-30.96,1.4,.86]]){
      rim(a=>point(w*sin(a),y,d*cos(a)),.069,metal,b,36)
    }
    line([point(-1.64,-1.38,.92),point(-.47,-2.04,1.18),point(0,-2.75,1.16),point(.47,-2.04,1.18),point(1.64,-1.38,.92)],.068,metal,b)
    // A curved loop, rivets and two anchor points stop the case swinging inwards.
    const load=point(-s*2.47,-1.66,0)
    rim(a=>[load[0]+1.12*sin(a),load[1]+1.08*cos(a),load[2]-.59*sin(a)],.147,metal,b,28)
    const rear=anchor(s,true),front=anchor(s,false)
    for(const [base,lift] of [[rear,-1],[front,1]]){
      const path=[base,[s*13.55,base[1]-.38,base[2]-.88*lift],
        [s*15.22,101.87,lift>0?2.61:-8.38],[s*15.78,100.96,load[2]+1.81*lift],load]
      put(sweep(path,[0,1,0],a=>[.61*sin(a),.293*cos(a)],12,30),A.leather,b)
      for(const k of sides)line(path.map(([x,y,z])=>[x+.193*s,y+k*.43,z]),.063,A.seam,b,6,30)
      bead(path[2],.54,.52,.47,metal,b)
    }
  }
}
