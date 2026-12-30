/* Office-first construction and actual authored sprite-atlas rendering.
 * Uses the live V9 chooser/V10 button function (isolated DOM), then the
 * shipping preview engine and its normal save, navigation, and depth passes. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image,Path2D,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}
const w={},doc={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document:doc,Image,Path2D,console,Math,Date,URLSearchParams});
const js='../js/';
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/'+js+'assets/world-v10-assets-'+i+'.js','utf8'),cx);
for(const f of ['assets/buildable-facades-56','assets/buildable-workplaces-58','assets/clothing-facade-59','world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/roster-catalog','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/ambient-scene','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine','world/group-scenes-sport','world/group-scenes-social'])vm.runInContext(fs.readFileSync(__dirname+'/'+js+f+'.js','utf8'),cx,{filename:f+'.js'});
const data=w.GANISASU_WORLD_DATA,D=w.GANISASU_GROUP_DISTRICT,P=w.GANISASU_CHARACTER_POSES,layout=w.GANISASU_BOX_PARK_LAYOUT,adapter=w.GANISASU_BOX_LEGACY_ADAPTER,images={};
const types=Object.keys(data.buildingMeta),later=types.filter(t=>t!=='architectOffice');
const names=['ぶっち','けつっち','おふうっち','つむごん','だいっち'],residents=names.map((name,i)=>({id:'r'+i,name,wx:350+i*50,wy:1240,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
const empty={expansionUnlocked:true,builtBuildings:[]};
for(const type of types){
 assert.equal(data.buildingAccess(type,residents,{...empty,expansionUnlocked:false}).allowed,false);
 assert.equal(data.buildingAccess(type,residents,empty).allowed,type==='architectOffice');
}
assert.equal(data.buildingAccess('architectOffice',residents.slice(1),empty).allowed,false);
assert.equal(data.canBuildOnLot('missing','lotWest',residents,empty),false);
assert.equal(data.canBuildOnLot('architectOffice','fakeLot',residents,empty),false);
function building(type,lotId){const l=data.lots.find(l=>l.id===lotId);return {id:'b_'+type+'_'+lotId,type,lotId,x:l.x,y:l.y,builtAt:1000,operational:true};}
// Exercise actual UI and direct build callbacks, including attempts to bypass a disabled choice.
const world={...empty,builtBuildings:[]},chooser={innerHTML:''},intro={textContent:''},modal={classList:{remove(){}}};
const message=[],v10={selectedLot:'lotWest',boxWorldPreview:true},docUi={getElementById(id){return {buildChoices:chooser,buildIntro:intro,buildModal:modal}[id]||null;}};
const v9=fs.readFileSync(__dirname+'/'+js+'legacy/world-v9.js','utf8'),v10code=fs.readFileSync(__dirname+'/'+js+'world-v10.js','utf8');
const scope={window:{GANISASU_WORLD_DATA:data,GANISASU_ASSETS:w.GANISASU_ASSETS,v9AnnounceBuild:m=>message.push(m)},s:{residents,discovered:[]},game:{residents,discovered:[]},world,document:docUi,buildingMeta:data.buildingMeta,lots:data.lots,canBuildOnLot:data.canBuildOnLot,hasArchitectOffice:data.hasArchitectOffice,V10:v10,now:()=>1000,buildGrid(){},buildObjectList(){},saveV10(){},drawPlaza(){}};
const ui=vm.createContext(scope);
vm.runInContext(v9.slice(v9.indexOf('const buildingDefs='),v9.indexOf('const lotDefs=')),ui);
vm.runInContext(v9.slice(v9.indexOf('function buildingAccess(type)'),v9.indexOf('window.v9Build=function(type)')),ui);
// V9 choice uses its closure wrapper while V10 uses the world data method.
vm.runInContext('window.renderBuildChoices=renderBuildChoices;',ui);
vm.runInContext('const buildAccessV10=window.GANISASU_WORLD_DATA.buildingAccess;'+v10code.slice(v10code.indexOf('window.v9Build=function(type)'),v10code.indexOf('window.updateWorldResidents=')).replace('buildingAccess(type,game.residents||[],world,game.discovered||[])', 'buildAccessV10(type,game.residents||[],world,game.discovered||[])'),ui);
const getChoices=()=>{scope.window.renderBuildChoices();return [...chooser.innerHTML.matchAll(/data-building-type="([^"]+)"\s+([^>]+)>/g)].map(m=>[m[1],!m[2].includes('disabled')]);};
assert.equal(JSON.stringify(getChoices()),JSON.stringify(types.map(t=>[t,t==='architectOffice'])));
assert.match(intro.textContent,/まずは/);
for(const t of later)scope.window.v9Build(t);assert.equal(world.builtBuildings.length,0);
scope.window.v9Build('architectOffice');assert.equal(world.builtBuildings.length,1);assert.match(message[0],/発見した仲間の施設も/);
assert.equal(JSON.stringify(getChoices()),JSON.stringify(types.map(t=>[t,t!=='architectOffice'])));assert.match(intro.textContent,/発見した仲間/);
scope.window.v9Build('sportsClub');assert.equal(world.builtBuildings.length,1,'occupied parcel cannot be replaced');
v10.selectedLot='lotCenter';scope.window.v9Build('sportsClub');assert.equal(world.builtBuildings.length,2);
for(const [id,type] of [['lotEast','library'],['lotSouthWest','flowerShop'],['lotSouthEast','gameCorner']]){v10.selectedLot=id;scope.window.v9Build(type);}
assert.equal(world.builtBuildings.length,5);assert.equal(new Set(world.builtBuildings.map(b=>b.type)).size,5);
// Old pre-progression saves stay intact, even when the user built another type before the office.
const old={...empty,builtBuildings:[building('flowerShop','lotEast')]},oldJSON=JSON.stringify(old);
assert.equal(data.buildingAccess('sportsClub',residents,old).allowed,false);
assert.equal(data.buildingAccess('architectOffice',residents,old).allowed,true);
assert.equal(JSON.stringify(old),oldJSON);
let clock=1000;const mem=()=>({s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v},removeItem(k){delete this.s[k]}});
const drawResident=(ctx,r)=>P.draw(ctx,r,r.visualPose||'idle',r.wx,r.wy,{scale:r.visualScale||.84,stamp:r.visualStamp??clock});
(async()=>{
 await Promise.all([P.prepare(),D.prepare(),...Object.entries(w.GANISASU_ASSETS).map(([k,src])=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images[k]=im;resolve()};im.onerror=()=>reject(Error(k));im.src=src}))]);
 for(const t of types){
  const im=images['build56_'+t];assert.equal(im.naturalWidth,320);assert.equal(im.naturalHeight,270);
  const c=createCanvas(320,270),g=c.getContext('2d');g.drawImage(im,0,0);const a=g.getImageData(0,0,320,270).data;
  assert.equal(a[3],0);let count=0,bottom=-1;for(let y=0;y<270;y++)for(let x=0;x<320;x++)if(a[(x+y*320)*4+3]>=200){count++;bottom=y;}
  assert.ok(count>40000&&count<76000,t+' footprint '+count);assert.ok(bottom>=264&&bottom<=267,t+' ground line '+bottom);
  assert.ok(a[(160+260*320)*4+3]>=240,t+' door/base center');
 }
 function makeEngine(world){const bundle=D.augment(layout.decorate(adapter.fromLegacy({data,residents,world,now:()=>clock}),w.GANISASU_BOX_CATALOG));const e=w.GANISASU_BOX_ENGINE.create({world:bundle,images,tileSize:40,boundaries:D.boundaries(),now:()=>clock,storage:mem(),drawResident});layout.paintTerrain(e.terrain);D.paintTerrain(e.terrain);e.state.clock.minutes=720;return e;}
 const out=process.env.QA_DIR||'../qa-buildings56';fs.mkdirSync(out,{recursive:true});
 function shot(e,label,x=0,y=1010,width=800,height=360,scale=1){const c=createCanvas(width,height);e.renderToCanvas(c,{camera:{x,y,scale},stamp:clock});fs.writeFileSync(out+'/'+label+'.png',c.toBuffer('image/png'));}
 const e=makeEngine(old),sync=w.GANISASU_BOX_LEGACY_SYNC.create({engine:e,adapter,data});
 const oldTerrain=JSON.stringify(e.terrain.serialize());
 const source={...old,builtBuildings:[...old.builtBuildings]};sync.sync({residents,world:source});
 assert.ok(e.state.entities.has(old.builtBuildings[0].id),'old flowerShop ID retained for clothing boutique');
 source.builtBuildings.push(building('architectOffice','lotWest'));sync.sync({residents,world:source});
 assert.ok(e.state.entities.has(old.builtBuildings[0].id));assert.equal(JSON.stringify(e.terrain.serialize()),oldTerrain,'terrain changed during placement');
 const officeId=source.builtBuildings[1].id;
 e.state.facilities.get(officeId).name='ぶっち建築事務所';
 e.state.entities.get(officeId).label='ぶっち建築事務所';
 e.persist();e.load();assert.ok(e.state.entities.has(old.builtBuildings[0].id));assert.ok(e.state.entities.has(officeId));
 sync.sync({residents,world:source});
 assert.equal(e.state.facilities.get(officeId).name,data.buildingMeta.architectOffice.name);
 assert.equal(e.state.entities.get(officeId).label,data.buildingMeta.architectOffice.name);
 let placements=0,slots=0;
 // Every type checked at every lot, including the center where a different width is authored.
 for(const t of types)for(const lot of data.lots){
  const b=building(t,lot.id),ss={...empty,builtBuildings:[b]};sync.sync({residents,world:ss});
  const ent=e.state.entities.get(b.id),f=e.state.facilities.get(b.id);assert.ok(ent&&f);
  assert.equal(ent.x,b.x-80);assert.equal(ent.y,b.y-96);assert.equal(ent.w,160);assert.equal(ent.h,135);
  assert.ok(e.collision.isBlocked(b.x,b.y,7),t+' solid footprint');
  assert.ok(!e.collision.isBlocked(f.entrance.x,f.entrance.y,7),t+' entrance');
  for(const q of f.slots){assert.ok(!e.collision.isBlocked(q.x,q.y,7));assert.ok(e.pathfinder.find(e.grid,400,1340,q.x,q.y,(x,y)=>e.collision.isBlocked(x,y,7))?.length);slots++;}
  assert.equal(JSON.stringify(e.terrain.serialize()),oldTerrain);placements++;
 }
 // Remove an actual entity while residents are using/travelling to it, not
 // just a store mock. The lot becomes available and collider must disappear.
 const demolition=building('gameCorner','lotEast'),safe=building('architectOffice','lotWest');
 source.builtBuildings=[demolition,safe];source.architectUnlocked=true;
 sync.sync({residents,world:source});const demId=demolition.id,worker=[...e.state.residents.values()][0],guest=[...e.state.residents.values()][1];
 Object.assign(worker.ai,{facilityId:demId,targetFacility:demId,mode:'visit',inside:true,reserved:true,destination:{x:demolition.x,y:demolition.y+62},path:[{x:demolition.x,y:demolition.y+62}]});
 Object.assign(guest.ai,{facilityId:demId,targetFacility:demId,mode:'walk',inside:false,reserved:true});
 assert.equal(e.collision.isBlocked(demolition.x,demolition.y,7),true);
 source.builtBuildings=[safe];sync.sync({residents,world:source});
 assert.equal(e.state.entities.has(demId),false);assert.equal(e.state.facilities.has(demId),false);
 assert.equal(e.state.entities.get('plot_lotEast').occupied,false);assert.equal(e.collision.isBlocked(demolition.x,demolition.y,7),false);
 for(const r of [worker,guest]){assert.equal(r.ai.facilityId,null);assert.equal(r.ai.inside,false);assert.equal(r.ai.reserved,false);assert.equal(r.ai.mode,'idle');}
 assert.ok(e.state.entities.has(safe.id));assert.equal(JSON.stringify(e.terrain.serialize()),oldTerrain);
 e.persist();e.load();assert.equal(e.state.entities.has(demId),false);assert.equal(e.state.metadata.architectUnlocked,true);
 source.builtBuildings=[safe,demolition];sync.sync({residents,world:source});assert.ok(e.state.entities.has(demId));assert.equal(e.collision.isBlocked(demolition.x,demolition.y,7),true);
 source.builtBuildings=[building('architectOffice','lotWest'),building('sportsClub','lotCenter'),building('library','lotEast')];sync.sync({residents,world:source});shot(e,'district-three');
 // Second lineup uses all additional buildings and puts the office in another parcel.
 source.builtBuildings=[building('flowerShop','lotWest'),building('architectOffice','lotCenter'),building('gameCorner','lotEast')];sync.sync({residents,world:source});shot(e,'district-other');shot(e,'plaza-context',0,0,800,1400);
 source.builtBuildings=types.map((t,i)=>building(t,data.lots[i].id));sync.sync({residents,world:source});
 for(const lot of data.lots){const ent=e.state.entities.get('plot_'+lot.id);assert.ok(ent?.occupied&&ent.unlocked);}
 for(const b of source.builtBuildings){const f=e.state.facilities.get(b.id);assert.ok(f);for(const q of [f.entrance,...f.slots]){assert.ok(!e.collision.isBlocked(q.x,q.y,7),b.id+' entrance');const path=e.pathfinder.find(e.grid,400,1340,q.x,q.y,(x,y)=>e.collision.isBlocked(x,y,7));assert.ok(path?.length,b.id+' route');assert.ok(Math.hypot(path.at(-1).x-q.x,path.at(-1).y-q.y)<2,b.id+' route reaches exact point');}}
 shot(e,'five-buildings',0,1010,800,1110);shot(e,'south-built',0,1360,800,760);
 e.persist();e.load();assert.equal([...e.state.entities.values()].filter(x=>x.kind==='building').length,5);
 source.builtBuildings=source.builtBuildings.slice(0,3);sync.sync({residents,world:source});shot(e,'south-empty',0,1360,800,760);
 assert.equal(e.state.residents.size,residents.length);
 console.log('PASS live build-choice DOM + direct guarded handler; old save preservation; '+placements+' placed facades; '+slots+' reachable activity slots; actual rendered images, actual demolition/regeneration/restore, and unchanged tile map.');
})().catch(err=>{console.error(err);process.exitCode=1});
