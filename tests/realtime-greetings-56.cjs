/* Device-local civil clock vs simulated plaza clock; actual interaction
   scheduler and JSON-save roundtrip. Run in JST and a second timezone. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={},cx=vm.createContext({window:w,Math,Date});
for(const f of ['dialogue-catalog','character-motion','resident-interactions'])vm.runInContext(fs.readFileSync('js/engine/'+f+'.js','utf8'),cx,{filename:f});
const D=w.GANISASU_DIALOGUE, I=w.GANISASU_BOX_INTERACTIONS;
const ts=(day,h,m=0)=>new Date(2026,11,day,h,m).getTime();
const make=(id,name,x)=>({id,name,wx:x,wy:100,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,satiety:80,joy:80}}});
const a=make('a','あさかっち',100),b=make('b','おふうっち',125);
const world={residents:new Map([[a.id,a],[b.id,b]]),clock:{day:17,minutes:480},events:[],metadata:{},facilities:new Map()};
const boundaries=[
 [0,0,'late-night','late-night','おやすみ'],[5,29,'late-night','late-night','おやすみ'],[5,30,'morning','morning','おはよう'],[9,59,'morning','morning','おはよう'],
 [10,0,'day','daytime','こんにちは'],[16,59,'day','daytime','こんにちは'],[17,0,'evening','evening','おつかれ'],[18,59,'evening','evening','おつかれ'],
 [19,0,'night','night','こんばんは'],[21,59,'night','night','こんばんは'],[22,0,'late-night','late-night','おやすみ'],[23,59,'late-night','late-night','おやすみ']
];
for(const [h,m,period,id,word] of boundaries){
 const wall=ts(30,h,m),ctx=D.context(a,b,world,'passing',10000,wall),selected=D.choose(a,b,ctx,[],()=>.45);
 assert.equal(ctx.day,17);assert.equal(ctx.minute,480);assert.equal(ctx.realDate,'2026-12-30');assert.equal(ctx.realMinute,h*60+m);assert.equal(ctx.period,period);
 assert.equal(selected.id,id);assert(selected.turns.some(t=>t.text.includes(word)));assert(D.greeting(wall).includes(word));
 const seen=[{type:'conversation',dialogueId:id,pairKey:ctx.key,realDate:ctx.realDate}];
 // Sample the entire post-greeting selection pool, not only the first pick.
 for(let i=0;i<100;i++){
  const choice=D.choose(a,b,ctx,seen,()=>i/100),greeting=D.banks.situational.find(t=>t.id===choice.id&&t.oncePerDay);
  assert.equal(greeting,undefined,'repeated/wrong greeting '+choice.id+' at '+h+':'+m);
  for(const t of choice.turns){
   if(period!=='morning')assert(!t.text.includes('おはよう'));
   if(period!=='late-night')assert(!t.text.includes('おやすみ'));
  }
 }
}
let wall=ts(30,8),stamp=10000;
const scheduler=I.create({world,interval:1,wallNow:()=>wall,random:()=>0,pairRules:[]});
function encounter(id){
 const event=scheduler.update(stamp)[0];assert(event);
 if(id)assert.equal(event.dialogueId,id);
 const expected=D.localTime(wall);
 assert.equal(event.realDate,expected.date);assert.equal(event.realMinute,expected.minute);assert.equal(event.realPeriod,expected.period);
 assert.equal(a.ai.dialogue.realDate,event.realDate);
 assert.equal(JSON.parse(JSON.stringify(event)).realMinute,event.realMinute);
 scheduler.finish(stamp+event.duration);
 stamp+=100000;return event;
}
const morning=encounter('morning');assert(morning.turns[0].text.includes('おはよう'));
// Fast-forward a game day and trim the visible history. Both residents must
// still remember that they greeted one another on the same REAL morning.
world.clock.day+=2;world.events=[];world.metadata=JSON.parse(JSON.stringify(world.metadata));
assert.notEqual(encounter().dialogueId,'morning');
wall=ts(30,12);encounter('daytime');
wall=ts(30,17,30);world.clock.minutes=20;encounter('evening');
wall=ts(30,20,49);world.clock.minutes=480;encounter('night');
wall=ts(30,23);encounter('late-night');
wall=ts(31,8);world.clock.minutes=1350;encounter('morning');
assert.equal(world.metadata.greetingDay.date,'2026-12-31');
// Old logs from users' prior releases remain readable and untouched. A
// true epoch timestamp can prevent repeat greetings on that local date.
const oldWorld={...world,metadata:{},events:[]},oldCtx=D.context(a,b,oldWorld,null,10000,wall);
const old=[{type:'conversation',day:2,minute:480,at:ts(31,7),dialogueId:'morning',pairKey:oldCtx.key,turns:[{text:'おはよう！'}]}],backup=JSON.stringify(old);
assert.notEqual(D.choose(a,b,oldCtx,old,()=>0).id,'morning');assert.equal(JSON.stringify(old),backup);
const oldWithoutTime=[{type:'conversation',day:2,minute:480,dialogueId:'morning',pairKey:oldCtx.key}];
assert.equal(D.choose(a,b,oldCtx,oldWithoutTime,()=>0).id,'morning');
// At midday or night, shared meals/tea/baths still offer situational
// dialogue and named-pair action never becomes a generic clock greeting.
for(const place of ['meal','tea','bath','bath-rest','picnic']){
 const ctx=D.context(a,b,oldWorld,place,10000,ts(30,20));
 const ids=new Set(Array.from({length:200},(_,i)=>D.choose(a,b,ctx,[],()=>i/200).id));
 assert([...ids].some(id=>D.banks.situational.some(t=>t.id===id&&t.place===place)),place);
}
const namedA=make('c','ぶっち',100),namedB=make('d','たけっち',130);
const named={residents:new Map([[namedA.id,namedA],[namedB.id,namedB]]),clock:{day:1,minutes:720},events:[],metadata:{}};
const pair=I.create({world:named,interval:1,wallNow:()=>ts(30,23),random:()=>0}).update(10000)[0];
assert.equal(pair.dialogueId,'takecchi-butchi-bath-invite');
assert.equal(pair.turns[0].text,'どうせ暇でしょ？');assert.equal(pair.turns[1].text,'風呂行こかー');
console.log('PASS device-local greetings: 12 exact boundaries, 1,200 post-greeting choices, actual 7 scheduled encounters, game day independence, trimmed-log/save roundtrip, midnight reset, old records retained, five facilities, named pair. TZ='+Intl.DateTimeFormat().resolvedOptions().timeZone);
