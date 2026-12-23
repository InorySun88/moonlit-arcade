import * as T from '../../../../../dist/vendor/three.js'
export const role={"name":"Akari","cn":"朱里","id":"akari","weapon":"朝凪 · 夕凪","family":"daggers","core":["Pelvis","Spine","Chest","Neck","Head"],"limbs":[["RightThigh","RightShin","RightFoot","RightArm","RightForearm","RightHand"],["LeftThigh","LeftShin","LeftFoot","LeftArm","LeftForearm","LeftHand"]],"face":"Face_Honey_Flex","skin":"Jacket_Blush","chin":1.389,"eye":1.47,"portrait":1.47,"base":1.22,"height":1.62,"hero":"swarm_09","signature":"刀镡合蝶","grip":["Asanagi","Yunagi"],"tip":[0,0.362,0],"bottom":[0,-0.0638,0],"ink":"#8c3844","accent":"#bb6943","art":"akari-front.png","sheet":"akari-sheet.jpg","original":"model/Akari.glb","type":"反握双刀","tagline":"日影 · 绯蝶 · 月影","gaze":0.79,"frame":1.736,"artFrame":[1.665,1.11],"clipWidth":1.78,"gestureTime":1.5,"attackHeight":2.18,"headFrame":0.443,"headLift":0.058,"handFrame":0.315}
import {V,Q,rot,pos,ori} from './source.mjs'
import {fade,clamp,lerp} from '../../../../../dist/geometry.js'
const {sin,cos,PI,exp,abs,max,min}=Math
const sq=x=>x*x, bell=(x,w)=>exp(-sq(x/w))
function deform(part,f){
  const {xyz,shapes}=part
  for(let i=0;i<xyz.length;i+=3){
    const x=xyz[i]*100,y=xyz[i+1]*100,z=xyz[i+2]*100
    const p=f(x,y,z)
    for(const m of Object.values(shapes)){
      if(!m[i]&&!m[i+1]&&!m[i+2])continue
      const q=f(x+100*m[i],y+100*m[i+1],z+100*m[i+2])
      for(let k=0;k<3;k++)m[i+k]=(q[k]-p[k])*.01
    }
    for(let k=0;k<3;k++)xyz[i+k]=p[k]*.01
  }
}
// Work in centimetres near the original profile landmarks. Move all facial keys through the same field.
export function sculpt(parts,bones,materials){
  const [chin,eye,crown,lips,widen,raise,lead,occiput]=profile
  const upper=y=>fade(y,chin-9,chin+3)
  for(const p of parts){
    const n=p.name
    p.group=face.test(n)?'01 Face':hair.test(n)?'02 Hair':n===role.skin?'03 Neck':hands.test(n)?'04 Hands':
      weapon.test(n)?'08 '+role.weapon:/Boot|Shoe|Leg|Stocking/.test(n)?'06 Boots':/Skirt|Tail|Belt|Obi|Key|Harness|Keeper|Scabbard|Tails|Braid|Knot|Turnback/.test(n)?'07 Layers':'05 Costume'
    if(/^(01|02|03)/.test(p.group)||/Sleeve_Blush/.test(n))deform(p,(x,y,z)=>{
      const w=upper(y),f=fade(z,0,4),a=abs(x)
      const cheek=bell(y-chin-3.5,2.6),dome=fade(y,eye+1,crown-1)
      const jaw=bell(y-chin-1.4,1.24)
      let dx=x*(.009*w+f*cheek*widen+.023*dome+.028*jaw)
      let dy=w*raise+dome*.17
      let dz=lead*w-occiput*fade(z,-4,-9)*bell(y-eye-1.2,5.6)
      if(face.test(n)){
        const near=bell(a,2.55),lip=bell(y-lips,.63),orbit=bell(a-3.45,1.87)
        dz+=f*(.26*near*jaw+.14*near*lip+.09*bell(y-lips-.16,.18)*near
          -.105*orbit*bell(y-eye,1.12)+.185*orbit*bell(y-eye-1.55,.74)
          +.146*bell(a-4.4,1.85)*cheek-.08*bell(y-lips-.85,.29)*near)
        dy+=f*(.087*orbit*bell(y-eye,.92)+.07*bell(a-4.8,1.35)*bell(y-eye,1.55))
        if(/Ear|Stud|Teardrop|Face_(Honey$|Peach|Porcelain|Burnished)/.test(n))dz+=.24
      }
      if(n===role.skin)dz-=.29*fade(z,-.1,-3.8)*bell(y-chin+4,5)
      if(hair.test(n)){dx+=x*hairVolume(y,z);dz-=.14*dome}
      return [x+dx,y+dy,z+dz]
    })
    if(/(Sleeve|Boot)/.test(n)&&p.rgb){
      for(let i=0;i<p.rgb.length;i++)p.rgb[i]*=.96+.035*cos(2.6*p.xyz[i-i%3+1]*100)
    }
  }
  tailor(parts,bones,materials)
}
const profile=[138.91,146.84,160.46,141.74,.043,.03,1.11,.46]
const face=/^Face_/,hair=/^Hair_/,hands=/Palm|Nails/,weapon=/^(Asanagi|Yunagi)/
const hairVolume=(y,z)=>.043*bell(y-127,18)+.035*bell(y-149,7.2)

