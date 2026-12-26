// Only the non-title modules in each real loader's static closure. The title check
// compares every set with the loader below, including Chapel's shared Avenue.
const skyline='avenue-skyline chapel-lantern skybridge-calyx'
const cellarCraft='cellar-arcade cellar-banquet cellar-craft cellar-decanter cellar-inlay cellar-stores cellar-workshop'
const avenue=`avenue avenue-route-grilles avenue-foundations avenue-monuments ${skyline} ${cellarCraft}`
const savedPainterModules=[
  '',avenue,`chapel chapel-craft chapel-furnish chapel-nave chapel-porch chapel-rooms chapel-wings ${avenue}`,
  `archive archive-displays archive-furnish archive-orrery archive-panels ${skyline}`,
  `ballroom ballroom-furnish ballroom-hall ballroom-stage ballroom-tableaux ${skyline}`,
  `tides tides-displays tides-elevations tides-ferry tides-river tides-wheel tides-workshops ${skyline}`,
  `skybridge skybridge-craft skybridge-furnish skybridge-masonry skybridge-sculpture ${skyline}`,
  `clock clock-details clock-engine clock-furnish clock-instruments clock-masonry ${skyline}`,
  `crown crown-furnish crown-throne crown-vista avenue-foundations ${skyline}`,
  `cellar cellar-skyline cellar-elevations cellar-furnish cellar-islands cellar-rift cellar-shops cellar-supplies cellar-trades cellar-vault cellar-vintner cellar-walls ${cellarCraft}`,
  `keep-heart keep-shell keep-collection keep-galleries chapel-furnish avenue-foundations ${skyline}`,
  `foundry foundry-benches foundry-centres foundry-hall foundry-machines foundry-stock foundry-water ${skyline}`,
  `crypt crypt-crown crypt-goods crypt-offerings crypt-vault ${skyline}`
]
// Best-effort fetch/parse hints only. Keep the real loader as the authority for
// evaluation, rejection, caching and retry; release temporary DOM nodes.
export function preloadSavedPainters(zone,checkpoint){
  const files=new Set([zone,checkpoint].filter(id=>Number.isInteger(id)&&savedPainterModules[id]).flatMap(id=>savedPainterModules[id].split(' ')))
  const links=[]
  const release=()=>{for(const link of links)link.remove();links.length=0}
  try{
    for(const name of files){
      const link=document.createElement('link')
      if(!link.relList?.supports?.('modulepreload'))break
      link.rel='modulepreload'
      link.href=new URL('./'+name+'.js',import.meta.url).href
      links.push(link)
      document.head.append(link)
    }
  }catch{release()} // An unavailable hint must never stop the normal loader.
  return release
}

// Navigation data is eager; the Outer Wall can render the title on its own.
// Chapel also needs the Avenue's distant skyline. Stage both before either mount.
const loaders={
  1:()=>import('./avenue.js').then(m=>({build:m.buildAvenue,skyline:m.avenueBackdrop})),
  2:()=>Promise.all([import('./chapel.js'),readPainter(1)])
    .then(([chapel])=>({build:chapel.buildChapel,skyline:districtPainter(1).skyline})),
  3:()=>import('./archive.js'),4:()=>import('./ballroom.js'),5:()=>import('./tides.js'),
  6:()=>import('./skybridge.js'),7:()=>import('./clock.js'),8:()=>import('./crown.js'),
  9:()=>Promise.all([import('./cellar.js'),import('./cellar-skyline.js')])
    .then(([cellar,view])=>({build:cellar.buildCellar,sight:cellar.cellarSight,skyline:view.cellarSkyline})),
  10:()=>Promise.all([import('./keep-heart.js'),import('./keep-shell.js'),import('./chapel-furnish.js')])
    .then(([heart,shell,halls])=>({heart:heart.buildHeart,shell:shell.buildShell,finish:halls.finishSurvey})),
  11:()=>import('./foundry.js'),12:()=>import('./crypt.js')
}
const loaded=new Map(),pending=new Map()
// null means ready now: warm doors do not acquire an input lock or yield a frame.
export function readPainter(id){
  if(!loaders[id]||loaded.has(id))return null
  if(!pending.has(id)){
    const read=loaders[id]().then(m=>{loaded.set(id,m.buildDistrict?{build:m.buildDistrict}:m)})
      .finally(()=>pending.delete(id))
    pending.set(id,read)
  }
  return pending.get(id)
}
export function districtPainter(id){
  if(!loaders[id])return null
  const p=loaded.get(id)
  if(!p)throw Error('District renderer not ready: '+id)
  return p
}
