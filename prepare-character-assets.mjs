// Reproduce the files served by the existing no-build dist/ host. No Blender/npm dependency.
import {characterAssets,modelFile,packedLite,shippedFiles} from './dist/character-assets.js'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {makotoRuntimePin,assertMakotoReleaseLayout,assertMakotoReleaseBytes} from './makoto-runtime-release.mjs'
const check=process.argv.includes('--check'),dir=new URL('./dist/art/cast/',import.meta.url)
if(!check)await mkdir(dir,{recursive:true})
for(const id of Object.keys(characterAssets))for(const tier of ['lite','full']){
  const file=modelFile(id,tier),plain=new URL(file,dir),names=shippedFiles(id,tier)
  const released=makotoRuntimePin(id,tier)
  if(released){
    // The raw release is itself the only serving asset. Validate against the
    // separately recorded approved hashes in both pack and check mode; never
    // create a design copy, regenerate an unapproved model, or self-approve it.
    assertMakotoReleaseLayout(released,file,names)
    assertMakotoReleaseBytes(released,await readFile(plain))
    continue
  }
  const source=new URL('./design/characters/'+id+'/'+(id==='yae'?'portrait':'blender')+'/'+file,import.meta.url)
  const data=await readFile(source)
  assert.equal(data.toString('ascii',0,4),'glTF',id+' must be a real embedded GLB')
  // Browsers without DecompressionStream still load the plain export of a packed lite model.
  const keepPlain=tier==='lite'&&packedLite.includes(id)
  if(!check){
    if(keepPlain)await writeFile(plain,data)
    if(names.length===1)await writeFile(new URL(names[0],dir),data)
    else{
      const packed=gzipSync(data,{level:tier==='lite'?9:6}),mid=Math.ceil(packed.length/2)
      await writeFile(new URL(names[0],dir),packed.subarray(0,mid))
      await writeFile(new URL(names[1],dir),packed.subarray(mid))
    }
  }
  const parts=await Promise.all(names.map(name=>readFile(new URL(name,dir))))
  assert(parts.every(p=>p.length<=25*1024**2),names+' exceed the hosting limit')
  const raw=parts.length===1?parts[0]:gunzipSync(Buffer.concat(parts))
  assert(data.equals(raw),names+' differ from the approved export')
  if(keepPlain)assert(data.equals(await readFile(plain)),plain+' differs from the approved export')
}
const field=new URL('./dist/art/yinling/Yinling-Field.glb',import.meta.url),packedField=new URL(field.href+'.gz.1')
if(!check)await writeFile(packedField,gzipSync(await readFile(field),{level:9}))
assert((await readFile(field)).equals(gunzipSync(await readFile(packedField))),'Yinling-Field.glb.gz.1 is out of date')
console.log(Object.keys(characterAssets).length*2+' shipped model assets match their approved source bytes.')
