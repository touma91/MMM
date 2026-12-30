/* Exact owner-defined companion preferences; physical scheduling on the real plaza.
 * All runs are in-memory, with serialized state reloaded, never the user's save. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={},context=vm.createContext({window:w,console,Math,Date});
for(const file of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),context,{filename:file+'.js'});
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','つむごん','とりごん','ひかりん','いおっち'];
const groups=[['まゆっち','だいっち','つむごん'],['おふうっち','たけっち'],['かずきっち','あさかっち'],['ととっち','いおっち'],['とりごん','ひかりん']],P=w.GANISASU_BOX_INTERACTIONS;
assert.equal(JSON.stringify(P.PREFERRED_COMPANIONS),JSON.stringify(groups));
for(const a of names)for(const b of names)assert.equal(P.prefers({name:a},{name:b}),a!==b&&groups.some(g=>g.includes(a)&&g.includes(b)));
const makeResident=(id,wx,wy,name)=>({id,name,wx,wy,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}});
const memory=()=>({s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v},removeItem(k){delete this.s[k]}});
const key=(a,b)=>[a,b].sort().join(':');
const stats={};for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++)stats[key(names[i],names[j])]={outings:0,chats:0,seconds:0};
let trioInvites=0,trioVisits=0,ordinaryVisits=0,fullTrioIds=new Set(),testedSavedTrio=false,samples=0;
for(const seed of [13,37,117,171]){
 let stamp=1000,x=seed;const random=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
 const residents=names.map((name,i)=>makeResident('r'+i,350+(i%3)*42,1190+Math.floor(i/3)*40,name)),layout=w.GANISASU_BOX_PARK_LAYOUT,D=w.GANISASU_GROUP_DISTRICT;
 const base=layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents,world:{},now:()=>stamp}),w.GANISASU_BOX_CATALOG),bundle=D.augment(base),e=w.GANISASU_BOX_ENGINE.create({world:bundle,boundaries:D.boundaries(),storage:memory(),now:()=>stamp,random});
 layout.paintTerrain(e.terrain);D.paintTerrain(e.terrain);
 const actors=()=>[...e.state.residents.values()],seen=new Map(),thisTrio=new Set();
 for(let k=0;k<9000;k++){
  stamp+=80;e.update(.08);const current=actors();
  assert.equal(current.length,names.length);
  for(const r of current)if(!r.ai.inside)assert(!e.collision.isBlocked(r.wx,r.wy,7),'blocked contact '+r.name);
  // No duplicate reserved slots. Shared cafe visual seat doesn't change the
  // distinct physical booking on each actor.
  if(k%10===0){
   const occupied=new Set();
   for(const r of current)if(r.ai.reserved&&['walk','meeting','visit'].includes(r.ai.mode)){const reservation=r.ai.facilityId+':'+r.ai.slotIndex;assert(!occupied.has(reservation),'duplicate reservation '+reservation);occupied.add(reservation);}
   for(let i=0;i<current.length;i++)for(let j=i+1;j<current.length;j++){
    const a=current[i],b=current[j],sa=a.ai,sb=b.ai;
    if(sa.mode==='visit'&&sb.mode==='visit'&&sa.facilityId===sb.facilityId)stats[key(a.name,b.name)].seconds+=.8;
   }
   const trio=current.filter(r=>groups[0].includes(r.name));const t=trio[0]?.ai.pairTripId;
   if(t&&t.startsWith('friend-trio:')&&trio.every(r=>r.ai.mode==='visit'&&r.ai.pairTripId===t&&r.ai.facilityId===trio[0].ai.facilityId)){
    thisTrio.add(t);fullTrioIds.add(seed+':'+t);assert.equal(new Set(trio.map(r=>r.ai.slotIndex)).size,3);
    if(!testedSavedTrio){const before=JSON.stringify(e.snapshot());e.persist();assert(!e.load()?.error);assert.equal(JSON.stringify(e.snapshot()),before);testedSavedTrio=true;}
   }
  }
  // Keep every event exactly once despite the world's bounded rolling log.
  if(k%10===0){
   for(const event of e.state.events){
    if(!['friend-outing','conversation'].includes(event.type))continue;
    const id=event.type+':'+event.at+(event.type==='conversation'?':'+event.residents.join(','):'');
    seen.set(id,{...event,residents:[...event.residents]});
   }
  }
  if(k%2500===0){const residentsBefore=JSON.stringify(e.snapshot().residents);e.persist();assert(!e.load()?.error);assert.equal(JSON.stringify(e.snapshot().residents),residentsBefore);}
  samples++;
 }
 for(const event of seen.values()){
  const ns=event.residents.map(id=>e.state.residents.get(id)?.name);if(ns.includes(undefined))continue;
  if(event.type==='friend-outing'&&ns.length===3){trioInvites++;assert.equal([...ns].sort().join(':'),[...groups[0]].sort().join(':'));}
  for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++){
   const s=stats[key(ns[i],ns[j])];if(event.type==='friend-outing'){s.outings++;if(!P.prefers({name:ns[i]},{name:ns[j]}))ordinaryVisits++;}else s.chats++;
  }
 }
 trioVisits+=thisTrio.size;
 console.log('seed',seed,'events',seen.size,'family trio physical visits',thisTrio.size);
}
const rows=Object.entries(stats),fav=rows.filter(([n])=>{const [a,b]=n.split(':');return P.prefers({name:a},{name:b})}),other=rows.filter(([n])=>{const [a,b]=n.split(':');return !P.prefers({name:a},{name:b})});
function mean(list,field){return list.reduce((n,[_,s])=>n+s[field],0)/list.length;}
console.log('per preferred/ordinary pair: outings',mean(fav,'outings'),mean(other,'outings'),'chats',mean(fav,'chats'),mean(other,'chats'),'co-visit seconds',mean(fav,'seconds'),mean(other,'seconds'));
console.log('preferred pairs',fav,'ordinary outing pairs',ordinaryVisits,'trio planned',trioInvites,'trio successfully arrived',trioVisits,'saved active trio',testedSavedTrio,'samples',samples);
assert(fav.every(([_,s])=>s.outings+s.chats>0),'each requested combination had an organic interaction');
assert(mean(fav,'outings')>mean(other,'outings')*1.3,'preferred outings must be more frequent');
assert(mean(fav,'seconds')>mean(other,'seconds')*1.3,'preferred co-visits must last longer in total');
assert(mean(fav,'chats')>mean(other,'chats'),'preferred conversations must be more frequent');
assert(ordinaryVisits>0,'ordinary relationships still active');assert(trioVisits>0&&testedSavedTrio,'a family trio actually met and survived a saved visit');
console.log('PASS exact requested groups, all ordinary acquaintances remain active, organic co-visits and chats preferential, trio seats atomic, save round-trip');
