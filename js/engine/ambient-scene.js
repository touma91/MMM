/* GANISASU park atmosphere — purely visual, deterministic and anchored to sprite art.
 * No entity coordinates, collision data, facilities or save state are changed. */
(()=>{
'use strict';
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const fract=v=>((v%1)+1)%1;
const smooth=v=>{const x=clamp(v);return x*x*(3-2*x);};
// Lighting follows the player's local civil time. The accelerated resident
// simulation clock remains independent and is never modified by rendering.
// Dawn (05:30–07:30), evening (17:30–19:30) and night blend continuously.
function lighting(minutes=720){
 const m=((Number.isFinite(Number(minutes))?Number(minutes):720)%1440+1440)%1440;
 const night=m<330||m>=1170?1:m<450?1-smooth((m-330)/120):m<1050?0:smooth((m-1050)/120);
 const sunset=m>=990&&m<1170?Math.sin((m-990)/180*Math.PI):0;
 const sunrise=m>=330&&m<480?Math.sin((m-330)/150*Math.PI):0;
 return {minutes:m,night,warm:clamp(Math.max(sunrise*.07,sunset*.10)),tint:night*.39};
}
function localMinutes(stamp=Date.now()){
 const d=new Date(stamp);
 return Number.isFinite(d.getTime())?d.getHours()*60+d.getMinutes()+d.getSeconds()/60:720;
}
function lightingAt(stamp=Date.now()){return lighting(localMinutes(stamp));}
const isLamp=e=>['lamp_single','lamp_double','lamp_tall'].includes(e?.asset);
const isTree=e=>e?.category==='plant'&&['tree_round','tree_autumn'].includes(e.asset);
const isWater=e=>['fountain','pond_small'].includes(e?.asset);
function box(ctx,x,y,w,h,color){
 ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
}
// Discrete horizontal pixel rows make an understated pool of lamp light,
// rather than a blur/filter which would soften the pixel terrain.
function pixelOval(ctx,cx,cy,rx,ry,color,step=3){
 ctx.fillStyle=color;ctx.beginPath();
 const rows=Math.ceil(ry/step);
 for(let row=-rows;row<=rows;row++){
  const y=row*step,q=y/ry;if(Math.abs(q)>=1)continue;
  const width=Math.max(step,Math.round(Math.sqrt(1-q*q)*rx/step)*step);
  ctx.rect(Math.round(cx-width),Math.round(cy+y-step/2),width*2,step);
 }
 ctx.fill();
}
function drawGroundLights(ctx,world,light){
 if(!light||light.night<.025)return;
 ctx.save();
 for(const e of world.entities.values()){
  if(!isLamp(e))continue;
  const x=e.x+e.w*.5,y=e.y+e.h*.94,a=light.night;
  // Light belongs to the ground under the lamp, behind people and furnishings.
  pixelOval(ctx,x,y,Math.max(25,e.w*1.14),17,'rgba(255,195,76,'+(.18*a)+')');
  pixelOval(ctx,x,y,Math.max(18,e.w*.80),12,'rgba(255,222,130,'+(.23*a)+')');
  pixelOval(ctx,x,y,Math.max(10,e.w*.46),7,'rgba(255,241,181,'+(.18*a)+')');
 }
 ctx.restore();
}
const bulbAtlas={
 // Actual glass locations in authored source pixels; lamp_single has two heads.
 lamp_single:{size:[70,121],bulbs:[[14,33,7,6],[55,33,7,6]]},
 lamp_double:{size:[47,109],bulbs:[[23,12,7,7]]},
 lamp_tall:{size:[35,119],bulbs:[[17,15,9,10]]}
};
function drawBulbs(ctx,e,light){
 const b=bulbAtlas[e.asset];if(!b)return;
 ctx.save();
 for(const [x,y,rx,ry] of b.bulbs){
  const sx=e.w/b.size[0],sy=e.h/b.size[1],cx=e.x+x*sx,cy=e.y+y*sy;
  // The daytime glass is restrained, the evening glass grows bright in place.
  // The sprite outlines and dark metal are never painted over.
  const n=light?.night||0;
  if(n<.975)pixelOval(ctx,cx,cy,rx*sx,ry*sy,'rgba(90,88,71,'+(.74*(1-n))+')',1);
  if(n>.025){
   pixelOval(ctx,cx,cy,rx*sx,ry*sy,'rgba(255,208,87,'+(.32*n)+')',1);
   pixelOval(ctx,cx,cy,Math.max(1,rx*sx*.49),Math.max(1,ry*sy*.57),'rgba(255,251,206,'+(.87*n)+')',1);
  }
 }
 ctx.restore();
}
// Ground contacts stay anchored: just a subtle wind shear at the top of
// transparent standalone tree sprites. Do not distort composed cherry atlas scenery.
function treeWind(e,stamp){
 const phase=(e.x*0.013+e.y*0.019)%6.283;
 const t=(stamp%600000)/1000;
 const sway=(Math.sin(t*1.6+phase)*.64+Math.sin(t*2.55+phase*2.1)*.36)*Math.min(2.6,e.h*.021);
 return {shear:-sway/Math.max(1,e.h*.90),pivot:e.y+e.h*.90,sway};
}
function withTreeWind(ctx,e,stamp,draw){
 const {shear,pivot}=treeWind(e,stamp);
 ctx.save();ctx.transform(1,0,shear,1,-shear*pivot,0);draw(ctx,e);ctx.restore();
}
function waterPixels(ctx,e,stamp){
 const fountain=e.asset==='fountain',sw=fountain?512:166,sh=fountain?386:123;
 const sx=e.w/sw,sy=e.h/sh,phase=(e.x+e.y*3)%951;
 const pix=(x,y,w,h,color)=>box(ctx,e.x+x*sx,e.y+y*sy,w*sx,h*sy,color);
 function stream(x,y0,y1,i,w,h,period){
  const v=fract((stamp+phase)/period+i*.213),y=y0+(y1-y0)*v;
  pix(x,y,w,h,'rgba(218,254,255,'+(.22+.43*Math.sin(v*Math.PI))+')');
  pix(x,y+Math.max(2,h-1),Math.max(1,w-1),Math.max(1,h*.45),'rgba(130,226,255,.35)');
 }
 function ripple(x,y,i,len){
  const v=fract((stamp+phase)/1850+i*.271),grow=.4+.6*v;
  const alpha=Math.sin(v*Math.PI)*.39;
  pix(x-len*grow/2,y+v*2,len*grow,1.8,'rgba(217,255,252,'+alpha+')');
 }
 ctx.save();
 if(fountain){
  // Arc glints feed the upper bowl, then trails flow through both falls.
  for(let i=0;i<5;i++){
   const v=fract((stamp+phase)/1050+i*.196),x=223+(i-2)*14*v,y=63-37*Math.sin(v*Math.PI);
   pix(x,y,4,5,'rgba(238,255,255,'+(.20+.45*Math.sin(v*Math.PI))+')');
  }
  [[151,91,155],[181,108,181],[205,106,172],[232,106,177],[260,105,174],[290,91,151]].forEach(([x,y0,y1],i)=>stream(x,y0,y1,i,4.5,9,930));
  [[125,203,252],[143,210,250],[315,207,255],[334,197,242]].forEach(([x,y0,y1],i)=>stream(x,y0,y1,i,4,10,1150));
  [[177,82],[248,83],[151,164],[188,190],[259,190],[305,167]].forEach(([x,y],i)=>ripple(x,y,i,15));
 }else{
  // Atlas waterfall lip, flowing streaks and eddies in open water, avoiding leaves.
  [72,79,86,92,97].forEach((x,i)=>stream(x,43,70,i,2.5,5,880));
  [[46,82],[69,85],[81,91],[135,83],[145,93],[84,110]].forEach(([x,y],i)=>ripple(x,y,i,8));
 }
 ctx.restore();
}
function drawEntity(ctx,e,stamp,light,draw,animate){
 if(isTree(e)&&typeof ctx.transform==='function')withTreeWind(ctx,e,stamp,draw);
 else draw(ctx,e);
 if(isWater(e))waterPixels(ctx,e,stamp);
 else if(animate)animate(ctx,e,stamp);
 if(isLamp(e))drawBulbs(ctx,e,light);
}
function drawTint(ctx,world,light){
 if(!light)return;
 ctx.save();
 // Scene only; resident nameplates, facility information and touch mapping
 // remain clear because the renderer applies this before drawing its labels.
 if(light.warm>.001){ctx.fillStyle='rgba(230,149,64,'+light.warm+')';ctx.fillRect(0,0,world.width,world.height);}
 if(light.tint>.001){ctx.fillStyle='rgba(20,32,87,'+light.tint+')';ctx.fillRect(0,0,world.width,world.height);}
 ctx.restore();
 // The visible glass emits light rather than receiving the scene tint.
 // If a nearer object/character covers a bulb, suppress the highlight rather
 // than painting through it. Keep the rings discreet and pixel-stepped.
 if(light.night>.025){
  const entities=[...world.entities.values()];
  ctx.save();
  for(const e of entities){
   const b=bulbAtlas[e.asset];if(!b)continue;
   for(const [x,y,rx,ry] of b.bulbs){
    const sx=e.w/b.size[0],sy=e.h/b.size[1],cx=e.x+x*sx,cy=e.y+y*sy;
    const blocked=entities.some(q=>q!==e&&q.kind!=='lot'&&q.kind!=='boundary'&&q.depth>e.depth&&cx>q.x&&cx<q.x+q.w&&cy>q.y&&cy<q.y+q.h)
     ||[...world.residents.values()].some(r=>!r.ai?.inside&&r.wy>e.depth&&Math.abs(r.wx-cx)<23&&cy>=r.wy-70&&cy<=r.wy);
    if(blocked)continue;
    const n=light.night;
    pixelOval(ctx,cx,cy,rx*sx*1.93,ry*sy*1.93,'rgba(255,183,73,'+(.07*n)+')',2);
    pixelOval(ctx,cx,cy,rx*sx*1.40,ry*sy*1.40,'rgba(255,215,107,'+(.12*n)+')',1);
    pixelOval(ctx,cx,cy,Math.max(1,rx*sx*.52),Math.max(1,ry*sy*.60),'rgba(255,248,189,'+(.83*n)+')',1);
   }
  }
  ctx.restore();
 }
}
window.GANISASU_AMBIENT_SCENE={lighting,lightingAt,localMinutes,treeWind,isLamp,isTree,isWater,drawGroundLights,drawEntity,drawTint,waterPixels};
})();
