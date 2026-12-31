import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {readPainter,districtPainter} from './dist/district-painters.js'
import {observeKeepLamps} from './test-castle-lamp-neighborhood.mjs'
import {loadTestRules} from './load-test-rules.mjs'

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js')
const kit=solidKit(JSON.parse(read('sculta.json'))),area=JSON.parse(read('area.json')),world=JSON.parse(read('rules/world-map.json'))
// Exact former exit paths in six real district painters. Use zero-based cell
// indices independent of the display name and verify the original paving.
const cases={
  3:[[1,15],[4,80],[5,66]],
  5:[[2,4],[2,29],[3,24]],
  7:[[43,21],[2,6],[3,55]],
  10:[[2,8],[2,60],[7,3]],
  11:[[2,13],[7,24],[8,3]],
  12:[[0,6],[0,38]]
}
const controls={
  3:[[0,24,'rug',.063],[4,52,'rug',.063]], // room centre decorated, not an exit route
  5:[[3,29,'seal',.035]],                   // shrine symbol
  7:[[15,38,'bronze',.0512]],               // sanctuary floor medallion
  10:[[0,15,'carpet',.011],[2,33,'carpet',.011]],
  11:[[7,29,'seal',.014],[46,40,'seal',.014]],
  12:[[0,26,'seal',.023],[50,37,'edge',.0715]] // centre medallion and real rivet-pit cover
}
const down=new T.Vector3(0,-1,0),size=new T.Vector3(),pos=new T.Vector3(),matrix=new T.Matrix4()
const almost=(a,b)=>Math.abs(a-b)<.001
async function check(id){
  await readPainter(id)
  const j=createJourney(world,buildMap(area),null,221),map=j.area(id)
  const scene=new T.Scene(),lights=lighting(scene,{}),build=()=>buildCastle(scene,map,kit,lights)
  // Reuse the existing real keep scene; the lighting regression needs no second build.
  const castle=id===10?observeKeepLamps(districtPainter(id),build,lights.U):build()
  const m=lights.surfaces,names=new Map(Object.entries(m).map(([k,v])=>[v,k]))
  function sample(room,cell){
    const t=map.zones.get(room).cells[cell],foot=new T.Vector3(t.x,t.h+.18,t.z)
    castle.update(foot);scene.updateMatrixWorld(true)
    const meshes=scene.children.filter(o=>o.visible&&o.isInstancedMesh&&o.count)
    for(const o of meshes)o.computeBoundingSphere()
    return (dx,dz)=>new T.Raycaster(foot.clone().add(new T.Vector3(dx,0,dz)),down,0,.181)
      .intersectObjects(meshes,false).map(r=>[names.get(r.object.material)||'rug',r.point.y-t.h])
  }
  for(const [room,cell] of cases[id]){
    const t=map.zones.get(room).cells[cell],surface=sample(room,cell)
    assert(map.clear(t.x,t.z,.29,0,t.h),'former guide cell no longer walkable: '+[id,room,cell])
    for(const [dx,dz] of [[.4,.3],[0,0],[.65,.55]]){
      const hits=surface(dx,dz),label=[id,room,cell,dx,dz].join('/')
      assert(hits.some(([name,y])=>name==='floor'&&almost(y,0)),label+' missing base floor')
      // Clock's existing geometric flagstone fillet sits below its former
      // +.014 m route pad. Keep that non-directional joint intact.
      if(id===7&&room===43&&dx===0)assert(hits[0][1]<.006,label+' route star covers floor')
      else assert.equal(hits[0][0],'floor',label+' navigation overlay remains')
    }
  }
  for(const [room,cell,name,height] of controls[id]){
    const hit=sample(room,cell)(.4,.3)[0]
    assert(hit&&hit[0]===name&&almost(hit[1],height),'ordinary ornament or interaction surface lost: '+[id,room,cell,hit])
  }
  // The two slanted strokes of each of two chevrons were independent glowing
  // boxes at every stair portal. Check every real flat/flight adjacency, and
  // retain the two physical torches beside each arch.
  if(id===10){
    let count=0
    for(const t of map.tiles.values())if(t.step)for(const {to} of t.links)if(!to.step){
      const x=(t.x+to.x)/2,h=to.h,z=(t.z+to.z)/2
      castle.update(new T.Vector3(x,h+1.8,z))
      let lamps=0
      for(const o of scene.children)if(o.visible&&o.isInstancedMesh&&o.material===m.glow){
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matrix);pos.setFromMatrixPosition(matrix);size.setFromMatrixScale(matrix)
          const distance=Math.hypot(pos.x-x,pos.z-z)
          if(distance<1&&(almost(pos.y-h,6.342)||almost(pos.y-h,6.683)))
            assert(!(almost(size.x,.732)&&almost(size.y,.122)&&almost(size.z,.097)),'stair route chevron remains at '+[x,h,z])
          if(almost(pos.y-h,3.233)&&distance>3.5&&distance<3.8&&almost(size.x,.24)&&almost(size.y,.61)&&almost(size.z,.24))lamps++
        }
      }
      assert.equal(lamps,2,'stair lost its two torches: '+[x,h,z])
      count++
    }
    assert(count>=40,'did not exercise all of the original stair mouths')
    console.log('Keep stairs:',count,'real arch approaches retain paired lamps, no glowing route chevrons.')
  }
  scene.clear()
  console.log('District',id,':',cases[id].length,'former guide cells clear,',controls[id].length,'original decorative/interaction surfaces present.')
}
for(const id of [3,5,7,10,11,12])await check(id)
