/* Shared native landscape draft schema, expressed in actual game world coordinates.
 * Draft edits never contain characters, player saves or unlock rules; existing facilities can move but not be deleted. */
(function(global){
'use strict';
const FORMAT=1, BASE='d2f023ba06aef581326b0e35adc7c5ebd7af32c0';
function empty(index){return {format:FORMAT,base:index?.base||BASE,ops:[]}}
// Tile addresses refer to the centre of one 40px ground tile, never the image's corner.
function tilePosition(spec,col,row,index){const cols=Math.floor((index?.width||800)/40),rows=Math.floor((index?.height||1400)/40);if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||col>=cols||row<0||row>=rows||!spec?.placement)throw Error('Invalid ground tile');if(spec.placement.rule==='tile-venue')return {x:col*40,y:row*40};return{x:Math.round(col*40+20-spec.placement.anchorX),y:Math.round(row*40+20-spec.placement.anchorY)}}
function position(raw,spec,index){if(raw.col!==undefined||raw.row!==undefined){if(raw.x!==undefined||raw.y!==undefined)throw Error('Specify tile OR pixel coordinates');return tilePosition(spec,raw.col,raw.row,index)}return{x:raw.x,y:raw.y}}
function placementAt(spec,index){if(!spec.placement)return null;const p=spec.placement,box={x:spec.x+p.contactX,y:spec.y+p.contactY,w:p.contactW,h:p.contactH},anchor={x:spec.x+p.anchorX,y:spec.y+p.anchorY};const occupied=[];for(let row=Math.max(0,Math.floor(box.y/40));row<Math.min(Math.floor((index?.height||1400)/40),Math.ceil((box.y+box.h)/40));row++)for(let col=Math.max(0,Math.floor(box.x/40));col<Math.min(Math.floor((index?.width||800)/40),Math.ceil((box.x+box.w)/40));col++)occupied.push({col,row});return{anchor,box,occupied,depthY:spec.y+p.depthOffset,rule:p.rule}}
function valid(p,index){if(!p||p.format!==FORMAT||p.base!==(index.base||BASE)||!Array.isArray(p.ops)||p.ops.length>1200)throw Error('Draft format/base mismatch');const cols=Math.floor((index.width||800)/40),rows=Math.floor((index.height||1400)/40),district=index.height===2120;const objects=new Map(index.entities.map(e=>[e.id,{...e}])),hallSources=new Set(p.ops.filter(o=>o?.op==='move'&&['district_benchpress','district_stream','district_sushi'].includes(o.id)).map(o=>o.id));if(district&&!objects.has('district_benchpress')&&hallSources.size>1)throw Error('旧広場で複数の屋内施設を移動しています。多目的ホールの位置は1つだけ指定してください。');const types=new Map(index.types.map(t=>[t.type,t])),ops=[];const bounds=(x,y,w,h,original)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=Math.min(18,original?.movable?original.x:18)&&y>=Math.min(18,original?.movable?original.y:18)&&x+w<=Math.max(782,original?.movable?original.x+original.w:782)&&y+h<=Math.max((index.height||1400)-44,original?.movable?original.y+original.h:1356);
for(const raw of p.ops){if(!raw||typeof raw!=='object')throw Error('Invalid operation');let op;
 if(raw.op==='paint'){const {col,row,material}=raw;if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||row<0||col>=cols||row>=rows||![0,1,2,4].includes(material))throw Error('Invalid terrain cell');op={op:'paint',col,row,material};}
 else if(raw.op==='move'){const id=district&&!objects.has(raw.id)&&['district_benchpress','district_stream'].includes(raw.id)?'district_sushi':raw.id,e=objects.get(id);if(!(e?.editable||e?.movable))throw Error('Invalid or protected object');const {x,y}=position(raw,e,index);if(e.placement?.rule==='tile-venue'&&(!district||x%40||y%40||y<1400||x<40||x+e.w>760||y+e.h>2040))throw Error('Event venue requires free whole tiles in the south district');if(!bounds(x,y,e.w,e.h,index.entities.find(p=>p.id===e.id)))throw Error('Invalid or protected object');e.x=x;e.y=y;op={op:'move',id,x,y};}
 else if(raw.op==='remove'){const e=objects.get(raw.id);if(!e?.editable)throw Error('Invalid or protected object');objects.delete(raw.id);op={op:'remove',id:raw.id};}
 else if(raw.op==='place'){const t=types.get(raw.type);if(!t||typeof raw.id!=='string'||!/^edit_[a-zA-Z0-9_-]{8,48}$/.test(raw.id)||objects.has(raw.id))throw Error('Invalid object placement');const {x,y}=position(raw,t,index);if(!bounds(x,y,t.w,t.h))throw Error('Invalid object placement');objects.set(raw.id,{...t,id:raw.id,editable:true,x,y});op={op:'place',id:raw.id,type:raw.type,x,y};}
 else throw Error('Unknown operation');
 ops.push(op);}
return {format:FORMAT,base:index.base||BASE,ops};
}
function move(engine,o,index){
 const entity=engine.state.entities.get(o.id),spec=index.entities.find(e=>e.id===o.id),f=spec?.facilityId&&engine.state.facilities.get(spec.facilityId);
 if(!entity||spec?.facilityId&&!f)throw Error('Missing object/facility: '+o.id);
 const dx=o.x-entity.x,dy=o.y-entity.y,shift=p=>({...p,x:p.x+dx,y:p.y+dy});
 const activity=global.GANISASU_OUTDOOR_ACTIVITY,door=f&&activity?.doorway(engine.state,f);
 if(!engine.editor.move(o.id,o.x,o.y))throw Error('Move rejected: '+o.id);
 if(entity.placement?.rule==='tile-venue'){entity.placement.tileX=o.x/40;entity.placement.tileY=o.y/40;}
 if(f){
  if(f.entrance)f.entrance=shift(f.entrance);
  if(f.slots)f.slots=f.slots.map(shift);
  if(f.entrySlots)f.entrySlots=f.entrySlots.map(shift);
  if(f.hit)f.hit=f.hit.type?engine.collision.translate(f.hit,dx,dy):shift(f.hit);
  if(door)f.designDoor={...shift(door),approachY:door.approachY+dy,laneY:door.laneY+dy,waiting:door.waiting.map(x=>x+dx)};
 }
}
function facilityPoints(engine,f){
 const activity=global.GANISASU_OUTDOOR_ACTIVITY,door=activity?.doorway(engine.state,f);
 return door?activity.doorwaySlots(door).slice(0,f.capacity):((f.interior&&f.entrySlots?.length?f.entrySlots:f.slots?.length?f.slots:[f.entrance]).filter(Boolean).slice(0,f.capacity));
}
function apply(engine,p,index){const draft=valid(p,index);for(const o of draft.ops){if(o.op==='paint')engine.terrain.set(o.col,o.row,o.material);else if(o.op==='move'){move(engine,o,index)}else if(o.op==='remove'){if(!engine.editor.remove(o.id))throw Error('Remove rejected: '+o.id)}else {const placement={id:o.id,x:o.x,y:o.y};const t=index.types.find(q=>q.type===o.type);if(/tree|Cherry/i.test(o.type)){placement.collider={type:'circle',x:o.x+t.w*.5,y:o.y+t.h*.88,r:Math.max(9,Math.round(t.w*.12))};}engine.createObject(o.type,placement);}}return draft;}
global.GANISASU_NATIVE_PATCH={FORMAT,BASE,empty,valid,apply,facilityPoints,tilePosition,placementAt};
})(typeof window!=='undefined'?window:globalThis);
