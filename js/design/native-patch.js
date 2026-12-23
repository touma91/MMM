/* Shared native landscape draft schema, expressed in actual game world coordinates.
 * Draft edits never contain characters, player saves, buildings or unlock rules. */
(function(global){
'use strict';
const FORMAT=1, BASE='d2f023ba06aef581326b0e35adc7c5ebd7af32c0';
function empty(){return {format:FORMAT,base:BASE,ops:[]}}
function valid(p,index){if(!p||p.format!==FORMAT||p.base!==BASE||!Array.isArray(p.ops)||p.ops.length>1200)throw Error('Draft format/base mismatch');const objects=new Map(index.entities.map(e=>[e.id,{...e}])),types=new Map(index.types.map(t=>[t.type,t])),ops=[];const bounds=(x,y,w,h)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=18&&y>=18&&x+w<=782&&y+h<=1356;
for(const raw of p.ops){if(!raw||typeof raw!=='object')throw Error('Invalid operation');let op;
 if(raw.op==='paint'){const {col,row,material}=raw;if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||row<0||col>=20||row>=35||![0,1,2,4].includes(material))throw Error('Invalid terrain cell');op={op:'paint',col,row,material};}
 else if(raw.op==='move'){const e=objects.get(raw.id);if(!e?.editable||!bounds(raw.x,raw.y,e.w,e.h))throw Error('Invalid or protected object');e.x=raw.x;e.y=raw.y;op={op:'move',id:raw.id,x:raw.x,y:raw.y};}
 else if(raw.op==='remove'){const e=objects.get(raw.id);if(!e?.editable)throw Error('Invalid or protected object');objects.delete(raw.id);op={op:'remove',id:raw.id};}
 else if(raw.op==='place'){const t=types.get(raw.type);if(!t||typeof raw.id!=='string'||!/^edit_[a-zA-Z0-9_-]{8,48}$/.test(raw.id)||objects.has(raw.id)||!bounds(raw.x,raw.y,t.w,t.h))throw Error('Invalid object placement');objects.set(raw.id,{...t,id:raw.id,editable:true,x:raw.x,y:raw.y});op={op:'place',id:raw.id,type:raw.type,x:raw.x,y:raw.y};}
 else throw Error('Unknown operation');
 ops.push(op);}
return {format:FORMAT,base:BASE,ops};
}
function apply(engine,p,index){const draft=valid(p,index);for(const o of draft.ops){if(o.op==='paint')engine.terrain.set(o.col,o.row,o.material);else if(o.op==='move'){if(!engine.editor.move(o.id,o.x,o.y))throw Error('Move rejected: '+o.id)}else if(o.op==='remove'){if(!engine.editor.remove(o.id))throw Error('Remove rejected: '+o.id)}else {const placement={id:o.id,x:o.x,y:o.y};const t=index.types.find(q=>q.type===o.type);if(/tree|Cherry/i.test(o.type)){placement.collider={type:'circle',x:o.x+t.w*.5,y:o.y+t.h*.88,r:Math.max(9,Math.round(t.w*.12))};}engine.createObject(o.type,placement);}}return draft;}
global.GANISASU_NATIVE_PATCH={FORMAT,BASE,empty,valid,apply};
})(typeof window!=='undefined'?window:globalThis);
