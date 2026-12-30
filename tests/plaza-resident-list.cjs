const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const w={},context=vm.createContext({window:w,Date});
vm.runInContext(fs.readFileSync('js/world/plaza-resident-list.js','utf8'),context);
class El{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';this.title='';this.attrs={};this.parent=null;this.hidden=false;this.listeners={};this.scrollTop=0;this.moves=0}
 append(...els){els.forEach(e=>this.insertBefore(e,null))}
 insertBefore(e,ref){if(e.parent)e.remove();this.children.splice(ref?this.children.indexOf(ref):this.children.length,0,e);e.parent=this;this.moves++}
 remove(){const p=this.parent;if(p){p.children.splice(p.children.indexOf(this),1);this.parent=null}}
 addEventListener(k,fn){this.listeners[k]=fn}
 setAttribute(k,v){this.attrs[k]=v}
 getContext(){return {clearRect(){}}}
}
const document={createElement:tag=>new El(tag)},host=new El('div'),count=new El('span'),hint=new El('small');
let picked=null,ready=false,heads=0;
const list=w.GANISASU_PLAZA_RESIDENT_LIST.create({document,host,count,hint,poses:{ready:()=>ready,drawHead(){heads++;return true}},open:id=>picked=id});
const rs=Array.from({length:40},(_,i)=>({id:'r'+i,name:'住人'+i,face:'😊',ai:{mode:'idle'}}));
const options={now:100,facility:id=>({name:'温泉',kind:'onsen',id})};
list.render([],options);assert.equal(host.hidden,true);
list.render(rs.slice(0,9),options);assert.equal(host.children.length,9);assert.equal(hint.textContent,'タップで詳細');assert.equal(count.textContent,'全9人');
const existing=host.children.slice(),moves=host.moves;host.scrollTop=123;rs[0].ai={mode:'visit',roomPhase:'eat',facilityId:'cafe'};
ready=true;list.render(rs.slice(0,9),options);assert.equal(host.moves,moves);assert.equal(host.scrollTop,123);assert.equal(host.children[0],existing[0]);assert.equal(host.children[0].children[1].children[1].textContent,'食事中');assert.equal(heads,9);
list.render(rs,options);assert.equal(host.children.length,40);assert.equal(host.children[0],existing[0]);assert.equal(count.textContent,'全40人');assert.match(hint.textContent,/スクロール/);
host.children[39].listeners.click();assert.equal(picked,'r39');
assert.equal(heads,40);const m=host.moves;list.render(rs,options);assert.equal(host.moves,m);assert.equal(heads,40);
list.render(rs.slice(1),options);assert.equal(host.children.length,39);assert.equal(host.children[0],existing[1]);assert.equal(host.children[0].children[1].children[0].textContent,'住人1');
list.render([],options);assert.equal(host.children.length,0);assert.equal(host.hidden,true);
const describe=w.GANISASU_PLAZA_RESIDENT_LIST.describe;
assert.equal(describe({ai:{mode:'visit',facilityId:'onsen',roomPhase:'bath'}},options).text,'入浴中');
assert.equal(describe({ai:{mode:'walk',facilityId:'onsen'}},options).text,'温泉へ');
assert.equal(describe({ai:{mode:'queue'}},options).text,'順番待ち');
assert.equal(describe({ai:{mode:'social'}},options).text,'おしゃべり中');
assert.equal(describe({ai:{mode:'group-wait',groupRuleId:'benchpress'}},options).text,'イベント準備中');
assert.equal(describe({ai:{mode:'group-event',groupRuleId:'sushi'}},options).text,'お寿司中');
assert.equal(describe({ai:{mode:'group-event',groupRuleId:'golf'}},options).text,'ゴルフ中');
console.log('PASS 0/9/40 residents, stable DOM and scroll, faces, status, tap last resident, add/remove, fallback');
