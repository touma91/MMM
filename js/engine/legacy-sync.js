/* GANISASU BOX WORLD — live V10 to box-world synchronization */
(()=>{
'use strict';
function create(options={}){
 const {engine,adapter,data,now=()=>Date.now()}=options;
 if(!engine||!adapter||!data)throw new TypeError('Engine, legacy adapter and world data are required');
 function copy(value){return value==null?value:JSON.parse(JSON.stringify(value));}
 function syncResidents(residents=[]){
  const live=new Map(residents.filter(r=>r?.id).map(r=>[String(r.id),r]));
  let added=0,removed=0,updated=0;
  for(const [id,current] of [...engine.state.residents]){
   if(!live.has(id)){engine.state.residents.delete(id);engine.state.revision++;removed++;}
  }
  for(const [id,source] of live){
   let current=engine.state.residents.get(id);
   if(!current){
    const bundle=adapter.fromLegacy({data,residents:[source],world:{builtBuildings:[]},now});
    current=bundle.residents[0];
    if(current){engine.model.addResident(current);added++;}
    continue;
   }
   const keys=['name','type','character','characterId','sprite','appearance','skin','traits','relationships'];
   let changed=false;
   for(const key of keys){
    if(source[key]===undefined)continue;
    const value=copy(source[key]);
    if(JSON.stringify(current[key])!==JSON.stringify(value)){current[key]=value;changed=true;}
   }
   if(changed){engine.state.revision++;updated++;}
  }
  return {added,removed,updated};
 }
 function syncBuildings(world={}){
  const buildings=Array.isArray(world.builtBuildings)?world.builtBuildings:[];
  const liveIds=new Set(buildings.map(b=>String(b.id)));
  let added=0,removed=0,plotsUpdated=0;
  for(const [id,entity] of [...engine.state.entities]){
   if(entity.kind==='building'&&!liveIds.has(id)){engine.editor.remove(id);engine.state.facilities.delete(id);engine.state.revision++;removed++;}
  }
  for(const building of buildings){
   const id=String(building.id);
   if(engine.state.entities.has(id)&&engine.state.facilities.has(id))continue;
   const imported=adapter.fromLegacy({data,residents:[],world:{builtBuildings:[building]},now});
   const entity=imported.entities.find(e=>e.kind==='building'&&String(e.id)===id);
   const facility=imported.facilities.find(f=>String(f.id)===id);
   if(entity&&!engine.state.entities.has(id)){
    const stored=engine.entityStore.add(entity);if(stored.collider)engine.collision.add(stored.collider);added++;
   }
   if(facility&&!engine.state.facilities.has(id))engine.model.addFacility(facility);
  }
  const unlocked=!!world.expansionUnlocked;
  for(const lot of data.lots||[]){
   const entity=engine.state.entities.get('plot_'+lot.id);if(!entity)continue;
   const occupied=buildings.some(b=>b.lotId===lot.id);
   if(entity.unlocked!==unlocked||entity.occupied!==occupied){
    engine.entityStore.update(entity.id,{unlocked,occupied});plotsUpdated++;
   }
  }
  return {added,removed,plotsUpdated};
 }
 function sync(source={}){
  const residents=syncResidents(source.residents||[]);
  const buildings=syncBuildings(source.world||{});
  return {residents,buildings};
 }
 return {sync,syncResidents,syncBuildings};
}
window.GANISASU_BOX_LEGACY_SYNC={create};
})();