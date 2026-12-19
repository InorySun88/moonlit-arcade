import * as T from './vendor/three.js'
import {V,PI,sin,cos,clamp,fade,join} from './geometry.js'
import {releaseTime,impactTime} from './avenue-plan.js'
import {ballista} from './avenue-ballista.js'

// Raising the wall-side end would hide the winding gear inside the masonry.
// The pivot is fixed to the armoury. Its free end meets the island at grade.
function drawbridge({scene,layout,put,m,cube,drum,box},g){
  const {x,z}=layout.tiles.get(g.u+','+g.v),s=g.side,hinge=x+3.8*s
  const pivot=new T.Object3D(),planks=[]
  pivot.position.set(hinge,0,z)
  const panel=(x,y,z,w,h,d,c)=>planks.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),new T.Color(c)])
  for(let i=0;i<18;i++)panel(-s*(i+.5)*7.6/18,-.11,0,.408,.22,7.11,i%2?0x78472c:0x93603a)
  for(const edge of [-1,1]){
    const a=z+edge*3.57
    for(const x of [hinge,hinge-7.6*s]){
      box(x,.7,a,.65,1.41,.55,m.edge,0xa49d85)
      box(x,1.42,a,.72,.13,.66,m.bronze,0xd7ad70)
    }
    box(hinge,3.42,a,.42,6.84,.43,m.bronze,0x57565e)
    for(const y of [.52,5.86,6.82]){
      put(drum,m.bronze,hinge,y,a,.51,.49,.51,0xb9854a,0,PI/2)
      put(drum,m.bronze,hinge,y,a,.25,.65,.25,0x363746,0,PI/2)
    }
    for(const k of [.86,3.27]){
      panel(-s*3.8,-.27,k*edge,7.58,.47,.24,0x3e4548)
      panel(-s*3.8,.016,k*edge,7.58,.032,.14,0xc59856)
    }
    panel(-s*3.8,.49,edge*3.53,7.56,.92,.14,0x37454b)
    panel(-s*3.8,1,edge*3.53,7.58,.099,.22,0xc7aa75)
  }
  for(const a of [0,1]){
    const c=a?0xbb8942:0x443e3a
    for(const d of [-1,1]){
      planks.push([new T.Matrix4().makeRotationY(d*.63).scale(V(8.8,.148,.26-a*.18)).setPosition(-s*3.8,-.56-a*.023,0),new T.Color(c)])
      if(!a)for(let j=1;j<=6;j++)panel(-j*s,-.52,3.29*d,.18,.06,.18,0xf9c067)
    }
  }
  const deck=new T.InstancedMesh(cube,m.bronze,planks.length)
  planks.forEach(([,color],i)=>deck.setColorAt(i,color))
  const cables=new T.InstancedMesh(cube,m.bronze,2)
  for(let i=0;i<2;i++)cables.setColorAt(i,new T.Color(0x594526))
  scene.add(deck,cables)
  deck.layers.enable(1);deck.layers.enable(2);cables.layers.enable(2)
  let phase=Number(g.open)
  const link=new T.Object3D()
  function place(){
    pivot.rotation.z=-s*1.391*(1-fade(phase,0,1))
    pivot.updateMatrix()
    planks.forEach(([local],i)=>deck.setMatrixAt(i,link.matrix.multiplyMatrices(pivot.matrix,local)))
    deck.instanceMatrix.needsUpdate=true;deck.computeBoundingSphere()
    const dx=-s*7.32*cos(pivot.rotation.z),dy=-s*7.32*sin(pivot.rotation.z)-6.79
    link.rotation.z=Math.atan2(dy,dx)
    link.scale.set(Math.hypot(dx,dy),.087,.087)
    for(let i=0;i<2;i++){
      link.position.set(hinge+dx*.5,6.79+dy*.5,z+(i===0?-3.53:3.53))
      link.updateMatrix();cables.setMatrixAt(i,link.matrix)
    }
    cables.instanceMatrix.needsUpdate=true;cables.computeBoundingSphere()
  }
  place()
  return dt=>{
    const to=Number(g.open)
    if(phase===to)return
    phase=clamp(phase+(to?1:-1)*dt/.98)
    place()
  }
}

