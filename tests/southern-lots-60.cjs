/* V59's landscape migration preserves northern state and edited tiles. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const w={},cx=vm.createContext({window:w,Math,Date,console});
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/object-catalog','engine/group-events','engine/group-district']) {
 const src=fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8');
 vm.runInContext(f==='engine/group-district'?src.replace('restBench,augment,','restBench,addEntities,augment,'):src,cx);
}
const D=w.GANISASU_GROUP_DISTRICT,T=w.GANISASU_BOX_TILE_MAP,data=w.GANISASU_WORLD_DATA;
const a=T.create({width:800,height:2120,tileSize:40});D.paintTerrain(a,true);
a.set(2,2,1);a.set(1,40,1);
const oldTerrain=a.serialize(),oldEntities=D.addEntities(true),oldFacilities=[...D.DEFS.map(d=>D.venue(d).facility),D.restBench(true).facility];
const oldBuilding={id:'b_original',kind:'building',x:90,y:1059,w:160,h:135,data:{type:'architectOffice',lotId:'lotWest'}};
const residents=[{id:'r1',wx:400,wy:1420,ai:{mode:'idle'},relationships:{r2:5}}],events=[{id:'old-event'}];
const previous={width:800,height:2120,terrain:oldTerrain,entities:[...oldEntities,oldBuilding],facilities:oldFacilities,residents,events,metadata:{groupDistrictVersion:3,expansionUnlocked:true,architectUnlocked:true,wardrobe:{keep:true}}};
const upgraded=D.upgrade(previous);
assert.equal(upgraded.metadata.groupDistrictVersion,4);assert.equal(upgraded.residents,residents);assert.equal(upgraded.events,events);assert.equal(upgraded.entities.find(x=>x.id==='b_original'),oldBuilding);
for(const lot of data.lots.filter(x=>x.district)){const e=upgraded.entities.find(x=>x.id==='plot_'+lot.id);assert.ok(e?.unlocked&&!e.occupied);assert.equal(e.x%40,0);assert.equal(e.y%40,0);assert.equal(e.w%40,0);assert.equal(e.h%40,0);}
assert.equal(upgraded.facilities.find(f=>f.id==='benchDistrictRest').entrance.y,D.restBench().facility.entrance.y);
for(const f of oldFacilities.filter(f=>f.eventOnly))assert.equal(upgraded.facilities.find(q=>q.id===f.id),f);
for(const k of ['cells','coverage','variation','maskBits','materialBits']){const bits=k.endsWith('Bits'),n=bits?70000:700;assert.deepEqual(upgraded.terrain[k].slice(0,n),oldTerrain[k].slice(0,n));const pos=40*20+1;assert.deepEqual(upgraded.terrain[k].slice(pos*(bits?100:1),(pos+1)*(bits?100:1)),oldTerrain[k].slice(pos*(bits?100:1),(pos+1)*(bits?100:1)));}
assert.equal(D.upgrade(upgraded),upgraded);
const fresh=D.addEntities(),missing=fresh.filter(e=>!upgraded.entities.some(q=>q.id===e.id));
assert.equal(missing.length,0);
console.log('PASS V59 default landscape migration: 2 new unlocked grid plots, edited tile + entire north + existing buildings + residents/event history retained, bench and event positions valid, idempotent reload');
