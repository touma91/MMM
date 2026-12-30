/* GANISASU BOX WORLD — responsive viewport camera */
(()=>{
'use strict';
function create(options={}){
 const worldWidth=options.worldWidth||800,worldHeight=options.worldHeight||1400,viewportWidth=options.viewportWidth||400,viewportHeight=options.viewportHeight||700;
 let minScale=options.minScale||.45;const maxScale=options.maxScale||2.4;
 const camera={x:0,y:0,scale:1,viewportWidth,viewportHeight};
 function clampPosition(){
  const visibleW=camera.viewportWidth/camera.scale,visibleH=camera.viewportHeight/camera.scale;
  camera.x=visibleW>=worldWidth?(worldWidth-visibleW)/2:Math.max(0,Math.min(worldWidth-visibleW,camera.x));
  camera.y=visibleH>=worldHeight?(worldHeight-visibleH)/2:Math.max(0,Math.min(worldHeight-visibleH,camera.y));
 }
 function resize(w,h){camera.viewportWidth=Math.max(1,w);camera.viewportHeight=Math.max(1,h);clampPosition();return snapshot();}
 function pan(dx,dy){camera.x-=dx/camera.scale;camera.y-=dy/camera.scale;clampPosition();return snapshot();}
 function zoomAt(factor,screenX=camera.viewportWidth/2,screenY=camera.viewportHeight/2){
  const beforeX=camera.x+screenX/camera.scale,beforeY=camera.y+screenY/camera.scale;
  camera.scale=Math.max(minScale,Math.min(maxScale,camera.scale*factor));
  camera.x=beforeX-screenX/camera.scale;camera.y=beforeY-screenY/camera.scale;clampPosition();return snapshot();
 }
 // The preview's full-town view is the minimum readable magnification.
 function setMinScale(value){if(Number.isFinite(value)&&value>0){minScale=Math.min(value,maxScale);if(camera.scale<minScale)zoomAt(minScale/camera.scale);}return snapshot();}
 function screenToWorld(x,y){return {x:camera.x+x/camera.scale,y:camera.y+y/camera.scale};}
 function worldToScreen(x,y){return {x:(x-camera.x)*camera.scale,y:(y-camera.y)*camera.scale};}
 function centerOn(x,y){camera.x=x-camera.viewportWidth/(2*camera.scale);camera.y=y-camera.viewportHeight/(2*camera.scale);clampPosition();return snapshot();}
 function snapshot(){return {...camera};}
 centerOn(worldWidth/2,worldHeight/2);
 return {camera,resize,pan,zoomAt,setMinScale,screenToWorld,worldToScreen,centerOn,snapshot};
}
window.GANISASU_BOX_CAMERA={create};
})();