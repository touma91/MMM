/* Approved roster and care-action combinations. The nine original routes
 * retain their ranking; two new strong pair routes are added for fresh eggs. */
(()=>{
'use strict';
const portrait=id=>'./js/assets/roster-v7/'+id+'.png';
const entries=Object.freeze([
 ['butchi','ぶっち','😁',['sleep','bath']],
 ['takecchi','たけっち','😏',['play','study'],'train'],
 ['totocchi','ととっち','😊',['sleep','food']],
 ['kazukicchi','かずきっち','😊',['play']],
 ['asakacchi','あさかっち','😊',['play','food']],
 ['ofucchi','おふうっち','😊',['food','chat']],
 ['daicchi','だいっち','😊',['food']],
 ['mayucchi','まゆっち','😊',['play','chat']],
 ['ketsucchi','けつっち','😊',['bath','play'],'train'],
 ['torigon','とりごん','😊',['study','train'],null,true],
 ['hikarin','ひかりん','😊',['study','bath'],null,true],
 ['kurocchi','くろっち','😁',['food','train'],null,3]
].map(([id,name,face,actions,bonus,newRoute])=>Object.freeze({id,name,face,
 condition:Object.freeze({actions:Object.freeze(actions),bonus:bonus||null,...(newRoute?{newRoute:true,routeVersion:newRoute===3?3:2}: {})}),
 portrait:portrait(id)})));
const names=Object.freeze(entries.map(e=>e.name));
// Unlock names are deliberately stored as Japanese identities, preserving
// the original save schema. Egg choice is stored as the stable character ID.
const hiddenEggs=Object.freeze([
 ['tsumugon','つむごん','🌟',['だいっち','まゆっち'],'だいっちとまゆっちの絆から生まれた、ひみつの仲間。','✨ だいっちとまゆっちの絆で「つむごんの卵」が解放された！'],
 ['iocchi','いおっち','🌟',['ととっち'],'ととっちが広場に来ると出会える、ひみつの仲間。','✨ ととっちが広場に来たので「いおっちの卵」が解放された！'],
 ['uicchi','ういっち','🌟',['いおっち','つむごん'],'小さなひみつの仲間。まゆっちと一緒に過ごすのが大好き。','✨ いおっちとつむごんが揃ったので「ういっちの卵」が解放された！']
].map(([id,name,face,requires,desc,unlockMessage])=>Object.freeze({id,name,face,condition:null,hidden:true,
 requires:Object.freeze(requires),desc,unlockMessage,portrait:portrait(id)})));
const allEntries=Object.freeze([...entries,...hiddenEggs]);
const allNames=Object.freeze(allEntries.map(e=>e.name));
const get=name=>allEntries.find(e=>e.name===name);
const unlockedEggs=unlocked=>hiddenEggs.filter(e=>Array.isArray(unlocked)&&unlocked.includes(e.name));
const validEgg=(id,unlocked)=>id==='normal'||unlockedEggs(unlocked).some(e=>e.id===id);
const normalizeEgg=(id,unlocked)=>validEgg(id,unlocked)?id:'normal';
function unlockHidden(residents,unlocked){
 if(!Array.isArray(unlocked))return [];
 const present=new Set((residents||[]).map(r=>typeof r==='string'?r:r?.name));
 const added=[];
 for(const e of hiddenEggs)if(!unlocked.includes(e.name)&&e.requires.every(n=>present.has(n))){unlocked.push(e.name);added.push(e);}
 return added;
}
const isPreview=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('boxworld')==='preview';
window.GANISASU_ROSTER=Object.freeze({entries,names,hiddenEggs,allEntries,allNames,get,unlockedEggs,validEgg,normalizeEgg,unlockHidden,isPreview});
})();
