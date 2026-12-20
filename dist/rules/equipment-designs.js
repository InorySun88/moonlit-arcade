(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EclipseEquipment=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const sets=[{id:'wanderer',name:'旧月行者',minTier:0,maxTier:2,level:1},{id:'thorn',name:'绯棘誓卫',minTier:3,maxTier:5,level:16},{id:'eclipse',name:'月蚀王冠',minTier:6,maxTier:8,level:34}];
const weapons={刀:'katana',双匕首:'daggers',大剑:'greatsword',锤:'hammer',长枪:'spear',弓:'bow',鞭:'whip',特殊:'special'};
const fixedRewardWeapons=new Set(['corridor_weapon','solo_katana_01']);
const weaponLevel=tier=>1+tier*3;
function canDrop(id){return !fixedRewardWeapons.has(id);}
function setFor(tier=0){return sets.find(s=>tier>=s.minTier&&tier<=s.maxTier)||sets[0];}
function templateId(tier,slot,type='刀'){const set=setFor(tier);if(set.id==='wanderer')return slot!=='weapon'?'corridor_'+slot:type==='刀'?'solo_katana_01':'weapon_'+weapons[type];return set.id+'_'+(slot==='weapon'?'weapon_'+(weapons[type]||'katana'):slot);}
function template(catalog,tier,slot,type='刀'){return catalog.equipment?.[templateId(tier,slot,type)]||catalog.equipment?.['corridor_'+slot];}
function candidates(catalog,tier,slot,type='刀'){if(tier===0&&slot==='weapon'&&type!=='刀')return [];const base=template(catalog,tier,slot,type);return [...(base?[base]:[]),...Object.values(catalog.equipment||{}).filter(e=>e.collection==='independent'&&e.slot===slot&&(slot!=='weapon'||e.weaponType===type)&&e.minTier<=tier&&e.maxTier>=tier)].filter(e=>canDrop(e.id));}
function appearance(catalog,g){const t=catalog.equipment?.[g.templateId]||template(catalog,g.tier||0,g.slot,g.weaponType||'刀');return {...g,art:g.art||t?.art||null,setId:g.setId||t?.setId,setName:g.setName||t?.setName};}
function masteryTemplate(catalog,g){if(!g||g.slot!=='weapon')return null;return catalog.equipment?.[g.templateId||g.id]||template(catalog,g.tier||0,'weapon',g.weaponType||'刀');}
function sources(catalog,world,id){
 const list=[];
 if(canDrop(id))for(const m of Object.values(catalog.monsters||{}))for(const d of (m.demoStats||m).drops||[])if(d.kind==='equipment'&&d.id===id&&d.chance>0)list.push({type:'monster',monsterId:m.id,name:m.name,chance:d.chance});
 for(const z of world?.zones||[])for(const r of z.rooms||[])if(!r.deleted)for(const e of r.events||[]){
  const location={zone:z.id,room:r.id,cell:e.cell,eventId:e.id,name:r.name,zoneName:z.name,chance:e.chance,once:e.once};
  if(e.type==='chest'&&e.rewards?.some(d=>d.kind==='equipment'&&d.id===id))list.push({type:'chest',...location});
  if(e.type==='encounter'&&e.onVictory?.equipmentId===id)list.push({type:'story_victory',...location});
 }
 return list;
}
return {weaponLevel,canDrop,masteryTemplate,sources,sets,weapons,setFor,templateId,template,candidates,appearance};
});
