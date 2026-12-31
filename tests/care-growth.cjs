/* Deterministic hybrid care logic, isolated from localStorage and rendering.
 * Current v38+ rules: no cooldown, no teen stage for new eggs. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const ctx=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/engine/care-growth.js'),'utf8'),ctx);
const G=ctx.window.GANISASU_CARE_GROWTH;
const catalog=[{name:'ぶっち',w:{social:3,food:1,active:1}},{name:'たけっち',w:{active:3,social:1,smart:1}},{name:'仮キャラ',w:{food:100}},{name:'つむごん',w:{}}];
const fresh=()=>({stage:0,care:0,age:0,name:'たまごっち',stats:{hunger:70,happy:65,energy:80,clean:80,love:0},traits:{},events:[],discovered:['以前の仲間'],residents:[{id:'original',name:'以前の仲間'}],world:{selectedEgg:'normal',unlockedEggs:[]}});
const clone=s=>JSON.parse(JSON.stringify(s));
const start=1000000;
function setup(s=fresh()){G.adopt(s,start);return s;}
function hatch(s){
 assert.equal(G.act(s,'warm',start+1,catalog).accepted,true);
 assert.equal(G.act(s,'warm',start+1,catalog).accepted,true);
 assert.equal(G.wait(s,'warm',start+1),0);
 G.tick(s,start+9999,catalog);assert.equal(s.stage,0);
 G.tick(s,start+10000,catalog);assert.equal(s.stage,1);assert.equal(s.growth.stageCare,0);
}
function finish(s,actions){
 const at=start+10001;actions.forEach(a=>assert.equal(G.act(s,a,at,catalog).accepted,true));
 assert.equal(s.stage,1);assert.equal(s.name,'たまごっち');assert.equal(s.care,7);
 G.tick(s,start+99999,catalog);assert.equal(s.stage,1);G.tick(s,start+100000,catalog);assert.equal(s.stage,3);
 assert.equal(G.view(s,start+100000).elapsed,100000);assert.equal(s.growth.result,s.name);
 assert.equal(s.residents[0].id,'original');assert.equal(s.discovered[0],'以前の仲間');assert.ok(s.discovered.includes(s.name));
}
{
 const s=setup();hatch(s);finish(s,['food','chat','bath','chat','sleep']);assert.equal(s.name,'ぶっち');assert.ok(s.events.includes('friend'));
 const before=JSON.stringify(s);G.tick(s,start+2*86_400_000,catalog);assert.equal(JSON.stringify(s),before);
 console.log('PASS time/care gates, repeatable actions, directly final, normal breed and unchanged prior collection');
}
{
 const s=setup();hatch(s);finish(s,['play','play','study','play','study']);assert.equal(s.name,'たけっち');
 assert.ok(s.events.includes('passion')&&s.events.includes('curious'));
 console.log('PASS Takecchi route and care events');
}
{
 const s=fresh();s.world.selectedEgg='tsumugon';s.world.unlockedEggs=['つむごん'];setup(s);
 assert.ok(G.act(s,'warm',start+1,catalog).accepted);s.world.selectedEgg='normal';assert.ok(G.act(s,'voice',start+2,catalog).accepted);
 G.tick(s,start+10000,catalog);assert.equal(s.growth.egg,'tsumugon');assert.equal(s.stage,1);
 finish(s,['food','bath','chat','sleep','study']);assert.equal(s.name,'つむごん');
 console.log('PASS unlocked hidden egg is locked to its final identity after first care');
}
{
 const s=setup();hatch(s);const t=start+10000,open=clone(s),closed=clone(s);
 for(let i=1;i<=240;i++)G.tick(open,t+i*60000,catalog);G.tick(closed,t+240*60000,catalog);
 for(const k of Object.keys(open.stats))assert.equal(open.stats[k],closed.stats[k],k);
 const reload=clone(closed),before=G.view(reload,t+240*60000);G.tick(reload,t+190*60000,catalog);const after=G.view(reload,t+190*60000);
 assert.equal(after.remaining,before.remaining);assert.equal(after.elapsed,before.elapsed);
 G.tick(reload,t+10*86_400_000,catalog);assert.ok(reload.stats.hunger>=20&&reload.stage===1);
 assert.equal(reload.residents[0].id,'original');assert.equal(reload.discovered[0],'以前の仲間');
 console.log('PASS open/closed decay, reload, backwards clock and harmless absence');
}
{
 const s=setup();G.act(s,'warm',start+1,catalog);G.act(s,'voice',start+2,catalog);
 G.tick(s,start+35*60_000,catalog);assert.equal(s.stage,1);assert.equal(s.growth.stageAt,start+10000);
 assert.equal(s.growth.stageCare,0);assert.equal(G.view(s,start+35*60_000).remaining,0);
 console.log('PASS offline hatch never skips child care');
}
{
 const old=fresh();old.stage=1;old.care=5;const before=JSON.stringify(old);assert.equal(G.adopt(old,start),null);assert.equal(JSON.stringify(old),before);
 const final=fresh();final.stage=3;final.name='以前の仲間';assert.equal(G.adopt(final,start),null);
 const teen=fresh();teen.stage=2;teen.care=7;teen.name='たけっち';teen.traits.social=100;
 teen.growth={version:1,phase:2,total:7,stageCare:0,startedAt:start,stageAt:start+330000,lastAt:start+330000,decayAt:start+330000,lastCare:{},values:{...teen.stats},identity:'たけっち'};
 G.tick(teen,start+330001,catalog);assert.equal(teen.stage,3);assert.equal(teen.name,'たけっち');assert.equal(teen.care,7);
 console.log('PASS legacy partial/final preserved, old teen migration retains named identity and counts');
}

{
 const s=setup();hatch(s);const at=start+10001;
 for(const a of ['sleep','bath','sleep','bath'])G.act(s,a,at,catalog);
 const resumed=clone(s);
 G.tick(resumed,start+240000,catalog);
 assert.equal(resumed.stage,1);assert.equal(G.view(resumed,start+240000).remaining,0);
 assert.equal(G.view(resumed,start+240000).stageCare,4);
 G.act(resumed,'sleep',start+240001,catalog);assert.equal(resumed.stage,3);
 assert.equal(resumed.care,7);
 const existing=clone(s);G.act(existing,'sleep',at,catalog);
 G.tick(existing,start+240000,catalog);assert.equal(existing.stage,3);
 assert.equal(existing.growth.stageAt,start+100000);
 console.log('PASS existing child saves honor shortened timer without skipping the five-care requirement');
}

// Ver.1.2 exact timing and care thresholds: 10s and 90s, never advance
// on time alone, and keep older saves' original stage start timestamp.
assert.equal(G.RULES[0].duration,10000);
assert.equal(G.RULES[1].duration,90000);
{
 const s=setup();G.act(s,'voice',start+1,catalog);
 G.tick(s,start+10000,catalog);assert.equal(s.stage,0);
 assert.equal(G.view(s,start+10000).remaining,0);
 const hatchAt=start+15000;
 assert.ok(G.act(s,'warm',hatchAt,catalog).accepted);
 assert.equal(s.stage,1);assert.equal(s.growth.stageAt,hatchAt);
 for(let i=0;i<4;i++)G.act(s,'play',hatchAt+1,catalog);
 G.tick(s,hatchAt+90000,catalog);assert.equal(s.stage,1);
 const before=clone(s);
 assert.equal(before.growth.stageCare,4);
 const finalAt=hatchAt+97000;
 assert.ok(G.act(before,'study',finalAt,catalog).accepted);
 assert.equal(before.stage,3);assert.equal(before.growth.stageAt,finalAt);
 assert.equal(before.growth.total,7);assert.deepEqual(before.residents,s.residents);
}
{
 // Simulate a save from the former 30s/180s system already in child phase.
 const s=setup();hatch(s);
 s.growth.stageAt=start+30000;s.growth.lastAt=start+80000;s.growth.decayAt=start+80000;
 for(let i=0;i<5;i++)G.act(s,'sleep',start+80000,catalog);
 const saved=clone(s);
 G.tick(saved,start+119999,catalog);assert.equal(saved.stage,1);
 assert.equal(G.view(saved,start+119999).remaining,1);
 G.tick(saved,start+120000,catalog);assert.equal(saved.stage,3);
 assert.equal(saved.growth.stageAt,start+120000);assert.equal(saved.growth.total,7);
 assert.equal(saved.growth.actionCounts.sleep,5);assert.deepEqual(saved.residents,s.residents);
}
console.log('PASS exact 10-second egg / 90-second child boundaries, late-care still required, previously saved 30-second hatch keeps original timestamp');
