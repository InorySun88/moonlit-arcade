// WebGL allocates render-target attachments on first bind and keeps them until a dispose event.
// Drive the real pipeline with that lifetime model; no WebGL context is needed for this check.
import assert from 'node:assert/strict'
import './check-ground-reflection.mjs'
import * as T from './dist/vendor/three.js'
import {lighting,pipeline} from './dist/light.js'
import {createFoe} from './dist/foes.js'

const was=Object.getOwnPropertyDescriptor(globalThis,'devicePixelRatio')
try{
  Object.defineProperty(globalThis,'devicePixelRatio',{value:1,configurable:true})
  for(const halfFloat of [true,false]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(),canvas={clientWidth:320,clientHeight:180}
    let color,allocated,disposals=0,ratio=0,clears=0
    const renderer={domElement:canvas,extensions:{has:()=>halfFloat},shadowMap:{},
      setPixelRatio:r=>{ratio=r},setSize(){clears++},
      getDrawingBufferSize:v=>v.set(Math.floor(canvas.clientWidth*ratio),Math.floor(canvas.clientHeight*ratio)),
      setRenderTarget(t){
        this.target=t
        if(!t?.depthTexture||t.texture.format!==T.RGBAFormat)return
        if(!color){
          color=t;t.addEventListener('dispose',()=>{allocated=undefined;disposals++})
        }
        assert.equal(t,color)
        allocated??=t.samples
        assert.equal(allocated,t.samples,'colour target reused attachments built for a different MSAA count')
      },
      // The canvas has no depth buffer (see game.js): only the flat colour pass may be drawn on it.
      render(s){if(!this.target)assert(s!==scene&&s.children.length===1&&s.children[0].material.uniforms.image,'the scene was drawn on the canvas')}}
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
    // Setting even the same size clears the canvas: only a real change may, and it must say so.
    const cleared=clears
    assert.equal(pipe.resize(),false);assert.equal(clears,cleared)
    canvas.clientHeight=181;assert.equal(pipe.resize(),true);assert.equal(clears,cleared+1)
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
  {
    const pack=new T.Group(),guests=Array.from({length:5},(_,i)=>new T.PointLight(0xff7711,.11+i*.027,.32+i*.1,1.79))
    pack.add(...guests)
    const waveScene=new T.Scene(),cam=new T.PerspectiveCamera(),lights=lighting(waveScene,{})
    waveScene.add(new T.PointLight(),new T.PointLight(),new T.PointLight(),pack)
    const snapshots=[]
    const draw={...renderer,render(s,c){if(s!==waveScene||c!==cam)return;let total=0,real=[]
      s.traverseVisible(o=>{if(o.isPointLight){total++;if(guests.includes(o))real.push([o.id,o.intensity,o.distance])}})
      snapshots.push({total,real})}}
    const wave=pipeline(draw,waveScene,cam,lights),ordinary=waveScene.children.map(o=>o.id)
    for(const [enabled,n,expect] of [[false,0,3],[true,2,6],[true,1,6],[true,0,6],[true,2,6],[true,3,6],[true,5,8],[false,1,4],[false,0,3]]){
      lights.waveLanterns=enabled;guests.forEach((l,i)=>{l.visible=i<n;l.intensity+=.013})
      const expected=guests.slice(0,n).map(l=>[l.id,l.intensity,l.distance])
      wave.render(0,0,0,1,false)
      assert.deepEqual(snapshots.at(-1),{total:expect,real:expected},'never drop/reorder/freeze a real light, even above the reserve')
    }
    assert.deepEqual(waveScene.children.map(o=>o.id),ordinary,'extra slots survived the encounter')
  }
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
  // A model rehearsed behind the opening must leave no trace: nothing on the canvas, the live shadow
  // map, visibility, layers and sorting spheres as before, and its shadow pass only where one is drawn.
  {
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(),guide=new T.Group(),sun=new T.DirectionalLight()
    const live=new T.WebGLRenderTarget(1,1),ready=new Set(),compiled=[],uploads=[],draws=[]
    const map=new T.Texture({}),mesh=(o,mat)=>{o.material=mat;guide.add(o);return o}
    const dress=mesh(new T.SkinnedMesh(new T.BufferGeometry()),new T.MeshStandardMaterial({map}))
    const boots=mesh(new T.Mesh(),new T.MeshStandardMaterial()),spareBody=mesh(new T.Mesh(),new T.MeshStandardMaterial())
    spareBody.visible=guide.visible=false;sun.castShadow=true;sun.shadow.map=live;scene.add(sun,guide)
    let target=null,lost=false,broken=false,parallel=true,fault=''
    const renderer={domElement:{clientWidth:320,clientHeight:180},extensions:{has:()=>parallel},shadowMap:{},
      getContext:()=>({isContextLost:()=>lost}),
      setPixelRatio(){},setSize(){},getDrawingBufferSize:v=>v.set(320,180),setRenderTarget(t){target=t},
      properties:{get:m=>({currentProgram:{isReady:()=>ready.has(m)}})},
      compile(o){assert(target);if(fault==='compile')throw Error(fault);compiled.push(o)},initTexture(t){if(fault==='upload')throw Error(fault);uploads.push(t)},
      render(s,c){
        assert(target,'a rehearsal reached the canvas')
        assert.notEqual(sun.shadow.map,live)
        const seen=[];s.traverseVisible(o=>{if(o.isMesh&&o.layers.test(c.layers))seen.push(o)})
        assert(sun.layers.test(c.layers));if(broken)throw Error('broken draw')
        draws.push([...seen,this.shadowMap.needsUpdate])
      }}
    const pipe=pipeline(renderer,scene,camera,lighting(scene,{}))
    const untouched=()=>{
      assert.equal(target,null);assert.equal(guide.visible,false);assert.equal(sun.shadow.map,live);assert.equal(dress.boundingSphere,null)
      for(const o of [sun,dress,boots])assert.equal(o.layers.mask,1)
    }
    const run=n=>{for(let i=0;i<n;i++){pipe.rehearse(guide);untouched()}}
    run(5);assert.deepEqual(compiled,[dress,boots]);assert.deepEqual(uploads,[map]);assert.equal(draws.length,0,'drawn before its program was linked')
    ready.add(dress.material);ready.add(boots.material)
    // During play it is not offered where links cannot run in parallel.
    parallel=false;assert.equal(pipe.prepare,undefined);parallel=true
    run(2)
    assert.deepEqual(draws,[[dress,true],[boots,true]]);assert.equal(pipe.rehearse(guide),false)
    // Nothing is asked of a lost context, the restored one starts from nothing, and a failed draw
    // leaves no trace either.
    const restore=()=>{renderer.properties={...renderer.properties}}
    lost=true;restore();assert(pipe.prepare(guide));assert.equal(compiled.length,2);lost=false
    run(4);assert.deepEqual(compiled.slice(2),[dress,boots]);assert.equal(draws.length,3)
    broken=true;assert.throws(()=>pipe.prepare(guide),/broken draw/);untouched()
    // A failed operation may fall back this time, but cached progress must not skip it on a later attempt.
    broken=false;assert(pipe.prepare(guide),'failed draw was cached as complete');untouched()
    assert.equal(draws.length,4);assert.equal(pipe.prepare(guide),false)
    restore();fault='compile';assert.throws(()=>pipe.prepare(guide),/compile/);untouched()
    fault='';assert(pipe.prepare(guide));assert.equal(compiled.at(-1),dress,'failed compile was not retried')
    assert(pipe.prepare(guide));const beforeUploads=uploads.length
    fault='upload';assert.throws(()=>pipe.prepare(guide),/upload/);untouched()
    fault='';assert(pipe.prepare(guide));assert.equal(uploads.length,beforeUploads+1);assert.equal(uploads.at(-1),map)
    run(2);assert.equal(draws.length,6);compiled.length=draws.length=2;uploads.length=1
    pipe.resize(0);run(5);assert.deepEqual(draws.slice(2),[[dress,false],[boots,false]]);assert.equal(pipe.rehearse(guide),false)
    // three.js replaces its properties with a restored context, and every program and texture is gone.
    renderer.properties={...renderer.properties};run(5);assert.equal(compiled.length,6);assert.equal(uploads.length,3);assert.equal(draws.length,6);assert.equal(pipe.rehearse(guide),false)
  }
}finally{
  if(was)Object.defineProperty(globalThis,'devicePixelRatio',was)
  else delete globalThis.devicePixelRatio
}
