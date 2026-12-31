/* 南のイベントエリア — native 40px ground panels and independent venues.
 * The original 20x35 plaza is unchanged. This extension is an additional
 * 20x18 panel area; the old southern gate is the connecting entrance. */
(()=>{
'use strict';
const TILE=40,WIDTH=800,OLD_HEIGHT=1400,HEIGHT=2120,VERSION=4;
// IDs are retained as legacy save/editor keys only. The stable facility is
// a space, with a neutral label, floor type and reusable capabilities.
const previousDefs=[
 {id:'benchpress',tileX:1,tileY:36,previousPeople:3,pad:'stone'},
 {id:'golf',tileX:11,tileY:36,previousPeople:2,pad:'grass'},
 {id:'sushi',tileX:1,tileY:44,previousPeople:3,pad:'stone'},
 {id:'stream',tileX:11,tileY:44,previousPeople:2,pad:'stone'}
].map(d=>({...d,tileW:8,tileH:6,people:4}));
const DEFS=Object.freeze([
 // Keep both surviving native IDs and their precise slots. They are room
 // types, not event names: the same scene can occupy any compatible space.
 {...previousDefs[1],title:'芝生の広場',short:'芝生の広場',spaceType:'garden',capabilities:['grass','gather'],art:'golf'},
 {...previousDefs[2],title:'多目的ホール',short:'多目的ホール',spaceType:'hall',capabilities:['flat','table','gather'],art:'stream'}
].map(d=>Object.freeze({...d,capabilities:Object.freeze(d.capabilities)})));
const retired=['benchpress','stream'];
const venueAlias=id=>retired.includes(id?.replace(/^venue_/,''))?'venue_sushi':id;
const byId=id=>DEFS.find(d=>d.id===id)||null;
// Append approaches without shifting the v52 slots; an in-progress visit
// can finish at its original coordinate after upgrading.
function slotsFor(d,anchor){
 const offsets=d.previousPeople===3?[-40,0,40,80]:[-20,20,-60,60];
 return offsets.map(dx=>({x:anchor.x+dx,y:anchor.y}));
}
function venue(d){
 const x=d.tileX*TILE,y=d.tileY*TILE,w=d.tileW*TILE,h=d.tileH*TILE,anchor={x:x+w/2,y:y+h};
 const id='district_'+d.id,facilityId='venue_'+d.id;
 return {entity:{id,kind:'group-venue',category:'facility',asset:'district_'+d.id,spaceKey:d.id,spaceType:d.spaceType,facilityId,layer:'object-back',x,y,w,h,depth:y+h,groundY:y+h,anchor:{x:w/2,y:h},hit:{x,y,w,h},collider:{type:'rect',x,y,w,h},placement:{tileX:d.tileX,tileY:d.tileY,tileW:d.tileW,tileH:d.tileH,anchorX:w/2,anchorY:h,contactX:0,contactY:0,contactW:w,contactH:h,depthOffset:h,rule:'tile-venue'},label:d.title},
  facility:{id:facilityId,name:d.title,icon:'♪',kind:'shared-space',eventOnly:true,spaceType:d.spaceType,capabilities:[...d.capabilities],venueEntityId:id,capacity:d.people,entrance:{x:anchor.x,y:anchor.y+10},slots:slotsFor(d,{x:anchor.x,y:anchor.y+10}),duration:24000,hit:{x,y,w,h}}};
}
function boundary(id,x,y,w,h,side){
 return {id:'district_fence_'+id,kind:'boundary',category:'boundary',layer:'object-front',x,y,w,h,side,depth:y+h,collider:{type:'rect',x,y,w,h}};
}
function decor(id,asset,x,y,w,h,collider){
 const cat=/tree|flower|hedge/i.test(asset)?'plant':'decoration';
 return {id:'district_decor_'+id,kind:'object',category:cat,asset,layer:'object-back',x,y,w,h,depth:y+h,groundY:y+h,anchor:{x:w/2,y:h},...(collider?{collider}:{})};
}
function previousEntities(){
 const entities=[];
 for(let y=1356;y<2084;y+=42){const h=Math.min(42,2084-y);entities.push(boundary('west_'+y,18,y,18,h,'vertical'),boundary('east_'+y,764,y,18,h,'vertical'));}
 for(let x=18;x<782;x+=56)entities.push(boundary('south_'+x,x,2084,Math.min(56,782-x),18,'horizontal'));
 // Small border plantings (separate objects) only on green panels, never
 // on the paved entrance/approach rows or a construction footprint.
 for(const [x,y,w,h,asset] of [[56,1400,68,38,'flowerbox_purple'],[214,1400,70,40,'flowerbox_red'],[482,1400,66,38,'flowerbox_red'],[646,1400,70,40,'flowerbox_purple'],
  [48,1720,70,38,'flowerbox_red'],[246,1720,66,38,'flowerbox_purple'],[482,1720,70,38,'flowerbox_purple'],[682,1720,70,38,'flowerbox_red'],
  [100,2038,74,48,'flowerbed'],[238,2040,74,48,'flowerbed'],[482,2040,74,48,'flowerbed'],[622,2038,74,48,'flowerbed']]){
  entities.push(decor(x+'_'+y,asset,x,y,w,h,{type:'rect',x:x+w*.15,y:y+h*.55,w:w*.7,h:h*.3}));
 }
 for(const [x,y,w,h] of [[44,2018,70,68],[686,2018,70,68]])entities.push(decor('tree_'+x,'tree_round',x,y,w,h,{type:'circle',x:x+w/2,y:y+h*.81,r:9}));
 for(const [x,y] of [[332,1718],[448,1718],[332,2039],[448,2039]])entities.push(decor('lamp_'+x+'_'+y,'lamp_single',x,y,20,42,{type:'circle',x:x+10,y:y+40,r:4}));
 return entities;
}
// A subtly wandering promenade connects the old gate to real destinations.
 // No ornamental loops or path stubs: the west branch ends at a shaded bench,
 // the east branch at the outdoor waiting apron, and the south branch at the hall.
const routesV3=[
 [58,[[400,1400],[400,1438],[390,1483],[382,1519],[385,1562],[397,1607],[405,1650],[405,1692],[397,1745],[397,1787],[408,1850],[410,1908],[401,1967],[399,2010]]],
 [44,[[383,1538],[338,1537],[303,1550],[258,1569],[191,1569]]],
 [42,[[405,1692],[451,1701],[491,1705],[524,1699],[550,1691]]],
 [46,[[399,2010],[359,2013],[310,2005],[259,2008],[178,2010]]]
];
const courtsV3=[[45,1843,310,151,34],[113,1982,231,50,24],[510,1676,185,54,25],[134,1523,112,75,24]];
const routes=[
 routesV3[0],
 [44,[[390,1582],[342,1589],[293,1600],[238,1600],[180,1590]]],
 routesV3[2],routesV3[3],
 [40,[[180,1590],[164,1635],[150,1680],[144,1710]]],
 [46,[[408,1918],[452,1933],[500,1940],[550,1944],[620,1945]]]
];
const courts=[...courtsV3.slice(0,3),[110,1554,140,55,22],[100,1685,96,50,20],[551,1914,138,55,22]];
// The two parcels occupy independent grid-aligned plots, not venue art.
function southLots(){return (window.GANISASU_WORLD_DATA?.lots||[]).filter(l=>l.district);}
function plotEntities(unlocked=false){return southLots().map(l=>({id:'plot_'+l.id,kind:'lot',category:'lot',layer:'ground-detail',...l.rect,lot:l,unlocked,occupied:false,depth:l.rect.y+l.rect.h}));}
const dist=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);};
function roadAt(x,y,margin=0,legacy=false){
 if(y<OLD_HEIGHT)return false;
 for(const [rx,ry,w,h,r] of (legacy?courtsV3:courts)){const dx=Math.max(rx+r-x,0,x-rx-w+r),dy=Math.max(ry+r-y,0,y-ry-h+r);if(Math.hypot(dx,dy)<=r+margin)return true;}
 for(const [w,points] of (legacy?routesV3:routes))for(let i=1;i<points.length;i++)if(dist(x,y,points[i-1],points[i])<=w/2+margin)return true;
 return false;
}
const restBenchId='benchDistrictRest';
function restBench(legacy=false){
 const x=legacy?147:100,y=legacy?1498:1640,w=88,h=62,id=restBenchId;
 const collider={type:'rect',x:x+w*.21,y:y+h*.39,w:w*.59,h:h*.28};
 const catalog=window.GANISASU_BOX_CATALOG;
 const entity=catalog?catalog.create('bench',{id,x,y,w,h,collider,depth:y+h}):{...decor(id,'bench',x,y,w,h,collider),id,category:'furniture'};
 entity.facilityId=id;entity.label='木陰のベンチ';
 const facility={id,name:'木陰のベンチ',icon:'🪑',kind:'sit',trait:'lazy',capacity:2,entrance:{x:x+w/2,y:y+h+10},slots:[{x:x+28,y:y+h+10},{x:x+60,y:y+h+10}],duration:14000,hit:{x,y,w,h}};
 return {entity,facility};
}
function addEntities(legacy=false){
 const entities=[...DEFS.map(d=>venue(d).entity),restBench(legacy).entity,...(legacy?[]:plotEntities())];
 // Preserve existing perimeter pieces and ground-level collision.
 for(const e of previousEntities())if(e.kind==='boundary')entities.push(e);
 const placed=[];
 const overlap=(a,b,p=0)=>a.x<b.x+b.w+p&&a.x+a.w+p>b.x&&a.y<b.y+b.h+p&&a.y+a.h+p>b.y;
 const footprint=e=>/tree|Cherry/i.test(e.asset||'')?{x:e.x+e.w*.35,y:e.y+e.h*.76,w:e.w*.3,h:e.h*.20}:{x:e.x+e.w*.10,y:e.y+e.h*.25,w:e.w*.80,h:e.h*.68};
 const slots=[...DEFS.map(d=>venue(d).facility),restBench(legacy).facility].flatMap(f=>[f.entrance,...f.slots]);
 const valid=e=>{
  if(e.x<31||e.y<1401||e.x+e.w>770||e.y+e.h>2082)return false;
  const f=footprint(e);
  // A planting's canopy may overhang grass, but its visible base may not
  // overlap a paved walkway, facility footprint or actual waiting point.
  for(let y=f.y;y<=f.y+f.h;y+=4)for(let x=f.x;x<=f.x+f.w;x+=4)if(e.category==='plant'&&roadAt(x,y,2,legacy))return false;
  if(entities.some(q=>(q.kind==='group-venue'||q.id===restBenchId)&&overlap(f,q,4)))return false;
  if(!legacy&&southLots().some(l=>overlap(e,l.rect,7)||overlap(f,{x:l.x-80,y:l.y+38,w:160,h:70},8)))return false;
  if(slots.some(q=>q.x>=f.x-18&&q.x<=f.x+f.w+18&&q.y>=f.y-18&&q.y<=f.y+f.h+18))return false;
  return !placed.some(q=>overlap(f,footprint(q),3));
 };
 const add=(id,type,x,y,w,h,collider)=>{const cat=window.GANISASU_BOX_CATALOG;
  const item=(dx,dy)=>cat?cat.create(type,{id:'district_park_'+id,x:x+dx,y:y+dy,w,h,...(collider==='tree'?{collider:{type:'circle',x:x+dx+w*.5,y:y+dy+h*.87,r:9}}:collider===null?{collider:null}:{})}):decor('park_'+id,type,x+dx,y+dy,w,h);
  let e=item(0,0);
  if(!valid(e)){let best=null;
   for(let r=8;r<=36&&!best;r+=8)for(let i=0;i<12;i++){const a=i*Math.PI/6,q=item(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r));if(valid(q)){best=q;break;}}
   if(!best)return;e=best;
  }
  placed.push(e);entities.push(e);
 };
 // A shaded northwest resting grove, with open foreground and tightly
 // grouped woodland planting around the edges. The southeast is a genuine
 // clear meadow, with an asymmetric grove along its far boundary.
 for(const [i,x,y,w,h,type] of [
  [0,42,1408,94,110,'tree_round'],[1,205,1412,81,105,'tree_orange'],[2,55,1580,92,114,'tree_round'],[3,38,1690,71,100,'tree_orange'],
  [4,661,1718,87,112,'tree_round'],[5,699,1815,69,97,'tree_orange'],[6,575,1960,92,109,'tree_round'],[7,669,1978,78,89,'tree_round'],[9,516,1803,84,102,'tree_round'],[8,40,2015,67,65,'tree_round']
 ])add('tree_'+i,type,x,y,w,h,'tree');
 const beds=[
 [54,1520,72,42,'flowerbox_purple'],[239,1432,76,39,'hedge'],[226,1605,82,49,'flowerbed'],
 [43,1742,68,40,'hedge'],[102,1739,65,39,'flowerbox_red'],
 [460,1403,74,32,'hedge'],[653,1403,76,32,'hedge'],
 [662,1846,77,45,'hedge'],[510,1918,72,49,'flowerbed'],[684,1903,70,46,'flowerbed'],[589,2013,70,48,'flowerbox_purple'],
 [122,2038,70,39,'flowerbed']
 ];
 beds.forEach(([x,y,w,h,type],i)=>add('bed_'+i,type,x,y,w,h));
 const blooms=[
 // Dense shade borders around the seat and western tree bases.
 [40,1486,'flower_blue',25],[72,1500,'flower_pink',28],[105,1501,'flower_pink',24],
 [253,1498,'flower_gold',26],[282,1507,'flower_white',25],[266,1528,'flower_white',22],
 [48,1642,'flower_pink',30],[81,1664,'flower_blue',29],[110,1653,'flower_pink',24],[124,1627,'flower_white',23],
 [223,1660,'flower_gold',29],[257,1656,'flower_gold',26],[244,1690,'flower_pink',24],
 [37,1720,'flower_gold',25],[167,1741,'flower_red',27],[199,1737,'flower_white',22],
 // Lawn entrance has a few restrained planting accents, no obstacles.
 [448,1420,'flower_white',25],[539,1405,'flower_gold',26],[717,1408,'flower_pink',24],
 [504,1734,'flower_pink',28],[537,1734,'flower_blue',24],[522,1757,'flower_pink',23],
 // South-east free meadow framed by uneven flowering clusters.
 [507,1881,'flower_pink',28],[542,1903,'flower_blue',26],[579,1887,'flower_white',24],[532,1951,'flower_gold',22],[710,1764,'flower_white',24],[731,1777,'flower_gold',23],[681,1807,'flower_pink',27],
 [714,1870,'flower_red',26],[686,1881,'flower_red',24],[718,1937,'flower_white',28],[686,1943,'flower_gold',24],
 [550,2010,'flower_pink',26],[532,2040,'flower_white',23],[684,2050,'flower_pink',24],[717,2048,'flower_blue',25],
 [216,2047,'flower_blue',25],[251,2051,'flower_pink',26]
 ];
 blooms.forEach(([x,y,type,w],i)=>add('bloom_'+i,type,x,y,w,Math.round(w*.9),null));
 // Wayfinding/light only at genuine junctions; avoid repeated edge ornaments.
 for(const [i,x,y] of [[0,348,1460],[1,432,1654],[2,359,1762],[3,428,1975]])add('lamp_'+i,i===0?'lamp_double':'lamp_single',x,y,23,43);
 return entities;
}
// Extended native draft index is opt-in; the old editor's 20×35 base
// remains valid and unchanged. New venues are movable in whole tiles only.
function extendIndex(base){
 const district=addEntities().map(e=>({id:e.id,asset:e.asset||'',type:e.asset||e.kind,kind:e.kind,category:e.category,editable:false,movable:e.kind==='group-venue',x:e.x,y:e.y,w:e.w,h:e.h,facilityId:e.facilityId||null,name:e.label||e.id,placement:e.placement?{...e.placement}:null}));
 return {...base,base:base.base+'-district52',height:HEIGHT,facilityCount:(base.facilityCount||0)+DEFS.length+1,entities:[...base.entities,...district]};
}
const boundaries=()=>[
 {type:'rect',x:14,y:18,w:16,h:2066},{type:'rect',x:770,y:18,w:16,h:2066},
 {type:'rect',x:22,y:16,w:756,h:15},{type:'rect',x:18,y:2084,w:764,h:18}
];
function augment(bundle){
 if(bundle.height===HEIGHT&&bundle.metadata?.groupDistrictVersion===VERSION)return bundle;
 if(bundle.width!==WIDTH||bundle.height!==OLD_HEIGHT)throw Error('Unrecognized plaza size');
 return {...bundle,height:HEIGHT,entities:[...bundle.entities,...addEntities().map(e=>e.kind==='lot'?{...e,unlocked:!!bundle.metadata?.expansionUnlocked,occupied:bundle.entities.some(b=>b.kind==='building'&&b.data?.lotId===e.lot.id)}:e)],facilities:[...bundle.facilities,...DEFS.map(d=>venue(d).facility),restBench().facility],metadata:{...bundle.metadata,groupDistrictVersion:VERSION}};
}
function previousPaint(map){
 const stone=window.GANISASU_BOX_TILE_MAP.TERRAIN.STONE;
 map.fillRect(9,35,2,17,stone);map.fillRect(1,42,18,1,stone);map.fillRect(1,50,18,1,stone);
 for(const d of previousDefs)if(d.pad==='stone')map.fillRect(d.tileX,d.tileY+2,d.tileW,d.tileH-2,stone);
}
function updateCell(data,i,stride){
 const counts=[0,0,0,0,0];for(let k=0;k<stride;k++)counts[data.materialBits[i*stride+k]]++;
 const primary=counts[3]?3:counts[2]?2:counts[1]?1:counts[4]?4:0;data.cells[i]=primary;data.coverage[i]=primary?counts[primary]/stride:0;
 for(let k=0;k<stride;k++)data.maskBits[i*stride+k]=primary!==0&&data.materialBits[i*stride+k]===primary?1:0;
}
function paintTerrain(map,legacy=false){
 if(map.width!==WIDTH||map.height!==HEIGHT||map.tileSize!==TILE)throw Error('Unexpected event district panels');
 const data=map.serialize(),stride=map.maskStride;
 for(let row=35;row<map.rows;row++)for(let col=0;col<map.cols;col++){
  const i=row*map.cols+col;let painted=false;
  for(let j=0;j<stride;j++){const x=col*TILE+(j%map.subCols)*map.sampleSize,y=row*TILE+Math.floor(j/map.subCols)*map.sampleSize;
   if(roadAt(x,y,0,legacy)){data.materialBits[i*stride+j]=2;painted=true;}
  }
  if(painted)updateCell(data,i,stride);
 }
 map.load(data);return map;
}
function sameCell(a,b,i,stride){
 if(a.cells[i]!==b.cells[i]||Math.abs((a.coverage[i]||0)-(b.coverage[i]||0))>.0001||a.variation[i]!==b.variation[i])return false;
 for(let k=0;k<stride;k++)if(a.materialBits[i*stride+k]!==b.materialBits[i*stride+k]||a.maskBits[i*stride+k]!==b.maskBits[i*stride+k])return false;
 return true;
}
function upgradeTerrain(previous,fromV3=false){
 const API=window.GANISASU_BOX_TILE_MAP,t=previous.terrain;
 if(!API||!t||t.width!==WIDTH||t.height!==HEIGHT||t.tileSize!==TILE||!Array.isArray(t.materialBits)||!Array.isArray(t.maskBits)||!Array.isArray(t.coverage)||!Array.isArray(t.variation))return t;
 const old=API.create({width:WIDTH,height:HEIGHT,tileSize:TILE});if(fromV3)paintTerrain(old,true);else previousPaint(old);const a=old.serialize();
 const fresh=API.create({width:WIDTH,height:HEIGHT,tileSize:TILE});paintTerrain(fresh);const b=fresh.serialize(),stride=old.maskStride;
 const out={...t,cells:[...t.cells],coverage:[...t.coverage],variation:[...t.variation],maskBits:[...t.maskBits],materialBits:[...t.materialBits]};
 // If any subpanel, painted material or variant was changed, keep that
 // entire authored panel verbatim; original northern rows are never read.
 for(let i=35*(WIDTH/TILE);i<out.cells.length;i++){
  if(!sameCell(t,a,i,stride)){continue;}
  // A moved old venue is an authored choice. Leave its underlying tiles.
  const x=(i%(WIDTH/TILE))*TILE,y=Math.floor(i/(WIDTH/TILE))*TILE;
  if(previous.entities.some(e=>previousDefs.some(d=>e.id==='district_'+d.id&&(e.x!==d.tileX*TILE||e.y!==d.tileY*TILE))&&x<e.x+e.w&&x+TILE>e.x&&y<e.y+e.h&&y+TILE>e.y))continue;
  out.cells[i]=b.cells[i];out.coverage[i]=b.coverage[i];out.maskBits.splice(i*stride,stride,...b.maskBits.slice(i*stride,(i+1)*stride));out.materialBits.splice(i*stride,stride,...b.materialBits.slice(i*stride,(i+1)*stride));
 }
 return out;
}
// Upgrade the preceding two-venue layout without moving its event spaces,
 // disturbing northern terrain, or erasing unrelated edited panels.
