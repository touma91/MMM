/* Collection reward is exclusive to Tsumugon and free, and paints every
   actual pose in the existing anchor geometry. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createCanvas,Image,loadImage}=require('@napi-rs/canvas');
const w={},document={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const f of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','wardrobe-masks-59','ice-costume-11','school-quiz','wardrobe','character-poses','interior-art','cafe-room','outdoor-activity','ride-motion'])vm.runInContext(fs.readFileSync('js/engine/'+f+'.js','utf8'),cx);
vm.runInContext(fs.readFileSync('js/world/data.js','utf8'),cx);
const R=w.GANISASU_ROSTER,W=w.GANISASU_WARDROBE,P=w.GANISASU_CHARACTER_POSES,Q=w.GANISASU_SCHOOL_QUIZ,C=w.GANISASU_CAFE_ROOM,A=w.GANISASU_OUTDOOR_ACTIVITY,id='icePrincess',name='つむごん';
const data={discovered:R.allNames.filter(n=>n!=='ひかりん'),residents:R.allNames.map(name=>({name})),wardrobe:{version:1,unlocked:['moss'],equipped:{'ぶっち':'moss'}},schoolQuiz:{version:1,points:30,round:0,offset:0}};
let saves=0;const save=()=>saves++;W.configure(data,()=>null,save);Q.configure(data,save);
assert.equal(W.stats().bookCount,13);assert.equal(W.unlocked(id),false);
data.discovered.push('ぶっち','架空のキャラ');assert.equal(W.unlocked(id),false);assert.equal(W.equip(name,id),false);assert.equal(W.buy(id),false);assert.equal(Q.balance(),30);
data.discovered.push('ひかりん');assert.equal(W.unlocked(id),true);
assert.equal(W.refresh(),true);assert.equal(W.refresh(),false);assert.equal(saves,1);
assert.ok(W.equip(name,id));assert.equal(W.selected(name),id);assert.equal(W.selected('ぶっち'),'moss');assert.equal(W.equip('ぶっち',id),false);assert.equal(Q.balance(),30);
const after=JSON.parse(JSON.stringify(data));after.discovered=['つむごん'];W.configure(after,()=>null,save);Q.configure(after,save);assert.ok(W.unlocked(id));assert.equal(W.selected(name),id);assert.equal(W.equip(name,'original'),true);assert.equal(W.selected(name),'original');assert.equal(W.equip(name,id),true);assert.equal(Q.balance(),30);
(async()=>{
 await P.prepare();let changed=0,alpha=0,frames=0;const hashes=new Set();
 const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 for(const [group,a] of Object.entries(w.GANISASU_ROSTER_POSES)){
  const img=await loadImage(a.png);
  for(const [i,f] of a.frames[name].entries()){
   const [x,y,wi,h]=f.rect,src=createCanvas(wi,h);src.getContext('2d').drawImage(img,x,y,wi,h,0,0,wi,h);
   const frame={...f,art:src,wardrobeGroup:group,wardrobeIndex:i,alpha:pixels(src)};
   const v=W.art(name,frame,id),b=pixels(v),o=pixels(src);assert.equal(v.width,src.width);assert.equal(v.height,src.height);
   assert.equal(W.art('いおっち',frame,id),src,'no costume for a different child');
   const cutting=group==='play'&&i<2?17:23;
   for(let px=0;px<o.length/4;px++){
    const p=px*4,y=Math.floor(px/wi);
    if(y<cutting)assert.deepEqual(Array.from(b.slice(p,p+4)),Array.from(o.slice(p,p+4)),'face/hair unchanged');
    if(y>=h-4)assert.deepEqual(Array.from(b.slice(p,p+4)),Array.from(o.slice(p,p+4)),'foot pixels unchanged');
    if(b[p+3]!==o[p+3])alpha++;
    for(let k=0;k<3;k++)if(b[p+k]!==o[p+k])changed++;
   }
   assert.equal(W.alpha(name,frame).length,b.length);hashes.add(crypto.createHash('sha256').update(b).digest('hex'));frames++;
  }
 }
 assert.equal(frames,18);assert.equal(hashes.size,18);assert.ok(changed>1000&&alpha>0);
 let min=1,count=0;
 for(let slot=0;slot<6;slot++)for(const partner of R.allNames){
  const actors=[name,partner].map((n,i)=>({r:{name:n,id:n+i,ai:{slotIndex:slot,sharedSeat:{slot,side:i===0?-1:1},roomPhase:'eat',roomProgress:.7}},p:{...C.position({slotIndex:slot,sharedSeat:{slot,side:i===0?-1:1},roomPhase:'eat',roomProgress:.7}),renderScale:.98}}));
  for(const m of C.placeMeals(actors,P.dishVisibility)){min=Math.min(min,m.coverage);count++;}
 }
 assert.ok(min>=.85,'costumed café dishes visible '+min);
 const picnicArt=[...w.GANISASU_WORLD_DATA.sceneObjects,...w.GANISASU_WORLD_DATA.props].find(x=>x.id==='picnicLeft'),world={entities:new Map([['picnicLeft',picnicArt]])};let picnicMin=1;
 for(let table=0;table<2;table++)for(const partner of R.allNames){
  const actors=[name,partner].map((n,i)=>A.projection(world,{name:n,id:n+i,wx:0,wy:0,ai:{mode:'visit',facilityId:'picnic',slotIndex:table*2+i,startedAt:1000,activityUntil:17000}},9000));
  for(const m of A.picnicMeals(world,actors,P.dishVisibility))picnicMin=Math.min(picnicMin,m.coverage);
 }
 assert.ok(picnicMin>=.85);
 const sheet=createCanvas(480,340),g=sheet.getContext('2d');g.fillStyle='#f4ebd7';g.fillRect(0,0,480,340);g.font='bold 14px sans-serif';g.fillStyle='#365640';g.fillText('いつもの服 / 氷のお姫様コスチューム',30,25);
 P.draw(g,{name,id:name},'idle',120,290,{scale:5,direction:'south',outfit:'original',stamp:1});
 P.draw(g,{name,id:name},'idle',360,290,{scale:5,direction:'south',outfit:id,stamp:1});
 fs.writeFileSync('/tmp/ice-actual-front.png',sheet.toBuffer('image/png'));
 console.log('PASS collection reward, 18 costume poses, exact head and feet, other residents unchanged, persistent and free',JSON.stringify({changed,alpha,frames,cafePlates:count,cafeMin:min,picnicMin}));
})().catch(e=>{console.error(e);process.exit(1)});
