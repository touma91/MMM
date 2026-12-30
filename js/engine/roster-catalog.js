/* Approved roster and care-action combinations (Ver.45).
 * Primary actions determine the character; training is a bonus only. */
(()=>{
'use strict';
const entries=Object.freeze([
 ['butchi','ぶっち','😁',['sleep','bath']],
 ['takecchi','たけっち','😏',['play','study'],'train'],
 ['totocchi','ととっち','😊',['sleep','food']],
 ['kazukicchi','かずきっち','😊',['play']],
 ['asakacchi','あさかっち','😊',['play','food']],
 ['ofucchi','おふうっち','😊',['food','chat']],
 ['daicchi','だいっち','😊',['food']],
 ['mayucchi','まゆっち','😊',['play','chat']],
 ['ketsucchi','けつっち','😊',['bath','play'],'train']
].map(([id,name,face,actions,bonus])=>Object.freeze({id,name,face,
 condition:Object.freeze({actions:Object.freeze(actions),bonus:bonus||null}),
 portrait:'./js/assets/roster-v7/'+id+'.png'})));
const names=Object.freeze(entries.map(e=>e.name));
const get=name=>entries.find(e=>e.name===name);
const isPreview=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('boxworld')==='preview';
window.GANISASU_ROSTER=Object.freeze({entries,names,get,isPreview});
})();
