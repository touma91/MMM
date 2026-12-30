/* GANISASU TOWN — ground rendering module */
(()=>{
'use strict';
function createGroundRenderer({WORLD_W,WORLD_H,images,seeded}){
const tileMapFactory=window.GANISASU_TILE_MAP;
const tileRendererFactory=window.GANISASU_TILE_RENDERER;
function createStonePaverPattern(ctx){
 // Warm, orderly brick pavers inspired by the original plaza: staggered rows,
 // small joints and a restrained terracotta/cream palette (not random pebble noise).
 const tile=document.createElement('canvas');tile.width=WORLD_W;tile.height=WORLD_H;
 const g=tile.getContext('2d');
 g.fillStyle='#d8c5a2';g.fillRect(0,0,WORLD_W,WORLD_H);
 const palette=['#e4d2b0','#dfcba7','#d9c29c','#e8d7b8','#d5bd94','#e1cba5','#d9c5a4','#ead9bb','#cfb58b','#d8bc91'];
 const rowStep=17;
 for(let row=-1;row<Math.ceil(WORLD_H/rowStep)+1;row++){
  const y=row*rowStep+(seeded(row+901)-.5)*1.6;
  const offset=(row%2?16:0)+(seeded(row+1401)-.5)*3;
  for(let col=-2;col<Math.ceil(WORLD_W/34)+2;col++){
   const seed=row*113+col*47+1901;
   const x=col*34+offset+(seeded(seed+1)-.5)*2;
   const w=30+seeded(seed+2)*5.5;
   const h=13.5+seeded(seed+3)*2.5;
   const j=Math.floor(seeded(seed+4)*palette.length);
   const bevel=1.2+seeded(seed+5)*1.2;
   g.beginPath();g.roundRect(x+.8,y+1.2,w,h,1.4);
   g.fillStyle='rgba(107,82,54,.16)';g.fill();
   g.beginPath();g.moveTo(x+bevel,y+.5);g.lineTo(x+w-1.5,y+.3+seeded(seed+6));
   g.lineTo(x+w-.3,y+h*.36);g.lineTo(x+w-1.2,y+h-.7);
   g.lineTo(x+bevel,y+h-.2);g.lineTo(x+.4,y+h*.62);g.closePath();
   g.fillStyle=palette[j];g.fill();
   g.strokeStyle='rgba(143,111,72,.34)';g.lineWidth=.85;g.stroke();
   g.strokeStyle='rgba(255,249,230,.55)';g.lineWidth=.65;
   g.beginPath();g.moveTo(x+2,y+1.8);g.lineTo(x+w-3,y+1.5);g.stroke();
   if(seeded(seed+7)>.76){g.fillStyle='rgba(166,124,76,.18)';g.fillRect(x+w*.55,y+h*.58,2,1);}
  }
 }
 return ctx.createPattern(tile,'no-repeat');
}
function drawStonePath(ctx,commands,width=36,pattern=null){
 // Broad, walkable park promenades with warm brick edging and a soft grass shoulder.
 const trace=()=>{ctx.beginPath();commands(ctx);};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 trace();ctx.strokeStyle='rgba(70,82,51,.18)';ctx.lineWidth=width+12;ctx.shadowColor='rgba(50,62,42,.16)';ctx.shadowBlur=4;ctx.stroke();ctx.shadowBlur=0;
 trace();ctx.strokeStyle='#9e8057';ctx.lineWidth=width+4.5;ctx.stroke();
 trace();ctx.strokeStyle='#d5bd96';ctx.lineWidth=width;ctx.stroke();
 trace();ctx.strokeStyle=pattern||'#dfcda9';ctx.lineWidth=width-3;ctx.stroke();
 trace();ctx.strokeStyle='rgba(255,248,225,.48)';ctx.lineWidth=1.3;ctx.stroke();
 ctx.restore();
}
function drawPavedLanding(ctx,x,y,rx,ry,pattern,seed=1){
 // Broad, integrated stone aprons make each facility entrance read as part of the path.
 ctx.save();ctx.beginPath();
 for(let i=0;i<14;i++){
  const a=Math.PI*2*i/14,mod=.93+seeded(seed+i*7)*.12;
  const px=x+Math.cos(a)*rx*mod,py=y+Math.sin(a)*ry*mod;
  if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
 }
 ctx.closePath();ctx.fillStyle='rgba(75,91,58,.13)';ctx.shadowColor='rgba(55,68,45,.16)';ctx.shadowBlur=3;ctx.fill();ctx.shadowBlur=0;
 ctx.fillStyle='#d0b68d';ctx.fill();ctx.fillStyle=pattern||'#dfcda9';ctx.fill();
 ctx.strokeStyle='rgba(143,111,72,.34)';ctx.lineWidth=1.3;ctx.stroke();
 ctx.strokeStyle='rgba(255,249,230,.38)';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
}
function traceCentralCourt(ctx){
 // The original wide circular fountain plaza: a large paved room, not a small blob.
 ctx.beginPath();ctx.ellipse(400,660,207,184,0,0,Math.PI*2);
}
function traceCarouselCourt(ctx){
 // A smaller circular forecourt wraps the carousel, matching the original park composition.
 ctx.beginPath();ctx.ellipse(400,390,126,111,0,0,Math.PI*2);
}
const roadRoutes=[
 // Main southern promenade: the same generous width as the original reference.
 {width:48,draw:p=>{p.moveTo(400,1398);p.bezierCurveTo(397,1290,404,1190,400,1090);p.bezierCurveTo(396,1000,402,922,400,836);}},
 // The northern spine reaches the carousel from the top edge of the circular court.
 {width:39,draw:p=>{p.moveTo(400,477);p.bezierCurveTo(398,488,402,500,400,514);}},
 // West and east approaches from the central plaza to the actual facility forecourts.
 {width:38,draw:p=>{p.moveTo(205,660);p.bezierCurveTo(194,652,185,643,188,632);}},
 {width:38,draw:p=>{p.moveTo(595,660);p.bezierCurveTo(610,650,627,637,645,630);}},
 // Ferris-wheel promenade: skirts the carousel's left edge and remains outside its footprint.
 {width:35,draw:p=>{p.moveTo(265,309);p.bezierCurveTo(279,343,282,380,282,420);p.bezierCurveTo(282,455,286,480,305,505);p.bezierCurveTo(322,527,344,543,366,559);}},
 // Wisteria -> pond -> east carousel edge: one broad, continuous garden promenade.
 {width:34,draw:p=>{p.moveTo(410,204);p.bezierCurveTo(454,202,495,207,523,231);p.bezierCurveTo(542,248,550,278,550,310);p.bezierCurveTo(550,326,550,340,555,351);p.bezierCurveTo(552,386,537,418,520,444);p.bezierCurveTo(506,465,488,483,467,500);}},
 // A short curved connector carries the carousel's south-side circulation into the court.
 {width:34,draw:p=>{p.moveTo(366,559);p.bezierCurveTo(379,540,391,521,400,505);}},
 // West lower garden loop: passes around the picnic tables before reaching the lower lawn.
 {width:32,draw:p=>{p.moveTo(205,690);p.bezierCurveTo(177,730,159,773,171,813);p.bezierCurveTo(181,840,215,851,250,858);p.bezierCurveTo(270,879,267,909,244,930);p.bezierCurveTo(224,944,200,945,180,941);}},
 // East lower garden loop: stays outside the playground and joins its southern approach.
 {width:32,draw:p=>{p.moveTo(590,690);p.bezierCurveTo(620,724,628,760,600,790);p.bezierCurveTo(570,818,540,833,525,870);p.bezierCurveTo(516,908,520,944,535,972);p.bezierCurveTo(545,987,558,995,570,999);}}
];
function drawRoadNetwork(ctx){
 const pavers=createStonePaverPattern(ctx);
 // Wide, near-circular brick forecourt with subtle concentric paving bands.
 ctx.save();ctx.shadowColor='rgba(53,66,42,.16)';ctx.shadowBlur=5;
 traceCentralCourt(ctx);ctx.fillStyle='rgba(87,76,55,.12)';ctx.fill();ctx.shadowBlur=0;
 traceCentralCourt(ctx);ctx.fillStyle='#c9ad83';ctx.fill();
 traceCentralCourt(ctx);ctx.fillStyle=pavers;ctx.fill();
 traceCentralCourt(ctx);ctx.strokeStyle='#9e8057';ctx.lineWidth=4;ctx.stroke();
 ctx.beginPath();ctx.ellipse(400,660,181,160,0,0,Math.PI*2);ctx.strokeStyle='rgba(151,116,77,.62)';ctx.lineWidth=2.5;ctx.stroke();
 ctx.beginPath();ctx.ellipse(400,660,158,139,0,0,Math.PI*2);ctx.strokeStyle='rgba(255,247,225,.54)';ctx.lineWidth=2;ctx.stroke();
 // Carousel forecourt is an independent paved circle; the building mask cuts its center,
 // leaving a readable promenade around the ride instead of a lumpy path intersection.
 traceCarouselCourt(ctx);ctx.fillStyle='rgba(87,76,55,.12)';ctx.fill();
 traceCarouselCourt(ctx);ctx.fillStyle='#c9ad83';ctx.fill();
 traceCarouselCourt(ctx);ctx.fillStyle=pavers;ctx.fill();
 traceCarouselCourt(ctx);ctx.strokeStyle='#9e8057';ctx.lineWidth=3.5;ctx.stroke();
 ctx.beginPath();ctx.ellipse(400,390,108,94,0,0,Math.PI*2);ctx.strokeStyle='rgba(255,247,225,.46)';ctx.lineWidth=2;ctx.stroke();
 ctx.restore();
 roadRoutes.forEach(route=>drawStonePath(ctx,route.draw,route.width,pavers));
 // Broad entrance aprons blend the road ends into each facility's doorstep.
 drawPavedLanding(ctx,265,310,27,18,pavers,501);
 drawPavedLanding(ctx,188,632,27,18,pavers,711);
 drawPavedLanding(ctx,645,630,29,18,pavers,821);
 drawPavedLanding(ctx,410,204,28,16,pavers,921);
 drawPavedLanding(ctx,555,351,25,17,pavers,1131);
 drawPavedLanding(ctx,570,999,27,17,pavers,1511);
 drawPavedLanding(ctx,180,941,27,17,pavers,1711);
 // Hard exclusion masks keep pavement out of building sprites and occupied plots.
 // These are deliberately tight enough to leave the front steps and approaches visible.
 ctx.save();ctx.globalCompositeOperation='destination-out';
 ctx.fillRect(12,375,278,250);       // hot spring building
 ctx.fillRect(500,376,292,230);      // food court
 // Carousel paving stays beneath its transparent sprite edges, preserving a continuous round forecourt.
 ctx.fillRect(62,44,224,250);        // Ferris wheel
 ctx.fillRect(316,55,180,142);       // wisteria pergola
 ctx.fillRect(575,166,190,146);      // waterfall pond
 ctx.fillRect(555,780,230,205);      // playground
 ctx.fillRect(78,850,150,78);        // picnic table footprint
 ctx.restore();
}
function drawBoundary(ctx){
 // Timber fence with a southern gateway; the same geometry is used by navigation collision.
 ctx.strokeStyle='#79583c';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(24,28);ctx.lineTo(776,28);ctx.moveTo(24,28);ctx.lineTo(24,1365);ctx.moveTo(776,28);ctx.lineTo(776,1365);ctx.moveTo(24,1365);ctx.lineTo(355,1365);ctx.moveTo(445,1365);ctx.lineTo(776,1365);ctx.stroke();
 for(let x=26;x<780;x+=28){ctx.fillStyle='#b88754';ctx.fillRect(x-3,20,7,16);ctx.fillStyle='#e8d2a7';ctx.fillRect(x-2,21,4,5);}
 for(let y=38;y<1360;y+=30){for(const x of [24,776]){ctx.fillStyle='#b88754';ctx.fillRect(x-4,y-3,8,8);ctx.fillStyle='#e8d2a7';ctx.fillRect(x-2,y-2,4,3);}}
 for(let x=26;x<355;x+=28){ctx.fillStyle='#b88754';ctx.fillRect(x-3,1358,7,14);}
 for(let x=445;x<780;x+=28){ctx.fillStyle='#b88754';ctx.fillRect(x-3,1358,7,14);}
}
function createGroundLayers(){
 // Layer 1 is a high-density grass material. Buildings, foliage, props and paths are
 // not baked into it; they remain individually registered world objects.
 const tileMap=tileMapFactory.create({width:WORLD_W,height:WORLD_H,tileSize:40,seeded});
 const tileTerrain=tileRendererFactory.create({images,seeded}).render(tileMap);
 const terrain=document.createElement('canvas');terrain.width=WORLD_W;terrain.height=WORLD_H;const t=terrain.getContext('2d');
 const grass=images.grassTexture;
 if(grass&&grass.complete&&grass.naturalWidth){t.imageSmoothingEnabled=false;t.drawImage(grass,0,0,WORLD_W,WORLD_H);}
 else{t.fillStyle='#75b763';t.fillRect(0,0,WORLD_W,WORLD_H);}
 // Preserve the established rich turf look for the default renderer during preview validation.
 for(let i=0;i<34;i++){const x=seeded(i+310)*WORLD_W,y=seeded(i+730)*WORLD_H,rx=34+seeded(i+990)*54,ry=22+seeded(i+1200)*38;t.save();t.globalAlpha=.10+seeded(i+1600)*.08;t.fillStyle=i%3===0?'#d5e89a':i%3===1?'#4c9b58':'#e8d88c';t.beginPath();t.ellipse(x,y,rx,ry,seeded(i+1900)*Math.PI,0,Math.PI*2);t.fill();t.restore();}
 for(let i=0;i<16500;i++){const x=seeded(i+5)*WORLD_W,y=seeded(i+900)*WORLD_H,k=i%13;t.fillStyle=k===0?'rgba(220,235,151,.38)':k===1?'rgba(34,100,48,.25)':k===2?'rgba(243,224,157,.22)':'rgba(72,135,66,.16)';t.fillRect(Math.round(x),Math.round(y),k===0?2:1,k===0?2:1);}
 const paths=document.createElement('canvas');paths.width=WORLD_W;paths.height=WORLD_H;const p=paths.getContext('2d');drawRoadNetwork(p);
 // Store the existing road network and both paved courts as semantic STONE tiles.
 // The original vector/raster paths remain the visible layer until tile-edge blending is ready.
 const pavedTiles=tileMap.paintFromMask(paths,tileMapFactory.TILE.STONE,.2);
 const boundary=document.createElement('canvas');boundary.width=WORLD_W;boundary.height=WORLD_H;const b=boundary.getContext('2d');drawBoundary(b);
 return {terrain,tileTerrain,tileMap,paths,boundary,pavedTiles};
}
 return {createGroundLayers};
}
window.GANISASU_GROUND_RENDERER={create:createGroundRenderer};
})();
