/* At zoom: every authored chair, every roster member, both real meal and tea
 * motions. The backrest must be BEHIND the entire body; only a rear seat's
 * tabletop can occlude the lower body (not a chair polygon). */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
const w={},document={createElement:()=>createCanvas(1,1)},context=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/../js/assets/world-v10-assets-'+i+'.js','utf8'),context);
for(const p of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','interior-art','cafe-room'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+p+'.js','utf8'),context);
(async()=>{
 const P=w.GANISASU_CHARACTER_POSES,C=w.GANISASU_CAFE_ROOM,roster=w.GANISASU_ROSTER.allNames,image=new Image();
 await Promise.all([P.prepare(),new Promise((r,j)=>{image.onload=r;image.onerror=j;image.src=w.GANISASU_ASSETS.foodInterior})]);
 const m=C.layers(image);assert.ok(m);let frames=0,minBodyCoverage=1,minPlateCoverage=1,plateCount=0;
 for(let i=0;i<6;i++)for(const side of [-1,1])for(const name of roster){
  const r={name,id:name+i+'-'+side,ai:{slotIndex:i,sharedSeat:{slot:i,side},roomPhase:'eat',roomProgress:.7,startedAt:0,cafeOrder:'meal'}};
  const a=C.seatAssignment(r.ai),p=C.position(r.ai);
  assert.ok(C.seatedDepth(a)>a.table.foot[3]);
  assert.equal(C.frontSeat(a),!p.tabletop);
  assert.equal(C.seatedDepth(a)<a.table.foot[3]+.5,!!p.tabletop);
  const actor={r,p};const dish=C.placeMeals([actor],P.dishVisibility)[0];assert.ok(dish);minPlateCoverage=Math.min(minPlateCoverage,dish.coverage);plateCount++;assert(dish.coverage>=.85);
  const offsets={x:p.hip.x-50,y:p.hip.y-65},make=()=>{const c=createCanvas(100,100),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.translate(-offsets.x,-offsets.y);return {c,g}};
  for(const order of ['meal','tea'])for(let phase=0;phase<4;phase++){
   r.ai.cafeOrder=order;
   // Use the four real atlas meal states; find exact runtime sip frame for tea.
   const stamp=order==='meal'?phase*270:Array.from({length:3900},(_,k)=>k).find(t=>C.sipFrame(r,t)===phase);
   assert.ok(Number.isFinite(stamp));
   const {g}=make(),{g:s}=make();
   const draw=ctx=>P.draw(ctx,r,order==='tea'&&phase===0?'seat':'eat',p.x,p.y,{scale:.98,hipX:p.hip.x,hipY:p.hip.y,facing:p.facing,stamp,mealPhase:phase,tone:'cafe',roomSeat:true});
   g.drawImage(image,0,0,960,640);assert(draw(g));assert(draw(s));
   const before=g.getImageData(0,0,100,100).data,sprite=s.getImageData(0,0,100,100).data;
   C.drawSeatForeground(g,p,image);
   const after=g.getImageData(0,0,100,100).data;
   if(!p.tabletop)assert.deepEqual(after,before,'a nearer chair never repaints across the resident');
   let visible=0,total=0;
   for(let y=15;y<=56;y++)for(let x=34;x<=66;x++){
    const k=(y*100+x)*4;if(sprite[k+3]<240)continue;total++;
    if(before.slice(k,k+4).every((v,j)=>v===after[k+j]))visible++;
   }
   assert(total>20);const coverage=visible/total;minBodyCoverage=Math.min(minBodyCoverage,coverage);assert(coverage>=.90,`rear table hides upper body: ${i} ${side} ${name} ${order} ${phase} ${coverage}`);
   if(order==='tea'){C.teaSetting(g,dish,r,stamp);C.teaDrink(g,dish,r,p,stamp);}else P.dish(g,dish.x,dish.y,dish.scale,stamp);
   frames++;
  }
 }
 console.log('PASS actual café chair layering: '+frames+' meal/tea frames, 12 chair poses × 10 residents, minimum upper-body retention '+(100*minBodyCoverage).toFixed(1)+'%, '+plateCount+' individual plates min '+(100*minPlateCoverage).toFixed(1)+'%; near/far render depths and real cutaway tabletop.');
})().catch(e=>{console.error(e);process.exitCode=1});
