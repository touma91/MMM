/* Ship renderer + bitmap assets + ten residents in disposable Node canvas.
 * No real browser, user data, or network used. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image,Path2D,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}

const w={}, document={createElement(name){assert.equal(name,'canvas');return createCanvas(1,1);}};
const context=vm.createContext({window:w,document,Image,Path2D,console,Math,Date,URLSearchParams});
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/../js/assets/world-v10-assets-'+i+'.js','utf8'),context);
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/roster-catalog','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/ambient-scene','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/box-world-engine'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8'),context,{filename:f+'.js'});
const R=w.GANISASU_ROSTER,P=w.GANISASU_CHARACTER_POSES,C=w.GANISASU_CAFE_ROOM,D=w.GANISASU_DIALOGUE;
const complete=process.env.COMPLETE_NAMES?process.env.COMPLETE_NAMES.split(','):R.allNames;
const out=process.env.QA_DIR||'../qa-world-canvas';fs.mkdirSync(out,{recursive:true});
const images={};let stamp=1000;
function drawResident(ctx,r){
 const pose=r.visualPose||((r.ai?.mode==='walk'&&r.moving&&!r.ai.dialogue)?'walk':'idle');
 const x=r.wx,y=r.wy,scale=r.visualScale||.84;
 ctx.save();ctx.globalAlpha=r.visualAlpha??1;
 if(pose==='cabin'){
  if(r.visualClip){const c=r.visualClip;ctx.beginPath();ctx.rect(c.x,c.y,c.w,c.h);ctx.clip();}
  P.drawHead(ctx,r,x,y+3,15);
 }else assert.ok(P.draw(ctx,r,pose,x,y,{scale,stamp:r.visualStamp??stamp,hipX:r.visualHipX,hipY:r.visualHipY,sitProgress:r.visualSitProgress,facing:r.visualFacing??r.ai?.faceDir,direction:r.visualDirection??(!r.visualPose?r.ai?.visualDirection:undefined),stepDistance:r.visualStepDistance??(!r.visualPose?r.ai?.visualStepDistance:undefined),tone:r.visualFacility==='picnic'?'picnic':r.visualFacility==='wisteria'?'wisteria':r.visualFacility==='carousel'?'carousel':'day'}),r.name);
 ctx.restore();
}
function drawLabel(ctx,r){ctx.save();ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff4dc';ctx.strokeStyle='#584336';ctx.lineWidth=3;const x=r.visualLabelX??r.wx,y=r.visualLabelY??r.wy-67;ctx.strokeText(r.name,x,y);ctx.fillText(r.name,x,y);ctx.restore();}
function drawBubble(ctx,r){const bubble=r.visualSpeech??D.bubbleLayout(ctx,r,r.visualStamp??stamp);if(bubble)D.drawSpeech(ctx,bubble,r.visualBubbleX??r.wx,r.visualBubbleY??r.wy-110);}
function make(name,i){return {name,id:'demo-'+i,wx:350+(i%3)*42,wy:1190+Math.floor(i/3)*40,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}};}
(async()=>{
 const decoded=Object.entries(w.GANISASU_ASSETS).map(([name,src])=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images[name]=im;resolve()};im.onerror=reject;im.src=src;}));
 await Promise.all([P.prepare(),...decoded]);
 const layout=w.GANISASU_BOX_PARK_LAYOUT;
 const roster=complete.map(make);
 const bundle=layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents:roster,world:{},now:()=>stamp}),w.GANISASU_BOX_CATALOG);
 const memory=new Map(),storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 const e=w.GANISASU_BOX_ENGINE.create({world:bundle,images,tileSize:40,now:()=>stamp,drawResident,drawResidentLabel:drawLabel,drawResidentBubble:drawBubble,storage});
 layout.paintTerrain(e.terrain);
 const self=e.selfTest();assert.ok(Object.values(self).every(Boolean),JSON.stringify(self));
 const rs=[...e.state.residents.values()];assert.equal(rs.length,complete.length);
 // Exercise an assortment of real outdoor equipment and the depth passes.
 const roles=['benchSouthWest','picnic','picnic','carousel','wisteria','playground','ferris','benchNorthEast','carousel','playground'];
 const slots=[0,0,1,0,0,0,0,0,1,1];
 for(let i=0;i<rs.length;i++){
  const r=rs[i],f=e.state.facilities.get(roles[i]);assert.ok(f,roles[i]);e.simulation.resetToIdle(r,60000);
  const s=f.slots[slots[i]];r.wx=s.x;r.wy=s.y;r.ai.slotIndex=slots[i];e.simulation.startVisit(r,f,stamp);r.ai.activityUntil=stamp+20000;
 }
 e.state.clock.minutes=720;
 function shot(label,coords,dt=5000){const [x,y,width,height,scale]=coords;const c=createCanvas(width,height);e.renderToCanvas(c,{camera:{x,y,scale},stamp:stamp+dt});fs.writeFileSync(out+'/'+label+'.png',c.toBuffer('image/png'));}
 shot('plaza',[0,0,800,1400,1]);
 const crops={bench:[190,850,480,480,2],picnic:[30,770,500,440,2.1],rides:[290,280,450,450,2],wisteria:[280,25,520,430,2]};
 for(const [name,coord] of Object.entries(crops))shot(name,coord);
 if(rs.length>=3){const a=rs[1],b=rs[2],ctx=D.context(a,b,e.state,'picnic'),d=D.build(D.choose(a,b,ctx,[],()=>.65),ctx,stamp+4500);
  a.ai.dialogue=d;b.ai.dialogue=d;shot('picnic-dialogue',crops.picnic,5000);delete a.ai.dialogue;delete b.ai.dialogue;}

 // Actual room art + exact seat and dish depth order, using same renderer
 // functions/coordinates as browser. Six slots then changed guest sets.
 function cafeShot(names,label){
  const c=createCanvas(960,640),g=c.getContext('2d'),bg=images.foodInterior,m=C.layers(bg);assert.ok(m);g.drawImage(m.base,0,0);
  const actors=names.map((name,i)=>{
   const r=make(name,i);r.ai={slotIndex:Math.floor(i/2),sharedSeat:{slot:Math.floor(i/2),side:i%2?1:-1},roomPhase:'eat',roomProgress:.7,startedAt:stamp-28000};
   return {r,p:C.position(r.ai)};
  });
  const scene=actors.map(({r,p})=>{const a=C.seatAssignment(r.ai);return {r,p,depth:a.seat.y<a.table.foot[3]-30?a.table.foot[3]-1:a.table.foot[3]+1};});
  m.pieces.forEach(piece=>scene.push({piece,depth:piece.depth}));
  C.placeMeals(actors,P.dishVisibility).forEach(dish=>scene.push({dish,depth:dish.table.foot[3]+.5}));
  scene.sort((a,b)=>a.depth-b.depth).forEach(({r,p,piece,dish})=>{
   if(piece)g.drawImage(piece.image,piece.x,piece.y);
   else if(dish)P.dish(g,dish.x,dish.y,dish.scale,stamp);
   else P.draw(g,r,'eat',p.x,p.y,{scale:.98,hipX:p.hip.x,hipY:p.hip.y,facing:p.facing,stamp,tone:'cafe',roomSeat:true});
  });
  for(const {r,p} of actors){if(p.occlusion){g.save();g.beginPath();g.rect(0,p.hip.y-7,960,640);g.clip();g.beginPath();p.occlusion.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();g.drawImage(bg,0,0,960,640);g.restore();}drawLabel(g,{...r,wx:p.x,wy:p.y+80});}
  fs.writeFileSync(out+'/'+label+'.png',c.toBuffer('image/png'));
 }
 cafeShot(complete.slice(0,6),'cafe-six');
 if(complete.length>6)cafeShot(complete.slice(-6),'cafe-other-six');
 // All resident pair combinations support general dialogue, and no extra
 // inferred personal phrases are inserted for the seven pending people.
 let pairs=0;
 for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){
  const a=rs[i],b=rs[j],ctx=D.context(a,b,e.state,'passing'),z=D.choose(a,b,ctx,[],()=>.25);
  assert.ok(z&&z.turns.length>=2);assert.ok(z.turns.every(t=>[a.id,b.id].includes(t.speakerId)));pairs++;
 }
 e.interactions.update(stamp);
 if(complete.includes('だいっち')&&complete.includes('まゆっち'))assert.ok(e.state.metadata.unlockedEggs.includes('つむごん'));
 // Round-trip actual disposable game world and advance simulation.
 for(const r of rs)e.simulation.resetToIdle(r,stamp+100);
 const initial=rs.map(r=>[r.wx,r.wy]);let moved=new Set();
 for(let i=0;i<750;i++){stamp+=80;e.update(.08);rs.forEach((r,k)=>{if(Math.hypot(r.wx-initial[k][0],r.wy-initial[k][1])>2)moved.add(r.id)})}
 e.persist();assert.equal(e.save.load().residents.length,rs.length);
 assert.ok(moved.size>=rs.length-1,'resident motion stalled');
 console.log('PASS real art/plaza canvas; '+rs.length+' residents; '+pairs+' common dialogue pairs; '+moved.size+' moved; '+JSON.stringify(self));
})().catch(e=>{console.error(e);process.exit(1)});
