import * as T from '../../../../../dist/vendor/three.js'
export const role={"name":"Tsubaki","cn":"椿","id":"tsubaki","weapon":"返棘","family":"whip","core":["Pelvis","Spine","Ribs","Neck","Head"],"limbs":[["RightThigh","RightKnee","RightFoot","RightArm","RightElbow","RightHand"],["LeftThigh","LeftKnee","LeftFoot","LeftArm","LeftElbow","LeftHand"]],"bootYaw":[0.25,-0.307],"face":"Face_Wine_eyes","skin":"Figure_Complexion","chin":1.58,"eye":1.66,"portrait":1.65,"base":1.43,"height":1.79,"hero":"coil_09","signature":"一圈归掌","grip":["RightHand"],"offset":[-0.0408,-0.0835,0.0317],"dir":[0.167,-0.798,0.579],"tip":[0,0.1324,0],"bottom":[0,-0.091,0],"ink":"#722b47","accent":"#b77c52","art":"tsubaki-front.png","sheet":"tsubaki-sheet.jpg","original":"model/Tsubaki.glb","type":"八股长鞭","tagline":"回环流 · 一圈归掌","gaze":0.889,"frame":1.996,"artFrame":[1.85,1.233],"clipWidth":2.34,"gestureTime":2.33,"attackHeight":2.36,"headFrame":0.42,"headLift":0.073,"handFrame":0.358,"mark":[0,1.17,2.9]}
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
// Independent front, back and diagonal pleats. Line the silk and gold thread on one control cage.
const hemRows=[1.08,.975,.851,.716,.571,.439,.282,.159],cuts=12
const sector=i=>V(sin(i*2*PI/cuts),0,cos(i*2*PI/cuts))
const tag=(i,k)=>'Gore_'+i+'_'+k
function panels(parts,bones){
  const start=bones.length,skirt=bones.findIndex(b=>b.name==='Hem')
  for(const [i,y] of hemRows.entries())if(i)for(let k=0;k<cuts;k++){
    const v=sector(k).multiplyScalar(.19+(.96-y)*.13)
    bones.push({name:tag(i,k),parent:'Hem',head:[v.x,y,v.z]})
  }
  const at=(i,k)=>i?start+(i-1)*cuts+k%cuts:skirt
  for(const {name,xyz,joints,weights} of parts)if(/^Skirt|^Turnback/.test(name)){
    for(let j=0;j<xyz.length/3;j++){
      const x=xyz[3*j],y=xyz[3*j+1],z=xyz[3*j+2]
      if(y>=hemRows[0])continue
      const i=hemRows.findLastIndex(v=>v>y&&v>hemRows.at(-1))
      const a=cuts*(1+Math.atan2(x,z)/(PI*2)),k=Math.floor(a),s=a-k
      const t=clamp((y-hemRows[i])/(hemRows[i+1]-hemRows[i]))
      joints.set([at(i,k),at(i,k+1),at(i+1,k),at(i+1,k+1)],4*j)
      weights.set([i?(1-s)*(1-t):1-t,i?s*(1-t):0,(1-s)*t,s*t],4*j)
    }
  }
}
function drape(b,legs,hip){
  const root=b.Hem,balls=[],up=V(0,1,0)
  root.quaternion.setFromUnitVectors(up,up.clone().applyQuaternion(ori(hip).invert()))
  root.position.copy(V(0,-.03,0)).add(V(0,0,-.1).applyQuaternion(root.quaternion))
  let highest=.32
  for(const {thigh,shin,foot} of legs){
    const [a,m,e]=[thigh,shin,foot].map(j=>root.worldToLocal(pos(j)).sub(V(0,0,.1)))
    highest=min(highest,-m.y)
    for(let j=0;j<=16;j++){
      const u=j/16
      balls.push([a.clone().lerp(m,u),lerp(.083,.059,u)],[m.clone().lerp(e,u),lerp(.058,.056,u)])
    }
    for(const u of [.02,.08,.14,.19])balls.push([root.worldToLocal(foot.localToWorld(V(0,-.082,u))).sub(V(0,0,.1)),.065])
  }
  // Project the leg capsules onto horizontal planes. The rim leads the knee at deep lunges.
  const bend=fade(highest,.315,.082)
  const normals=Array.from({length:cuts*2},(_,i)=>sector(i*.5))
  for(const [i,y] of hemRows.entries())if(i){
    const r=.174+.118*(.95-y),depth=.123+.088*(.95-y)
    const rise=bend*[0,.022,.037,.054,.078,.092,.111,.136][i]+max(0,.88-hip.position.y)*fade(y,.77,.16)
    const d=1.076-y-rise,margin=.011+.009*i/6
    const plane=normals.map(n=>{
      let h=Math.hypot(n.x*r,n.z*depth)
      for(const [v,a] of balls){
        const radius=a+margin+.009
        const reach=n.dot(v)+radius+.016*fade(d,.005,.144)
        if(reach<=h)continue
        const dz=max(.05,.116-v.y-radius*.94)
        h=max(h,(.098+(reach-.098)*min(1,d/dz)-.212*max(0,d-dz)))
      }
      return h
    })
    for(let k=0;k<cuts;k++){
      const j=b[tag(i,k)],n=normals[2*k]
      let target=0
      for(const step of [-1,0,1]){
        const ray=normals[(2*k+step+normals.length)%normals.length]
        let hit=1
        for(const [u,p] of normals.entries())if(p.dot(ray)>.1)hit=min(hit,plane[u]/p.dot(ray))
        const base=1/Math.hypot(ray.x/r,ray.z/depth)
        target=max(target,hit+.007*fade(hit-base,0,.025))
      }
      const delta=max(0,target-1/Math.hypot(n.x/r,n.z/depth))*(i===1?.74+.16*fade(highest,.187,.068):1)
      j.position.copy(j.rest).addScaledVector(n,delta)
      j.position.y+=rise
    }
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
    // Relieve the horizontal shelf at the occiput before widening the jaw.
    if(n===role.face)deform(p,(x,y,z)=>{
      const lower=fade(y,166.84,163.91),slope=bell(z+4.63,4.03)*fade(z,1.7,-2.5)
      const rim=fade(abs(x),6.55,4.48)
      return [x,y-lower*slope*(1.34+.84*rim),z-.27*lower*fade(z,-2,-4.5)]
    })
    if(/^(01|02|03)/.test(p.group)||/Sleeve_Blush/.test(n))deform(p,(x,y,z)=>{
      const w=upper(y),f=fade(z,0,4),a=abs(x)
      const cheek=bell(y-chin-3.5,2.6),dome=fade(y,eye+1,crown-1)
      const jaw=bell(y-chin-1.4,1.24)
      let dx=x*(.009*w+f*cheek*widen+.023*dome+.028*jaw)
      let dy=w*raise+dome*.17
      let dz=lead*w-occiput*fade(z,-4,-9)*bell(y-eye-1.2,5.6)
      if(face.test(n)){
        const near=bell(a,2.55),lip=bell(y-lips,.63),orbit=bell(a-3.45,1.87)
        dz+=f*(.205*near*jaw+.096*near*lip+.09*bell(y-lips-.16,.18)*near
          -.105*orbit*bell(y-eye,1.12)+.205*orbit*bell(y-eye-1.55,.75)+.065*orbit*bell(y-eye,.56)
          +.146*bell(a-4.4,1.85)*cheek-.08*bell(y-lips-.85,.29)*near)
        dy+=f*(.087*orbit*bell(y-eye,.92)+.07*bell(a-4.8,1.35)*bell(y-eye,1.55))
        if(/Ear|Stud|Teardrop|Face_(Honey$|Peach|Porcelain|Burnished)/.test(n))dz+=.24
      }
      if(n===role.skin)dy+=.67*fade(y,160,164)
      if(n===role.skin)dz-=.35*fade(z,-.1,-3.8)*bell(y-chin+4,5)
      if(hair.test(n)){dx+=x*hairVolume(y,z);dz-=.14*dome}
      return [x+dx,y+dy,z+dz]
    })
    if(/(Sleeve|Boot)/.test(n)&&p.rgb){
      for(let i=0;i<p.rgb.length;i++)p.rgb[i]*=.96+.035*cos(2.6*p.xyz[i-i%3+1]*100)
    }
  }
  tailor(parts,bones,materials)
}
const profile=[158.05,166.27,177.67,161.14,.044,-.35,1.28,.48]
const face=/^Face|^Lid|^Ear|^Stud|^Teardrop/,hair=/^Scalp|^Coiffure|^Temples|^Fray|^Chignon|^Calyx|^Sepals|^Winter|^Filaments|^Pollen|^Pins/
const hands=/Grip|Cup|Wrist/,weapon=/^Kaeritoge/
const hairVolume=(y,z)=>.052*bell(y-166,8)
function tailor(parts,bones,materials){
  materials.find(m=>m.name==="Ivory").color=[1,.925,.86]
  panels(parts,bones)
  for(const p of parts){
    if(/^Winter_rose/.test(p.name))deform(p,(x,y,z)=>[x+.089*(x-9),y+.089*(y-171),z+.48])
    if(/Chignon|Coiffure|Fray/.test(p.name))deform(p,(x,y,z)=>{
      const bun=fade(x,2,8)*fade(z,-3,-9)*bell(y-160,5.2)
      return [x+1.04*bun,y-.81*bun,z-.53*bun]
    })
    if(/^Keeper/.test(p.name))deform(p,(x,y,z)=>[x-1.15*fade(y,109,96),y,z+.38*fade(y,109,96)])
  }
}
let cord
export function finish({original,b,legs,hip,arm,t,phase,morph,c,src,orient,origin}){
  const [r,l]=legs,axis=V(...role.dir).normalize()
  if(!cord){
    // The same guide and arclength solve as dist/tsubaki.js, bound to the full 161-joint braid.
    origin.userData={axis:axis.toArray(),outlet:V(...role.offset).addScaledVector(axis,.1324).toArray(),length:3.81031847}
    origin.updateMatrixWorld(true)
    cord=kaeritoge(origin,r.hand,l.hand)
  }
  if(original)return
  drape(b,legs,hip)
  const swing=c?sin(t*4):sin(phase*2*PI),release=src?.g.weight||0
  b.Pendant.rotation.z=.063*swing
  b.Obijime.rotation.x=-.072-.088*swing
  b.RightTendril.rotation.set(-.069+.05*swing,.026,.037*swing)
  b.LeftTendril.rotation.set(-.069-.05*swing,-.026,-.037*swing)
  const free=fade(release,.228,.85)
  for(const h of legs){
    const p=pos(h.hand),s=h.s
    const guard=V(s*max(c?.309:(s>0?.292+.05*fade(p.z,.17,-.06):.234),s*p.x),p.y,c?max(.20,p.z):p.z)
    if(c){
      guard.lerp(p,free)
      if(s<0){
        const near=fade(abs(p.x),.39,.12)
        guard.y=max(guard.y,hip.position.y+.137)
        guard.z=max(guard.z,.074+near*.335*fade(p.y-hip.position.y,.62,.24))
      }
    }
    if(s>0&&c&&free<1){
      const shoulder=ori(h.arm),fore=ori(h.elbow)
      const row=pos(h.arm),outside=fade(row.z,.08,.183)
      const turn=fade(row.z,.204,.313)
      const pole=pos(h.elbow).sub(row).normalize().multiplyScalar(.52).add(V(-.32,-.86,-.56+.45*outside)).lerp(V(-.34,-.88,-1.16),turn)
      arm(h,V(.383-.036*turn,max(hip.position.y+.176,p.y),lerp(.146-.043*outside,.249,turn)),Q(),pole)
      orient(h.arm,ori(h.arm).slerp(shoulder,free))
      orient(h.elbow,ori(h.elbow).slerp(fore,free))
      continue
    }
    const start=pos(h.arm),u=p.clone().sub(start),v=guard.clone().sub(start)
    if(u.distanceToSquared(v)>.000001){
      const change=Q().setFromUnitVectors(u.normalize(),v.normalize())
      orient(h.arm,Q().slerp(change,min(1,.32/max(.001,Q().angleTo(change)))).multiply(ori(h.arm)))
      if(c&&pos(h.hand).distanceTo(guard)>.016){
        const from=pos(h.elbow)
        const fix=Q().setFromUnitVectors(pos(h.hand).sub(from).normalize(),guard.sub(from).normalize())
        orient(h.elbow,Q().slerp(fix,min(1,.68/max(.001,Q().angleTo(fix)))).multiply(ori(h.elbow)))
      }
    }
  }
  if(c){
    const upper=pos(r.elbow).sub(pos(r.arm)).normalize(),fore=pos(r.hand).sub(pos(r.elbow)).normalize()
    if(upper.dot(fore)<-.724){
      const dir=fore.clone().addScaledVector(upper,-upper.dot(fore))
      if(dir.length()<.22)dir.z+=.45
      dir.setLength(.708).addScaledVector(upper,-.706).normalize()
      orient(r.elbow,Q().setFromUnitVectors(fore,dir).multiply(ori(r.elbow)))
    }
  }
  if(c){
    // The backhand of 摘蕊 passes the inside of the left forearm.
    const hand=pos(r.hand),cross=free*fade(hand.x,-.17,.01)*fade(hand.z,.475,.29)*fade(hand.distanceTo(pos(l.hand)),.392,.246)
    if(cross>0){
      const shoulder=ori(l.arm),fore=ori(l.elbow)
      arm(l,V(.352,hip.position.y+.122,.125),Q(),V(.67,-.783,-1.1))
      orient(l.arm,shoulder.slerp(ori(l.arm),cross))
      orient(l.elbow,fore.slerp(ori(l.elbow),cross))
    }
  }
  const reach=pos(r.hand)
  const low=fade(reach.y-hip.position.y,.338,.154)*fade(hip.position.y,.83,.715)
  const base=V(.041-.382*low,-.756+.46*low,.651+.34*low)
  if(!c)base.lerp(V(-.02,-.36,.95),fade(pos(r.hand).z,.3,-.16)).normalize()
  const aim=V(0,0,1).applyQuaternion(r.srcHand)
  aim.z=max(aim.z,.11+.635*low)
  const end=base.lerp(aim.normalize(),free*(1-low*.7)).normalize()
  const basis=(u,v)=>Q().setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,V().crossVectors(u,v))).normalize()
  const lock=basis(centre.clone().projectOnPlane(axis).normalize(),axis).invert()
  const armDir=pos(r.hand).sub(pos(r.elbow)).normalize()
  const tangent=armDir.clone().add(V(-.46,0,0)).projectOnPlane(end).normalize()
  const target=basis(tangent,end).multiply(lock)
  const rel=ori(r.elbow).invert().multiply(target)
  if(c&&t)rel.copy(cord.prev).rotateTowards(ori(r.elbow).invert().multiply(target),.627)
  // The flower must remain outside the sleeve, including the short roll between keys.
  const bud=centre.clone().addScaledVector(axis,-.07).normalize().applyQuaternion(rel)
  if(bud.y>-.318){
    const safe=V(bud.x,0,bud.z).setLength(.9481);safe.y=-.318
    rel.premultiply(Q().setFromUnitVectors(bud,safe.normalize()))
  }
  r.hand.quaternion.copy(rel);cord.prev=rel
  const palm=pos(l.hand).sub(pos(l.elbow)).normalize()
  const y=V(.969,.041,.146)
  if(!c)y.z-=.13*fade(pos(l.hand).z,.23,-.11)
  if(c)y.lerp(palm,free*.74)
  y.x=max(.46,y.x);y.normalize()
  const z=V(0,1,.225+.32*free).normalize()
  const x=V().crossVectors(y,z).normalize()
  const support=ori(l.elbow).invert().multiply(basis(x,y))
  if(c&&t)l.hand.quaternion.copy(cord.open).rotateTowards(support,.604)
  else l.hand.quaternion.copy(support)
  cord.open=l.hand.quaternion.clone()

  for(const n of ['LeftCup_Skin','LeftCup_Nacre'])morph[n][0]=release
  const curve=src?.curve.map(p=>p.clone().sub(src.at).applyQuaternion(src.facing.clone().invert()))
  cord.bend(t,release,src?.g,curve,src?.at.y||0)
}
const tau=2*PI
// Parallel transport and release envelope from main's kaeritoge().

