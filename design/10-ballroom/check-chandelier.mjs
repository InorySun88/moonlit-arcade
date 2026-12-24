// Run directly with: node design/10-ballroom/check-chandelier.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../../dist/vendor/three.js'
import {buildStage} from '../../dist/ballroom-stage.js'
import {solidKit} from '../../dist/geometry.js'
import {lighting} from '../../dist/light.js'

const scene=new T.Scene(),m=lighting(scene,{}).surfaces
const kit=solidKit(JSON.parse(readFileSync(new URL('../../dist/sculta.json',import.meta.url))))
const layout={zones:new Map([[3,{center:{x:0,h:0,z:0}}]]),survey:{devices:[{open:false}]},block:()=>({})}
const metal=[],light=[]
function put(g,mat,x,y,z){
  if(x!==0||z!==0||g.type!=='BufferGeometry')return
  if(mat===m.bronze&&y===0)metal.push(g)
  if(mat===m.glow&&y<0)light.push(g)
}

// A join of rotated tube copies has a fresh UV origin at each tube. Within
// a whorl all copies have the same height and are equally spaced. Check the
// visible seam shape without freezing a hash of an artist's vertex data.
function hasWhorls(g){
  const {position:p,normal:n,uv}=g.attributes,starts=[]
  for(let i=0;i<uv.count;i++)if(uv.getX(i)===0&&uv.getY(i)===0)starts.push(i)
  starts.push(p.count)
  let groups=0
  for(let k=0;k<starts.length-1;){
    const start=starts[k],size=starts[k+1]-start
    let j=k+1
    while(j<starts.length-1&&starts[j+1]-starts[j]===size&&p.getY(starts[j])===p.getY(start))j++
    if(j-k>=3){
      groups++
      for(let t=k+1;t<j;t++){
        const a=(t-k)*2*Math.PI/(j-k),s=Math.sin(a),c=Math.cos(a),b=starts[t]
        for(const attr of [p,n])for(let i=0;i<size;i++){
          const x=attr.getX(start+i),z=attr.getZ(start+i)
          assert.equal(attr.getY(b+i),attr.getY(start+i))
          assert(Math.abs(attr.getX(b+i)-(c*x+s*z))<.00002&&Math.abs(attr.getZ(b+i)-(c*z-s*x))<.00002)
        }
      }
    }
    k=j
  }
  return groups>0
}
let defaults=0
const proto=T.Curve.prototype,frames=proto.computeFrenetFrames
try{
  proto.computeFrenetFrames=function(n,closed){
    // Three's no-argument TubeGeometry constructor sweeps this placeholder
    // curve before clone() can replace the new attributes with the real ones.
    if(n===64&&!closed&&this.isQuadraticBezierCurve3&&this.v0.equals(new T.Vector3(-1,-1,0))&&
      this.v1.equals(new T.Vector3(-1,1,0))&&this.v2.equals(new T.Vector3(1,1,0)))defaults++
    return frames.call(this,n,closed)
  }
  buildStage({scene,layout,m,kit,put,stage:{value:false},lanterns:[]})
}finally{proto.computeFrenetFrames=frames}
assert(metal.some(hasWhorls)&&light.some(hasWhorls),'both gilded rims and luminous veins keep their distinct rotations')
assert.equal(defaults,0,'do not extrude a default tube just to copy the rim or vein')
