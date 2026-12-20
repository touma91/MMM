/* GANISASU BOX WORLD — independent resident simulation */
(()=>{
'use strict';
function create(options={}){
 const {world,pathfinder,grid,collision,interactions,cellSize=20}=options;
 const speed=Number(options.speed)||58,facilities=[...world.facilities.values()];
 const now=()=>Number(options.now?.()??Date.now());
 const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,Number(v)||0));
 function pathFor(r,target){return pathfinder.find(grid,r.wx,r.wy,target.x,target.y,collision.isBlocked);}
 function chooseFacility(r){
  const open=facilities.filter(f=>f.entrance&&(!f.built||f.built.operational!==false));
  if(!open.length)return null;
  const needs=r.ai.needs||{},weighted=open.map(f=>{
   let weight=Number(f.base)||1;
   if(f.trait==='food'&&needs.satiety<55)weight*=1.7;
   if(f.trait==='lazy'&&needs.energy<50)weight*=1.5;
   if(f.trait==='active'&&needs.joy<55)weight*=1.5;
   if(r.ai.lastFacility===f.id)weight*=.45;
   const used=[...world.residents.values()].filter(x=>x!==r&&x.ai?.facilityId===f.id&&['walk','visit'].includes(x.ai.mode)).length;
   if(used>=(f.capacity||1))weight*=.1;
   return {facility:f,weight:Math.max(.05,weight)};
  });
  const total=weighted.reduce((n,x)=>n+x.weight,0);let pick=Math.random()*total;
  for(const item of weighted){pick-=item.weight;if(pick<=0)return item.facility;}return weighted[0].facility;
 }
 function resetToIdle(r,delay=2200){
  const a=r.ai;a.mode='idle';a.path=[];a.destination=null;a.facilityId=null;a.slotIndex=null;a.reserved=false;a.stalledAt=0;a.nextThinkAt=now()+delay;r.moving=false;
 }
 function assignRoute(r,facility){
  const a=r.ai,slots=facility.slots?.length?facility.slots:[facility.entrance].filter(Boolean),used=new Set([...world.residents.values()].filter(x=>x!==r&&x.ai?.facilityId===facility.id&&x.ai.reserved!==false&&['walk','visit'].includes(x.ai.mode)).map(x=>x.ai.slotIndex));
  let slotIndex=slots.findIndex((_,i)=>!used.has(i));if(slotIndex<0)return false;
  const slot=slots[slotIndex],path=pathFor(r,slot);if(!path)return false;
  a.facilityId=facility.id;a.slotIndex=slotIndex;a.destination={x:slot.x,y:slot.y};a.path=path;a.mode=path.length?'walk':'visit';a.reserved=true;
  if(!path.length){a.activityUntil=now()+(facility.duration||12000);a.lastFacility=facility.id;}
  return true;
 }
 function ensure(r){
  r.wx=Number.isFinite(r.wx)?r.wx:Number(r.x||400)*8;r.wy=Number.isFinite(r.wy)?r.wy:Number(r.y||780)*10;
  r.ai=r.ai&&typeof r.ai==='object'?r.ai:{};
  const a=r.ai;a.mode=['idle','walk','visit','social'].includes(a.mode)?a.mode:'idle';
  a.needs=a.needs||{energy:65,joy:65,satiety:60};a.path=Array.isArray(a.path)?a.path:[];
  if(!Number.isFinite(a.nextThinkAt))a.nextThinkAt=now()+Math.random()*1200;
 }
 function updateResident(r,dt,stamp){
  ensure(r);const a=r.ai,n=a.needs;
  if(a.mode==='walk'){
   const target=a.path[0];
   if(!target){a.mode='visit';a.activityUntil=stamp+12000;return;}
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
  if(a.mode==='social')return;
  if(a.mode==='visit'){
   if(stamp>=(a.activityUntil||0)){if(a.facilityId){const f=world.facilities.get(a.facilityId);if(f?.trait==='food')n.satiety=clamp(n.satiety+28);else if(f?.trait==='lazy')n.energy=clamp(n.energy+20);else n.joy=clamp(n.joy+15);}
    a.lastFacility=a.facilityId;resetToIdle(r,1800);}
   return;
  }
  n.energy=clamp(n.energy-dt*.05,15,100);n.joy=clamp(n.joy-dt*.025,15,100);n.satiety=clamp(n.satiety-dt*.04,15,100);
  if(stamp>=a.nextThinkAt){const facility=chooseFacility(r);if(facility&&assignRoute(r,facility))return;a.nextThinkAt=stamp+2600;}
 }
 function update(dt){
  const delta=Math.min(.08,Math.max(.001,Number(dt)||.016)),stamp=now();
  world.clock.minutes=(world.clock.minutes+delta*5/60)%1440;
  interactions?.update(stamp);
  for(const resident of world.residents.values())updateResident(resident,delta,stamp);
  interactions?.finish(stamp);
 }
 return {update,ensure,assignRoute,resetToIdle,chooseFacility};
}
window.GANISASU_BOX_SIMULATION={create};
})();