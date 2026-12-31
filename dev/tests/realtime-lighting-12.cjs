/* Regression for a real 10:16 daytime screenshot with nighttime game clock.
   Use actual tiles, real authored sprites and full renderer; no save mutation. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image,Path2D,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const f='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'sans-serif');}
const ts=(h,m=0)=>new Date(2026,11,31,h,m).getTime();
let wall=ts(10,16);
class WallDate extends Date{constructor(...args){super(...(args.length?args:[wall]));}static now(){return wall;}}
const w={},document={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document,Image,Path2D,console,Math,Date:WallDate,URLSearchParams});
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/../js/assets/world-v10-assets-'+i+'.js','utf8'),cx);
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/roster-catalog','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/ambient-scene','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/box-world-engine'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8'),cx,{filename:f+'.js'});
const P=w.GANISASU_CHARACTER_POSES,A=w.GANISASU_AMBIENT_SCENE,images={};
const residents=['ぶっち','たけっち','けつっち','あさかっち','かずきっち','おふうっち'].map((name,i)=>({name,id:'r'+i,wx:350+(i%3)*30,wy:1100+Math.floor(i/3)*40,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
const data=w.GANISASU_WORLD_DATA,L=w.GANISASU_BOX_PARK_LAYOUT;
const buildings=['architectOffice','sportsClub'].map((type,i)=>({id:'b'+i,type,lotId:data.lots[i].id,x:data.lots[i].x,y:data.lots[i].y,operational:true,builtAt:1}));
const storage={getItem:()=>null,setItem(){throw Error('lighting must not save')},removeItem(){throw Error('lighting must not remove data')}};
(async()=>{
 await Promise.all([P.prepare(),...Object.entries(w.GANISASU_ASSETS).map(([name,src])=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images[name]=im;resolve()};im.onerror=reject;im.src=src;}))]);
 const bundle=L.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data,residents,world:{expansionUnlocked:true,builtBuildings:buildings},now:()=>1000}),w.GANISASU_BOX_CATALOG);
 const e=w.GANISASU_BOX_ENGINE.create({world:bundle,images,tileSize:40,now:()=>1000,storage,drawResident:(ctx,r)=>P.draw(ctx,r,'idle',r.wx,r.wy,{scale:.84,stamp:1000,direction:'south'})});
 L.paintTerrain(e.terrain);
 const originalEntities=JSON.stringify([...e.state.entities.values()]),originalResidents=JSON.stringify([...e.state.residents.values()]),originalTerrain=JSON.stringify(e.terrain.serialize());
 const c=createCanvas(800,1400),g=c.getContext('2d');
 const render=(simMinutes,forcedWall)=>{e.state.clock.minutes=simMinutes;e.renderToCanvas(c,{camera:{x:0,y:0,scale:1},stamp:1000,...(forcedWall===undefined?{}:{wallStamp:forcedWall})});assert.equal(e.state.clock.minutes,simMinutes);return {png:c.toBuffer('image/png'),pixels:g.getImageData(0,0,800,1400).data};};
 assert.equal(A.localMinutes(wall),616);assert.equal(A.lightingAt(wall).tint,0);assert.equal(A.lightingAt(wall).night,0);
 const daytimeUnderNightClock=render(1320),daytimeUnderDayClock=render(720);
 assert(daytimeUnderNightClock.png.equals(daytimeUnderDayClock.png),'10:16 real daylight must not depend on simulation clock');
 wall=ts(22);const nightUnderDayClock=render(720);const nightUnderNightClock=render(1320);
 assert(nightUnderDayClock.png.equals(nightUnderNightClock.png),'night depends only on local time');
 assert.equal(A.lightingAt(wall).night,1);assert.equal(A.lightingAt(wall).tint,.39);
 const brightness=p=>{let s=0;for(let i=0;i<p.length;i+=4)s+=p[i]*.2126+p[i+1]*.7152+p[i+2]*.0722;return s/(p.length/4);};
 const dayLux=brightness(daytimeUnderNightClock.pixels),nightLux=brightness(nightUnderDayClock.pixels);
 assert(dayLux>nightLux*1.25,'day visibly brighter');
 wall=ts(10,16);assert(render(30).png.equals(daytimeUnderNightClock.png),'tab reopened at 10:16 while game midnight is bright again');
 assert(render(0,ts(22)).png.equals(nightUnderDayClock.png),'explicit wall timestamp controls QA lighting independently');
 for(const [h,m,expected] of [[5,30,1],[6,30,.5],[7,30,0],[10,16,0],[12,0,0],[17,30,0],[18,30,.5],[19,30,1],[23,59,1],[0,0,1]])assert(Math.abs(A.lightingAt(ts(h,m)).night-expected)<1e-8);
 assert.equal(JSON.stringify([...e.state.entities.values()]),originalEntities);assert.equal(JSON.stringify([...e.state.residents.values()]),originalResidents);assert.equal(JSON.stringify(e.terrain.serialize()),originalTerrain);
 if(process.env.QA_DIR){fs.mkdirSync(process.env.QA_DIR,{recursive:true});fs.writeFileSync(process.env.QA_DIR+'/day-1016.png',daytimeUnderNightClock.png);fs.writeFileSync(process.env.QA_DIR+'/night-2200.png',nightUnderDayClock.png);}
 console.log('PASS real local 10:16 remains bright at simulated 22:00 and midnight, 22:00 remains dark at simulated noon, independent QA override, sunrise/evening boundaries, no save/map change',Intl.DateTimeFormat().resolvedOptions().timeZone,dayLux.toFixed(2),nightLux.toFixed(2));
})().catch(e=>{console.error(e);process.exitCode=1});
