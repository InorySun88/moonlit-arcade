import {G,catalog,keys,disciplines,stylesOf,sunStrike,shadowDouble} from './katana-schools.js'

const names={
 "daggers": [
  "残月双钩", "萤蝶", "断桥鸦", "双城烛", "绯羽弥撒", "静默之吻", "昼夜书签", "蛾影残页", "假面窃语", "晨昏舞伴", "溺红绡", "深井鸦声", "蔷薇与百合", "蝶眠花", "偷时者", "双曜逆行", "葬花女王"
 ],
 "greatsword": [
  "月门狮心", "陨霜", "灰烬城垛", "守桥人", "白翼降临", "圣烛将尽", "誓言之书", "群星坠庭", "末舞焰", "镜狮", "沉海天柱", "熄潮", "花园守誓", "垂天紫藤", "终钟余烬", "鎏金狮王", "破晓天门"
 ],
 "hammer": [
  "炽炭", "铜铃夜巡", "碎城青晶", "熔墙", "晨祷钟", "圣堂琉璃", "焚卷", "禁书鸣印", "千面水晶", "红舞炉心", "沉钟", "水脉龙晶", "焰芯蔷薇", "晚风金铃", "停摆琥珀", "逆时熔星", "王座丧钟"
 ],
 "spear": [
  "月廊清风", "白尾", "断旗余歌", "长风越垒", "稻荷灯", "祷文长幡", "翻页风", "墨狐", "踏歌红缨", "旋舞银岚", "九尾渡川", "潮汐军旗", "穿花疾雨", "青丘春", "钟楼旌影", "逆风刻针", "赤狐登天"
 ],
 "bow": [
  "初星", "夜栖隼", "断桥水镜", "残垣星图", "白羽圣歌", "洗礼泉", "占星簿", "寒翎墨迹", "静湖圆舞", "灯河", "冰翼渔火", "无波深潭", "花间北斗", "霜翎掠枝", "滴漏止息", "星轨倒悬", "银隼王冠"
 ],
 "whip": [
  "月下荆枝", "回廊银环", "断墙惊雷", "残垣野蔷", "祝祷连环", "圣雷", "禁书棘锁", "无尽篇章", "紫霆舞步", "蔷薇舞裙", "深海回涡", "雷瀑", "花园逆刺", "千藤结", "钟楼霹雳", "时荆", "永夜衔尾"
 ],
 "special": [
  "新月仪", "银露坩埚", "碎境棱镜", "锈轮", "圣血星盏", "圣窗七色", "星历盘", "炼金秘典", "幻舞千镜", "舞会零点", "深海蒸馏器", "水底虹光", "花开时刻", "百花星酿", "十二面时晶", "逆行天球", "蚀月长生盏"
 ]
}
const gear=catalog.equipment
const collection={},sources={}
delete gear.corridor_weapon
const firstLoot={solo_katana_01:'沉钟葬堂 · 藤乃赠刀',corridor_stillwater_blade:'西塔三层厅宝箱',corridor_mist_blade:'西侧瞭望台宝箱'}
const keepsakes={daggers:'缺月双生',greatsword:'石狮垂首',hammer:'鸣铁',spear:'青羽',bow:'归巢',whip:'响藤',special:'窥星镜'}
const swordPerks={solo_katana_01:{card:.012},solo_katana_04:{crit:.015},solo_katana_05:{maxhp:16},solo_katana_06:{dodge:.018},corridor_stillwater_blade:{block:.025},corridor_mist_blade:{dodge:.025}}
const tierAt=i=>Math.max(1,Math.floor(i/2))
const marks=['crit','dodge','block','card','luck']
for(const k of keys){
  const type=catalog.arsenal.groups[k]?.[0]||'刀'
  const base='weapon_'+k
  const list=k==='katana'?[...Array.from({length:15},(_,i)=>'solo_katana_'+String(i+1).padStart(2,'0')),'corridor_stillwater_blade','corridor_mist_blade']:
    names[k].map((name,i)=>{
      const id='relic_'+k+'_'+(i+1),tier=tierAt(i)
      const stat=marks[(keys.indexOf(k)+i)%marks.length]
      const stats={atk:5+4*tier+(i%2),[stat]:.012+.003*tier}
      if(i%3===0)stats.maxhp=4+tier*2
      gear[id]={id,name,weaponType:type,slot:'weapon',kind:'equipment',collection:'independent',
        stats,minTier:tier,maxTier:Math.min(tier+1,8),levelRequired:tier*3+1,price:48+tier*39+6*(i%2)}
      return id
    }).concat(base)
  list.push('thorn_weapon_'+k,'eclipse_weapon_'+k)
  collection[k]=list
  const styles=stylesOf(k)
  for(const [slot,id] of list.entries()){
    // Keep the original icons and mastery tracks after retiring katana slot zero.
    const i=k==='katana'?slot+1:slot
    const t=gear[id],style=styles[i%3],index=Math.floor(i/3),deck=disciplines[style].cards.filter(id=>id!==sunStrike&&id!==shadowDouble)
    // The first three weapons cycle through the whole school, three lessons each.
    const pick=n=>deck[n%deck.length]
    const shifts=index<3?[0,1,2].map(n=>pick(index*3+n)):
      [pick(index+2),pick(index*2+1),index===3?'link_style_'+style:
        index===4?'link_weapon_'+k:index===5?i%3===0?'link_random_cold':'link_random_hot':'link_reset']
    // Keep 漩涡 available. In Challenge its three starting copies turn this
    // first mastery reward into the soul crystal for the first upgrade.
    if(id==='solo_katana_01')shifts[0]='katana_combo'
    if(id===base)t.name=keepsakes[k]
    if(firstLoot[id])t.price??=66
    if(swordPerks[id])Object.assign(t.stats,swordPerks[id])
    t.family=k;t.icon=i
    t.mastery={key:id,shifts}
    for(const card of shifts)(sources[card]??=[]).push(id)
  }
}
catalog.progression.acquisition.masteryThresholds=[12,25,45]

