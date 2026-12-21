/* Cohesive, illustrated full-body town sprites on a single pixel grid.
   Each frame owns its entire silhouette. No portrait-head compositing.
   Foot positions and furniture hip locations remain independent. */
(()=>{
'use strict';
const data=window.GANISASU_TOWN_SPRITES,frames=new Map(),unit=1.50;
const toneCache=new WeakMap();
const tones={day:'rgba(178,130,56,.045)',picnic:'rgba(173,99,48,.10)',wisteria:'rgba(70,87,44,.10)',carousel:'rgba(188,123,53,.10)',cafe:'rgba(207,128,47,.10)',onsen:'rgba(98,140,137,.04)'};
function toned(art,tone){
 if(!tone||!tones[tone])return art;
 let variants=toneCache.get(art);if(!variants){variants=new Map();toneCache.set(art,variants);}
 if(!variants.has(tone)){
  const c=document.createElement('canvas');c.width=art.width;c.height=art.height;const g=c.getContext('2d');g.drawImage(art,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=tones[tone];g.fillRect(0,0,c.width,c.height);variants.set(tone,c);
 }return variants.get(tone);
}
function shadow(ctx,x,y,scale,kind='floor'){
 ctx.save();
 const rows=kind==='seat'?[[13,4,.20],[8,2.5,.23]]:kind==='mount'?[[11,3.2,.22],[7,2,.25]]:[[13,4,.13],[9,2.8,.22],[5,1.5,.24]];
 for(const [rx,ry,alpha] of rows){
  ctx.fillStyle='rgba(55,43,29,'+alpha+')';ctx.beginPath();ctx.ellipse(x+scale*.8,y,rx*scale,ry*scale,0,0,Math.PI*2);ctx.fill();
 }ctx.restore();
}
const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
async function prepare(){
 if(typeof document==='undefined'||!data)return;
 await new Promise(resolve=>{const im=new Image();im.onload=()=>{
  for(const [name,defs] of Object.entries(data.frames)){
   const arts=defs.map(d=>{const c=document.createElement('canvas');c.width=d.rect[2];c.height=d.rect[3];const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,...d.rect,0,0,c.width,c.height);return {...d,art:c,alpha:g.getImageData(0,0,c.width,c.height).data};});frames.set(name,arts);
  }resolve();
 };im.onerror=resolve;im.src=data.png;});
}
function indexFor(pose,frame,progress){
 if(['seat','eat','picnic','slide'].includes(pose)&&progress<.45)return 0;
 if(pose==='mount')return 5;
 if(pose==='seat'||pose==='slide')return 3;
 if(pose==='eat'||pose==='picnic')return frame%4===0||frame%4===3?3:4;
 if(pose==='walk'||pose==='climb')return frame%2===0?1:2;
 return 0;
}
function createFrame(name,pose,frame,facing=0,progress=1){
 const a=frames.get(name)?.[indexFor(pose,frame,progress)];if(!a)return null;
 const c=document.createElement('canvas');c.width=32;c.height=48;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 g.translate(facing<0?32:0,0);if(facing<0)g.scale(-1,1);
 g.drawImage(a.art,Math.round((32-a.art.width)/2),48-a.art.height);return c;
}
function draw(ctx,r,pose,x,y,options={}){
 const a=frames.get(r.name);if(!a)return false;
 const stamp=options.stamp??Date.now(),scale=(options.scale??.84)*unit,progress=clamp(options.sitProgress??1),
  facing=options.facing===-1?-1:options.facing===1?1:0,
  frame=pose==='eat'||pose==='picnic'?Math.floor(stamp/500)%4:pose==='walk'||pose==='climb'?Math.floor(stamp/155)%2:Math.floor(stamp/850)%4;
 const idx=indexFor(pose,frame,progress),f=a[idx],seated=idx>=3;
 const flip=facing<0,hipX=options.hipX??x,hipY=options.hipY??(y-18*(options.scale??.84)),pivot=seated?f.hip:f.foot;
 const px=seated?hipX:x,py=seated?hipY:y;
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(!seated)shadow(ctx,x,y-1,scale,'floor');
 else if(pose==='mount')shadow(ctx,hipX,hipY+1,scale,'mount');
 else if(options.roomSeat)shadow(ctx,hipX,hipY+1,scale,'seat');
 ctx.translate(px,py);if(flip)ctx.scale(-1,1);
 // Whole sprites retain their exact aspect ratio. Only projection anchors
 // move with the real furniture, mount or authored walking route.
 const bob=idx===1||idx===2?Math.round(frame%2)*.5:0;
 ctx.drawImage(toned(f.art,options.tone||'day'),-pivot[0]*scale,-pivot[1]*scale-bob,f.art.width*scale,f.art.height*scale);
 ctx.restore();return true;
}
function drawHead(ctx,r,x,y,w){
 const f=frames.get(r.name)?.[0];if(!f)return false;
 const [sx,sy,sw,sh]=f.head,h=w*sh/sw;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(f.art,sx,sy,sw,sh,x-w/2,y-h,w,h);ctx.restore();return true;
}
// Exact silhouette coverage of a plate candidate across both whole-body
// meal frames. The plate remains in one stable place even when arms move.
function dishVisibility(actors,point,plateScale){
 const rx=9*plateScale,ry=4.5*plateScale,samples=[];
 for(let yy=-2;yy<=2;yy++)for(let xx=-3;xx<=3;xx++){
  if((xx/3)**2+(yy/2)**2>1)continue;samples.push([point.x+xx*rx/3,point.y+yy*ry/2]);
 }
 return samples.filter(([x,y])=>!actors.some(({r,p})=>{
  const arts=frames.get(r.name),scale=(p.renderScale??.98)*unit;if(!arts||!p.hip)return false;
  const sign=p.facing<0?-1:1;
  return [3,4].some(i=>{
   const f=arts[i],px=Math.floor((x-p.hip.x)*sign/scale+f.hip[0]),py=Math.floor((y-p.hip.y)/scale+f.hip[1]);
   return px>=0&&py>=0&&px<f.art.width&&py<f.art.height&&f.alpha[(py*f.art.width+px)*4+3]>100;
  });
 })).length/samples.length;
}
function dish(ctx,x,y,scale=1,stamp=Date.now()){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 ctx.fillStyle='#76563a';ctx.beginPath();ctx.ellipse(0,1,9,4.5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff2ce';ctx.beginPath();ctx.ellipse(0,0,8,4,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#99603b';ctx.beginPath();ctx.ellipse(0,0,6,2.8,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#e0aa52';ctx.fillRect(-4,-1,4,2);ctx.fillStyle='#d45f38';ctx.fillRect(1,-2,3,2);ctx.fillStyle='#72a052';ctx.fillRect(0,1,3,1);
 for(let i=0;i<4;i++){ctx.fillStyle=['#f1c56e','#76a253','#e7d28d','#ca8060'][i];ctx.fillRect(-4+i*2.6,i%2?0:-1,2,1);}
 ctx.restore();
}
window.GANISASU_CHARACTER_POSES={prepare,draw,drawHead,dish,ready:name=>frames.has(name),createFrame,dishVisibility};
})();
