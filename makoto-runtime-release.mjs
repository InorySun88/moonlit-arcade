// Makoto is an approved serving-only release. The former design-directory copies
// were byte-identical reduced exports, not needed for rebuilding or running him.
// Pin the independently reviewed exports from PR #415 (not the Blender master).
// Git metadata at reviewed commit verifies each historic source AND serving path
// had the identified blob; SHA-256 and size additionally pin the actual GLB bytes.
// A future release requires a new independently reviewed pair and updated pins.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

export const makotoReleaseManifest='makoto-runtime-release.mjs'
export const makotoApprovedCommit='ea2916e0546228c8f68f8eb62c1ac17ddd84f3df'
const entry=(file,gitBlob,sha256,bytes)=>Object.freeze({
  sourcePath:'design/characters/makoto/blender/'+file,
  runtimePath:'dist/art/cast/'+file,file,gitBlob,sha256,bytes
})
export const makotoRuntimePins=Object.freeze({
  lite:entry('Makoto-Field.glb','8762fea4431d8664e1307acb12130b1ff602b883',
    '1b42a5bc6a67871bdb5dea91683802055a543a158cbce544fb19a3fc19dbcb3e',3798816),
  full:entry('Makoto.glb','7c82bb6328d026560c26f4de61cdcd88dd7529ca',
    '10cb095f5929b7682f9dc971d44a852b886ae56838d317d2aad6762e1d764354',18507084)
})
export function makotoRuntimePin(id,tier){
  if(id!=='makoto')return null
  assert(Object.hasOwn(makotoRuntimePins,tier),'Unknown Makoto release tier')
  return makotoRuntimePins[tier]
}
export function assertMakotoReleaseLayout(pin,file,names){
  assert.equal(pin.file,file,'Makoto release tier changed')
  assert.equal(pin.runtimePath,'dist/art/cast/'+file,'Makoto release path changed')
  assert.deepEqual(names,[file],'Makoto release must be a single approved runtime GLB')
}
export function assertMakotoReleaseBytes(pin,data){
  assert.equal(data.length,pin.bytes,'Makoto approved GLB size mismatch: '+pin.file)
  assert.equal(data.toString('ascii',0,4),'glTF','Makoto release is not a GLB')
  assert.equal(data.readUInt32LE(4),2,'Makoto release is not GLB v2')
  assert.equal(data.readUInt32LE(8),data.length,'Makoto GLB header length mismatch')
  assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),
    pin.gitBlob,'Makoto approved export Git blob mismatch: '+pin.file)
  assert.equal(createHash('sha256').update(data).digest('hex'),
    pin.sha256,'Makoto approved export SHA-256 mismatch: '+pin.file)
}
