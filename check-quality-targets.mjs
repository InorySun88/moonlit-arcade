// WebGL allocates render-target attachments on first bind and keeps them until a dispose event.
// Drive the real pipeline with that lifetime model; no WebGL context is needed for this check.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {lighting,pipeline} from './dist/light.js'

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
}finally{
  if(was)Object.defineProperty(globalThis,'devicePixelRatio',was)
  else delete globalThis.devicePixelRatio
}
