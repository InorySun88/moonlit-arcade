// 五种武器的共通规则①与流派规则②：预览、结算、清空、存档。每种武器的数值断言在 check-arts-<武器>.mjs。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,catalog,createJourney}=await import('./dist/rpg.js')
const {arts}=await import('./dist/rules/weapon-arts.js'),{cues}=await import('./dist/duel.js')
const journey=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,7,'all-cards')
journey.begin()
const styles=catalog.arsenal.styles,cards=catalog.cards,A=G.arsenal
export function battle(family,{seed=11,foes=2,hp=1e6,style}={}){
  const s=structuredClone(journey.state)
  assert(G.dispatch(s,{type:'armWeapon',family}).ok)
  if(style)assert(G.dispatch(s,{type:'katanaPreset',key:style,family}).ok)
  s.rng=seed
  assert(G.startBattle(s,{zone:0,node:16,type:'战斗',encounterIndex:0,monsters:['court_bull','court_drake'].slice(0,foes)}).ok)
  for(const e of s.battle.enemies)e.hp=e.maxhp=hp
  s.battle.hp=s.battle.maxhp=hp
  return s
}
// Generate a temporary physical copy, so a numbered assertion never depends on the deal.
export function give(s,id){
  G.effect(s,{op:'generate',id})
  const uid=s.battle.hand.at(-1)
  assert.equal(G.definition(s,uid).origin,id)
  return uid
}
export const quote=(s,uid)=>G.combos.plan(s,G.definition(s,uid),s.battle.hand.indexOf(uid))
export function cast(s,id,{heat}={}){
  const b=s.battle
  if(heat!=null)Object.assign(b,{heat,heatUsed:0})
  while(b.hand.length>5)b.hand.shift()
  const uid=give(s,id),p=quote(s,uid),at=b.events.length
  const r=G.playCard(s,b.hand.indexOf(uid))
  assert(r.ok,id+' '+r.reason)
  const hits=b.events.slice(at).filter(e=>e.type==='damage')
  return {p,hits,main:hits.filter(e=>!e.follow),follow:hits.filter(e=>e.follow),events:b.events.slice(at)}
}
// The pipeline itself, on a throwaway rule book: bonus, follow-up volley, new target, readout and clearing.
{
  const plain=battle('greatsword'),id='weapon_greatsword',before=cast(plain,id,{heat:0})
  assert(!before.p.art&&!before.follow.length&&arts.readout(plain.battle)==='')
  arts.books.greatsword={common:'',schools:{},clear(b){delete b.probe},readout:b=>'试 '+(b.probe||0),
    quote:(s,d,{rate})=>d.move.power?{bonus:100,strikes:[{n:3,chase:true,power:50*rate}]}:undefined,
    settle(s){s.battle.probe=(s.battle.probe||0)+1}}
  const s=battle('greatsword'),b=s.battle
  b.enemies[0].hp=b.hp=1e6
  let r=cast(s,id,{heat:0})
  assert.equal(r.p.power,before.p.power*2);assert.equal(r.follow.length,3);assert.equal(b.probe,1)
  const hp=r.main[0].final+1
  b.enemies[0].hp=b.hp=hp
  r=cast(s,id,{heat:0})
  assert.equal(new Set(r.hits.map(h=>h.target)).size,2,'the volley must turn to the living enemy')
  assert(G.endTurn(s).ok);assert.equal(b.probe,undefined)
  delete arts.books.greatsword
}
// Review cases for the pipeline. A probe rule replaces the hammer's book, so these run with or without real rules.
{
  const real=arts.books.hammer
  const probe=strikes=>({common:'',schools:{},clear(b){delete b.probe},readout:()=>'',
    quote:(s,d,{rate})=>({strikes:strikes?[{...strikes,power:40*rate}]:[]}),
    settle(s){s.battle.probe=(s.battle.probe||0)+1}})
  const main='arts_forge_3',support='arts_forge_4',curse='arts_forge_6'
  assert(cards[main].move.power&&!cards[support].move.power&&cards[curse].move.mark)
  const missed=e=>e.type==='evade'&&e.target!=='player'
  function perform(id,strikes,{seed=11,chance=0,foes=2,make='generate'}={}){
    arts.books.hammer=probe(strikes)
    const s=battle('hammer',{seed,foes}),b=s.battle
    Object.assign(b,{heat:60,heatUsed:0})
    while(b.hand.length>4)b.hand.shift()
    G.effect(s,{op:make,id})
    const uid=b.hand.at(-1),d=G.definition(s,uid),p=quote(s,uid),at=b.events.length
    if(chance)for(const e of b.enemies)e.states.push({id:'evasion',source:'test',chance,remaining:9,clock:'enemy-action'})
    assert(G.playCard(s,b.hand.indexOf(uid)).ok,id)
    const events=b.events.slice(at),clip=cues(events,{type:'play'},false).find(c=>c.kind==='strike')
    const shown=clip.hits.filter(h=>h.type==='damage'||missed(h))
    return {b,d,p,events,clip,shown,moves:new Set(clip.hits.map(h=>h.step)).size}
  }
  const swing=perform(main).moves,seen={}
  assert.equal(swing,1)
  for(const id of [main,support])for(const strikes of [{n:3,chase:true},{n:3,all:true}])for(let seed=1;seed<=48;seed++){
    const r=perform(id,strikes,{seed:seed*7919,chance:seed%8?.6:0})
    const thrown=r.events.filter(e=>e.follow),hit=thrown.filter(e=>e.type==='damage').length
    const landed=id===support||r.events.some(e=>e.type==='damage'&&!e.follow)
    // A main blow that lands on nobody throws nothing. Otherwise every strike is seen to hit or miss.
    assert.equal(thrown.length,landed?strikes.all?6:3:0)
    assert.equal(r.shown.length,r.events.filter(e=>e.type==='damage'||missed(e)).length)
    assert(r.shown.every(h=>h.at>=0&&h.at<4.2))
    assert(r.clip.hits.every((h,i,a)=>!i||h.at>=a[i-1].at),'strikes stay in order')
    if(landed){
      assert.equal(r.moves,swing,cards[id].name+' swings once, however the follow-up strikes land')
      seen[id+(hit===thrown.length?' all':hit?' some':' none')]=true
    }
  }
  assert.equal(Object.keys(seen).length,6,'every outcome was reached: '+Object.keys(seen))
  // Without a main hit the face still names the damage it deals.
  let r=perform(support,{n:3,chase:true})
  const one=Math.round(r.p.art.strikes[0].power)
  assert.match(r.p.note,new RegExp('追击 单体'+one+'%×3$'))
  assert.match(perform(support,{n:2,all:true}).p.note,/追击 全体\d+%×2$/)
  assert(!/追击/.test(perform(support).p.note||''))
  r=perform(curse,{n:1})
  assert.match(r.p.note,new RegExp('追击 单体'+Math.round(r.p.art.strikes[0].power*(1+cards[curse].move.mark/100))+'%$'),'its own opening counts')
  // A copy keeps the printed technique only. An ordinary or generated card keeps every rule.
  for(const id of [main,support]){
    const own=perform(id,{n:3,chase:true}),copy=perform(id,{n:3,chase:true},{make:'copy'})
    assert(!own.d.copied&&own.p.art&&own.b.probe===1&&own.events.some(e=>e.follow))
    assert(copy.d.copied&&!copy.p.art&&!copy.b.probe&&!copy.events.some(e=>e.follow))
    assert.equal(copy.events.filter(e=>e.type==='damage').length,own.events.filter(e=>e.type==='damage'&&!e.follow).length)
  }
  if(real)arts.books.hammer=real;else delete arts.books.hammer
}
const book=Object.entries(arts.books).filter(([,v])=>v)
let plays=0
for(const [family,rules] of book){
  const own=Object.keys(styles).filter(k=>styles[k].family===family)
  assert.deepEqual(Object.keys(rules.schools),own,family)
  for(const style of own){
    for(const id of styles[style].cards){
      const lines=cards[id].desc.split('\n')
      assert.deepEqual(lines.map(l=>l[0]),['①','②','③'],id)
      assert.equal(lines[0],'① '+rules.common);assert.equal(lines[1],'② '+rules.schools[style])
    }
    const deck=A.presets[style],own20=deck.filter(id=>cards[id].move)
    assert.equal(deck.length,24);assert.equal(own20.length,20)
    assert.equal(new Set(own20).size,styles[style].cards.length,style+' preset must hold every move')
    assert.equal(A.legal(journey.state,deck,family),'');assert.equal(A.legal(journey.state,own20,family),'')
    for(let seed=1;seed<=6;seed++){
      const s=battle(family,{seed:seed*7919,foes:1+seed%2,style}),b=s.battle
      for(let round=0;round<2;round++){
        const turn=b.turn
        for(let n=0;b.turn===turn;n++){
          assert(n<60,style+' endless turn')
          const legal=b.hand.map((_,i)=>i).filter(i=>!G.cardReason(s,i)&&!G.definition(s,b.hand[i]).link)
          if(!legal.length)break
          const i=legal[Math.floor(G.rng(s)*legal.length)],uid=b.hand[i],d=G.definition(s,uid),p=quote(s,uid)
          // A saved and reloaded fight must quote the same card the same way.
          if(plays%6===0){
            const saved=JSON.parse(JSON.stringify({...s,checkpoint:null}))
            A.migrate(saved)
            assert.deepEqual(JSON.parse(JSON.stringify(quote(saved,uid))),JSON.parse(JSON.stringify(p)),d.name+' after reload')
          }
          const at=b.events.length,alive=b.enemies.filter(e=>e.hp>0).length
          assert(G.playCard(s,i).ok,d.name);plays++
          const follow=b.events.slice(at).filter(e=>e.type==='damage'&&e.follow).length
          const promised=(p.art?.strikes||[]).reduce((n,x)=>n+x.n*(x.all?alive:1),0)
          assert.equal(follow,promised,d.name+' follow-up strikes')
          assert(b.heat===p.heat&&b.heatUsed===p.heatUsed&&b.scale===p.scale,d.name+' price')
          assert(b.enemies.every(e=>Number.isFinite(e.hp)))
          // Every hit reaches the stage, and a volley never holds it for longer than a finisher.
          const clips=cues(b.events.slice(at),{type:'play'},false).filter(c=>c.kind==='strike')
          const shown=clips.flatMap(c=>c.hits||[]).filter(h=>h.type==='damage')
          assert.equal(shown.length,b.events.slice(at).filter(e=>e.type==='damage').length,d.name+' stage hits')
          for(const h of shown)assert(h.at>=0&&h.at<4.2,d.name+' stage time '+h.at)
        }
        s.hp=s.maxhp
        if(b.turn===turn)assert(G.endTurn(s).ok)
      }
    }
    // Leaving the weapon drops everything it had built, and the way back starts empty.
    const s=battle(family,{style}),b=s.battle,blank=arts.readout(b)
    for(const id of own20.slice(0,6))if(!G.combos.reason(s,cards[id]))cast(s,id)
    const link=give(s,'link_weapon_'+(family==='hammer'?'spear':'hammer'))
    assert(G.playCard(s,b.hand.indexOf(link)).ok)
    const back=give(s,'link_weapon_'+family)
    assert(G.playCard(s,b.hand.indexOf(back)).ok)
    assert.equal(arts.readout(b),blank,style+' leaves nothing behind')
  }
  await import('./check-arts-'+family+'.mjs').then(m=>m.default({G,cards,styles,battle,cast,give,quote,arts}))
}
if(book.length)console.log('武器共通与流派规则：'+book.length+' 种武器，随机合法出牌 '+plays+' 次，预览、追击、热量、读档与换武清空均一致。')
else console.log('武器规则管线：增伤、追击、转向、读数与清空通过。尚未登记武器。')
