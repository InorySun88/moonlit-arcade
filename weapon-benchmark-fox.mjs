// Test-only sparring fixture. Imitate the all-cards legacy room opener, not
// the current field encounter. Use the normal catalog, shuffling, damage,
// thresholds, victory and action dispatch; never patch enemy or player data.
import assert from 'node:assert/strict'
export function openLegacyWeaponFox(G,j){
 const {state:s}=j,t=j.map.zones.get(43).bossTile||j.map.zones.get(43).cells[0],r=j.room(43,0)
 assert.equal(s.lv,1);assert.equal(r.type,'主Boss')
 // Preserve the same initial move/RNG and weapon loadout as the historical deal.
 assert(j.enter({x:t.x,y:t.h,z:t.z},0).ok);assert(j.prompt().startsWith('挑战'))
 const result=G.startBattle(s,{zone:0,node:43,type:'主Boss',depth:r.depth,fieldCell:t.cell})
 assert(result.ok,result.reason)
 // Explicit fixture contract: a normal-strength legacy copy; never lower the
 // live Lv9 field lord. A change to generic stats cannot silently weaken it.
 const b=s.battle,e=b.enemies[0]
 assert(!b.freePractice&&!b.sparring&&!b.encounterContext?.fieldLevel)
 assert.deepEqual([e.monsterId,e.level,e.maxhp],['lord_0',7,2646])
}
