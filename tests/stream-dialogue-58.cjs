// Real event scene and caption share exactly the user-authored phrase sequence.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={},cx=vm.createContext({window});
vm.runInContext(fs.readFileSync('js/engine/group-events.js','utf8'),cx);
const G=window.GANISASU_GROUP_EVENTS;
const event={ruleId:'stream',duration:24000,names:['たけっち','おふうっち']};
const expected=[['たけっち','ブンブンハローYouTube'],['おふうっち','今日はおふうの不思議なダンジョン！'],['おふうっち','キタコイル強い！']];
for(let t=0;t<24000;t+=20){
 const line=G.streamLine(event,t),want=expected[Math.floor(t/4000)%3];
 assert.equal(line.speaker,want[0]);assert.equal(line.text,want[1]);assert.equal(event.names[line.index],line.speaker);
}
for(const bad of [-1,24000,Infinity,NaN])assert.equal(G.streamLine(event,bad),null);
assert.equal(G.streamLine({...event,empty:true},0),null);
assert.equal(G.streamLine({...event,ruleId:'golf'},0),null);
console.log('PASS exact three stream-only lines, speaker/gesture association, 1200 timeline samples and no historical display');
