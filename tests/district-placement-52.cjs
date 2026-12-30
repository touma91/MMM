/* Whole-tile facility draft and unchanged original editor contract. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const w={},cx=vm.createContext({window:w,console,Math,Date});
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine','design/native-patch'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8'),cx,{filename:f+'.js'});
const original=JSON.parse(fs.readFileSync(__dirname+'/../js/design/base-index.json')),D=w.GANISASU_GROUP_DISTRICT,A=w.GANISASU_NATIVE_PATCH;
const index=D.extendIndex(original);assert.equal(original.height,1400);assert.equal(index.height,2120);assert.equal(index.facilityCount,original.facilityCount+3);
const bundle=D.augment(w.GANISASU_BOX_PARK_LAYOUT.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents:[],world:{}}),w.GANISASU_BOX_CATALOG));
const e=w.GANISASU_BOX_ENGINE.create({world:bundle,boundaries:D.boundaries()});D.paintTerrain(e.terrain);
assert.equal(e.state.entities.size,index.entities.length);
for(const d of D.DEFS){
 const spec=index.entities.find(q=>q.id==='district_'+d.id);assert(spec.movable&&!spec.editable);
 const footprint=A.placementAt(spec,index);assert.equal(footprint.occupied.length,48);assert(footprint.occupied.every(p=>p.row>=35&&p.row<53));
 assert.throws(()=>A.valid({...A.empty(index),ops:[{op:'remove',id:spec.id}]},index));
 assert.throws(()=>A.valid({...A.empty(index),ops:[{op:'move',id:spec.id,x:spec.x+1,y:spec.y}]},index));
}
const spec=index.entities.find(q=>q.id==='district_sushi'),before=JSON.parse(JSON.stringify(e.state.facilities.get(spec.facilityId)));
const p=A.empty(index);p.ops.push({op:'move',id:spec.id,col:2,row:44});
A.apply(e,p,index);const after=e.state.facilities.get(spec.facilityId),obj=e.state.entities.get(spec.id);
assert.equal(obj.x,spec.x+40);assert.equal(obj.placement.tileX,2);assert.equal(after.entrance.x,before.entrance.x+40);assert.equal(after.entrance.y,before.entrance.y);assert(after.slots.every((pt,i)=>pt.x===before.slots[i].x+40&&pt.y===before.slots[i].y));assert(e.collision.isBlocked(obj.x+obj.w/2,obj.y+obj.h/2,7));
assert.throws(()=>A.valid({...A.empty(original),ops:[{op:'paint',col:1,row:36,material:2}]},original));assert.equal(A.empty(original).base,A.BASE);
console.log('PASS original 20x35 draft remains valid; event district 20x53, two shared 8x6 footprints, grid snapping, protected deletion, translated entry/slots/collision');

// Existing v52/v53 drafts may specify one former indoor location. Normalize
// aliases so an old unambiguous move imports into the two-space layout.
const legacy={...A.empty(index),ops:[{op:'move',id:'district_stream',col:3,row:44}]};assert.equal(A.valid(legacy,index).ops[0].id,'district_sushi');
assert.throws(()=>A.valid({...legacy,ops:[...legacy.ops,{op:'move',id:'district_benchpress',col:2,row:36}]},index),/複数/);
