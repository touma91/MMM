/* Node canvas QA uses real bitmap decode + actual character renderer. It
 * exercises every authored frame, four directions, anchor/dish geometry,
 * and generates review sheets. Does not substitute for mobile browser QA. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}

const w={}, document={createElement(name){assert.equal(name,'canvas');return createCanvas(1,1);}};
const context=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const f of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','interior-art','cafe-room','outdoor-activity','ride-motion'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),context,{filename:f+'.js'});
vm.runInContext(fs.readFileSync(__dirname+'/../js/world/data.js','utf8'),context);
const R=w.GANISASU_ROSTER,P=w.GANISASU_CHARACTER_POSES,C=w.GANISASU_CAFE_ROOM,A=w.GANISASU_OUTDOOR_ACTIVITY;
const complete=process.env.COMPLETE_NAMES?process.env.COMPLETE_NAMES.split(','):R.allNames;
const out=process.env.QA_DIR;
const stamp=1000;
function rgba(c){return c.getContext('2d').getImageData(0,0,c.width,c.height).data;}
function meanFeet(c,name){
 const a=rgba(c),xs=[],ys=[];
 for(let y=name==='ういっち'?61:['つむごん','いおっち'].includes(name)?63:68;y<c.height;y++)for(let x=0;x<c.width;x++)if(a[(y*c.width+x)*4+3]>128){xs.push(x);ys.push(y);}
 return {x:xs.reduce((s,v)=>s+v,0)/xs.length,y:Math.max(...ys)};
}
const framePos=(name,pose,i,direction='east')=>P.createFrame(name,pose,i,1,1,direction);
(async()=>{
 await P.prepare();
 const all=R.allNames;
 for(const n of all)assert.ok(P.ready(n)&&P.directionReady(n)&&P.mealReady(n)&&P.playReady(n),n);
 const reports=[];
 for(const n of complete){
  const dirs=['east','south','north'];
  for(const d of dirs)assert.equal(new Set([framePos(n,'idle',0,d).toDataURL(),framePos(n,'walk',1,d).toDataURL(),framePos(n,'walk',3,d).toDataURL()]).size,3,n+' '+d);
  assert.equal(new Set(['east','west','north','south'].map(d=>framePos(n,'idle',0,d).toDataURL())).size,4,n);
  const food=Array.from({length:8},(_,i)=>framePos(n,'eat',i).toDataURL());
  assert.equal(new Set(food).size,4,n+' food');assert.equal(food[0],food[7]);assert.equal(food[1],food[6]);assert.equal(food[2],food[5]);assert.equal(food[3],food[4]);
  const picnic=Array.from({length:8},(_,i)=>framePos(n,'picnic',i).toDataURL());assert.equal(new Set(picnic).size,3,n+' picnic');
  const play=[['climb',0],['climb',1],['slide',0],['seat',0],['mount',0]].map(([pose,i])=>framePos(n,pose,i).toDataURL());
  assert.equal(new Set(play).size,5,n+' plays');
  const feet=[],imgs=[];
  for(let i=0;i<8;i++){
   const r={id:n,name:n,ai:{startedAt:stamp}};
   let offset=0;while(P.mealPhase(r,stamp+offset)!==i&&offset<2160)offset++;
   const c=createCanvas(100,100),g=c.getContext('2d');
   assert.ok(P.draw(g,r,'eat',50,78,{hipX:50,hipY:58,scale:1,stamp:stamp+offset,facing:1}));
   feet.push(meanFeet(c,n));imgs.push(c.toDataURL());
  }
  const xSpread=Math.max(...feet.map(f=>f.x))-Math.min(...feet.map(f=>f.x));
  const ySpread=Math.max(...feet.map(f=>f.y))-Math.min(...feet.map(f=>f.y));
  assert.equal(new Set(imgs).size,4,n+' actual canvas meal');
  assert.ok(xSpread<=5&&ySpread<=1.5,n+' feet movement '+JSON.stringify(feet));
  reports.push({name:n,footXSpread:Number(xSpread.toFixed(2)),footYSpread:ySpread});
 }
 // Each supported table, every ordered pair from complete roster. Meal
 // coverage is measured against the actual silhouette in every eating frame.
 let tested=0,min=1,worst=null,low=[];
 for(let slot=0;slot<6;slot++)for(const n of complete)for(const partner of complete){
  const actors=[n,partner].map((name,i)=>{
   const ai={slotIndex:slot,roomPhase:'eat',roomProgress:.7,sharedSeat:{slot,side:i===0?-1:1}};
   const r={name,id:name+i,ai};
   return {r,p:{...C.position(ai),renderScale:.98}};
  });
  const meals=C.placeMeals(actors,P.dishVisibility);assert.equal(meals.length,2);tested+=meals.length;
  for(const m of meals){if(m.coverage<min){min=m.coverage;worst={slot,n,partner,coverage:min,x:m.x,y:m.y}}if(m.coverage<.85)low.push({slot,n,partner,coverage:m.coverage,x:m.x,y:m.y});}
 }
 // All actual outdoor table coordinates from the shipped world data.
 const picnicArt=[...w.GANISASU_WORLD_DATA.sceneObjects,...w.GANISASU_WORLD_DATA.props].find(x=>x.id==='picnicLeft');
 assert.ok(picnicArt);
 const world={entities:new Map([['picnicLeft',picnicArt]])};
 let picnicTested=0,picnicMin=1,picnicWorst=null;
 for(let table=0;table<2;table++)for(const n of complete)for(const partner of complete){
  const actors=[n,partner].map((name,i)=>{
   const slotIndex=table*2+i,r={name,id:name+i,wx:0,wy:0,ai:{mode:'visit',facilityId:'picnic',slotIndex,startedAt:1000,activityUntil:17000}};
   return A.projection(world,r,9000);
  });
  const meals=A.picnicMeals(world,actors,P.dishVisibility);assert.equal(meals.length,2);picnicTested+=meals.length;
  for(const m of meals)if(m.coverage<picnicMin){picnicMin=m.coverage;picnicWorst={table,n,partner,coverage:m.coverage,x:m.x,y:m.y};}
 }
 console.log('CANVAS QA',JSON.stringify({reports,cafePlates:tested,minCoverage:min,worst,lowCount:low.length,picnicPlates:picnicTested,picnicMin,picnicWorst}));
 if(out){
  fs.mkdirSync(out,{recursive:true});
  const cells=[['idle',0,'east'],['walk',1,'east'],['walk',3,'east'],['idle',0,'south'],['walk',1,'south'],['walk',3,'south'],['idle',0,'north'],['walk',1,'north'],['walk',3,'north'],['seat',0,'east'],['eat',1,'east'],['eat',2,'east'],['eat',3,'east'],['mount',0,'east'],['climb',0,'north'],['climb',1,'north'],['slide',0,'south']];
  const m=createCanvas(cells.length*75,complete.length*124+25),g=m.getContext('2d');g.fillStyle='#f3ebd7';g.fillRect(0,0,m.width,m.height);g.imageSmoothingEnabled=false;g.fillStyle='#45382f';g.font='10px sans-serif';
  cells.forEach((c,i)=>g.fillText(c[0]+' '+c[1]+' '+c[2].slice(0,1),i*75+2,15));
  complete.forEach((n,row)=>cells.forEach((q,col)=>{
   const c=framePos(n,...q),x=col*75+37,y=25+row*124;
   g.fillStyle='#d9cbb0';g.fillRect(x-32,y+100,64,1);
   g.drawImage(c,x-c.width/2,y+100-c.height,c.width,c.height);
   g.fillStyle='#45382f';g.font='11px sans-serif';g.fillText(n,x-29,y+115);
  }));
  fs.writeFileSync(out+'/all-motion-rendered.png',m.toBuffer('image/png'));
  fs.writeFileSync(out+'/coverage.json',JSON.stringify({reports,cafePlates:tested,minCoverage:min,worst,low,picnicPlates:picnicTested,picnicMin,picnicWorst},null,2));
 }
 assert.ok(min>=.85,'Cafe meal visibility regression: '+JSON.stringify(worst));
 assert.ok(picnicMin>=.85,'Picnic meal visibility regression: '+JSON.stringify(picnicWorst));
 console.log('PASS generated whole-body poses, all directions, actual alpha/anchor geometry and meal visibility');
})().catch(e=>{console.error(e);process.exit(1)});
