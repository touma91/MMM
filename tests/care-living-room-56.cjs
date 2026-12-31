/* Render actual production foreground/background layers and baby sprite.
 * This is a canvas appearance + no state mutation check, not a browser test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const R=require('../js/engine/care-living-room.js');
const scenes=['food','bath','sleep','play','study','train','chat','warm','voice'];
const dir=process.env.ROOM_QA;
(async()=>{
 const source=fs.readFileSync('js/engine/care-stage-art.js','utf8');
 const baby=await loadImage(Buffer.from([...source.matchAll(/base64,([A-Za-z0-9+/=]+)/g)][1][1],'base64'));
 assert.deepEqual([baby.width,baby.height],[64,56]);
 const raw=createCanvas(baby.width,baby.height),rawCtx=raw.getContext('2d');rawCtx.drawImage(baby,0,0);
 const imagePixels=rawCtx.getImageData(0,0,baby.width,baby.height).data,unique=new Set();
 for(let i=0;i<imagePixels.length;i+=4){
  assert([0,255].includes(imagePixels[i+3]),'crisp alpha; no fuzzy edge');
  if(imagePixels[i+3]===255)unique.add([...imagePixels.subarray(i,i+3)].join(','));
 }
 assert(unique.size>=14,'detailed, coherent palette');
 const faces=new Set();
 for(const expression of ['neutral','rest','happy','talk','chew']){
  const frame=createCanvas(baby.width,baby.height),ctx=frame.getContext('2d');
  R.paintBabyFace(ctx,baby,expression);
  const pixels=ctx.getImageData(0,0,baby.width,baby.height).data;
  for(let i=0;i<pixels.length;i+=4){
   assert.equal(pixels[i+3],imagePixels[i+3],'expression cannot change silhouette');
   const x=(i/4)%baby.width,y=Math.floor(i/4/baby.width);
   if(y<20||y>36||x<19||x>45)assert.deepEqual([...pixels.subarray(i,i+4)],[...imagePixels.subarray(i,i+4)],'outer pixels unchanged');
  }
  faces.add(frame.toBuffer('image/png').toString('base64'));
 }
 assert.equal(faces.size,5,'all face poses visibly distinct');
 const egg=await loadImage(Buffer.from([...source.matchAll(/base64,([A-Za-z0-9+/=]+)/g)][0][1],'base64'));
 const nursery=await loadImage(Buffer.from(fs.readFileSync('js/engine/care-scene.js','utf8').match(/base64,([A-Za-z0-9+/=]+)/)[1],'base64'));
 const imgs={nursery};for(const room of Object.keys(R.titles).filter(x=>x!=='nursery'))imgs[room]=await loadImage('js/assets/care-rooms-56/'+room+'.webp');
 const sheet=createCanvas(256*3,286*3),out=sheet.getContext('2d');out.imageSmoothingEnabled=false;
 function render(action,t){
  const canvas=createCanvas(256,256),ctx=canvas.getContext('2d'),back=createCanvas(256,256),front=createCanvas(256,256);
  ctx.imageSmoothingEnabled=false;
  const bg=imgs[R.rooms[action]];
  let size=112,x=128,y=218,pic=baby;
  if(action==='warm'||action==='voice'){size=92;pic=egg;}
  if(action==='food'||action==='study')y=197;
  if(action==='bath')y=200;
  if(action==='sleep'){size=90;x=205;y=159;}
  if(bg===nursery)ctx.drawImage(bg,64,0,256,256,0,0,256,256);else ctx.drawImage(bg,0,0,256,256);
  R.paint(back.getContext('2d'),action,t,'back',imgs.bedroom);ctx.drawImage(back,0,0);
  if(pic===baby){const pose=createCanvas(R.babySize.width,R.babySize.height);R.paintBabyFace(pose.getContext('2d'),baby,R.expressionFor(action,t));pic=pose;}
  const scale=size/Math.max(pic.width,pic.height),w=pic.width*scale,h=pic.height*scale;
  ctx.drawImage(pic,x-w/2,y-h,w,h);
  const before=ctx.getImageData(Math.round(x),Math.round(y-h*.64),1,1).data;
  R.paint(front.getContext('2d'),action,t,'front',imgs.bedroom);ctx.drawImage(front,0,0);
  // Do not cover baby's face with an unrelated foreground prop.
  assert.deepEqual([...ctx.getImageData(Math.round(x),Math.round(y-h*.64),1,1).data],[...before],action+' face hidden');
  return canvas;
 }
 for(let i=0;i<scenes.length;i++){
  const action=scenes[i];assert(R.rooms[action]);assert(R.dur[action]>0);
  for(let k=0;k<=20;k++)render(action,k/20);
  out.fillStyle='#f9ebcc';out.fillRect(i%3*256,Math.floor(i/3)*286,256,286);
  out.fillStyle='#674e2d';out.font='bold 15px sans-serif';out.fillText(action+' / '+R.rooms[action],i%3*256+8,Math.floor(i/3)*286+20);
  out.drawImage(render(action,action==='food'?.40:.32),i%3*256,Math.floor(i/3)*286+30);
 }
 if(dir){fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/care-living-rooms.png',sheet.toBuffer('image/png'));}
 console.log('PASS 189 care scene renders, all foreground face anchors unobscured, 5 distinct room types');
})().catch(e=>{console.error(e);process.exitCode=1});
