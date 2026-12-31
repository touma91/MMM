/* GANISASU BOX WORLD — resident needs, facility choice, routing, queues and activities */
(()=>{
'use strict';
function create(options={}){
 const {world,pathfinder,grid,collision,interactions,groupEvents}=options;
 const speed=Number(options.speed)||58;let nextFriendScan=0;
 // The workplace viewer is intentionally runtime-only, never persisted in a save.
 // A room visit, including all its entry/exit timings, remains serializable.
 const WORKPLACE_OWNERS={architectOffice:'ぶっち',sportsClub:'けつっち',library:'おふうっち',flowerShop:'つむごん',gameCorner:'だいっち'};
 const WORKPLACE_TASKS={
  architectOffice:{work:'図面を描いている',request:'家づくりの相談に来たよ！'},
  sportsClub:{work:'トレーニングを指導中',request:'トレーニングを教えて！'},
  library:{work:'授業の準備・指導中',request:'勉強を教えて！'},
  flowerShop:{work:'お洋服を並べている',request:'お洋服を選びたい！'},
  gameCorner:{work:'ピザを作っている',request:'ピザをひとつお願い！'}
 };
 let observedWorkplace=null,nextWorkScan=-Infinity;
 const nextGuestAt=new Map();
 const ownerName=f=>f?.built&&(f.owner||WORKPLACE_OWNERS[f.built.type])||null;
 const workplace=f=>!!ownerName(f);
 const workBusy=(r,f)=>r.ai?.facilityId===f.id&&['walk','queue','meeting','visit'].includes(r.ai.mode);
 const assignedWorkers=f=>[...world.residents.values()].filter(r=>workBusy(r,f)&&r.ai.workplaceRole==='owner');
 const ownerFor=f=>assignedWorkers(f).find(r=>r.name===ownerName(f))||
  [...world.residents.values()].filter(r=>r.name===ownerName(f)).sort((a,b)=>String(a.id).localeCompare(String(b.id)))[0];
 const workGuests=f=>[...world.residents.values()].filter(r=>workBusy(r,f)&&r.ai.workplaceRole==='guest');
 const clearWork=a=>{delete a.workplaceRole;delete a.workplacePlan;delete a.workplaceProgress;delete a.workplaceSpeech;delete a.workplaceClosing;};
 const facilities=()=>[...world.facilities.values()].filter(f=>!f.eventOnly);
 const now=()=>Number(options.now?.()??Date.now()),random=options.random||Math.random;
 const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,Number(v)||0));
 const traitValue=(r,key)=>Number(r.traits?.[key]||0);
 const companions=window.GANISASU_BOX_INTERACTIONS;
 const prefers=(a,b)=>!!companions?.prefers(a,b);
 const motherFor=r=>r.name==='ういっち'?[...world.residents.values()].find(o=>o.name==='まゆっち'):null;
 // A rider or seated visitor does not stand at their invisible boarding point.
 // Use the actual visible ground contact, but never turn a cabin or climbing
 // pose into a pedestrian obstacle inside the equipment's solid footprint.
 function contact(r,stamp=now()){
  if(r.ai?.inside||r.ai?.mode==='group-event')return null;
  const p=world.entities&&window.GANISASU_OUTDOOR_ACTIVITY?.projection(world,r,stamp);
  if(p&&p!==r){
   if((p.visualAlpha??1)<.3||['mount','cabin','climb','slide'].includes(p.visualPose)||collision.isBlocked(p.wx,p.wy,7))return null;
   return p;
  }
  return r;
 }
 function others(r){const stamp=now();return [...world.residents.values()].filter(x=>x!==r).map(x=>contact(x,stamp)).filter(Boolean);}
 function crowded(r,x,y,radius=13){return others(r).some(o=>{
  const before=Math.hypot(r.wx-o.wx,r.wy-o.wy),after=Math.hypot(x-o.wx,y-o.wy);
  // Allow an overlapped imported spawn or returning visitor to move apart.
  return after<radius&&after<=before+.05;
 });}
 function pathFor(r,target,avoidPeople=false){
  if(!target||collision.isBlocked(target.x,target.y,7))return null;
  const people=avoidPeople?others(r):[];
  const path=pathfinder.find(grid,r.wx,r.wy,target.x,target.y,(x,y)=>collision.isBlocked(x,y,7)||people.some(o=>Math.hypot(x-o.wx,y-o.wy)<17&&Math.hypot(r.wx-o.wx,r.wy-o.wy)>=17));
  if(path===null)return null;
  // A* may return a nearby reachable cell for an obstructed endpoint. Do not
  // count that as a visit, nor render a resident jumping into an adjacent room.
  const end=path.at(-1)||{x:r.wx,y:r.wy};
  return Math.hypot(end.x-target.x,end.y-target.y)<=1.5?path:null;
 }
 groupEvents?.bindRouting((r,target)=>pathFor(r,target,true)||pathFor(r,target));
 function slotsFor(f){const outside=window.GANISASU_OUTDOOR_ACTIVITY,door=outside?.doorway(world,f);if(door)return outside.doorwaySlots(door).slice(0,f.capacity);const slots=f.interior&&f.entrySlots?.length?f.entrySlots:(f.slots?.length?f.slots:[f.entrance].filter(Boolean));return slots.slice(0,f.capacity||slots.length);}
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
 // A single dodge step can immediately send a walker back toward the same
 // blocker. Reserve a short, physically clear detour until it is reached.
 // Sample the whole segment (not just its endpoint) against real scenery
 // and projected visible residents. Already-overlapping imports may escape.
 function trafficLeg(from,to,people){
  const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/3));
  const distances=people.map(o=>Math.hypot(from.x-o.wx,from.y-o.wy));
  for(let i=1;i<=steps;i++){
   const x=from.x+(to.x-from.x)*i/steps,y=from.y+(to.y-from.y)*i/steps;
   if(collision.isBlocked(x,y,7))return false;
   for(let j=0;j<people.length;j++){
    const d=Math.hypot(x-people[j].wx,y-people[j].wy);
    if(d<13&&d<=distances[j]+.05)return false;distances[j]=d;
   }
  }
  return true;
 }
 function bypass(r,target,people=others(r)){
  const from={x:r.wx,y:r.wy},dx=target.x-from.x,dy=target.y-from.y,d=Math.hypot(dx,dy);
  if(d<1.5)return [];
  if(trafficLeg(from,target,people))return [target];
  let best=null,cost=Infinity;
  const angle=Math.atan2(dy,dx);
  // Longer, two-leg paths let the entire body clear another resident before
  // returning to the original path. Left/right are evaluated independently.
  for(const length of [22,34,48,64])for(const turn of [60,-60,90,-90,120,-120,150,-150]){
   const a=angle+turn*Math.PI/180,via={x:from.x+Math.cos(a)*length,y:from.y+Math.sin(a)*length};
   const c=length+Math.hypot(target.x-via.x,target.y-via.y);
   if(c>=cost||!trafficLeg(from,via,people)||!trafficLeg(via,target,people))continue;
   best=[via,target];cost=c;
  }
  return best;
 }
 function localRecovery(r){
  const a=r.ai,people=others(r);
  if(a.destination&&Math.hypot(r.wx-a.destination.x,r.wy-a.destination.y)<=140){
   const path=bypass(r,a.destination,people);if(path?.length)return path;
  }
  // Rejoin an upcoming path waypoint after walking completely around a
  // pedestrian, instead of stepping sideways and then immediately back.
  for(let i=Math.min(4,a.path.length-1);i>=0;i--){
   const target=a.path[i];if(Math.hypot(r.wx-target.x,r.wy-target.y)>125)continue;
   const path=bypass(r,target,people);if(path?.length)return [...path,...a.path.slice(i+1)];
  }
  return null;
 }
 function alternativeGroupRoute(r,target){
  const people=others(r),near=Math.hypot(r.wx-target.x,r.wy-target.y)<=180;
  if(near){const route=bypass(r,target,people);if(route?.length)return route;}
  const path=pathFor(r,target,true);if(!path?.length)return null;
  // A* may snap the start to the nearby cell and return a path whose first
  // segment is unreachable from the actual foot position. Test that leg.
  const first=bypass(r,path[0],people);return first?.length?[...first,...path.slice(1)]:null;
 }
 function usedSlots(f,r){
  const used=new Set();for(const x of world.residents.values())if(x!==r&&x.ai?.facilityId===f.id&&x.ai.reserved!==false&&['walk','meeting','visit'].includes(x.ai.mode)){
   used.add(x.ai.slotIndex);if(x.ai.sharedSeat)used.add(x.ai.sharedSeat.slot);
  }return used;
 }
 function facilityWeight(r,f){
  const n=r.ai.needs||{};let weight=Number(f.base)||1;
  if(f.trait==='food'&&n.satiety<55)weight*=1+((55-n.satiety)/30)*2;
  // A fully fed resident can still choose a café for a cup of tea and company.
  if(f.id==='cafe'&&n.satiety>=64&&n.joy<70)weight*=1.26;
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
  const occupied=[...world.residents.values()].filter(x=>x!==r&&x.ai?.facilityId===f.id&&x.ai.reserved!==false&&['walk','meeting','visit'].includes(x.ai.mode)).length;
  const cap=f.capacity||2;
  if(occupied>=cap)weight*=.12;else if(occupied>=cap-1)weight*=.72;
  return Math.max(.05,weight);
 }
 function socialDestination(r){
  const stamp=now(),venues=[];
  for(const other of world.residents.values()){
   if(other===r||other.ai?.inside||other.ai?.dialogue||!['walk','visit'].includes(other.ai?.mode))continue;
   if(other.ai?.pairTripId){
    const family=(companions?.PREFERRED_COMPANIONS||[]).find(g=>g.length===3&&g.includes(r.name)&&g.includes(other.name));
    if(!family||![...world.residents.values()].some(p=>p!==other&&p!==r&&p.ai?.pairTripId===other.ai.pairTripId&&family.includes(p.name)))continue;
   }
   const f=world.facilities.get(other.ai.facilityId);
   if(!f||f.interior||!f.entrance||!['picnic','pond','fountain','wisteria'].includes(f.id)&&!f.id.startsWith('bench'))continue;
   if(r.ai.lastFacility===f.id||usedSlots(f,r).size>=slotsFor(f).length)continue;
   const recent=(world.events||[]).some(e=>['conversation','pair-action'].includes(e.type)&&stamp-e.at<75000&&e.residents?.includes(r.id)&&e.residents?.includes(other.id));
   if(recent)continue;
   const dist=Math.hypot(r.wx-f.entrance.x,r.wy-f.entrance.y);if(dist>470)continue;
   if(other.ai.mode==='visit'&&(other.ai.activityUntil||0)-stamp<6000+dist*1000/speed*1.25)continue;
   venues.push({f,preferred:prefers(r,other),score:(prefers(r,other)?2.4:1)/(1+dist/180)});
  }
  if(!venues.length)return null;
  const best=venues.sort((a,b)=>b.score-a.score)[0];
  if(random()>(best.preferred ? .80 : .58))return null;
  return best.f;
 }
 function chooseFacility(r){
  // Prefer joining a nearby acquaintance occasionally, instead of waiting
  // for two independent schedules to coincide by chance in a large park.
  const company=socialDestination(r);if(company)return company;
  const pool=facilities().filter(f=>f.entrance&&!workplace(f)&&(!f.built||f.built.operational!==false)).map(f=>({facility:f,weight:facilityWeight(r,f)}));
  if(!pool.length)return null;
  const total=pool.reduce((n,item)=>n+item.weight,0);let pick=random()*total;
  for(const item of pool){pick-=item.weight;if(pick<=0)return item.facility;}
  return pool[pool.length-1].facility;
 }
 function resetToIdle(r,delay=2200){
  const a=r.ai;a.mode='idle';a.path=[];a.destination=null;a.facilityId=null;a.targetFacility=null;a.activity=null;
  a.slotIndex=null;a.reserved=false;a.inside=false;a.dialogue=null;a.stalledAt=0;a.recoveryAttempts=0;a.trafficProgress=null;a.bubble='';a.bubbleUntil=0;a.roomPhase=null;a.roomProgress=0;a.roomPlan=null;a.doorTransit=null;a.roomWaiting=false;a.roomPending=false;a.roomDone=false;a.pairTripId=null;a.pairPeerId=null;a.meetingUntil=0;a.sharedSeat=null;a.cafeOrder=null;
  clearWork(a);a.companionWaitUntil=0;a.nextThinkAt=now()+delay;r.moving=false;
 }
 // Indoor phases are disjoint at the shared entrance. A reservation covers
 // the exterior doorway plus the short interior walk; the stationary work
 // and consultation anchors come from the authored workplace room artwork.
 const WORK_ENTER=2700,WORK_LEAVE=2700;
 function workIntervals(actors){return actors.flatMap(o=>{
  const p=o.workplacePlan,t=o.doorTransit;if(!p||!t)return [];
  return [[t.enterAt-t.duration,p.enterEnd],[p.leaveAt,t.exitAt+t.duration]];
 });}
 function nextPortalWindow(start,length,intervals){
  // Jump to the end of the conflicting reservation rather than retrying a
  // portal at fixed increments. A 200ms gap clears bodies at the seam.
  let t=start;
  for(const [a,b] of intervals.sort((x,y)=>x[0]-y[0])){
   if(t+length+200<=a)break;
   if(t<b+200)t=b+200;
  }
  return t;
 }
 function beginWorkVisit(r,f,stamp,step,others){
  const a=r.ai,role=a.workplaceRole;
  if(!role||role==='owner'&&r!==ownerFor(f)||role==='guest'&&!ownerFor(f)){resetToIdle(r,1200);return false;}
  const intervals=workIntervals(others),slotStart=nextPortalWindow(stamp,step+WORK_ENTER,intervals);
  const enterAt=slotStart+step,enterEnd=enterAt+WORK_ENTER;
  const workMs=role==='owner'?30000+random()*9000:7800+random()*3200;
  const leaveAt=nextPortalWindow(enterEnd+workMs,WORK_LEAVE+step,intervals),exitAt=leaveAt+WORK_LEAVE;
  a.workplacePlan={enterAt,enterEnd,leaveAt,exitAt,step};a.workplaceProgress=0;
  a.doorTransit={enterAt,exitAt,duration:step};a.activityUntil=exitAt+step;
  a.roomPhase='enter';a.roomProgress=0;a.roomPending=slotStart>stamp;a.inside=false;
  a.bubble=role==='owner'?'💼':'💬';a.bubbleUntil=stamp+1800;
  r.moving=false;return true;
 }
 function extendWorkShift(owner,f,until,stamp){
  const a=owner?.ai,p=a?.workplacePlan,t=a?.doorTransit;
  if(!p||!t||a.workplaceRole!=='owner'||stamp>=p.leaveAt||until<=p.leaveAt)return false;
  const other=[...world.residents.values()].filter(r=>r!==owner&&workBusy(r,f)).map(r=>r.ai);
  p.leaveAt=nextPortalWindow(until,WORK_LEAVE+p.step,workIntervals(other));
  p.exitAt=p.leaveAt+WORK_LEAVE;t.exitAt=p.exitAt;a.activityUntil=p.exitAt+p.step;return true;
 }
 function updateWorkVisit(r,stamp){
  const a=r.ai,p=a.workplacePlan,t=a.doorTransit;if(!p||!t)return false;
  let phase,progress;
  if(stamp<p.enterAt){a.roomPending=stamp<p.enterAt-p.step;a.inside=false;phase='enter';progress=0;}
  else if(stamp<p.enterEnd){a.roomPending=false;a.inside=true;phase='enter';progress=(stamp-p.enterAt)/Math.max(1,p.enterEnd-p.enterAt);}
  else if(stamp<p.leaveAt){a.roomPending=false;a.inside=true;phase=a.workplaceRole==='owner'?'work':'request';progress=(stamp-p.enterEnd)/Math.max(1,p.leaveAt-p.enterEnd);}
  else if(stamp<p.exitAt){a.roomPending=false;a.inside=true;phase='leave';progress=(stamp-p.leaveAt)/Math.max(1,p.exitAt-p.leaveAt);}
  else {a.roomPending=false;a.inside=false;a.roomDone=true;phase='leave';progress=1;}
  const oldPhase=a.roomPhase;
  a.roomWaiting=false;a.roomPhase=phase;a.roomProgress=a.workplaceProgress=clamp(progress,0,1);
  const f=world.facilities.get(a.facilityId),task=WORKPLACE_TASKS[f?.built?.type];
  if(phase==='work'||phase==='request'){
   if(oldPhase!==phase){a.bubble=phase==='work'?'💼':'💬';a.bubbleUntil=stamp+1800;}
   a.workplaceSpeech=task?.[phase]||'';
  }else delete a.workplaceSpeech;
  return true;
 }
 function startVisit(r,facility,stamp=now(),holdMs=0){
  if(!facility){resetToIdle(r,1500);return false;}
  const exterior=window.GANISASU_OUTDOOR_ACTIVITY,door=exterior?.doorway(world,facility);
  // Fixture visitors and in-progress older saves without a bay keep their
  // old timing. Regular arrivals must have a clear authored doorway route.
  const route=door&&exterior.doorwaySlots(door).some(p=>Math.abs(p.x-r.wx)<=2&&(Math.abs(p.y-r.wy)<=2||Math.abs(door.laneY-r.wy)<=2))
   ?exterior.doorwayPath(door,{x:r.wx,y:r.wy}):null;
  const clear=route&&route.every((p,i)=>{if(!i)return !collision.isBlocked(p.x,p.y,7);const q=route[i-1];return Array.from({length:21},(_,j)=>j/20).every(t=>!collision.isBlocked(q.x+(p.x-q.x)*t,q.y+(p.y-q.y)*t,7));});
  if(route&&!clear){resetToIdle(r,2200);return false;}
  const step=clear?exterior.doorTime:0;
  if(workplace(facility)&&!r.ai.workplaceRole){resetToIdle(r,900);return false;}
  // Workplaces always enter through their authored exterior doorway; never
  // use an obsolete pre-v58 arrival slot or skip a missing portal.
  if(workplace(facility)&&(!door||!step)){resetToIdle(r,1100);return false;}
  const other=[...world.residents.values()].filter(x=>x!==r&&x.ai?.mode==='visit'&&x.ai.facilityId===facility.id).map(x=>x.ai);
  // Start each walk after the previous entrant has cleared the threshold.
  const arrival=step?Math.max(stamp+step,...other.map(o=>(o.doorTransit?.enterAt||0)+step)):stamp;
  const a=r.ai,n=a.needs;a.mode='visit';a.activity=facility.id;a.facilityId=facility.id;
  a.targetFacility=facility.id;a.reserved=true;a.dialogue=null;a.startedAt=stamp;a.path=[];a.destination=null;
  a.inside=['cafe','onsen'].includes(facility.interior);a.cafeOrder=facility.interior==='cafe'?(a.cafeOrder==='tea'||a.cafeOrder==='meal'?a.cafeOrder:chooseCafeOrder([r],stamp)):null;
  a.roomPhase=a.inside?(facility.interior==='cafe'||window.GANISASU_ONSEN_ROOM?'enter':'change'):null;a.roomProgress=0;a.recoveryAttempts=0;
  a.bubble=facility.icon||'⭐';a.bubbleUntil=stamp+2200;
  a.visits=(a.visits||0)+1;a.activityCounts=a.activityCounts||{};
  a.activityCounts[facility.id]=(a.activityCounts[facility.id]||0)+1;a.lastFacility=facility.id;
  a.recentFacilities=[facility.id,...(Array.isArray(a.recentFacilities)?a.recentFacilities:[]).filter(id=>id!==facility.id)].slice(0,3);
  a.activityUntil=stamp+(facility.duration||15000)*(.8+random()*.4);
  if(workplace(facility)){
   // Retain every original needs, visit count and reservation field above,
   // while the dedicated room timeline takes over from ordinary café/bath.
   a.roomPlan=null;
   return beginWorkVisit(r,facility,stamp,step,other);
  }
  if(a.inside&&window.GANISASU_ROOM_TRAFFIC){
   const traffic=window.GANISASU_ROOM_TRAFFIC;
   a.roomPlan=traffic.plan(facility.interior,a,other.filter(o=>o.roomPlan||o.inside),arrival,a.activityUntil-stamp,holdMs,step);
   if(a.roomPlan){
    const exitAt=traffic.endAt(a.roomPlan);
    a.doorTransit=step?{enterAt:a.roomPlan.startAt,exitAt,duration:step}:null;
    a.activityUntil=exitAt+step;a.roomPending=a.roomPlan.startAt>stamp;a.roomDone=false;
    a.inside=!a.roomPending;a.roomWaiting=false;
    if(a.roomPending){a.bubble='⌛';a.bubbleUntil=a.roomPlan.startAt;}
   }
  }
  if(step&&facility.built&&!a.roomPlan){
   let enterAt=arrival,exitAt=arrival+(a.activityUntil-stamp);
   const free=window.GANISASU_ROOM_TRAFFIC?.portalFree;
   if(free){
    while(!free(other,enterAt-step,enterAt))enterAt+=step;
    exitAt=enterAt+(a.activityUntil-stamp);
    while(!free(other,exitAt,exitAt+step))exitAt+=step;
   }
   a.doorTransit={enterAt,exitAt,duration:step};a.activityUntil=exitAt+step;
  }
  r.moving=false;return true;
 }
 function queueFor(r,facility,stamp=now()){
  const a=r.ai;a.mode='queue';a.facilityId=facility.id;a.targetFacility=facility.id;
  a.activity=facility.id;a.queueSince=stamp;a.reserved=false;a.slotIndex=null;a.path=[];
  a.destination=null;a.bubble='⌛';a.bubbleUntil=stamp+1600;a.nextThinkAt=stamp+4800;r.moving=false;
 }
 // Explicit, serializable visit intention. Hungry friends get meals; well-fed
 // guests may stop at the same café for tea. Shared outings order the same type.
 function chooseCafeOrder(guests,stamp){
  if(!guests.length)return 'meal';
  const satiety=guests.map(r=>Number(r.ai?.needs?.satiety)||0);
  if(Math.min(...satiety)<53||satiety.reduce((sum,v)=>sum+v,0)/satiety.length<65)return 'meal';
  let variety=Math.floor(stamp/1000);
  for(const r of guests){for(const c of String(r.id))variety+=c.charCodeAt(0);variety+=Number(r.ai?.activityCounts?.cafe)||0;}
  return guests.length>1?(variety%4!==0?'tea':'meal'):(variety%3===0?'tea':'meal');
 }
 function beginTogether(a,b,facility,stamp){
  if(!facility)return false;
  // Award friendship only after the two residents physically meet, never on reservation.
  if(String(a.ai.pairTripId||'').startsWith('friend-outing:')){
   a.relationships=a.relationships||{};b.relationships=b.relationships||{};
   a.relationships[b.id]=(Number(a.relationships[b.id])||0)+1;
   b.relationships[a.id]=(Number(b.relationships[a.id])||0)+1;
  }
  if(facility.interior==='cafe'){
   const [left,right]=[a,b].sort((x,y)=>x.ai.slotIndex-y.ai.slotIndex),slot=right.ai.slotIndex;
   // Keep both separately reserved seats, but render at the same table.
   left.ai.sharedSeat={slot,side:-1};right.ai.sharedSeat={slot,side:1};
   const order=chooseCafeOrder([left,right],stamp);
   left.ai.cafeOrder=order;right.ai.cafeOrder=order;
  }
  const hold=['cafe','onsen'].includes(facility.interior)?Math.min(15000,(facility.duration||15000)*.46):0;
  const [first,second]=[a,b].sort((x,y)=>x.ai.slotIndex-y.ai.slotIndex);
  startVisit(first,facility,stamp,hold);startVisit(second,facility,stamp);
  const end=Math.max(a.ai.activityUntil,b.ai.activityUntil);a.ai.activityUntil=end;b.ai.activityUntil=end;return true;
 }
 function isCompanionTrio(a){return String(a?.pairTripId||'').startsWith('friend-trio:');}
 function trioMeeting(r,facility,stamp){
  const a=r.ai,group=[...world.residents.values()].filter(p=>p.ai?.pairTripId===a.pairTripId&&p.ai.facilityId===facility?.id);
  // A cancelled route, removed member or expired meeting releases everyone
  // naturally; no state referencing a missing companion can be left waiting.
  if(!facility||group.length!==3||group.some(p=>!['meeting','walk'].includes(p.ai.mode))||group.some(p=>p.ai.mode==='meeting'&&stamp>=(p.ai.meetingUntil||0))){
   const ready=group.filter(p=>p===r||p.ai.mode==='meeting');
   for(const p of ready){p.ai.pairTripId=null;p.ai.pairPeerId=null;if(facility)startVisit(p,facility,stamp);else resetToIdle(p,1000);}
   for(const p of group.filter(p=>!ready.includes(p))){p.ai.pairTripId=null;p.ai.pairPeerId=null;}
   return true;
  }
  if(group.every(p=>p.ai.mode==='meeting')){
   // Same ordinary outing reward as a duo, once for each pair actually present.
   for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
    const p=group[i],q=group[j];p.relationships=p.relationships||{};q.relationships=q.relationships||{};
    p.relationships[q.id]=(Number(p.relationships[q.id])||0)+1;q.relationships[p.id]=(Number(q.relationships[p.id])||0)+1;
   }
   const hold=facility.interior==='onsen'?Math.min(15000,(facility.duration||15000)*.46):0;
   for(const p of group.sort((x,y)=>x.ai.slotIndex-y.ai.slotIndex))startVisit(p,facility,stamp,hold);
   const end=Math.max(...group.map(p=>p.ai.activityUntil));for(const p of group)p.ai.activityUntil=end;
  }
  return true;
 }
 function arrive(r,facility,stamp){
  const a=r.ai;
  if(a.groupToken&&facility&&(window.GANISASU_GROUP_EVENTS?.venueMatches(facility,a.groupRuleId)??facility.groupVenueRule===a.groupRuleId)){
   a.mode='group-arrived';a.activity='group-arrived';a.groupArrivedAt=stamp;a.path=[];a.trafficProgress=null;a.inside=false;a.bubble='♪';a.bubbleUntil=stamp+1800;r.moving=false;return true;
  }
  if(isCompanionTrio(a)){
   a.mode='meeting';a.activity='meeting';a.path=[];a.inside=false;a.meetingUntil=stamp+25000;a.bubble='⌛';a.bubbleUntil=stamp+25000;r.moving=false;
   return trioMeeting(r,facility,stamp);
  }
  const peer=a.pairPeerId&&world.residents.get(String(a.pairPeerId));
  if(peer&&peer.ai?.pairTripId===a.pairTripId&&peer.ai.facilityId===facility?.id){
   if(peer.ai.mode==='meeting'){
    return beginTogether(peer,r,facility,stamp);
   }
   if(peer.ai.mode==='walk'){
    a.mode='meeting';a.activity='meeting';a.path=[];a.inside=false;
    a.meetingUntil=stamp+25000;a.bubble='⌛';a.bubbleUntil=stamp+25000;r.moving=false;return true;
   }
   if(peer.ai.mode==='visit')return startVisit(r,facility,stamp);
  }
  a.pairTripId=null;a.pairPeerId=null;return startVisit(r,facility,stamp);
 }
 function installRoute(r,facility,slotIndex,target,path,trip=null){
  const a=r.ai;
  a.facilityId=facility.id;a.targetFacility=facility.id;a.activity=facility.id;
  a.slotIndex=slotIndex;a.destination={x:target.x,y:target.y};a.path=path;
  a.mode='walk';a.reserved=true;a.inside=false;a.companionWaitUntil=0;a.dialogue=null;a.roomPlan=null;a.doorTransit=null;a.roomPending=false;a.roomDone=false;a.roomWaiting=false;a.recoveryAttempts=0;a.stalledAt=0;a.trafficProgress=null;
  clearWork(a);a.pairTripId=trip?.id||null;a.pairPeerId=trip?.peerId||null;a.meetingUntil=0;a.sharedSeat=null;a.cafeOrder=null;
  if(trip){a.bubble=facility.icon||'♪';a.bubbleUntil=trip.stamp+3500;}
 }
 function assignRoute(r,facility,role=null){
  const namedWork=workplace(facility),worker=namedWork?ownerFor(facility):null;
  if(namedWork){
   if(!worker||facility.built.operational===false)return false;
   role=role||(r===worker?'owner':'guest');
   if(role==='owner'?worker!==r:role!=='guest'||worker===r||worker.ai.workplaceRole!=='owner'||worker.ai.facilityId!==facility.id||worker.ai.roomPhase!=='work')return false;
  }
  const slots=slotsFor(facility),used=usedSlots(facility,r);
  const free=slots.map((_,i)=>i).filter(i=>!used.has(i)&&(!namedWork||(role==='owner'?i===0:i>0)));
  if(!free.length){if(namedWork)return false;queueFor(r,facility);return true;}
  // A blocked first slot must not make the remaining free seats unusable.
  for(const slotIndex of free){
   const target=slots[slotIndex],path=pathFor(r,target);if(path===null)continue;
   installRoute(r,facility,slotIndex,target,path);
   if(namedWork){r.ai.workplaceRole=role;r.ai.bubble=role==='owner'?'💼':'💬';r.ai.bubbleUntil=now()+2600;}
   if(!path.length)arrive(r,facility,now());
   return true;
  }
  return false;
 }
 function assignPair(pair,facility,stamp,kind){
  if(pair.length!==2||pair[0]===pair[1]||!facility||workplace(facility))return false;
  const slots=slotsFor(facility),used=new Set();
  for(const r of world.residents.values())if(!pair.includes(r)&&r.ai?.facilityId===facility.id&&r.ai.reserved!==false&&['walk','meeting','visit'].includes(r.ai.mode)){used.add(r.ai.slotIndex);if(r.ai.sharedSeat)used.add(r.ai.sharedSeat.slot);}
  const free=slots.map((_,i)=>i).filter(i=>!used.has(i));if(free.length<2)return false;
  // Plan both routes before modifying either resident: reservation is atomic.
  const plans=pair.map((r,i)=>{const slotIndex=free[i],target=slots[slotIndex];return {r,slotIndex,target,path:pathFor(r,target)};});
  if(plans.some(p=>p.path===null))return false;
  const id=kind+':'+stamp+':'+pair.map(r=>r.id).sort().join('-');
  plans.forEach((p,i)=>installRoute(p.r,facility,p.slotIndex,p.target,p.path,{id,peerId:pair[1-i].id,stamp}));
  const preferredDuo=kind==='friend-outing'&&(companions?.PREFERRED_COMPANIONS||[]).some(g=>g.length===2&&pair.every(r=>g.includes(r.name)));
  pair.forEach(r=>{r.ai.socialCooldownUntil=stamp+(kind==='friend-outing'&&prefers(pair[0],pair[1])?75000:90000);if(preferredDuo)r.ai.companionDuoCooldownUntil=stamp+66000;});
  return true;
 }
 const trioVenue=f=>!!f&&['picnic','wisteria','pond','fountain','onsen','playground','carousel','ferris'].includes(f.id);
 function joinTrio(group,joiner,stamp){
  const pair=group.filter(r=>r!==joiner),id=pair[0].ai.pairTripId;
  if(!String(id||'').startsWith('friend-outing:')||pair.some(r=>r.ai.pairTripId!==id||!['walk','meeting'].includes(r.ai.mode)))return false;
  const facility=world.facilities.get(pair[0].ai.facilityId);
  if(!trioVenue(facility)||pair.some(r=>r.ai.facilityId!==facility.id)||slotsFor(facility).length<3)return false;
  if(pair.some(r=>r.ai.mode==='meeting'&&stamp+15000>=(r.ai.meetingUntil||0)))return false;
  const slots=slotsFor(facility),used=usedSlots(facility,joiner),plans=slots.map((target,slotIndex)=>({target,slotIndex})).filter(p=>!used.has(p.slotIndex));
  for(const plan of plans){
   const path=pathFor(joiner,plan.target);if(path===null)continue;
   // A third friend can accept the invitation while the pair is still on
   // its way; maintain their real paths/slots. Never interrupt existing visits.
   const points=[{x:joiner.wx,y:joiner.wy},...path],distance=points.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-points[i].x,p.y-points[i].y),0);
   if(distance/speed>17)continue;
   const event=(world.events||[]).find(e=>e.type==='friend-outing'&&e.at===Number(id.split(':')[1])&&e.residents?.length===2&&pair.every(r=>e.residents.includes(r.id)));
   if(!event)continue;
   const trioId='friend-trio:'+stamp+':'+group.map(r=>r.id).sort().join('-');
   for(const r of pair){r.ai.pairTripId=trioId;r.ai.pairPeerId=null;}
   installRoute(joiner,facility,plan.slotIndex,plan.target,path,{id:trioId,stamp});
   group.forEach(r=>{r.ai.socialCooldownUntil=stamp+75000;r.ai.companionTrioCooldownUntil=stamp+100000;});
   event.residents=group.map(r=>r.id);
   return true;
  }
  return false;
 }
 function assignTrio(group,facility,stamp){
  if(group.length!==3||new Set(group.map(r=>r.id)).size!==3||!facility)return false;
  const slots=slotsFor(facility),used=new Set();
  for(const r of world.residents.values())if(!group.includes(r)&&r.ai?.facilityId===facility.id&&r.ai.reserved!==false&&['walk','meeting','visit'].includes(r.ai.mode)){used.add(r.ai.slotIndex);if(r.ai.sharedSeat)used.add(r.ai.sharedSeat.slot);}
  const free=slots.map((_,i)=>i).filter(i=>!used.has(i));if(free.length<3)return false;
  // Try compatible distinct slots before committing all three reservations.
  const choices=group.map(r=>free.map(slotIndex=>({r,slotIndex,target:slots[slotIndex],path:pathFor(r,slots[slotIndex])})).filter(p=>p.path!==null));
  const pick=(i,selected)=>i===group.length?selected:choices[i].reduce((found,p)=>found||(!selected.some(q=>q.slotIndex===p.slotIndex)?pick(i+1,[...selected,p]):null),null);
  const plans=pick(0,[]);if(!plans)return false;
  const id='friend-trio:'+stamp+':'+group.map(r=>r.id).sort().join('-');
  plans.forEach(p=>installRoute(p.r,facility,p.slotIndex,p.target,p.path,{id,stamp}));
  group.forEach(r=>{r.ai.socialCooldownUntil=stamp+75000;r.ai.companionTrioCooldownUntil=stamp+100000;});return true;
 }
 function friendOuting(stamp){
  if(stamp<nextFriendScan)return false;nextFriendScan=stamp+2200;
  const available=[...world.residents.values()].filter(r=>!motherFor(r)&&r.ai?.mode==='idle'&&!r.ai.inside&&!r.ai.dialogue&&!r.ai.reserved&&!r.ai.groupToken);
  const idle=available.filter(r=>stamp>=(r.ai.socialCooldownUntil||0));
  const candidates=[];
  const trioReady=new Set();
  for(const names of companions?.PREFERRED_COMPANIONS||[]){
   if(names.length!==3)continue;
   // A family occasionally waits a few seconds for a member whose ordinary
   // visit is nearly finished. This is not a new blocking activity; group
   // events, conversations and solo choices still have their normal priority.
   const group=names.map(name=>available.find(r=>r.name===name)||[...world.residents.values()].find(r=>r.name===name));
   if(!group.every(Boolean)||!group.every(a=>stamp>=(a.ai.companionTrioCooldownUntil||0)&&group.every(b=>Math.hypot(a.wx-b.wx,a.wy-b.wy)<=650)))continue;
   // The trio has its own shared cooldown; a recent ordinary two-person
   // conversation should not cancel an otherwise available family outing.
   const ready=group.filter(r=>available.includes(r)),busy=group.filter(r=>!available.includes(r));
   if(ready.length===1&&busy.every(r=>['walk','meeting'].includes(r.ai.mode))&&random()<.65&&joinTrio(group,ready[0],stamp))return true;
   if(ready.length===3){group.forEach(r=>trioReady.add(r.id));candidates.push({group,weight:8,chance:.83,friendship:0});continue;}
   const remaining=busy.map(r=>(r.ai.activityUntil||0)-stamp);
   if(ready.length&&busy.every((r,i)=>r.ai.mode==='visit'&&!r.ai.groupToken&&remaining[i]>0&&remaining[i]<=6500)
     &&ready.every(r=>stamp>=(r.ai.companionRendezvousAt||0)&&stamp>=(r.ai.companionWaitUntil||0))
     &&random()<(ready.length===2?.68:.42)){
    const until=stamp+Math.min(7600,Math.max(...remaining)+3500);
    for(const r of ready){r.ai.companionWaitUntil=until;r.ai.companionRendezvousAt=stamp+42000;r.ai.nextThinkAt=Math.max(r.ai.nextThinkAt||0,until);}
   }
  }
  // Preferred two-person companions can briefly synchronize their schedules
  // instead of requiring both to happen to become idle on the same scan.
  // An independent cooldown limits rendezvous; no one is forced to wait
  // longer than one short activity, and group events retain priority.
  const duoReady=new Set();
  for(const names of companions?.PREFERRED_COMPANIONS||[]){
   if(names.length!==2||names.includes('ういっち'))continue;
   const group=names.map(name=>[...world.residents.values()].find(r=>r.name===name));
   if(!group.every(Boolean)||!group.every(r=>stamp>=(r.ai.companionDuoCooldownUntil||0))||Math.hypot(group[0].wx-group[1].wx,group[0].wy-group[1].wy)>650)continue;
   const ready=group.filter(r=>available.includes(r)),busy=group.filter(r=>!available.includes(r));
   if(ready.length===2){
    const friendship=Math.min(Number(group[0].relationships?.[group[1].id])||0,Number(group[1].relationships?.[group[0].id])||0);
    duoReady.add(group.map(r=>r.id).sort().join(':'));
    candidates.push({group,weight:6.5,chance:.84,friendship});continue;
   }
   if(ready.length!==1||busy.length!==1)continue;
   const a=ready[0],b=busy[0],remaining=(b.ai.activityUntil||0)-stamp;
   if(b.ai.mode==='visit'&&!b.ai.groupToken&&!b.ai.workplaceRole&&remaining>0&&remaining<=5500&&
      stamp>=(a.ai.companionRendezvousAt||0)&&stamp>=(a.ai.companionWaitUntil||0)&&random()<.72){
    const until=stamp+Math.min(7600,remaining+2500);
    a.ai.companionWaitUntil=until;a.ai.companionRendezvousAt=stamp+42000;a.ai.nextThinkAt=Math.max(a.ai.nextThinkAt||0,until);
   }
  }
  for(let i=0;i<idle.length;i++)for(let j=i+1;j<idle.length;j++){
   const a=idle[i],b=idle[j];
   if(duoReady.has([a.id,b.id].sort().join(':')))continue;
   if([a,b].some(r=>(r.ai.companionWaitUntil||0)>stamp&&!trioReady.has(r.id)))continue;
   const friendship=Math.min(Number(a.relationships?.[b.id])||0,Number(b.relationships?.[a.id])||0);
   const separation=Math.hypot(a.wx-b.wx,a.wy-b.wy);if(separation>(friendship<2?650:620))continue;
   // Existing named special action is independent from these preferences.
   if(friendship>=2&&separation<55&&[a.name,b.name].includes('ぶっち')&&[a.name,b.name].includes('たけっち'))continue;
   const ordinary=friendship<2?.30:.22+Math.min(.18,friendship*.025),preferred=prefers(a,b);
   candidates.push({group:[a,b],weight:preferred?3.5:1,chance:preferred?Math.min(.70,ordinary+.27):ordinary,friendship});
  }
  const ordered=companions?.weightedOrder(candidates,random)||candidates;
  for(const {group,chance,friendship} of ordered){
   if(random()>chance)continue;
   const trio=group.length===3;
   // Cafe's same-table sprite currently has exactly two authored seats.
   // The trio uses the already-supported three/four-place facilities instead.
   const venues=facilities().filter(f=>f.entrance&&!workplace(f)&&slotsFor(f).length>=group.length&&(!f.built||f.built.operational!==false)&&(!trio||trioVenue(f)))
    .map(f=>({f,score:(friendship<2&&(['cafe','onsen','wisteria','picnic','fountain','pond'].includes(f.id)||f.id.startsWith('bench'))?1.45:1)*Math.pow(group.reduce((n,r)=>n*facilityWeight(r,f),1),1/group.length)/(1+group.reduce((n,r)=>n+Math.hypot(r.wx-f.entrance.x,r.wy-f.entrance.y),0)/(425*group.length))*(0.8+random()*.4)}))
    .sort((x,y)=>y.score-x.score);
   for(const {f} of venues){
    if(!(trio?assignTrio(group,f,stamp):assignPair(group,f,stamp,'friend-outing')))continue;
    world.events=world.events||[];world.events.push({type:'friend-outing',action:'visit-together',residents:group.map(r=>r.id),facilityId:f.id,at:stamp});
    if(world.events.length>100)world.events.splice(0,world.events.length-100);
    world.socialEvents=(world.socialEvents||0)+1;return true;
   }
  }
  return false;
 }
 function ensure(r){
  r.wx=Number.isFinite(r.wx)?r.wx:Number(r.x||400)*8;
  r.wy=Number.isFinite(r.wy)?r.wy:Number(r.y||780)*10;
  r.ai=r.ai&&typeof r.ai==='object'?r.ai:{};
  const a=r.ai;a.mode=['idle','walk','follow','meeting','visit','queue','social','group-wait','group-arrived','group-retry','group-event'].includes(a.mode)?a.mode:'idle';
  a.needs=a.needs||{energy:65,joy:65,satiety:60};a.path=Array.isArray(a.path)?a.path:[];
  if(a.workplaceRole&&(!workplace(world.facilities.get(a.facilityId))||!['walk','queue','meeting','visit'].includes(a.mode)))clearWork(a);
  a.activityCounts=a.activityCounts||{};if(!Number.isFinite(a.recoveryAttempts))a.recoveryAttempts=0;
  if(!Number.isFinite(a.nextThinkAt))a.nextThinkAt=now()+random()*1200;
 }
 function applyVisitRecovery(r,facility){
  const n=r.ai.needs,id=facility?.id;
  if(id==='cafe'){if(r.ai.cafeOrder==='tea'){n.satiety=clamp(n.satiety+10);n.energy=clamp(n.energy+8);n.joy=clamp(n.joy+17);}else{n.satiety=clamp(n.satiety+38);n.joy=clamp(n.joy+9);}}
  else if(id==='onsen'){n.energy=clamp(n.energy+32);n.joy=clamp(n.joy+(r.ai.pairTripId?20:12));}
  else if(id?.startsWith('bench'))n.energy=clamp(n.energy+22);
  else if(['playground','carousel','ferris'].includes(id)){n.joy=clamp(n.joy+22);n.energy=clamp(n.energy-7);}
  else n.joy=clamp(n.joy+14);
  world.totalVisits=(world.totalVisits||0)+1;
 }
 function finishVisit(r,stamp){
  const a=r.ai,facility=world.facilities.get(a.facilityId);
  if(facility){
   const before={...a.needs};applyVisitRecovery(r,facility);
   if(['energy','joy','satiety'].some(k=>a.needs[k]>before[k]))a.lastGoodAt=stamp;
  }
  if(a.workplaceRole==='owner')a.workplaceNextOwnerAt=stamp+65000+random()*65000;
  if(a.workplaceRole==='guest')a.workplaceNextGuestAt=stamp+32000+random()*25000;
  resetToIdle(r,2300+random()*4200);
 }
 // A child with a designated guardian has no independent destination.
 // Follow the actual feet using the normal walkable-grid routes and the
 // same pedestrian clearance. Never teleport, overfill a room, or leave
 // a half-completed indoor doorway transition.
 function followMother(r,m,dt,stamp){
  const a=r.ai,b=m.ai||{},f=world.facilities.get(b.facilityId);
  if(a.groupToken||['group-wait','group-arrived','group-retry','group-event'].includes(a.mode))return false;
  if(a.dialogue&&stamp<a.dialogue.until){r.moving=false;return true;}
  if(a.mode==='visit'){
   if(a.inside||a.roomPlan||a.doorTransit||a.workplacePlan||a.facilityId===b.facilityId)return false;
   finishVisit(r,stamp);
  }
  if(a.mode==='walk'&&a.reserved&&a.facilityId===b.facilityId&&['walk','visit','meeting'].includes(b.mode))return false;
  if(!['follow','idle'].includes(a.mode))resetToIdle(r,0);
  a.mode='follow';a.activity='まゆっちと一緒';a.facilityId=null;a.targetFacility=null;a.reserved=false;
  // If mother is dining, bathing or visiting a facility, take an actual
  // free slot. If full, wait safely beside the entrance instead of clipping.
  if(f&&b.mode==='visit'&&!f.eventOnly&&b.activityUntil>stamp+7000&&stamp>=(a.followTryAt||0)){
   a.followTryAt=stamp+2200;
   const used=usedSlots(f,r);
   if(slotsFor(f).some((_,i)=>!used.has(i))&&Math.hypot(r.wx-m.wx,r.wy-m.wy)<85){
    if(assignRoute(r,f,workplace(f)?'guest':null)&&a.mode!=='queue')return true;
    if(a.mode==='queue')resetToIdle(r,0);
    a.mode='follow';a.activity='まゆっちと一緒';
   }
  }
  const p=contact(m,stamp)||m;
  const distance=Math.hypot(r.wx-p.wx,r.wy-p.wy);
  if(distance<=24){a.path=[];a.destination=null;r.moving=false;return true;}
  if(stamp>=(a.followReplanAt||0)){
   a.followReplanAt=stamp+700;
   let path=null,target=null;
   const baseAngle=Math.atan2(r.wy-p.wy,r.wx-p.wx);
   // Choose the closest accessible side. Ground contact and all other
   // residents are checked; no blocked approach is ever forced.
   for(const radius of [22,30,40,52]){for(const off of [0,.785,-.785,1.57,-1.57,2.355,-2.355,Math.PI]){
    const q={x:p.wx+Math.cos(baseAngle+off)*radius,y:p.wy+Math.sin(baseAngle+off)*radius};
    if(collision.isBlocked(q.x,q.y,7)||crowded(r,q.x,q.y,15))continue;
    const candidate=pathFor(r,q,true)||pathFor(r,q);
    if(candidate&&candidate.length){path=candidate;target=q;break;}
   }if(path)break;}
   if(path){a.path=path;a.destination=target;}else if(!a.path.length){r.moving=false;return true;}
  }
  const target=a.path[0];if(!target){r.moving=false;return true;}
  const dx=target.x-r.wx,dy=target.y-r.wy,d=Math.hypot(dx,dy);
  if(d<1.5){a.path.shift();r.moving=!!a.path.length;return true;}
  const step=Math.min(d,speed*Math.min(.08,Math.max(.001,dt))),nx=r.wx+dx/d*step,ny=r.wy+dy/d*step;
  if(!collision.isBlocked(nx,ny,7)&&!crowded(r,nx,ny)){
   window.GANISASU_CHARACTER_MOTION?.moved(a,nx-r.wx,ny-r.wy);
   r.wx=nx;r.wy=ny;r.moving=true;a.faceDir=Math.abs(dx)>Math.abs(dy)?(dx>=0?1:-1):(a.faceDir||1);
   a.walkFrame=(a.walkFrame||0)+dt*9;
  }else{a.path=[];a.destination=null;r.moving=false;a.followReplanAt=stamp+150;}
  return true;
 }
 function updateResident(r,dt,stamp){
  ensure(r);const a=r.ai,n=a.needs;
  // Needs slowly change during the whole daily life, not only while idling.
  // Rate is expressed per in-game minute so it tracks the existing clock.
  const gameMinutes=dt*5/60;
  n.energy=clamp(n.energy-gameMinutes*(a.mode==='walk'?.48:.28),18,100);
  n.joy=clamp(n.joy-gameMinutes*.16,18,100);
  n.satiety=clamp(n.satiety-gameMinutes*.42,18,100);
  if(['group-wait','group-arrived','group-retry','group-event'].includes(a.mode))return;
  if(recoverBlocked(r))return;
  const mother=motherFor(r);if(mother&&followMother(r,mother,dt,stamp))return;
  if(!mother&&a.mode==='follow')resetToIdle(r,0);
  // A brief greeting on a clear path preserves both existing route reservations.
  if(a.dialogue?.place==='passing'&&stamp<a.dialogue.until&&['walk','idle'].includes(a.mode)){r.moving=false;return;}
  if(['walk','meeting','visit','queue'].includes(a.mode)&&!world.facilities.has(a.facilityId)){resetToIdle(r,1000);return;}
  if(a.mode==='meeting'){
   if(isCompanionTrio(a)){trioMeeting(r,world.facilities.get(a.facilityId),stamp);return;}
   const peer=a.pairPeerId&&world.residents.get(String(a.pairPeerId)),facility=world.facilities.get(a.facilityId);
   if(peer&&peer.ai?.pairTripId===a.pairTripId&&peer.ai.mode==='meeting'){beginTogether(peer,r,facility,stamp);return;}
   if(!peer||peer.ai?.pairTripId!==a.pairTripId||peer.ai.mode!=='walk'||stamp>=(a.meetingUntil||0)){
    if(peer?.ai?.mode!=='visit'){a.pairTripId=null;a.pairPeerId=null;}
    startVisit(r,facility,stamp);
   }
   return;
  }
  if(a.mode==='walk'){
   if(a.groupToken&&stamp<(a.groupDepartAt||0)){r.moving=false;return;}
   // A walk that keeps taking a few steps backwards/forwards is still
   // stuck. Only substantial progress toward the destination resets this
   // watchdog, not successful tiny movements.
   const goal=a.destination,remaining=goal?Math.hypot(r.wx-goal.x,r.wy-goal.y):Infinity;
   if(!a.trafficProgress||stamp-(a.trafficProgress.lastAt||0)>1500||stamp<(a.trafficProgress.lastAt||0)||a.trafficProgress.x!==goal?.x||a.trafficProgress.y!==goal?.y||remaining<a.trafficProgress.remaining-16||Math.hypot(r.wx-a.trafficProgress.wx,r.wy-a.trafficProgress.wy)>55){
    a.trafficProgress={x:goal?.x,y:goal?.y,remaining,wx:r.wx,wy:r.wy,at:stamp};
   }
   // App suspension/reload is not pedestrian deadlock time.
   a.trafficProgress.lastAt=stamp;
   const lingering=stamp-a.trafficProgress.at>6500;
   if(lingering&&goal){
    if(a.groupToken&&groupEvents?.reassignStalled?.(r,stamp,alternativeGroupRoute))return;
    // A route can legitimately be blocked by an ordinary visitor; don't
    // hold the facility reservation forever, and don't teleport.
    if(stamp-a.trafficProgress.at>12500){
     if(a.groupToken){a.mode='group-retry';a.path=[];a.stalledAt=0;a.recoveryAttempts=0;r.moving=false;return;}
     resetToIdle(r,900+random()*1700);return;
    }
   }
   const target=a.path[0];
   if(!target){if(a.destination&&Math.hypot(r.wx-a.destination.x,r.wy-a.destination.y)>2){const route=pathFor(r,a.destination,true);if(route?.length){a.path=route;return;}if(a.groupToken){a.mode='group-retry';r.moving=false;return;}resetToIdle(r,600+random()*1600);return;}arrive(r,world.facilities.get(a.facilityId),stamp);return;}
   const dx=target.x-r.wx,dy=target.y-r.wy,d=Math.hypot(dx,dy);
   if(d<1.5){a.path.shift();r.moving=!!a.path.length;return;}
   const step=speed*Math.min(.08,Math.max(.001,dt)),nx=r.wx+dx/d*Math.min(step,d),ny=r.wy+dy/d*Math.min(step,d);
   const isCrowded=crowded(r,nx,ny);
   if(!collision.isBlocked(nx,ny,7)&&!isCrowded){
    window.GANISASU_CHARACTER_MOTION?.moved(a,nx-r.wx,ny-r.wy);
    r.wx=nx;r.wy=ny;a.stalledAt=0;a.recoveryAttempts=0;r.moving=true;
    a.faceDir=Math.abs(dx)>Math.abs(dy)?(dx>=0?1:-1):(a.faceDir||1);
    a.walkFrame=(a.walkFrame||0)+dt*9;
   }else{
    r.moving=false;a.stalledAt=a.stalledAt||stamp;
    if(stamp-a.stalledAt>450){
     // A group member may have been assigned a slot beyond a friend
     // already waiting at the steps. A spare reserved slot is a valid
     // rendezvous point, without relocating either resident instantly.
     if(isCrowded&&a.groupToken&&groupEvents?.reassignStalled?.(r,stamp,alternativeGroupRoute))return;
     const local=isCrowded?localRecovery(r):null;
     const route=local|| (a.destination?pathFor(r,a.destination,true):null);
     if(route?.length&&a.recoveryAttempts<5){a.path=route;a.recoveryAttempts=(a.recoveryAttempts||0)+1;a.stalledAt=stamp;}
     else if(a.groupToken){a.mode='group-retry';a.path=[];a.stalledAt=0;a.recoveryAttempts=0;r.moving=false;return;}else{resetToIdle(r,450+random()*1700);return;}
    }
   }
   return;
  }
  if(a.mode==='social'||a.mode==='queue')return;
  if(a.mode==='visit'){
   if(stamp>=(a.activityUntil||0)){finishVisit(r,stamp);return;}
   if(a.workplacePlan&&updateWorkVisit(r,stamp))return;
   if(a.roomPlan&&window.GANISASU_ROOM_TRAFFIC){
    const traffic=window.GANISASU_ROOM_TRAFFIC,type=world.facilities.get(a.facilityId)?.interior;
    if(stamp<a.roomPlan.startAt){a.inside=false;a.roomPending=true;return;}
    if(stamp>=traffic.endAt(a.roomPlan)){a.inside=false;a.roomPending=false;a.roomDone=true;a.roomWaiting=false;a.roomPhase='leave';a.roomProgress=1;return;}
    a.inside=true;a.roomPending=false;a.roomDone=false;
    Object.assign(a,traffic.phaseAt(type,traffic.progress(a.roomPlan,stamp)));
    a.roomWaiting=['enter','toPickup','toSeat','toBath','toRest','leave'].includes(a.roomPhase)&&traffic.waiting(a.roomPlan,stamp);return;
   }
   if(a.doorTransit){a.inside=stamp>=a.doorTransit.enterAt&&stamp<a.doorTransit.exitAt;return;}
   if(a.inside){const type=world.facilities.get(a.facilityId)?.interior;const phases=type==='cafe'?(window.GANISASU_CAFE_ROOM?.phases||[['order',2],['toPickup',2],['pickup',1],['toSeat',2],['sit',1],['eat',8],['leave',2]]):(window.GANISASU_ONSEN_ROOM?.phases||[['change',2],['toBath',2],['bath',10],['toRest',2],['rest',3],['milk',3],['leave',2]]);const total=phases.reduce((sum,p)=>sum+p[1],0);let progress=(stamp-(a.startedAt||stamp))/Math.max(1,(a.activityUntil||stamp)-(a.startedAt||stamp))*total;for(const [phase,weight] of phases){if(progress<weight){a.roomPhase=phase;a.roomProgress=clamp(progress/weight,0,1);break;}progress-=weight;}}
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
   const occupied=[...world.residents.values()].filter(r=>r.ai?.facilityId===facility.id&&r.ai.reserved!==false&&['walk','meeting','visit'].includes(r.ai.mode)).length;
   let open=Math.max(0,capacity-occupied);
   const queue=[...world.residents.values()].filter(r=>r.ai?.mode==='queue'&&r.ai.facilityId===facility.id).sort((a,b)=>(a.ai.queueSince||0)-(b.ai.queueSince||0));
   for(const resident of queue){
    if(stamp-(resident.ai.queueSince||stamp)>90000){resetToIdle(resident,3000);continue;}
    if(!open)continue;
    if(assignRoute(resident,facility)&&resident.ai.mode!=='queue')open--;
   }
  }
 }
 // UI entry is a real-world invitation, not a teleport. The owner can
 // safely change an ordinary outdoor route, but must finish a social event,
 // companion trip, or an existing indoor visit before returning.
 function ownerCanReturn(r){
  const a=r.ai||{};
  return !a.inside&&!a.dialogue&&!a.groupToken&&!a.pairTripId&&['idle','walk','queue'].includes(a.mode)&&!a.workplaceRole;
 }
 function guestCanRequest(r,f,owner,stamp){
  const a=r.ai||{};
  if(motherFor(r)||r===owner||r.name===ownerName(f)||a.mode!=='idle'||a.inside||a.dialogue||a.groupToken||a.reserved||a.pairTripId||stamp<(a.workplaceNextGuestAt||0))return false;
  const pending=groupEvents?.getState?.()?.pending;
  if(pending?.residents?.includes(String(r.id)))return false;
  const own=observedWorkplace&&world.facilities.get(observedWorkplace);
  return !own||r.name!==ownerName(own);
 }
 function updateWorkplaces(stamp=now(),force=false){
  if(!force&&stamp<nextWorkScan)return;
  nextWorkScan=stamp+700;
  if(observedWorkplace&&!workplace(world.facilities.get(observedWorkplace)))observedWorkplace=null;
  const group=groupEvents?.getState?.(),pending=group?.pending,active=group?.active;
  const gathering=new Set(pending?.residents||[]);
  const all=facilities().filter(f=>workplace(f)&&f.built.operational!==false);
  all.sort((a,b)=>Number(b.id===observedWorkplace)-Number(a.id===observedWorkplace));
  for(const f of all){
   const observed=f.id===observedWorkplace,owner=ownerFor(f);
   if(!owner){
    // A legacy building without a currently present proprietor is closed.
    for(const r of workGuests(f))if(r.ai.mode!=='visit')resetToIdle(r,1300);
    continue;
   }
   ensure(owner);
   const a=owner.ai;
   // A reserved cast must finish its existing shift, not keep working
   // indefinitely just because the player is viewing the room. A live
   // pizza party has exclusive use of that workplace until it ends.
   const pizzaAtThis=e=>e?.ruleId==='pizzaParty'&&(e.venueId===f.id||!e.venueId&&f.built?.type==='gameCorner');
   if(pizzaAtThis(active)||pizzaAtThis(pending)&&pending.stage==='travel')continue;
   const waitingForGroup=gathering.has(String(owner.id))||pizzaAtThis(pending);
   const keepObserved=observed&&!waitingForGroup;
   if(!Number.isFinite(a.workplaceNextOwnerAt))a.workplaceNextOwnerAt=stamp+70000+random()*65000;
   if(!waitingForGroup&&!workBusy(owner,f)&&ownerCanReturn(owner)&&(keepObserved||a.mode==='idle'&&stamp>=a.workplaceNextOwnerAt)){
    if(assignRoute(owner,f,'owner')){nextGuestAt.set(f.id,stamp+3500+random()*5000);continue;}
   }
   if(!workBusy(owner,f)||a.workplaceRole!=='owner'||!a.workplacePlan)continue;
   const p=a.workplacePlan,guests=workGuests(f);
   // Do not leave whilst an invited customer is still approaching or in the
   // shop. While the observer stays, keep the shift open without infinity.
   const latestGuest=Math.max(0,...guests.map(r=>r.ai.workplacePlan?r.ai.activityUntil+1000:stamp+13000));
   if(keepObserved||guests.length)extendWorkShift(owner,f,Math.max(keepObserved?stamp+12000:0,latestGuest),stamp);
   if(waitingForGroup||stamp<p.enterEnd||stamp>=p.leaveAt||a.roomPhase!=='work'||a.workplaceClosing||guests.length||stamp<(nextGuestAt.get(f.id)||0))continue;
   if(!keepObserved&&p.leaveAt-stamp<16000)continue;
   const candidates=[...world.residents.values()].filter(r=>guestCanRequest(r,f,owner,stamp))
    .sort((a,b)=>Math.hypot(a.wx-f.entrance.x,a.wy-f.entrance.y)-Math.hypot(b.wx-f.entrance.x,b.wy-f.entrance.y));
   let success=false;
   for(const guest of candidates){if(assignRoute(guest,f,'guest')){success=true;break;}}
   nextGuestAt.set(f.id,stamp+(success?22000+random()*17000:2600));
   if(success)extendWorkShift(owner,f,stamp+16000,stamp);
  }
  for(const id of nextGuestAt.keys())if(!world.facilities.has(id))nextGuestAt.delete(id);
 }
 function openWorkplace(id,stamp=now()){
  id=String(id);const f=world.facilities.get(id);if(!workplace(f))return false;
  if(observedWorkplace&&observedWorkplace!==id)closeWorkplace(observedWorkplace);
  observedWorkplace=id;
  const owner=ownerFor(f);if(owner?.ai?.workplaceClosing)delete owner.ai.workplaceClosing;
  if(!nextGuestAt.has(id))nextGuestAt.set(id,stamp+3500);
  updateWorkplaces(stamp,true);return true;
 }
 function closeWorkplace(id=observedWorkplace){
  if(String(id)!==observedWorkplace)return false;
  const f=world.facilities.get(observedWorkplace),owner=f&&ownerFor(f);
  if(owner?.ai?.workplaceRole==='owner'&&owner.ai.facilityId===observedWorkplace)owner.ai.workplaceClosing=true;
  observedWorkplace=null;return true;
 }
 function releaseWorkplace(id){
  id=String(id);if(observedWorkplace===id)observedWorkplace=null;nextGuestAt.delete(id);
  let released=0;
  for(const r of world.residents.values())if(r.ai?.facilityId===id||r.ai?.targetFacility===id){resetToIdle(r,900+random()*800);released++;}
  return released;
 }
 function update(dt){
  const delta=Math.min(.08,Math.max(.001,Number(dt)||.016)),stamp=now();
  world.clock.minutes+=delta*5/60;if(world.clock.minutes>=1440){world.clock.minutes%=1440;world.clock.day=(world.clock.day||1)+1;}
  updateWorkplaces(stamp);
  groupEvents?.update(stamp);
  const events=interactions?.update(stamp)||[];
  // A pair event can reserve two actual places and move the friends toward the onsen.
  // If it is full or a route cannot be found, the original social animation still happens.
  for(const event of events){if(event.ruleId!=='butchi_takecchi_sauna'||event.deferTrip)continue;const f=world.facilities.get('onsen');if(!f)continue;
   const pair=event.residents.map(id=>world.residents.get(String(id))).filter(Boolean);if(pair.length!==2)continue;
   if(!assignPair(pair,f,stamp,event.ruleId))continue;

  }
  friendOuting(stamp);
  for(const resident of world.residents.values())updateResident(resident,delta,stamp);
  // Special pair invitations are two spoken turns. Once both have finished
  // the reservation and route still use the existing atomic pair machinery.
  const finished=interactions?.finish(stamp)||[];
  for(const event of finished){
   if(event.ruleId!=='butchi_takecchi_sauna')continue;
   const f=world.facilities.get('onsen'),pair=event.residents.map(id=>world.residents.get(String(id))).filter(Boolean);
   if(f&&pair.length===2&&pair.every(r=>r.ai.mode==='idle'))assignPair(pair,f,stamp,event.ruleId);
  }
  updateQueues(stamp);
 }
 return {update,ensure,contact,assignRoute,assignPair,resetToIdle,chooseFacility,facilityWeight,updateQueues,startVisit,chooseCafeOrder,openWorkplace,closeWorkplace,releaseWorkplace,ownerFor};
}
window.GANISASU_BOX_SIMULATION={create};
})();