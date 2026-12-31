/* Presentation/state contract with the actual growth model and UI wrappers.
 * This is a DOM contract test, not a substitute for the real browser smoke. */
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
class El{
 constructor(tag){this.tagName=tag;this.children=[];this.parentNode=null;this.dataset={};this.attrs={};this.style={setProperty(k,v){this[k]=v}};this.hidden=false;this.disabled=false;this._class='';this._text='';this.offsetWidth=20;}
 get classList(){const e=this;return {
  contains:k=>e._class.split(/\s+/).includes(k), add:(...ks)=>e._class=[...new Set(e._class.split(/\s+/).filter(Boolean).concat(ks))].join(' '),
  remove:(...ks)=>e._class=e._class.split(/\s+/).filter(k=>!ks.includes(k)).join(' '),
  toggle:(k,on)=>{const next=on===undefined?!e.classList.contains(k):!!on;next?e.classList.add(k):e.classList.remove(k);return next;}
 }}
 get className(){return this._class} set className(value){this._class=value}
 get id(){return this.attrs.id||''} set id(value){this.attrs.id=value}
 get childElementCount(){return this.children.length}
 addEventListener(type,handler){(this._events??={})[type]=handler}
 getContext(){return new Proxy({}, {get:(o,k)=>k==='getImageData'?()=>({data:new Uint8Array(40*35*4)}):()=>{},set:()=>true})}
 toDataURL(){return 'data:image/png;base64,fake'}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('')} set textContent(v){this.replaceChildren();this._text=String(v)}
 get innerHTML(){return this._html||''}
 set innerHTML(value){
  this.replaceChildren();this._text='';this._html=value;
  const stack=[this];
  for(const t of value.match(/<[^>]+>|[^<]+/g)||[]){
   if(t.startsWith('</')){if(stack.length>1)stack.pop();continue;}
   if(t.startsWith('<')){
    const m=t.match(/^<([a-zA-Z0-9-]+)([^>]*)>/);if(!m)continue;
    const el=new El(m[1]);for(const a of m[2].matchAll(/([\w-]+)="([^"]*)"/g))el.setAttribute(a[1],a[2]);
    stack.at(-1).append(el);
    if(!['img','input','rect','path','br'].includes(m[1])&&!t.endsWith('/>'))stack.push(el);
   }else stack.at(-1)._text+=t;
  }
 }
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='class')this.className=v;if(k==='id')this.id=v;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 removeAttribute(k){delete this.attrs[k]}
 append(...els){els.forEach(e=>this.insertBefore(e,null))}
 prepend(...els){[...els].reverse().forEach(e=>this.insertBefore(e,this.children[0]||null))}
 insertBefore(e,ref){e.remove();const pos=ref?this.children.indexOf(ref):-1;this.children.splice(pos<0?this.children.length:pos,0,e);e.parentNode=this}
 remove(){if(!this.parentNode)return;this.parentNode.children.splice(this.parentNode.children.indexOf(this),1);this.parentNode=null}
 replaceChildren(...nodes){for(const child of [...this.children])child.remove();this._text='';this.append(...nodes)}
 before(e){this.parentNode.insertBefore(e,this)}
 after(e){this.parentNode.insertBefore(e,this.parentNode.children[this.parentNode.children.indexOf(this)+1]||null)}
 insertAdjacentElement(where,e){if(where==='beforebegin')this.before(e);else if(where==='afterend')this.after(e);else throw Error(where)}
 matches(sel){
   if(sel.startsWith('#'))return this.id===sel.slice(1);
   const attrs=[...sel.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)];
   for(const [,k,v] of attrs){const actual=k.startsWith('data-')?this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]:this.attrs[k];if(v===undefined?actual===undefined:actual!==v)return false;}
   sel=sel.replace(/\[[^\]]+\]/g,'');
   const tag=sel.match(/^[a-z-]+/i);if(tag&&tag[0]!==this.tagName)return false;
   return [...sel.matchAll(/\.([\w-]+)/g)].every(m=>this.classList.contains(m[1]));
 }
 querySelectorAll(sel){if(sel.startsWith(':scope > '))return this.children.filter(e=>e.matches(sel.slice(9)));
  if(sel.includes(' ')){const [first,...rest]=sel.split(' ');return this.querySelectorAll(first).flatMap(n=>n.querySelectorAll(rest.join(' ')));}
  const found=[];for(const e of this.children){if(e.matches(sel))found.push(e);found.push(...e.querySelectorAll(sel));}return found;
 }
 querySelector(sel){return this.querySelectorAll(sel)[0]||null}
}
const root=new El('body');
root.innerHTML='<div id="careView" class="view"><div class="card"><div class="topline"><span id="stage"></span><span id="age"></span></div><h1 id="headline"></h1><p id="subhead"></p><div id="petstage"><div class="care-room-art"></div><div id="pet"></div></div><div id="petname"></div><div id="mood"></div><div id="stats"></div><div class="actions"><button class="action" onclick="act(\'food\')"><span>rice</span></button><button class="action" onclick="act(\'play\')"><span>play</span></button><button class="action" onclick="act(\'bath\')"><span>bath</span></button><button class="action" onclick="act(\'sleep\')"><span>sleep</span></button></div><div id="event"></div><div id="sendResidentArea"></div><div id="v9EggPicker"></div></div><section id="book"><div id="evolutions"></div><span id="bookcount"></span></section><input id="nickname"></div>';
const document={createElement:tag=>new El(tag),getElementById:id=>root.querySelector('#'+id),querySelector:sel=>root.querySelector(sel),hidden:false,addEventListener(){}};
const w={};let now=1000,saveCount=0,timerId=0;const timers=new Map(),intervals=[];
const s={name:'たまごっち',stage:0,care:0,stats:{happy:65,energy:80,clean:80,love:0,hunger:70},traits:{},events:[],discovered:[],world:{unlockedEggs:[]}};
const care=document.getElementById('careView'),book=document.getElementById('book'),card=care.querySelector('.card'),room=document.getElementById('petstage');
const evolutions=[],context=vm.createContext({window:w,s,evolutions,document,location:{search:'?boxworld=preview'},URLSearchParams,
 Date:{now:()=>now},performance:{now:()=>now},Image:class{addEventListener(){}},requestAnimationFrame:()=>++timerId,cancelAnimationFrame(){},setTimeout:(fn)=>{let id=++timerId;timers.set(id,fn);return id},clearTimeout:id=>timers.delete(id),setInterval:fn=>intervals.push(fn),MutationObserver:class{observe(){}},
 note:txt=>document.getElementById('event').textContent=txt});
