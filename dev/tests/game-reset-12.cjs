/* Exercise the actual player-facing reset handler with disposable saves.
 * No real localStorage or production game data is read or written. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const core=fs.readFileSync(__dirname+'/../js/legacy/core.js','utf8');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const source=fs.readFileSync(__dirname+'/../js/engine/game-reset.js','utf8');
const setup=core.slice(core.indexOf("const KEY="),core.indexOf('\nlet s;'));
const gameKey='uchino_minna_tchi_v01',boxKey='ganisasu_box_world_v1',bgmKey='ganisasu_town_bgm_v1';
const original=JSON.stringify({stage:3,name:'ぶっち',care:7,residents:[{name:'ぶっち'}],discovered:['ぶっち'],world:{builtBuildings:[{type:'architectOffice'}],unlockedEggs:['いおっち']},school:{points:90},wardrobe:{unlocked:['ice'],equipped:{}}});
const box=JSON.stringify({residents:[{name:'ぶっち'}],facilities:[{id:'office'}],metadata:{groupOutings:{active:{id:'event'}}}});
assert.match(html,/<footer class="town-footer">[\s\S]*?<button[^>]*id="gameResetButton"[^>]*onclick="resetGame\(\)"/);
function run({approve=true,demo=false,owner=true,steal=false,fail=false}={}){
 let currentOwner=owner,reloaded=0,redirect=null,confirmed=0,alerts=0,writes=[],failure=fail;
 const data=new Map([[gameKey,original],[boxKey,box],[bgmKey,'on'],['unrelated','keep']]);
 const location={href:demo?'https://touma91.github.io/MMM/dev/?boxworld=preview&roster=showcase':'https://touma91.github.io/MMM/?boxworld=preview',reload(){reloaded++;},replace(url){redirect=url;}};
 const localStorage={getItem(k){return data.get(k)??null;},setItem(k,v){writes.push(k);data.set(k,v);},removeItem(k){if(failure&&k===boxKey){failure=false;throw Error('simulated storage error');}writes.push(k);data.delete(k);}};
 const window={GANISASU_SAVE_SESSION:{owns:()=>currentOwner},...(demo?{GANISASU_ROSTER_DEMO:{storage:localStorage}}:{})};
 const ctx=vm.createContext({window,localStorage,location,URL,Date,console,confirm(message){confirmed++;assert.match(message,/リセット/);if(!demo)assert.match(message,/図鑑.*ポイント.*衣装/s);if(steal)currentOwner=false;return approve;},alert(){alerts++;}});
 vm.runInContext(setup+'\n'+source+'\nwindow.resetGame();',ctx);
 return {data,window,writes,reloaded,redirect,alerts,confirmed,ctx};
}
const c=run({approve:false});assert.equal(c.data.get(gameKey),original);assert.equal(c.data.get(boxKey),box);assert.equal(c.writes.length,0);assert.equal(c.reloaded,0);assert.equal(c.confirmed,1);
const r=run();const fresh=JSON.parse(r.data.get(gameKey));assert.equal(fresh.stage,0);assert.equal(fresh.care,0);assert.deepEqual(fresh.residents,[]);assert.deepEqual(fresh.discovered,[]);assert(!fresh.world&&!fresh.school&&!fresh.wardrobe);assert(!r.data.has(boxKey));assert.equal(r.data.get(bgmKey),'on');assert.equal(r.data.get('unrelated'),'keep');assert.deepEqual(r.writes,[gameKey,boxKey]);assert.equal(r.reloaded,1);assert(r.window.__ganisasuResetting);
vm.runInContext('window.resetGame()',r.ctx);assert.equal(r.reloaded,1);assert.equal(r.confirmed,1);
for(const opts of [{owner:false},{steal:true}]){const x=run(opts);assert.equal(x.reloaded,1);assert.equal(x.writes.length,0);assert.equal(x.data.get(gameKey),original);assert.equal(x.data.get(boxKey),box);}
const f=run({fail:true});assert.equal(f.alerts,1);assert.equal(f.reloaded,0);assert.equal(f.window.__ganisasuResetting,false);assert.equal(f.data.get(gameKey),original);assert.equal(f.data.get(boxKey),box);assert.equal(f.data.get(bgmKey),'on');
const d=run({demo:true});assert.equal(d.writes.length,0);assert.equal(d.data.get(gameKey),original);assert.equal(new URL(d.redirect).searchParams.get('resetTrial'),'1');assert.equal(new URL(d.redirect).searchParams.get('roster'),'showcase');assert(d.window.__ganisasuResetting);
console.log('PASS visible reset button, confirmation cancellation, complete two-layer reset, BGM/unrelated data retained, duplicate click prevention, stale owner, partial failure recovery, disposable preview');
