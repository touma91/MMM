/* Optional acquaintance group outings. All listed residents are necessary.
 * A short preparation window lets a current outing finish without cancelling
 * another activity; each outing is saved. Physical play finds compatible shared space. */
(()=>{
'use strict';
const RULES=Object.freeze([
 {id:'benchpress',requires:['flat'],title:'筋トレ（ベンチプレス）',icon:'🏋️',names:['ぶっち','たけっち','けつっち'],description:'交代でベンチプレス。仲間がそばで見守る！'},
 {id:'golf',requires:['grass'],title:'ゴルフ',icon:'⛳',names:['けつっち','かずきっち'],description:'順番にショット。ナイスショットを見届けよう！'},
 {id:'sushi',requires:['table'],title:'回転寿司',icon:'🍣',names:['まゆっち','だいっち','つむごん'],description:'３人でお寿司を選んで、おいしい時間。'},
 {id:'stream',requires:['gather'],title:'YouTube配信のマネ',icon:'🎥',names:['たけっち','おふうっち'],description:'ふたりで配信ごっこ。カメラに向かっておしゃべり！'}
].map(r=>Object.freeze({...r,names:Object.freeze(r.names),requires:Object.freeze(r.requires)})));
const byId=id=>RULES.find(rule=>rule.id===id)||null;
// Exact player-authored lines: animation and current-event caption share
// one deterministic 4-second turn sequence. No event-history UI is added.
const STREAM_LINES=Object.freeze([
 Object.freeze({speaker:'たけっち',index:0,text:'ブンブンハローYouTube'}),
 Object.freeze({speaker:'おふうっち',index:1,text:'今日はおふうの不思議なダンジョン！'}),
 Object.freeze({speaker:'おふうっち',index:1,text:'キタコイル強い！'})
]);
function streamLine(event,elapsed){
 if(event?.ruleId!=='stream'||event.empty===true||!Number.isFinite(elapsed)||elapsed<0||elapsed>=(event.duration||24000))return null;
 return STREAM_LINES[Math.floor(elapsed/4000)%STREAM_LINES.length];
}
// A rule describes usable space, not a particular building. Legacy v52
// fixtures remain readable until migration; new spaces have capabilities.
function venueMatches(f,id){
 const rule=byId(id);if(!rule||!f||f.operational===false)return false;
 if(Array.isArray(f.capabilities))return f.eventOnly&&rule.requires.every(c=>f.capabilities.includes(c))&&(f.slots?.length||0)>=rule.names.length;
 return f.groupVenueRule===id;
}
function venuesFor(world,id){return [...world.facilities.values()].filter(f=>venueMatches(f,id));}
function create({world,collision,now=()=>Date.now(),interval=1000,grace=12000,waitLimit=45000,duration=24000,cooldown=240000,betweenEvents=50000,retryDelay=18000,physical=false,travelLimit=85000}={}){
 if(!world?.residents)throw new TypeError('Group events require a resident world');
 let lastScan=-Infinity,routePlanner=null;
 const venueFor=(id,selected=null)=>selected?venuesFor(world,id).find(f=>f.id===selected)||null:venuesFor(world,id)[0]||null;
 function suitableVenues(id,actors){
  const recent=world.metadata?.groupOutings?.history?.slice(0,3)||[];
  // Prefer a nearby compatible space, but spread activity around the town
  // instead of repeatedly using the first square beside the south gate.
  const cost=f=>actors.reduce((sum,r)=>sum+Math.hypot(r.wx-f.entrance.x,r.wy-f.entrance.y),0)+actors.length*recent.reduce((sum,e,i)=>sum+(e.venueId===f.id?430/(i+1):0),0);
  return venuesFor(world,id).filter(f=>f.entrance&&f.slots?.length>=actors.length).sort((a,b)=>cost(a)-cost(b)||String(a.id).localeCompare(String(b.id)));
 }
 const getMeta=(stamp=now())=>{
  world.metadata=world.metadata||{};
  let m=world.metadata.groupOutings;
  if(m?.version!==1||!Array.isArray(m.history))m=world.metadata.groupOutings={version:1,sequence:0,nextAt:stamp+grace,pending:null,active:null,last:{},tried:{},history:[]};
  if(!m.last||typeof m.last!=='object')m.last={};if(!m.tried||typeof m.tried!=='object')m.tried={};
  return m;
 };
 const people=()=>[...world.residents.values()];
 function ready(r){return !!(r?.ai?.mode==='idle'&&!r.ai.inside&&!r.ai.dialogue&&!r.ai.reserved&&!r.ai.pairTripId&&!collision?.isBlocked?.(r.wx,r.wy,7));}
 function select(rule){
  const selected=rule.names.map(name=>people().filter(r=>r.name===name).sort((a,b)=>Number(ready(b))-Number(ready(a))||String(a.id).localeCompare(String(b.id)))[0]);
  return selected.every(Boolean)&&new Set(selected.map(r=>String(r.id))).size===rule.names.length?selected:null;
 }
 function resolve(event){const rule=byId(event?.ruleId);if(!rule||!Array.isArray(event?.residents)||event.residents.length!==rule.names.length||new Set(event.residents).size!==rule.names.length)return null;
  const actors=event.residents.map(id=>world.residents.get(String(id)));
  return actors.every((r,i)=>r&&r.name===rule.names[i])?actors:null;
 }
 function release(r,stamp,returning=false){
  const a=r.ai;if(!a)return;
  a.mode='idle';a.activity=null;a.groupToken=null;a.groupRuleId=null;a.groupAwayAt=null;a.groupDepartAt=null;a.groupSlotChangedAt=null;a.trafficProgress=null;a.slotIndex=null;a.activityUntil=0;a.bubble='';a.bubbleUntil=0;a.nextThinkAt=stamp+1500;
  a.path=[];a.destination=null;a.facilityId=null;a.targetFacility=null;a.reserved=false;a.inside=false;r.moving=false;
  if(returning){
   a.groupReturnAt=stamp;
   // The saved departure point may now be occupied. Reappear on nearby
   // open ground rather than on top of a stationary visitor or a building.
   const original={x:r.wx,y:r.wy},valid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&!collision?.isBlocked?.(x,y,7)&&people().every(o=>o===r||o.ai?.inside||o.ai?.mode==='group-event'||Math.hypot(x-o.wx,y-o.wy)>=14);
   if(!valid(original.x,original.y)){
    outer:for(const distance of [16,24,34,48,64,80])for(let i=0;i<8;i++){
     const angle=i*Math.PI/4,x=Math.round(original.x+distance*Math.cos(angle)),y=Math.round(original.y+distance*Math.sin(angle));
     if(valid(x,y)){r.wx=x;r.wy=y;break outer;}
    }
   }
  }
 }
 function hold(r,p,stamp){
  const a=r.ai;a.mode='group-wait';a.activity='group-wait';a.groupToken=p.id;a.groupRuleId=p.ruleId;a.activityUntil=p.deadline;a.bubble='♪';a.bubbleUntil=stamp+2400;r.moving=false;
 }
 function cancelPending(m,stamp){
  const p=m.pending;if(p)for(const r of people())if(r.ai?.groupToken===p.id)release(r,stamp);
  if(p)m.tried[p.ruleId]=stamp;m.pending=null;m.nextAt=stamp+retryDelay;
 }
 function installGroupRoute(r,i,target,path,venue,stamp,delay=0){
  const a=r.ai;Object.assign(a,{mode:path.length?'walk':'group-arrived',activity:'group-outing',facilityId:venue.id,targetFacility:venue.id,slotIndex:i,destination:{...target},path,reserved:true,inside:false,dialogue:null,roomPlan:null,doorTransit:null,roomPending:false,roomDone:false,roomWaiting:false,recoveryAttempts:0,stalledAt:0,trafficProgress:null,pairTripId:null,pairPeerId:null,meetingUntil:0,sharedSeat:null,cafeOrder:null,groupDepartAt:stamp+delay,bubble:'♪',bubbleUntil:stamp+3000});r.moving=false;
 }
 // Each physical waiting point is reserved independently of the cast's
 // scripted roles. If the assigned approach is blocked, a traveller can
 // use an unclaimed spot instead; the cast stays the same and the event
 // still starts only after each actor has actually walked to a slot.
 function reassignStalled(r,stamp,plan){
  const p=getMeta(stamp).pending,a=r.ai;
  if(!p||p.stage!=='travel'||a.groupToken!==p.id||a.groupSlotChangedAt!=null&&stamp-a.groupSlotChangedAt<2500)return false;
  const f=venueFor(p.ruleId,p.venueId),actors=resolve(p);
  if(!f||!actors||Math.hypot(r.wx-f.entrance.x,r.wy-f.entrance.y)>155)return false;
  const reserved=new Set(actors.filter(o=>o!==r).map(o=>o.ai.slotIndex));
  const candidates=f.slots.map((target,i)=>({i,target})).filter(q=>q.i!==a.slotIndex&&!reserved.has(q.i))
   .sort((q,v)=>Math.hypot(r.wx-q.target.x,r.wy-q.target.y)-Math.hypot(r.wx-v.target.x,r.wy-v.target.y));
  for(const q of candidates){
   if(people().some(o=>o!==r&&!o.ai?.inside&&o.ai?.mode!=='group-event'&&Math.hypot(o.wx-q.target.x,o.wy-q.target.y)<15))continue;
   const path=plan(r,q.target);if(!path?.length)continue;
   installGroupRoute(r,q.i,q.target,path,f,stamp);r.ai.groupSlotChangedAt=stamp;return true;
  }
  return false;
 }
 function planTravel(m,p,actors,stamp){
  let venue=null,plans=null;
  if(routePlanner)for(const candidate of suitableVenues(p.ruleId,actors)){
   const routes=actors.map((r,i)=>{const target=candidate.slots[i];return {r,i,target,path:routePlanner(r,target)};});
   if(routes.every(q=>q.target&&Array.isArray(q.path))){venue=candidate;plans=routes;break;}
  }
  // Reserve a shared space only after every route succeeds. If a suitable
  // place is inaccessible, try another instead of fixing the rule to one site.
  if(!venue||!plans){cancelPending(m,stamp);return null;}
  p.stage='travel';p.venueId=venue.id;p.deadline=stamp+travelLimit;
  for(const q of plans)installGroupRoute(q.r,q.i,q.target,q.path,venue,stamp,q.i*950);
  world.revision=(world.revision||0)+1;
  if(actors.every(r=>r.ai.mode==='group-arrived'))return begin(m,p,actors,stamp);
  return null;
 }
 function startReady(m,p,actors,stamp){return physical?planTravel(m,p,actors,stamp):begin(m,p,actors,stamp);}
 function begin(m,p,actors,stamp){
  const rule=byId(p.ruleId),event={id:p.id,ruleId:rule.id,title:rule.title,names:[...rule.names],residents:actors.map(r=>String(r.id)),at:stamp,duration,until:stamp+duration,...(physical?{venueId:p.venueId}:{}),day:world.clock?.day||1,minute:world.clock?.minutes||0};
  for(const r of actors){Object.assign(r.ai,{mode:'group-event',activity:'group-event',groupToken:event.id,groupRuleId:event.ruleId,groupAwayAt:stamp,activityUntil:event.until,bubble:'',bubbleUntil:0});r.moving=false;}
  m.pending=null;m.active=event;world.revision=(world.revision||0)+1;return event;
 }
 function finish(m,stamp,completed){
  const event=m.active;if(!event)return;
  const actors=resolve(event);
  for(const r of people())if(r.ai?.mode==='group-event'&&r.ai.groupToken===event.id)release(r,stamp,true);
  if(completed&&actors){
   // Same relationship increment as a normal mutual conversation, once
   // per pair, without changing care/evolution or the player's resources.
   for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
    const a=actors[i],b=actors[j];a.relationships=a.relationships||{};b.relationships=b.relationships||{};
    a.relationships[b.id]=(Number(a.relationships[b.id])||0)+1;b.relationships[a.id]=(Number(b.relationships[a.id])||0)+1;
   }
   world.socialEvents=(world.socialEvents||0)+1;
   const saved={...event,completed:true,closedAt:stamp};m.history=[saved,...m.history.filter(e=>e.id!==event.id)].slice(0,8);m.last[event.ruleId]=stamp;
   world.events=world.events||[];world.events.push({type:'group-outing',ruleId:event.ruleId,residents:[...event.residents],at:event.at,duration:event.duration,closedAt:stamp});if(world.events.length>100)world.events.splice(0,world.events.length-100);
  }else m.tried[event.ruleId]=stamp;
  m.active=null;m.nextAt=stamp+betweenEvents;world.revision=(world.revision||0)+1;
 }
 function update(stamp=now()){
  const m=getMeta(stamp),gathering=!!m.pending&&m.pending.stage!=='travel';
  // Reserve an actor on their very first idle tick before a normal outing
  // claims them. Travel/path retries still run on the throttled interval.
  if(!gathering&&stamp-lastScan<interval&&stamp>=lastScan)return null;
  lastScan=stamp;
  // Recover orphaned runtime modes from an interrupted/older save. Only
  // release our own modes, never ordinary facility/route reservations.
  for(const r of people()){
   if(r.ai?.groupToken&&r.ai.mode!=='group-event'&&r.ai.groupToken!==m.pending?.id)release(r,stamp);
   if(r.ai?.mode==='group-event'&&r.ai.groupToken!==m.active?.id)release(r,stamp,true);
  }
  if(m.active){
   const a=resolve(m.active),valid=a&&a.every(r=>r.ai?.mode==='group-event'&&r.ai.groupToken===m.active.id);
   if(!valid||physical&&(!m.active.venueId||!venueFor(m.active.ruleId,m.active.venueId)))finish(m,stamp,false);
   else if(stamp>=m.active.until)finish(m,stamp,true);
   return null;
  }
  if(m.pending){
   const p=m.pending,actors=resolve(p);
   if(!actors||stamp>=p.deadline||physical&&!venueFor(p.ruleId,p.stage==='travel'?p.venueId:null)){cancelPending(m,stamp);return null;}
   if(p.stage==='travel'){
    if(actors.some(r=>r.ai?.groupToken!==p.id||!['idle','walk','group-arrived','group-retry'].includes(r.ai?.mode))){cancelPending(m,stamp);return null;}
    const f=venueFor(p.ruleId,p.venueId);
    for(let i=0;i<actors.length;i++){const r=actors[i];if(['idle','group-retry'].includes(r.ai.mode)){
     // A blocked path may have returned this one traveller to idle.
     // Replan without abandoning friends already waiting at the venue.
     const slot=Number.isInteger(r.ai.slotIndex)?r.ai.slotIndex:i,target=f.slots[slot],path=routePlanner(r,target);
     if(path)installGroupRoute(r,slot,target,path,f,stamp);else{r.ai.mode='group-retry';r.ai.facilityId=f.id;r.ai.nextThinkAt=p.deadline;}
    }}
    if(actors.some(r=>!['walk','group-arrived','group-retry'].includes(r.ai?.mode)||r.ai.facilityId!==p.venueId)){cancelPending(m,stamp);return null;}
    if(actors.every(r=>r.ai.mode==='group-arrived'))return begin(m,p,actors,stamp);
    return null;
   }
   for(const r of actors)if(ready(r))hold(r,p,stamp);
   if(actors.every(r=>r.ai?.mode==='group-wait'&&r.ai.groupToken===p.id))return startReady(m,p,actors,stamp);
   return null;
  }
  if(stamp<m.nextAt)return null;
  const candidates=RULES.map(rule=>({rule,actors:select(rule)})).filter(({rule,actors})=>actors&&actors.some(ready)&&(!physical||!!venueFor(rule.id))&&(!Number.isFinite(m.last[rule.id])||stamp-m.last[rule.id]>=cooldown)&&(!Number.isFinite(m.tried[rule.id])||stamp-m.tried[rule.id]>=retryDelay*2));
  candidates.sort((a,b)=>(m.last[a.rule.id]??-Infinity)-(m.last[b.rule.id]??-Infinity)||(physical?b.actors.filter(ready).length/b.actors.length-a.actors.filter(ready).length/a.actors.length:0)||(m.tried[a.rule.id]??-Infinity)-(m.tried[b.rule.id]??-Infinity));
  if(!candidates.length)return null;
  const {rule,actors}=candidates[0],p={id:rule.id+':'+stamp+':'+(++m.sequence),ruleId:rule.id,residents:actors.map(r=>String(r.id)),at:stamp,deadline:stamp+(physical?Math.max(waitLimit,60000):waitLimit)};m.pending=p;
  for(const r of actors)if(ready(r))hold(r,p,stamp);
  if(actors.every(r=>r.ai?.mode==='group-wait'&&r.ai.groupToken===p.id))return startReady(m,p,actors,stamp);
  return null;
 }
 return {update,reassignStalled,getState:()=>getMeta(now()),bindRouting:fn=>{routePlanner=fn;},eligible:()=>RULES.filter(r=>!!select(r)).map(r=>r.id)};
}
window.GANISASU_GROUP_EVENTS={RULES,byId,venueMatches,venuesFor,streamLine,create};
})();
