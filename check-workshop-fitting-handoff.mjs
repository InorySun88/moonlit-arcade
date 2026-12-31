// Fast ownership/LOD regression for the one-mount workshop transfer.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {workshopFittingHandoff} from './dist/castle.js'
import {wallFittings} from './dist/outer-fittings.js'

const begin=workshopFittingHandoff(),map=(workshopPhase,id=0)=>({area:{id},workshopPhase})
const solid=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,24),m={enamel:{},glow:{}}
const fresh=()=>new Map([[drum,new T.CylinderGeometry(1,1,1,6)]])
const fitting=(tx,proxies)=>tx.bind(wallFittings({kit:{star:solid,escutcheon:solid},m,proxies,cube:solid,drum,cap:solid,plane:solid,disc:solid},true),proxies)
const events=new Map()
function watch(g){if(!events.has(g)){events.set(g,0);g.addEventListener('dispose',()=>events.set(g,events.get(g)+1))}return g}
function geometries(record,pr){return record.meshes.flatMap(({g})=>[g,pr.get(g)].filter(Boolean).map(watch))}
const initial=begin(map(0)),p0=fresh(),get=fitting(initial,p0),kept=get('stool'),removed=get('damp')
const old=geometries(kept,p0),drop=geometries(removed,p0)
assert(old.length>kept.meshes.length&&drop.length>0)
initial.finish(true)
const change=begin(map(1),true),p1=fresh()
assert.deepEqual(new Set([...old,...drop]),change.held)
assert.strictEqual(fitting(change,p1)('stool'),kept)
assert.deepEqual(geometries(kept,p1),old,'near/far GPU models are returned in the right slots')
change.finish(true)
assert(!change.held,'settled painter cannot retain departed meshes')
for(const g of old)assert.equal(events.get(g),0)
for(const g of drop)assert.equal(events.get(g),1)
const failed=begin(map(5),true),p2=fresh()
assert.strictEqual(fitting(failed,p2)('stool'),kept)
failed.finish(false)
for(const g of old)assert.equal(events.get(g),1,'failed mount frees even already-claimed geometry')
const reload=begin(map(1)),p3=fresh(),newModel=fitting(reload,p3)('stool')
assert.notStrictEqual(newModel,kept,'Continue after failure builds fresh')
reload.finish(true)
assert.equal(begin(map(undefined,1),false),null,'ordinary district exit uses normal disposal')
const back=begin(map(1),false),p4=fresh()
assert.notStrictEqual(fitting(back,p4)('stool'),newModel,'return to the region cannot reuse a departed GPU object')
back.finish(true)
assert.equal(begin(map(undefined),false),null,'legacy/tour layout has no story cache')
assert.equal(begin(map(7),false),null,'after the last impact no idle pool is retained')
