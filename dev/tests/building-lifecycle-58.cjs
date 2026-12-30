/* Ver.58 construction gates, safe demolition/rebuild and legacy metadata
 * migration; no dependencies or actual owner save data. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8');
class El {
 constructor(tag){this.tagName=tag;this.children=[];this.parentNode=null;this.hidden=false;this.className='';this.textContent='';this.attrs={};}
 append(...els){for(const el of els){el.parentNode=this;this.children.push(el);}}
 appendChild(el){this.append(el);}
 after(el){const i=this.parentNode.children.indexOf(this);this.parentNode.children.splice(i+1,0,el);el.parentNode=this.parentNode;}
 setAttribute(k,v){this.attrs[k]=v;}
 querySelector(sel){const match=e=>sel.startsWith('#')?e.id===sel.slice(1):sel.startsWith('.')?e.className.split(' ').includes(sel.slice(1)):e.tagName===sel;for(const el of this.children){if(match(el))return el;const found=el.querySelector(sel);if(found)return found;}return null;}
 focus(){}
}
const body=new El('body'),head=new El('head'),room=new El('div'),header=new El('div');
room.id='interiorScreen';header.className='v9-room-header';room.append(header);body.append(room);
const chooser={innerHTML:''},intro={textContent:''},modal={classList:{remove(){}}};
const document={head,body,createElement:tag=>new El(tag),getElementById:id=>({buildChoices:chooser,buildIntro:intro,buildModal:modal}[id]||body.querySelector('#'+id))};
const message=[],w={v9AnnounceBuild:t=>message.push(t)},game={residents:[],discovered:[],world:{builtBuildings:[],expansionUnlocked:true}};
const cx=vm.createContext({window:w,s:game,game,world:game.world,document,Date,console,URLSearchParams});
for(const f of ['world/data','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/workplace-building-ui'])vm.runInContext(read(f),cx);
const d=w.GANISASU_WORLD_DATA,types=Object.keys(d.buildingMeta);
assert.deepEqual(types,['architectOffice','sportsClub','library','flowerShop','gameCorner']);
assert.deepEqual(types.map(t=>d.buildingMeta[t].owner),['ぶっち','けつっち','おふうっち','つむごん','だいっち']);
assert.deepEqual(types.map(t=>d.buildingMeta[t].name),['ぶっちの建築士事務所','けつっちスポーツクラブ','おふうっちの小さな学校','つむごんのお洋服屋さん','だいっちのピザ屋さん']);
const world=game.world;Object.assign(cx,{buildingMeta:d.buildingMeta,lots:d.lots,canBuildOnLot:d.canBuildOnLot,hasArchitectOffice:d.hasArchitectOffice,V10:{selectedLot:'lotWest'},now:()=>1000,buildGrid(){},buildObjectList(){},saveV10(){},drawPlaza(){}});
w.V10=cx.V10;
const v9=read('legacy/world-v9'),v10=read('world-v10');
vm.runInContext(v9.slice(v9.indexOf('const buildingDefs='),v9.indexOf('const lotDefs=')),cx);
vm.runInContext(v9.slice(v9.indexOf('function buildingAccess(type)'),v9.indexOf('window.v9Build=function(type)')),cx);
vm.runInContext('window.renderBuildChoices=renderBuildChoices;',cx);
vm.runInContext('const actualBuildingAccess=window.GANISASU_WORLD_DATA.buildingAccess;'+v10.slice(v10.indexOf('window.v9Build=function(type)'),v10.indexOf('window.updateWorldResidents=')).replaceAll('buildingAccess(type,game.residents||[],world,game.discovered||[])','actualBuildingAccess(type,game.residents||[],world,game.discovered||[])'),cx);
const opts=()=>{w.renderBuildChoices();return [...chooser.innerHTML.matchAll(/data-building-type="([^"]+)"\s+([^>]+)>/g)].map(m=>[m[1],!m[2].includes('disabled')]);};
assert.deepEqual(opts(),types.map(t=>[t,false]));
for(const t of types)w.v9Build(t);assert.equal(world.builtBuildings.length,0);
game.discovered=['ぶっち','けつっち'];assert.equal(d.buildingAccess('architectOffice',[],world,game.discovered).ownerPresent,false);assert.deepEqual(opts(),types.map(t=>[t,t==='architectOffice']));
assert.match(chooser.innerHTML,/広場に送り出すと仕事を始める/);
w.v9Build('architectOffice');assert.equal(world.architectUnlocked,true);assert.equal(world.builtBuildings.length,1);
assert.deepEqual(opts(),types.map(t=>[t,t==='sportsClub']));assert.match(chooser.innerHTML,/建設済み/);
w.V10.selectedLot='lotCenter';w.v9Build('architectOffice');assert.equal(world.builtBuildings.length,1);
w.v9Build('library');assert.equal(world.builtBuildings.length,1);
w.v9Build('sportsClub');assert.equal(world.builtBuildings.length,2);const first=world.builtBuildings[0],other=world.builtBuildings[1];
game.residents=[{id:'one',name:'ぶっち',ai:{mode:'visit',inside:true,facilityId:first.id,reserved:true,path:[{x:2,y:3}],roomPlan:{}}},{id:'two',name:'たけっち',ai:{mode:'walk',targetFacility:first.id,facilityId:first.id,reserved:true}},{id:'three',name:'けつっち',ai:{mode:'visit',facilityId:other.id,inside:true,reserved:true}}];
const adapter=w.GANISASU_BOX_LEGACY_ADAPTER,initial=adapter.fromLegacy({data:d,residents:game.residents,world});
const engine={state:{residents:new Map(initial.residents.map(r=>[String(r.id),r])),entities:new Map(initial.entities.map(e=>[String(e.id),e])),facilities:new Map(initial.facilities.map(f=>[String(f.id),f])),revision:0,metadata:{}},events:[]};
engine.editor={remove(id){assert.ok(engine.events.includes('release:'+id));engine.events.push('remove:'+id);engine.state.entities.delete(id);},replace(id,changes){Object.assign(engine.state.entities.get(id),changes);}};
engine.entityStore={add(e){engine.state.entities.set(e.id,e);return e;},update(id,changes){Object.assign(engine.state.entities.get(id),changes);}};
engine.collision={add(){}};
engine.model={addFacility(f){engine.state.facilities.set(f.id,f);},addResident(r){engine.state.residents.set(r.id,r);}};
engine.simulation={resetToIdle(r){r.ai={mode:'idle',facilityId:null,reserved:false,inside:false};},releaseWorkplace(id){engine.events.push('release:'+id);for(const r of engine.state.residents.values())if(r.ai.facilityId===id||r.ai.targetFacility===id)this.resetToIdle(r);}};
for(const id of ['one','two'])engine.state.residents.get(id).ai={mode:'visit',facilityId:first.id,inside:true,reserved:true};
const sync=w.GANISASU_BOX_LEGACY_SYNC.create({engine,adapter,data:d});
w.V10.boxWorldSync=sync;w.V10.currentBuilding=first.id;
w.v10CloseInterior=()=>w.GANISASU_WORKPLACE_BUILDING_UI.hide();
const ui=w.GANISASU_WORKPLACE_BUILDING_UI;
assert.equal(ui.show('onsen'),false);assert.equal(ui.show(first.id),true);assert.equal(document.getElementById('workplaceBuildingControls').hidden,false);
document.getElementById('workplaceDemolish').onclick();assert.equal(document.getElementById('workplaceDemolitionPrompt').hidden,false);
assert.equal(world.builtBuildings.length,2);document.getElementById('workplaceDemolitionCancel').onclick();assert.equal(world.builtBuildings.length,2);
document.getElementById('workplaceDemolish').onclick();document.getElementById('workplaceDemolitionConfirm').onclick();
assert.deepEqual(world.builtBuildings,[other]);assert.equal(world.architectUnlocked,true);assert.equal(game.residents[0].ai.facilityId,null);assert.equal(game.residents[0].ai.inside,false);assert.equal(game.residents[1].ai.reserved,false);
assert.equal(game.residents[2].ai.facilityId,other.id);assert.equal(game.discovered.length,2);
assert.equal(engine.state.facilities.has(first.id),false);assert.equal(engine.state.entities.has(first.id),false);
assert.equal(engine.state.entities.get('plot_lotWest').occupied,false);assert.equal(engine.state.residents.get('one').ai.facilityId,null);
assert.deepEqual(engine.events,['release:'+first.id,'remove:'+first.id]);assert.equal(engine.state.metadata.architectUnlocked,true);
assert.equal(document.getElementById('workplaceBuildingControls').hidden,true);
// Reload of v9 migration must preserve the gate even after the office is gone.
const serialized=JSON.parse(JSON.stringify(world));
vm.runInContext(v9.slice(v9.indexOf('function createWorld()'),v9.indexOf('const world=createWorld();')).replace('const now','const now'),cx);
vm.runInContext('window.migrateWorldTest=()=>createWorld()',cx);
const migrated=w.migrateWorldTest();assert.equal(migrated.architectUnlocked,true);assert.equal(migrated.builtBuildings.length,1);
assert.equal(d.hasArchitectUnlock(serialized),true);
assert.equal(d.canBuildOnLot('library','lotWest',[],serialized,['おふうっち']),true);
assert.equal(d.canBuildOnLot('library','lotCenter',[],serialized,['おふうっち']),false);
assert.equal(d.canBuildOnLot('flowerShop','lotWest',[],serialized,['まゆっち']),false);
assert.equal(d.canBuildOnLot('flowerShop','lotWest',[{name:'つむごん'}],serialized,[]),true);
// Old buildings (even when their new named owner is absent) remain, and are migratable.
const f=engine.state.facilities.get(other.id);assert.equal(f.owner,'けつっち');assert.equal(f.workplace,true);assert.equal(f.interior,'sports');
f.owner=undefined;f.interior=undefined;f.name='旧スポーツクラブ';f.workplace=false;
sync.sync({residents:game.residents,world:serialized});assert.equal(f.owner,'けつっち');assert.equal(f.interior,'sports');assert.equal(f.workplace,true);
assert.equal(engine.state.facilities.has(other.id),true);assert.equal(engine.state.entities.get(other.id).data.lotId,'lotCenter');
// Ver.59's clothing boutique keeps the old flowerShop save identifier and geometry.
const oldFlower={id:'legacy-tsumugon-shop',type:'flowerShop',lotId:'lotEast',x:630,y:1155};
serialized.builtBuildings.push(oldFlower);
sync.sync({residents:game.residents,world:serialized});
const oldShopEntity=engine.state.entities.get(oldFlower.id),oldShopFacility=engine.state.facilities.get(oldFlower.id);
const oldShopCollision=JSON.stringify(oldShopEntity.collider),oldShopDoor=JSON.stringify(oldShopFacility.entrance);
oldShopFacility.name='つむごんのお花屋さん';oldShopFacility.icon='🌷';oldShopEntity.label='つむごんのお花屋さん';
sync.sync({residents:game.residents,world:serialized});
assert.equal(oldShopEntity.label,'つむごんのお洋服屋さん');assert.equal(oldShopFacility.name,'つむごんのお洋服屋さん');
assert.equal(oldShopFacility.icon,'👗');assert.equal(oldShopFacility.owner,'つむごん');assert.equal(oldShopFacility.interior,'shop');
assert.equal(oldShopEntity.type,'flowerShop');assert.deepEqual(serialized.builtBuildings.at(-1),oldFlower);
assert.equal(JSON.stringify(oldShopEntity.collider),oldShopCollision);assert.equal(JSON.stringify(oldShopFacility.entrance),oldShopDoor);

for(const type of types){
 const b={id:'structure_'+type,type,lotId:'lotWest',x:170,y:1155};const pack=adapter.fromLegacy({data:d,residents:[],world:{builtBuildings:[b]}});
 const v=pack.facilities.find(x=>x.id===b.id);assert.equal(v.owner,d.buildingMeta[type].owner);assert.equal(v.interior,d.buildingMeta[type].interior);assert.equal(v.trait,d.buildingMeta[type].trait);assert.ok(v.workplace);
}
console.log('PASS five owner gates; direct UI and bypass checks; confirmed demolition releases residents/collider, frees parcel and retains other buildings and discoveries; permanent architect unlock survives save migration; five facility metadata migrations');