// Preserve the painted mouth, eyelids and their keys on the 177 by 189 facial grid.
function cranial(p){
  if(p.xyz.length!==177*189*3)throw Error('Unexpected UV layout')
  deform(p,(x,y,z)=>{
    const w=bell(abs(x)-1.99,.87)*bell(y-141.77,.81)*fade(z,4.4,5.8)
    return [x+Math.sign(x)*.178*w,y+(x<0?.263:.172)*w,z-.026*w]
  })
  for(let j=0;j<=188;j++)for(let i=0;i<=176;i++){
    const n=j*177+i,k=n*3,t=i/88-1,a=PI*t*(.46+.54*t*t),v=j/188
    const base=v<.71?138.91+10.35*v/.71:149.26+11.2*(v-.71)/.29
    const x=p.xyz[k]*100,y=p.xyz[k+1]*100,z=p.xyz[k+2]*100
    const lower=fade(z,2,-5.1)*fade(base,152.62,145)
    const parietal=fade(base,147.54,157.84)
    const ca=clamp((base-150.53)/9.938,0,.999995)
    const radius=Math.sqrt(max(0,1-ca*ca))
    const u=fade(base,139.03,143)
    const rear=bell(base-146.4,4.19)
    p.xyz[k]=.01*lerp(x*(1+.051*rear*lower),7.19*sin(a)*radius,parietal)
    p.xyz[k+1]=.01*lerp(y,base+.15+(.72+.14*rear)*u,lower)
    p.xyz[k+2]=.01*lerp(z-.63*rear*lower,-.54+9.47*cos(a)*radius,parietal)
    const cap=fade(base,151.8,156)
    p.uv[n*2]=lerp(p.uv[n*2],.5,cap)
    p.uv[n*2+1]=lerp(p.uv[n*2+1],.234,cap)
    for(let d=0;d<3;d++)p.rgb[k+d]=lerp(p.rgb[k+d],.93,cap)
  }
}
function fringe(parts,bones,materials){
  const mat=materials.findIndex(m=>m.name==='Copper')
  const xyz=[],rgb=[],tri=[],joints=[],weights=[],uv=[]
  function curl(path,width,sat=1,strip=.398,thin=.54){
    const spline=new T.CatmullRomCurve3(path.map(v=>V(...v)),false,'centripetal')
    const length=36,g=new T.TubeGeometry(spline,length,width,8)
    const ix=xyz.length/3,idx=n=>bones.findIndex(r=>r.name===n)
    for(let j=0;j<=length;j++){
      const t=j/length,centre=spline.getPointAt(t)
      let side=centre.x<0?'Right':'Left'
      const w=fade(centre.y,150,142)*fade(centre.z,0,-4)
      const mass=fade(centre.y,141,125)
      const lock=fade(centre.y,129,113)*fade(abs(centre.x),6,17)
      const temple=fade(centre.z,2,6)*fade(centre.y,149,140)
      for(let k=0;k<=8;k++){
        const p=V().fromBufferAttribute(g.attributes.position,j*9+k)
        p.sub(centre).multiplyScalar(.006+.994*sin(PI*t)**.67)
        const u=p.x/width
        p.z*=thin
        xyz.push(...p.add(centre).multiplyScalar(.01).toArray())
        const light=sat*(.82+.41*bell(t-.33,.162))*(1-.26*u*u)
        rgb.push(light,.945*light,.973*light)
        uv.push(strip+.068*u,.13+.7*t)
        joints.push(idx('Head'),idx('Nape'),idx('Waves'),idx(side+(temple?'Strand':'Wave')))
        weights.push(1-w-temple,w*(1-mass),w*mass*(1-lock),temple+w*mass*lock)
      }
    }
    for(const i of g.index.array)tri.push(i+ix)
  }
  for(let j=-3;j<=3;j++){
    const a=j/3,x=abs(a),z=.89*sin(2.173*j)
    curl([[-.51+2*a,161.36,-4.58],[6.56*a,156.7,-10.25+3.2*x],
      [7.3*a+.6*z,149.39,-13.48+2.02*x],[8.78*a+z,142.2,-16.82+1.82*x],
      [11.25*a-z,135.62,-19.92+.62*x],[13.56*a+1.89*z,128.21,-23.82],
      [14.22*a+z,120.24,-25.2],[15.41*a-2.64*z,113.24+3*z,-27.29],[17.22*a+z,108.31+4*z,-26.42]],1.64+.45*x,.931-.11*z,[.241,.398,.576,.744][(j+3)%4])
  }
  for(const s of [-1,1]){
    const strand=(path,w,m=1)=>curl(path.map(([x,y,z])=>[s*x,y,z]),w,m,s<0?.082:.744,.86)
    strand([[-.71,162,2.2],[2.81,164.51,3],[6.99,161.34,5.8],[8.09,152,5.1],[8.82,147,4.63]],.081,1.55)
    strand([[.62,161.1,4.4],[1.66,163.41,4.63],[5.78,160.79,7.67],[8.81,154.11,4.56],[11.09,149.9,3.44],[10.04,144.2,3.72]],.059,1.51)
    strand([[6.11,156.29,6.34],[9.83,149.44,4.27],[10.44,144,3.45],[12.64,138.29,.2],[15.98,136.36,-2.74],[17.32,132.54,-3.19]],.115,1.24)
    strand([[5.33,153.5,7.4],[5.39,148.74,6.49],[6.2,145.46,5.51],[5.72,143.27,5.95],[4.39,142.42,6.91]],.092,1.27)
    strand([[5.44,152.3,7.67],[5.88,148.92,6.48],[6.24,146.55,5.88],[5.92,145.26,6.13],[5.19,144.61,6.41]],.048,1.24)
    strand([[9.2,142,-7.64],[12.41,137.26,-8.32],[19.27,134.45,-11.36],[21.74,130.54,-13.2],[19.92,124.46,-15.7],[24.11,117.91,-17.82]],.168,1.36)
    strand([[16,132,-11.56],[24.2,128.87,-12.85],[27.82,121.26,-16.33],[31.35,118.1,-17.9],[33.61,113.6,-18.92],[31.23,108.15,-18.73],[29.43,110.09,-18.01]],.153,1.31)
  }
  curl([[-1.17,162,5.8],[-2.18,158.13,9.03],[-.6,151.04,10.78],[1.1,146.81,10.14],[2.66,145.7,8.49]],.1,1.27)
  curl([[4.83,156.5,8.23],[3.1,151.41,9.88],[1.41,148.4,10.65],[-.64,146.47,10.95],[-1.79,146.11,9.02]],.086,1.22)
  parts.push({name:'Hair_CrownAndWisps',mat,group:'02 Hair',shapes:{},xyz:Float32Array.from(xyz),
    tri:Uint32Array.from(tri),joints:Uint16Array.from(joints),weights:Float32Array.from(weights),rgb:Float32Array.from(rgb),uv:Float32Array.from(uv)})
}
function tailor(parts,bones,materials){
  for(const p of parts){
    if(p.name===role.face)cranial(p)
    if(p.name===role.skin)deform(p,(x,y,z)=>{
      const nape=fade(z,1.4,-3.1)*bell(y-142,6.8)
      const collar=bell(y-132+.12*abs(x),.64)*fade(abs(x),1,3)*fade(abs(x),13,10)*fade(z,.72,3)
      return [x*(1+.103*nape),y+.085*collar,z-.51*nape+.208*collar]
    })
    if(hair.test(p.name))deform(p,(x,y,z)=>{
      const lower=fade(y,141,108),flare=fade(abs(x),12,21)
      const curtain=fade(z,-5,-9)*bell(y-145,8)
      return [x*(1+flare*.065*lower)+.39*lower*sin(y*.42+x*.13),y-1.17*lower,z-1.27*lower-.49*curtain]
    })
    if(/Tail_/.test(p.name))deform(p,(x,y,z)=>{
      const a=fade(y,99,63)
      return [x*(1+.084*a),y-1.36*a,z-2.26*a+.76*a*sin(abs(x)*.68-.143*y)]
    })
  }
  smile(parts,bones,materials)
  cut(parts,bones)
  fringe(parts,bones,materials)
  materials.find(m=>m.name==='Copper').color=[.82,.78,.837]
}

