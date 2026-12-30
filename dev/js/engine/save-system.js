/* GANISASU BOX WORLD — versioned save adapter (separate key; never overwrites V10 saves) */
(()=>{
'use strict';
const VERSION=1,KEY='ganisasu_box_world_v1';
function validate(data){
 if(!data||typeof data!=='object'||!Number.isFinite(data.width)||!Number.isFinite(data.height)||data.width<=0||data.height<=0||
  !Number.isFinite(data.cellSize)||data.cellSize<=0||!Array.isArray(data.entities)||!Array.isArray(data.residents)||!Array.isArray(data.facilities))
  throw new Error('Invalid box-world save payload');
 if(data.entities.some(x=>!x||!x.id)||data.residents.some(x=>!x||!x.id)||data.facilities.some(x=>!x||!x.id))
  throw new Error('Save contains an entity, resident or facility without an id');
 if(data.clock&&(!Number.isFinite(data.clock.minutes)||!Number.isFinite(data.clock.day)))throw new Error('Save contains an invalid world clock');
 if(data.terrain&&(!Number.isFinite(data.terrain.width)||!Number.isFinite(data.terrain.height)||!Array.isArray(data.terrain.cells)))throw new Error('Save contains an invalid terrain map');
 return data;
}
function migrate(input){
 const data=JSON.parse(JSON.stringify(input||{}));let version=Number(data.schemaVersion)||0;
 if(version>VERSION)throw new Error('Save was created by a newer box-world engine');
 if(version===0){data.schemaVersion=1;version=1;}
 data.entities=Array.isArray(data.entities)?data.entities:[];
 data.residents=Array.isArray(data.residents)?data.residents:[];
 data.facilities=Array.isArray(data.facilities)?data.facilities:[];
 data.clock=data.clock&&typeof data.clock==='object'?data.clock:{minutes:480,day:1};
 if(!Number.isFinite(data.clock.minutes))data.clock.minutes=480;
 if(!Number.isFinite(data.clock.day))data.clock.day=1;
 data.cellSize=Number.isFinite(data.cellSize)&&data.cellSize>0?data.cellSize:20;
 data.width=Number.isFinite(data.width)&&data.width>0?data.width:800;
 data.height=Number.isFinite(data.height)&&data.height>0?data.height:1400;
 data.id=typeof data.id==='string'&&data.id?data.id:'ganisasu-town';
 data.terrain=data.terrain||null;
 return validate(data);
}
function create(storage){
 const target=storage||(()=>{try{return window.localStorage;}catch(e){return null;}})();
 function save(snapshot){
  if(!target)throw new Error('Storage is unavailable');
  const payload={...snapshot,schemaVersion:VERSION,savedAt:Date.now()};validate(payload);
  const serialized=JSON.stringify(payload);target.setItem(KEY,serialized);
  return {key:KEY,bytes:serialized.length,savedAt:payload.savedAt};
 }
 function load(){
  if(!target)return null;const raw=target.getItem(KEY);if(!raw)return null;
  try{return migrate(JSON.parse(raw));}catch(error){return {error:error.message,corrupt:true};}
 }
 return {key:KEY,version:VERSION,save,load,clear(){target?.removeItem(KEY);}};
}
window.GANISASU_BOX_SAVE={VERSION,KEY,create,migrate,validate};
})();