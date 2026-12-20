/* GANISASU BOX WORLD — import bridge from the current V10 data contract */
(()=>{
'use strict';
function fromLegacy(options={}){
 const data=options.data||window.GANISASU_WORLD_DATA,now=options.now||(()=>Date.now());
 if(!data)throw new Error('Legacy world data is unavailable');
 const entities=[];
 for(const item of [...(data.sceneObjects||[]),...(data.props||[])]){
  const entity={...item,kind:'object',layer:'object-back',groundY:item.depth??(item.y+item.h)};
  const name=(item.id+' '+item.asset).toLowerCase();
  let split=0,frontLayer='object-front';
  if(item.asset==='bench')split=.8;
  else if(/tree|cherry/.test(name))split=.76;
  else if(['onsen','cafe','foodcourt','ferris','wisteria'].includes(item.id))split=.82;
  if(split>0){
   entity.renderParts=[
    {name:'back',sourceRect:{x:0,y:0,w:1,h:split},destRect:{x:0,y:0,w:1,h:split},layer:'object-back',depth:item.y+item.h*split},
    {name:'front',sourceRect:{x:0,y:split,w:1,h:1-split},destRect:{x:0,y:split,w:1,h:1-split},layer:frontLayer,depth:item.y+item.h+1}
   ];
  }
  entities.push(entity);
 }
 for(const lot of data.lots||[]){
  const occupied=(options.world?.builtBuildings||[]).some(b=>b.lotId===lot.id);
  entities.push({id:'plot_'+lot.id,kind:'lot',layer:'ground-detail',x:lot.rect.x,y:lot.rect.y,w:lot.rect.w,h:lot.rect.h,
   unlocked:!!options.world?.expansionUnlocked,occupied,lot:JSON.parse(JSON.stringify(lot)),depth:lot.rect.y+lot.rect.h});
 }
 for(const building of options.world?.builtBuildings||[]){
  const meta=data.buildingMeta?.[building.type];
  entities.push({id:building.id,kind:'building',layer:'object-back',asset:building.type,label:meta?.name||building.type,x:building.x-80,y:building.y-96,w:160,h:135,depth:building.y+42,
   collider:{type:'poly',points:[[building.x-70,building.y-70],[building.x+70,building.y-70],[building.x+70,building.y+32],[building.x+18,building.y+48],[building.x-70,building.y+32]],gaps:[{x:building.x-18,y:building.y+24,w:36,h:28}]},
   data:JSON.parse(JSON.stringify(building))});
 }
 const residents=(options.residents||[]).map((r,index)=>{
  const ai=JSON.parse(JSON.stringify(r.ai||{}));
  // Never import legacy path-cell encodings into the new coordinate waypoint system.
  // The old save remains untouched; the shadow simulation begins from each resident's current location.
  ai.mode='idle';ai.path=[];ai.pathCells=[];ai.destination=null;ai.facilityId=null;ai.slotIndex=null;
  ai.reserved=false;ai.inside=false;ai.stalledAt=0;ai.nextThinkAt=now()+index*650;
  ai.needs=ai.needs||{energy:65,joy:65,satiety:60};
  return {...r,ai,traits:JSON.parse(JSON.stringify(r.traits||{})),layer:'resident',depth:Number(r.wy)||0};
 });
 const facilities=Object.values(data.facilities||{}).map(f=>JSON.parse(JSON.stringify(f)));
 for(const building of options.world?.builtBuildings||[]){
  const meta=data.buildingMeta?.[building.type];if(!meta)continue;
  facilities.push({id:building.id,name:meta.name,icon:meta.icon,capacity:meta.capacity||2,entrance:{x:building.x,y:building.y+55},slots:[{x:building.x-20,y:building.y+70},{x:building.x+20,y:building.y+70}],duration:18000,trait:'social',built:building});
 }
 return {width:data.WORLD_W||800,height:data.WORLD_H||1400,cellSize:data.CELL||20,entities,residents,facilities};
}
window.GANISASU_BOX_LEGACY_ADAPTER={fromLegacy};
})();