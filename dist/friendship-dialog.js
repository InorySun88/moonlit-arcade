import {covenants,status} from './friendships.js'

export function showFriendship(trip,npc,txt){
  const modal=document.getElementById('friendship'),q=k=>modal.querySelector(k),def=covenants[npc],s=trip.state
  const t=pair=>txt(...pair)
  const ready=status(s,npc),{rank,held,next,reason}=ready
  q('h2').textContent=t(def.name)
  q('.bondRank').textContent=txt('Friendship','好感')+' '+rank+'/'+def.ranks.length+' · '+
    (rank?t(def.ranks[rank-1].name):txt('Strangers','初见'))
  q('.bondList').replaceChildren(...def.ranks.map((r,i)=>{
    const row=document.createElement('li')
    row.textContent=(i<rank?'✓ ':'')+(i+1)+' · '+t(r.name)+'　'+(r.weapon?txt('Greatsword: ','大剑・'):txt('Art: ','招式・'))+t(r.gift)
    if(rank===i)row.setAttribute('aria-current','step')
    return row
  }))
  const item=t(def.token)
  q('.bondHand').textContent=txt('In your bag: ','持有：')+item+' × '+held
  q('.bondClue').textContent=ready.remaining.length?txt('Look in the ','下一枚：')+t(ready.remaining[0].where)+txt('. Return it to me here.','，找到后拿来给我。'):
    txt('You found all three seals.','三处徽片都已找到。')
  const sandbox=s.campaignMode!=='challenge'
  q('.bondNote').textContent=sandbox?txt('All Cards already gives access to every weapon and art.','全卡档原本就能使用所有武器和招式。'):
    ready.veteran?txt('Your previously earned greatsword is still yours.','旧档已获得的大剑仍可使用。'):
    txt('The first lesson is a card. After Scarlet Moon, the second seal earns a wieldable greatsword.','第一枚传授招式；击败绯月后，第二枚换来可装备的大剑。')
  const offer=q('.bondOffer'),back=q('.bondBack'),note=q('[role=status]')
  const reasons={empty:txt('Find a seal in the castle first.','先去城堡找一枚徽片。'),full:txt('Free one gear slot. Your seal has not been spent.','装备仓库已满。请腾出一格，徽片尚未消耗。'),
    chapter:txt('Defeat Scarlet Moon first. Your seal has not been spent.','先击败外墙的绯月。徽片尚未消耗。'),complete:txt('The oath is complete.','誓约已圆满。')}
  note.textContent=reasons[reason]||''
  offer.hidden=!next;offer.disabled=!!reason
  offer.textContent=txt('Give one lion seal','赠送一枚狮纹徽片')
  back.textContent=txt('Back to Fujino','返回交谈')
  back.onclick=()=>modal.close()
  offer.onclick=()=>{
    offer.disabled=true
    const r=trip.offer(npc,rank)
    if(!r.ok){note.textContent=reasons[r.reason]||txt('Speak to Fujino here again.','请重新与藤乃交谈。');return}
    showFriendship(trip,npc,txt)
    // A double tap cannot spend a second seal. Reopen the page to offer again.
    offer.disabled=true
    note.textContent=txt('Fujino’s gift: ','藤乃回礼：')+t(next.gift)+(r.alreadyKnown?txt(' (already yours; no duplicate)','（已持有，不重复发放）'):'')+(trip.error?' · '+trip.error:'')
    back.focus()
  }
  if(!modal.open){modal.showModal();back.focus()}
}
