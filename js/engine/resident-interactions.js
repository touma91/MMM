/* GANISASU BOX WORLD — resident-to-resident interactions */
(()=>{
'use strict';
function create(options={}){
 const {world}=options,now=options.now||(()=>Date.now()),random=options.random||Math.random;
 const interval=Number(options.interval)||2600,distance=Number(options.distance)||55,duration=Number(options.duration)||6500,cooldown=Number(options.cooldown)||18000;
 let lastScan=0;
 function update(stamp=now()){
  if(stamp-lastScan<interval)return [];
  lastScan=stamp;const residents=[...world.residents.values()],events=[];
  for(let i=0;i<residents.length;i++)for(let j=i+1;j<residents.length;j++){
   const a=residents[i],b=residents[j],aa=a.ai||{},ba=b.ai||{};
   if(aa.mode!=='idle'||ba.mode!=='idle'||aa.inside||ba.inside)continue;
   if(stamp<(aa.socialCooldownUntil||0)||stamp<(ba.socialCooldownUntil||0))continue;
   if(Math.hypot((a.wx||0)-(b.wx||0),(a.wy||0)-(b.wy||0))>=distance||random()>=.12)continue;
   const until=stamp+duration;
   [a,b].forEach((r,k)=>{
    r.ai.mode='social';r.ai.activity='chat';r.ai.socialPeer=k?a.id:b.id;
    r.ai.activityUntil=until;r.ai.bubble='💬';r.ai.bubbleUntil=until;
    r.ai.socialCooldownUntil=until+cooldown;r.moving=false;
   });
   a.relationships=a.relationships||{};b.relationships=b.relationships||{};
   a.relationships[b.id]=(a.relationships[b.id]||0)+1;b.relationships[a.id]=(b.relationships[a.id]||0)+1;
   world.socialEvents=(world.socialEvents||0)+1;
   const event={type:'conversation',residents:[a.id,b.id],at:stamp,duration};
   world.events=world.events||[];world.events.push(event);if(world.events.length>100)world.events.shift();
   events.push(event);
  }
  return events;
 }
 function finish(stamp=now()){
  for(const resident of world.residents.values()){
   const ai=resident.ai;if(ai?.mode!=='social'||stamp<(ai.activityUntil||0))continue;
   ai.mode='idle';ai.activity=null;ai.socialPeer=null;ai.bubble='';ai.nextThinkAt=stamp+3000;resident.moving=false;
  }
 }
 return {update,finish,get lastScan(){return lastScan;}};
}
window.GANISASU_BOX_INTERACTIONS={create};
})();