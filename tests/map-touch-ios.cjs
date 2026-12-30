/* Regression for real TouchEvent fallback used on iOS and pointer branch. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{},console});
for(const f of ['camera','world-input'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),ctx);
function eventTarget(){
 const listeners=new Map();
 return {addEventListener(t,fn,opts){(listeners.get(t)||listeners.set(t,[]).get(t)).push({fn,opts})},removeEventListener(t,fn){listeners.set(t,(listeners.get(t)||[]).filter(h=>h.fn!==fn))},
 emit(t,e={}){e.cancelable=true;e.prevented=false;e.stopped=false;e.preventDefault=()=>{e.prevented=true};e.stopPropagation=()=>{e.stopped=true};e.stopImmediatePropagation=e.stopPropagation;for(const {fn} of listeners.get(t)||[])fn(e);return e},
 handlers:t=>listeners.get(t)||[]};
}
function run(ios){
 const win=eventTarget();win.navigator=ios?{platform:'iPhone',userAgent:'iPhone Mobile Safari',maxTouchPoints:5}:{platform:'Linux',userAgent:'Chrome'};
 const owner=eventTarget();owner.defaultView=win;
 const canvas=Object.assign(eventTarget(),{ownerDocument:owner,width:1200,height:2100,style:{},getBoundingClientRect:()=>({width:360,height:630,left:20,top:90}),setPointerCapture(){}});
 const camera=ctx.window.GANISASU_BOX_CAMERA.create({worldWidth:800,worldHeight:1400,viewportWidth:1200,viewportHeight:2100,maxScale:4.5,minScale:1.5});camera.zoomAt(1.5);
 let enabled=true,taps=0,changes=0;
 const input=ctx.window.GANISASU_BOX_INPUT.create(canvas,camera,{enabled:()=>enabled,onTap:()=>taps++,onChange:()=>changes++});
 const point=(id,x,y)=>({identifier:id,clientX:x,clientY:y});
 function touch(type,points){
  if(ios)return canvas.emit('touch'+type,{changedTouches:points});
  let e;for(const p of points)e=canvas.emit('pointer'+({start:'down',move:'move',end:'up',cancel:'cancel'}[type]),{pointerId:p.identifier,pointerType:'touch',clientX:p.clientX,clientY:p.clientY});
  return e;
 }
 // Page pinch cancellation starts before a movement threshold.
 if(ios){assert.equal(canvas.handlers('touchstart')[0].opts.passive,false);assert.equal(canvas.emit('gesturestart').prevented,true);}
 const start=touch('start',[point(1,150,350),point(2,250,350)]);if(ios)assert(start.prevented);
 if(ios){canvas.emit('pointerdown',{pointerId:99,pointerType:'touch',clientX:200,clientY:350});assert.equal(input.activePointers,2);}
 touch('move',[point(1,105,350),point(2,295,350)]);assert(camera.camera.scale>2.7);
 touch('end',[point(2,295,350)]);assert.equal(input.activePointers,1);
 const before=camera.snapshot();touch('move',[point(1,130,380)]);assert(camera.camera.x<before.x&&camera.camera.y<before.y);
 touch('end',[point(1,130,380)]);assert.equal(input.activePointers,0);assert.equal(taps,0);
 touch('start',[point(3,190,390)]);touch('cancel',[point(3,190,390)]);assert.equal(input.activePointers,0);
 touch('start',[point(4,190,390)]);touch('end',[point(4,192,392)]);assert.equal(taps,1);
 enabled=false;input.cancelAll();const scrollStart=touch('start',[point(5,190,390)]);assert(!scrollStart.prevented);assert.equal(input.activePointers,0);assert(!canvas.emit('gesturestart').prevented);
 assert(changes>0);enabled=true;touch('start',[point(6,190,390)]);touch('end',[point(6,190,390)]);assert.equal(taps,2);
 input.detach();assert.equal(canvas.handlers('touchstart').length,0);assert.equal(canvas.handlers('pointerdown').length,0);
}
run(true);run(false);console.log('PASS: iOS touchstart + Safari gesture cancellation, no duplicate pointer, pinch and continue pan, cancellation, tap, page-scroll switch, restored map controls');
