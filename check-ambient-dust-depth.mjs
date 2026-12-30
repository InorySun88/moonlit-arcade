// Run: node check-ambient-dust-depth.mjs. Use actual atmosphere geometry/callback;
// no GL context, and no estimates of a device's frame rate.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from './dist/vendor/three.js'
import {atmosphere} from './dist/light.js'

// Sparse input keys, two stages, then rain and beams drawing from the same RNG.
for(const flags of [{},{curtain:true},{survey:true}]){
  const tiles=new Map([[31,{x:13.5,h:3,z:71.25}],[7,{x:-77,h:-4.8,z:.125}]])
  const scene=new T.Scene(),world={flames:[[7,-6,1.5,.25],[-1,2,.1,.15]],stages:[830,-70],beamSites:[[1,3,5,1,1]]}
  atmosphere(scene,{...flags,tiles,chapel:{basin:new T.Vector3()}},world,{time:{value:0},pixels:{value:600},limit:{value:-200}})
  const [ember,dust,rain,beam]=scene.children
  assert.equal(dust.geometry.attributes.position.count,490+(flags.curtain||flags.survey?12:46))
  const hash=createHash('sha256')
  for(const [obj,names] of [[ember,['position','size']],[dust,['position','size']],[rain,['position','tail']],[beam,['coord']]])
    for(const name of names)hash.update(obj.geometry.getAttribute(name).array)
  // Captured from the original point generator, before direct buffer writes.
  const expected=flags.curtain||flags.survey?'7dc283facdc4f2552c8919aef210bd22aa550abd031e10a5be2ca4dc35768e32':'168d7a1cbd1f6d66569e1164fc96e357663d6daa21e4de3c9b231c9f7280d462'
  assert.equal(hash.digest('hex'),expected,'seeded points, sizes or downstream RNG changed')
}

function make(tiles){
  const map={tiles:Array.from({length:tiles},(_,i)=>({x:(i%17)*7.6,h:(i%7)*2-6,z:(Math.floor(i/17)%67-33)*7.6}))}
  const scene=new T.Scene()
  atmosphere(scene,map,{flames:[[0,1,0,.15]],stages:[830],beamSites:[]},{time:{value:0},pixels:{value:600},limit:{value:-200}})
  const [ember,dust]=scene.children.filter(o=>o.isPoints)
  assert.equal(ember.geometry.index,null)
  return dust
}
assert.equal(make(2).geometry.index,null)
for(const tiles of [631,3011]){
  const cloud=make(tiles),g=cloud.geometry,pos=g.attributes.position.array,n=pos.length/3
  const idx=g.index
  assert.ok(idx.array instanceof(n>65535?Uint32Array:Uint16Array))
  const camera=new T.PerspectiveCamera(56,16/9,.12,1960)
  let partial=0,empty=0
  function check(x,y,z,yaw,pitch){
    camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld()
    const run=()=>cloud.onBeforeRender(null,null,camera)
    run();const count=g.drawRange.count,mask=new Uint8Array(n),values=idx.array
    for(let i=0;i<count;i++){
      assert.ok(values[i]<n && (!i||values[i]>values[i-1]),'point order or range changed')
      mask[values[i]]=1
    }
    const version=idx.version;run()
    assert.equal(idx.version,version,'unchanged camera should not upload again')
    assert.equal(g.drawRange.count,count)
    const e=camera.matrixWorldInverse.elements
    // 0.88 exceeds the length of every possible animated displacement; this
    // is stronger than checking a handful of animation phases or frame times.
    for(let i=0;i<n;i++)if(!mask[i]){
      const j=3*i,depth=e[2]*pos[j]+e[6]*pos[j+1]+e[10]*pos[j+2]+e[14]
      assert.ok(depth+.88 < -42 || depth-.88 >= -.2,'a potentially visible point was dropped')
    }
    partial+=+(count>0&&count<n);empty+=+(count===0)
    return Array.from(values.subarray(0,count))
  }
  const start=check(0,2,4,0,0)
  for(const [dx,yaw,tilt] of [[35,1.1,.32],[65,3.11,-.7],[45,-1.89,.89],[132,.17,-.22],[830,.45,0]]){
    check(dx,-2,2,yaw,tilt);check(dx,12,2,yaw,-tilt)
  }
  check(0,0,5000,0,0)
  assert.deepEqual(check(0,2,4,0,0),start,'returning to a view should restore the original list')
  assert.ok(partial>0&&empty>0)
  console.log(n+' dust points: ordering, mirrored/moving views, empty draw and return verified')
}

