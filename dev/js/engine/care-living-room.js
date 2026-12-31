/* Ver.56: care as a small lived-in world.
 * Preview-only presentation. No timing, outcome, inventory or save writes.
 * 256px foreground layers align to actual character and room coordinates. */
(function(root){
'use strict';
const W=256,H=256,rooms=Object.freeze({food:'kitchen',bath:'bathroom',sleep:'bedroom',play:'playroom',chat:'playroom',study:'playroom',train:'playroom',warm:'nursery',voice:'nursery'});
const titles={nursery:'そだてる部屋',kitchen:'キッチン',bathroom:'おふろ',bedroom:'寝室',playroom:'あそびの部屋'};
const dur={food:1900,bath:2100,sleep:2600,play:1650,study:1500,train:1650,chat:1450,warm:1450,voice:1450};
const url=room=>'./js/assets/care-rooms-56/'+room+'.webp?v=living-room-56';
const c={ink:'#694735',deep:'#86583d',wood:'#c78548',gold:'#e9af63',light:'#ffdc94',cream:'#fff1cc',white:'#fff8df',tile:'#4c918c',water:'#8bcfc7',water2:'#bce9df',blue:'#4b9ca0',rose:'#ed9b8a',red:'#b55450',green:'#90b777',leaf:'#587f54',purple:'#9b83bd',muted:'#68777a'};
function paint(ctx,kind,t=0,layer='front',bed=null){
 ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false;
 const r=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const poly=(points,col)=>{ctx.fillStyle=col;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));ctx.closePath();ctx.fill();};
 // stepped solid contours, deliberately no smooth gradients.
 const box=(x,y,w,h,col,edge=c.ink,hi=null)=>{r(x+3,y,w-6,h,edge);r(x,y+3,w,h-6,edge);r(x+2,y+3,w-4,h-6,col);r(x+4,y+1,w-8,h-2,col);if(hi)r(x+5,y+3,w-10,2,hi);};
 const oval=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y),w/2,h/2,0,0,Math.PI*2);ctx.fill()};
 const star=(x,y,col)=>{r(x-1,y-4,3,9,col);r(x-4,y-1,9,3,col);};
 const food=(x,y)=>{poly([[x-7,y+5],[x-7,y+1],[x-3,y-5],[x+2,y-7],[x+7,y+1],[x+8,y+5]],c.ink);poly([[x-5,y+3],[x-3,y-3],[x+1,y-5],[x+5,y+1],[x+6,y+4]],c.white);r(x-2,y+1,5,4,c.leaf);r(x-1,y+1,2,2,'#b3d18b');};
 if(layer==='back'){
  if(kind==='bath'){
   oval(128,209,128,17,'#365d5b55');
   box(61,139,134,62,'#e7f4df',c.ink,c.white);
   box(66,144,124,47,c.blue,c.tile,c.water2);
   r(70,157,116,28,c.water);r(73,156,110,2,c.water2);
  }else if(kind==='food'||kind==='study'){
   oval(128,217,130,11,'#69473544');box(111,167,34,30,c.wood,c.ink,c.light);
  }else if(kind==='play'||kind==='train'||kind==='chat'){
   oval(128,210,132,42,kind==='train'?'#648b8655':'#e9c78688');
  }
  return;
 }
 if(kind==='food'||kind==='study'){
  // The table spans in front of the baby; its far rail is behind the body.
  r(72,198,7,22,c.ink);r(74,200,3,18,c.wood);r(177,198,7,22,c.ink);r(179,200,3,18,c.wood);
  poly([[66,172],[190,172],[200,191],[56,191]],c.ink);
  poly([[68,174],[188,174],[196,188],[60,188]],c.light);
  r(65,185,126,2,c.gold);for(let i=0;i<11;i++){const x=73+(i*23)%109,y=177+i%5*2;r(x,y,5+i%5,1,'#d99b5b');}r(56,190,144,7,c.ink);r(58,190,140,5,c.wood);r(61,191,134,2,c.gold);r(74,201,1,17,c.light);r(179,201,1,17,c.light);
  if(kind==='food'){
   oval(128,183,42,13,c.ink);oval(128,182,38,10,c.white);oval(128,182,32,7,'#d8e4cc');food(128,179);
   // Spoon lifts an individual bite toward the mouth, not behind the pet.
   const p=t>=0&&t<1?Math.sin(Math.PI*3*t)**2:0;
   const sx=151-23*p,sy=183-44*p;
   r(sx+3,sy-1,11,3,c.ink);r(sx+3,sy,10,1,'#b9c9bc');oval(sx,sy,9,6,c.ink);oval(sx,sy-1,7,4,c.white);
   if(p>.15&&p<.86)food(sx,sy-3);
  }else{
   poly([[102,176],[125,174],[128,177],[132,174],[155,176],[157,190],[131,188],[128,190],[125,188],[100,190]],c.ink);
   poly([[104,177],[125,176],[127,179],[126,187],[102,188]],c.white);poly([[131,179],[133,176],[153,177],[155,188],[131,187]],c.cream);
   for(let i=0;i<3;i++){r(107,180+i*2,14,1,c.deep);r(134,180+i*2,16,1,c.deep);}
   if(t<1&&t>.35&&t<.65)poly([[128,177],[134,165],[148,171],[132,187]],c.white);
  }
 }else if(kind==='bath'){
  // Water and rim in FRONT of lower torso, not a sticker behind the sprite.
  r(72,165,112,24,c.water);r(75,165,106,2,c.water2);
  box(56,173,144,34,'#f3e9ce',c.ink,c.white);
  r(59,178,138,7,c.white);r(62,185,132,17,'#dbe5cb');r(63,186,131,2,'#f6f2d5');r(70,199,116,3,'#9bbdb3');r(63,189,3,9,'#b1c9b8');r(190,189,3,9,'#b1c9b8');r(72,190,112,1,'#e6eed5');r(72,197,112,1,'#c2d5bf');
  r(67,205,9,10,c.ink);r(180,205,9,10,c.ink);r(69,205,5,7,c.deep);r(182,205,5,7,c.deep);
  for(let i=0;i<7;i++){
   const k=(t*1.2+i*.173)%1, x=82+(i*31)%91, y=169-45*k;
   if(t>=1)continue;
   const n=3+i%3;box(x-n,y-n,n*2,n*2,'#d8f9ed','#72b8ba','#ffffff');r(x-n+2,y-n+2,2,2,c.white);
  }
  // Rubber duck resting on the rim, with subtle bob.
  const dy=t<1?Math.round(Math.sin(t*18)):0;box(166,158+dy,15,10,'#f2c95d',c.deep,'#ffe49b');box(173,152+dy,9,10,'#f9d96c',c.deep,c.white);r(181,157+dy,5,3,'#da8453');r(178,155+dy,1,2,c.ink);
 }else if(kind==='sleep'){
  if(bed){ // extract only the actual pillow/blanket foreground from the bedroom asset.
   ctx.save();ctx.beginPath();[[161,153],[166,146],[176,143],[240,144],[251,147],[256,153],[256,221],[239,221],[239,224],[172,224],[165,219],[160,206]].forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();ctx.drawImage(bed,0,0,256,256);ctx.restore();
  }
  if(t<1){for(let i=0;i<3;i++){const k=(t+i*.29)%1,x=177-i*11,y=103-k*41;const z=Math.max(3,Math.floor(4+i));r(x,y,z+3,2,c.white);for(let j=0;j<z;j++)r(x+z-j,y+j+1,2,2,c.white);r(x,y+z+1,z+3,2,c.white);}}
 }else if(kind==='play'){
  const x=169+Math.round(Math.sin(Math.PI*2*t)*31),y=197-(t<1?Math.round(Math.abs(Math.sin(Math.PI*3*t))*28):0);
  oval(x,217,22,4,'#77513f55');box(x-11,y-11,23,23,c.red,c.ink,'#f5b878');r(x-8,y-7,6,4,'#ffedaf');r(x-3,y-3,13,4,c.gold);r(x+2,y+1,8,4,c.cream);r(x-8,y+5,10,4,c.red);
 }else if(kind==='train'){
  const rise=t<1?Math.round(Math.abs(Math.sin(t*Math.PI*3))*14):0;
  for(const x of [91,165]){const y=194-rise;r(x-13,y-2,26,5,c.ink);r(x-10,y-1,20,2,'#b9c8c5');box(x-15,y-8,7,16,c.muted,c.ink,'#b5bcb6');box(x+8,y-8,7,16,c.muted,c.ink,'#b5bcb6');}
 }else if(kind==='chat'||kind==='voice'||kind==='warm'){
  if(t<1){const y=96-Math.round(t*19),x=169;box(x,y,31,18,c.white,c.deep,c.cream);poly([[x+4,y+16],[x+3,y+24],[x+12,y+17]],c.deep);poly([[x+5,y+15],[x+5,y+20],[x+10,y+15]],c.white);
   if(kind==='voice'){r(x+16,y+4,2,8,c.purple);r(x+16,y+4,6,2,c.purple);box(x+11,y+10,7,5,c.purple,c.purple);}else{poly([[x+7,y+8],[x+10,y+5],[x+15,y+8],[x+20,y+5],[x+23,y+8],[x+15,y+15]],c.red);}
  }
 }
 if(t<.7&&['food','study','play','train'].includes(kind))star(181,129-Math.round(t*17),c.white);
}
/* Expressions are drawn on the native 64x56 sprite grid. Preserve the
 * child's rounded outline, cheeks, feet and warm palette on every action. */
