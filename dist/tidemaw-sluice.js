import * as T from './vendor/three.js'
import {PI,tau,sin,cos,join,grid} from './geometry.js'

// A temporary dry dock for the practice encounter. Share the waterway's wet
// stone, running water, turning bronze and reflection shaders, never its map.
export function sluice({scene,home,surfaces:m}){
  const dock=new T.Group(),batches=new Map(),pose=new T.Object3D()
  dock.name='逆潮闸'
  const box=new T.BoxGeometry(),plane=new T.PlaneGeometry(),post=new T.CylinderGeometry(1,1,1,12)
  const gate=new T.TorusGeometry(1,.095,6,36,PI)
  const rim=new T.TorusGeometry(1,.012,5,96)
  const link=new T.TorusGeometry(.19,.044,5,14)
  const stone=0x68869b,iron=0x3f566a,brass=0xdda964,slate=0x223849
  const jade=new T.Color(.084,1.31,1.17),amber=new T.Color(2.86,1.21,.29)
  function put(g,mat,color,x,y,z,w,h=w,d=w,turn=0,rx=0,rz=0){
    if(!batches.has(g))batches.set(g,new Map())
    const byMaterial=batches.get(g)
    if(!byMaterial.has(mat))byMaterial.set(mat,[])
    pose.position.set(home+x,y,z);pose.scale.set(w,h,d)
    pose.rotation.set(rx,turn,rz,'YXZ');pose.updateMatrix()
    byMaterial.get(mat).push([pose.matrix.clone(),color])
  }
  // The inner ring carries the duellists. Beyond its lip is the spillway.
  put(plane,m.tide,0x0e5364,0,-.14,0,57,57,1,0,-PI/2)
  put(new T.CircleGeometry(1,96),m.floor,0x61babe,0,-.007,0,5.63,5.63,1,0,-PI/2)
  put(post,m.stone,stone,0,-.334,0,5.71,.62,5.71)
  for(const r of [3.69,3.9,5.37,5.58])put(rim,m.bronze,brass,0,.012,0,r,r,.89,0,-PI/2)
  for(let i=0;i<64;i++){
    const a=i*tau/64,s=sin(a),c=cos(a)
    put(box,m.edge,stone,4.66*s,-.046,4.66*c,.422,.08,1.38,a)
    put(box,m.bronze,brass,5.19*s,.007,5.19*c,.035,.019,i%4?.226:.44,a)
    if(i%4===0){
      put(box,m.bronze,brass,4.56*s,.004,4.56*c,.32,.027,.32,a+PI/4)
      put(box,m.glow,jade,4.56*s,.021,4.56*c,.16,.017,.16,a+PI/4)
    }
  }
  const spokes=[rim.clone(),rim.clone().scale(.86,.86,1),rim.clone().scale(.29,.29,3)]
  for(let i=0;i<12;i++)spokes.push(box.clone().scale(.052,.67,.079).translate(0,.601,0).rotateZ(tau*i/12))
  const wheel=join(spokes),lamp=new T.OctahedronGeometry(1)
  // The doors and chain hoists curve around the shaft, clear of every combat camera.
  for(let i=-2;i<=2;i++){
    const a=i*tau/9,s=sin(a),c=cos(a)
    const place=(g,mat,tint,x,y,z,w,h=w,d=w,yaw=0,rz=0)=>
      put(g,mat,tint,x*c+z*s,y,z*c-x*s,w,h,d,a+yaw,0,rz)
    place(box,m.stone,slate,0,7,-13.4,10,15,1.3)
    place(gate,m.stone,stone,0,3.43,-10.91,3.82,4.41,6.34)
    for(let j=0;j<=18;j++){
      const a=j*PI/18
      place(box,m.edge,j===9?0xb69b7a:0x667883,4.04*cos(a),3.41+4.72*sin(a),-10.86,j===9?1.37:.88,.653,1.24,0,a)
      place(lamp,m.bronze,brass,3.79*cos(a),3.43+4.36*sin(a),-10.23,.112,.14,.086,0,a)
    }
    place(gate,m.bronze,brass,0,3.43,-10.47,3.67,4.27,.57)
    place(gate,m.bronze,brass,0,3.43,-10.39,3.4,4.03,.64)
    for(let j=-5;j<=5;j++){
      const h=3.41+3.81*Math.sqrt(1-(j/5.55)**2)
      place(box,m.bronze,iron,j*.613,h*.5,-11.36,.116,h,.21)
      place(box,m.bronze,brass,j*.613,h*.5,-11.23,.021,h,.04)
    }
    for(const y of [1,2.96,3.42])place(box,m.bronze,iron,0,y,-11.14,7.81,.16,.32)
    if(i){
      place(wheel,m.turn,brass,0,4.79,-10.77,1.65,1.65,1.65)
      place(lamp,m.glow,jade,0,4.79,-10.53,.176,.34,.176)
    }
    for(const x of [-1,1]){
      place(plane,m.tide,0x208894,x*2.39,2.56,-11.51,1.56,5.41,1)
      place(post,m.stone,stone,x*2.39,.033,-10.91,1.24,.205,.93)
      place(box,m.trim,stone,x*2.39,5.38,-11.17,1.98,.31,.87)
    }
    place(post,m.stone,stone,-3.86,5,-10.65,.715,11,.715)
    for(const y of [.28,1.12,3.21,3.59,7.82])place(post,m.bronze,brass,-3.86,y,-10.65,.835,.162,.835)
    place(box,m.edge,slate,-3.86,1.48,-9.75,1.22,3.36,1.35)
    for(const y of [.24,1.13,2.91])place(box,m.trim,stone,-3.86,y,-9.75,1.47,.26,1.5)
    for(const s of [-1,1])place(box,m.bronze,brass,-3.86+s*.49,2.04,-9.04,.066,1.55,.09)
    place(box,m.trim,brass,-3.86,3.1,-9.75,1.57,.32,1.61)
    place(lamp,m.glow,amber,-3.86,3.74,-9.75,.18,.46,.18)
    for(const s of [-1,1])place(post,m.bronze,brass,-3.86+s*.252,3.74,-9.75,.053,.97,.053)
    place(box,m.bronze,iron,-3.86,4.45,-9.75,.63,.63,.63,0,PI/4)
    for(let j=0;j<11;j++){
      const u=j/11
      place(link,m.bronze,iron,-3.86+u*.92,4.82+4.9*u,-9.72,.91,1.54,1,(j%2)*PI/2,-.192)
    }
  }
  for(const [g,materials] of batches)for(const [mat,rows] of materials){
    const mesh=new T.InstancedMesh(g,mat,rows.length)
    if(mat!==m.floor)mesh.layers.enable(2)
    rows.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.isColor?tint:new T.Color(tint))
    })
    dock.add(mesh)
  }
  // Mist clings to the spillway. Only draw the opposite bank and the water
  // outside the dais, keeping the fighters and front of the lens unobstructed.
  const bank=grid(96,2,(u,v)=>{
    const r=v===0?5.62:8.61
    return [r*sin(tau*u),v===1?12:-.09,r*cos(tau*u)]
  })
  const mist=new T.Mesh(bank,new T.ShaderMaterial({
    uniforms:{time:m.tide.uniforms.time},transparent:true,depthWrite:false,side:T.BackSide,
    vertexShader:`
      varying vec2 gaze;
      void main(){
        gaze=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 gaze;
      void main(){
        float u=gaze.x*6.2831853,y=max(0.,gaze.y*2.-1.);
        float x=u+.31*y+.022*sin(time*.68);
        float shafts=pow(max(0.,sin(9.*x-.21)),8.)*(.63+.37*sin(48.*x+time*.35));
        float curl=.5+.5*sin(17.*u-time*.6+sin(y*15.+time*.37));
        float glow=(.14+curl*.24)*(1.-smoothstep(.02,.23,y))+.49*shafts;
        float shade=smoothstep(.08,1.,y);
        vec3 mist=mix(vec3(.008,.05,.091)+vec3(.02,.25,.27)*glow,vec3(.003,.014,.038),shade);
        gl_FragColor=vec4(mist,.48+.29*shade+.24*max(0.,1.-2.*gaze.y));
      }`
  }))
  mist.position.x=home;mist.renderOrder=-1
  dock.add(mist)
  scene.add(dock)
  return ()=>{
    dock.removeFromParent()
    bank.dispose();mist.material.dispose()
    for(const mesh of dock.children)mesh.dispose?.()
    for(const g of batches.keys())g.dispose()
  }
}
