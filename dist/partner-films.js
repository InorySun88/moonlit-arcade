// Inclusive display frames in the shipped, retargeted films. Keep the source
// clocks intact (including hit stops). Cuts enter an existing camera change.
const films={
  tsubaki:{
    fps:30,
    takes:[
      [[126,225,1.25],[475,691,1.3]],
      [[78,225,1],[347,691,1.1]],
      [[0,691,1]]
    ],
    // The two volleys, alternate views of the same cut and crater are not
    // additional physical contacts. Strength describes the image only.
    contacts:[
      [188,'slash','light'],[204,'kick','heavy'],
      [363,'slash','light'],[373,'slash','light'],[381,'slash','light'],[389,'slash','heavy'],
      [403,'slash','heavy'],[422,'slash','light'],[431,'slash','light'],[443,'slash','light'],
      [460,'thrust','heavy'],[533,'cleave','heavy']
    ]
  },
  fujino:{
    fps:60,
    takes:[
      [[389,530,1.6],[531,579,1],[580,855,1.65]],
      [[0,162,1],[389,855,1.12]],
      [[0,855,1]]
    ],
    contacts:[
      [139,'rise','heavy'],[195,'drop','heavy'],[241,'slash','light'],
      [285,'drop','heavy'],[366,'rise','heavy'],[531,'sweep','light'],
      [548,'sweep','light'],[572,'launch','heavy']
    ]
  }
}

export function partnerFilm(id,level){
  if(!Object.hasOwn(films,id)||!Number.isInteger(level)||level<1||level>3)
    throw new RangeError('Unknown partner film')
  const {fps,takes,contacts}=films[id]
  const cues=[]
  let duration=0
  const segments=takes[level-1].map(([first,last,speed])=>{
    const start=duration,rate=fps*speed
    for(const [frame,move,strength] of contacts)if(frame>=first&&frame<=last)
      cues.push({frame,move,strength,at:start+(frame-first)/rate})
    duration+=(last-first+1)/rate
    return {first,last,speed,start,end:duration}
  })
  function frameAt(seconds){
    if(!(seconds>=0&&seconds<duration))return null
    const s=segments.find(row=>seconds<row.end)
    return Math.min(s.last,s.first+Math.floor((seconds-s.start)*fps*s.speed+1e-7))
  }
  return {fps,segments,cues,duration,frameAt}
}

// Presentation only. The caller owns both actors, playback time and settlement.
// No audio on these takes. The existing full-length entry points stay unchanged.
export async function loadPartnerFilm(id,level,renderer,skin,signal,foe){
  const take=partnerFilm(id,level),lion=id==='fujino'
  const film=lion
    ?await (await import('./fujino/film.js')).lionOath(renderer,signal,foe)
    :await (await import('./tsubaki-flurry.js')).thornFlurry(skin.tier==='lite',!!foe,signal,false)
  return {...take,dispose:film.dispose,draw(seconds,motion=true){
    const frame=take.frameAt(seconds)
    if(frame===null)return false
    if(lion)return film.draw(skin,frame/take.fps,false)
    film.render(renderer,skin.scene,foe,frame,motion)
    return true
  }}
}
