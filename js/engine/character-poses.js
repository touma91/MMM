/* Cohesive, illustrated full-body town sprites on a single pixel grid.
   Each frame owns its entire silhouette. No portrait-head compositing.
   Foot positions and furniture hip locations remain independent. */
(()=>{
'use strict';
const data=window.GANISASU_TOWN_SPRITES,directionData=window.GANISASU_DIRECTION_SPRITES,frames=new Map(),directionFrames=new Map(),mealFrames=new Map(),playFrames=new Map(),motion=window.GANISASU_CHARACTER_MOTION,unit=1.50;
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
function loadAtlas(source,target){
 if(typeof document==='undefined'||!source)return Promise.resolve();
 return new Promise(resolve=>{const im=new Image();im.onload=()=>{
  for(const [name,defs] of Object.entries(source.frames)){
   const group=Object.keys(window.GANISASU_ROSTER_POSES||{}).find(k=>window.GANISASU_ROSTER_POSES[k]===source);
   const arts=defs.map((d,index)=>{const c=document.createElement('canvas');c.width=d.rect[2];c.height=d.rect[3];const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,...d.rect,0,0,c.width,c.height);return {...d,wardrobeGroup:group,wardrobeIndex:index,art:c,alpha:g.getImageData(0,0,c.width,c.height).data};});target.set(name,arts);
  }resolve();
 };im.onerror=resolve;im.src=source.png+(typeof location!=='undefined'&&source.version?'?v='+encodeURIComponent(source.version):'');});
}
let prepared=null;
async function prepare(){
 if(prepared)return prepared;
 prepared=(async()=>{
  await Promise.all([loadAtlas(data,frames),loadAtlas(directionData,directionFrames),loadAtlas(window.GANISASU_MEAL_SPRITES,mealFrames),loadAtlas(window.GANISASU_PLAY_SPRITES,playFrames)]);
  const roster=window.GANISASU_ROSTER_POSES;
  // Four atlas files, kept external rather than inflating the legacy bundle.
  // Old atlas entries remain as fallback if a resource fails to download.
  if(roster&&(typeof location==='undefined'||new URLSearchParams(location.search).get('boxworld')==='preview'||location.pathname.endsWith('design-preview.html'))){
   await Promise.all([loadAtlas(roster.base,frames),loadAtlas(roster.direction,directionFrames),loadAtlas(roster.meal,mealFrames),loadAtlas(roster.play,playFrames)]);
  }
 })();
 return prepared;
}
const walkingIndex=phase=>[0,1,0,2][((phase%4)+4)%4];
function verticalFrame(name,pose,direction,phase){
 if(!['idle','walk'].includes(pose)||!['north','south'].includes(direction))return null;
 return directionFrames.get(name)?.[(direction==='north'?3:0)+(pose==='walk'?walkingIndex(phase):0)]||null;
}
function motionPhase(resident,stamp,distance){
 // Old saves or purely authored equipment poses may not have a distance.
 // Their fallback phases are offset per resident, not synchronised.
 const key=String(resident.id??resident.name??'');let hash=0;for(let i=0;i<key.length;i++)hash=(hash*31+key.charCodeAt(i))>>>0;
 if(Number.isFinite(distance)){const gait=distance+(hash%(motion?.CYCLE??48));return motion?.frame(gait)??Math.floor(gait/12)%4;}
 return Math.floor((stamp+hash%760)/190)%4;
}
function indexFor(pose,frame,progress){
 if(['seat','eat','picnic','slide'].includes(pose)&&progress<.45)return 0;
 if(pose==='mount')return 5;
 if(pose==='seat'||pose==='slide')return 3;
 if((pose==='eat'||pose==='picnic')&&progress<.8)return 3;
 if(pose==='eat'||pose==='picnic')return frame%4===0||frame%4===3?3:4;
 if(pose==='walk'||pose==='climb')return frame%2===0?1:2;
 return 0;
}
const eating=pose=>pose==='eat'||pose==='picnic';
// Reach, take a bite, lower the spoon, pause. Each meal uses its own timing
// rather than having every character at every table eat in lockstep.
// The narrower picnic tables use a compact reach to keep both dishes visible.
const mealSequence=[-1,0,1,2,2,1,0,-1],picnicSequence=[-1,0,0,2,2,0,0,-1];
function mealFrame(name,pose,phase,progress){
 if(!eating(pose)||progress<.8)return null;
 const index=(pose==='picnic'?picnicSequence:mealSequence)[((phase%8)+8)%8];
 return index<0?frames.get(name)?.[3]:mealFrames.get(name)?.[index];
}
function mealPhase(r,stamp){
 const key=String(r.id??r.name??'');let h=0;for(let i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;
 const start=Number(r.ai?.startedAt)||0;
 return Math.floor((Math.max(0,stamp-start)+h%940)/270)%8;
}
function playFrame(name,pose,frame){
 if(pose==='climb')return playFrames.get(name)?.[((frame%2)+2)%2];
 if(pose==='slide')return playFrames.get(name)?.[2];
 return null;
}
function createFrame(name,pose,frame,facing=0,progress=1,direction=null){
 const vertical=verticalFrame(name,pose,direction,frame),play=playFrame(name,pose,frame),a=vertical||play||mealFrame(name,pose,frame,progress)||frames.get(name)?.[pose==='walk'?walkingIndex(frame):indexFor(pose,frame,progress)];if(!a)return null;
 const ratio=a.pixelRatio||1,c=document.createElement('canvas');c.width=(ratio>1?40:32)*ratio;c.height=48*ratio;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const flip=!vertical&&!play&&(direction==='west'||direction!=='east'&&facing<0);
 g.translate(flip?c.width:0,0);if(flip)g.scale(-1,1);
 g.drawImage(window.GANISASU_WARDROBE?.art(name,a)||a.art,Math.round((c.width-a.art.width)/2),c.height-a.art.height);return c;
}
function draw(ctx,r,pose,x,y,options={}){
 const a=frames.get(r.name);if(!a)return false;
 const stamp=options.stamp??Date.now(),scale=(options.scale??.84)*unit,progress=clamp(options.sitProgress??1),
  facing=options.facing===-1?-1:options.facing===1?1:0;
 const distance=options.stepDistance??r.visualStepDistance??(!r.visualPose?r.ai?.visualStepDistance:undefined);
 const direction=options.direction??r.visualDirection??(!r.visualPose?r.ai?.visualDirection:undefined)??(facing<0?'west':facing>0?'east':'south');
 const phase=motionPhase(r,stamp,distance);
 const frame=eating(pose)?(Number.isInteger(options.mealPhase)?options.mealPhase:mealPhase(r,stamp)):pose==='climb'?(Number.isFinite(distance)?Math.floor(distance/12)%2:Math.floor(stamp/320)%2):pose==='walk'?phase:Math.floor(stamp/850)%4;
 const shake=pose==='idle'&&r.name==='ととっち'?window.GANISASU_DIALOGUE?.activeMotion(r,stamp):null;
 const silentShake=shake?.motion==='head-shake';
 const vertical=verticalFrame(r.name,pose,silentShake?'south':direction,phase),idx=pose==='walk'?walkingIndex(phase):indexFor(pose,frame,progress),play=playFrame(r.name,pose,frame),f=vertical||play||mealFrame(r.name,pose,frame,progress)||a[idx],seated=!vertical&&(pose==='slide'||idx>=3);
 // Seated activity orientation is authored per furniture, independent of
 // the previous route. North and south have real front/back artwork.
 const walkingOrIdle=pose==='walk'||pose==='idle',flip=!vertical&&!play&&(walkingOrIdle?direction==='west':facing<0);
 const hipX=options.hipX??x,hipY=options.hipY??(y-18*(options.scale??.84)),pivot=seated?f.hip:f.foot;
 const px=seated?hipX:x,py=seated?hipY:y;
 ctx.save();ctx.imageSmoothingEnabled=false;
 const shadowScale=r.name==='ういっち'?scale*.54:(r.name==='つむごん'||r.name==='いおっち')?scale*.68:scale;
 if(!seated&&pose!=='climb')shadow(ctx,x,y-1,shadowScale,'floor');
 else if(pose==='mount')shadow(ctx,hipX,hipY+1,shadowScale,'mount');
 else if(pose==='slide')shadow(ctx,hipX,hipY,shadowScale*.65,'seat');
 else if(options.roomSeat)shadow(ctx,hipX,hipY+1,shadowScale,'seat');
 ctx.translate(px,py);if(flip)ctx.scale(-1,1);
 // The two contact/pass-through poses are selected by distance travelled
 // instead of a shared wall-clock, so stopping never slides the feet.
 const bob=pose==='walk'?(phase%2)*.45:0;
 const artScale=scale/(f.pixelRatio||1);
 const art=toned(window.GANISASU_WARDROBE?.art(r.name,f,options.outfit)||f.art,options.tone||'day');
 if(silentShake&&vertical){
  // Use the original front standing art and preserve the entire torso and
  // feet. Only the head region swings around its lower neck anchor.
  const [,, ,headH]=f.head,cut=Math.min(art.height-1,headH),left=-pivot[0]*artScale,top=-pivot[1]*artScale;
  ctx.drawImage(art,0,cut,art.width,art.height-cut,left,top+cut*artScale,art.width*artScale,(art.height-cut)*artScale);
  const phases=[0,-.19,-.10,0,.19,.10,0],elapsed=stamp-shake.startAt;
  const angle=phases[Math.floor(Math.max(0,elapsed)/115)%phases.length],neckX=0,neckY=top+cut*artScale;
  ctx.save();ctx.translate(neckX,neckY);ctx.rotate(angle);
  ctx.drawImage(art,0,0,art.width,cut,left-neckX,-cut*artScale,art.width*artScale,cut*artScale);
  ctx.restore();
 }else ctx.drawImage(art,-pivot[0]*artScale,-pivot[1]*artScale-bob,f.art.width*artScale,f.art.height*artScale);
 ctx.restore();return true;
}
function drawHead(ctx,r,x,y,w){
 const f=directionFrames.get(r.name)?.[0]?.head?directionFrames.get(r.name)[0]:frames.get(r.name)?.[0];if(!f)return false;
 const [sx,sy,sw,sh]=f.head;
 const width=(f.pixelRatio?Math.min(w,w*.82*sw/sh):w)*(r.name==='ういっち'?.66:(r.name==='つむごん'||r.name==='いおっち')?.82:1),h=width*sh/sw;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(f.art,sx,sy,sw,sh,x-width/2,y-h,width,h);ctx.restore();return true;
}
// Exact silhouette coverage of a plate candidate across all whole-body
// meal frames, including reach and bite. The plate remains in one stable place even when arms move.
function dishVisibility(actors,point,plateScale){
 const rx=9*plateScale,ry=4.5*plateScale,samples=[];
 for(let yy=-2;yy<=2;yy++)for(let xx=-3;xx<=3;xx++){
  if((xx/3)**2+(yy/2)**2>1)continue;samples.push([point.x+xx*rx/3,point.y+yy*ry/2]);
 }
 return samples.filter(([x,y])=>!actors.some(({r,p})=>{
  const arts=frames.get(r.name),scale=(p.renderScale??.98)*unit;if(!arts||!p.hip)return false;
  const sign=p.facing<0?-1:1;
  return [arts[3],arts[4],...(mealFrames.get(r.name)||[]).filter((_,i)=>p.pose!=='picnic'||i!==1)].some(f=>{
   const artScale=scale/(f.pixelRatio||1);
   const px=Math.floor((x-p.hip.x)*sign/artScale+f.hip[0]),py=Math.floor((y-p.hip.y)/artScale+f.hip[1]);
   return px>=0&&py>=0&&px<f.art.width&&py<f.art.height&&(window.GANISASU_WARDROBE?.alpha?.(r.name,f)||f.alpha)[(py*f.art.width+px)*4+3]>100;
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
window.GANISASU_CHARACTER_POSES={prepare,draw,drawHead,dish,ready:name=>frames.has(name),createFrame,dishVisibility,directionReady:name=>directionFrames.has(name),mealReady:name=>mealFrames.has(name),playReady:name=>playFrames.has(name),mealPhase,motionPhase};
})();
