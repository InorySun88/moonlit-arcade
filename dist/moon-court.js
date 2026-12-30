import * as T from './vendor/three.js'
import {PI,tau,V,sin,cos,random,fade,clamp,join} from './geometry.js'

// The two views share one stone ring. Only the raised inlay and loose
// fragments move, so the walkable surface and the tree bridge never move.
export const courtX=364
export function moonCourt({scene,layout,stage}){
  const centre=layout.zones.get(26).center,root=new T.Group(),rand=random(2601)
  root.name='Crescent Court · twin moons'
  scene.add(root)
  const n=40,angle=tau/n,r=4.32,matrix=new T.Matrix4(),rot=new T.Quaternion(),tilt=new T.Euler(),p=V(),size=V()
  function wedge(a,b,depth){
    const shape=new T.Shape(),s=angle*.489
    shape.absarc(0,r,a,-PI/2-s,-PI/2+s,false).absarc(0,r,b,-PI/2+s,-PI/2-s,true)
    return new T.ExtrudeGeometry(shape,{depth,steps:1,curveSegments:3,bevelSize:.012,bevelThickness:.009,bevelSegments:1}).rotateX(-PI/2)
  }
  function pieces(g,color,metalness,count=n){
    const mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({metalness,roughness:.54,color}),count)
    mesh.receiveShadow=true;mesh.layers.enable(2);mesh.frustumCulled=false
    root.add(mesh)
    return mesh
  }
  const stones=pieces(wedge(r-.44,r+.44,.19),0x43415a,.21)
  const gold=pieces(join([wedge(r-.37,r-.299,.21),wedge(r+.299,r+.37,.21),
    new T.BoxGeometry(.093,.021,.29).rotateY(PI/4).translate(0,.209,0)]),0xf1ac53,.65)
  gold.material.emissive.setHex(0x6a3007)
  const chips=pieces(new T.DodecahedronGeometry(1),0x625b6d,.07,96)
  const blocks=Array.from({length:n},(_,i)=>({
    a:angle*i,split:rand()**3,turn:rand()-.5,loose:i===1||i===2||i===23||i===31,kick:.26+rand()*.68,delay:.08+rand()*.07
  }))
  const fragments=Array.from({length:chips.count},()=>({
    a:rand()*tau,kick:2.1+rand()*5.2,s:.036+rand()**3*.17,travel:1.2+rand()*4.75,delay:rand()*.23
  }))
  // A branching fault continues south, through the gap, towards the tree.
  const lines=[]
  for(let i=0;i<12;i++){
    const a=i*tau/12+.077,points=[[0,0]]
    for(let j=1;j<=13;j++){
      const l=j*(i===0?.75:.32+rand()*.048),t=a+(rand()-.5)*.173
      points.push([l*sin(t),l*cos(t)])
    }
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[u,v]=points[j],w=.126*(1-j/15)
      const dx=cos(a)*w,dz=-sin(a)*w
      lines.push(x+dx,0,z+dz,x-dx,0,z-dz,u+dx,0,v+dz,x-dx,0,z-dz,u-dx,0,v-dz,u+dx,0,v+dz)
    }
  }
  const fault=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide}))
  fault.geometry.setAttribute('position',new T.Float32BufferAttribute(lines,3))
  fault.position.y=.028;root.add(fault)
  let time=-1,settled=false
  function pose(){
    const flash=time<0?0:1-fade(time,.14,1.21)
    fault.visible=chips.visible=time>=0
    fault.material.color.setRGB(.009+flash*4,.005+flash*1.14,.021+flash*.064)
    gold.material.emissiveIntensity=.66+flash*4
    size.set(1,1,1)
    for(const [i,{a,split,turn,loose,kick,delay}] of blocks.entries()){
      const u=clamp((time-delay)/(.36+kick*.33)),fall=fade(u,0,.87),arc=4*u*(1-u)
      const l=r+(loose?1.16:split*.37)*fall
      p.set(l*sin(a),-.145+kick*arc+(loose?.063:.015)*fall,l*cos(a))
      rot.setFromEuler(tilt.set(arc*turn*1.8+fall*(loose?.41:.12*split),a+turn*(loose?.98:.28)*fall,turn*arc,'YXZ'))
      matrix.compose(p,rot,size)
      stones.setMatrixAt(i,matrix);gold.setMatrixAt(i,matrix)
    }
    stones.instanceMatrix.needsUpdate=gold.instanceMatrix.needsUpdate=true
    if(time<0)return
    for(const [i,{a,kick,s,travel,delay}] of fragments.entries()){
      const u=clamp(time-delay,0,kick/8),l=.6+u*travel
      p.set(l*sin(a),.42*s+u*(kick-8*u),l*cos(a))
      rot.setFromEuler(tilt.set(8*u,a,4*u))
      chips.setMatrixAt(i,matrix.compose(p,rot,size.set(s*1.41,s*.47,s)))
    }
    chips.instanceMatrix.needsUpdate=true
  }
  pose()
  return {
    get intact(){return time<0},
    strike(){time=0;settled=false},
    settle(){if(time<0)time=2},
    update(dt,pos){
      const arena=stage.value&&Math.abs(pos.x-courtX)<30
      root.visible=!!arena||!stage.value&&Math.hypot(pos.x,pos.z-centre.z,pos.y)<65
      if(!root.visible)return
      root.position.set(arena?courtX:centre.x,0,arena?0:centre.z)
      root.scale.setScalar(arena?1:1.33)
      if(arena&&time<0)time=2
      if(time>=0&&!settled){time+=dt;pose();settled=time>1.4}
    }
  }
}

