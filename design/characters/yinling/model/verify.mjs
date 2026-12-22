import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import validator from 'gltf-validator'
import budget from './budget.json' with {type: 'json'}

// Inspect the embedded glTF payloads without evaluating any viewer code.
function snapshot(file) {
  const html = readFileSync(new URL(file, import.meta.url), 'utf8')
  const payload = html.match(/^const DATA=(.+);$/m)
  assert(payload, file + ' is missing model data')
  return JSON.parse(payload[1])
}

const viewer = snapshot('viewer.html')
const field = snapshot('field.html')
const frames = {Lineup: 1, Idle: 180, Walk: 56, Run: 40, Katana: 150, Glimpse: 240}
let rig
for (const [index, key] of ['portrait', 'field'].entries()) {
  const spec = budget[key]
  const bytes = readFileSync(new URL(spec.file, import.meta.url))
  const {issues} = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 3)))
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
  const joints = gltf.skins[0].joints.map(i => gltf.nodes[i])
  assert.equal(joints.length, 60)
  rig ??= joints
  assert.deepEqual(joints, rig, 'The two LODs must use the same bind pose and joint order')
  assert.deepEqual(gltf.animations.map(a => a.name), Object.keys(frames))
  for (const {name, samplers} of gltf.animations) {
    const times = gltf.accessors[samplers[0].input]
    assert.equal(times.count, frames[name] + 1, name)
    assert.equal(Math.round(times.max[0] * 60), frames[name], name)
  }
  let body = 0, weapon = 0
  for (const mesh of gltf.meshes) {
    const triangles = mesh.primitives.reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0)
    if (['Steel', 'Hilt'].includes(mesh.name)) weapon += triangles
    else body += triangles
  }
  assert.equal(body, spec.body)
  assert.equal(weapon, spec.weapon)
  assert.equal(bytes.length, spec.bytes)
  for (const page of key === 'field' ? [viewer, field] : [viewer]) {
    assert.deepEqual(page.budget[key], spec)
    assert(bytes.equals(Buffer.from(page.models[index], 'base64')), spec.file + ' differs from the review page')
  }
  console.log(spec.file, body, 'body triangles, 60 joints, 6 clips, offline preview verified')
}
