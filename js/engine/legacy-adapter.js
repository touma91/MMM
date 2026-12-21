/* GANISASU BOX WORLD — migration bridge from the current V10 data contract */
(()=>{
'use strict';
function copyArray(value){return Array.isArray(value)?JSON.parse(JSON.stringify(value)):[];}
function copyObject(value){return value&&typeof value==='object'?JSON.parse(JSON.stringify(value)):{ };}
function fromLegacy(options={}){
 const data=options.data||window.GANISASU_WORLD_DATA,now=options.now||(()=>Date.now());
 if(!data)throw new Error('Legacy world data is unavailable');
 const catalog=window.GANISASU_BOX_CATALOG,entities=[];
 for(const item of [...(data.sceneObjects||[]),...(data.props||[])]){
  const definition=catalog?.get(item.asset)||null;
  const entity=definition?catalog.create(item.asset,{...item,id:item.id,depth:item.depth}):{...item};
  entity.kind='object';entity.category=definition?.category||'decoration';
  entity.layer=item.layer||definition?.layer||'object-back';
  entity.anchor=item.anchor||{x:item.w/2,y:item.h};
  entity.groundY=item.depth??(item.y+item.h);
  if(item.hit)entity.hit=JSON.parse(JSON.stringify(item.hit));
  if(item.collider)entity.collider=JSON.parse(JSON.stringify(item.collider));
  entities.push(entity);
 }
 for(const lot of data.lots||[]){
  const occupied=(options.world?.builtBuildings||[]).some(b=>b.lotId===lot.id);
  entities.push({id:'plot_'+lot.id,kind:'lot',layer:'ground-detail',x:lot.rect.x,y:lot.rect.y,w:lot.rect.w,h:lot.rect.h,
   unlocked:!!options.world?.expansionUnlocked,occupied,lot:JSON.parse(JSON.stringify(lot)),depth:lot.rect.y+lot.rect.h});
 }
 for(const building of options.world?.builtBuildings||[]){
  const meta=data.buildingMeta?.[building.type];
  const placement={id:building.id,x:building.x-80,y:building.y-96,w:160,h:135,depth:building.y+42};
  const entity=catalog?.get(building.type)?catalog.create(building.type,placement):
   {id:building.id,type:building.type,asset:building.type,kind:'building',category:'building',layer:'object-back',...placement,anchor:{x:80,y:135}};
  entity.kind='building';entity.category='building';entity.layer='object-back';entity.label=meta?.name||building.type;
  entity.collider={type:'poly',points:[[building.x-70,building.y-70],[building.x+70,building.y-70],[building.x+70,building.y+32],[building.x+18,building.y+48],[building.x-70,building.y+32]],gaps:[{x:building.x-18,y:building.y+24,w:36,h:28}]};
  entity.data=JSON.parse(JSON.stringify(building));entities.push(entity);
 }
 // The old ground illustration carried the park perimeter fence. Recreate it as independent
 // front-layer world entities with matching solid collision segments and a 90px south entrance.
 const addFence=(id,x,y,w,h,side)=>{
  entities.push({id,kind:'boundary',category:'boundary',layer:'object-front',x,y,w,h,side,depth:y+h,
   collider:{type:'rect',x,y,w,h}});
 };
 const fenceX=18,fenceY=18,fenceRight=782,segment=56;
 for(let x=fenceX;x<fenceRight;x+=segment)addFence('boundary_north_'+x,x,fenceY,Math.min(segment,fenceRight-x),18,'horizontal');
 for(let y=fenceY;y<1356;y+=42){
  const h=Math.min(42,1356-y);
  addFence('boundary_west_'+y,fenceX,y,18,h,'vertical');
  addFence('boundary_east_'+y,764,y,18,h,'vertical');
 }
 for(let x=18;x<355;x+=segment)addFence('boundary_south_west_'+x,x,1356,Math.min(segment,355-x),18,'horizontal');
 for(let x=445;x<782;x+=segment)addFence('boundary_south_east_'+x,x,1356,Math.min(segment,782-x),18,'horizontal');
 const residents=(options.residents||[]).map((r,index)=>{
  const ai=JSON.parse(JSON.stringify(r.ai||{}));
  // Legacy pathCells use grid indices; the new engine uses world-coordinate waypoints.
  // Start a fresh shadow schedule at the imported position without mutating the original save.
  ai.mode='idle';ai.path=[];ai.pathCells=[];ai.destination=null;ai.facilityId=null;ai.slotIndex=null;
  ai.reserved=false;ai.inside=false;ai.stalledAt=0;ai.nextThinkAt=now()+index*650;
  ai.needs=ai.needs||{energy:65,joy:65,satiety:60};ai.activityCounts=ai.activityCounts||{};
  return {...r,ai,traits:JSON.parse(JSON.stringify(r.traits||{})),layer:'resident',depth:Number(r.wy)||0};
 });
 const facilities=Object.values(data.facilities||{}).map(f=>JSON.parse(JSON.stringify(f)));
 for(const building of options.world?.builtBuildings||[]){
  const meta=data.buildingMeta?.[building.type];if(!meta)continue;
  facilities.push({id:building.id,name:meta.name,icon:meta.icon,capacity:meta.capacity||2,
   entrance:{x:building.x,y:building.y+55},slots:(meta.capacity||2)>=4?[{x:building.x-20,y:building.y+70},{x:building.x+20,y:building.y+70},{x:building.x-20,y:building.y+92},{x:building.x+20,y:building.y+92}]:[{x:building.x-20,y:building.y+70},{x:building.x+20,y:building.y+70},{x:building.x,y:building.y+82}],
   duration:18000,trait:building.type==='sportsClub'?'active':['architectOffice','library'].includes(building.type)?'smart':'social',built:building});
 }
 return {width:data.WORLD_W||800,height:data.WORLD_H||1400,cellSize:data.CELL||20,clock:{minutes:Number(options.world?.clock?.totalMinutes)||480,day:Number(options.world?.clock?.day)||1},metadata:{expansionUnlocked:!!options.world?.expansionUnlocked,unlockedEggs:copyArray(options.world?.unlockedEggs),pairEvents:copyObject(options.world?.pairEvents),totalVisits:Number(options.world?.totalVisits)||0},socialEvents:Number(options.world?.socialEvents)||0,totalVisits:Number(options.world?.totalVisits)||0,events:copyArray(options.world?.events),entities,residents,facilities};
}
window.GANISASU_BOX_LEGACY_ADAPTER={fromLegacy};
})();