Object.assign(w,{render(){document.getElementById('petname').textContent=s.name;document.getElementById('evolutions').innerHTML=evolutions.map(e=>{const got=s.discovered.includes(e.name);return '<div class="evo '+(got?'':'lock')+'"><div class="face">'+(got?'😊':'❔')+'</div><b>'+(got?e.name:'？？？')+'</b><small>'+(got?'old description':'未発見')+'</small></div>'}).join('')},act(){throw Error('legacy act unexpected')},passive(){},showView(view){care.classList.toggle('active',view!=='plaza');book.classList.toggle('active',view==='book')},sendToPlaza(){s.stage=0;s.care=0;s.name='たまごっち';w.render();w.showView('plaza')},v9SelectEgg(){},saveName(){},save(){saveCount++},animatePet(){},addEventListener(){},matchMedia(){return {matches:false}},GANISASU_CARE_STAGE_ART:{egg:'egg.png',baby:'baby.png',butchiTeen:'teen.png'}});
for(const file of ['roster-catalog','care-growth'])vm.runInContext(fs.readFileSync('js/engine/'+file+'.js','utf8'),context);
evolutions.push(...w.GANISASU_ROSTER.allNames.map(name=>({name})));
for(const file of ['care-growth-ui','care-console','care-living-room'])vm.runInContext(fs.readFileSync('js/engine/'+file+'.js','utf8'),context);
const $=id=>document.getElementById(id);
const tick=(ms)=>{now+=ms;w.passive();w.render()};
const visibleActions=()=>card.querySelectorAll('.action').filter(x=>!x.hidden);
w.showView('care');
assert.equal($('growthCare').textContent,'0 / 2 回');
assert.equal($('growthTime').textContent,'10秒');
assert.equal($('growthHint').textContent,'10秒＋2回で成長');
assert.equal(visibleActions().length,2);assert.equal(room.dataset.livingScene,'nursery');
assert.equal(card.querySelector('.growth-journey').children[2].style.display,'none');
assert.equal($('growthCareDots').childElementCount,2);
w.act('warm');w.act('warm');
assert.equal(s.care,2);assert.equal(s.stage,0);
assert.equal($('growthCare').textContent,'2 / 2 回');
assert.equal($('growthCareDots').querySelectorAll('.filled').length,2);
assert(room.classList.contains('care-reacting'));
assert.match(room.querySelector('.care-action-feedback b')?.textContent??room.querySelector('.care-action-feedback').querySelector('b').textContent,/ぽかぽか/);
tick(11000);assert.equal(s.stage,1);assert.equal(room.dataset.reveal,'hatch');
assert.equal(room.querySelector('.growth-celebrate').querySelector('strong').textContent,'たまごがかえった！');
assert.equal(visibleActions().length,7);
w.act('sleep');assert.equal(room.dataset.livingScene,'bedroom');assert(!room.classList.contains('celebrating'));assert.equal(s.care,3);assert.equal($('growthCareDots').childElementCount,5);
for(const a of ['sleep','bath','bath','sleep']){w.act(a);assert.equal(room.dataset.livingScene,a==='bath'?'bathroom':'bedroom');}
assert.equal($('growthTime').textContent,'1分 29秒');
const oldCare=s.care;room.querySelector('.care-room-home')._events.click();assert.equal(room.dataset.livingScene,'nursery');assert.equal(s.care,oldCare);
assert.equal(s.stage,1);assert.equal(s.growth.identity,null);assert.equal($('growthCare').textContent,'5 / 5 回');
w.showView('plaza');tick(91000);assert.equal(s.stage,3);assert.equal(s.name,'ぶっち');assert(!room.classList.contains('celebrating'));
w.showView('care');assert(room.classList.contains('celebrating'));assert.equal(room.dataset.reveal,'final');assert.equal(room.dataset.livingScene,'nursery');
assert.equal(room.querySelector('.growth-celebrate').querySelector('strong').textContent,'ぶっち だ！');
assert.equal(card.querySelector('.care-result-badge').textContent,'NEW！ 図鑑に登録');
for(const f of [...timers.values()])f();assert(!room.classList.contains('celebrating'));
w.render();assert(!room.classList.contains('celebrating'));assert.equal(visibleActions().length,0);
assert(s.discovered.includes('ぶっち'));assert(saveCount>=8);
w.sendToPlaza();w.showView('care');assert.equal(s.stage,0);assert.equal($('growthCareDots').childElementCount,2);assert(!room.classList.contains('celebrating'));assert(card.querySelector('.care-result-badge').hidden);
console.log('PASS care UI contract: visible controls, counts, no cooldown, hatch/interrupt, deferred final one-shot, book registration, next egg, independent room selection and home return');

