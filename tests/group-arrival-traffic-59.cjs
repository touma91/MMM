/* Regression: the hall group does not get stuck beside an arrived friend.
   Exercise the actual simulation and rendezvous scheduler, no mocked routes. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={},cx=vm.createContext({window:w,Math,Date,console});
for(const f of ['world-model','tile-map','collision','pathfinder','group-district','group-events','simulation'])
 vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),cx,{filename:f});
const G=w.GANISASU_GROUP_EVENTS,D=w.GANISASU_GROUP_DISTRICT,C=w.GANISASU_BOX_COLLISION,P=w.GANISASU_BOX_PATHFINDER,S=w.GANISASU_BOX_SIMULATION;
const hall=D.venue(D.DEFS.find(d=>d.spaceType==='hall')),facility=hall.facility,slots=facility.slots,names=G.byId('benchpress').names;
const resident=(name,id,x,y,ai={})=>({name,id,wx:x,wy:y,ai:{mode:'idle',nextThinkAt:1000000,needs:{energy:80,joy:80,satiety:80},...ai},traits:{},relationships:{}});
const mem=()=>({version:1,sequence:1,nextAt:0,pending:null,active:null,last:{},tried:{},history:[]});
function create(blockers=[]){
 let stamp=1000;
 const collision=C.create({width:D.WIDTH,height:D.HEIGHT,colliders:[hall.entity.collider,...blockers]}),grid=collision.buildGrid(20),pathfinder=P.create();
 const world={residents:new Map(),facilities:new Map([[facility.id,facility]]),metadata:{groupOutings:mem()},clock:{day:1,minutes:500},events:[]};
 const group=G.create({world,collision,now:()=>stamp,interval:80,grace:0,travelLimit:85000,physical:true,duration:2000,cooldown:200000});
 const sim=S.create({world,collision,grid,pathfinder,groupEvents:group,now:()=>stamp,random:()=>.45});
 let ticks=0,maxMove=0;
 return {world,collision,group,sim,run(limit=400,stop=()=>!!group.getState().active){
  for(let i=0;i<limit;i++){
   const old=[...world.residents.values()].map(r=>[r,r.wx,r.wy]);
   stamp+=80;sim.update(.08);ticks++;
   for(const [r,x,y] of old){
    const distance=Math.hypot(r.wx-x,r.wy-y);maxMove=Math.max(maxMove,distance);
    assert(distance<=4.65,'teleport '+r.name+' '+distance);
    assert(!collision.isBlocked(r.wx,r.wy,7),'walked through building '+r.name);
   }
   const people=[...world.residents.values()];
   for(let j=0;j<people.length;j++)for(let k=j+1;k<people.length;k++)
    assert(Math.hypot(people[j].wx-people[k].wx,people[j].wy-people[k].wy)>=12.94,'resident overlap');
   if(stop())break;
  }
  return {ticks,maxMove,stamp,active:group.getState().active};
 }};
}
function stuck(blockers=[]){
 const t=create(blockers),{world}=t,token='benchpress:stuck';
 const idByName=Object.fromEntries(names.map((name,i)=>[name,'cast'+i]));
 const slotByName={'ぶっち':0,'たけっち':1,'けつっち':2};
 // ぶっち and けつっち are already waiting. たけっち approaches his
 // farther slot from the opposite side and is blocked by けつっち.
 for(const name of names){
  const i=slotByName[name],pt=slots[i],waiting=name!=='たけっち';
  const x=waiting?pt.x:slots[2].x+13.2,y=pt.y;
  const r=resident(name,idByName[name],x,y,{mode:waiting?'group-arrived':'walk',activity:'group-outing',facilityId:facility.id,targetFacility:facility.id,slotIndex:i,destination:{...pt},path:waiting?[]:[{...pt}],reserved:true,groupToken:token,groupRuleId:'benchpress',groupDepartAt:1000});
  world.residents.set(r.id,r);
 }
 world.metadata.groupOutings.pending={id:token,ruleId:'benchpress',residents:names.map(n=>idByName[n]),stage:'travel',venueId:facility.id,at:1000,deadline:86000};
 const result=t.run(300);
 assert.equal(result.active?.ruleId,'benchpress','must gather, not simply abandon/timeout');
 const actors=[...world.residents.values()];
 assert.equal(new Set(actors.map(r=>r.ai.slotIndex)).size,3,'exclusive waiting slots');
 for(const r of actors){const pt=slots[r.ai.slotIndex];assert(Math.hypot(r.wx-pt.x,r.wy-pt.y)<2,'actual arrival '+r.name);}
 assert(result.ticks<100,'blocked rendezvous should recover within 8 seconds');
 return {ticks:result.ticks,takecchiSlot:actors.find(r=>r.name==='たけっち').ai.slotIndex,maxMove:result.maxMove};
}
const plain=stuck();
// Force a one-person-wide approach beside the hall. Going around the
// arrived friend is physically impossible, but the fourth slot remains
// accessible and must be reserved rather than forcing a collision.
const pinch=stuck([{type:'rect',x:85,y:slots[0].y+15,w:210,h:80}]);
assert.equal(pinch.takecchiSlot,3);
console.log('PASS precise benchpress rendezvous + narrow opposing approach',plain,pinch);
// Two independent ordinary visitors approach head-on in a narrow hall
// apron with just enough room to step around. Both still reach their own
// actual reserved destination, rather than one remaining stalled forever.
const cross=create([{type:'rect',x:80,y:slots[0].y+45,w:240,h:30}]);
const left={x:150,y:slots[0].y+12},right={x:265,y:slots[0].y+12};
for(const [i,from,to] of [[0,left,right],[1,right,left]]){
 const f={id:'ordinary'+i,name:'fixture bench '+i,kind:'sit',capacity:1,slots:[to],entrance:to,duration:30000};
 cross.world.facilities.set(f.id,f);
 const r=resident('通行人'+i,'person'+i,from.x,from.y,{mode:'walk',facilityId:f.id,targetFacility:f.id,slotIndex:0,destination:{...to},path:[{...to}],reserved:true});
 cross.world.residents.set(r.id,r);
}
const crossed=cross.run(300,()=>[...cross.world.residents.values()].every(r=>r.ai.mode==='visit'));
for(const r of cross.world.residents.values()){
 assert.equal(r.ai.mode,'visit','ordinary crossing completed');
 const target=cross.world.facilities.get(r.ai.facilityId).slots[0];assert(Math.hypot(r.wx-target.x,r.wy-target.y)<2);
}
console.log('PASS actual ordinary head-on crossing',crossed);
