/* Deterministic hybrid care logic, isolated from localStorage and rendering. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const ctx=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/engine/care-growth.js'),'utf8'),ctx);
const G=ctx.window.GANISASU_CARE_GROWTH;
const catalog=[{name:'ぶっち',w:{social:3,food:1,active:1}},{name:'たけっち',w:{active:3,social:1,smart:1}},{name:'仮キャラ',w:{food:100}},{name:'つむごん',w:{}}];
const fresh=()=>({stage:0,care:0,age:0,name:'たまごっち',stats:{hunger:70,happy:65,energy:80,clean:80,love:0},traits:{},events:[],discovered:['以前の仲間'],residents:[{id:'original',name:'以前の仲間'}],world:{selectedEgg:'normal',unlockedEggs:[]}});
const clone=s=>JSON.parse(JSON.stringify(s));
let stamp=1000000;
function setup(s=fresh()){G.adopt(s,stamp);return s;}
function step(s,type,delta=45001){stamp+=delta;const r=G.act(s,type,stamp,catalog);assert.equal(r.accepted,true,JSON.stringify(r));return r;}
function stage(s,types){
 const phase=s.stage,at=s.growth.stageAt,rule=G.RULES[phase];assert.equal(types.length,rule.care);
 for(const t of types)step(s,t);
 stamp=Math.max(stamp,at+rule.duration+1);G.tick(s,stamp,catalog);assert.equal(s.stage,phase+1);
}
{
 const s=setup();const start=stamp;step(s,'warm',1);assert.equal(G.act(s,'warm',stamp+100,catalog).accepted,false);
 stamp+=2000;assert.equal(G.act(s,'voice',stamp,catalog).accepted,true);assert.equal(s.stage,0);
 G.tick(s,start+29999,catalog);assert.equal(s.stage,0);G.tick(s,start+30000,catalog);assert.equal(s.stage,1);
 stamp=start+30000+5*60_000;G.tick(s,stamp,catalog);assert.equal(s.stage,1,'time alone cannot grow');assert.ok(G.view(s,stamp).remaining===0);
 for(const t of ['food','chat','bath','chat','sleep'])step(s,t);
 assert.equal(s.stage,2);assert.equal(s.name,'ぶっち');assert.equal(s.growth.identity,'ぶっち');assert.ok(!s.discovered.includes('ぶっち'));
 stage(s,['chat','food','chat','food','study','chat']);
 assert.equal(s.stage,3);assert.equal(s.name,'ぶっち');assert.ok(s.events.includes('friend'));assert.ok(s.discovered.includes('以前の仲間'));assert.equal(s.residents[0].id,'original');
 console.log('PASS both gates, cooldown, events, care choices and original collection');
}
{
 const s=setup();stage(s,['warm','voice']);stage(s,['play','play','study','play','play']);assert.equal(s.name,'たけっち');assert.ok(!s.discovered.includes('たけっち'));stage(s,['study','play','play','study','play','play']);
 assert.equal(s.name,'たけっち');assert.ok(s.events.includes('passion')&&s.events.includes('curious'));
 const before=JSON.stringify(s);G.tick(s,stamp+2*86_400_000,catalog);assert.equal(JSON.stringify(s),before);
 console.log('PASS Takecchi reachable through care style, finished identity stable');
}
{
 const s=fresh();s.world.selectedEgg='tsumugon';s.world.unlockedEggs=['つむごん'];setup(s);step(s,'warm');s.world.selectedEgg='normal';step(s,'voice',2000);G.tick(s,stamp+30000,catalog);stamp+=30000;
 assert.equal(s.growth.egg,'tsumugon');assert.equal(s.stage,1);
 stage(s,['food','bath','chat','sleep','study']);assert.equal(s.name,'つむごん');assert.ok(!s.discovered.includes('つむごん'));stage(s,['food','bath','chat','sleep','study','play']);assert.equal(s.name,'つむごん');
 console.log('PASS hidden egg selection locked after first care');
}
{
 const s=setup();stage(s,['warm','voice']);const t=stamp;
 const open=clone(s),closed=clone(s);
 for(let i=1;i<=240;i++)G.tick(open,t+i*60000,catalog);
 G.tick(closed,t+240*60000,catalog);
 for(const k of Object.keys(open.stats))assert.equal(open.stats[k],closed.stats[k],k);
 const reload=clone(closed),before=G.view(reload,t+240*60000);G.tick(reload,t+240*60000-50*60000,catalog);
 const after=G.view(reload,t+190*60000);assert.equal(after.remaining,before.remaining);assert.equal(after.elapsed,before.elapsed);
 G.tick(reload,t+10*86_400_000,catalog);assert.ok(reload.stats.hunger>=20&&reload.stage===1);
 assert.equal(reload.residents[0].id,'original');assert.equal(reload.discovered[0],'以前の仲間');
 console.log('PASS open/closed decay, reload, clock correction and harmless long absence');
}
{
 const legacy=fresh();legacy.stage=1;legacy.care=5;const before=JSON.stringify(legacy);assert.equal(G.adopt(legacy,stamp),null);assert.equal(JSON.stringify(legacy),before);
 const oldFinal=fresh();oldFinal.stage=3;oldFinal.name='以前の仲間';assert.equal(G.adopt(oldFinal,stamp),null);
 console.log('PASS in-progress legacy and already-raised characters are preserved');
}
{
 const s=setup();const start=stamp;
 step(s,'warm',1);step(s,'voice',1801);G.tick(s,start+30_000,catalog);stamp=start+30_000;
 assert.equal(s.stage,1);
 for(const t of ['chat','food','bath','sleep','study'])step(s,t,1801);
 G.tick(s,start+330_000,catalog);stamp=start+330_000;assert.equal(s.stage,2);
 for(const t of ['chat','food','bath','sleep','study','play'])step(s,t,1801);
 G.tick(s,start+1_230_000,catalog);assert.equal(s.stage,3);assert.equal(G.view(s,start+1_230_000).elapsed,1_230_000);
 console.log('PASS minimum 20m30s independently of tap frequency');
}
{
 const s=setup();step(s,'warm',1);step(s,'voice',1801);
 const start=s.growth.startedAt;G.tick(s,start+35*60_000,catalog);
 assert.equal(s.stage,1);assert.equal(s.growth.stageAt,start+30_000);assert.equal(s.growth.stageCare,0);assert.equal(G.view(s,start+35*60_000).remaining,0);
 console.log('PASS offline completion starts the next stage clock without skipping care');
}

{
 const s=setup();stage(s,['warm','voice']);stage(s,['chat','food','bath','sleep','study']);
 assert.equal(s.name,'ぶっち');
 // Reload a save from before this release, already in adolescence.
 const migrated=clone(s);delete migrated.growth.identity;migrated.name='たまごっち';
 const originalCare=migrated.care,originalClock=migrated.growth.stageAt;
 assert.equal(G.tick(migrated,stamp,catalog).changed,true);
 assert.equal(migrated.name,'ぶっち');assert.equal(migrated.growth.identity,'ぶっち');
 assert.equal(migrated.care,originalCare);assert.equal(migrated.growth.stageAt,originalClock);
 // Adolescent care can change preference scores but cannot change revealed identity.
 const reloaded=clone(migrated);
 stage(reloaded,['play','play','play','play','play','play']);
 assert.equal(G.choose(reloaded,catalog).name,'たけっち');
 assert.equal(reloaded.name,'ぶっち');assert.equal(reloaded.growth.result,'ぶっち');
 assert.ok(reloaded.discovered.includes('ぶっち'));
 console.log('PASS teen-name migration, fixed identity despite later care, delayed book registration and save reload');
}