export function finish({original,b,legs,hip,world,t,run,phase,morph,c,src,orient,adjust,spread,arm:reach}){
  if(original)return flare(b,legs,hip)
  const w=src?.feet.strike||0,swing=c?sin(t*4):sin(phase*2*PI)
  for(const k of ['Face_Honey_Flex','Face_InkLashes_Flex'])morph[k][1]=.39-.25*w
  for(const [n,k] of [['Nape','nape'],['Waves','hair'],['Ends','ends']]){
    b[n].quaternion.identity().slerp(world(k),n==='Nape'?.38:.54)
  }
  if(c){
    orient(b.Nape,rot(.49).slerp(world('nape'),.24))
    orient(b.Waves,rot(.36).slerp(world('hair'),.3))
    orient(b.Ends,rot(.19).slerp(world('ends'),.36))
  }else b.Nape.rotation.x+=run?.115:.077
  for(const {s,side,i,arm,elbow,hand,srcHand} of legs){
    const p=s<0?'Right':'Left',blade=i?b.Yunagi:b.Asanagi
    if(c){
      b[p+'Clavicle'].rotation.y=adjust[i].swing
      hold(legs[i],adjust[i],t,reach,orient)
    }
    b[p+'Fold'].quaternion.copy(elbow.quaternion).invert().slerp(Q(),.5)
    b[p+'Wave'].quaternion.identity().slerp(world(side+' curls'),.37)
    if(c)b[p+'Wave'].rotation.y+=s*.392
    b[p+'Strand'].rotation.x=-.037-.04*swing*s
    b[p+'Tassel'].rotation.set(-.12+.094*swing*s,0,.11*s+.045*swing)
    b[p+'Tail'].quaternion.identity().slerp(world(side+' tail'),.44)
    b[p+'Tail'].rotation.z+=s*(run?.369:.102)
    b[p+'Hem'].rotation.set(.11+.092*swing*s,.065*s,.059*s)
    if(!c){
      const {seat,q}=sheath(s)
      const shift=spread[i]
      const direction=ori(hip).multiply(rot(0,0,s*shift)).multiply(ori(hip).invert())
      orient(arm,direction.multiply(ori(arm)))
      orient(hand,srcHand)
      blade.position.copy(hand.worldToLocal(hip.localToWorld(seat)))
      orient(blade,ori(hip).multiply(q))
      for(const key of ['Blush','Nails'])morph[p+'Palm_'+key+'_Flex'][0]=1
    }
  }
  flare(b,legs,hip,!!c)
}

function sheath(s){
  const out=V(-s*.177,.731,.662).normalize()
  const cross=V().crossVectors(out,V(0,-out.z,out.y).normalize()).multiplyScalar(s)
  const seat=V(s*.1746,.0669,-.0463).addScaledVector(out,.054)
  const axis=out.negate()
  return {seat,q:Q().setFromRotationMatrix(new T.Matrix4().makeBasis(cross,axis,V().crossVectors(cross,axis)))}
}

