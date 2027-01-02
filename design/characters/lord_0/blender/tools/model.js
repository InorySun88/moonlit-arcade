import * as T from '../../../../../dist/vendor/three.js'
import {createFoe} from '../../../../../dist/foes.js'
import {role} from './role.mjs'

export function materialsOf(m){
 const s={uniforms:{},defines:{},vertexShader:'',fragmentShader:''}
 m.onBeforeCompile(s)
 return s.uniforms
}
// The nine tail fires are a battle effect. The game keeps drawing them, so they stay out of the master.
export function tailFire(o){
 for(;o;o=o.parent)if(o.userData.rest)return true
 return false
}
export function original(textures={}){
 const tex=new Proxy(textures,{get(o,k){
   if(!o[k]){o[k]=new T.Texture();o[k].name=k}
   return o[k]
 }})
 const actor=createFoe(role.id,tex),joints=[],meshes=[],materials=[]
 actor.root.traverse(o=>{
   if(tailFire(o))return
   if(o.isMesh){
     meshes.push(o)
     if(!materials.includes(o.material))materials.push(o.material)
   }else if(o.isGroup||o===actor.root)joints.push(o)
 })
 const face=meshes.find(o=>o.parent===actor.face&&o.geometry.attributes.position.count===127*134)
 const uniforms=materialsOf(face.material)
 const maps=[...new Set(materials.map(m=>m.map?.name).filter(Boolean))]
 return Object.assign(actor,{joints,meshes,materials,faceMesh:face,uniforms,maps})
}
export async function loadOriginal(files){
 const tex={},loader=new T.TextureLoader()
 await Promise.all(Object.keys(files).map(async k=>{
   const m=await loader.loadAsync(files[k])
   m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;m.name=k;tex[k]=m
 }))
 return original(tex)
}
export function lights(scene){
 const hemi=new T.HemisphereLight(0xfff6fa,0xe7cfed,1.76)
 scene.add(hemi)
 for(const [c,e,x,y,z] of [[0xffeee5,2.12,-3,3,4],[0xe1e7ff,.78,3,1,2],[0xffdecd,2.63,1,2,-3]]){
   const l=new T.DirectionalLight(c,e);l.position.set(x,y,z);scene.add(l)
 }
}
