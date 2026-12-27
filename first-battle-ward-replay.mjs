// Real Lv1 all-cards seed 6 on the default deck. Select real card UIDs only.
// Paid unlocks, RNG, 735 remaining HP with the equipped Flowing Spring and both 465-point wards come from play.
export function playAltarWardRoute(j,G){
 const b=j.state.battle
 for(const [n,name,...choice] of [[4,'basic'],[15,'combo',1],[14,'retreat',2],[16,'thunder'],[24,'mirror_reflect'],[3,'lotus_rain'],[7,'mirror_shatter'],[9,'lotus_blaze'],[18,'leap']]){
   const uid='art_instance_'+n,index=b.hand.indexOf(uid)
   if(index<0||G.definition(j.state,uid).origin!=='katana_'+name)throw Error('missing real ward-route card: '+name)
   const r=j.dispatch({type:'play',index,choice:choice.length?choice.map(n=>'art_instance_'+n):undefined})
   if(!r.ok)throw Error(name+': '+r.reason)
 }
}
