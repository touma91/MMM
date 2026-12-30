/* Actual tea visit decisions, shared dialogue contexts and cup movement on
 * original cafe sprite art in a disposable Node canvas (no user save). */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}
const w={},document={createElement(name){assert.equal(name,'canvas');return createCanvas(1,1);}};
const ctx=vm.createContext({window:w,document,Image,console,Math,Date,URLSearchParams});
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/../js/assets/world-v10-assets-'+i+'.js','utf8'),ctx);
for(const f of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','interior-art','cafe-room','onsen-room','dialogue-catalog','resident-interactions','collision','pathfinder','room-traffic','simulation'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
const R=w.GANISASU_ROSTER,P=w.GANISASU_CHARACTER_POSES,C=w.GANISASU_CAFE_ROOM,O=w.GANISASU_ONSEN_ROOM,D=w.GANISASU_DIALOGUE;
const make=(name,id,side=0,satiety=85)=>({name,id,wx:80+side*30,wy:100,traits:{},relationships:{},ai:{mode:'idle',needs:{satiety,energy:72,joy:68},nextThinkAt:1e8}});
const cafe={id:'cafe',kind:'eat',trait:'food',interior:'cafe',capacity:6,duration:28000,entrance:{x:80,y:100},slots:[{x:80,y:100},{x:110,y:100},{x:140,y:100},{x:170,y:100},{x:180,y:120},{x:180,y:150}]};
const onsen={id:'onsen',kind:'onsen',interior:'onsen',capacity:4};
const setup=(residents,facility=cafe)=>({residents:new Map(residents.map(r=>[r.id,r])),facilities:new Map([[facility.id,facility]]),clock:{minutes:780,day:1}});
function simFor(world,stamp){const collision=w.GANISASU_BOX_COLLISION.create({width:200,height:200,colliders:[]}),grid=collision.buildGrid(20),pathfinder=w.GANISASU_BOX_PATHFINDER.create({cellSize:20});return w.GANISASU_BOX_SIMULATION.create({world,collision,grid,pathfinder,now:()=>stamp,random:()=>.5});}
const a=make('ぶっち','A',0),b=make('たけっち','B',1),world=setup([a,b]),sim=simFor(world,12000);
let tea=0,meal=0;
for(let i=0;i<20;i++){const order=sim.chooseCafeOrder([a,b],12000+i*1000);if(order==='tea')tea++;else meal++;}
assert(tea>0&&meal>0);
a.ai.needs.satiety=45;for(let i=0;i<20;i++)assert.equal(sim.chooseCafeOrder([a,b],12000+i*1000),'meal');a.ai.needs.satiety=85;
// A real pair arrival reserves independent slots and a shared table, and
// both visitors receive the same order according to their actual needs.
assert(sim.assignPair([a,b],cafe,12000,'friend-outing'));sim.update(.08);sim.update(.08);
assert.equal(a.ai.mode,'visit');assert.equal(b.ai.mode,'visit');assert.equal(a.ai.cafeOrder,b.ai.cafeOrder);
assert.equal(a.ai.cafeOrder,'tea');assert.equal(a.ai.sharedSeat.slot,b.ai.sharedSeat.slot);
assert.notEqual(a.ai.slotIndex,b.ai.slotIndex);assert.equal(JSON.parse(JSON.stringify(a)).ai.cafeOrder,'tea');
const T=w.GANISASU_ROOM_TRAFFIC;
let overlap=0;for(let t=12000;t<=a.ai.activityUntil;t+=80)if([a,b].every(r=>t>=r.ai.roomPlan.startAt&&t<T.endAt(r.ai.roomPlan)&&['sit','eat'].includes(T.phaseAt('cafe',T.progress(r.ai.roomPlan,t)).roomPhase)))overlap+=80;
assert(overlap>=6500,'shared visit overlap '+overlap);
function placeDialogues(place){
 const pair=[make('generic A','G1',0),make('generic B','G2',1)],wld=setup(pair,place==='tea'?cafe:onsen);
 for(let i=0;i<2;i++){Object.assign(pair[i].ai,{mode:'visit',inside:true,facilityId:place==='tea'?'cafe':'onsen',slotIndex:i,activityUntil:60000,startedAt:5000,roomPhase:place==='tea'?'eat':place==='bath'?'bath':'milk',roomProgress:.6,reserved:true});if(place==='tea')Object.assign(pair[i].ai,{sharedSeat:{slot:2,side:i?1:-1},cafeOrder:'tea'});}
 const vals=[];for(let i=0;i<100;i++){const opt=D.choose(pair[0],pair[1],D.context(pair[0],pair[1],wld,place,10000),[],()=>i/100);if(opt?.topic)vals.push(opt.id);}
 assert(new Set(vals).size>=6,place+' dialogue choices');
 const system=w.GANISASU_BOX_INTERACTIONS.create({world:wld,now:()=>10000,random:()=>.65,interval:1});
 const event=system.update(10000)[0];assert(event,place);assert.equal(event.place,place);
 assert.equal(pair[0].ai.mode,'visit');assert.equal(pair[1].ai.activityUntil,60000);assert.equal(pair[0].relationships.G2,1);
 return new Set(vals).size;
}
// Test all three genuine in-venue conversation types, outside named pairs.
const records=['tea','bath','bath-rest'].map(p=>[p,placeDialogues(p)]);
// A mixed meal/tea table must keep ordinary meal conversation context.
const g=make('generic A','A',0),h=make('generic B','B',1);
for(const [i,r] of [g,h].entries())Object.assign(r.ai,{mode:'visit',inside:true,facilityId:'cafe',sharedSeat:{slot:1,side:i?1:-1},roomPhase:'eat',roomProgress:.7,activityUntil:45000,cafeOrder:i?'meal':'tea'});
const gw=setup([g,h]),gs=w.GANISASU_BOX_INTERACTIONS.create({world:gw,random:()=>.6,interval:1});assert.equal(gs.update(12000)[0].place,'meal');
async function render(){
 const image=new Image(),decoded=new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=w.GANISASU_ASSETS.foodInterior;});
 await Promise.all([P.prepare(),decoded]);
 const layer=C.layers(image),actors=R.allNames.slice(0,2).map((name,i)=>{
  const r=make(name,'tea'+i,i);Object.assign(r.ai,{roomPhase:'eat',roomProgress:.7,startedAt:0,cafeOrder:'tea',sharedSeat:{slot:2,side:i?1:-1}});
  return {r,p:C.position(r.ai)};
 });
 const dishes=C.placeMeals(actors,P.dishVisibility);
 assert.equal(dishes.length,2);assert(dishes.every(d=>d.coverage===1));
 const wait=Array.from({length:4000},(_,i)=>i).find(t=>actors.every(({r})=>C.sipAmount(r,t)===0));
 const sip=Array.from({length:4000},(_,i)=>i).find(t=>actors.some(({r})=>C.sipAmount(r,t)>.95));
 assert(wait!==undefined&&sip!==undefined);
 const images=[];
 for(const stamp of [wait,sip]){
  const c=createCanvas(960,640),g=c.getContext('2d');g.drawImage(layer.base,0,0);
  const scene=actors.map(actor=>{const seat=C.seatAssignment(actor.r.ai);return {...actor,depth:seat.seat.y<seat.table.foot[3]-30?seat.table.foot[3]-1:seat.table.foot[3]+1}});
  for(const piece of layer.pieces)scene.push({piece,depth:piece.depth});
  for(const dish of dishes){const actor=actors.find(a=>a.r.id===dish.guest);scene.push({dish,actor,depth:dish.table.foot[3]+.5});}
  for(const {piece,actor,dish,r,p} of scene.sort((a,b)=>a.depth-b.depth)){
   if(piece)g.drawImage(piece.image,piece.x,piece.y);
   else if(dish)C.teaSetting(g,dish,actor.r,stamp);
   else assert(P.draw(g,r,C.sipFrame(r,stamp)?'eat':'seat',p.x,p.y,{scale:.98,hipX:p.hip.x,hipY:p.hip.y,facing:p.facing,mealPhase:C.sipFrame(r,stamp),stamp,roomSeat:true,tone:'cafe'}));
  }
  for(const {r,p} of actors)if(p.occlusion){g.save();g.beginPath();g.rect(0,p.hip.y-7,960,640);g.clip();g.beginPath();p.occlusion.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();g.drawImage(image,0,0,960,640);g.restore();}
  for(const dish of dishes){const {r,p}=actors.find(a=>a.r.id===dish.guest);C.teaDrink(g,dish,r,p,stamp);}
  images.push(c);
 }
 assert.notEqual(images[0].toDataURL(),images[1].toDataURL(),'cup visibly moves');
 const out=process.env.QA_DIR||'../qa-daily-variety';fs.mkdirSync(out,{recursive:true});
 images.forEach((c,i)=>fs.writeFileSync(out+'/tea-'+i+'.png',c.toBuffer('image/png')));
 const zoom=createCanvas(720,380),zg=zoom.getContext('2d');zg.imageSmoothingEnabled=false;
 images.forEach((c,i)=>zg.drawImage(c,265,320,120,110,i*360,0,360,330));
 fs.writeFileSync(out+'/tea-review.png',zoom.toBuffer('image/png'));
 console.log('PASS actual paired tea visit, meal when hungry, preserved seats and schedules; contextual choices',records,'; cup/saucer motion with 100% plate coverage.');
}
render().catch(e=>{console.error(e);process.exitCode=1});
