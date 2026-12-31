/* GANISASU BOX WORLD — resident conversations and named pair actions */
(()=>{
'use strict';
// Owner-defined soft companions: reusable social preference, not a new
// character trait, relationship score or exclusive relationship.
const PREFERRED_COMPANIONS=Object.freeze([
 Object.freeze(['まゆっち','だいっち','つむごん']),
 Object.freeze(['おふうっち','たけっち']),
 Object.freeze(['かずきっち','あさかっち']),
 Object.freeze(['ととっち','いおっち']),
 Object.freeze(['とりごん','ひかりん']),
 Object.freeze(['まゆっち','ういっち'])
]);
function prefers(a,b){return !!(a&&b&&a.name!==b.name&&PREFERRED_COMPANIONS.some(g=>g.includes(a.name)&&g.includes(b.name)));}
function weightedOrder(candidates,random){
 if(!candidates.some(c=>c.weight>1))return candidates;
 return candidates.map(c=>({...c,rank:-Math.log(Math.max(1e-12,Math.min(1-1e-12,random())))/c.weight})).sort((a,b)=>a.rank-b.rank);
}
const DEFAULT_PAIR_RULES=[
 {id:'butchi_takecchi_sauna',names:['ぶっち','たけっち'],action:'sauna',bubble:'♨️',duration:8500,cooldown:45000}
];
function create(options={}){
 const {world,collision}=options,now=options.now||(()=>Date.now()),wallNow=options.wallNow||(()=>Date.now()),random=options.random||Math.random;
 const interval=Number(options.interval)||1200,distance=Number(options.distance)||66,duration=Number(options.duration)||6500,cooldown=Number(options.cooldown)||18000;
 const rules=(options.pairRules||DEFAULT_PAIR_RULES).map(rule=>({...rule,names:[...(rule.names||[])].sort()}));
 let lastScan=-Infinity;
 function checkUnlocks(stamp){
  const residents=[...world.residents.values()],names=new Set(residents.map(r=>r.name));world.metadata=world.metadata||{};
  const unlocked=Array.isArray(world.metadata.unlockedEggs)?world.metadata.unlockedEggs:(world.metadata.unlockedEggs=[]);
  // Model-only tests may omit the UI catalog; retain the same two rules.
  let added=window.GANISASU_ROSTER?.unlockHidden?.(residents,unlocked);
  if(!added){added=[];for(const [name,requires] of [['つむごん',['だいっち','まゆっち']],['いおっち',['ととっち']],['ういっち',['いおっち','つむごん']]])if(!unlocked.includes(name)&&requires.every(n=>names.has(n))){unlocked.push(name);added.push({name});}}
  if(!added.length)return false;world.events=world.events||[];
  for(const e of added)world.events.push({type:'egg-unlock',egg:e.name,at:stamp});
  if(world.events.length>100)world.events.splice(0,world.events.length-100);
  return true;
 }
 function findRule(a,b){
  const names=[String(a.name||''),String(b.name||'')].sort();
  return rules.find(rule=>rule.names.length===2&&rule.names[0]===names[0]&&rule.names[1]===names[1])||null;
 }
 function appendEvent(event){
  world.events=world.events||[];world.events.push(event);
  if(world.events.length>100)world.events.splice(0,world.events.length-100);
  world.metadata=world.metadata||{};
  window.GANISASU_DIALOGUE?.recordGreeting?.(world,event);
  if(event.ruleId){
   world.metadata.pairEvents=world.metadata.pairEvents||{};
   world.metadata.pairEvents[event.ruleId]=(world.metadata.pairEvents[event.ruleId]||0)+1;
  }
 }
 function closeEnough(a,b,limit){
  return Math.hypot((a.wx??a.x??0)-(b.wx??b.x??0),(a.wy??a.y??0)-(b.wy??b.y??0))<limit;
 }
 function visibleGroundPair(a,b){
  if(!collision)return true;
  for(let n=1;n<5;n++){const t=n/5;if(collision.isBlocked(a.wx+(b.wx-a.wx)*t,a.wy+(b.wy-a.wy)*t,2))return false;}
  return true;
 }
 function sharedPlace(a,b,stamp,remaining=duration+500){
  const aa=a.ai,ba=b.ai;if(aa.mode!=='visit'||ba.mode!=='visit'||!aa.facilityId||aa.facilityId!==ba.facilityId)return null;
  if(Math.min(aa.activityUntil||0,ba.activityUntil||0)-stamp<remaining)return null;
  const id=aa.facilityId,f=world.facilities?.get(id);
  if(aa.inside&&ba.inside){
   const type=f?.interior,room=type==='cafe'?window.GANISASU_CAFE_ROOM:type==='onsen'?window.GANISASU_ONSEN_ROOM:null;
   if(!room)return null;
   const phases=type==='cafe'?['sit','eat']:['bath','rest','milk'];
   if(!phases.includes(aa.roomPhase)||!phases.includes(ba.roomPhase))return null;
   if(type==='onsen'&&(aa.roomPhase==='bath')!==(ba.roomPhase==='bath'))return null;
   if(type==='cafe'&&(!aa.sharedSeat||!ba.sharedSeat||aa.sharedSeat.slot!==ba.sharedSeat.slot))return null;
   // The pool is open water; all neighbouring authored bath positions
   // (including the far-right adjacent seats) are within speaking range.
   const pool=type==='onsen'&&aa.roomPhase==='bath',limit=pool?140:105;
   const pa=room.position(aa),pb=room.position(ba);
   if(!pa||!pb||!closeEnough(pa,pb,limit))return null;
   // Do not start a conversation immediately before one guest gets up;
   // check the immutable reserved phase timeline when it is available.
   const traffic=window.GANISASU_ROOM_TRAFFIC,allowed=type==='cafe'?['sit','eat']:pool?['bath']:['rest','milk'];
   if(remaining>0&&traffic&&[aa,ba].some(ai=>ai.roomPlan&&(stamp+remaining>=traffic.endAt(ai.roomPlan)||!allowed.includes(traffic.phaseAt(type,traffic.progress(ai.roomPlan,stamp+remaining)).roomPhase))))return null;
   return type==='cafe'?(aa.cafeOrder==='tea'&&ba.cafeOrder==='tea'?'tea':'meal'):aa.roomPhase==='bath'?'bath':'bath-rest';
  }
  if(aa.inside||ba.inside)return null;
  const place=id.startsWith('bench')?'rest':['picnic','pond','fountain','wisteria'].includes(id)?id:null;
  if(!place)return null;
  const p=(world.entities&&window.GANISASU_OUTDOOR_ACTIVITY?.projection(world,a,stamp))||a,q=(world.entities&&window.GANISASU_OUTDOOR_ACTIVITY?.projection(world,b,stamp))||b;
  if(['walk','climb','slide','mount','cabin'].includes(p.visualPose)||['walk','climb','slide','mount','cabin'].includes(q.visualPose)||!closeEnough(p,q,78))return null;
  // Two residents actually reach the same venue; never overwrite their own
  // reserved positions, room plan, visit duration, or companion reservation.
  return place;
 }
 function award(a,b){
  a.relationships=a.relationships||{};b.relationships=b.relationships||{};
  a.relationships[b.id]=(Number(a.relationships[b.id])||0)+1;b.relationships[a.id]=(Number(b.relationships[a.id])||0)+1;
  world.socialEvents=(world.socialEvents||0)+1;
 }
 function update(stamp=now()){
  if(stamp-lastScan<interval)return [];
  checkUnlocks(stamp);
  lastScan=stamp;const residents=[...world.residents.values()],events=[],dialogue=window.GANISASU_DIALOGUE,wallStamp=wallNow();
  const pairs=[];
  for(let i=0;i<residents.length;i++)for(let j=i+1;j<residents.length;j++){
   const a=residents[i],b=residents[j];
   // Preserve the named sauna invitation's existing opportunity and otherwise
   // sample companion pairs more often, without preventing other friendships.
   const named=findRule(a,b),weight=named?1:prefers(a,b)?2.1:1;
   pairs.push({a,b,weight});
  }
  for(const {a,b} of weightedOrder(pairs,random)){
   const aa=a.ai||{},ba=b.ai||{};
   if(aa.dialogue||ba.dialogue||aa.groupToken||ba.groupToken)continue;
   if(stamp<(aa.dialogueCooldownUntil||0)||stamp<(ba.dialogueCooldownUntil||0))continue;
   const idle=aa.mode==='idle'&&ba.mode==='idle'&&!aa.inside&&!ba.inside;
   const passing=!idle&&!aa.inside&&!ba.inside&&['walk','idle','follow'].includes(aa.mode)&&['walk','idle','follow'].includes(ba.mode)&&!aa.pairTripId&&!ba.pairTripId&&closeEnough(a,b,distance)&&visibleGroundPair(a,b);
   const place=idle?null:passing?'passing':sharedPlace(a,b,stamp);
   if(!idle&&!place)continue;
   if(idle&&(stamp<(aa.socialCooldownUntil||0)||stamp<(ba.socialCooldownUntil||0)))continue;
   if(idle&&(!closeEnough(a,b,distance)||!visibleGroundPair(a,b)))continue;
   // Named actions retain their original priority and reservation behaviour,
   // while these same friends can also have ordinary non-special chats.
   const possibleRule=(idle||passing)?findRule(a,b):null,rule=possibleRule&&random()<(possibleRule.chance??.12)?possibleRule:null;
   const friendship=Math.min(Number(a.relationships?.[b.id])||0,Number(b.relationships?.[a.id])||0);
   const social=Math.min(.12,Math.max(0,((Number(a.traits?.social)||0)+(Number(b.traits?.social)||0))*.006));
   const ordinaryChance=passing ? .66 : ['tea','bath','bath-rest'].includes(place)? .88 : place ? .75 : Math.min(.66,.39+social+Math.min(.10,friendship*.018));
   const chance=prefers(a,b)?Math.min(.96,ordinaryChance+.20):ordinaryChance;
   if(!rule&&random()>=chance)continue;
   const eventDuration=Number(rule?.duration)||(passing?Math.min(duration,5200):duration),until=stamp+eventDuration;
   const action=rule?.action||'chat',bubble=rule?.bubble||(rule?'✨':'💬');
   if(rule){
    const ctx=dialogue&&{...dialogue.context(a,b,world,null,stamp,wallStamp),action:rule.id},choice=ctx&&dialogue.choose(a,b,ctx,world.events||[],random);
    const speech=choice&&dialogue.build(choice,ctx,stamp,Math.min(eventDuration,5600)),end=speech?.until||until;
    [a,b].forEach((r,k)=>{
     // If they literally pass each other, they may change their own plans in
     // favour of the invited bath. Release the former independent reservation.
     if(passing){Object.assign(r.ai,{path:[],destination:null,facilityId:null,targetFacility:null,slotIndex:null,reserved:false,stalledAt:0,roomPlan:null,roomPending:false,roomDone:false,roomWaiting:false});}
     r.ai.mode='social';r.ai.activity=action;r.ai.specialAction=rule.id;
     r.ai.socialPeer=k?a.id:b.id;r.ai.activityUntil=end;r.ai.bubble=speech?'':bubble;r.ai.bubbleUntil=end;
     if(speech){r.ai.dialogue=speech;r.ai.faceDir=(k?a.wx:b.wx)>=r.wx?1:-1;window.GANISASU_CHARACTER_MOTION?.orient(r.ai,(k?a.wx:b.wx)-r.wx,(k?a.wy:b.wy)-r.wy);}
     r.ai.socialCooldownUntil=end+(Number(rule.cooldown)||cooldown);r.moving=false;});
    award(a,b);
    const event={type:'pair-action',ruleId:rule.id,action,residents:[a.id,b.id],at:stamp,duration:end-stamp,deferTrip:!!speech,day:ctx?.day,minute:ctx?.minute,realDate:ctx?.realDate,realMinute:ctx?.realMinute,realPeriod:ctx?.realPeriod,pairKey:ctx?.key,dialogueId:speech?.dialogueId,category:speech?.category,topic:speech?.topic,turns:speech?.turns};
    appendEvent(event);events.push(event);continue;
   }
   const ctx=dialogue?.context(a,b,world,place,stamp,wallStamp),choice=ctx&&dialogue.choose(a,b,ctx,world.events||[],random);
   const speech=choice&&dialogue.build(choice,ctx,stamp,eventDuration);
   [a,b].forEach((r,k)=>{
    if(idle){r.ai.mode='social';r.ai.activity='chat';r.ai.specialAction=null;r.ai.socialPeer=k?a.id:b.id;
      r.ai.activityUntil=until;r.moving=false;r.ai.faceDir=(k?a.wx:b.wx)>=r.wx?1:-1;window.GANISASU_CHARACTER_MOTION?.orient(r.ai,(k?a.wx:b.wx)-r.wx,(k?a.wy:b.wy)-r.wy);}
    if(passing){r.moving=false;r.ai.faceDir=(k?a.wx:b.wx)>=r.wx?1:-1;window.GANISASU_CHARACTER_MOTION?.orient(r.ai,(k?a.wx:b.wx)-r.wx,(k?a.wy:b.wy)-r.wy);}
    if(speech)r.ai.dialogue=speech;
    r.ai.bubble=speech?'':bubble;r.ai.bubbleUntil=until;
    // A finished chat needn't prevent an established pair outing, but the
    // same two residents should not restart a conversation immediately.
    r.ai.dialogueCooldownUntil=until+cooldown;if(idle)r.ai.socialCooldownUntil=until+cooldown;
   });
   award(a,b);
   const event={type:'conversation',ruleId:null,action,residents:[a.id,b.id],at:stamp,duration:eventDuration,day:ctx?.day,minute:ctx?.minute,realDate:ctx?.realDate,realMinute:ctx?.realMinute,realPeriod:ctx?.realPeriod,
    pairKey:ctx?.key,dialogueId:speech?.dialogueId,category:speech?.category,topic:speech?.topic,place:speech?.place,turns:speech?.turns};
   appendEvent(event);events.push(event);
  }
  return events;
 }
 function finish(stamp=now()){
  const deferred=[];
  for(const resident of world.residents.values()){
   const ai=resident.ai;if(!ai)continue;
   if(ai.dialogue){
    const d=ai.dialogue,peerId=d.turns?.find(t=>t.speakerId!==String(resident.id))?.speakerId;
    const peer=peerId&&world.residents.get(peerId),passing=d.place==='passing';
    const valid=peer?.ai?.dialogue?.id===d.id&&(passing?['walk','idle'].includes(ai.mode)&&['walk','idle'].includes(peer.ai.mode)&&closeEnough(resident,peer,distance)&&visibleGroundPair(resident,peer):['social','visit'].includes(ai.mode)&&['social','visit'].includes(peer.ai.mode)&&(!d.place||sharedPlace(resident,peer,stamp,0)===d.place));
    if(!valid||stamp>=d.until){
     const event=(world.events||[]).find(e=>['conversation','pair-action'].includes(e.type)&&e.pairKey===d.pairKey&&e.at===d.startAt);
     if(event&&!event.closedAt){
      event.closedAt=stamp;event.completed=stamp>=d.until&&valid;
      if(!event.completed)event.turns=event.turns?.filter(t=>t.startAt<=stamp)||[];
      if(event.completed&&d.action&&event.deferTrip)deferred.push({...event,deferTrip:false});
     }
     ai.dialogue=null;ai.bubble='';if(ai.mode==='social')ai.activityUntil=Math.min(ai.activityUntil||stamp,stamp);
    }
   }
   if(ai.mode!=='social'||stamp<(ai.activityUntil||0))continue;
   ai.mode='idle';ai.activity=null;ai.specialAction=null;ai.socialPeer=null;
   ai.bubble='';ai.dialogue=null;ai.nextThinkAt=stamp+3000;resident.moving=false;
  }
  return deferred;
 }
 function registerPairRule(rule){
  if(!rule?.id||!Array.isArray(rule.names)||rule.names.length!==2)throw new TypeError('Pair rule requires an id and exactly two resident names');
  const normalized={...rule,names:[...rule.names].map(String).sort()};
  const index=rules.findIndex(item=>item.id===normalized.id);
  if(index>=0)rules[index]=normalized;else rules.push(normalized);
  return normalized;
 }
 return {update,finish,registerPairRule,getRules:()=>rules.map(rule=>({...rule,names:[...rule.names]})),get lastScan(){return lastScan;}};
}
window.GANISASU_BOX_INTERACTIONS={create,DEFAULT_PAIR_RULES,PREFERRED_COMPANIONS,prefers,weightedOrder};
})();