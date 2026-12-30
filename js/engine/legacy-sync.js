/* GANISASU BOX WORLD — live V10 to box-world synchronization */
(()=>{
'use strict';
function create(options={}){
 const {engine,adapter,data,now=()=>Date.now()}=options;
 if(!engine||!adapter||!data)throw new TypeError('Engine, legacy adapter and world data are required');
 function copy(value){return value==null?value:JSON.parse(JSON.stringify(value));}
 function equal(a,b){return JSON.stringify(a)===JSON.stringify(b);}
 function syncResidents(residents=[]){
  const live=new Map(residents.filter(r=>r?.id).map(r=>[String(r.id),r]));
  let added=0,removed=0,updated=0;
  for(const [id] of [...engine.state.residents]){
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
   const fields=['name','type','character','characterId','sprite','appearance','skin','traits'];
   let changed=false;
   for(const key of fields){
    if(source[key]===undefined)continue;
    const value=copy(source[key]);
    if(!equal(current[key],value)){current[key]=value;changed=true;}
   }
   if(changed){engine.state.revision++;updated++;}
  }
  return {added,removed,updated};
 }
 function syncBuildings(world={}){
  const buildings=Array.isArray(world.builtBuildings)?world.builtBuildings:[];
  const liveIds=new Set(buildings.map(b=>String(b.id)));
  let added=0,removed=0,updated=0,plotsUpdated=0;
  for(const [id,entity] of [...engine.state.entities]){
   if(entity.kind==='building'&&!liveIds.has(id)){
    engine.simulation?.releaseWorkplace?.(id);
    // Old simulation builds may not have the explicit release hook.
    for(const resident of engine.state.residents.values()){
     if(resident.ai?.facilityId===id||resident.ai?.targetFacility===id)engine.simulation?.resetToIdle?.(resident,800);
    }
    engine.editor.remove(id);engine.state.facilities.delete(id);engine.state.revision++;removed++;
   }
  }
  for(const building of buildings){
   const id=String(building.id),existing=engine.state.entities.get(id),existingFacility=engine.state.facilities.get(id);
   if(existing&&existingFacility&&equal(existing.data,building)&&existingFacility.name===data.buildingMeta[building.type]?.name&&existingFacility.owner===data.buildingMeta[building.type]?.owner&&existingFacility.interior===data.buildingMeta[building.type]?.interior&&existingFacility.trait===data.buildingMeta[building.type]?.trait&&existingFacility.workplace===true&&existingFacility.entrance?.y===building.y+62&&existing.collider?.gaps?.[0]?.x===building.x-7&&existing.collider?.gaps?.[0]?.h===44)continue;
   const imported=adapter.fromLegacy({data,residents:[],world:{builtBuildings:[building]},now});
   const nextEntity=imported.entities.find(e=>e.kind==='building'&&String(e.id)===id);
   const nextFacility=imported.facilities.find(f=>String(f.id)===id);
   const currentEntity=engine.state.entities.get(id);
   if(nextEntity){
    if(!currentEntity){
     const stored=engine.entityStore.add(nextEntity);if(stored.collider)engine.collision.add(stored.collider);added++;
    }else{
     const fields=['type','asset','category','layer','x','y','w','h','anchor','depth','collider','renderParts','label','data'];
     const changes={};let changed=false;
     for(const key of fields){
      if(!equal(currentEntity[key],nextEntity[key])){changes[key]=copy(nextEntity[key]);changed=true;}
     }
     if(changed){engine.editor.replace(id,changes);updated++;}
    }
   }
   const currentFacility=engine.state.facilities.get(id);
   if(nextFacility){
    if(!currentFacility)engine.model.addFacility(nextFacility);
    else{
     const value=copy(nextFacility);
     if(!equal(currentFacility,value)){Object.assign(currentFacility,value);engine.state.revision++;}
    }
   }
  }
  const unlocked=!!world.expansionUnlocked;
  for(const lot of data.lots||[]){
   const entity=engine.state.entities.get('plot_'+lot.id);if(!entity)continue;
   const occupied=buildings.some(b=>String(b.lotId)===String(lot.id));
   if(entity.unlocked!==unlocked||entity.occupied!==occupied){
    engine.entityStore.update(entity.id,{unlocked,occupied});plotsUpdated++;
   }
  }
  return {added,removed,updated,plotsUpdated};
 }
 function syncMetadata(world={}){
  engine.state.metadata=engine.state.metadata||{};
  const metadata=engine.state.metadata;
  let updated=false;
  if((data.hasArchitectUnlock?.(world)||world.architectUnlocked)&&!metadata.architectUnlocked){metadata.architectUnlocked=true;updated=true;}
  if(world.expansionUnlocked!==undefined&&metadata.expansionUnlocked!==!!world.expansionUnlocked){
   metadata.expansionUnlocked=!!world.expansionUnlocked;updated=true;
  }
  if(Array.isArray(world.unlockedEggs)){
   const merged=[...new Set([...(metadata.unlockedEggs||[]),...world.unlockedEggs].map(String))];
   if(!equal(metadata.unlockedEggs||[],merged)){metadata.unlockedEggs=merged;updated=true;}
  }
  if(world.pairEvents&&typeof world.pairEvents==='object'){
   const merged={...(metadata.pairEvents||{})};
   for(const [id,count] of Object.entries(world.pairEvents))merged[id]=Math.max(Number(merged[id])||0,Number(count)||0);
   if(!equal(metadata.pairEvents||{},merged)){metadata.pairEvents=merged;updated=true;}
  }
  if(updated)engine.state.revision++;
  return updated;
 }
 function sync(source={}){
  const residents=syncResidents(source.residents||[]);
  const buildings=syncBuildings(source.world||{});
  const metadata=syncMetadata(source.world||{});
  return {residents,buildings,metadata};
 }
 return {sync,syncResidents,syncBuildings};
}
window.GANISASU_BOX_LEGACY_SYNC={create};
})();