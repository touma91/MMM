/* GANISASU BOX WORLD — versioned save adapter (separate key; never overwrites V10 saves) */
(()=>{
'use strict';
const VERSION=1,KEY='ganisasu_box_world_v1';
function validate(data){
 if(!data||typeof data!=='object'||!Number.isFinite(data.width)||!Number.isFinite(data.height)||!Array.isArray(data.entities)||!Array.isArray(data.residents))throw new Error('Invalid box-world save payload');
 if(data.entities.some(x=>!x||!x.id)||data.residents.some(x=>!x||!x.id))throw new Error('Save contains an entity without an id');
 return data;
}
function migrate(input){
 const data=JSON.parse(JSON.stringify(input||{}));let v=Number(data.schemaVersion)||0;
 if(v>VERSION)throw new Error('Save was created by a newer box-world engine');
 if(v===0){data.schemaVersion=1;data.entities=Array.isArray(data.entities)?data.entities:[];data.residents=Array.isArray(data.residents)?data.residents:[];data.facilities=Array.isArray(data.facilities)?data.facilities:[];data.clock=data.clock||{minutes:480,day:1};v=1;}
 return validate(data);
}
function create(storage){
 const target=storage||(()=>{try{return window.localStorage;}catch(e){return null;}})();
 function save(snapshot){
  if(!target)throw new Error('Storage is unavailable');
  const payload={...snapshot,schemaVersion:VERSION,savedAt:Date.now()};validate(payload);
  target.setItem(KEY,JSON.stringify(payload));return {key:KEY,bytes:JSON.stringify(payload).length,savedAt:payload.savedAt};
 }
 function load(){
  if(!target)return null;const raw=target.getItem(KEY);if(!raw)return null;
  try{return migrate(JSON.parse(raw));}catch(error){return {error:error.message,corrupt:true};}
 }
 return {key:KEY,version:VERSION,save,load,clear(){target?.removeItem(KEY);}};
}
window.GANISASU_BOX_SAVE={VERSION,KEY,create,migrate,validate};
})();