import {scarletSurfaces} from './foes.js'

// Only transfer immutable data. Both views already own a rig and materials.
self.onmessage=({data:full})=>{
  const groups=scarletSurfaces(full)
  const transfer=new Set()
  for(const {index,attributes} of groups){
    for(const a of [index,...Object.values(attributes)])if(a)transfer.add(a.array.buffer)
  }
  self.postMessage(groups,[...transfer])
  self.close()
}
