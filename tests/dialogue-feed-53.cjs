/* Regression: actual world-v10 transcript renderer and 10 real AI residents.
   No user storage, browser session, or network is used. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.value='';this.hidden=false;this.writes=0;}
 append(...nodes){for(const n of nodes)this.insertBefore(n,null);}
 insertBefore(node,before){if(node.parentNode)node.remove();const i=before?this.children.indexOf(before):this.children.length;this.children.splice(i<0?this.children.length:i,0,node);node.parentNode=this;this.writes++;}
 remove(){if(!this.parentNode)return;const p=this.parentNode,i=p.children.indexOf(this);if(i>=0)p.children.splice(i,1);p.writes++;this.parentNode=null;}
 get lastElementChild(){return this.children.at(-1)||null;}
 replaceChildren(...nodes){this.children=nodes;this.writes++;}
 get childElementCount(){return this.children.length;}
 set textContent(text){this.value=String(text);this.children=[];}
 get textContent(){return this.value+this.children.map(n=>n.textContent).join('\n');}
}
const host=new Element('section'),list=new Element('div'),listeners={};
const doc={hidden:false,createElement:tag=>tag==='canvas'?createCanvas(1,1):new Element(tag),getElementById:id=>id==='plazaConversationLog'?host:id==='plazaConversationItems'?list:id==='plazaView'?{classList:{contains:()=>true}}:null,
 addEventListener(name,fn){listeners[name]=fn}};
let clock=1000,rng=171;
const w={addEventListener(name,fn){listeners[name]=fn}},V10={boxWorldPreview:true,boxWorldEngine:{state:{events:[]}}};
const cx=vm.createContext({window:w,document:doc,V10,console,Math,Date,Uint8ClampedArray,now:()=>clock,refreshPlazaOverview(){},activeResidents:()=>[]});
const source=fs.readFileSync(__dirname+'/../js/world-v10.js','utf8');
vm.runInContext(source.slice(source.indexOf('let lastStatusRefresh='),source.indexOf('\nfunction previewResidentStatus')),cx);
vm.runInContext(source.slice(source.indexOf('function refreshPreviewStatus('),source.indexOf('\nfunction tick(')),cx);
const refresh=()=>vm.runInContext('refreshDialogueLog()',cx),tick=status=>vm.runInContext('refreshPreviewStatus('+status+')',cx);
const fixture=(name,at,turns,closedAt)=>({type:'conversation',pairKey:name,at,day:1,minute:480,topic:name,turns:turns.map(([t,x])=>({speaker:name,text:x,startAt:t})),closedAt});
const events=V10.boxWorldEngine.state.events;
events.push(fixture('A',1000,[[1000,'A1'],[2500,'A2']]),fixture('B',1100,[[1100,'B1']]),fixture('C',1200,[[1200,'C1']]),fixture('D',1300,[[1300,'D1']]));
clock=1400;tick(1400);assert.equal(list.children.length,3);assert(!list.textContent.includes('A1'));assert.equal(host.hidden,false);
clock=2500;tick(1650);
assert(list.children[0].textContent.includes('A2'),'later actual turn of older conversation did not reappear');
assert(!list.textContent.includes('B1'),'only three newest conversation entries should be visible');
const previous=list.writes;refresh();assert.equal(list.writes,previous,'no unnecessary DOM update');
const originalRow=list.children[0];events[0].turns[1].text='A2修正';refresh();assert.equal(list.children[0],originalRow,'row was replaced on text correction');assert(list.children[0].textContent.includes('A2修正'),'same count content correction was stale');
events.push(fixture('E',2600,[[2600,'E1'],[2900,'never said']],2700));
clock=3200;listeners.pageshow();assert(list.children[0].textContent.includes('E1'));assert(!list.textContent.includes('never said'),'interrupted turn leaked into transcript');
events.push({type:'friend-outing',at:clock});listeners.visibilitychange();assert(list.children[0].textContent.includes('E1'),'non-conversation altered transcript');
events.push({...fixture('夜',3200,[[3200,'こんばんは！']]),realDate:'2026-12-30',realMinute:1257});refresh();assert(list.children[0].textContent.includes('12/30 20:57'));assert(!list.children[0].textContent.includes('1日目 08:00'));
V10.boxWorldEngine.state.events=[];refresh();assert(host.hidden&&list.children.length===0);
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/ambient-scene','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8'),cx,{filename:f+'.js'});
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','つむごん'];
clock=10000;
const residents=names.map((name,i)=>({id:'r'+i,name,wx:350+(i%3)*42,wy:1190+Math.floor(i/3)*40,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
const layout=w.GANISASU_BOX_PARK_LAYOUT,D=w.GANISASU_GROUP_DISTRICT;
const bundle=D.augment(layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents,world:{},now:()=>clock}),w.GANISASU_BOX_CATALOG));
const storage={s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v},removeItem(k){delete this.s[k]}};
const engine=w.GANISASU_BOX_ENGINE.create({world:bundle,tileSize:40,boundaries:D.boundaries(),now:()=>clock,random:()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;},storage,groupEvents:true,groupPhysical:true});
layout.paintTerrain(engine.terrain);D.paintTerrain(engine.terrain);V10.boxWorldEngine=engine;
const seenEvents=new Set(),speakers=new Set(),screens=new Set(),topics=new Set();let refreshes=0,restoreCount=0,previousTop='',lastTopAt=0,maxTopGap=0;
for(let i=0;i<4500;i++){
 clock+=80;engine.update(.08);
 if(i%4===0){
  tick(4000+i*80);refreshes++;
  const spoken=engine.state.events.filter(e=>['conversation','pair-action'].includes(e.type)).flatMap(e=>(e.turns||[]).filter(t=>t.startAt<=clock&&(!Number.isFinite(e.closedAt)||t.startAt<=e.closedAt)).map(t=>({e,t}))).sort((a,b)=>b.t.startAt-a.t.startAt);
  if(spoken.length){
   assert(list.children.length>0&&!host.hidden,'organic conversation never reached actual feed');
   const latest=spoken[0].t.startAt,first=list.children[0].textContent;
   assert(spoken.filter(x=>x.t.startAt===latest).some(({t})=>first.includes(t.motion==='head-shake'?t.speaker+'（無言の顔振り）':t.speaker+'「'+t.text+'」')),'latest actual turn absent or feed stale: '+first);
   for(const {e,t} of spoken){seenEvents.add(e.pairKey+':'+e.at);speakers.add(t.speaker);topics.add(e.topic);}
   screens.add(list.textContent);
   if(first!==previousTop){if(lastTopAt)maxTopGap=Math.max(maxTopGap,clock-lastTopAt);lastTopAt=clock;previousTop=first;}
  }
 }
 if(i%1100===1099){const before=JSON.stringify(engine.state.events),visible=list.textContent;engine.persist();engine.load();assert.equal(JSON.stringify(engine.state.events),before,'conversation history lost on reload');refresh();assert(list.textContent||!before.includes('"turns"'));restoreCount++;}
}
assert.equal(engine.state.residents.size,10);assert(seenEvents.size>=8,'too few organic conversations for refresh test');assert(speakers.size>=6);assert(screens.size>=12);assert(restoreCount===4);
console.log('PASS latest spoken turn wins, same-count corrections, interrupted turns, hidden/restore refresh; 10 residents, 6 simulated minutes:',{conversations:seenEvents.size,speakers:speakers.size,distinctTopics:topics.size,feedStates:screens.size,refreshes,restoreCount,maxTopGapMs:maxTopGap});
