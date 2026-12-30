/* Pixel artwork proof uses actual canvas and actual character atlas. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}
const cwd=process.cwd(),w={},document={createElement(name){assert.equal(name,'canvas');return createCanvas(1,1);}};
const ctx=vm.createContext({window:w,document,Image,Math,Date,URLSearchParams,console});
for(const f of ['character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','interior-art','workplace-art']){
 vm.runInContext(fs.readFileSync(path.join(cwd,'js/engine',f+'.js'),'utf8'),ctx,{filename:f+'.js'});
}
const P=w.GANISASU_CHARACTER_POSES,A=w.GANISASU_WORKPLACE_ART;
const rooms=[['office','ぶっち'],['sports','けつっち'],['library','おふうっち'],['shop','つむごん'],['game','だいっち']];
const output=process.env.QA_DIR||'.';
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','つむごん'];
function actor(name,i,phase,progress){const ai={workplaceRole:i===0?'owner':'guest',slotIndex:i,roomPhase:phase,workplaceProgress:progress,roomProgress:progress};return{r:{id:'test-'+i,name,ai}};}
(async()=>{await Promise.all([P.prepare(),A.prepareHD()]);assert.ok(names.every(n=>P.ready(n)),'actual roster art not loaded');
 const sheet=createCanvas(960*2,640*3),g=sheet.getContext('2d');g.imageSmoothingEnabled=false;
 let frames=0;
 for(const [type,owner] of rooms){
  assert.ok(A.has(type));assert.ok(A.room(type));assert.ok(A.hdReady(type),type+' high density room asset');
  const canvas=createCanvas(A.WIDTH,A.HEIGHT),c=canvas.getContext('2d');
  const others=['たけっち','まゆっち','かずきっち'].filter(n=>n!==owner);
  while(others.length<3)others.push('ととっち');
  const actors=[actor(owner,0,'work',.5),...others.map((n,j)=>actor(n,j+1,'request',.5))];
  // 8 owner animation states, actual names, capacity snapshots.
  for(let i=0;i<8;i++){const drawn=A.draw(c,type,actors,{poses:P,roomId:type,stamp:20000+i*650});assert.equal(drawn.length,4);frames++;}
  fs.writeFileSync(path.join(output,'workplace-'+type+'.png'),canvas.toBuffer('image/png'));
  const i=rooms.findIndex(r=>r[0]===type);g.drawImage(canvas,(i%2)*960,Math.floor(i/2)*640);
  for(let slot=0;slot<4;slot++)for(const phase of ['enter','leave']){
   let previous=null;
   for(let j=0;j<=100;j++){const a=actor(owner,slot,phase,j/100),p=A.position(type,a.r.ai);
    assert.ok(p.x>=250&&p.x<=792&&p.y>=285&&p.y<=612&&p.alpha>=0&&p.alpha<=1,type+' invalid path');
    if(previous)assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y)<=12,'teleport');
    // Specifically guard the foreground sports bench and classroom seats.
    if(slot===0&&type==='sports')assert.ok(!(p.x>=648&&p.x<=760&&p.y>=498&&p.y<=543),'owner walked through gym bench');
    if(slot===0&&type==='library')assert.ok(!(p.x>=661&&p.x<=760&&p.y>=468&&p.y<=537),'owner walked through student desks');
    // Actual foreground-counter footprint. In motion no foot enters its solid span.
    assert.ok(!(p.x>=212&&p.x<=748&&p.y>=338&&p.y<=378),type+' walked into counter');
    previous=p;
   }
  }
  for(let j=0;j<8;j++){const move=[actor(owner,0,'enter',j/7),...others.map((n,k)=>actor(n,k+1,'request',.5))];A.draw(c,type,move,{poses:P,roomId:type+'-walk',stamp:30000+j*400});frames++;}
 }
 fs.writeFileSync(path.join(output,'workplace-sheet.png'),sheet.toBuffer('image/png'));
 assert.equal(A.key('school'),'school');assert.equal(A.key('pizza'),'pizza');assert.equal(A.key('architectOffice'),'office');assert.equal(A.key('flowerShop'),'shop');assert.equal(A.has('onsen'),false);
 console.log('PASS '+frames+' actual Canvas frames, five workplace scenes, ten character atlases, 4040 route positions and depth/foot bounds');
})().catch(e=>{console.error(e);process.exit(1)});
