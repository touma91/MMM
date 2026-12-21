/* GANISASU BOX WORLD — resident conversations and named pair actions */
(()=>{
'use strict';
const DEFAULT_PAIR_RULES=[
 {id:'butchi_takecchi_sauna',names:['ぶっち','たけっち'],action:'sauna',bubble:'♨️',duration:8500,cooldown:45000}
];
function create(options={}){
 const {world}=options,now=options.now||(()=>Date.now()),random=options.random||Math.random;
 const interval=Number(options.interval)||2600,distance=Number(options.distance)||55,duration=Number(options.duration)||6500,cooldown=Number(options.cooldown)||18000;
 const rules=(options.pairRules||DEFAULT_PAIR_RULES).map(rule=>({...rule,names:[...(rule.names||[])].sort()}));
 let lastScan=0;
 function checkUnlocks(stamp){const residents=[...world.residents.values()],names=new Set(residents.map(r=>r.name));world.metadata=world.metadata||{};const unlocked=world.metadata.unlockedEggs||(world.metadata.unlockedEggs=[]);if(names.has('だいっち')&&names.has('まゆっち')&&!unlocked.includes('つむごん')){unlocked.push('つむごん');world.events=world.events||[];world.events.push({type:'egg-unlock',egg:'つむごん',at:stamp});return true;}return false;}
 function findRule(a,b){
  const names=[String(a.name||''),String(b.name||'')].sort();
  return rules.find(rule=>rule.names.length===2&&rule.names[0]===names[0]&&rule.names[1]===names[1])||null;
 }
 function appendEvent(event){
  world.events=world.events||[];world.events.push(event);
  if(world.events.length>100)world.events.splice(0,world.events.length-100);
  world.metadata=world.metadata||{};
  if(event.ruleId){
   world.metadata.pairEvents=world.metadata.pairEvents||{};
   world.metadata.pairEvents[event.ruleId]=(world.metadata.pairEvents[event.ruleId]||0)+1;
  }
 }
 function update(stamp=now()){
  if(stamp-lastScan<interval)return [];
  checkUnlocks(stamp);
  lastScan=stamp;const residents=[...world.residents.values()],events=[];
  for(let i=0;i<residents.length;i++)for(let j=i+1;j<residents.length;j++){
   const a=residents[i],b=residents[j],aa=a.ai||{},ba=b.ai||{};
   if(aa.mode!=='idle'||ba.mode!=='idle'||aa.inside||ba.inside)continue;
   if(stamp<(aa.socialCooldownUntil||0)||stamp<(ba.socialCooldownUntil||0))continue;
   if(Math.hypot((a.wx||0)-(b.wx||0),(a.wy||0)-(b.wy||0))>=distance)continue;
   const rule=findRule(a,b);
   const friendship=Math.min(Number(a.relationships?.[b.id])||0,Number(b.relationships?.[a.id])||0);
   const social=Math.min(.18,Math.max(0,((Number(a.traits?.social)||0)+(Number(b.traits?.social)||0))*.008));
   const chance=rule?(rule.chance??.12):Math.min(.46,.18+social+Math.min(.10,friendship*.02));
   if(random()>=chance)continue;
   const eventDuration=Number(rule?.duration)||duration,until=stamp+eventDuration;
   const action=rule?.action||'chat',bubble=rule?.bubble||(rule?'✨':'💬');
   [a,b].forEach((r,k)=>{
    r.ai.mode='social';r.ai.activity=action;r.ai.specialAction=rule?.id||null;
    r.ai.socialPeer=k?a.id:b.id;r.ai.activityUntil=until;
    r.ai.bubble=bubble;r.ai.bubbleUntil=until;
    r.ai.socialCooldownUntil=until+(Number(rule?.cooldown)||cooldown);r.moving=false;
   });
   a.relationships=a.relationships||{};b.relationships=b.relationships||{};
   a.relationships[b.id]=(a.relationships[b.id]||0)+1;b.relationships[a.id]=(b.relationships[a.id]||0)+1;
   world.socialEvents=(world.socialEvents||0)+1;
   const event={type:rule?'pair-action':'conversation',ruleId:rule?.id||null,action,residents:[a.id,b.id],at:stamp,duration:eventDuration};
   appendEvent(event);events.push(event);
  }
  return events;
 }
 function finish(stamp=now()){
  for(const resident of world.residents.values()){
   const ai=resident.ai;if(ai?.mode!=='social'||stamp<(ai.activityUntil||0))continue;
   ai.mode='idle';ai.activity=null;ai.specialAction=null;ai.socialPeer=null;
   ai.bubble='';ai.nextThinkAt=stamp+3000;resident.moving=false;
  }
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
window.GANISASU_BOX_INTERACTIONS={create,DEFAULT_PAIR_RULES};
})();