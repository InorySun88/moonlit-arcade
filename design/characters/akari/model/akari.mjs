import * as T from '../../../../dist/vendor/three.js'
import {jacket,belt,swallowtails} from './garments.mjs'
import {legs} from './legs.mjs'
import {weapons} from './weapons.mjs'
import {sleeves,hands} from './arms.mjs'
import {studio} from './mesh.mjs'
import {skeleton,clips,pose} from './rig.mjs'
import {portrait,hair} from './portrait.mjs'
import {metalwork,saveSculta} from './sculta.mjs'

export function build(){
  const scene=new T.Scene()
  scene.name='Akari'
  const R=skeleton(scene),A=studio(scene,R)
  const cast=R.limbs.map(l=>metalwork(l.s))
  saveSculta()
  portrait(A,R)
  hair(A,R)
  jacket(A,R)
  legs(A,R,cast)
  belt(A,R,cast)
  swallowtails(A,R)
  sleeves(A,R,cast)
  hands(A,R)
  weapons(A,R,cast)
  A.batch()
  // The unarmed display uses this neutral stance with the shared Idle tracks
  // for the spine, hair and face. No additional, hidden animation clip.
  pose(R,0,false,true)
  for(const b of R.bones)b.userData.rest=[...b.position.toArray(),...b.quaternion.toArray()]
  const animations=clips(R,scene)
  scene.updateMatrixWorld(true)
  return {scene,animations,paint:A.paint,R}
}
