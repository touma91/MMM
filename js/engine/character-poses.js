/* Shared preview character rig. The head is cropped from each actual final
   evolution portrait; limbs are independently animated on integer pixel
   coordinates. Hip and ground-contact anchors are distinct so real furniture,
   not a fake chair painted on the character, determines the sitting position. */
(()=>{
'use strict';
const palette={
 'ぶっち':{shirt:'#d6b592',light:'#efd2af',shade:'#b99776',pants:'#50667f',denim:'#35475e',shoe:'#f8eee2',sole:'#9e9791',skin:'#edbd99',outline:'#382b2a',headH:32},
 'たけっち':{shirt:'#c7af8d',light:'#e6d1b1',shade:'#9d876a',pants:'#48474b',denim:'#302e34',shoe:'#77563d',sole:'#49392d',skin:'#edba95',outline:'#302522',headH:38}
};
const heads=new Map();
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number(x)||0));
async function prepare(sources={}){
 if(typeof document==='undefined')return;
 await Promise.all(Object.entries(sources).map(([name,url])=>new Promise(resolve=>{
  if(!url||!palette[name])return resolve();
  const im=new Image();im.onload=()=>{
   const h=palette[name].headH,c=document.createElement('canvas');c.width=40;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
   if(name==='ぶっち')g.drawImage(im,0,0,im.naturalWidth,Math.round(im.naturalHeight*.502),0,0,c.width,h);
   else{
    // Isolate the actual head from the raised fists in the original portrait.
    const mask=[[0,68],[15,28],[70,3],[115,3],[160,12],[199,67],[199,132],[183,148],[172,151],[163,177],[142,187],[113,195],[86,193],[60,188],[42,175],[31,155],[11,150],[0,138]];
    g.beginPath();mask.forEach(([x,y],i)=>i?g.lineTo(x/200*c.width,y/197*h):g.moveTo(x/200*c.width,y/197*h));g.closePath();g.clip();
    g.drawImage(im,0,0,im.naturalWidth,Math.round(im.naturalHeight*197/275),0,0,c.width,h);
   }
   heads.set(name,c);resolve();
  };im.onerror=()=>resolve();im.src=url;
 })));
}
const round=n=>Math.round(n);
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),Math.max(1,round(w)),Math.max(1,round(h)));}
function poly(g,pts,c){g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(round(x),round(y)):g.moveTo(round(x),round(y)));g.closePath();g.fill();}
function line(g,points,c,w){
 g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(round(x),round(y)):g.moveTo(round(x),round(y)));g.stroke();
}
function limb(g,points,c,outline,w){line(g,points,outline,w+2);line(g,points,c,w);}
function shoe(g,x,y,p,dir=0){
 rect(g,x-5+(dir>0?1:dir<0?-1:0),y-3,10,5,p.outline);
 rect(g,x-4+(dir>0?1:dir<0?-1:0),y-3,8,3,p.shoe);
 rect(g,x-4+(dir>0?1:dir<0?-1:0),y,8,1,p.sole);
}
function head(g,name,x,bottom,options={}){
 const im=heads.get(name);if(!im)return false;
 const w=options.width||40,h=im.height*w/im.width;
 g.save();g.imageSmoothingEnabled=false;g.translate(round(x),round(bottom));if(options.flip)g.scale(-1,1);
 g.drawImage(im,-round(w/2),-round(h),round(w),round(h));g.restore();return true;
}
const cache=new Map();
function createFrame(name,pose,frame,facing=0,progress=1){
 const key=[name,pose,frame,facing,progress].join(':');if(cache.has(key))return cache.get(key);
 const p=palette[name],im=heads.get(name);if(!p||!im||typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=66;c.height=90;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.translate(33,57);
 const seated=['seat','eat','picnic','slide','mount'].includes(pose),mount=pose==='mount',walking=pose==='walk'||pose==='climb',eat=['eat','picnic'].includes(pose);
 const sit=seated?progress:0,shift=mount?(facing||1):0,torsoLean=mount?shift*3:eat?facing*3:0;
 const phase=frame%4,bob=walking&&phase%2?1:0,nod=eat&&phase===2?1:0;
 if(mount){
  // One leg bends along the far flank and one along the near flank.
  // Their anchor is the saddle, not the bottom of the horse's hooves.
  limb(g,[[0,-1],[shift*6,4],[-shift*1,11]],p.denim,p.outline,6);shoe(g,-shift*1,12,p,shift);
  limb(g,[[-shift*2,0],[shift*10,5],[shift*4,15]],p.pants,p.outline,8);shoe(g,shift*3,16,p,shift);
  rect(g,shift>0?5:-12,4,7,2,p.denim);
 }else if(seated){
  const bend=round(6*sit),footY=round(24-4*sit),kneeY=round(9-4*sit);
  for(const side of [-1,1]){
   const turn=eat?facing*7*sit:0,knee=side*(7+bend*(eat?.35:1))+turn,foot=side*(6+bend*(eat?.35:1))+turn;
   limb(g,[[side*6,0],[knee,kneeY],[foot,footY-3]],p.pants,p.outline,8);
   rect(g,knee-2,kneeY-2,4,3,p.denim);shoe(g,foot,footY,p,facing);
  }
 }else{
  const stride=walking?[0,4,0,-4][phase]:0;
  for(const side of [-1,1]){const foot=side*(7+stride);limb(g,[[side*6,0],[side*7,11],[foot,22-(side===Math.sign(stride)?2:0)]],p.pants,p.outline,8);shoe(g,foot,24-(side===Math.sign(stride)?2:0),p,facing);}
 }
 // Strong readable silhouette, with the original clothing colours and the
 // shirt hem over the joined waist instead of compressed standing legs.
 poly(g,[[-13+torsoLean,-18+bob],[-8+torsoLean,-22+bob],[9+torsoLean,-22+bob],[13+torsoLean,-17+bob],[12,0],[-12,0]],p.outline);
 poly(g,[[-11+torsoLean,-17+bob],[-7+torsoLean,-20+bob],[8+torsoLean,-20+bob],[11+torsoLean,-16+bob],[10,-2],[-10,-2]],p.shirt);
 rect(g,-9+torsoLean,-17+bob,9,2,p.light);rect(g,-9,-4,18,2,p.shade);rect(g,-2,-20+bob,5,2,p.shade);
 if(mount){
  limb(g,[[-7+torsoLean,-15],[shift*1,-7],[shift*10,-9]],p.shade,p.outline,5);rect(g,shift*10-2,-12,5,5,p.skin);
  limb(g,[[8+torsoLean,-15],[shift*8,-7],[shift*13,-9]],p.shirt,p.outline,6);rect(g,shift*13-2,-12,5,5,p.skin);
 }else if(seated){
  for(const side of [-1,1]){
   const reach=eat&&side===(facing||1),handY=reach?[-9,-12,-25,-15][phase]:4,handX=reach?side*[15,12,4,10][phase]:side*9;
   limb(g,[[side*10,-16+bob],[side*15,-5],[handX,handY-1]],p.shirt,p.outline,6);
   rect(g,handX-2,handY-2,5,5,p.skin);rect(g,handX-1,handY-2,3,1,p.light);
   if(reach&&phase>0)line(g,[[handX,handY-1],[handX-side*4,handY-7]],'#d6d3c9',1);
  }
 }else{
  for(const side of [-1,1]){const arm=walking?[0,3,0,-3][phase]*side:0;limb(g,[[side*10,-16+bob],[side*13,-5],[side*13+arm,1]],p.shirt,p.outline,6);rect(g,side*13+arm-2,-1,5,5,p.skin);}
 }
 head(g,name,torsoLean+(eat?(facing||1):0),-19+bob+nod,{width:mount?36:eat&&facing?36:40,flip:facing<0});
 cache.set(key,c);if(cache.size>240)cache.delete(cache.keys().next().value);return c;
}
function draw(ctx,r,pose,x,y,options={}){
 const p=palette[r.name];if(!p||!heads.has(r.name))return false;
 const stamp=options.stamp??Date.now(),scale=options.scale??.84,progress=Math.round(clamp(options.sitProgress??1)*4)/4,
  facing=options.facing===-1?-1:options.facing===1?1:0,seated=['seat','eat','picnic','mount','slide'].includes(pose);
 const frame=pose==='eat'||pose==='picnic'?Math.floor(stamp/450)%4:pose==='walk'||pose==='climb'?Math.floor((r.ai?.walkFrame||stamp/120))%4:Math.floor(stamp/800)%4;
 const art=createFrame(r.name,pose,frame,facing,seated?progress:0);if(!art)return false;
 // Standing and walking are ground anchored. Sitting has an explicit hip
 // location plus a sit-down transition that keeps shoes near the floor.
 const hipX=options.hipX??x,hipY=options.hipY??(y-(seated?20:24)*scale);
 const lower=seated&&pose!=='mount'?-(1-progress)*4*scale:0;
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(!seated&&pose!=='cabin'){ctx.fillStyle='rgba(65,48,33,.18)';ctx.beginPath();ctx.ellipse(x,y-1,13*scale,4*scale,0,0,Math.PI*2);ctx.fill();}
 ctx.drawImage(art,hipX-33*scale,hipY+lower-57*scale,66*scale,90*scale);ctx.restore();return true;
}
function drawHead(ctx,r,x,y,w){if(!heads.has(r.name))return false;const h=heads.get(r.name).height*w/40;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(heads.get(r.name),x-w/2,y-h,w,h);ctx.restore();return true;}
function dish(ctx,x,y,scale=1,stamp=Date.now()){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 ctx.fillStyle='#76563a';ctx.beginPath();ctx.ellipse(0,1,10,4.5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff2ce';ctx.beginPath();ctx.ellipse(0,0,9,4,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#b86439';ctx.beginPath();ctx.ellipse(0,0,6.4,2.6,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<4;i++)rect(ctx,-4+i*2.6,i%2?0:-1,2,1,['#f1c56e','#76a253','#e7d28d','#ca8060'][i]);
 const steam=stamp/700%1;ctx.strokeStyle='rgba(255,249,229,'+(.45*(1-steam))+')';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(1,-4-steam*5);ctx.lineTo(3,-7-steam*5);ctx.lineTo(1,-10-steam*5);ctx.stroke();ctx.restore();
}
window.GANISASU_CHARACTER_POSES={prepare,draw,drawHead,dish,ready:name=>heads.has(name),createFrame};
})();
