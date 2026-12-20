/* GANISASU BOX WORLD — entity registry and spatial lookup */
(()=>{
'use strict';
function create(world){
 const buckets=new Map(),bucketSize=160;
 function keysFor(entity){
  const x=Number(entity.x)||0,y=Number(entity.y)||0,w=Math.max(1,Number(entity.w)||1),h=Math.max(1,Number(entity.h)||1),keys=[];
  const x0=Math.floor(x/bucketSize),x1=Math.floor((x+w)/bucketSize),y0=Math.floor(y/bucketSize),y1=Math.floor((y+h)/bucketSize);
  for(let by=y0;by<=y1;by++)for(let bx=x0;bx<=x1;bx++)keys.push(by+':'+bx);return keys;
 }
 function add(entity){if(world.state.entities.has(String(entity?.id)))throw new Error('Duplicate entity id: '+entity.id);const stored=world.addEntity(entity);for(const key of keysFor(stored)){if(!buckets.has(key))buckets.set(key,new Set());buckets.get(key).add(stored.id);}return stored;}
 function remove(id){const entity=world.state.entities.get(String(id));if(!entity)return false;for(const key of keysFor(entity)){const set=buckets.get(key);set?.delete(entity.id);if(set&&!set.size)buckets.delete(key);}return world.removeEntity(id);}
 function update(id,patch){const entity=world.state.entities.get(String(id));if(!entity)return null;for(const key of keysFor(entity)){const set=buckets.get(key);set?.delete(entity.id);if(set&&!set.size)buckets.delete(key);}const updated=world.updateEntity(id,patch);for(const key of keysFor(updated)){if(!buckets.has(key))buckets.set(key,new Set());buckets.get(key).add(updated.id);}return updated;}
 function rebuild(){buckets.clear();for(const entity of world.state.entities.values())for(const key of keysFor(entity)){if(!buckets.has(key))buckets.set(key,new Set());buckets.get(key).add(entity.id);}}
 function queryRect(rect){
  const found=new Set(),x0=Math.floor(rect.x/bucketSize),x1=Math.floor((rect.x+rect.w)/bucketSize),y0=Math.floor(rect.y/bucketSize),y1=Math.floor((rect.y+rect.h)/bucketSize);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)for(const id of buckets.get(y+':'+x)||[])found.add(id);
  return [...found].map(id=>world.state.entities.get(id)).filter(e=>e&&e.x<=rect.x+rect.w&&e.x+e.w>=rect.x&&e.y<=rect.y+rect.h&&e.y+e.h>=rect.y);
 }
 rebuild();
 return {add,remove,update,rebuild,queryRect,all:()=>[...world.state.entities.values()],size:()=>world.state.entities.size};
}
window.GANISASU_BOX_ENTITY_STORE={create};
})();