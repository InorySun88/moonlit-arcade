import * as T from './vendor/three.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {V,fade,clamp} from './geometry.js'
import {gallery,lens} from './tsubaki-stage.js'
import {discard} from './character-model.js'
import {supply} from './film-files.js'

const path='./art/'
const vertexShader=`
attribute vec4 fxTint,fxTile;
uniform vec4 xf,xfMask,scroll;
uniform float secs;
varying vec4 tint,st;
void main(){
  tint=fxTint;
  #ifdef USE_COLOR_ALPHA
    tint*=color;
  #endif
  vec2 v=uv*fxTile.xy+fxTile.zw;
  st=vec4(v*xf.xy+xf.zw,uv*xfMask.xy+xfMask.zw)+secs*scroll;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform sampler2D tex,mask;
uniform vec4 tone;
uniform float gain,kind,density;
varying vec4 tint,st;
void main(){
  vec4 rgb=texture2D(tex,st.xy),a=texture2D(mask,st.zw);
  vec3 c=rgb.rgb*tint.rgb*tone.rgb;
  float alpha=tint.a*rgb.a*tone.a*a.r*a.a*density;
  if(kind>1.5){
    float k=max(max(rgb.r,rgb.g),rgb.b);
    c/=max(pow(k,.86),.001);alpha*=k;
  }
  if(alpha<.001)discard;
  if(kind<.5){gl_FragColor=vec4(tint.rgb*(.54+rgb.r*.83),alpha);return;}
  float peak=max(c.g,c.b);
  float cool=smoothstep(.018,.30,(peak-c.r)/max(peak,.001));
  c=mix(c,vec3(1.08*peak,.10*peak+.56*c.r,.065*peak+.445*c.r),cool);
  alpha*=1.-.1*cool;
  if(kind>.5&&kind<1.5)c=1.-exp(-1.28*c*gain*max(.0,alpha));else c*=gain;
  gl_FragColor=vec4(c,clamp(alpha,0.,1.));
}`

async function get(file,signal){
  const res=await supply(path+file,{signal})
  if(!res.ok)throw Error('Missing '+file)
  return res
}

// A 30 Hz track keeps the cut, blade flares and particles on the same sample.
// Each draw stores camera-relative matrices, tints and atlas frames in half precision.
async function particles(scene,signal,textures,practice){
  const res=await get('thorns/Flurry.bin',signal)
  const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const n=new DataView(data).getUint32(0,true),base=4+n
  const d=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)))
  const floats=([at,bytes])=>new Float32Array(data,base+at,bytes/4)
  const track=floats(d.track),words=new Uint16Array(data,base),secs={value:0}
  if(practice){
    const landing=floats(d.landing)
    track.set(landing,track.length-landing.length)
  }
  const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
  white.needsUpdate=true
  textures.push(white)
  const loader=new T.TextureLoader()
  const maps=await Promise.all(d.textures.map(async({bytes:[at,len],wrap})=>{
    const url=URL.createObjectURL(new Blob([new Uint8Array(data,base+at,len)],{type:'image/webp'}))
    try{
      const tex=await loader.loadAsync(url)
      textures.push(tex)
      ;[tex.wrapS,tex.wrapT]=wrap
      return tex
    }finally{URL.revokeObjectURL(url)}
  }))
  signal.throwIfAborted()
  const meshes=d.batches.map(({geo,props,order,depth,count})=>{
    if(!count)return
    const {position,uv,color,index}=d.meshes[geo],g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(floats(position),3))
    g.setAttribute('uv',new T.BufferAttribute(floats(uv),2))
    if(color)g.setAttribute('color',new T.BufferAttribute(floats(color),4))
    if(index)g.setIndex(new T.BufferAttribute(new Uint16Array(data,base+index[0],index[1]/2),1))
    const uniforms={secs}
    for(const [k,v] of Object.entries(props)){
      uniforms[k]={value:k==='tex'||k==='mask'?maps[v]||white:Array.isArray(v)?new T.Vector4(...v):v}
    }
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:props.kind===0,depthTest:depth,vertexColors:!!color,side:T.DoubleSide,
      blending:props.kind===1?T.CustomBlending:T.NormalBlending,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor,
      forceSinglePass:true,vertexShader,fragmentShader,uniforms})
    const m=new T.InstancedMesh(g,mat,count)
    for(const key of ['fxTint','fxTile'])g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(count*4),4))
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.renderOrder=order;m.frustumCulled=false;m.visible=false
    scene.add(m)
    return m
  })
  function draw(f,cam){
    secs.value=f/30
    for(const mesh of meshes)if(mesh)mesh.visible=false
    for(const [id,count,start] of d.frames[f]){
      const m=meshes[id],a=m.geometry.attributes
      m.visible=true;m.count=count;m.position.copy(cam.position)
      let pos=start
      for(const attr of [m.instanceMatrix,a.fxTint,a.fxTile]){
        const size=count*attr.itemSize
        for(let i=0;i<size;i++)attr.array[i]=T.DataUtils.fromHalfFloat(words[pos++])
        attr.needsUpdate=true
      }
    }
  }
  return {draw,track,foreground:d.framing??(d.foreground?[d.foreground]:[]),pit:d.pit,blur:d.blur,shakes:d.shakes,hits:d.hits,cuts:d.cuts,frames:d.frames.length}
}

