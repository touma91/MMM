/* Physical family trio, atomic reservation, real fixture positions and saved
 * in-progress outing. No actual user data, timed at deterministic stages. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={},context=vm.createContext({window:w,console,Math,Date});
for(const file of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),context,{filename:file+'.js'});
const layout=w.GANISASU_BOX_PARK_LAYOUT,D=w.GANISASU_GROUP_DISTRICT;const family=['まゆっち','だいっち','つむごん'];
let stamp=1000;
function setup(coordinates=[[300,1040],[400,1040],[500,1040]]){
 const residents=family.map((name,i)=>({id:'r'+i,name,wx:coordinates[i][0],wy:coordinates[i][1],traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
 const base=layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents,world:{},now:()=>stamp}),w.GANISASU_BOX_CATALOG);
 const storage={s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v},removeItem(k){delete this.s[k]}};
 const e=w.GANISASU_BOX_ENGINE.create({world:D.augment(base),boundaries:D.boundaries(),storage,now:()=>stamp,random:()=>.52});
 layout.paintTerrain(e.terrain);D.paintTerrain(e.terrain);
 return e;
}
const e=setup();
let first=null,arrived=null,savedTravel=false;
for(let k=0;k<750;k++){
 stamp+=80;e.update(.08);const rs=[...e.state.residents.values()];
 if(!first&&rs.every(r=>r.ai.pairTripId?.startsWith('friend-trio:'))){first=rs[0].ai.pairTripId;assert(rs.every(r=>r.ai.pairTripId===first));assert.equal(new Set(rs.map(r=>r.ai.slotIndex)).size,3);const event=e.state.events.find(v=>v.type==='friend-outing');assert.equal(event.residents.length,3);e.persist();const before=JSON.stringify(e.snapshot().residents);assert(!e.load()?.error);assert.equal(JSON.stringify(e.snapshot().residents),before);savedTravel=true;}
 for(const r of rs)if(!r.ai.inside)assert(!e.collision.isBlocked(r.wx,r.wy,7),'companion blocked by furniture '+r.name);
 if(first&&rs.every(r=>r.ai.mode==='visit'&&r.ai.pairTripId===first)){
  assert(rs.every(r=>r.ai.facilityId===rs[0].ai.facilityId));assert.equal(new Set(rs.map(r=>r.ai.slotIndex)).size,3);
  assert(rs.every(r=>r.ai.startedAt===rs[0].ai.startedAt&&r.ai.activityUntil===rs[0].ai.activityUntil));
  for(const a of rs)for(const b of rs)if(a!==b)assert(a.relationships[b.id]>=1);
  e.persist();const before=JSON.stringify(e.snapshot().residents);assert(!e.load()?.error);assert.equal(JSON.stringify(e.snapshot().residents),before);arrived=rs[0].ai.facilityId;break;
 }
}
assert(first&&arrived&&savedTravel,'trio must physically rendezvous');
console.log('PASS three real resident routes, three distinct seats, same visit start/end, save in travel and visit, actual plaza venue',arrived);
const q=setup();stamp+=80;q.update(.08);const trio=[...q.state.residents.values()];const trip=trio[0].ai.pairTripId;assert(trip?.startsWith('friend-trio:'));q.state.residents.delete(trio[2].id);
for(let k=0;k<500;k++){stamp+=80;q.update(.08)}
assert([...q.state.residents.values()].every(r=>r.ai.pairTripId!==trip&&r.ai.mode!=='meeting'),'missing third resident cannot leave companions stuck');
console.log('PASS cancelled family outing releases missing-member rendezvous');

const late=setup([[350,1240],[450,1240],[400,1300]]);
for(const id of [...late.state.facilities.keys()])if(id!=='picnic')late.state.facilities.delete(id);
const familyActors=[...late.state.residents.values()];familyActors[2].ai.mode='social';familyActors[2].ai.activityUntil=stamp+1400;
stamp+=80;late.update(.08);
let firstPair=familyActors.slice(0,2).map(r=>({slot:r.ai.slotIndex,trip:r.ai.pairTripId}));
assert(firstPair.every(p=>p.trip?.startsWith('friend-outing:')));
let joined=false;
for(let k=0;k<400;k++){
 stamp+=80;late.update(.08);
 if(!joined&&familyActors.every(r=>r.ai.pairTripId?.startsWith('friend-trio:'))){
  assert.equal(new Set(familyActors.map(r=>r.ai.slotIndex)).size,3);
  familyActors.slice(0,2).forEach((r,i)=>assert.equal(r.ai.slotIndex,firstPair[i].slot));
  assert.equal(late.state.events.filter(e=>e.type==='friend-outing').length,1);assert.equal(late.state.events.find(e=>e.type==='friend-outing').residents.length,3);
  joined=true;
 }
 if(joined&&familyActors.every(r=>r.ai.mode==='visit'))break;
}
assert(joined&&familyActors.every(r=>r.ai.mode==='visit'),'third companion must join a previously traveling pair');
console.log('PASS later third member joins an existing family invitation on foot, retains first two reservations, all arrive together');
