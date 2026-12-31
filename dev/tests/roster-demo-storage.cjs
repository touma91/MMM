/* The showcase must not even read the user's real Storage object. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot(query,pathname="/MMM/"){
 let nativeTouches=0;
 const window={};
 Object.defineProperty(window,'localStorage',{configurable:true,get(){nativeTouches++;throw Error('Native Storage accessed in demo')}});
 const location={search:query,pathname};
 const document={open(){throw Error('unexpected failure')},write(){},close(){}};
 const ctx=vm.createContext({window,location,document,URLSearchParams,Date});
 for(const file of ['roster-catalog','roster-demo-storage','save-session-guard'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+file+'.js','utf8'),ctx);
 return {window,nativeTouches};
}
const demo=boot('?boxworld=preview&roster=showcase');
assert.equal(demo.nativeTouches,0);
assert.ok(demo.window.GANISASU_ROSTER_DEMO);
const storage=demo.window.localStorage,seed=JSON.parse(storage.getItem('uchino_minna_tchi_v01'));
assert.equal(seed.residents.length,14);assert.equal(seed.discovered.length,14);assert.equal(seed.stage,0);
assert.equal(storage.getItem('ganisasu_active_save_session_v1'),null);
storage.setItem('ganisasu_box_world_v1','demo data');assert.equal(storage.getItem('ganisasu_box_world_v1'),'demo data');
const fresh=boot('?boxworld=preview&roster=showcase');assert.equal(fresh.nativeTouches,0);assert.equal(fresh.window.localStorage.getItem('ganisasu_box_world_v1'),null);
const staging=boot('?boxworld=legacy','/MMM/dev/index.html');assert.equal(staging.nativeTouches,0);assert.ok(staging.window.GANISASU_ROSTER_DEMO);assert.equal(JSON.parse(staging.window.localStorage.getItem('uchino_minna_tchi_v01')).residents.length,14);
for(const [query,pathname] of [['?boxworld=preview&roster=showcase&resetTrial=1','/MMM/'],['?boxworld=legacy&resetTrial=1','/MMM/dev/index.html']]){
 const empty=boot(query,pathname);assert.equal(empty.nativeTouches,0);assert(empty.window.GANISASU_ROSTER_DEMO.emptyTrial);
 const reset=JSON.parse(empty.window.localStorage.getItem('uchino_minna_tchi_v01'));assert.equal(reset.stage,0);assert.equal(reset.care,0);assert.deepEqual(reset.residents,[]);assert.deepEqual(reset.discovered,[]);assert.equal(empty.window.localStorage.getItem('ganisasu_box_world_v1'),null);
}
const ordinary=boot('?boxworld=preview');assert.ok(!ordinary.window.GANISASU_ROSTER_DEMO);
assert.ok(!boot('?boxworld=preview&resetTrial=1').window.GANISASU_ROSTER_DEMO,'bare reset flag never enables demo or changes live save');
console.log('PASS demo never accesses native game/session storage; ordinary URL does not seed a demo; reload gets a clean fixture');