function upgradeV3(previous){
 const old=new Map(addEntities(true).map(e=>[e.id,e]));
 const same=(a,b)=>b&&a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h&&a.asset===b.asset;
 const oldBench=old.get(restBenchId),benchMoved=previous.entities.some(e=>e.id===restBenchId&&!same(e,oldBench));
 const replaced=previous.entities.filter(e=>(e.id.startsWith('district_park_')||e.id===restBenchId)&&same(e,old.get(e.id)));
 const ids=new Set(replaced.map(e=>e.id));
 const entities=previous.entities.filter(e=>!ids.has(e.id));
 const protectedEntities=entities.filter(e=>!same(e,old.get(e.id)));
 const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 for(const e of addEntities()){
  if(e.kind==='boundary'||e.kind==='group-venue'||entities.some(p=>p.id===e.id))continue;
  if(e.id===restBenchId&&benchMoved)continue;
  if(e.kind==='lot'){entities.push({...e,unlocked:!!previous.metadata?.expansionUnlocked,occupied:entities.some(b=>b.kind==='building'&&b.data?.lotId===e.lot.id)});continue;}
  if(protectedEntities.some(q=>q.kind!=='boundary'&&q.kind!=='lot'&&intersects(e,q)))continue;
  entities.push(e);
 }
 const facilities=previous.facilities.filter(f=>f.id!==restBenchId||benchMoved);
 if(!benchMoved&&entities.some(e=>e.id===restBenchId))facilities.push(restBench().facility);
 return {...previous,entities,facilities,terrain:upgradeTerrain(previous,true),metadata:{...previous.metadata,groupDistrictVersion:VERSION}};
}
function upgrade(previous){
 if(previous.width!==WIDTH||previous.height!==HEIGHT)throw Error('Unsupported shared district save');
 if(previous.metadata?.groupDistrictVersion===VERSION)return previous;
 if(previous.metadata?.groupDistrictVersion===3)return upgradeV3(previous);
 const eSpecs=new Map(previous.entities.map(e=>[e.id,e])),fSpecs=new Map(previous.facilities.map(f=>[f.id,f]));
 const source=id=>eSpecs.get('district_'+id),fsource=id=>fSpecs.get('venue_'+id);
 const edited=id=>{const e=source(id),d=previousDefs.find(d=>d.id===id);return e&&(e.x!==d.tileX*TILE||e.y!==d.tileY*TILE)};
 // Two of the four original IDs survive. If an indoor venue was moved,
 // preserve that authored indoor placement where it is unambiguous. Archive
 // all old venue records for recovery instead of discarding a custom move.
 const currentHall=[previous.metadata?.groupOutings?.active,previous.metadata?.groupOutings?.pending].some(e=>e?.venueId==='venue_sushi');
 const indoor=currentHall||edited('sushi')?'sushi':retired.find(edited)||'sushi';
 const template=DEFS.flatMap(d=>{const from=d.id==='sushi'?indoor:d.id,old=source(from),f=fsource(from);if(!old||!f)return [];
  const next=venue(d);
  const {groupRuleId,...rest}=old,{groupVenueRule,...fr}=f;
  const entity={...rest,id:next.entity.id,asset:next.entity.asset,spaceKey:d.id,spaceType:d.spaceType,facilityId:next.facility.id,label:d.title,placement:{...next.entity.placement,tileX:old.x/TILE,tileY:old.y/TILE}};
  const defaultSlots=slotsFor(d,fr.entrance),prior=fr.slots||[];
  const facility={...fr,id:next.facility.id,name:d.title,kind:'shared-space',spaceType:d.spaceType,capabilities:[...d.capabilities],venueEntityId:entity.id,capacity:d.people,slots:[...prior,...defaultSlots.slice(prior.length)]};
  return [{entity,facility}];
 });
 const legacyDecor=new Map(previousEntities().filter(e=>e.kind!=='boundary').map(e=>[e.id,e]));
 const oldIds=new Set(previousDefs.map(d=>'district_'+d.id)),oldFacilityIds=new Set(previousDefs.map(d=>'venue_'+d.id));
 const sameDecor=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h&&a.asset===b.asset;
 const entities=previous.entities.filter(e=>!oldIds.has(e.id)&&!sameDecor(e,legacyDecor.get(e.id)));
 entities.push(...template.map(t=>t.entity));
 // Keep legacy/saved custom decorations and any resident standing in the
 // proposed new patch untouched. New landscape never covers a moved venue.
 const rect=e=>e.collider?.type==='circle'?{x:e.collider.x-e.collider.r,y:e.collider.y-e.collider.r,w:e.collider.r*2,h:e.collider.r*2}:e.collider?.type==='rect'?e.collider:{x:e.x,y:e.y,w:e.w,h:e.h};
 const overlaps=(a,b,p=0)=>a.x<b.x+b.w+p&&a.x+a.w+p>b.x&&a.y<b.y+b.h+p&&a.y+a.h+p>b.y;
 const terrain=upgradeTerrain(previous);
 for(const e of addEntities().filter(e=>e.id.startsWith('district_park_'))){
  if(entities.some(q=>q.id===e.id||q.kind!=='boundary'&&overlaps(rect(e),rect(q),5)))continue;
  if(template.some(t=>overlaps(e,t.entity,1)))continue;
  if(previous.residents.some(r=>overlaps(rect(e),{x:r.wx-9,y:r.wy-9,w:18,h:18})))continue;
  if(template.some(t=>[t.facility.entrance,...t.facility.slots].filter(Boolean).some(pt=>overlaps(rect(e),{x:pt.x-20,y:pt.y-20,w:40,h:40}))))continue;
  // A manually painted terrain patch belongs to the owner, not landscaping.
  if(terrain?.materialBits&&e.category==='plant'){const q=rect(e);let off=false;for(let y=q.y;y<=q.y+q.h&&!off;y+=4)for(let x=q.x;x<=q.x+q.w;x+=4){
   const col=Math.floor(x/TILE),row=Math.floor(y/TILE),j=(row*20+col)*100+Math.floor(y%TILE/4)*10+Math.floor(x%TILE/4);if(terrain.materialBits[j]!==0){off=true;break;}}
   if(off)continue;
  }
  entities.push(e);
 }
 const facilities=[...previous.facilities.filter(f=>!oldFacilityIds.has(f.id)),...template.map(t=>t.facility)];
 for(const e of plotEntities(!!previous.metadata?.expansionUnlocked))if(!entities.some(q=>q.id===e.id))entities.push(e);
 const bench=restBench();
 const benchGround=[bench.facility.entrance,...bench.facility.slots,{x:bench.entity.x+bench.entity.w/2,y:bench.entity.y+bench.entity.h-6}];
 const benchFloor=terrain?.materialBits?benchGround.every(pt=>{
  const col=Math.floor(pt.x/TILE),row=Math.floor(pt.y/TILE),j=(row*20+col)*100+Math.floor(pt.y%TILE/4)*10+Math.floor(pt.x%TILE/4);
  return terrain.materialBits[j]===2;
 }):true;
 // An ordinary shaded seat belongs to the park, not the event inventory.
 // On edited saves only insert it when both the seat and whole approach
 // are free, including the real position of any current residents.
 if(benchFloor&&!entities.some(q=>q.id===restBenchId||q.kind!=='boundary'&&overlaps(rect(bench.entity),rect(q),4))&&
    !previous.residents.some(r=>overlaps(rect(bench.entity),{x:r.wx-9,y:r.wy-9,w:18,h:18}))&&
    ![bench.facility.entrance,...bench.facility.slots].some(pt=>entities.some(e=>e.collider&&overlaps(rect(e),{x:pt.x-8,y:pt.y-8,w:16,h:16})))&&
    !template.some(t=>overlaps(bench.entity,t.entity,1))){
  entities.push(bench.entity);facilities.push(bench.facility);
 }
 return {...previous,entities,facilities,terrain,metadata:{...previous.metadata,groupDistrictVersion:VERSION,legacyDistrictVenues:{entities:previous.entities.filter(e=>oldIds.has(e.id)),facilities:previous.facilities.filter(f=>oldFacilityIds.has(f.id))}}};
}
function migrate(previous,authored,bundle){
 if(previous?.width!==WIDTH||previous.height!==OLD_HEIGHT||previous.cellSize!==bundle.cellSize)throw Error('Unsupported plaza expansion save');
 if(!authored||authored.width!==WIDTH||authored.height!==HEIGHT)throw Error('Missing authored expansion ground');
 const t=previous.terrain,terrain={...authored};
 const baseCount=(WIDTH/TILE)*(OLD_HEIGHT/TILE),fields=['cells','variation','coverage','maskBits','materialBits'];
 if(t){
  if(t.width!==WIDTH||t.height!==OLD_HEIGHT||t.tileSize!==TILE||!Array.isArray(t.cells)||t.cells.length!==baseCount)throw Error('Original terrain is incompatible; preserving old save');
  for(const key of fields){
   const out=[...authored[key]],prefix=key==='maskBits'||key==='materialBits'?baseCount*100:baseCount;
   if(Array.isArray(t[key])&&t[key].length===prefix){for(let i=0;i<prefix;i++)out[i]=t[key][i];}
   else if(key==='materialBits'||key==='maskBits'){
    for(let i=0;i<prefix;i++){const cell=t.cells[Math.floor(i/100)]||0;out[i]=key==='materialBits'?(t.maskBits?.[i]||!t.maskBits?cell:0):cell?1:0;}
   }
   terrain[key]=out;
  }
 }
 // No old objects, custom buildings, locals, relationships, or events are
 // replaced. Append only the new district ids missing from the old save.
 const ids=new Set(previous.entities.map(e=>e.id)),fids=new Set(previous.facilities.map(f=>f.id));
 return {...previous,height:HEIGHT,terrain,entities:[...previous.entities,...bundle.entities.filter(e=>(e.id.startsWith('district_')||e.id===restBenchId||e.kind==='lot'&&e.lot?.district)&&!ids.has(e.id))],facilities:[...previous.facilities,...bundle.facilities.filter(f=>(f.eventOnly||f.id===restBenchId)&&!fids.has(f.id))],metadata:{...previous.metadata,groupDistrictVersion:VERSION}};
}
const assets={};let prepared=null,preview=null;
function prepare(){
 if(prepared)return prepared;
 prepared=Promise.all(DEFS.map(d=>new Promise(resolve=>{if(typeof Image==='undefined')return resolve(false);const im=new Image();im.onload=()=>{assets[d.id]=im;resolve(true)};im.onerror=()=>resolve(false);im.src='./js/assets/group-district-52/'+d.art+'.webp'+(typeof location!=='undefined'?'?v=plaza-52':'');})));
 return prepared;
}
function previewEvent(ruleId,world,stamp=Date.now()){
 const G=window.GANISASU_GROUP_EVENTS,rule=G?.byId(ruleId);if(!rule||!window.GANISASU_ROSTER_DEMO||!world)return null;
 const venues=G.venuesFor(world,ruleId),active=world.metadata?.groupOutings?.active;
 // Avoid painting an artificial demo over a real ongoing event.
 const f=venues.find(v=>v.id!==active?.venueId)||venues[0];if(!f)return null;
 preview={ruleId,venueId:f.id,names:[...rule.names],residents:rule.names.map(n=>'preview-'+n),at:stamp,until:stamp+24000,duration:24000};return preview;
}
function previewState(stamp=Date.now()){return preview&&stamp<preview.until?preview:null;}
function renderVenue(ctx,e,world,stamp){
 const d=byId(e.spaceKey||e.groupRuleId),P=window.GANISASU_CHARACTER_POSES;if(!d)return;
 const active=world.metadata?.groupOutings?.active,show=active?.venueId===e.facilityId&&stamp<active.until?active:preview?.venueId===e.facilityId&&stamp<preview.until?preview:null;
 const scene=show&&window.GANISASU_GROUP_SCENES?.[show.ruleId];
 const bg=assets[d.id];
 ctx.save();ctx.imageSmoothingEnabled=false;
 // The hall is a real open-front cutaway. Its architectural timber floor
 // and sill are independent of the terrain and house the temporary props.
 // This keeps the lower part of the room indoors instead of spilling onto
 // a stone square in front of a small outdoor façade.
 const hall=d.spaceType==='hall',left=e.x+12,right=e.x+e.w-12,front=e.y+e.h-8;
 if(hall){
  const back=e.y+130;
  ctx.fillStyle='#694832';ctx.beginPath();ctx.moveTo(left+22,back);ctx.lineTo(right-22,back);ctx.lineTo(right,front);ctx.lineTo(left,front);ctx.closePath();ctx.fill();
  ctx.fillStyle='#aa7650';ctx.beginPath();ctx.moveTo(left+25,back+2);ctx.lineTo(right-25,back+2);ctx.lineTo(right-4,front-8);ctx.lineTo(left+4,front-8);ctx.closePath();ctx.fill();
  ctx.save();ctx.beginPath();ctx.moveTo(left+25,back+2);ctx.lineTo(right-25,back+2);ctx.lineTo(right-4,front-8);ctx.lineTo(left+4,front-8);ctx.closePath();ctx.clip();
  for(let y=back+7,j=0;y<front-8;y+=12,j++){ctx.fillStyle='#795036';ctx.fillRect(left,y,right-left,2);ctx.fillStyle='#c18d5a';ctx.fillRect(left,y+2,right-left,1);for(let x=left+(j%2)*17;x<right;x+=36){ctx.fillStyle='#8c603e';ctx.fillRect(x,y+3,1,9);}}
  ctx.restore();ctx.fillStyle='#513825';ctx.fillRect(left,front-8,right-left,8);ctx.fillStyle='#bd925e';ctx.fillRect(left+2,front-8,right-left-4,2);
 }
 // A painted tile is separate from this placement; simple contact edging
 // unifies its base with the existing path paving without flattening the map.
 // No outline: the editable lawn and curved paving provide the venue edge.
 // The terrain renderer already painted the grass/stone panels. Do not
 // repaint their pixels; the venue structure and props are independent.
 if(bg?.complete&&bg.naturalWidth){const w=Math.min(e.w-12,(hall?214:174)*bg.naturalWidth/bg.naturalHeight),h=w*bg.naturalHeight/bg.naturalWidth;ctx.drawImage(bg,e.x+(e.w-w)/2,e.y+2,w,h);}
 else{ctx.fillStyle='#967b53';ctx.fillRect(e.x+15,e.y+15,e.w-30,4);}
 // Equipment is a temporary event layer, not part of the place itself.
 // When idle, the landscaped open floor is genuinely empty and reusable.
 if(scene&&show&&P&&show.names.every(n=>P.ready(n))){
  const stageW=hall?e.w-48:e.w,stageScale=stageW/480;ctx.save();ctx.translate(e.x+(e.w-stageW)/2,e.y+(hall?62:40));ctx.scale(stageScale,stageScale);scene(ctx,{...show,activityOnly:true,inPlaza:true,hideLabels:true},Math.max(0,stamp-show.at),P);ctx.restore();
 }
 // Decor belongs to the actual running event, not the permanent building.
 if(show?.ruleId==='retroGame'&&hall)window.GANISASU_GROUP_SCENES?.retroGameDecor?.(ctx,e);
 // While a 13-person gathering is assembling, render its already arrived
 // residents inside the hall, instead of letting them vanish or block the
 // entrance. The actual game only begins when the last cast member arrives.
 const pending=world.metadata?.groupOutings?.pending;
 if(!show&&hall&&pending?.ruleId==='retroGame'&&pending.venueId===e.facilityId&&P){
  const cast=pending.residents.map(id=>world.residents.get(String(id))).filter(r=>r?.ai?.inside&&r.ai.mode==='group-arrived');
  const slots=pending.residents;
  for(const r of cast){const i=slots.indexOf(String(r.id)),col=i%7,row=Math.floor(i/7),x=e.x+40+col*40,y=e.y+171+row*40;
   if(P.ready(r.name))P.draw(ctx,r,'idle',x,y,{scale:.58,stamp,direction:'south',tone:'day'});
  }
 }
 // Attached sign, not a ground texture. Show real participants only during
 // their outing, with a separate explicit test indicator when applicable.
 ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const sign=d.short,w=Math.max(68,ctx.measureText(sign).width+16),x=e.x+e.w/2,y=e.y+e.h-18;
 ctx.fillStyle='#62462e';ctx.fillRect(x-w/2+5,y+5,3,7);ctx.fillRect(x+w/2-8,y+5,3,7);ctx.fillRect(x-w/2,y-9,w,18);ctx.fillStyle='#d9b47b';ctx.fillRect(x-w/2+2,y-7,w-4,14);ctx.fillStyle='#523b29';ctx.fillText(sign,x,y);
 if(show){const text=(show===preview?'試遊：':'')+(show.names.length>=6?(show.ruleId==='retroGame'?'全員集合！ ':'')+show.names.length+'人で遊んでいる':show.names.join('・')),tw=Math.min(e.w-12,Math.max(80,ctx.measureText(text).width+15));ctx.fillStyle='#3e5a3eea';ctx.fillRect(x-tw/2,e.y+7,tw,19);ctx.fillStyle='#fff3cd';ctx.fillText(text,x,e.y+16,tw-6);}
 const spoken=show&&window.GANISASU_GROUP_EVENTS?.streamLine(show,stamp-show.at);
 if(spoken){
  // Anchor to the actual seated host in the physical event venue. Use
  // world-pixel lettering instead of shrinking text with the stage.
  const stageW=hall?e.w-48:e.w,k=stageW/480,hostX=e.x+(e.w-stageW)/2+(spoken.index===0?170:298)*k;
  ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const bw=Math.min(e.w-14,Math.max(72,ctx.measureText(spoken.text).width+14)),bh=25;
  const center=Math.max(e.x+7+bw/2,Math.min(e.x+e.w-7-bw/2,hostX));
  const top=e.y+(hall?62:40)+58*k;
  ctx.fillStyle='#fff8df';ctx.strokeStyle='#795d40';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.roundRect(center-bw/2,top,bw,bh,5);ctx.fill();ctx.stroke();
  const sx=Math.max(center-bw/2+7,Math.min(center+bw/2-7,hostX));
  ctx.beginPath();ctx.moveTo(sx-5,top+bh);ctx.lineTo(hostX,top+bh+6);ctx.lineTo(sx+5,top+bh);ctx.fill();ctx.stroke();
  ctx.fillStyle='#4c3b2b';ctx.fillText(spoken.text,center,top+bh/2,bw-10);
 }
 ctx.restore();
}
window.GANISASU_GROUP_DISTRICT={TILE,WIDTH,HEIGHT,OLD_HEIGHT,VERSION,DEFS,byId,venueAlias,venue,restBench,augment,paintTerrain,migrate,upgrade,boundaries,extendIndex,prepare,renderVenue,previewEvent,previewState};
})();