function kaeritoge(model,right,left){
  const joints=model.getObjectByName('KaeritogeCurve').children,n=joints.length-1

  const {axis,outlet,length}=model.userData
  const L=joints.map(j=>left.worldToLocal(j.getWorldPosition(V())))
  const base=joints.map(()=>V()),wave=joints.map(()=>V()),points=joints.map(()=>V())
  const a=V(),d=V(),tmp=V(),prev=V(),x=V(),y=V(),z=V(),q=Q(),matrix=new T.Matrix4()
  const r=new T.Matrix4(),l=new T.Matrix4(),inv=new T.Matrix4()
  let ground=0
  function fit(k){
    let total=0
    for(let i=0;i<=n;i++){
      const v=points[i].copy(base[i]).addScaledVector(wave[i],k)
      v.y=Math.max(ground,v.y)
      if(i)total+=v.distanceTo(points[i-1])
    }
    return total
  }
  // Minimum separation between independent segments. Keep the socket, its
  // tangent and the timed tip fixed while easing the neighbouring stations.
  function separate(p=joints.map(o=>o.position),pair=false){
    let changed=false
    const u=V(),v=V(),ray=new T.Ray(),end=new T.Line3(),delta=V()
    function push(i,f){
      for(let j=max(3,Math.floor(i)-5);j<=min(n-1,i+5);j++)
        p[j].addScaledVector(delta,f*bell(j-i,2.68))
    }
    for(let step=0;step<(pair?3:7);step++){
      let change=0
      if(!pair)for(let i=2;i<n;i++){
        const before=u.subVectors(p[i],p[i-1]),after=v.subVectors(p[i+1],p[i])
        if(before.dot(after)<.59*before.length()*after.length()){
          p[i].lerp(delta.lerpVectors(p[i-1],p[i+1],.5),.65)
          change++
        }
      }
      for(let i=0;i<n-3;i++){
        ray.origin.copy(p[i]);ray.direction.subVectors(p[i+1],p[i])
        const len=ray.direction.length()
        ray.direction.normalize()
        for(let j=i+3;j<n;j++){
          if(p[i].distanceToSquared(p[j])>.0081)continue
          ray.distanceSqToSegment(p[j],p[j+1],u,v)
          if(u.distanceTo(p[i])>len){
            u.copy(p[i+1]);end.set(p[j],p[j+1]).closestPointToPoint(u,true,v)
          }
          const size=radius(i)+radius(j)+(pair?.0024:.0035),gap=delta.subVectors(u,v).length()
          if(gap>=size-.0002)continue
          const a=i+u.distanceTo(p[i])/max(.0001,len),b=j+v.distanceTo(p[j])/max(.0001,p[j].distanceTo(p[j+1]))
          delta.setLength(size-gap)
          push(a,b>n-.9?1:.56);push(b,a<3?-.98:-.56)
          change++
        }
      }
      if(!change)break
      changed=true
    }
    return changed
  }

  function bend(t,release,g,curve,liftY){
    right.updateWorldMatrix(true,false);left.updateWorldMatrix(true,false)
    inv.copy(model.matrixWorld).invert()
    r.multiplyMatrices(inv,right.matrixWorld);l.multiplyMatrices(inv,left.matrixWorld)
    a.fromArray(outlet).applyMatrix4(r)
    d.fromArray(axis).transformDirection(r)
    ground=.025-liftY
    const turn=(t+2)*3.8+(g?.x||0)*2.63
    // Lift the turns off the palm (+Z) and slide them past the fingers (+Y)
    // before uncoiling. Reverse the same path for the catch.
    const uncoil=fade(release,.15,.975),toss=fade(release,.13,.31)*(1-uncoil)
    const slide=.115*fade(release,0,.147),lift=.111*fade(release,0,.083)
    for(let i=53;i<=n;i++){
      const s=L[i]
      base[i].set(s.x,s.y+slide-.013*bell(i-53,2.9),s.z+lift).applyMatrix4(l)
    }
    base[0].copy(a)
    for(let i=1;i<3;i++)base[i].copy(a).addScaledVector(d,i*length/n)
    const start=base[2],stop=base[53],front=.53+.078*fade(stop.z,.26,-.07)+.08*fade(start.z,.41,.56)
    const lead=new T.CatmullRomCurve3([
      start,start.clone().addScaledVector(d,.083),
      V(min(-.309,start.x-.037),start.y-.084,max(start.z+.111,front-.09)),
      V(-.152,(start.y+stop.y)/2-.043,front+.045),
      V(.144,stop.y-.064,front+.029),
      V(max(.364,stop.x+.007),stop.y-.052,max(stop.z+.1,front-.067)),
      V(.184,-.032+slide,-.133+lift).applyMatrix4(l),stop
    ])
    for(let i=3;i<53;i++)lead.getPoint((i-2)/51,base[i])
    // Shorten both hanging turns along the palm normal on rear arm swings.
    // Leave all three contact patches and the ivory fall undisturbed.
    const turns=base.slice(53).map(v=>v.clone())
    const normal=V(0,0,1).transformDirection(l)
    function drawUp(amount){
      for(let i=53;i<=145;i++)base[i].copy(turns[i-53]).addScaledVector(normal,max(0,-L[i].z-.042)*amount)
    }
    if(fit(0)>length-.106){
      let a=0,b=.78
      for(let i=0;i<10;i++){
        const s=(a+b)/2;drawUp(s)
        if(fit(0)>length-.106)a=s;else b=s
      }
    }
    for(let i=0;i<=n;i++){
      const f=i/n,p=base[i],w=wave[i]
      const arch=i>2&&i<53?sin(PI*(i-2)/51):0
      w.set(0,-arch*arch,0)
      if(i>2&&release){
        const u=(i-2)/(n-2),k=sin(PI*u),j=min(39,Math.floor(40*u)),theta=tau*u+turn
        const aim=curve[j].clone().lerp(curve[j+1],u*40-j)
        aim.addScaledVector(tmp.subVectors(start,curve[0]),1-u)
        const guide=start.clone().lerp(curve[40],u)
        aim.lerp(guide,.17)
        aim.z=max(aim.z,.533*fade(abs(aim.x),.79,.22)*fade(aim.y,2.16,1.88)*fade(u,0,.14))
        aim.lerp(tmp.copy(start).addScaledVector(d,(i-2)*length/n),fade(i,20,3))
        p.lerp(aim,uncoil)
        p.addScaledVector(tmp.set(.132,.157,.211),toss*fade(f,.21,.39))
        w.lerp(tmp.set(.74*sin(theta),.59*cos(theta),.75).multiplyScalar(k*fade(i,2,18)),uncoil)
      }
    }
    // On the return strand the tip must pass outside the forward knee.
    if(uncoil>.001&&uncoil<1)for(let i=109;i<=n;i++){
      const p=base[i],side=fade(abs(p.x),.51,.256)
      p.z+=max(0,.816-p.z)*fade(i,109,141)*side*fade(p.y,1.12,.865)*fade(uncoil,0,.16)*fade(uncoil,1,.86)
    }
    let low=0,high=1.88
    if(fit(0)>length){

      const outer=base.map(v=>v.clone())
      const smooth=base.map((v,i)=>i<3?v.clone():base[2].clone().lerp(base[n],(i-2)/(n-2)))
      let a=0,b=1
      for(let j=0;j<14;j++){
        const f=(a+b)/2
        for(let i=3;i<n;i++)base[i].lerpVectors(outer[i],smooth[i],f)
        if(fit(0)>length)a=f;else b=f
      }
    }
    for(let i=0;i<17;i++){
      const mid=(low+high)/2
      if(fit(mid)<length)low=mid
      else high=mid
    }
    // Equal arc-length stations and parallel transport keep the plaits from twisting.
    const step=fit((low+high)/2)/n
    let j=1,at=0
    for(let i=0;i<=n;i++){
      let h=points[j].distanceTo(points[j-1])
      while(at+h<i*step&&j<n){at+=h;j++;h=points[j].distanceTo(points[j-1])}
      joints[i].position.lerpVectors(points[j-1],points[j],clamp((i*step-at)/Math.max(h,1e-8)))
    }
    if(release>.04)separate()
    if(uncoil>.075){
      // Restore any length consumed by rounding a tight bend. Scale only
      // the distance to the chord, locking the first two stations and the tip.
      const p=joints.map(o=>o.position)
      for(let i=0;i<=n;i++){
        base[i].copy(p[i])
        wave[i].subVectors(p[i],tmp.lerpVectors(p[2],p[n],(i-2)/(n-2))).multiplyScalar(fade(i,3,18))
      }
      let a=-.092,b=.16
      for(let i=0;i<14;i++){
        const k=(a+b)/2
        if(fit(k)<length+.006)a=k;else b=k
      }
      const step=fit((a+b)/2)/n
      let j=1,total=0
      for(let i=1;i<n;i++){
        let h=points[j].distanceTo(points[j-1])
        while(total+h<i*step&&j<n){total+=h;j++;h=points[j].distanceTo(points[j-1])}
        p[i].lerpVectors(points[j-1],points[j],clamp((i*step-total)/max(h,1e-8)))
      }
      separate()
    }
    if(uncoil>.035&&uncoil<.965){
      // A tight return can absorb more of the wave than one resampling pass.
      for(let i=0;i<=n;i++){
        base[i].copy(joints[i].position)
        wave[i].subVectors(base[i],tmp.lerpVectors(base[2],base[n],(i-2)/(n-2))).multiplyScalar(fade(i,3,18))
      }
      if(fit(0)<length-.012){
        let a=0,b=.235
        for(let j=0;j<13;j++){const mid=(a+b)/2;if(fit(mid)<length)a=mid;else b=mid}
        for(let i=3;i<n;i++)joints[i].position.copy(points[i])
      }
    }
    prev.copy(d);x.set(-.798,-.167,0).transformDirection(r)
    for(let i=0;i<=n;i++){
      if(!i)y.copy(d)
      else y.subVectors(joints[Math.min(n,i+1)].position,joints[i-1].position).normalize()
      x.applyQuaternion(q.setFromUnitVectors(prev,y)).projectOnPlane(y).normalize()
      z.crossVectors(x,y)
      joints[i].quaternion.setFromRotationMatrix(matrix.makeBasis(x,y,z)).normalize()
      prev.copy(y)
    }
  }
  function between(p,carry,palm,liftY){
    ground=.025-liftY
    palm.updateWorldMatrix(true,false)
    const local=palm.matrixWorld.clone().invert()
    const tip=p[n].clone(),start=p[2].clone()
    function avoid(){
      if(!carry)separate()
      for(let i=3;i<n;i++){
        const pt=p[i]
        pt.y=max(ground,pt.y)
        if(carry&&pt.distanceToSquared(pos(palm))<.042){
          tmp.copy(pt).applyMatrix4(local)
          // Maintain the same arch above each of the three lines crossing the palm.
          if(tmp.y>-.019&&tmp.y<.159&&abs(tmp.x)<.082&&tmp.z>-.018){
            let height=-1,best=1
            for(const k of [57,58,59,60,61,62,63,64,65,94,95,96,97,98,99,100,101,102,103,135,136,137,138,139,140,141,142,143,144]){
              const u=L[k],d=sq(tmp.x-u.x)+sq(tmp.y-u.y)
              if(d<best){best=d;height=u.z}
            }
            if(best<.00045&&tmp.z<height+.002){
              tmp.z=height+.002
              pt.copy(tmp).applyMatrix4(palm.matrixWorld)
            }
          }
        }
      }
    }
    avoid()
    for(let it=0;it<2;it++){
      for(let i=0;i<=n;i++){
        base[i].copy(p[i])
        const f=(i-2)/(n-2)
        wave[i].subVectors(p[i],tmp.lerpVectors(start,tip,f)).multiplyScalar(fade(i,2,17))
        if(carry)wave[i].set(0,-sq(sin(PI*clamp((i-2)/47))),0)
      }
      let low=0,high=carry?.43:1
      if(fit(0)>length-.002)break
      for(let i=0;i<12;i++){
        const k=(low+high)/2
        if(fit(k)<length)low=k;else high=k
      }
      for(let i=3;i<n;i++)p[i].copy(points[i])
      avoid()
    }
  }
  // Resolve crossings that exist only in the linear interpolation of two
  // stations. Move the neighbouring samples together, never either endpoint.
  function relax(frames){
    const q=frames.map(row=>row.p),mid=q[0].map(()=>V())
    const prev=mid.map(()=>V()),d=V()
    function adjust(row){
      const p=row.p
      let len=0
      for(let i=1;i<=n;i++)len+=p[i].distanceTo(p[i-1])
      if(abs(length-len)<.015)return
      for(let i=0;i<=n;i++){
        base[i].copy(p[i])
        wave[i].subVectors(p[i],tmp.lerpVectors(p[2],p[n],(i-2)/(n-2))).multiplyScalar(fade(i,3,23))
      }
      ground=.025-row.height
      let a=-.1,b=.145
      for(let j=0;j<11;j++){const k=(a+b)/2;if(fit(k)<length+.009)a=k;else b=k}
      for(let i=3;i<n;i++)p[i].copy(points[i])
    }
    for(const row of frames)if(row.row==null)adjust(row)
    let candidates=[]
    for(let j=1;j<q.length;j++)candidates.push(j)
    for(let sweep=0;sweep<55;sweep++){
      const active=new Set(),next=new Set()
      for(const j of candidates)for(const u of [.5,.25,.75]){
        const a=q[j-1],b=q[j]
        for(let i=0;i<=n;i++)prev[i].copy(mid[i].lerpVectors(a[i],b[i],u))
        if(!separate(mid,true))continue
        for(let i=3;i<n;i++){
          d.subVectors(mid[i],prev[i])
          if(d.lengthSq()<1e-11)continue
          a[i].addScaledVector(d,.64*(1-u)/(sq(1-u)+sq(u)));b[i].addScaledVector(d,.64*u/(sq(1-u)+sq(u)))
        }
        active.add(j-1);active.add(j)
      }
      for(const j of active){
        const row=frames[j]
        for(let i=3;i<n;i++)row.p[i].y=max(.025-row.height,row.p[i].y)
        if(sweep<31)adjust(row)
        separate(row.p,true)
        if(j)next.add(j)
        if(j+1<q.length)next.add(j+1)
      }
      if(!next.size)break
      candidates=Array.from(next)
    }
  }

  return {bend,joints,between,relax}
}

