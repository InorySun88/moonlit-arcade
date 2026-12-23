// Reproduce the files served by the existing no-build dist/ host. No Blender/npm dependency.
import {characterAssets,modelFile,shippedFiles} from './dist/character-assets.js'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const check=process.argv.includes('--check'),dir=new URL('./dist/art/cast/',import.meta.url)
if(!check)await mkdir(dir,{recursive:true})
for(const id of Object.keys(characterAssets))for(const tier of ['lite','full']){
  const source=new URL('./design/characters/'+id+'/'+(id==='yae'?'portrait':'blender')+'/'+modelFile(id,tier),import.meta.url)
  const data=await readFile(source),names=shippedFiles(id,tier)
  assert.equal(data.toString('ascii',0,4),'glTF',id+' must be a real embedded GLB')
  if(!check){
    if(names.length===1)await writeFile(new URL(names[0],dir),data)
    else{
      const packed=gzipSync(data,{level:6}),mid=Math.ceil(packed.length/2)
      await writeFile(new URL(names[0],dir),packed.subarray(0,mid))
      await writeFile(new URL(names[1],dir),packed.subarray(mid))
    }
  }
  const parts=await Promise.all(names.map(name=>readFile(new URL(name,dir))))
  assert(parts.every(p=>p.length<=25*1024**2),names+' exceed the hosting limit')
  const raw=parts.length===1?parts[0]:gunzipSync(Buffer.concat(parts))
  assert(data.equals(raw),names+' differ from the approved export')
}
console.log('36 shipped model assets match their approved source bytes.')
