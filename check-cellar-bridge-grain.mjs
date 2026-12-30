// A leaf is one GPU surface, but adjacent boards and grain cuts are disconnected.
// Regenerate the former individual cuts as an independent rendering reference.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {PI,grid,join,random,solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {cellarFloor} from './dist/cellar-floor.js'
import {workshop} from './dist/cellar-workshop.js'
import {rift} from './dist/cellar-rift.js'

const layout=cellarFloor(),bridge=layout.vintage.bridge,scene=new T.Scene(),stage={value:false}
const cube=new T.BoxGeometry(),kit=solidKit(JSON.parse(readFileSync(new URL('./dist/sculta.json',import.meta.url))))
const parts={scene,stage,layout,kit,m:lighting(scene,{}).surfaces,cube,put(){},box(){},lanterns:[],
  arch:cube,plane:new T.PlaneGeometry(),disc:new T.CircleGeometry(),drum:new T.CylinderGeometry(),ring:new T.TorusGeometry()}
const clones=T.BufferGeometry.prototype.clone
let tinyCutClones=0,tick
try{
  T.BufferGeometry.prototype.clone=function(){
    const p=this.attributes.position
    if(p?.count===24&&this.index?.count===66&&p.getY(0)===Math.fround(.003))tinyCutClones++
    return clones.call(this)
  }
  tick=rift(parts,workshop(parts))
}finally{T.BufferGeometry.prototype.clone=clones}
assert.equal(tinyCutClones,0,'do not clone a geometry per oak cut')
const leaves=scene.children.filter(o=>o.name.endsWith(' · 吊桥木纹'))
assert.equal(leaves.length,2)
assert.notEqual(leaves[0].geometry,leaves[1].geometry,'each leaf has different oak grain')
const rand=random(541),half=bridge.length/2,n=Math.ceil(half/1.13)
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
for(const leaf of leaves){
  const cuts=[]
  for(let j=0;j<n;j++){
    const knot=rand()*1.5-.75
    for(let k=0;k<13;k++){
      const u=rand()*.77,v=u+rand()*(1-u),line=rand()-.5
      const g=grid(11,1,(t,s)=>{
        const x=u+(v-u)*t-.5,d=x-knot
        const wave=.061*Math.exp(-d*d*132)*Math.sin(line*6)+.016*Math.sin(x*16+line*5)
        return [x,.003,line+wave+s*.021*Math.sin(t*PI)]
      })
      cuts.push(g.scale(bridge.width,1,half/n*.81).translate(0,0,half*(j+.5)/n))
    }
  }
  const ref=join(cuts),g=leaf.geometry
  for(const key of ['position','uv','normal','index']){
    const a=key==='index'?g.index:g.attributes[key],b=key==='index'?ref.index:ref.attributes[key]
    assert.equal(a.constructor,b.constructor,key);assert.equal(a.array.constructor,b.array.constructor,key)
    assert(bytes(a.array).equals(bytes(b.array)),key+' changed')
  }
}
const pose=()=>leaves.map(o=>[...o.instanceMatrix.array])
// Use the same swept walk as the player. The winch unlocks immediately,
// but neither bank has a supporting deck until the rendered leaves settle.
function checkBanks(down){
  for(const [from,to] of [[bridge.cell,bridge.other],[bridge.other,bridge.cell]]){
    const p={x:from.x,y:from.h,z:from.z},dir=Math.sign(to.z-from.z)
    layout.walk(p,0,to.z-from.z)
    const hinge=dir>0?bridge.z-bridge.length:bridge.z
    if(down)assert(Math.abs(p.z-to.z)<1e-5,'lowered deck must allow the return journey')
    else assert((p.z-hinge)*dir<=-.29+1e-7,'feet must stay on shore until both leaves are down')
  }
}
checkBanks(false)
const raised=pose()
bridge.gate.open=true
checkBanks(false) // the first input frame precedes the next mesh update
tick(.16,null);const midway=pose();checkBanks(false)
tick(.34,null);checkBanks(false) // 0.50 s into the original 0.51 s movement
tick(.02,null);const lowered=pose();checkBanks(true)
for(let i=0;i<2;i++){
  assert.notDeepEqual(raised[i],midway[i]);assert.notDeepEqual(midway[i],lowered[i])
}
bridge.gate.open=false;tick(.16,null);assert.deepEqual(pose(),raised,'closing restores both original hinges')
bridge.gate.open=true;tick(0,null);checkBanks(true) // already-unlocked Continue / remount
console.log('Scarlet Cellar: both drawbridge leaves retain their exact grain, topology and independent transforms.')
