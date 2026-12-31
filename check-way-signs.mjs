// 外墙主线的指引：每间房都有中英文，写的方向就是实际出口；裂城兽倒下后仍指向进城的路。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {knowsJuzo,wallDirections,wallGuide,operateWall} from './dist/outer-wall-plan.js'
import {loadTestRules} from './load-test-rules.mjs'
import {fujinoPost} from './dist/outer-wall-plan.js'

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js')
const {prepareRankedCrown}=await import('./test-checkpoint-loss.mjs')
const map=buildMap(JSON.parse(read('area.json'))),w=map.curtain,zone=id=>map.zones.get(id)
const zh=(_,line)=>line,en=line=>line,none=()=>{}

const compass={E:[/东/,/\beast/i],W:[/西/,/\bwest/i],S:[/南/,/\bsouth/i],N:[/北/,/\bnorth/i],U:[/上/,/\bup\b/i],D:[/下/,/\bdown\b/i]}
const heading=(a,b)=>a.x===b.x&&a.z===b.z&&a.h!==b.h?(a.h<b.h?'U':'D'):Math.abs(b.x-a.x)>Math.abs(b.z-a.z)?b.x>a.x?'E':'W':b.z>a.z?'S':'N'
// These older signs name the next landmark past the door, not the door itself.
const landmark=new Set([3,12,38,638,648])
const walked=new Set()
function follow(from,to,talked,seen=false){
  const way=wallDirections(map,to)
  for(let at=from;at!==to;at=way.get(at).to){
    const next=way.get(at).to;walked.add(at.id)
    if(next.id===at.id)continue
    for(const [i,txt] of [zh,en].entries()){
      const line=wallGuide(w,at.id,true,talked,txt,true,at,seen),label=at.id+' '+at.zone.en+' → '+next.id+': '+line
      assert(line,label)
      if(i)assert.doesNotMatch(line,/[\u3000-\u9fff]/,label)
      if(!landmark.has(at.id))assert.match(line,compass[heading(at,next)][i],label)
    }
  }
}
// Read successive signs as a player would. Match a named neighbouring room AND
// the compass bearing of its actual open doorway; stop only after leaving these three halls.
function campRoute(from,goal,talked){
  const way=wallDirections(map,goal),start=zone(from).cells[0],expected=[from]
  const inHall=id=>id===634||id===635||id===636
  for(let at=start;inHall(at.id);){
    at=way.get(at)?.to;assert(at,'camp has no open route to '+goal.id)
    if(expected.at(-1)!==at.id)expected.push(at.id)
  }
  for(const [i,txt] of [zh,en].entries()){
    const route=[from]
    while(inHall(route.at(-1))){
      const id=route.at(-1),line=wallGuide(w,id,true,talked,txt,true)
      const exits=map.arches.filter(e=>!e.gate||e.gate.open).map(e=>
        e.cell.id===id?[e.cell,e.other]:[e.other,e.cell]).filter(([a,b])=>
        a.id===id&&line.includes(i?b.zone.en:b.zone.name)&&compass[heading(a,b)][i].test(line))
      assert.equal(exits.length,1,'no unique signed exit from '+id+': '+line)
      const next=exits[0][1].id
      assert(!route.includes(next),'sign loop: '+[...route,next].join(' → '))
      route.push(next)
    }
    assert.deepEqual(route,expected,'camp route to '+goal.id)
  }
}
follow(zone(0).cells[0],w.breach.trigger,false)
follow(w.breach.trigger,w.winch.trigger,false);campRoute(634,w.breach.trigger,false)
w.winch.open=true;follow(w.winch.trigger,w.outer.back,false);campRoute(636,w.outer.back,false)
follow(w.outer.back,w.breach.trigger,true);campRoute(634,w.breach.trigger,true)
w.breach.open=true
const cart=w.ruins.forge
follow(w.breach.trigger,cart.watch,true)
for(const txt of [zh,en])assert.doesNotMatch(wallGuide(w,751,true,true,txt,true,cart.trigger),/carpet|runner|毯/i,
  'the forge sign must not direct the player along a removed floor marking')
assert.match(wallGuide(w,791,true,true,zh,true,cart.watch),/左/)
cart.seen=true;w.revision++
follow(cart.watch,w.royal.trigger,true)
assert.match(wallGuide(w,773,true,true,zh,true,w.royal.trigger),/井栏旁有个机关/)
assert(operateWall(w,w.royal).ok&&cart.open&&cart.rolling)
for(const txt of [zh,en])assert.doesNotMatch(wallGuide(w,751,true,true,txt,true,cart.trigger)||'',/push the ore cart|推开运料车/i)
follow(w.royal.trigger,w.jump.from,true)
follow(w.breach.trigger,w.jump.from,true)
if(w.ruins){
  const {cart}=w.ruins
  follow(w.jump.to,cart.watch,true)
  follow(cart.watch,w.jump.to,true,true)
  assert(!wallDirections(map,w.clock.trigger).has(w.jump.to))
  cart.open=true
}
follow(w.jump.to,w.clock.trigger,true)
// The forecourt shortcut does not shorten the climb. A felled tree does.
w.royal.open=w.outer.open=true;follow(w.breach.trigger,w.jump.from,true)
w.clock.open=w.tree.open=true;follow(w.breach.trigger,zone(26).center,true);follow(w.clock.trigger,zone(26).center,true)
follow(zone(26).center,zone(33).cells[0],true)
assert.match(wallGuide(w,26,true,true,zh),/裂城兽.*圣像/)
for(const id of [763,86,798,88,843])assert(!wallGuide(w,id,true,true,zh,true),'no climb once the rift is bridged')
// The same rooms point toward the post until the route via the outer gate
// AND the fallen tree is usable. Opening the Royal Works door is optional.
for(const royal of [false,true])for(const fallen of [false,true])for(const outer of [false,true]){
  if(outer&&!royal&&!fallen)continue // no way to reach the latch from the camp side
  w.royal.open=royal;w.tree.open=fallen;w.outer.open=outer
  const throne=zone(43).cells[0]
  for(const from of [634,636])campRoute(from,throne,true)
}
assert(walked.size>=59,'first-visit route should cover all 59 signed rooms')
for(const g of w.devices)g.open=false

