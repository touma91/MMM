/* GANISASU BOX WORLD — resident needs, facility choice, routing, queues and activities */
(()=>{
'use strict';
function create(options={}){
 const {world,pathfinder,grid,collision,interactions}=options;
 const speed=Number(options.speed)||58,facilities=[...world.facilities.values()];
 const now=()=>Number(options.now?.()??Date.now()),random=options.random||Math.random;
 const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,Number(v)||0));
 const traitValue=(r,key)=>Number(r.traits?.[key]||0);
 function pathFor(r,target){return pathfinder.find(grid,r.wx,r.wy,target.x,target.y,collision.isBlocked);}
 function slotsFor(f){return f.interior&&f.entrySlots?.length?f.entrySlots:(f.slots?.length?f.slots:[f.entrance].filter(Boolean));}
 function usedSlots(f,r){
  return new Set([...world.residents.values()].filter(x=>x!==r&&x.ai?.facilityId===f.id&&x.ai.reserved!==false&&['walk','visit'].includes(x.ai.mode)).map(x=>x.ai.slotIndex));
 }
 function facilityWeight(r,f){
  const n=r.ai.needs||{};let weight=Number(f.base)||1;
  if(f.trait==='food'&&n.satiety<55)weight*=1+((55-n.satiety)/30)*2;
  if((f.trait==='lazy'||f.id.startsWith('bench'))&&n.energy<50)weight*=1+((50-n.energy)/30)*1.7;
  if(f.trait==='active'&&n.joy<55)weight*=1+((55-n.joy)/30)*1.7;
  if(f.trait)weight*=1+Math.min(1.4,traitValue(r,f.trait)*.06);
  if(r.ai.lastFacility===f.id)weight*=.42;
  const occupied=[...world.residents.values()].filter(x=>x!==r&&x.ai?.facilityId===f.id&&x.ai.reserved!==false&&['walk','visit'].includes(x.ai.mode)).length;
  const cap=f.capacity||2;
  if(occupied>=cap)weight*=.12;else if(occupied>=cap-1)weight*=.72;
  return Math.max(.05,weight);
 }
 function chooseFacility(r){
  const pool=facilities.filter(f=>f.entrance&&(!f.built||f.built.operational!==false)).map(f=>({facility:f,weight:facilityWeight(r,f)}));
  if(!pool.length)return null;
  const total=pool.reduce((n,item)=>n+item.weight,0);let pick=random()*total;
  for(const item of pool){pick-=item.weight;if(pick<=0)return item.facility;}
  return pool[pool.length-1].facility;
 }
 function resetToIdle(r,delay=2200){
  const a=r.ai;a.mode='idle';a.path=[];a.destination=null;a.facilityId=null;a.targetFacility=null;a.activity=null;
  a.slotIndex=null;a.reserved=false;a.inside=false;a.stalledAt=0;a.bubble='';a.bubbleUntil=0;
  a.nextThinkAt=now()+delay;r.moving=false;
 }
 function startVisit(r,facility,stamp=now()){
  if(!facility){resetToIdle(r,1500);return false;}
  const a=r.ai,n=a.needs;a.mode='visit';a.activity=facility.id;a.facilityId=facility.id;
  a.targetFacility=facility.id;a.reserved=true;a.startedAt=stamp;a.path=[];a.destination=null;
  a.inside=false; // New renderer keeps all resident poses in the outdoor world until interiors are migrated.
  a.bubble=facility.icon||'⭐';a.bubbleUntil=stamp+2200;
  a.visits=(a.visits||0)+1;a.activityCounts=a.activityCounts||{};
  a.activityCounts[facility.id]=(a.activityCounts[facility.id]||0)+1;a.lastFacility=facility.id;
  a.activityUntil=stamp+(facility.duration||15000)*(.8+random()*.4);
  r.moving=false;return true;
 }
 function queueFor(r,facility,stamp=now()){
  const a=r.ai;a.mode='queue';a.facilityId=facility.id;a.targetFacility=facility.id;
  a.activity=facility.id;a.queueSince=stamp;a.reserved=false;a.slotIndex=null;a.path=[];
  a.destination=null;a.bubble='⌛';a.bubbleUntil=stamp+1600;a.nextThinkAt=stamp+4800;r.moving=false;
 }
 function assignRoute(r,facility){
  const a=r.ai,slots=slotsFor(facility),used=usedSlots(facility,r);
  let slotIndex=slots.findIndex((_,index)=>!used.has(index));
  if(slotIndex<0){queueFor(r,facility);return true;}
  const target=slots[slotIndex],path=pathFor(r,target);if(path===null)return false;
  a.facilityId=facility.id;a.targetFacility=facility.id;a.activity=facility.id;
  a.slotIndex=slotIndex;a.destination={x:target.x,y:target.y};a.path=path;
  a.mode=path.length?'walk':'visit';a.reserved=true;a.inside=false;
  if(!path.length)startVisit(r,facility);
  return true;
 }
 function ensure(r){
  r.wx=Number.isFinite(r.wx)?r.wx:Number(r.x||400)*8;
  r.wy=Number.isFinite(r.wy)?r.wy:Number(r.y||780)*10;
  r.ai=r.ai&&typeof r.ai==='object'?r.ai:{};
  const a=r.ai;a.mode=['idle','walk','visit','queue','social'].includes(a.mode)?a.mode:'idle';
  a.needs=a.needs||{energy:65,joy:65,satiety:60};a.path=Array.isArray(a.path)?a.path:[];
  a.activityCounts=a.activityCounts||{};
  if(!Number.isFinite(a.nextThinkAt))a.nextThinkAt=now()+random()*1200;
 }
 function applyVisitRecovery(r,facility){
  const n=r.ai.needs,id=facility?.id;
  if(id==='cafe'){n.satiety=clamp(n.satiety+38);n.joy=clamp(n.joy+9);}
  else if(id==='onsen'){n.energy=clamp(n.energy+32);n.joy=clamp(n.joy+12);}
  else if(id?.startsWith('bench'))n.energy=clamp(n.energy+22);
  else if(['playground','carousel','ferris'].includes(id)){n.joy=clamp(n.joy+22);n.energy=clamp(n.energy-7);}
  else n.joy=clamp(n.joy+14);
  world.totalVisits=(world.totalVisits||0)+1;
 }
 function finishVisit(r,stamp){
  const a=r.ai,facility=world.facilities.get(a.facilityId);if(facility)applyVisitRecovery(r,facility);
  resetToIdle(r,2300+random()*4200);
 }
 function updateResident(r,dt,stamp){
  ensure(r);const a=r.ai,n=a.needs;
  if(a.mode==='walk'){
   const target=a.path[0];
   if(!target){startVisit(r,world.facilities.get(a.facilityId),stamp);return;}
   const dx=target.x-r.wx,dy=target.y-r.wy,d=Math.hypot(dx,dy);
   if(d<1.5){a.path.shift();r.moving=!!a.path.length;return;}
   const step=speed*Math.min(.08,Math.max(.001,dt)),nx=r.wx+dx/d*Math.min(step,d),ny=r.wy+dy/d*Math.min(step,d);
   const crowded=[...world.residents.values()].some(other=>other!==r&&!other.ai?.inside&&Math.hypot(nx-other.wx,ny-other.wy)<13);
   if(!collision.isBlocked(nx,ny,7)&&!crowded){
    r.wx=nx;r.wy=ny;a.stalledAt=0;r.moving=true;
    a.faceDir=Math.abs(dx)>Math.abs(dy)?(dx>=0?1:-1):(a.faceDir||1);
    a.walkFrame=(a.walkFrame||0)+dt*9;
   }else{
    r.moving=false;a.stalledAt=a.stalledAt||stamp;
    if(stamp-a.stalledAt>1700){
     const route=a.destination?pathFor(r,a.destination):null;
     if(route?.length){a.path=route;a.stalledAt=0;}
     else{resetToIdle(r,1300);return;}
    }
   }
   return;
  }
  if(a.mode==='social'||a.mode==='queue')return;
  if(a.mode==='visit'){
   if(stamp>=(a.activityUntil||0))finishVisit(r,stamp);
   return;
  }
  const gameHours=dt*5/3600;
  n.energy=clamp(n.energy-gameHours*1.0,18,100);
  n.joy=clamp(n.joy-gameHours*.55,18,100);
  n.satiety=clamp(n.satiety-gameHours*1.2,18,100);
  if(stamp>=a.nextThinkAt){
   const facility=chooseFacility(r);
   if(facility&&assignRoute(r,facility))return;
   a.nextThinkAt=stamp+4200;
  }
 }
 function updateQueues(stamp){
  for(const facility of facilities){
   const capacity=facility.capacity||2;
   const occupied=[...world.residents.values()].filter(r=>r.ai?.facilityId===facility.id&&r.ai.reserved!==false&&['walk','visit'].includes(r.ai.mode)).length;
   let open=Math.max(0,capacity-occupied);
   if(!open)continue;
   const queue=[...world.residents.values()].filter(r=>r.ai?.mode==='queue'&&r.ai.facilityId===facility.id).sort((a,b)=>(a.ai.queueSince||0)-(b.ai.queueSince||0));
   for(const resident of queue){
    if(!open)break;
    if(stamp-(resident.ai.queueSince||stamp)>90000){resetToIdle(resident,3000);continue;}
    if(assignRoute(resident,facility)){if(resident.ai.mode!=='queue')open--;}
   }
  }
 }
 function update(dt){
  const delta=Math.min(.08,Math.max(.001,Number(dt)||.016)),stamp=now();
  world.clock.minutes=(world.clock.minutes+delta*5/60)%1440;
  interactions?.update(stamp);
  for(const resident of world.residents.values())updateResident(resident,delta,stamp);
  interactions?.finish(stamp);
  updateQueues(stamp);
 }
 return {update,ensure,assignRoute,resetToIdle,chooseFacility,updateQueues,startVisit};
}
window.GANISASU_BOX_SIMULATION={create};
})();