import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {buildMap} from './dist/area.js'
const input=file=>fs.readFileSync('dist/'+file,'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of input('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(input(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {G,X,W,catalog,createJourney,slot,hasSave,eraseSave}=await import('./dist/rpg.js')
const map=buildMap(JSON.parse(input('area.json'))),world=JSON.parse(input('rules/world-map.json'))
const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const newRun=(seed=782347,memory=storage)=>createJourney(world,map,memory,seed)
// Forget only this game's current slot and backup, even with another journey still open.
const other={...storage,theme:'night',removeItem(k){delete this[k]}}
const active=newRun(783,other)
active.begin()
other[slot+'.backup']=other[slot]
assert(hasSave(other))
eraseSave(other)
active.save()
assert(!hasSave(other)&&!newRun(783,other).saved)
assert.equal(other.theme,'night')
assert.throws(()=>eraseSave({...other,[slot]:'locked',removeItem(){}}))
const j=newRun(),s=j.state
const tile=(id,cell=1)=>map.zones.get(id).cells.find(c=>c.cell===cell)
const go=(id,cell,run=j)=>run.enter(tile(id,cell),0)
const act=(type,index=0,run=j)=>run.dispatch({type,index})

const {cues,createDuel}=await import('./dist/duel.js')
const {countForms,arcAt}=await import('./dist/strikes.js')
const scripts=[...input('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g)].map(([,n])=>n)
assert.equal(scripts.length,15)
assert.equal(box.EclipseDemoContent.changeLog.length,0,'editor history is private')
if(fs.existsSync('../dist/soul-engine.js')){
  for(const src of scripts){
    let expected=fs.readFileSync('../dist/'+src.slice(6),'utf8')
    if(src==='rules/demo-content.js'){
      const prefix='globalThis.EclipseDemoContent = '
      const data=JSON.parse(expected.slice(prefix.length).trim().slice(0,-1))
      data.changeLog=[]
      expected=prefix+JSON.stringify(data)+';\n'
    }
    assert.equal(input(src)===expected,true,src+' differs from the original')
  }
  assert.equal(input('rules/world-map.json')===fs.readFileSync('../dist/data/world-map.json','utf8'),true)
}
const required=Object.keys(catalog.cards).filter(id=>id.startsWith('katana_')).map(k=>'card_'+k)
assert.equal(catalog.revision,122)
assert.equal(required.length,39)
for(const k of [...required,...G.CORRIDOR_ENCOUNTERS.map(([id])=>id),'lord_0','secret_0_0'])assert(fs.existsSync('dist/art/'+k+'.webp'),k)
for(const t of map.tiles.values())assert(t.cell&&j.room(t.id))
assert.equal(new Set(Array.from(map.tiles.values(),t=>t.id+'/'+t.cell)).size,205)
const first=run=>{
  run.begin()
  go(0,6,run)
  assert.equal(run.prompt(),'休息并存档')
  go(1,1,run)
  assert.equal(run.state.battle?.name,'烬灯蛇妖')
}
first(j)
assert.deepEqual([s.hp,s.atk,s.def,s.battle.hp,s.battle.energy,s.battle.hand.length,s.deck.length],[220,19,7,28,3,5,20])
assert.equal(G.cardReason(s,1),'本回合尚未使用刀卡')
const normal=act('play')
assert(normal.ok)
assert.equal(normal.events.find(e=>e.type==='damage').hp,20)
assert.equal(G.cardCost(s,s.battle.hand[1]),0)
assert.equal(newRun().state.battle.hp,8)
const rising=act('play'),clips=cues(rising.events,{type:'play'},false)
assert.deepEqual(clips.map(c=>c.kind),['portrait','strike','vanish'])
assert.equal(clips[1].hits[0].hp,8)
assert.deepEqual([j.receipt.xp,j.receipt.gold,j.receipt.items[0].name,s.equipment.weapon],[11,12,'流泉','gear_3'])
assert.equal(newRun().receipt.monster,'烬灯蛇妖')
j.leave()
go(1)
assert(!s.battle)
for(const [seed,expected] of [[1,'残心'],[2,'燕返'],[17,'流水']]){
  const r=newRun(seed,null);first(r)
  const x=r.state,b=x.battle
  let index=b.hand.findIndex(i=>G.definition(x,i).name===expected)
  if(seed===1){
    assert(!r.dispatch({type:'play',index,discardIndex:index}).ok)
    assert(r.dispatch({type:'play',index,discardIndex:0}).ok)
    assert.equal(b.hand.length,3);assert.equal(b.energy,4)
  }else{
    const action={type:'play',index}
    const clips=cues(r.dispatch(action).events,action,false)
    const skill=clips.find(c=>c.kind==='strike')
    assert.equal(skill.hits.length,seed===2?3:2)
    assert(skill.hits[1].at>skill.hits[0].at)
  }
}
for(const [key,second,remainder] of [['lotus',3,0],['mirror',2,1]]){
  const player=newRun(3,null),state=player.state
  player.begin()
  assert(player.dispatch({type:'katanaPreset',key}).ok)
  go(43,1,player);assert(player.interact().ok)
  assert(act('play',0,player).ok)
  const b=state.battle,school=G.katana.schools
  if(key==='lotus')assert.equal(school.total(b),1)
  else assert.equal(school.queue(b)[0],'潮')
  const cast=act('play',second,player)
  assert(cast.ok&&cues(cast.events,{type:'play'},true).some(c=>c.kind==='portrait'))
  assert.equal(b.energy,remainder)
  if(key==='mirror')assert(b.block>0)
  else assert.equal(school.total(b),0)
}
// An interrupt on hit one must not detach the other two hits from 流水.
for(const free of [false,true]){
  const run=newRun(18,null)
  run.begin();go(16,1,run)
  if(free)assert(act('play',1,run).ok)
  const {events}=act('play',0,run)
  const clips=cues(events,{type:'play'},false)
  const skill=clips[0]
  assert.equal(skill.id,'katana_combo')
  assert.equal(skill.hits.length,free?3:2)
  if(free)assert.equal(clips[1].kind,'break')
  for(const h of skill.hits)assert(arcAt(skill,h.at).reach>.999)
}
const progress={getItem:storage.getItem,setItem:storage.setItem}
const formRun=newRun(2,progress)
formRun.begin();go(16,1,formRun)
for(let i=0;i<6;i++){
  const {battle:b}=formRun.state
  if(i===4)assert(act('endTurn',0,formRun).ok)
  const forms=countForms(b.events)
  const hp=b.hp
  const {events}=act('play',b.hand.findIndex(id=>G.definition(formRun.state,id).name==='初太刀'),formRun)
  const c=cues(events,{type:'play'},false,forms)[0]
  assert.equal(c.form,i%5+1)
  if(i===3)assert.equal(countForms(newRun(2,progress).state.battle.events),4)
  assert.equal(c.hits.length,i===4?3:1)
  assert.equal(c.hits.reduce((n,h)=>n+h.hp,0),hp-b.hp)
}
const gallerySave={getItem:storage.getItem,setItem:storage.setItem}
const tower=newRun(782347,gallerySave)
tower.begin()
assert(tower.enter({x:.13,y:0,z:21.42},0)?.ok)
const above={x:-15.2,y:13.44,z:15.2}
assert.equal(map.at(above.x,above.z).id,57)
assert(tower.enter(above,0)?.ok)
assert(!tower.state.battle&&!tower.prompt())
const bridge=newRun(1,gallerySave).begin()
assert(Math.abs(bridge.y-above.y)<1e-8)
assert.equal(map.at(bridge.x,bridge.z,bridge.y).level,4)
const kit=newRun(782347,null)
kit.begin()
for(const [id,cell,item] of [[2,1,'苔原猎装'],[2,2,'旅鸦软帽'],[12,1,'麻绳缠腕'],[50,7,'止水'],[55,1,'雾隐']]){
  go(id,cell,kit)
  assert.equal(kit.prompt(),'开启宝箱')
  const loot=kit.interact().loot.items[0]
  assert.equal(loot.name,item)
  assert(!kit.prompt())
  assert(!kit.interact().ok)
}
const offhand=kit.state.items.find(i=>i.slot==='offhand')
assert(kit.dispatch({type:'equip',uid:offhand.uid}).ok)
assert(!kit.dispatch({type:'salvage',uid:offhand.uid}).ok)
assert(kit.dispatch({type:'unequip',slot:'offhand'}).ok)
assert(kit.dispatch({type:'salvage',uid:offhand.uid}).ok)
go(1,3,kit);assert.equal(kit.interact().loot.materials,2)
assert(!kit.dispatch({type:'upgrade',uid:'gear_1'}).ok)
go(0,6,kit)
assert(kit.dispatch({type:'upgrade',uid:'gear_1'}).ok)
assert.equal(kit.state.items[0].upgrade,1)
for(const key of ['lotus','mirror','oboro']){
  assert(kit.dispatch({type:'katanaPreset',key}).ok)
  assert.equal(G.arsenal.preset(kit.state),key)
}
assert(!kit.dispatch({type:'weaponDeck',kind:'apply',cards:[]}).ok)
const custom=kit.state.deck.slice()
custom[0]='katana_lotus_spark'
assert(kit.dispatch({type:'weaponDeck',kind:'apply',cards:custom}).ok)

// Death must restore the chosen safe room. The deployed storage envelope survives a reload.
const safe={...storage},risk=newRun(782347,safe)
risk.begin()
go(18,1,risk);assert(risk.interact().rest)
go(44,1,risk);assert(!risk.interact().ok)
go(43,1,risk);assert(risk.interact().ok)
assert.equal(risk.state.battle.hp,378)
assert(kit.state!==risk.state)
let seen=false
for(let k=0;k<35&&risk.state.battle;k++){
  const r=act('endTurn',0,risk)
  assert(r.ok)
  if(cues(r.events,{type:'endTurn'},true).some(c=>c.kind==='enemy'&&c.hits.length))seen=true
}
assert(seen&&risk.state.gameOver)
const fallen=newRun(782347,safe)
assert.equal(fallen.receipt.outcome,'lose')
fallen.begin();fallen.leave()
assert.equal(fallen.state.node,18)
assert.equal(fallen.state.hp,fallen.state.maxhp)
assert.equal(map.at(fallen.place.x,fallen.place.z).id,18)
const party=newRun(2,null)
party.begin();go(0,6,party);go(4,1,party)
const multi=party.state.battle
assert.equal(multi.enemies.length,2)
assert(act('selectEnemy',1,party).ok)
let result=act('play',multi.hand.findIndex(i=>G.definition(party.state,i).name==='初太刀'),party)
assert.equal(result.events.find(e=>e.type==='damage').target,multi.enemies[1].instanceId)
assert.equal(multi.enemies[0].hp,multi.enemies[0].maxhp)
console.log('Original scripts, map, card conditions, cuts, multi-hit/target, loot, gear, decks and checkpoints passed.')

// Play through the area without changing character, enemy, deck or reward data.
const won=[],played=new Set()
function resolve(){
  const b=s.battle
  for(let n=0;s.battle&&n<55;n++){
    const a=act('auto')
    assert(a.ok,a.reason)
    for(const clip of cues(a.events,{type:'auto'},!!b.roomBossId)){
      played.add(clip.kind)
      assert(Number.isFinite(clip.span)&&clip.span>0)
      assert(clip.hits?.every(hit=>hit.at<clip.span)??true)
    }
  }
  assert(!s.battle&&!s.gameOver)
  won.push(j.receipt.monster)
  j.leave()
}
for(const t of map.tiles.values()){
  if([43,44,45,46].includes(t.id))continue
  const res=j.enter(t,0)
  if(res)assert(res.ok,res.reason)
  if(!s.battle&&j.prompt())assert(j.interact().ok)
  if(s.battle)resolve()
}
assert(won.length>20&&s.explorationAbilities.double_jump)
assert(s.lv>1)
go(18);assert(j.interact().rest)
for(const id of [43,44,45,46]){
  go(id);assert(j.interact().ok)
  const expected=id===43?'lord_0':'secret_0_'+(id-44)
  assert.equal(s.battle.monsterId,expected)
  resolve()
  if(id===43){
    assert(s.relics.includes('月影钥匙')&&s.bossCopies.boss_lord_0>0&&s.fragments.lord_0>0)
    assert(s.permanent.charmUnlocked)
    const contract=newRun(782347,{...storage}),body=contract.state
    contract.begin()
    assert(contract.dispatch({type:'extraDeck',id:'boss_lord_0',delta:1}).ok)
    go(44,1,contract);assert(contract.interact().ok)
    assert(G.extraReason(body,'boss_lord_0'))
    for(let i=0;i<5;i++){
      const b=body.battle
      const index=b.hand.findIndex(id=>G.definition(body,id).name==='初太刀')
      assert(act('play',index,contract).ok)
    }
    const action={type:'bossCard',id:'boss_lord_0'}
    const cast=contract.dispatch(action)
    assert(cast.ok&&!contract.dispatch(action).ok)
    const stages=cues(cast.events,action,true)
    assert(stages[0].kind==='portrait'&&stages[1].hits[0].target==='unit_0')
    assert(!j.interact().ok)
  }
}
assert.equal(s.trials.evolution_boss_lord_0.stage,3)
for(const kind of ['strike','enemy','portrait','vanish','warning','break'])assert(played.has(kind),kind)
console.log(won.length-4+' field encounters, lord victory, respawn lock and all three trials passed.')


import * as T from './dist/vendor/three.js'
import {createFoe} from './dist/foes.js'
const mat=Object.fromEntries(fs.readdirSync("dist/textures").map(k=>[k.replace(/\.webp$/,"").split("-").pop(),new T.Texture()]))
for(const id of ["mob_0_0","corridor_cc003","corridor_cc004","corridor_cc005","mob_0_1","corridor_cc007","mob_0_2","corridor_cc009","corridor_cc010","corridor_ch3007","lord_0","secret_0_0","secret_0_1","secret_0_2"]){
 const m=createFoe(id,mat)
 m.pose(3)
 m.root.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(m.root)
 const dims=bounds.getSize(new T.Vector3())
 let triangles=0
 m.root.traverse(obj=>{
   if(!obj.isMesh)return
   for(const a of Object.values(obj.geometry.attributes))assert(a.array.every(Number.isFinite),id)
   triangles+=(obj.geometry.index?.count||obj.geometry.attributes.position.count)/3
 })
 assert(dims.y>1&&dims.y<3&&triangles>15000,id)
 for(const pose of [[1,1,0,0,0],[2,0,1,0,0],[3,0,0,1,0],[4,0,0,0,.86]]){
   m.pose(...pose)
   m.root.updateMatrixWorld(true)
   m.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),id))
 }
 m.release()
}
console.log('All 14 enemy variants have finite positions, normals and combat transforms.')

// Sample the two actual combat cameras, including skip, HP lock and release.
import {createYinling} from './dist/yinling.js'
import {solidKit} from './dist/geometry.js'
const vs=newRun(2,null)
vs.begin();go(43,1,vs);vs.interact()
const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1.62,.035,180)
const hero=createYinling(mat,solidKit(JSON.parse(input('sculta.json'))))
scene.add(hero.root)
const sounds=[],hits=[],beats=[]
const createCombat=trip=>createDuel({scene,camera,hero,tex:mat,trip,world:{stages:[172,268]},motion:{checked:true},
  lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:s=>sounds.push(s)}})
