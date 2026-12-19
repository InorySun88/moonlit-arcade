import fs from 'node:fs'
import vm from 'node:vm'
import {buildMap} from '../../dist/area.js'
import {halls} from '../../dist/avenue-plan.js'
import {gaolHalls} from '../../dist/avenue-gaol.js'
const rd=p=>fs.readFileSync(new URL('../../dist/'+p,import.meta.url),'utf8')
const ctx=vm.createContext({console,structuredClone})
for(const [,s] of rd('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(rd(s),ctx)
globalThis.SoulGame=ctx.SoulGame
const {createJourney}=await import('../../dist/rpg.js')
export const map=createJourney(JSON.parse(rd('rules/world-map.json')),buildMap(JSON.parse(rd('area.json'))),null,16).area(1)
export {halls,gaolHalls}
