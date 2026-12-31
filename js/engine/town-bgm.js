/* ひだまりの広場 — an original score for Ganisasu Town.
   Music is rendered locally once, not fetched or streamed. No sampled music. */
(()=>{
'use strict';
const TITLE='ひだまりの広場',TEMPO=104,BEAT=60/TEMPO,SAMPLE_RATE=22050;
const KEY='ganisasu_town_bgm_v1';
// 24 bars, gently syncopated melody. Notes are MIDI pitch, onset in beats,
// and sounding length. Original melody and accompaniment authored together.
const bars=[
 [43,[55,59,62,66],[[0,71,.65],[.75,74,.35],[1.5,76,.8],[2.5,74,.42],[3.25,69,.5]]],
 [42,[54,57,62,66],[[0,72,.72],[1,69,.45],[1.75,66,.45],[2.5,69,.6],[3.5,67,.28]]],
 [40,[55,59,62,64],[[0,67,.45],[.75,71,.55],[1.5,74,.55],[2.25,71,.35],[3,76,.72]]],
 [47,[54,57,59,62],[[0,74,.78],[1.25,71,.5],[2,69,.75],[3.25,66,.45]]],
 [48,[55,59,60,64],[[0,67,.7],[1,72,.47],[1.75,76,.5],[2.5,79,.62],[3.4,76,.3]]],
 [47,[55,59,62,67],[[0,74,.55],[.75,71,.55],[1.5,67,.65],[2.5,71,.45],[3.25,74,.47]]],
 [45,[55,57,60,64],[[0,76,.55],[.75,72,.63],[1.75,69,.45],[2.5,72,.5],[3.25,71,.52]]],
 [50,[54,57,60,62],[[0,69,.7],[1,66,.5],[1.75,67,.45],[2.5,69,.6],[3.5,74,.26]]],
 [40,[55,59,62,64],[[0,76,.52],[.75,79,.7],[1.75,78,.45],[2.5,76,.55],[3.25,71,.5]]],
 [48,[55,59,60,64],[[.25,72,.55],[1,76,.55],[1.75,79,.7],[2.75,76,.5],[3.5,72,.3]]],
 [45,[55,60,64,71],[[0,69,.7],[1,72,.45],[1.75,71,.55],[2.5,76,.8],[3.5,74,.28]]],
 [50,[55,57,60,62],[[0,72,.55],[.75,74,.55],[1.5,69,.62],[2.5,66,.56],[3.25,69,.45]]],
 [47,[54,57,59,62],[[0,71,.68],[1,74,.48],[1.75,78,.55],[2.5,74,.53],[3.25,71,.53]]],
 [40,[56,59,62,64],[[.25,68,.55],[1,71,.48],[1.75,76,.63],[2.75,74,.44],[3.5,71,.27]]],
 [45,[55,57,60,64],[[0,72,.62],[1,76,.7],[2,72,.48],[2.75,69,.38],[3.5,67,.28]]],
 [50,[54,57,60,62],[[0,66,.65],[1,69,.52],[1.75,74,.63],[2.75,72,.4],[3.5,69,.28]]],
 [43,[55,59,62,66],[[0,71,.62],[.75,74,.35],[1.5,76,.63],[2.25,79,.43],[3,74,.75]]],
 [42,[54,57,62,66],[[0,72,.68],[1,69,.42],[1.75,66,.48],[2.5,69,.58],[3.3,74,.45]]],
 [40,[55,59,62,64],[[0,76,.66],[1,74,.45],[1.75,71,.55],[2.5,67,.58],[3.25,71,.47]]],
 [47,[54,57,59,62],[[0,74,.78],[1,71,.5],[1.75,69,.48],[2.5,66,.65],[3.5,67,.27]]],
 [48,[55,59,60,64],[[0,72,.6],[.75,76,.5],[1.5,79,.63],[2.35,76,.45],[3.25,72,.47]]],
 [47,[55,59,62,67],[[0,71,.67],[1,74,.52],[1.75,77,.36],[2.5,76,.46],[3.25,74,.5]]],
 [45,[55,57,60,64],[[0,72,.6],[.75,69,.5],[1.5,71,.45],[2.5,72,.52],[3.25,76,.5]]],
 [50,[54,57,60,62],[[0,74,.64],[1,69,.55],[1.75,66,.5],[2.5,67,.62],[3.25,69,.48]]]
];
const DURATION=bars.length*4*BEAT;
function score(){
 const notes=[];const emit=(voice,start,pitch,duration,amp,pan)=>notes.push({voice,start:start*BEAT,pitch,duration:duration*BEAT,amp,pan});
 bars.forEach(([bass,chord,melody],i)=>{
  const b=i*4;
  for(const [s,p,d] of melody)emit('lead',b+s,p,d,.14,.10);
  // Alternating broken-chord shapes give the little town a lilting pulse.
  const offsets=[0,.75,1.5,2,2.75,3.5],order=i%4===2?[0,2,1,3,2,1]:[0,1,3,2,1,2];
  offsets.forEach((s,j)=>emit('pluck',b+s,chord[order[j]]+12,j===0?.48:.31,j===0?.055:.047,-.37));
  emit('pad',b,chord[1],3.92,.018,-.23);emit('pad',b,chord[2],3.92,.016,.21);
  for(const [s,j] of [[.25,1],[1.75,2],[2.5,3]])emit('chord',b+s,chord[j],.56,.036,.40);
  emit('bass',b,bass,.76,.13,-.04);
  emit('bass',b+1.45,bass+12,.42,.076,-.04);
  emit('bass',b+2,bass+7,.7,.105,-.04);
  emit('bass',b+3.25,bass,.47,.10,-.04);
  if(i!==0){emit('kick',b,38,.17,.075,0);emit('kick',b+2.5,38,.13,.047,0);}
  for(let j=0;j<4;j++)emit('hat',b+j+.49,0,.10,j%2?.023:.015,.30);
  if(i%2===1)emit('rim',b+3,0,.14,.032,-.25);
 });
 return notes;
}
const TAU=2*Math.PI,TABLE_SIZE=2048,MASK=TABLE_SIZE-1;
function wavetable(harmonics){
 const t=new Float32Array(TABLE_SIZE);let peak=0;
 for(let i=0;i<t.length;i++){let x=0;for(const [h,amp] of harmonics)x+=Math.sin(TAU*h*i/t.length)*amp;t[i]=x;peak=Math.max(peak,Math.abs(x));}
 for(let i=0;i<t.length;i++)t[i]/=peak||1;return t;
}
// A rounded pulse with little high-frequency edge; a woody bell and warm
// bass are intentionally quieter than the lead. No harsh raw square wave.
const tables={
 lead:wavetable([[1,1],[2,.16],[3,.19],[4,.035],[5,.075]]),
 pluck:wavetable([[1,1],[2,.38],[3,.12],[5,.04]]),
 chord:wavetable([[1,1],[2,.12],[3,.12]]),
 pad:wavetable([[1,1],[2,.04],[3,.06]]),
 bass:wavetable([[1,1],[3,-.11],[5,.035]])
};
function render(sampleRate=SAMPLE_RATE){
 const length=Math.round(DURATION*sampleRate),left=new Float32Array(length),right=new Float32Array(length);
 let seed=184773;const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 for(const n of score()){
  const start=Math.round(n.start*sampleRate),duration=Math.min(length-start,Math.round(n.duration*sampleRate));
  const freq=440*2**((n.pitch-69)/12),step=freq*TABLE_SIZE/sampleRate,tbl=tables[n.voice];
  const attack=Math.max(2,Math.round((n.voice==='pad'?.08:n.voice==='chord'?.023:n.voice==='bass'?.012:.007)*sampleRate));
  const release=Math.max(2,Math.min(Math.round((n.voice==='pad'?.15:.055)*sampleRate),Math.round(duration*.28)));
  const gl=Math.sqrt((1-n.pan)*.5)*n.amp,gr=Math.sqrt((1+n.pan)*.5)*n.amp;
  let phase=0,last=0;
  for(let j=0;j<duration;j++){
   const seconds=j/sampleRate;
   const env=Math.min(1,j/attack,(duration-j-1)/release);
   let x;
   if(tbl){
    const pos=phase|0,frac=phase-pos;
    x=tbl[pos&MASK]*(1-frac)+tbl[(pos+1)&MASK]*frac;phase+=step;
    if(phase>=TABLE_SIZE)phase-=TABLE_SIZE;
    // Plucks ring down like short keyboard and marimba tones.
    if(n.voice==='pluck')x*=Math.exp(-seconds*5.2);
    if(n.voice==='lead')x*=.82+.18*Math.exp(-seconds*4);
    if(n.voice==='bass')x*=.73+.27*Math.exp(-seconds*4.5);
   }else if(n.voice==='kick'){
    const f=45+54*Math.exp(-seconds*32);phase+=TAU*f/sampleRate;x=Math.sin(phase)*Math.exp(-seconds*13);
   }else{
    const white=noise(),hp=white-last;last=white;
    x=(n.voice==='hat'?hp*.45:white*.36+Math.sin(TAU*940*seconds)*.32)*Math.exp(-seconds*(n.voice==='hat'?38:25));
   }
   left[start+j]+=x*env*gl;right[start+j]+=x*env*gr;
  }
 }
 // Smooth the two endpoints: looped BufferSource shares the exact phase
 // boundary without an MP3 decoder gap. The score resolves into bar one.
 const edge=Math.max(2,Math.round(.009*sampleRate));let peak=0,sum=0;
 for(let i=0;i<length;i++){
  const k=Math.min(1,i/edge,(length-i-1)/edge);
  left[i]*=k;right[i]*=k;peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 }
 const level=peak>0?.66/peak:1;let rms=0;
 for(let i=0;i<length;i++){left[i]*=level;right[i]*=level;rms+=(left[i]*left[i]+right[i]*right[i])/2;}
 return {sampleRate,length,duration:length/sampleRate,channels:[left,right],peak:peak*level,rms:Math.sqrt(rms/length)};
}
function create({window:w=window,document:doc=w.document,button,AudioContext:wAudio=w.AudioContext||w.webkitAudioContext,storage=null,timers=w}={}){
 const prefs=storage??(()=>{try{return w.localStorage}catch{return null}})();
 const load=()=>{try{return prefs?.getItem(KEY)==='on'}catch{return false}};
 const save=value=>{try{prefs?.setItem(KEY,value?'on':'off')}catch{}};
 let wanted=load(),ctx=null,gain=null,source=null,gesture=false,version=0,fadeTimer=null,failed=false,loading=false;
 const clear=()=>{if(fadeTimer!=null){timers.clearTimeout(fadeTimer);fadeTimer=null;}};
 const hidden=()=>!!doc.hidden;
 const ui=()=>{
  if(!button)return;
  const playing=!!(wanted&&ctx?.state==='running'&&source&&!hidden());
  button.textContent=failed?'♪ BGM OFF':playing?'♪ BGM ON':wanted?'♪ BGM ▶':'♪ BGM OFF';
  button.setAttribute('aria-pressed',String(playing));button.setAttribute('aria-label',playing?'BGMをオフにする':'BGMを再生する');
  button.title=failed?'この端末で再生できません':TITLE+' • '+(playing?'タップで停止':'タップで再生');
  button.dataset.playing=String(playing);button.dataset.wanted=String(wanted);
  if(!wAudio)button.disabled=true;
 };
 const fade=(to)=>{if(!gain||!ctx)return;const p=gain.gain,t=ctx.currentTime;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(to,t+.085);};
 function prepare(){
  if(ctx)return;
  if(!wAudio)throw new Error('Audio unavailable');
  ctx=new wAudio();gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
  if(ctx.addEventListener)ctx.addEventListener('statechange',ui);
 }
 function sourceOnce(){
  if(source)return;
  const music=render(),buf=ctx.createBuffer(2,music.length,music.sampleRate);
  for(let i=0;i<2;i++){if(buf.copyToChannel)buf.copyToChannel(music.channels[i],i);else buf.getChannelData(i).set(music.channels[i]);}
  source=ctx.createBufferSource();source.buffer=buf;source.loop=true;source.loopStart=0;source.loopEnd=music.duration;source.connect(gain);source.start(0);
 }
 function pause(immediate=false){
  version++;loading=false;clear();fade(0);
  if(ctx?.state==='running'){
   const own=version,stop=()=>{if(version===own)Promise.resolve(ctx.suspend()).catch(()=>{}).finally(ui);};
   if(immediate)stop();else fadeTimer=timers.setTimeout(stop,100);
  }
  ui();
 }
 async function play(fromGesture=false){
  if(fromGesture)gesture=true;
  if(!wanted||hidden()||!gesture)return ui();
  const own=++version;loading=true;clear();
  try{
   prepare();
   // Called synchronously from the trusted click, before any await. This
   // is required by mobile Safari's audio policy.
   const resumed=ctx.resume();
   await resumed;
   if(own!==version||!wanted||hidden()){if(!wanted||hidden())pause(true);return;}
   if(ctx.state!=='running'){ui();return;}
   sourceOnce();fade(.42);failed=false;
  }catch(error){if(own===version){failed=true;wanted=false;save(false);pause(true);}}
  finally{if(own===version)loading=false;ui();}
 }
 function toggle(){
  if(failed)failed=false;
  const playing=wanted&&ctx?.state==='running'&&source&&!hidden();
  // After reload or an OS audio interruption, the next press resumes
  // rather than toggling an enabled-but-silent preference off.
  if(playing||loading){wanted=false;save(false);pause();return;}
  wanted=true;save(true);play(true);ui();
 }
 function visibility(){if(hidden())pause(true);else if(wanted&&gesture)play();else ui();}
 const firstTap=e=>{if(wanted&&!gesture&&e?.isTrusted!==false&&e?.target!==button){gesture=true;play(true);}};
 button?.addEventListener('click',toggle);
 doc.addEventListener('visibilitychange',visibility);
 w.addEventListener('pagehide',()=>pause(true));
 w.addEventListener('pageshow',visibility);
 // When BGM was enabled by this player previously, the next ordinary
 // trusted interaction can resume playback after a reload.
 doc.addEventListener('click',firstTap,{capture:true});
 ui();
 return {toggle,visibility,play,pause,getState:()=>({wanted,playing:!!(source&&wanted&&ctx?.state==='running'&&!hidden()),contextState:ctx?.state||'none',sourceCount:source?1:0,failed})};
}
const api={TITLE,TEMPO,DURATION,SAMPLE_RATE,KEY,score,render,create};
if(typeof window!=='undefined'){
 window.GANISASU_TOWN_BGM=api;
 const button=window.document?.getElementById('townBgmToggle');
 if(button)api.instance=create({window,button});
}
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
