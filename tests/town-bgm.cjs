/* Audio is original and local. Verify exact loop endpoints, reasonable mix,
 * no autoplay before gesture, singleton source, pause/resume and prefs. */
const assert=require('node:assert/strict'),fs=require('fs'),B=require('../js/engine/town-bgm');
const score=B.score(),m=B.render(),[l,r]=m.channels;
assert.equal(Math.round(m.duration*100)/100,55.38);
assert(score.length>250&&score.every(n=>n.start>=0&&n.start+n.duration<=B.DURATION+.00001));
assert(l.every(Number.isFinite)&&r.every(Number.isFinite));
assert.equal(l[0],0);assert.equal(r[0],0);assert.equal(l.at(-1),0);assert.equal(r.at(-1),0);
assert(m.peak>.45&&m.peak<=.67);assert(m.rms>.05&&m.rms<.35);
let maxJump=0,silent=0,maxSilent=0;
for(let i=1;i<l.length;i++){maxJump=Math.max(maxJump,Math.abs(l[i]-l[i-1]),Math.abs(r[i]-r[i-1]));silent=(Math.abs(l[i])+Math.abs(r[i])<.00005)?silent+1:0;maxSilent=Math.max(maxSilent,silent);}
assert(maxJump<.35);assert(maxSilent/m.sampleRate<.20,'unexpected silent gap');
console.log('PASS original score mix and seamless endpoint', {duration:m.duration,notes:score.length,peak:m.peak,rms:m.rms,maxJump,maxSilentSeconds:maxSilent/m.sampleRate});
// Optional WAV is a QA render; repository carries the small JS score.
if(process.env.QA_WAV){const data=Buffer.alloc(44+m.length*4);data.write('RIFF',0);data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(2,22);data.writeUInt32LE(m.sampleRate,24);data.writeUInt32LE(m.sampleRate*4,28);data.writeUInt16LE(4,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(m.length*4,40);for(let i=0;i<m.length;i++){data.writeInt16LE(Math.round(l[i]*32767),44+i*4);data.writeInt16LE(Math.round(r[i]*32767),46+i*4);}fs.writeFileSync(process.env.QA_WAV,data);}
function target(){return {events:{},dataset:{},attrs:{},addEventListener(n,f){(this.events[n]??=[]).push(f)},setAttribute(k,v){this.attrs[k]=v},emit(n,e={}){for(const fn of this.events[n]||[])fn(e)}}}
let made=0,started=0,suspended=0,resumed=0;
class Context {
 constructor(){made++;this.state='suspended';this.currentTime=1;this.destination={};this.events={}}
 addEventListener(n,f){this.events[n]=f}
 createGain(){let value=0;return {connect(){},gain:{get value(){return value},set value(v){value=v},cancelScheduledValues(){},setValueAtTime(v){value=v},linearRampToValueAtTime(v){value=v}}}}
 createBuffer(ch,len,rate){assert.equal(ch,2);assert.equal(rate,B.SAMPLE_RATE);assert.equal(len,m.length);return {copyToChannel(a,i){assert.equal(a.length,len);assert(i<2)}}}
 createBufferSource(){return {connect(){},start(){started++;assert.equal(this.loop,true);assert.equal(this.loopEnd,m.duration)}}}
 async resume(){resumed++;this.state='running';this.events.statechange?.()}
 async suspend(){suspended++;this.state='suspended';this.events.statechange?.()}
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function main(){
 const w=target(),doc=target(),btn=target();doc.hidden=false;w.document=doc;w.setTimeout=setTimeout;w.clearTimeout=clearTimeout;const writes=[],data={};const storage={getItem:k=>data[k],setItem(k,v){writes.push(k);data[k]=v}};
 const player=B.create({window:w,document:doc,button:btn,AudioContext:Context,storage});
 assert.equal(made,0);assert.equal(btn.textContent,'♪ BGM OFF');
 doc.emit('click',{isTrusted:true,target:{}});await tick();assert.equal(made,0,'fresh device remains silent');
 btn.emit('click');await tick();assert.equal(btn.textContent,'♪ BGM ON');assert(player.getState().playing);assert.equal(started,1);
 doc.hidden=true;doc.emit('visibilitychange');await tick();assert.equal(player.getState().contextState,'suspended');assert(!player.getState().playing);
 doc.hidden=false;doc.emit('visibilitychange');await tick();assert(player.getState().playing);assert.equal(started,1);
 btn.emit('click');await new Promise(resolve=>setTimeout(resolve,130));assert(!player.getState().wanted);assert.equal(btn.textContent,'♪ BGM OFF');assert.equal(player.getState().contextState,'suspended');
 btn.emit('click');await tick();assert(player.getState().playing);assert.equal(started,1);
 assert(writes.every(x=>x===B.KEY),'must never touch gameplay save');
 const reloaded=B.create({window:w,document:doc,button:target(),AudioContext:Context,storage});assert.equal(reloaded.getState().contextState,'none');assert.equal(reloaded.getState().wanted,true);assert.equal(made,1);
 await reloaded.play();assert.equal(made,1,'reload still needs a gesture');
 doc.emit('click',{isTrusted:true,target:{}});await tick();assert(reloaded.getState().playing);assert.equal(started,2);
 console.log('PASS BGM on/off, hidden-tab silence, preference, trusted gesture, single source per tab', {started,resumed,suspended});
}
main().catch(e=>{console.error(e);process.exitCode=1});
