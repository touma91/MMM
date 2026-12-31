/* Exact 15-person /dev showcase seed on the real modular plaza; verify
 * that the child is not frozen by the immediately scheduled all-cast event. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const w={},cx=vm.createContext({window:w,console,Math,Date});
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/roster-catalog','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8'),cx,{filename:f+'.js'});
const R=w.GANISASU_ROSTER,D=w.GANISASU_GROUP_DISTRICT,L=w.GANISASU_BOX_PARK_LAYOUT,data=w.GANISASU_WORLD_DATA;
const mem=()=>({v:{},getItem(k){return this.v[k]},setItem(k,v){this.v[k]=v},removeItem(k){delete this.v[k]}});
function run(seed,group,showcase){
 let stamp=1000,rng=seed,random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const residents=R.allNames.map((name,i)=>({id:'demo-'+R.get(name).id,name,wx:350+(i%3)*42,wy:1190+Math.floor(i/3)*40,x:43+(i%3)*5,y:85+Math.floor(i/3)*3,path:[],moving:false,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
 if(!showcase){const ui=residents.find(r=>r.name==='ういっち');ui.wx=350+random()*100;ui.wy=660+random()*35;}
 const world=D.augment(L.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data,residents,world:{expansionUnlocked:false,builtBuildings:[]},now:()=>stamp}),w.GANISASU_BOX_CATALOG));
 const e=w.GANISASU_BOX_ENGINE.create({world,storage:mem(),now:()=>stamp,random,tileSize:40,boundaries:D.boundaries(),groupEvents:group,groupPhysical:true});
 L.paintTerrain(e.terrain);D.paintTerrain(e.terrain);
 if(group){const g=e.groupEvents.getState();g.nextAt=stamp;g.last=Object.fromEntries(w.GANISASU_GROUP_EVENTS.RULES.filter(r=>r.id!=='retroGame').map(r=>[r.id,stamp+1e8]));}
 const u=()=>[...e.state.residents.values()].find(r=>r.name==='ういっち'),m=()=>[...e.state.residents.values()].find(r=>r.name==='まゆっち');
 const init={x:u().wx,y:u().wy},modes=new Set();let moved=false,meet=false,active=false,complete=false,firstMove=0,holdAt=null,min=Infinity,maxStep=0;
 for(let i=0;i<2000;i++){
  const old={x:u().wx,y:u().wy};stamp+=80;e.update(.08);
  const a=u(),b=m();modes.add(a.ai.mode);const gap=Math.hypot(a.wx-b.wx,a.wy-b.wy);min=Math.min(gap,min);
  if(a.ai.mode==='follow'&&Math.hypot(a.wx-old.x,a.wy-old.y)>0.5){moved=true;if(!firstMove)firstMove=stamp;maxStep=Math.max(maxStep,Math.hypot(a.wx-old.x,a.wy-old.y));}
  if(gap<=42&&!a.ai.inside&&!b.ai.inside)meet=true;
  if(group&&a.ai.mode==='group-wait'&&holdAt===null){holdAt=gap;assert(gap<=42.1,'group held detached child '+gap);}
  if(group&&e.groupEvents.getState().active?.ruleId==='retroGame')active=true;
  if(group&&e.groupEvents.getState().history.some(x=>x.ruleId==='retroGame')){complete=true;break;}
  if(!group&&moved&&meet&&i>350)break;
 }
 assert(moved,'did not walk from initial position '+JSON.stringify(init)+' '+[...modes]);assert(meet,'did not physically reach Mayu '+min);
 assert(maxStep<=4.65,'no follower teleport '+maxStep);
 if(group)assert(active&&complete,'all-cast event did not complete');
 console.log('PASS',seed,showcase?'showcase':'new resident',group?'all-cast':'daily life','first move at',firstMove-1000,'ms, min gap',min.toFixed(1),'hold',holdAt,'max step',maxStep.toFixed(3),[...modes].join('/'));
}
run(171,true,true);run(99,false,true);run(42,false,false);
