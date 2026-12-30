/* 南のイベントエリア — native 40px ground panels and independent venues.
 * The original 20x35 plaza is unchanged. This extension is an additional
 * 20x18 panel area; the old southern gate is the connecting entrance. */
(()=>{
'use strict';
const TILE=40,WIDTH=800,OLD_HEIGHT=1400,HEIGHT=2120,VERSION=2;
// IDs are retained as legacy save/editor keys only. The stable facility is
// a space, with a neutral label, floor type and reusable capabilities.
const DEFS=Object.freeze([
 {id:'benchpress',title:'屋根付き広場',short:'屋根付き広場',spaceType:'shelter',capabilities:['flat','table','gather'],tileX:1,tileY:36,previousPeople:3,pad:'stone'},
 {id:'golf',title:'芝生広場',short:'芝生広場',spaceType:'garden',capabilities:['grass','gather'],tileX:11,tileY:36,previousPeople:2,pad:'grass'},
 {id:'sushi',title:'交流テラス',short:'交流テラス',spaceType:'terrace',capabilities:['flat','table','gather'],tileX:1,tileY:44,previousPeople:3,pad:'stone'},
 {id:'stream',title:'多目的ホール',short:'多目的ホール',spaceType:'hall',capabilities:['flat','table','gather'],tileX:11,tileY:44,previousPeople:2,pad:'stone'}
].map(d=>Object.freeze({...d,capabilities:Object.freeze(d.capabilities),tileW:8,tileH:6,people:4})));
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
function addEntities(){
 const entities=DEFS.map(d=>venue(d).entity);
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
// Extended native draft index is opt-in; the old editor's 20×35 base
// remains valid and unchanged. New venues are movable in whole tiles only.
function extendIndex(base){
 const district=addEntities().map(e=>({id:e.id,asset:e.asset||'',type:e.asset||e.kind,kind:e.kind,category:e.category,editable:false,movable:e.kind==='group-venue',x:e.x,y:e.y,w:e.w,h:e.h,facilityId:e.facilityId||null,name:e.label||e.id,placement:e.placement?{...e.placement}:null}));
 return {...base,base:base.base+'-district52',height:HEIGHT,facilityCount:(base.facilityCount||0)+DEFS.length,entities:[...base.entities,...district]};
}
const boundaries=()=>[
 {type:'rect',x:14,y:18,w:16,h:2066},{type:'rect',x:770,y:18,w:16,h:2066},
 {type:'rect',x:22,y:16,w:756,h:15},{type:'rect',x:18,y:2084,w:764,h:18}
];
function augment(bundle){
 if(bundle.height===HEIGHT&&bundle.metadata?.groupDistrictVersion===VERSION)return bundle;
 if(bundle.width!==WIDTH||bundle.height!==OLD_HEIGHT)throw Error('Unrecognized plaza size');
 return {...bundle,height:HEIGHT,entities:[...bundle.entities,...addEntities()],facilities:[...bundle.facilities,...DEFS.map(d=>venue(d).facility)],metadata:{...bundle.metadata,groupDistrictVersion:VERSION}};
}
function paintTerrain(map){
 if(map.width!==WIDTH||map.height!==HEIGHT||map.tileSize!==TILE)throw Error('Unexpected event district panels');
 const stone=window.GANISASU_BOX_TILE_MAP.TERRAIN.STONE;
 // A continuous 2-panel promenade through the previous south gate.
 map.fillRect(9,35,2,17,stone);map.fillRect(1,42,18,1,stone);map.fillRect(1,50,18,1,stone);
 for(const d of DEFS)if(d.pad==='stone')map.fillRect(d.tileX,d.tileY+2,d.tileW,d.tileH-2,stone);
 return map;
}
// Re-label v52 places in-place, preserving moved facility positions, slots,
// terrain, actor data and active event's venue ID. No asset/event reconstruction.
function upgrade(previous){
 if(previous.width!==WIDTH||previous.height!==HEIGHT)throw Error('Unsupported shared district save');
 if(previous.metadata?.groupDistrictVersion===VERSION)return previous;
 const specs=new Map(DEFS.map(d=>['district_'+d.id,d])),fSpecs=new Map(DEFS.map(d=>['venue_'+d.id,d]));
 const entities=previous.entities.map(e=>{const d=specs.get(e.id);if(!d)return e;const {groupRuleId,...rest}=e;return {...rest,spaceKey:d.id,spaceType:d.spaceType,label:d.title};});
 const facilities=previous.facilities.map(f=>{const d=fSpecs.get(f.id);if(!d)return f;const {groupVenueRule,...rest}=f;const defaults=slotsFor(d,rest.entrance),prior=rest.slots||[];
  return {...rest,name:d.title,kind:'shared-space',spaceType:d.spaceType,capabilities:[...d.capabilities],capacity:d.people,slots:[...prior,...defaults.slice(prior.length)]};});
 return {...previous,entities,facilities,metadata:{...previous.metadata,groupDistrictVersion:VERSION}};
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
 return {...previous,height:HEIGHT,terrain,entities:[...previous.entities,...bundle.entities.filter(e=>e.id.startsWith('district_')&&!ids.has(e.id))],facilities:[...previous.facilities,...bundle.facilities.filter(f=>f.eventOnly&&!fids.has(f.id))],metadata:{...previous.metadata,groupDistrictVersion:VERSION}};
}
const assets={};let prepared=null,preview=null;
function prepare(){
 if(prepared)return prepared;
 prepared=Promise.all(DEFS.map(d=>new Promise(resolve=>{if(typeof Image==='undefined')return resolve(false);const im=new Image();im.onload=()=>{assets[d.id]=im;resolve(true)};im.onerror=()=>resolve(false);im.src=d.id==='benchpress'?'./js/assets/group-district-53/pavilion.webp':'./js/assets/group-district-52/'+d.id+'.webp'+(typeof location!=='undefined'?'?v=plaza-52':'');})));
 return prepared;
}
function previewEvent(ruleId,world,stamp=Date.now()){
 const G=window.GANISASU_GROUP_EVENTS,rule=G?.byId(ruleId);if(!rule||!window.GANISASU_ROSTER_DEMO||!world)return null;
 const venues=G.venuesFor(world,ruleId),active=world.metadata?.groupOutings?.active;
 // Avoid painting an artificial demo over a real ongoing event.
 const f=venues.find(v=>v.id!==active?.venueId)||venues[0];if(!f)return null;
 preview={ruleId,venueId:f.id,names:[...rule.names],residents:rule.names.map(n=>'preview-'+n),at:stamp,until:stamp+24000,duration:24000};return preview;
}
function renderVenue(ctx,e,world,stamp){
 const d=byId(e.spaceKey||e.groupRuleId),P=window.GANISASU_CHARACTER_POSES;if(!d)return;
 const active=world.metadata?.groupOutings?.active,show=active?.venueId===e.facilityId&&stamp<active.until?active:preview?.venueId===e.facilityId&&stamp<preview.until?preview:null;
 const scene=show&&window.GANISASU_GROUP_SCENES?.[show.ruleId];
 const bg=assets[d.id];
 ctx.save();ctx.imageSmoothingEnabled=false;
 // A painted tile is separate from this placement; simple contact edging
 // unifies its base with the existing path paving without flattening the map.
 ctx.strokeStyle='#8a7955';ctx.lineWidth=2;ctx.strokeRect(e.x+1,e.y+1,e.w-2,e.h-2);
 // The terrain renderer already painted the grass/stone panels. Do not
 // repaint their pixels; the venue structure and props are independent.
 if(bg?.complete&&bg.naturalWidth){const w=Math.min(e.w-12,174*bg.naturalWidth/bg.naturalHeight),h=w*bg.naturalHeight/bg.naturalWidth;ctx.drawImage(bg,e.x+(e.w-w)/2,e.y+2,w,h);}
 else{ctx.fillStyle='#967b53';ctx.fillRect(e.x+15,e.y+15,e.w-30,4);}
 // Equipment is a temporary event layer, not part of the place itself.
 // When idle, the landscaped open floor is genuinely empty and reusable.
 if(scene&&show&&P&&show.names.every(n=>P.ready(n))){
  ctx.save();ctx.translate(e.x,e.y+40);ctx.scale(e.w/480,e.w/480);scene(ctx,{...show,activityOnly:true,inPlaza:true,hideLabels:true},Math.max(0,stamp-show.at),P);ctx.restore();
 }
 // Attached sign, not a ground texture. Show real participants only during
 // their outing, with a separate explicit test indicator when applicable.
 ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const sign=d.short,w=Math.max(72,ctx.measureText(sign).width+20),x=e.x+e.w/2,y=e.y+e.h-18;
 ctx.fillStyle='#64503b';ctx.fillRect(x-w/2,y-10,w,20);ctx.fillStyle='#fff1cf';ctx.fillRect(x-w/2+2,y-8,w-4,16);ctx.fillStyle='#42553a';ctx.fillText(sign,x,y);
 if(show){const text=(show===preview?'試遊：':'')+show.names.join('・'),tw=Math.min(e.w-12,Math.max(80,ctx.measureText(text).width+15));ctx.fillStyle='#3e5a3eea';ctx.fillRect(x-tw/2,e.y+7,tw,19);ctx.fillStyle='#fff3cd';ctx.fillText(text,x,e.y+16,tw-6);}
 ctx.restore();
}
window.GANISASU_GROUP_DISTRICT={TILE,WIDTH,HEIGHT,OLD_HEIGHT,VERSION,DEFS,byId,venue,augment,paintTerrain,migrate,upgrade,boundaries,extendIndex,prepare,renderVenue,previewEvent};
})();