let duel=createCombat(vs)
let tick=0
function frame(){
  const view=duel.update(tick+=1/30,1/30)
  assert(Number.isFinite(view.depth))
  assert(camera.matrixWorld.elements.every(Number.isFinite))
  return view
}
function idle(){
  for(let n=0;n<300&&duel.locked;n++)frame()
  assert(!duel.locked);frame()
}
duel.begin({beat:c=>beats.push(c),hit:(h,p)=>{assert(p.toArray().every(Number.isFinite));hits.push(h)},boost(){},complete(){}})
assert(frame().transition<0)
idle()
assert(camera.position.z>hero.root.position.z+2.5)
assert(camera.getWorldDirection(new T.Vector3()).z<-.78)
duel.switchView();frame()
assert(Math.abs(camera.position.z-hero.root.position.z)<.12)
duel.switchView();frame()
for(let i=0;i<5;i++){
  const action={type:'play',index:0}
  const res=vs.dispatch(action)
  assert(res.ok);duel.run(res.events,action)
  if(i===1)duel.skip()
  if(i<3){idle();continue}
  // In portrait the cross must stay in shot. The insert ends before the first debit.
  camera.aspect=.46
  const origin=hero.root.position.clone(),before=hits.length
  let crossed=false,insert=false,returned=false
  for(let n=0;duel.locked&&n<120;n++){
    const {depth}=frame()
    const p=hero.root.position
    if(i===3){
      assert(!depth&&camera.position.z>5)
      if(p.z<-2.4)crossed=true
    }else if(depth){
      assert(!returned&&hits.length===before)
      insert=true
    }else if(insert)returned=true
    const focus=depth?hero.grip:hero.head
    const {x,y}=focus.getWorldPosition(new T.Vector3()).project(camera)
    assert(Math.abs(x)<.88&&Math.abs(y)<.88)
  }
  assert(!duel.locked&&hero.root.position.distanceTo(origin)<.01)
  if(i===3)assert(crossed)
  else assert(returned&&hits.length===before+3)
  frame()
}
assert.deepEqual(beats.filter(c=>c.form).map(c=>c.form),[1,2,3,4,5])
assert(sounds.includes('seal')&&sounds.includes('deflect')&&sounds.filter(s=>s==='sheathe').length===1)
assert.equal(vs.state.battle.hp,340)
assert(hits.slice(-3).every(h=>h.hp===0&&h.postDefense>h.final))
const turn=vs.dispatch({type:'endTurn'})
duel.run(turn.events,{type:'endTurn'});idle()
assert.equal(vs.state.battle.enemies[0].lockHp,undefined)
duel.close()
assert(hero.root.children[0].children.every(o=>o.layers.isEnabled(0)))
// 水镜 should announce both the shield and the stored echo on the same beat.
const guard=newRun(12,null),bonuses=[]
guard.begin();assert(guard.dispatch({type:'katanaPreset',key:'mirror'}).ok)
go(43,1,guard);assert(guard.interact().ok)
duel=createCombat(guard)
duel.begin({beat(){},hit(){},complete(){},boost:(who,id,n)=>bonuses.push([who,id,n])})
duel.skip()
duel.run(act('play',0,guard).events,{type:'play'});idle()
assert.deepEqual(bonuses,[['player','shield',14],['player','mirror',1]])
duel.close()
console.log('Fixed third-person view, first-person option, five forms, portrait framing, saved stair height, stacked buffs and blood limit passed.')
