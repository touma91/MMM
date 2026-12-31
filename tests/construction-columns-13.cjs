const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const window={},context=vm.createContext({window});
for(const file of ['world/data','engine/construction-columns'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+file+'.js','utf8'),context);
const C=window.GANISASU_CONSTRUCTION_COLUMNS;
const g={residents:[],discovered:[],world:{expansionUnlocked:false,builtBuildings:[]}};
const pending=()=>JSON.parse(JSON.stringify(g.constructionColumns.pending));
const scan=(...built)=>C.collect(g,built);
const ack=()=>{const p=pending()[0];assert(p);assert(C.acknowledge(g,p.id));return p};
scan();assert.deepEqual(pending(),[]);
g.residents.push({name:'ぶっち'},{name:'けつっち'});scan();assert.deepEqual(pending(),[]);
g.residents.push({name:'おふうっち'});scan();assert.equal(pending()[0].kind,'expansion');scan();assert.equal(pending().length,1);
ack();scan();assert.equal(pending().length,0);
g.world.expansionUnlocked=true;scan();assert.deepEqual(pending()[0].items,['architectOffice']);ack();
const office={type:'architectOffice',lotId:'lotWest',builtAt:1};
g.world.builtBuildings.push(office);g.world.architectUnlocked=true;
scan(office);assert.equal(pending()[0].kind,'complete');assert.deepEqual(pending()[1].items,['sportsClub','library']);
scan(office);assert.equal(pending().length,2);
ack();ack();scan();assert.equal(pending().length,0);
g.discovered.push('つむごん','だいっち');scan();assert.deepEqual(pending()[0].items,['flowerShop','gameCorner']);
const reload=JSON.parse(JSON.stringify(g));C.collect(reload);assert.equal(reload.constructionColumns.pending.length,1);ack();
for(const [i,type] of ['sportsClub','library','flowerShop','gameCorner'].entries()){
 const b={type,lotId:'l'+i,builtAt:10+i};g.world.builtBuildings.push(b);scan(b);assert.deepEqual(ack().items,[type]);
}
g.world.builtBuildings.splice(0,1);scan();assert.equal(pending().length,0);
const rebuild={...office,builtAt:20};g.world.builtBuildings.push(rebuild);scan(rebuild);assert.deepEqual(ack().items,['architectOffice']);
const old={residents:g.residents,discovered:g.discovered,world:g.world};C.collect(old);assert.equal(old.constructionColumns.pending.length,0);
assert.equal(g.constructionColumns.read.length,6);assert.equal(g.constructionColumns.pending.length,0);
console.log('PASS: 3-resident expansion, office-first, grouped unlocks, all five completion cards, reload, demolition/rebuild, legacy baseline');
