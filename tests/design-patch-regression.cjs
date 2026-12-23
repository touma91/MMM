/* Regression for native editor patch preview; no game session or personal save. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const w={},ctx=vm.createContext({window:w,console,Math,Date});
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/park-layout','engine/save-system','engine/box-world-engine','design/native-patch'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8'),ctx);
const index=JSON.parse(fs.readFileSync(path.join(__dirname,'../js/design/base-index.json'),'utf8')),api=w.GANISASU_NATIVE_PATCH,data=w.GANISASU_WORLD_DATA,layout=w.GANISASU_BOX_PARK_LAYOUT;
const resident=(id,name,wx,wy)=>({id,name,wx,wy,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}});
let stamp=1000,rng=17;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
const bundle=layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data,residents:[resident('a','ぶっち',370,610),resident('b','たけっち',470,670)],world:{},now:()=>stamp}),w.GANISASU_BOX_CATALOG);
const e=w.GANISASU_BOX_ENGINE.create({world:bundle,now:()=>stamp,random,storage:{getItem(){throw Error('Unexpected save read')},setItem(){throw Error('Unexpected save write')},removeItem(){throw Error('Unexpected removal')}}});
const t=e.terrain,mask=new Uint8ClampedArray(t.width*t.height*4);
for(let y=0;y<t.height;y+=4)for(let x=0;x<t.width;x+=4)if(layout.roadAt(x,y))mask[(y*t.width+x)*4+3]=255;
t.paintMask({width:t.width,height:t.height,getContext(){return{getImageData(){return{data:mask}}}}},2,.01,100);
assert.equal(e.state.entities.size,index.entities.length);
assert.equal(e.state.facilities.size,index.facilityCount);assert.deepEqual([...e.state.entities.keys()],index.entities.map(x=>x.id));
const snapshot=e.snapshot(),plant=snapshot.entities.find(e=>index.entities.find(q=>q.id===e.id)?.editable&&e.collider?.type==='rect'&&e.x+e.w+3<782&&e.y+e.h<1356);
const p=api.empty();p.ops.push({op:'move',id:plant.id,x:plant.x+3,y:plant.y},{op:'paint',col:10,row:31,material:2},{op:'place',id:'edit_test_tree',type:'tree_round',x:45,y:1090});
api.apply(e,p,index);assert.equal(e.state.entities.get(plant.id).collider.x,plant.collider.x+3);assert.equal(e.state.entities.get('edit_test_tree').collider.type,'circle');assert.ok(e.collision.isBlocked(95,1194,2));assert.equal(e.terrain.get(10,31),2);assert.equal(JSON.stringify(e.snapshot().facilities),JSON.stringify(snapshot.facilities));assert.equal(e.state.residents.size,2);
assert.throws(()=>api.valid({...p,ops:[{op:'move',id:'onsen',x:20,y:30}]},index));
for(let i=0;i<2250;i++){stamp+=80;e.update(.08);for(const r of e.state.residents.values())assert.ok(r.ai.inside||!e.collision.isBlocked(r.wx,r.wy,7),'outside obstacle '+r.name)}
assert.ok([...e.state.residents.values()].every(r=>r.ai.visits>0));console.log('PASS native draft applied to real simulation, 3 minute isolated walking, collision, facility/roster unchanged', [...e.state.residents.values()].map(r=>r.ai.visits));
