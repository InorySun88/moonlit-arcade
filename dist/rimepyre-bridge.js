import * as T from './vendor/three.js'
import {PI,tau,fade,random,grid} from './geometry.js'

// A wide span beyond the two colonnades and the moon court. Share the castle's
// reflective pavement, bronze, marble and drifting petals, only while in this duel.
export function rimepyreBridge(scene,m){
  const x=460,root=new T.Group(),rand=random(617),transform=new T.Object3D()
  root.name='浮庭长桥';scene.add(root)
  const gold=0xffca7e,mint=new T.Color(.38,2.8,2.28),amber=new T.Color(3.9,1.66,.38)
  const pearl=0xd2deee,ink=0x213751,teal=0x417581
  function batch(shape,material,rows){
    const mesh=new T.InstancedMesh(shape,material,rows.length)
    for(const [i,[a,b,c,w,h,d,color,yaw=0,pitch=0,roll=0]] of rows.entries()){
      transform.position.set(x+a,b,c);transform.scale.set(w,h,d)
      transform.rotation.set(pitch,yaw,roll,'YXZ');transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
      mesh.setColorAt(i,color?.isColor?color:new T.Color(color))
    }
    if(material!==m.floor)mesh.layers.enable(2)
    root.add(mesh)
  }
  batch(new T.PlaneGeometry(),m.floor,[[0,-.009,-10,14,42,1,0x8c9dbe,0,-PI/2]])
  const steps=[],metal=[],lanterns=[],jewels=[],crowns=[],petals=[]
  for(const s of [-1,1]){
    for(const [offset,w] of [[4.57,.046],[4.75,.11],[5.47,.03],[5.55,.084]])
      metal.push([offset*s,.006,-10,w,.019,41,gold])
    steps.push([5.12*s,-.006,-10,.62,.012,41,teal],[6.36*s,.046,-10,1.33,.12,41,pearl])
    for(let i=-2;i<10;i++){
      const a=6.5*s,z=-i*3.48,lit=i%2===0
      steps.push([a,.58,z,.51,1.16,.51,pearl],[a,.18,z+.24,.78,.31,.87,ink],
        [a,.29,z-1.74,.24,.43,3.51,pearl],[a,.83,z-1.74,.18,.13,3.51,pearl])
      metal.push([a,1.1,z,.66,.11,.66,gold],[a,.93,z-1.74,.2,.05,3.5,gold],
        [5.12*s,.026,z,.36,.037,.36,gold,PI/4],[5.12*s,.049,z,.25,.023,.25,ink,PI/4])
      for(let j=1;j<7;j++)metal.push([a,.62,z-.5*j,.052,.57,.052,gold,PI/4])
      if(!lit){jewels.push([a,1.34,z,.14,.26,.14,s<0?mint:amber]);continue}
      lanterns.push([a,1.56,z,.25,.74,.25,amber,PI/4])
      for(const u of [-1,1])for(const v of [-1,1])
        metal.push([a+.187*u,1.55,z+.187*v,.039,.85,.039,gold])
      metal.push([a,1.94,z,.74,.07,.74,gold])
      crowns.push([a,2.08,z,.5,.27,.5,teal,PI/4],[a,2.29,z,.093,.35,.093,gold,PI/4])
    }
    for(let j=0;j<60;j++)petals.push([s*(1.51+rand()*6),rand(),3-rand()*19,.025,.046,.011,j%3?0xe8aeeb:0x72e9e0,rand()*3,rand()*3])
  }
  const inlay=[]
  for(const r of [3.31,3.39,3.87,4.03])inlay.push([0,.016,-1.1,r,r,1,gold,0,-PI/2])
  for(let i=0;i<48;i++){
    const a=tau*i/48,s=Math.sin(a),c=Math.cos(a)
    metal.push([s*3.635,.017,c*3.635-1.1,.06,.021,i%4?.13:.39,gold,a])
    if(!(i%4))jewels.push([s*3.635,.032,c*3.635-1.1,.114,.031,.165,i%8?mint:amber,a])
  }
  batch(new T.BoxGeometry(),m.edge,steps)
  batch(new T.BoxGeometry(),m.bronze,metal)
  batch(new T.CylinderGeometry(.8,1,1,4),m.glow,lanterns)
  batch(new T.ConeGeometry(1,1,4),m.bronze,crowns)
  batch(new T.OctahedronGeometry(),m.glow,jewels)
  batch(new T.RingGeometry(.992,1,96),m.bronze,inlay)
  batch(new T.OctahedronGeometry(),m.falling,petals)
  // The horizon wraps behind the oblique attack camera. Map on a distant
  // cylinder to retain parallax between each rank of lamps and the cloud bank.
  const sky=new T.TextureLoader().load('./art/rimepyre_sky.webp')
  sky.colorSpace=T.SRGBColorSpace;sky.wrapS=T.MirroredRepeatWrapping
  const panorama=new T.Mesh(grid(120,1,(u,v)=>{
    const a=(u-.5)*tau-.45
    return [Math.sin(a)*76,(v-.5)*196,-Math.cos(a)*76,.5+(u-.5)*3.04,.49+(v-.5)*3]
  }),new T.MeshBasicMaterial({map:sky,side:T.DoubleSide,color:0xbfc9e9}))
  panorama.position.x=x;panorama.layers.enable(2)
  root.add(panorama)
  return {x,frame(pos,target,aspect,intro,clip,t,distance=1.62){
    const cross=clip.move==='Crossfire'?fade(t,0,.65)*(1-fade(t,1.44,2.25)):0
    const wide=Math.max(0,1.68/aspect-1)
    pos.set(x+3.53-1.04*intro-3.53*cross,1.69-.63*intro+1.48*cross,7.66+1.21*wide+.31*cross)
    target.set(x-.64+.64*cross,1.02+.47*intro+.29*cross,-.86)
    pos.sub(target).multiplyScalar(1+.055*(distance-1.62)).add(target)
    return 52+Math.min(27,wide*22)+2.1*intro-.9*cross
  },release(){
    root.removeFromParent()
    for(const mesh of root.children){mesh.geometry.dispose();if(mesh.isInstancedMesh)mesh.dispose()}
    sky.dispose();panorama.material.dispose()
  }}
}