const BABY_W=64,BABY_H=56;
function paintBabyFace(ctx,image,expression){
 ctx.clearRect(0,0,BABY_W,BABY_H);ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,BABY_W,BABY_H);
 if(expression==='neutral')return;
 const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
 const skin='#ffe7b5',dark='#76503b',shadow='#a77657';
 if(expression==='rest'||expression==='happy'){
  for(const x of [19,37]){
   // These eye patches are wholly inside the flat-lit face. Avoid covering
   // either cheek, and draw each arc with pixel-aligned clusters.
   rect(x,20,9,13,skin);
   if(expression==='rest'){
    rect(x+1,25,1,2,shadow);rect(x+2,27,2,1,dark);
    rect(x+4,28,3,1,dark);rect(x+7,27,1,1,dark);
   }else{
    rect(x+1,28,1,2,dark);rect(x+2,26,1,2,dark);
    rect(x+3,25,3,2,dark);rect(x+6,26,1,2,dark);rect(x+7,28,1,2,dark);
   }
  }
 }
 if(expression==='talk'||expression==='chew'||expression==='rest'){
  rect(27,31,10,6,skin);
  if(expression==='talk'){
   rect(29,31,6,1,shadow);rect(28,32,8,4,dark);rect(29,36,6,1,shadow);
   rect(30,34,4,2,'#d99a75');rect(31,33,2,1,'#efc0a0');
  }
  if(expression==='chew'){rect(30,32,4,1,shadow);rect(29,33,6,2,dark);rect(30,35,4,1,'#a16547');}
  if(expression==='rest'){rect(30,33,4,1,dark);rect(31,34,2,1,shadow);}
 }
}
function expressionFor(kind,t){
 if(kind==='sleep')return 'rest';
 if(t>=1)return 'neutral';
 if(kind==='food')return Math.floor(t*10)%3===0?'talk':Math.floor(t*10)%3===1?'chew':'neutral';
 if(kind==='chat')return Math.floor(t*7)%2?'talk':'neutral';
 if(kind==='bath'||kind==='play'||kind==='train')return Math.floor(t*6)%3===1?'happy':'neutral';
 if(kind==='study')return Math.floor(t*5)%2?'happy':'neutral';
 return 'neutral';
}
const api={rooms,titles,dur,paint,paintBabyFace,expressionFor,babySize:{width:BABY_W,height:BABY_H}};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
root.GANISASU_CARE_LIVING_ROOM=api;
if(new URLSearchParams(location.search).get('boxworld')!=='preview')return;
const care=document.getElementById('careView'),card=care?.querySelector(':scope > .card'),room=document.getElementById('petstage'),pet=document.getElementById('pet');
if(!card||!room||!pet||!card.classList.contains('care-console'))return;
const art=room.querySelector('.care-room-art'),badge=room.querySelector('.care-room-badge');
if(!art||!badge)return;
const nursery=art.style.backgroundImage,images={};
for(const name of Object.keys(titles).filter(x=>x!=='nursery')){const img=new Image();img.src=url(name);images[name]=img;}
const makeLayer=(name)=>{const el=document.createElement('canvas');el.width=W;el.height=H;el.className='care-living-layer '+name;el.setAttribute('aria-hidden','true');room.append(el);return el;};
const back=makeLayer('care-living-back'),front=makeLayer('care-living-front');
const bctx=back.getContext('2d'),fctx=front.getContext('2d');
const home=document.createElement('button');home.type='button';home.className='care-room-home';home.textContent='おへやに戻る';home.hidden=true;home.setAttribute('aria-label','育成ルームに戻る（お世話回数は変わりません）');room.append(home);
card.classList.add('care-living-console');room.classList.add('care-living-stage');
const actions=card.querySelector('.actions'),growth=card.querySelector('#growthProgress'),actionHeading=card.querySelector('.care-action-heading');
room.after(actions);actions.after(growth);if(actionHeading)actionHeading.hidden=true;
card.querySelector('#headline').classList.add('care-living-headline');card.querySelector('#subhead').classList.add('care-living-subhead');
let scene='nursery',kind='',phase=s.stage,start=0,stamp=0,raf=0;
const babySrc=root.GANISASU_CARE_STAGE_ART?.baby;
const babyImage=new Image(),faces={neutral:babySrc};
babyImage.addEventListener('load',()=>{
 const cv=document.createElement('canvas');cv.width=BABY_W;cv.height=BABY_H;
 for(const expr of ['rest','happy','talk','chew']){paintBabyFace(cv.getContext('2d'),babyImage,expr);faces[expr]=cv.toDataURL('image/png');}
 if(kind)draw(performance.now(),true);
});
if(babySrc)babyImage.src=babySrc;
function applyFace(t){
 const img=pet.querySelector('img');if(s.stage!==1||!img||!babySrc)return;
 const current=img.getAttribute('src');
 // Only touch the approved baby art, never a legacy or grown character.
 if(!Object.values(faces).includes(current))return;
 const next=faces[expressionFor(kind,t)]||babySrc;
 if(current!==next)img.src=next;
}
const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const visible=()=>care.classList.contains('active')&&!care.classList.contains('town-book-mode')&&!document.hidden;
const label=()=>{badge.textContent=s.stage===3?'成長完了':titles[scene];};
function draw(now,force=false){
 if(!force&&now-stamp<50)return;stamp=now;
 const t=reduced()?1:Math.max(0,Math.min(1,(now-start)/(dur[kind]||1450)));
 const bed=images.bedroom?.complete&&images.bedroom.naturalWidth?images.bedroom:null;
 paint(bctx,kind,t,'back',bed);paint(fctx,kind,t,'front',bed);applyFace(t);
}
function loop(now){
 raf=0;if(!visible()||!kind||room.classList.contains('celebrating'))return;
 const finished=now-start>=(dur[kind]||1450)+80;draw(now,finished);if(!finished)raf=requestAnimationFrame(loop);
}
function select(type,animate=true){
 kind=type||'';scene=rooms[type]||'nursery';room.dataset.livingScene=scene;room.dataset.livingAction=kind;
 art.style.backgroundImage=scene==='nursery'?nursery:'url("'+url(scene)+'")';
 home.hidden=scene==='nursery'||s.stage===3;
 if(raf)cancelAnimationFrame(raf);raf=0;
 start=performance.now()-(animate?0:10000);stamp=0;
 room.classList.remove('living-action-active');void room.offsetWidth;if(animate&&kind)room.classList.add('living-action-active');
 draw(performance.now(),true);label();if(kind&&visible())raf=requestAnimationFrame(loop);
}
home.addEventListener('click',()=>{room.classList.remove('care-reacting');root.animatePet('idle');select('',false);});
images.bedroom.addEventListener('load',()=>{if(kind==='sleep')draw(performance.now(),true);});
const oldAct=root.act;
root.act=function(type){
 const before=s.care,stage=s.stage;
 const result=oldAct.apply(this,arguments);
 if(s.care>before&&s.stage===stage&&s.stage!==3&&rooms[type])select(type);
 return result;
};
const oldRender=root.render;
root.render=function(...args){
 const result=oldRender.apply(this,args);
 if(s.stage!==phase){phase=s.stage;select('',false);}
 label();return result;
};
new MutationObserver(()=>{if(room.classList.contains('celebrating')&&kind)select('',false);}).observe(room,{attributes:true,attributeFilter:['class']});
const finishWhenVisible=()=>{if(visible()&&kind){draw(performance.now(),true);if(!raf&&performance.now()-start<(dur[kind]||1450)+80)raf=requestAnimationFrame(loop);}};
new MutationObserver(finishWhenVisible).observe(care,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',finishWhenVisible);
select('',false);
})(typeof window!=='undefined'?window:globalThis);
