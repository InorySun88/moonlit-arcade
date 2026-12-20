// node bench-battle-particles.mjs BASE_REF [paired samples=11]
// Exact state of the shipping effects' draw inputs; CPU-only, without a renderer or a GPU.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as T from './dist/vendor/three.js'

const root=new URL('./',import.meta.url),dist=new URL('dist/',root)
const [ref,n='11']=process.argv.slice(2),pairs=Number(n)
assert(ref&&!ref.startsWith('-')&&Number.isInteger(pairs)&&pairs>0,'Pass BASE_REF and optional positive sample count')
const src=[ref.startsWith('file:')?readFileSync(new URL(ref),'utf8'):
  execFileSync('git',['show',ref+':dist/magic.js'],{cwd:fileURLToPath(root),encoding:'utf8'}),readFileSync(new URL('magic.js',dist),'utf8')]
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const three=new URL('vendor/three.js',dist).href,geometry=new URL('geometry.js',dist).href
// Count constructors reached directly by magic's V/Color operations (including clones).
// The separate parity and timing runs below use the uninstrumented production constructors.
const tap=data(`export * from "${three}";import * as T from "${three}";export const alloc={vectors:0,colors:0};
export class Vector3 extends T.Vector3{constructor(...v){super(...v);alloc.vectors++}}
export class Color extends T.Color{constructor(...v){super(...v);alloc.colors++}}`)
const mathTap=data(`export * from "${geometry}";import {Vector3} from "${tap}";export const V=(...v)=>new Vector3(...v)`)
const counter=await import(tap)
async function load(source,count){
  const absolute=source.replace(/from '(\.\/[^']+)'/g,(_,file)=>'from '+JSON.stringify(
    count&&file==='./vendor/three.js'?tap:count&&file==='./geometry.js'?mathTap:new URL(file,dist).href))
  return (await import(data(absolute))).magic
}
const plain=await Promise.all(src.map(s=>load(s,false))),tapped=await Promise.all(src.map(s=>load(s,true)))
const colors=[0x56adff,0xff885a,0x9d5088]
function actor(magic,vector=T.Vector3){
  const arm=()=>({start:new T.Vector3(),end:new T.Vector3()}),blade={family:'katana',...arm(),second:arm()}
  const fx=magic(new T.Scene(),blade);fx.clear()
  return {fx,p:new vector(),cam:new T.PerspectiveCamera(),blade}
}
function frame({fx,p,cam,blade},f,trail=false){
  const j=f%96,c=colors[f%3]
  if(j===0||j===63||j===64)fx.clear()
  p.set(.6*Math.sin(f*.37),[0,.119,.12,.87][f%4],Math.cos(f*.27))
  if(j===1||j===29||j===77){fx.bang(p,c,false,'click');fx.flourish(p,'katana_lotus_rain',c,1)}
  if(j===3||j===13||j===51){fx.bang(p,c,true,'floor');fx.flourish(p,'katana_mirror_shatter',c,-1)}
  if(j===4||j===65){fx.bang(p,c,true,'ward');p.z+=1;fx.bang(p,colors[(f+1)%3],true)}
  if(j%11===5)fx.bang(p,c)
  p.set(130,240,-310) // The duel reuses a mutable contact point; emission must own its snapshot.
  blade.end.set(.43,1.07,.61+.09*j);blade.second.end.set(.7,.93,.32+.094*j)
  const dt=j===32?-.001:j===62?.83:j%17===0?0:1/60
  fx.update(dt,cam,trail&&j%15<6?.83:0,c)
}
function signature({fx}){
  const h=createHash('sha256')
  for(const o of fx.effects.children){
    const values=Object.values(o.material?.uniforms||{}).map(({value:v})=>v?.toArray?v.toArray():v)
    h.update(JSON.stringify([o.visible,o.renderOrder,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),
      values,o.color?.toArray(),o.intensity,o.count]))
    if(o.isInstancedMesh)for(const attr of [o.instanceMatrix,o.instanceColor])if(attr){
      const a=attr.array;h.update(Buffer.from(a.buffer,a.byteOffset,o.count*attr.itemSize*a.BYTES_PER_ELEMENT))
    }
    // Both ribbons are dynamic; compare the actual vertex buffer as well when rendered.
    if(o.visible&&o.geometry?.attributes.position&&o.material?.uniforms?.opacity){
      const a=o.geometry.attributes.position.array;h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
    }
  }
  return h.digest('hex')
}
const scenes=plain.map(m=>[actor(m),actor(m)]),trace=createHash('sha256')
let peak=0
for(let f=0;f<192;f++){
  for(const pair of scenes){frame(pair[0],f,true);frame(pair[1],f+25,true)}
  for(let k=0;k<2;k++){
    const a=signature(scenes[0][k]);assert.equal(signature(scenes[1][k]),a,'effect state at frame '+f+', scene '+k);trace.update(a)
    const stars=scenes[0][k].fx.effects.children.find(o=>o.isInstancedMesh&&o.instanceMatrix.count===82)
    peak=Math.max(peak,stars.count)
  }
}
assert.equal(peak,82)
function run(magic,count,frames=960){
  const state=actor(magic,count?counter.Vector3:T.Vector3)
  for(let f=0;f<96;f++)frame(state,f) // Fill the pool to its real 82-spark high-water mark.
  counter.alloc.vectors=counter.alloc.colors=0
  const t=performance.now()
  for(let f=0;f<frames;f++)frame(state,f)
  return {ms:performance.now()-t,...counter.alloc}
}
const alloc=tapped.map(m=>{const r=run(m,true);return {vectors:r.vectors,colors:r.colors}})
const samples=[[],[]]
for(let i=-3;i<pairs;i++)for(const side of i%2?[1,0]:[0,1]){
  const {ms}=run(plain[side],false);if(i>=0)samples[side].push(ms)
}
const median=a=>a.toSorted((x,y)=>x-y)[Math.floor(a.length/2)]
console.log(JSON.stringify({comparedFrames:384,peak,frameTrace:trace.digest('hex'),workloadFrames:960,pairedSamples:pairs,
  warmAllocatedByMagic:{base:alloc[0],head:alloc[1]},medianCpuSideWallMs:{base:median(samples[0]),head:median(samples[1])}},null,2))