// Use the exported, skinned fingers, not a palm proxy. See model/arms.mjs and model/inspect.mjs.
function inspect(mesh,b){
  if(mesh.edges)return mesh.edges
  const sides=['Right','Left'].map((p,i)=>{
    const grip=role.grip[i],palm=mesh.select(new RegExp('^'+p+'Palm_Blush'))
    if(palm.length!==1517+589*5)throw Error('Finger layout changed')
    const guard=mesh.select(new RegExp('^'+grip+'_Guard_'))
    const edge=mesh.select(new RegExp('^'+grip+'_Blade_'))
    const tip=edge.reduce((a,v)=>a.P[a.j+1]>v.P[v.j+1]?a:v)
    // Convex support of the actual exported wing, including the raised rim.
    // Treat the eight piercings as solid. The loose axis-aligned box includes empty corners.
    const wings=mesh.select(new RegExp('^'+grip+'_Wing_')),origin=b[grip].bind
    const support=Array.from({length:32},(_,k)=>{
      const x=sin(k*PI/16),y=cos(k*PI/16)
      let width=-1
      for(const v of wings)width=max(width,(v.P[v.j]-origin.x)*x+(v.P[v.j+1]-origin.y)*y)
      return {x,y,width}
    })
    return {palm,guard,edge,tip,support}
  })
  const torso=mesh.select(/^(?:Jacket_(?:Brocade|Lacquer|Blush)|Harness_Brocade|Face_Honey_Flex|Shorts_|Hair_Copper)|Leg_Blush|Leg_Suede|Sleeve_(?:Brocade|Lacquer)|Tail_Brocade|Palm_Blush|Scabbard_Enamel/,19)
  const lining=mesh.select(/Tail_(Brocade|Lining)/,7).filter(v=>v.P[v.j+1]<.918)
  const gloves=mesh.select(/Palm_Blush|Sleeve_Brocade/,14)
  return mesh.edges={sides,torso,lining,gloves}
}
const pt=V(),close=V()
function range(line,v){return line.closestPointToPoint(v,true,close).distanceTo(v)}
export function observe({add,scale,legs,hip,b,root,records,gait,src,name,t,extra,hit,subframe}){
  const edges=legs.map(({i})=>{
    const blade=b[role.grip[i]]
    return new T.Line3(blade.localToWorld(V(0,.049,0)),blade.localToWorld(V(...role.tip)))
  })
  const mm=v=>v*1000
  for(const {s,side,i,hand} of legs){
    const blade=b[role.grip[i]]
    if(gait){
      const {q,seat}=sheath(s)
      const dir=ori(hip).multiply(q)
      const start=hip.localToWorld(seat)
      const end=V(...role.tip).applyQuaternion(dir).add(start)
      add('seat'+i+'Mm',mm(max(start.distanceTo(pos(blade)),end.distanceTo(edges[i].end))))
    }else if(!subframe){
      const base=hand.localToWorld(V(-s*.0066,-.0625,.0276))
      const end=V(0,0,-.362).applyQuaternion(ori(hand)).add(base)
      add('grip'+i+'Mm',mm(max(base.distanceTo(pos(blade)),end.distanceTo(edges[i].end))))
      if(src&&extra.family==='daggers'){
        const tip=src.b[side+' hand'].localToWorld(V(-s*1.67,-6.52,55.47))
        const p=tip.clone().sub(pos(src.b.pelvis)).multiplyScalar(scale).add(pos(hip))
        const gap=edges[i].end.distanceTo(p)
        const lengthFit=p.clone().addScaledVector(V(0,0,1).applyQuaternion(ori(src.b[side+' hand'])),.362-.54*scale)
        add(side+'LengthMm',mm(edges[i].end.distanceTo(lengthFit)))
        add(side+'TipMm',mm(gap))
        add(side+'WorldMm',mm(tip.distanceTo(edges[i].end)))
        if(hit&&(hit-1)%2===i)add('strikeMm',mm(gap))
        const dir=V(0,0,1).applyQuaternion(ori(src.b[side+' hand']))
        add(side+'AxisDeg',180/PI*edges[i].delta(V()).angleTo(dir))
      }
    }
  }
  const limbs=legs.flatMap(l=>[new T.Line3(pos(l.thigh),pos(l.shin)),new T.Line3(pos(l.shin),pos(l.foot))])
  const sheaths=[-1,1].map(s=>{
    const {seat,q}=sheath(s)
    return new T.Line3(hip.localToWorld(seat.clone()),hip.localToWorld(V(0,.38,0).applyQuaternion(q).add(seat)))
  })
  let mGuard=1,guardPart
  let mLeg=1,mHem=1,mCase=1,mHandle=1
  let mEdge=1,mPair=1,mHair=1,mSleeve=1,mTorso=1,mCloth=1,mPad=0,pinky=1,tipError=0,culprit=''
  for(const {mesh} of records){
    const check=inspect(mesh,b)
    for(const {s,side,i,hand} of legs){
      const blade=b[role.grip[i]],{palm,guard,edge,tip}=check.sides[i]
      tipError=max(tipError,mesh.point(tip,pt).distanceTo(edges[i].end))
      if(!gait&&!subframe){
        const inv=blade.matrixWorld.clone().invert()
        let stop=1,little=-1
        for(const v of guard)stop=min(stop,mesh.point(v,pt).applyMatrix4(inv).y)
        for(let j=0;j<5;j++){
          let gap=1
          for(let k=1517+j*589;k<1517+(j+1)*589;k++){
            mesh.point(palm[k],pt).applyMatrix4(inv)
            if(j===3)little=max(little,pt.y)
            gap=min(gap,Math.hypot(pt.x,pt.z)-.0117-.085*abs(pt.y)/4.5)
          }
          if(hit||t===0)add(side+'Digit'+j+'Mm',mm(gap))
          mPad=max(mPad,abs(gap))
        }
        pinky=min(pinky,stop-little)
      }
      for(const v of edge){
        mesh.point(v,pt)
        mPair=min(mPair,range(edges[1-i],pt)-.007)
      }
    }
    for(const v of check.lining){
      mesh.point(v,pt)
      mHem=min(mHem,pt.y)
      for(let j=0;j<limbs.length;j++){
        const l=limbs[j],u=l.closestPointToPointParameter(pt,true)
        if(j%2===0&&u<.141)continue
        const r=j%2?lerp(.051,.038,u):lerp(.081,.052,u)
        const gap=l.at(u,close).distanceTo(pt)-r
        mLeg=min(mLeg,gap)
      }
      for(const line of sheaths){
        const u=line.closestPointToPointParameter(pt,true)
        if(u<.251)continue
        mCase=min(mCase,line.at(u,close).distanceTo(pt)-lerp(.024,.011,u))
      }
    }
    if(gait){
      const hilts=legs.map(({i})=>new T.Line3(b[role.grip[i]].localToWorld(V(...role.bottom)),edges[i].start))
      for(const v of check.gloves){
        mesh.point(v,pt)
        mHandle=min(mHandle,range(hilts[0],pt)-.015,range(hilts[1],pt)-.015)
      }
    }
    const locals=role.grip.map(id=>b[id].matrixWorld.clone().invert())
    for(const v of check.torso){
      const n=v.piece
      if(gait&&n.includes('Scabbard'))continue
      mesh.point(v,pt)
      if(!gait)for(const [i,inv] of locals.entries()){
        if(n.startsWith((i?'Left':'Right')+'Palm'))continue
        const {x,y,z}=close.copy(pt).applyMatrix4(inv)
        let wing=max(.041-y,y-.114,abs(z-(i?-.00492:.00492))-.0028,-.037-x,x-.083)
        if(wing<.009)for(const plane of check.sides[i].support)wing=max(wing,x*plane.x+y*plane.y-plane.width)
        const gap=min(max(.0407-y,y-.049,.51*(Math.hypot(x,z/.51)-.0398)),wing)
        if(gap<mGuard){mGuard=gap;guardPart=n}
      }
      const d=min(range(edges[0],pt),range(edges[1],pt))-.009
      if(d<mEdge){mEdge=d;culprit=n

      }
      if(n.startsWith('Hair'))mHair=min(mHair,d)
      else if(n.includes('Sleeve')||n.includes('Palm'))mSleeve=min(mSleeve,d)
      else if(n.includes('Tail')||n.includes('Leg')||n.includes('Scabbard'))mCloth=min(mCloth,d)
      else mTorso=min(mTorso,d)
    }
  }
  if(!gait&&!subframe){add('maxPadMm',mm(mPad));add('minPinkyMm',mm(pinky),'min')}
  if(!gait){
    add('minGuardMm',mm(mGuard),'min')
    if(process.env.DEBUG_CONTACT&&mGuard<.0005)console.log('box',name,t*60,guardPart,mm(mGuard))
  }
  if(name==='Butterfly'&&abs(t-1.5)<.00005){
    const [r,l]=role.grip.map(n=>b[n].localToWorld(V(0,.0452,0)))
    add('wingOffsetMm',mm(Math.hypot(r.x+l.x,r.y-l.y)))
    add('wingDepthMm',mm(r.z-l.z))
  }
  if(gait)add('minFreeHandMm',mm(mHandle),'min')
  add('tipFitMm',mm(tipError))
  for(const [label,v] of Object.entries({Edge:mEdge,LegTail:mLeg,Hem:mHem,Scabbard:mCase,Pair:mPair,Hair:mHair,Sleeve:mSleeve,Torso:mTorso,Cloth:mCloth}))add('min'+label+'Mm',mm(v),'min')
  if(process.env.DEBUG_CONTACT&&!subframe&&mEdge<.0002)console.log('close',name,(t*60).toFixed(2),culprit,mm(mEdge).toFixed(1))
}

