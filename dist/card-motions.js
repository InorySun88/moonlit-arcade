import {fade} from './geometry.js'

// What a practice character's authored clips are for. The game keeps the clock: each contact
// in a clip is moved to the damage event, and both model tiers carry the same clips.
//
// clips: school clips are numbered by the card's place in its school. Most ids carry the
//   same number, the ones listed here do not.
// blows: [clip, seconds of its contact], by card id or by move, one per hit in turn. For
//   cards without a clip of their own.
// grip: a weapon that the export hangs from the root, and the hand that carries it.
// soles: her clips point and flex the feet. Between two of them the boots keep to the floor.
// cast: [clip, first, peak, last seconds], a gesture for the cards that deal no damage.
export const motions={
  sosuke:{clips:{weapon_spear:'gale_01',tech_spear:'gale_02'},cast:['Tassels',.4,2.2,2.5]},
  yayoi:{clips:{weapon_special:'clock_01',tech_special:'clock_02'},cast:['clock_08',0,.48,.6]},
  tsubaki:{clips:{weapon_whip:'briar_01',tech_whip:'briar_02'},cast:['Return',.5,1.93,2.9]},
  // 绯蝶·万灯 also lends her attacks of other weapons. She answers with her own knives.
  akari:{soles:true,clips:{weapon_daggers:'twilight_01',arts_sleight_9:'sleight_10',arts_swarm_10:'swarm_09'},cast:['Butterfly',.6,1.5,1.9],
    blows:{any:[['sleight_03',.254],['sleight_02',.254]],rise:[['twilight_03',.254],['sleight_02',.254]],
      spin:[['sleight_06',.413],['sleight_02',.254]],wheel:[['sleight_06',.413],['sleight_02',.254]],
      plunge:[['twilight_08',.545],['sleight_02',.254]],dive:[['twilight_08',.545],['sleight_02',.254]]}},
  // Three swings of the bell. A quake or a leap is timed to the floor, not to the body.
  yae:{grip:['EveningBell','right_hand'],cast:['Crush',0,.18,0],
    blows:{any:[['Crush',.7],['Rise',.7]],quake:[['Crush',.78],['Rise',.7]],plunge:[['Crush',.78],['Rise',.7]],
      sweep:[['Sweep',.7],['Rise',.7]],wheel:[['Sweep',.7],['Crush',.7]],spin:[['Sweep',.7],['Crush',.7]],
      hook:[['Sweep',.7],['Crush',.7]],cross:[['Sweep',.7],['Crush',.7]],rise:[['Rise',.7],['Crush',.7]],
      arts_geode_8:[['Rise',.7]],arts_bells_9:[['Sweep',.7],['Rise',.7],['Crush',.78]]}}
}
export const schoolClip=id=>(id||'').replace(/^arts_/,'').replace(/^(\w+)_(\d+)$/,(s,k,n)=>k+'_'+n.padStart(2,'0'))

// -> [clip, seconds], or null for the idle. `has` asks the loaded model.
export function cardMotion(actor,c,has){
  // c.lands: when the clip was authored to land, if the duel has since moved the hit.
  const {age,span}=c,m=motions[actor]
  if(!m||!c.id)return null
  if(c.magic){
    // The gesture peaks with the effect and is on its way home when the card ends.
    const [name,from,peak,to]=m.cast,at=span*.486,home=span*.74
    return age<home&&has(name)?[name,age<at?from+(peak-from)*fade(age,0,at):peak+(to-peak)*fade(age,at,home)]:null
  }
  const beats=[...new Set(c.hits.map(h=>h.at))]
  const name=m.clips?.[c.id]||schoolClip(c.id)
  if(has(name)){
    const lands=c.lands||beats[0]
    return [name,age<beats[0]?age*lands/beats[0]:age-beats[0]+lands]
  }
  const row=m.blows&&(m.blows[c.id]||m.blows[c.move]||m.blows.any)
  if(!row)return null
  // Delayed spears, arrows and shards keep the body step scored by the duel.
  // Only its first contact starts a fallback swing, even for a pure volley.
  const steps=new Set(),swings=[]
  for(const h of c.hits){
    const key=h.step??'at:'+h.at
    if(!steps.has(key)){steps.add(key);swings.push(h.at)}
  }
  // Follow through for a third of the gap, then into the next wind-up.
  let i=0
  while(i<swings.length-1&&age>swings[i]+(swings[i+1]-swings[i])*.36)i++
  const [clip,lands]=row[i%row.length],at=swings[i]
  return has(clip)?[clip,Math.max(0,age<at&&!i?age*lands/at:lands+age-at)]:null
}
