// Clockwork furnishing layout test. Also runs stand-alone: node check-clock-furniture-picks.mjs
// Exercise the real placer; the walls expose how many coordinates it reads.
// Nothing is drawn here. The materials/geometry are placeholders for the props.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {furnishClock} from './dist/clock-furnish.js'

function room(reverse, offset, wallShift, duplicate=false){
  const h=128,base=Math.trunc(offset*7.6),radius=5,bay=7.6,zone={id:2,i:0,j:0,h,x:base,z:-base,kind:'works',name:'双簧护卫',cells:[]}
  for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++)zone.cells.push({i,j,x:zone.x+i*bay,z:zone.z-j*bay,h})
  zone.center=zone.cells.find(t=>!t.i&&!t.j)
  if(reverse)zone.cells.reverse()
  // Room cells and wall returns belong to the level; spacing is construction-local.
  zone.cells.forEach(Object.freeze)
  Object.freeze(zone.cells)
  const hall={id:68,x:1000,h,z:1000},layout={blocks:[],survey:{devices:Array.from({length:6},()=>({open:false}))},
    zones:{get:id=>id===68?hall:zone,*values(){yield zone}},
    block(x,z,rx,rz,top){const b={x,z,rx,rz,top};this.blocks.push(b);return b}}
  // Symmetric wall bays produce score ties. Duplicate sources remain legal.
  let reads=0
  const walls=[[-4,-4],[4,-4],[-4,4],[4,4]].map(([i,j])=>({e:{
    get x(){reads++;return zone.x+(i+wallShift)*bay},z:zone.z+j*bay}}))
  if(duplicate)walls.push(walls[0])
  walls.forEach(({e})=>Object.freeze(e))
  Object.freeze(walls)
  const cube=new T.BoxGeometry(1,1,1),material=new T.MeshBasicMaterial()
  const kit=new Proxy({},{get:()=>cube}),m=new Proxy({},{get:()=>material})
  const parts=new Proxy({kit,m,cube,layout,scene:new T.Group(),stage:{value:false},lanterns:[],put(){},flame(){},candles(){}},{get:(o,k)=>k in o?o[k]:cube})
  furnishClock(parts,new Map([[zone.id,walls]]))
  const choice=layout.blocks.filter(b=>b.fixture).map(b=>[b.fixture,Math.round((b.x-zone.x)*2/bay),Math.round((zone.z-b.z)*2/bay),!!b.extra])
  return {choice,reads,wallCount:walls.length,cornerCap:(2*radius)**2}
}
const names='lances lances spring spring bench locker sentry sentry shield shield sentry spring banner locker'.split(' ')
const primary=[[-3,3],[3,3],[-5,1],[5,1],[-5,-5],[5,-5],[-5,7],[5,7],[-3,1],[3,1]]
const cases=[
  [[false,0,0,false],[[-3,-9],[3,-9],[-9,-3],[9,-3]]],
  [[true,-9,0,false],[[1,9],[9,3],[-9,3],[9,-3]]],
  [[true,12,-1,true],[[1,9],[9,3],[-9,3],[9,-3]]],
  [[false,-9,4,false],[[-9,-9],[9,-9],[-9,-3],[9,-3]]]
]
for(const [input,extras] of cases){
  const {choice,reads,wallCount,cornerCap}=room(...input)
  assert.deepEqual(choice.map(([name])=>name),names)
  assert.deepEqual(choice.map(([,i,j])=>[i,j]),[...primary,...extras], 'stable ties and progressive spacing preserve every authored fixture')
  assert.deepEqual(choice.map(c=>c[3]),names.map((_,i)=>i>=primary.length))
  assert(reads>0&&reads<=wallCount*cornerCap, 'fixed wall bays must not be rescanned for each extra fixture')
}