// The Chapel has many localised wick glows; small clouds and other districts
// still draw the original, unindexed points. Use the real EMBER generator.
{
  function wickCloud(n,chapel){
    const flames=Array.from({length:n},(_,i)=>[0,0,[-12,12,-42,-.2][Math.floor(i/128)%4],.2])
    const scene=new T.Scene()
    atmosphere(scene,{tiles:[],chapel:chapel&&{basin:new T.Vector3()}},{flames,stages:[],beamSites:[]},
      {time:{value:0},pixels:{value:600},limit:{value:-200}})
    return scene.children.find(o=>o.material?.defines?.EMBER===1)
  }
  assert.equal(wickCloud(2047,true).geometry.index,null,'small Chapel clouds must stay unindexed')
  assert.equal(wickCloud(11076,false).geometry.index,null,'large non-Chapel embers must stay unindexed')
  const points=wickCloud(2048,true),g=points.geometry,camera=new T.PerspectiveCamera()
  assert.ok(g.index,'the Chapel must select blocks beginning at the existing threshold')
  function view(z,yaw,expected){
    camera.position.z=z;camera.rotation.y=yaw;camera.updateMatrixWorld()
    points.onBeforeRender(null,null,camera)
    const ids=Array.from(g.index.array.subarray(0,g.drawRange.count))
    assert.deepEqual(ids,Array.from({length:2048},(_,i)=>i).filter(i=>expected.includes(Math.floor(i/128)%4)))
  }
  // Preserve both boundary blocks and point order on the first draw, a turn,
  // an empty view and the very first draw on return (no one-frame delay).
  view(0,0,[0,2,3]);view(0,Math.PI,[1,3]);view(200,0,[]);view(0,0,[0,2,3])
}

// Four groups of whole 128-point blocks; the last one ends in a short block.
// Independent axis-aligned cameras see A+C, B+C, B+D or A alone. Swapping
// the first group and then the second group before upload requires BOTH writes.
for(const tilesPerGroup of [128,768]){
  const sites=[[-8,100,150],[160,-20,-20],[-32,-20,150],[160,100,-20]]
  const tiles=sites.flatMap(([x,h,z],i)=>Array(tilesPerGroup+Number(i===3)).fill({x,h,z}))
  const scene=new T.Scene()
  atmosphere(scene,{tiles},{flames:[],stages:[],beamSites:[]},{time:{value:0},pixels:{value:600},limit:{value:-200}})
  const dust=scene.children.filter(o=>o.isPoints)[1],g=dust.geometry,idx=g.index,n=idx.count,group=tilesPerGroup*23
  const resident=new idx.array.constructor(n),expected=new idx.array.constructor(n)
  let uploaded=-1,initialized=false
  function view(axis,groups,flush,offset=0){
    const m=new T.Matrix4().elements
    m[2]=m[6]=m[10]=0;m[axis]=1;m[14]=offset
    dust.onBeforeRender(null,null,{matrixWorldInverse:{elements:m}})
    let count=0
    for(const id of groups)for(let i=id*group;i<(id===3?n:(id+1)*group);i++)expected[count++]=i
    assert.equal(g.drawRange.count,count)
    assert.deepEqual(idx.array.subarray(0,count),expected.subarray(0,count),'packed dust order')
    if(!flush)return
    if(!initialized){resident.set(idx.array);initialized=true} // Full upload after creation/restore.
    else if(uploaded!==idx.version){
      if(!idx.updateRanges.length)resident.set(idx.array)
      for(const {start,count:length} of idx.updateRanges){
        assert.ok(length>0&&start>=0&&start+length<=n)
        resident.set(idx.array.subarray(start,start+length),start)
      }
      idx.clearUpdateRanges()
    }
    uploaded=idx.version
    assert.deepEqual(resident.subarray(0,count),expected.subarray(0,count),'stale dust index in uploaded buffer')
  }
  view(2,[0,2],true)
  // Three keeps the first full bufferData's ranges; drain them with a real update.
  view(10,[1,3],true);view(2,[0,2],true)
  for(let i=0;i<6;i++)view(6,[1,2],false)
  view(10,[1,3],true) // Prefix write from the previous camera, suffix from this one.
  view(2,[0,2],false);view(2,[0],true,-20) // Only A is flushed, not the discarded C tail.
  view(2,[0,2],true) // C must be written again; the resident tail still contains D.
  view(10,[],false,200);initialized=false;view(10,[1,3],true)
  view(6,[1,2],true);view(10,[1,3],false)
  // B stayed in place; this update only covers D.
  assert.deepEqual(idx.updateRanges,[{start:group,count:n-3*group}])
  view(10,[1,3],true)
}