// The particle blend is authored in display space. Keep this pass local to the cutscene.
function display(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);')
}
export async function thornFlurry(lite,practice,signal,withSound=true){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.018,480)
  camera.layers.enable(2)
  const stage=lens(scene,camera,lite),textures=[],variants=new Map(),wounds=new Map(),monster=new T.Group()
  const load=async file=>new GLTFLoader().parseAsync(await (await get(file,signal)).arrayBuffer(),'')
  let cue
  function dispose(){
    cue?.stop()
    stage.dispose()
    for(const m of variants.values())m.dispose()
    for(const m of wounds.values())m.dispose()
    for(const t of textures)t.dispose()
    scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
    discard({scene})
  }
  try{
    const [fx,hall,rival,sound]=await Promise.all([
      particles(scene,signal,textures,practice),load('cast/ThornGallery.glb'),practice?null:load('cast/ThornSentinel.glb'),
      withSound?get('thorns/Flurry.m4a',signal).then(r=>r.arrayBuffer()).catch(()=>null):null
    ])
    signal.throwIfAborted()
    const light=gallery(scene,hall.scene,fx.pit,fx.hits.at(-1))
    // Frame the hovering actor independently of the distant courtyard.
    const foreground=new T.Group()
    scene.add(monster,foreground)
    const mats=new Set()
    let idle,hit,mixer
    if(rival){
      const foe=rival.scene
      monster.add(foe)
      mixer=new T.AnimationMixer(foe)
      ;[idle,hit]=rival.animations.map((clip,i)=>{
        const a=mixer.clipAction(clip)
        a.play();a.paused=true;a.weight=i?0:1
        return a
      })
      mixer.update(0);foe.updateMatrixWorld(true)
      foe.traverse(o=>{if(o.isMesh){mats.add(o.material);o.frustumCulled=false;o.skeleton?.update()}})
      const box=new T.Box3().setFromObject(foe,true),scale=2.35/(box.max.y-box.min.y)
      foe.scale.multiplyScalar(scale);foe.position.y-=box.min.y*scale
    }
    scene.traverse(o=>{if(o.material&&!o.material.isShaderMaterial)o.material.onBeforeCompile=display})
    const hips=V(),head=V(),target=V()
    const position=V(),rotation=new T.Quaternion(),scale=V()
    const swapped=[],poses=new WeakMap()
    // Sample the special move only for this render, then restore the live pose.
    function sample(actor,f){
      if(!poses.has(actor)){
        const clip=T.AnimationClip.findByName(actor.animations,'ThornFlurry')
        const mixer=new T.AnimationMixer(actor)
        const action=mixer.clipAction(clip)
        const gear=actor.children.filter(o=>o.name.startsWith('Kaeritoge_'))
        poses.set(actor,{mixer,action,gear})
      }
      const {mixer,action,gear}=poses.get(actor)
      action.play();action.paused=true;action.time=f/30;mixer.update(0)
      const hidden=gear.filter(o=>o.visible)
      for(const o of hidden)o.visible=false
      return ()=>{action.stop();for(const o of hidden)o.visible=true}
    }
    function flash(m,punch){
      m.emissive.set(0xff302e)
      m.emissiveIntensity=punch*.125+.009
    }
    const unlitRed=new T.Color(0xff302e)
    function borrow(o,punch,combatBody=false){
      // Preserve the six approved preview cuts, including their original
      // array-material and unlit handling. Only detached combat victims adapt.
      if(!o.material||o.material.isShaderMaterial||Array.isArray(o.material)&&!combatBody)return
      const original=o.material,pool=punch===undefined?variants:wounds
      function variant(src){
        if(src.isShaderMaterial)return src
        if(!pool.has(src)){
          const copy=src.clone()
          copy.onBeforeCompile=display
          pool.set(src,copy)
        }
        const m=pool.get(src)
        if(punch!==undefined){
          if(m.emissive)flash(m,punch)
          else if(combatBody&&m.color)m.color.copy(src.color).lerp(unlitRed,Math.min(1,punch*.125+.009))
        }
        return m
      }
      swapped.push([o,original])
      o.material=Array.isArray(original)?original.map(variant):variant(original)
    }
    function render(renderer,actor,foe,f,motion,audio){
      const {track,hits,shakes}=fx,at=f*14
      camera.position.fromArray(track,at);camera.quaternion.fromArray(track,at+3)
      monster.position.fromArray(track,at+7)
      monster.quaternion.fromArray(track,at+10)
      const rising=f>=277&&f<347
      const punch=Math.max(...hits.map(c=>Math.exp(-(((f-c)/(rising?2.1:3.5))**2))))
      const age=f-(hits.findLast(i=>i<=f)??-60)
      const recover=rising?fade(hits.find(i=>i>f)-f,0,3):1
      const knock=f>=hits.at(-2)?fade(f,hits.at(-2),hits.at(-2)+3):fade(age,0,2)*fade(age,22,7)*recover
      target.copy(monster.position);target.y+=2.35*.53
      if(mixer){
        idle.time=(f/30)%idle.getClip().duration;idle.weight=1-knock
        hit.time=clamp((f>=hits.at(-2)?Math.min(f-hits.at(-2),11):age)/30,0,hit.getClip().duration*.9);hit.weight=knock;mixer.update(0)
        for(const m of mats)flash(m,punch)
      }
      let rush=0
      if(motion){
        for(const [a,b,rx,ry,ax,ay] of shakes)if(f>=a&&f<b){
          const k=(f-a)*Math.PI/15
          camera.rotateX(.0021*ay*Math.sin(ry*k)*fade(f,b,a))
          camera.rotateY(.0021*ax*Math.cos(rx*k)*fade(f,b,a))
        }
        for(const [a,b,strength] of fx.blur)if(f>=a&&f<b)rush=Math.max(rush,strength*Math.sin((f-a)*Math.PI/(b-a)))
      }
      const parent=actor.parent,enemy=practice&&foe?.root,home=enemy?.parent
      const restore=sample(actor,f),visible=actor.visible
      try{
        const offset=fx.foreground.findLast(([start])=>f>=start)
        if(offset)foreground.position.fromArray(offset,1)
        const layer=offset?foreground:scene
        actor.visible=true;layer.add(actor);actor.traverse(borrow)
        if(enemy){
          position.copy(enemy.position);rotation.copy(enemy.quaternion);scale.copy(enemy.scale)
          monster.add(enemy)
          enemy.position.set(0,0,0);enemy.quaternion.identity();enemy.scale.setScalar(2.35/foe.height)
          if(foe.reaction){
            // The partner player lends its isolated Idle sampler. Drive the
            // existing hit reaction with the sentinel's exact recovery clock.
            foe.reaction.sample('Idle',f/30)
            if(knock)foe.reaction.reel(.41*knock,.13*knock,-.16*knock)
            enemy.traverse(o=>borrow(o,punch,foe.combatBody))
          }else enemy.traverse(borrow)
        }
        actor.getObjectByName('Pelvis').getWorldPosition(hips)
        actor.getObjectByName('Head').getWorldPosition(head)
        light(camera,f,hips,target,punch,rising)
        fx.draw(f,camera)
        stage.render(renderer,rising?target:head,rush)
      }finally{
        for(const [o,m] of swapped)o.material=m
        swapped.length=0
        restore();actor.visible=visible;parent.add(actor)
        if(enemy){
          home.add(enemy)
          enemy.position.copy(position);enemy.quaternion.copy(rotation);enemy.scale.copy(scale)
          enemy.updateMatrixWorld(true)
        }
      }
      if(sound&&audio?.enabled)cue??=audio.clip(sound)
      cue?.sync(f/30)
    }
    return {render,dispose,pause:()=>cue?.stop(),hits:fx.hits,duration:fx.frames/30,
      accents:[...fx.cuts,...fx.hits].sort((a,b)=>a-b)}
  }catch(e){dispose();throw e}
}
