/* Loading regression: test the actual early head script and renderer entry
 * points, with manually delayed initialization and a simulated failing frame.
 * No browser or external assets needed. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const html=read('index.html'),v10=read('js/world-v10.js');
const head=html.match(/<script>\s*(if\(new URLSearchParams\(location\.search\).*?dataset\.plazaStartup='loading';)\s*<\/script>/s)[1];
const beforeAssets=html.indexOf("dataset.plazaStartup='loading'")<html.indexOf('<script src=');
assert(beforeAssets,'loading must be selected before a legacy script can paint');
for(const state of ['loading','error']){
 assert(html.includes('html[data-plaza-startup="'+state+'"] #plazaZoomStage'));
 assert(html.includes('html[data-plaza-startup="'+state+'"] #plazaStartupStatus'));
}
assert(html.includes('id="plazaStartupStatus" role="status"'));
const excerpt=v10.slice(v10.indexOf('let previewInitialized=false;'),v10.indexOf(' drawGround(ctx);',v10.indexOf('function drawPlaza(){')))+' drawGround(ctx);\n}';
for(const preview of [true,false]){
 const status={textContent:'loading'},dataset={},V10={boxWorldPreview:preview,boxWorldEngine:null};let active=true,legacy=0,modern=0,canvasRequests=0;
 const canvas={getContext(){canvasRequests++;return {setTransform(){},clearRect(){}}}};
 const document={documentElement:{dataset},getElementById(id){return ({plazaCanvas:canvas,plazaStartupStatus:{querySelector:()=>status},plazaView:{classList:{contains:()=>active}}})[id]}};
 const ctx=vm.createContext({location:{search:preview?'?boxworld=preview':'?v=regular'},URLSearchParams,V10,document,window:{},WORLD_W:800,WORLD_H:1400,drawGround(){legacy++}});
 vm.runInContext(head,ctx);
 assert.equal(dataset.plazaStartup,preview?'loading':undefined);
 // Exercise exact legacy entry guard. Any attempted paint reaches the mock
 // getElementById or increments canvasRequests; this deliberately excludes the
 // huge legacy drawing implementation after the actual guard.
 for(const [file,fn] of [['js/legacy/core.js','drawPlazaWorld'],['js/legacy/world-v9.js','drawPlazaV9']]){
  const src=read(file),start=src.indexOf('function '+fn+'(){'),end=src.indexOf(' const c',start);
  const snippet=src.slice(start,end)+' document.getElementById("plazaCanvas").getContext();\n}';
  vm.runInContext(snippet+'\n'+fn+'();',ctx);
 }
 assert.equal(canvasRequests,preview?0:2);
 vm.runInContext(excerpt,ctx);
 vm.runInContext('drawPlaza()',ctx);
 if(!preview){assert.equal(legacy,1);assert.equal(dataset.plazaStartup,undefined);continue}
 assert.equal(legacy,0);assert.equal(canvasRequests,0);
 // Delayed atlas / district: engine object exists but initialization is not yet committed.
 V10.boxWorldEngine={camera:{snapshot:()=>({})},renderToCanvas(){assert.equal(dataset.plazaStartup,'loading');modern++}};
 vm.runInContext('drawPlaza()',ctx);
 assert.equal(modern,0);assert.equal(dataset.plazaStartup,'loading');
 // User can open care/book before assets finish without exposing a stale map.
 active=false;vm.runInContext('previewInitialized=true;drawPlaza()',ctx);assert.equal(modern,0);assert.equal(dataset.plazaStartup,'loading');
 active=true;vm.runInContext('drawPlaza()',ctx);assert.equal(modern,1);assert.equal(dataset.plazaStartup,'ready');assert.equal(legacy,0);
 vm.runInContext('setPlazaStartupState("error")',ctx);assert.equal(dataset.plazaStartup,'error');assert.match(status.textContent,/再読み込み/);
 // A render exception must never release the cover.
 dataset.plazaStartup='loading';V10.boxWorldEngine.renderToCanvas=()=>{throw Error('incomplete frame')};
 assert.throws(()=>vm.runInContext('drawPlaza()',ctx),/incomplete frame/);
 assert.equal(dataset.plazaStartup,'loading');assert.equal(legacy,0);
}
console.log('PASS: early preview cover, both legacy paint guards, delayed initialization, inactive view, first modern frame, failed frame and regular route');
