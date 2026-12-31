/* New-roster wardrobe regression: decoded atlas pixels, masks and renderer.
 * Ensures existing 162 unmodified textile masks retain byte-identical values. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createCanvas,Image,loadImage}=require('@napi-rs/canvas');
const w={}, document={createElement:()=>createCanvas(1,1)};
const c=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const f of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','wardrobe-masks-59','wardrobe','character-poses'])vm.runInContext(fs.readFileSync('js/engine/'+f+'.js','utf8'),c);
const atlas=w.GANISASU_ROSTER_POSES,M=w.GANISASU_WARDROBE_MASKS,W=w.GANISASU_WARDROBE,P=w.GANISASU_CHARACTER_POSES;
const names=['おふうっち','いおっち','とりごん','ひかりん','くろっち','ういっち'],oldNames=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','だいっち','まゆっち','けつっち','つむごん'];
const pixels=art=>art.getContext('2d').getImageData(0,0,art.width,art.height).data;
(async()=>{
 await P.prepare();
 const old=Object.fromEntries(Object.keys(M).map(k=>[k,Object.fromEntries(oldNames.map(n=>[n,M[k][n]]))]));
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(old)).digest('hex'),'e16065124f2471f83f6bb6c299636c0fe822094b30dc411ee4c0f9c445809234','existing mask entries must remain exact');
 const summary={frames:0,variants:0,changed:0,alphaChanges:0,unmaskedChanges:0,protectedFaceChanges:0,protectedSkinChanges:0};
 const sheet=createCanvas(18*95,6*4*130),g=sheet.getContext('2d');g.fillStyle='#ece1c9';g.fillRect(0,0,sheet.width,sheet.height);g.imageSmoothingEnabled=false;
 let col=0;
 for(const [key,a] of Object.entries(atlas)){
  const im=await loadImage(a.png);const count=a.frames[names[0]]?.length;assert.ok(count,key);
  for(const [row,name] of names.entries()){
   assert.ok(P.ready(name),name);assert.equal(a.frames[name].length,count);
   for(const [idx,f] of a.frames[name].entries()){
    const [x,y,width,height]=f.rect,src=createCanvas(width,height),sg=src.getContext('2d');sg.drawImage(im,x,y,width,height,0,0,width,height);
    const frame={...f,art:src,wardrobeIndex:idx,wardrobeGroup:key},base=pixels(src),mask=new Set(),runs=M[key][name][idx];summary.frames++;
    for(let i=0;i<runs.length;i+=2)for(let n=runs[i];n<runs[i]+runs[i+1];n++)mask.add(n);
    assert.ok(mask.size>5,name+' '+key+' '+idx);assert.equal(W.art(name,frame,'original'),src);
    for(const [styleIndex,style] of W.styles.filter(s=>!s.reward).entries()){
     const dressed=W.art(name,frame,style.id),d=pixels(dressed);
     g.drawImage(dressed,(col+idx)*95+(95-width*1.4)/2,(row*4+styleIndex)*130+120-height*1.4,width*1.4,height*1.4);
     if(!styleIndex)continue;
     summary.variants++;let changes=0;
     for(let i=0;i<base.length;i+=4){
      if(base[i+3]!==d[i+3])summary.alphaChanges++;
      if(base[i]===d[i]&&base[i+1]===d[i+1]&&base[i+2]===d[i+2])continue;
      const px=(i/4)%width,py=Math.floor(i/4/width),r=base[i],gg=base[i+1],b=base[i+2];
      changes++;
      if(!mask.has(i/4))summary.unmaskedChanges++;
      // Central head/face is never garment, even for raised-arm poses.
      if(py<f.head[3]&&(key!=='play'||idx>=2||px/width>.25&&px/width<.75))summary.protectedFaceChanges++;
      // Saturated warm skin pixels are deliberately ineligible.
      if(r>107&&r-gg>32&&r-b>47&&!(name==='ういっち'&&gg-b>=42))summary.protectedSkinChanges++;
     }
     assert.ok(changes>5,'visible outfit '+name+' '+key+' '+idx);summary.changed+=changes;
    }
   }
  }
  col+=count;
 }
 assert.equal(summary.frames,108);assert.equal(summary.variants,324);
 assert.equal(summary.alphaChanges,0);assert.equal(summary.unmaskedChanges,0);assert.equal(summary.protectedFaceChanges,0);assert.equal(summary.protectedSkinChanges,0);
 fs.writeFileSync('/tmp/wardrobe-new-roster-review.png',sheet.toBuffer('image/png'));
 console.log('PASS',JSON.stringify(summary));
})().catch(e=>{console.error(e);process.exit(1)});
