/* Two general-purpose venues, legacy v53 four-space saves and tile ownership. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),w={};
const cx=vm.createContext({window:w,Math,Date,console});
for(const file of ['world-model','tile-map','object-catalog','group-events','group-district'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+file+'.js','utf8'),cx);
const G=w.GANISASU_GROUP_EVENTS,D=w.GANISASU_GROUP_DISTRICT,T=w.GANISASU_BOX_TILE_MAP;
const spaces=D.DEFS.map(d=>D.venue(d));const shared=spaces.find(s=>s.facility.spaceType==='hall').facility,outdoor=spaces.find(s=>s.facility.spaceType==='garden').facility;
assert.equal(spaces.length,2);
for(const id of ['benchpress','sushi','stream'])assert(G.venueMatches(shared,id),'same space, '+id);
assert(!G.venueMatches(shared,'golf'));assert(G.venueMatches(outdoor,'golf'));assert(G.venueMatches(outdoor,'stream'));
assert(spaces.every(({facility:f,entity:e})=>!('groupVenueRule'in f)&&!('groupRuleId'in e)&&e.placement.tileW===8&&e.placement.tileH===6&&f.capacity===4));
let time=10;
const names=[...new Set(G.RULES.slice(0,4).flatMap(r=>r.names))],residents=names.map((name,i)=>({id:'r'+i,name,wx:100+i*20,wy:200,ai:{mode:'idle'},relationships:{}}));
const state={residents:new Map(residents.map(r=>[r.id,r])),facilities:new Map([[shared.id,shared]]),metadata:{},events:[],clock:{day:1,minutes:500}};
const g=G.create({world:state,collision:{isBlocked:()=>false},physical:true,now:()=>time,interval:1,grace:0,duration:10,betweenEvents:1,cooldown:500});
g.bindRouting(()=>[]);
let used=new Map();for(time=10;time<160;time++){const e=g.update(time);if(e)used.set(e.ruleId,e.venueId)}
for(const id of ['benchpress','sushi','stream'])assert.equal(used.get(id),shared.id);assert(!used.has('golf'));
assert.equal(g.getState().history.length,3);
// Streaming matches either space; an unreachable closest hall falls back to lawn.
const pair=G.byId('stream').names.map(n=>residents.find(r=>r.name===n));
for(const r of pair)Object.assign(r.ai,{mode:'idle',groupToken:null,inside:false,reserved:false});
const backup={...state,residents:new Map(pair.map(r=>[r.id,r])),facilities:new Map([[shared.id,shared],[outdoor.id,outdoor]]),metadata:{},events:[]};
const alt=G.create({world:backup,collision:{isBlocked:()=>false},physical:true,now:()=>time,interval:1,grace:0,duration:10});
alt.bindRouting((r,pt)=>shared.slots.some(p=>p.x===pt.x&&p.y===pt.y)?null:[]);
const e=alt.update(time);assert(e);assert.equal(e.venueId,outdoor.id);
// Recreate the exact v53 four-space coordinates, authored terrain and slots.
const oldDefs=[
 {id:'benchpress',tileX:1,tileY:36,previousPeople:3,pad:'stone',spaceType:'shelter',capabilities:['flat','table','gather']},
 {id:'golf',tileX:11,tileY:36,previousPeople:2,pad:'grass',spaceType:'garden',capabilities:['grass','gather']},
 {id:'sushi',tileX:1,tileY:44,previousPeople:3,pad:'stone',spaceType:'terrace',capabilities:['flat','table','gather']},
 {id:'stream',tileX:11,tileY:44,previousPeople:2,pad:'stone',spaceType:'hall',capabilities:['flat','table','gather']}
].map(d=>({...d,title:d.id,short:d.id,tileW:8,tileH:6,people:4}));
const legacy=oldDefs.map(d=>D.venue(d));
const terrain=T.create({width:800,height:2120,tileSize:40});terrain.fillRect(9,35,2,17,2);terrain.fillRect(1,42,18,1,2);terrain.fillRect(1,50,18,1,2);
for(const d of oldDefs)if(d.pad==='stone')terrain.fillRect(d.tileX,d.tileY+2,8,4,2);
terrain.set(1,1,1);terrain.set(2,39,1);terrain.set(3,40,0);const before=terrain.serialize();
const active={id:'old-bench-event',ruleId:'benchpress',venueId:'venue_benchpress',residents:G.byId('benchpress').names.map(n=>residents.find(r=>r.name===n).id),at:100,duration:10000,until:10100};
for(const r of residents){r.ai={mode:active.residents.includes(r.id)?'group-event':'idle',groupToken:active.residents.includes(r.id)?active.id:null};r.relationships={keep:7};}
const history=[{id:'previous-stream',ruleId:'stream',venueId:'venue_stream',done:true}],events=[{ruleId:'stream'}];
const old={width:800,height:2120,terrain:before,entities:legacy.map(q=>q.entity),facilities:legacy.map(q=>q.facility),residents,events,metadata:{groupDistrictVersion:2,groupOutings:{version:1,sequence:2,nextAt:0,pending:null,active,last:{},tried:{},history}}};
const up=D.upgrade(old);assert.equal(up.metadata.groupDistrictVersion,D.VERSION);assert.equal(up.residents,old.residents);assert.equal(up.events,old.events);assert.equal(up.metadata.groupOutings,old.metadata.groupOutings);
assert.equal(up.facilities.filter(f=>f.eventOnly).length,2);assert(up.facilities.some(f=>f.id===D.restBench().facility.id));assert.equal(up.entities.filter(e=>e.kind==='group-venue').length,2);assert.equal(up.metadata.legacyDistrictVenues.facilities.length,4);
const north=700;for(const k of ['cells','coverage','variation','maskBits','materialBits'])assert.deepEqual(up.terrain[k].slice(0,k.endsWith('Bits')?north*100:north),before[k].slice(0,k.endsWith('Bits')?north*100:north),k);
for(const i of [39*20+2,40*20+3]){for(const k of ['cells','variation','coverage'])assert.equal(up.terrain[k][i],before[k][i]);for(const k of ['maskBits','materialBits'])assert.deepEqual(up.terrain[k].slice(i*100,i*100+100),before[k].slice(i*100,i*100+100));}
assert.equal(up.terrain.cells[39*20+1],0,'retired NW hard paving becomes lawn');assert(up.terrain.coverage.slice(north).some(x=>x>0&&x<1),'sub-tile rounded paths');
for(const f of up.facilities.filter(f=>f.eventOnly))assert.deepEqual(f.slots,legacy.find(q=>q.facility.id===f.id).facility.slots);
assert.equal(D.venueAlias('venue_benchpress'),'venue_sushi');assert.equal(D.venueAlias('venue_stream'),'venue_sushi');assert.equal(D.upgrade(up),up);
const resumed={residents:new Map(up.residents.map(r=>[r.id,r])),facilities:new Map(up.facilities.map(f=>[f.id,f])),metadata:up.metadata,events:up.events,clock:{day:1,minutes:500}};
const scheduler=G.create({world:resumed,collision:{isBlocked:()=>false},physical:true,now:()=>time,interval:1});scheduler.update(time);
assert.equal(resumed.metadata.groupOutings.active,null,'retired event released on next scheduler tick');
assert(active.residents.every(id=>resumed.residents.get(id).ai.mode==='idle'));assert.equal(resumed.metadata.groupOutings.history,history);assert.equal(resumed.events,events);
// An unambiguous custom move of a retired indoor venue becomes the new hall,
// while saved moves/collision/slots of others and archival recovery remain.
const moved={...old,entities:legacy.map(q=>({...q.entity})),facilities:legacy.map(q=>({...q.facility})),metadata:{groupDistrictVersion:2}};
const me=moved.entities.find(q=>q.id==='district_stream'),mf=moved.facilities.find(q=>q.id==='venue_stream');
me.x+=40;me.collider={...me.collider,x:me.collider.x+40};mf.entrance={...mf.entrance,x:mf.entrance.x+40};mf.slots=mf.slots.map(s=>({...s,x:s.x+40}));
const migrated=D.upgrade(moved),hall=migrated.entities.find(q=>q.id==='district_sushi');assert.equal(hall.x,me.x);assert.equal(hall.y,me.y);assert.deepEqual(migrated.facilities.find(f=>f.id==='venue_sushi').slots,mf.slots);
assert(migrated.metadata.legacyDistrictVenues.entities.some(q=>q.id==='district_stream'&&q.x===me.x));
console.log('PASS two general-purpose venues, event capability routing, old 4-space save migration, whole edited panels and north preserved, moved legacy slot geometry, retired active event recovery, history retained');
