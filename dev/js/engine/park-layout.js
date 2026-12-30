/* Garden layout: explicit terrain geometry and individual reusable decorations.
 * No full-scene image or opaque baked scenery is used. The authored paths are imported
 * once into the editable terrain grid; subsequent edits and saves own the terrain.
 */
(()=>{'use strict';
const VERSION=5;
const relocate={
 autumnTreeNorthWest:[36,8],autumnTreeNorthEast:[665,28],
 flowerMeadowWestUpper:[35,627],flowerMeadowEastUpper:[681,612],
 grassFlowerWest:[120,310],grassFlowerEast:[575,326],
 flowerStripWestEdge:[36,345],flowerStripEastEdge:[656,335],
 flowerMeadowWestMiddle:[118,629],flowerMeadowEastMiddle:[587,627],
 flowerMeadowEastLower:[675,990],flowerMeadowWestLower:[40,990],
 flowerStripLowerWest:[118,1030],flowerStripLowerEast:[555,1030],
 signboardEntrance:[315,1290],picnicRight:[565,1262],
 benchNW:[298,530],benchNE:[418,530],benchEast:[452,756],benchWest:[258,756],
 benchSouthWest:[255,960],benchSouthEast:[455,960],
 lampDoubleNorth:[274,320],lamp3:[243,845],lamp4:[522,844],
 lampTallWest:[30,948],lampTallEast:[729,990],woodFenceEast:[722,1000],
};
const omit=new Set(['flowerMeadowWestUpper','flowerMeadowEastUpper','flowerStripWestEdge','flowerStripEastEdge','grassFlowerWest','grassFlowerEast','lampDoubleSouth','woodFenceEast','lampDoubleNorth']);
function decorate(bundle,catalog){
 const entities=[];const moved=new Map();
 for(const original of bundle.entities){
  if(omit.has(original.id))continue;
  const e={...original};
  if(relocate[e.id]){const [x,y]=relocate[e.id],dx=x-e.x,dy=y-e.y;moved.set(e.id,{dx,dy});e.x=x;e.y=y;e.depth+=dy;if(e.groundY!=null)e.groundY+=dy;e.collider=e.collider?window.GANISASU_BOX_COLLISION.translate(e.collider,dx,dy):null;if(e.hit)e.hit={...e.hit,x:e.hit.x+dx,y:e.hit.y+dy};if(e.renderParts)e.renderParts=e.renderParts.map(p=>({...p,depth:p.depth+dy}));}
  // Sprite atlases contain several unrelated plants. Each is a separate entity, with its own ground anchor.
  if(e.asset==='tree_autumn'){
   const name=e.id.includes('East')?'tree_snow':'tree_orange';const width=Math.round(e.w*.69),x=e.x+(e.w-width)/2;
   const tree=catalog.create(name,{id:e.id,x,y:e.y,w:width,h:e.h,depth:e.depth,collider:e.collider});entities.push(tree);continue;
  }
  if(['flower_strip','flower_yellow'].includes(e.asset)){
   const names=e.asset==='flower_strip'?['flower_red','flower_pink','flower_blue']:['flower_gold','flower_white'];const w=e.w/names.length;
   names.forEach((name,i)=>{const x=e.x+w*i,y=e.y+(i%2)*5;entities.push(catalog.create(name,{id:e.id+'_'+i,x,y,w:w+5,h:e.h,collider:null,depth:y+e.h}));});continue;
  }
  entities.push(e);
 }
 // Landscaping arranged by visual zones, never generated as an opaque background.
 // Bushes frame activity spaces, not facility doorways, seats, central promenades or construction lots.
 const add=(type,id,x,y,w,h,collider=null)=>entities.push(catalog.create(type,{id:'garden_'+id,x,y,w,h,collider,depth:y+h}));
 const flowers=['flower_red','flower_pink','flower_blue','flower_gold','flower_white'];
 const beds=[
 [20,92],[24,145],[24,210],[29,255],[20,285],[279,19],[335,16],[482,17],[536,28],[590,15],[686,21],[738,30],
 [545,85],[538,133],[714,135],[738,165],[720,310],[20,636],[55,680],[18,710],[95,735],
 [740,650],[711,701],[742,732],[25,875],[44,930],[114,1000],[185,997],[620,1000],[680,1008],[735,1030],
 [26,1068],[31,1118],[27,1160],[20,1260],[32,1304],[70,1253],[84,1334],[214,1332],[240,1339],
 [555,1339],[610,1325],[662,1289],[720,1290],[744,1230],[746,1175],[747,1127],[746,1086],
 [277,1092],[277,1163],[508,1093],[508,1162],[280,1245],[489,1245],[115,1225],[632,1228]
 ];
 beds.forEach(([x,y],i)=>add(flowers[i%flowers.length],`border_bloom_${i}`,x,y,30+(i%3)*6,29+(i%2)*4));
 const clusters=[[265,46],[300,95],[491,93],[550,52],[43,312],[216,321],[535,305],[721,352],[23,636],[121,648],[652,633],[739,666],[100,780],[132,852],[650,748],[739,773],[108,975],[649,968],[60,1015],[735,1048],[42,1197],[733,1208],[225,1289],[577,1289]];
 clusters.forEach(([x,y],i)=>{[[0,0],[21,5],[10,18]].forEach(([dx,dy],j)=>add(flowers[(i+j)%flowers.length],`cluster_${i}_${j}`,x+dx,y+dy,24+j*2,22+j*2));});
 const trees=[[20,17,79,100],[715,80,74,96],[220,6,74,92],[478,8,75,97],[707,237,78,95],[15,581,81,100],[713,591,74,92],[8,994,72,92],[715,995,72,91],[13,1250,88,112],[697,1240,87,110]];
 trees.forEach(([x,y,w,h],i)=>add(i%4===1?'tree_orange':'tree_round',`grove_${i}`,x,y,w,h,{type:'circle',x:x+w*.5,y:y+h*.88,r:9}));
 [[275,95],[475,96],[106,714],[650,698],[22,970],[705,976],[80,1230],[620,1217],[207,1305],[580,1304]].forEach(([x,y],i)=>add('hedge',`hedge_${i}`,x,y,74,36));
 // Distinct water feature at the bottom of the park, independent of the main waterfall.
 add('pond_small','south_pond',100,1256,116,94,{type:'circle',x:151,y:1315,r:41});
 add('flowerbed','south_pond_bed',218,1298,66,44);
 add('signboard','garden_entrance',443,1290,63,58,{type:'rect',x:464,y:1337,w:18,h:9});
 add('lamp_single','south_lamp_w',350,1221,31,56,{type:'circle',x:366,y:1273,r:4});
 add('lamp_single','south_lamp_e',422,1221,31,56,{type:'circle',x:438,y:1273,r:4});
 // Avoid multiple signboards in the central gateway; leave the middle clear.
 const facilityObject={benchNorthWest:'benchNW',benchNorthEast:'benchNE',benchEast:'benchEast',benchWest:'benchWest',benchSouthWest:'benchSouthWest',benchSouthEast:'benchSouthEast'};
 const facilities=bundle.facilities.map(f=>{
  const d=moved.get(facilityObject[f.id]);if(!d)return f;
  const shift=p=>p?{...p,x:p.x+d.dx,y:p.y+d.dy}:p;
  // Keep the authored walking/boarding point on the nearest paved approach.
  // The reservation anchor stays where the promenade connects; only the hit
  // target follows the furniture and the animated seat uses its actual sprite.
  if(f.id==='benchWest'||f.id==='benchEast'){
   const x=f.id==='benchWest'?303:497;
   return {...f,hit:shift(f.hit),entrance:{x,y:827},slots:[{x:x-12,y:827},{x:x+12,y:827}]};
  }
  if(f.id==='benchSouthWest'||f.id==='benchSouthEast'){
   const x=f.id==='benchSouthWest'?300:500;
   return {...f,hit:shift(f.hit),entrance:{x,y:1036},slots:[{x:x-12,y:1036},{x:x+12,y:1036}]};
  }
  return {...f,hit:shift(f.hit)};
 });
 return {...bundle,facilities,entities:arrangePlanting(entities,facilities),metadata:{...(bundle.metadata||{}),parkLayoutVersion:VERSION}};
}
// A legible hierarchy: main entrance promenade, two activity courts, continuous
// secondary walks and short door approaches. Rounded corners rather than winding ribbons.
const routes=[
 [60,[[400,1400],[400,1244]]],
 [42,[[48,1042],[48,1244],[752,1244],[752,1042],[48,1042]]],
 [26,[[282,1042],[282,1244]]],[26,[[518,1042],[518,1244]]],
 [56,[[400,1042],[400,780]]],
 // The single east–west promenade at y=1042 is the shared junction.
 // Straight branches reach the picnic patio and playground without a duplicate parallel road.
 [40,[[180,1042],[180,930]]],
 [40,[[570,1042],[570,980]]],

 [48,[[190,585],[190,650],[252,650]]],[48,[[548,650],[645,650],[645,620]]],
 [50,[[400,615],[400,508]]],
 [42,[[300,510],[280,510],[280,300],[265,300]]],
 [42,[[500,510],[520,510],[520,300],[565,300],[565,350]]],
 [42,[[280,300],[280,260],[410,260],[410,220]]],
 [42,[[410,260],[520,260],[520,300]]],
];
const routesV4=[
 [60,[[400,1400],[400,1244]]],
 [42,[[48,1042],[48,1244],[752,1244],[752,1042],[48,1042]]],
 [26,[[282,1042],[282,1244]]],[26,[[518,1042],[518,1244]]],
 [56,[[400,1042],[400,780]]],
 [40,[[400,1000],[180,1000],[180,930]]],
 [40,[[400,1000],[570,1000],[570,980]]],
 [38,[[300,993],[300,1000]]],[38,[[500,993],[500,1000]]],

 [48,[[190,585],[190,650],[252,650]]],[48,[[548,650],[645,650],[645,620]]],
 [50,[[400,615],[400,508]]],
 [42,[[300,510],[280,510],[280,300],[265,300]]],
 [42,[[500,510],[520,510],[520,300],[565,300],[565,350]]],
 [42,[[280,300],[280,260],[410,260],[410,220]]],
 [42,[[410,260],[520,260],[520,300]]],
];
const courts=[
 [252,618,296,217,34], // continuous fountain court, benches on its south terrace
 [68,836,180,126,16], // picnic tables and approach share one paved patio
 [552,1252,176,100,16], // south garden rest patio
 [345,197,130,64,20], // wisteria viewing terrace
 [543,322,84,53,15], // pond viewing terrace
 [302,476,196,52,16], // carousel entrance plaza
 [364,1226,72,48,16], // south entry junction
];
const routesV3=[
 [60,[[400,1400],[400,1244]]],
 [42,[[48,1042],[48,1244],[752,1244],[752,1042],[48,1042]]],
 [26,[[282,1042],[282,1244]]],[26,[[518,1042],[518,1244]]],
 [56,[[400,1042],[400,780]]],
 [40,[[400,1000],[180,1000],[180,930]]],
 [40,[[400,1000],[570,1000],[570,980]]],
 [38,[[300,993],[300,1000]]],[38,[[500,993],[500,1000]]],
 [40,[[220,790],[220,754],[260,754]]],[40,[[585,790],[585,754],[540,754]]],
 [48,[[190,585],[190,650],[252,650]]],[48,[[548,650],[645,650],[645,620]]],
 [50,[[400,615],[400,508]]],
 [42,[[300,510],[280,510],[280,300],[265,300]]],
 [42,[[500,510],[520,510],[520,300],[565,300],[565,350]]],
 [42,[[280,300],[280,260],[410,260],[410,220]]],
 [42,[[410,260],[520,260],[520,300]]],
];
const courtsV3=[
 [252,618,296,182,34], // fountain activity court
 [302,476,196,52,16], // carousel entrance plaza
 [364,1226,72,48,16], // south entry junction
];
// Coordinate predicate is shared by the terrain authoring and planting placement.
const distance=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-ax-t*dx,y-ay-t*dy);};
function roadAt(x,y,margin=0){
 for(const [rx,ry,w,h,r] of courts){const dx=Math.max(rx+r-x,0,x-(rx+w-r)),dy=Math.max(ry+r-y,0,y-(ry+h-r));if(Math.hypot(dx,dy)<=r+margin)return true;}
 for(const [w,points] of routes)for(let i=1;i<points.length;i++)if(distance(x,y,...points[i-1],...points[i])<=w/2+margin)return true;
 return false;
}
const isTree=e=>/tree|Cherry/i.test(e.asset||'');
const isPlant=e=>e.kind!=='building'&&(e.category==='plant'||/flower|hedge/i.test(e.asset||'')||isTree(e));
const overlap=(a,b,p=0)=>a.x<b.x+b.w+p&&a.x+a.w+p>b.x&&a.y<b.y+b.h+p&&a.y+a.h+p>b.y;
function footprint(e){
 if(isTree(e))return {x:e.x+e.w*.34,y:e.y+e.h*.73,w:e.w*.32,h:e.h*.25};
 return {x:e.x+e.w*.05,y:e.y+e.h*.1,w:e.w*.90,h:e.h*.88};
}
let roadIntegral=null;
function offRoad(e){
 const f=footprint(e),cols=201,rows=351;
 if(!roadIntegral){
  roadIntegral=new Uint32Array(cols*rows);
  for(let y=1;y<rows;y++){let total=0;for(let x=1;x<cols;x++){
   total+=Number(roadAt((x-1)*4,(y-1)*4,12));roadIntegral[y*cols+x]=roadIntegral[(y-1)*cols+x]+total;
  }}
 }
 const x0=Math.max(0,Math.floor(f.x/4)),y0=Math.max(0,Math.floor(f.y/4)),x1=Math.min(cols-1,Math.ceil((f.x+f.w)/4)+1),y1=Math.min(rows-1,Math.ceil((f.y+f.h)/4)+1);
 return roadIntegral[y1*cols+x1]-roadIntegral[y0*cols+x1]-roadIntegral[y1*cols+x0]+roadIntegral[y0*cols+x0]===0;
}
function translate(e,dx,dy){
 return {...e,x:e.x+dx,y:e.y+dy,depth:e.depth+dy,groundY:e.groundY==null?undefined:e.groundY+dy,
  collider:e.collider?window.GANISASU_BOX_COLLISION.translate(e.collider,dx,dy):null,
  renderParts:e.renderParts?.map(p=>({...p,depth:p.depth+dy}))};
}
function arrangePlanting(entities,facilities){
 // Keep large scenery fixed; move vegetation into the surrounding lawns. Never
 // punch a plant-shaped hole in a roadway, and keep construction parcels clear.
 const fixed=entities.filter(e=>!isPlant(e)),placed=[];
 const blocked=fixed.filter(e=>e.kind==='lot'||e.kind==='building'||['ferris','wisteria','pond','carousel','onsen','cafe','fountain','playground','picnicLeft','picnicRight','garden_south_pond'].includes(e.id))
  .map(e=>({x:e.x+6,y:e.y+6,w:Math.max(0,e.w-12),h:Math.max(0,e.h-12)}));
 for(const f of facilities||[])for(const pos of [f.entrance,...(f.slots||[]),...(f.entrySlots||[])].filter(Boolean))blocked.push({x:pos.x-24,y:pos.y-24,w:48,h:48});
 const furniture=fixed.filter(e=>['furniture','decoration'].includes(e.category));
 // Separate the full visible plant silhouette from seating, tables, lampposts
 // and wayfinding. In particular, planter boxes must never cover the bench.
 const furnishingClear=e=>!furniture.some(b=>overlap(e,b,4));
 const valid=e=>e.x>=18&&e.y>=18&&e.x+e.w<=782&&e.y+e.h<=1356&&offRoad(e)&&furnishingClear(e)&&
  !blocked.some(b=>overlap(footprint(e),b,6))&&
  !placed.some(b=>overlap(footprint(e),footprint(b),3));
 const plants=entities.filter(isPlant).sort((a,b)=>Number(isTree(b))-Number(isTree(a))||b.w*b.h-a.w*a.h);
 for(const e of plants){
  if(valid(e)){placed.push(e);continue;}
  let candidate=null;
  for(let r=8;r<=152&&!candidate;r+=8){
   for(let i=0;i<16;i++){const a=i*Math.PI/8,dx=Math.round(Math.cos(a)*r),dy=Math.round(Math.sin(a)*r),q=translate(e,dx,dy);if(valid(q)){candidate=q;break;}}
  }
  if(candidate)placed.push(candidate);
 }
 return [...fixed,...placed];
}
function paintTerrain(map,version=VERSION){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=map.width;c.height=map.height;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.strokeStyle='#fff';g.lineCap='round';g.lineJoin='round';
 for(const [x,y,w,h,r] of (version===3?courtsV3:courts)){g.beginPath();g.roundRect(x,y,w,h,r);g.fill();}
 for(const [width,points] of (version===3?routesV3:version===4?routesV4:routes)){
  g.beginPath();g.moveTo(...points[0]);
  for(let i=1;i<points.length-1;i++){
   const [ax,ay]=points[i-1],[x,y]=points[i],[bx,by]=points[i+1];
   const al=Math.hypot(x-ax,y-ay),bl=Math.hypot(bx-x,by-y),r=Math.min(15,al/3,bl/3);
   g.lineTo(x+(ax-x)*r/al,y+(ay-y)*r/al);g.quadraticCurveTo(x,y,x+(bx-x)*r/bl,y+(by-y)*r/bl);
  }
  g.lineTo(...points[points.length-1]);g.lineWidth=width;g.stroke();
 }
 return map.paintMask(c,window.GANISASU_BOX_TILE_MAP.TERRAIN.STONE,.01,100);
}
function migrateTerrain(previous,authored,fromVersion=3){
 if(!previous?.materialBits||!authored?.materialBits||previous.materialBits.length!==authored.materialBits.length||typeof document==='undefined')return authored;
 const tile=window.GANISASU_BOX_TILE_MAP,old=tile.create({width:authored.width,height:authored.height,tileSize:authored.tileSize});
 paintTerrain(old,fromVersion===4?4:3);
 const out={...previous,cells:[...previous.cells],coverage:[...previous.coverage],maskBits:[...previous.maskBits],materialBits:[...previous.materialBits]};
 const stride=old.maskStride,stone=tile.TERRAIN.STONE,grass=tile.TERRAIN.GRASS;
 for(let i=0;i<out.cells.length;i++){
  let changed=false;
  for(let k=0;k<stride;k++){const j=i*stride+k,a=old.materialBits[j]===stone,b=authored.materialBits[j]===stone;
   if(a===b||out.materialBits[j]!== (a?stone:grass))continue;
   // Never replace a different hand-edited material by an authored road.
   if(!b&&authored.materialBits[j]!==grass)continue;
   out.materialBits[j]=b?stone:grass;changed=true;
  }
  if(!changed)continue;
  const counts=[0,0,0,0,0];for(let k=0;k<stride;k++)counts[out.materialBits[i*stride+k]]++;
  const primary=counts[3]?3:counts[2]?2:counts[1]?1:counts[4]?4:0;out.cells[i]=primary;out.coverage[i]=counts[primary]/stride;
  for(let k=0;k<stride;k++)out.maskBits[i*stride+k]=primary!==grass&&out.materialBits[i*stride+k]===primary?1:0;
 }
 return out;
}
window.GANISASU_BOX_PARK_LAYOUT={VERSION,decorate,paintTerrain,roadAt,footprint,offRoad,isPlant,overlap,migrateTerrain};
})();
