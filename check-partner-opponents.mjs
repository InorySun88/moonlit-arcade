// Decode production GLBs and exercise their real bone/mesh graphs in Node.
// No GPU timing or texture fidelity is inferred from this CPU suite.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from './dist/vendor/three.js'
import {createFoe} from './dist/foes.js'
import {reflection} from './dist/mirror-actors.js'
import {setModelQuality} from './dist/character-model.js'
import {partnerOpponent} from './dist/partner-opponent.js'
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const native=fetch
globalThis.fetch=async(req,opt)=>{
  const u=new URL(req.url??req.href??req,import.meta.url)
  if(u.protocol==='blob:')return native(req,opt)
  assert(u.protocol==='file:'&&/\/art\/cast\/[^/]+\.glb(?:\.gz\.[12])?$/.test(u.pathname),u.href)
  opt?.signal?.throwIfAborted()
  const result=new Response(await readFile(u))
  Object.defineProperty(result,'url',{value:u.href})
  return result
}
const V=()=>new T.Vector3(),tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
const cases=['secret_1_0','mob_1_6','corridor_cc003','court_ember','court_thread','court_tide','court_frost','lord_1',
  'lord_0','secret_8_3','raid_bellwarden','raid_vesperlich','raid_tidemaw','raid_rimepyre']
function profile(world){
  const a=[];world.traverse(o=>a.push([o.id,o.parent?.id,o.visible,o.frustumCulled,
    o.material?.id,...[].concat(o.material||[]).map(m=>[m.id,m.color?.getHex(),m.emissive?.getHex(),m.opacity]),
    o.skeleton?.uuid,o.matrixAutoUpdate,...o.matrixWorld.elements,...o.position,...o.quaternion,...o.scale,...(o.morphTargetInfluences||[])]))
  return JSON.stringify(a)
}
const bound=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true)}
for(const tier of ['lite','full']){
  setModelQuality(tier==='lite'?1:2)
  for(const id of (process.argv[2]?.split(',')||cases)){
    const world=new T.Scene(),entry={scene:world,home:0,role:'battle'}
    const a=createFoe(id,tex,undefined,entry),unit={instanceId:'selected_'+id,monsterId:id,hp:30}
    Object.assign(a,{key:unit.instanceId,id});world.add(a.root)
    const skin=a.filmSkin??a.skin
    if(skin){assert(await skin.start(),id+' mounted');assert.equal(skin.tier,tier)}
    a.root.position.set(6,0,8);a.root.rotation.y=.4;a.pose(.42);world.updateMatrixWorld(true)
    const before=profile(world)
    for(const film of ['fujino','tsubaki']){
      const v=partnerOpponent(a,unit,film),orig=skin?.scene||a.root
      assert.equal(v.source,orig);assert.equal(v.unit,unit);assert(v.same(a,unit))
      assert(!v.same({...a},unit)&&!v.same(a,{...unit}))
      const originalBones=new Set(),originalGeometry=new Set(),materials=new Set()
      orig.traverse(o=>{if(o.isBone)originalBones.add(o);if(o.isMesh){originalGeometry.add(o.geometry);materials.add(o.material)}})
      let count=0
      v.skin.scene.traverse(o=>{if(o.isMesh){
        count++;assert(originalGeometry.has(o.geometry));assert(materials.has(o.material))
        assert(!o.isSkinnedMesh||o.skeleton.bones.every(b=>b&&!originalBones.has(b)))
        assert(!['Tide pool','Spindrift'].includes(o.name))
      }})
      assert(count>0);v.skin.sample('Idle',.38);v.skin.reel(.39,.12,-.16)
      const b=bound(v.skin.scene);assert(b.getSize(V()).length()>.2&&b.getSize(V()).length()<7,id+' fit')
      assert.equal(profile(world),before,id+' live graph changed on sample')
      v.dispose();v.dispose();assert(!v.same(a,unit));assert.equal(profile(world),before)
    }
    if(id==='secret_1_0'){
      const m=reflection(a),u={...unit,instanceId:'image_1',reflectionOf:unit.instanceId}
      Object.assign(m,{id,key:u.instanceId});world.add(m.root);m.pose(0)
      const v=partnerOpponent(m,u,'tsubaki');assert.notEqual(v.source,a.root);assert(!v.same(a,unit));assert(!v.same(a,u));v.dispose()
      assert.throws(()=>partnerOpponent(a,u,'fujino'))
      assert.throws(()=>partnerOpponent(a,{...unit,hp:0},'fujino'))
      m.release()
    }
    a.release()
    console.log(tier,id,skin?'mounted GLB':'procedural','same-instance pose/fit PASS')
  }
}
