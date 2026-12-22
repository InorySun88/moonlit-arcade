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
