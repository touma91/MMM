/* GANISASU BOX WORLD — pointer and multi-touch camera controls */
(()=>{
'use strict';
function create(canvas,camera,options={}){
 if(!canvas?.addEventListener||!camera)throw new TypeError('Canvas and camera are required');
 const enabled=typeof options.enabled==='function'?options.enabled:()=>true;
 const onChange=typeof options.onChange==='function'?options.onChange:()=>{};
 const onTap=typeof options.onTap==='function'?options.onTap:()=>{};
 // iOS/WebKit can start a page pinch before Pointer Events finish. Own real
 // touch gestures from touchstart (non-passive), not only pointermove.
 const owner=canvas.ownerDocument,win=owner?.defaultView,nav=win?.navigator;
 const useTouchEvents=options.useTouchEvents??(/iPad|iPhone|iPod/.test(nav?.userAgent||'')||(/Mac/.test(nav?.platform||'')&&(nav?.maxTouchPoints||0)>1));
 const pointers=new Map(),pointerStarts=new Map();const slop=7;let dragging=false,multiTouch=false,disposed=false,tapClick=null;
 const previousTouchAction=canvas.style?.touchAction||'',previousPointerEvents=canvas.style?.pointerEvents||'';
 if(canvas.style){canvas.style.touchAction='none';canvas.style.pointerEvents='auto';}
 function point(event){
  const rect=canvas.getBoundingClientRect();
  return {x:(event.clientX-rect.left)*(canvas.width/Math.max(1,rect.width)),y:(event.clientY-rect.top)*(canvas.height/Math.max(1,rect.height)),cx:event.clientX,cy:event.clientY};
 }
 function metrics(points){
  if(points.length<2)return null;
  const a=points[0],b=points[1];
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.cx-b.cx,a.cy-b.cy))};
 }
 function onPointerDown(event){
  if(disposed||!enabled()||event.pointerType==='mouse'&&event.button!==0)return;
  event.stopPropagation?.();const p=point(event);pointers.set(event.pointerId,p);pointerStarts.set(event.pointerId,p);
  dragging=false;
  if(!(useTouchEvents&&event.pointerType==='touch'))try{canvas.setPointerCapture?.(event.pointerId);}catch(_){}
  if(pointers.size>1){multiTouch=true;event.preventDefault?.();}
 }
 function onPointerMove(event){
  if(disposed||!enabled()||!pointers.has(event.pointerId))return;
  event.stopPropagation?.();const before=[...pointers.values()].map(p=>({...p})),current=point(event);
  pointers.set(event.pointerId,current);
  const after=[...pointers.values()];
  if(after.length===1){
   const old=before[0],start=pointerStarts.get(event.pointerId)||old;
   // Judge a trembling finger in screen pixels, not the 1200px backing bitmap.
   // When the gesture becomes a drag, apply the whole movement from its start.
   let origin=old;if(!dragging&&Math.hypot(current.cx-start.cx,current.cy-start.cy)>slop){dragging=true;origin=start;}
   if(dragging){event.preventDefault?.();camera.pan(current.x-origin.x,current.y-origin.y);onChange(camera.snapshot());}
   return;
  }
  if(before.length>=2&&after.length>=2){
   const oldMetrics=metrics(before),newMetrics=metrics(after);
   if(!oldMetrics||!newMetrics)return;
   const factor=newMetrics.distance/oldMetrics.distance;
   if(Number.isFinite(factor)&&Math.abs(factor-1)>.002){
    camera.zoomAt(factor,oldMetrics.x,oldMetrics.y);dragging=true;
   }
   const dx=newMetrics.x-oldMetrics.x,dy=newMetrics.y-oldMetrics.y;
   if(Math.abs(dx)+Math.abs(dy)>1){camera.pan(dx,dy);dragging=true;}
   if(dragging){event.preventDefault?.();onChange(camera.snapshot());}
  }
 }
 function onPointerUp(event){
  if(disposed||!pointers.has(event.pointerId))return;event.stopPropagation?.();
  const start=pointerStarts.get(event.pointerId),end=point(event);
  if(enabled()&&start&&pointers.size===1&&!dragging&&!multiTouch&&Math.hypot(end.cx-start.cx,end.cy-start.cy)<=slop){
   const worldPoint=camera.screenToWorld(start.x,start.y);
   // A touch pointerup may open a modal; the compatibility click immediately
   // afterwards must not land on that new backdrop and close it again.
   tapClick={x:event.clientX,y:event.clientY,until:Date.now()+500};
   onTap(worldPoint,event);
  }
  release(event.pointerId);
 }
 function release(id){
  pointers.delete(id);pointerStarts.delete(id);
  if(!pointers.size){dragging=false;multiTouch=false;}
  else if(pointers.size===1){
   // Lift one pinch finger: the remaining one starts a fresh pan, never a tap.
   const [remaining,p]=pointers.entries().next().value;pointerStarts.set(remaining,p);dragging=false;
  }
 }
 function onPointerCancel(event){if(disposed||!pointers.has(event.pointerId))return;event.stopPropagation?.();release(event.pointerId);}
 function clearClick(){tapClick=null;}
 function cancelAll(){pointers.clear();pointerStarts.clear();dragging=false;multiTouch=false;tapClick=null;}
 function suppressTapClick(event){
  if(!tapClick)return;const t=tapClick;
  if(Date.now()>t.until||!enabled()){tapClick=null;return;}
  if(Math.hypot(event.clientX-t.x,event.clientY-t.y)<16){tapClick=null;event.preventDefault?.();event.stopImmediatePropagation?.();}
 }
 // Touch and pointer paths share the same pan/pinch/tap state, but never
 // process a physical touch twice. Mouse/pen remain available on iPad.
 function pointerHandler(handler){return event=>{
  event.stopPropagation?.();
  if(useTouchEvents&&event.pointerType==='touch')return;
  handler(event);
 };}
 const pointerDown=pointerHandler(onPointerDown),pointerMove=pointerHandler(onPointerMove),
  pointerUp=pointerHandler(onPointerUp),pointerCancel=pointerHandler(onPointerCancel);
 function touchPoint(t,event){return {pointerId:t.identifier,pointerType:'touch',clientX:t.clientX,clientY:t.clientY,
  preventDefault:()=>event.preventDefault?.(),stopPropagation:()=>event.stopPropagation?.()};}
 function handleTouch(handler){return event=>{
  if(!enabled()||disposed)return;
  if(event.cancelable!==false)event.preventDefault?.();
  event.stopPropagation?.();
  for(const t of Array.from(event.changedTouches||[]))handler(touchPoint(t,event));
 };}
 const touchStart=handleTouch(onPointerDown),touchMove=handleTouch(onPointerMove),
  touchEnd=handleTouch(onPointerUp),touchCancel=handleTouch(onPointerCancel);
 // Safari's proprietary gesture events must not pinch-zoom the document.
 // Block them only on the map, only while map controls are active.
 function blockGesture(event){if(enabled()&&!disposed&&event.cancelable!==false)event.preventDefault?.();}
 owner?.addEventListener('click',suppressTapClick,true);owner?.addEventListener('pointerdown',clearClick,true);owner?.defaultView?.addEventListener('blur',cancelAll);
 canvas.addEventListener('pointerdown',pointerDown,{passive:false});
 canvas.addEventListener('pointermove',pointerMove,{passive:false});
 canvas.addEventListener('pointerup',pointerUp);
 canvas.addEventListener('pointercancel',pointerCancel);canvas.addEventListener('lostpointercapture',pointerCancel);
 const touchHandlers=[['touchstart',touchStart],['touchmove',touchMove],['touchend',touchEnd],['touchcancel',touchCancel]];
 if(useTouchEvents)for(const [type,handler] of touchHandlers)canvas.addEventListener(type,handler,{passive:false});
 const gestureTypes=['gesturestart','gesturechange','gestureend'];
 for(const type of gestureTypes)canvas.addEventListener(type,blockGesture,{passive:false});
 function detach(){
  if(disposed)return;disposed=true;pointers.clear();pointerStarts.clear();tapClick=null;owner?.removeEventListener('click',suppressTapClick,true);owner?.removeEventListener('pointerdown',clearClick,true);owner?.defaultView?.removeEventListener('blur',cancelAll);
  canvas.removeEventListener('pointerdown',pointerDown);
  canvas.removeEventListener('pointermove',pointerMove);
  canvas.removeEventListener('pointerup',pointerUp);
  canvas.removeEventListener('pointercancel',pointerCancel);canvas.removeEventListener('lostpointercapture',pointerCancel);
  if(useTouchEvents)for(const [type,handler] of touchHandlers)canvas.removeEventListener(type,handler);
  for(const type of gestureTypes)canvas.removeEventListener(type,blockGesture);
  if(canvas.style){canvas.style.touchAction=previousTouchAction;canvas.style.pointerEvents=previousPointerEvents;}
 }
 return {detach,cancelAll,get activePointers(){return pointers.size;},get dragging(){return dragging;}};
}
window.GANISASU_BOX_INPUT={create};
})();