/* Public event dock only shows currently preparing/travelling/active outings. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
class El {
 constructor(tag='div'){this.tag=tag;this.nodes=[];this.className='';this.textContent='';this.hidden=false;}
 append(...n){this.nodes.push(...n);}
 after(...n){this.nodes.push(...n);}
 setAttribute(k,v){this[k]=v;}
 replaceChildren(...n){this.nodes=n;}
 querySelector(s){return this.nodes.find(n=>'.'+n.className===s)||null;}
 get text(){return this.textContent+this.nodes.map(n=>n.text||'').join('');}
}
const head=new El();head.className='plaza-head';const plaza=new El();plaza.append(head);
const scrolls=[],map={scrollIntoView:opts=>scrolls.push(opts)};
const document={createElement:t=>new El(t),createDocumentFragment:()=>new El('fragment'),getElementById:id=>id==='plazaView'?plaza:id==='plazaMap'?map:null,querySelector:()=>null};
const state={active:null,pending:null,history:[{id:'old-1',ruleId:'golf',venueId:'venue_golf'}]},calls=[];
const rule={id:'golf',icon:'G',title:'ゴルフ',names:['けつっち','かずきっち']};
const w={GANISASU_GROUP_EVENTS:{RULES:[rule],byId:id=>id==='golf'?rule:null},GANISASU_GROUP_DISTRICT:{venueAlias:id=>id},V10:{focusDistrict:id=>calls.push(id),boxWorldEngine:{groupEvents:{getState:()=>state}}}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../js/world/group-event-ui.js','utf8'),{window:w,document,location:{search:'?boxworld=preview'},URLSearchParams});
const dock=head.nodes[0].nodes[2],refresh=w.GANISASU_GROUP_EVENTS_UI.refresh;
assert(dock);
refresh();assert(dock.hidden);assert.equal(dock.text,'');
state.pending={id:'new-1',ruleId:'golf',stage:'travel',venueId:'venue_golf'};refresh();
assert(!dock.hidden);assert(dock.text.includes('移動中'));assert(dock.text.includes('ゴルフ'));assert(!dock.text.includes('イベントの記録'));
const watch=dock.nodes[0].nodes[1].nodes[2]; watch.onclick();assert.deepEqual(calls,['venue_golf']);assert.equal(scrolls.length,1);assert.equal(scrolls[0].block,'start');
w.V10.currentInterior='pizza';watch.onclick();assert.equal(scrolls.length,1,'do not scroll plaza behind an interior');
w.V10.currentInterior=null;
state.pending=null;state.active={...state.history[0],id:'new-1',names:rule.names};refresh();assert(!dock.hidden);assert(dock.text.includes('開催中'));assert(!dock.text.includes('イベントの記録'));
state.active=null;state.history.push({id:'new-1',ruleId:'golf'});refresh();assert(dock.hidden);assert.equal(dock.text,'');assert.equal(state.history.length,2,'internal event fairness metadata retained');
console.log('PASS old records never visible, current preparation/travel/active visible, dock disappears when finished');
