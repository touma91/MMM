/* The normal production bookmark now boots the same exact engine as V60,
 * without touching the save. Preserve explicit legacy and isolated showcase. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(0,2).map(m=>m[1]).join('\n');
function boot(search,fail=false){
 let href='https://touma91.github.io/MMM/'+search,writes=0,redirects=0;
 const document={documentElement:{dataset:{}}},location={get href(){return href;},get search(){return new URL(href).search;},replace(u){href=u;redirects++;}},history={state:{keep:1},replaceState(state,_,u){assert.equal(state.keep,1);if(fail)throw Error('history unavailable');href=u;writes++;}};
 vm.runInNewContext(script,{URL,URLSearchParams,location,history,document,get localStorage(){throw Error('must not touch user save');}});
 return {url:new URL(href),writes,redirects,gate:document.documentElement.dataset.plazaStartup};
}
for(const query of ['', '?v=old', '?roster=showcase', '?v=other&roster=showcase']){
 const r=boot(query);assert.equal(r.url.searchParams.get('boxworld'),'preview');assert.equal(r.writes,1);assert.equal(r.redirects,0);assert.equal(r.gate,'loading');if(query.includes('showcase'))assert.equal(r.url.searchParams.get('roster'),'showcase');
}
const old=boot('?boxworld=preview&v=wardrobe-hd-59b');assert.equal(old.writes,0);assert.equal(old.gate,'loading');assert.equal(old.url.searchParams.get('v'),'wardrobe-hd-59b');
const staging=boot('dev/?boxworld=legacy');assert.equal(staging.url.searchParams.get('boxworld'),'preview');assert.equal(staging.url.searchParams.get('roster'),'showcase');assert.equal(staging.gate,'loading');
const legacy=boot('?boxworld=legacy');assert.equal(legacy.writes,0);assert.equal(legacy.gate,undefined);
const fallback=boot('',true);assert.equal(fallback.redirects,1);assert.equal(fallback.url.searchParams.get('boxworld'),'preview');
assert.match(html,/<title>がにさすタウン Ver\.1\.1<\/title>/);
console.log('PASS production default, existing preview links, demo isolation query, no storage writes, explicit legacy and fallback');
