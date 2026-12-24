// WebGL allocates render-target attachments on first bind and keeps them until a dispose event.
// Drive the real pipeline with that lifetime model; no WebGL context is needed for this check.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {lampsInView,lighting,pipeline} from './dist/light.js'

const was=Object.getOwnPropertyDescriptor(globalThis,'devicePixelRatio')
try{
  Object.defineProperty(globalThis,'devicePixelRatio',{value:1,configurable:true})
  for(const halfFloat of [true,false]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(),canvas={clientWidth:320,clientHeight:180}
    let color,allocated,disposals=0,ratio=0
    const renderer={domElement:canvas,extensions:{has:()=>halfFloat},shadowMap:{},
      setPixelRatio:r=>{ratio=r},setSize(){},
      getDrawingBufferSize:v=>v.set(Math.floor(canvas.clientWidth*ratio),Math.floor(canvas.clientHeight*ratio)),
      setRenderTarget(t){
        if(!t?.depthTexture||t.texture.format!==T.RGBAFormat)return
        if(!color){
          color=t;t.addEventListener('dispose',()=>{allocated=undefined;disposals++})
        }
        assert.equal(t,color)
        allocated??=t.samples
        assert.equal(allocated,t.samples,'colour target reused attachments built for a different MSAA count')
      },
      render(){}}
    const pipe=pipeline(renderer,scene,camera,lighting(scene,{}))
    function frame(q,w,h,expectedDisposals){
      const old=disposals
      canvas.clientWidth=w;canvas.clientHeight=h;pipe.resize(q);pipe.render(0,0,0,1,false)
      assert.equal(color.samples,halfFloat?[0,2,4][q]:0)
      assert.equal(disposals-old,expectedDisposals,'invalidate only on size or sample changes')
    }
    frame(1,320,180,0);frame(0,330,180,1) // acquire single-sample attachments in Performance
    frame(1,330,180,+halfFloat);frame(2,330,180,+halfFloat);frame(2,330,180,0)
    frame(0,330,180,+halfFloat);frame(1,330,180,+halfFloat)
    frame(0,180,330,1);frame(1,330,180,1) // resolution and sample count change together
    // The post pass reads depth only for blur and the victory cut; every such frame must resolve it.
    for(const [focus,rift,resolved] of [[0,null,false],[2,null,true],[0,new T.Vector4(.5,.5,0,-1),true],[0,new T.Vector4(.5,.5,0,1),false]]){
      pipe.render(0,0,focus,1,false,0,rift)
      assert.equal(color.resolveDepthBuffer,resolved)
    }
  }
  // Lit programs are rebuilt when the number of visible point lights changes, so a guard,
  // a chest or battle must take the spare slot instead of adding one.
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),prop=new T.Group(),counts=[]
  prop.add(new T.PointLight());prop.visible=false
  scene.add(new T.PointLight(),new T.PointLight(),prop)
  const count=()=>{let n=0;scene.traverseVisible(o=>{if(o.isPointLight)n++});return n}
  const renderer={domElement:{clientWidth:320,clientHeight:180},extensions:{has:()=>true},shadowMap:{},
    setPixelRatio(){},setSize(){},getDrawingBufferSize:v=>v.set(320,180),setRenderTarget(){},
    render(s,c){if(s===scene&&c===camera)counts.push(count())}}
  const pipe=pipeline(renderer,scene,camera,lighting(scene,{}))
  for(const shown of [false,true,false]){prop.visible=shown;pipe.render(0,0,0,1,false)}
  assert.deepEqual(counts,[3,3,3],'the visible point light count changed between frames')
  // The world shader loops over the listed lamps only. Every point on screen must still get each
  // lamp within its sqrt(39) metre range, in the usual order and with its own colour flag.
  const {U}=lighting(new T.Scene(),{}),view=new T.PerspectiveCamera(48,844/390,.035,180),p=new T.Vector3()
  let hidden=0
  for(let turn=0;turn<12;turn++){
    view.position.set(turn,1.5,-turn);view.rotation.set(.3*Math.sin(turn),turn*Math.PI/6,0,'YXZ');view.updateMatrixWorld()
    U.lamps.value.forEach((v,i)=>{
      if(i===9)v.set(0,-80,0) // an empty slot
      else v.set(turn+(3+i*1.7)*Math.cos(i*2.4),2+i%3,-turn+(3+i*1.7)*Math.sin(i*2.4))
      U.tapers.value[i]=i%2
    })
    lampsInView(U,view)
    const seen=U.lampsSeen.value.slice(0,U.lampCount.value)
    const order=seen.map(l=>U.lamps.value.findIndex((v,i)=>v.x===l.x&&v.y===l.y&&v.z===l.z&&U.tapers.value[i]===l.w))
    assert(order.every((n,i)=>n>=0&&(!i||n>order[i-1])),'a listed lamp moved, changed colour or lost its place')
    hidden+=10-seen.length
    for(let x=-1;x<=1;x+=.25)for(let y=-1;y<=1;y+=.25)for(const far of [.1,1,3,6,10,16,24]){
      p.set(x,y,.5).unproject(view).sub(view.position).setLength(far).add(view.position)
      U.lamps.value.forEach((v,i)=>{if(v.distanceToSquared(p)<=39)assert(order.includes(i),'a lamp that lights the screen was left out')})
    }
  }
  assert(hidden>30,'lamps out of reach are still sent to every pixel')
}finally{
  if(was)Object.defineProperty(globalThis,'devicePixelRatio',was)
  else delete globalThis.devicePixelRatio
}
