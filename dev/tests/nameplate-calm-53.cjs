/* User-visible nameplates should not jump around when two residents pass. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),w={};
const cx=vm.createContext({window:w,Math,Date});
for(const f of ['engine/depth-sort','engine/world-renderer'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8'),cx);
const make=(id,name,wx,wy)=>({id,name,wx,wy,ai:{}});
const a=make('a','ぶっち',100,300),b=make('b','たけっち',220,300);
const world={width:800,height:1400,entities:new Map(),residents:new Map([[a.id,a],[b.id,b]]),clock:{minutes:480}};
const labels=new Map();
const renderer=w.GANISASU_BOX_RENDERER.create({drawResident(){},drawResidentLabel(ctx,r){labels.set(r.id,{x:r.visualLabelX-r.wx,y:r.visualLabelY-(r.wy-72)});}});
const ctx={canvas:{width:800,height:1400},measureText(t){return {width:[...t].length*14}},save(){},restore(){},setTransform(){},clearRect(){},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},stroke(){}};
function render(t){labels.clear();renderer.render(ctx,world,{stamp:t});assert.equal(labels.size,world.residents.size);return labels.get('b');}
const distance=p=>Math.hypot(p.x,p.y);
let t=1000;assert.equal(distance(render(t)),0);
b.wx=133;for(let i=0;i<15;i++)assert.equal(distance(render(t+=16)),0,'brief passing collision should not move name');
b.wx=220;for(let i=0;i<30;i++)assert.equal(distance(render(t+=16)),0);
// Persistent overlap moves at most 1.6px per 16 ms render (not a 26/52px jump).
b.wx=133;let p=render(t+=16);
for(let i=0;i<32;i++)assert.equal(distance(render(t+=16)),0,'hold until overlap persists');
for(let i=0;i<68;i++){const q=render(t+=16);assert(Math.hypot(q.x-p.x,q.y-p.y)<=1.601,'smooth offset movement');p=q;}
assert(distance(p)>15,'sustained conflict resolved');
// While resident order crosses, their established displaced label persists.
for(let i=0;i<80;i++){a.wx=133+(i%2?.3:-.3);b.wx=133+(i%2?-.3:.3);const q=render(t+=16);assert(Math.hypot(q.x-p.x,q.y-p.y)<=1.601);p=q;}
assert(distance(p)>15);
b.wx=275;for(let i=0;i<80;i++){const q=render(t+=16);assert(distance(q)>15,'do not snap immediately back on clearing');p=q;}
for(let i=0;i<130;i++){const q=render(t+=16);assert(Math.hypot(q.x-p.x,q.y-p.y)<=1.601,'smooth restoration');p=q;}
assert(distance(p)<.5,'returns close to neutral after sustained separation');
// A 40-person dense map still keeps each name on the canvas.
for(let i=0;i<38;i++){const r=make('extra'+i,'住人'+i,360+(i%5)*12,600+Math.floor(i/5)*20);world.residents.set(r.id,r)}
render(t+=16);assert.equal(labels.size,40);
console.log('PASS brief overlap ignored, persistent overlap held and moved <=1.6px/frame, stable crossing order, delayed smooth return, all 40 labels still shown');