// The two swords are shorter than the reference. Steer each *hand* in shoulder
// space. Keep the unmodified palm-to-pinky transform downstream of the wrist.
const Z=V(0,0,1),reverse=rot(0,PI,0)
export function candidates({b,hip,legs,c,t,scale,world}){
  const obstacles=[]
  function mark(bone,x,y,z,r){obstacles.push([bone.localToWorld(V(x,y,z)),r])}
  for(const {s,arm,thigh,shin} of legs){
    mark(hip,.064*s,.007,0,.122)
    mark(hip,.079*s,.1,.003,.099)
    mark(hip,.112*s,.046,.056,.068)
    mark(b.Chest,.057*s,-.066,.018,.092)
    mark(b.Chest,.052*s,.006,.029,.103)
    mark(b.Chest,.052*s,.019,.087,.085)
    mark(b.Chest,.057*s,.077,0,.098)
    mark(b.Chest,.099*s,.092,-.004,.068)
    mark(b.Chest,.113*s,.095,-.117,.092)
    mark(b.Spine,.145*s,.092,-.192,.114)
    mark(b.Spine,.213*s,.023,-.186,.097)
    mark(hip,.142*s,-.078,-.115,.089)
    mark(hip,.189*s,-.041,-.136,.063)
    mark(arm,0,0,0,.059)
    for(const f of [.13,.35,.59,.77,.94])obstacles.push([pos(thigh).lerp(pos(shin),f),lerp(.106,.067,f)])
  }
  mark(b.Neck,0,0,0,.068)
  mark(b.Head,0,.054,.008,.104)
  mark(b.Head,0,.154,-.012,.128)
  mark(b.Head,0,.012,-.101,.104)
  const both=c.family==='daggers'
  return legs.map(l=>{
    const {s,arm,elbow,hand,srcHand,i}=l
    let reach=0
    for(const [j,beat] of c.track.beats.entries())if(j%2===i||!both)reach=max(reach,bell(t-beat,.071))
    const grip=pos(hip).addScaledVector(l.srcWrist,scale)
      .addScaledVector(V(-s*.0167,-.0652,.0147).applyQuaternion(srcHand),scale)
    const axis=Z.clone().applyQuaternion(srcHand),base=srcHand.clone().multiply(reverse)
    // Butterfly array, between the fifth and sixth beats. Tuck the real gold wing below the sleeve.
    if(!i&&c.id==='arts_swarm_2')base.multiply(rot(0,0,1.09*bell(t-c.track.beats[5]+.075,.059)))
    const swing=both?-s*.383*reach*fade(axis.z,.23,.89):0
    const start=pos(arm).add(arm.rest.clone().applyQuaternion(rot(0,swing,0)).sub(arm.rest).applyQuaternion(ori(arm.parent))),A=elbow.rest.length(),B=hand.rest.length()
    const old=pos(elbow),palm=b[role.grip[i]].rest
    const ideal=grip.clone().addScaledVector(axis,both?.007+.146*reach:.012)
    const list=[],d=V()
    // Roll the forward guard clear of the left thigh while gathering the borrowed hammer.
    if(!i&&c.id==='arts_forge_3')base.multiply(rot(0,0,.934*bell(t-.207,.061)))
    // For borrowed two-handed attacks the off hand owns its original sword.
    if(!both&&i){
      ideal.x+=.136
      ideal.y-=.142
      ideal.z+=c.family==='hammer'?.198:.143
      const path=axis.clone().add(V(.33,.21,.24)).normalize()
      base.premultiply(Q().setFromUnitVectors(axis,path))
      axis.copy(path)
    }
    for(const [ax,ay] of [[0,0],[-.18,0],[.18,0],[0,-.22],[0,.22],[-.48,0],[.48,0],[0,.54],[0,-.54],[s*.7,.44],[s*.63,-.46]]){
      const direction=V(ax,ay,1).normalize().applyQuaternion(base).negate()
      const q=Q().setFromUnitVectors(axis,direction).multiply(base)
      const off=palm.clone().applyQuaternion(q)
      const wingLocal=V(s*.03,-.00492,-.076).applyQuaternion(q)
      for(const x of [-.061,0,.059,.118,.196,.284]){
        for(const [y,z] of [[0,0],[0,.077],[0,.177],[.102,.033],[-.097,0],[0,-.091]]){
          if(x>.116&&z<0)continue
          const h=ideal.clone().add(V(s*x,y,z))
          const wrist=h.sub(off).sub(start).clampLength(abs(A-B)+.016,A+B-.0013).add(start)
          const anchor=wrist.clone().add(off)
          const error=anchor.clone().sub(ideal)
          const tipError=direction.clone().sub(axis).multiplyScalar(.362).add(error)
          let cost=.63*error.lengthSq()+(1.3+reach*2)*tipError.lengthSq()+.071*(ax*ax+ay*ay)
          if(!both&&i)cost+=.57*min(0,(anchor.x-start.x)*s)**2+28*min(0,anchor.z-grip.z-.04)**2
          const wing=anchor.clone().add(wingLocal)
          for(const [centre,r] of obstacles){
            d.subVectors(centre,anchor)
            const slide=clamp(d.dot(direction),-.057,.362)
            const radius=r+(slide<.065?.047:.019)
            const gap=d.addScaledVector(direction,-slide).lengthSq()
            const clearance=wing.distanceToSquared(centre)
            if(clearance<(r+.052)**2)cost+=118*(r+.052-Math.sqrt(clearance))**2
            if(gap<radius*radius)cost+=130*(radius-Math.sqrt(gap))**2
          }
          list.push({wing,both,swing,q,direction,wrist:wrist.clone(),anchor,ax,ay,error,cost})
        }
      }
    }
    list.sort((a,b)=>a.cost-b.cost)
    const answer=list.slice(0,!both&&i?231:36)
    answer.limb={s,A,B,start,old,obstacles}
    return answer
  })
}
function sequence(frames,rate){
  for(let i=1;i<frames.length;i++)for(const a of frames[i]){
    let best=Infinity
    for(const p of frames[i-1]){
      const cost=p.cost+rate(p,a)
      if(cost<best){a.last=p;best=cost}
    }
    a.cost+=best
  }
  const out=[]
  let best=frames.at(-1).reduce((a,b)=>a.cost<b.cost?a:b)
  for(let i=frames.length-1;i>=0;i--){out[i]=best;best=best.last}
  return out
}
export function plan(frames){
  const tracks=[]
  for(const i of [0,1]){
    const states=frames.map((f,t)=>{
      if(i)for(const row of f[i]){
        const other=tracks[0][t],a=other.anchor,b=row.anchor
        row.partner=other
        row.cost+=120*(min(0,other.wing.distanceTo(row.anchor)-.105)**2+min(0,row.wing.distanceTo(other.anchor)-.106)**2)
        const v=V()
        for(let j=0;j<=8;j++){
          const p=a.clone().addScaledVector(other.direction,j*.045)
          v.subVectors(p,b)
          const along=clamp(v.dot(row.direction),-.055,.362)
          const d=v.addScaledVector(row.direction,-along).length()
          row.cost+=170*min(0,d-(j<2?.093:.021)-(along<.08?.086:.021))**2
        }
      }
      if(i)f[i].sort((a,b)=>a.cost-b.cost)
      return f[i].slice(0,36)
    })
    const mid=V(),cut=V(),u=V(),v=V(),d=V()
    const best=sequence(states,(a,b)=>{
      let cost=8.1*a.error.distanceToSquared(b.error)+19*max(0,a.anchor.distanceTo(b.anchor)-.108)**2+.17*((a.ax-b.ax)**2+(a.ay-b.ay)**2)
      if(!i||a.both)return cost
      // Do not allow two safe endpoints to swap sides through one another.
      mid.copy(a.anchor).lerp(b.anchor,.5)
      cut.copy(a.partner.anchor).lerp(b.partner.anchor,.5)
      u.copy(a.direction).lerp(b.direction,.5).normalize()
      v.copy(a.partner.direction).lerp(b.partner.direction,.5).normalize()
      for(let j=0;j<10;j++){
        d.subVectors(cut,mid).addScaledVector(v,.04*j)
        const x=clamp(d.dot(u),-.062,.362)
        cost+=410*min(0,d.addScaledVector(u,-x).length()-(j<2?.095:.024)-(x<.078?.098:.024))**2
      }
      return cost
    })
    tracks.push(best)
  }
  for(const i of [0,1]){
    const arms=frames.map((frame,t)=>{
      const side=tracks[i][t],other=tracks[1-i][t]
      const {s,A,B,start,old,obstacles}=frame[i].limb
      const dir=side.wrist.clone().sub(start),d=dir.length()
      const length=(d*d+A*A-B*B)/(2*d),height=Math.sqrt(max(0,A*A-length*length))
      dir.normalize()
      const main=V(s*.8,-.71,-.66).projectOnPlane(dir).normalize()
      const axis=V().crossVectors(dir,main).normalize()
      const list=[],temp=V()
      for(let j=-15;j<=16;j++){
        const ang=j*PI/16,pole=main.clone().multiplyScalar(cos(ang)).addScaledVector(axis,sin(ang))
        const elbow=start.clone().addScaledVector(dir,length).addScaledVector(pole,height)
        const fore=side.wrist.clone().sub(elbow).normalize()
        let cost=1.25*old.distanceToSquared(elbow)+.004*ang**2
        for(const [center,r] of obstacles){
          if(center.distanceToSquared(start)<.01)continue
          cost+=18*min(0,elbow.distanceTo(center)-r-.039)**2
        }
        const points=[elbow,elbow.clone().lerp(start,.43),elbow.clone().lerp(start,.74),
          elbow.clone().lerp(side.wrist,.33),elbow.clone().lerp(side.wrist,.67),elbow.clone().lerp(side.wrist,.91)]
        for(const test of [side,other])for(const p of points){
          temp.subVectors(p,test.anchor)
          const u=clamp(temp.dot(test.direction),.057,.362)
          cost+=100*min(0,p.distanceTo(test.wing)-.097)**2
          cost+=120*min(0,temp.addScaledVector(test.direction,-u).length()-.076)**2
        }
        const forward=V(0,-1,0).applyQuaternion(side.q)
        cost+=.063*(1-fore.dot(forward))
        list.push({elbow,pole,cost,fore})
      }
      return list
    })
    const chosen=sequence(arms,(a,b)=>a.elbow.distanceToSquared(b.elbow)*2.68+a.fore.distanceToSquared(b.fore)*.27)
    for(const [t,k] of chosen.entries())tracks[i][t].pole=k.pole
  }
  return frames.map((_,j)=>tracks.map(track=>track[j]))
}
const previous=new WeakMap()
function hold(leg,pose,t,reach,orient){
  const {hand,elbow}=leg
  const q=pose.q
  reach(leg,pose.wrist,q,pose.pole)
  const bend=pos(hand).sub(pos(elbow)).normalize(),ref=previous.get(leg)
  const minimal=Q().setFromUnitVectors(hand.rest.clone().normalize().applyQuaternion(q),bend).multiply(q)
  let twist=minimal
  if(t&&ref){
    twist=Q().setFromUnitVectors(ref.axis,bend).multiply(ref.twist)
    twist.slerp(minimal,min(.24,.125/max(.0001,twist.angleTo(minimal))))
  }
  orient(elbow,twist);orient(hand,q)
  previous.set(leg,{axis:bend,twist})
}

