// 一级实战回放：node check-weapon-arts-level1.mjs [样本数] [流派,流派]。只供手动运行，不属于自动检查。
// 同一套预设的 20 张本系牌，+0 演武武器，19 攻、220 生命，不换武、不用药。
// 熟练：出牌前用打乱的牌堆试打几次再选，不知道真正的抽牌顺序。乱打：每次随机出一张合法牌。
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,catalog,createJourney}=await import('./dist/rpg.js')
const {arts}=await import('./dist/rules/weapon-arts.js')
const world=JSON.parse(read('rules/world-map.json')),entry=buildMap(JSON.parse(read('area.json')))
const samples=Number(process.argv[2]||12),styles=catalog.arsenal.styles
const wanted=process.argv[3]?.split(',')||Object.keys(styles).filter(k=>arts.books[styles[k].family])
let r=1
const rnd=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296}
const bases={}
function open(family,deck,kind,seed){
  if(!bases[family]){
    const j=createJourney(world,entry,null,7,'all-cards');j.begin()
    if(!j.dispatch({type:'armWeapon',family}).ok)throw Error(family)
    j.state.checkpoint=null;bases[family]=j.state
  }
  const s=structuredClone(bases[family])
  s.rng=seed>>>0;s.loadouts[family]=deck.slice()
  const why=G.arsenal.legal(s,deck,family)
  if(why)throw Error(why)
  const fight=kind==='fox'?{zone:0,node:43,type:'主Boss'}:
    {zone:1,node:7,type:'战斗',depth:1,roaming:true,waves:[],monsters:[{id:'mob_1_1',level:1},{id:'mob_1_9',level:1}]}
  if(!G.startBattle(s,fight).ok)throw Error(kind)
  return s
}
// Static catalog snapshots are shared between trial copies. Everything a card can change is copied.
const fixed=['monsterData','equipmentData','rulesData','itemData','rewardStart','masteryWeapon','encounterContext']
function copy(s){
  const {battle,...rest}=s,b={...battle},keep={}
  for(const k of fixed){keep[k]=b[k];delete b[k]}
  const cardData=b.cardData;delete b.cardData;delete b.events
  const out=structuredClone({rest:{...rest,logs:[]},b})
  return {...out.rest,battle:{...out.b,...keep,cardData:{...cardData},events:[]}}
}
const left=b=>b.enemies.reduce((n,e)=>n+Math.max(0,e.hp),0)
function legal(s){
  const seen=new Set()
  return s.battle.hand.flatMap((uid,i)=>{
    const d=G.definition(s,uid)
    if(seen.has(d.origin)||d.move?.counter||G.cardReason(s,i))return []
    seen.add(d.origin);return [{uid,m:d.move}]
  })
}
const play=(s,c)=>G.playCard(s,s.battle.hand.indexOf(c.uid)).ok
function rollout(s,turn,start){
  const b=s.battle
  if(!b)return start
  for(let n=0;n<40&&s.battle===b&&b.turn===turn;n++){
    const list=legal(s)
    if(!list.length)break
    const value=c=>c.m.finish?1:c.m.power?20+rnd()*10:15+rnd()*20
    const pick=rnd()<.35?list[Math.floor(rnd()*list.length)]:list.map(c=>[value(c),c]).sort((a,b)=>b[0]-a[0])[0][1]
    if(!play(s,pick))break
  }
  return start-left(b)
}
function skilled(s){
  const b=s.battle,turn=b.turn,start=left(b)
  r=(s.rng^0x5bd1e995)>>>0
  for(let n=0;n<45&&s.battle===b&&b.turn===turn;n++){
    G.selectEnemy(s,b.enemies.reduce((a,e,i,l)=>e.hp>l[a].hp?i:a,0))
    const list=legal(s)
    let best,top=start-left(b)-1e-9
    if(list.length===1&&!list[0].m.finish)best=list[0]
    else for(const c of list){
      let sum=0,peak=0
      for(let k=0;k<4;k++){
        const t=copy(s),pile=t.battle.draw
        t.rng=(t.rng^Math.imul(k+1,2654435761))>>>0
        for(let q=pile.length-1;q>0;q--){const z=Math.floor(rnd()*(q+1));[pile[q],pile[z]]=[pile[z],pile[q]]}
        if(!play(t,c)){sum=-1;break}
        const v=rollout(t,turn,start);sum+=v;peak=Math.max(peak,v)
      }
      const v=sum/4*.6+peak*.4
      if(v>top){top=v;best=c}
    }
    if(!best||!play(s,best))break
  }
}
function random(s){
  const b=s.battle,turn=b.turn
  for(let n=0;n<45&&s.battle===b&&b.turn===turn;n++){
    const list=legal(s)
    if(!list.length||!play(s,list[Math.floor(rnd()*list.length)]))break
  }
}
for(const style of wanted){
  const {family,name}=styles[style],deck=G.arsenal.presets[style].filter(id=>catalog.cards[id].move),row={}
  for(const [who,turn] of [['熟练',skilled],['乱打',random]]){
    const won={pair:0,fox:0}
    for(let i=0;i<samples;i++)for(const kind of ['pair','fox']){
      const s=open(family,deck,kind,31337+104729*i),b=s.battle,last=kind==='pair'?1:2
      for(let q=0;q<9&&s.battle===b&&b.turn<=last&&left(b);q++){
        const at=b.turn
        turn(s)
        if(s.battle===b&&b.turn===at&&left(b)){
          if(at===last)break
          G.endTurn(s)
        }
      }
      won[kind]+=+(!left(b)&&b.turn<=last)
    }
    row[who]='双怪首回合 '+won.pair+'/'+samples+'，绯月两回合内 '+won.fox+'/'+samples
  }
  console.log(name+' '+style,JSON.stringify(row))
}
