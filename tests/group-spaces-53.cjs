/* Shared spaces are capability-based, with stable old save/editor geometry. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),w={};
const cx=vm.createContext({window:w,Math,Date,console});
for(const file of ['world-model','group-events','group-district'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+file+'.js','utf8'),cx);
const G=w.GANISASU_GROUP_EVENTS,D=w.GANISASU_GROUP_DISTRICT;
const spaces=D.DEFS.map(d=>D.venue(d));const shared=spaces[0].facility;
for(const id of ['benchpress','sushi','stream'])assert(G.venueMatches(shared,id),'same space, '+id);
assert(!G.venueMatches(shared,'golf'));assert(G.venueMatches(spaces[1].facility,'golf'));
assert(spaces.every(({facility:f,entity:e})=>!('groupVenueRule'in f)&&!('groupRuleId'in e)&&e.placement.tileW===8&&e.placement.tileH===6&&f.capacity===4));
let time=10;
const names=[...new Set(G.RULES.flatMap(r=>r.names))],residents=names.map((name,i)=>({id:'r'+i,name,wx:100+i*20,wy:200,ai:{mode:'idle'},relationships:{}}));
const state={residents:new Map(residents.map(r=>[r.id,r])),facilities:new Map([[shared.id,shared]]),metadata:{},events:[],clock:{day:1,minutes:500}};
const g=G.create({world:state,collision:{isBlocked:()=>false},physical:true,now:()=>time,interval:1,grace:0,duration:10,betweenEvents:1,cooldown:500});
g.bindRouting(()=>[]);
let used=new Map();for(time=10;time<160;time++){const e=g.update(time);if(e)used.set(e.ruleId,e.venueId)}
for(const id of ['benchpress','sushi','stream'])assert.equal(used.get(id),shared.id);assert(!used.has('golf'));
assert.equal(g.getState().history.length,3);
// When a suitable venue has a failed path, try another one atomically.
const second=spaces[2].facility;
for(const r of residents)Object.assign(r.ai,{mode:'idle',groupToken:null,inside:false,reserved:false});
const backup={...state,facilities:new Map([[shared.id,shared],[second.id,second]]),metadata:{},events:[]};
const alt=G.create({world:backup,collision:{isBlocked:()=>false},physical:true,now:()=>time,interval:1,grace:0,duration:10});
alt.bindRouting((r,pt)=>shared.slots.some(p=>p.x===pt.x&&p.y===pt.y)?null:[]);
const e=alt.update(time);assert(e);assert.equal(e.venueId,second.id);
const old={width:800,height:2120,terrain:{keep:[1,2]},entities:spaces.map(({entity:e},i)=>{const {spaceKey,spaceType,...rest}=e;return {...rest,x:rest.x+40,groupRuleId:D.DEFS[i].id}}),facilities:spaces.map(({facility:f},i)=>{const {capabilities,spaceType,...rest}=f;return {...rest,groupVenueRule:D.DEFS[i].id,entrance:{x:f.entrance.x+40,y:f.entrance.y},slots:f.slots.slice(0,D.DEFS[i].previousPeople).map(p=>({...p,x:p.x+40})),capacity:D.DEFS[i].previousPeople}}),residents,events:[{ruleId:'stream'}],metadata:{groupDistrictVersion:1,groupOutings:{active:{ruleId:'stream',venueId:'venue_stream'}}}};
const up=D.upgrade(old);assert.equal(up.metadata.groupDistrictVersion,2);assert.equal(up.terrain,old.terrain);assert.equal(up.residents,old.residents);assert.equal(up.events,old.events);assert.equal(up.metadata.groupOutings,old.metadata.groupOutings);assert.deepEqual(up.entities.map(e=>e.x),old.entities.map(e=>e.x));for(let i=0;i<up.facilities.length;i++){assert.deepEqual(up.facilities[i].slots.slice(0,old.facilities[i].slots.length),old.facilities[i].slots);assert.equal(up.facilities[i].slots.length,4);}assert(G.venueMatches(up.facilities[3],'stream'));assert.equal(D.upgrade(up),up);
console.log('PASS same physical space supports three events, inaccessible venue fallback, v52 layout/slots/terrain/residents/active event retained; capability and capacity matching');
