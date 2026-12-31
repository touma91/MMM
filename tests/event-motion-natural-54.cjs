/* Motion QA at the same transparent scene entry point used by the live map.
 * Geometry checks don't replace visual review: optional QA_DIR saves actual
 * enlarged keyframes for checking silhouettes, grip and equipment layering. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
const w={},document={createElement:()=>createCanvas(1,1)},context=vm.createContext({window:w,document,Image,console,Math,Date,URLSearchParams,Uint8ClampedArray});
for(const path of ['engine/roster-catalog','engine/character-motion','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','engine/group-events','world/group-scenes-sport','world/group-scenes-social'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+path+'.js','utf8'),context,{filename:path+'.js'});
const G=w.GANISASU_GROUP_SCENES.sportGeometry,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),E={duration:24000};
let maxGolfLimb=0,maxBenchLimb=0,maxHeadY=0,benchContacts=0,maxGolfReach=0,maxBenchReach=0;
for(let t=0;t<24000;t+=10){
 const s=G.golfState(E,t);
 if(!s.swap){
  assert(Math.abs(dist(s.hand,s.second)-3)<1e-8);
  assert(dist(s.hand,s.head)>=15&&dist(s.hand,s.head)<=48.1,'shaft stays within its projected depth range');
  maxHeadY=Math.max(maxHeadY,s.head[1]);assert(s.head[1]<=249.01,'club head should not pass through tee deck');
  for(let i=0;i<2;i++){
   const h=i?s.second:s.hand,e=G.compactElbow(s.shoulders[i],h,1,i?10.5:11.5,i?11.5:12.5);
   maxGolfReach=Math.max(maxGolfReach,dist(s.shoulders[i],h));
   maxGolfLimb=Math.max(maxGolfLimb,dist(s.shoulders[i],e),dist(e,h));
  }
 }
 const b=G.benchState(E,t);
 if(b.lay>.96){
  assert(Math.abs(b.foot[1]-231)<.01,'feet planted on step during press');
  assert(b.knees.every(k=>k[1]<b.ankles[0][1]&&k[0]>b.hip[0]),'knees bent across pad');
  for(const h of b.hands)assert(Math.abs(h[1]-(b.by+(h[0]-b.bx)*12/27))<1e-8,'each hand touches transverse shaft');
  assert(b.grips.every((p,i)=>dist(p,b.hands[i])<.001),'hands track actual bar');
  benchContacts++;
 }
 if(b.reach>0)for(let i=0;i<2;i++){
  const h=b.grips[i],e=G.compactElbow(b.shoulders[i],h,i?-1:1,i?11:12,i?12:13);
  maxBenchReach=Math.max(maxBenchReach,dist(b.shoulders[i],h));maxBenchLimb=Math.max(maxBenchLimb,dist(b.shoulders[i],e),dist(e,h));
 }
}
const address=G.golfState(E,0),top=G.golfState(E,5220),impact=G.golfState(E,6000),finish=G.golfState(E,7200);
assert(address.hipDrop>1&&address.lean>0,'address has a purposeful knee bend and forward tilt');
assert(top.hipShift<-2&&impact.hipShift>2&&finish.hipShift>3,'weight moves back then through strike and finish');
assert(top.direction==='north'&&finish.direction==='south','use the approved back/front torso orientations during rotation');
assert(dist(G.golfState(E,5100).head,top.head)<.2,'short pause at top');
// Actual strike is a side sweep: the club head advances past the ball
// while changing vertical position by under 1.2 px across the contact.
for(const base of [6000,18000]){
 const h0=G.golfState(E,base-100).head,h1=G.golfState(E,base).head,h2=G.golfState(E,base+100).head;
 assert(h0[0]<h1[0]&&h1[0]<h2[0]&&Math.abs(h0[1]-h1[1])<1.2&&Math.abs(h1[1]-h2[1])<.3,'near-horizontal side sweep, not a vertical strike');
}
for(const t of [6000,18000])assert(dist(G.golfState(E,t).head,[218,249])<.001,'contact at exact ball centre');
assert(maxGolfReach<25&&maxGolfLimb<=13.01,'golf arms must remain compact');
assert(maxBenchReach<25&&maxBenchLimb<=13.01&&benchContacts>700,'bench arms and lower-body pose');
console.log('PASS 2400 golf + bench geometry samples: max projected segment',maxGolfLimb.toFixed(2),maxBenchLimb.toFixed(2),'max club head Y',maxHeadY.toFixed(2),'bar contact samples',benchContacts);
(async()=>{
 const P=w.GANISASU_CHARACTER_POSES;await P.prepare();const canvas=createCanvas(480,300),ctx=canvas.getContext('2d');const output=process.env.QA_DIR;if(output)fs.mkdirSync(output,{recursive:true});
 const crops={golf:[112,130,141,142],benchpress:[142,124,170,142],sushi:[40,110,400,170],stream:[70,100,340,180]};
 for(const rule of w.GANISASU_GROUP_EVENTS.RULES.filter(rule=>Object.hasOwn(crops,rule.id))){
  const evt={...E,ruleId:rule.id,names:[...rule.names],residents:rule.names.map((n,i)=>'test'+i),activityOnly:true,inPlaza:true,hideLabels:true};const scene=w.GANISASU_GROUP_SCENES[rule.id];
  const samples=new Set();
  for(let t=0;t<24000;t+=100){ctx.clearRect(0,0,480,300);scene(ctx,evt,t,P);assert.equal(ctx.getImageData(0,0,1,1).data[3],0,'no opaque replacement background');if(t%1000===0)samples.add(canvas.toBuffer('image/png').toString('base64'));}
  assert(samples.size>=6,rule.id+' must animate visibly');
  if(output){
   const cr=crops[rule.id],scale=2,cols=4,rows=3,ow=cr[2]*scale,oh=cr[3]*scale+20,out=createCanvas(ow*cols,oh*rows),g=out.getContext('2d');
   g.imageSmoothingEnabled=false;g.fillStyle='#e4dcca';g.fillRect(0,0,out.width,out.height);
   for(let i=0;i<12;i++){
    const t=(i+.3)*2000;ctx.clearRect(0,0,480,300);scene(ctx,evt,t,P);
    const x=i%cols*ow,y=Math.floor(i/cols)*oh;g.fillStyle='#99b37b';g.fillRect(x,y+20,ow,oh-20);g.drawImage(canvas,...cr,x,y+20,ow,oh-20);g.fillStyle='#432f29';g.font='13px sans-serif';g.fillText(t+' ms',x+5,y+15);
   }
   fs.writeFileSync(output+'/'+rule.id+'-zoom.png',out.toBuffer('image/png'));
  }
  console.log('PASS',rule.id,'240 transparent in-map frames',samples.size,'distinct keyframes');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
