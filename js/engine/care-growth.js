/* Hybrid growth: elapsed time decides when; care style decides who.
 * Pure model with injected timestamps. No storage, DOM or real clock access. */
(()=>{
'use strict';
const RULES=Object.freeze([
 Object.freeze({duration:30_000,care:2,actions:['warm','voice']}),
 Object.freeze({duration:5*60_000,care:5,actions:['food','play','bath','sleep','chat','study']})
]);
const ROSTER=window.GANISASU_ROSTER;
const OFFICIAL=ROSTER?.names||Object.freeze(['ぶっち','たけっち']);
const ELIGIBLE=Object.freeze(ROSTER?ROSTER.entries.filter(e=>e.condition!==null).map(e=>e.name):['ぶっち','たけっち']);
const RATES={hunger:.12,happy:.04,energy:.05,clean:.025};
const clamp=(v)=>Math.min(100,Math.max(0,Number(v)||0));
const valid=(s)=>s.growth?.version===1&&s.growth.phase===s.stage&&s.growth.total===s.care&&Number.isFinite(s.growth.stageAt)&&Number.isFinite(s.growth.lastAt)&&s.growth.values&&s.growth.lastCare;
function create(s,stamp){
 if(s.stage!==0||s.care!==0)return null;
 s.growth={version:1,phase:0,total:0,stageCare:0,startedAt:stamp,stageAt:stamp,lastAt:stamp,decayAt:stamp,lastAction:null,lastCare:{},values:{...s.stats},egg:null,identity:null,result:null};
 return s.growth;
}
function adopt(s,stamp){if(valid(s))return s.growth;return s.stage===0&&s.care===0?create(s,stamp):null;}
function view(s,stamp){
 if(!valid(s))return null;
 const g=s.growth,rule=RULES[g.phase];if(!rule)return {finished:true,elapsed:Math.max(0,g.stageAt-g.startedAt),phase:g.phase};
 const now=stamp<g.lastAt?g.lastAt:stamp;
 const remaining=Math.max(0,rule.duration-(now-g.stageAt));
 return {phase:g.phase,elapsed:Math.max(0,now-g.startedAt),remaining,stageCare:g.stageCare,required:rule.care,timeProgress:1-remaining/rule.duration,careProgress:Math.min(1,g.stageCare/rule.care),actions:rule.actions,ready:remaining===0&&g.stageCare>=rule.care};
}
function clock(g,stamp){
 // A backwards wall-clock correction preserves already earned progress and
 // action history instead of freezing the egg until the old date returns.
 if(stamp<g.lastAt){
  const delta=stamp-g.lastAt;
  for(const key of ['startedAt','stageAt','decayAt'])g[key]+=delta;
  if(Number.isFinite(g.lastAction))g.lastAction+=delta;
  for(const k of Object.keys(g.lastCare))g.lastCare[k]+=delta;
 }
 g.lastAt=stamp;
}
function sync(s){
 const g=s.growth;
 for(const [k,v] of Object.entries(g.values))s.stats[k]=Math.round(clamp(v));
 s.last=g.lastAt;
 s.age=Math.floor(Math.max(0,(g.phase===3?g.stageAt:g.lastAt)-g.startedAt)/86_400_000);
}
function choose(s,catalog){
 const g=s.growth;
 if(g.egg==='tsumugon'&&s.world?.unlockedEggs?.includes('つむごん')){const special=catalog.find(e=>e.name==='つむごん');if(special)return special;}
 const list=ELIGIBLE.map(name=>catalog.find(e=>e.name===name)).filter(Boolean);
 const score=e=>{
  const condition=ROSTER?.get(e.name)?.condition;
  const weights=condition?.weights||e.w||{};
  const bonus=condition?.bonusEvent||(e.name==='たけっち'?'passion':e.name==='ぶっち'?'friend':null);
  return Object.entries(weights).reduce((sum,[key,w])=>sum+(Number(s.traits[key])||0)*w,0)+(bonus&&s.events.includes(bonus)?8:0);
 };
 return list.sort((a,b)=>score(b)-score(a))[0]||null;
}
// Reveal only at final evolution. A v1 adolescence save keeps its already
// revealed identity, even if its later care would otherwise select another.
function reveal(s,catalog){
 const g=s.growth;
 const existing=catalog.find(e=>e.name===g.identity);
 const winner=existing||choose(s,catalog);
 if(!winner)return null;
 g.identity=winner.name;s.name=winner.name;return winner;
}
function finish(s,g,readyAt,catalog){
 const winner=reveal(s,catalog);if(!winner)return null;
 s.discovered=[...new Set([...s.discovered,winner.name])];g.result=winner.name;
 s.stage=g.phase=3;g.stageAt=readyAt;g.stageCare=0;
 return {phase:3,name:winner.name};
}
function tick(s,stamp,catalog){
 if(!valid(s))return {changed:false,transition:null};
 const g=s.growth,before=JSON.stringify(s.stats),beforeName=s.name,beforeIdentity=g.identity;
 if(g.phase===3){sync(s);return {changed:before!==JSON.stringify(s.stats),transition:null};}
 clock(g,stamp);
 // Existing v1 adolescence means the egg and child requirements were
 // already met. Preserve its identity, stats, history and elapsed time;
 // the removed adolescent stage must never require more care or waiting.
 if(g.phase===2){
  const transition=finish(s,g,stamp,catalog);
  sync(s);return {changed:!!transition,transition};
 }
 const mins=Math.max(0,stamp-g.decayAt)/60_000;
 if(g.phase>0)for(const [k,r] of Object.entries(RATES)){
  // No illness, death, negative trait or irreversible outcome from absence.
  // The same continuous decay applies whether the app is open or closed.
  const old=clamp(g.values[k]);g.values[k]=Math.max(Math.min(old,20),old-mins*r);
 }
 g.decayAt=stamp;
 const rule=RULES[g.phase];let transition=null;
 if(rule&&stamp-g.stageAt>=rule.duration&&g.stageCare>=rule.care){
  // If the app was closed after enough care, preserve the actual time at
  // which this stage became ready. The next stage still needs its own care.
  const readyAt=Math.max(g.stageAt+rule.duration,Number.isFinite(g.lastAction)?g.lastAction:g.stageAt);
  if(g.phase===1)transition=finish(s,g,readyAt,catalog);
  else{
   s.stage=++g.phase;g.stageAt=readyAt;g.stageCare=0;g.lastCare={};g.lastAction=null;
   transition={phase:s.stage};
  }
 }
 sync(s);return {changed:before!==JSON.stringify(s.stats)||beforeName!==s.name||beforeIdentity!==g.identity||!!transition,transition};
}
function wait(s,type,stamp){
 if(!valid(s)||!RULES[s.stage]?.actions.includes(type))return Infinity;
 // All stage-appropriate actions are immediately repeatable. Historical
 // lastAction/lastCare timestamps remain for save compatibility and growth timing.
 return 0;
}
const change=(g,k,v)=>{g.values[k]=clamp((Number(g.values[k])||0)+v);};
const trait=(s,k,v)=>{s.traits[k]=(Number(s.traits[k])||0)+v;};
function act(s,type,stamp,catalog){
 const before=tick(s,stamp,catalog);
 if(before.transition||!valid(s)||s.stage===3||wait(s,type,stamp)>0)return {accepted:false,transition:before.transition};
 const g=s.growth,events=s.events;
 if(s.stage===0&&g.egg===null)g.egg=s.world?.selectedEgg==='tsumugon'&&s.world?.unlockedEggs?.includes('つむごん')?'tsumugon':'normal';
 let message;
 switch(type){
  case 'warm':change(g,'happy',6);message='たまごをそっとあたためたよ。';break;
  case 'voice':change(g,'happy',6);message='たまごに声をかけたら、少し揺れたよ。';break;
  case 'food':change(g,'hunger',28);change(g,'happy',7);trait(s,'food',2);message='おいしいごはんを食べた！';break;
  case 'play':change(g,'happy',20);change(g,'energy',-10);trait(s,'active',2);trait(s,'social',1);message='いっぱい遊んだ！';break;
  case 'bath':change(g,'clean',35);change(g,'happy',5);trait(s,'clean',2);message='おふろでさっぱりした！';break;
  case 'sleep':change(g,'energy',28);change(g,'hunger',-5);trait(s,'lazy',1);message='ぐっすり休んで元気になった。';break;
  case 'chat':change(g,'happy',12);trait(s,'social',3);message='おしゃべりして仲良くなった！';break;
  case 'study':change(g,'happy',5);change(g,'energy',-6);trait(s,'smart',2);message='新しいことを覚えた！';break;
  default:return {accepted:false};
 }
 change(g,'love',5);
 if(type==='play'&&s.traits.active>=4&&!events.includes('passion')){events.push('passion');message='🔥 好きなことに夢中！ 熱中イベントが発生！';}
 if((type==='chat'||type==='play')&&s.traits.social>=4&&!events.includes('friend')){events.push('friend');message='🎉 仲間と過ごすのが大好き！ 交流イベントが発生！';}
 if(type==='study'&&s.traits.smart>=4&&!events.includes('curious')){events.push('curious');message='💡 好奇心いっぱい！ 発見イベントが発生！';}
 g.lastAction=stamp;g.lastCare[type]=stamp;g.stageCare++;s.care=++g.total;
 sync(s);const after=tick(s,stamp,catalog);
 return {accepted:true,message,transition:after.transition};
}
window.GANISASU_CARE_GROWTH={RULES,OFFICIAL,ELIGIBLE,valid,create,adopt,view,tick,act,wait,choose};
})();
