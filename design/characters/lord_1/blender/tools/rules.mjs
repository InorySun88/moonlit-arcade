// All action fixtures live in a new, in-memory journey. No reads or writes to game slots.
import {G,catalog,file} from './source.mjs'
import {role} from './role.mjs'
import {buildMap} from '../../../../../dist/area.js'
import {createJourney} from '../../../../../dist/rpg.js'
import {cues} from '../../../../../dist/duel.js'
import assert from 'node:assert/strict'
const {id}=role,monster=catalog.monsters[id],zone=monster.zone
const world=JSON.parse(file('dist/rules/world-map.json'))
const base=createJourney(world,buildMap(JSON.parse(file('dist/area.json'))),null,913721)
base.begin()
const isLord=id.startsWith('lord_')
const room=isLord?{zone,node:world.zones[zone].rooms.find(r=>r.type==='主Boss').id,type:'主Boss'}:
 {zone,node:1,type:'战斗',waves:[],monsters:[{id,kind:'boss'}]}
const target={zone:0,node:16,type:'战斗',monsters:['court_bull']}
const ok=r=>assert(r.ok,r.reason)
function battle(seed,family='katana',enemy=true,setup){
 const s=structuredClone(base.state)
 ok(G.dispatch(s,{type:'armWeapon',family}))
 setup?.(s)
 s.rng=seed
 const cell=enemy?room:target
 ok(G.startBattle(s,{...cell,encounterIndex:0}))
 const b=s.battle,e=b.enemies[0]
 if(enemy)assert.equal(e.monsterId,id)
 else b.maxhp=b.hp=e.maxhp=e.hp=100000
 s.hp=s.maxhp=100000
 return {s,b,e,cell}
}
function draw(b,cid){
 if(!b.hand.includes(cid)){
   const i=b.draw.indexOf(cid)
   assert(i>=0,cid)
   ;[b.hand[0],b.draw[i]]=[b.draw[i],b.hand[0]]
 }
 return b.hand.indexOf(cid)
}
export function trials(){
 const list=[],seen=new Set()
 function add(form,cell,s,events,action,desired){
   const clips=cues(structuredClone(events),action,cell.type.includes('Boss'))
   const c=clips.find(c=>c.id===desired&&c.kind===(form==='enemy'?'enemy':'strike'))
   if(!c||seen.has(desired))return
   if(c.kind==='strike'&&!c.magic)assert(c.track?.beats.length&&c.track.keys.length>2)
   seen.add(desired)
   list.push({form,cell,s,events,action,c,desired})
 }
 const pursuit=G.court.pursuit({monsterId:id},1)
 const regular=monster.randomSkills.filter(d=>d.enabled!==false)
 for(let seed=20;seed<125;seed++){
   const {s,b,e,cell}=battle(seed)
   b.heat=25;e.atb=1000;b.playerATB=0
   const before=structuredClone(s),from=b.events.length
   ok(G.endTurn(s))
   const events=b.events.slice(from)
   for(const skill of [...regular,pursuit])add('enemy',cell,before,events,{type:'end'},skill.id)
   if(regular.every(d=>seen.has(d.id))&&seen.has(pursuit.id))break
 }
 const boss=[...regular,pursuit,monster.burstSkill,...monster.thresholds]
 for(const skill of [monster.burstSkill,...monster.thresholds]){
   const {s,b,e,cell}=battle(21)
   b.heat=25;e.atb=1000;b.playerATB=0
   if(skill===monster.burstSkill)G._internals.enterBossBurst(s)
   else{
     G.court.charge(e,structuredClone(skill))
     b.shieldTurn=b.turn;e.violet=G.court.shieldSize(e)
     e.thresholdDone=monster.thresholds.slice(0,monster.thresholds.indexOf(skill)+1).map(t=>t.id)
     G._internals.loadEnemy(s,0)
   }
   const from=b.events.length
   ok(G.endTurn(s))
   // A successful release sees the raised attack form and the speed multiplier in duel.first().
   add('enemy',cell,s,b.events.slice(from),{type:'end'},skill.id)
 }
 for(const d of boss)assert(seen.has(d.id),'boss intent '+d.id)
 const f=G.forms.byBoss[id]
 if(f){
   const {s,b,cell}=battle(137,f.family,false,s=>{
     s.souls.red[f.id]=1;s.loadouts[f.family][5]=f.id
   })
   Object.assign(b,{comboHits:6,heat:100,heatUsed:20,scale:55,focus:22})
   G.arsenal.fill(s)
   const index=b.hand.findIndex(k=>G.definition(s,k).mantle===id)
   assert(index>=0)
   const from=b.events.length
   ok(G.playCard(s,index));assert.equal(b.morph.owner,id)
   add('soul',cell,s,b.events.slice(from),{type:'play',index},f.id)
   for(const cid of f.deck){
     const branch=structuredClone(s),deck=branch.battle,m=G.forms.skills[cid].move
     if(m.gate||m.use)deck.heat=70
     const k=draw(deck,cid),start=deck.events.length
     ok(G.playCard(branch,k))
     add('soul',cell,branch,deck.events.slice(start),{type:'play',index:k},cid)
     assert(seen.has(cid),cid)
   }
 }
 const key='boss_'+id,contract=catalog.cards[key]
 if(contract?.form==='ultimate'||contract?.form==='summon'){
   const deck=Object.keys(contract.startingOwned||{})
   for(const r of contract.unlockRewards?.[2]||[])if(!deck.includes(r.id))deck.push(r.id)
   const {s,b,cell}=battle(137,f?.family||'katana',false,s=>{
     s.bossCopies[key]=1;s.extraDeck=[key]
     if(contract.form==='summon'){
       s.bossGrowth[key]={level:2,cap:3,evolution:0}
       s.summonOwned[key]=Object.fromEntries(deck.map(k=>[k,3]))
       s.summonDecks[key]=[...deck,...deck,...deck].slice(0,15)
     }
   })
   b.cardsPlayed=contract.condition.minCards
   const from=b.events.length
   ok(G.useBoss(s,key))
   add('contract',cell,s,b.events.slice(from),{type:'bossCard',id:key},key)
   assert(seen.has(key))
   if(contract.form==='summon'){
     assert.equal(b.summon.id,key)
     for(const cid of deck){
       const branch=structuredClone(s),hand=branch.battle
       const k=draw(hand,cid),start=hand.events.length
       ok(G.playCard(branch,k))
       add('summon',cell,branch,hand.events.slice(start),{type:'play',index:k},cid)
       assert(seen.has(cid),cid)
     }
   }
 }
 return list
}
