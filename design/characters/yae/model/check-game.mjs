// Run the actual project rule scripts and the reduced rehearsal mesh in Node.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {loadTestRules} from '../../../../load-test-rules.mjs'
import * as T from '../../../../dist/vendor/three.js'
import {solidKit,V} from '../../../../dist/geometry.js'
import {createYinling,portraitMaps} from '../../../../dist/yinling.js'
import {performer} from '../rehearsal.mjs'
process.chdir(import.meta.dirname)
const read=file=>readFileSync('../../../../dist/'+file,'utf8')
loadTestRules(read)
const {G}=await import('../../../../dist/rpg.js')
const {practice,disciplines}=await import('../../../../dist/practice.js')
const {stylesOf}=await import('../../../../dist/rules/katana-schools.js')
const {cues}=await import('../../../../dist/duel.js')
const profile=G.newGame(16210,'all-cards'),before=JSON.stringify(profile)
const trial=practice(profile,'hammer')
const data=JSON.parse(gunzipSync(readFileSync('yae.bin')))
for(const m of data.materials)delete m.map
delete data.textures;delete data.images
const model=new T.ObjectLoader().parse(data)
model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return
  const {skinIndex,skinWeight}=mesh.geometry.attributes
  assert(skinIndex.array.every(i=>i<mesh.skeleton.bones.length),mesh.name)
  const w=skinWeight.array
  for(let i=0;i<w.length;i+=4)assert(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)<1e-6,mesh.name+' weights')
})
const maps=Object.fromEntries(portraitMaps.map(k=>[k.split('-').pop(),new T.Texture()]))
const hero=createYinling(maps,solidKit(JSON.parse(read('sculta.json'))))
const {pose,hammer}=performer(model,hero)
const find=name=>model.getObjectByName(name)
const arms=['right','left'].map((s,i)=>{
  const shoulder=find(s+'_arm')
  return {shoulder,rest:shoulder.position.clone(),hand:find(s+'_hand'),foot:find(s+'_foot'),side:i?1:-1}
})
const p=V(),inv=new T.Matrix4(),stats={grip:0,reach:0,steel:1,sole:1,hem:1,step:0,hair:1}
// Use the actual reduced boot, trim and train vertices after skinning.
const lower=[['Yae_Leather',.116,'sole'],['Yae_Ginkgo',.12,'sole'],['Yae_Damask',.59,'hem']].map(([id,cut,key])=>{
  const mesh=find(id),a=mesh.geometry.attributes.position
  const indexes=Array.from({length:a.count},(_,i)=>i).filter(i=>a.getY(i)<cut)
  assert(indexes.length>0,id)
  return {mesh,indexes,key}
})
const hair=find('Hair_Honey')
const hairCount=hair.geometry.attributes.position.count
let frames=0,skills=0
function sample(){
  model.updateMatrixWorld(true)
  inv.copy(hammer.matrixWorld).invert()
  for(const {shoulder,rest,hand,side} of arms){
    const q=p.set(-side*.0385,0,.0605).applyMatrix4(hand.matrixWorld).applyMatrix4(inv)
    stats.grip=Math.max(stats.grip,Math.hypot(q.x,q.z))
    stats.reach=Math.max(stats.reach,rest.distanceTo(shoulder.position))
    assert(q.y>.8&&q.y<1.10)
  }
  for(const {mesh,indexes,key} of lower){
    for(const i of indexes){
      const y=mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).y
      stats[key]=Math.min(stats[key],y)
    }
  }
  for(let i=0;i<hairCount;i++){
    hair.getVertexPosition(i,p).applyMatrix4(hair.matrixWorld).applyMatrix4(inv)
    if(p.y<.318||p.y>1.19)continue
    const r=p.y>1.157?.0502:p.y>1.103?.041:.0205
    stats.hair=Math.min(stats.hair,Math.hypot(p.x,p.z)-r)
  }
  const a=hammer.matrixWorld.elements
  const bottom=a[13]+.124*a[5]-.207*Math.abs(a[1])-.124*(Math.abs(a[5])+Math.abs(a[9]))
  stats.steel=Math.min(stats.steel,bottom)
  frames++
}
for(let i=0;i<420;i++){
  const speed=i<24||i>=369?0:i<185?1.69:4.15
  hero.root.position.z+=speed/60
  pose(i/60,1/60,speed,0,null)
  sample()
  const [a,b]=arms.map(l=>l.foot.getWorldPosition(p).z)
  stats.step=Math.max(stats.step,Math.abs(a-b))
}
for(const style of stylesOf('hammer')){
  trial.choose(style)
  const cards=disciplines[style].cards
  for(const [index,id] of cards.entries()){
    const action={type:'play',index},result=trial.dispatch(action)
    assert(result.ok,id)
    const clip=cues(result.events,action).find(c=>c.kind==='strike')
    assert.equal(clip.id,id);assert.equal(clip.family,'hammer')
    for(let j=0;j<=Math.ceil(clip.span*120);j++){
      const time=Math.min(clip.span,j/120)
      pose(time,1/120,0,0,null,clip,time)
      sample()
    }
    skills++
  }
  console.log(disciplines[style].name,cards.length,'cards')
}
assert.equal(JSON.stringify(profile),before)
console.log('Rehearsal',skills,'skills,',frames,'frames, metres',stats)
assert(skills>0&&stats.step>.5&&stats.grip<.0001)
assert(stats.reach<.06&&stats.steel>0&&stats.sole>-.00012&&stats.sole<.00012&&stats.hem>.002&&stats.hair>0)
