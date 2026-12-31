const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={},cx=vm.createContext({window:w,Math,Date});
for(const file of ['dialogue-catalog','character-motion','resident-interactions','outdoor-activity','interior-art','cafe-room','onsen-room'])vm.runInContext(fs.readFileSync('js/engine/'+file+'.js','utf8'),cx);
const D=w.GANISASU_DIALOGUE,make=(id,name,x,y)=>({id,name,wx:x,wy:y,x:1,y:1,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,satiety:80,joy:80}}});
const a=make('A','ぶっち',370,810),b=make('B','たけっち',410,810),world={residents:new Map([['A',a],['B',b]]),clock:{minutes:480,day:1},events:[],metadata:{},facilities:new Map()};
assert.equal(D.banks.common.length,14);assert.equal(D.banks.situational.length,39);assert.equal(D.banks.character.length,11);assert.equal(D.banks.pair.length,1);
assert(D.banks.character.flatMap(x=>x.lines.map(l=>l[1])).includes("ありがとーま"));assert(D.banks.character.flatMap(x=>x.lines.map(l=>l[1])).includes("おしごとおわったぞーい"));assert(D.banks.character.flatMap(x=>x.lines.map(l=>l[1])).includes("気づいたんや(笑)"));assert(D.banks.character.flatMap(x=>x.lines.map(l=>l[1])).includes("そんまほれな"));
let wallStamp=new Date(2026,11,30,8,0).getTime();const localCtx=(place=null)=>D.context(a,b,world,place,10000,wallStamp);
const first=D.choose(a,b,localCtx(),[],()=>.8);assert.equal(first.id,'morning');assert.equal(first.turns[0].text,'おはよう！');
assert.notEqual(first.turns[0].speakerId,first.turns[1].speakerId);
const system=w.GANISASU_BOX_INTERACTIONS.create({world,random:(()=>{let n=0;return ()=>n++?0.05:0.9;})(),wallNow:()=>wallStamp,interval:1});
const ev=system.update(10000)[0];assert.equal(ev.type,'conversation');assert.equal(ev.dialogueId,'morning');assert.equal(a.ai.mode,'social');assert.equal(b.ai.mode,'social');
assert.equal(a.relationships.B,1);assert.equal(b.relationships.A,1);
const speech=a.ai.dialogue;
for(const turn of speech.turns){
 const speaker=world.residents.get(turn.speakerId),other=speaker===a?b:a;
 assert.equal(D.activeLine(speaker,turn.startAt+1).text,turn.text);assert.equal(D.activeLine(other,turn.startAt+1),null);
 assert.equal(D.activeLine(JSON.parse(JSON.stringify(speaker)),turn.startAt+1).text,turn.text);
}
const mock={font:'',save(){},restore(){},measureText(t){return {width:Array.from(t).length*16}}};
assert(D.bubbleLayout(mock,world.residents.get(speech.turns[0].speakerId),10001).w>=48);
system.finish(speech.until);assert.equal(a.ai.dialogue,null);assert.equal(b.ai.dialogue,null);assert.equal(a.ai.mode,'idle');assert.equal(ev.completed,true);
assert.notEqual(D.choose(a,b,localCtx(),world.events,()=>0).id,'morning');
world.clock.day=2;assert.notEqual(D.choose(a,b,localCtx(),world.events,()=>0).id,'morning');
wallStamp=new Date(2026,11,31,8,0).getTime();assert.equal(D.choose(a,b,localCtx(),world.events,()=>0).id,'morning');
wallStamp=new Date(2026,11,31,20,0).getTime();world.clock.minutes=480;assert.equal(D.choose(a,b,localCtx(),[],()=>.5).id,'night');
assert.equal(D.choose(a,b,{...D.context(a,b,world,'meal')},[],()=>.62).category,'situational');
// Distinct owner provided phrase banks are supported but intentionally empty in released data.
D.banks.character.push({id:'test-char',character:'たけっち',topic:'test',weight:5000,lines:[[0,'仮テスト'],[1,'テスト返答']]});
const owned=D.choose(a,b,D.context(a,b,world,'rest'),[],()=>.999);
assert.equal(owned.category,'character');assert.equal(owned.turns[0].speakerId,'B');D.banks.character.pop();
D.banks.pair.push({id:'test-pair',names:['たけっち','ぶっち'],topic:'test',weight:5000,lines:[[0,'仮テスト'],[1,'テスト返答']]});
const paired=D.choose(a,b,D.context(a,b,world,'rest'),[],()=>.999);assert.equal(paired.category,'pair');assert.equal(paired.turns[0].speakerId,'B');D.banks.pair.pop();
// Two actors share a picnic venue; visiting must not mutate route or reservation.
let c=make('C','C',150,932),d=make('D','D',178,942);
Object.assign(c.ai,{mode:'visit',facilityId:'picnic',slotIndex:0,startedAt:1000,activityUntil:35000,reserved:true,socialCooldownUntil:50000});
Object.assign(d.ai,{mode:'visit',facilityId:'picnic',slotIndex:1,startedAt:1000,activityUntil:35000,reserved:true,socialCooldownUntil:50000});
const patio={id:'picnicLeft',x:78,y:850,w:150,h:78,depth:928};
const shared={residents:new Map([['C',c],['D',d]]),entities:new Map([['picnicLeft',patio]]),facilities:new Map(),clock:{day:1,minutes:740},events:[]};
const chatter=w.GANISASU_BOX_INTERACTIONS.create({world:shared,random:()=>.6,interval:1});
const pic=chatter.update(12000)[0];assert.equal(pic.place,'picnic');assert.equal(c.ai.mode,'visit');assert.equal(d.ai.mode,'visit');assert.equal(c.ai.slotIndex,0);assert.equal(d.ai.activityUntil,35000);
shared.residents.delete('D');chatter.finish(12100);assert.equal(c.ai.dialogue,null);assert.equal(pic.completed,false);assert.equal(pic.turns.length,1);
// No chatting through wall or when actual world positions are distant even if legacy x/y match.
const e=make('E','E',100,100),f=make('F','F',140,100);
const distant={residents:new Map([['E',e],['F',f]]),clock:{},events:[]};
assert.equal(w.GANISASU_BOX_INTERACTIONS.create({world:distant,collision:{isBlocked:x=>x>110&&x<130},random:()=>0,interval:1}).update(20000).length,0);
f.wx=200;assert.equal(w.GANISASU_BOX_INTERACTIONS.create({world:distant,random:()=>0,interval:1}).update(20000).length,0);
console.log('Dialogue catalogue: 14 common + 39 contextual, owner-supplied personal banks, per-day greetings, alternating replies, saved turns, contextual shared-venue conversation, reservation preservation, interruption, and wall/distance checks PASS');
// Actual indoor shared meal choreography: same table, seated phases and
// separate dialogue cooldown despite the outing's longer social cooldown.
const m=make('M','M',600,600),n=make('N','N',625,600);
Object.assign(m.ai,{mode:'visit',facilityId:'cafe',slotIndex:0,inside:true,sharedSeat:{slot:1,side:-1},roomPhase:'eat',roomProgress:.3,activityUntil:45000,reserved:true,socialCooldownUntil:60000});
Object.assign(n.ai,{mode:'visit',facilityId:'cafe',slotIndex:1,inside:true,sharedSeat:{slot:1,side:1},roomPhase:'eat',roomProgress:.3,activityUntil:45000,reserved:true,socialCooldownUntil:60000});
const cafe={id:'cafe',interior:'cafe'};
const mealWorld={residents:new Map([['M',m],['N',n]]),facilities:new Map([['cafe',cafe]]),clock:{day:1,minutes:710},events:[]};
const meal=w.GANISASU_BOX_INTERACTIONS.create({world:mealWorld,random:()=>.6,interval:1}).update(20000)[0];assert.equal(meal.place,'meal');assert.equal(m.ai.roomPhase,'eat');assert.equal(m.ai.sharedSeat.slot,1);assert.equal(n.ai.mode,'visit');
console.log('Same-table indoor meal exchange preserves room phases, reservations and shared seating PASS');

