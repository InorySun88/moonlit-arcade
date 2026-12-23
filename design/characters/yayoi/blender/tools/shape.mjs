import * as T from '../../../../../dist/vendor/three.js'
export const role={"name":"Yayoi","cn":"弥生","id":"yayoi","weapon":"逆砂","family":"special","core":["pelvis","spine","ribs","neck","head"],"limbs":[["R_thigh","R_shin","R_foot","R_arm","R_elbow","R_hand"],["L_thigh","L_shin","L_foot","L_arm","L_elbow","L_hand"]],"face":"Head_Plum_iris","skin":"Head_Milk","chin":1.289,"eye":1.363,"portrait":1.379,"base":1.16,"height":1.52,"hero":"clock_09","signature":"拨环校星","grip":["ReverseSand"],"tip":[0,0.45,0],"bottom":[0,-1,0],"ink":"#574177","accent":"#ae8252","art":"yayoi-front.png","sheet":"yayoi-sheet.jpg","original":"model/Yayoi.glb","type":"秘械长杖","tagline":"时轮流 · 拨环校星","gaze":0.758,"frame":1.677,"artFrame":[1.58,1.054],"clipWidth":1.41,"gestureTime":4.53,"attackHeight":2.025,"headFrame":0.36,"headLift":0.069,"handFrame":0.326}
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
const hemRows=[.959,.842,.745,.639,.531,.409],cuts=12
const sector=i=>V(sin(i*2*PI/cuts),0,cos(i*2*PI/cuts))
const tag=(i,k)=>'Gore_'+i+'_'+k
function panels(parts,bones){
  const start=bones.length,skirt=bones.findIndex(b=>b.name==='Skirt')
  for(const [i,y] of hemRows.entries())if(i)for(let k=0;k<cuts;k++){
    const v=sector(k).multiplyScalar(.114+(.94-y)*.34)
    bones.push({name:tag(i,k),parent:'Skirt',head:[v.x,y,v.z]})
  }
  const at=(i,k)=>i?start+(i-1)*cuts+k%cuts:skirt
  for(const {name,xyz,joints,weights} of parts)if(/^Skirt_/.test(name)){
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
  const root=b.Skirt,balls=[],up=V(0,1,0)
  root.quaternion.setFromUnitVectors(up,up.clone().applyQuaternion(ori(hip).invert()))
  let highest=.32
  for(const {thigh,shin,foot} of legs){
    const [a,m,e]=[thigh,shin,foot].map(j=>root.worldToLocal(pos(j)))
    highest=min(highest,-m.y)
    for(let j=0;j<=16;j++){
      const u=j/16
      balls.push([a.clone().lerp(m,u),lerp(.068,.048,u)],[m.clone().lerp(e,u),lerp(.05,.045,u)])
    }
  }
  // Project the leg capsules onto horizontal planes. The rim leads the knee at deep lunges.
  const bend=fade(highest,.315,.082)
  const normals=Array.from({length:cuts*2},(_,i)=>sector(i*.5))
  for(const [i,y] of hemRows.entries())if(i){
    const r=.121+.354*(.94-y),depth=.105+.30*(.94-y)
    const rise=bend*[0,.082,.126,.127,.132,.143][i]
    const d=.96-y-rise,margin=.017+.019*i/5
    const plane=normals.map(n=>{
      let h=Math.hypot(n.x*r,n.z*depth)
      for(const [v,a] of balls){
        const radius=a+margin+.014
        const reach=n.dot(v)+radius+.016*fade(d,.005,.144)
        if(reach<=h)continue
        const dz=max(.014,-v.y-radius*.83)
        h=max(h,.094+(reach-.094)*min(1,d/dz)-.09*max(0,d-dz))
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
        target=max(target,hit+.009*fade(hit-base,0,.025))
      }
      const delta=max(0,target-1/Math.hypot(n.x/r,n.z/depth))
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
const profile=[128.92,136.38,150.34,131.62,.051,-.19,.78,.38]
const face=/^Head_(Plum|Kohl)|^Ears/,hair=/^Crop|Vernier/,hands=/Digits|Palm/
const weapon=/^(Core|Crystal|StarCore|Inner|Middle|Trunnion|Slide|Cursor|IndexStar|Polestar|Outer|CrossPin|Marks|Staff|LeatherGrip|ReverseSand|Collar|Ferrule|Socket|FootStone|Jewels|CrownStone|Moon|Cradle|Cloisonne|Roller|Bearing)/
const hairVolume=(y,z)=>.063*bell(y-136,8)
// Fine strands across the left temple, both sides of the jaw and the nape.
// They share the painted bob texture but have their own editable centre lines.
function wisps(parts,bones){
  const {mat}=parts.find(p=>p.name==='Crop_Mist_mint')
  const xyz=[],rgb=[],tri=[],joints=[],weights=[],uv=[]
  function curl(path,width,key,value){
    const spline=new T.CatmullRomCurve3(path.map(v=>V(...v)),false,'centripetal')
    const g=new T.TubeGeometry(spline,26,width,6)
    const ix=xyz.length/3,id=bones.findIndex(r=>r.name===key)
    for(let j=0;j<=26;j++){
      const t=j/26,centre=spline.getPointAt(t)
      for(let k=0;k<=6;k++){
        const p=V().fromBufferAttribute(g.attributes.position,j*7+k)
        p.sub(centre).multiplyScalar(.003+.997*sin(PI*t)**.68)
        p.z*=.63
        xyz.push(...p.add(centre).multiplyScalar(.01).toArray())
        const shine=(.88+.29*bell(t-.43,.175))*value
        rgb.push(shine,shine,shine)
        uv.push(.484+.028*k,.08+.813*t)
        joints.push(id,0,0,0);weights.push(1,0,0,0)
      }
    }
    for(const i of g.index.array)tri.push(i+ix)
  }
  for(const sign of [-1,1]){
    const bone=sign<0?'R_lock':'L_lock'
    const side=(q,w,k=bone,v=1)=>curl(q.map(([x,y,z])=>[x*sign,y,z]),w,k,v)
    side([[7,145,9],[8.2,141,9.55],[7.52,137.6,9.49],[6.15,133.8,8.37],[7.83,131.7,7.15]],.185)
    side([[7.4,142,9.1],[7.96,138,9.48],[6.51,135,8.51],[5.59,132.67,7.74]],.058,bone,1.32)
    side([[7.7,144,8.3],[9.5,138,7.94],[12.81,133,6.29],[12.18,129.32,5.45],[9.32,128.06,5.6],[8.7,129.1,5.6]],.128)
    side([[8.6,145,6.1],[11.83,138,6.16],[14.3,133,3.68],[13.4,129.92,2.8],[12.4,129.4,2]],.069,bone,1.23)
    side([[10.6,140,1.4],[12.84,136,2.7],[14.05,131,4.6],[11.86,128.59,4.1]],.039)
    side([[8,144,-6.7],[12,136,-6.5],[12.9,132,-5.7],[9.48,128,-4.2],[7.4,129,-3.2]],.092,'Bob')
    side([[4.8,137,-12.1],[4.18,131,-13.3],[6.19,128.16,-10.34],[7.28,128.29,-8.41]],.124,'Bob')
  }
  curl([[-2,148.8,7.9],[-.18,146,11.06],[.79,141.56,11.53],[.54,138,11.12],[-.77,136.75,10.75]],.136,'head',1.095)
  curl([[4.7,145,10.12],[2.89,140.12,10.94],[1.75,138.78,11.25],[.37,137.36,11]],.071,'head',1.18)
  curl([[-4,145,10],[-3.61,141,11.1],[-4.23,139,10.7],[-5.33,137,10.1]],.073,'head',1.21)
  parts.push({name:'Crop_Flyaways',mat,group:'02 Hair',shapes:{},xyz:Float32Array.from(xyz),
    tri:Uint32Array.from(tri),joints:Uint16Array.from(joints),weights:Float32Array.from(weights),rgb:Float32Array.from(rgb),uv:Float32Array.from(uv)})
}
function tailor(parts,bones,materials){
  panels(parts,bones)
  for(const p of parts){
    if(p.name===role.face){
      // Rebuild the occipital meridians, vault and temple on the original 153 x 157 UV grid.
      if(p.xyz.length!==153*157*3)throw Error('Head topology changed')
      for(let j=0;j<157;j++)for(let i=0;i<153;i++){
        const n=153*j+i,k=n*3,a=PI*2*(i/152-.5)
        const x=p.xyz[k]*100,y=p.xyz[k+1]*100,z=p.xyz[k+2]*100
        const back=fade(j,72,34)*fade(j,6,25)
        const fall=back*bell(z+4.33,4.56)
        const crown=fade(j,91,142),q=clamp((y-141.17)/9.15,-1,1)
        const w=Math.sqrt(max(.000003,1-q*q))
        p.xyz[k]=.01*lerp(x,8.21*w*sin(a),crown)
        p.xyz[k+1]=.01*(y-3.09*fall+.066*bell(z-8.04,.58)*bell(y-131.5,.49))
        p.xyz[k+2]=.01*lerp(z-.76*back*fade(z,-3,-9)-.35*bell(x,.836)*bell(y-133.61,.7)*fade(z,7.66,9.26),-1.08+9.78*w*cos(a),crown)
        const f=fade(j,98,130)
        p.uv[n*2]=lerp(p.uv[n*2],.5,f)
        p.uv[n*2+1]=lerp(p.uv[n*2+1],.225,f)
        for(let c=0;c<3;c++)p.rgb[k+c]=lerp(p.rgb[k+c],.94,f)
      }
    }
    if(p.name===role.skin)deform(p,(x,y,z)=>{
      const shoulder=fade(y,123.32,118.3)
      const edge=fade(abs(x),1.3,6.3)
      const nape=fade(y,125,134)*fade(z,2,-2)
      return [x*(1+1.62*shoulder+.14*nape),y-1.78*shoulder+1.02*edge*shoulder+.96*nape,z*(1+.276*shoulder)-1.77*nape+.26*bell(y-120-.17*abs(x),.47)*fade(z,2,4)]
    })
    if(/^Crop_/.test(p.name))deform(p,(x,y,z)=>{
      const lift=fade(z,2,7)*fade(y,144,137)*bell(x,6)
      return [x+.27*lift*sin(.77*x),y+lift*(1.64+.57*sin(x*1.85)),z+lift*.27]
    })
    if(/^Capelet/.test(p.name))deform(p,(x,y,z)=>{
      const edge=fade(abs(x),7,19)*fade(y,123,105)
      return [x*(1+.039*edge),y-.55*edge+.37*sin(.694*x)*edge,z+edge*.36*cos(.78*x-.21*y)]
    })
    if(p.name==='Bodice_Ivory')deform(p,(x,y,z)=>{
      const a=Math.atan2(x,z),u=fade(y,125,129)
      const scale=1+u*(.089+.035*sin(9*a))
      return [x*scale,y+(.275*sin(10*a)+.22*cos(6*a)-.15)*u,z*scale]
    })
    if(p.name==='Crystal_Violet_glass'){
      for(let i=0;i<p.rgb.length;i+=3){
        p.rgb[i]*=1.34;p.rgb[i+1]*=1.25;p.rgb[i+2]*=1.27
      }
    }
  }
  wisps(parts,bones)
  const mint=materials.find(m=>m.name==='Mist_mint')
  mint.color=[.878,.911,.935];mint.rough=.82
  materials.find(m=>m.name==='Jacquard').color=[.832,.674,.875]
  materials.find(m=>m.name==='Indigo').color=[.574,.527,.707]
}
const previous=new WeakMap()
function stabilize(leg,orient,t){
 const {elbow,hand}=leg
 const q=ori(hand),ref=previous.get(leg),axis=hand.rest.clone().normalize()
 const bend=pos(hand).sub(pos(elbow)).normalize()
 let twist=ori(elbow)
 if(t&&ref){
   twist=Q().setFromUnitVectors(ref.axis,bend).multiply(ref.twist)
   const minimal=Q().setFromUnitVectors(axis.applyQuaternion(q),bend).multiply(q)
   const f=twist.angleTo(minimal)
   twist.slerp(minimal,min(.21,.085/max(.0001,f)))
 }
 orient(elbow,twist);orient(hand,q)
 previous.set(leg,{axis:bend,twist})
}
export function finish({original,b,legs,scale,hip,world,t,run,phase,morph,c,src,orient,arm}){
  if(original)return
  const [r,l]=legs
  const beat=src?.feet.strike||0
  const swing=c?sin(t*5):sin(phase*2*PI)
  morph.L_Digits_Blush[0]=c?.74:.03
  morph.R_Digits_Blush[0]=1
  morph.Head_Plum_iris[1]=.25*beat
  morph.Head_Plum_iris[3]=.18+.39*beat
  for(const {s,arm} of legs){
    const p=s<0?'R_':'L_'
    b[p+'lock'].rotation.set(.04*swing+.06*beat,0,.065*s*swing)
    b[p+'cape'].rotation.set(.18*arm.rotation.x,.08*s,arm.rotation.z*.37+s*.062)

  }
  b.Bob.quaternion.identity().slerp(world('nape'),.24)
  b.Winder.rotation.set(-.13-.06*swing,.032*swing,.047*swing)
  drape(b,legs,hip)
  const wrist=pos(r.hand),axis=V(0,0,1).applyQuaternion(r.srcHand)
  const carry=V(.36,.49+.089*swing,.81).normalize()
  let grip,cross
  if(c){
    const u=src.g.pull||0
    if(c.family==='special'){
      const centre=pos(hip)
      const target=r.srcWrist.clone().add(V(.0167,-.0652,.0147).applyQuaternion(r.srcHand)).multiplyScalar(scale).add(centre)
      const star=target.clone().addScaledVector(axis,.36*scale)
      // The distal metre of the staff passes to the right of the bell skirt.
      const high=b.head.localToWorld(V(0,.057,0))
      const span=Math.hypot(star.x-high.x,star.y-high.y)
      star.z=max(star.z,high.z+.321*fade(span,.421,.084))
      const h=pos(r.arm)
      grip=target.clone().addScaledVector(axis,.015)
      cross=fade(target.x-centre.x,-.166,.08)
      const rail=centre.x-.278+.107*fade(target.z-centre.z,.14,.415)+.105*cross
      grip.x=min(grip.x+.127*min(0,axis.x),rail)
      grip.z=max(grip.z,h.z+.107)
      for(let n=0;n<4;n++){
        carry.subVectors(star,grip).normalize()
        carry.x=max(carry.x,(.348+grip.x-centre.x)*1.46)
        carry.z=max(carry.z,.069);carry.y=max(.02,carry.y);carry.normalize()
        grip.lerp(star.clone().addScaledVector(carry,-.287),.65)
        grip.x=min(grip.x,rail)
        grip.z=max(grip.z,h.z+.102,lerp(h.z+.102,high.z+.299-.168*carry.z,cross))
        grip.y=max(grip.y,centre.y+.034)
        grip.sub(h).clampLength(.16,.442).add(h)
      }
    }else{
      const target=wrist.clone()
      target.x=min(target.x,-.302+.053*axis.x-.047*u)
      target.z=max(target.z,pos(r.arm).z+.081)
      target.y=max(target.y,.753+hip.position.y-.84)
      arm(r,target,r.srcHand,V(-.128,-1,-.691))
      carry.set(max(.267+.188*fade(axis.z,.67,.87)*fade(axis.y,.54,.15),.277+.52*axis.x),clamp(axis.y,-.06,.95),max(.28,axis.z)).normalize()
    }
    const motion=fade(t,0,c.span)
    const pulse=max(...c.track.beats.map(at=>bell(t-at,.065)))
    b.Outer.rotation.z=2*PI*motion
    b.Middle.rotation.y=-.47-2*PI*motion*(c.ultimate?3:1)
    b.Inner.rotation.x=.585+2*PI*motion*(c.track.beats.length>1?2:1)
    b.IndexStar.rotation.z=-.154+.22*pulse-.14*u
    b.StarCore.rotation.z=.59*pulse
  }
  const maxY=clamp(grip?grip.y-.064:pos(r.hand).y-.128,.15,.975)
  if(carry.y>maxY)carry.setY(0).setLength(Math.sqrt(1-maxY**2)).setY(maxY)
  const across=V(1,0,0).projectOnPlane(carry).normalize()
  const shaft=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(across,carry,V().crossVectors(across,carry)))
  const hand=shaft.multiply(b.ReverseSand.quaternion.clone().invert())
  if(grip){
    const offset=b.ReverseSand.rest.clone().applyQuaternion(hand)
    arm(r,grip.clone().sub(offset),hand,V(-1.54,-.6,-.41))
  }else orient(r.hand,hand)
  if(c){
    // A second grip from the borrowed hammer or spear must not fold her free hand into the dress.
    const rib=b.ribs,q=ori(rib),p=rib.worldToLocal(pos(l.hand))
    if(['hammer','spear'].includes(c.family)){
      p.x=clamp(.228+.49*p.x,.153,.348)
      p.y=clamp(.036+p.y*.58,-.066,.174)
      p.z=clamp(.207+.43*p.z,.202,.386)
      const core=rib.worldToLocal(pos(b.StarCore))
      const gap=fade(p.distanceTo(core),.38,.228)
      p.y+=max(0,core.y+.261-p.y)*gap
      p.x+=.065*gap
      const casting=q.clone().multiply(rot(-1.25,.415,.163))
      arm(l,rib.localToWorld(p),casting,V(.856,-1,-.42).applyQuaternion(q))
    }else if(['katana','daggers','whip'].includes(c.family)){
      p.x=max(.112,p.x)
      p.z=max(p.z,.236*fade(p.x,.298,.134))
      arm(l,rib.localToWorld(p),ori(l.hand),V(.92,-.64,-.23).applyQuaternion(q))
    }
    if(c.family==='special'){
      const home=pos(l.elbow).sub(pos(l.arm))
      const radius=Math.hypot(p.x,p.z,p.y-clamp(p.y,-.051,.126))
      if(radius<.271){
        const u=.271-radius
        p.z+=u*.885;p.x+=u*.405
        arm(l,rib.localToWorld(p),ori(l.hand),home)
      }
    }
    const last=previous.get(l)?.p
    if(t&&last){
      const q=ori(l.hand)
      orient(l.hand,last.clone().slerp(q,min(1,.515/max(.0001,last.angleTo(q)))))
    }
    for(const leg of legs)stabilize(leg,orient,t)
    const delta=l.localPalm?.angleTo(l.hand.quaternion)
    if(t&&delta>.564)l.hand.quaternion.copy(l.localPalm.clone().slerp(l.hand.quaternion,.564/delta))
    l.localPalm=l.hand.quaternion.clone()
    previous.get(l).p=ori(l.hand)
    const angle=r.localPalm?.angleTo(r.hand.quaternion)
    if(t&&angle>.56){
      const held=ori(r.hand)
      const twist=ori(r.elbow),axis=pos(r.hand).sub(pos(r.elbow)).normalize()
      const desired=held.clone().multiply(r.localPalm.clone().invert())
      const swing=Q().setFromUnitVectors(r.hand.rest.clone().applyQuaternion(desired).normalize(),axis)
      orient(r.elbow,twist.slerp(swing.multiply(desired),min(.64,1-.56/angle)))
      orient(r.hand,held)
      previous.get(r).twist=ori(r.elbow)
    }
    r.localPalm=r.hand.quaternion.clone()
  }
}

const caches=new WeakMap()
export function observe({add,b,hip,legs,records,src,name,t,hit,gait,extra,scale}){
 const staff=b.ReverseSand,base=pos(staff),shaft=V(0,1,0).applyQuaternion(ori(staff))
 const axle=pos(b.Outer),end=staff.localToWorld(V(0,-1,0))
 const p=V(),q=V(),d=V(),closest=V()
 const metric=(k,v)=>add('min'+k+'Mm',1000*v,'min')
 const dist=pt=>{
    d.subVectors(pt,base)
    return d.addScaledVector(shaft,-clamp(d.dot(shaft),-1,.178)).lengthSq()
 }
 add('gripMm',1000*base.distanceTo(b.R_hand.localToWorld(V(.0226,-.0567,0))))
 add('axleMm',1000*abs(axle.distanceTo(base)-.287))
 add('staffLengthMm',1000*abs(staff.localToWorld(V(0,.45,0)).distanceTo(end)-1.45))
 metric('tail',end.y)
 metric('headCore',pos(b.head).distanceTo(axle))
 if(src){
   const mount=src.b['right hand']
   const target=mount.localToWorld(V(1.67,-6.52,1.47)).sub(pos(src.b.pelvis))
   if(extra.family==='special'){
     const goal=mount.localToWorld(V(1.67,-6.52,37.47)).sub(pos(src.b.pelvis)).multiplyScalar(scale)
     add('starMm',1000*pos(b.StarCore).sub(pos(hip)).distanceTo(goal))
   }
   const w=V(0,0,1).applyQuaternion(ori(src.b['right hand']))
   add('aimDeg',shaft.angleTo(w)*180/PI)
   const center=base.clone().sub(pos(hip))
   add('gripSourceMm',1000*center.distanceTo(target))
 }
 const r=records[0].mesh
 if(!caches.has(r)){
   const left=r.select(/^L_Digits_/),n=left.length/5
   caches.set(r,{left,tip:left.slice(3*n,4*n),right:r.select(/^R_Digits_/),
    star:r.triangles(/^(IndexStar|SlideShoe|Polestar|Cursor)_/),
    skirt:r.select(/Skirt_Ink/),hem:r.select(/^Ferrule_|^Socket_|^FootStone_/),
    cloth:r.select(/^Skirt_|^Capelet|^Bodice_|Sleeve_|Stocking_|Boot_|^L_Palm|^L_Digits|^Crop/),
    hair:r.select(/Crop|Plum_iris/),key:r.select(/^KeyChain/),dial:r.select(/^(Moon|ReverseSand|Cloisonne|Roller|Outer|Marks|IndexStar|Middle|Core|Jewels)/)
   })
 }
 const g=caches.get(r)
 let floor=Infinity
 for(const v of g.hem)floor=min(floor,r.point(v,p).y)
 metric('ferrule',floor)
 if(name==='Idle'&&t===0||hit||gait&&t===0){
   const gap=[1,1,1,1,1]
   for(const [idx,v] of g.right.entries()){
     const i=Math.floor(idx*5/g.right.length)
     gap[i]=min(gap[i],Math.sqrt(dist(r.point(v,p)))-.0126)
   }
   for(const [i,z] of gap.entries())add('pad'+i+'Mm',1000*z)
   add('maxPadMm',1000*max(...gap.map(abs)))
 }
 if(name==='Set the Star'){
   if(t>.489&&t<.633){
     let near=1
     for(const v of g.tip){
       b.Outer.worldToLocal(r.point(v,p))
       near=min(near,max(Math.hypot(p.x,p.y)-.1039,abs(p.z)-.0033))
     }
     add('tapMm',1000*abs(near))
   }
   if(t>=.94&&t<=3.3){
     let gap=1
     for(const v of g.left)gap=min(gap,r.point(v,p).distanceTo(axle)-.126)
     metric('withdraw',gap)
   }
   if(t>=4.25&&t<=4.7){
     let gap=1
     const tris=g.star.map(row=>new T.Triangle(...row.map(a=>r.point(a,V()))))
     for(const v of g.tip){
       r.point(v,p)
       for(const tri of tris)gap=min(gap,tri.closestPointToPoint(p,closest).distanceToSquared(p))
     }
     add('indexMm',1000*Math.sqrt(gap))
   }
 }
 if(!src&&!gait&&Math.round(t*60)%6)return
 let near=1,piece,head=1
 for(const v of g.cloth){
   const h=dist(r.point(v,p))
   if(h<near){near=h;piece=v.piece}
 }
 for(const v of g.hair)head=min(head,r.point(v,p).distanceTo(axle)-.126)
 if(src||gait){
   let palm=1,torso=1,waist=1
   const inv=b.ribs.matrixWorld.clone().invert(),belt=hip.matrixWorld.clone().invert()
   for(const v of g.left){
     palm=min(palm,r.point(v,p).distanceTo(axle)-.126)
     q.copy(p).applyMatrix4(inv)
     torso=min(torso,Math.hypot(q.x,q.z,q.y-clamp(q.y,-.086,.126))-.118)
     q.copy(p).applyMatrix4(belt)
     waist=min(waist,Math.hypot(q.x,q.z,max(0,q.y-.084))-.142)
   }
   metric('palmDial',palm);metric('freeChest',torso);metric('freeWaist',waist)
 }
 metric('shaft',Math.sqrt(near)-.0126)
 metric('hairDial',head)
 if(process.env.DEBUG_CONTACT&&near<.0126**2)console.log('risk',piece,name,Math.round(t*60),Math.round(1000*Math.sqrt(near)-12.6))
 const segs=legs.flatMap(l=>[new T.Line3(pos(l.thigh),pos(l.shin)),new T.Line3(pos(l.shin),pos(l.foot))])
 let lining=Infinity,low=1,spot
 for(const a of g.skirt){
   r.point(a,p)
   low=min(low,p.y)
   for(const [k,line] of segs.entries()){
     const u=line.closestPointToPointParameter(p,true)
     if(k%2===0&&u<.135)continue
     const radius=k%2?lerp(.049,.044,u):lerp(.068,.043,u)
     const delta=line.at(u,q).distanceTo(p)-radius
     if(delta<lining){lining=delta;spot=k}
   }
 }
 metric('legSkirt',lining);metric('hem',low)
 if(process.env.DEBUG_LINING&&lining<0)console.log('hem',name,Math.round(60*t),Math.round(lining*1000),spot)
}
