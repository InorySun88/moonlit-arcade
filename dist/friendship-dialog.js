import {covenants,status,collectSeals} from './friendships.js'

export function showFriendship(trip,npc,txt,party=false){
  const def=covenants[npc]
  if(!def)return false
  const modal=document.getElementById('friendship'),q=k=>modal.querySelector(k),s=trip.state
  collectSeals(s,npc)
  const t=pair=>txt(...pair),ready=status(s,npc),{rank,held,next,reason}=ready
  const resources={potion:['Healing potion','治疗药剂'],material:['Soul crystal','魂晶'],gold:['Gold','金币']}
  const gift=r=>r.kind==='supply'?t(resources[r.resource])+' × '+r.amount:
    r.kind==='starter'?txt('Basic '+t(def.familyName)+': ','基础'+t(def.familyName)+'：')+t(r.gift)+txt(' + basic deck','＋基础卡组'):
    r.kind==='signature'?txt('Signature weapon: ','专属武器：')+t(r.gift):txt('Art: ','招式：')+t(r.gift)
  q('h2').textContent=t(def.name)
  q('.bondRank').textContent=txt('Friendship','好感')+' '+rank+'/'+def.ranks.length
  q('.bondList').replaceChildren(...def.ranks.map((r,i)=>{
    const row=document.createElement('li')
    row.textContent=(i<rank?'✓ ':'')+txt('Lv. ','等级 ')+(i+1)+' · '+gift(r)
    if(rank===i)row.setAttribute('aria-current','step')
    return row
  }))
  const item=t(def.token)
  q('.bondHand').textContent=txt('In your bag: ','持有：')+item+' × '+held
  q('.bondClue').textContent=ready.remaining.length?txt('Next '+item+': ','下一份'+item+'：')+t(ready.remaining[0].where)+txt('.','。'):
    txt('All offerings found.','所有赠礼都已找到。')
  q('.bondNote').textContent=s.campaignMode!=='challenge'?txt('All Cards already gives access to every weapon and art.','全卡档原本就能使用所有武器和招式。'):
    ready.veteran?txt('Your previously earned '+t(def.familyName)+' and lessons are still yours.','旧档已获得的'+t(def.familyName)+'和招式仍然保留。'):
    txt('After Scarlet Moon, level 5 grants a basic weapon and deck. Level 20 grants the signature weapon.','击败绯月后，好感 5 级获得基础武器和卡组，20 级获得专属武器。')
  const offer=q('.bondOffer'),more=q('.bondNext'),back=q('.bondBack'),note=q('[role=status]')
  more.hidden=true;more.textContent=txt('Next reward','下一份回礼')
  more.onclick=()=>{showFriendship(trip,npc,txt,party);offer.focus()}
  const reasons={empty:txt('First find a '+item+' in the castle.','先去城堡寻找'+item+'。'),full:txt('Free one gear slot. Your offering has not been spent.','装备仓库已满。请腾出一格，赠礼尚未消耗。'),
    chapter:txt('Defeat Scarlet Moon first. Your offering has not been spent.','先击败外墙的绯月。赠礼尚未消耗。'),complete:txt('The oath is complete.','誓约已圆满。')}
  note.textContent=reasons[reason]||''
  offer.hidden=!next;offer.disabled=!!reason
  offer.textContent=txt('Give: ','赠送：')+item+' × 1'
  back.textContent=txt('Back to '+t(def.npc),'返回交谈')
  back.onclick=()=>modal.close()
  offer.onclick=()=>{
    offer.disabled=true
    const r=trip.offer(npc,rank,party)
    if(!r.ok){note.textContent=reasons[r.reason]||txt('Speak here again.','请重新交谈。');return}
    showFriendship(trip,npc,txt,party)
    // A distinct preview button arms the next offer without closing the oath.
    // Repeated taps on the original hand-in cannot spend another seal.
    more.hidden=offer.disabled;offer.disabled=true
    note.textContent=txt('Gift: ','回礼：')+gift(next)+(r.alreadyKnown?txt(' (already obtained; no duplicate)','（已领取，不重复发放）'):'')+(trip.error?' · '+trip.error:'')
    back.focus()
  }
  if(!modal.open){modal.showModal();back.focus()}
  const current=q('[aria-current]')||q('.bondList li:last-child')
  current?.scrollIntoView({block:'nearest'})
}