// The same battlements frame the duel, with room for the horn sweep and tail.
export function buildCourtStage({put,box,plane,m,kit:k,rock,drum,cap}){
  const rand=random(4326),gold=0xc5914c,slate=0x525972,x=courtX
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
    put(plane,m.floor,x+i*6,-.006,j*6,6,6,1,0x9da6b9,0,-PI/2)
  for(let i=-4;i<=4;i++){
    const u=x+i*5.3,h=4+rand()*3,z=-14.4-rand()
    if(i!==0&&i!==-1){
      box(u,h/2,z,5.38,h,1.17,m.stone,slate)
      box(u,h,z,5.41,.35,1.42,m.trim,0xb1abb3)
      for(const d of [-1,0,1])box(u+1.77*d,h+.58,z,1.08,.87,1.28,m.stone,0x9193a9)
      put(k.ogive,m.plain,u,.16,z+.61,1.82,h*.94,.06,0x1b203a)
      put(k.archivolt,m.edge,u,.16,z+.63,1.91,h*.94,.29,0x9e99ab)
      put(k.giltRib,m.bronze,u,.16,z+.78,2,h*.98,.1,gold)
    }
    if(i%2){
      const a=u+1.95
      put(drum,m.stone,a,h-1,z-3,2.12,h*3,2.12,slate)
      put(cap,m.edge,a,h*2.5-1,z-3,2.33,6.4,2.33,0x373350)
      put(k.pennon,m.cloth,a,.9,z+.82,.87,4.09,.16,0xa53732)
    }
  }
  for(const side of [-1,1]){
    box(x+side*13,1.23,0,1,2.52,29,m.stone,slate)
    for(let i=0;i<31;i++){
      const h=.21+rand()**2*1.41
      put(rock,m.stone,x+side*(6.96+rand()*4.25),h*.37,rand()*18-11,h*1.53,h,h*1.25,slate,i,.3*rand(),rand())
    }
  }
  for(let i=0;i<240;i++){
    const a=rand()*tau,l=4.7+rand()*7
    put(rock,m.plain,x+sin(a)*l,.022,cos(a)*l,.048,.012,.125,i%3?0xa64221:0xec8726,i,.14)
  }
}
