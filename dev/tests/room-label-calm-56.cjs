/* Room labels need the same visual calm as plaza names. This exercises the
 * shipped display-only helper, actual room positions and actual sprite draws. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}
const w={},document={createElement:()=>createCanvas(1,1)},context=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/../js/assets/world-v10-assets-'+i+'.js','utf8'),context);
for(const f of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','interior-art','cafe-room','onsen-room','room-traffic'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),context,{filename:f});
const {createNameplates}=w.GANISASU_INTERIOR_ART,labels=createNameplates();
const a={id:'a',name:'あさかっち',x:160,y:300,w:95},b={id:'b',name:'かずきっち',x:300,y:300,w:95};
let time=1000;const offset=p=>Math.hypot(p.offset.x,p.offset.y);
const render=()=>labels.layout([b,a],{room:'cafe',width:960,height:640,stamp:time+=16}).find(x=>x.id==='b');
assert.equal(offset(render()),0);
b.x=188;for(let i=0;i<20;i++)assert.equal(offset(render()),0,'brief overlap must not move name');
b.x=300;for(let i=0;i<30;i++)assert.equal(offset(render()),0);
b.x=188;for(let i=0;i<32;i++)assert.equal(offset(render()),0,'persistent overlap requires delay');
let previous=render(),speed=0;
for(let i=0;i<80;i++){const p=render();const d=Math.hypot(p.offset.x-previous.offset.x,p.offset.y-previous.offset.y);speed=Math.max(speed,d);assert(d<=1.601,'name motion must be gradual');previous=p;}
assert(offset(previous)>18&&previous.leader);
for(let i=0;i<80;i++){a.x=188+(i%2?.3:-.3);b.x=188-(i%2?.3:-.3);assert(offset(render())>18,'stable across alternating relative positions');}
b.x=300;for(let i=0;i<80;i++)assert(offset(render())>18,'minimum clear hold');
previous=render();for(let i=0;i<140;i++){const p=render();assert(Math.hypot(p.offset.x-previous.offset.x,p.offset.y-previous.offset.y)<=1.601);previous=p;}
assert(offset(previous)<.5&&!previous.leader,'calm return when clear');
const edge={id:'edge',name:'つむごん',x:15,y:638,w:76};const [edgeLabel]=labels.layout([edge],{room:'onsen',width:900,height:642,stamp:time});
assert(edgeLabel.box.l>=0&&edgeLabel.box.b<=642);
const [other]=labels.layout([b],{room:'onsen',width:900,height:642,stamp:time});assert.equal(offset(other),0,'different room state isolated');
console.log('PASS brief overlap unchanged, delayed relocation, stable crossing, delayed return, room separation and bounded label; maximum offset change per frame =',speed.toFixed(2));
const R=w.GANISASU_ROSTER,P=w.GANISASU_CHARACTER_POSES,C=w.GANISASU_CAFE_ROOM,O=w.GANISASU_ONSEN_ROOM,T=w.GANISASU_ROOM_TRAFFIC;
const path=process.env.QA_DIR; 
function load(key){return new Promise((res,rej)=>{const image=new Image();image.onload=()=>res(image);image.onerror=rej;image.src=w.GANISASU_ASSETS[key];});}
(async()=>{
 const [cafe,bath]=await Promise.all([load('foodInterior'),load('onsenInterior'),P.prepare()]);
 const cafeLabels=createNameplates(),onsenLabels=createNameplates();
 const names=R.allNames;
 const actors=names.slice(0,6).map((name,i)=>{const r={id:String(i),name,ai:{slotIndex:Math.floor(i/2),sharedSeat:{slot:Math.floor(i/2),side:i%2?1:-1},roomPhase:'eat',roomProgress:.7,startedAt:0,cafeOrder:'meal'}};return {r,p:C.position(r.ai)};});
 const cc=createCanvas(960,640),g=cc.getContext('2d'),m=C.layers(cafe);g.drawImage(m.base,0,0);g.imageSmoothingEnabled=false;
 const scene=actors.map(({r,p})=>({r,p,depth:C.seatedDepth(C.seatAssignment(r.ai))}));m.pieces.forEach(piece=>scene.push({piece,depth:piece.depth}));
 C.placeMeals(actors,P.dishVisibility).forEach(dish=>scene.push({dish,depth:dish.table.foot[3]+.5}));
 scene.sort((a,b)=>a.depth-b.depth).forEach(({r,p,piece,dish})=>{if(piece)g.drawImage(piece.image,piece.x,piece.y);else if(dish)P.dish(g,dish.x,dish.y,dish.scale,1000);else {assert(P.draw(g,r,'eat',p.x,p.y,{scale:.98,hipX:p.hip.x,hipY:p.hip.y,facing:p.facing,stamp:1000,tone:'cafe',roomSeat:true}));C.drawSeatForeground(g,p,cafe);}});
 const proof=cafeLabels.draw(g,actors,{room:'cafe',type:'cafe',width:960,height:640,stamp:1000});
 assert.equal(proof.length,6);
 const collides=(a,b)=>Math.min(a.r,b.r)>Math.max(a.l,b.l)&&Math.min(a.b,b.b)>Math.max(a.t,b.t);
 assert(proof.every((p,i)=>proof.slice(i+1).every(q=>!collides(p.box,q.box))));
 if(path){fs.mkdirSync(path,{recursive:true});fs.writeFileSync(path+'/cafe-stable-names.png',cc.toBuffer('image/png'));}
 const os=createCanvas(900,642),og=os.getContext('2d'),om=O.layers(bath);
 const visitors=names.slice(0,4).map((name,i)=>({id:'v'+i,name,ai:{slotIndex:i}}));
 for(let i=0;i<visitors.length;i++)visitors[i].ai.roomPlan=T.plan('onsen',visitors[i].ai,visitors.slice(0,i).map(r=>r.ai),1000,30000);
 let count=0,shot=false,hidden=0;const end=Math.max(...visitors.map(r=>T.endAt(r.ai.roomPlan)));
 for(let t=1000;t<=end;t+=16){
  const ps=visitors.map(r=>({r,p:T.actualAt('onsen',r.ai,t)})).filter(a=>a.p);
  const visible=ps.filter(({p})=>(p.alpha??1)>.15&&!p.hideLabel);
  hidden+=ps.length-visible.length;
  // Draw on real room at representative maximum occupancy; layout called for
  // every frame so entry/exit, hideLabel and phase transitions are exercised.
  if(!shot&&visible.length===4){
   og.drawImage(om.base,0,0);const scene=ps.map(({r,p})=>({r,p,depth:p.depth??p.y}));om.pieces.forEach(piece=>scene.push({piece,depth:piece.depth}));scene.sort((a,b)=>a.depth-b.depth).forEach(({piece,r,p})=>{if(piece)og.drawImage(piece.image,piece.x,piece.y);else if(p.alpha!==0){og.save();og.globalAlpha=p.alpha??1;assert(O.drawActor(og,r,p,{poses:P,stamp:t}));og.restore();}});shot=true;
  }else og.clearRect(0,0,900,642);
  const ls=onsenLabels.draw(og,ps,{room:'onsen',type:'onsen',width:900,height:642,stamp:t});
  assert.equal(ls.length,visible.length);assert(ls.every(l=>l.box.l>=0&&l.box.r<=900&&l.box.t>=0&&l.box.b<=642));count++;
  if(shot&&path&&!fs.existsSync(path+'/onsen-stable-names.png'))fs.writeFileSync(path+'/onsen-stable-names.png',os.toBuffer('image/png'));
 }
 assert(hidden>0&&shot);console.log('PASS actual café six nameplates, '+count+' onsen label frames, hidden doorway respected; '+hidden+' invisible actor samples omitted');
})().catch(e=>{console.error(e);process.exitCode=1});
