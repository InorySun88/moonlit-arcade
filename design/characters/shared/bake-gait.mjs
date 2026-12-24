// Write the shared walk and run for a model, to key in Blender instead of animating legs:
//   node design/characters/shared/bake-gait.mjs Name-Field.glb out.json [gait]
// The JSON holds, per clip: speed, seconds, travel, bone names, and evenly spaced frames
// over those seconds with the pelvis position (metres) and local rotations (x,y,z,w).
// Axes are glTF: +Y up, +Z ahead. The last frame repeats the first.
import {readFileSync,writeFileSync} from 'node:fs'
import {GLTFLoader} from '../../../dist/vendor/GLTFLoader.js'
import {bakeGait,defineGait,gaits} from '../../../dist/locomotion.js'

const [file,out,name]=process.argv.slice(2)
if(!file||!out||name&&!gaits[name])throw Error('bake-gait.mjs model.glb out.json [gait]. Known gaits: '+Object.keys(gaits).join(', '))
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
const b=readFileSync(file),{scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
const takes=bakeGait(scene,name?gaits[name]:defineGait('new model'))
writeFileSync(out,JSON.stringify(takes))
for(const [k,t] of Object.entries(takes))console.log(k,t.frames.length-1,'frames',t.seconds.toFixed(4)+' s',t.travel.toFixed(3)+' m')
