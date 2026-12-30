/* GANISASU BOX WORLD — runtime world editing API */
(()=>{
'use strict';
function create(options={}){
 const {world,terrain,entityStore,collision}=options;
 function paintCell(x,y,terrainId){return terrain.set(Math.floor(x/terrain.tileSize),Math.floor(y/terrain.tileSize),terrainId);}
 function paintRect(x,y,w,h,terrainId){return terrain.fillRect(Math.floor(x/terrain.tileSize),Math.floor(y/terrain.tileSize),Math.ceil(w/terrain.tileSize),Math.ceil(h/terrain.tileSize),terrainId);}
 function place(entity){
  if(!entity||typeof entity.id!=='string'||!entity.id.trim())throw new TypeError('Placed entity requires an id');
  if(world.entities.has(String(entity.id)))throw new Error('Entity id already exists: '+entity.id);
  if(![entity.x,entity.y,entity.w,entity.h].every(Number.isFinite)||entity.w<=0||entity.h<=0)throw new TypeError('Placed entity requires finite positive bounds');
  if(entity.x<0||entity.y<0||entity.x+entity.w>world.width||entity.y+entity.h>world.height)throw new RangeError('Entity is outside world bounds');
  const stored=entityStore.add({...entity,layer:entity.layer||'object-back'});
  if(stored.collider)collision.add(stored.collider);
  return stored;
 }
 function move(id,x,y){
  const entity=world.entities.get(String(id));if(!entity)return null;
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x+entity.w>world.width||y+entity.h>world.height)return false;
  const dx=x-entity.x,dy=y-entity.y,collider=entity.collider?collision.translate(entity.collider,dx,dy):null;
  if(entity.collider)collision.remove(entity.collider);
  const patch={x,y};
  if(Number.isFinite(entity.depth))patch.depth=entity.depth+dy;
  if(Number.isFinite(entity.groundY))patch.groundY=entity.groundY+dy;
  if(entity.renderParts?.length)patch.renderParts=entity.renderParts.map(part=>({...part,depth:Number.isFinite(part.depth)?part.depth+dy:part.depth}));
  if(entity.hit?.type)patch.hit=collision.translate(entity.hit,dx,dy);
  else if(entity.hit&&[entity.hit.x,entity.hit.y,entity.hit.w,entity.hit.h].every(Number.isFinite))patch.hit={...entity.hit,x:entity.hit.x+dx,y:entity.hit.y+dy};
  if(entity.lot?.rect)patch.lot={...entity.lot,rect:{...entity.lot.rect,x:entity.lot.rect.x+dx,y:entity.lot.rect.y+dy}};
  if(collider)patch.collider=collider;
  const updated=entityStore.update(id,patch);
  if(updated?.collider)collision.add(updated.collider);
  return updated;
 }
 function replace(id,patch){
  const entity=world.entities.get(String(id));if(!entity)return null;
  const next={...entity,...patch,id:String(id)};
  if(![next.x,next.y,next.w,next.h].every(Number.isFinite)||next.w<=0||next.h<=0)return false;
  if(next.x<0||next.y<0||next.x+next.w>world.width||next.y+next.h>world.height)return false;
  if(entity.collider)collision.remove(entity.collider);
  const updated=entityStore.update(id,next);
  if(updated?.collider)collision.add(updated.collider);
  return updated;
 }
 function remove(id){
  const entity=world.entities.get(String(id));if(!entity)return false;
  if(entity.collider)collision.remove(entity.collider);
  return entityStore.remove(id);
 }
 function inspect(x,y,radius=24){
  const rect={x:x-radius,y:y-radius,w:radius*2,h:radius*2};
  return entityStore.queryRect(rect).filter(e=>x>=e.x-radius&&x<=e.x+e.w+radius&&y>=e.y-radius&&y<=e.y+e.h+radius);
 }
 function validatePlacement(entity){
  const anchorX=entity.x+(entity.anchor?.x??entity.w/2),anchorY=entity.y+(entity.anchor?.y??entity.h);
  return {inside:entity.x>=0&&entity.y>=0&&entity.x+entity.w<=world.width&&entity.y+entity.h<=world.height,blocked:collision.isBlocked(anchorX,anchorY,2)};
 }
 return {paintCell,paintRect,place,move,replace,remove,inspect,validatePlacement};
}
window.GANISASU_BOX_EDITOR={create};
})();