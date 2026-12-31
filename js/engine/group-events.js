/* Optional acquaintance group outings. All listed residents are necessary.
 * A short preparation window lets a current outing finish without cancelling
 * another activity; each outing is saved. Physical play finds compatible shared space. */
(()=>{
'use strict';
const ALL_NAMES=Object.freeze(['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','とりごん','ひかりん','つむごん','いおっち','くろっち','ういっち']);
const RULES=Object.freeze([
 {id:'benchpress',requires:['flat'],title:'筋トレ（ベンチプレス）',icon:'🏋️',names:['ぶっち','たけっち','けつっち'],description:'交代でベンチプレス。仲間がそばで見守る！'},
 {id:'golf',requires:['grass'],title:'ゴルフ',icon:'⛳',names:['けつっち','かずきっち'],description:'順番にショット。ナイスショットを見届けよう！'},
 {id:'sushi',requires:['table'],title:'回転寿司',icon:'🍣',names:['まゆっち','だいっち','つむごん'],description:'３人でお寿司を選んで、おいしい時間。'},
 {id:'stream',requires:['gather'],title:'YouTube配信のマネ',icon:'🎥',names:['たけっち','おふうっち'],description:'ふたりで配信ごっこ。カメラに向かっておしゃべり！'},
 {id:'retroGame',requires:['flat','gather'],title:'みんなでスーパードンキーコング',icon:'🎮',names:ALL_NAMES,large:true,description:'全員集合。順番に遊んで、みんなで応援！'},
 {id:'pokemonWalk',requires:['grass'],title:'ポケモンGO',icon:'📱',names:['かずきっち','けつっち'],description:'スマホを片手に一緒に探索！'},
 {id:'blocks',requires:['flat','gather'],title:'積み木遊び',icon:'🧱',names:['いおっち','つむごん'],description:'積み木を高く積めるかな？'},
 {id:'pizzaParty',requires:[],title:'みんなでピザ作り',icon:'🍕',names:['まゆっち','だいっち','けつっち','たけっち','かずきっち','おふうっち'],large:true,workplace:true,description:'だいっちのお店でみんなで焼きたてピザ！'},
 {id:'soccer',requires:['grass'],title:'サッカー',icon:'⚽',names:['けつっち','たけっち'],description:'芝生の広場でパスを交換！'},
 {id:'tennis',requires:['grass'],title:'テニス',icon:'🎾',names:['かずきっち','とりごん','ととっち','くろっち'],description:'4人でダブルスのラリーを楽しもう！'}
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
 if(rule.workplace)return !!(f.workplace&&f.built&&f.built.operational!==false&&f.owner==='だいっち'&&['game','pizza'].includes(f.interior));
 if(Array.isArray(f.capabilities))return f.eventOnly&&rule.requires.every(c=>f.capabilities.includes(c))&&(rule.large||(f.slots?.length||0)>=rule.names.length);
 return f.groupVenueRule===id;
}
function venuesFor(world,id){return [...(world.facilities?.values?.()||[])].filter(f=>venueMatches(f,id));}
function create({world,collision,now=()=>Date.now(),interval=1000,grace=12000,waitLimit=45000,duration=24000,cooldown=240000,betweenEvents=50000,retryDelay=18000,physical=false,travelLimit=85000}={}){
 if(!world?.residents)throw new TypeError('Group events require a resident world');
 let lastScan=-Infinity,routePlanner=null;
 // Larger events use additional real waiting points around the venue.
 // Keep authored slots & terrain intact. Save the exact runtime positions
 // on the pending event so a reload never changes a traveller's target.
 function waitingPoints(f,id){
  const rule=byId(id),door=rule?.workplace?window.GANISASU_OUTDOOR_ACTIVITY?.doorway?.(world,f):null;
  // Keep the narrow door and its approach lane free of stationary friends.
  const clearDoor=pt=>!door||Math.abs(pt.x-door.x)>=25||pt.y<door.y-16||pt.y>door.approachY+18;
  const points=(f.slots||[]).filter(clearDoor).map(q=>({...q}));
  if(!rule?.large)return points;
  const safe=pt=>clearDoor(pt)&&Number.isFinite(pt.x)&&Number.isFinite(pt.y)&&!collision?.isBlocked?.(pt.x,pt.y,7)&&points.every(q=>Math.hypot(pt.x-q.x,pt.y-q.y)>=24);
  const a=f.entrance;
  for(const dy of [0,25,50,75,-25,-50,100,-75])for(const dx of [0,-28,28,-56,56,-84,84,-112,112,-140,140]){
   const pt={x:a.x+dx,y:a.y+dy};if(safe(pt))points.push(pt);
   if(points.length>=rule.names.length+10)return points;
  }
  return points;
 }
 const venueFor=(id,selected=null)=>selected?venuesFor(world,id).find(f=>f.id===selected)||null:venuesFor(world,id)[0]||null;
 function suitableVenues(id,actors){
  const recent=world.metadata?.groupOutings?.history?.slice(0,3)||[];
  // Prefer a nearby compatible space, but spread activity around the town
  // instead of repeatedly using the first square beside the south gate.
  const cost=f=>actors.reduce((sum,r)=>sum+Math.hypot(r.wx-f.entrance.x,r.wy-f.entrance.y),0)+actors.length*recent.reduce((sum,e,i)=>sum+(e.venueId===f.id?430/(i+1):0),0);
  return venuesFor(world,id).filter(f=>f.entrance&&waitingPoints(f,id).length>=actors.length).sort((a,b)=>cost(a)-cost(b)||String(a.id).localeCompare(String(b.id)));
 }
 const getMeta=(stamp=now())=>{
  world.metadata=world.metadata||{};
  let m=world.metadata.groupOutings;
  if(m?.version!==1||!Array.isArray(m.history))m=world.metadata.groupOutings={version:1,sequence:0,nextAt:stamp+grace,pending:null,active:null,last:{},tried:{},history:[]};
  if(!m.last||typeof m.last!=='object')m.last={};if(!m.tried||typeof m.tried!=='object')m.tried={};
  return m;
 };
 const people=()=>[...world.residents.values()];
 function ready(r){
  if(!(['idle','follow'].includes(r?.ai?.mode)&&!r.ai.inside&&!r.ai.dialogue&&!r.ai.reserved&&!r.ai.pairTripId&&!collision?.isBlocked?.(r.wx,r.wy,7)))return false;
  // Do not freeze the little follower at its spawn point when an all-cast
  // gathering starts. It must physically join Mayu first; a mother who
  // has already reserved the gathering waits for the child as well.
  if(r.name==='ういっち'){
   const g=people().find(q=>q.name==='まゆっち');
   if(g&&(!['idle','group-wait'].includes(g.ai?.mode)||Math.hypot(r.wx-g.wx,r.wy-g.wy)>42))return false;
  }
  return true;
 }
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
  a.mode='idle';a.activity=null;a.groupToken=null;a.groupRuleId=null;a.groupAwayAt=null;a.groupDepartAt=null;a.groupArrivedAt=null;a.groupSlotChangedAt=null;a.trafficProgress=null;a.slotIndex=null;a.activityUntil=0;a.bubble='';a.bubbleUntil=0;a.nextThinkAt=stamp+1500;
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
  const p=m.pending;if(p)for(const r of people())if(r.ai?.groupToken===p.id)release(r,stamp,!!p.entryStarted);
  if(p)m.tried[p.ruleId]=stamp;m.pending=null;m.nextAt=stamp+retryDelay;
 }
 function installGroupRoute(r,i,target,path,venue,stamp,delay=0){
  const a=r.ai;Object.assign(a,{mode:path.length?'walk':'group-arrived',activity:'group-outing',facilityId:venue.id,targetFacility:venue.id,slotIndex:i,destination:{...target},path,reserved:true,inside:false,dialogue:null,roomPlan:null,doorTransit:null,roomPending:false,roomDone:false,roomWaiting:false,recoveryAttempts:0,stalledAt:0,trafficProgress:null,pairTripId:null,pairPeerId:null,meetingUntil:0,sharedSeat:null,cafeOrder:null,groupDepartAt:stamp+delay,groupArrivedAt:path.length?null:stamp,bubble:'♪',bubbleUntil:stamp+3000});r.moving=false;
 }
 // Each physical waiting point is reserved independently of the cast's
 // scripted roles. If the assigned approach is blocked, a traveller can
 // use an unclaimed spot instead; the cast stays the same and the event
 // still starts only after each actor has actually walked to a slot.
 function reassignStalled(r,stamp,plan){
  const p=getMeta(stamp).pending,a=r.ai;
  if(!p||p.stage!=='travel'||p.entryActor===String(r.id)||a.groupToken!==p.id||a.groupSlotChangedAt!=null&&stamp-a.groupSlotChangedAt<2500)return false;
  const f=venueFor(p.ruleId,p.venueId),actors=resolve(p);
  if(!f||!actors||Math.hypot(r.wx-f.entrance.x,r.wy-f.entrance.y)>(byId(p.ruleId)?.large?215:155))return false;
  const reserved=new Set(actors.filter(o=>o!==r).map(o=>o.ai.slotIndex));
  const candidates=(p.targets||f.slots).map((target,i)=>({i,target})).filter(q=>q.i!==a.slotIndex&&!reserved.has(q.i))
   .sort((q,v)=>Math.hypot(r.wx-q.target.x,r.wy-q.target.y)-Math.hypot(r.wx-v.target.x,r.wy-v.target.y));
  for(const q of candidates){
   if(people().some(o=>o!==r&&!o.ai?.inside&&o.ai?.mode!=='group-event'&&Math.hypot(o.wx-q.target.x,o.wy-q.target.y)<15))continue;
   const path=plan(r,q.target);if(!path?.length)continue;
   installGroupRoute(r,q.i,q.target,path,f,stamp);r.ai.groupSlotChangedAt=stamp;return true;
  }
  return false;
 }
 function planTravel(m,p,actors,stamp){
  let venue=null,plans=null,targets=null;
  const rule=byId(p.ruleId);
  if(routePlanner)for(const candidate of suitableVenues(p.ruleId,actors)){
   const points=waitingPoints(candidate,p.ruleId),taken=new Set();
   let routes;
   if(rule.large){
    // A distributed cast must not funnel into the same four slots. Give
    // every actor an accessible unique point and keep extra recovery spots.
    routes=actors.map(r=>{
     const choices=points.map((target,i)=>({target,i,d:Math.hypot(r.wx-target.x,r.wy-target.y)})).filter(q=>!taken.has(q.i)).sort((a,b)=>a.d-b.d);
     for(const q of choices){const path=routePlanner(r,q.target);if(Array.isArray(path)){taken.add(q.i);return {r,i:q.i,target:q.target,path};}}
     return {r,path:null};
    });
   }else routes=actors.map((r,i)=>{const target=points[i];return {r,i,target,path:routePlanner(r,target)};});
   if(routes.every(q=>q.target&&Array.isArray(q.path))){venue=candidate;plans=routes;targets=points;break;}
  }
  // Reserve a shared space only after every route succeeds. If a suitable
  // place is inaccessible, try another instead of fixing the rule to one site.
  if(!venue||!plans){cancelPending(m,stamp);return null;}
  p.stage='travel';p.venueId=venue.id;p.deadline=stamp+(rule.large?travelLimit+55000:travelLimit);
  if(rule.large)p.targets=targets;
  const delayFor=(q,i)=>i*(rule.large?1350:950);
  // A rare tardy member actually walks the same route, starting later.
  const dialogue=window.GANISASU_DIALOGUE,late=plans.find(q=>q.r.name==='かずきっち');
  const length=q=>{let d=0,x=q.r.wx,y=q.r.wy;for(const point of q.path){d+=Math.hypot(point.x-x,point.y-y);x=point.x;y=point.y;}return d;};
  let lateDelay=0;
  if(late&&plans.length>1&&late.path.length&&m.sequence%3===1&&dialogue?.canLateArrival?.(world,late.r,stamp)){
   lateDelay=Math.max(3200,Math.max(...plans.filter(q=>q!==late).map((q,i)=>length(q)/58*1000+delayFor(q,i)))-length(late)/58*1000+3800);
   lateDelay=Math.min(28000,lateDelay);p.lateResidentId=String(late.r.id);
  }
  for(let i=0;i<plans.length;i++){const q=plans[i];installGroupRoute(q.r,q.i,q.target,q.path,venue,stamp,q===late&&lateDelay?lateDelay:delayFor(q,i));}
  world.revision=(world.revision||0)+1;
  if(actors.every(r=>r.ai.mode==='group-arrived'))return beginArrived(m,p,actors,stamp);
  return null;
 }
 function beginArrived(m,p,actors,stamp){
  if(p.lateSpeechUntil&&stamp<p.lateSpeechUntil)return null;
  if(p.entryStarted)return enterPizza(m,p,actors,stamp);
  if(p.lateSpeechUntil)return afterRendezvous(m,p,actors,stamp);
  const late=actors.find(r=>String(r.id)===p.lateResidentId);
  if(late&&Number.isFinite(late.ai.groupArrivedAt)&&actors.filter(r=>r!==late).every(r=>Number.isFinite(r.ai.groupArrivedAt)&&late.ai.groupArrivedAt-r.ai.groupArrivedAt>=1200)){
   const length=window.GANISASU_DIALOGUE?.lateArrival?.(world,late,stamp)||0;
   if(length>0){p.lateSpeechUntil=stamp+length;p.deadline=Math.max(p.deadline,p.lateSpeechUntil+2000);return null;}
  }
  return afterRendezvous(m,p,actors,stamp);
 }
 function afterRendezvous(m,p,actors,stamp){
  if(p.ruleId!=='pizzaParty'||!physical)return begin(m,p,actors,stamp);
  p.entryStarted=true;p.entryActor=null;p.entryReturn=Object.fromEntries(actors.map(r=>[String(r.id),{x:r.wx,y:r.wy}]));
  p.deadline=Math.max(p.deadline,stamp+65000);
  return enterPizza(m,p,actors,stamp);
 }
 // Six friends enter the actual door one at a time. They cannot stand on
 // the same threshold until the preceding person is fully inside.
 function enterPizza(m,p,actors,stamp){
  const f=venueFor(p.ruleId,p.venueId),door=window.GANISASU_OUTDOOR_ACTIVITY?.doorway?.(world,f);
  if(!f||!door){cancelPending(m,stamp);return null;}
  const target={x:door.x,y:door.y},approach={x:door.x,y:door.approachY};
  // A general A* route to the doorway may repeatedly hit the side of the
  // building when approaching diagonally. Walk to the aligned apron first,
  // then straight through the authored gap. This also works after a reload.
  function entryPath(r){
   const path=routePlanner(r,approach);
   if(!Array.isArray(path))return null;
   for(let y=approach.y;y>=target.y;y-=3)if(collision?.isBlocked?.(target.x,y,7))return null;
   return [...path,target];
  }
  if(p.entryActor){
   const r=actors.find(q=>String(q.id)===p.entryActor);
   if(!r){cancelPending(m,stamp);return null;}
   if(r.ai.mode==='group-arrived'&&Math.hypot(r.wx-target.x,r.wy-target.y)<2){r.ai.inside=true;p.entryActor=null;}
   else if(r.ai.mode==='group-retry'||r.ai.mode==='idle'){
    const path=entryPath(r);if(path)installGroupRoute(r,r.ai.slotIndex,target,path,f,stamp);
    return null;
   }else return null;
  }
  if(actors.every(r=>r.ai.inside))return begin(m,p,actors,stamp);
  // Nearby cast members take the door first, keeping the path clear.
  const options=actors.filter(r=>!r.ai.inside&&r.ai.mode==='group-arrived').sort((a,b)=>Math.hypot(a.wx-target.x,a.wy-target.y)-Math.hypot(b.wx-target.x,b.wy-target.y));
  for(const r of options){
   const path=entryPath(r);if(!path)continue;
   p.entryActor=String(r.id);installGroupRoute(r,r.ai.slotIndex,target,path,f,stamp);return null;
  }
  return null;
 }
 function leavePizza(m,event,actors,stamp){
  event.exiting=true;
  const f=venueFor(event.ruleId,event.venueId),door=window.GANISASU_OUTDOOR_ACTIVITY?.doorway?.(world,f);
  if(!actors||!door){finish(m,stamp,false);return;}
  const waiting=actors.filter(r=>r.ai.groupToken===event.id&&r.ai.mode==='group-event');
  if(!waiting.length){finish(m,stamp,true);return;}
  if(stamp-event.until>35000){finish(m,stamp,true);return;}
  if(stamp<(event.nextExitAt||0))return;
  // Do not spawn a second pedestrian at an occupied portal.
  if(people().some(r=>!r.ai?.inside&&r.ai?.mode!=='group-event'&&Math.hypot(r.wx-door.x,r.wy-door.y)<16))return;
  for(const r of waiting){
   const wanted=event.entryReturn?.[String(r.id)],target=wanted||f.entrance;
   const path=routePlanner(r,target);if(!path)continue;
   release(r,stamp);Object.assign(r.ai,{mode:path.length?'walk':'idle',activity:'walk',path,destination:{...target},nextThinkAt:stamp+1500});r.moving=false;
   event.nextExitAt=stamp+1400;return;
  }
  // A newly blocked exit point cannot keep the event alive forever.
  if(stamp-event.until>28000)finish(m,stamp,true);
 }
 function startReady(m,p,actors,stamp){return physical?planTravel(m,p,actors,stamp):begin(m,p,actors,stamp);}
 function begin(m,p,actors,stamp){
  const rule=byId(p.ruleId),event={id:p.id,ruleId:rule.id,title:rule.title,names:[...rule.names],residents:actors.map(r=>String(r.id)),at:stamp,duration,until:stamp+duration,...(physical?{venueId:p.venueId}:{}),...(p.targets?{targets:p.targets}:{}),...(p.entryReturn?{entryReturn:p.entryReturn}:{}),day:world.clock?.day||1,minute:world.clock?.minutes||0};
  for(const r of actors){Object.assign(r.ai,{mode:'group-event',activity:'group-event',groupToken:event.id,groupRuleId:event.ruleId,groupAwayAt:stamp,inside:!!rule.workplace,activityUntil:event.until,bubble:'',bubbleUntil:0});r.moving=false;}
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
   const a=resolve(m.active);
   if(m.active.ruleId==='pizzaParty'&&physical&&a&&m.active.venueId&&venueFor(m.active.ruleId,m.active.venueId)&&(m.active.exiting||stamp>=m.active.until)){leavePizza(m,m.active,a,stamp);return null;}
   const valid=a&&a.every(r=>r.ai?.mode==='group-event'&&r.ai.groupToken===m.active.id);
   if(!valid||physical&&(!m.active.venueId||!venueFor(m.active.ruleId,m.active.venueId)))finish(m,stamp,false);
   else if(stamp>=m.active.until)finish(m,stamp,true);
   return null;
  }
  if(m.pending){
   const p=m.pending,actors=resolve(p);
   if(!actors||stamp>=p.deadline||physical&&!venueFor(p.ruleId,p.stage==='travel'?p.venueId:null)){cancelPending(m,stamp);return null;}
   if(p.stage==='travel'){
    // A big gathering uses the open-front hall. Once a member reaches a
    // legal waiting point, they step into its waiting area; later walkers
    // do not have to push through thirteen stationary residents.
    if(p.ruleId==='retroGame')for(const r of actors)if(r.ai.mode==='group-arrived'&&String(r.id)!==p.lateResidentId)r.ai.inside=true;
    if(p.entryStarted){enterPizza(m,p,actors,stamp);return null;}
    if(actors.some(r=>r.ai?.groupToken!==p.id||!['idle','walk','group-arrived','group-retry'].includes(r.ai?.mode))){cancelPending(m,stamp);return null;}
    const f=venueFor(p.ruleId,p.venueId);
    for(let i=0;i<actors.length;i++){const r=actors[i];if(['idle','group-retry'].includes(r.ai.mode)){
     // A blocked path may have returned this one traveller to idle.
     // Replan without abandoning friends already waiting at the venue.
     const slot=Number.isInteger(r.ai.slotIndex)?r.ai.slotIndex:i,target=(p.targets||f.slots)[slot],path=routePlanner(r,target);
     if(path)installGroupRoute(r,slot,target,path,f,stamp);else{r.ai.mode='group-retry';r.ai.facilityId=f.id;r.ai.nextThinkAt=p.deadline;}
    }}
    if(actors.some(r=>!['walk','group-arrived','group-retry'].includes(r.ai?.mode)||r.ai.facilityId!==p.venueId)){cancelPending(m,stamp);return null;}
    if(actors.every(r=>r.ai.mode==='group-arrived'))return beginArrived(m,p,actors,stamp);
    return null;
   }
   for(const r of actors)if(ready(r))hold(r,p,stamp);
   if(actors.every(r=>r.ai?.mode==='group-wait'&&r.ai.groupToken===p.id))return startReady(m,p,actors,stamp);
   return null;
  }
  if(stamp<m.nextAt)return null;
  const candidates=RULES.map(rule=>({rule,actors:select(rule)})).filter(({rule,actors})=>actors&&actors.some(ready)&&(!rule.workplace||!!venueFor(rule.id))&&(!physical||!!venueFor(rule.id))&&(!Number.isFinite(m.last[rule.id])||stamp-m.last[rule.id]>=cooldown)&&(!Number.isFinite(m.tried[rule.id])||stamp-m.tried[rule.id]>=retryDelay*2));
  candidates.sort((a,b)=>(m.last[a.rule.id]??-Infinity)-(m.last[b.rule.id]??-Infinity)||(physical?b.actors.filter(ready).length/b.actors.length-a.actors.filter(ready).length/a.actors.length:0)||(m.tried[a.rule.id]??-Infinity)-(m.tried[b.rule.id]??-Infinity));
  if(!candidates.length)return null;
  const {rule,actors}=candidates[0],p={id:rule.id+':'+stamp+':'+(++m.sequence),ruleId:rule.id,residents:actors.map(r=>String(r.id)),at:stamp,deadline:stamp+(physical?Math.max(waitLimit,rule.large?125000:60000):waitLimit)};m.pending=p;
  for(const r of actors)if(ready(r))hold(r,p,stamp);
  if(actors.every(r=>r.ai?.mode==='group-wait'&&r.ai.groupToken===p.id))return startReady(m,p,actors,stamp);
  return null;
 }
 return {update,reassignStalled,getState:()=>getMeta(now()),bindRouting:fn=>{routePlanner=fn;},eligible:()=>RULES.filter(r=>!!select(r)&&(!r.workplace||!!venueFor(r.id))).map(r=>r.id)};
}
window.GANISASU_GROUP_EVENTS={RULES,byId,venueMatches,venuesFor,streamLine,create};
})();
