/* The tiny resident follows the guardian with physical paths and real seats,
 * not an autonomous visit, teleport, or over-capacity reservation. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const w={},cx=vm.createContext({window:w,Math,Date,console});
for(const f of ['collision','pathfinder','character-motion','roster-catalog','resident-interactions','simulation'])vm.runInContext(fs.readFileSync('js/engine/'+f+'.js','utf8'),cx);
let stamp=1000;
const r=(name,id,x,y)=>({name,id,wx:x,wy:y,traits:{},relationships:{},ai:{mode:'idle',nextThinkAt:stamp,needs:{energy:70,joy:70,satiety:70}}});
const m=r('まゆっち','m',150,60),u=r('ういっち','u',30,60),other=r('ぶっち','b',230,150);
m.ai.nextThinkAt=1e9;other.ai.nextThinkAt=1e9;
const a={id:'picnic',entrance:{x:160,y:180},slots:[{x:155,y:180},{x:185,y:180}],capacity:2,duration:25000};
const b={id:'benchEast',entrance:{x:220,y:50},slots:[{x:220,y:50}],capacity:1,duration:25000};
const world={residents:new Map([['m',m],['u',u],['b',other]]),facilities:new Map([[a.id,a],[b.id,b]]),clock:{minutes:480,day:1},events:[]};
const collision=w.GANISASU_BOX_COLLISION.create({width:280,height:240,colliders:[{type:'rect',x:70,y:24,w:38,h:94}]}),grid=collision.buildGrid(20),pathfinder=w.GANISASU_BOX_PATHFINDER.create({cellSize:20});
const sim=w.GANISASU_BOX_SIMULATION.create({world,collision,grid,pathfinder,now:()=>stamp,random:()=>.95});
let maxStep=0,minClear=Infinity;
function step(n=1){for(let i=0;i<n;i++){const x=u.wx,y=u.wy;stamp+=80;sim.update(.08);maxStep=Math.max(maxStep,Math.hypot(x-u.wx,y-u.wy));minClear=Math.min(minClear,Math.hypot(u.wx-m.wx,u.wy-m.wy));assert(!collision.isBlocked(u.wx,u.wy,7));}}
step(250);assert.equal(u.ai.mode,'follow');assert(Math.hypot(u.wx-m.wx,u.wy-m.wy)<=30,'reunited around the obstacle');
assert(sim.assignRoute(m,a));for(let i=0;i<350&&!(u.ai.mode==='visit'&&u.ai.facilityId===a.id);i++)step();
assert.equal(u.ai.mode,'visit');assert.equal(u.ai.facilityId,a.id);assert.notEqual(u.ai.slotIndex,m.ai.slotIndex,'actual free slot');
sim.resetToIdle(m,1e9);assert(sim.assignRoute(m,b));for(let i=0;i<350;i++)step();
assert.equal(m.ai.facilityId,b.id);assert.equal(u.ai.mode,'follow');assert(Math.hypot(u.wx-m.wx,u.wy-m.wy)<55,'wait beside full bench');
assert(u.ai.reserved!==true);assert(maxStep<=4.65,'no teleport '+maxStep);assert(minClear>=12.8,'no overlap '+minClear);
// With no guardian (old/disposable save), the child can use the normal
// simulation instead of referencing an absent resident.
world.residents.delete('m');step();assert.notEqual(u.ai.mode,'follow');
console.log('PASS guardian follower, detour, real shared visit, full-slot waiting, absent guardian fallback; max step',maxStep.toFixed(3));
