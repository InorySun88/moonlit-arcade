// Run: node check-ambient-dust-depth.mjs. Use actual atmosphere geometry/callback;
// no GL context, and no estimates of a device's frame rate.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {atmosphere} from './dist/light.js'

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
