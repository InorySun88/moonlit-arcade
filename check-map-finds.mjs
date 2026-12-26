// 外墙地图上的收获：各片区已开宝箱、走过没打赢的秘仪、潮纹封印里的宝箱。只看不改存档。check-region-story.mjs 会带上本文件。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {avenueSurvey} from './dist/avenue-map.js'
import {atlas} from './dist/atlas.js'
import {sectionOf,wallSections} from './dist/outer-wall-plan.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),area=JSON.parse(read('area.json'))
const point=t=>({x:t.x,y:t.h,z:t.z}),zh=(_,s)=>s,en=s=>s

// 只够画地图用的页面：记下文字、子节点和点击。
class Node{
  constructor(){Object.assign(this,{kids:[],dataset:{},className:'',textContent:'',innerHTML:'',style:{setProperty(){}},parentElement:{scrollTop:0,scrollLeft:0,getBoundingClientRect:this.getBoundingClientRect}})}
  get children(){return this.kids} get firstElementChild(){return this.kids[0]}
  get classList(){const on=()=>this.className.split(' ').filter(Boolean),set=v=>{this.className=[...new Set(v)].join(' ')}
    return {add:(...c)=>set([...on(),...c]),remove:c=>set(on().filter(n=>n!==c)),toggle:(c,v)=>set(v?[...on(),c]:on().filter(n=>n!==c)),contains:c=>on().includes(c)}}
  append(...n){this.kids.push(...n)} prepend(...n){this.kids.unshift(...n)} replaceChildren(...n){this.kids=n} add(n){this.kids.push(n)}
  querySelectorAll(){return this.kids.filter(n=>n.dataset?.level!==undefined)} querySelector(){return null}
  setAttribute(k,v){this[k]=v} removeAttribute(k){delete this[k]} getBoundingClientRect(){return {top:0,left:0,width:0,height:0}} focus(){} scrollIntoView(){}
}
const page={}
globalThis.document={getElementById:id=>page[id]??=new Node,createElement:()=>new Node}
globalThis.Option=function(text,value){return Object.assign(new Node,{textContent:text,value})}
globalThis.innerHeight=720

