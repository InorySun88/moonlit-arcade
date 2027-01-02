import * as T from './vendor/three.js'
import {rise} from './tower.js'

// The masonry shader projects instanceMatrix * position (not modelMatrix).
// Register only the castle's static vertex data, never other meshes using the same material.
const batches=new WeakMap(),dry=new WeakMap(),depthDust=new WeakMap(),chestColour=new WeakMap()
// Only the chest's optional shader preparation uses this hook. It runs after the ordinary
// colour pass, never during a mirror / shadow pass. Do not overwrite another owner's hook.
export function installChestColourHook(scene,step){
  if(Object.hasOwn(scene,'onAfterRender')||scene.onAfterRender!==T.Object3D.prototype.onAfterRender)return
  function remove(){
    if(chestColour.get(scene)===hook)chestColour.delete(scene)
    if(scene.onAfterRender===hook)delete scene.onAfterRender
  }
  function hook(renderer,drawn,camera){
    if(scene.onAfterRender!==hook){remove();return}
    if(drawn===scene&&camera.layers.mask===1)step(renderer,camera)
  }
  chestColour.set(scene,hook);scene.onAfterRender=hook
  return remove
}
function unknownSceneAfter(scene){
  const after=scene.onAfterRender
  return after!==T.Object3D.prototype.onAfterRender&&(!chestColour.has(scene)||after!==chestColour.get(scene))
}
// Only depthLimitDust's per-camera index selection has no effect outside its own points.
// Capture the exact owner, objects and function; replacing any one falls back to drawing.
export function registerDepthSortedDust(points){
  depthDust.set(points,[points.onBeforeRender,points.geometry,points.material])
}
export function registerGroundBatch(mesh){
  const g=mesh.geometry,p=g.attributes.position
  if(!p||p.usage!==T.StaticDrawUsage||p.isInterleavedBufferAttribute||Object.keys(g.morphAttributes).length)return
  const box=new T.Box3().setFromBufferAttribute(p)
  batches.set(mesh,{g,p,v:p.version,box})
}
export function dryShader(m){
  dry.set(m,[m.vertexShader,m.fragmentShader])
  return m
}
const standard=new Set([T.MeshStandardMaterial,T.MeshPhysicalMaterial,T.MeshPhongMaterial,T.MeshLambertMaterial,T.MeshBasicMaterial,T.PointsMaterial,T.LineBasicMaterial,T.SpriteMaterial])
// Interpolate the same spelling into GLSL. The runtime shader is unchanged.
export const mirrorFadeEnd='.68'
const identity=new T.Matrix4(),pad=Number(mirrorFadeEnd)+.02