// Verify actual book wrapper on every normal card, discovered and locked.
const cards=()=>$('evolutions').querySelectorAll('.evo').filter(x=>!x.hidden);
w.showView('book');assert.equal(cards().length,13);
assert.equal($('bookcount').textContent,'1 / 13 発見');
assert.equal(cards()[0].querySelector('small').textContent,'広場で暮らす仲間。');
assert.equal(cards()[0].querySelector('.book-growth-hint b').textContent,'ねる ＋ おふろ');
assert.equal(cards()[1].querySelector('b').textContent,'？？？');
assert.equal(cards()[1].querySelector('.book-growth-hint b').textContent,'あそぶ ＋ おべんきょう');
assert.equal(cards()[1].querySelector('.book-growth-hint small').textContent,'＋ トレーニングもおすすめ');
assert.equal(cards()[3].querySelector('.book-growth-hint b').textContent,'「あそぶ」をたっぷり');
assert.equal(cards().filter(x=>x.querySelector('.book-growth-hint')).length,13);
assert.equal(cards()[9].querySelector('.book-growth-hint b').textContent,'おべんきょう ＋ トレーニング');
assert.equal(cards()[10].querySelector('.book-growth-hint b').textContent,'おべんきょう ＋ おふろ');
s.discovered.push('たけっち');w.render();
assert.equal(cards()[1].querySelector('small').textContent,'広場で暮らす仲間。');
assert.equal(cards()[1].querySelector('b').textContent,'たけっち');
function unknownSecrets(){
 assert.equal(cards().length,13);
 for(let i=11;i<13;i++){
  const c=cards()[i];
  assert.equal(c.querySelector('.book-growth-hint span').textContent,'解放条件');
  assert.equal(c.querySelector('.book-growth-hint b').textContent,'？？？');
  assert.equal(c.querySelector('b').textContent,'？？？');
  assert.equal(c.querySelector('.book-locked-mark').textContent,'?');
  assert.equal(c.querySelector('img'),null);
  assert(!['つむごん','いおっち','だいっち','まゆっち','ととっち'].some(n=>c.textContent.includes(n)));
 }
}
unknownSecrets();
s.world.unlockedEggs.push('つむごん');w.render();unknownSecrets();
s.world.unlockedEggs.push('いおっち');w.render();unknownSecrets();
for(const [i,name] of [[11,'つむごん'],[12,'いおっち']]){
 s.discovered.push(name);w.render();
 assert.equal(cards()[i].querySelector('b').textContent,name);
 assert.equal(cards()[i].querySelector('img').alt,name);
 assert.equal(cards()[i].querySelector('small').textContent,'ひみつの仲間。');
 assert.equal(cards()[i].querySelector('.book-growth-hint b').textContent,'？？？');
}
s.discovered.push('以前の未承認記録');w.render();
assert.equal($('bookcount').textContent,'4 / 13 発見');
w.render();assert.equal(cards().reduce((n,c)=>n+c.querySelectorAll('.book-growth-hint').length,0),13);
s.discovered.push(...w.GANISASU_ROSTER.allNames);w.render();
assert.equal($('bookcount').textContent,'13 / 13 発見');
console.log('PASS book hints, 13 slots from first egg, anonymous hidden names/art and unknown conditions before/after egg unlock, discovery reveals art only, old records and exact collection goal');
