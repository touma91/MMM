/* The approved front-design roster. Permanent evolution rules for seven
 * new people are intentionally unset; this file is the one place to add
 * their owner-approved conditions later. No fictional personalities are inferred. */
(()=>{
'use strict';
const entries=Object.freeze([
 ['butchi','ぶっち','😁',{weights:{social:3,food:1,active:1},bonusEvent:'friend'}],
 ['takecchi','たけっち','😏',{weights:{active:3,social:1,smart:1},bonusEvent:'passion'}],
 ['totocchi','ととっち','😊',null],
 ['kazukicchi','かずきっち','😊',null],
 ['asakacchi','あさかっち','😊',null],
 ['ofucchi','おふうっち','😊',null],
 ['daicchi','だいっち','😊',null],
 ['mayucchi','まゆっち','😊',null],
 ['ketsucchi','けつっち','😊',null]
].map(([id,name,face,condition])=>Object.freeze({id,name,face,
 condition:condition?Object.freeze({...condition,weights:Object.freeze(condition.weights)}):null,
 portrait:'./js/assets/roster-v7/'+id+'.png'})));
const names=Object.freeze(entries.map(e=>e.name));
const get=name=>entries.find(e=>e.name===name);
const isPreview=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('boxworld')==='preview';
window.GANISASU_ROSTER=Object.freeze({entries,names,get,isPreview});
})();
