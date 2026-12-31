/* Group outing scheduling and persistence regression. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),w={};
const cx=vm.createContext({window:w,Math,Date,console});
for(const file of ['world-model','group-events'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+file+'.js','utf8'),cx);
const G=w.GANISASU_GROUP_EVENTS,all=[...new Set(G.RULES.flatMap(r=>r.names))];
const actor=(name,i,mode='idle')=>({id:'R'+i,name,wx:100+i*40,wy:200,ai:{mode,needs:{energy:80,joy:80,satiety:80},reserved:mode==='visit'},relationships:{}});
function setup(names=all,selected=null){const residents=names.map((n,i)=>actor(n,i));const state={residents:new Map(residents.map(r=>[r.id,r])),metadata:selected?{groupOutings:{version:1,sequence:0,nextAt:10,pending:null,active:null,last:Object.fromEntries(G.RULES.filter(q=>q.id!==selected).map(q=>[q.id,0])),tried:{},history:[]}}:{},facilities:new Map([['pizza',{id:'pizza',workplace:true,built:{operational:true},owner:'だいっち',interior:'game'}]]),events:[],clock:{day:1,minutes:600},socialEvents:0};
 let time=0;const collision={isBlocked:()=>false};let scheduler=G.create({world:state,collision,now:()=>time,interval:1,grace:10,waitLimit:50,duration:24,cooldown:240,betweenEvents:5,retryDelay:10});
 return {state,residents,run(stamp){time=stamp;return scheduler.update(time)},meta:()=>scheduler.getState()};
}
for(const rule of G.RULES){
 const partial=setup(rule.names.slice(0,-1),rule.id);partial.run(0);partial.run(11);assert.equal(partial.meta().active,null,rule.id+' partial');assert.equal(partial.meta().pending,null);
 const f=setup(rule.names,rule.id);f.run(0);const event=f.run(11);assert(event);assert.equal(event.ruleId,rule.id);assert.deepEqual([...event.names],[...rule.names]);assert.equal(event.residents.length,rule.names.length);
 assert(f.residents.every(r=>r.ai.mode==='group-event'));f.run(36);assert(f.residents.every(r=>r.ai.mode==='idle'));assert.equal(f.meta().history.length,1);
 assert.equal(f.state.socialEvents,1);assert.equal(f.state.events[0].type,'group-outing');for(const a of f.residents)for(const b of f.residents)if(a!==b)assert.equal(a.relationships[b.id],1);
 f.run(40);f.run(41);assert.equal(f.meta().active,null);assert.equal(f.state.socialEvents,1);
}
const f=setup(G.RULES[0].names);f.run(0);const busy=f.residents[2];Object.assign(busy.ai,{mode:'visit',facilityId:'cafe',reserved:true,activityUntil:100,path:[{x:300,y:300}]});
f.run(11);assert(f.meta().pending);assert.equal(busy.ai.mode,'visit');assert.equal(busy.ai.facilityId,'cafe');assert(busy.ai.reserved);assert.deepEqual(busy.ai.path,[{x:300,y:300}]);
assert(f.residents.slice(0,2).every(r=>r.ai.mode==='group-wait'));f.run(30);assert.equal(f.meta().active,null);
f.run(62);assert.equal(f.meta().pending,null);assert.equal(busy.ai.mode,'visit');assert(f.residents.slice(0,2).every(r=>r.ai.mode==='idle'));assert.equal(f.meta().history.length,0);
const q=setup(G.RULES[0].names);q.run(0);Object.assign(q.residents[2].ai,{mode:'visit',reserved:true});q.run(11);Object.assign(q.residents[2].ai,{mode:'idle',reserved:false});const ev=q.run(20);assert(ev&&ev.ruleId==='benchpress');
const model=w.GANISASU_BOX_WORLD_MODEL.create({residents:q.residents,metadata:q.state.metadata,events:q.state.events,clock:q.state.clock});const raw=JSON.parse(JSON.stringify(model.snapshot()));const restored=w.GANISASU_BOX_WORLD_MODEL.create(raw).state;
const resume=G.create({world:restored,collision:{isBlocked:()=>false},now:()=>100,interval:1,grace:10,duration:24,cooldown:240,betweenEvents:5});
resume.update(100);assert.equal(resume.getState().history[0].id,ev.id);assert([...restored.residents.values()].every(r=>r.ai.mode==='idle'));assert.equal(restored.socialEvents,1);resume.update(101);assert.equal(restored.socialEvents,1);
const interrupted=setup(G.RULES[2].names);interrupted.run(0);interrupted.run(11);interrupted.state.residents.delete(interrupted.residents[2].id);interrupted.run(12);assert.equal(interrupted.meta().active,null);assert.equal(interrupted.meta().history.length,0);assert.equal(interrupted.state.socialEvents,0);assert.equal(interrupted.residents[0].ai.mode,'idle');
const complete=setup();complete.run(0);let got=[];for(let t=11;t<200;t++){const e=complete.run(t);if(e)got.push(e.ruleId);}assert.equal(new Set(got.slice(0,4)).size,4,got);
console.log('PASS group events exact names/complete groups, busy reservation preserved, wait timeout, save-resume/reward once, missing member cancellation, fair all four outings');
