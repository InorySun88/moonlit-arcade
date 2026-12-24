// The title preload list may only name modules the title already imports.
// Anything else would undo a deferred district or ask for a deleted file.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const dist=new URL('./dist/',import.meta.url),read=name=>readFileSync(new URL(name,dist),'utf8')
const listed=read('index.html').match(/const modules=`([^`]+)`/)?.[1].trim().split(/\s+/).map(name=>name+'.js')
assert(listed?.length,'title preload list')
// GLTFLoader is imported on demand, but the title always needs it for Yinling.
const eager=new Set(['game.js','vendor/GLTFLoader.js'])
for(const name of eager)for(const [,spec] of read(name).matchAll(/^\s*(?:import|export)\b(?:[^'"()]*?\bfrom)?\s*['"](\.[^'"]+)['"]/gm))
  eager.add(new URL(spec,new URL(name,dist)).href.slice(dist.href.length))
assert.equal(new Set(listed).size,listed.length,'duplicate preload')
assert.deepEqual(listed.filter(name=>!eager.has(name)),[],'preloaded modules the title does not import')
for(const name of ['area','sculta','rules/world-map'])assert(existsSync(new URL(name+'.json',dist)),name)
const later=[...eager].filter(name=>name!=='game.js'&&name!=='phone-rotation.js'&&!listed.includes(name))
console.log(listed.length+' title modules preloaded'+(later.length?'; not listed, so loaded one level later: '+later.join(', '):'.'))
