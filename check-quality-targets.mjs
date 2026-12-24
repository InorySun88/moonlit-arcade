// WebGL allocates render-target attachments on first bind and keeps them until a dispose event.
// Drive the real pipeline with that lifetime model; no WebGL context is needed for this check.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {lighting,pipeline} from './dist/light.js'
import {createFoe} from './dist/foes.js'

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
  // three.js deletes a program with its last material. Each enemy program gets one extra use, once,
  // so releasing the enemy keeps it linked; every other program keeps its normal lifetime.
  const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),foe=createFoe('court_moth',tex),keys=new Set()
  foe.root.traverse(o=>{if(o.isMesh)keys.add(o.material.customProgramCacheKey())})
  foe.release()
  const programs=[...keys].map(key=>({cacheKey:'standard,'+key+',3',usedTimes:1})),world={cacheKey:'standard,3',usedTimes:1}
  renderer.info={programs:[world,...programs]}
  pipe.render(0,0,0,1,false)
  const late={cacheKey:'standard,late-wraith,3',usedTimes:1}
  renderer.info.programs.push(late)
  for(let i=0;i<3;i++)pipe.render(0,0,0,1,false)
  assert(programs.length>1&&[...programs,late].every(p=>p.usedTimes===2),'an enemy program is deleted with the enemy')
  assert.equal(world.usedTimes,1,'a program that is not an enemy’s was kept')
}finally{
  if(was)Object.defineProperty(globalThis,'devicePixelRatio',was)
  else delete globalThis.devicePixelRatio
}