for(const mode of ['all-cards','challenge']){
  const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
  const open=()=>createJourney(world,buildMap(area),storage,221,mode)
  let j=open();j.begin({newGame:true})
  const wall=()=>j.area(0),rooms=i=>[...wall().zones.values()].filter(z=>sectionOf(z)===i)
  const fight=v=>{
    for(let n=0;j.state.battle&&n<200;n++){for(const e of j.state.battle.enemies)if(e.hp>0)e.hp=1;j.state.battle.hp=j.state.maxhp;assert(j.dispatch({type:'auto'}).ok)}
    if(j.receipt){assert.equal(j.receipt.outcome,'win');j.leave()}
    j.enter(v,0)
  }
  const go=(id,n=0)=>{const v=point(wall().zones.get(id).cells[n]);j.enter(v,0);if(j.state.battle)fight(v);return v}
  const loot=id=>{for(const t of wall().zones.get(id).caches){const v=point(t);j.enter(v,0);if(j.state.battle)fight(v);assert.equal(j.prompt(),'开启宝箱');j.interact();if(j.state.battle)fight(v);assert(!j.unopened(t))}}
  // 打开大地图，切到某一片区，读说明和房间上的记号。
  const look=(i,txt=zh)=>{
    const before=JSON.stringify(j.state),disk=JSON.stringify([...saved])
    atlas({trip:j,map:wall(),currentRoom:0,currentFloor:1,txt,preview:()=>false})
    page.floors.kids.find(b=>b.dataset.level===i).onclick()
    const drawn=page.rooms.kids,marks=id=>{const b=drawn.find(b=>b.dataset.room===id);return b.kids.filter(n=>n.className).map(n=>n.className)}
    const survey=avenueSurvey(wall(),0,txt,undefined,j)
    assert.equal(JSON.stringify(j.state),before,'看地图改动了旅程');assert.equal(JSON.stringify([...saved]),disk,'看地图写了存档')
    const card=survey.split('<g data-focus="'+wallSections[i][2]+'"')[1].split('</g>')[0].replace(/<[^>]+>/g,' ').replace(/^[^>]*>/,'').replace(/\s+/g,' ').trim()
    return {note:page.mapNote.textContent,marks,places:page.landmarks.kids.map(b=>b.textContent),card,colour:id=>survey.match(new RegExp('data-focus="'+id+'" fill="([^"]+)"'))[1]}
  }
  let m=look(0)
  assert.equal(m.card,'军营地下 · 1/92 宝箱 0/13');assert.match(m.note,/宝箱 0\/13/)
  assert.equal(look(2).card,'两门与地裂 · 0/7');assert.match(look(2).note,/金匣 宝箱　/)
  // 没走到的秘仪不标出来；走过没打，留红点。
  assert(!m.marks(45).includes('sentry'));assert(!m.places.some(s=>s.includes('秘仪')))
  for(const id of [1,3,4,8,9])go(id)
  assert(!look(0).marks(45).includes('sentry'))
  go(45);m=look(0)
  assert(m.marks(45).includes('sentry'),'路过的秘仪没有记号');assert.equal(m.colour(45),'#f47377')
  assert(m.places.includes('秘仪·镜影 · 需要深渊刻印'));assert(look(0,en).places.includes('Trial of Mirrors · Locked'))
  assert.equal(m.card,'军营地下 · 7/92 宝箱 0/13','没走到封印前就说出了封印')
  assert.equal(m.colour(13),'#b7dea0')
  // 从远端走进有封印门的大房间，还没到门口：不能提前说出门后有几个箱子，读档后也一样。
  const barred=wall().curtain.tideSeals.map(g=>g.trigger).find(t=>t.id===653),far=barred.zone.cells.find(c=>c.cell===4)
  j.enter(point(far),0);if(j.state.battle)fight(point(far))
  assert.equal(j.state.node,653);assert.doesNotMatch(look(0).card+look(1).card,/潮纹/,'没到封印门口就说出了门后的宝箱')
  j.save(point(far),0);j=open();j.begin();assert.doesNotMatch(look(0).card+look(1).card,/潮纹/)
  j.enter(point(barred),0);if(j.state.battle)fight(point(barred))
  assert.match(j.prompt(),/潮纹封印/);assert.match(look(0).card,/潮纹内 7$/);assert.match(look(1).card,/潮纹内 4$/)
  j.save(point(barred),0);j=open();j.begin();assert.match(look(0).card,/潮纹内 7$/)
  loot(13);loot(2);m=look(0)
  assert.equal(m.card,'军营地下 · 9/92 宝箱 4/13 · 潮纹内 7');assert.match(m.note,/宝箱 4\/13/)
  assert.equal(look(0,en).card,'Barracks B1 · 9/92 Chests 4/13 · 7 sealed')
  assert.notEqual(m.colour(13),'#b7dea0','开过的宝箱仍是绿色');assert.equal(m.colour(669),'#b7dea0')
  // 秘仪有先后：只有刻印还不够，要先赢下前一阶。打赢后记号和名字都撤掉。
  const s=j.state,challenge=id=>{const v=point(wall().zones.get(id).bossTile);j.enter(v,0);const r=j.interact();if(s.battle)fight(v);return r}
  s.relics.push('深渊刻印');assert(look(0).places.includes('秘仪·镜影 · 先完成前一阶秘仪'));assert(!challenge(45).ok)
  s.relics.pop();go(44);assert(look(13).places.includes('秘仪·封印 · 需要月影钥匙'));assert(!challenge(44).ok)
  s.relics.push('月影钥匙');assert(look(13).places.includes('秘仪·封印'));assert(challenge(44).ok)
  m=look(13);assert(!m.marks(44).includes('sentry'));assert(!m.places.some(s=>s.includes('封印')))
  assert(m.places.includes('秘仪·镜影'));assert(challenge(45).ok)
  m=look(0);assert(!m.marks(45).includes('sentry'));assert(!m.places.some(s=>s.includes('秘仪')));assert.notEqual(m.colour(45),'#f47377')
  // 存档重开后不变。
  j.flush?.();j.save?.(point(wall().zones.get(45).bossTile),0);j=open();j.begin();assert.deepEqual(look(0).card,m.card)
  // 全部 67 个宝箱：地图数得到的，正好是现场能开的。
  wall().curtain.tideSeals.forEach(g=>g.open=true)
  assert.equal(look(0).card,'军营地下 · 9/92 宝箱 4/13')
  delete j.state.altarPromise
  for(const z of wall().zones.values())if(z.caches?.some(j.unopened))loot(z.id)
  const cards=wallSections.map((_,i)=>look(i).card.match(/宝箱 (\d+)\/(\d+) ✓$/)?.slice(1).map(Number)||[0,0])
  assert(cards.every(([a,b])=>a===b));assert.equal(cards.reduce((n,[a])=>n+a,0),67)
  assert(rooms(0).every(z=>!z.caches||look(0).colour(z.id)!=='#b7dea0'))
}
console.log('外墙地图：两种模式的宝箱数、秘仪记号和潮纹封印均与现场一致，看图不改存档。')