// Moonbreaker falls: the real field panel and the real one-second ticker.
const panel={innerHTML:'',addEventListener:none,matches:()=>false,querySelector:()=>null}
const any=new Proxy(none,{get:(_,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?function*(){}:k==='matches'?()=>false:any,set:()=>true,apply:()=>any})
let clock=null
Object.assign(globalThis,{window:any,matchMedia:any,document:{body:any,documentElement:any,createElement:()=>any,addEventListener:none,
  getElementById:id=>id==='journey'?panel:any,querySelectorAll:()=>[],querySelector:q=>q==='#journey .respawn'?clock:null}})
const {createPlay}=await import('./dist/play.js'),T=await import('./dist/vendor/three.js')
const {solidKit}=await import('./dist/geometry.js'),{fieldEvents}=await import('./dist/field.js')
for(const mode of ['all-cards','challenge']){
  const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)}
  const j=createJourney(JSON.parse(read('rules/world-map.json')),map,storage,221,mode)
  j.begin();const s=j.state,throne=zone(26).bossTile,p={x:throne.x,y:throne.h,z:throne.z}
  const go=t=>j.enter({x:t.x,y:t.h,z:t.z},0)
  const chest=(id,cell)=>{
    go(j.map.zones.get(id).cells.find(t=>t.cell===cell))
    assert.equal(j.prompt(),'开启宝箱');const r=j.interact();assert(r.ok);return r.loot
  }
  // UI/reset assertions need a real first-clear receipt. The current field
  // boss is a late fight: do not approximate victory by editing enemy HP.
  chest(2,1)
  prepareRankedCrown({G,j,home:fujinoPost(j.map,s),go,chest})
  j.enter(p,0);assert.equal(s.node,26);assert(j.interact().ok)
  for(let n=0;s.battle&&n<150;n++)assert(j.dispatch({type:'auto'}).ok)
  assert(!s.battle&&s.bosses['0:26']);assert.equal(j.receipt?.outcome,'win');j.leave();j.enter(p,0)
  let translate=zh
  const play=createPlay({trip:j,duel:any,camera:any,roster:any,translate:(a,b)=>translate(a,b),viewFromRampart:none,release:none,hint:none})
  const line=()=>{play.fieldUI();return panel.innerHTML.match(/<div class="guide">(.*?)<\/div>/)[1].replace(/<[^>]+>/g,'')}
  assert.match(j.bossReason(),/^重生还需 \d+ 秒$/)
  assert.match(line(),/^老树伸向南岸　·　东北进领主前厅　·　重生还需 1\d\d 秒$/)
  translate=en;assert.match(line(),/^An old tree leans over the rift\. Northeast to the Queen’s Landing\. Rematch in 1\d\d s\.$/)
  const count={textContent:''};let gone=false;clock={querySelector:()=>count,remove(){gone=true;clock=null}}
  const actors=fieldEvents(new T.Scene(),j,solidKit(JSON.parse(read('sculta.json'))),{brocade:new T.Texture()})
  actors.update('walk',0,p,0);assert.match(String(count.textContent),/^1\d\d$/);assert(!gone)
  s.serverClockOffset=181e3;actors.update('walk',2,p,0)
  assert(gone,'the countdown leaves on its own');assert.equal(j.bossReason(),'')
  assert.equal(line(),'An old tree leans over the rift. Northeast to the Queen’s Landing.')

  // The compass ends on one cell of the parapet. Its ordinary walking hint
  // must not be another G action, appear on the next cell or survive the sight.
  const c=map.curtain.ruins.cart,watch=c.watch,other=watch.zone.cells.find(t=>t!==watch)
  const bearing=()=>{play.fieldUI();return panel.innerHTML.match(/<div class="guide starBearing">(.*?)<\/div>/)?.[1]}
  go(other);assert(!bearing())
  go(watch);translate=zh;assert.match(bearing(),/断桥.*新月.*礼拜堂/)
  translate=en;assert.match(bearing(),/crescent.*walking view.*chapel/i)
  const eye={x:watch.x,y:watch.h,z:watch.z-1.6},cam=new T.PerspectiveCamera(48,16/9,.035,180)
  j.enter(eye,0);cam.position.set(eye.x,eye.y+1.68,eye.z)
  cam.lookAt(c.mark.x,c.mark.y-1.7,eye.z+24);cam.updateMatrixWorld()
  assert(!j.observeStarBridge(eye,0,cam));assert(bearing()&&!c.open)
  cam.lookAt(c.mark.x,c.mark.y-1.7,eye.z-24);cam.updateMatrixWorld()
  assert(j.observeStarBridge(eye,0,cam));assert(!bearing()&&!c.open)
}
console.log('Way signs:',walked.size,'rooms along the outer wall route have a line in both languages, and the fallen throne points into the city.')