// Six stations follow the two existing hem bones. Gold edging, silk and lining
// use the same four weights at the same physical point.
const rows=[1.011,.966,.916,.852,.766,.681,.582],cols=[.097,.038,-.015,-.067,-.117]
const seam=(p,i,k)=>p+'Panel_'+i+'_'+k
const fabric=[]
function cut(parts,bones){
  for(const p of ['Right','Left']){
    const s=p==='Right'?-1:1,first=bones.length
    for(const [i,y] of rows.entries())if(i)for(const [k,z] of cols.entries()){
      bones.push({name:seam(p,i,k),parent:p+(i<4?'Tail':'Hem'),head:[s*(.145+.24*(1-y)),y,z]})
    }
    const at=(i,k)=>!i?1:first+(i-1)*cols.length+k
    const samples=[]
    for(const {name,xyz,joints,weights} of parts)if(name.startsWith(p+'Tail_')){
      for(let n=0;n<xyz.length/3;n++){
        const x=xyz[3*n],y=xyz[3*n+1],z=xyz[3*n+2]
        if(y>=rows[0]){joints.set([1,0,0,0],4*n);weights.set([1,0,0,0],4*n);continue}
        const i=clamp(rows.findLastIndex(a=>a>=y),0,rows.length-2)
        const k=clamp(cols.findLastIndex(a=>a>=z),0,cols.length-2)
        const fy=clamp((y-rows[i])/(rows[i+1]-rows[i])),fz=clamp((z-cols[k])/(cols[k+1]-cols[k]))
        const joint=[at(i,k),at(i,k+1),at(i+1,k),at(i+1,k+1)]
        const w=[i?(1-fy)*(1-fz):1-fy,i?(1-fy)*fz:0,fy*(1-fz),fy*fz]
        joints.set(joint,4*n);weights.set(w,4*n)
        if(n%6===0&&y<1.001&&/Brocade|Lining/.test(name))samples.push({point:V(x,y,z),w,joint})
      }
    }
    fabric.push({p,s,samples,first})
  }
}
function flare(b,legs,hip,fighting=false){
  const objects=Object.values(b)
  hip.updateWorldMatrix(true,true)
  const inv=hip.matrixWorld.clone().invert()
  const temp=V(),v=V(),near=V(),q=V()
  const local=o=>pos(o).applyMatrix4(inv)
  for(const {p,s,samples,first} of fabric){
    const {thigh,shin,foot}=legs[+(s>0)]
    const a=local(thigh),m=local(shin),e=local(foot)
    const lines=[new T.Line3(a,m),new T.Line3(m,e)]
    const mats={}
    const count=(rows.length-1)*cols.length
    const offset=new Float32Array(count)
    for(const {point,w,joint} of samples){
      v.set(0,0,0)
      for(let j=0;j<4;j++)if(w[j]){
        const id=joint[j],o=objects[id]
        const mat=mats[id]??=inv.clone().multiply(o.matrixWorld).multiply(new T.Matrix4().makeTranslation(-o.bind.x,-o.bind.y,-o.bind.z))
        v.addScaledVector(temp.copy(point).applyMatrix4(mat),w[j])
      }
      let push=0
      for(const [i,line] of lines.entries()){
        const u=line.closestPointToPointParameter(v,true)
        if(!i&&u<.094)continue
        line.at(u,near)
        const r=(i?lerp(.053,.042,u):lerp(.084,.057,u))+.011
        const d=(v.z-near.z)**2+(v.y-near.y)**2
        if(d<r*r)push=max(push,s*(near.x-v.x)+Math.sqrt(r*r-d))
      }
      // Front and rear breadth can change without flattening the piping.
      push*=fighting?fade(v.y,.057,.004):fade(v.y,.03,-.029)
      point.shift=v.clone()
      // The scabbard is carried behind the skirt.
      for(let j=0;j<4;j++)if(w[j]>.035){
        const ix=joint[j]-first
        offset[ix]=max(offset[ix],push)
      }
    }
    const touch=new Float32Array(count)
    // Keep a continuous route in front of the scabbard, including the return at the back.
    for(const {point,w,joint} of samples){
      const p=point.shift
      if(p.y<-.165)continue
      const along=(.0669-p.y)/.731
      const axis=.1746+.177*along,z=-.0463-.662*along
      if(p.z>z+.059||abs(p.x)<axis-.11)continue
      for(let j=0;j<4;j++)if(w[j]>.024){
        const k=joint[j]-first
        if(k<0)continue
        const dx=s*p.x+offset[k]-axis
        if(fighting?(dx<-.092||dx>.092):(dx<-.069||dx>.078))continue
        const a=fade(p.y,.066,.027)
        touch[k]=max(touch[k],max(0,z+.051-p.z)*a)
      }
    }
    for(const [i,y] of rows.entries())if(i)for(let k=0;k<cols.length;k++){
      const o=b[seam(p,i,k)],j=(i-1)*cols.length+k
      let d=offset[j]
      for(const delta of [-1,1]){
        if(offset[j+delta*cols.length])d=max(d,.66*offset[j+delta*cols.length])
        if(cols[k+delta])d=max(d,.57*offset[j+delta])
      }
      let f=touch[j]
      for(const step of [-1,1]){
        if(touch[j+step*cols.length])f=max(f,.57*touch[j+step*cols.length])
        if(cols[k+step])f=max(f,.42*touch[j+step])
      }
      o.position.add(q.set(s*(d+(fighting?.895:.36)*f+(fighting?.011:0)*fade(y,.986,.926)*fade(cols[k],-.025,-.091)),0,f).applyQuaternion(ori(hip)).applyQuaternion(ori(o.parent).invert()))
    }
  }
}

