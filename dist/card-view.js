import {emblems,benefit} from './rules/resonance.js'
import {lessonSource} from './friendships.js'
import {sigils} from './sigils.js'
import {G,catalog,actual} from './rpg.js'
import {disciplines} from './combos.js'
import {sunStrike,shadowDouble} from './rules/katana-schools.js'

export const html=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function illustration(id,phase='normal',contract=false){
  if(id==='lord_0'&&!contract)return './'+(catalog.monsters[id].phases[phase]?.art||catalog.monsters[id].art)
  const base=id.replace(/^(secret_\d+_)[12]$/,(_,zone)=>zone+'0')
  const suffix=phase!=='normal'&&catalog.monsters[base]?.phases?.[phase]?.art?'_'+phase:''
  return './art/'+encodeURIComponent(base+suffix)+'.webp'
}
// An in-progress battle can contain a physical UID with yesterday's printed
// text. Show the current 天华 rules without migrating or mutating that save.
export const description=c=>(c.move?.book==='crown'&&!c.aspect&&catalog.cards[c.origin||c.id]?.desc)||c.desc||c.description||''
// 太刀和大剑的①②是整个流派共用的规则，③才是这张牌的效果。返回 [本招效果, 共用规则]
export function clauses(c){
  const text=description(c),at=text.indexOf('\n③ ')
  return at<0?[text,'']:[text.slice(at+3),text.slice(0,at)]
}
const contract=id=>illustration(id,'normal',true)
export function face(c,form=1){
  if(c.mantle)return contract(c.mantle)
  if(c.aspect)return face(catalog.cards[c.image])
  const id=actual(c)
  if(c.move?.sunStrike||c.move?.school==='mirror'||c.move?.school==='sleight'||c.move?.school==='swarm')return './'+c.art
  if(id==='katana_basic'&&form>1)return illustration('card_'+id+'_'+form)
  if(id.startsWith('link_weapon_'))return illustration('card_'+id)
  if(id.startsWith('link_'))return './'+catalog.cards[id].art
  if(id.startsWith('monster_'))return illustration(id.slice(8,-2))
  const actor=id.match(/^(?:boss|summon|green)_((?:mob|secret)_\d+_\d+|lord_\d+)/)
  if(actor)return contract(actor[1])
  return contract(/^(katana_|arts_|tech_|weapon_)/.test(id)?'card_'+id:
    /lord|nine_tail|fox/.test(id)?'lord_0':/secret|rose/.test(id)?'secret_0_0':/guard|ward/.test(id)?'gear_offhand':'gear_weapon')
}
// These four card faces are byte-identical to paintings already loaded on entry.
// Match the TextureLoader's request mode too: an ordinary <img> has a different cache key.
const paintedFaces={
  './art/card_arts_bells_4.webp':'./textures/painting0.webp',
  './art/card_arts_falcon_2.webp':'./textures/painting1.webp',
  './art/card_arts_clock_6.webp':'./textures/painting2.webp',
  './art/card_arts_lastlight_1.webp':'./textures/painting3.webp'
}
export const paintedFace=src=>paintedFaces[src]

// CSS backgrounds have no error event. Warm the same no-CORS image that CSS
// uses; the four promises are shared by repeated hands and casts.
const backgroundChecks=new Map()
export function setCardBackground(node,src){
  const painting=paintedFace(src),known=backgroundChecks.get(painting)
  const value='url("'+(painting&&known!==false?painting:src)+'")'
  node.style.setProperty('--art',value)
  if(!painting||typeof known==='boolean')return
  let check=known
  if(!check){
    const probe=new Image()
    check=new Promise(resolve=>{probe.onload=()=>resolve(true);probe.onerror=()=>resolve(false)})
    backgroundChecks.set(painting,check)
    check.then(ready=>backgroundChecks.set(painting,ready))
    probe.src=painting
  }
  check.then(ready=>{
    if(!ready&&node.style.getPropertyValue('--art')===value)
      node.style.setProperty('--art','url("'+src+'")')
  })
}

// A battle face shares its no-CORS request with the hand/cast CSS (rather than
// revalidating in anonymous mode again on hover). Its size is always full.
// Deck-editor tiles and the separate support portrait keep their scene/thumbnail policy.
export function fullCardArtAttrs(src){
  const painting=paintedFace(src)
  return (painting?'data-card-art="'+html(src)+'" ':'')+'src="'+html(painting||src)+'"'
}

export function retryCardArt({target:image}){
  const src=image.dataset?.cardArt
  if(!src)return
  delete image.dataset.cardArt
  image.removeAttribute('crossorigin')
  image.removeAttribute('srcset')
  image.src=src
}

// Full-size single image (not a thumbnail): use the same URL and CORS mode as the
// scene. Install the one-shot fallback before starting the request.
export function setFullCardArt(image,src){
  const painting=paintedFace(src)
  if(painting){
    image.crossOrigin='anonymous'
    image.dataset.cardArt=src
    image.addEventListener('error',retryCardArt,{once:true})
  }
  image.src=painting||src
}
export const action=(code,text,cls='',why='')=>'<button class="'+cls+'" data-do="'+html(code)+'"'+(why?' disabled title="'+html(why)+'"':'')+'>'+text+'</button>'
export function crest(c){
  const k=c.move?.school||c.link?.style,shape=sigils[k]
  if(!shape)return ''
  return '<span class="crest" aria-hidden="true"><svg viewBox="0 0 32 32" fill="currentColor">'+shape+'</svg><i>'+
    html(c.seal||disciplines[k]?.name||c.school)+'</i></span>'
}
export function ruleLine(rule,bond,tip=false){
  if(!rule)return ''
  const link=bond?(bond.n===2?'极意':'连携')+' · '+bond.name+'　'+benefit(bond):rule.chain
  const hint=tip&&rule.chain&&!bond?'同流异招可隔1张 · ②连携 ③极意<br>':''
  const label=tip||!rule.chain?rule.label:rule.label.slice(rule.label.indexOf(' · ')+3)
  return '<p class="cardRule"><b>'+html(label)+'</b> '+html(rule.text)+'</p>'+
    (link?'<p class="bondText'+(bond?' lit':'')+'">'+hint+html(link)+'</p>':'')
}
export function cardTone(c){
  const school=c.move?.school||c.link?.style
  if(school==='twilight')return 0xffcb4f
  if(school==='sleight')return 0x91c1ff
  if(school==='swarm')return 0xff60ac
  return school==='oboro'?0x65dcff:school==='lotus'?0xff708b:school==='mirror'?0xba94ff:emblems[school]?.[1]||G.forms.byBoss[c.mantle||c.aspect]?.tone||0xf0c378
}
export function cardSource(id){
  if(id===shadowDouble)return '<p class="origin">收藏直接解锁</p>'
  if(id===sunStrike)return '<p class="origin">全卡档：收藏直接解锁</p><details class="origin"><summary>闯关档：熟练度来源</summary>'+
    G.relics.sources[id].map(key=>html(catalog.equipment[key].name)+' · 3阶额外奖励（累计82点）').join('<br>')+'</details>'
  const sources=G.relics.sources[id]
  const lesson=lessonSource(id),oath=lesson?'<p class="origin">誓约传授：'+html(lesson)+'</p>':''
  return oath+(sources?'<details class="origin"><summary>熟练度来源</summary>'+sources.map(key=>{
    const t=catalog.equipment[key]
    return html(t.name)+' · '+(t.mastery.shifts.indexOf(id)+1)+'阶'
  }).join('<br>')+'</details>':'')
}