// Check the flex segment, the ferrule and all five individually modelled fingers in the delivered meshes.
const centre=V(...role.offset),axis=V(...role.dir).normalize(),radius=i=>.01046*(1.083-.593*i/160-.362*fade(i/160,.947,1))
const points=Array.from({length:161},()=>V())
const sample=V(),ray=new T.Ray(),nearest=V(),slot=V(),seg=new T.Line3(),ta=new T.Triangle()
const footMark=V(...role.mark)
let len2,to
function setRay(a,b){
  ray.origin.copy(a);ray.direction.subVectors(b,a)
  len2=ray.direction.lengthSq();ray.direction.normalize();to=b
}
function edge(a,b){
  const gap=ray.distanceSqToSegment(a,b,nearest,slot)
  if(nearest.distanceToSquared(ray.origin)<=len2)return gap
  return seg.set(a,b).closestPointToPoint(to,true,slot).distanceToSquared(to)
}
function triGap(a,b,c){
  const f=ray.origin
  if(ray.intersectTriangle(a,b,c,false,nearest)&&f.distanceToSquared(nearest)<=len2)return 0
  ta.set(a,b,c)
  return Math.sqrt(min(ta.closestPointToPoint(f,slot).distanceToSquared(f),ta.closestPointToPoint(to,slot).distanceToSquared(to),
   edge(a,b),edge(b,c),edge(c,a)))
}
// Triangle search in small patches. A skin point is a convex combination
// of the bind vertex transformed by its joints. Include both morph extremes.
function patches(mesh,re){
  const cache=new Map()
  const get=v=>{
    if(cache.has(v))return cache.get(v)
    const a=V().fromArray(v.P,v.j)
    const out={v,p:V(),a,b:v.deltas.length?a.clone().add(V().fromArray(v.deltas[0],v.j)):a,tick:0}
    cache.set(v,out);return out
  }
  const faces=mesh.triangles(re).map(f=>f.map(get))
  function tree(list){
    const byBone=new Map(),all=new T.Box3()
    for(const f of list)for(const {v,a,b} of f){
      all.expandByPoint(a)
      for(let k=v.k;k<v.k+4;k++)if(v.W[k]){
        const j=v.J[k]
        if(!byBone.has(j))byBone.set(j,new T.Box3())
        byBone.get(j).expandByPoint(a).expandByPoint(b)
      }
    }
    const n={spheres:Array.from(byBone,([j,box])=>[mesh.matrices[j],box.getCenter(V()),box.getSize(V()).length()*.5]),box:new T.Box3(),tick:0}
    if(list.length<=42){n.faces=list;return n}
    const d=all.getSize(V()),axis=d.x>d.y&&d.x>d.z?'x':d.y>d.z?'y':'z'
    const middle=list.length>>1
    list.sort((a,b)=>a[0].a[axis]-b[0].a[axis])
    n.l=tree(list.slice(0,middle));n.r=tree(list.slice(middle))
    return n
  }
  const root=tree(faces),v=V(),box=new T.Box3(),testBox=new T.Box3()
  let tick=0
  function point(o){
    if(o.tick!==tick){mesh.point(o.v,o.p);o.tick=tick}
    return o.p
  }
  let distance,where,mode
  function search(n){
    if(n.tick!==tick){
      const {min:a,max:b}=n.box.makeEmpty()
      for(const [m,center,size] of n.spheres){
        v.copy(center).applyMatrix4(m)
        a.x=min(a.x,v.x-size);a.y=min(a.y,v.y-size);a.z=min(a.z,v.z-size)
        b.x=max(b.x,v.x+size);b.y=max(b.y,v.y+size);b.z=max(b.z,v.z+size)
      }
      n.tick=tick
    }
    if(!n.box.intersectsBox(box))return
    if(n.l){search(n.l);search(n.r);return}
    for(const f of n.faces){
      const a=point(f[0]),b=point(f[1]),c=point(f[2])
      testBox.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
      if(!testBox.intersectsBox(box))continue
      const d=mode?ta.set(a,b,c).closestPointToPoint(to,nearest).distanceTo(to):triGap(a,b,c)
      if(d<distance){distance=d;where=f[0].v.piece}
    }
  }
  return {advance(){tick++},query(start,end,limit){
    mode=start===end
    box.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(limit)
    setRay(start,end);distance=limit;where=''
    search(root)
    return [distance,where]
  }}
}