// E01 shows a small right canine. Register it on the same UV grid as the smiling lip.
function smile(parts,bones,materials){
  const p=parts.find(p=>p.name===role.face)
  const id=bones.findIndex(o=>o.name==='Head')
  function patch(name,color,coords,tri){
    const mat=materials.push({name,color,metal:0,rough:.51})-1
    const xyz=[],joints=[],weights=[],delta=[]
    for(const [u,v,d] of coords){
      const j=(v*177+u)*3
      xyz.push(p.xyz[j],p.xyz[j+1],p.xyz[j+2]+d*.001)
      delta.push(...p.shapes.Smirk.slice(j,j+3))
      joints.push(id,0,0,0);weights.push(1,0,0,0)
    }
    parts.push({name,mat,group:'01 Face',xyz:Float32Array.from(xyz),joints:Uint16Array.from(joints),
      weights:Float32Array.from(weights),tri:Uint32Array.from(tri),shapes:{Smirk:Float32Array.from(delta)}})
  }
  const slit=[],faces=[]
  for(let j=62;j<=114;j++){
    const high=j<69||j>107?37:36,low=j<68||j>108?36:j<77||j>99?33:34
    slit.push([j,high,.32],[j,low,.36])
    const k=slit.length-2
    if(k)faces.push(k-2,k-1,k,k,k-1,k+1)
  }
  patch('Face_Lip', [.187,.024,.033],slit,faces)
  patch('Face_Canine',[.985,.825,.732],[[69,36,.74],[74,36,.76],[73,34,.93],[72,32,.91],[70,34,.92],[72,35,1.13]],
    [0,4,5,4,3,5,3,2,5,2,1,5,1,0,5])
}

