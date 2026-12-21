/* GANISASU BOX WORLD — resident needs, facility choice, routing, queues and activities */
(()=>{
'use strict';
function create(options={}){
 const {world,pathfinder,grid,collision,interactions}=options;
 const speed=Number(options.speed)||58;
 const facilities=()=>[...world.facilities.values()];
 const now=()=>Number(options.now?.()??Date.now()),random=options.random||Math.random;
 const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,Number(v)||0));
 const traitValue=(r,key)=>Number(r.traits?.[key]||0);
 function others(r){return [...world.residents.values()].filter(x=>x!==r&&!x.ai?.inside);}
 function crowded(r,x,y,radius=13){return others(r).some(o=>Math.hypot(x-o.wx,y-o.wy)<radius);}
 function pathFor(r,target,avoidPeople=false){const people=avoidPeople?others(r):[];return pathfinder.find(grid,r.wx,r.wy,target.x,target.y,(x,y)=>collision.isBlocked(x,y,7)||people.some(o=>Math.hypot(x-o.wx,y-o.wy)<17));}
 function slotsFor(f){const slots=f.interior&&f.entrySlots?.length?f.entrySlots:(f.slots?.length?f.slots:[f.entrance].filter(Boolean));return slots.slice(0,f.capacity||slots.length);}
 function recoverBlocked(r){
  if(r.ai?.inside||!collision.isBlocked(r.wx,r.wy,7))return false;
  const cell=grid.cellSize||20,sx=Math.floor(r.wx/cell),sy=Math.floor(r.wy/cell);
  let best=null,bestD=Infinity;
  for(let ring=0;ring<Math.max(grid.cols,grid.rows);ring++){
   for(let y=sy-ring;y<=sy+ring;y++)for(let x=sx-ring;x<=sx+ring;x++){
    if(x<0||y<0||x>=grid.cols||y>=grid.rows||Math.max(Math.abs(x-sx),Math.abs(y-sy))!==ring||grid.grid[y*grid.cols+x])continue;
    const wx=x*cell+cell/2,wy=y*cell+cell/2,d=Math.hypot(wx-r.wx,wy-r.wy);
    if(d<bestD&&!collision.isBlocked(wx,wy,7)&&!crowded(r,wx,wy)){best={wx,wy};bestD=d;}
   }
   if(best)break;
  }
  if(!best)return false;r.wx=best.wx;r.wy=best.wy;resetToIdle(r,300+random()*700);return true;
 }
 function sidestep(r,dx,dy,step){
  const d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  for(const angle of [Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI*2/3,-Math.PI*2/3]){
   const nx=r.wx+(ux*Math.cos(angle)-uy*Math.sin(angle))*step,ny=r.wy+(uy*Math.cos(angle)+ux*Math.sin(angle))*step;
   if(!collision.isBlocked(nx,ny,7)&&!crowded(r,nx,ny)){r.wx=nx;r.wy=ny;return true;}
  }return false;
 }
 function usedSlots(f,r){
  return new Set([...world.residents.values()].filter(x=>x!==r&&x.ai?.facilityId===f.id&&x.ai.reserved!==false&&['walk','visit'].includes(x.ai.mode)).map(x=>x.ai.slotIndex));
 }
 function facilityWeight(r,f){
  const n=r.ai.needs||{};let weight=Number(f.base)||1;
  if(f.trait==='food'&&n.satiety<55)weight*=1+((55-n.satiety)/30)*2;
  if((f.trait==='lazy'||f.id.startsWith('bench'))&&n.energy<50)weight*=1+((50-n.energy)/30)*1.7;
  if(f.trait==='active'&&n.joy<55)weight*=1+((55-n.joy)/30)*1.7;
  if(f.trait)weight*=1+Math.min(1.4,traitValue(r,f.trait)*.06);
  // Soft routine preferences, never a hard timetable: individual traits and needs
  // remain the strongest signals, and every unlocked facility is still available.
  const hour=((Number(world.clock?.minutes)||0)%1440+1440)%1440/60;
  if(f.trait==='food'&&((hour>=7&&hour<9)||(hour>=11&&hour<14)||(hour>=17&&hour<20)))weight*=1.8;
  if(f.trait==='active'&&hour>=8&&hour<17)weight*=1.25;
  if((f.id==='onsen'||f.id.startsWith('bench'))&&(hour>=18||hour<7))weight*=1.45;
  if(f.trait==='smart'&&hour>=9&&hour<17)weight*=1.2;
  const recent=Array.isArray(r.ai.recentFacilities)?r.ai.recentFacilities:[r.ai.lastFacility].filter(Boolean);
  const ago=recent.indexOf(f.id);
  if(ago===0)weight*=.42;else if(ago===1)weight*=.75;
  const occupied=[...world.residents.values()].filter(x=>x!==r&&x.ai?.facilityId===f.id&&x.ai.reserved!==false&&['walk','visit'].includes(x.ai.mode)).length;
  const cap=f.capacity||2;
  if(occupied>=cap)weight*=.12;else if(occupied>=cap-1)weight*=.72;
  return Math.max(.05,weight);
 }
 function chooseFacility(r){
  const pool=facilities().filter(f=>f.entrance&&(!f.built||f.built.operational!==false)).map(f=>({facility:f,weight:facilityWeight(r,f)}));
  if(!pool.length)return null;
  const total=pool.reduce((n,item)=>n+item.weight,0);let pick=random()*total;
  for(const item of pool){pick-=item.weight;if(pick<=0)return item.facility;}
  return pool[pool.length-1].facility;
 }
 function resetToIdle(r,delay=2200){
  const a=r.ai;a.mode='idle';a.path=[];a.destination=null;a.facilityId=null;a.targetFacility=null;a.activity=null;
  a.slotIndex=null;a.reserved=false;a.inside=false;a.stalledAt=0;a.recoveryAttempts=0;a.bubble='';a.bubbleUntil=0;a.roomPhase=null;a.roomProgress=0;a.pairTripId=null;
  a.nextThinkAt=now()+delay;r.moving=false;
 }
 function startVisit(r,facility,stamp=now()){
  if(!facility){resetToIdle(r,1500);return false;}
  const a=r.ai,n=a.needs;a.mode='visit';a.activity=facility.id;a.facilityId=facility.id;
  a.targetFacility=facility.id;a.reserved=true;a.startedAt=stamp;a.path=[];a.destination=null;
  a.inside=['cafe','onsen'].includes(facility.interior);a.roomPhase=a.inside?(facility.interior==='cafe'?'order':'change'):null;a.roomProgress=0;a.recoveryAttempts=0;
  a.bubble=facility.icon||'⭐';a.bubbleUntil=stamp+2200;
  a.visits=(a.visits||0)+1;a.activityCounts=a.activityCounts||{};
  a.activityCounts[facility.id]=(a.activityCounts[facility.id]||0)+1;a.lastFacility=facility.id;
  a.recentFacilities=[facility.id,...(Array.isArray(a.recentFacilities)?a.recentFacilities:[]).filter(id=>id!==facility.id)].slice(0,3);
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
  a.mode=path.length?'walk':'visit';a.reserved=true;a.inside=false;a.recoveryAttempts=0;a.stalledAt=0;
  if(!path.length)startVisit(r,facility);
  return true;
 }
 function ensure(r){
  r.wx=Number.isFinite(r.wx)?r.wx:Number(r.x||400)*8;
  r.wy=Number.isFinite(r.wy)?r.wy:Number(r.y||780)*10;
  r.ai=r.ai&&typeof r.ai==='object'?r.ai:{};
  const a=r.ai;a.mode=['idle','walk','visit','queue','social'].includes(a.mode)?a.mode:'idle';
  a.needs=a.needs||{energy:65,joy:65,satiety:60};a.path=Array.isArray(a.path)?a.path:[];
  a.activityCounts=a.activityCounts||{};if(!Number.isFinite(a.recoveryAttempts))a.recoveryAttempts=0;
  if(!Number.isFinite(a.nextThinkAt))a.nextThinkAt=now()+random()*1200;
 }
 function applyVisitRecovery(r,facility){
  const n=r.ai.needs,id=facility?.id;
  if(id==='cafe'){n.satiety=clamp(n.satiety+38);n.joy=clamp(n.joy+9);}
  else if(id==='onsen'){n.energy=clamp(n.energy+32);n.joy=clamp(n.joy+(r.ai.pairTripId?20:12));}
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
  // Needs slowly change during the whole daily life, not only while idling.
  // Rate is expressed per in-game minute so it tracks the existing clock.
  const gameMinutes=dt*5/60;
  n.energy=clamp(n.energy-gameMinutes*(a.mode==='walk'?.48:.28),18,100);
  n.joy=clamp(n.joy-gameMinutes*.16,18,100);
  n.satiety=clamp(n.satiety-gameMinutes*.42,18,100);
  if(recoverBlocked(r))return;
  if(['walk','visit','queue'].includes(a.mode)&&!world.facilities.has(a.facilityId)){resetToIdle(r,1000);return;}
  if(a.mode==='walk'){
   const target=a.path[0];
   if(!target){startVisit(r,world.facilities.get(a.facilityId),stamp);return;}
   const dx=target.x-r.wx,dy=target.y-r.wy,d=Math.hypot(dx,dy);
   if(d<1.5){a.path.shift();r.moving=!!a.path.length;return;}
   const step=speed*Math.min(.08,Math.max(.001,dt)),nx=r.wx+dx/d*Math.min(step,d),ny=r.wy+dy/d*Math.min(step,d);
   const isCrowded=crowded(r,nx,ny);
   if(!collision.isBlocked(nx,ny,7)&&!isCrowded){
    r.wx=nx;r.wy=ny;a.stalledAt=0;a.recoveryAttempts=0;r.moving=true;
    a.faceDir=Math.abs(dx)>Math.abs(dy)?(dx>=0?1:-1):(a.faceDir||1);
    a.walkFrame=(a.walkFrame||0)+dt*9;
   }else{
    r.moving=false;a.stalledAt=a.stalledAt||stamp;
    if(stamp-a.stalledAt>450){
     const route=a.destination?pathFor(r,a.destination,true):null;
     if(route?.length&&a.recoveryAttempts<3){a.path=route;a.recoveryAttempts=(a.recoveryAttempts||0)+1;a.stalledAt=stamp;}
     else if(isCrowded&&sidestep(r,dx,dy,step)){a.stalledAt=0;r.moving=true;a.walkFrame=(a.walkFrame||0)+dt*9;}
     else{resetToIdle(r,450+random()*1700);return;}
    }
   }
   return;
  }
  if(a.mode==='social'||a.mode==='queue')return;
  if(a.mode==='visit'){
   if(stamp>=(a.activityUntil||0)){finishVisit(r,stamp);return;}
   if(a.inside){const type=world.facilities.get(a.facilityId)?.interior;const phases=type==='cafe'?[['order',2],['toPickup',2],['pickup',1],['toSeat',2],['sit',1],['eat',8],['leave',2]]:[['change',2],['toBath',2],['bath',10],['toRest',2],['rest',3],['milk',3],['leave',2]];const total=phases.reduce((sum,p)=>sum+p[1],0);let progress=(stamp-(a.startedAt||stamp))/Math.max(1,(a.activityUntil||stamp)-(a.startedAt||stamp))*total;for(const [phase,weight] of phases){if(progress<weight){a.roomPhase=phase;a.roomProgress=clamp(progress/weight,0,1);break;}progress-=weight;}}
   return;
  }
  if(stamp>=a.nextThinkAt){
   const facility=chooseFacility(r);
   if(facility&&assignRoute(r,facility))return;
   a.nextThinkAt=stamp+4200;
  }
 }
 function updateQueues(stamp){
  for(const facility of facilities()){
   const capacity=facility.capacity||2;
   const occupied=[...world.residents.values()].filter(r=>r.ai?.facilityId===facility.id&&r.ai.reserved!==false&&['walk','visit'].includes(r.ai.mode)).length;
   let open=Math.max(0,capacity-occupied);
   const queue=[...world.residents.values()].filter(r=>r.ai?.mode==='queue'&&r.ai.facilityId===facility.id).sort((a,b)=>(a.ai.queueSince||0)-(b.ai.queueSince||0));
   for(const resident of queue){
    if(stamp-(resident.ai.queueSince||stamp)>90000){resetToIdle(resident,3000);continue;}
    if(!open)break;
    if(assignRoute(resident,facility)&&resident.ai.mode!=='queue')open--;
   }
  }
 }
 function update(dt){
  const delta=Math.min(.08,Math.max(.001,Number(dt)||.016)),stamp=now();
  world.clock.minutes+=delta*5/60;if(world.clock.minutes>=1440){world.clock.minutes%=1440;world.clock.day=(world.clock.day||1)+1;}
  const events=interactions?.update(stamp)||[];
  // A pair event can reserve two actual places and move the friends toward the onsen.
  // If it is full or a route cannot be found, the original social animation still happens.
  for(const event of events){if(event.ruleId!=='butchi_takecchi_sauna')continue;const f=world.facilities.get('onsen');if(!f)continue;
   const pair=event.residents.map(id=>world.residents.get(String(id))).filter(Boolean);if(pair.length!==2)continue;
   const occupied=usedSlots(f,pair[0]);if(slotsFor(f).length-occupied.size<2)continue;
   const previous=pair.map(r=>JSON.parse(JSON.stringify(r.ai)));let ok=true;
   for(const r of pair){if(!assignRoute(r,f)||r.ai.mode==='queue'){ok=false;break;}}
   if(!ok){pair.forEach((r,i)=>r.ai=previous[i]);continue;}
   pair.forEach(r=>{r.ai.pairTripId=event.ruleId+':'+stamp;r.ai.bubble='♨️';r.ai.bubbleUntil=stamp+3500;});
  }
  for(const resident of world.residents.values())updateResident(resident,delta,stamp);
  interactions?.finish(stamp);
  updateQueues(stamp);
 }
 return {update,ensure,assignRoute,resetToIdle,chooseFacility,facilityWeight,updateQueues,startVisit};
}
window.GANISASU_BOX_SIMULATION={create};
})();