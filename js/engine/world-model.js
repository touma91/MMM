/* GANISASU BOX WORLD — normalized world model
 * Runtime data is owned by this engine. Legacy data is imported through legacy-adapter.js.
 */
(()=>{
'use strict';
const VERSION=1;
const LAYERS=Object.freeze(['terrain','ground-detail','object-back','resident','object-front','overlay']);
function cloneValue(value){
 if(value===null||typeof value!=='object')return value;
 if(Array.isArray(value))return value.map(cloneValue);
 const out={};for(const key of Object.keys(value))out[key]=cloneValue(value[key]);return out;
}
function createWorld(options={}){
 const width=Number(options.width)||800,height=Number(options.height)||1400,cellSize=Number(options.cellSize)||20;
 if(width<=0||height<=0||cellSize<=0)throw new RangeError('World dimensions must be positive');
 const world={
  schemaVersion:VERSION,id:options.id||'ganisasu-town',width,height,cellSize,
  terrain:options.terrain||null,metadata:cloneValue(options.metadata||{}),socialEvents:Number(options.socialEvents)||0,totalVisits:Number(options.totalVisits)||0,events:cloneValue(options.events||[]),
  entities:new Map(),residents:new Map(),facilities:new Map(),
  clock:{minutes:Number.isFinite(Number(options.clock?.minutes))?Number(options.clock.minutes):480,day:Number.isFinite(Number(options.clock?.day))?Number(options.clock.day):1},
  revision:0
 };
 function addEntity(entity){
  if(!entity||typeof entity.id!=='string'||!entity.id.trim())throw new TypeError('Entity requires a stable id');
  if(world.entities.has(entity.id))throw new Error('Duplicate entity id: '+entity.id);
  const copy=cloneValue(entity);
  if(!LAYERS.includes(copy.layer))copy.layer=copy.kind==='resident'?'resident':'object-back';
  world.entities.set(String(copy.id),copy);world.revision++;return copy;
 }
 function updateEntity(id,patch){const entity=world.entities.get(String(id));if(!entity)return null;const changes=cloneValue(patch||{});if(changes.id&&String(changes.id)!==String(id))throw new Error('Entity IDs are immutable');delete changes.id;Object.assign(entity,changes);world.revision++;return entity;}
 function removeEntity(id){const removed=world.entities.delete(String(id));if(removed)world.revision++;return removed;}
 function addResident(resident){
  if(!resident||!resident.id)throw new TypeError('Resident requires a stable id');
  if(world.residents.has(String(resident.id)))throw new Error('Duplicate resident id: '+resident.id);
  const copy=cloneValue(resident);world.residents.set(String(copy.id),copy);world.revision++;return copy;
 }
 function addFacility(facility){
  if(!facility||!facility.id)throw new TypeError('Facility requires a stable id');
  if(world.facilities.has(String(facility.id)))throw new Error('Duplicate facility id: '+facility.id);
  const copy=cloneValue(facility);world.facilities.set(String(copy.id),copy);world.revision++;return copy;
 }
 function entitiesInLayer(layer){return [...world.entities.values()].filter(e=>e.layer===layer);}
 function snapshot(){
  return {schemaVersion:VERSION,id:world.id,width,height,cellSize,terrain:world.terrain?.serialize?.()||null,
   entities:[...world.entities.values()].map(cloneValue),residents:[...world.residents.values()].map(cloneValue),
   facilities:[...world.facilities.values()].map(cloneValue),clock:cloneValue(world.clock),metadata:cloneValue(world.metadata),socialEvents:world.socialEvents||0,totalVisits:world.totalVisits||0,events:cloneValue(world.events||[])};
 }
 for(const entity of options.entities||[])addEntity(entity);
 for(const resident of options.residents||[])addResident(resident);
 for(const facility of options.facilities||[])addFacility(facility);
 return {state:world,addEntity,updateEntity,removeEntity,addResident,addFacility,entitiesInLayer,snapshot};
}
window.GANISASU_BOX_WORLD_MODEL={VERSION,LAYERS,create:createWorld,cloneValue};
})();