function envelope(mesh){
  const fingers=mesh.select(/^RightGrip_Skin$/)
  if(fingers.length!==2927)throw Error('Expected the original five finger sections')
  const bud=centre.clone().addScaledVector(axis,-.07),outlet=centre.clone().addScaledVector(axis,.1324)
  const original=V(-.1525,.922,-.002)
  const handle=mesh.select(/^Kaeritoge_(Gilt|Antique_gold|Light_gold)$/)
  let ferrule,ball=0
  for(const v of handle){
    const p=V().fromArray(v.P,v.j).sub(original)
    if(p.distanceTo(outlet)<.00015)ferrule=v
    if(p.clone().sub(centre).dot(axis)<-.0524)ball=max(ball,p.distanceTo(bud))
  }
  if(!ferrule||!ball)throw Error('Missing socket geometry')
  const checks=[
    ['Palm',/^LeftCup/],['Arm',/^RightGrip|Sleeve|Wrist/],['Boot',/Boot/],
    ['Skirt',/^Skirt|Turnback|Legs|Keeper/],['Head',/^Face|Lid|Ear|Stud|Teardrop|Scalp|Coiffure|Chignon|Temples|Fray|Calyx|Sepals|Winter|Filaments|Pollen|Pins/],
    ['Body',/^Figure|^Wrap|^Edge|Lapels|Fold|Braid|Obi|Knot|Tails/]
  ].map(([key,re])=>[key,patches(mesh,re)])
  const hem=patches(mesh,/^Skirt|^Turnback/)
  const cuff=patches(mesh,/^RightSleeve|^Wrist/)
  return {fingers,ferrule,ball,bud,checks,cuff,hem}
}
export function observe({add,records,src,hit,t,name,subframe}){
  const b=records[0].b,hand=b.RightHand
  let length=0,low=1,self=1,selfAt
  for(let i=0;i<=160;i++){
    b['Lash'+i].getWorldPosition(points[i])
    low=min(low,points[i].y-radius(i))
    if(i)length+=points[i].distanceTo(points[i-1])
  }
  for(let i=0;i<160;i++){
    setRay(points[i],points[i+1])
    for(let j=i+3;j<160;j++){
      if(points[i].distanceToSquared(points[j])>.0064)continue
      const delta=Math.sqrt(edge(points[j],points[j+1]))-radius(i)-radius(j)
      if(delta<self){self=delta;selfAt=[i,j]}
    }
  }
  if(process.env.DEBUG_CONTACT&&self<-.0005)console.log('risk self',name,(t*60).toFixed(2),selfAt,Math.round(self*1e4)/10)
  add('minSelfMm',self*1000,'min')
  add('minCordFloorMm',low*1000,'min')
  add('lengthErrorMm',abs(length-3.81031847)*1000)
  add('outletDeg',axis.clone().applyQuaternion(ori(hand)).angleTo(sample.subVectors(points[1],points[0]))*180/PI)
  if(src){
    const delta=points[160].distanceTo(src.curve[40])
    add('tipDeltaMm',delta*1000)
    add('socketDeltaMm',points[0].distanceTo(src.curve[0])*1000)
    if(hit){
      add('strikeMm',points[160].distanceTo(footMark)*1000)
      add('sourceStrikeMm',src.curve[40].distanceTo(footMark)*1000)
    }
  }
  const worst={},best={}
  const put=(k,v)=>worst[k]=max(worst[k]??-1,v)
  const lowGap=(k,v)=>best[k]=min(best[k]??Infinity,v)
  for(const r of records){
    const {mesh}=r,{checks,fingers,ball,ferrule,bud,cuff,hem}=r.volumes??=envelope(mesh)
    const inv=hand.matrixWorld.clone().invert()
    put('seatMm',mesh.point(ferrule,sample).distanceTo(points[0]))
    const blossom=hand.localToWorld(bud.clone())
    if(!subframe)for(let i=0;i<5;i++){
      let finger=1
      for(let j=1367+312*i;j<1367+312*(i+1);j++){
        const p=mesh.point(fingers[j],sample).applyMatrix4(inv).sub(centre)
        finger=min(finger,p.addScaledVector(axis,-axis.dot(p)).length())
      }
      put('finger'+i+'Mm',finger)
      put('padMm',abs(finger-.013))
    }
    if(!subframe){
      // Interior knee, thigh and shin capsules against the posed lining and slit.
      hem.advance()
      for(const side of ['Right','Left']){
        const [thigh,knee,foot]=['Thigh','Knee','Foot'].map(k=>pos(b[side+k]))
        for(const [key,point,rad] of [['Knee',knee,.047],['Shin',knee.clone().lerp(foot,.36),.053],['Thigh',thigh.clone().lerp(knee,.59),.066]]){
          const distance=hem.query(point,point,rad+.035)[0]
          lowGap('min'+key+'Mm',distance-rad)
        }
      }
    }
    cuff.advance()
    lowGap('minBudMm',cuff.query(blossom,blossom,ball+.015)[0]-ball)
    for(const [key,surface] of checks){
      let gap=.018,details
      surface.advance()
      for(let i=0;i<160;i++){
        const rad=radius(i)
        const [d,piece]=surface.query(points[i],points[i+1],rad+max(0,gap))
        if(piece&&d-rad<gap){gap=d-rad;details=[i,piece]}
      }
      if(process.env.DEBUG_CONTACT&&gap<-.0005)console.log('risk',key,name,(60*t).toFixed(2),details.join(' '),Math.round(gap*1e4)/10)
      lowGap('min'+key+'Mm',gap)
    }
  }
  for(const [k,v] of Object.entries(worst))add(k,v*1000)
  for(const [k,v] of Object.entries(best))add(k,v*1000,'min')
}


