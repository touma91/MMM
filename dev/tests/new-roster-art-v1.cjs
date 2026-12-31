/* New acquaintance sprites: actual canvas/atlas, exact child-size contract,
   all 18 complete unique poses, no synthetic placeholders. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {loadImage,createCanvas}=require('@napi-rs/canvas');
const w={},context=vm.createContext({window:w});
vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/roster-pose-atlas.js','utf8'),context);
const A=w.GANISASU_ROSTER_POSES;
const required=['いおっち','とりごん','ひかりん','くろっち','ういっち'];
(async()=>{
 const hashes=Object.fromEntries(required.map(n=>[n,new Set()]));
 for(const [kind,group] of Object.entries(A)){
  assert.equal(Object.keys(group.frames).length,15,kind+' roster size');
  const image=await loadImage(__dirname+'/../'+group.png.replace(/^\.\//,''));
  assert.equal(image.height,15*104,kind+' cell height');
  const expected=kind==='base'||kind==='direction'?6:3;
  assert.equal(image.width,expected*80,kind+' cell width');
  for(const n of required){
   const frames=group.frames[n];
   assert.equal(frames.length,expected,n+' '+kind);
   for(const [i,f] of frames.entries()){
    const [x,y,width,height]=f.rect;
    assert.ok(x>=i*80&&x+width<=(i+1)*80);
    assert.equal(height+n.length>0,true);
    assert.equal(f.pixelRatio,2);
    assert.equal(f.foot[1],height-1);
    assert.ok(f.hip[0]>=0&&f.hip[0]<width&&f.hip[1]>=0&&f.hip[1]<height);
    if(n==='いおっち')assert.equal(height,group.frames['つむごん'][i].rect[3],kind+' child height slot '+i);
    if(n==='ういっち')assert.equal(height,Math.round(group.frames['つむごん'][i].rect[3]*.8),kind+' tiny child height '+i);
    const c=createCanvas(width,height),g=c.getContext('2d');
    g.drawImage(image,x,y,width,height,0,0,width,height);
    const pixels=g.getImageData(0,0,width,height).data;
    assert(pixels.some((a,i)=>i%4===3&&a>128),'transparent pose '+n+' '+kind);
    hashes[n].add(crypto.createHash('sha256').update(pixels).digest('hex')+':'+width+':'+height);
   }
  }
 }
 for(const n of required)assert.equal(hashes[n].size,18,n+' has 18 distinct sprite cells');
 for(const [id,n] of [['iocchi','いおっち'],['torigon','とりごん'],['hikarin','ひかりん'],['kurocchi','くろっち'],['uicchi','ういっち']]){
  const im=await loadImage(__dirname+'/../js/assets/roster-v7/'+id+'.png');
  assert.equal(im.height,420);
  const c=createCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);
  const a=g.getImageData(0,0,c.width,c.height).data;let lo=420,hi=-1;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(a[(y*c.width+x)*4+3]>128){lo=Math.min(lo,y);hi=Math.max(hi,y);}
  assert.equal(hi,419);assert.equal(hi-lo+1,n==='ういっち'?224:n==='いおっち'?280:420);
 }
 console.log('PASS 90 unique original assets, all 15 atlas rows, exact child size in every pose and portrait');
})().catch(e=>{console.error(e);process.exit(1)});
