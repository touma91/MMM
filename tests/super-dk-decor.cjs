/* Real hall artwork, actual 13 approved cast sprites and event decoration. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const f='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'sans-serif');}
const w={},document={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const path of ['engine/roster-catalog','engine/character-motion','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','engine/group-events','engine/group-district','world/group-scenes-friends'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+path+'.js','utf8'),cx,{filename:path+'.js'});
(async()=>{
 const P=w.GANISASU_CHARACTER_POSES,D=w.GANISASU_GROUP_DISTRICT,G=w.GANISASU_GROUP_EVENTS,S=w.GANISASU_GROUP_SCENES;await Promise.all([P.prepare(),D.prepare()]);
 const hall=D.DEFS.find(d=>d.spaceType==='hall'),venue=D.venue(hall),entity={...venue.entity,x:38,y:20};const names=G.byId('retroGame').names;
 assert.equal(names.length,13);assert(G.byId('retroGame').title.includes('スーパードンキーコング'));
 const event={id:'dk',ruleId:'retroGame',names:[...names],residents:names.map((n,i)=>'r'+i),venueId:entity.facilityId,at:1000,until:25000,duration:24000};
 const world={metadata:{groupOutings:{active:null,pending:null}},residents:new Map(),facilities:new Map([[venue.facility.id,venue.facility]])};
 const original=JSON.stringify(entity),props=JSON.stringify(world.metadata),canvas=createCanvas(396,280),g=canvas.getContext('2d');
 function render(stamp){g.clearRect(0,0,396,280);g.fillStyle='#86ac6b';g.fillRect(0,0,396,280);D.renderVenue(g,entity,world,stamp);return canvas.toBuffer('image/png');}
 const before=render(500);world.metadata.groupOutings.active=event;
 const hashes=new Set(),screenHashes=new Set();
 for(let t=1100;t<25000;t+=400){let png=render(t);hashes.add(png.toString('base64'));screenHashes.add(Buffer.from(g.getImageData(38+118,20+80,88,44).data).toString('base64'));}
 assert(hashes.size>45);assert(screenHashes.size>30,'screen is animated, not just moving cast');
 // Detect the exact red DK barrel labels and yellow bananas inside the building.
 render(8600);const png=canvas.toBuffer('image/png');const data=g.getImageData(38,20,320,240).data;
 const count=(rgb)=>{let n=0;for(let i=0;i<data.length;i+=4)if(data[i]===rgb[0]&&data[i+1]===rgb[1]&&data[i+2]===rgb[2]&&data[i+3])n++;return n;};
 fs.writeFileSync('/tmp/super-dk-live-frame.png',png);console.log('prop pixels',count([183,79,61]),count([239,196,77]));assert(count([183,79,61])>6,'barrel labels visible');assert(count([239,196,77])>15,'bananas visible');
 const after=render(26000);assert(before.equals(after),'event ended, exact ordinary hall pixels restored');
 world.metadata.groupOutings.active=null;assert.equal(JSON.stringify(world.metadata),props);assert.equal(JSON.stringify(entity),original,'decoration does not change map data');
 const image=createCanvas(792,560),ig=image.getContext('2d');ig.imageSmoothingEnabled=false;
 const a=new Image(),b=new Image();a.src=before;b.src=png;ig.drawImage(a,0,0,396,280);ig.drawImage(b,396,0,396,280);ig.drawImage(b,0,280,792,560);
 fs.writeFileSync('/tmp/ganisasu-super-dk-hall.png',image.toBuffer('image/png'));
 // Also a sharp enlarged title/event scene for art review.
 const full=createCanvas(480,300),fg=full.getContext('2d');S.retroGame(fg,event,5300,P);fs.writeFileSync('/tmp/ganisasu-super-dk-stage.png',full.toBuffer('image/png'));
 console.log('PASS actual hall, animated screen, recognizable props, exact post-event restoration, unchanged map and roster',hashes.size,screenHashes.size);
})().catch(e=>{console.error(e);process.exitCode=1});