export function groundReceiverTest(lights,vertex,fragment,texture,groundHook){
  const {floor,seal}=lights.surfaces,covered=lights.early.get(floor).colour,seen=new Set()
  let plane,mask,possible,found,sceneRoot
  function inspect(m,o){
    if(!m||m.visible===false||m.colorWrite===false)return // a depth-only draw shows nothing
    // An unknown shader, an unregistered FLOOR/SEAL, or an overridden compiler cannot prove absence.
    if(m!==floor&&m!==seal&&m!==covered){
      if(seen.has(m))return
      seen.add(m)
      const flags=m.defines
      if((!flags||!('FLOOR' in flags)&&!('SEAL' in flags))&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&m.onBeforeRender===T.Material.prototype.onBeforeRender){
        const registered=dry.get(m)
        if(registered&&m.vertexShader===registered[0]&&m.fragmentShader===registered[1]){
          // Other castle shaders share the mirror uniform, but their missing FLOOR define excludes its sample.
          // Do not ignore a target explicitly bound to any other active texture slot.
          for(const k in m.uniforms)if((k!=='mirror'||m.fragmentShader!==fragment)&&m.uniforms[k]?.value===texture){possible=true;return}
          return
        }
        if(standard.has(m.constructor)&&!m.uniforms){
          for(const k in m)if(m[k]===texture){possible=true;return}
          return
        }
      }
      possible=true;return
    }
    const b=batches.get(o)
    if(!b||!o.isInstancedMesh||o.isSkinnedMesh||o.morphTexture||o.morphTargetInfluences||
      o.material!==m||o.geometry!==b.g||b.g.attributes.position!==b.p||b.p.version!==b.v||
      b.p.usage!==T.StaticDrawUsage||Object.keys(b.g.morphAttributes).length||!o.matrixWorld.equals(identity)||
      o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||m.onBeforeRender!==T.Material.prototype.onBeforeRender||
      m.vertexShader!==vertex||m.fragmentShader!==fragment||!m.defines?.FLOOR||m.uniforms.plane!==lights.U.plane||m.uniforms.mirror!==lights.U.mirror||
      Object.keys(m.defines).some(k=>k!=='FLOOR'&&k!=='SEAL'&&k!=='TEXTURED')||
      !o.instanceMatrix?.isInstancedBufferAttribute||o.instanceMatrix.itemSize!==16||o.instanceMatrix.normalized||o.instanceMatrix.meshPerAttribute!==1||
      !Number.isInteger(o.count)||o.count<0||o.count>o.instanceMatrix.count){possible=true;return}
    if(o.count&&(o.layers.mask&mask))found=true
    const {min:a,max:z}=b.box,e=o.instanceMatrix.array
    for(let i=0;i<16*o.count;i+=16){
      const x=e[i+1],y=e[i+5],w=e[i+9],t=e[i+13]
      // Exact vertical extent of the local AABB under this frame's instance transform.
      const l=t+Math.min(x*a.x,x*z.x)+Math.min(y*a.y,y*z.y)+Math.min(w*a.z,w*z.z)
      const h=t+Math.max(x*a.x,x*z.x)+Math.max(y*a.y,y*z.y)+Math.max(w*a.z,w*z.z)
      const roundoff=(Math.abs(t)+Math.abs(x)*Math.max(Math.abs(a.x),Math.abs(z.x))+Math.abs(y)*Math.max(Math.abs(a.y),Math.abs(z.y))+Math.abs(w)*Math.max(Math.abs(a.z),Math.abs(z.z))+Math.abs(plane))*1e-6
      if(!(e[i+3]===0&&e[i+7]===0&&e[i+11]===0&&e[i+15]===1&&Number.isFinite(l)&&Number.isFinite(h)&&(h<plane-pad-roundoff||l>plane+pad+roundoff))){possible=true;return}
    }
  }
  function visit(o){
    if(possible||!o.visible)return
    // Three may expose a different child during projectObject, after our colour-layer walk.
    if(o.isLOD&&o.autoUpdate){possible=true;return}
    if(o!==sceneRoot&&(o.layers.mask&(mask|4))&&('material' in o)){
      if(o.onAfterRender!==T.Object3D.prototype.onAfterRender){possible=true;return}
      if(o.onBeforeRender!==T.Object3D.prototype.onBeforeRender){
        const known=depthDust.get(o)
        if(!o.isPoints||!known||o.onBeforeRender!==known[0]||o.geometry!==known[1]||o.material!==known[2]){possible=true;return}
      }
      const m=o.material
      if(Array.isArray(m)){for(const v of m){inspect(v,o);if(possible)break}}
      else inspect(m,o)
    }
    for(let i=0;!possible&&i<o.children.length;i++)visit(o.children[i])
  }
  return (scene,camera,y,ordinaryWalk)=>{
    // Deck height is only a cheap rejection. It can never decide to skip a pass.
    if(!ordinaryWalk||!Number.isFinite(y)||Math.abs(y-Math.round(y/rise)*rise)<=.71||!ordinaryWalk()||scene.overrideMaterial||scene.onBeforeRender!==groundHook||unknownSceneAfter(scene)||scene.background===texture||scene.environment===texture)return false
    plane=y;mask=camera.layers.mask;possible=found=false;sceneRoot=scene;seen.clear()
    visit(scene)
    seen.clear();sceneRoot=null
    return found&&!possible
  }
}
