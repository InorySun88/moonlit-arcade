// The first two districts and every shared skyline are needed to draw the title.
// These entries are full interiors, not navigation data or distant silhouettes.
const loaders={
  2:()=>import('./chapel.js').then(m=>({build:m.buildChapel})),
  3:()=>import('./archive.js'),4:()=>import('./ballroom.js'),5:()=>import('./tides.js'),
  6:()=>import('./skybridge.js'),7:()=>import('./clock.js'),8:()=>import('./crown.js'),
  9:()=>Promise.all([import('./cellar.js'),import('./cellar-skyline.js')])
    .then(([cellar,view])=>({build:cellar.buildCellar,sight:cellar.cellarSight,skyline:view.cellarSkyline})),
  10:()=>Promise.all([import('./keep-heart.js'),import('./keep-shell.js'),import('./chapel.js')])
    .then(([heart,shell,chapel])=>({heart:heart.buildHeart,shell:shell.buildShell,finish:chapel.finishSurvey})),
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