// Measure the smallest outward swing that clears the seated hilt. Work in
// pelvis coordinates so the same heel, spine and wrist channels stay intact.
export function abduction({b,parts,hip,legs}){
  const order=Object.values(b),relative=hip.matrixWorld.clone()
  hip.updateWorldMatrix(true,true)
  relative.copy(hip.matrixWorld).invert()
  const matrices=order.map(o=>relative.clone().multiply(o.matrixWorld).multiply(new T.Matrix4().makeTranslation(-o.bind.x,-o.bind.y,-o.bind.z)))
  const local=o=>pos(o).applyMatrix4(relative),v=V(),p=V(),tmp=V()
  return legs.map(({i,s,arm,hand})=>{
    const prefix=i?'Left':'Right',start=local(arm),wrist=local(hand)
    const {q,seat}=sheath(s)
    const axis=V(0,1,0).applyQuaternion(q)
    const list=[]
    for(const m of parts)if(m.name.startsWith(prefix)&&/Sleeve_(Brocade|Brass|Cordovan)|Palm_Blush/.test(m.name)){
      const palm=!!m.shapes.Relaxed
      for(let k=0;k<m.xyz.length/3;k+=6){
        tmp.fromArray(m.xyz,k*3)
        if(palm)tmp.add(v.fromArray(m.shapes.Relaxed,k*3))
        p.set(0,0,0)
        for(let n=k*4;n<k*4+4;n++)if(m.weights[n])p.addScaledVector(v.copy(tmp).applyMatrix4(matrices[m.joints[n]]),m.weights[n])
        if(p.distanceToSquared(seat)<.23*.23)list.push({p:p.clone().sub(palm?wrist:start),palm})
      }
    }
    const shift=V(),turn=Q()
    for(let n=0;n<=24;n++){
      const a=n*.008
      turn.setFromAxisAngle(Z,s*a)
      shift.copy(wrist).sub(start).applyQuaternion(turn).add(start)
      if(list.every(o=>{
        if(o.palm)p.copy(o.p).add(shift)
        else p.copy(o.p).applyQuaternion(turn).add(start)
        p.sub(seat)
        const along=clamp(p.dot(axis),-.066,.328)
        const radius=along>.024&&along<.077?.041:along<.024?.016:.021
        return p.addScaledVector(axis,-along).lengthSq()>(radius+.006)**2
      }))return a
    }
    return .195
  })
}
