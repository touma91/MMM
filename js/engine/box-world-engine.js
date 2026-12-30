/* GANISASU BOX WORLD — engine composition root
 * The new engine is created in shadow mode first; legacy V10 remains the live renderer until parity checks pass.
 */
(()=>{
'use strict';
function create(options={}){
 const model=window.GANISASU_BOX_WORLD_MODEL.create(options.world||{});
 const state=model.state;
 const terrain=window.GANISASU_BOX_TILE_MAP.create({width:state.width,height:state.height,tileSize:options.tileSize||40});
 state.terrain=terrain;
 const perimeterColliders=options.boundaries||[
  {type:'rect',x:14,y:18,w:16,h:1338},
  {type:'rect',x:770,y:18,w:16,h:1338},
  {type:'rect',x:22,y:16,w:756,h:15},
  {type:'rect',x:22,y:1356,w:330,h:18},
  {type:'rect',x:448,y:1356,w:330,h:18}
 ];
 const colliders=[...perimeterColliders,...[...state.entities.values()].map(e=>e.collider).filter(Boolean)];
 const collision=window.GANISASU_BOX_COLLISION.create({width:state.width,height:state.height,bounds:{left:18,top:18,right:18,bottom:18},colliders});
 const grid=collision.buildGrid(state.cellSize);
 const pathfinder=window.GANISASU_BOX_PATHFINDER.create({cellSize:state.cellSize,terrain});
 const entityStore=window.GANISASU_BOX_ENTITY_STORE.create(model);
 const interactions=window.GANISASU_BOX_INTERACTIONS.create({world:state,collision,now:options.now,random:options.random});
 const groupEvents=options.groupEvents?window.GANISASU_GROUP_EVENTS?.create({world:state,collision,now:options.now,physical:!!options.groupPhysical}):null;
 const simulation=window.GANISASU_BOX_SIMULATION.create({world:state,pathfinder,grid,collision,interactions,groupEvents,cellSize:state.cellSize,now:options.now,random:options.random,speed:options.speed});
 const terrainRenderer=window.GANISASU_BOX_TERRAIN_RENDERER.create({images:options.images});
 const renderer=window.GANISASU_BOX_RENDERER.create({images:options.images,drawResident:options.drawResident,drawResidentLabel:options.drawResidentLabel,drawResidentBubble:options.drawResidentBubble,drawOverlay:options.drawOverlay,now:options.now,terrainRenderer});
 const camera=window.GANISASU_BOX_CAMERA.create({worldWidth:state.width,worldHeight:state.height,viewportWidth:options.viewportWidth||400,viewportHeight:options.viewportHeight||700,maxScale:4.5});
 const editor=window.GANISASU_BOX_EDITOR.create({world:state,terrain,entityStore,collision});
 const save=window.GANISASU_BOX_SAVE.create(options.storage);
 function diagnostics(){
  return {schemaVersion:state.schemaVersion,width:state.width,height:state.height,entities:state.entities.size,residents:state.residents.size,facilities:state.facilities.size,terrainTiles:terrain.cols*terrain.rows,gridCells:grid.cols*grid.rows,blockedCells:grid.grid.reduce((n,v)=>n+v,0),socialEvents:state.socialEvents||0,revision:state.revision};
 }
 function selfTest(){
  const map=window.GANISASU_BOX_TILE_MAP.create({width:80,height:80,tileSize:20,seeded:n=>(n%4)/4});
  map.set(1,1,window.GANISASU_BOX_TILE_MAP.TERRAIN.STONE);
  const coll=window.GANISASU_BOX_COLLISION.create({width:80,height:80,colliders:[{type:'rect',x:30,y:0,w:20,h:40}]});
  const g=coll.buildGrid(20),path=window.GANISASU_BOX_PATHFINDER.create({cellSize:20}).find(g,10,10,70,70,coll.isBlocked);
  const door=window.GANISASU_BOX_COLLISION.create({width:80,height:80,colliders:[{type:'poly',points:[[10,10],[70,10],[70,70],[10,70]],gaps:[{x:30,y:60,w:20,h:10}]}]});
  const dynamic=window.GANISASU_BOX_COLLISION.create({width:80,height:80}),dynamicGrid=dynamic.buildGrid(20),shape={type:'rect',x:10,y:10,w:20,h:20};
  dynamic.add(shape);const added=dynamic.isBlocked(20,20);dynamic.remove(shape);const removed=!dynamic.isBlocked(20,20);
  const editorTestModel=window.GANISASU_BOX_WORLD_MODEL.create({width:80,height:80,cellSize:20});
  const editorTestCollision=window.GANISASU_BOX_COLLISION.create({width:80,height:80});
  const editorTestStore=window.GANISASU_BOX_ENTITY_STORE.create(editorTestModel);
  const editorTest=window.GANISASU_BOX_EDITOR.create({world:editorTestModel.state,terrain:map,entityStore:editorTestStore,collision:editorTestCollision});
  const editorId='__box_world_self_test__';
  let editorPlacement=false,editorMove=false,editorRemoval=false;
  try{
   editorTest.place({id:editorId,x:20,y:20,w:20,h:20,layer:'object-back',collider:{type:'rect',x:20,y:20,w:20,h:20}});
   editorPlacement=editorTestCollision.isBlocked(30,30,1);
   editorTest.move(editorId,60,60);
   editorMove=!editorTestCollision.isBlocked(30,30,1)&&editorTestCollision.isBlocked(70,70,1);
   editorTest.remove(editorId);
   editorRemoval=!editorTestCollision.isBlocked(70,70,1)&&!editorTestModel.state.entities.has(editorId);
  }catch(error){editorPlacement=false;editorMove=false;editorRemoval=false;try{editorTest.remove(editorId);}catch(_){}}
 
  const colorPixels=new Uint8ClampedArray(80*80*4);
  for(let y=24;y<52;y++)for(let x=42;x<68;x++){const p=(y*80+x)*4;colorPixels[p]=28;colorPixels[p+1]=125;colorPixels[p+2]=176;colorPixels[p+3]=255;}
  const colorCanvas={width:80,height:80,getContext(){return {getImageData(){return {data:colorPixels};}};}};
  const colorImport=map.paintColorMask(colorCanvas,window.GANISASU_BOX_TILE_MAP.TERRAIN.WATER,(r,g,b)=>b>100&&g>75&&b>r*1.12&&g>r*1.08,.02,24);
  const maskRoundTrip=window.GANISASU_BOX_TILE_MAP.create({width:80,height:80,tileSize:20});maskRoundTrip.load(map.serialize());
  const pairWorld={residents:new Map([
   ['b',{id:'b',name:'ぶっち',wx:10,wy:10,relationships:{},ai:{mode:'idle'}}],
   ['t',{id:'t',name:'たけっち',wx:20,wy:10,relationships:{},ai:{mode:'idle'}}]
  ]),metadata:{}};
  const pairSystem=window.GANISASU_BOX_INTERACTIONS.create({world:pairWorld,now:()=>3000,random:()=>0});
  const pairEvents=pairSystem.update(3000);
  const pairEvent=pairEvents[0],pairDialogue=pairWorld.residents.get('b').ai.dialogue;
  const validInvitation=pairDialogue?pairEvent.deferTrip===true&&pairDialogue.turns[0].speaker==='たけっち'&&pairDialogue.turns[1].speaker==='ぶっち'&&pairSystem.finish(pairDialogue.until).length===1:pairWorld.residents.get('b').ai.bubble==='♨️';
  const specialPairAction=pairEvent?.ruleId==='butchi_takecchi_sauna'&&validInvitation&&(pairWorld.metadata.pairEvents?.butchi_takecchi_sauna||0)===1;
  const ordered=window.GANISASU_BOX_DEPTH.sort([{id:'front',depth:20},{id:'back',depth:10}]);
  const memory={value:null,setItem(k,v){this.value=v;},getItem(){return this.value;},removeItem(){this.value=null;}};
  const storage=window.GANISASU_BOX_SAVE.create(memory),payload={schemaVersion:1,id:'self-test',width:80,height:80,cellSize:20,entities:[{id:'one'}],residents:[{id:'r1'}],facilities:[],clock:{minutes:480,day:1}};
  storage.save(payload);const loaded=storage.load();
  const testCamera=window.GANISASU_BOX_CAMERA.create({worldWidth:800,worldHeight:1400,viewportWidth:300,viewportHeight:500});
  testCamera.zoomAt(1.25,100,120);const point=testCamera.screenToWorld(100,120),screen=testCamera.worldToScreen(point.x,point.y);
  const resizeCamera=window.GANISASU_BOX_CAMERA.create({worldWidth:800,worldHeight:1400,viewportWidth:400,viewportHeight:700});
  resizeCamera.resize(1200,2100);resizeCamera.zoomAt(1.5,600,1050);
  const resizedCenter=resizeCamera.screenToWorld(600,1050),centerScreen=resizeCamera.worldToScreen(400,700);
  let renderSmokeTest=null;
  if(typeof document!=='undefined'){
   try{const canvas=document.createElement('canvas');canvas.width=80;canvas.height=80;const ctx=canvas.getContext('2d');renderer.render(ctx,{terrain:map,entities:new Map(),residents:new Map()},{camera:{x:0,y:0,scale:1}});renderSmokeTest=true;}catch(error){renderSmokeTest=false;}
  }
  return {
   tileWrite:map.get(1,1)===window.GANISASU_BOX_TILE_MAP.TERRAIN.STONE,
   plazaFenceBlocked:collision.isBlocked(40,100),
   plazaGateOpen:!collision.isBlocked(400,1365),
   waterMaskImport:colorImport.painted>0&&map.get(2,1)===window.GANISASU_BOX_TILE_MAP.TERRAIN.WATER,
   specialPairAction,
   tileMaskSaveRoundTrip:maskRoundTrip.getMask(2,1)?.some(v=>v===1)===true,
   collision:coll.isBlocked(40,20),
   doorGapOpen:!door.isBlocked(40,65,2),
   pathExists:Array.isArray(path)&&path.length>0,
   dynamicCollider:added&&removed,
   editorPlacement,editorMove,editorRemoval,editorColliderLifecycle:editorPlacement&&editorMove&&editorRemoval,
   depthOrder:ordered[0].id==='back',
   saveRoundTrip:loaded?.entities?.[0]?.id==='one',
   cameraRoundTrip:Math.abs(screen.x-100)<.01&&Math.abs(screen.y-120)<.01,
   cameraResizeCenter:Math.abs(resizedCenter.x-400)<.01&&Math.abs(resizedCenter.y-700)<.01&&Math.abs(centerScreen.x-600)<.01&&Math.abs(centerScreen.y-1050)<.01,
   renderSmokeTest
  };
 }
 function renderToCanvas(canvas,renderOptions){if(!canvas?.getContext)throw new TypeError('A canvas is required');renderer.render(canvas.getContext('2d'),state,renderOptions);return canvas;}
 function persist(){return save.save(model.snapshot());}
 function restore(payload){
  const data=window.GANISASU_BOX_SAVE.migrate(payload);
  if(data.width!==state.width||data.height!==state.height||data.cellSize!==state.cellSize)throw new Error('Saved world dimensions do not match the active world');
  state.entities.clear();state.residents.clear();state.facilities.clear();
  for(const item of data.entities)model.addEntity(item);
  for(const item of data.residents)model.addResident(item);
  for(const item of data.facilities)model.addFacility(item);
  if(data.terrain)terrain.load(data.terrain);
  if(data.clock)state.clock={...data.clock};
  state.metadata=window.GANISASU_BOX_WORLD_MODEL.cloneValue(data.metadata||{});
  state.socialEvents=Number(data.socialEvents)||0;state.totalVisits=Number(data.totalVisits)||0;state.events=window.GANISASU_BOX_WORLD_MODEL.cloneValue(data.events||[]);
  collision.setAll([...perimeterColliders,...[...state.entities.values()].map(item=>item.collider).filter(Boolean)]);
  entityStore.rebuild();return diagnostics();
 }
 function load(){const data=save.load();if(!data)return null;if(data.error)return data;return restore(data);}
 return {state,model,terrain,collision,perimeterColliders,grid,pathfinder,entityStore,interactions,groupEvents,simulation,renderer,camera,editor,catalog:window.GANISASU_BOX_CATALOG,createObject:(type,placement)=>editor.place(window.GANISASU_BOX_CATALOG.create(type,placement)),save,diagnostics,selfTest,update:simulation.update,renderToCanvas,persist,restore,load,snapshot:model.snapshot};
}
window.GANISASU_BOX_ENGINE={create,version:1};
})();