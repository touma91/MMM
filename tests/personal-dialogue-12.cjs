/* Exact owner phrases, genuine late route, timed speech and recent conversation. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const w={},cx=vm.createContext({window:w,Math,Date,console});
for(const f of ['world-model','collision','pathfinder','dialogue-catalog','character-motion','resident-interactions','simulation'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),cx,{filename:f});
const D=w.GANISASU_DIALOGUE,S=w.GANISASU_BOX_SIMULATION,C=w.GANISASU_BOX_COLLISION;
const noon=new Date(2026,11,30,17,45).getTime(),world={clock:{day:3,minutes:550},events:[],metadata:{},residents:new Map(),facilities:new Map()};
const make=(name,id,x=100,y=100)=>({id,name,wx:x,wy:y,relationships:{},traits:{},ai:{mode:'idle',nextThinkAt:10000000,needs:{energy:80,joy:80,satiety:80}}});
const toto=make('ととっち','t'),other=make('ぶっち','b'),notToto=make('たけっち','s');
function find(a,b,id){
 const ctx=D.context(a,b,world,null,1000,noon),history=[{type:'conversation',pairKey:ctx.key,realDate:ctx.realDate,dialogueId:'evening'}];
 for(let i=0;i<2000;i++){const choice=D.choose(a,b,ctx,history,()=>i/2000);if(choice?.id===id)return choice;}
 return null;
}
for(const [id,phrase] of [['totocchi-work-done','お仕事終わったぞーい'],['totocchi-donmai','んまっ！どんまぁ〜い！']]){
 for(const [a,b] of [[toto,other],[other,toto]]){
  const selected=find(a,b,id);assert(selected);assert(selected.turns.some(t=>t.speaker==='ととっち'&&t.text===phrase));
  assert(!selected.turns.some(t=>t.speaker!=='ととっち'&&t.text===phrase));
 }
 assert.equal(find(other,notToto,id),null);
}
const kazu=make('かずきっち','k',100,200),peer=make('けつっち','q',160,200);
world.residents.set(kazu.id,kazu);world.residents.set(peer.id,peer);
const token='mock-actual-rendezvous',venue={id:'real-workplace',name:'workplace fixture',kind:'use',capacity:3,slots:[{x:100,y:270},{x:160,y:270}],entrance:{x:130,y:270}};
world.facilities.set(venue.id,venue);
const collision=C.create({width:400,height:400,colliders:[]}),grid=collision.buildGrid(20);
let stamp=1000,spokenAt=-1,arrival={};
w.GANISASU_GROUP_EVENTS={venueMatches:(f,id)=>f===venue&&id==='fixture'};
const group={bindRouting(){},update(){
 if([kazu,peer].every(r=>r.ai.mode==='group-arrived')&&spokenAt<0){
  assert(peer.ai.groupArrivedAt<kazu.ai.groupArrivedAt-2000,'Kazukicchi must physically arrive late');
  assert(D.lateArrival(world,kazu,stamp,noon)===3200);
  spokenAt=stamp;
 }
}};
const sim=S.create({world,collision,grid,pathfinder:w.GANISASU_BOX_PATHFINDER.create(),groupEvents:group,now:()=>stamp,random:()=>.5});
for(const [i,r] of [kazu,peer].entries())Object.assign(r.ai,{mode:'walk',facilityId:venue.id,targetFacility:venue.id,slotIndex:i,groupToken:token,groupRuleId:'fixture',groupDepartAt:i===0?4500:1000,reserved:true,destination:{...venue.slots[i]},path:[{...venue.slots[i]}]});
assert(D.canLateArrival(world,kazu,stamp));
assert.equal(D.lateArrival(world,kazu,stamp,noon),0,'must not speak when walking');
assert.equal(D.lateArrival(world,peer,stamp,noon),0,'only Kazukicchi');
for(let i=0;i<150;i++){
 const old=[...world.residents.values()].map(r=>[r,r.wx,r.wy]);
 stamp+=80;sim.update(.08);
 for(const [r,x,y] of old){
  assert(Math.hypot(r.wx-x,r.wy-y)<=4.641,'no teleport');
  if(r.ai.mode==='group-arrived'&&!arrival[r.id])arrival[r.id]=stamp;
 }
 if(spokenAt>=0)break;
}
assert(spokenAt>0,'actual delayed route must result in apology');
assert.equal(arrival.k,kazu.ai.groupArrivedAt);
assert.equal(arrival.q,peer.ai.groupArrivedAt);
assert.equal(kazu.ai.personalSpeech.text,'ぎり耐えた〜');
assert.equal(D.activeLine(kazu,spokenAt-1),null);
assert.equal(D.activeLine(kazu,spokenAt).text,'ぎり耐えた〜');
assert.equal(D.activeLine(peer,spokenAt),null);
const canvas=createCanvas(200,100),ctx=canvas.getContext('2d'),bubble=D.bubbleLayout(ctx,kazu,spokenAt+100);
assert(bubble&&!bubble.icon&&bubble.lines.join('')==='ぎり耐えた〜');D.drawSpeech(ctx,bubble,100,10);
assert(ctx.getImageData(0,0,200,100).data.some(Boolean),'actual bubble pixels');
assert.equal(D.activeLine(kazu,spokenAt+3200),null);
assert.equal(D.lateArrival(world,kazu,spokenAt+3200,noon),0,'same group does not repeat');
assert(!D.canLateArrival(world,kazu,spokenAt+179999));
assert(D.canLateArrival(world,kazu,spokenAt+180000));
const saved=JSON.parse(JSON.stringify({metadata:world.metadata,events:world.events,r:kazu}));
assert(!D.canLateArrival(saved,saved.r,spokenAt+10000),'cooldown survives save/load');
assert.equal(D.activeLine(saved.r,spokenAt+1000).text,'ぎり耐えた〜');
assert.equal(saved.events.length,1);
assert.equal(saved.events[0].turns[0].speaker,'かずきっち');
assert.equal(saved.events[0].turns[0].text,'ぎり耐えた〜');
// Test the exact production recent-chat selector, not a parallel log renderer.
const source=fs.readFileSync(__dirname+'/../js/world-v10.js','utf8'),start=source.indexOf('function recentDialogueEntries('),end=source.indexOf('function refreshDialogueLog(',start);
const recent=vm.runInContext('('+source.slice(start,end).trim()+')',cx);
assert.equal(recent(saved.events,spokenAt-1).length,0);
assert.equal(recent(saved.events,spokenAt)[0].turns[0].text,'ぎり耐えた〜');
console.log('PASS exact ととっち phrases, genuine delayed かずきっち walk and arrival timestamp, 1 timed actual speech bubble, recent chat and persistent cooldown', {arrival,spokenAt});

// End-to-end production group scheduler and actual route planner. Ineligible
// casts and unrelated group rules are omitted by the resident roster itself.
vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/group-events.js','utf8'),cx);
const groupAPI=w.GANISASU_GROUP_EVENTS;
const realWorld={clock:{day:1,minutes:550},events:[],metadata:{},residents:new Map(),facilities:new Map()};
const k=make('かずきっち','late',60,60),q=make('けつっち','waiting',180,60);
realWorld.residents.set(k.id,k);realWorld.residents.set(q.id,q);
const garden={id:'garden',name:'芝生の広場',eventOnly:true,capabilities:['grass','gather'],capacity:4,slots:[{x:80,y:250},{x:160,y:250},{x:240,y:250},{x:320,y:250}],entrance:{x:180,y:250}};
realWorld.facilities.set(garden.id,garden);
stamp=1000;
const realGroup=groupAPI.create({world:realWorld,collision,now:()=>stamp,interval:80,grace:0,travelLimit:85000,physical:true,duration:5000});
const realSim=S.create({world:realWorld,collision,grid,pathfinder:w.GANISASU_BOX_PATHFINDER.create(),groupEvents:realGroup,now:()=>stamp,random:()=>.5});
let realSpokenAt=null,realStartedAt=null,realArrivals={};
for(let i=0;i<300;i++){
 const old=[...realWorld.residents.values()].map(r=>[r,r.wx,r.wy]);stamp+=80;realSim.update(.08);
 for(const [r,x,y] of old){
  assert(Math.hypot(r.wx-x,r.wy-y)<=4.641,'real group travel no teleport');
  assert(!collision.isBlocked(r.wx,r.wy,7));
  if(r.ai.mode==='group-arrived'&&!realArrivals[r.id])realArrivals[r.id]=r.ai.groupArrivedAt;
 }
 if(D.activeLine(k,stamp)?.text==='ぎり耐えた〜'&&realSpokenAt===null){realSpokenAt=stamp;assert(!realGroup.getState().active,'hold actual arriving actor on visible plaza for speech before playing');}
 if(realGroup.getState().active){realStartedAt=stamp;break;}
}
assert(realArrivals.late-realArrivals.waiting>=1200,'late actor really arrives later');
assert(realSpokenAt!=null&&realStartedAt!=null&&realStartedAt-realSpokenAt>=D.LATE_SPEECH_MS-80,'full visible 3.2s arrival speech before actual activity');
assert.equal(realWorld.events.filter(e=>e.dialogueId==='kazukicchi-late-arrival').length,1);
console.log('PASS production group scheduler deliberate delayed departure, physical rendezvous, full arrival speech then real activity', {realArrivals,realSpokenAt,realStartedAt});