function salvo({scene,cube},g){
  const line=new T.Group(),alert=new T.MeshBasicMaterial({color:0xff5730,transparent:true,depthWrite:false})
  const arrows=new T.MeshBasicMaterial({color:new T.Color(4,1.33,.29)})
  const marks=new T.InstancedMesh(cube,alert,22),shots=new T.InstancedMesh(cube,arrows,10)
  const obj=new T.Object3D(),tail=V()
  let index=0
  function stripe(x,z,w,d,r=0){
    obj.position.set(x,.058,z);obj.scale.set(w,.016,d);obj.rotation.y=r
    obj.updateMatrix();marks.setMatrixAt(index++,obj.matrix)
  }
  for(const side of [-1,1]){
    stripe(side*3.59,0,.11,21.7)
    stripe(0,side*10.84,7.24,.11)
    for(let i=-4;i<=4;i++)stripe(side*.88,i*2.24,1.94,.147,-side*.53)
  }
  scene.add(line,shots);line.add(marks)
  const area=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xe53416,transparent:true,opacity:.1,depthWrite:false}))
  area.scale.set(7.24,.01,21.7);area.position.y=.043;line.add(area)
  const start=V(),end=V()
  return ()=>{
    const t=g.phase,k=clamp((t-releaseTime)/(impactTime-releaseTime))
    line.visible=!g.open&&t<impactTime+.19
    shots.visible=line.visible&&t>=releaseTime
    if(!line.visible)return
    line.position.set(g.lane,0,g.line)
    alert.opacity=.36+fade(t,0,releaseTime)*.39+.19*sin(t*t*6)
    area.material.opacity=.055+.143*fade(t,0,impactTime)+(t>=impactTime?.24:0)
    if(!shots.visible)return
    start.set(g.x+1.85*sin(g.yaw),g.y+1.55,g.z+1.85*cos(g.yaw))
    obj.scale.set(.063,.063,t>=impactTime?.41:2.8)
    for(let i=0;i<10;i++){
      end.set(g.lane+(i%2?1.96:-1.96),.07,g.line+(Math.floor(i/2)-2)*4.3)
      obj.position.lerpVectors(start,end,k)
      obj.position.y+=42*k*(1-k)
      tail.subVectors(end,start);tail.y+=42*(1-2*k)
      obj.lookAt(tail.add(obj.position))
      obj.updateMatrix();shots.setMatrixAt(i,obj.matrix)
    }
    shots.instanceMatrix.needsUpdate=true;shots.computeBoundingSphere()
  }
}
// Field armour reuses the guardian castings. Reserve the full character rigs
// for duels. Each officer controls three shields on their side of the lane.
function shieldWall({scene,layout,kit,m,drum,cube,cap}){
  const armour=[],trim=[],lights=[]
  const part=(pieces,g,x,y,z,w,h=w,d=w,r=0)=>pieces.push(g.clone().scale(w,h,d).rotateY(r).translate(x,y,z))
  for(const s of [-1,1]){
    part(armour,drum,s*.155,.5,0,.115,.89,.126)
    part(armour,kit.slab,s*.155,.093,.079,.24,.19,.4)
    part(trim,drum,s*.155,.62,0,.117,.079,.138)
    part(armour,kit.pauldron,s*.354,1.36,0,.14)
    part(armour,drum,s*.36,1.17,.03,.113,.45,.119)
  }
  for(const [key,y] of [['cuirass',3.02],['fauld',4.49],['breastplate',5.81],['gorget',8.14],['helm',11.564],['cheek',10]]){
    part(armour,kit[key],0,.49+.12*y,0,.12)
  }
  part(trim,kit.crest,0,1.89,0,.14,.15,.14,PI/2)
  part(lights,kit.visorSlit,0,1.86,.015,.132,.153,.122)
  part(trim,drum,-.494,1.51,.28,.036,3,.036)
  part(trim,cap,-.494,3.16,.28,.126,.58,.11)
  part(lights,cube,-.494,2.87,.28,.232,.046,.082)
  part(trim,kit.slab,.06,.82,.43,1.01,1.39,.145)
  part(armour,kit.slab,.06,.82,.493,.92,1.31,.129)
  part(trim,kit.star,.06,.82,.577,.357,.488,.12)
  part(lights,kit.star,.06,.82,.607,.146,.233,.1)
  const rows=[armour,trim,lights].map((pieces,i)=>{
    const obj=new T.InstancedMesh(join(pieces),i===2?m.glow:m.bronze,12)
    obj.name='Avenue shield wall'
    obj.layers.enable(2)
    if(i!==2)obj.layers.enable(1)
    obj.boundingSphere=new T.Sphere(V(0,2,-42),18)
    scene.add(obj)
    return obj
  })
  const pose=new T.Object3D(),brass=new T.Color(0xd49d54),fire=new T.Color(3.81,.34,.032)
  const enamel=[new T.Color(0x345356),new T.Color(0x702f39)]
  let time=0
  return dt=>{
    time+=dt
    let n=0
    for(const [i,g] of layout.batteries.entries()){
      if(g.cleared)continue
      const count=g.open?3:6
      for(let j=0;j<count;j++){
        const x=(j-(count-1)*.5)*(g.open?4.82:3.13)
        pose.position.set(x,0,7.6*(1-g.formation.u)-Math.abs(x)*.109)
        pose.rotation.y=-x*.029+.021*sin(time*1.22+j)
        pose.scale.setScalar(1.18+.09*(j%3===1))
        pose.updateMatrix()
        for(const row of rows)row.setMatrixAt(n,pose.matrix)
        rows[0].setColorAt(n,enamel[i])
        rows[1].setColorAt(n,brass)
        rows[2].setColorAt(n,fire)
        n++
      }
    }
    for(const row of rows){
      row.count=n
      row.instanceMatrix.needsUpdate=true
      row.instanceColor.needsUpdate=true
    }
  }
}

export function siege(parts){
  const move=ballista(parts),guards=shieldWall(parts)
  const actions=parts.layout.batteries.flatMap(g=>[drawbridge(parts,g),salvo(parts,g)])
  return dt=>{
    move(dt);guards(dt)
    for(const action of actions)action(dt)
  }
}