// Extra translations on the flexible braid only. The body, grip, stride,
// morphs and contact clock keep their original keys.
export function braidSamples(order,poses,times,name){
  const width=order.length*7,out=[],clock=[],indices=Array.from({length:161},(_,i)=>order.findIndex(j=>j.name==='Lash'+i))
  const station=indices.map(i=>order[i].position),r=order.find(j=>j.name==='RightHand'),l=order.find(j=>j.name==='LeftHand')
  const carry=name==='Run'||name==='Walk'
  const frames=[]
  function push(t,points,height,row){
    clock.push(t)
    frames.push({p:points.map(v=>v.clone()),height,row})
  }
  for(let k=0;k<times.length;k++){
    const row=k*width
    const a=indices.map(i=>V().fromArray(poses,row+i*7))
    for(let bone=r;bone;bone=bone.parent){
      const i=order.indexOf(bone)
      if(i){bone.position.fromArray(poses,row+7*i);bone.quaternion.fromArray(poses,row+7*i+3)}
      else {bone.position.setScalar(0);bone.quaternion.identity()}
    }
    for(let j=0;j<3;j++)r.localToWorld(a[j])
    push(times[k],a,poses[row+1],row)
    if(k===times.length-1||name==='Idle'||name==='Return')continue
    const b=indices.map(i=>V().fromArray(poses,row+width+i*7))
    const mid=a.map((p,i)=>p.clone().lerp(b[i],.5))
    let length=0,close=false
    for(let i=3;i<=160;i++){
      if(i>3)length+=mid[i].distanceTo(mid[i-1])
      if(!carry)for(let j=i+3;j<=160;j++)if(mid[i].distanceToSquared(mid[j])<.0011){close=true;break}
    }
    const missing=3.81031847*157/160-length
    const n=carry?(missing>.032?4:1):missing>.61?10:missing>.36?8:close||missing>.18?5:missing>.086?4:missing>.043?2:1
    for(let j=1;j<n;j++){
      const u=j/n
      for(const [i,bone] of order.entries()){
        if(!i){bone.position.setScalar(0);bone.quaternion.identity();continue}
        const x=row+i*7
        bone.position.fromArray(poses,x).lerp(V().fromArray(poses,x+width),u)
        if(!/^Lash/.test(bone.name))bone.quaternion.fromArray(poses,x+3).slerp(Q().fromArray(poses,x+width+3),u)
      }
      for(let i=0;i<3;i++)r.localToWorld(station[i])
      const live=station
      const chord=live[2].clone().sub(live[0]).normalize()
      for(let i=3;i<12;i++){
        const line=live[2].clone().addScaledVector(chord,(i-2)*.0238145)
        live[i].lerp(line,fade(i,12,3)*.71)
      }
      cord.between(live,carry,l,poses[row+1]*(1-u)+poses[row+width+1]*u)
      push(lerp(times[k],times[k+1],u),live,lerp(poses[row+1],poses[row+width+1],u))
    }
  }
  if(!carry&&!['Idle','Return'].includes(name))cord.relax(frames)
  for(const {p,row} of frames)for(let i=3;i<=160;i++){
    out.push(p[i].x,p[i].y,p[i].z)
    if(row!=null){
      const at=row+indices[i]*7
      if(!carry&&!['Idle','Return'].includes(name)){
        const q=Q().fromArray(poses,at+3)
        const turn=Q().setFromUnitVectors(V(0,1,0).applyQuaternion(q),p[min(i+1,160)].clone().sub(p[i-1]).normalize())
        turn.multiply(q).normalize().toArray(poses,at+3)
      }
      p[i].toArray(poses,at)
    }
  }
  return {softClock:Float32Array.from(clock),soft:Float32Array.from(out)}
}