const inviteA=make('A','ぶっち',100,100),inviteB=make('B','たけっち',125,100),inviteWorld={residents:new Map([['A',inviteA],['B',inviteB]]),metadata:{},events:[],clock:{day:2,minutes:980}};
const invite=w.GANISASU_BOX_INTERACTIONS.create({world:inviteWorld,random:()=>0,interval:1});
const special=invite.update(30000)[0];assert.equal(special.ruleId,'butchi_takecchi_sauna');assert(special.deferTrip);
assert.equal(special.turns[0].speaker,'たけっち');assert.equal(special.turns[0].text,'どうせ暇でしょ？');
assert.equal(special.turns[1].speaker,'ぶっち');assert.equal(special.turns[1].text,'風呂行こかー');
assert.equal(invite.finish(31000).length,0);assert.equal(invite.finish(35600).length,1);assert.equal(invite.finish(36000).length,0);
assert.equal(inviteA.ai.mode,'idle');assert.equal(inviteB.ai.mode,'idle');console.log('Exact owner dialogue and single deferred pair trip PASS');
const walkA=make('W1','W1',100,100),walkB=make('W2','W2',140,100);
Object.assign(walkA.ai,{mode:'walk',facilityId:'f1',path:[{x:180,y:100}],slotIndex:0,reserved:true,destination:{x:180,y:100}});
Object.assign(walkB.ai,{mode:'walk',facilityId:'f2',path:[{x:40,y:100}],slotIndex:1,reserved:true,destination:{x:40,y:100}});
const walkingWorld={residents:new Map([['W1',walkA],['W2',walkB]]),clock:{day:1,minutes:480},events:[]};
const walkers=w.GANISASU_BOX_INTERACTIONS.create({world:walkingWorld,random:()=>0,interval:1});
const wave=walkers.update(10000)[0];assert.equal(wave.place,'passing');assert.equal(walkA.ai.mode,'walk');assert.equal(walkA.ai.reserved,true);assert.equal(walkA.ai.path[0].x,180);
walkers.finish(15200);assert.equal(walkA.ai.dialogue,null);assert.equal(walkA.ai.mode,'walk');assert.equal(walkA.ai.destination.x,180);
console.log('Passing greeting preserves both active routes and reservations PASS');
// Two vertical neighbours turn to one another visually without changing a
// walking reservation or starting an idle foot animation.
const v1=make('V1','V1',100,100),v2=make('V2','V2',100,140);
Object.assign(v1.ai,{mode:'walk',facilityId:'f1',path:[{x:100,y:180}],slotIndex:0,reserved:true,destination:{x:100,y:180},visualStepDistance:17});
Object.assign(v2.ai,{mode:'walk',facilityId:'f2',path:[{x:100,y:40}],slotIndex:1,reserved:true,destination:{x:100,y:40},visualStepDistance:31});
const verticalWorld={residents:new Map([['V1',v1],['V2',v2]]),clock:{day:1,minutes:480},events:[]};
const talk=w.GANISASU_BOX_INTERACTIONS.create({world:verticalWorld,random:()=>0,interval:1});
assert.equal(talk.update(10000)[0].place,'passing');
assert.equal(v1.ai.visualDirection,'south');assert.equal(v2.ai.visualDirection,'north');assert.equal(v1.ai.visualStepDistance,17);assert.equal(v2.ai.visualStepDistance,31);assert.equal(v1.ai.reserved,true);assert.equal(v2.ai.reserved,true);
console.log('Vertical passing dialogue: speakers face each other while their original footsteps/routes stay frozen PASS');