function requirement(s,id){
  const t=gear[id]
  if(!t||t.icon==null)return '图样不存在'
  if(G.chapterOne?.weaponAllowed(s,t)===false)return '外墙仅限太刀'
  if(s.battle||s.gameOver||!s.safe)return '在入口或篝火锻造'
  if(firstLoot[id]&&!Object.keys(s.bosses).some(k=>k.startsWith('0:')&&s.bosses[k]))return firstLoot[id]+' · 绯月首胜后可重铸'
  if(!s.zone&&t.weaponType!=='刀')return '前往第二区及以后锻造'
  const familyZone=catalog.arsenal.route.indexOf(t.weaponType)
  if(!s.weaponTypesOwned.includes(t.weaponType)&&!visited(s,familyZone))return '先探索第'+(familyZone+1)+'区'
  if(!visited(s,t.minTier))return '先探索第'+(t.minTier+1)+'区'
  if(s.items.length>=G.gearCapacity)return '装备已满'
  if(s.gold<t.price)return '金币不足'
  return ''
}
const visited=(s,z)=>z===0||Object.keys(s.visited).some(key=>key.startsWith(z+':')&&s.visited[key])
function forge(s,id){
  const reason=requirement(s,id)
  if(reason)return {ok:false,reason}
  const t=gear[id],tier=t.minTier
  const g=G.makeGear(s,tier,'weapon','common',t.weaponType,t.id)
  if(!g)return {ok:false,reason:'图样不可用'}
  s.gold-=t.price
  G.giveGear(s,g)
  return {ok:true}
}
function vault(zone,index){
  if(zone===8)return gear[index===8?'solo_katana_15':'eclipse_weapon_'+keys[index]]
  const k=keys.find(k=>catalog.arsenal.groups[k]?.[0]===catalog.arsenal.route[zone])
  return gear[collection[k][zone*2+1-index]]
}
G.relics={collection,sources,forge,requirement,vault}
